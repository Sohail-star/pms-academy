import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { Readable } from 'node:stream';
import { after, before, describe, it } from 'node:test';
import type { Request, Response } from 'express';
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

const tmpDbRel = `data/.tmp-phase2-test-${Date.now()}.db`;
const tmpDbAbs = path.resolve(process.cwd(), tmpDbRel);
process.env.DATABASE_PATH = tmpDbRel;

function extractSessionCookie(res: globalThis.Response): string {
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/pms_super_admin_session=[^;]+/);
  return match ? match[0] : '';
}

interface RecordedQuery {
  text: string;
  params: unknown[];
}

/**
 * In-memory PostgreSQL transaction simulator with real async advisory locks
 * and atomic rollback on failure. Used solely because no isolated Neon test
 * branch is provisioned in this environment.
 */
function createInMemoryPgSimulator(options?: { failOnSiteConfigUpsert?: boolean }) {
  const locks = new Map<string, Promise<void>>();
  const state = {
    courses: new Map<string, Record<string, unknown>>(),
    siteConfig: new Map<string, { value_json: string; updated_at: string }>(),
    admissions: [] as Array<Record<string, unknown>>,
    reviews: [] as Array<Record<string, unknown>>,
    inquiries: [] as Array<Record<string, unknown>>,
  };
  const transactions: RecordedQuery[][] = [];
  const acquiredLocksPerTx: string[][] = [];

  async function acquireLock(key: string): Promise<() => void> {
    while (locks.has(key)) {
      await locks.get(key);
    }
    let release!: () => void;
    const promise = new Promise<void>((resolve) => {
      release = resolve;
    });
    locks.set(key, promise);
    return () => {
      locks.delete(key);
      release();
    };
  }

  function snapshotState() {
    return {
      courses: new Map([...state.courses.entries()].map(([k, v]) => [k, { ...v }])),
      siteConfig: new Map([...state.siteConfig.entries()].map(([k, v]) => [k, { ...v }])),
      admissions: state.admissions.map((r) => ({ ...r })),
      reviews: state.reviews.map((r) => ({ ...r })),
      inquiries: state.inquiries.map((r) => ({ ...r })),
    };
  }

  function restoreState(snap: ReturnType<typeof snapshotState>) {
    state.courses = snap.courses;
    state.siteConfig = snap.siteConfig;
    state.admissions = snap.admissions;
    state.reviews = snap.reviews;
    state.inquiries = snap.inquiries;
  }

  function assertPgParamsSafe(text: string, params: unknown[]): void {
    for (let i = 0; i < params.length; i++) {
      const value = params[i];
      if (typeof value === 'string' && value.includes('\0')) {
        const err = new Error('invalid byte sequence for encoding "UTF8": 0x00') as Error & {
          code?: string;
        };
        err.code = '22021';
        throw err;
      }
    }
    if (/^SELECT pg_advisory_xact_lock\(/i.test(text.trim())) {
      const lockArg = params[0];
      if (typeof lockArg !== 'string' || !/^-?\d+$/.test(lockArg)) {
        throw new Error(`Invalid bigint advisory lock parameter: ${String(lockArg)}`);
      }
      const bi = BigInt(lockArg);
      const minBigInt = -(1n << 63n);
      const maxBigInt = (1n << 63n) - 1n;
      if (bi < minBigInt || bi > maxBigInt) {
        throw new Error(`Advisory lock bigint out of range: ${lockArg}`);
      }
    }
  }

  function execSingle(text: string, params: unknown[]): { rows: Record<string, unknown>[] } {
    assertPgParamsSafe(text, params);
    const t = text.trim();

    if (/^SELECT pg_advisory_xact_lock/i.test(t)) {
      return { rows: [{ pg_advisory_xact_lock: '' }] };
    }

    if (/^SELECT \* FROM courses WHERE id = \$1/i.test(t)) {
      const found = state.courses.get(String(params[0]));
      return { rows: found ? [{ ...found }] : [] };
    }

    if (/^SELECT key, value_json FROM site_config/i.test(t)) {
      const row = state.siteConfig.get('siteSettings');
      return { rows: row ? [{ key: 'siteSettings', value_json: row.value_json }] : [] };
    }

    if (/^INSERT INTO admissions/i.test(t)) {
      const course = state.courses.get(String(params[7]));
      if (!course || !course.published) return { rows: [] };
      const emailNorm = String(params[13]);
      const phoneNorm = String(params[14]);
      const submittedAt = String(params[12]);
      const exists = state.admissions.some(
        (a) =>
          a.course_id === course.id &&
          a.submitted_at === submittedAt &&
          !['Rejected', 'Archived'].includes(String(a.status)) &&
          (String(a.email).trim().toLowerCase() === emailNorm ||
            (phoneNorm !== '' && String(a.whatsapp_number).replace(/\D/g, '') === phoneNorm))
      );
      if (exists) return { rows: [] };
      const row: Record<string, unknown> = {
        id: params[0],
        reference_code: params[1],
        full_name: params[2],
        father_name: params[3],
        whatsapp_number: params[4],
        email: params[5],
        city: params[6],
        course_id: course.id,
        course_title: course.title,
        education_qualification: params[8],
        preferred_timing: params[9],
        study_mode: params[10],
        additional_message: params[11],
        submitted_at: submittedAt,
        status: 'Pending Review',
        admin_notes: null,
      };
      state.admissions.push(row);
      return { rows: [{ ...row }] };
    }

    if (/^INSERT INTO student_reviews/i.test(t)) {
      const name = String(params[1]).trim().toLowerCase();
      const courseName = String(params[3] ?? '').trim().toLowerCase();
      const reviewText = String(params[5]).trim().toLowerCase();
      const exists = state.reviews.some(
        (r) =>
          String(r.student_name).trim().toLowerCase() === name &&
          String(r.course_name ?? '').trim().toLowerCase() === courseName &&
          String(r.review_text).trim().toLowerCase() === reviewText
      );
      if (exists) return { rows: [] };
      const row: Record<string, unknown> = {
        id: params[0],
        student_name: params[1],
        initials: params[2],
        course_name: params[3],
        rating: params[4],
        review_text: params[5],
        review_date: params[6],
        status: params[7],
        featured: params[8],
        published: params[9],
      };
      state.reviews.push(row);
      return { rows: [{ ...row }] };
    }

    if (/^INSERT INTO contact_inquiries/i.test(t)) {
      const email = String(params[2]).trim().toLowerCase();
      const subject = String(params[3]).trim().toLowerCase();
      const message = String(params[4]).trim().toLowerCase();
      const submittedAt = String(params[5]);
      const exists = state.inquiries.some(
        (i) =>
          String(i.email).trim().toLowerCase() === email &&
          String(i.subject).trim().toLowerCase() === subject &&
          String(i.message).trim().toLowerCase() === message &&
          i.submitted_at === submittedAt
      );
      if (exists) return { rows: [] };
      const row: Record<string, unknown> = {
        id: params[0],
        name: params[1],
        email: params[2],
        subject: params[3],
        message: params[4],
        submitted_at: submittedAt,
        status: params[6],
        admin_reply: params[7],
        replied_at: params[8],
      };
      state.inquiries.push(row);
      return { rows: [{ ...row }] };
    }

    if (/^INSERT INTO courses/i.test(t)) {
      const row: Record<string, unknown> = {
        id: params[0],
        slug: params[1],
        title: params[2],
        category: params[3],
        short_description: params[4],
        full_description: params[5],
        duration: params[6],
        fee: params[7],
        level: params[8],
        schedule: params[9],
        format: params[10],
        visual_theme: params[11],
        image_url: params[12],
        featured: params[13],
        outcomes_json: params[14],
        curriculum_json: params[15],
        published: params[16],
      };
      state.courses.set(String(row.id), row);
      return { rows: [{ ...row }] };
    }

    if (/^UPDATE courses SET/i.test(t)) {
      const id = String(params[0]);
      const existing = state.courses.get(id);
      if (!existing) return { rows: [] };
      const setMatch = t.match(/SET (.+?) WHERE/i);
      if (setMatch) {
        const parts = setMatch[1].split(',').map((p) => p.trim());
        for (const part of parts) {
          const m = part.match(/^([a-z_]+)\s*=\s*\$(\d+)$/i);
          if (m) {
            existing[m[1]] = params[Number(m[2]) - 1];
          }
        }
      }
      state.courses.set(id, existing);
      return { rows: [{ ...existing }] };
    }

    if (/^INSERT INTO site_config/i.test(t)) {
      if (options?.failOnSiteConfigUpsert) {
        throw new Error('Simulated site_config upsert failure');
      }
      const isConditional = /WHERE EXISTS/i.test(t);
      const category = String(params[0]);
      const updatedAt = String(params[1]);
      const seedJson = isConditional ? String(params[3]) : String(params[2]);
      if (isConditional) {
        const courseId = String(params[2]);
        const c = state.courses.get(courseId);
        if (!c || c.category !== category) {
          return { rows: [] };
        }
      }
      const existing = state.siteConfig.get('siteSettings');
      if (!existing) {
        state.siteConfig.set('siteSettings', { value_json: seedJson, updated_at: updatedAt });
      } else {
        const parsed = JSON.parse(existing.value_json) as { courseCategories?: string[] };
        const cats = Array.isArray(parsed.courseCategories) ? parsed.courseCategories : [];
        if (!cats.includes(category)) {
          parsed.courseCategories = [...cats, category];
          state.siteConfig.set('siteSettings', {
            value_json: JSON.stringify(parsed),
            updated_at: updatedAt,
          });
        }
      }
      return { rows: [] };
    }

    if (/^UPDATE admin_users/i.test(t)) {
      return { rows: [] };
    }

    return { rows: [] };
  }

  const sql = {
    async query(text: string, params: unknown[] = []) {
      return execSingle(text, params);
    },
    async transaction(
      callback: (txn: { query: (text: string, params?: unknown[]) => RecordedQuery }) => RecordedQuery[]
    ) {
      const built = callback({
        query(text: string, params: unknown[] = []) {
          return { text, params };
        },
      });
      transactions.push(built);

      for (const q of built) {
        assertPgParamsSafe(q.text, q.params);
      }

      const lockKeys = built
        .filter((q) => /^SELECT pg_advisory_xact_lock/i.test(q.text.trim()))
        .map((q) => String(q.params[0]));
      acquiredLocksPerTx.push(lockKeys);

      const releases: Array<() => void> = [];
      try {
        for (const k of lockKeys) {
          releases.push(await acquireLock(k));
        }
        // Yield once so concurrent callers genuinely contend for the lock
        await new Promise((resolve) => setImmediate(resolve));
        const snap = snapshotState();
        try {
          return built.map((q) => execSingle(q.text, q.params));
        } catch (err) {
          restoreState(snap);
          throw err;
        }
      } finally {
        for (const rel of releases.reverse()) rel();
      }
    },
  } as unknown as NeonSqlClient;

  return { sql, state, transactions, acquiredLocksPerTx };
}

function invokeAppWithPreParsedBody(
  app: import('express').Express,
  options: {
    method: string;
    url: string;
    headers: Record<string, string>;
    body: unknown;
  }
): Promise<{ status: number; bodyText: string; headers: Record<string, unknown>; reqBodyAfter: unknown }> {
  return new Promise((resolve) => {
    const req = new Readable({ read() {} }) as unknown as Record<string, unknown>;
    req.method = options.method;
    req.url = options.url;
    req.originalUrl = options.url;
    const normalizedHeaders = Object.fromEntries(
      Object.entries(options.headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    req.headers = normalizedHeaders;
    req.body = options.body;
    const socket = { remoteAddress: '127.0.0.1' };
    req.socket = socket;
    req.connection = socket;
    req.get = (name: string) => normalizedHeaders[name.toLowerCase()];

    const resHeaders: Record<string, unknown> = {};
    const chunks: Buffer[] = [];
    let statusCode = 200;

    const res = {
      statusCode: 200,
      headersSent: false,
      setHeader(k: string, v: unknown) {
        resHeaders[k.toLowerCase()] = v;
      },
      getHeader(k: string) {
        return resHeaders[k.toLowerCase()];
      },
      removeHeader(k: string) {
        delete resHeaders[k.toLowerCase()];
      },
      writeHead(code: number, hdrs?: Record<string, unknown>) {
        statusCode = code;
        res.statusCode = code;
        if (hdrs) {
          for (const [k, v] of Object.entries(hdrs)) resHeaders[k.toLowerCase()] = v;
        }
        res.headersSent = true;
      },
      write(chunk: Buffer | string) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        return true;
      },
      end(chunk?: Buffer | string) {
        if (chunk !== undefined) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        statusCode = res.statusCode;
        res.headersSent = true;
        resolve({
          status: statusCode,
          bodyText: Buffer.concat(chunks).toString('utf8'),
          headers: resHeaders,
          reqBodyAfter: req.body,
        });
      },
    } as unknown as Response;

    app(req as unknown as Request, res);
  });
}

describe('Phase 2 PostgreSQL advisory-lock concurrency & category upsert (in-memory PG simulator)', async () => {
  const {
    buildAdmissionLockKeys,
    buildInquiryLockKey,
    buildReviewLockKey,
    createCourseInPg,
    createPublicAdmissionInPg,
    createPublicInquiryInPg,
    createPublicReviewInPg,
    updateAdminPasswordInPg,
    updateCourseInPg,
  } = await import('../server/postgres.ts');

  const baseCourse = {
    id: 'course-1',
    title: 'Web Track',
    category: 'New Category',
    shortDescription: 'Short',
    fullDescription: 'Full',
    duration: '8 Weeks',
    fee: 'PKR 20,000',
    level: 'Beginner' as const,
    schedule: 'Evening',
    format: 'Online Live' as const,
    visualTheme: 'fullstack' as const,
    featured: false,
    outcomes: ['Build apps'],
    curriculum: [{ module: '01', topics: ['Intro'] }],
    published: true,
  };

  it('serializes concurrent admission submissions sharing email or normalized phone in deadlock-free order', async () => {
    const sim = createInMemoryPgSimulator();
    sim.state.courses.set('course-1', { id: 'course-1', title: 'Web Track', published: true });

    const baseInput = {
      fullName: 'Ali',
      fatherName: 'Khan',
      whatsappNumber: '+92 300 1234567',
      email: 'ali@example.com',
      city: 'Lahore',
      courseId: 'course-1',
      educationQualification: 'BS',
      preferredTiming: 'Evening',
      studyMode: 'Online' as const,
      additionalMessage: '',
      submittedAt: '2026-12-19',
    };

    // Concurrent identical email
    const [r1, r2] = await Promise.all([
      createPublicAdmissionInPg(sim.sql, { ...baseInput, id: 'adm-1' }),
      createPublicAdmissionInPg(sim.sql, { ...baseInput, id: 'adm-2' }),
    ]);
    assert.deepEqual([r1.status, r2.status].sort(), ['created', 'duplicate']);
    assert.equal(sim.state.admissions.length, 1);

    // Concurrent different email, same normalized phone
    const [r3, r4] = await Promise.all([
      createPublicAdmissionInPg(sim.sql, {
        ...baseInput,
        id: 'adm-3',
        email: 'second@example.com',
        whatsappNumber: '923009998887',
      }),
      createPublicAdmissionInPg(sim.sql, {
        ...baseInput,
        id: 'adm-4',
        email: 'third@example.com',
        whatsappNumber: '+92-300-999-8887',
      }),
    ]);
    assert.deepEqual([r3.status, r4.status].sort(), ['created', 'duplicate']);
    assert.equal(sim.state.admissions.length, 2);

    // Verify every admission transaction acquires bigint locks in numeric sorted order before INSERT
    for (let i = 0; i < sim.transactions.length; i++) {
      const locks = sim.acquiredLocksPerTx[i];
      assert.equal(locks.length, 2);
      const sortedNumeric = [...locks].sort((a, b) => {
        const ba = BigInt(a);
        const bb = BigInt(b);
        return ba < bb ? -1 : ba > bb ? 1 : 0;
      });
      assert.deepEqual(locks, sortedNumeric);
      assert.match(sim.transactions[i][0].text, /pg_advisory_xact_lock\(\$1::bigint\)/i);
      const insertSql = sim.transactions[i][locks.length].text;
      assert.match(insertSql, /INSERT INTO admissions/i);
      assert.match(insertSql, /LOWER\(TRIM\(a\.email\)\) = \$14/i);
    }

    // Existing row with surrounding whitespace in email is still detected as duplicate
    sim.state.admissions.push({
      id: 'adm-ws',
      reference_code: 'PMS-2026-9001',
      full_name: 'Ws User',
      father_name: 'Parent',
      whatsapp_number: '+92 311 0000000',
      email: '  Trimmed@Example.com  ',
      city: 'Lahore',
      course_id: 'course-1',
      course_title: 'Web Track',
      education_qualification: 'BS',
      preferred_timing: 'Evening',
      study_mode: 'Online',
      additional_message: '',
      submitted_at: '2026-12-19',
      status: 'Pending Review',
      admin_notes: null,
    });
    const wsDup = await createPublicAdmissionInPg(sim.sql, {
      ...baseInput,
      id: 'adm-ws-2',
      email: 'trimmed@example.com',
      whatsappNumber: '+92 322 1111111',
    });
    assert.equal(wsDup.status, 'duplicate');
  });

  it('rejects NUL-byte SQL parameters in PG simulator and generates safe deterministic bigint lock keys', async () => {
    const sim = createInMemoryPgSimulator();
    await assert.rejects(
      () => sim.sql.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', ['bad\0key']),
      (err: unknown) => (err as { code?: string }).code === '22021'
    );

    const minBigInt = -(1n << 63n);
    const maxBigInt = (1n << 63n) - 1n;
    const assertSafeBigIntKey = (key: string) => {
      assert.equal(key.includes('\0'), false);
      assert.match(key, /^-?\d+$/);
      const val = BigInt(key);
      assert.ok(val >= minBigInt && val <= maxBigInt);
    };

    // Admission lock keys: deterministic, normalized, NUL-safe, phone optional, numerically sorted
    const admA = buildAdmissionLockKeys('course-1', '2026-12-19', '  ALI@Example.com ', '+92 (300) 123-4567');
    const admB = buildAdmissionLockKeys('course-1', '2026-12-19', 'ali@example.com', '923001234567');
    assert.equal(admA.length, 2);
    assert.deepEqual(admA, admB);
    for (const k of admA) assertSafeBigIntKey(k);
    assert.ok(BigInt(admA[0]) < BigInt(admA[1]));

    // Raw input containing NUL bytes never leaks NUL into lock ID
    const admWithNul = buildAdmissionLockKeys('c\x001', '2026-12-19', 'nul\x00@example.com', '+92\x003001234567');
    for (const k of admWithNul) assertSafeBigIntKey(k);

    // Email-only admission (no phone digits) generates exactly one lock key
    const emailOnly = buildAdmissionLockKeys('course-1', '2026-12-19', 'only@example.com', '---');
    assert.equal(emailOnly.length, 1);
    assertSafeBigIntKey(emailOnly[0]);

    // Different emails with same phone share one lock key (the phone lock) and differ on the other
    const samePhone1 = buildAdmissionLockKeys('course-1', '2026-12-19', 'first@example.com', '+92 300 5556666');
    const samePhone2 = buildAdmissionLockKeys('course-1', '2026-12-19', 'second@example.com', '923005556666');
    assert.equal(samePhone1.filter((k) => samePhone2.includes(k)).length, 1);

    // Verify numeric sorting across multiple inputs (negative/positive and differing digit lengths)
    for (let i = 0; i < 40; i++) {
      const pair = buildAdmissionLockKeys(`course-${i}`, '2026-12-19', `u${i}@example.com`, `9230000000${i}`);
      assert.equal(pair.length, 2);
      assert.ok(BigInt(pair[0]) < BigInt(pair[1]), `Locks not numerically sorted for course-${i}: ${pair}`);
    }

    // Review lock key: deterministic, normalized, undefined/empty/whitespace courseName equivalent, NUL-safe
    const rev1 = buildReviewLockKey({ studentName: 'Sara', courseName: undefined, reviewText: 'Great!' });
    const rev2 = buildReviewLockKey({ studentName: '  sara ', courseName: '   ', reviewText: '  great! ' });
    assert.equal(rev1, rev2);
    assertSafeBigIntKey(rev1);

    const revNul = buildReviewLockKey({ studentName: 'Sa\0ra', courseName: 'Web', reviewText: 'Nice' });
    assertSafeBigIntKey(revNul);

    // JSON tuple serialization prevents delimiter boundary collisions
    const revBoundary1 = buildReviewLockKey({ studentName: 'ab', courseName: 'c', reviewText: 'd' });
    const revBoundary2 = buildReviewLockKey({ studentName: 'a', courseName: 'bc', reviewText: 'd' });
    assert.notEqual(revBoundary1, revBoundary2);

    // Inquiry lock key: deterministic, normalized, NUL-safe
    const inq1 = buildInquiryLockKey({
      submittedAt: '2026-12-19',
      email: '  Bilal@Example.com ',
      subject: ' Fees ',
      message: ' Details ',
    });
    const inq2 = buildInquiryLockKey({
      submittedAt: '2026-12-19',
      email: 'bilal@example.com',
      subject: 'fees',
      message: 'details',
    });
    assert.equal(inq1, inq2);
    assertSafeBigIntKey(inq1);
    assertSafeBigIntKey(
      buildInquiryLockKey({
        submittedAt: '2026-12-19',
        email: 'a\0@b.com',
        subject: 's\0',
        message: 'm\0',
      })
    );
  });

  it('serializes concurrent duplicate reviews and inquiries inside single advisory-locked transactions', async () => {
    const sim = createInMemoryPgSimulator();

    const [rev1, rev2] = await Promise.all([
      createPublicReviewInPg(sim.sql, {
        id: 'rev-1',
        studentName: 'Sara',
        initials: 'S',
        courseName: 'Web Track',
        rating: 5,
        reviewText: 'Amazing instructors and labs!',
        reviewDate: 'December 2026',
        status: 'pending',
        featured: false,
        published: false,
      }),
      createPublicReviewInPg(sim.sql, {
        id: 'rev-2',
        studentName: '  sara ',
        initials: 'S',
        courseName: 'web track',
        rating: 5,
        reviewText: '  amazing instructors and labs! ',
        reviewDate: 'December 2026',
        status: 'pending',
        featured: false,
        published: false,
      }),
    ]);
    assert.deepEqual([rev1.status, rev2.status].sort(), ['created', 'duplicate']);
    assert.equal(sim.state.reviews.length, 1);

    const [inq1, inq2] = await Promise.all([
      createPublicInquiryInPg(sim.sql, {
        id: 'inq-1',
        name: 'Bilal',
        email: 'bilal@example.com',
        subject: 'Fees',
        message: 'Share fee details',
        submittedAt: '2026-12-19',
        status: 'New',
      }),
      createPublicInquiryInPg(sim.sql, {
        id: 'inq-2',
        name: 'Bilal',
        email: 'BILAL@EXAMPLE.COM',
        subject: '  fees ',
        message: '  share fee details ',
        submittedAt: '2026-12-19',
        status: 'New',
      }),
    ]);
    assert.deepEqual([inq1.status, inq2.status].sort(), ['created', 'duplicate']);
    assert.equal(sim.state.inquiries.length, 1);

    // Verify inquiry and review SQL use bigint advisory locks and trimmed email comparison
    const reviewTx = sim.transactions.find((tx) => tx.some((q) => /INSERT INTO student_reviews/i.test(q.text)));
    const inquiryTx = sim.transactions.find((tx) => tx.some((q) => /INSERT INTO contact_inquiries/i.test(q.text)));
    assert.ok(reviewTx);
    assert.ok(inquiryTx);
    assert.match(reviewTx[0].text, /pg_advisory_xact_lock\(\$1::bigint\)/i);
    assert.match(inquiryTx[0].text, /pg_advisory_xact_lock\(\$1::bigint\)/i);
    assert.match(inquiryTx[1].text, /LOWER\(TRIM\(i\.email\)\) = LOWER\(TRIM\(\$3\)\)/i);
  });

  it('upserts missing siteSettings atomically on course create/update and rolls back on failure', async () => {
    // Missing siteSettings row on createCourseInPg
    const simCreate = createInMemoryPgSimulator();
    assert.equal(simCreate.state.siteConfig.has('siteSettings'), false);
    const created = await createCourseInPg(simCreate.sql, baseCourse, 'web-track');
    assert.equal(created.category, 'New Category');
    const seededAfterCreate = JSON.parse(
      simCreate.state.siteConfig.get('siteSettings')!.value_json
    ) as { courseCategories: string[] };
    assert.ok(seededAfterCreate.courseCategories.includes('New Category'));

    // Rollback on site_config failure during createCourseInPg
    const simCreateFail = createInMemoryPgSimulator({ failOnSiteConfigUpsert: true });
    await assert.rejects(
      () => createCourseInPg(simCreateFail.sql, baseCourse, 'web-track'),
      /Simulated site_config upsert failure/
    );
    assert.equal(simCreateFail.state.courses.size, 0);
    assert.equal(simCreateFail.state.siteConfig.size, 0);

    // Missing siteSettings row on updateCourseInPg (existing course)
    const simUpdate = createInMemoryPgSimulator();
    simUpdate.state.courses.set('course-1', {
      id: 'course-1',
      slug: 'web-track-1234',
      title: 'Web Track',
      category: 'Old Category',
      short_description: 'Short',
      full_description: 'Full',
      duration: '8 Weeks',
      fee: 'PKR 20,000',
      level: 'Beginner',
      schedule: 'Evening',
      format: 'Online Live',
      visual_theme: 'fullstack',
      image_url: null,
      featured: false,
      outcomes_json: '["Build apps"]',
      curriculum_json: '[]',
      published: true,
    });
    const updated = await updateCourseInPg(simUpdate.sql, 'course-1', { category: 'Cloud Track' });
    assert.equal(updated?.category, 'Cloud Track');
    const seededAfterUpdate = JSON.parse(
      simUpdate.state.siteConfig.get('siteSettings')!.value_json
    ) as { courseCategories: string[] };
    assert.ok(seededAfterUpdate.courseCategories.includes('Cloud Track'));

    // Missing course ID must NOT insert siteSettings
    const simMissingCourse = createInMemoryPgSimulator();
    const missing = await updateCourseInPg(simMissingCourse.sql, 'no-such-course', {
      category: 'Ghost Track',
    });
    assert.equal(missing, null);
    assert.equal(simMissingCourse.state.siteConfig.size, 0);

    // Rollback on site_config failure during updateCourseInPg
    const simUpdateFail = createInMemoryPgSimulator({ failOnSiteConfigUpsert: true });
    simUpdateFail.state.courses.set('course-1', {
      ...simUpdate.state.courses.get('course-1')!,
      category: 'Original Category',
    });
    await assert.rejects(
      () => updateCourseInPg(simUpdateFail.sql, 'course-1', { category: 'Broken Track' }),
      /Simulated site_config upsert failure/
    );
    assert.equal(simUpdateFail.state.courses.get('course-1')?.category, 'Original Category');

    // updateAdminPasswordInPg returns false when admin row does not exist
    const ok = await updateAdminPasswordInPg(simUpdate.sql, 'missing-admin', 'hash', undefined, {
      tokenHash: 'tok',
      adminId: 'missing-admin',
      createdAt: 1,
      expiresAt: 2,
    });
    assert.equal(ok, false);
  });
});

describe('Phase 2 Blob URL strict validation', async () => {
  const { isScopedAcademyBlobUrl } = await import('../server/security.ts');
  const validUuid = '123e4567-e89b-12d3-a456-426614174000';

  it('accepts valid HTTPS Vercel Blob academy UUID images and rejects edge-case URLs', () => {
    assert.equal(
      isScopedAcademyBlobUrl(
        `https://store123.public.blob.vercel-storage.com/pms-academy/${validUuid}.png`
      ),
      true
    );
    assert.equal(
      isScopedAcademyBlobUrl(
        `https://store123.blob.vercel-storage.com/pms-academy/${validUuid}.webp`
      ),
      true
    );

    const invalidUrls = [
      `https://store123.public.blob.vercel-storage.com/pms-academy/${validUuid}.png?token=abc`,
      `https://store123.public.blob.vercel-storage.com/pms-academy/${validUuid}.png#frag`,
      `https://store123.public.blob.vercel-storage.com:8443/pms-academy/${validUuid}.png`,
      `https://user:pass@store123.public.blob.vercel-storage.com/pms-academy/${validUuid}.png`,
      `https://.blob.vercel-storage.com/pms-academy/${validUuid}.png`,
      `https://store123.public.blob.vercel-storage.com/pms-academy/-----.png`,
      `https://store123.public.blob.vercel-storage.com/pms-academy/not-a-uuid.jpg`,
      `https://store123.public.blob.vercel-storage.com/pms-academy%2f${validUuid}.png`,
      `https://store123.public.blob.vercel-storage.com/pms-academy/%252e%252e/${validUuid}.png`,
      `https://store123.public.blob.vercel-storage.com/other/${validUuid}.png`,
      `https://store123.public.blob.vercel-storage.com/pms-academy/${validUuid}.svg`,
      `http://store123.public.blob.vercel-storage.com/pms-academy/${validUuid}.png`,
    ];

    for (const bad of invalidUrls) {
      assert.equal(isScopedAcademyBlobUrl(bad), false, `Expected false for ${bad}`);
    }
  });
});

describe('Phase 2 HTTP upload, password, and Blob edge cases (isolated SQLite)', async () => {
  const { createApp } = await import('../server/app.ts');
  const { getDatabase, updateAdminPasswordInDb } = await import('../server/db.ts');
  const { UPLOAD_DIR } = await import('../server/store.ts');

  let app: import('express').Express;
  let server: http.Server;
  let baseUrl = '';
  let sessionCookie = '';
  const createdUploadFiles: string[] = [];

  const csrfHeaders = () => ({
    Origin: baseUrl,
    'X-Requested-With': 'XMLHttpRequest',
  });

  before(async () => {
    app = await createApp({ mountVite: false, serveStatic: false });
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;

    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/auth/setup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...csrfHeaders() },
          body: JSON.stringify({ email: 'admin2@pms.test', password: 'StrongPassword123!' }),
        })
      ).status,
      201
    );

    const loginRes = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...csrfHeaders() },
      body: JSON.stringify({ email: 'admin2@pms.test', password: 'StrongPassword123!' }),
    });
    assert.equal(loginRes.status, 200);
    sessionCookie = extractSessionCookie(loginRes);
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    for (const filename of createdUploadFiles) {
      try {
        fs.unlinkSync(path.join(UPLOAD_DIR, filename));
      } catch {
        // Ignore cleanup errors
      }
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
        // Ignore cleanup errors
      }
    }
  });

  it('skips global JSON parser for trailing-slash, uppercase, and encoded upload paths', async () => {
    const oversizedJson = JSON.stringify({ dataBase64: 'A'.repeat(4_800_000) });
    const paths = ['/api/admin/upload/', '/api/admin/UPLOAD', '/api/admin/UPLOAD/'];

    for (const p of paths) {
      const unauth = await fetch(`${baseUrl}${p}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...csrfHeaders() },
        body: oversizedJson,
      });
      assert.equal(unauth.status, 401, `Unauth ${p} expected 401`);

      const noCsrf = await fetch(`${baseUrl}${p}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
        body: oversizedJson,
      });
      assert.equal(noCsrf.status, 403, `No-CSRF ${p} expected 403`);
    }

    // Percent-encoded path is not routed by Express and must skip global JSON parser (404, not 413)
    const encodedRes = await fetch(`${baseUrl}/api/admin/%75pload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...csrfHeaders() },
      body: oversizedJson,
    });
    assert.equal(encodedRes.status, 404);

    // Authenticated raw binary > 4.2MB returns 413
    const oversizedRaw = Buffer.alloc(Math.floor(4.3 * 1024 * 1024), 0x01);
    const rawRes = await fetch(`${baseUrl}/api/admin/upload/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'image/png',
        Cookie: sessionCookie,
        ...csrfHeaders(),
      },
      body: oversizedRaw,
    });
    assert.equal(rawRes.status, 413);

    // Valid small PNG still uploads cleanly and can be deleted
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44,
      0x52,
    ]);
    const okUpload = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'image/png',
        Cookie: sessionCookie,
        ...csrfHeaders(),
      },
      body: validPng,
    });
    assert.equal(okUpload.status, 201);
    const uploaded = (await okUpload.json()) as { filename: string; url: string };
    createdUploadFiles.push(uploaded.filename);
    const delRes = await fetch(`${baseUrl}/api/admin/uploads/${uploaded.filename}`, {
      method: 'DELETE',
      headers: { Cookie: sessionCookie, ...csrfHeaders() },
    });
    assert.equal(delRes.status, 200);
  });

  it('defers Vercel-style pre-parsed req.body parsing until after auth and CSRF on upload route', async () => {
    const host = new URL(baseUrl).host;
    const oversizedJsonString = JSON.stringify({ dataBase64: 'A'.repeat(4_800_000) });

    // Unauthenticated: 401 and req.body remains unparsed string
    const unauth = await invokeAppWithPreParsedBody(app, {
      method: 'POST',
      url: '/api/admin/upload/',
      headers: {
        host,
        origin: baseUrl,
        'x-requested-with': 'XMLHttpRequest',
        'content-type': 'application/json',
      },
      body: oversizedJsonString,
    });
    assert.equal(unauth.status, 401);
    assert.equal(typeof unauth.reqBodyAfter, 'string');

    // Missing CSRF: 403 and req.body remains unparsed string
    const noCsrf = await invokeAppWithPreParsedBody(app, {
      method: 'POST',
      url: '/api/admin/UPLOAD',
      headers: {
        host,
        cookie: sessionCookie,
        'content-type': 'application/json',
      },
      body: oversizedJsonString,
    });
    assert.equal(noCsrf.status, 403);
    assert.equal(typeof noCsrf.reqBodyAfter, 'string');

    // Authenticated + CSRF oversized JSON string -> 413
    const tooLargeJson = await invokeAppWithPreParsedBody(app, {
      method: 'POST',
      url: '/api/admin/upload',
      headers: {
        host,
        origin: baseUrl,
        cookie: sessionCookie,
        'x-requested-with': 'XMLHttpRequest',
        'content-type': 'application/json',
      },
      body: oversizedJsonString,
    });
    assert.equal(tooLargeJson.status, 413);

    // Authenticated + CSRF oversized Buffer -> 413
    const tooLargeBuf = await invokeAppWithPreParsedBody(app, {
      method: 'POST',
      url: '/api/admin/upload',
      headers: {
        host,
        origin: baseUrl,
        cookie: sessionCookie,
        'x-requested-with': 'XMLHttpRequest',
        'content-type': 'image/png',
      },
      body: Buffer.alloc(Math.floor(4.3 * 1024 * 1024), 0x02),
    });
    assert.equal(tooLargeBuf.status, 413);

    // Authenticated + CSRF pre-parsed JSON Buffer with valid PNG -> 201
    const tinyPngBase64 = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44,
      0x52,
    ]).toString('base64');
    const jsonBufOk = await invokeAppWithPreParsedBody(app, {
      method: 'POST',
      url: '/api/admin/upload',
      headers: {
        host,
        origin: baseUrl,
        cookie: sessionCookie,
        'x-requested-with': 'XMLHttpRequest',
        'content-type': 'application/json; charset=utf-8',
      },
      body: Buffer.from(JSON.stringify({ dataBase64: tinyPngBase64 }), 'utf8'),
    });
    assert.equal(jsonBufOk.status, 201);
    const jsonBufUploaded = JSON.parse(jsonBufOk.bodyText) as { filename: string };
    createdUploadFiles.push(jsonBufUploaded.filename);

    // Authenticated + CSRF malformed JSON Buffer -> 400
    const jsonBufBad = await invokeAppWithPreParsedBody(app, {
      method: 'POST',
      url: '/api/admin/upload',
      headers: {
        host,
        origin: baseUrl,
        cookie: sessionCookie,
        'x-requested-with': 'XMLHttpRequest',
        'content-type': 'application/json',
      },
      body: Buffer.from('{not-json', 'utf8'),
    });
    assert.equal(jsonBufBad.status, 400);

    // Authenticated + CSRF oversized JSON Buffer -> 413
    const jsonBufTooLarge = await invokeAppWithPreParsedBody(app, {
      method: 'POST',
      url: '/api/admin/upload',
      headers: {
        host,
        origin: baseUrl,
        cookie: sessionCookie,
        'x-requested-with': 'XMLHttpRequest',
        'content-type': 'application/json',
      },
      body: Buffer.from(oversizedJsonString, 'utf8'),
    });
    assert.equal(jsonBufTooLarge.status, 413);
  });

  it('rejects reusing the current password without rotating the session, and handles missing admin safely in DB', async () => {
    const reuseRes = await fetch(`${baseUrl}/api/admin/auth/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({
        currentPassword: 'StrongPassword123!',
        newPassword: 'StrongPassword123!',
      }),
    });
    assert.equal(reuseRes.status, 400);
    assert.equal(reuseRes.headers.get('set-cookie'), null);

    // Wrong current password with matching newPassword still returns 401 (no oracle leak)
    const wrongCurrent = await fetch(`${baseUrl}/api/admin/auth/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
      body: JSON.stringify({
        currentPassword: 'WrongPassword123!',
        newPassword: 'WrongPassword123!',
      }),
    });
    assert.equal(wrongCurrent.status, 401);

    // Existing session still works
    assert.equal(
      (await fetch(`${baseUrl}/api/admin/auth/me`, { headers: { Cookie: sessionCookie } })).status,
      200
    );

    // SQLite updateAdminPasswordInDb returns false when admin doesn't exist
    const db = await getDatabase();
    const ok = updateAdminPasswordInDb(db, 'missing-admin', 'hash', undefined, {
      tokenHash: 'tok',
      adminId: 'missing-admin',
      createdAt: 1,
      expiresAt: 2,
    });
    assert.equal(ok, false);
  });

  it('rejects DELETE /api/admin/uploads for Blob URLs with query strings, ports, credentials, or non-UUID names', async () => {
    const validUuid = '123e4567-e89b-12d3-a456-426614174000';
    const rejected = [
      `https://store123.public.blob.vercel-storage.com/pms-academy/${validUuid}.png?foo=bar`,
      `https://store123.public.blob.vercel-storage.com/pms-academy/${validUuid}.png#hash`,
      `https://store123.public.blob.vercel-storage.com:8443/pms-academy/${validUuid}.png`,
      `https://user:pass@store123.public.blob.vercel-storage.com/pms-academy/${validUuid}.png`,
      `https://store123.public.blob.vercel-storage.com/pms-academy/-----.png`,
    ];

    for (const url of rejected) {
      const res = await fetch(`${baseUrl}/api/admin/uploads`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, ...csrfHeaders() },
        body: JSON.stringify({ url }),
      });
      assert.equal(res.status, 400, `Expected 400 for ${url}`);
    }
  });

  it('never sends Set-Cookie when password update fails at HTTP layer and deletes valid mocked Vercel Blob URLs', async () => {
    const deletedUrls: Array<{ url: string; options: unknown }> = [];
    const customApp = await createApp({
      mountVite: false,
      serveStatic: false,
      updateAdminPassword: async () => false,
      deleteBlob: async (urlOrPathname, options) => {
        deletedUrls.push({ url: String(urlOrPathname), options });
      },
    });
    const customServer = http.createServer(customApp);
    await new Promise<void>((resolve) => customServer.listen(0, '127.0.0.1', () => resolve()));
    const customAddr = customServer.address() as { port: number };
    const customBase = `http://127.0.0.1:${customAddr.port}`;
    const prevBlobToken = process.env.BLOB_READ_WRITE_TOKEN;

    try {
      const failPwRes = await fetch(`${customBase}/api/admin/auth/password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie,
          Origin: customBase,
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          currentPassword: 'StrongPassword123!',
          newPassword: 'AnotherStrongPassword456!',
        }),
      });
      assert.equal(failPwRes.status, 401);
      assert.equal(failPwRes.headers.get('set-cookie'), null);

      const validBlobUrl =
        'https://store123.public.blob.vercel-storage.com/pms-academy/123e4567-e89b-12d3-a456-426614174000.png';
      process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-rw-token';
      const delBlobRes = await fetch(`${customBase}/api/admin/uploads`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie,
          Origin: customBase,
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ url: validBlobUrl }),
      });
      assert.equal(delBlobRes.status, 200);
      assert.deepEqual(await delBlobRes.json(), { ok: true });
      assert.equal(deletedUrls.length, 1);
      assert.equal(deletedUrls[0].url, validBlobUrl);
      assert.deepEqual(deletedUrls[0].options, { token: 'test-blob-rw-token' });
    } finally {
      if (prevBlobToken === undefined) {
        delete process.env.BLOB_READ_WRITE_TOKEN;
      } else {
        process.env.BLOB_READ_WRITE_TOKEN = prevBlobToken;
      }
      await new Promise<void>((resolve) => customServer.close(() => resolve()));
    }
  });
});
