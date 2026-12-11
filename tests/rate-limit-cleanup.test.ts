import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, describe, it } from 'node:test';
import type { NeonSqlClient } from '../server/postgres.ts';

// Strictly isolate from production and staging databases
const ENV_KEYS_TO_ISOLATE = [
  'DATABASE_URL',
  'POSTGRES_URL',
  'NEON_DATABASE_URL',
  'POSTGRES_PRISMA_URL',
  'DATABASE_URL_UNPOOLED',
  'POSTGRES_URL_NON_POOLING',
  'STAGING_DATABASE_URL',
  'VERCEL',
  'K_SERVICE',
  'TRUST_PROXY',
] as const;

for (const key of ENV_KEYS_TO_ISOLATE) {
  delete process.env[key];
}

const tmpDbRel = `data/.tmp-rate-limit-cleanup-${Date.now()}.db`;
const tmpDbAbs = path.resolve(process.cwd(), tmpDbRel);
process.env.DATABASE_PATH = tmpDbRel;

function removeDbFiles(absPath: string): void {
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    try {
      fs.rmSync(absPath + suffix, { force: true });
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Isolated in-memory SQLite-backed simulator for NeonSqlClient.query() that executes
 * the exact parameterized PostgreSQL cleanup statements and atomic claim-and-delete CTE
 * semantics without connecting to any external database.
 */
function createIsolatedPgMockClient() {
  const mem = new DatabaseSync(':memory:');
  mem.exec(`
    CREATE TABLE site_config (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE rate_limits (
      key TEXT PRIMARY KEY,
      timestamps_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  const recordedQueries: Array<{ text: string; params: unknown[] }> = [];

  const mockSql = {
    async query(text: string, params: unknown[] = []) {
      recordedQueries.push({ text, params });
      const normalized = text.replace(/\s+/g, ' ').trim();

      if (normalized.startsWith('DELETE FROM rate_limits WHERE updated_at <= $1')) {
        assert.equal(params.length, 1);
        const cutoff = Number(params[0]);
        const res = mem.prepare(`DELETE FROM rate_limits WHERE updated_at <= ?`).run(cutoff);
        return { rows: [], rowCount: Number(res.changes ?? 0) };
      }

      if (normalized.startsWith('WITH claimed AS (')) {
        assert.equal(params.length, 4);
        const nextVal = String(params[0]);
        const nextUpdatedIso = String(params[1]);
        const claimThreshold = Number(params[2]);
        const expiryCutoff = Number(params[3]);

        // Emulate PostgreSQL READ COMMITTED row-level serialization for ON CONFLICT DO UPDATE
        const existing = mem
          .prepare(`SELECT value_json FROM site_config WHERE key = 'rate_limits_last_cleanup_at' LIMIT 1`)
          .get() as { value_json?: string } | undefined;

        const existingVal =
          existing?.value_json && /^\d+$/.test(existing.value_json) ? Number(existing.value_json) : 0;

        const claimed = !existing || existingVal <= claimThreshold;
        if (!claimed) {
          return { rows: [{ ran: false, deleted_count: 0 }], rowCount: 1 };
        }

        mem
          .prepare(
            `INSERT INTO site_config (key, value_json, updated_at)
             VALUES ('rate_limits_last_cleanup_at', ?, ?)
             ON CONFLICT(key) DO UPDATE SET
               value_json = excluded.value_json,
               updated_at = excluded.updated_at`
          )
          .run(nextVal, nextUpdatedIso);

        const delRes = mem
          .prepare(`DELETE FROM rate_limits WHERE updated_at <= ?`)
          .run(expiryCutoff);

        return {
          rows: [{ ran: true, deleted_count: Number(delRes.changes ?? 0) }],
          rowCount: 1,
        };
      }

      throw new Error(`Unexpected SQL query in mock: ${normalized}`);
    },
  } as unknown as NeonSqlClient;

  return { mem, mockSql, recordedQueries };
}

describe('Rate-limit expired record cleanup (SQLite, PostgreSQL, and throttled scheduler)', async () => {
  const dbMod = await import('../server/db.ts');
  const pgMod = await import('../server/postgres.ts');
  const storeMod = await import('../server/store.ts');
  const securityMod = await import('../server/security.ts');
  const { RATE_LIMIT_CLEANUP_INTERVAL_MS, RATE_LIMIT_MAX_WINDOW_MS } = await import(
    '../server/db-defaults.ts'
  );

  let db: DatabaseSync;

  before(async () => {
    removeDbFiles(tmpDbAbs);
    db = await dbMod.getDatabase();
  });

  after(async () => {
    await storeMod.shutdownDatabase();
    removeDbFiles(tmpDbAbs);
  });

  it('SQLite cleanupExpiredRateLimitsInDb deletes only expired rows and preserves active auth & public records', () => {
    db.exec(`DELETE FROM rate_limits; DELETE FROM site_config WHERE key = 'rate_limits_last_cleanup_at';`);

    const now = 1_700_000_000_000;
    const insert = db.prepare(
      `INSERT INTO rate_limits (key, timestamps_json, updated_at) VALUES (?, ?, ?)`
    );

    // Expired records (> 15m old)
    insert.run('auth:198.51.100.1', JSON.stringify([now - 16 * 60 * 1000]), now - 16 * 60 * 1000);
    insert.run('pub:contact:198.51.100.2', JSON.stringify([now - 20 * 60 * 1000]), now - 20 * 60 * 1000);
    insert.run('auth:198.51.100.3', JSON.stringify([now - 15 * 60 * 1000]), now - 15 * 60 * 1000);

    // Active records (within 15m / 10m windows)
    insert.run('auth:203.0.113.10', JSON.stringify([now - 14 * 60 * 1000]), now - 14 * 60 * 1000);
    insert.run('pub:admissions:203.0.113.11', JSON.stringify([now - 9 * 60 * 1000]), now - 9 * 60 * 1000);
    insert.run('pub:reviews:203.0.113.12', JSON.stringify([now - 1_000]), now - 1_000);

    const deletedCount = dbMod.cleanupExpiredRateLimitsInDb(db, RATE_LIMIT_MAX_WINDOW_MS, now);
    assert.equal(deletedCount, 3);

    const remainingKeys = (
      db.prepare(`SELECT key FROM rate_limits ORDER BY key ASC`).all() as Array<{ key: string }>
    ).map((r) => r.key);

    assert.deepEqual(remainingKeys, [
      'auth:203.0.113.10',
      'pub:admissions:203.0.113.11',
      'pub:reviews:203.0.113.12',
    ]);

    // Verify idx_rate_limits_updated_at index exists
    const idx = db
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_rate_limits_updated_at'`
      )
      .get() as { name?: string } | undefined;
    assert.equal(idx?.name, 'idx_rate_limits_updated_at');
  });

  it('SQLite cleanupExpiredRateLimitsIfDueInDb throttles across concurrent callers and runs again once interval passes', async () => {
    db.exec(`DELETE FROM rate_limits; DELETE FROM site_config WHERE key = 'rate_limits_last_cleanup_at';`);

    const t0 = 1_700_000_000_000;
    const insert = db.prepare(
      `INSERT INTO rate_limits (key, timestamps_json, updated_at) VALUES (?, ?, ?)`
    );
    insert.run('auth:old-1', JSON.stringify([t0 - 16 * 60 * 1000]), t0 - 16 * 60 * 1000);
    insert.run('auth:old-2', JSON.stringify([t0 - 30 * 60 * 1000]), t0 - 30 * 60 * 1000);
    insert.run('auth:active-1', JSON.stringify([t0 - 2 * 60 * 1000]), t0 - 2 * 60 * 1000);

    // Simulate 10 concurrent cleanup invocations at t0
    const outcomes = await Promise.all(
      Array.from({ length: 10 }, () =>
        Promise.resolve().then(() =>
          dbMod.cleanupExpiredRateLimitsIfDueInDb(
            db,
            RATE_LIMIT_CLEANUP_INTERVAL_MS,
            RATE_LIMIT_MAX_WINDOW_MS,
            t0
          )
        )
      )
    );

    const runners = outcomes.filter((o) => o.ran);
    assert.equal(runners.length, 1);
    assert.equal(runners[0].deletedCount, 2);
    assert.equal(outcomes.filter((o) => !o.ran).length, 9);

    // Calling again inside the 5-minute interval should skip cleanly
    insert.run('pub:contact:newly-expired', JSON.stringify([t0 - 20 * 60 * 1000]), t0 - 20 * 60 * 1000);
    const skipped = dbMod.cleanupExpiredRateLimitsIfDueInDb(
      db,
      RATE_LIMIT_CLEANUP_INTERVAL_MS,
      RATE_LIMIT_MAX_WINDOW_MS,
      t0 + 60_000
    );
    assert.deepEqual(skipped, { ran: false, deletedCount: 0 });

    // Once interval elapses, cleanup runs again and preserves active record
    const ranAgain = dbMod.cleanupExpiredRateLimitsIfDueInDb(
      db,
      RATE_LIMIT_CLEANUP_INTERVAL_MS,
      RATE_LIMIT_MAX_WINDOW_MS,
      t0 + RATE_LIMIT_CLEANUP_INTERVAL_MS
    );
    assert.deepEqual(ranAgain, { ran: true, deletedCount: 1 });

    const remaining = (
      db.prepare(`SELECT key FROM rate_limits`).all() as Array<{ key: string }>
    ).map((r) => r.key);
    assert.deepEqual(remaining, ['auth:active-1']);
  });

  it('PostgreSQL cleanupExpiredRateLimitsInPg & cleanupExpiredRateLimitsIfDueInPg use parameterized queries, delete expired rows, keep active rows, and coordinate concurrent calls', async () => {
    const { mem, mockSql, recordedQueries } = createIsolatedPgMockClient();
    const t0 = 1_700_000_000_000;

    try {
      const insert = mem.prepare(
        `INSERT INTO rate_limits (key, timestamps_json, updated_at) VALUES (?, ?, ?)`
      );
      insert.run('auth:pg-expired-1', JSON.stringify([t0 - 20 * 60 * 1000]), t0 - 20 * 60 * 1000);
      insert.run('pub:admissions:pg-expired-2', JSON.stringify([t0 - 16 * 60 * 1000]), t0 - 16 * 60 * 1000);
      insert.run('auth:pg-active-1', JSON.stringify([t0 - 14 * 60 * 1000]), t0 - 14 * 60 * 1000);
      insert.run('pub:contact:pg-active-2', JSON.stringify([t0 - 5 * 60 * 1000]), t0 - 5 * 60 * 1000);

      // Concurrent invocations across simulated serverless instances
      const concurrent = await Promise.all(
        Array.from({ length: 8 }, () =>
          pgMod.cleanupExpiredRateLimitsIfDueInPg(
            RATE_LIMIT_CLEANUP_INTERVAL_MS,
            RATE_LIMIT_MAX_WINDOW_MS,
            t0,
            mockSql
          )
        )
      );

      const winners = concurrent.filter((c) => c.ran);
      assert.equal(winners.length, 1);
      assert.equal(winners[0].deletedCount, 2);
      assert.equal(concurrent.filter((c) => !c.ran).length, 7);

      // Verify parameterized query bindings (no embedded literal cutoff values)
      assert.ok(recordedQueries.length === 8);
      for (const q of recordedQueries) {
        assert.ok(q.text.includes('$1::text') && q.text.includes('$4::bigint'));
        assert.equal(q.params[0], String(t0));
        assert.equal(q.params[2], t0 - RATE_LIMIT_CLEANUP_INTERVAL_MS);
        assert.equal(q.params[3], t0 - RATE_LIMIT_MAX_WINDOW_MS);
      }

      const remainingKeys = (
        mem.prepare(`SELECT key FROM rate_limits ORDER BY key ASC`).all() as Array<{ key: string }>
      ).map((r) => r.key);
      assert.deepEqual(remainingKeys, ['auth:pg-active-1', 'pub:contact:pg-active-2']);

      // Direct targeted delete helper test
      insert.run('auth:pg-expired-3', JSON.stringify([t0 - 18 * 60 * 1000]), t0 - 18 * 60 * 1000);
      const deletedDirect = await pgMod.cleanupExpiredRateLimitsInPg(
        RATE_LIMIT_MAX_WINDOW_MS,
        t0,
        mockSql
      );
      assert.equal(deletedDirect, 1);
      assert.equal(
        (mem.prepare(`SELECT COUNT(*) AS cnt FROM rate_limits`).get() as { cnt: number }).cnt,
        2
      );
    } finally {
      mem.close();
    }
  });

  it('checkAuthRateLimit / checkPublicRateLimit throttle background cleanup (not on every request), attach to Vercel waitUntil, and preserve limits', async () => {
    db.exec(`DELETE FROM rate_limits; DELETE FROM site_config WHERE key = 'rate_limits_last_cleanup_at';`);
    storeMod.resetRateLimitCleanupStateForTests();

    const now = Date.now();
    const insert = db.prepare(
      `INSERT INTO rate_limits (key, timestamps_json, updated_at) VALUES (?, ?, ?)`
    );
    insert.run('auth:stale-seed-1', JSON.stringify([now - 30 * 60 * 1000]), now - 30 * 60 * 1000);

    // Simulate Vercel Request Context with waitUntil
    const waitUntilPromises: Promise<unknown>[] = [];
    const symbolKey = Symbol.for('@vercel/request-context');
    const prevContext = (globalThis as Record<PropertyKey, unknown>)[symbolKey];
    (globalThis as Record<PropertyKey, unknown>)[symbolKey] = {
      get: () => ({
        waitUntil: (promise: Promise<unknown>) => {
          waitUntilPromises.push(promise);
        },
      }),
    };

    try {
      // First rate-limit check schedules 1 non-blocking cleanup and registers it with waitUntil
      for (let i = 0; i < 10; i++) {
        const res = await securityMod.checkAuthRateLimit('203.0.113.90');
        assert.equal(res.allowed, true);
      }

      // 11th attempt must still be blocked (auth threshold 10 / 15m unchanged)
      const blocked = await securityMod.checkAuthRateLimit('203.0.113.90');
      assert.equal(blocked.allowed, false);
      assert.ok(blocked.retryAfterSec > 0);

      // Even across 11 auth checks + 16 public checks, background cleanup was scheduled ONLY ONCE!
      for (let i = 0; i < 15; i++) {
        const pub = await securityMod.checkPublicRateLimit('203.0.113.91', 'contact');
        assert.equal(pub.allowed, true);
      }
      const pubBlocked = await securityMod.checkPublicRateLimit('203.0.113.91', 'contact');
      assert.equal(pubBlocked.allowed, false);

      assert.equal(waitUntilPromises.length, 1);
      await storeMod.waitForPendingRateLimitCleanup();
      await Promise.all(waitUntilPromises);

      // Stale seed row was cleaned up, while active auth & public buckets remain intact
      const remaining = (
        db.prepare(`SELECT key FROM rate_limits ORDER BY key ASC`).all() as Array<{ key: string }>
      ).map((r) => r.key);
      assert.deepEqual(remaining, ['auth:203.0.113.90', 'pub:contact:203.0.113.91']);

      // Inserting another expired row immediately does NOT trigger another cleanup inside the throttle window
      insert.run('pub:reviews:stale-seed-2', JSON.stringify([now - 25 * 60 * 1000]), now - 25 * 60 * 1000);
      await securityMod.checkPublicRateLimit('203.0.113.92', 'reviews');
      assert.equal(waitUntilPromises.length, 1);

      const stillPresent = db
        .prepare(`SELECT key FROM rate_limits WHERE key = 'pub:reviews:stale-seed-2'`)
        .get() as { key: string } | undefined;
      assert.equal(stillPresent?.key, 'pub:reviews:stale-seed-2');
    } finally {
      if (prevContext === undefined) {
        delete (globalThis as Record<PropertyKey, unknown>)[symbolKey];
      } else {
        (globalThis as Record<PropertyKey, unknown>)[symbolKey] = prevContext;
      }
      storeMod.resetRateLimitCleanupStateForTests();
    }
  });
});
