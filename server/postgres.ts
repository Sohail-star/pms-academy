import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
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
import {
  type AcademyStoreData,
  type AdminAuthSnapshot,
  type AdminSessionRecord,
  type DeletableEntityTable,
  type SuperAdminAccount,
  createEmptyStoreData,
  hydrateMissingFields,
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

export function isPostgresConfigured(): boolean {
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
];

async function createPgSchema(sql: NeonSqlClient): Promise<void> {
  await sql.transaction((txn) => SCHEMA_STATEMENTS.map((stmt) => txn.query(stmt)));
}

export async function writeAllToPg(sql: NeonSqlClient, data: AcademyStoreData): Promise<void> {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const validSessions = data.sessions.filter((s) => s && s.tokenHash && s.expiresAt > now);

  await sql.transaction((txn) => {
    const queries = [
      txn.query(`DELETE FROM courses`),
      txn.query(`DELETE FROM success_stories`),
      txn.query(`DELETE FROM student_projects`),
      txn.query(`DELETE FROM student_reviews`),
      txn.query(`DELETE FROM admissions`),
      txn.query(`DELETE FROM gallery_items`),
      txn.query(`DELETE FROM contact_inquiries`),
    ];

    if (data.adminUser) {
      queries.push(
        txn.query(
          `INSERT INTO admin_users (id, email, password_hash, created_at, updated_at)
           SELECT $1, $2, $3, $4, $5
           WHERE NOT EXISTS (SELECT 1 FROM admin_users)
           ON CONFLICT (id) DO NOTHING`,
          [
            data.adminUser.id,
            data.adminUser.email,
            data.adminUser.passwordHash,
            data.adminUser.createdAt,
            data.adminUser.updatedAt,
          ]
        )
      );

      for (const session of validSessions) {
        if (session.adminId === data.adminUser.id) {
          queries.push(
            txn.query(
              `INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at)
               SELECT $1, $2, $3, $4
               WHERE EXISTS (SELECT 1 FROM admin_users WHERE id = $2)
               ON CONFLICT (token_hash) DO NOTHING`,
              [session.tokenHash, session.adminId, session.createdAt, session.expiresAt]
            )
          );
        }
      }
    }

    for (let idx = 0; idx < data.courses.length; idx++) {
      const c = data.courses[idx];
      queries.push(
        txn.query(
          `INSERT INTO courses (
            id, sort_order, slug, title, category, short_description, full_description,
            duration, fee, level, schedule, format, visual_theme, image_url, featured,
            outcomes_json, curriculum_json, published
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
          [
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
            Boolean(c.featured),
            JSON.stringify(c.outcomes ?? []),
            JSON.stringify(c.curriculum ?? []),
            Boolean(c.published),
          ]
        )
      );
    }

    for (let idx = 0; idx < data.stories.length; idx++) {
      const s = data.stories[idx];
      queries.push(
        txn.query(
          `INSERT INTO success_stories (
            id, sort_order, student_name, initials, avatar_tone, photo_url, featured,
            course_completed, cohort, achievement, "current_role", short_testimonial,
            full_story, before_text, outcome_text, published
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
          [
            s.id,
            idx,
            s.studentName,
            s.initials,
            s.avatarTone,
            s.photoUrl ?? null,
            Boolean(s.featured),
            s.courseCompleted,
            s.cohort,
            s.achievement,
            s.currentRole,
            s.shortTestimonial,
            s.fullStory,
            s.beforeAfter?.before ?? '',
            s.beforeAfter?.outcome ?? '',
            Boolean(s.published),
          ]
        )
      );
    }

    for (let idx = 0; idx < data.projects.length; idx++) {
      const p = data.projects[idx];
      queries.push(
        txn.query(
          `INSERT INTO student_projects (
            id, sort_order, title, student_author, category, description, technologies_json,
            live_url, github_url, screenshot_url, visual_scheme, highlights_json, featured, published
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
          [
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
            Boolean(p.featured),
            Boolean(p.published),
          ]
        )
      );
    }

    for (let idx = 0; idx < data.reviews.length; idx++) {
      const r = data.reviews[idx];
      queries.push(
        txn.query(
          `INSERT INTO student_reviews (
            id, sort_order, student_name, initials, course_name, rating, review_text,
            review_date, status, featured, published
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            r.id,
            idx,
            r.studentName,
            r.initials,
            r.courseName ?? null,
            r.rating,
            r.reviewText,
            r.reviewDate,
            r.status,
            Boolean(r.featured),
            Boolean(r.published),
          ]
        )
      );
    }

    for (let idx = 0; idx < data.admissions.length; idx++) {
      const a = data.admissions[idx];
      queries.push(
        txn.query(
          `INSERT INTO admissions (
            id, sort_order, reference_code, full_name, father_name, whatsapp_number, email,
            city, course_id, course_title, education_qualification, preferred_timing,
            study_mode, additional_message, submitted_at, status, admin_notes
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
          [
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
            a.adminNotes ?? null,
          ]
        )
      );
    }

    for (let idx = 0; idx < data.gallery.length; idx++) {
      const g = data.gallery[idx];
      queries.push(
        txn.query(
          `INSERT INTO gallery_items (
            id, sort_order, title, category, caption, image_url, created_at, published
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [g.id, idx, g.title, g.category, g.caption, g.imageUrl, g.createdAt, Boolean(g.published)]
        )
      );
    }

    for (let idx = 0; idx < data.contactInquiries.length; idx++) {
      const inq = data.contactInquiries[idx];
      queries.push(
        txn.query(
          `INSERT INTO contact_inquiries (
            id, sort_order, name, email, subject, message, submitted_at, status, admin_reply, replied_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            inq.id,
            idx,
            inq.name,
            inq.email,
            inq.subject,
            inq.message,
            inq.submittedAt,
            inq.status,
            inq.adminReply ?? null,
            inq.repliedAt ?? null,
          ]
        )
      );
    }

    const configEntries: Array<[string, string]> = [
      ['homepageContent', JSON.stringify(data.homepageContent)],
      ['aboutContent', JSON.stringify(data.aboutContent)],
      ['siteSettings', JSON.stringify(data.siteSettings)],
      ['websiteControls', JSON.stringify(data.siteSettings.controls)],
      ['seed_completed', 'true'],
      ['demo_seed_disabled', 'true'],
    ];

    for (const [key, val] of configEntries) {
      queries.push(
        txn.query(
          `INSERT INTO site_config (key, value_json, updated_at)
           VALUES ($1, $2, $3)
           ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = EXCLUDED.updated_at`,
          [key, val, nowIso]
        )
      );
    }

    queries.push(
      txn.query(
        `INSERT INTO site_config (key, value_json, updated_at)
         SELECT $1, $2, $3
         WHERE EXISTS (SELECT 1 FROM admin_users)
         ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = EXCLUDED.updated_at`,
        ['super_admin_initialized', 'true', nowIso]
      )
    );

    return queries;
  });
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
  ] = await Promise.all([
    sql.query(`SELECT id, email, password_hash, created_at, updated_at FROM admin_users ORDER BY created_at ASC LIMIT 1`),
    sql.query(`SELECT token_hash, admin_id, created_at, expires_at FROM admin_sessions WHERE expires_at > $1`, [now]),
    sql.query(`SELECT * FROM courses ORDER BY sort_order ASC`),
    sql.query(`SELECT * FROM success_stories ORDER BY sort_order ASC`),
    sql.query(`SELECT * FROM student_projects ORDER BY sort_order ASC`),
    sql.query(`SELECT * FROM student_reviews ORDER BY sort_order ASC`),
    sql.query(`SELECT * FROM admissions ORDER BY sort_order ASC`),
    sql.query(`SELECT * FROM gallery_items ORDER BY sort_order ASC`),
    sql.query(`SELECT * FROM contact_inquiries ORDER BY sort_order ASC`),
    sql.query(`SELECT key, value_json FROM site_config`),
  ]);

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

  const courses: Course[] = courseRes.rows.map((row) => ({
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
  }));

  const stories: SuccessStory[] = storyRes.rows.map((row) => ({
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

  const projects: StudentProject[] = projectRes.rows.map((row) => ({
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
  }));

  const reviews: StudentReview[] = reviewRes.rows.map((row) => ({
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

  const admissions: AdmissionApplication[] = admissionRes.rows.map((row) => ({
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

  const gallery: GalleryItem[] = galleryRes.rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    category: String(row.category) as GalleryCategory,
    caption: String(row.caption),
    imageUrl: String(row.image_url),
    createdAt: String(row.created_at),
    published: Boolean(row.published),
  }));

  const contactInquiries: ContactInquiry[] = inquiryRes.rows.map((row) => ({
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
  keepTokenHash?: string
): Promise<boolean> {
  const nowIso = new Date().toISOString();
  const results = await sql.transaction((txn) => [
    txn.query(
      `UPDATE admin_users SET password_hash = $1, updated_at = $2 WHERE id = $3 RETURNING id`,
      [nextPasswordHash, nowIso, adminId]
    ),
    keepTokenHash
      ? txn.query(`DELETE FROM admin_sessions WHERE admin_id = $1 AND token_hash != $2`, [
          adminId,
          keepTokenHash,
        ])
      : txn.query(`DELETE FROM admin_sessions WHERE admin_id = $1`, [adminId]),
  ]);

  return results[0].rows.length > 0;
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

  const existingRes = await sql.query(
    `SELECT timestamps_json FROM rate_limits WHERE key = $1 LIMIT 1`,
    [key]
  );

  let timestamps: number[] = [];
  const row = existingRes.rows[0] as { timestamps_json?: string } | undefined;
  if (row?.timestamps_json) {
    const parsed = parseJsonSafe<unknown>(row.timestamps_json, []);
    if (Array.isArray(parsed)) {
      timestamps = parsed.filter((t): t is number => typeof t === 'number' && t > cutoff);
    }
  }

  if (timestamps.length >= maxAttempts) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    await sql.query(
      `INSERT INTO rate_limits (key, timestamps_json, updated_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET timestamps_json = EXCLUDED.timestamps_json, updated_at = EXCLUDED.updated_at`,
      [key, JSON.stringify(timestamps), now]
    );
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  await sql.query(
    `INSERT INTO rate_limits (key, timestamps_json, updated_at)
     VALUES ($1, $2, $3)
     ON CONFLICT (key) DO UPDATE SET timestamps_json = EXCLUDED.timestamps_json, updated_at = EXCLUDED.updated_at`,
    [key, JSON.stringify(timestamps), now]
  );
  return { allowed: true, retryAfterSec: 0 };
}

export async function resetRateLimitInPg(key: string): Promise<void> {
  const sql = await getPostgresPool();
  await sql.query(`DELETE FROM rate_limits WHERE key = $1`, [key]);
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
