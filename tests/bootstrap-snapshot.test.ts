import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { neon, neonConfig } from '@neondatabase/serverless';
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

const tmpDbRel = `data/.tmp-bootstrap-snapshot-${Date.now()}.db`;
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

interface SnapshotData {
  courses: Array<Record<string, unknown>>;
  siteSettings: Record<string, unknown>;
  homepageContent: Record<string, unknown>;
}

function makeFieldDefs(names: string[]) {
  return names.map((name, idx) => ({
    name,
    tableID: 1,
    columnID: idx + 1,
    dataTypeID: 25, // TEXT (returned as string)
    dataTypeSize: -1,
    dataTypeModifier: -1,
    format: 'text',
  }));
}

function makeCourseRow(id: string, title: string, category: string) {
  return {
    id,
    sort_order: '0',
    slug: `${id}-slug`,
    title,
    category,
    short_description: 'Short desc',
    full_description: 'Full desc',
    duration: '12 Weeks',
    fee: 'PKR 25,000',
    level: 'Beginner',
    schedule: 'Mon-Wed',
    format: 'Online & On-Campus',
    visual_theme: 'fullstack',
    image_url: null,
    featured: 'true',
    outcomes_json: '["Build real apps"]',
    curriculum_json: '[]',
    published: 'true',
  };
}

