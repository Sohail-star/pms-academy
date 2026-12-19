import crypto from 'node:crypto';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  INITIAL_ABOUT_CONTENT,
  INITIAL_HOMEPAGE_CONTENT,
  INITIAL_SITE_SETTINGS,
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
  WebsiteControls,
} from '../src/types/academy.ts';
import {
  type AboutUpdatePatch,
  type AcademyStoreData,
  type AdminAuthSnapshot,
  type AdminSessionRecord,
  type AdmissionUpdatePatch,
  type CourseUpdatePatch,
  type DeletableEntityTable,
  type GalleryUpdatePatch,
  type HomepageUpdatePatch,
  type InquiryUpdatePatch,
  type ProjectUpdatePatch,
  type PublicAdmissionCreateInput,
  type PublicAdmissionCreateResult,
  type PublicInquiryCreateResult,
  type PublicReviewCreateResult,
  type ReviewUpdatePatch,
  type StoryUpdatePatch,
  type SuperAdminAccount,
  RATE_LIMIT_CLEANUP_INTERVAL_MS,
  RATE_LIMIT_MAX_WINDOW_MS,
  createEmptyStoreData,
  hydrateAboutContent,
  hydrateHomepageContent,
  hydrateMissingFields,
  hydrateSiteSettings,
} from './db-defaults.ts';
import { hashPassword, isValidEmail } from './security.ts';

