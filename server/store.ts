import {
  DATA_DIR,
  LEGACY_STORE_FILE_PATH,
  UPLOAD_DIR,
  checkDatabaseHealth,
  checkpointAndCloseDatabase,
  deleteRecordByIdFromDb,
  getDatabase,
  readAllFromDb,
  writeAllToDb,
} from './db.ts';
import type {
  AcademyStoreData,
  AdminSessionRecord,
  DeletableEntityTable,
  SuperAdminAccount,
} from './db.ts';

export type { AcademyStoreData, AdminSessionRecord, DeletableEntityTable, SuperAdminAccount };
export { DATA_DIR, UPLOAD_DIR, checkDatabaseHealth };
export const STORE_FILE_PATH = LEGACY_STORE_FILE_PATH;

let writeQueue: Promise<void> = Promise.resolve();

export async function readStore(): Promise<AcademyStoreData> {
  await writeQueue;
  const db = await getDatabase();
  return readAllFromDb(db);
}

export function mutateStore<T>(mutator: (store: AcademyStoreData) => Promise<T> | T): Promise<T> {
  const next = writeQueue.then(async () => {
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
  checkpointAndCloseDatabase();
}
