import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import type { Request, Response } from 'express';
import type { NeonSqlClient } from '../server/postgres.ts';

// Ensure tests run completely isolated from PostgreSQL / production / staging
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

const tmpDbRel = `data/.tmp-security-test-${Date.now()}.db`;
const tmpDbAbs = path.resolve(process.cwd(), tmpDbRel);
process.env.DATABASE_PATH = tmpDbRel;

function createMockRequest(options: {
  headers?: Record<string, string | string[] | undefined>;
  remoteAddress?: string;
  ip?: string;
  secure?: boolean;
}): Request {
  const normalizedHeaders: Record<string, string | string[] | undefined> = {};
  for (const [k, v] of Object.entries(options.headers || {})) {
    normalizedHeaders[k.toLowerCase()] = v;
  }

  return {
    headers: normalizedHeaders,
    ip: options.ip,
    secure: Boolean(options.secure),
    socket: {
      remoteAddress: options.remoteAddress,
    } as Request['socket'],
    get(name: string) {
      const val = normalizedHeaders[name.toLowerCase()];
      if (Array.isArray(val)) return val.join(', ');
      return val;
    },
  } as unknown as Request;
}

function withEnv(overrides: Record<string, string | undefined>, fn: () => void): void {
  const previous = new Map<string, string | undefined>();
  for (const [k, v] of Object.entries(overrides)) {
    previous.set(k, process.env[k]);
    if (v === undefined) {
      delete process.env[k];
    } else {
      process.env[k] = v;
    }
  }
  try {
    fn();
  } finally {
    for (const [k, v] of previous.entries()) {
      if (v === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = v;
      }
    }
  }
}

describe('getClientIp() spoofed headers, trusted proxy, and local dev detection', async () => {
  const { getClientIp } = await import('../server/security.ts');

  it('ignores spoofed X-Forwarded-For, X-Real-IP, and X-Vercel-Forwarded-For in local dev', () => {
    withEnv({ VERCEL: undefined, K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const req = createMockRequest({
        remoteAddress: '::ffff:127.0.0.1',
        ip: '1.2.3.4',
        headers: {
          'x-forwarded-for': '1.2.3.4, 5.6.7.8',
          'x-real-ip': '9.9.9.9',
          'x-vercel-forwarded-for': '203.0.113.5',
        },
      });
      assert.equal(getClientIp(req), '127.0.0.1');
    });
  });

  it('returns shared "unknown" fallback when local socket IP is missing or invalid', () => {
    withEnv({ VERCEL: undefined, K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const req = createMockRequest({
        remoteAddress: 'not-an-ip',
        headers: {
          'x-forwarded-for': '8.8.8.8',
        },
      });
      assert.equal(getClientIp(req), 'unknown');
    });
  });

  it('uses Vercel-verified x-vercel-forwarded-for over spoofed X-Forwarded-For in Vercel runtime', () => {
    withEnv({ VERCEL: '1', K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const req = createMockRequest({
        remoteAddress: '10.0.0.10',
        headers: {
          'x-forwarded-for': '1.2.3.4, 203.0.113.42',
          'x-vercel-forwarded-for': '203.0.113.42',
          'x-real-ip': '203.0.113.42',
        },
      });
      assert.equal(getClientIp(req), '203.0.113.42');
    });
  });

  it('falls back to x-real-ip then rightmost non-internal X-Forwarded-For on Vercel', () => {
    withEnv({ VERCEL: '1', K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const reqRealIp = createMockRequest({
        remoteAddress: '10.0.0.10',
        headers: {
          'x-forwarded-for': '1.1.1.1',
          'x-real-ip': '198.51.100.25',
        },
      });
      assert.equal(getClientIp(reqRealIp), '198.51.100.25');

      const reqRightmostXff = createMockRequest({
        remoteAddress: '10.0.0.10',
        headers: {
          'x-forwarded-for': '1.2.3.4, 198.51.100.77, 10.1.2.3',
        },
      });
      assert.equal(getClientIp(reqRightmostXff), '198.51.100.77');
    });
  });

  it('rejects malformed/injection header values and falls back safely on Vercel', () => {
    withEnv({ VERCEL: '1', K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const reqMalformedWithSocket = createMockRequest({
        remoteAddress: '198.51.100.99',
        headers: {
          'x-vercel-forwarded-for': 'spoofed-value',
          'x-real-ip': 'invalid;ip',
          'x-forwarded-for': 'evil.host, not_an_ip',
        },
      });
      assert.equal(getClientIp(reqMalformedWithSocket), '198.51.100.99');

      const reqMalformedNoSocket = createMockRequest({
        headers: {
          'x-vercel-forwarded-for': 'arbitrary-string-1',
          'x-forwarded-for': 'arbitrary-string-2',
        },
      });
      assert.equal(getClientIp(reqMalformedNoSocket), 'unknown');
    });
  });

  it('trusts rightmost X-Forwarded-For under TRUST_PROXY/K_SERVICE only when TCP peer is a trusted proxy', () => {
    withEnv({ VERCEL: undefined, K_SERVICE: 'pms-academy', TRUST_PROXY: undefined }, () => {
      const proxiedReq = createMockRequest({
        remoteAddress: '127.0.0.1',
        headers: {
          'x-forwarded-for': '8.8.8.8, [2001:db8::1]:44321, 10.0.0.5',
        },
      });
      assert.equal(getClientIp(proxiedReq), '2001:db8::1');

      // Direct public peer must NOT be allowed to spoof X-Forwarded-For even when TRUST_PROXY is set
      const directPublicReq = createMockRequest({
        remoteAddress: '203.0.113.88',
        headers: {
          'x-forwarded-for': '1.2.3.4',
          'x-real-ip': '5.6.7.8',
        },
      });
      assert.equal(getClientIp(directPublicReq), '203.0.113.88');
    });
  });
});

