import fs from 'node:fs/promises';
import path from 'node:path';
import {
  INITIAL_ABOUT_CONTENT,
  INITIAL_ADMISSIONS,
  INITIAL_COURSES,
  INITIAL_GALLERY_ITEMS,
  INITIAL_HOMEPAGE_CONTENT,
  INITIAL_PROJECTS,
  INITIAL_REVIEWS,
  INITIAL_SITE_SETTINGS,
  INITIAL_SUCCESS_STORIES,
} from '../src/data/academyData.ts';
import type {
  AboutContent,
  AdmissionApplication,
  ContactInquiry,
  Course,
  GalleryItem,
  HomepageContent,
  SiteSettings,
  StudentProject,
  StudentReview,
  SuccessStory,
} from '../src/types/academy.ts';
import { hashPassword, isValidEmail } from './security.ts';

export interface SuperAdminAccount {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSessionRecord {
  tokenHash: string;
  adminId: string;
  createdAt: number;
  expiresAt: number;
}

export interface AcademyStoreData {
  adminUser: SuperAdminAccount | null;
  sessions: AdminSessionRecord[];
  courses: Course[];
  stories: SuccessStory[];
  projects: StudentProject[];
  reviews: StudentReview[];
  admissions: AdmissionApplication[];
  gallery: GalleryItem[];
  contactInquiries: ContactInquiry[];
  homepageContent: HomepageContent;
  aboutContent: AboutContent;
  siteSettings: SiteSettings;
}

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const STORE_FILE_PATH = path.resolve(DATA_DIR, 'academy-store.json');
export const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createInitialStoreData(): AcademyStoreData {
  return {
    adminUser: null,
    sessions: [],
    courses: clone(INITIAL_COURSES),
    stories: clone(INITIAL_SUCCESS_STORIES),
    projects: clone(INITIAL_PROJECTS),
    reviews: clone(INITIAL_REVIEWS),
    admissions: clone(INITIAL_ADMISSIONS),
    gallery: clone(INITIAL_GALLERY_ITEMS),
    contactInquiries: [],
    homepageContent: clone(INITIAL_HOMEPAGE_CONTENT),
    aboutContent: clone(INITIAL_ABOUT_CONTENT),
    siteSettings: clone(INITIAL_SITE_SETTINGS),
  };
}

let writeQueue: Promise<void> = Promise.resolve();
let envBootstrapChecked = false;

async function ensureDirectories(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

async function writeStoreAtomic(data: AcademyStoreData): Promise<void> {
  await ensureDirectories();
  const tempPath = `${STORE_FILE_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, STORE_FILE_PATH);
}

function hydrateMissingFields(raw: Partial<AcademyStoreData>): AcademyStoreData {
  const defaults = createInitialStoreData();
  const now = Date.now();
  const validSessions = Array.isArray(raw.sessions)
    ? raw.sessions.filter((s) => s && typeof s.tokenHash === 'string' && s.expiresAt > now)
    : [];

  const rawHome = raw.homepageContent || ({} as Partial<HomepageContent>);
  const rawAbout = raw.aboutContent || ({} as Partial<AboutContent>);
  const rawSettings = raw.siteSettings || ({} as Partial<SiteSettings>);

  return {
    adminUser: raw.adminUser ?? null,
    sessions: validSessions,
    courses: Array.isArray(raw.courses) ? raw.courses : defaults.courses,
    stories: Array.isArray(raw.stories) ? raw.stories : defaults.stories,
    projects: Array.isArray(raw.projects) ? raw.projects : defaults.projects,
    reviews: Array.isArray(raw.reviews)
      ? raw.reviews.map((r) => ({
          ...r,
          status: r.status || (r.published ? 'approved' : 'pending'),
        }))
      : defaults.reviews,
    admissions: Array.isArray(raw.admissions) ? raw.admissions : defaults.admissions,
    gallery: Array.isArray(raw.gallery) ? raw.gallery : defaults.gallery,
    contactInquiries: Array.isArray(raw.contactInquiries) ? raw.contactInquiries : [],
    homepageContent: {
      ...defaults.homepageContent,
      ...rawHome,
      promoBanner: {
        ...defaults.homepageContent.promoBanner,
        ...(rawHome.promoBanner || {}),
      },
      sections:
        Array.isArray(rawHome.sections) && rawHome.sections.length > 0
          ? rawHome.sections
          : defaults.homepageContent.sections,
    },
    aboutContent: {
      ...defaults.aboutContent,
      ...rawAbout,
      achievements:
        Array.isArray(rawAbout.achievements) && rawAbout.achievements.length > 0
          ? rawAbout.achievements
          : defaults.aboutContent.achievements,
      teamMembers: Array.isArray(rawAbout.teamMembers)
        ? rawAbout.teamMembers
        : defaults.aboutContent.teamMembers,
      sectionVisibility: {
        ...defaults.aboutContent.sectionVisibility,
        ...(rawAbout.sectionVisibility || {}),
      },
    },
    siteSettings: {
      ...defaults.siteSettings,
      ...rawSettings,
      courseCategories:
        Array.isArray(rawSettings.courseCategories) && rawSettings.courseCategories.length > 0
          ? rawSettings.courseCategories
          : defaults.siteSettings.courseCategories,
      navLinks:
        Array.isArray(rawSettings.navLinks) && rawSettings.navLinks.length > 0
          ? rawSettings.navLinks
          : defaults.siteSettings.navLinks,
      footerQuickLinks:
        Array.isArray(rawSettings.footerQuickLinks) && rawSettings.footerQuickLinks.length > 0
          ? rawSettings.footerQuickLinks
          : defaults.siteSettings.footerQuickLinks,
      controls: {
        ...defaults.siteSettings.controls,
        ...(rawSettings.controls || {}),
      },
    },
  };
}

async function maybeBootstrapEnvAdmin(store: AcademyStoreData): Promise<boolean> {
  if (envBootstrapChecked) return false;
  envBootstrapChecked = true;

  if (store.adminUser) return false;
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPass = process.env.ADMIN_INITIAL_PASSWORD;
  if (!envEmail || !envPass || !isValidEmail(envEmail) || envPass.length < 8) {
    return false;
  }

  const nowIso = new Date().toISOString();
  store.adminUser = {
    id: 'super-admin-1',
    email: envEmail,
    passwordHash: await hashPassword(envPass),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  return true;
}

async function loadStoreInternal(): Promise<AcademyStoreData> {
  await ensureDirectories();
  try {
    const content = await fs.readFile(STORE_FILE_PATH, 'utf8');
    const parsed = JSON.parse(content) as Partial<AcademyStoreData>;
    const hydrated = hydrateMissingFields(parsed);
    const bootstrapped = await maybeBootstrapEnvAdmin(hydrated);
    if (bootstrapped) {
      await writeStoreAtomic(hydrated);
    }
    return hydrated;
  } catch (error: unknown) {
    const nodeErr = error as { code?: string };
    if (nodeErr.code === 'ENOENT') {
      const initial = createInitialStoreData();
      await maybeBootstrapEnvAdmin(initial);
      await writeStoreAtomic(initial);
      return initial;
    }
    throw error;
  }
}

export async function readStore(): Promise<AcademyStoreData> {
  await writeQueue;
  return loadStoreInternal();
}

export function mutateStore<T>(mutator: (store: AcademyStoreData) => Promise<T> | T): Promise<T> {
  const next = writeQueue.then(async () => {
    const store = await loadStoreInternal();
    const result = await mutator(store);
    const now = Date.now();
    store.sessions = store.sessions.filter((s) => s.expiresAt > now);
    await writeStoreAtomic(store);
    return result;
  });

  writeQueue = next.then(
    () => undefined,
    () => undefined
  );

  return next;
}
