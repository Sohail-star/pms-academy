import path from 'node:path';
import type {
  AcademyStoreData,
  AdminAuthSnapshot,
  AdminSessionRecord,
  DeletableEntityTable,
  SuperAdminAccount,
} from './db-defaults.ts';
import {
  checkPostgresHealth,
  createAdminSessionInPg,
  createSingleSuperAdminInPg,
  deleteAdminSessionFromPg,
  deleteRecordByIdFromPg,
  getAdminAuthSnapshotFromPg,
  getPostgresPool,
  isPostgresConfigured,
  readAllFromPg,
  shutdownPostgres,
  updateAdminPasswordInPg,
  writeAllToPg,
} from './postgres.ts';

export type {
  AcademyStoreData,
  AdminAuthSnapshot,
  AdminSessionRecord,
  DeletableEntityTable,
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

let writeQueue: Promise<void> = Promise.resolve();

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
  await writeQueue;
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return readAllFromPg(sql);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.readAllFromDb(db);
}

export async function getAuthStatusFromStore(rawSessionTokenHash?: string): Promise<AdminAuthSnapshot> {
  await writeQueue;
  if (isPostgresConfigured()) {
    const sql = await getPostgresPool();
    return getAdminAuthSnapshotFromPg(sql, rawSessionTokenHash);
  }
  const sqlite = await loadSqliteModule();
  const db = await sqlite.getDatabase();
  return sqlite.getAdminAuthSnapshotFromDb(db, rawSessionTokenHash);
}

export function setupSuperAdminInStore(
  account: SuperAdminAccount
): Promise<{ conflict: boolean; account?: SuperAdminAccount }> {
  const next = writeQueue.then(async () => {
    if (isPostgresConfigured()) {
      const sql = await getPostgresPool();
      return createSingleSuperAdminInPg(sql, account);
    }
    const sqlite = await loadSqliteModule();
    const db = await sqlite.getDatabase();
    return sqlite.createSingleSuperAdminInDb(db, account);
  });

  writeQueue = next.then(
    () => undefined,
    () => undefined
  );

  return next;
}

export function createAdminSessionInStore(session: AdminSessionRecord): Promise<void> {
  const next = writeQueue.then(async () => {
    if (isPostgresConfigured()) {
      const sql = await getPostgresPool();
      await createAdminSessionInPg(sql, session);
      return;
    }
    const sqlite = await loadSqliteModule();
    const db = await sqlite.getDatabase();
    sqlite.createAdminSessionInDb(db, session);
  });

  writeQueue = next.then(
    () => undefined,
    () => undefined
  );

  return next;
}

export function deleteAdminSessionFromStore(tokenHash: string): Promise<void> {
  const next = writeQueue.then(async () => {
    if (isPostgresConfigured()) {
      const sql = await getPostgresPool();
      await deleteAdminSessionFromPg(sql, tokenHash);
      return;
    }
    const sqlite = await loadSqliteModule();
    const db = await sqlite.getDatabase();
    sqlite.deleteAdminSessionFromDb(db, tokenHash);
  });

  writeQueue = next.then(
    () => undefined,
    () => undefined
  );

  return next;
}

export function updateAdminPasswordInStore(
  adminId: string,
  nextPasswordHash: string,
  keepTokenHash?: string
): Promise<boolean> {
  const next = writeQueue.then(async () => {
    if (isPostgresConfigured()) {
      const sql = await getPostgresPool();
      return updateAdminPasswordInPg(sql, adminId, nextPasswordHash, keepTokenHash);
    }
    const sqlite = await loadSqliteModule();
    const db = await sqlite.getDatabase();
    return sqlite.updateAdminPasswordInDb(db, adminId, nextPasswordHash, keepTokenHash);
  });

  writeQueue = next.then(
    () => undefined,
    () => undefined
  );

  return next;
}

export function mutateStore<T>(mutator: (store: AcademyStoreData) => Promise<T> | T): Promise<T> {
  const next = writeQueue.then(async () => {
    if (isPostgresConfigured()) {
      const sql = await getPostgresPool();
      const store = await readAllFromPg(sql);
      const result = await mutator(store);
      const now = Date.now();
      store.sessions = store.sessions.filter((s) => s.expiresAt > now);
      await writeAllToPg(sql, store);
      return result;
    }
    const sqlite = await loadSqliteModule();
    const db = await sqlite.getDatabase();
    const store = sqlite.readAllFromDb(db);
    const result = await mutator(store);
    const now = Date.now();
    store.sessions = store.sessions.filter((s) => s.expiresAt > now);
    sqlite.writeAllToDb(db, store);
    return result;
  });

  writeQueue = next.then(
    () => undefined,
    () => undefined
  );

  return next;
}

export function deleteRecordFromStore(
  table: DeletableEntityTable,
  id: string
): Promise<boolean> {
  const next = writeQueue.then(async () => {
    if (isPostgresConfigured()) {
      const sql = await getPostgresPool();
      return deleteRecordByIdFromPg(sql, table, id);
    }
    const sqlite = await loadSqliteModule();
    const db = await sqlite.getDatabase();
    return sqlite.deleteRecordByIdFromDb(db, table, id);
  });

  writeQueue = next.then(
    () => undefined,
    () => undefined
  );

  return next;
}

export async function shutdownDatabase(): Promise<void> {
  await writeQueue;
  if (isPostgresConfigured()) {
    await shutdownPostgres();
    return;
  }
  const sqlite = await loadSqliteModule();
  sqlite.checkpointAndCloseDatabase();
}