describe('verifyCsrf() origin, referer, and header validation', async () => {
  const { verifyCsrf } = await import('../server/security.ts');

  it('accepts valid same-origin Origin or Referer with X-Requested-With: XMLHttpRequest', () => {
    withEnv({ VERCEL: undefined, K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const sameOriginReq = createMockRequest({
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(sameOriginReq), true);

      const sameRefererReq = createMockRequest({
        headers: {
          host: 'localhost:3000',
          referer: 'http://localhost:3000/admin/dashboard',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(sameRefererReq), true);
    });

    withEnv({ VERCEL: '1', K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const vercelReq = createMockRequest({
        secure: true,
        headers: {
          host: 'internal-vercel.local',
          'x-forwarded-host': 'pms-academy.vercel.app',
          'x-forwarded-proto': 'https',
          origin: 'https://pms-academy.vercel.app',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(vercelReq), true);
    });
  });

  it('rejects requests when both Origin and Referer are missing', () => {
    withEnv({ VERCEL: undefined, K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const missingBoth = createMockRequest({
        headers: {
          host: 'localhost:3000',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(missingBoth), false);
    });
  });

  it('rejects cross-origin, malformed, opaque null, scheme-downgraded, and non-XHR requests', () => {
    withEnv({ VERCEL: '1', K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const crossOrigin = createMockRequest({
        secure: true,
        headers: {
          host: 'pms-academy.vercel.app',
          origin: 'https://evil.example',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(crossOrigin), false);

      const crossReferer = createMockRequest({
        secure: true,
        headers: {
          host: 'pms-academy.vercel.app',
          referer: 'https://evil.example/csrf.html',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(crossReferer), false);

      const nullOriginWithGoodReferer = createMockRequest({
        secure: true,
        headers: {
          host: 'pms-academy.vercel.app',
          origin: 'null',
          referer: 'https://pms-academy.vercel.app/admin',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(nullOriginWithGoodReferer), false);

      const emptyOriginWithGoodReferer = createMockRequest({
        secure: true,
        headers: {
          host: 'pms-academy.vercel.app',
          origin: '',
          referer: 'https://pms-academy.vercel.app/admin',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(emptyOriginWithGoodReferer), false);

      const invalidReferer = createMockRequest({
        secure: true,
        headers: {
          host: 'pms-academy.vercel.app',
          referer: 'javascript:alert(1)',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(invalidReferer), false);

      const httpDowngradeOnHttps = createMockRequest({
        secure: true,
        headers: {
          host: 'pms-academy.vercel.app',
          'x-forwarded-proto': 'https',
          origin: 'http://pms-academy.vercel.app',
          'x-requested-with': 'XMLHttpRequest',
        },
      });
      assert.equal(verifyCsrf(httpDowngradeOnHttps), false);

      const missingXhr = createMockRequest({
        secure: true,
        headers: {
          host: 'pms-academy.vercel.app',
          origin: 'https://pms-academy.vercel.app',
        },
      });
      assert.equal(verifyCsrf(missingXhr), false);
    });
  });
});

describe('HTTP rate limiting cannot be bypassed via spoofed headers', async () => {
  const { createApp } = await import('../server/app.ts');
  const { shutdownDatabase } = await import('../server/store.ts');

  let server: http.Server;
  let baseUrl = '';

  function cleanupDb() {
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      try {
        fs.rmSync(tmpDbAbs + suffix, { force: true });
      } catch {
        // ignore cleanup error
      }
    }
  }

  before(async () => {
    cleanupDb();
    const app = await createApp({ mountVite: false, serveStatic: false });
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    // Configure Super Admin once so /api/admin/auth/login evaluates password attempts
    const setupRes = await fetch(`${baseUrl}/api/admin/auth/setup`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
      },
      body: JSON.stringify({
        email: 'security-test-admin@example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(setupRes.status, 201);
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await shutdownDatabase();
    cleanupDb();
  });

  it('blocks rotating spoofed X-Forwarded-For / X-Real-IP / X-Vercel-Forwarded-For on local dev login & contact endpoints', async () => {
    delete process.env.VERCEL;
    delete process.env.K_SERVICE;
    delete process.env.TRUST_PROXY;

    // 10 failed login attempts with rotating spoofed headers -> all share 127.0.0.1 bucket -> 11th returns 429
    for (let i = 0; i < 10; i++) {
      const res = await fetch(`${baseUrl}/api/admin/auth/login`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-requested-with': 'XMLHttpRequest',
          origin: baseUrl,
          'x-forwarded-for': `192.0.2.${i + 1}`,
          'x-real-ip': `198.51.100.${i + 1}`,
          'x-vercel-forwarded-for': `203.0.113.${i + 1}`,
        },
        body: JSON.stringify({
          email: 'security-test-admin@example.com',
          password: 'WrongPassword!',
        }),
      });
      assert.equal(res.status, 401, `Attempt ${i + 1} expected 401`);
    }

    const blockedLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
        'x-forwarded-for': '192.0.2.250',
        'x-real-ip': '198.51.100.250',
        'x-vercel-forwarded-for': '203.0.113.250',
      },
      body: JSON.stringify({
        email: 'security-test-admin@example.com',
        password: 'WrongPassword!',
      }),
    });
    assert.equal(blockedLogin.status, 429);

    // 15 public contact submissions with rotating spoofed headers -> 16th returns 429
    for (let i = 0; i < 15; i++) {
      const res = await fetch(`${baseUrl}/api/public/contact`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': `192.0.2.${i + 10}`,
          'x-real-ip': `198.51.100.${i + 10}`,
          'x-vercel-forwarded-for': `203.0.113.${i + 10}`,
        },
        body: JSON.stringify({
          name: 'Rate Limit Test',
          email: 'rl@example.com',
          subject: 'Subject',
          message: `Testing local rate limiting against spoofed headers #${i + 1}`,
        }),
      });
      assert.equal(res.status, 201, `Contact attempt ${i + 1} expected 201`);
    }

    const blockedContact = await fetch(`${baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '192.0.2.251',
      },
      body: JSON.stringify({
        name: 'Rate Limit Test',
        email: 'rl@example.com',
        subject: 'Subject',
        message: 'Should be rate limited',
      }),
    });
    assert.equal(blockedContact.status, 429);
  });

  it('tracks proxy-appended rightmost IP per real client under TRUST_PROXY=1 while ignoring spoofed leftmost prefixes', async () => {
    process.env.TRUST_PROXY = '1';
    try {
      // Client A (203.0.113.50) rotates spoofed leftmost prefixes across 15 requests -> 16th is blocked (429)
      for (let i = 0; i < 15; i++) {
        const res = await fetch(`${baseUrl}/api/public/contact`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-forwarded-for': `192.0.2.${i + 1}, 203.0.113.50`,
          },
          body: JSON.stringify({
            name: 'Proxied Client A',
            email: 'clienta@example.com',
            subject: 'Inquiry',
            message: `Testing rightmost proxy IP enforcement #${i + 1}`,
          }),
        });
        assert.equal(res.status, 201, `Client A attempt ${i + 1} expected 201`);
      }

      const blockedClientA = await fetch(`${baseUrl}/api/public/contact`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '192.0.2.200, 203.0.113.50',
        },
        body: JSON.stringify({
          name: 'Proxied Client A',
          email: 'clienta@example.com',
          subject: 'Inquiry',
          message: 'Should be rate limited for Client A',
        }),
      });
      assert.equal(blockedClientA.status, 429);

      // Client B (203.0.113.51) still has its own separate rate-limit bucket
      const allowedClientB = await fetch(`${baseUrl}/api/public/contact`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '192.0.2.200, 203.0.113.51',
        },
        body: JSON.stringify({
          name: 'Proxied Client B',
          email: 'clientb@example.com',
          subject: 'Inquiry',
          message: 'Distinct client IP should succeed',
        }),
      });
      assert.equal(allowedClientB.status, 201);
    } finally {
      delete process.env.TRUST_PROXY;
    }
  });

  it('enforces CSRF protection on login, protected mutations, and logout while rejecting missing/invalid/cross-origin requests', async () => {
    const { resetAuthRateLimit } = await import('../server/security.ts');
    await resetAuthRateLimit('127.0.0.1');

    // Login missing Origin and Referer must be rejected with 403
    const loginMissingOrigin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        email: 'security-test-admin@example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(loginMissingOrigin.status, 403);

    // Cross-origin login must be rejected with 403
    const loginCrossOrigin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: 'https://attacker.example',
      },
      body: JSON.stringify({
        email: 'security-test-admin@example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(loginCrossOrigin.status, 403);

    // Valid same-origin login succeeds and sets session cookie
    const loginOk = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
      },
      body: JSON.stringify({
        email: 'security-test-admin@example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(loginOk.status, 200);
    const setCookie = loginOk.headers.get('set-cookie');
    assert.ok(setCookie);
    const sessionCookie = setCookie.split(';')[0];

    // Protected mutation missing Origin and Referer fails with 403
    const createMissingOrigin = await fetch(`${baseUrl}/api/admin/courses`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        cookie: sessionCookie,
      },
      body: JSON.stringify({ title: 'Should Fail Missing Origin' }),
    });
    assert.equal(createMissingOrigin.status, 403);

    // Protected mutation with cross-origin Referer fails with 403
    const createCrossReferer = await fetch(`${baseUrl}/api/admin/courses`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        referer: 'https://attacker.example/exploit',
        cookie: sessionCookie,
      },
      body: JSON.stringify({ title: 'Should Fail Cross Referer' }),
    });
    assert.equal(createCrossReferer.status, 403);

    // Protected mutation with invalid Origin fails with 403
    const createInvalidOrigin = await fetch(`${baseUrl}/api/admin/courses`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: 'null',
        cookie: sessionCookie,
      },
      body: JSON.stringify({ title: 'Should Fail Invalid Origin' }),
    });
    assert.equal(createInvalidOrigin.status, 403);

    // Valid same-origin protected mutation succeeds (POST, PATCH, DELETE)
    const createOk = await fetch(`${baseUrl}/api/admin/courses`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
        cookie: sessionCookie,
      },
      body: JSON.stringify({ title: 'CSRF Verified Course' }),
    });
    assert.equal(createOk.status, 201);
    const createdCourse = (await createOk.json()) as { id: string };

    // Valid same-origin Referer-only mutation also succeeds
    const updateRefererOk = await fetch(`${baseUrl}/api/admin/courses/${createdCourse.id}`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        referer: `${baseUrl}/admin/courses`,
        cookie: sessionCookie,
      },
      body: JSON.stringify({ title: 'CSRF Updated Course' }),
    });
    assert.equal(updateRefererOk.status, 200);

    // Logout without Origin/Referer fails with 403
    const logoutMissingOrigin = await fetch(`${baseUrl}/api/admin/auth/logout`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        cookie: sessionCookie,
      },
      body: JSON.stringify({}),
    });
    assert.equal(logoutMissingOrigin.status, 403);

    // Valid same-origin logout succeeds and invalidates session
    const logoutOk = await fetch(`${baseUrl}/api/admin/auth/logout`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
        cookie: sessionCookie,
      },
      body: JSON.stringify({}),
    });
    assert.equal(logoutOk.status, 200);
    assert.deepEqual(logoutOk.headers.getSetCookie(), [
      'pms_super_admin_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax',
    ]);

    // Subsequent GET /api/admin/bootstrap, GET /api/admin/auth/me, GET /api/admin/auth/status, and mutations reflect logged-out state
    const bootstrapAfterLogout = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(bootstrapAfterLogout.status, 401);

    const meAfterLogout = await fetch(`${baseUrl}/api/admin/auth/me`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(meAfterLogout.status, 401);

    const statusAfterLogout = await fetch(`${baseUrl}/api/admin/auth/status`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(statusAfterLogout.status, 200);
    assert.deepEqual(await statusAfterLogout.json(), {
      authenticated: false,
      email: null,
      setupRequired: false,
    });

    // Subsequent mutation with logged-out cookie returns 401
    const afterLogout = await fetch(`${baseUrl}/api/admin/courses/${createdCourse.id}`, {
      method: 'DELETE',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: baseUrl,
        cookie: sessionCookie,
      },
    });
    assert.equal(afterLogout.status, 401);
  });

  it('clears cookies with production HTTPS Set-Cookie attributes and invalidates duplicate session cookies on logout', async () => {
    const { resetAuthRateLimit, clearSessionCookie } = await import('../server/security.ts');
    await resetAuthRateLimit('127.0.0.1');

    // Verify clearSessionCookie() emits both Partitioned SameSite=None and SameSite=Lax Secure clearing headers under HTTPS
    const recordedSetCookies: Array<string | string[]> = [];
    const mockHttpsRes = {
      setHeader(name: string, value: string | string[]) {
        if (name.toLowerCase() === 'set-cookie') {
          recordedSetCookies.push(value);
        }
      },
    } as unknown as Response;

    withEnv({ VERCEL: '1', K_SERVICE: undefined, TRUST_PROXY: undefined }, () => {
      const mockHttpsReq = createMockRequest({
        secure: true,
        headers: {
          host: 'pms-academy.vercel.app',
          'x-forwarded-proto': 'https',
        },
      });
      clearSessionCookie(mockHttpsReq, mockHttpsRes);
    });

    assert.equal(recordedSetCookies.length, 1);
    assert.deepEqual(recordedSetCookies[0], [
      'pms_super_admin_session=; Path=/; HttpOnly; Max-Age=0; SameSite=None; Secure; Partitioned',
      'pms_super_admin_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax; Secure',
    ]);

    // Log in twice to simulate two active/duplicate session cookies
    const loginHeaders = {
      'content-type': 'application/json',
      'x-requested-with': 'XMLHttpRequest',
      origin: baseUrl,
    };
    const loginBody = JSON.stringify({
      email: 'security-test-admin@example.com',
      password: 'StrongPassword123!',
    });

    const login1 = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: loginHeaders,
      body: loginBody,
    });
    assert.equal(login1.status, 200);
    const cookie1 = (login1.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(cookie1.startsWith('pms_super_admin_session='));

    const login2 = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: loginHeaders,
      body: loginBody,
    });
    assert.equal(login2.status, 200);
    const cookie2 = (login2.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(cookie2.startsWith('pms_super_admin_session='));
    assert.notEqual(cookie1, cookie2);

    // Confirm both cookies are valid before logout
    assert.equal((await fetch(`${baseUrl}/api/admin/auth/me`, { headers: { cookie: cookie1 } })).status, 200);
    assert.equal((await fetch(`${baseUrl}/api/admin/auth/me`, { headers: { cookie: cookie2 } })).status, 200);

    // Logout with duplicate pms_super_admin_session cookies over proxied HTTPS
    process.env.TRUST_PROXY = '1';
    try {
      const httpsLogout = await fetch(`${baseUrl}/api/admin/auth/logout`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-requested-with': 'XMLHttpRequest',
          'x-forwarded-host': 'pms-academy.vercel.app',
          'x-forwarded-proto': 'https',
          origin: 'https://pms-academy.vercel.app',
          cookie: `${cookie1}; ${cookie2}`,
        },
        body: JSON.stringify({}),
      });
      assert.equal(httpsLogout.status, 200);
      assert.deepEqual(httpsLogout.headers.getSetCookie(), [
        'pms_super_admin_session=; Path=/; HttpOnly; Max-Age=0; SameSite=None; Secure; Partitioned',
        'pms_super_admin_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax; Secure',
      ]);
    } finally {
      delete process.env.TRUST_PROXY;
    }

    // Verify BOTH duplicate session cookies are invalidated after logout
    for (const staleCookie of [cookie1, cookie2]) {
      const bootstrapRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
        headers: { cookie: staleCookie },
      });
      assert.equal(bootstrapRes.status, 401);

      const meRes = await fetch(`${baseUrl}/api/admin/auth/me`, {
        headers: { cookie: staleCookie },
      });
      assert.equal(meRes.status, 401);

      const statusRes = await fetch(`${baseUrl}/api/admin/auth/status`, {
        headers: { cookie: staleCookie },
      });
      assert.equal(statusRes.status, 200);
      assert.deepEqual(await statusRes.json(), {
        authenticated: false,
        email: null,
        setupRequired: false,
      });
    }
  });

  it('emits a single restrictive Content-Security-Policy header on API responses without duplicates', async () => {
    const { buildContentSecurityPolicy } = await import('../server/security.ts');
    const expectedCsp = buildContentSecurityPolicy();

    const { statusCode, rawHeaders } = await new Promise<{
      statusCode: number | undefined;
      rawHeaders: string[];
    }>((resolve, reject) => {
      const req = http.get(`${baseUrl}/api/public/bootstrap`, (res) => {
        res.resume();
        res.on('end', () => resolve({ statusCode: res.statusCode, rawHeaders: res.rawHeaders }));
      });
      req.on('error', reject);
    });

    assert.equal(statusCode, 200);
    const cspValues: string[] = [];
    for (let i = 0; i < rawHeaders.length; i += 2) {
      if (rawHeaders[i].toLowerCase() === 'content-security-policy') {
        cspValues.push(rawHeaders[i + 1]);
      }
    }
    assert.equal(cspValues.length, 1);
    assert.equal(cspValues[0], expectedCsp);
  });
});

