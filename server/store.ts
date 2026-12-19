import path from 'node:path';
import type {
  AboutContent,
  AdmissionApplication,
  ContactInquiry,
  Course,
  GalleryItem,
  HomepageContent,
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
} from './db-defaults.ts';
import {
  checkPostgresHealth,
  cleanupExpiredRateLimitsIfDueInPg,
  cleanupExpiredRateLimitsInPg,
  createAdminReviewInPg,
  createAdminSessionInPg,
  createCourseInPg,
  createGalleryItemInPg,
  createProjectInPg,
  createPublicAdmissionInPg,
  createPublicInquiryInPg,
  createPublicReviewInPg,
  createSingleSuperAdminInPg,
  createStoryInPg,
  deleteAdminSessionFromPg,
  deleteRecordByIdFromPg,
  getAdminAuthSnapshotFromPg,
  getPostgresPool,
  isPostgresConfigured,
  moderateReviewInPg,
  readAboutContentFromPg,
  readAdmissionByIdFromPg,
  readAdmissionsFromPg,
  readAllFromPg,
  readCourseByIdFromPg,
  readCourseBySlugOrIdFromPg,
  readCoursesFromPg,
  readGalleryFromPg,
  readGalleryItemByIdFromPg,
  readHomepageContentFromPg,
  readInquiriesFromPg,
  readInquiryByIdFromPg,
  readProjectByIdFromPg,
  readProjectsFromPg,
  readReviewByIdFromPg,
  readReviewsFromPg,
  readSiteSettingsFromPg,
  readStoriesFromPg,
  readStoryByIdFromPg,
  shutdownPostgres,
  updateAboutContentInPg,
  updateAdminPasswordInPg,
  updateAdmissionInPg,
  updateCourseInPg,
  updateGalleryItemInPg,
  updateHomepageContentInPg,
  updateInquiryInPg,
  updateProjectInPg,
  updateReviewInPg,
  updateSiteSettingsInPg,
  updateStoryInPg,
  updateWebsiteControlsInPg,
} from './postgres.ts';

export type {
  AboutUpdatePatch,
  AcademyStoreData,
  AdminAuthSnapshot,
  AdminSessionRecord,
  AdmissionUpdatePatch,
  CourseUpdatePatch,
  DeletableEntityTable,
  GalleryUpdatePatch,
  HomepageUpdatePatch,
  InquiryUpdatePatch,
  ProjectUpdatePatch,
  PublicAdmissionCreateInput,
  PublicAdmissionCreateResult,
  PublicInquiryCreateResult,
  PublicReviewCreateResult,
  ReviewUpdatePatch,
  StoryUpdatePatch,
  SuperAdminAccount,
};

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const STORE_FILE_PATH = path.resolve(DATA_DIR, 'academy-store.json');
export const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');

type SqliteModule = typeof import('./db.ts');
let sqliteModulePromise: Promise<SqliteModule> | null = null;

async function loadSqliteModule(): Promise<SqliteModule> {
  if (process.env.VERCEL && !isPostgresConfigured()) {
    throw new Error(
      'PostgreSQL connection string (DATABASE_URL) is required in Vercel production.'
    );
  }
  if (!sqliteModulePromise) {
    sqliteModulePromise = import('./db.ts');
  }
  return sqliteModulePromise;
}

export async function checkDatabaseHealth(): Promise<{
  ok: boolean;
  engine: 'sqlite' | 'postgresql';
  databaseFile: string;
  courses: number;
  admissions: number;
}> {
  if (isPostgresConfigured()) {
    return checkPostgresHealth();
  }
  const sqlite = await loadSqliteModule();
  return sqlite.checkDatabaseHealth();
}

export async function readStore(): Promise<AcademyStoreData> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readAllFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readAllFromDb(db);
}

export async function readSiteSettingsFromStore(): Promise<SiteSettings> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readSiteSettingsFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readSiteSettingsFromDb(db);
}

