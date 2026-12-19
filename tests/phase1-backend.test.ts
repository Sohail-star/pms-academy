import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Request } from 'express';
import type { NeonSqlClient } from '../server/postgres.ts';

// Isolate completely from PostgreSQL / Neon / production / staging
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

const tmpDbRel = `data/.tmp-phase1-test-${Date.now()}.db`;
const tmpDbAbs = path.resolve(process.cwd(), tmpDbRel);
process.env.DATABASE_PATH = tmpDbRel;

function createMockRequest(options: {
  headers?: Record<string, string | undefined>;
  secure?: boolean;
}): Request {
  const normalized: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(options.headers || {})) {
    normalized[k.toLowerCase()] = v;
  }
  return {
    headers: normalized,
    secure: Boolean(options.secure),
    get(name: string) {
      return normalized[name.toLowerCase()];
    },
  } as unknown as Request;
}

function withEnv(overrides: Record<string, string | undefined>, fn: () => void): void {
  const prev = new Map<string, string | undefined>();
  for (const [k, v] of Object.entries(overrides)) {
    prev.set(k, process.env[k]);
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    fn();
  } finally {
    for (const [k, v] of prev.entries()) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

interface RecordedQuery {
  text: string;
  params: unknown[];
}

function createMockPgClient(options: {
  queryHandler?: (text: string, params: unknown[]) => { rows: Record<string, unknown>[] };
  transactionHandler?: (queries: RecordedQuery[]) => Array<{ rows: Record<string, unknown>[] }>;
}) {
  const queries: RecordedQuery[] = [];
  const transactions: RecordedQuery[][] = [];

  const sql = {
    async query(text: string, params: unknown[] = []) {
      queries.push({ text, params });
      return options.queryHandler ? options.queryHandler(text, params) : { rows: [] };
    },
    async transaction(callback: (txn: { query: (text: string, params?: unknown[]) => RecordedQuery }) => RecordedQuery[]) {
      const txnQueries: RecordedQuery[] = [];
      const built = callback({
        query(text: string, params: unknown[] = []) {
          const entry = { text, params };
          txnQueries.push(entry);
          return entry;
        },
      });
      transactions.push(built);
      return options.transactionHandler
        ? options.transactionHandler(built)
        : built.map(() => ({ rows: [] }));
    },
  } as unknown as NeonSqlClient;

  return { sql, queries, transactions };
}

function sampleCourseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'course-tx1',
    slug: 'ai-bootcamp-abcd',
    title: 'AI Bootcamp',
    category: 'Artificial Intelligence',
    short_description: 'Short desc',
    full_description: 'Full desc',
    duration: '8 Weeks',
    fee: 'PKR 25,000',
    level: 'Beginner',
    schedule: 'Evening',
    format: 'Online',
    visual_theme: 'ai',
    image_url: null,
    featured: false,
    outcomes_json: '["Outcome 1"]',
    curriculum_json: '[{"module":"01","topics":["Intro"]}]',
    published: true,
    ...overrides,
  };
}

function sampleReviewRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'rev-pg1',
    student_name: 'Sara Ali',
    initials: 'SA',
    course_name: 'Web Dev',
    rating: 5,
    review_text: 'Excellent hands-on training and mentorship!',
    review_date: 'December 2026',
    status: 'approved',
    featured: false,
    published: true,
    ...overrides,
  };
}

function extractSessionCookie(res: Response): string {
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/pms_super_admin_session=[^;]+/);
  return match ? match[0] : '';
}

