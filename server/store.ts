import {
  DATA_DIR,
  LEGACY_STORE_FILE_PATH,
  UPLOAD_DIR,
  checkDatabaseHealth,
  getDatabase,
  readAllFromDb,
  writeAllToDb,
} from './db.ts';
import type { AcademyStoreData, AdminSessionRecord, SuperAdminAccount } from './db.ts';

export type { AcademyStoreData, AdminSessionRecord, SuperAdminAccount };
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
