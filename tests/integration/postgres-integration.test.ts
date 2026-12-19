import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { after, before, describe, it } from 'node:test';
import {
  type NeonSqlClient,
  buildAdmissionLockKeys,
  buildInquiryLockKey,
  buildReviewLockKey,
  createPublicAdmissionInPg,
  createPublicInquiryInPg,
  createPublicReviewInPg,
} from '../../server/postgres.ts';

const REQUIRED_BRANCH_NAME = 'pms-academy-test';
const REQUIRED_TABLES = [
  'courses',
  'admissions',
  'student_reviews',
  'contact_inquiries',
  'site_config',
] as const;

interface VerifiedTestContext {
  sql: NeonSqlClient;
  pgVersion: string;
  databaseName: string;
  verificationMethod: string;
  endpointId: string;
}

function normalizeNeonEndpointId(hostname: string): string {
  const firstLabel = hostname.toLowerCase().split('.')[0] ?? '';
  return firstLabel.replace(/-pooler$/, '');
}

function assertTestUrlIsolation(): { testUrl: string; endpointId: string; dbPathName: string } {
  // Rule 1 & 2: Strictly use ONLY TEST_DATABASE_URL. Never fall back to DATABASE_URL.
  const testUrl = process.env.TEST_DATABASE_URL?.trim();
  if (!testUrl) {
    throw new Error(
      'STOPPED: TEST_DATABASE_URL is not set. This suite never uses DATABASE_URL or any fallback.'
    );
  }

  let parsedTest: URL;
  try {
    parsedTest = new URL(testUrl);
  } catch {
    throw new Error('STOPPED: TEST_DATABASE_URL is not a valid URL.');
  }

  if (parsedTest.protocol !== 'postgres:' && parsedTest.protocol !== 'postgresql:') {
    throw new Error('STOPPED: TEST_DATABASE_URL must use postgres:// or postgresql:// protocol.');
  }

  const testHost = parsedTest.hostname.toLowerCase();
  if (!testHost.endsWith('.neon.tech')) {
    throw new Error(
      `STOPPED: TEST_DATABASE_URL hostname must be a Neon branch (*.neon.tech), got "${testHost}".`
    );
  }

  const testEndpointId = normalizeNeonEndpointId(testHost);
  const dbPathName = decodeURIComponent(parsedTest.pathname.replace(/^\/+/, ''));

  // Guard against accidental match with DATABASE_URL (exact string, hostname, or pooled/unpooled endpoint)
  const prodUrl = process.env.DATABASE_URL?.trim();
  if (prodUrl) {
    if (prodUrl === testUrl) {
      throw new Error('STOPPED: TEST_DATABASE_URL is identical to DATABASE_URL.');
    }
    try {
      const parsedProd = new URL(prodUrl);
      const prodHost = parsedProd.hostname.toLowerCase();
      const prodEndpointId = normalizeNeonEndpointId(prodHost);
      if (prodHost === testHost || (prodEndpointId && prodEndpointId === testEndpointId)) {
        throw new Error(
          'STOPPED: TEST_DATABASE_URL points to the same Neon endpoint as DATABASE_URL (pooled or unpooled).'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('STOPPED:')) throw err;
      throw new Error('STOPPED: Could not safely parse DATABASE_URL to confirm endpoint separation.');
    }
  }

  return { testUrl, endpointId: testEndpointId, dbPathName };
}

async function verifyNeonBranchIdentity(
  sql: NeonSqlClient,
  endpointId: string,
  dbPathName: string
): Promise<{ pgVersion: string; databaseName: string; verificationMethod: string }> {
  // Strictly READ-ONLY identity probe
  const identityRes = await sql.query(
    `SELECT
       version() AS version,
       current_database() AS db_name,
       current_setting('neon.branch_id', true) AS branch_id,
       current_setting('neon.project_id', true) AS project_id,
       obj_description(oid, 'pg_database') AS db_comment
     FROM pg_database
     WHERE datname = current_database()`
  );

  if (identityRes.rows.length === 0) {
    throw new Error('STOPPED: Failed to query current database identity.');
  }

  const row = identityRes.rows[0] as Record<string, unknown>;
  const pgVersion = String(row.version ?? '');
  const databaseName = String(row.db_name ?? '');
  const branchId = row.branch_id ? String(row.branch_id) : '';
  const dbComment = row.db_comment ? String(row.db_comment) : '';

  if (/prod|production|main|primary/i.test(databaseName) && databaseName !== REQUIRED_BRANCH_NAME) {
    throw new Error(
      `STOPPED: Database name "${databaseName}" looks like a production/primary database.`
    );
  }

  // Method A (authoritative): Verify via Neon Management API if NEON_API_KEY + NEON_PROJECT_ID are set
  const neonApiKey = process.env.NEON_API_KEY?.trim();
  const neonProjectId = process.env.NEON_PROJECT_ID?.trim();
  if (neonApiKey && neonProjectId) {
    const authHeaders = {
      Authorization: `Bearer ${neonApiKey}`,
      Accept: 'application/json',
    };
    const [endpointsResp, branchesResp] = await Promise.all([
      fetch(`https://console.neon.tech/api/v2/projects/${encodeURIComponent(neonProjectId)}/endpoints`, {
        headers: authHeaders,
      }),
      fetch(`https://console.neon.tech/api/v2/projects/${encodeURIComponent(neonProjectId)}/branches`, {
        headers: authHeaders,
      }),
    ]);

    if (!endpointsResp.ok || !branchesResp.ok) {
      throw new Error(
        `STOPPED: Neon API branch verification failed (endpoints=${endpointsResp.status}, branches=${branchesResp.status}).`
      );
    }

    const endpointsJson = (await endpointsResp.json()) as {
      endpoints?: Array<{ id?: string; branch_id?: string; host?: string }>;
    };
    const branchesJson = (await branchesResp.json()) as {
      branches?: Array<{ id?: string; name?: string; primary?: boolean; default?: boolean }>;
    };

    const matchedEndpoint = (endpointsJson.endpoints ?? []).find(
      (ep) =>
        ep.id === endpointId ||
        (ep.host ? normalizeNeonEndpointId(ep.host) === endpointId : false)
    );
    if (!matchedEndpoint?.branch_id) {
      throw new Error(
        `STOPPED: Neon endpoint "${endpointId}" was not found in project "${neonProjectId}".`
      );
    }

    const matchedBranch = (branchesJson.branches ?? []).find(
      (b) => b.id === matchedEndpoint.branch_id
    );
    if (!matchedBranch) {
      throw new Error('STOPPED: Could not resolve Neon branch for TEST_DATABASE_URL endpoint.');
    }
    if (matchedBranch.primary || matchedBranch.default) {
      throw new Error(
        `STOPPED: Branch "${matchedBranch.name ?? matchedBranch.id}" is the primary/default branch.`
      );
    }
    if (matchedBranch.name !== REQUIRED_BRANCH_NAME) {
      throw new Error(
        `STOPPED: Connected Neon branch is "${matchedBranch.name ?? 'unknown'}", expected "${REQUIRED_BRANCH_NAME}".`
      );
    }

    return {
      pgVersion,
      databaseName,
      verificationMethod: `neon-api (branch=${matchedBranch.name}, endpoint=${endpointId})`,
    };
  }

  // Method B: Explicit Neon branch ID match via PostgreSQL runtime setting neon.branch_id
  const expectedBranchId = process.env.TEST_NEON_BRANCH_ID?.trim();
  if (expectedBranchId && branchId && branchId === expectedBranchId) {
    return {
      pgVersion,
      databaseName,
      verificationMethod: `neon.branch_id=${branchId}`,
    };
  }

  // Method C: Explicit database comment marker set on the pms-academy-test branch
  // e.g. COMMENT ON DATABASE "<db>" IS 'branch=pms-academy-test';
  if (/\bbranch=pms-academy-test\b/i.test(dbComment)) {
    return {
      pgVersion,
      databaseName,
      verificationMethod: `pg_database comment marker (branch=${REQUIRED_BRANCH_NAME})`,
    };
  }

  // Method D: Database itself is named exactly pms-academy-test (or pms_academy_test)
  if (
    databaseName === REQUIRED_BRANCH_NAME ||
    databaseName === 'pms_academy_test' ||
    dbPathName === REQUIRED_BRANCH_NAME ||
    dbPathName === 'pms_academy_test'
  ) {
    return {
      pgVersion,
      databaseName,
      verificationMethod: `database name (${databaseName})`,
    };
  }

  throw new Error(
    `STOPPED: Cannot authoritatively verify that TEST_DATABASE_URL belongs to the "${REQUIRED_BRANCH_NAME}" Neon branch. ` +
      `Provide one of: (1) NEON_API_KEY + NEON_PROJECT_ID, (2) TEST_NEON_BRANCH_ID matching neon.branch_id, ` +
      `(3) database comment "branch=${REQUIRED_BRANCH_NAME}" on the test branch, or (4) database named "${REQUIRED_BRANCH_NAME}".`
  );
}

async function verifyRequiredTablesExist(sql: NeonSqlClient): Promise<void> {
  const res = await sql.query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public'
       AND table_name = ANY($1::text[])`,
    [REQUIRED_TABLES]
  );
  const existing = new Set(res.rows.map((r) => String((r as Record<string, unknown>).table_name)));
  const missing = REQUIRED_TABLES.filter((t) => !existing.has(t));
  if (missing.length > 0) {
    throw new Error(
      `STOPPED: Test branch "${REQUIRED_BRANCH_NAME}" is missing required tables: ${missing.join(', ')}. ` +
        `This suite does not run migrations or alter schemas automatically.`
    );
  }
}

describe('Real PostgreSQL integration tests (strictly pms-academy-test via TEST_DATABASE_URL)', () => {
  const runId = `it_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const courseId = `${runId}_course`;
  const admissionIds: string[] = [];
  const reviewIds: string[] = [];
  const inquiryIds: string[] = [];
  const extraCourseIds: string[] = [];
  const todayUtc = new Date().toISOString().slice(0, 10);

  let ctx: VerifiedTestContext | null = null;

  before(async () => {
    const { testUrl, endpointId, dbPathName } = assertTestUrlIsolation();
    const sql = neon(testUrl, { fullResults: true }) as NeonSqlClient;
    const identity = await verifyNeonBranchIdentity(sql, endpointId, dbPathName);
    await verifyRequiredTablesExist(sql);

    ctx = {
      sql,
      endpointId,
      ...identity,
    };

    console.log(
      `[pg-integration] Verified test DB: method=${identity.verificationMethod}, db=${identity.databaseName}, version=${identity.pgVersion}`
    );

    // Seed one isolated published course owned by this test run
    await sql.query(
      `INSERT INTO courses (
        id, sort_order, slug, title, category, short_description, full_description,
        duration, fee, level, schedule, format, visual_theme, image_url, featured,
        outcomes_json, curriculum_json, published
      ) VALUES (
        $1, -999999, $2, $3, 'Integration Test', 'Short', 'Full',
        '4 Weeks', 'PKR 0', 'Beginner', 'Evening', 'Online Live', 'fullstack', NULL, FALSE,
        '[]', '[]', TRUE
      )`,
      [courseId, `${runId}-slug`, `Integration Test Course ${runId}`]
    );
  });

  after(async () => {
    if (!ctx) return;
    const sql = ctx.sql;
    // Remove strictly ONLY records created by this test run
    try {
      if (admissionIds.length > 0) {
        await sql.query(`DELETE FROM admissions WHERE id = ANY($1::text[])`, [admissionIds]);
      }
      if (reviewIds.length > 0) {
        await sql.query(`DELETE FROM student_reviews WHERE id = ANY($1::text[])`, [reviewIds]);
      }
      if (inquiryIds.length > 0) {
        await sql.query(`DELETE FROM contact_inquiries WHERE id = ANY($1::text[])`, [inquiryIds]);
      }
      const allCourseIds = [courseId, ...extraCourseIds];
      await sql.query(`DELETE FROM courses WHERE id = ANY($1::text[])`, [allCourseIds]);
    } catch (cleanupErr) {
      console.error('[pg-integration] Cleanup warning:', cleanupErr);
    }
  });

  it('executes safe bigint advisory locks without NUL-byte errors on real PostgreSQL', async () => {
    assert.ok(ctx);
    const admKeys = buildAdmissionLockKeys(courseId, todayUtc, `  NUL\x00${runId}@example.com `, '+92 300 1112223');
    const revKey = buildReviewLockKey({
      studentName: `Student ${runId}`,
      courseName: 'Integration\x00Test',
      reviewText: `Great ${runId}`,
    });
    const inqKey = buildInquiryLockKey({
      submittedAt: todayUtc,
      email: `inq\x00${runId}@example.com`,
      subject: `Subj ${runId}`,
      message: `Msg ${runId}`,
    });

    const results = await ctx.sql.transaction((txn) => [
      ...admKeys.map((k) => txn.query(`SELECT pg_advisory_xact_lock($1::bigint)`, [k])),
      txn.query(`SELECT pg_advisory_xact_lock($1::bigint)`, [revKey]),
      txn.query(`SELECT pg_advisory_xact_lock($1::bigint)`, [inqKey]),
    ]);
    assert.equal(results.length, admKeys.length + 2);
  });

  it('serializes concurrent admission duplicates by email, phone, and email-only on real PostgreSQL', async () => {
    assert.ok(ctx);
    const base = {
      fullName: `Ali ${runId}`,
      fatherName: 'Khan',
      city: 'Lahore',
      courseId,
      educationQualification: 'BS',
      preferredTiming: 'Evening',
      studyMode: 'Online' as const,
      additionalMessage: 'Integration test',
      submittedAt: todayUtc,
    };

    // 1. Concurrent identical email (different casing & whitespace)
    const emailIds = [`${runId}_adm_e1`, `${runId}_adm_e2`, `${runId}_adm_e3`];
    admissionIds.push(...emailIds);
    const emailResults = await Promise.all([
      createPublicAdmissionInPg(ctx.sql, {
        ...base,
        id: emailIds[0],
        email: `dup.${runId}@example.com`,
        whatsappNumber: '+92 301 1000001',
      }),
      createPublicAdmissionInPg(ctx.sql, {
        ...base,
        id: emailIds[1],
        email: `  DUP.${runId}@EXAMPLE.COM `,
        whatsappNumber: '+92 302 1000002',
      }),
      createPublicAdmissionInPg(ctx.sql, {
        ...base,
        id: emailIds[2],
        email: `Dup.${runId}@example.com`,
        whatsappNumber: '+92 303 1000003',
      }),
    ]);
    assert.equal(emailResults.filter((r) => r.status === 'created').length, 1);
    assert.equal(emailResults.filter((r) => r.status === 'duplicate').length, 2);

    // 2. Concurrent different emails, same normalized phone number
    const phoneIds = [`${runId}_adm_p1`, `${runId}_adm_p2`, `${runId}_adm_p3`];
    admissionIds.push(...phoneIds);
    const phoneResults = await Promise.all([
      createPublicAdmissionInPg(ctx.sql, {
        ...base,
        id: phoneIds[0],
        email: `p1.${runId}@example.com`,
        whatsappNumber: '+92 300 9998877',
      }),
      createPublicAdmissionInPg(ctx.sql, {
        ...base,
        id: phoneIds[1],
        email: `p2.${runId}@example.com`,
        whatsappNumber: '923009998877',
      }),
      createPublicAdmissionInPg(ctx.sql, {
        ...base,
        id: phoneIds[2],
        email: `p3.${runId}@example.com`,
        whatsappNumber: '+92-300-999-8877',
      }),
    ]);
    assert.equal(phoneResults.filter((r) => r.status === 'created').length, 1);
    assert.equal(phoneResults.filter((r) => r.status === 'duplicate').length, 2);

    // 3. Concurrent email-only (empty phone digits)
    const emailOnlyIds = [`${runId}_adm_o1`, `${runId}_adm_o2`];
    admissionIds.push(...emailOnlyIds);
    const emailOnlyResults = await Promise.all([
      createPublicAdmissionInPg(ctx.sql, {
        ...base,
        id: emailOnlyIds[0],
        email: `only.${runId}@example.com`,
        whatsappNumber: '---',
      }),
      createPublicAdmissionInPg(ctx.sql, {
        ...base,
        id: emailOnlyIds[1],
        email: `ONLY.${runId}@example.com`,
        whatsappNumber: '',
      }),
    ]);
    assert.equal(emailOnlyResults.filter((r) => r.status === 'created').length, 1);
    assert.equal(emailOnlyResults.filter((r) => r.status === 'duplicate').length, 1);

    // 4. Existing row with surrounding whitespace in email is caught by LOWER(TRIM(a.email))
    const wsSeedId = `${runId}_adm_ws1`;
    const wsDupId = `${runId}_adm_ws2`;
    admissionIds.push(wsSeedId, wsDupId);
    await ctx.sql.query(
      `INSERT INTO admissions (
        id, sort_order, reference_code, full_name, father_name, whatsapp_number, email,
        city, course_id, course_title, education_qualification, preferred_timing,
        study_mode, additional_message, submitted_at, status, admin_notes
      ) VALUES (
        $1, -999999, $2, 'Ws', 'Parent', '+92 311 0000111', $3,
        'Lahore', $4, 'Test', 'BS', 'Evening', 'Online', '', $5, 'Pending Review', NULL
      )`,
      [
        wsSeedId,
        `PMS-IT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        `  ws.${runId}@example.com  `,
        courseId,
        todayUtc,
      ]
    );
    const wsRes = await createPublicAdmissionInPg(ctx.sql, {
      ...base,
      id: wsDupId,
      email: `WS.${runId}@example.com`,
      whatsappNumber: '+92 322 0000222',
    });
    assert.equal(wsRes.status, 'duplicate');
  });

  it('serializes concurrent duplicate student reviews on real PostgreSQL', async () => {
    assert.ok(ctx);
    const ids = [`${runId}_rev_1`, `${runId}_rev_2`, `${runId}_rev_3`];
    reviewIds.push(...ids);

    const results = await Promise.all([
      createPublicReviewInPg(ctx.sql, {
        id: ids[0],
        studentName: `Sara ${runId}`,
        initials: 'S',
        courseName: undefined,
        rating: 5,
        reviewText: `Awesome lab experience ${runId}`,
        reviewDate: 'December 2026',
        status: 'pending',
        featured: false,
        published: false,
      }),
      createPublicReviewInPg(ctx.sql, {
        id: ids[1],
        studentName: `  sara ${runId} `,
        initials: 'S',
        courseName: '   ',
        rating: 5,
        reviewText: `  AWESOME LAB EXPERIENCE ${runId} `,
        reviewDate: 'December 2026',
        status: 'pending',
        featured: false,
        published: false,
      }),
      createPublicReviewInPg(ctx.sql, {
        id: ids[2],
        studentName: `SARA ${runId}`,
        initials: 'S',
        courseName: '',
        rating: 5,
        reviewText: `awesome lab experience ${runId}`,
        reviewDate: 'December 2026',
        status: 'pending',
        featured: false,
        published: false,
      }),
    ]);

    assert.equal(results.filter((r) => r.status === 'created').length, 1);
    assert.equal(results.filter((r) => r.status === 'duplicate').length, 2);

    const countRes = await ctx.sql.query(
      `SELECT COUNT(*)::int AS cnt FROM student_reviews WHERE id = ANY($1::text[])`,
      [ids]
    );
    assert.equal((countRes.rows[0] as { cnt: number }).cnt, 1);
  });

  it('serializes concurrent duplicate contact inquiries and trims email matching on real PostgreSQL', async () => {
    assert.ok(ctx);
    const ids = [`${runId}_inq_1`, `${runId}_inq_2`, `${runId}_inq_3`];
    inquiryIds.push(...ids);

    const results = await Promise.all([
      createPublicInquiryInPg(ctx.sql, {
        id: ids[0],
        name: 'Bilal',
        email: `bilal.${runId}@example.com`,
        subject: `Fee info ${runId}`,
        message: `Please share schedule ${runId}`,
        submittedAt: todayUtc,
        status: 'New',
      }),
      createPublicInquiryInPg(ctx.sql, {
        id: ids[1],
        name: 'Bilal',
        email: `  BILAL.${runId}@EXAMPLE.COM `,
        subject: `  fee info ${runId} `,
        message: `  PLEASE SHARE SCHEDULE ${runId} `,
        submittedAt: todayUtc,
        status: 'New',
      }),
      createPublicInquiryInPg(ctx.sql, {
        id: ids[2],
        name: 'Bilal',
        email: `Bilal.${runId}@example.com`,
        subject: `FEE INFO ${runId}`,
        message: `please share schedule ${runId}`,
        submittedAt: todayUtc,
        status: 'New',
      }),
    ]);

    assert.equal(results.filter((r) => r.status === 'created').length, 1);
    assert.equal(results.filter((r) => r.status === 'duplicate').length, 2);

    // Existing row with whitespace around email is caught by LOWER(TRIM(i.email))
    const wsSeedId = `${runId}_inq_ws1`;
    const wsDupId = `${runId}_inq_ws2`;
    inquiryIds.push(wsSeedId, wsDupId);
    await ctx.sql.query(
      `INSERT INTO contact_inquiries (
        id, sort_order, name, email, subject, message, submitted_at, status, admin_reply, replied_at
      ) VALUES (
        $1, -999999, 'Ws Inquiry', $2, $3, $4, $5, 'New', NULL, NULL
      )`,
      [wsSeedId, `  wsinq.${runId}@example.com  `, `Sub ${runId}`, `Body ${runId}`, todayUtc]
    );
    const wsRes = await createPublicInquiryInPg(ctx.sql, {
      id: wsDupId,
      name: 'Ws Inquiry',
      email: `WSINQ.${runId}@example.com`,
      subject: `sub ${runId}`,
      message: `body ${runId}`,
      submittedAt: todayUtc,
      status: 'New',
    });
    assert.equal(wsRes.status, 'duplicate');
  });

  it('rolls back an entire multi-statement PostgreSQL transaction when a later statement fails', async () => {
    assert.ok(ctx);
    const rollbackCourseId = `${runId}_rollback_course`;
    extraCourseIds.push(rollbackCourseId);

    await assert.rejects(async () => {
      await ctx!.sql.transaction((txn) => [
        txn.query(
          `INSERT INTO courses (
            id, sort_order, slug, title, category, short_description, full_description,
            duration, fee, level, schedule, format, visual_theme, image_url, featured,
            outcomes_json, curriculum_json, published
          ) VALUES (
            $1, -999998, $2, 'Rollback Course', 'Integration Test', 'Short', 'Full',
            '4 Weeks', 'PKR 0', 'Beginner', 'Evening', 'Online Live', 'fullstack', NULL, FALSE,
            '[]', '[]', FALSE
          )`,
          [rollbackCourseId, `${runId}-rollback-slug`]
        ),
        // Force a real PostgreSQL error (division_by_zero) to trigger transaction rollback
        txn.query(`SELECT 1 / 0`),
      ]);
    });

    const checkRes = await ctx.sql.query(`SELECT COUNT(*)::int AS cnt FROM courses WHERE id = $1`, [
      rollbackCourseId,
    ]);
    assert.equal((checkRes.rows[0] as { cnt: number }).cnt, 0);
  });
});
