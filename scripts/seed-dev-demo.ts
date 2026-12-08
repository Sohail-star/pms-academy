import 'dotenv/config';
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
import { getDatabase, readAllFromDb, writeAllToDb } from '../server/db.ts';
import { isPostgresConfigured } from '../server/postgres.ts';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
    throw new Error('Development demo seeding is permanently disabled in production / Vercel.');
  }

  if (!process.argv.includes('--confirm-dev-seed')) {
    throw new Error(
      'Refusing to seed demo data without explicit --confirm-dev-seed flag. Production databases are never auto-seeded.'
    );
  }

  if (isPostgresConfigured()) {
    throw new Error(
      'Refusing to run dev demo seeding while DATABASE_URL / PostgreSQL is configured, to protect production Neon data.'
    );
  }

  const db = await getDatabase();
  const current = readAllFromDb(db);

  if (
    current.courses.length > 0 ||
    current.stories.length > 0 ||
    current.projects.length > 0 ||
    current.reviews.length > 0 ||
    current.admissions.length > 0 ||
    current.gallery.length > 0
  ) {
    console.log('Local SQLite database already has content; skipping dev demo seed.');
    return;
  }

  writeAllToDb(db, {
    ...current,
    courses: clone(INITIAL_COURSES),
    stories: clone(INITIAL_SUCCESS_STORIES),
    projects: clone(INITIAL_PROJECTS),
    reviews: clone(INITIAL_REVIEWS),
    admissions: clone(INITIAL_ADMISSIONS),
    gallery: clone(INITIAL_GALLERY_ITEMS),
    homepageContent: current.homepageContent || clone(INITIAL_HOMEPAGE_CONTENT),
    aboutContent: current.aboutContent || clone(INITIAL_ABOUT_CONTENT),
    siteSettings: current.siteSettings || clone(INITIAL_SITE_SETTINGS),
  });

  console.log('Seeded local development SQLite demo records without modifying admin accounts.');
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
