import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from '@neondatabase/serverless';
import { put } from '@vercel/blob';
import {
  DATABASE_FILE_PATH,
  UPLOAD_DIR,
  readAllFromDb,
  type AcademyStoreData,
} from '../server/db.ts';
import { detectImageExtension } from '../server/security.ts';

const CONTENT_TABLES = [
  'admin_users',
  'admin_sessions',
  'courses',
  'success_stories',
  'student_projects',
  'student_reviews',
  'admissions',
  'gallery_items',
  'contact_inquiries',
  'site_config',
] as const;

const MIME_BY_EXT: Record<'.png' | '.jpg' | '.gif' | '.webp', string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

function remapUploadedUrl(url: string | undefined, urlMap: Map<string, string>): string | undefined {
  if (!url) return url;
  return urlMap.get(url) ?? url;
}

function remapStoreMediaUrls(store: AcademyStoreData, urlMap: Map<string, string>): AcademyStoreData {
  if (urlMap.size === 0) return store;
  return {
    ...store,
    courses: store.courses.map((c) => ({
      ...c,
      imageUrl: remapUploadedUrl(c.imageUrl, urlMap),
    })),
    stories: store.stories.map((s) => ({
      ...s,
      photoUrl: remapUploadedUrl(s.photoUrl, urlMap),
    })),
    projects: store.projects.map((p) => ({
      ...p,
      screenshotUrl: remapUploadedUrl(p.screenshotUrl, urlMap),
    })),
    gallery: store.gallery.map((g) => ({
      ...g,
      imageUrl: remapUploadedUrl(g.imageUrl, urlMap) || g.imageUrl,
    })),
    homepageContent: {
      ...store.homepageContent,
      heroImageUrl: remapUploadedUrl(store.homepageContent.heroImageUrl, urlMap),
      sections: store.homepageContent.sections.map((sec) => ({
        ...sec,
        imageUrl: remapUploadedUrl(sec.imageUrl, urlMap),
      })),
    },
    aboutContent: {
      ...store.aboutContent,
      showcaseImageUrl: remapUploadedUrl(store.aboutContent.showcaseImageUrl, urlMap),
      teamMembers: store.aboutContent.teamMembers.map((m) => ({
        ...m,
        photoUrl: remapUploadedUrl(m.photoUrl, urlMap),
      })),
    },
    siteSettings: {
      ...store.siteSettings,
      logoUrl: remapUploadedUrl(store.siteSettings.logoUrl, urlMap) ?? '',
      faviconUrl: remapUploadedUrl(store.siteSettings.faviconUrl, urlMap) ?? '',
    },
  };
}

type BlobAuthOptions = {
  token?: string;
  oidcToken?: string;
  storeId?: string;
};

function isBlobConfigured(): boolean {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return true;
  }
  return Boolean(process.env.VERCEL_OIDC_TOKEN?.trim() && process.env.BLOB_STORE_ID?.trim());
}

function getBlobAuthOptions(): BlobAuthOptions {
  const storeId = process.env.BLOB_STORE_ID?.trim();
  const oidcToken = process.env.VERCEL_OIDC_TOKEN?.trim();
  if (storeId && oidcToken) {
    return { oidcToken, storeId };
  }
  const readWriteToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (readWriteToken) {
    return { token: readWriteToken };
  }
  return {};
}

async function migrateUploadsToBlob(): Promise<Map<string, string>> {
  const urlMap = new Map<string, string>();
  let entries: string[] = [];
  try {
    entries = await fs.readdir(UPLOAD_DIR);
  } catch (err: unknown) {
    const nodeErr = err as { code?: string };
    if (nodeErr.code === 'ENOENT') {
      return urlMap;
    }
    throw err;
  }

  const imageFiles = entries.filter((name) => !name.startsWith('.'));
  if (imageFiles.length === 0) {
    return urlMap;
  }

  if (!isBlobConfigured()) {
    throw new Error(
      `Found ${imageFiles.length} local upload file(s) in ${path.relative(process.cwd(), UPLOAD_DIR)}, ` +
        'but Vercel Blob credentials are not set. Set BLOB_READ_WRITE_TOKEN, or set both VERCEL_OIDC_TOKEN and BLOB_STORE_ID before migrating.'
    );
  }

  const blobAuthOptions = getBlobAuthOptions();

  for (const filename of imageFiles) {
    const fullPath = path.resolve(UPLOAD_DIR, filename);
    const stat = await fs.stat(fullPath);
    if (!stat.isFile()) continue;

    const buffer = await fs.readFile(fullPath);
    const detectedExt = detectImageExtension(buffer);
    if (!detectedExt) {
      console.warn(`Skipping unrecognized file in uploads directory: ${filename}`);
      continue;
    }

    const blob = await put(`pms-academy/${filename}`, buffer, {
      access: 'public',
      contentType: MIME_BY_EXT[detectedExt],
      addRandomSuffix: false,
      allowOverwrite: true,
      ...blobAuthOptions,
    });

    urlMap.set(`/uploads/${filename}`, blob.url);
    console.log(`Uploaded /uploads/${filename} -> ${blob.url}`);
  }

  return urlMap;
}