describe('Content Security Policy (CSP) configuration, Vercel parity, and HTML static scripts', async () => {
  const { buildContentSecurityPolicy } = await import('../server/security.ts');
  const { createApp } = await import('../server/app.ts');

  it('builds a restrictive production CSP without script unsafe-inline, unsafe-eval, or wildcard origins', () => {
    const prodCsp = buildContentSecurityPolicy();
    const directives = new Map(
      prodCsp.split('; ').map((part) => {
        const spaceIdx = part.indexOf(' ');
        return [part.slice(0, spaceIdx), part.slice(spaceIdx + 1)];
      })
    );

    assert.equal(directives.get('default-src'), "'self'");
    assert.equal(directives.get('script-src'), "'self'");
    assert.equal(directives.get('script-src-attr'), "'none'");
    assert.equal(directives.get('style-src'), "'self' 'unsafe-inline' https://fonts.googleapis.com");
    assert.equal(
      directives.get('img-src'),
      "'self' data: blob: https://*.public.blob.vercel-storage.com https://*.blob.vercel-storage.com"
    );
    assert.equal(directives.get('font-src'), "'self' https://fonts.gstatic.com data:");
    assert.equal(directives.get('connect-src'), "'self'");
    assert.equal(directives.get('object-src'), "'none'");
    assert.equal(directives.get('base-uri'), "'self'");
    assert.equal(directives.get('form-action'), "'self'");
    assert.equal(directives.get('frame-src'), "'none'");
    assert.equal(directives.get('frame-ancestors'), "'none'");
    assert.equal(prodCsp.includes('unsafe-eval'), false);
    assert.equal(/\s\*(?:\s|;|$)/.test(prodCsp), false);

    const devViteCsp = buildContentSecurityPolicy({ isDevVite: true, allowPreviewFraming: true });
    assert.ok(devViteCsp.includes("script-src 'self' 'unsafe-inline'"));
    assert.ok(devViteCsp.includes("connect-src 'self' ws: wss:"));
    assert.equal(devViteCsp.includes('frame-ancestors'), false);
  });

  it('matches vercel.json static CSP header with production policy and excludes /api/* to avoid duplicates', () => {
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8')
    ) as {
      headers?: Array<{
        source: string;
        headers: Array<{ key: string; value: string }>;
      }>;
    };

    assert.ok(Array.isArray(vercelConfig.headers) && vercelConfig.headers.length >= 1);
    const rule = vercelConfig.headers[0];
    assert.equal(rule.source, '/((?!api(?:/|$)).*)');

    const matcher = new RegExp(`^${rule.source}$`);
    assert.equal(matcher.test('/'), true);
    assert.equal(matcher.test('/courses'), true);
    assert.equal(matcher.test('/admin/login'), true);
    assert.equal(matcher.test('/theme-init.js'), true);
    assert.equal(matcher.test('/api/public/bootstrap'), false);
    assert.equal(matcher.test('/api/admin/auth/login'), false);
    assert.equal(matcher.test('/api'), false);

    const cspHeader = rule.headers.find((h) => h.key.toLowerCase() === 'content-security-policy');
    assert.ok(cspHeader);
    assert.equal(cspHeader.value, buildContentSecurityPolicy());
  });

  it('uses external /theme-init.js with zero inline <script> blocks in index.html and serves static routes cleanly', async () => {
    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    const inlineScripts = [...indexHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(
      ([, attrs, body]) => !/\bsrc\s*=/.test(attrs) && body.trim().length > 0
    );
    assert.equal(inlineScripts.length, 0);
    assert.ok(indexHtml.includes('<script src="/theme-init.js"></script>'));
    assert.equal(fs.existsSync(path.resolve(process.cwd(), 'public/theme-init.js')), true);

    const distIndexPath = path.resolve(process.cwd(), 'dist/index.html');
    if (fs.existsSync(distIndexPath)) {
      const distHtml = fs.readFileSync(distIndexPath, 'utf8');
      const distInlineScripts = [
        ...distHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi),
      ].filter(([, attrs, body]) => !/\bsrc\s*=/.test(attrs) && body.trim().length > 0);
      assert.equal(distInlineScripts.length, 0);
      assert.ok(distHtml.includes('/theme-init.js'));

      const staticApp = await createApp({ mountVite: false, serveStatic: true });
      const staticServer = http.createServer(staticApp);
      await new Promise<void>((resolve) => staticServer.listen(0, '127.0.0.1', () => resolve()));
      try {
        const addr = staticServer.address();
        assert.ok(addr && typeof addr === 'object');
        const staticBase = `http://127.0.0.1:${addr.port}`;
        const expectedCsp = buildContentSecurityPolicy();

        for (const route of ['/', '/courses', '/admission', '/contact', '/admin/login', '/theme-init.js']) {
          const res = await fetch(`${staticBase}${route}`);
          assert.equal(res.status, 200, `Expected 200 for ${route}`);
          assert.equal(res.headers.get('content-security-policy'), expectedCsp);
          assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
          assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
        }
      } finally {
        await new Promise<void>((resolve) => staticServer.close(() => resolve()));
      }
    }
  });
});

