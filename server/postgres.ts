import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import crypto from 'node:crypto';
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

export type NeonSqlClient = NeonQueryFunction<false, true>;

const ALLOWED_DELETE_TABLES: ReadonlySet<DeletableEntityTable> = new Set([
  'courses',
  'success_stories',
  'student_projects',
  'student_reviews',
  'admissions',
  'gallery_items',
  'contact_inquiries',
]);

let sqlClient: NeonSqlClient | null = null;
let initPromise: Promise<NeonSqlClient> | null = null;
let cachedConnectionString: string | null = null;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function parseJsonSafe<T>(raw: unknown, fallback: T): T {
  if (raw !== null && typeof raw === 'object') {
    return raw as T;
  }
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getPostgresConnectionString(): string | undefined {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.NEON_DATABASE_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL_UNPOOLED,
    process.env.POSTGRES_URL_NON_POOLING,
  ];
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed) return trimmed;
  }
  return undefined;
}

let devSqliteFallbackEnabled = false;

export function enableLocalSqliteFallback(): void {
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    return;
  }
  devSqliteFallbackEnabled = true;
}

export function isPostgresConfigured(): boolean {
  if (devSqliteFallbackEnabled && !process.env.VERCEL && process.env.NODE_ENV !== 'production') {
    return false;
  }
  return Boolean(getPostgresConnectionString());
}