describe('readAllFromPg() READ ONLY REPEATABLE READ transaction & bootstrap snapshot consistency', async () => {
  const { readAllFromPg } = await import('../server/postgres.ts');
  const { INITIAL_ABOUT_CONTENT, INITIAL_HOMEPAGE_CONTENT, INITIAL_SITE_SETTINGS } = await import(
    '../src/data/academyData.ts'
  );

  it('dispatches all 10 SELECT queries in one Neon HTTP batch transaction with IsolationLevel=RepeatableRead and ReadOnly=true', async () => {
    const capturedRequests: Array<{
      headers: Record<string, string>;
      queries: Array<{ query: string; params: unknown[] }>;
    }> = [];

    // Mock MVCC snapshot state: v1 before concurrent write, v2 after concurrent write
    const snapshotV1: SnapshotData = {
      courses: [makeCourseRow('crs-v1', 'Initial Course', 'Web Development')],
      siteSettings: {
        ...INITIAL_SITE_SETTINGS,
        courseCategories: ['Web Development'],
      },
      homepageContent: {
        ...INITIAL_HOMEPAGE_CONTENT,
        heroTitle: 'Hero V1',
      },
    };

    const snapshotV2: SnapshotData = {
      courses: [
        makeCourseRow('crs-v2', 'Concurrent New Course', 'AI Engineering'),
        makeCourseRow('crs-v1', 'Initial Course', 'Web Development'),
      ],
      siteSettings: {
        ...INITIAL_SITE_SETTINGS,
        courseCategories: ['Web Development', 'AI Engineering'],
      },
      homepageContent: {
        ...INITIAL_HOMEPAGE_CONTENT,
        heroTitle: 'Hero V2',
      },
    };

    let activeCommittedState: SnapshotData = snapshotV1;

    const mockFetch = async (_url: string, init: RequestInit) => {
      const headers = (init.headers || {}) as Record<string, string>;
      const parsedBody = JSON.parse(String(init.body || '{}')) as {
        queries?: Array<{ query: string; params: unknown[] }>;
      };
      assert.ok(Array.isArray(parsedBody.queries), 'Expected Neon batch transaction payload');

      capturedRequests.push({
        headers,
        queries: parsedBody.queries,
      });

      // Confirm Neon HTTP driver headers guarantee a READ ONLY REPEATABLE READ transaction
      const isRepeatableReadOnly =
        headers['Neon-Batch-Isolation-Level'] === 'RepeatableRead' &&
        headers['Neon-Batch-Read-Only'] === 'true';

      // Take transaction-start snapshot if RepeatableRead, otherwise simulate mid-batch concurrent commit
      const txSnapshot = activeCommittedState;

      const results = parsedBody.queries.map((q, idx) => {
        // Simulate a concurrent write committing mid-way through the multi-table read (at query index 5)
        if (idx === 5 && txSnapshot === snapshotV1) {
          activeCommittedState = snapshotV2;
        }

        const currentView = isRepeatableReadOnly ? txSnapshot : activeCommittedState;
        const sqlText = q.query.trim();

        if (sqlText.includes('FROM admin_users')) {
          return {
            command: 'SELECT',
            rowCount: 1,
            fields: makeFieldDefs(['id', 'email', 'password_hash', 'created_at', 'updated_at']),
            rows: [['super-admin-1', 'admin@example.com', 'scrypt:salt:hash', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z']],
          };
        }
        if (sqlText.includes('FROM admin_sessions')) {
          return {
            command: 'SELECT',
            rowCount: 0,
            fields: makeFieldDefs(['token_hash', 'admin_id', 'created_at', 'expires_at']),
            rows: [],
          };
        }
        if (sqlText.includes('FROM courses')) {
          const cols = Object.keys(currentView.courses[0]);
          return {
            command: 'SELECT',
            rowCount: currentView.courses.length,
            fields: makeFieldDefs(cols),
            rows: currentView.courses.map((row) => cols.map((c) => row[c] ?? null)),
          };
        }
        if (sqlText.includes('FROM site_config')) {
          const rows = [
            ['homepageContent', JSON.stringify(currentView.homepageContent)],
            ['aboutContent', JSON.stringify(INITIAL_ABOUT_CONTENT)],
            ['siteSettings', JSON.stringify(currentView.siteSettings)],
          ];
          return {
            command: 'SELECT',
            rowCount: rows.length,
            fields: makeFieldDefs(['key', 'value_json']),
            rows,
          };
        }

        return {
          command: 'SELECT',
          rowCount: 0,
          fields: makeFieldDefs(['id']),
          rows: [],
        };
      });

      return new Response(JSON.stringify({ results }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    const previousFetchFunction = neonConfig.fetchFunction;
    neonConfig.fetchFunction = mockFetch;
    try {
      const sql = neon('postgres://testuser:testpass@ep-isolated.neon.tech/neondb?sslmode=require', {
        fullResults: true,
      }) as unknown as NeonSqlClient;

      // 1st readAllFromPg() runs while snapshotV2 commits mid-flight -> must return 100% consistent snapshotV1!
      const firstSnapshot = await readAllFromPg(sql);
      assert.equal(capturedRequests.length, 1, 'Expected a single batched Neon HTTP transaction request');
      assert.equal(capturedRequests[0].headers['Neon-Batch-Isolation-Level'], 'RepeatableRead');
      assert.equal(capturedRequests[0].headers['Neon-Batch-Read-Only'], 'true');
      assert.equal(capturedRequests[0].queries.length, 10);

      // Every table in firstSnapshot must match V1 (no torn state mixing V1 courses with V2 siteSettings/homepageContent)
      assert.deepEqual(
        firstSnapshot.courses.map((c) => c.id),
        ['crs-v1']
      );
      assert.deepEqual(firstSnapshot.siteSettings.courseCategories, ['Web Development']);
      assert.equal(firstSnapshot.homepageContent.heroTitle, 'Hero V1');

      // 2nd readAllFromPg() after V2 committed must return 100% consistent snapshotV2 in exact sort order
      const secondSnapshot = await readAllFromPg(sql);
      assert.equal(capturedRequests.length, 2);
      assert.deepEqual(
        secondSnapshot.courses.map((c) => c.id),
        ['crs-v2', 'crs-v1']
      );
      assert.deepEqual(secondSnapshot.siteSettings.courseCategories, [
        'Web Development',
        'AI Engineering',
      ]);
      assert.equal(secondSnapshot.homepageContent.heroTitle, 'Hero V2');
    } finally {
      neonConfig.fetchFunction = previousFetchFunction;
    }
  });
});

describe('Bootstrap HTTP endpoints (/api/public/bootstrap & /api/admin/bootstrap) payload compatibility', async () => {
  const { createApp } = await import('../server/app.ts');
  const { shutdownDatabase } = await import('../server/store.ts');

  let server: http.Server;
  let baseUrl = '';
  let adminCookie = '';

  before(async () => {
    removeDbFiles(tmpDbAbs);
    const app = await createApp({ mountVite: false, serveStatic: false });
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const setupRes = await fetch(`${baseUrl}/api/admin/auth/setup`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
      },
      body: JSON.stringify({
        email: 'bootstrap-test-admin@example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(setupRes.status, 201);

    const loginRes = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
      },
      body: JSON.stringify({
        email: 'bootstrap-test-admin@example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers.get('set-cookie');
    assert.ok(setCookie);
    adminCookie = setCookie.split(';')[0];
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await shutdownDatabase();
    removeDbFiles(tmpDbAbs);
  });

  it('preserves public and admin bootstrap JSON structures and ordering', async () => {
    // Create one published course and one unpublished course
    const c1 = await fetch(`${baseUrl}/api/admin/courses`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
        cookie: adminCookie,
      },
      body: JSON.stringify({
        title: 'Published Course',
        category: 'Web Development',
        shortDescription: 'Short summary',
        fullDescription: 'Full description',
        duration: '8 Weeks',
        fee: 'PKR 20,000',
        level: 'Beginner',
        schedule: 'Mon-Wed',
        format: 'Online & On-Campus',
        visualTheme: 'fullstack',
        featured: true,
        published: true,
        outcomes: ['Outcome 1'],
        curriculum: [],
      }),
    });
    assert.equal(c1.status, 201);

    const c2 = await fetch(`${baseUrl}/api/admin/courses`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
        cookie: adminCookie,
      },
      body: JSON.stringify({
        title: 'Draft Course',
        category: 'Web Development',
        shortDescription: 'Draft summary',
        fullDescription: 'Draft description',
        duration: '8 Weeks',
        fee: 'PKR 20,000',
        level: 'Beginner',
        schedule: 'Thu-Fri',
        format: 'Online & On-Campus',
        visualTheme: 'fullstack',
        featured: false,
        published: false,
        outcomes: [],
        curriculum: [],
      }),
    });
    assert.equal(c2.status, 201);

    const pubRes = await fetch(`${baseUrl}/api/public/bootstrap`);
    assert.equal(pubRes.status, 200);
    const pubData = (await pubRes.json()) as Record<string, unknown>;
    assert.deepEqual(Object.keys(pubData).sort(), [
      'aboutContent',
      'courses',
      'gallery',
      'homepageContent',
      'projects',
      'reviews',
      'siteSettings',
      'stories',
    ]);
    const pubCourses = pubData.courses as Array<{ title: string }>;
    assert.deepEqual(
      pubCourses.map((c) => c.title),
      ['Published Course']
    );

    const adminRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      headers: { cookie: adminCookie },
    });
    assert.equal(adminRes.status, 200);
    const adminData = (await adminRes.json()) as Record<string, unknown>;
    assert.deepEqual(Object.keys(adminData).sort(), [
      'aboutContent',
      'adminEmail',
      'admissions',
      'contactInquiries',
      'courses',
      'gallery',
      'homepageContent',
      'projects',
      'reviews',
      'siteSettings',
      'stories',
    ]);
    assert.equal(adminData.adminEmail, 'bootstrap-test-admin@example.com');
    const adminCourses = adminData.courses as Array<{ title: string }>;
    assert.deepEqual(
      adminCourses.map((c) => c.title),
      ['Draft Course', 'Published Course']
    );
  });
});