export type {
  AcademyStoreData,
  AdminAuthSnapshot,
  AdminSessionRecord,
  DeletableEntityTable,
  SuperAdminAccount,
};
export { createEmptyStoreData, hydrateMissingFields };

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

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      timestamps_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_rate_limits_updated_at ON rate_limits(updated_at);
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
      `INSERT INTO site_config (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    );
    insertConfig.run('homepageContent', JSON.stringify(data.homepageContent), nowIso);
    insertConfig.run('aboutContent', JSON.stringify(data.aboutContent), nowIso);
    insertConfig.run('siteSettings', JSON.stringify(data.siteSettings), nowIso);
    insertConfig.run('websiteControls', JSON.stringify(data.siteSettings.controls), nowIso);
    insertConfig.run('seed_completed', 'true', nowIso);
    insertConfig.run('demo_seed_disabled', 'true', nowIso);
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

function runSqliteImmediate<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback failure
    }
    throw err;
  }
}

function isSqliteUniqueViolation(err: unknown, columnHint?: string): boolean {
  const sqliteErr = err as { code?: string; errstr?: string; message?: string } | null;
  if (!sqliteErr) return false;
  const msg = `${sqliteErr.code ?? ''} ${sqliteErr.errstr ?? ''} ${sqliteErr.message ?? ''}`.toLowerCase();
  if (!msg.includes('unique') && !msg.includes('constraint')) return false;
  return columnHint ? msg.includes(columnHint.toLowerCase()) : true;
}

function mapDbCourseRow(row: Record<string, unknown>): Course {
  return {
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
  };
}

function mapDbStoryRow(row: Record<string, unknown>): SuccessStory {
  return {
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
  };
}

function mapDbProjectRow(row: Record<string, unknown>): StudentProject {
  return {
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
  };
}

function mapDbReviewRow(row: Record<string, unknown>): StudentReview {
  return {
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
  };
}

function mapDbAdmissionRow(row: Record<string, unknown>): AdmissionApplication {
  return {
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
  };
}

function mapDbGalleryRow(row: Record<string, unknown>): GalleryItem {
  return {
    id: String(row.id),
    title: String(row.title),
    category: String(row.category) as GalleryCategory,
    caption: String(row.caption),
    imageUrl: String(row.image_url),
    createdAt: String(row.created_at),
    published: Boolean(row.published),
  };
}

function mapDbInquiryRow(row: Record<string, unknown>): ContactInquiry {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    subject: String(row.subject),
    message: String(row.message),
    submittedAt: String(row.submitted_at),
    status: String(row.status) as 'New' | 'Reviewed',
    ...(row.admin_reply ? { adminReply: String(row.admin_reply) } : {}),
    ...(row.replied_at ? { repliedAt: String(row.replied_at) } : {}),
  };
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
  const courses: Course[] = courseRows.map(mapDbCourseRow);

  const storyRows = db
    .prepare(`SELECT * FROM success_stories ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const stories: SuccessStory[] = storyRows.map(mapDbStoryRow);

  const projectRows = db
    .prepare(`SELECT * FROM student_projects ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const projects: StudentProject[] = projectRows.map(mapDbProjectRow);

  const reviewRows = db
    .prepare(`SELECT * FROM student_reviews ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const reviews: StudentReview[] = reviewRows.map(mapDbReviewRow);

  const admissionRows = db
    .prepare(`SELECT * FROM admissions ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const admissions: AdmissionApplication[] = admissionRows.map(mapDbAdmissionRow);

  const galleryRows = db
    .prepare(`SELECT * FROM gallery_items ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const gallery: GalleryItem[] = galleryRows.map(mapDbGalleryRow);

  const inquiryRows = db
    .prepare(`SELECT * FROM contact_inquiries ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const contactInquiries: ContactInquiry[] = inquiryRows.map(mapDbInquiryRow);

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

async function initializeSqliteDatabase(db: DatabaseSync): Promise<void> {
  const nowIso = new Date().toISOString();
  const seedFlag = db
    .prepare(`SELECT value_json FROM site_config WHERE key = 'seed_completed'`)
    .get() as { value_json: string } | undefined;
  const row = db.prepare(`SELECT COUNT(*) AS cnt FROM site_config`).get() as { cnt: number };
  const adminCountRow = db.prepare(`SELECT COUNT(*) AS cnt FROM admin_users`).get() as { cnt: number };
  const coursesCountRow = db.prepare(`SELECT COUNT(*) AS cnt FROM courses`).get() as { cnt: number };

  const adminCount = Number(adminCountRow.cnt);
  const alreadyInitialized =
    Boolean(seedFlag) ||
    Number(row.cnt) > 0 ||
    adminCount > 0 ||
    Number(coursesCountRow.cnt) > 0;

  if (!alreadyInitialized && fs.existsSync(LEGACY_STORE_FILE_PATH)) {
    const content = await fsPromises.readFile(LEGACY_STORE_FILE_PATH, 'utf8');
    const parsed = JSON.parse(content) as Partial<AcademyStoreData>;
    writeAllToDb(db, hydrateMissingFields(parsed));
  } else {
    const defaults = createEmptyStoreData();
    const insertConfigIfMissing = db.prepare(
      `INSERT OR IGNORE INTO site_config (key, value_json, updated_at) VALUES (?, ?, ?)`
    );
    insertConfigIfMissing.run('homepageContent', JSON.stringify(defaults.homepageContent), nowIso);
    insertConfigIfMissing.run('aboutContent', JSON.stringify(defaults.aboutContent), nowIso);
    insertConfigIfMissing.run('siteSettings', JSON.stringify(defaults.siteSettings), nowIso);
    insertConfigIfMissing.run('websiteControls', JSON.stringify(defaults.siteSettings.controls), nowIso);
    insertConfigIfMissing.run('seed_completed', 'true', nowIso);
    insertConfigIfMissing.run('demo_seed_disabled', 'true', nowIso);
  }

  const currentAdminCount = Number(
    (db.prepare(`SELECT COUNT(*) AS cnt FROM admin_users`).get() as { cnt: number }).cnt
  );

  if (currentAdminCount > 0) {
    db.prepare(
      `INSERT OR IGNORE INTO site_config (key, value_json, updated_at) VALUES (?, ?, ?)`
    ).run('super_admin_initialized', 'true', nowIso);
  } else {
    // Support optional host-configured environment bootstrap for Super Admin if none exists yet
    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envPass = process.env.ADMIN_INITIAL_PASSWORD;
    if (envEmail && envPass && isValidEmail(envEmail) && envPass.length >= 8) {
      const adminRecord: SuperAdminAccount = {
        id: 'super-admin-1',
        email: envEmail,
        passwordHash: await hashPassword(envPass),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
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

export function readSiteSettingsFromDb(db: DatabaseSync): SiteSettings {
  const row = db
    .prepare(`SELECT value_json FROM site_config WHERE key = 'siteSettings' LIMIT 1`)
    .get() as { value_json?: string } | undefined;
  return hydrateSiteSettings(row?.value_json ? parseJsonSafe<Partial<SiteSettings>>(row.value_json, {}) : {});
}

export function readHomepageContentFromDb(db: DatabaseSync): HomepageContent {
  const row = db
    .prepare(`SELECT value_json FROM site_config WHERE key = 'homepageContent' LIMIT 1`)
    .get() as { value_json?: string } | undefined;
  return hydrateHomepageContent(row?.value_json ? parseJsonSafe<Partial<HomepageContent>>(row.value_json, {}) : {});
}

export function readAboutContentFromDb(db: DatabaseSync): AboutContent {
  const row = db
    .prepare(`SELECT value_json FROM site_config WHERE key = 'aboutContent' LIMIT 1`)
    .get() as { value_json?: string } | undefined;
  return hydrateAboutContent(row?.value_json ? parseJsonSafe<Partial<AboutContent>>(row.value_json, {}) : {});
}

export function readCoursesFromDb(db: DatabaseSync): Course[] {
  const rows = db.prepare(`SELECT * FROM courses ORDER BY sort_order ASC`).all() as Array<Record<string, unknown>>;
  return rows.map(mapDbCourseRow);
}

export function readCourseByIdFromDb(db: DatabaseSync, id: string): Course | null {
  const row = db.prepare(`SELECT * FROM courses WHERE id = ? LIMIT 1`).get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapDbCourseRow(row) : null;
}

export function readCourseBySlugOrIdFromDb(db: DatabaseSync, slugOrId: string): Course | null {
  const row = db
    .prepare(`SELECT * FROM courses WHERE published = 1 AND (slug = ? OR id = ?) LIMIT 1`)
    .get(slugOrId, slugOrId) as Record<string, unknown> | undefined;
  return row ? mapDbCourseRow(row) : null;
}

export function readStoriesFromDb(db: DatabaseSync): SuccessStory[] {
  const rows = db
    .prepare(`SELECT * FROM success_stories ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapDbStoryRow);
}

export function readStoryByIdFromDb(db: DatabaseSync, id: string): SuccessStory | null {
  const row = db.prepare(`SELECT * FROM success_stories WHERE id = ? LIMIT 1`).get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapDbStoryRow(row) : null;
}

export function readProjectsFromDb(db: DatabaseSync): StudentProject[] {
  const rows = db
    .prepare(`SELECT * FROM student_projects ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapDbProjectRow);
}

export function readProjectByIdFromDb(db: DatabaseSync, id: string): StudentProject | null {
  const row = db.prepare(`SELECT * FROM student_projects WHERE id = ? LIMIT 1`).get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapDbProjectRow(row) : null;
}

export function readReviewsFromDb(db: DatabaseSync): StudentReview[] {
  const rows = db
    .prepare(`SELECT * FROM student_reviews ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapDbReviewRow);
}

export function readReviewByIdFromDb(db: DatabaseSync, id: string): StudentReview | null {
  const row = db.prepare(`SELECT * FROM student_reviews WHERE id = ? LIMIT 1`).get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapDbReviewRow(row) : null;
}

export function readGalleryFromDb(db: DatabaseSync): GalleryItem[] {
  const rows = db
    .prepare(`SELECT * FROM gallery_items ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapDbGalleryRow);
}

export function readGalleryItemByIdFromDb(db: DatabaseSync, id: string): GalleryItem | null {
  const row = db.prepare(`SELECT * FROM gallery_items WHERE id = ? LIMIT 1`).get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapDbGalleryRow(row) : null;
}

export function readAdmissionsFromDb(db: DatabaseSync): AdmissionApplication[] {
  const rows = db
    .prepare(`SELECT * FROM admissions ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapDbAdmissionRow);
}

export function readAdmissionByIdFromDb(db: DatabaseSync, id: string): AdmissionApplication | null {
  const row = db.prepare(`SELECT * FROM admissions WHERE id = ? LIMIT 1`).get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapDbAdmissionRow(row) : null;
}

export function readInquiriesFromDb(db: DatabaseSync): ContactInquiry[] {
  const rows = db
    .prepare(`SELECT * FROM contact_inquiries ORDER BY sort_order ASC`)
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapDbInquiryRow);
}

