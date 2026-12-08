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

export interface AdminAuthSnapshot {
  adminUser: SuperAdminAccount | null;
  setupRequired: boolean;
  authenticated: boolean;
  email: string | null;
  sessionTokenHash: string | null;
}

export type DeletableEntityTable =
  | 'courses'
  | 'success_stories'
  | 'student_projects'
  | 'student_reviews'
  | 'admissions'
  | 'gallery_items'
  | 'contact_inquiries';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createInitialStoreData(): AcademyStoreData {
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

export function hydrateMissingFields(raw: Partial<AcademyStoreData>): AcademyStoreData {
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
      pillars:
        Array.isArray(rawAbout.pillars) && rawAbout.pillars.length > 0
          ? rawAbout.pillars
          : defaults.aboutContent.pillars,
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
