import crypto from 'node:crypto';
import type {
  AcademyBootstrapPayload,
  AdmissionStatus,
  Course,
  CourseLevel,
  GalleryCategory,
  HomepageSectionKey,
  ProjectCategory,
  ReviewModerationStatus,
  SiteSettings,
  StudentProject,
  SuccessStory,
  WebsiteControls,
} from '../src/types/academy.ts';
import type { AcademyStoreData } from './db.ts';
import { slugify } from './security.ts';

export const COURSE_LEVELS: readonly CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
export const COURSE_FORMATS: readonly Course['format'][] = [
  'Online & On-Campus',
  'On-Campus',
  'Online Live',
];
export const COURSE_VISUAL_THEMES: readonly Course['visualTheme'][] = [
  'fullstack',
  'frontend',
  'design',
  'ecommerce',
  'marketing',
  'freelancing',
];
export const AVATAR_TONES: readonly SuccessStory['avatarTone'][] = [
  'blue',
  'navy',
  'sky',
  'teal',
  'indigo',
];
export const PROJECT_CATEGORIES: readonly ProjectCategory[] = [
  'Web Development',
  'E-commerce',
  'Business Websites',
  'Portfolio Websites',
  'Other Projects',
];
export const PROJECT_VISUAL_SCHEMES: readonly StudentProject['visualScheme'][] = [
  'storefront',
  'saas',
  'agency',
  'portfolio',
  'clinic',
  'lms',
];
export const GALLERY_CATEGORIES: readonly GalleryCategory[] = [
  'Campus',
  'Classroom Labs',
  'Events',
  'Student Work',
];
export const ADMISSION_STATUSES: readonly AdmissionStatus[] = [
  'Pending Review',
  'Contacted',
  'Approved',
  'Rejected',
  'Enrolled',
  'Archived',
];
export const REVIEW_STATUSES: readonly ReviewModerationStatus[] = [
  'pending',
  'approved',
  'rejected',
];
export const HOMEPAGE_SECTION_KEYS: readonly HomepageSectionKey[] = [
  'hero',
  'highlights',
  'courses',
  'stories',
  'projects',
  'reviews',
  'cta',
  'custom',
];
export const WEBSITE_CONTROL_KEYS: readonly (keyof WebsiteControls)[] = [
  'showWhatsappButton',
  'showPhone',
  'showEmail',
  'showLinkedin',
  'showTiktok',
  'showContactSection',
  'showReviewsSection',
  'showSuccessStoriesSection',
  'showStudentProjectsSection',
  'showCoursesSection',
  'showAdmissionForm',
  'showGallerySection',
];

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

export function sanitizeString(value: unknown, maxLen = 2000): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}

export function safeSlug(input: string): string {
  return slugify(input) || 'course';
}

export function generateAdmissionReferenceCode(existingCodes: Set<string>): string {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 25; attempt++) {
    const num = crypto.randomInt(1050, 10000);
    const code = `PMS-${year}-${num}`;
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  return `PMS-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function redactSiteSettingsForPublic(settings: SiteSettings): SiteSettings {
  const c = settings.controls;
  return {
    ...settings,
    email: c.showEmail && c.showContactSection ? settings.email : '',
    phoneNumber: c.showPhone && c.showContactSection ? settings.phoneNumber : '',
    whatsappNumber:
      c.showWhatsappButton || c.showContactSection ? settings.whatsappNumber : '',
    whatsappDisplay:
      c.showWhatsappButton || c.showContactSection ? settings.whatsappDisplay : '',
    whatsappDefaultMessage:
      c.showWhatsappButton || c.showContactSection ? settings.whatsappDefaultMessage : '',
    address: c.showContactSection ? settings.address : '',
    officeHours: c.showContactSection ? settings.officeHours : '',
    mapEmbedUrl: c.showContactSection ? settings.mapEmbedUrl : '',
    linkedinUrl: c.showLinkedin ? settings.linkedinUrl : '',
    tiktokUrl: c.showTiktok ? settings.tiktokUrl : '',
  };
}

export function buildPublicBootstrapPayload(store: AcademyStoreData): AcademyBootstrapPayload {
  const controls = store.siteSettings.controls;
  return {
    courses: controls.showCoursesSection ? store.courses.filter((c) => c.published) : [],
    stories: controls.showSuccessStoriesSection ? store.stories.filter((s) => s.published) : [],
    projects: controls.showStudentProjectsSection ? store.projects.filter((p) => p.published) : [],
    reviews: controls.showReviewsSection
      ? store.reviews.filter((r) => r.published && r.status === 'approved')
      : [],
    gallery: controls.showGallerySection ? store.gallery.filter((g) => g.published) : [],
    homepageContent: store.homepageContent,
    aboutContent: {
      ...store.aboutContent,
      teamMembers: store.aboutContent.teamMembers.filter((m) => m.published),
    },
    siteSettings: redactSiteSettingsForPublic(store.siteSettings),
  };
}

export function buildPublicContactPayload(settings: SiteSettings) {
  const controls = settings.controls;
  if (!controls.showContactSection) {
    return {
      visible: false,
      allowContactSubmissions: false,
      academyName: settings.academyName,
      contactPageTitle: settings.contactPageTitle,
      contactPageDescription: settings.contactPageDescription,
      email: '',
      phoneNumber: '',
      whatsappNumber: controls.showWhatsappButton ? settings.whatsappNumber : '',
      whatsappDisplay: controls.showWhatsappButton ? settings.whatsappDisplay : '',
      address: '',
      officeHours: '',
      mapEmbedUrl: '',
      linkedinUrl: controls.showLinkedin ? settings.linkedinUrl : '',
      tiktokUrl: controls.showTiktok ? settings.tiktokUrl : '',
      controls,
    };
  }

  return {
    visible: true,
    allowContactSubmissions: settings.allowContactSubmissions,
    academyName: settings.academyName,
    contactPageTitle: settings.contactPageTitle,
    contactPageDescription: settings.contactPageDescription,
    contactFormTitle: settings.contactFormTitle,
    contactFormSubtitle: settings.contactFormSubtitle,
    email: controls.showEmail ? settings.email : '',
    phoneNumber: controls.showPhone ? settings.phoneNumber : '',
    whatsappNumber: settings.whatsappNumber,
    whatsappDisplay: settings.whatsappDisplay,
    whatsappDefaultMessage: settings.whatsappDefaultMessage,
    address: settings.address,
    officeHours: settings.officeHours,
    mapEmbedUrl: settings.mapEmbedUrl,
    linkedinUrl: controls.showLinkedin ? settings.linkedinUrl : '',
    tiktokUrl: controls.showTiktok ? settings.tiktokUrl : '',
    facebookUrl: settings.facebookUrl,
    youtubeUrl: settings.youtubeUrl,
    instagramUrl: settings.instagramUrl,
    controls,
  };
}

export function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