describe('Phase 1 security helpers (HSTS, Permissions-Policy, scoped Blob URLs)', async () => {
  const {
    HSTS_HEADER_VALUE,
    PERMISSIONS_POLICY_VALUE,
    isScopedAcademyBlobUrl,
    shouldSendHstsHeader,
  } = await import('../server/security.ts');

  it('sends HSTS only on HTTPS/trusted proxy or Vercel runtimes, never plain local HTTP', () => {
    withEnv({ VERCEL: undefined, K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      assert.equal(
        shouldSendHstsHeader(
          createMockRequest({
            secure: false,
            headers: {
              'x-forwarded-proto': 'https',
              origin: 'https://spoofed.example',
            },
          })
        ),
        false
      );
      assert.equal(shouldSendHstsHeader(createMockRequest({ secure: true })), true);
    });

    withEnv({ VERCEL: '1', K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      assert.equal(shouldSendHstsHeader(createMockRequest({ secure: false })), true);
    });

    withEnv({ VERCEL: undefined, K_SERVICE: 'svc-1', TRUST_PROXY: undefined }, () => {
      assert.equal(
        shouldSendHstsHeader(
          createMockRequest({ secure: false, headers: { 'x-forwarded-proto': 'https' } })
        ),
        true
      );
      assert.equal(
        shouldSendHstsHeader(
          createMockRequest({ secure: false, headers: { 'x-forwarded-proto': 'http' } })
        ),
        false
      );
    });

    assert.equal(HSTS_HEADER_VALUE, 'max-age=31536000; includeSubDomains');
    assert.ok(PERMISSIONS_POLICY_VALUE.includes('camera=()'));
  });

  it('restricts Vercel Blob deletion strictly to /pms-academy/ image filenames', () => {
    assert.equal(
      isScopedAcademyBlobUrl(
        'https://abc123.public.blob.vercel-storage.com/pms-academy/123e4567-e89b-12d3-a456-426614174000.png'
      ),
      true
    );
    assert.equal(
      isScopedAcademyBlobUrl(
        'https://abc123.blob.vercel-storage.com/pms-academy/abcdef12-3456-7890-abcd-ef1234567890.webp'
      ),
      true
    );
    assert.equal(
      isScopedAcademyBlobUrl(
        'https://abc123.public.blob.vercel-storage.com/other-app/123e4567-e89b-12d3-a456-426614174000.png'
      ),
      false
    );
    assert.equal(
      isScopedAcademyBlobUrl(
        'https://abc123.public.blob.vercel-storage.com/pms-academy/../other-app/123e4567-e89b-12d3-a456-426614174000.png'
      ),
      false
    );
    assert.equal(
      isScopedAcademyBlobUrl(
        'https://abc123.public.blob.vercel-storage.com/pms-academy/%2e%2e/other/123e4567-e89b-12d3-a456-426614174000.png'
      ),
      false
    );
    assert.equal(
      isScopedAcademyBlobUrl(
        'https://abc123.public.blob.vercel-storage.com/pms-academy/123e4567-e89b-12d3-a456-426614174000.svg'
      ),
      false
    );
    assert.equal(
      isScopedAcademyBlobUrl(
        'http://abc123.public.blob.vercel-storage.com/pms-academy/123e4567-e89b-12d3-a456-426614174000.png'
      ),
      false
    );
    assert.equal(
      isScopedAcademyBlobUrl(
        'https://evil.example.com/pms-academy/123e4567-e89b-12d3-a456-426614174000.png'
      ),
      false
    );
  });
});

