import {
  INITIAL_ABOUT_CONTENT,
  INITIAL_HOMEPAGE_CONTENT,
  INITIAL_SITE_SETTINGS,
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

export const RATE_LIMIT_MAX_WINDOW_MS = 15 * 60 * 1000; // 15 minutes (covers auth 15m and public 10m windows)
export const RATE_LIMIT_CLEANUP_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes per throttled cleanup cycle

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createEmptyStoreData(): AcademyStoreData {
  return {
    adminUser: null,
    sessions: [],
    courses: [],
    stories: [],
    projects: [],
    reviews: [],
    admissions: [],
    gallery: [],
    contactInquiries: [],
    homepageContent: clone(INITIAL_HOMEPAGE_CONTENT),
    aboutContent: clone(INITIAL_ABOUT_CONTENT),
    siteSettings: clone(INITIAL_SITE_SETTINGS),
  };
}

export function hydrateMissingFields(raw: Partial<AcademyStoreData>): AcademyStoreData {
  const defaults = createEmptyStoreData();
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
    courses: Array.isArray(raw.courses) ? raw.courses : [],
    stories: Array.isArray(raw.stories) ? raw.stories : [],
    projects: Array.isArray(raw.projects) ? raw.projects : [],
    reviews: Array.isArray(raw.reviews)
      ? raw.reviews.map((r) => ({
          ...r,
          status: r.status || (r.published ? 'approved' : 'pending'),
        }))
      : [],
    admissions: Array.isArray(raw.admissions) ? raw.admissions : [],
    gallery: Array.isArray(raw.gallery) ? raw.gallery : [],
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

export function hydrateHomepageContent(raw?: Partial<HomepageContent> | null): HomepageContent {
  const defaults = createEmptyStoreData().homepageContent;
  const src = raw || {};
  return {
    ...defaults,
    ...src,
    promoBanner: {
      ...defaults.promoBanner,
      ...(src.promoBanner || {}),
    },
    sections:
      Array.isArray(src.sections) && src.sections.length > 0 ? src.sections : defaults.sections,
  };
}

export function hydrateAboutContent(raw?: Partial<AboutContent> | null): AboutContent {
  const defaults = createEmptyStoreData().aboutContent;
  const src = raw || {};
  return {
    ...defaults,
    ...src,
    achievements:
      Array.isArray(src.achievements) && src.achievements.length > 0
        ? src.achievements
        : defaults.achievements,
    teamMembers: Array.isArray(src.teamMembers) ? src.teamMembers : defaults.teamMembers,
    pillars:
      Array.isArray(src.pillars) && src.pillars.length > 0 ? src.pillars : defaults.pillars,
    sectionVisibility: {
      ...defaults.sectionVisibility,
      ...(src.sectionVisibility || {}),
    },
  };
}

export function hydrateSiteSettings(raw?: Partial<SiteSettings> | null): SiteSettings {
  const defaults = createEmptyStoreData().siteSettings;
  const src = raw || {};
  return {
    ...defaults,
    ...src,
    courseCategories:
      Array.isArray(src.courseCategories) && src.courseCategories.length > 0
        ? src.courseCategories
        : defaults.courseCategories,
    navLinks:
      Array.isArray(src.navLinks) && src.navLinks.length > 0 ? src.navLinks : defaults.navLinks,
    footerQuickLinks:
      Array.isArray(src.footerQuickLinks) && src.footerQuickLinks.length > 0
        ? src.footerQuickLinks
        : defaults.footerQuickLinks,
    controls: {
      ...defaults.controls,
      ...(src.controls || {}),
    },
  };
}

export interface PublicAdmissionCreateInput {
  id: string;
  fullName: string;
  fatherName: string;
  whatsappNumber: string;
  email: string;
  city: string;
  courseId: string;
  educationQualification: string;
  preferredTiming: string;
  studyMode: 'Online' | 'Physical';
  additionalMessage: string;
  submittedAt: string;
}

export type PublicAdmissionCreateResult =
  | { status: 'created'; record: AdmissionApplication }
  | { status: 'disabled' }
  | { status: 'course_unavailable' }
  | { status: 'duplicate' };

export type PublicReviewCreateResult =
  | { status: 'created'; record: StudentReview }
  | { status: 'disabled' }
  | { status: 'duplicate' };

export type PublicInquiryCreateResult =
  | { status: 'created'; record: ContactInquiry }
  | { status: 'disabled' }
  | { status: 'duplicate' };

export interface CourseUpdatePatch {
  title?: string;
  category?: string;
  shortDescription?: string;
  fullDescription?: string;
  duration?: string;
  fee?: string;
  level?: Course['level'];
  schedule?: string;
  format?: Course['format'];
  visualTheme?: Course['visualTheme'];
  imageUrl?: string | null;
  featured?: boolean;
  outcomes?: string[];
  curriculum?: Course['curriculum'];
  published?: boolean;
}

export interface AdmissionUpdatePatch {
  status?: AdmissionApplication['status'];
  adminNotes?: string;
}

export interface StoryUpdatePatch {
  studentName?: string;
  initials?: string;
  avatarTone?: SuccessStory['avatarTone'];
  photoUrl?: string | null;
  featured?: boolean;
  courseCompleted?: string;
  cohort?: string;
  achievement?: string;
  currentRole?: string;
  shortTestimonial?: string;
  fullStory?: string;
  beforeAfter?: {
    before?: string;
    outcome?: string;
  };
  published?: boolean;
}

export interface ProjectUpdatePatch {
  title?: string;
  studentAuthor?: string;
  category?: StudentProject['category'];
  description?: string;
  technologies?: string[];
  liveUrl?: string;
  githubUrl?: string | null;
  screenshotUrl?: string | null;
  visualScheme?: StudentProject['visualScheme'];
  highlights?: string[];
  featured?: boolean;
  published?: boolean;
}

export interface ReviewUpdatePatch {
  studentName?: string;
  initials?: string;
  courseName?: string | null;
  rating?: number;
  reviewText?: string;
  reviewDate?: string;
  status?: StudentReview['status'];
  featured?: boolean;
  published?: boolean;
}

export interface GalleryUpdatePatch {
  title?: string;
  category?: GalleryItem['category'];
  caption?: string;
  imageUrl?: string;
  published?: boolean;
}

export interface InquiryUpdatePatch {
  status?: ContactInquiry['status'];
  adminReply?: string | null;
  repliedAt?: string | null;
}

export interface HomepageUpdatePatch extends Partial<HomepageContent> {
  clearHeroImageUrl?: boolean;
}

export interface AboutUpdatePatch extends Partial<AboutContent> {
  clearShowcaseImageUrl?: boolean;
}

