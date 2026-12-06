import {
  DATA_DIR,
  LEGACY_STORE_FILE_PATH,
  UPLOAD_DIR,
  checkDatabaseHealth as checkSqliteHealth,
  checkpointAndCloseDatabase,
  createAdminSessionInDb,
  createSingleSuperAdminInDb,
  deleteAdminSessionFromDb,
  deleteRecordByIdFromDb,
  getAdminAuthSnapshotFromDb,
  getDatabase,
  readAllFromDb,
  updateAdminPasswordInDb,
  writeAllToDb,
} from './db.ts';
import type {
  AcademyStoreData,
  AdminAuthSnapshot,
  AdminSessionRecord,
  DeletableEntityTable,
  SuperAdminAccount,
} from './db.ts';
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
export { DATA_DIR, UPLOAD_DIR };
export const STORE_FILE_PATH = LEGACY_STORE_FILE_PATH;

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
  return checkSqliteHealth();
}

export async function readStore(): Promise<AcademyStoreData> {
  await writeQueue;
  if (isPostgresConfigured()) {
    const pool = await getPostgresPool();
    return readAllFromPg(pool);
  }
  const db = await getDatabase();
  return readAllFromDb(db);
}

export async function getAuthStatusFromStore(rawSessionTokenHash?: string): Promise<AdminAuthSnapshot> {
  await writeQueue;
  if (isPostgresConfigured()) {
    const pool = await getPostgresPool();
    return getAdminAuthSnapshotFromPg(pool, rawSessionTokenHash);
  }
  const db = await getDatabase();
  return getAdminAuthSnapshotFromDb(db, rawSessionTokenHash);
}

export function setupSuperAdminInStore(
  account: SuperAdminAccount
): Promise<{ conflict: boolean; account?: SuperAdminAccount }> {
  const next = writeQueue.then(async () => {
    if (isPostgresConfigured()) {
      const pool = await getPostgresPool();
      return createSingleSuperAdminInPg(pool, account);
    }
    const db = await getDatabase();
    return createSingleSuperAdminInDb(db, account);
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
      const pool = await getPostgresPool();
      await createAdminSessionInPg(pool, session);
      return;
    }
    const db = await getDatabase();
    createAdminSessionInDb(db, session);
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
      const pool = await getPostgresPool();
      await deleteAdminSessionFromPg(pool, tokenHash);
      return;
    }
    const db = await getDatabase();
    deleteAdminSessionFromDb(db, tokenHash);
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
      const pool = await getPostgresPool();
      return updateAdminPasswordInPg(pool, adminId, nextPasswordHash, keepTokenHash);
    }
    const db = await getDatabase();
    return updateAdminPasswordInDb(db, adminId, nextPasswordHash, keepTokenHash);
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
      const pool = await getPostgresPool();
      const store = await readAllFromPg(pool);
      const result = await mutator(store);
      const now = Date.now();
      store.sessions = store.sessions.filter((s) => s.expiresAt > now);
      await writeAllToPg(pool, store);
      return result;
    }
    const db = await getDatabase();
    const store = readAllFromDb(db);
    const result = await mutator(store);
    const now = Date.now();
    store.sessions = store.sessions.filter((s) => s.expiresAt > now);
    writeAllToDb(db, store);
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
      const pool = await getPostgresPool();
      return deleteRecordByIdFromPg(pool, table, id);
    }
    const db = await getDatabase();
    return deleteRecordByIdFromDb(db, table, id);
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
  }
  checkpointAndCloseDatabase();
}