export function readInquiryByIdFromDb(db: DatabaseSync, id: string): ContactInquiry | null {
  const row = db.prepare(`SELECT * FROM contact_inquiries WHERE id = ? LIMIT 1`).get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapDbInquiryRow(row) : null;
}

function ensureCourseCategoryInDbTx(db: DatabaseSync, category: string): void {
  const trimmed = category.trim();
  if (!trimmed) return;
  const settings = readSiteSettingsFromDb(db);
  if (settings.courseCategories.includes(trimmed)) return;
  const nextSettings: SiteSettings = {
    ...settings,
    courseCategories: [...settings.courseCategories, trimmed],
  };
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO site_config (key, value_json, updated_at)
     VALUES ('siteSettings', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
  ).run(JSON.stringify(nextSettings), nowIso);
}

function generateCandidateAdmissionCodeDb(attempt: number): string {
  const year = new Date().getFullYear();
  if (attempt < 6) {
    return `PMS-${year}-${crypto.randomInt(1050, 10000)}`;
  }
  return `PMS-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function createPublicAdmissionInDb(
  db: DatabaseSync,
  input: PublicAdmissionCreateInput
): PublicAdmissionCreateResult {
  return runSqliteImmediate(db, () => {
    const settings = readSiteSettingsFromDb(db);
    if (!settings.controls.showAdmissionForm || !settings.admissionsOpen) {
      return { status: 'disabled' } as const;
    }

    const courseRow = db
      .prepare(`SELECT id, title, published FROM courses WHERE id = ? LIMIT 1`)
      .get(input.courseId) as { id: string; title: string; published: number } | undefined;

    if (!courseRow || !courseRow.published) {
      return { status: 'course_unavailable' } as const;
    }

    const normalizedEmail = input.email.trim().toLowerCase();
    const normalizedPhoneDigits = input.whatsappNumber.replace(/\D/g, '');
    const activeSameDay = db
      .prepare(
        `SELECT email, whatsapp_number
         FROM admissions
         WHERE course_id = ?
           AND submitted_at = ?
           AND status NOT IN ('Rejected', 'Archived')`
      )
      .all(courseRow.id, input.submittedAt) as Array<{ email: string; whatsapp_number: string }>;
    const isDuplicate = activeSameDay.some(
      (row) =>
        row.email.trim().toLowerCase() === normalizedEmail ||
        (normalizedPhoneDigits.length > 0 &&
          row.whatsapp_number.replace(/\D/g, '') === normalizedPhoneDigits)
    );
    if (isDuplicate) {
      return { status: 'duplicate' } as const;
    }

    const nextSortOrderRow = db
      .prepare(`SELECT COALESCE(MIN(sort_order) - 1, 0) AS next_sort FROM admissions`)
      .get() as { next_sort: number };
    const nextSortOrder = Number(nextSortOrderRow.next_sort);

    for (let attempt = 0; attempt < 8; attempt++) {
      const referenceCode = generateCandidateAdmissionCodeDb(attempt);
      try {
        db.prepare(
          `INSERT INTO admissions (
            id, sort_order, reference_code, full_name, father_name, whatsapp_number, email,
            city, course_id, course_title, education_qualification, preferred_timing,
            study_mode, additional_message, submitted_at, status, admin_notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', NULL)`
        ).run(
          input.id,
          nextSortOrder,
          referenceCode,
          input.fullName,
          input.fatherName,
          input.whatsappNumber,
          input.email,
          input.city,
          courseRow.id,
          courseRow.title,
          input.educationQualification,
          input.preferredTiming,
          input.studyMode,
          input.additionalMessage,
          input.submittedAt
        );
        const created = db
          .prepare(`SELECT * FROM admissions WHERE id = ? LIMIT 1`)
          .get(input.id) as Record<string, unknown>;
        return { status: 'created', record: mapDbAdmissionRow(created) } as const;
      } catch (err) {
        if (isSqliteUniqueViolation(err, 'reference_code') && attempt < 7) {
          continue;
        }
        throw err;
      }
    }

    throw new Error('Failed to generate unique admission reference code.');
  });
}