export async function readHomepageContentFromStore(): Promise<HomepageContent> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readHomepageContentFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readHomepageContentFromDb(db);
}

export async function readAboutContentFromStore(): Promise<AboutContent> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readAboutContentFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readAboutContentFromDb(db);
}

export async function readCoursesFromStore(): Promise<Course[]> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readCoursesFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readCoursesFromDb(db);
}

export async function readCourseByIdFromStore(id: string): Promise<Course | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readCourseByIdFromPg(sql, id);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readCourseByIdFromDb(db, id);
}

export async function readCourseBySlugOrIdFromStore(slugOrId: string): Promise<Course | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readCourseBySlugOrIdFromPg(sql, slugOrId);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readCourseBySlugOrIdFromDb(db, slugOrId);
}

export async function readStoriesFromStore(): Promise<SuccessStory[]> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readStoriesFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readStoriesFromDb(db);
}

export async function readStoryByIdFromStore(id: string): Promise<SuccessStory | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readStoryByIdFromPg(sql, id);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readStoryByIdFromDb(db, id);
}

export async function readProjectsFromStore(): Promise<StudentProject[]> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readProjectsFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readProjectsFromDb(db);
}

export async function readProjectByIdFromStore(id: string): Promise<StudentProject | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readProjectByIdFromPg(sql, id);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readProjectByIdFromDb(db, id);
}

export async function readReviewsFromStore(): Promise<StudentReview[]> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readReviewsFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readReviewsFromDb(db);
}

export async function readReviewByIdFromStore(id: string): Promise<StudentReview | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readReviewByIdFromPg(sql, id);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readReviewByIdFromDb(db, id);
}

export async function readGalleryFromStore(): Promise<GalleryItem[]> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readGalleryFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readGalleryFromDb(db);
}

export async function readGalleryItemByIdFromStore(id: string): Promise<GalleryItem | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readGalleryItemByIdFromPg(sql, id);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readGalleryItemByIdFromDb(db, id);
}

export async function readAdmissionsFromStore(): Promise<AdmissionApplication[]> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readAdmissionsFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readAdmissionsFromDb(db);
}

export async function readAdmissionByIdFromStore(id: string): Promise<AdmissionApplication | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readAdmissionByIdFromPg(sql, id);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readAdmissionByIdFromDb(db, id);
}

export async function readInquiriesFromStore(): Promise<ContactInquiry[]> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readInquiriesFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readInquiriesFromDb(db);
}

export async function readInquiryByIdFromStore(id: string): Promise<ContactInquiry | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readInquiryByIdFromPg(sql, id);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readInquiryByIdFromDb(db, id);
}

export async function getAuthStatusFromStore(rawSessionTokenHash?: string): Promise<AdminAuthSnapshot> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return getAdminAuthSnapshotFromPg(sql, rawSessionTokenHash);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.getAdminAuthSnapshotFromDb(db, rawSessionTokenHash);
}

export async function setupSuperAdminInStore(
  account: SuperAdminAccount
): Promise<{ conflict: boolean; account?: SuperAdminAccount }> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return createSingleSuperAdminInPg(sql, account);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.createSingleSuperAdminInDb(db, account);
}

export async function createAdminSessionInStore(session: AdminSessionRecord): Promise<void> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    await createAdminSessionInPg(sql, session);
    return;
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  sqlite.createAdminSessionInDb(db, session);
}

export async function deleteAdminSessionFromStore(tokenHash: string): Promise<void> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    await deleteAdminSessionFromPg(sql, tokenHash);
    return;
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  sqlite.deleteAdminSessionFromDb(db, tokenHash);
}

export async function updateAdminPasswordInStore(
  adminId: string,
  nextPasswordHash: string,
  keepTokenHash?: string,
  nextSession?: AdminSessionRecord
): Promise<boolean> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateAdminPasswordInPg(sql, adminId, nextPasswordHash, keepTokenHash, nextSession);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateAdminPasswordInDb(db, adminId, nextPasswordHash, keepTokenHash, nextSession);
}