async function ensurePgSchema(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      created_at BIGINT NOT NULL,
      expires_at BIGINT NOT NULL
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
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      outcomes_json TEXT NOT NULL,
      curriculum_json TEXT NOT NULL,
      published BOOLEAN NOT NULL DEFAULT TRUE
    );
    CREATE INDEX IF NOT EXISTS idx_courses_published ON courses(published, sort_order);

    CREATE TABLE IF NOT EXISTS success_stories (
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
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      published BOOLEAN NOT NULL DEFAULT TRUE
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
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      published BOOLEAN NOT NULL DEFAULT FALSE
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
      published BOOLEAN NOT NULL DEFAULT TRUE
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
      updated_at BIGINT NOT NULL
    );
  `);
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required to migrate to Neon PostgreSQL.');
  }

  const allowOverwrite = process.argv.includes('--overwrite');

  // Open SQLite strictly read-only so existing local data is never modified.
  const sqliteDb = new DatabaseSync(DATABASE_FILE_PATH, { readOnly: true });
  let pool: Pool | null = null;

  try {
    const rawStore = readAllFromDb(sqliteDb);
    const now = Date.now();
    const activeSessionCount = rawStore.sessions.filter((s) => s.expiresAt > now).length;

    const sqliteCounts: Record<(typeof CONTENT_TABLES)[number], number> = {
      admin_users: Number(
        (sqliteDb.prepare(`SELECT COUNT(*) AS cnt FROM admin_users`).get() as { cnt: number }).cnt
      ),
      admin_sessions: activeSessionCount,
      courses: Number((sqliteDb.prepare(`SELECT COUNT(*) AS cnt FROM courses`).get() as { cnt: number }).cnt),
      success_stories: Number(
        (sqliteDb.prepare(`SELECT COUNT(*) AS cnt FROM success_stories`).get() as { cnt: number }).cnt
      ),
      student_projects: Number(
        (sqliteDb.prepare(`SELECT COUNT(*) AS cnt FROM student_projects`).get() as { cnt: number }).cnt
      ),
      student_reviews: Number(
        (sqliteDb.prepare(`SELECT COUNT(*) AS cnt FROM student_reviews`).get() as { cnt: number }).cnt
      ),
      admissions: Number(
        (sqliteDb.prepare(`SELECT COUNT(*) AS cnt FROM admissions`).get() as { cnt: number }).cnt
      ),
      gallery_items: Number(
        (sqliteDb.prepare(`SELECT COUNT(*) AS cnt FROM gallery_items`).get() as { cnt: number }).cnt
      ),
      contact_inquiries: Number(
        (sqliteDb.prepare(`SELECT COUNT(*) AS cnt FROM contact_inquiries`).get() as { cnt: number }).cnt
      ),
      site_config: Number(
        (sqliteDb.prepare(`SELECT COUNT(*) AS cnt FROM site_config`).get() as { cnt: number }).cnt
      ),
    };

    const sqliteConfigRows = sqliteDb
      .prepare(`SELECT key, value_json, updated_at FROM site_config`)
      .all() as Array<{ key: string; value_json: string; updated_at: string }>;

    const urlMap = await migrateUploadsToBlob();
    const migratedStore = remapStoreMediaUrls(rawStore, urlMap);

    pool = new Pool({ connectionString: databaseUrl, max: 3 });
    await ensurePgSchema(pool);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (!allowOverwrite) {
        const existingAdmin = await client.query<{ cnt: string }>(`SELECT COUNT(*) AS cnt FROM admin_users`);
        const existingConfig = await client.query<{ cnt: string }>(`SELECT COUNT(*) AS cnt FROM site_config`);
        if (Number(existingAdmin.rows[0]?.cnt ?? 0) > 0 || Number(existingConfig.rows[0]?.cnt ?? 0) > 0) {
          throw new Error(
            'Target Neon database already contains data. Re-run with --overwrite only if you intentionally want to replace Neon data with the local SQLite snapshot.'
          );
        }
      }

      await client.query(`
        DELETE FROM admin_sessions;
        DELETE FROM admin_users;
        DELETE FROM courses;
        DELETE FROM success_stories;
        DELETE FROM student_projects;
        DELETE FROM student_reviews;
        DELETE FROM admissions;
        DELETE FROM gallery_items;
        DELETE FROM contact_inquiries;
        DELETE FROM site_config;
      `);

      if (migratedStore.adminUser) {
        await client.query(
          `INSERT INTO admin_users (id, email, password_hash, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            migratedStore.adminUser.id,
            migratedStore.adminUser.email,
            migratedStore.adminUser.passwordHash,
            migratedStore.adminUser.createdAt,
            migratedStore.adminUser.updatedAt,
          ]
        );

        for (const session of migratedStore.sessions) {
          if (session.expiresAt > now && session.adminId === migratedStore.adminUser.id) {
            await client.query(
              `INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at)
               VALUES ($1, $2, $3, $4)`,
              [session.tokenHash, session.adminId, session.createdAt, session.expiresAt]
            );
          }
        }
      }

      for (let idx = 0; idx < migratedStore.courses.length; idx++) {
        const c = migratedStore.courses[idx];
        await client.query(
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
        );
      }

      for (let idx = 0; idx < migratedStore.stories.length; idx++) {
        const s = migratedStore.stories[idx];
        await client.query(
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
        );
      }

      for (let idx = 0; idx < migratedStore.projects.length; idx++) {
        const p = migratedStore.projects[idx];
        await client.query(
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
        );
      }

      for (let idx = 0; idx < migratedStore.reviews.length; idx++) {
        const r = migratedStore.reviews[idx];
        await client.query(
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
        );
      }

      for (let idx = 0; idx < migratedStore.admissions.length; idx++) {
        const a = migratedStore.admissions[idx];
        await client.query(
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
        );
      }

      for (let idx = 0; idx < migratedStore.gallery.length; idx++) {
        const g = migratedStore.gallery[idx];
        await client.query(
          `INSERT INTO gallery_items (
            id, sort_order, title, category, caption, image_url, created_at, published
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [g.id, idx, g.title, g.category, g.caption, g.imageUrl, g.createdAt, Boolean(g.published)]
        );
      }

      for (let idx = 0; idx < migratedStore.contactInquiries.length; idx++) {
        const inq = migratedStore.contactInquiries[idx];
        await client.query(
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
        );
      }

      // Preserve exact site_config rows while applying remapped media URLs to structured JSON entries
      for (const cfg of sqliteConfigRows) {
        let valueJson = cfg.value_json;
        if (cfg.key === 'homepageContent') {
          valueJson = JSON.stringify(migratedStore.homepageContent);
        } else if (cfg.key === 'aboutContent') {
          valueJson = JSON.stringify(migratedStore.aboutContent);
        } else if (cfg.key === 'siteSettings') {
          valueJson = JSON.stringify(migratedStore.siteSettings);
        } else if (cfg.key === 'websiteControls') {
          valueJson = JSON.stringify(migratedStore.siteSettings.controls);
        }
        await client.query(
          `INSERT INTO site_config (key, value_json, updated_at) VALUES ($1, $2, $3)`,
          [cfg.key, valueJson, cfg.updated_at]
        );
      }

      // Row-count verification inside transaction before commit
      console.log('\nRow-count verification (SQLite -> Neon PostgreSQL):');
      for (const table of CONTENT_TABLES) {
        const res = await client.query<{ cnt: string }>(`SELECT COUNT(*) AS cnt FROM ${table}`);
        const pgCount = Number(res.rows[0]?.cnt ?? 0);
        const expected = sqliteCounts[table];
        console.log(`  - ${table}: sqlite=${expected}, neon=${pgCount}`);
        if (pgCount !== expected) {
          throw new Error(`Row-count mismatch in ${table}: expected ${expected}, got ${pgCount}`);
        }
      }

      await client.query('COMMIT');
      console.log('\nMigration completed and verified with 100% matching row counts.');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  } finally {
    sqliteDb.close();
    if (pool) {
      await pool.end();
    }
  }
}

main().catch((err) => {
  console.error('Migration failed (SQLite source untouched, PostgreSQL rolled back):', err);
  process.exit(1);
});