export function createPublicReviewInDb(
  db: DatabaseSync,
  record: StudentReview
): PublicReviewCreateResult {
  return runSqliteImmediate(db, () => {
    const settings = readSiteSettingsFromDb(db);
    if (!settings.controls.showReviewsSection || !settings.allowReviewSubmissions) {
      return { status: 'disabled' } as const;
    }
    const existingDup = db
      .prepare(
        `SELECT id FROM student_reviews
         WHERE LOWER(TRIM(student_name)) = LOWER(TRIM(?))
           AND LOWER(COALESCE(TRIM(course_name), '')) = LOWER(COALESCE(TRIM(?), ''))
           AND LOWER(TRIM(review_text)) = LOWER(TRIM(?))
         LIMIT 1`
      )
      .get(record.studentName, record.courseName ?? null, record.reviewText) as
      | { id: string }
      | undefined;
    if (existingDup) {
      return { status: 'duplicate' } as const;
    }
    const nextSortOrder = Number(
      (
        db
          .prepare(`SELECT COALESCE(MIN(sort_order) - 1, 0) AS next_sort FROM student_reviews`)
          .get() as { next_sort: number }
      ).next_sort
    );
    db.prepare(
      `INSERT INTO student_reviews (
        id, sort_order, student_name, initials, course_name, rating, review_text,
        review_date, status, featured, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      record.id,
      nextSortOrder,
      record.studentName,
      record.initials,
      record.courseName ?? null,
      record.rating,
      record.reviewText,
      record.reviewDate,
      record.status,
      record.featured ? 1 : 0,
      record.published && record.status === 'approved' ? 1 : 0
    );
    const created = db
      .prepare(`SELECT * FROM student_reviews WHERE id = ? LIMIT 1`)
      .get(record.id) as Record<string, unknown>;
    return { status: 'created', record: mapDbReviewRow(created) } as const;
  });
}

export function createPublicInquiryInDb(
  db: DatabaseSync,
  record: ContactInquiry
): PublicInquiryCreateResult {
  return runSqliteImmediate(db, () => {
    const settings = readSiteSettingsFromDb(db);
    if (!settings.controls.showContactSection || !settings.allowContactSubmissions) {
      return { status: 'disabled' } as const;
    }
    const existingDup = db
      .prepare(
        `SELECT id FROM contact_inquiries
         WHERE LOWER(email) = LOWER(?)
           AND LOWER(TRIM(subject)) = LOWER(TRIM(?))
           AND LOWER(TRIM(message)) = LOWER(TRIM(?))
           AND submitted_at = ?
         LIMIT 1`
      )
      .get(record.email, record.subject, record.message, record.submittedAt) as
      | { id: string }
      | undefined;
    if (existingDup) {
      return { status: 'duplicate' } as const;
    }
    const nextSortOrder = Number(
      (
        db
          .prepare(`SELECT COALESCE(MIN(sort_order) - 1, 0) AS next_sort FROM contact_inquiries`)
          .get() as { next_sort: number }
      ).next_sort
    );
    db.prepare(
      `INSERT INTO contact_inquiries (
        id, sort_order, name, email, subject, message, submitted_at, status, admin_reply, replied_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      record.id,
      nextSortOrder,
      record.name,
      record.email,
      record.subject,
      record.message,
      record.submittedAt,
      record.status,
      record.adminReply ?? null,
      record.repliedAt ?? null
    );
    const created = db
      .prepare(`SELECT * FROM contact_inquiries WHERE id = ? LIMIT 1`)
      .get(record.id) as Record<string, unknown>;
    return { status: 'created', record: mapDbInquiryRow(created) } as const;
  });
}

export function createCourseInDb(
  db: DatabaseSync,
  course: Omit<Course, 'slug'>,
  slugPrefix: string
): Course {
  return runSqliteImmediate(db, () => {
    const nextSortOrder = Number(
      (
        db
          .prepare(`SELECT COALESCE(MIN(sort_order) - 1, 0) AS next_sort FROM courses`)
          .get() as { next_sort: number }
      ).next_sort
    );
    for (let attempt = 0; attempt < 5; attempt++) {
      const slug = `${slugPrefix}-${crypto.randomUUID().slice(0, 4)}`;
      try {
        db.prepare(
          `INSERT INTO courses (
            id, sort_order, slug, title, category, short_description, full_description,
            duration, fee, level, schedule, format, visual_theme, image_url, featured,
            outcomes_json, curriculum_json, published
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          course.id,
          nextSortOrder,
          slug,
          course.title,
          course.category,
          course.shortDescription,
          course.fullDescription,
          course.duration,
          course.fee,
          course.level,
          course.schedule,
          course.format,
          course.visualTheme,
          course.imageUrl ?? null,
          course.featured ? 1 : 0,
          JSON.stringify(course.outcomes ?? []),
          JSON.stringify(course.curriculum ?? []),
          course.published ? 1 : 0
        );
        ensureCourseCategoryInDbTx(db, course.category);
        const created = db
          .prepare(`SELECT * FROM courses WHERE id = ? LIMIT 1`)
          .get(course.id) as Record<string, unknown>;
        return mapDbCourseRow(created);
      } catch (err) {
        if (isSqliteUniqueViolation(err, 'slug') && attempt < 4) {
          continue;
        }
        throw err;
      }
    }
    throw new Error('Failed to create course with unique slug.');
  });
}

export function updateCourseInDb(
  db: DatabaseSync,
  id: string,
  patch: CourseUpdatePatch
): Course | null {
  return runSqliteImmediate(db, () => {
    const assignments: string[] = [];
    const params: Array<string | number | null> = [];
    const push = (col: string, val: string | number | null) => {
      assignments.push(`${col} = ?`);
      params.push(val);
    };

    if (patch.title !== undefined) push('title', patch.title);
    if (patch.category !== undefined) push('category', patch.category);
    if (patch.shortDescription !== undefined) push('short_description', patch.shortDescription);
    if (patch.fullDescription !== undefined) push('full_description', patch.fullDescription);
    if (patch.duration !== undefined) push('duration', patch.duration);
    if (patch.fee !== undefined) push('fee', patch.fee);
    if (patch.level !== undefined) push('level', patch.level);
    if (patch.schedule !== undefined) push('schedule', patch.schedule);
    if (patch.format !== undefined) push('format', patch.format);
    if (patch.visualTheme !== undefined) push('visual_theme', patch.visualTheme);
    if (patch.imageUrl !== undefined) push('image_url', patch.imageUrl);
    if (patch.featured !== undefined) push('featured', patch.featured ? 1 : 0);
    if (patch.outcomes !== undefined) push('outcomes_json', JSON.stringify(patch.outcomes));
    if (patch.curriculum !== undefined) push('curriculum_json', JSON.stringify(patch.curriculum));
    if (patch.published !== undefined) push('published', patch.published ? 1 : 0);

    if (assignments.length === 0) {
      return readCourseByIdFromDb(db, id);
    }

    params.push(id);
    const res = db
      .prepare(`UPDATE courses SET ${assignments.join(', ')} WHERE id = ?`)
      .run(...params);
    if (Number(res.changes) === 0) return null;

    if (patch.category) {
      ensureCourseCategoryInDbTx(db, patch.category);
    }
    return readCourseByIdFromDb(db, id);
  });
}

export function updateAdmissionInDb(
  db: DatabaseSync,
  id: string,
  patch: AdmissionUpdatePatch
): AdmissionApplication | null {
  return runSqliteImmediate(db, () => {
    const assignments: string[] = [];
    const params: Array<string | null> = [];
    if (patch.status !== undefined) {
      assignments.push('status = ?');
      params.push(patch.status);
    }
    if (patch.adminNotes !== undefined) {
      assignments.push('admin_notes = ?');
      params.push(patch.adminNotes);
    }
    if (assignments.length === 0) {
      return readAdmissionByIdFromDb(db, id);
    }
    params.push(id);
    const res = db
      .prepare(`UPDATE admissions SET ${assignments.join(', ')} WHERE id = ?`)
      .run(...params);
    if (Number(res.changes) === 0) return null;
    return readAdmissionByIdFromDb(db, id);
  });
}

export function createStoryInDb(db: DatabaseSync, story: SuccessStory): SuccessStory {
  return runSqliteImmediate(db, () => {
    const nextSortOrder = Number(
      (
        db
          .prepare(`SELECT COALESCE(MIN(sort_order) - 1, 0) AS next_sort FROM success_stories`)
          .get() as { next_sort: number }
      ).next_sort
    );
    db.prepare(
      `INSERT INTO success_stories (
        id, sort_order, student_name, initials, avatar_tone, photo_url, featured,
        course_completed, cohort, achievement, current_role, short_testimonial,
        full_story, before_text, outcome_text, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      story.id,
      nextSortOrder,
      story.studentName,
      story.initials,
      story.avatarTone,
      story.photoUrl ?? null,
      story.featured ? 1 : 0,
      story.courseCompleted,
      story.cohort,
      story.achievement,
      story.currentRole,
      story.shortTestimonial,
      story.fullStory,
      story.beforeAfter?.before ?? '',
      story.beforeAfter?.outcome ?? '',
      story.published ? 1 : 0
    );
    return readStoryByIdFromDb(db, story.id)!;
  });
}

export function updateStoryInDb(
  db: DatabaseSync,
  id: string,
  patch: StoryUpdatePatch
): SuccessStory | null {
  return runSqliteImmediate(db, () => {
    const assignments: string[] = [];
    const params: Array<string | number | null> = [];
    const push = (col: string, val: string | number | null) => {
      assignments.push(`${col} = ?`);
      params.push(val);
    };

    if (patch.studentName !== undefined) push('student_name', patch.studentName);
    if (patch.initials !== undefined) push('initials', patch.initials);
    if (patch.avatarTone !== undefined) push('avatar_tone', patch.avatarTone);
    if (patch.photoUrl !== undefined) push('photo_url', patch.photoUrl);
    if (patch.featured !== undefined) push('featured', patch.featured ? 1 : 0);
    if (patch.courseCompleted !== undefined) push('course_completed', patch.courseCompleted);
    if (patch.cohort !== undefined) push('cohort', patch.cohort);
    if (patch.currentRole !== undefined) push('current_role', patch.currentRole);
    if (patch.achievement !== undefined) push('achievement', patch.achievement);
    if (patch.shortTestimonial !== undefined) push('short_testimonial', patch.shortTestimonial);
    if (patch.fullStory !== undefined) push('full_story', patch.fullStory);
    if (patch.beforeAfter?.before) push('before_text', patch.beforeAfter.before);
    if (patch.beforeAfter?.outcome) push('outcome_text', patch.beforeAfter.outcome);
    if (patch.published !== undefined) push('published', patch.published ? 1 : 0);

    if (assignments.length === 0) {
      return readStoryByIdFromDb(db, id);
    }

    params.push(id);
    const res = db
      .prepare(`UPDATE success_stories SET ${assignments.join(', ')} WHERE id = ?`)
      .run(...params);
    if (Number(res.changes) === 0) return null;
    return readStoryByIdFromDb(db, id);
  });
}

export function createProjectInDb(db: DatabaseSync, project: StudentProject): StudentProject {
  return runSqliteImmediate(db, () => {
    const nextSortOrder = Number(
      (
        db
          .prepare(`SELECT COALESCE(MIN(sort_order) - 1, 0) AS next_sort FROM student_projects`)
          .get() as { next_sort: number }
      ).next_sort
    );
    db.prepare(
      `INSERT INTO student_projects (
        id, sort_order, title, student_author, category, description, technologies_json,
        live_url, github_url, screenshot_url, visual_scheme, highlights_json, featured, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      project.id,
      nextSortOrder,
      project.title,
      project.studentAuthor,
      project.category,
      project.description,
      JSON.stringify(project.technologies ?? []),
      project.liveUrl,
      project.githubUrl ?? null,
      project.screenshotUrl ?? null,
      project.visualScheme,
      JSON.stringify(project.highlights ?? []),
      project.featured ? 1 : 0,
      project.published ? 1 : 0
    );
    return readProjectByIdFromDb(db, project.id)!;
  });
}

export function updateProjectInDb(
  db: DatabaseSync,
  id: string,
  patch: ProjectUpdatePatch
): StudentProject | null {
  return runSqliteImmediate(db, () => {
    const assignments: string[] = [];
    const params: Array<string | number | null> = [];
    const push = (col: string, val: string | number | null) => {
      assignments.push(`${col} = ?`);
      params.push(val);
    };

    if (patch.title !== undefined) push('title', patch.title);
    if (patch.studentAuthor !== undefined) push('student_author', patch.studentAuthor);
    if (patch.category !== undefined) push('category', patch.category);
    if (patch.description !== undefined) push('description', patch.description);
    if (patch.technologies !== undefined) push('technologies_json', JSON.stringify(patch.technologies));
    if (patch.liveUrl !== undefined) push('live_url', patch.liveUrl);
    if (patch.githubUrl !== undefined) push('github_url', patch.githubUrl);
    if (patch.screenshotUrl !== undefined) push('screenshot_url', patch.screenshotUrl);
    if (patch.visualScheme !== undefined) push('visual_scheme', patch.visualScheme);
    if (patch.highlights !== undefined) push('highlights_json', JSON.stringify(patch.highlights));
    if (patch.featured !== undefined) push('featured', patch.featured ? 1 : 0);
    if (patch.published !== undefined) push('published', patch.published ? 1 : 0);

    if (assignments.length === 0) {
      return readProjectByIdFromDb(db, id);
    }

    params.push(id);
    const res = db
      .prepare(`UPDATE student_projects SET ${assignments.join(', ')} WHERE id = ?`)
      .run(...params);
    if (Number(res.changes) === 0) return null;
    return readProjectByIdFromDb(db, id);
  });
}

export function createAdminReviewInDb(db: DatabaseSync, review: StudentReview): StudentReview {
  return runSqliteImmediate(db, () => {
    const nextSortOrder = Number(
      (
        db
          .prepare(`SELECT COALESCE(MIN(sort_order) - 1, 0) AS next_sort FROM student_reviews`)
          .get() as { next_sort: number }
      ).next_sort
    );
    db.prepare(
      `INSERT INTO student_reviews (
        id, sort_order, student_name, initials, course_name, rating, review_text,
        review_date, status, featured, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      review.id,
      nextSortOrder,
      review.studentName,
      review.initials,
      review.courseName ?? null,
      review.rating,
      review.reviewText,
      review.reviewDate,
      review.status,
      review.featured ? 1 : 0,
      review.status === 'approved' && review.published ? 1 : 0
    );
    const created = db
      .prepare(`SELECT * FROM student_reviews WHERE id = ? LIMIT 1`)
      .get(review.id) as Record<string, unknown>;
    return mapDbReviewRow(created);
  });
}

export function updateReviewInDb(
  db: DatabaseSync,
  id: string,
  patch: ReviewUpdatePatch
): StudentReview | null {
  return runSqliteImmediate(db, () => {
    const row = db
      .prepare(`SELECT * FROM student_reviews WHERE id = ? LIMIT 1`)
      .get(id) as Record<string, unknown> | undefined;
    if (!row) return null;
    const current = mapDbReviewRow(row);

    let nextStatus: ReviewModerationStatus = current.status;
    let nextPublished = current.published;

    if (patch.status !== undefined && patch.published !== undefined) {
      nextStatus = patch.status;
      nextPublished = patch.status === 'approved' ? Boolean(patch.published) : false;
    } else if (patch.status !== undefined) {
      nextStatus = patch.status;
      nextPublished = patch.status === 'approved';
    } else if (patch.published !== undefined) {
      nextPublished = current.status === 'approved' ? Boolean(patch.published) : false;
    }

    const assignments: string[] = ['status = ?', 'published = ?'];
    const params: Array<string | number | null> = [nextStatus, nextPublished ? 1 : 0];
    const push = (col: string, val: string | number | null) => {
      assignments.push(`${col} = ?`);
      params.push(val);
    };

    if (patch.studentName !== undefined) push('student_name', patch.studentName);
    if (patch.initials !== undefined) push('initials', patch.initials);
    if (patch.courseName !== undefined) push('course_name', patch.courseName);
    if (patch.rating !== undefined) push('rating', patch.rating);
    if (patch.reviewText !== undefined) push('review_text', patch.reviewText);
    if (patch.reviewDate !== undefined) push('review_date', patch.reviewDate);
    if (patch.featured !== undefined) push('featured', patch.featured ? 1 : 0);

    params.push(id);
    db.prepare(`UPDATE student_reviews SET ${assignments.join(', ')} WHERE id = ?`).run(...params);
    const updated = db
      .prepare(`SELECT * FROM student_reviews WHERE id = ? LIMIT 1`)
      .get(id) as Record<string, unknown>;
    return mapDbReviewRow(updated);
  });
}

export function moderateReviewInDb(
  db: DatabaseSync,
  id: string,
  status: ReviewModerationStatus,
  published: boolean
): StudentReview | null {
  const safePublished = status === 'approved' ? Boolean(published) : false;
  return runSqliteImmediate(db, () => {
    const res = db
      .prepare(`UPDATE student_reviews SET status = ?, published = ? WHERE id = ?`)
      .run(status, safePublished ? 1 : 0, id);
    if (Number(res.changes) === 0) return null;
    const updated = db
      .prepare(`SELECT * FROM student_reviews WHERE id = ? LIMIT 1`)
      .get(id) as Record<string, unknown>;
    return mapDbReviewRow(updated);
  });
}

export function createGalleryItemInDb(db: DatabaseSync, item: GalleryItem): GalleryItem {
  return runSqliteImmediate(db, () => {
    const nextSortOrder = Number(
      (
        db
          .prepare(`SELECT COALESCE(MIN(sort_order) - 1, 0) AS next_sort FROM gallery_items`)
          .get() as { next_sort: number }
      ).next_sort
    );
    db.prepare(
      `INSERT INTO gallery_items (
        id, sort_order, title, category, caption, image_url, created_at, published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      item.id,
      nextSortOrder,
      item.title,
      item.category,
      item.caption,
      item.imageUrl,
      item.createdAt,
      item.published ? 1 : 0
    );
    return readGalleryItemByIdFromDb(db, item.id)!;
  });
}

export function updateGalleryItemInDb(
  db: DatabaseSync,
  id: string,
  patch: GalleryUpdatePatch
): GalleryItem | null {
  return runSqliteImmediate(db, () => {
    const assignments: string[] = [];
    const params: Array<string | number | null> = [];
    const push = (col: string, val: string | number | null) => {
      assignments.push(`${col} = ?`);
      params.push(val);
    };

    if (patch.title !== undefined) push('title', patch.title);
    if (patch.category !== undefined) push('category', patch.category);
    if (patch.caption !== undefined) push('caption', patch.caption);
    if (patch.imageUrl !== undefined) push('image_url', patch.imageUrl);
    if (patch.published !== undefined) push('published', patch.published ? 1 : 0);

    if (assignments.length === 0) {
      return readGalleryItemByIdFromDb(db, id);
    }

    params.push(id);
    const res = db
      .prepare(`UPDATE gallery_items SET ${assignments.join(', ')} WHERE id = ?`)
      .run(...params);
    if (Number(res.changes) === 0) return null;
    return readGalleryItemByIdFromDb(db, id);
  });
}

export function updateInquiryInDb(
  db: DatabaseSync,
  id: string,
  patch: InquiryUpdatePatch
): ContactInquiry | null {
  return runSqliteImmediate(db, () => {
    const assignments: string[] = [];
    const params: Array<string | null> = [];
    const push = (col: string, val: string | null) => {
      assignments.push(`${col} = ?`);
      params.push(val);
    };

    if (patch.adminReply !== undefined) {
      push('admin_reply', patch.adminReply);
      if (patch.adminReply) {
        push('replied_at', patch.repliedAt ?? new Date().toISOString().split('T')[0]);
        push('status', patch.status ?? 'Reviewed');
      } else {
        push('replied_at', null);
        if (patch.status !== undefined) {
          push('status', patch.status);
        }
      }
    } else if (patch.status !== undefined) {
      push('status', patch.status);
    }

    if (assignments.length === 0) {
      return readInquiryByIdFromDb(db, id);
    }

    params.push(id);
    const res = db
      .prepare(`UPDATE contact_inquiries SET ${assignments.join(', ')} WHERE id = ?`)
      .run(...params);
    if (Number(res.changes) === 0) return null;
    return readInquiryByIdFromDb(db, id);
  });
}

export function updateHomepageContentInDb(
  db: DatabaseSync,
  patch: HomepageUpdatePatch
): HomepageContent {
  return runSqliteImmediate(db, () => {
    const current = readHomepageContentFromDb(db);
    const { promoBanner, clearHeroImageUrl, ...topPatch } = patch;
    const nextHome: HomepageContent = hydrateHomepageContent({
      ...current,
      ...topPatch,
      ...(clearHeroImageUrl ? { heroImageUrl: '' } : {}),
      ...(promoBanner
        ? {
            promoBanner: {
              ...current.promoBanner,
              ...promoBanner,
            },
          }
        : {}),
    });
    const nowIso = new Date().toISOString();
    db.prepare(
      `INSERT INTO site_config (key, value_json, updated_at)
       VALUES ('homepageContent', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(JSON.stringify(nextHome), nowIso);
    return nextHome;
  });
}

export function updateAboutContentInDb(
  db: DatabaseSync,
  patch: AboutUpdatePatch
): AboutContent {
  return runSqliteImmediate(db, () => {
    const current = readAboutContentFromDb(db);
    const { sectionVisibility, clearShowcaseImageUrl, ...topPatch } = patch;
    const nextAbout: AboutContent = hydrateAboutContent({
      ...current,
      ...topPatch,
      ...(clearShowcaseImageUrl ? { showcaseImageUrl: '' } : {}),
      ...(sectionVisibility
        ? {
            sectionVisibility: {
              ...current.sectionVisibility,
              ...sectionVisibility,
            },
          }
        : {}),
    });
    const nowIso = new Date().toISOString();
    db.prepare(
      `INSERT INTO site_config (key, value_json, updated_at)
       VALUES ('aboutContent', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(JSON.stringify(nextAbout), nowIso);
    return nextAbout;
  });
}

export function updateSiteSettingsInDb(
  db: DatabaseSync,
  patch: Partial<SiteSettings>
): SiteSettings {
  return runSqliteImmediate(db, () => {
    const current = readSiteSettingsFromDb(db);
    const { controls: _ignoredControls, ...topPatch } = patch;
    const nextSettings = hydrateSiteSettings({
      ...current,
      ...topPatch,
      controls:
        typeof patch.admissionsOpen === 'boolean'
          ? {
              ...current.controls,
              showAdmissionForm: patch.admissionsOpen,
            }
          : current.controls,
    });
    const nowIso = new Date().toISOString();
    const upsertConfig = db.prepare(
      `INSERT INTO site_config (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    );
    upsertConfig.run('siteSettings', JSON.stringify(nextSettings), nowIso);
    upsertConfig.run('websiteControls', JSON.stringify(nextSettings.controls), nowIso);
    return nextSettings;
  });
}

export function updateWebsiteControlsInDb(
  db: DatabaseSync,
  patch: Partial<WebsiteControls>
): WebsiteControls {
  return runSqliteImmediate(db, () => {
    const current = readSiteSettingsFromDb(db);
    const nextControls: WebsiteControls = {
      ...current.controls,
      ...patch,
    };
    const nextSettings: SiteSettings = {
      ...current,
      admissionsOpen: nextControls.showAdmissionForm,
      controls: nextControls,
    };
    const nowIso = new Date().toISOString();
    const upsertConfig = db.prepare(
      `INSERT INTO site_config (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    );
    upsertConfig.run('siteSettings', JSON.stringify(nextSettings), nowIso);
    upsertConfig.run('websiteControls', JSON.stringify(nextControls), nowIso);
    return nextControls;
  });
}

export function checkRateLimitInDb(
  db: DatabaseSync,
  key: string,
  windowMs: number,
  maxAttempts: number
): { allowed: boolean; retryAfterSec: number } {
  return runSqliteImmediate(db, () => {
    const now = Date.now();
    const cutoff = now - windowMs;
    const existing = db
      .prepare(`SELECT timestamps_json FROM rate_limits WHERE key = ? LIMIT 1`)
      .get(key) as { timestamps_json?: string } | undefined;

    let timestamps: number[] = [];
    if (existing?.timestamps_json) {
      const parsed = parseJsonSafe<unknown>(existing.timestamps_json, []);
      if (Array.isArray(parsed)) {
        timestamps = parsed
          .filter((t): t is number => typeof t === 'number' && t > cutoff)
          .sort((a, b) => a - b);
      }
    }

    if (timestamps.length >= maxAttempts) {
      const oldest = timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      db.prepare(
        `INSERT INTO rate_limits (key, timestamps_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET timestamps_json = excluded.timestamps_json, updated_at = excluded.updated_at`
      ).run(key, JSON.stringify(timestamps), now);
      return { allowed: false, retryAfterSec };
    }

    timestamps.push(now);
    db.prepare(
      `INSERT INTO rate_limits (key, timestamps_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET timestamps_json = excluded.timestamps_json, updated_at = excluded.updated_at`
    ).run(key, JSON.stringify(timestamps), now);
    return { allowed: true, retryAfterSec: 0 };
  });
}

export function resetRateLimitInDb(db: DatabaseSync, key: string): void {
  runSqliteImmediate(db, () => {
    db.prepare(`DELETE FROM rate_limits WHERE key = ?`).run(key);
  });
}

export function cleanupExpiredRateLimitsInDb(
  db: DatabaseSync,
  maxAgeMs: number = RATE_LIMIT_MAX_WINDOW_MS,
  now: number = Date.now()
): number {
  const safeMaxAgeMs = Math.max(1000, Math.floor(maxAgeMs));
  const expiryCutoff = Math.floor(now) - safeMaxAgeMs;
  return runSqliteImmediate(db, () => {
    const res = db
      .prepare(`DELETE FROM rate_limits WHERE updated_at <= ?`)
      .run(expiryCutoff);
    return Number(res.changes ?? 0);
  });
}

export function cleanupExpiredRateLimitsIfDueInDb(
  db: DatabaseSync,
  intervalMs: number = RATE_LIMIT_CLEANUP_INTERVAL_MS,
  maxAgeMs: number = RATE_LIMIT_MAX_WINDOW_MS,
  now: number = Date.now()
): { ran: boolean; deletedCount: number } {
  const safeIntervalMs = Math.max(1000, Math.floor(intervalMs));
  const safeMaxAgeMs = Math.max(1000, Math.floor(maxAgeMs));
  const safeNow = Math.floor(now);
  const claimThreshold = safeNow - safeIntervalMs;
  const expiryCutoff = safeNow - safeMaxAgeMs;
  const nowIso = new Date(safeNow).toISOString();

  return runSqliteImmediate(db, () => {
    const existing = db
      .prepare(`SELECT value_json FROM site_config WHERE key = 'rate_limits_last_cleanup_at' LIMIT 1`)
      .get() as { value_json?: string } | undefined;

    const lastRunAt =
      existing?.value_json && /^\d+$/.test(existing.value_json)
        ? Number(existing.value_json)
        : 0;

    if (existing && lastRunAt > claimThreshold) {
      return { ran: false, deletedCount: 0 };
    }

    db.prepare(
      `INSERT INTO site_config (key, value_json, updated_at)
       VALUES ('rate_limits_last_cleanup_at', ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value_json = excluded.value_json,
         updated_at = excluded.updated_at`
    ).run(String(safeNow), nowIso);

    const res = db
      .prepare(`DELETE FROM rate_limits WHERE updated_at <= ?`)
      .run(expiryCutoff);

    return { ran: true, deletedCount: Number(res.changes ?? 0) };
  });
}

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
      await initializeSqliteDatabase(db);
      dbInstance = db;
      return db;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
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
  keepTokenHash?: string,
  nextSession?: AdminSessionRecord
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
    if (nextSession) {
      db.prepare(`DELETE FROM admin_sessions WHERE admin_id = ?`).run(adminId);
      db.prepare(
        `INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at)
         VALUES (?, ?, ?, ?)`
      ).run(nextSession.tokenHash, adminId, nextSession.createdAt, nextSession.expiresAt);
    } else if (keepTokenHash) {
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