export async function createPublicAdmissionInStore(
  input: PublicAdmissionCreateInput
): Promise<PublicAdmissionCreateResult> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return createPublicAdmissionInPg(sql, input);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.createPublicAdmissionInDb(db, input);
}

export async function createPublicReviewInStore(
  record: StudentReview
): Promise<PublicReviewCreateResult> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return createPublicReviewInPg(sql, record);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.createPublicReviewInDb(db, record);
}

export async function createPublicInquiryInStore(
  record: ContactInquiry
): Promise<PublicInquiryCreateResult> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return createPublicInquiryInPg(sql, record);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.createPublicInquiryInDb(db, record);
}

export async function createCourseInStore(
  course: Omit<Course, 'slug'>,
  slugPrefix: string
): Promise<Course> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return createCourseInPg(sql, course, slugPrefix);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.createCourseInDb(db, course, slugPrefix);
}

export async function updateCourseInStore(
  id: string,
  patch: CourseUpdatePatch
): Promise<Course | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateCourseInPg(sql, id, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateCourseInDb(db, id, patch);
}

export async function updateAdmissionInStore(
  id: string,
  patch: AdmissionUpdatePatch
): Promise<AdmissionApplication | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateAdmissionInPg(sql, id, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateAdmissionInDb(db, id, patch);
}

export async function createStoryInStore(story: SuccessStory): Promise<SuccessStory> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return createStoryInPg(sql, story);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.createStoryInDb(db, story);
}

export async function updateStoryInStore(
  id: string,
  patch: StoryUpdatePatch
): Promise<SuccessStory | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateStoryInPg(sql, id, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateStoryInDb(db, id, patch);
}

export async function createProjectInStore(project: StudentProject): Promise<StudentProject> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return createProjectInPg(sql, project);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.createProjectInDb(db, project);
}

export async function updateProjectInStore(
  id: string,
  patch: ProjectUpdatePatch
): Promise<StudentProject | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateProjectInPg(sql, id, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateProjectInDb(db, id, patch);
}

export async function createAdminReviewInStore(review: StudentReview): Promise<StudentReview> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return createAdminReviewInPg(sql, review);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.createAdminReviewInDb(db, review);
}

export async function updateReviewInStore(
  id: string,
  patch: ReviewUpdatePatch
): Promise<StudentReview | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateReviewInPg(sql, id, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateReviewInDb(db, id, patch);
}

export async function moderateReviewInStore(
  id: string,
  status: ReviewModerationStatus,
  published: boolean
): Promise<StudentReview | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return moderateReviewInPg(sql, id, status, published);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.moderateReviewInDb(db, id, status, published);
}

export async function createGalleryItemInStore(item: GalleryItem): Promise<GalleryItem> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return createGalleryItemInPg(sql, item);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.createGalleryItemInDb(db, item);
}

export async function updateGalleryItemInStore(
  id: string,
  patch: GalleryUpdatePatch
): Promise<GalleryItem | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateGalleryItemInPg(sql, id, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateGalleryItemInDb(db, id, patch);
}

export async function updateInquiryInStore(
  id: string,
  patch: InquiryUpdatePatch
): Promise<ContactInquiry | null> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateInquiryInPg(sql, id, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateInquiryInDb(db, id, patch);
}

export async function updateHomepageContentInStore(
  patch: HomepageUpdatePatch
): Promise<HomepageContent> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateHomepageContentInPg(sql, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateHomepageContentInDb(db, patch);
}

export async function updateAboutContentInStore(patch: AboutUpdatePatch): Promise<AboutContent> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateAboutContentInPg(sql, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateAboutContentInDb(db, patch);
}

export async function updateSiteSettingsInStore(
  patch: Partial<SiteSettings>
): Promise<SiteSettings> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateSiteSettingsInPg(sql, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateSiteSettingsInDb(db, patch);
}