describe('PostgreSQL session deletion and auth snapshot validation (mocked Neon client)', async () => {
  const { deleteAdminSessionFromPg, getAdminAuthSnapshotFromPg } = await import(
    '../server/postgres.ts'
  );
  const { hashSessionToken } = await import('../server/security.ts');

  it('deletes only the targeted session token hash in PostgreSQL and rejects subsequent auth lookups', async () => {
    const mem = new DatabaseSync(':memory:');
    mem.exec(`
      CREATE TABLE admin_users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE admin_sessions (
        token_hash TEXT PRIMARY KEY,
        admin_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
    `);

    const now = Date.now();
    const future = now + 12 * 60 * 60 * 1000;
    const tokenHashA = hashSessionToken('raw-token-session-a');
    const tokenHashB = hashSessionToken('raw-token-session-b');

    mem
      .prepare(
        `INSERT INTO admin_users (id, email, password_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run('super-admin-1', 'admin@example.com', 'scrypt:salt:hash', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z');

    mem
      .prepare(
        `INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at)
         VALUES (?, ?, ?, ?)`
      )
      .run(tokenHashA, 'super-admin-1', now, future);

    mem
      .prepare(
        `INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at)
         VALUES (?, ?, ?, ?)`
      )
      .run(tokenHashB, 'super-admin-1', now, future);

    const recordedDeletes: Array<{ text: string; params: unknown[] }> = [];

    const mockSql = {
      async query(text: string, params: unknown[] = []) {
        const normalized = text.replace(/\s+/g, ' ').trim();
        if (normalized.startsWith('SELECT COUNT(*) AS cnt FROM admin_users')) {
          const row = mem.prepare(`SELECT COUNT(*) AS cnt FROM admin_users`).get() as { cnt: number };
          return { rows: [{ cnt: String(row.cnt) }], rowCount: 1 };
        }
        if (normalized.includes('FROM admin_users ORDER BY created_at ASC LIMIT 1')) {
          const rows = mem
            .prepare(`SELECT id, email, password_hash, created_at, updated_at FROM admin_users ORDER BY created_at ASC LIMIT 1`)
            .all();
          return { rows, rowCount: rows.length };
        }
        if (normalized.includes('FROM admin_sessions WHERE token_hash = $1 AND admin_id = $2 AND expires_at > $3')) {
          const rows = mem
            .prepare(
              `SELECT token_hash, admin_id, expires_at
               FROM admin_sessions
               WHERE token_hash = ? AND admin_id = ? AND expires_at > ?
               LIMIT 1`
            )
            .all(String(params[0]), String(params[1]), Number(params[2]));
          return { rows, rowCount: rows.length };
        }
        if (normalized.startsWith('DELETE FROM admin_sessions WHERE token_hash = $1')) {
          recordedDeletes.push({ text: normalized, params });
          const res = mem
            .prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`)
            .run(String(params[0]));
          return { rows: [], rowCount: Number(res.changes ?? 0) };
        }
        throw new Error(`Unexpected SQL in mocked PostgreSQL session test: ${normalized}`);
      },
    } as unknown as NeonSqlClient;

    try {
      // Before logout: both sessions authenticate
      const beforeA = await getAdminAuthSnapshotFromPg(mockSql, tokenHashA);
      assert.equal(beforeA.authenticated, true);
      assert.equal(beforeA.email, 'admin@example.com');
      assert.equal(beforeA.sessionTokenHash, tokenHashA);

      const beforeB = await getAdminAuthSnapshotFromPg(mockSql, tokenHashB);
      assert.equal(beforeB.authenticated, true);
      assert.equal(beforeB.sessionTokenHash, tokenHashB);

      // Logout session A
      await deleteAdminSessionFromPg(mockSql, tokenHashA);
      assert.equal(recordedDeletes.length, 1);
      assert.equal(recordedDeletes[0].text, 'DELETE FROM admin_sessions WHERE token_hash = $1');
      assert.deepEqual(recordedDeletes[0].params, [tokenHashA]);

      // Session A is rejected while session B remains active
      const afterA = await getAdminAuthSnapshotFromPg(mockSql, tokenHashA);
      assert.equal(afterA.authenticated, false);
      assert.equal(afterA.email, null);
      assert.equal(afterA.sessionTokenHash, null);

      const afterBStillActive = await getAdminAuthSnapshotFromPg(mockSql, tokenHashB);
      assert.equal(afterBStillActive.authenticated, true);

      // Logout session B
      await deleteAdminSessionFromPg(mockSql, tokenHashB);
      const afterB = await getAdminAuthSnapshotFromPg(mockSql, tokenHashB);
      assert.equal(afterB.authenticated, false);
      assert.equal(afterB.sessionTokenHash, null);
    } finally {
      mem.close();
    }
  });
});