const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    created_at BIGINT NOT NULL,
    expires_at BIGINT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at)`,
  `CREATE TABLE IF NOT EXISTS courses (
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
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    outcomes_json TEXT NOT NULL,
    curriculum_json TEXT NOT NULL,
    published BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_courses_published ON courses(published, sort_order)`,
  `CREATE TABLE IF NOT EXISTS success_stories (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL,
    student_name TEXT NOT NULL,
    initials TEXT NOT NULL,
    avatar_tone TEXT NOT NULL,
    photo_url TEXT,
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    course_completed TEXT NOT NULL,
    cohort TEXT NOT NULL,
    achievement TEXT NOT NULL,
    "current_role" TEXT NOT NULL,
    short_testimonial TEXT NOT NULL,
    full_story TEXT NOT NULL,
    before_text TEXT NOT NULL,
    outcome_text TEXT NOT NULL,
    published BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_stories_published ON success_stories(published, sort_order)`,
  `CREATE TABLE IF NOT EXISTS student_projects (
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
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    published BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_projects_published ON student_projects(published, sort_order)`,
  `CREATE TABLE IF NOT EXISTS student_reviews (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL,
    student_name TEXT NOT NULL,
    initials TEXT NOT NULL,
    course_name TEXT,
    rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    review_text TEXT NOT NULL,
    review_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('pending', 'approved', 'rejected')),
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    published BOOLEAN NOT NULL DEFAULT FALSE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_status ON student_reviews(status, published, sort_order)`,
  `CREATE TABLE IF NOT EXISTS admissions (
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_admissions_status ON admissions(status, sort_order)`,
  `CREATE TABLE IF NOT EXISTS gallery_items (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    caption TEXT NOT NULL,
    image_url TEXT NOT NULL,
    created_at TEXT NOT NULL,
    published BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_gallery_published ON gallery_items(published, sort_order)`,
  `CREATE TABLE IF NOT EXISTS contact_inquiries (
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_inquiries_status ON contact_inquiries(status, sort_order)`,
  `CREATE TABLE IF NOT EXISTS site_config (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    timestamps_json TEXT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_rate_limits_updated_at ON rate_limits(updated_at)`,
];

async function createPgSchema(sql: NeonSqlClient): Promise<void> {
  await sql.transaction((txn) => SCHEMA_STATEMENTS.map((stmt) => txn.query(stmt)));
}

function mapPgCourseRow(row: Record<string, unknown>): Course {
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
    outcomes: parseJsonSafe<string[]>(row.outcomes_json, []),
    curriculum: parseJsonSafe<Course['curriculum']>(row.curriculum_json, []),
    published: Boolean(row.published),
  };
}

function mapPgStoryRow(row: Record<string, unknown>): SuccessStory {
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

function mapPgProjectRow(row: Record<string, unknown>): StudentProject {
  return {
    id: String(row.id),
    title: String(row.title),
    studentAuthor: String(row.student_author),
    category: String(row.category) as ProjectCategory,
    description: String(row.description),
    technologies: parseJsonSafe<string[]>(row.technologies_json, []),
    liveUrl: String(row.live_url),
    ...(row.github_url ? { githubUrl: String(row.github_url) } : {}),
    ...(row.screenshot_url ? { screenshotUrl: String(row.screenshot_url) } : {}),
    visualScheme: String(row.visual_scheme) as StudentProject['visualScheme'],
    highlights: parseJsonSafe<string[]>(row.highlights_json, []),
    featured: Boolean(row.featured),
    published: Boolean(row.published),
  };
}

function mapPgReviewRow(row: Record<string, unknown>): StudentReview {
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

function mapPgAdmissionRow(row: Record<string, unknown>): AdmissionApplication {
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

function mapPgGalleryRow(row: Record<string, unknown>): GalleryItem {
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

function mapPgInquiryRow(row: Record<string, unknown>): ContactInquiry {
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

function isPgUniqueViolation(err: unknown, constraintHint?: string): boolean {
  const pgErr = err as { code?: string; constraint?: string; message?: string } | null;
  if (!pgErr || pgErr.code !== '23505') return false;
  if (!constraintHint) return true;
  const constraint = String(pgErr.constraint || '').toLowerCase();
  const message = String(pgErr.message || '').toLowerCase();
  return constraint.includes(constraintHint.toLowerCase()) || message.includes(constraintHint.toLowerCase());
}

export async function readAllFromPg(sql: NeonSqlClient): Promise<AcademyStoreData> {
  const now = Date.now();

  const [
    adminRes,
    sessionRes,
    courseRes,
    storyRes,
    projectRes,
    reviewRes,
    admissionRes,
    galleryRes,
    inquiryRes,
    configRes,
  ] = await sql.transaction(
    (txn) => [
      txn.query(`SELECT id, email, password_hash, created_at, updated_at FROM admin_users ORDER BY created_at ASC LIMIT 1`),
      txn.query(`SELECT token_hash, admin_id, created_at, expires_at FROM admin_sessions WHERE expires_at > $1`, [now]),
      txn.query(`SELECT * FROM courses ORDER BY sort_order ASC`),
      txn.query(`SELECT * FROM success_stories ORDER BY sort_order ASC`),
      txn.query(`SELECT * FROM student_projects ORDER BY sort_order ASC`),
      txn.query(`SELECT * FROM student_reviews ORDER BY sort_order ASC`),
      txn.query(`SELECT * FROM admissions ORDER BY sort_order ASC`),
      txn.query(`SELECT * FROM gallery_items ORDER BY sort_order ASC`),
      txn.query(`SELECT * FROM contact_inquiries ORDER BY sort_order ASC`),
      txn.query(`SELECT key, value_json FROM site_config`),
    ],
    {
      isolationLevel: 'RepeatableRead',
      readOnly: true,
    }
  );

  const adminRow = adminRes.rows[0] as
    | { id: string; email: string; password_hash: string; created_at: string; updated_at: string }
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

  const sessions: AdminSessionRecord[] = (
    sessionRes.rows as Array<{
      token_hash: string;
      admin_id: string;
      created_at: string | number;
      expires_at: string | number;
    }>
  ).map((row) => ({
    tokenHash: row.token_hash,
    adminId: row.admin_id,
    createdAt: Number(row.created_at),
    expiresAt: Number(row.expires_at),
  }));

  const courses: Course[] = courseRes.rows.map((row) => mapPgCourseRow(row as Record<string, unknown>));
  const stories: SuccessStory[] = storyRes.rows.map((row) => mapPgStoryRow(row as Record<string, unknown>));
  const projects: StudentProject[] = projectRes.rows.map((row) => mapPgProjectRow(row as Record<string, unknown>));
  const reviews: StudentReview[] = reviewRes.rows.map((row) => mapPgReviewRow(row as Record<string, unknown>));
  const admissions: AdmissionApplication[] = admissionRes.rows.map((row) =>
    mapPgAdmissionRow(row as Record<string, unknown>)
  );
  const gallery: GalleryItem[] = galleryRes.rows.map((row) => mapPgGalleryRow(row as Record<string, unknown>));
  const contactInquiries: ContactInquiry[] = inquiryRes.rows.map((row) =>
    mapPgInquiryRow(row as Record<string, unknown>)
  );

  const configMap = new Map(
    (configRes.rows as Array<{ key: string; value_json: string }>).map((r) => [r.key, r.value_json])
  );
  const defaults = createEmptyStoreData();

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
    homepageContent: homepageRaw
      ? parseJsonSafe<HomepageContent>(homepageRaw, clone(defaults.homepageContent))
      : undefined,
    aboutContent: aboutRaw
      ? parseJsonSafe<AboutContent>(aboutRaw, clone(defaults.aboutContent))
      : undefined,
    siteSettings: settingsRaw
      ? parseJsonSafe<SiteSettings>(settingsRaw, clone(defaults.siteSettings))
      : undefined,
  });
}

async function initializePgDatabase(sql: NeonSqlClient): Promise<void> {
  const nowIso = new Date().toISOString();
  const [adminCountRes, configRes] = await Promise.all([
    sql.query(`SELECT COUNT(*) AS cnt FROM admin_users`),
    sql.query(
      `SELECT key FROM site_config
       WHERE key = ANY($1)`,
      [['seed_completed', 'demo_seed_disabled', 'super_admin_initialized', 'homepageContent', 'aboutContent', 'siteSettings', 'websiteControls']]
    ),
  ]);

  const adminCount = Number((adminCountRes.rows[0] as { cnt?: string } | undefined)?.cnt ?? 0);
  const existingKeys = new Set((configRes.rows as Array<{ key: string }>).map((r) => r.key));
  const defaults = createEmptyStoreData();

  const missingConfigEntries: Array<[string, string]> = [];
  if (!existingKeys.has('homepageContent')) {
    missingConfigEntries.push(['homepageContent', JSON.stringify(defaults.homepageContent)]);
  }
  if (!existingKeys.has('aboutContent')) {
    missingConfigEntries.push(['aboutContent', JSON.stringify(defaults.aboutContent)]);
  }
  if (!existingKeys.has('siteSettings')) {
    missingConfigEntries.push(['siteSettings', JSON.stringify(defaults.siteSettings)]);
  }
  if (!existingKeys.has('websiteControls')) {
    missingConfigEntries.push(['websiteControls', JSON.stringify(defaults.siteSettings.controls)]);
  }
  if (!existingKeys.has('seed_completed')) {
    missingConfigEntries.push(['seed_completed', 'true']);
  }
  if (!existingKeys.has('demo_seed_disabled')) {
    missingConfigEntries.push(['demo_seed_disabled', 'true']);
  }
  if (adminCount > 0 && !existingKeys.has('super_admin_initialized')) {
    missingConfigEntries.push(['super_admin_initialized', 'true']);
  }

  if (missingConfigEntries.length > 0) {
    await sql.transaction((txn) =>
      missingConfigEntries.map(([key, val]) =>
        txn.query(
          `INSERT INTO site_config (key, value_json, updated_at)
           VALUES ($1, $2, $3)
           ON CONFLICT (key) DO NOTHING`,
          [key, val, nowIso]
        )
      )
    );
  }

  // Optional host-configured Super Admin bootstrap when no admin account exists yet.
  // Never seeds demo content, sample admissions, or hardcoded admin accounts.
  if (adminCount === 0) {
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
      await createSingleSuperAdminInPg(sql, adminRecord);
    }
  }
}

export async function getPostgresPool(): Promise<NeonSqlClient> {
  const connectionString = getPostgresConnectionString();
  if (!connectionString) {
    throw new Error('DATABASE_URL is required for Neon PostgreSQL.');
  }

  if (sqlClient && cachedConnectionString === connectionString) {
    return sqlClient;
  }

  if (cachedConnectionString !== connectionString) {
    sqlClient = null;
    initPromise = null;
    cachedConnectionString = connectionString;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const sql = neon(connectionString, { fullResults: true });
      await createPgSchema(sql);
      await initializePgDatabase(sql);
      sqlClient = sql;
      return sql;
    })().catch((err) => {
      initPromise = null;
      sqlClient = null;
      throw err;
    });
  }
  return initPromise;
}

export async function getAdminAuthSnapshotFromPg(
  sql: NeonSqlClient,
  rawSessionTokenHash?: string
): Promise<AdminAuthSnapshot> {
  const now = Date.now();
  const [countRes, adminRes] = await Promise.all([
    sql.query(`SELECT COUNT(*) AS cnt FROM admin_users`),
    sql.query(
      `SELECT id, email, password_hash, created_at, updated_at FROM admin_users ORDER BY created_at ASC LIMIT 1`
    ),
  ]);

  const adminRow = adminRes.rows[0] as
    | { id: string; email: string; password_hash: string; created_at: string; updated_at: string }
    | undefined;
  const countVal = Number((countRes.rows[0] as { cnt?: string } | undefined)?.cnt ?? 0);
  const adminUser: SuperAdminAccount | null =
    countVal > 0 && adminRow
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
    const sessionRes = await sql.query(
      `SELECT token_hash, admin_id, expires_at
       FROM admin_sessions
       WHERE token_hash = $1 AND admin_id = $2 AND expires_at > $3
       LIMIT 1`,
      [rawSessionTokenHash, adminUser.id, now]
    );
    const sessionRow = sessionRes.rows[0] as
      | { token_hash: string; admin_id: string; expires_at: string | number }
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

export async function createSingleSuperAdminInPg(
  sql: NeonSqlClient,
  account: SuperAdminAccount
): Promise<{ conflict: boolean; account?: SuperAdminAccount }> {
  const inserted = await sql.query(
    `INSERT INTO admin_users (id, email, password_hash, created_at, updated_at)
     SELECT $1, $2, $3, $4, $5
     WHERE NOT EXISTS (SELECT 1 FROM admin_users)
     ON CONFLICT (id) DO NOTHING
     RETURNING id`,
    [account.id, account.email, account.passwordHash, account.createdAt, account.updatedAt]
  );

  if (inserted.rows.length === 0) {
    return { conflict: true };
  }

  await sql.transaction((txn) => [
    txn.query(`DELETE FROM admin_sessions WHERE admin_id != $1`, [account.id]),
    txn.query(
      `INSERT INTO site_config (key, value_json, updated_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = EXCLUDED.updated_at`,
      ['super_admin_initialized', 'true', account.createdAt]
    ),
  ]);

  return { conflict: false, account };
}

export async function createAdminSessionInPg(
  sql: NeonSqlClient,
  session: AdminSessionRecord
): Promise<void> {
  const now = Date.now();
  await sql.transaction((txn) => [
    txn.query(`DELETE FROM admin_sessions WHERE expires_at <= $1`, [now]),
    txn.query(
      `INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (token_hash) DO UPDATE
       SET admin_id = EXCLUDED.admin_id, created_at = EXCLUDED.created_at, expires_at = EXCLUDED.expires_at`,
      [session.tokenHash, session.adminId, session.createdAt, session.expiresAt]
    ),
  ]);
}

export async function deleteAdminSessionFromPg(sql: NeonSqlClient, tokenHash: string): Promise<void> {
  await sql.query(`DELETE FROM admin_sessions WHERE token_hash = $1`, [tokenHash]);
}

export async function updateAdminPasswordInPg(
  sql: NeonSqlClient,
  adminId: string,
  nextPasswordHash: string,
  keepTokenHash?: string,
  nextSession?: AdminSessionRecord
): Promise<boolean> {
  const nowIso = new Date().toISOString();
  const results = await sql.transaction((txn) => {
    const queries = [
      txn.query(
        `UPDATE admin_users SET password_hash = $1, updated_at = $2 WHERE id = $3 RETURNING id`,
        [nextPasswordHash, nowIso, adminId]
      ),
      nextSession
        ? txn.query(`DELETE FROM admin_sessions WHERE admin_id = $1`, [adminId])
        : keepTokenHash
        ? txn.query(`DELETE FROM admin_sessions WHERE admin_id = $1 AND token_hash != $2`, [
            adminId,
            keepTokenHash,
          ])
        : txn.query(`DELETE FROM admin_sessions WHERE admin_id = $1`, [adminId]),
    ];
    if (nextSession) {
      queries.push(
        txn.query(
          `INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at)
           SELECT $1, $2, $3, $4
           WHERE EXISTS (SELECT 1 FROM admin_users WHERE id = $2)
           ON CONFLICT (token_hash) DO UPDATE
           SET admin_id = EXCLUDED.admin_id, created_at = EXCLUDED.created_at, expires_at = EXCLUDED.expires_at`,
          [nextSession.tokenHash, adminId, nextSession.createdAt, nextSession.expiresAt]
        )
      );
    }
    return queries;
  });

  return results[0].rows.length > 0;
}

export async function readSiteSettingsFromPg(sql: NeonSqlClient): Promise<SiteSettings> {
  const res = await sql.query(`SELECT value_json FROM site_config WHERE key = 'siteSettings' LIMIT 1`);
  const raw = (res.rows[0] as { value_json?: unknown } | undefined)?.value_json;
  const parsed = raw ? parseJsonSafe<Partial<SiteSettings>>(raw, {}) : {};
  return hydrateSiteSettings(parsed);
}

export async function readHomepageContentFromPg(sql: NeonSqlClient): Promise<HomepageContent> {
  const res = await sql.query(`SELECT value_json FROM site_config WHERE key = 'homepageContent' LIMIT 1`);
  const raw = (res.rows[0] as { value_json?: unknown } | undefined)?.value_json;
  const parsed = raw ? parseJsonSafe<Partial<HomepageContent>>(raw, {}) : {};
  return hydrateHomepageContent(parsed);
}

export async function readAboutContentFromPg(sql: NeonSqlClient): Promise<AboutContent> {
  const res = await sql.query(`SELECT value_json FROM site_config WHERE key = 'aboutContent' LIMIT 1`);
  const raw = (res.rows[0] as { value_json?: unknown } | undefined)?.value_json;
  const parsed = raw ? parseJsonSafe<Partial<AboutContent>>(raw, {}) : {};
  return hydrateAboutContent(parsed);
}

export async function readCoursesFromPg(sql: NeonSqlClient): Promise<Course[]> {
  const res = await sql.query(`SELECT * FROM courses ORDER BY sort_order ASC`);
  return res.rows.map((row) => mapPgCourseRow(row as Record<string, unknown>));
}

export async function readCourseByIdFromPg(sql: NeonSqlClient, id: string): Promise<Course | null> {
  const res = await sql.query(`SELECT * FROM courses WHERE id = $1 LIMIT 1`, [id]);
  if (res.rows.length === 0) return null;
  return mapPgCourseRow(res.rows[0] as Record<string, unknown>);
}

export async function readCourseBySlugOrIdFromPg(
  sql: NeonSqlClient,
  slugOrId: string
): Promise<Course | null> {
  const res = await sql.query(
    `SELECT * FROM courses WHERE published = TRUE AND (slug = $1 OR id = $1) LIMIT 1`,
    [slugOrId]
  );
  if (res.rows.length === 0) return null;
  return mapPgCourseRow(res.rows[0] as Record<string, unknown>);
}

export async function readStoriesFromPg(sql: NeonSqlClient): Promise<SuccessStory[]> {
  const res = await sql.query(`SELECT * FROM success_stories ORDER BY sort_order ASC`);
  return res.rows.map((row) => mapPgStoryRow(row as Record<string, unknown>));
}

export async function readStoryByIdFromPg(sql: NeonSqlClient, id: string): Promise<SuccessStory | null> {
  const res = await sql.query(`SELECT * FROM success_stories WHERE id = $1 LIMIT 1`, [id]);
  if (res.rows.length === 0) return null;
  return mapPgStoryRow(res.rows[0] as Record<string, unknown>);
}

export async function readProjectsFromPg(sql: NeonSqlClient): Promise<StudentProject[]> {
  const res = await sql.query(`SELECT * FROM student_projects ORDER BY sort_order ASC`);
  return res.rows.map((row) => mapPgProjectRow(row as Record<string, unknown>));
}

export async function readProjectByIdFromPg(sql: NeonSqlClient, id: string): Promise<StudentProject | null> {
  const res = await sql.query(`SELECT * FROM student_projects WHERE id = $1 LIMIT 1`, [id]);
  if (res.rows.length === 0) return null;
  return mapPgProjectRow(res.rows[0] as Record<string, unknown>);
}

export async function readReviewsFromPg(sql: NeonSqlClient): Promise<StudentReview[]> {
  const res = await sql.query(`SELECT * FROM student_reviews ORDER BY sort_order ASC`);
  return res.rows.map((row) => mapPgReviewRow(row as Record<string, unknown>));
}

export async function readReviewByIdFromPg(sql: NeonSqlClient, id: string): Promise<StudentReview | null> {
  const res = await sql.query(`SELECT * FROM student_reviews WHERE id = $1 LIMIT 1`, [id]);
  if (res.rows.length === 0) return null;
  return mapPgReviewRow(res.rows[0] as Record<string, unknown>);
}

export async function readGalleryFromPg(sql: NeonSqlClient): Promise<GalleryItem[]> {
  const res = await sql.query(`SELECT * FROM gallery_items ORDER BY sort_order ASC`);
  return res.rows.map((row) => mapPgGalleryRow(row as Record<string, unknown>));
}

export async function readGalleryItemByIdFromPg(sql: NeonSqlClient, id: string): Promise<GalleryItem | null> {
  const res = await sql.query(`SELECT * FROM gallery_items WHERE id = $1 LIMIT 1`, [id]);
  if (res.rows.length === 0) return null;
  return mapPgGalleryRow(res.rows[0] as Record<string, unknown>);
}

export async function readAdmissionsFromPg(sql: NeonSqlClient): Promise<AdmissionApplication[]> {
  const res = await sql.query(`SELECT * FROM admissions ORDER BY sort_order ASC`);
  return res.rows.map((row) => mapPgAdmissionRow(row as Record<string, unknown>));
}

export async function readAdmissionByIdFromPg(
  sql: NeonSqlClient,
  id: string
): Promise<AdmissionApplication | null> {
  const res = await sql.query(`SELECT * FROM admissions WHERE id = $1 LIMIT 1`, [id]);
  if (res.rows.length === 0) return null;
  return mapPgAdmissionRow(res.rows[0] as Record<string, unknown>);
}

export async function readInquiriesFromPg(sql: NeonSqlClient): Promise<ContactInquiry[]> {
  const res = await sql.query(`SELECT * FROM contact_inquiries ORDER BY sort_order ASC`);
  return res.rows.map((row) => mapPgInquiryRow(row as Record<string, unknown>));
}

export async function readInquiryByIdFromPg(sql: NeonSqlClient, id: string): Promise<ContactInquiry | null> {
  const res = await sql.query(`SELECT * FROM contact_inquiries WHERE id = $1 LIMIT 1`, [id]);
  if (res.rows.length === 0) return null;
  return mapPgInquiryRow(res.rows[0] as Record<string, unknown>);
}

function buildCourseCategorySeedJson(category: string): string {
  const baseSettings = hydrateSiteSettings();
  const trimmed = category.trim();
  const nextCategories =
    trimmed && !baseSettings.courseCategories.includes(trimmed)
      ? [...baseSettings.courseCategories, trimmed]
      : baseSettings.courseCategories;
  return JSON.stringify({
    ...baseSettings,
    courseCategories: nextCategories,
  });
}

function derivePgAdvisoryLockId(tuple: readonly string[]): string {
  const digest = crypto.createHash('sha256').update(JSON.stringify(tuple)).digest();
  return digest.readBigInt64BE(0).toString();
}

export function buildAdmissionLockKeys(
  courseId: string,
  submittedAt: string,
  email: string,
  whatsappNumber: string
): string[] {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhoneDigits = whatsappNumber.replace(/\D/g, '');
  const lockIds = [
    derivePgAdvisoryLockId(['admission', 'email', courseId, submittedAt, normalizedEmail]),
  ];
  if (normalizedPhoneDigits) {
    lockIds.push(
      derivePgAdvisoryLockId(['admission', 'phone', courseId, submittedAt, normalizedPhoneDigits])
    );
  }
  return [...new Set(lockIds)].sort((a, b) => {
    const ba = BigInt(a);
    const bb = BigInt(b);
    return ba < bb ? -1 : ba > bb ? 1 : 0;
  });
}

export function buildReviewLockKey(
  record: Pick<StudentReview, 'studentName' | 'courseName' | 'reviewText'>
): string {
  const norm = (v: string | undefined) => (v ?? '').trim().toLowerCase();
  return derivePgAdvisoryLockId([
    'review',
    norm(record.studentName),
    norm(record.courseName),
    norm(record.reviewText),
  ]);
}

export function buildInquiryLockKey(
  record: Pick<ContactInquiry, 'submittedAt' | 'email' | 'subject' | 'message'>
): string {
  const norm = (v: string | undefined) => (v ?? '').trim().toLowerCase();
  return derivePgAdvisoryLockId([
    'inquiry',
    record.submittedAt,
    norm(record.email),
    norm(record.subject),
    norm(record.message),
  ]);
}

function generateCandidateAdmissionCode(attempt: number): string {
  const year = new Date().getFullYear();
  if (attempt < 6) {
    return `PMS-${year}-${crypto.randomInt(1050, 10000)}`;
  }
  return `PMS-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function createPublicAdmissionInPg(
  sql: NeonSqlClient,
  input: PublicAdmissionCreateInput
): Promise<PublicAdmissionCreateResult> {
  const normalizedPhoneDigits = input.whatsappNumber.replace(/\D/g, '');
  const normalizedEmail = input.email.trim().toLowerCase();
  const lockKeys = buildAdmissionLockKeys(
    input.courseId,
    input.submittedAt,
    normalizedEmail,
    normalizedPhoneDigits
  );

  for (let attempt = 0; attempt < 8; attempt++) {
    const referenceCode = generateCandidateAdmissionCode(attempt);
    try {
      const results = await sql.transaction((txn) => [
        ...lockKeys.map((lockId) =>
          txn.query(`SELECT pg_advisory_xact_lock($1::bigint)`, [lockId])
        ),
        txn.query(
          `INSERT INTO admissions (
            id, sort_order, reference_code, full_name, father_name, whatsapp_number, email,
            city, course_id, course_title, education_qualification, preferred_timing,
            study_mode, additional_message, submitted_at, status, admin_notes
          )
          SELECT
            $1,
            COALESCE((SELECT MIN(sort_order) - 1 FROM admissions), 0),
            $2, $3, $4, $5, $6, $7, c.id, c.title, $9, $10, $11, $12, $13, 'Pending Review', NULL
          FROM courses c
          WHERE c.id = $8
            AND c.published = TRUE
            AND COALESCE(
              (SELECT (value_json::jsonb ->> 'admissionsOpen')::boolean FROM site_config WHERE key = 'siteSettings'),
              TRUE
            ) = TRUE
            AND COALESCE(
              (SELECT (value_json::jsonb -> 'controls' ->> 'showAdmissionForm')::boolean FROM site_config WHERE key = 'siteSettings'),
              TRUE
            ) = TRUE
            AND NOT EXISTS (
              SELECT 1 FROM admissions a
              WHERE a.course_id = c.id
                AND a.submitted_at = $13
                AND a.status NOT IN ('Rejected', 'Archived')
                AND (
                  LOWER(TRIM(a.email)) = $14
                  OR ($15 <> '' AND regexp_replace(a.whatsapp_number, '[^0-9]', '', 'g') = $15)
                )
            )
          RETURNING *`,
          [
            input.id,
            referenceCode,
            input.fullName,
            input.fatherName,
            input.whatsappNumber,
            input.email,
            input.city,
            input.courseId,
            input.educationQualification,
            input.preferredTiming,
            input.studyMode,
            input.additionalMessage,
            input.submittedAt,
            normalizedEmail,
            normalizedPhoneDigits,
          ]
        ),
      ]);

      const insertResult = results[lockKeys.length];
      if (insertResult.rows.length > 0) {
        return {
          status: 'created',
          record: mapPgAdmissionRow(insertResult.rows[0] as Record<string, unknown>),
        };
      }

      const [settings, course] = await Promise.all([
        readSiteSettingsFromPg(sql),
        readCourseByIdFromPg(sql, input.courseId),
      ]);
      if (!settings.controls.showAdmissionForm || !settings.admissionsOpen) {
        return { status: 'disabled' };
      }
      if (!course || !course.published) {
        return { status: 'course_unavailable' };
      }
      return { status: 'duplicate' };
    } catch (err) {
      if (isPgUniqueViolation(err, 'reference_code') && attempt < 7) {
        continue;
      }
      throw err;
    }
  }
  throw new Error('Failed to generate unique admission reference code.');
}

export async function createPublicReviewInPg(
  sql: NeonSqlClient,
  record: StudentReview
): Promise<PublicReviewCreateResult> {
  const lockKey = buildReviewLockKey(record);
  const results = await sql.transaction((txn) => [
    txn.query(`SELECT pg_advisory_xact_lock($1::bigint)`, [lockKey]),
    txn.query(
      `INSERT INTO student_reviews (
        id, sort_order, student_name, initials, course_name, rating, review_text,
        review_date, status, featured, published
      )
      SELECT
        $1,
        COALESCE((SELECT MIN(sort_order) - 1 FROM student_reviews), 0),
        $2, $3, $4, $5, $6, $7, $8, $9, $10
      WHERE COALESCE(
        (SELECT (value_json::jsonb ->> 'allowReviewSubmissions')::boolean FROM site_config WHERE key = 'siteSettings'),
        TRUE
      ) = TRUE
      AND COALESCE(
        (SELECT (value_json::jsonb -> 'controls' ->> 'showReviewsSection')::boolean FROM site_config WHERE key = 'siteSettings'),
        TRUE
      ) = TRUE
      AND NOT EXISTS (
        SELECT 1 FROM student_reviews r
        WHERE LOWER(TRIM(r.student_name)) = LOWER(TRIM($2))
          AND LOWER(COALESCE(TRIM(r.course_name), '')) = LOWER(COALESCE(TRIM($4), ''))
          AND LOWER(TRIM(r.review_text)) = LOWER(TRIM($6))
      )
      RETURNING *`,
      [
        record.id,
        record.studentName,
        record.initials,
        record.courseName ?? null,
        record.rating,
        record.reviewText,
        record.reviewDate,
        record.status,
        Boolean(record.featured),
        Boolean(record.published) && record.status === 'approved',
      ]
    ),
  ]);

  const insertResult = results[1];
  if (insertResult.rows.length === 0) {
    const settings = await readSiteSettingsFromPg(sql);
    if (!settings.controls.showReviewsSection || !settings.allowReviewSubmissions) {
      return { status: 'disabled' };
    }
    return { status: 'duplicate' };
  }
  return {
    status: 'created',
    record: mapPgReviewRow(insertResult.rows[0] as Record<string, unknown>),
  };
}

export async function createPublicInquiryInPg(
  sql: NeonSqlClient,
  record: ContactInquiry
): Promise<PublicInquiryCreateResult> {
  const lockKey = buildInquiryLockKey(record);
  const results = await sql.transaction((txn) => [
    txn.query(`SELECT pg_advisory_xact_lock($1::bigint)`, [lockKey]),
    txn.query(
      `INSERT INTO contact_inquiries (
        id, sort_order, name, email, subject, message, submitted_at, status, admin_reply, replied_at
      )
      SELECT
        $1,
        COALESCE((SELECT MIN(sort_order) - 1 FROM contact_inquiries), 0),
        $2, $3, $4, $5, $6, $7, $8, $9
      WHERE COALESCE(
        (SELECT (value_json::jsonb ->> 'allowContactSubmissions')::boolean FROM site_config WHERE key = 'siteSettings'),
        TRUE
      ) = TRUE
      AND COALESCE(
        (SELECT (value_json::jsonb -> 'controls' ->> 'showContactSection')::boolean FROM site_config WHERE key = 'siteSettings'),
        TRUE
      ) = TRUE
      AND NOT EXISTS (
        SELECT 1 FROM contact_inquiries i
        WHERE LOWER(TRIM(i.email)) = LOWER(TRIM($3))
          AND LOWER(TRIM(i.subject)) = LOWER(TRIM($4))
          AND LOWER(TRIM(i.message)) = LOWER(TRIM($5))
          AND i.submitted_at = $6
      )
      RETURNING *`,
      [
        record.id,
        record.name,
        record.email,
        record.subject,
        record.message,
        record.submittedAt,
        record.status,
        record.adminReply ?? null,
        record.repliedAt ?? null,
      ]
    ),
  ]);

  const insertResult = results[1];
  if (insertResult.rows.length === 0) {
    const settings = await readSiteSettingsFromPg(sql);
    if (!settings.controls.showContactSection || !settings.allowContactSubmissions) {
      return { status: 'disabled' };
    }
    return { status: 'duplicate' };
  }
  return {
    status: 'created',
    record: mapPgInquiryRow(insertResult.rows[0] as Record<string, unknown>),
  };
}

export async function createCourseInPg(
  sql: NeonSqlClient,
  course: Omit<Course, 'slug'>,
  slugPrefix: string
): Promise<Course> {
  const trimmedCategory = course.category.trim();
  const nowIso = new Date().toISOString();
  const seedSiteSettingsJson = trimmedCategory
    ? buildCourseCategorySeedJson(trimmedCategory)
    : '';

  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = `${slugPrefix}-${crypto.randomUUID().slice(0, 4)}`;
    try {
      const results = await sql.transaction((txn) => {
        const queries = [
          txn.query(
            `INSERT INTO courses (
              id, sort_order, slug, title, category, short_description, full_description,
              duration, fee, level, schedule, format, visual_theme, image_url, featured,
              outcomes_json, curriculum_json, published
            ) VALUES (
              $1,
              COALESCE((SELECT MIN(sort_order) - 1 FROM courses), 0),
              $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
            ) RETURNING *`,
            [
              course.id,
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
              Boolean(course.featured),
              JSON.stringify(course.outcomes ?? []),
              JSON.stringify(course.curriculum ?? []),
              Boolean(course.published),
            ]
          ),
        ];
        if (trimmedCategory) {
          queries.push(
            txn.query(
              `INSERT INTO site_config (key, value_json, updated_at)
               VALUES ('siteSettings', $3, $2)
               ON CONFLICT (key) DO UPDATE SET
                 value_json = jsonb_set(
                   site_config.value_json::jsonb,
                   '{courseCategories}',
                   COALESCE(site_config.value_json::jsonb -> 'courseCategories', '[]'::jsonb) || to_jsonb($1::text),
                   true
                 )::text,
                 updated_at = $2
               WHERE NOT COALESCE((site_config.value_json::jsonb -> 'courseCategories') @> to_jsonb(ARRAY[$1]::text[]), FALSE)`,
              [trimmedCategory, nowIso, seedSiteSettingsJson]
            )
          );
        }
        return queries;
      });
      return mapPgCourseRow(results[0].rows[0] as Record<string, unknown>);
    } catch (err) {
      if (isPgUniqueViolation(err, 'slug') && attempt < 4) {
        continue;
      }
      throw err;
    }
  }
  throw new Error('Failed to create course with unique slug.');
}

export async function updateCourseInPg(
  sql: NeonSqlClient,
  id: string,
  patch: CourseUpdatePatch
): Promise<Course | null> {
  const assignments: string[] = [];
  const params: unknown[] = [id];
  const push = (col: string, val: unknown) => {
    params.push(val);
    assignments.push(`${col} = $${params.length}`);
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
  if (patch.featured !== undefined) push('featured', Boolean(patch.featured));
  if (patch.outcomes !== undefined) push('outcomes_json', JSON.stringify(patch.outcomes));
  if (patch.curriculum !== undefined) push('curriculum_json', JSON.stringify(patch.curriculum));
  if (patch.published !== undefined) push('published', Boolean(patch.published));

  if (assignments.length === 0) {
    return readCourseByIdFromPg(sql, id);
  }

  const trimmedCategory = patch.category?.trim();
  if (!trimmedCategory) {
    const res = await sql.query(
      `UPDATE courses SET ${assignments.join(', ')} WHERE id = $1 RETURNING *`,
      params
    );
    if (res.rows.length === 0) return null;
    return mapPgCourseRow(res.rows[0] as Record<string, unknown>);
  }

  const nowIso = new Date().toISOString();
  const seedSiteSettingsJson = buildCourseCategorySeedJson(trimmedCategory);
  const results = await sql.transaction((txn) => [
    txn.query(`UPDATE courses SET ${assignments.join(', ')} WHERE id = $1 RETURNING *`, params),
    txn.query(
      `INSERT INTO site_config (key, value_json, updated_at)
       SELECT 'siteSettings', $4, $2
       WHERE EXISTS (SELECT 1 FROM courses WHERE id = $3 AND category = $1)
       ON CONFLICT (key) DO UPDATE SET
         value_json = jsonb_set(
           site_config.value_json::jsonb,
           '{courseCategories}',
           COALESCE(site_config.value_json::jsonb -> 'courseCategories', '[]'::jsonb) || to_jsonb($1::text),
           true
         )::text,
         updated_at = $2
       WHERE NOT COALESCE((site_config.value_json::jsonb -> 'courseCategories') @> to_jsonb(ARRAY[$1]::text[]), FALSE)`,
      [trimmedCategory, nowIso, id, seedSiteSettingsJson]
    ),
  ]);
  if (results[0].rows.length === 0) return null;
  return mapPgCourseRow(results[0].rows[0] as Record<string, unknown>);
}

export async function updateAdmissionInPg(
  sql: NeonSqlClient,
  id: string,
  patch: AdmissionUpdatePatch
): Promise<AdmissionApplication | null> {
  const assignments: string[] = [];
  const params: unknown[] = [id];
  const push = (col: string, val: unknown) => {
    params.push(val);
    assignments.push(`${col} = $${params.length}`);
  };

  if (patch.status !== undefined) push('status', patch.status);
  if (patch.adminNotes !== undefined) push('admin_notes', patch.adminNotes);

  if (assignments.length === 0) {
    return readAdmissionByIdFromPg(sql, id);
  }

  const res = await sql.query(
    `UPDATE admissions SET ${assignments.join(', ')} WHERE id = $1 RETURNING *`,
    params
  );
  if (res.rows.length === 0) return null;
  return mapPgAdmissionRow(res.rows[0] as Record<string, unknown>);
}

export async function createStoryInPg(sql: NeonSqlClient, story: SuccessStory): Promise<SuccessStory> {
  const res = await sql.query(
    `INSERT INTO success_stories (
      id, sort_order, student_name, initials, avatar_tone, photo_url, featured,
      course_completed, cohort, achievement, "current_role", short_testimonial,
      full_story, before_text, outcome_text, published
    ) VALUES (
      $1,
      COALESCE((SELECT MIN(sort_order) - 1 FROM success_stories), 0),
      $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
    ) RETURNING *`,
    [
      story.id,
      story.studentName,
      story.initials,
      story.avatarTone,
      story.photoUrl ?? null,
      Boolean(story.featured),
      story.courseCompleted,
      story.cohort,
      story.achievement,
      story.currentRole,
      story.shortTestimonial,
      story.fullStory,
      story.beforeAfter?.before ?? '',
      story.beforeAfter?.outcome ?? '',
      Boolean(story.published),
    ]
  );
  return mapPgStoryRow(res.rows[0] as Record<string, unknown>);
}

export async function updateStoryInPg(
  sql: NeonSqlClient,
  id: string,
  patch: StoryUpdatePatch
): Promise<SuccessStory | null> {
  const assignments: string[] = [];
  const params: unknown[] = [id];
  const push = (col: string, val: unknown) => {
    params.push(val);
    assignments.push(`${col} = $${params.length}`);
  };

  if (patch.studentName !== undefined) push('student_name', patch.studentName);
  if (patch.initials !== undefined) push('initials', patch.initials);
  if (patch.avatarTone !== undefined) push('avatar_tone', patch.avatarTone);
  if (patch.photoUrl !== undefined) push('photo_url', patch.photoUrl);
  if (patch.featured !== undefined) push('featured', Boolean(patch.featured));
  if (patch.courseCompleted !== undefined) push('course_completed', patch.courseCompleted);
  if (patch.cohort !== undefined) push('cohort', patch.cohort);
  if (patch.currentRole !== undefined) push('"current_role"', patch.currentRole);
  if (patch.achievement !== undefined) push('achievement', patch.achievement);
  if (patch.shortTestimonial !== undefined) push('short_testimonial', patch.shortTestimonial);
  if (patch.fullStory !== undefined) push('full_story', patch.fullStory);
  if (patch.beforeAfter?.before) push('before_text', patch.beforeAfter.before);
  if (patch.beforeAfter?.outcome) push('outcome_text', patch.beforeAfter.outcome);
  if (patch.published !== undefined) push('published', Boolean(patch.published));

  if (assignments.length === 0) {
    return readStoryByIdFromPg(sql, id);
  }

  const res = await sql.query(
    `UPDATE success_stories SET ${assignments.join(', ')} WHERE id = $1 RETURNING *`,
    params
  );
  if (res.rows.length === 0) return null;
  return mapPgStoryRow(res.rows[0] as Record<string, unknown>);
}

export async function createProjectInPg(
  sql: NeonSqlClient,
  project: StudentProject
): Promise<StudentProject> {
  const res = await sql.query(
    `INSERT INTO student_projects (
      id, sort_order, title, student_author, category, description, technologies_json,
      live_url, github_url, screenshot_url, visual_scheme, highlights_json, featured, published
    ) VALUES (
      $1,
      COALESCE((SELECT MIN(sort_order) - 1 FROM student_projects), 0),
      $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
    ) RETURNING *`,
    [
      project.id,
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
      Boolean(project.featured),
      Boolean(project.published),
    ]
  );
  return mapPgProjectRow(res.rows[0] as Record<string, unknown>);
}

export async function updateProjectInPg(
  sql: NeonSqlClient,
  id: string,
  patch: ProjectUpdatePatch
): Promise<StudentProject | null> {
  const assignments: string[] = [];
  const params: unknown[] = [id];
  const push = (col: string, val: unknown) => {
    params.push(val);
    assignments.push(`${col} = $${params.length}`);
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
  if (patch.featured !== undefined) push('featured', Boolean(patch.featured));
  if (patch.published !== undefined) push('published', Boolean(patch.published));

  if (assignments.length === 0) {
    return readProjectByIdFromPg(sql, id);
  }

  const res = await sql.query(
    `UPDATE student_projects SET ${assignments.join(', ')} WHERE id = $1 RETURNING *`,
    params
  );
  if (res.rows.length === 0) return null;
  return mapPgProjectRow(res.rows[0] as Record<string, unknown>);
}

export async function createAdminReviewInPg(
  sql: NeonSqlClient,
  review: StudentReview
): Promise<StudentReview> {
  const res = await sql.query(
    `INSERT INTO student_reviews (
      id, sort_order, student_name, initials, course_name, rating, review_text,
      review_date, status, featured, published
    ) VALUES (
      $1,
      COALESCE((SELECT MIN(sort_order) - 1 FROM student_reviews), 0),
      $2, $3, $4, $5, $6, $7, $8, $9, $10
    ) RETURNING *`,
    [
      review.id,
      review.studentName,
      review.initials,
      review.courseName ?? null,
      review.rating,
      review.reviewText,
      review.reviewDate,
      review.status,
      Boolean(review.featured),
      review.status === 'approved' ? Boolean(review.published) : false,
    ]
  );
  return mapPgReviewRow(res.rows[0] as Record<string, unknown>);
}

export async function updateReviewInPg(
  sql: NeonSqlClient,
  id: string,
  patch: ReviewUpdatePatch
): Promise<StudentReview | null> {
  const assignments: string[] = [];
  const params: unknown[] = [id];
  const push = (col: string, val: unknown) => {
    params.push(val);
    assignments.push(`${col} = $${params.length}`);
  };

  if (patch.studentName !== undefined) push('student_name', patch.studentName);
  if (patch.initials !== undefined) push('initials', patch.initials);
  if (patch.courseName !== undefined) push('course_name', patch.courseName);
  if (patch.rating !== undefined) push('rating', patch.rating);
  if (patch.reviewText !== undefined) push('review_text', patch.reviewText);
  if (patch.reviewDate !== undefined) push('review_date', patch.reviewDate);
  if (patch.featured !== undefined) push('featured', Boolean(patch.featured));

  if (patch.status !== undefined && patch.published !== undefined) {
    const safePublished = patch.status === 'approved' ? Boolean(patch.published) : false;
    push('status', patch.status);
    push('published', safePublished);
  } else if (patch.status !== undefined) {
    push('status', patch.status);
    push('published', patch.status === 'approved');
  } else if (patch.published !== undefined) {
    const pub = Boolean(patch.published);
    params.push(pub);
    const pubParam = `$${params.length}`;
    assignments.push(
      `published = CASE WHEN status = 'approved' THEN ${pubParam} ELSE FALSE END`
    );
  }

  if (assignments.length === 0) {
    const existing = await sql.query(`SELECT * FROM student_reviews WHERE id = $1 LIMIT 1`, [id]);
    return existing.rows.length > 0 ? mapPgReviewRow(existing.rows[0] as Record<string, unknown>) : null;
  }

  const res = await sql.query(
    `UPDATE student_reviews SET ${assignments.join(', ')} WHERE id = $1 RETURNING *`,
    params
  );
  if (res.rows.length === 0) return null;
  return mapPgReviewRow(res.rows[0] as Record<string, unknown>);
}

export async function moderateReviewInPg(
  sql: NeonSqlClient,
  id: string,
  status: ReviewModerationStatus,
  published: boolean
): Promise<StudentReview | null> {
  const safePublished = status === 'approved' ? Boolean(published) : false;
  const res = await sql.query(
    `UPDATE student_reviews SET status = $2, published = $3 WHERE id = $1 RETURNING *`,
    [id, status, safePublished]
  );
  if (res.rows.length === 0) return null;
  return mapPgReviewRow(res.rows[0] as Record<string, unknown>);
}

export async function createGalleryItemInPg(
  sql: NeonSqlClient,
  item: GalleryItem
): Promise<GalleryItem> {
  const res = await sql.query(
    `INSERT INTO gallery_items (
      id, sort_order, title, category, caption, image_url, created_at, published
    ) VALUES (
      $1,
      COALESCE((SELECT MIN(sort_order) - 1 FROM gallery_items), 0),
      $2, $3, $4, $5, $6, $7
    ) RETURNING *`,
    [
      item.id,
      item.title,
      item.category,
      item.caption,
      item.imageUrl,
      item.createdAt,
      Boolean(item.published),
    ]
  );
  return mapPgGalleryRow(res.rows[0] as Record<string, unknown>);
}

export async function updateGalleryItemInPg(
  sql: NeonSqlClient,
  id: string,
  patch: GalleryUpdatePatch
): Promise<GalleryItem | null> {
  const assignments: string[] = [];
  const params: unknown[] = [id];
  const push = (col: string, val: unknown) => {
    params.push(val);
    assignments.push(`${col} = $${params.length}`);
  };

  if (patch.title !== undefined) push('title', patch.title);
  if (patch.category !== undefined) push('category', patch.category);
  if (patch.caption !== undefined) push('caption', patch.caption);
  if (patch.imageUrl !== undefined) push('image_url', patch.imageUrl);
  if (patch.published !== undefined) push('published', Boolean(patch.published));

  if (assignments.length === 0) {
    return readGalleryItemByIdFromPg(sql, id);
  }

  const res = await sql.query(
    `UPDATE gallery_items SET ${assignments.join(', ')} WHERE id = $1 RETURNING *`,
    params
  );
  if (res.rows.length === 0) return null;
  return mapPgGalleryRow(res.rows[0] as Record<string, unknown>);
}

export async function updateInquiryInPg(
  sql: NeonSqlClient,
  id: string,
  patch: InquiryUpdatePatch
): Promise<ContactInquiry | null> {
  const assignments: string[] = [];
  const params: unknown[] = [id];
  const push = (col: string, val: unknown) => {
    params.push(val);
    assignments.push(`${col} = $${params.length}`);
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
    return readInquiryByIdFromPg(sql, id);
  }

  const res = await sql.query(
    `UPDATE contact_inquiries SET ${assignments.join(', ')} WHERE id = $1 RETURNING *`,
    params
  );
  if (res.rows.length === 0) return null;
  return mapPgInquiryRow(res.rows[0] as Record<string, unknown>);
}

export async function updateHomepageContentInPg(
  sql: NeonSqlClient,
  patch: HomepageUpdatePatch
): Promise<HomepageContent> {
  const defaults = hydrateHomepageContent();
  const { promoBanner, clearHeroImageUrl, ...restTopPatch } = patch;
  const topPatch = {
    ...restTopPatch,
    ...(clearHeroImageUrl ? { heroImageUrl: '' } : {}),
  };
  const topJson = JSON.stringify(topPatch);
  const promoJson = promoBanner ? JSON.stringify(promoBanner) : null;
  const nowIso = new Date().toISOString();
  const initialMerged = hydrateHomepageContent({
    ...topPatch,
    ...(promoBanner ? { promoBanner } : {}),
  });

  const res = await sql.query(
    `INSERT INTO site_config (key, value_json, updated_at)
     VALUES ('homepageContent', $1, $2)
     ON CONFLICT (key) DO UPDATE SET
       value_json = (
         $3::jsonb
         || COALESCE(NULLIF(site_config.value_json, '')::jsonb, '{}'::jsonb)
         || $4::jsonb
         || CASE
              WHEN $5::text IS NOT NULL THEN jsonb_build_object(
                'promoBanner',
                ($6::jsonb || COALESCE(site_config.value_json::jsonb -> 'promoBanner', '{}'::jsonb) || $5::jsonb)
              )
              ELSE '{}'::jsonb
            END
       )::text,
       updated_at = $2
     RETURNING value_json`,
    [
      JSON.stringify(initialMerged),
      nowIso,
      JSON.stringify(defaults),
      topJson,
      promoJson,
      JSON.stringify(defaults.promoBanner),
    ]
  );

  const raw = (res.rows[0] as { value_json?: unknown } | undefined)?.value_json;
  return hydrateHomepageContent(parseJsonSafe<Partial<HomepageContent>>(raw, initialMerged));
}

export async function updateAboutContentInPg(
  sql: NeonSqlClient,
  patch: AboutUpdatePatch
): Promise<AboutContent> {
  const defaults = hydrateAboutContent();
  const { sectionVisibility, clearShowcaseImageUrl, ...restTopPatch } = patch;
  const topPatch = {
    ...restTopPatch,
    ...(clearShowcaseImageUrl ? { showcaseImageUrl: '' } : {}),
  };
  const topJson = JSON.stringify(topPatch);
  const visJson = sectionVisibility ? JSON.stringify(sectionVisibility) : null;
  const nowIso = new Date().toISOString();
  const initialMerged = hydrateAboutContent({
    ...topPatch,
    ...(sectionVisibility ? { sectionVisibility } : {}),
  });

  const res = await sql.query(
    `INSERT INTO site_config (key, value_json, updated_at)
     VALUES ('aboutContent', $1, $2)
     ON CONFLICT (key) DO UPDATE SET
       value_json = (
         $3::jsonb
         || COALESCE(NULLIF(site_config.value_json, '')::jsonb, '{}'::jsonb)
         || $4::jsonb
         || CASE
              WHEN $5::text IS NOT NULL THEN jsonb_build_object(
                'sectionVisibility',
                ($6::jsonb || COALESCE(site_config.value_json::jsonb -> 'sectionVisibility', '{}'::jsonb) || $5::jsonb)
              )
              ELSE '{}'::jsonb
            END
       )::text,
       updated_at = $2
     RETURNING value_json`,
    [
      JSON.stringify(initialMerged),
      nowIso,
      JSON.stringify(defaults),
      topJson,
      visJson,
      JSON.stringify(defaults.sectionVisibility),
    ]
  );

  const raw = (res.rows[0] as { value_json?: unknown } | undefined)?.value_json;
  return hydrateAboutContent(parseJsonSafe<Partial<AboutContent>>(raw, initialMerged));
}

export async function updateSiteSettingsInPg(
  sql: NeonSqlClient,
  patch: Partial<SiteSettings>
): Promise<SiteSettings> {
  const defaults = hydrateSiteSettings();
  const { controls: _ignoredControls, ...topPatch } = patch;
  const topJson = JSON.stringify(topPatch);
  const hasAdmissionsOpen = typeof patch.admissionsOpen === 'boolean';
  const admissionsOpenBool = hasAdmissionsOpen ? Boolean(patch.admissionsOpen) : null;
  const nowIso = new Date().toISOString();
  const initialMerged = hydrateSiteSettings(patch);
  if (hasAdmissionsOpen) {
    initialMerged.controls = {
      ...initialMerged.controls,
      showAdmissionForm: Boolean(patch.admissionsOpen),
    };
  }

  const results = await sql.transaction((txn) => [
    txn.query(
      `INSERT INTO site_config (key, value_json, updated_at)
       VALUES ('siteSettings', $1, $2)
       ON CONFLICT (key) DO UPDATE SET
         value_json = (
           CASE
             WHEN $5::boolean IS NOT NULL THEN jsonb_set(
               $3::jsonb
               || COALESCE(NULLIF(site_config.value_json, '')::jsonb, '{}'::jsonb)
               || $4::jsonb,
               '{controls,showAdmissionForm}',
               to_jsonb($5::boolean),
               true
             )
             ELSE (
               $3::jsonb
               || COALESCE(NULLIF(site_config.value_json, '')::jsonb, '{}'::jsonb)
               || $4::jsonb
             )
           END
         )::text,
         updated_at = $2
       RETURNING value_json`,
      [JSON.stringify(initialMerged), nowIso, JSON.stringify(defaults), topJson, admissionsOpenBool]
    ),
    txn.query(
      `INSERT INTO site_config (key, value_json, updated_at)
       SELECT 'websiteControls', (value_json::jsonb -> 'controls')::text, $1
       FROM site_config WHERE key = 'siteSettings'
       ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = EXCLUDED.updated_at`,
      [nowIso]
    ),
  ]);

  const raw = (results[0].rows[0] as { value_json?: unknown } | undefined)?.value_json;
  return hydrateSiteSettings(parseJsonSafe<Partial<SiteSettings>>(raw, initialMerged));
}

export async function updateWebsiteControlsInPg(
  sql: NeonSqlClient,
  patch: Partial<WebsiteControls>
): Promise<WebsiteControls> {
  const defaults = hydrateSiteSettings();
  const patchJson = JSON.stringify(patch);
  const hasShowAdmissionForm = typeof patch.showAdmissionForm === 'boolean';
  const showAdmissionFormBool = hasShowAdmissionForm ? Boolean(patch.showAdmissionForm) : null;
  const nowIso = new Date().toISOString();
  const initialSettings = hydrateSiteSettings({
    ...(hasShowAdmissionForm ? { admissionsOpen: Boolean(patch.showAdmissionForm) } : {}),
    controls: {
      ...defaults.controls,
      ...patch,
    },
  });

  const results = await sql.transaction((txn) => [
    txn.query(
      `INSERT INTO site_config (key, value_json, updated_at)
       VALUES ('siteSettings', $1, $2)
       ON CONFLICT (key) DO UPDATE SET
         value_json = (
           jsonb_set(
             $3::jsonb || COALESCE(NULLIF(site_config.value_json, '')::jsonb, '{}'::jsonb),
             '{controls}',
             ($4::jsonb || COALESCE(site_config.value_json::jsonb -> 'controls', '{}'::jsonb) || $5::jsonb),
             true
           )
           || CASE
                WHEN $6::boolean IS NOT NULL THEN jsonb_build_object('admissionsOpen', $6::boolean)
                ELSE '{}'::jsonb
              END
         )::text,
         updated_at = $2
       RETURNING value_json`,
      [
        JSON.stringify(initialSettings),
        nowIso,
        JSON.stringify(defaults),
        JSON.stringify(defaults.controls),
        patchJson,
        showAdmissionFormBool,
      ]
    ),
    txn.query(
      `INSERT INTO site_config (key, value_json, updated_at)
       SELECT 'websiteControls', (value_json::jsonb -> 'controls')::text, $1
       FROM site_config WHERE key = 'siteSettings'
       ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = EXCLUDED.updated_at`,
      [nowIso]
    ),
  ]);

  const raw = (results[0].rows[0] as { value_json?: unknown } | undefined)?.value_json;
  return hydrateSiteSettings(parseJsonSafe<Partial<SiteSettings>>(raw, initialSettings)).controls;
}

export async function deleteRecordByIdFromPg(
  sql: NeonSqlClient,
  table: DeletableEntityTable,
  id: string
): Promise<boolean> {
  if (!ALLOWED_DELETE_TABLES.has(table)) {
    throw new Error(`Unsupported delete table: ${table}`);
  }
  const res = await sql.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function checkRateLimitInPg(
  key: string,
  windowMs: number,
  maxAttempts: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const sql = await getPostgresPool();
  const now = Date.now();
  const cutoff = now - windowMs;

  const results = await sql.transaction((txn) => [
    txn.query(
      `INSERT INTO rate_limits (key, timestamps_json, updated_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET
         timestamps_json = (
           COALESCE(
             (
               SELECT jsonb_agg(elem ORDER BY (elem::text)::numeric ASC)
               FROM jsonb_array_elements(
                 CASE
                   WHEN left(ltrim(rate_limits.timestamps_json), 1) = '['
                   THEN rate_limits.timestamps_json::jsonb
                   ELSE '[]'::jsonb
                 END
               ) AS elem
               WHERE jsonb_typeof(elem) = 'number'
                 AND (elem::text)::numeric > $4::bigint
             ),
             '[]'::jsonb
           ) || jsonb_build_array($3::bigint)
         )::text,
         updated_at = $3::bigint
       WHERE COALESCE(
         (
           SELECT COUNT(*)
           FROM jsonb_array_elements(
             CASE
               WHEN left(ltrim(rate_limits.timestamps_json), 1) = '['
               THEN rate_limits.timestamps_json::jsonb
               ELSE '[]'::jsonb
             END
           ) AS elem
           WHERE jsonb_typeof(elem) = 'number'
             AND (elem::text)::numeric > $4::bigint
         ),
         0
       ) < $5::integer
       RETURNING timestamps_json`,
      [key, JSON.stringify([now]), now, cutoff, maxAttempts]
    ),
    txn.query(`SELECT timestamps_json FROM rate_limits WHERE key = $1 LIMIT 1`, [key]),
  ]);

  if (results[0].rows.length > 0) {
    return { allowed: true, retryAfterSec: 0 };
  }

  let timestamps: number[] = [];
  const row = results[1].rows[0] as { timestamps_json?: string } | undefined;
  if (row?.timestamps_json) {
    const parsed = parseJsonSafe<unknown>(row.timestamps_json, []);
    if (Array.isArray(parsed)) {
      timestamps = parsed
        .filter((t): t is number => typeof t === 'number' && t > cutoff)
        .sort((a, b) => a - b);
    }
  }

  const oldest = timestamps[0] ?? now;
  const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
  return { allowed: false, retryAfterSec };
}

export async function resetRateLimitInPg(key: string): Promise<void> {
  const sql = await getPostgresPool();
  await sql.query(`DELETE FROM rate_limits WHERE key = $1`, [key]);
}

export async function cleanupExpiredRateLimitsInPg(
  maxAgeMs: number = RATE_LIMIT_MAX_WINDOW_MS,
  now: number = Date.now(),
  sqlOverride?: NeonSqlClient
): Promise<number> {
  const sql = sqlOverride ?? (await getPostgresPool());
  const safeMaxAgeMs = Math.max(1000, Math.floor(maxAgeMs));
  const expiryCutoff = Math.floor(now) - safeMaxAgeMs;
  const res = await sql.query(`DELETE FROM rate_limits WHERE updated_at <= $1::bigint`, [expiryCutoff]);
  return Number(res.rowCount ?? 0);
}

export async function cleanupExpiredRateLimitsIfDueInPg(
  intervalMs: number = RATE_LIMIT_CLEANUP_INTERVAL_MS,
  maxAgeMs: number = RATE_LIMIT_MAX_WINDOW_MS,
  now: number = Date.now(),
  sqlOverride?: NeonSqlClient
): Promise<{ ran: boolean; deletedCount: number }> {
  const sql = sqlOverride ?? (await getPostgresPool());
  const safeIntervalMs = Math.max(1000, Math.floor(intervalMs));
  const safeMaxAgeMs = Math.max(1000, Math.floor(maxAgeMs));
  const safeNow = Math.floor(now);
  const claimThreshold = safeNow - safeIntervalMs;
  const expiryCutoff = safeNow - safeMaxAgeMs;
  const nowIso = new Date(safeNow).toISOString();

  // Single atomic CTE coordinates across concurrent serverless instances:
  // only the winning instance that advances rate_limits_last_cleanup_at executes the delete.
  const res = await sql.query(
    `WITH claimed AS (
       INSERT INTO site_config (key, value_json, updated_at)
       VALUES ('rate_limits_last_cleanup_at', $1::text, $2::text)
       ON CONFLICT (key) DO UPDATE
         SET value_json = EXCLUDED.value_json,
             updated_at = EXCLUDED.updated_at
       WHERE (
         CASE
           WHEN site_config.value_json ~ '^[0-9]+$' THEN site_config.value_json::bigint
           ELSE 0
         END
       ) <= $3::bigint
       RETURNING key
     ),
     deleted AS (
       DELETE FROM rate_limits
       WHERE updated_at <= $4::bigint
         AND EXISTS (SELECT 1 FROM claimed)
       RETURNING key
     )
     SELECT
       EXISTS (SELECT 1 FROM claimed) AS ran,
       (SELECT COUNT(*) FROM deleted)::int AS deleted_count`,
    [String(safeNow), nowIso, claimThreshold, expiryCutoff]
  );

  const row = res.rows[0] as { ran?: boolean; deleted_count?: number | string } | undefined;
  return {
    ran: Boolean(row?.ran),
    deletedCount: Number(row?.deleted_count ?? 0),
  };
}

export async function checkPostgresHealth(): Promise<{
  ok: boolean;
  engine: 'postgresql';
  databaseFile: string;
  courses: number;
  admissions: number;
}> {
  const sql = await getPostgresPool();
  const [pingRes, courseRes, admissionRes] = await Promise.all([
    sql.query(`SELECT 1 AS ping`),
    sql.query(`SELECT COUNT(*) AS cnt FROM courses`),
    sql.query(`SELECT COUNT(*) AS cnt FROM admissions`),
  ]);

  const pingVal = (pingRes.rows[0] as { ping?: number } | undefined)?.ping;
  const courseCnt = (courseRes.rows[0] as { cnt?: string } | undefined)?.cnt;
  const admissionCnt = (admissionRes.rows[0] as { cnt?: string } | undefined)?.cnt;

  return {
    ok: pingVal === 1,
    engine: 'postgresql',
    databaseFile: 'neon-postgresql',
    courses: Number(courseCnt ?? 0),
    admissions: Number(admissionCnt ?? 0),
  };
}

export async function shutdownPostgres(): Promise<void> {
  sqlClient = null;
  initPromise = null;
  cachedConnectionString = null;
}