export async function updateWebsiteControlsInStore(
  patch: Partial<WebsiteControls>
): Promise<WebsiteControls> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return updateWebsiteControlsInPg(sql, patch);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.updateWebsiteControlsInDb(db, patch);
}

export async function deleteRecordFromStore(
  table: DeletableEntityTable,
  id: string
): Promise<boolean> {
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return deleteRecordByIdFromPg(sql, table, id);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.deleteRecordByIdFromDb(db, table, id);
}

export async function cleanupExpiredRateLimitsInStore(
  maxAgeMs: number = RATE_LIMIT_MAX_WINDOW_MS,
  now: number = Date.now()
): Promise<number> {
  if (isPostgresConfigured()) {
    return cleanupExpiredRateLimitsInPg(maxAgeMs, now);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.cleanupExpiredRateLimitsInDb(db, maxAgeMs, now);
}

export async function cleanupExpiredRateLimitsIfDueInStore(
  intervalMs: number = RATE_LIMIT_CLEANUP_INTERVAL_MS,
  maxAgeMs: number = RATE_LIMIT_MAX_WINDOW_MS,
  now: number = Date.now()
): Promise<{ ran: boolean; deletedCount: number }> {
  if (isPostgresConfigured()) {
    return cleanupExpiredRateLimitsIfDueInPg(intervalMs, maxAgeMs, now);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.cleanupExpiredRateLimitsIfDueInDb(db, intervalMs, maxAgeMs, now);
}

const VERCEL_REQUEST_CONTEXT_SYMBOL = Symbol.for('@vercel/request-context');
let lastCleanupTriggerAt = 0;
let cleanupInFlightPromise: Promise<{ ran: boolean; deletedCount: number }> | null = null;

function registerVercelWaitUntil(promise: Promise<unknown>): void {
  try {
    const store = globalThis as Record<PropertyKey, unknown>;
    const ctxContainer = store[VERCEL_REQUEST_CONTEXT_SYMBOL] as
      | { get?: () => { waitUntil?: (p: Promise<unknown>) => void } | undefined }
      | undefined;
    const waitUntil = ctxContainer?.get?.()?.waitUntil;
    if (typeof waitUntil === 'function') {
      waitUntil(promise);
    }
  } catch {
    // Non-fatal outside Vercel serverless runtime
  }
}

export function scheduleExpiredRateLimitCleanup(options?: {
  intervalMs?: number;
  maxAgeMs?: number;
  now?: number;
}): boolean {
  const intervalMs = Math.max(1000, Math.floor(options?.intervalMs ?? RATE_LIMIT_CLEANUP_INTERVAL_MS));
  const maxAgeMs = Math.max(1000, Math.floor(options?.maxAgeMs ?? RATE_LIMIT_MAX_WINDOW_MS));
  const now = Math.floor(options?.now ?? Date.now());

  if (cleanupInFlightPromise || now - lastCleanupTriggerAt < intervalMs) {
    return false;
  }

  lastCleanupTriggerAt = now;

  const task = Promise.resolve()
    .then(() => cleanupExpiredRateLimitsIfDueInStore(intervalMs, maxAgeMs, now))
    .catch(() => ({ ran: false, deletedCount: 0 }))
    .finally(() => {
      if (cleanupInFlightPromise === task) {
        cleanupInFlightPromise = null;
      }
    });

  cleanupInFlightPromise = task;
  registerVercelWaitUntil(task);
  return true;
}

export async function waitForPendingRateLimitCleanup(): Promise<void> {
  if (cleanupInFlightPromise) {
    await cleanupInFlightPromise;
  }
}

export function resetRateLimitCleanupStateForTests(): void {
  lastCleanupTriggerAt = 0;
}

export async function shutdownDatabase(): Promise<void> {
  await waitForPendingRateLimitCleanup();
  if (isPostgresConfigured()) {
    await shutdownPostgres();
    return;
  }
  const sqlite = await loadSqliteModule();
  sqlite.checkpointAndCloseDatabase();
}
