import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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
  AdmissionStatus,
  ContactInquiry,
  Course,
  CourseLevel,
  GalleryCategory,
  GalleryItem,
  HomepageContent,
  ProjectCategory,
  ReviewModerationStatus,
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
export const LEGACY_STORE_FILE_PATH = path.resolve(DATA_DIR, 'academy-store.json');
export const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');

export function resolveDatabasePath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (!configured) {
    return path.resolve(DATA_DIR, 'pms-academy.db');
  }
  const resolved = path.resolve(process.cwd(), configured);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('DATABASE_PATH must be confined inside the data directory.');
  }
  return resolved;
}

export const DATABASE_FILE_PATH = resolveDatabasePath();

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

let dbInstance: DatabaseSync | null = null;
let initPromise: Promise<DatabaseSync> | null = null;

function createSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL,
      duration TEXT NOT NULL,
      fee TEXT NOT NULL,
      level TEXT NOT NULL,
      schedule TEXT NOT NULL,
      format TEXT NOT NULL,
      visual_theme TEXT NOT NULL,
      image_url TEXT,
      featured INTEGER NOT NULL DEFAULT 0,
      outcomes_json TEXT NOT NULL,
      curriculum_json TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_courses_published ON courses(published, sort_order);

    CREATE TABLE IF NOT EXISTS success_stories (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      student_name TEXT NOT NULL,
      initials TEXT NOT NULL,
      avatar_tone TEXT NOT NULL,
      photo_url TEXT,
      featured INTEGER NOT NULL DEFAULT 0,
      course_completed TEXT NOT NULL,
      cohort TEXT NOT NULL,
      achievement TEXT NOT NULL,
      current_role TEXT NOT NULL,
      short_testimonial TEXT NOT NULL,
      full_story TEXT NOT NULL,
      before_text TEXT NOT NULL,
      outcome_text TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_stories_published ON success_stories(published, sort_order);

    CREATE TABLE IF NOT EXISTS student_projects (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      title TEXT NOT NULL,
      student_author TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      technologies_json TEXT NOT NULL,
      live_url TEXT NOT NULL,
      github_url TEXT,
      screenshot_url TEXT,
      visual_scheme TEXT NOT NULL,
      highlights_json TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_projects_published ON student_projects(published, sort_order);

    CREATE TABLE IF NOT EXISTS student_reviews (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      student_name TEXT NOT NULL,
      initials TEXT NOT NULL,
      course_name TEXT,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      review_text TEXT NOT NULL,
      review_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending', 'approved', 'rejected')),
      featured INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_reviews_status ON student_reviews(status, published, sort_order);

    CREATE TABLE IF NOT EXISTS admissions (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      reference_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      father_name TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      email TEXT NOT NULL,
      city TEXT NOT NULL,
      course_id TEXT NOT NULL,
      course_title TEXT NOT NULL,
      education_qualification TEXT NOT NULL,
      preferred_timing TEXT NOT NULL,
      study_mode TEXT NOT NULL CHECK(study_mode IN ('Online', 'Physical')),
      additional_message TEXT NOT NULL,
      submitted_at TEXT NOT NULL,
      status TEXT NOT NULL,
      admin_notes TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_admissions_status ON admissions(status, sort_order);

    CREATE TABLE IF NOT EXISTS gallery_items (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      caption TEXT NOT NULL,
      image_url TEXT NOT NULL,
      created_at TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_gallery_published ON gallery_items(published, sort_order);

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      submitted_at TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('New', 'Reviewed')),
      admin_reply TEXT,
      replied_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_inquiries_status ON contact_inquiries(status, sort_order);

    CREATE TABLE IF NOT EXISTS site_config (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeAllToDb(db: DatabaseSync, data: AcademyStoreData): void {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const validSessions = data.sessions.filter((s) => s && s.tokenHash && s.expiresAt > now);

  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec(`
      DELETE FROM courses;
      DELETE FROM success_stories;
      DELETE FROM student_projects;
      DELETE FROM student_reviews;
      DELETE FROM admissions;
      DELETE FROM gallery_items;
      DELETE FROM contact_inquiries;
      DELETE FROM site_config;
    `);

    const existingAdminCount = (
      db.prepare(`SELECT COUNT(*) AS cnt FROM admin_users`).get() as { cnt: number }
    ).cnt;

    if (Number(existingAdminCount) === 0 && data.adminUser) {
      db.prepare(
        `INSERT INTO admin_users (id, email, password_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(
        data.adminUser.id,
        data.adminUser.email,
        data.adminUser.passwordHash,
        data.adminUser.createdAt,
        data.adminUser.updatedAt
      );

      const insertSession = db.prepare(
        `INSERT OR IGNORE INTO admin_sessions (token_hash, admin_id, created_at, expires_at)
         VALUES (?, ?, ?, ?)`
      );
      for (const session of validSessions) {
        if (session.adminId === data.adminUser.id) {
          insertSession.run(session.tokenHash, session.adminId, session.createdAt, session.expiresAt);
        }
      }
    }

    const insertCourse = db.prepare(
      `INSERT INTO courses (
        id, sort_order, slug, title, category, short_description, full_description,
        duration, fee, level, schedule, format, visual_theme, image_url, featured,
        outcomes_json, curriculum_json, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    data.courses.forEach((c, idx) => {
      insertCourse.run(
        c.id,
        idx,
        c.slug,
        c.title,
        c.category,
        c.shortDescription,
        c.fullDescription,
        c.duration,
        c.fee,
        c.level,
        c.schedule,
        c.format,
        c.visualTheme,
        c.imageUrl ?? null,
        c.featured ? 1 : 0,
        JSON.stringify(c.outcomes ?? []),
        JSON.stringify(c.curriculum ?? []),
        c.published ? 1 : 0
      );
    });

    const insertStory = db.prepare(
      `INSERT INTO success_stories (
        id, sort_order, student_name, initials, avatar_tone, photo_url, featured,
        course_completed, cohort, achievement, current_role, short_testimonial,
        full_story, before_text, outcome_text, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    data.stories.forEach((s, idx) => {
      insertStory.run(
        s.id,
        idx,
        s.studentName,
        s.initials,
        s.avatarTone,
        s.photoUrl ?? null,
        s.featured ? 1 : 0,
        s.courseCompleted,
        s.cohort,
        s.achievement,
        s.currentRole,
        s.shortTestimonial,
        s.fullStory,
        s.beforeAfter?.before ?? '',
        s.beforeAfter?.outcome ?? '',
        s.published ? 1 : 0
      );
    });

    const insertProject = db.prepare(
      `INSERT INTO student_projects (
        id, sort_order, title, student_author, category, description, technologies_json,
        live_url, github_url, screenshot_url, visual_scheme, highlights_json, featured, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    data.projects.forEach((p, idx) => {
      insertProject.run(
        p.id,
        idx,
        p.title,
        p.studentAuthor,
        p.category,
        p.description,
        JSON.stringify(p.technologies ?? []),
        p.liveUrl,
        p.githubUrl ?? null,
        p.screenshotUrl ?? null,
        p.visualScheme,
        JSON.stringify(p.highlights ?? []),
        p.featured ? 1 : 0,
        p.published ? 1 : 0
      );
    });

    const insertReview = db.prepare(
      `INSERT INTO student_reviews (
        id, sort_order, student_name, initials, course_name, rating, review_text,
        review_date, status, featured, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    data.reviews.forEach((r, idx) => {
      insertReview.run(
        r.id,
        idx,
        r.studentName,
        r.initials,
        r.courseName ?? null,
        r.rating,
        r.reviewText,
        r.reviewDate,
        r.status,
        r.featured ? 1 : 0,
        r.published ? 1 : 0
      );
    });

    const insertAdmission = db.prepare(
      `INSERT INTO admissions (
        id, sort_order, reference_code, full_name, father_name, whatsapp_number, email,
        city, course_id, course_title, education_qualification, preferred_timing,
        study_mode, additional_message, submitted_at, status, admin_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    data.admissions.forEach((a, idx) => {
      insertAdmission.run(
        a.id,
        idx,
        a.referenceCode,
        a.fullName,
        a.fatherName,
        a.whatsappNumber,
        a.email,
        a.city,
        a.courseId,
        a.courseTitle,
        a.educationQualification,
        a.preferredTiming,
        a.studyMode,
        a.additionalMessage,
        a.submittedAt,
        a.status,
        a.adminNotes ?? null
      );
    });

    const insertGallery = db.prepare(
      `INSERT INTO gallery_items (
        id, sort_order, title, category, caption, image_url, created_at, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    data.gallery.forEach((g, idx) => {
      insertGallery.run(
        g.id,
        idx,
        g.title,
        g.category,
        g.caption,
        g.imageUrl,
        g.createdAt,
        g.published ? 1 : 0
      );
    });

    const insertInquiry = db.prepare(
      `INSERT INTO contact_inquiries (
        id, sort_order, name, email, subject, message, submitted_at, status, admin_reply, replied_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    data.contactInquiries.forEach((inq, idx) => {
      insertInquiry.run(
        inq.id,
        idx,
        inq.name,
        inq.email,
        inq.subject,
        inq.message,
        inq.submittedAt,
        inq.status,
        inq.adminReply ?? null,
        inq.repliedAt ?? null
      );
    });

    const insertConfig = db.prepare(
      `INSERT INTO site_config (key, value_json, updated_at) VALUES (?, ?, ?)`
    );
    insertConfig.run('homepageContent', JSON.stringify(data.homepageContent), nowIso);
    insertConfig.run('aboutContent', JSON.stringify(data.aboutContent), nowIso);
    insertConfig.run('siteSettings', JSON.stringify(data.siteSettings), nowIso);
    insertConfig.run('websiteControls', JSON.stringify(data.siteSettings.controls), nowIso);
    insertConfig.run('seed_completed', 'true', nowIso);
    const adminExistsAfterWrite =
      Number((db.prepare(`SELECT COUNT(*) AS cnt FROM admin_users`).get() as { cnt: number }).cnt) > 0;
    if (adminExistsAfterWrite) {
      insertConfig.run('super_admin_initialized', 'true', nowIso);
    }

    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore secondary rollback failure
    }
    throw err;
  }
}

export function readAllFromDb(db: DatabaseSync): AcademyStoreData {
  const now = Date.now();
  const adminRow = db
    .prepare(`SELECT id, email, password_hash, created_at, updated_at FROM admin_users LIMIT 1`)
    .get() as
    | {
        id: string;
        email: string;
        password_hash: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;

  const adminUser: SuperAdminAccount | null = adminRow
    ? {
        id: adminRow.id,
        email: adminRow.email,
        passwordHash: adminRow.password_hash,
        createdAt: adminRow.created_at,
        updatedAt: adminRow.updated_at,
      }
    : null;

  const sessionRows = db
    .prepare(
      `SELECT token_hash, admin_id, created_at, expires_at
       FROM admin_sessions
       WHERE expires_at > ?`
    )
    .all(now) as Array<{
    token_hash: string;
    admin_id: string;
    created_at: number;
    expires_at: number;
  }>;

  const sessions: AdminSessionRecord[] = sessionRows.map((row) => ({
    tokenHash: row.token_hash,
    adminId: row.admin_id,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  }));

  const courseRows = db
    .prepare(`SELECT * FROM courses ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const courses: Course[] = courseRows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category),
    shortDescription: String(row.short_description),
    fullDescription: String(row.full_description),
    duration: String(row.duration),
    fee: String(row.fee),
    level: String(row.level) as CourseLevel,
    schedule: String(row.schedule),
    format: String(row.format) as Course['format'],
    visualTheme: String(row.visual_theme) as Course['visualTheme'],
    ...(row.image_url ? { imageUrl: String(row.image_url) } : {}),
    featured: Boolean(row.featured),
    outcomes: parseJsonSafe<string[]>(String(row.outcomes_json), []),
    curriculum: parseJsonSafe<Course['curriculum']>(String(row.curriculum_json), []),
    published: Boolean(row.published),
  }));

  const storyRows = db
    .prepare(`SELECT * FROM success_stories ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const stories: SuccessStory[] = storyRows.map((row) => ({
    id: String(row.id),
    studentName: String(row.student_name),
    initials: String(row.initials),
    avatarTone: String(row.avatar_tone) as SuccessStory['avatarTone'],
    ...(row.photo_url ? { photoUrl: String(row.photo_url) } : {}),
    featured: Boolean(row.featured),
    courseCompleted: String(row.course_completed),
    cohort: String(row.cohort),
    achievement: String(row.achievement),
    currentRole: String(row.current_role),
    shortTestimonial: String(row.short_testimonial),
    fullStory: String(row.full_story),
    beforeAfter: {
      before: String(row.before_text),
      outcome: String(row.outcome_text),
    },
    published: Boolean(row.published),
  }));

  const projectRows = db
    .prepare(`SELECT * FROM student_projects ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const projects: StudentProject[] = projectRows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    studentAuthor: String(row.student_author),
    category: String(row.category) as ProjectCategory,
    description: String(row.description),
    technologies: parseJsonSafe<string[]>(String(row.technologies_json), []),
    liveUrl: String(row.live_url),
    ...(row.github_url ? { githubUrl: String(row.github_url) } : {}),
    ...(row.screenshot_url ? { screenshotUrl: String(row.screenshot_url) } : {}),
    visualScheme: String(row.visual_scheme) as StudentProject['visualScheme'],
    highlights: parseJsonSafe<string[]>(String(row.highlights_json), []),
    featured: Boolean(row.featured),
    published: Boolean(row.published),
  }));

  const reviewRows = db
    .prepare(`SELECT * FROM student_reviews ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const reviews: StudentReview[] = reviewRows.map((row) => ({
    id: String(row.id),
    studentName: String(row.student_name),
    initials: String(row.initials),
    ...(row.course_name ? { courseName: String(row.course_name) } : {}),
    rating: Number(row.rating),
    reviewText: String(row.review_text),
    reviewDate: String(row.review_date),
    status: String(row.status) as ReviewModerationStatus,
    featured: Boolean(row.featured),
    published: Boolean(row.published),
  }));

  const admissionRows = db
    .prepare(`SELECT * FROM admissions ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const admissions: AdmissionApplication[] = admissionRows.map((row) => ({
    id: String(row.id),
    referenceCode: String(row.reference_code),
    fullName: String(row.full_name),
    fatherName: String(row.father_name),
    whatsappNumber: String(row.whatsapp_number),
    email: String(row.email),
    city: String(row.city),
    courseId: String(row.course_id),
    courseTitle: String(row.course_title),
    educationQualification: String(row.education_qualification),
    preferredTiming: String(row.preferred_timing),
    studyMode: String(row.study_mode) as 'Online' | 'Physical',
    additionalMessage: String(row.additional_message),
    submittedAt: String(row.submitted_at),
    status: String(row.status) as AdmissionStatus,
    ...(row.admin_notes ? { adminNotes: String(row.admin_notes) } : {}),
  }));

  const galleryRows = db
    .prepare(`SELECT * FROM gallery_items ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const gallery: GalleryItem[] = galleryRows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    category: String(row.category) as GalleryCategory,
    caption: String(row.caption),
    imageUrl: String(row.image_url),
    createdAt: String(row.created_at),
    published: Boolean(row.published),
  }));

  const inquiryRows = db
    .prepare(`SELECT * FROM contact_inquiries ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const contactInquiries: ContactInquiry[] = inquiryRows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    subject: String(row.subject),
    message: String(row.message),
    submittedAt: String(row.submitted_at),
    status: String(row.status) as 'New' | 'Reviewed',
    ...(row.admin_reply ? { adminReply: String(row.admin_reply) } : {}),
    ...(row.replied_at ? { repliedAt: String(row.replied_at) } : {}),
  }));

  const configRows = db
    .prepare(`SELECT key, value_json FROM site_config`)
    .all() as Array<{ key: string; value_json: string }>;
  const configMap = new Map(configRows.map((r) => [r.key, r.value_json]));

  const homepageRaw = configMap.get('homepageContent');
  const aboutRaw = configMap.get('aboutContent');
  const settingsRaw = configMap.get('siteSettings');

  return hydrateMissingFields({
    adminUser,
    sessions,
    courses,
    stories,
    projects,
    reviews,
    admissions,
    gallery,
    contactInquiries,
    homepageContent: homepageRaw ? parseJsonSafe<HomepageContent>(homepageRaw, clone(INITIAL_HOMEPAGE_CONTENT)) : undefined,
    aboutContent: aboutRaw ? parseJsonSafe<AboutContent>(aboutRaw, clone(INITIAL_ABOUT_CONTENT)) : undefined,
    siteSettings: settingsRaw ? parseJsonSafe<SiteSettings>(settingsRaw, clone(INITIAL_SITE_SETTINGS)) : undefined,
  });
}

async function seedDatabaseIfEmpty(db: DatabaseSync): Promise<void> {
  const seedFlag = db
    .prepare(`SELECT value_json FROM site_config WHERE key = 'seed_completed'`)
    .get() as { value_json: string } | undefined;
  const row = db.prepare(`SELECT COUNT(*) AS cnt FROM site_config`).get() as { cnt: number };
  const adminCountRow = db.prepare(`SELECT COUNT(*) AS cnt FROM admin_users`).get() as { cnt: number };
  const coursesCountRow = db.prepare(`SELECT COUNT(*) AS cnt FROM courses`).get() as { cnt: number };
  const projectsCountRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM student_projects`)
    .get() as { cnt: number };
  const storiesCountRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM success_stories`)
    .get() as { cnt: number };

  const alreadyInitialized =
    Boolean(seedFlag) ||
    Number(row.cnt) > 0 ||
    Number(adminCountRow.cnt) > 0 ||
    Number(coursesCountRow.cnt) > 0 ||
    Number(projectsCountRow.cnt) > 0 ||
    Number(storiesCountRow.cnt) > 0;

  let initial: AcademyStoreData | null = null;

  if (!alreadyInitialized) {
    if (fs.existsSync(LEGACY_STORE_FILE_PATH)) {
      const content = await fsPromises.readFile(LEGACY_STORE_FILE_PATH, 'utf8');
      const parsed = JSON.parse(content) as Partial<AcademyStoreData>;
      initial = hydrateMissingFields(parsed);
    } else {
      initial = createInitialStoreData();
    }
  } else if (!seedFlag) {
    db.prepare(
      `INSERT OR IGNORE INTO site_config (key, value_json, updated_at) VALUES (?, ?, ?)`
    ).run('seed_completed', 'true', new Date().toISOString());
  }

  if (Number(adminCountRow.cnt) > 0) {
    db.prepare(
      `INSERT OR IGNORE INTO site_config (key, value_json, updated_at) VALUES (?, ?, ?)`
    ).run('super_admin_initialized', 'true', new Date().toISOString());
  }

  // Support optional environment bootstrap for Super Admin if none exists yet
  if (Number(adminCountRow.cnt) === 0) {
    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envPass = process.env.ADMIN_INITIAL_PASSWORD;
    if (envEmail && envPass && isValidEmail(envEmail) && envPass.length >= 8) {
      const nowIso = new Date().toISOString();
      const adminRecord: SuperAdminAccount = {
        id: 'super-admin-1',
        email: envEmail,
        passwordHash: await hashPassword(envPass),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      if (initial) {
        initial.adminUser = adminRecord;
      } else {
        db.exec('BEGIN IMMEDIATE');
        try {
          db.prepare(
            `INSERT INTO admin_users (id, email, password_hash, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?)`
          ).run(
            adminRecord.id,
            adminRecord.email,
            adminRecord.passwordHash,
            adminRecord.createdAt,
            adminRecord.updatedAt
          );
          db.prepare(
            `INSERT OR REPLACE INTO site_config (key, value_json, updated_at) VALUES (?, ?, ?)`
          ).run('super_admin_initialized', 'true', nowIso);
          db.exec('COMMIT');
        } catch (err) {
          try {
            db.exec('ROLLBACK');
          } catch {
            // Ignore rollback error
          }
          throw err;
        }
      }
    }
  }

  if (initial) {
    writeAllToDb(db, initial);
  }
}

export type DeletableEntityTable =
  | 'courses'
  | 'success_stories'
  | 'student_projects'
  | 'student_reviews'
  | 'admissions'
  | 'gallery_items'
  | 'contact_inquiries';

const ALLOWED_DELETE_TABLES: ReadonlySet<DeletableEntityTable> = new Set([
  'courses',
  'success_stories',
  'student_projects',
  'student_reviews',
  'admissions',
  'gallery_items',
  'contact_inquiries',
]);

export function deleteRecordByIdFromDb(
  db: DatabaseSync,
  table: DeletableEntityTable,
  id: string
): boolean {
  if (!ALLOWED_DELETE_TABLES.has(table)) {
    throw new Error(`Unsupported delete table: ${table}`);
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
    db.exec('COMMIT');
    return Number(result.changes) > 0;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore secondary rollback failure
    }
    throw err;
  }
}

export function checkpointAndCloseDatabase(): void {
  if (!dbInstance) return;
  try {
    dbInstance.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  } catch {
    // Ignore checkpoint errors during shutdown
  }
  try {
    dbInstance.close();
  } catch {
    // Ignore close errors during shutdown
  }
  dbInstance = null;
  initPromise = null;
}

export async function getDatabase(): Promise<DatabaseSync> {
  if (dbInstance) {
    return dbInstance;
  }
  if (!initPromise) {
    initPromise = (async () => {
      await fsPromises.mkdir(DATA_DIR, { recursive: true });
      await fsPromises.mkdir(UPLOAD_DIR, { recursive: true });
      await fsPromises.mkdir(path.dirname(DATABASE_FILE_PATH), { recursive: true });

      const db = new DatabaseSync(DATABASE_FILE_PATH);
      createSchema(db);
      await seedDatabaseIfEmpty(db);
      dbInstance = db;
      return db;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export interface AdminAuthSnapshot {
  adminUser: SuperAdminAccount | null;
  setupRequired: boolean;
  authenticated: boolean;
  email: string | null;
  sessionTokenHash: string | null;
}

export function getAdminAuthSnapshotFromDb(
  db: DatabaseSync,
  rawSessionTokenHash?: string
): AdminAuthSnapshot {
  const now = Date.now();
  const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM admin_users`).get() as { cnt: number };
  const adminRow = db
    .prepare(
      `SELECT id, email, password_hash, created_at, updated_at
       FROM admin_users
       ORDER BY created_at ASC
       LIMIT 1`
    )
    .get() as
    | {
        id: string;
        email: string;
        password_hash: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;

  const adminUser: SuperAdminAccount | null =
    Number(countRow.cnt) > 0 && adminRow
      ? {
          id: adminRow.id,
          email: adminRow.email,
          passwordHash: adminRow.password_hash,
          createdAt: adminRow.created_at,
          updatedAt: adminRow.updated_at,
        }
      : null;

  const setupRequired = !adminUser;
  let authenticated = false;
  let sessionTokenHash: string | null = null;

  if (adminUser && rawSessionTokenHash) {
    const sessionRow = db
      .prepare(
        `SELECT token_hash, admin_id, expires_at
         FROM admin_sessions
         WHERE token_hash = ? AND admin_id = ? AND expires_at > ?
         LIMIT 1`
      )
      .get(rawSessionTokenHash, adminUser.id, now) as
      | { token_hash: string; admin_id: string; expires_at: number }
      | undefined;

    if (sessionRow) {
      authenticated = true;
      sessionTokenHash = sessionRow.token_hash;
    }
  }

  return {
    adminUser,
    setupRequired,
    authenticated,
    email: authenticated && adminUser ? adminUser.email : null,
    sessionTokenHash,
  };
}

export function createSingleSuperAdminInDb(
  db: DatabaseSync,
  account: SuperAdminAccount
): { conflict: boolean; account?: SuperAdminAccount } {
  db.exec('BEGIN IMMEDIATE');
  try {
    const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM admin_users`).get() as { cnt: number };
    if (Number(countRow.cnt) > 0) {
      db.exec('ROLLBACK');
      return { conflict: true };
    }

    db.prepare(
      `INSERT INTO admin_users (id, email, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(account.id, account.email, account.passwordHash, account.createdAt, account.updatedAt);

    db.prepare(`DELETE FROM admin_sessions`).run();
    db.prepare(
      `INSERT OR REPLACE INTO site_config (key, value_json, updated_at) VALUES (?, ?, ?)`
    ).run('super_admin_initialized', 'true', account.createdAt);

    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback error
    }
    throw err;
  }

  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  } catch {
    // Non-fatal if readers are active
  }

  return { conflict: false, account };
}

export function createAdminSessionInDb(db: DatabaseSync, session: AdminSessionRecord): void {
  const now = Date.now();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`DELETE FROM admin_sessions WHERE expires_at <= ?`).run(now);
    db.prepare(
      `INSERT OR REPLACE INTO admin_sessions (token_hash, admin_id, created_at, expires_at)
       VALUES (?, ?, ?, ?)`
    ).run(session.tokenHash, session.adminId, session.createdAt, session.expiresAt);
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback error
    }
    throw err;
  }
}

export function deleteAdminSessionFromDb(db: DatabaseSync, tokenHash: string): void {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`).run(tokenHash);
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback error
    }
    throw err;
  }
}

export function updateAdminPasswordInDb(
  db: DatabaseSync,
  adminId: string,
  nextPasswordHash: string,
  keepTokenHash?: string
): boolean {
  const nowIso = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    const res = db
      .prepare(`UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?`)
      .run(nextPasswordHash, nowIso, adminId);
    if (Number(res.changes) === 0) {
      db.exec('ROLLBACK');
      return false;
    }
    if (keepTokenHash) {
      db.prepare(`DELETE FROM admin_sessions WHERE admin_id = ? AND token_hash != ?`).run(
        adminId,
        keepTokenHash
      );
    } else {
      db.prepare(`DELETE FROM admin_sessions WHERE admin_id = ?`).run(adminId);
    }
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback error
    }
    throw err;
  }

  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  } catch {
    // Non-fatal if readers are active
  }
  return true;
}

export async function checkDatabaseHealth(): Promise<{
  ok: boolean;
  engine: 'sqlite';
  databaseFile: string;
  courses: number;
  admissions: number;
}> {
  const db = await getDatabase();
  const ping = db.prepare(`SELECT 1 AS ping`).get() as { ping: number } | undefined;
  const courseCount = db.prepare(`SELECT COUNT(*) AS cnt FROM courses`).get() as { cnt: number };
  const admissionCount = db.prepare(`SELECT COUNT(*) AS cnt FROM admissions`).get() as { cnt: number };
  return {
    ok: ping?.ping === 1,
    engine: 'sqlite',
    databaseFile: path.relative(process.cwd(), DATABASE_FILE_PATH),
    courses: Number(courseCount.cnt),
    admissions: Number(admissionCount.cnt),
  };
}