describe('Phase 1 HTTP API integration tests (isolated SQLite)', async () => {
  const { createApp } = await import('../server/app.ts');
  const { getDatabase, updateReviewInDb, createAdminReviewInDb } = await import(
    '../server/db.ts'
  );
  const { PERMISSIONS_POLICY_VALUE } = await import('../server/security.ts');

  let server: http.Server;
  let baseUrl = '';
  let sessionCookie = '';
  let createdCourseId = '';

  const csrfHeaders = () => ({
    Origin: baseUrl,
    'X-Requested-With': 'XMLHttpRequest',
  });

  before(async () => {
    const app = await createApp({ mountVite: false, serveStatic: false });
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;

    // Setup Super Admin and sign in
    const setupRes = await fetch(`${baseUrl}/api/admin/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...csrfHeaders() },
      body: JSON.stringify({
        email: 'admin@pms.test',
        password: 'InitialPassword123!',
      }),
    });
    assert.equal(setupRes.status, 201);

    const loginRes = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...csrfHeaders() },
      body: JSON.stringify({
        email: 'admin@pms.test',
        password: 'InitialPassword123!',
      }),
    });
    assert.equal(loginRes.status, 200);
    sessionCookie = extractSessionCookie(loginRes);
    assert.ok(sessionCookie);

    // Ensure at least one published course exists for admission duplicate tests
    const coursesRes = await fetch(`${baseUrl}/api/public/courses`);
    const courses = (await coursesRes.json()) as Array<{ id: string }>;
    if (courses.length > 0) {
      createdCourseId = courses[0].id;
    } else {
      const createCourseRes = await fetch(`${baseUrl}/api/admin/courses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie,
          ...csrfHeaders(),
        },
        body: JSON.stringify({
          title: 'Phase 1 Test Course',
          category: 'Test Category',
          published: true,
        }),
      });
      assert.equal(createCourseRes.status, 201);
      createdCourseId = ((await createCourseRes.json()) as { id: string }).id;
    }
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    try {
      (await getDatabase()).close();
    } catch {
      // Ignore if already closed
    }
    for (const suffix of ['', '-wal', '-shm']) {
      try {
        fs.unlinkSync(`${tmpDbAbs}${suffix}`);
      } catch {
        // Ignore cleanup errors for absent files
      }
    }
  });

  it('sets Permissions-Policy and omits HSTS on plain local HTTP responses', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('permissions-policy'), PERMISSIONS_POLICY_VALUE);
    assert.equal(res.headers.get('strict-transport-security'), null);
  });

  it('runs auth and CSRF before parsing upload bodies and caps JSON payload below 4.5MB', async () => {
    const oversizedJson = JSON.stringify({
      dataBase64: 'A'.repeat(4_800_000),
    });

    const unauthRes = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...csrfHeaders() },
      body: oversizedJson,
    });
    assert.equal(unauthRes.status, 401);

    const noCsrfRes = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: oversizedJson,
    });
    assert.equal(noCsrfRes.status, 403);

    const authedOversizedRes = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
        ...csrfHeaders(),
      },
      body: oversizedJson,
    });
    assert.equal(authedOversizedRes.status, 413);
  });

  it('rejects DELETE /api/admin/uploads for Vercel Blob URLs outside /pms-academy/', async () => {
    const res = await fetch(`${baseUrl}/api/admin/uploads`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
        ...csrfHeaders(),
      },
      body: JSON.stringify({
        url: 'https://abc123.public.blob.vercel-storage.com/other-prefix/123e4567-e89b-12d3-a456-426614174000.png',
      }),
    });
    assert.equal(res.status, 400);
  });

  it('supports GET /api/admin/reviews/:id and blocks publishing pending or rejected reviews', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/admin/reviews/rev-missing`);
    assert.equal(unauthRes.status, 401);

    const missingRes = await fetch(`${baseUrl}/api/admin/reviews/rev-missing`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(missingRes.status, 404);

    // Reject creating pending or rejected reviews with published=true
    const badPending = await fetch(`${baseUrl}/api/admin/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({
        studentName: 'Bad Pending',
        reviewText: 'Should not publish while pending.',
        rating: 5,
        status: 'pending',
        published: true,
      }),
    });
    assert.equal(badPending.status, 400);

    const badRejected = await fetch(`${baseUrl}/api/admin/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({
        studentName: 'Bad Rejected',
        reviewText: 'Should not publish while rejected.',
        rating: 4,
        status: 'rejected',
        published: true,
      }),
    });
    assert.equal(badRejected.status, 400);

    // Create valid pending review
    const createRes = await fetch(`${baseUrl}/api/admin/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({
        studentName: 'Ayesha Khan',
        reviewText: 'Great practical learning environment and mentors!',
        rating: 5,
        status: 'pending',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { id: string; status: string; published: boolean };
    assert.equal(created.status, 'pending');
    assert.equal(created.published, false);

    // GET single review works
    const getRes = await fetch(`${baseUrl}/api/admin/reviews/${created.id}`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(getRes.status, 200);
    assert.equal(((await getRes.json()) as { id: string }).id, created.id);

    // Partial PATCH { published: true } on pending review is rejected
    const patchPendingPub = await fetch(`${baseUrl}/api/admin/reviews/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({ published: true }),
    });
    assert.equal(patchPendingPub.status, 400);

    // PUT { status: 'rejected', published: true } is rejected
    const putRejectPub = await fetch(`${baseUrl}/api/admin/reviews/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({ status: 'rejected', published: true }),
    });
    assert.equal(putRejectPub.status, 400);

    // Approve & reject transitions maintain invariant
    const approveRes = await fetch(`${baseUrl}/api/admin/reviews/${created.id}/approve`, {
      method: 'POST',
      headers: { Cookie: sessionCookie, ...csrfHeaders() },
    });
    assert.equal(approveRes.status, 200);
    const approved = (await approveRes.json()) as { status: string; published: boolean };
    assert.equal(approved.status, 'approved');
    assert.equal(approved.published, true);

    const rejectRes = await fetch(`${baseUrl}/api/admin/reviews/${created.id}/reject`, {
      method: 'POST',
      headers: { Cookie: sessionCookie, ...csrfHeaders() },
    });
    assert.equal(rejectRes.status, 200);
    const rejected = (await rejectRes.json()) as { status: string; published: boolean };
    assert.equal(rejected.status, 'rejected');
    assert.equal(rejected.published, false);

    // Direct SQLite helper defense-in-depth
    const db = await getDatabase();
    const forced = updateReviewInDb(db, created.id, { published: true });
    assert.equal(forced?.status, 'rejected');
    assert.equal(forced?.published, false);

    const directCreated = createAdminReviewInDb(db, {
      id: 'rev-direct-test',
      studentName: 'Direct Test',
      initials: 'DT',
      rating: 4,
      reviewText: 'Direct helper should never publish pending reviews.',
      reviewDate: 'December 2026',
      status: 'pending',
      featured: false,
      published: true,
    });
    assert.equal(directCreated.published, false);
  });

  it('clears replied_at when adminReply is cleared', async () => {
    const createRes = await fetch(`${baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bilal Ahmed',
        email: 'bilal@example.com',
        subject: 'Timing Question',
        message: 'When does the next weekend cohort begin?',
      }),
    });
    assert.equal(createRes.status, 201);
    const inquiry = (await createRes.json()) as { id: string };

    const replyRes = await fetch(`${baseUrl}/api/admin/inquiries/${inquiry.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({ adminReply: 'It starts on Monday.' }),
    });
    assert.equal(replyRes.status, 200);
    const replied = (await replyRes.json()) as {
      status: string;
      adminReply?: string;
      repliedAt?: string;
    };
    assert.equal(replied.status, 'Reviewed');
    assert.equal(replied.adminReply, 'It starts on Monday.');
    assert.ok(replied.repliedAt);

    const clearRes = await fetch(`${baseUrl}/api/admin/inquiries/${inquiry.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({ adminReply: '' }),
    });
    assert.equal(clearRes.status, 200);
    const cleared = (await clearRes.json()) as { adminReply?: string; repliedAt?: string };
    assert.equal(cleared.adminReply, undefined);
    assert.equal(cleared.repliedAt, undefined);
  });

  it('prevents duplicate submissions (409) for admissions, reviews, and inquiries', async () => {
    const admissionPayload = {
      fullName: 'Hamza Tariq',
      fatherName: 'Tariq Mahmood',
      whatsappNumber: '+92 300 1234567',
      email: 'hamza.dup@example.com',
      city: 'Lahore',
      courseId: createdCourseId,
      educationQualification: 'BSCS',
      preferredTiming: 'Evening',
      studyMode: 'Online',
      additionalMessage: 'Ready to join.',
    };

    const adm1 = await fetch(`${baseUrl}/api/public/admissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(admissionPayload),
    });
    assert.equal(adm1.status, 201);
    const adm1Record = (await adm1.json()) as { id: string };

    // Exact duplicate
    const adm2 = await fetch(`${baseUrl}/api/public/admissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(admissionPayload),
    });
    assert.equal(adm2.status, 409);

    // Same normalized phone with different email
    const adm3 = await fetch(`${baseUrl}/api/public/admissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...admissionPayload,
        whatsappNumber: '923001234567',
        email: 'other.email@example.com',
      }),
    });
    assert.equal(adm3.status, 409);

    // Once rejected, re-application is permitted
    const rejectAdm = await fetch(`${baseUrl}/api/admin/admissions/${adm1Record.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({ status: 'Rejected' }),
    });
    assert.equal(rejectAdm.status, 200);
    const admReapply = await fetch(`${baseUrl}/api/public/admissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(admissionPayload),
    });
    assert.equal(admReapply.status, 201);

    // Reviews duplicate (case/trim-insensitive)
    const rev1 = await fetch(`${baseUrl}/api/public/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentName: 'Usman Raza',
        courseName: 'Web Development',
        rating: 5,
        reviewText: 'Hands-on labs made full-stack concepts easy to master.',
      }),
    });
    assert.equal(rev1.status, 201);
    const rev2 = await fetch(`${baseUrl}/api/public/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentName: '  usman raza ',
        courseName: 'web development',
        rating: 5,
        reviewText: '  hands-on labs made full-stack concepts easy to master. ',
      }),
    });
    assert.equal(rev2.status, 409);

    // Inquiries duplicate
    const inqPayload = {
      name: 'Nadia Siddiqui',
      email: 'nadia.dup@example.com',
      subject: 'Fee Structure',
      message: 'Please share the installment plan.',
    };
    const inq1 = await fetch(`${baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inqPayload),
    });
    assert.equal(inq1.status, 201);
    const inq2 = await fetch(`${baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...inqPayload,
        email: 'NADIA.DUP@EXAMPLE.COM',
        subject: '  fee structure ',
      }),
    });
    assert.equal(inq2.status, 409);
  });

  it('rotates session, revokes other sessions, and rate-limits POST /api/admin/auth/password', async () => {
    // Open a second concurrent session
    const secondLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...csrfHeaders() },
      body: JSON.stringify({
        email: 'admin@pms.test',
        password: 'InitialPassword123!',
      }),
    });
    assert.equal(secondLogin.status, 200);
    const secondCookie = extractSessionCookie(secondLogin);
    assert.ok(secondCookie && secondCookie !== sessionCookie);

    const oldCookie = sessionCookie;
    const changeRes = await fetch(`${baseUrl}/api/admin/auth/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: oldCookie, ...csrfHeaders() },
      body: JSON.stringify({
        currentPassword: 'InitialPassword123!',
        newPassword: 'RotatedPassword456!',
      }),
    });
    assert.equal(changeRes.status, 200);
    assert.equal(((await changeRes.json()) as { sessionRotated: boolean }).sessionRotated, true);

    const rotatedCookie = extractSessionCookie(changeRes);
    assert.ok(rotatedCookie && rotatedCookie !== oldCookie && rotatedCookie !== secondCookie);

    // Old and other sessions are revoked; rotated session works
    assert.equal(
      (await fetch(`${baseUrl}/api/admin/auth/me`, { headers: { Cookie: oldCookie } })).status,
      401
    );
    assert.equal(
      (await fetch(`${baseUrl}/api/admin/auth/me`, { headers: { Cookie: secondCookie } })).status,
      401
    );
    assert.equal(
      (await fetch(`${baseUrl}/api/admin/auth/me`, { headers: { Cookie: rotatedCookie } })).status,
      200
    );

    sessionCookie = rotatedCookie;

    // Trigger rate limit on repeated failed password changes (10 allowed, 11th => 429)
    for (let i = 0; i < 10; i++) {
      const attempt = await fetch(`${baseUrl}/api/admin/auth/password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
        body: JSON.stringify({
          currentPassword: 'WrongPassword!',
          newPassword: 'AnotherPassword789!',
        }),
      });
      assert.equal(attempt.status, 401);
    }

    const blocked = await fetch(`${baseUrl}/api/admin/auth/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({
        currentPassword: 'WrongPassword!',
        newPassword: 'AnotherPassword789!',
      }),
    });
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get('retry-after'));
  });
});

describe('Phase 1 PostgreSQL query & transaction contracts (mocked Neon client)', async () => {
  const {
    createCourseInPg,
    createPublicAdmissionInPg,
    createPublicInquiryInPg,
    createPublicReviewInPg,
    moderateReviewInPg,
    readReviewByIdFromPg,
    updateAdminPasswordInPg,
    updateCourseInPg,
    updateInquiryInPg,
    updateReviewInPg,
  } = await import('../server/postgres.ts');

  it('wraps course creation and category sync inside one transaction', async () => {
    const mock = createMockPgClient({
      transactionHandler: (qs) => qs.map((_, idx) => ({ rows: idx === 0 ? [sampleCourseRow()] : [] })),
    });

    const created = await createCourseInPg(
      mock.sql,
      {
        id: 'course-tx1',
        title: 'AI Bootcamp',
        category: 'Artificial Intelligence',
        shortDescription: 'Short',
        fullDescription: 'Full',
        duration: '8 Weeks',
        fee: 'PKR 25,000',
        level: 'Beginner',
        schedule: 'Evening',
        format: 'Online Live',
        visualTheme: 'fullstack',
        featured: false,
        outcomes: ['Outcome 1'],
        curriculum: [{ module: '01', topics: ['Intro'] }],
        published: true,
      },
      'ai-bootcamp'
    );

    assert.equal(created.id, 'course-tx1');
    assert.equal(mock.transactions.length, 1);
    assert.equal(mock.transactions[0].length, 2);
    assert.match(mock.transactions[0][0].text, /INSERT INTO courses/i);
    assert.match(mock.transactions[0][1].text, /INSERT INTO site_config/i);
    assert.match(mock.transactions[0][1].text, /ON CONFLICT \(key\) DO UPDATE/i);
  });

  it('wraps course category update and site_config sync inside one transaction', async () => {
    const mock = createMockPgClient({
      transactionHandler: (qs) =>
        qs.map((_, idx) => ({
          rows: idx === 0 ? [sampleCourseRow({ category: 'Cloud Native' })] : [],
        })),
    });

    const updated = await updateCourseInPg(mock.sql, 'course-tx1', { category: 'Cloud Native' });
    assert.equal(updated?.category, 'Cloud Native');
    assert.equal(mock.transactions.length, 1);
    assert.equal(mock.transactions[0].length, 2);
    assert.match(mock.transactions[0][0].text, /UPDATE courses SET/i);
    assert.match(mock.transactions[0][1].text, /EXISTS \(SELECT 1 FROM courses/i);
  });

  it('rotates session atomically inside updateAdminPasswordInPg transaction', async () => {
    const mock = createMockPgClient({
      transactionHandler: (qs) => qs.map((_, idx) => ({ rows: idx === 0 ? [{ id: 'super-admin-1' }] : [] })),
    });

    const ok = await updateAdminPasswordInPg(mock.sql, 'super-admin-1', 'new-hash', undefined, {
      tokenHash: 'next-token-hash',
      adminId: 'super-admin-1',
      createdAt: 1000,
      expiresAt: 2000,
    });
    assert.equal(ok, true);
    assert.equal(mock.transactions.length, 1);
    assert.equal(mock.transactions[0].length, 3);
    assert.match(mock.transactions[0][0].text, /UPDATE admin_users/i);
    assert.match(mock.transactions[0][1].text, /DELETE FROM admin_sessions WHERE admin_id = \$1$/i);
    assert.match(mock.transactions[0][2].text, /INSERT INTO admin_sessions/i);
  });

  it('enforces review publish invariant and reads single reviews in PG helpers', async () => {
    const mock = createMockPgClient({
      queryHandler: () => ({ rows: [sampleReviewRow({ status: 'rejected', published: false })] }),
    });

    const loaded = await readReviewByIdFromPg(mock.sql, 'rev-pg1');
    assert.equal(loaded?.id, 'rev-pg1');

    await moderateReviewInPg(mock.sql, 'rev-pg1', 'rejected', true);
    assert.equal(mock.queries[1].params[2], false);

    await updateReviewInPg(mock.sql, 'rev-pg1', { status: 'pending', published: true });
    assert.equal(mock.queries[2].params[2], false);

    await updateReviewInPg(mock.sql, 'rev-pg1', { published: true });
    assert.match(mock.queries[3].text, /CASE WHEN status = 'approved' THEN \$2 ELSE FALSE END/i);
  });

  it('clears replied_at when adminReply is null in updateInquiryInPg', async () => {
    const mock = createMockPgClient({
      queryHandler: () => ({
        rows: [
          {
            id: 'inq-pg1',
            name: 'Test',
            email: 't@example.com',
            subject: 'Sub',
            message: 'Msg',
            submitted_at: '2026-12-19',
            status: 'Reviewed',
            admin_reply: null,
            replied_at: null,
          },
        ],
      }),
    });

    await updateInquiryInPg(mock.sql, 'inq-pg1', { adminReply: null, repliedAt: null });
    assert.match(mock.queries[0].text, /admin_reply = \$2, replied_at = \$3/i);
    assert.equal(mock.queries[0].params[1], null);
    assert.equal(mock.queries[0].params[2], null);
  });

  it('returns duplicate status when atomic PG INSERT ... NOT EXISTS inserts zero rows', async () => {
    const admMock = createMockPgClient({
      queryHandler: (text) => {
        const trimmed = text.trim();
        if (/^SELECT/i.test(trimmed) && /FROM site_config/i.test(trimmed)) {
          return {
            rows: [
              {
                key: 'siteSettings',
                value_json: JSON.stringify({
                  controls: { showAdmissionForm: true },
                  admissionsOpen: true,
                }),
              },
            ],
          };
        }
        if (/^SELECT/i.test(trimmed) && /FROM courses/i.test(trimmed)) {
          return { rows: [sampleCourseRow({ id: 'course-1', title: 'Course 1', published: true })] };
        }
        return { rows: [] };
      },
    });
    const admResult = await createPublicAdmissionInPg(admMock.sql, {
      id: 'adm-1',
      fullName: 'A',
      fatherName: 'B',
      whatsappNumber: '923001234567',
      email: 'a@example.com',
      city: 'Lahore',
      courseId: 'course-1',
      educationQualification: 'BS',
      preferredTiming: 'Evening',
      studyMode: 'Online',
      additionalMessage: '',
      submittedAt: '2026-12-19',
    });
    assert.equal(admResult.status, 'duplicate');
    const admTxQueries = admMock.transactions.flat();
    assert.ok(admTxQueries.some((q) => /pg_advisory_xact_lock/i.test(q.text)));
    assert.ok(admTxQueries.some((q) => /NOT EXISTS/i.test(q.text)));

    const revMock = createMockPgClient({
      queryHandler: (text) => {
        const trimmed = text.trim();
        return /^SELECT/i.test(trimmed) && /FROM site_config/i.test(trimmed)
          ? {
              rows: [
                {
                  key: 'siteSettings',
                  value_json: JSON.stringify({
                    controls: { allowReviewSubmissions: true },
                    allowReviewSubmissions: true,
                  }),
                },
              ],
            }
          : { rows: [] };
      },
    });
    const revResult = await createPublicReviewInPg(revMock.sql, {
      id: 'rev-1',
      studentName: 'A',
      initials: 'A',
      courseName: 'Web',
      rating: 5,
      reviewText: 'Great course and amazing mentors!',
      reviewDate: 'December 2026',
      status: 'pending',
      featured: false,
      published: false,
    });
    assert.equal(revResult.status, 'duplicate');

    const inqMock = createMockPgClient({
      queryHandler: (text) => {
        const trimmed = text.trim();
        return /^SELECT/i.test(trimmed) && /FROM site_config/i.test(trimmed)
          ? {
              rows: [
                {
                  key: 'siteSettings',
                  value_json: JSON.stringify({
                    controls: { allowContactSubmissions: true },
                    allowContactSubmissions: true,
                  }),
                },
              ],
            }
          : { rows: [] };
      },
    });
    const inqResult = await createPublicInquiryInPg(inqMock.sql, {
      id: 'inq-1',
      name: 'A',
      email: 'a@example.com',
      subject: 'Hello',
      message: 'Message body',
      submittedAt: '2026-12-19',
      status: 'New',
    });
    assert.equal(inqResult.status, 'duplicate');
  });
});
