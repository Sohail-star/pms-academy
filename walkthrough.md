# Security Summary

**Reviewed Files**: 12 (`server.ts`, `server/app.ts`, `server/db.ts`, `server/store.ts`, `server/security.ts`, `server/validators.ts`, `vercel.json`, `index.html`, `public/theme-init.js`, `src/lib/api.ts`, `src/context/AcademyContext.tsx`, `src/pages/AdminLoginPage.tsx`)
**Issues Resolved**: 2

### Issues Resolved

| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| CSRF Missing-Origin Fallback | `server/security.ts` | 315 | `verifyCsrf()` returned `true` when both `Origin` and `Referer` headers were absent, relying solely on `X-Requested-With: XMLHttpRequest`, and did not enforce HTTPS scheme alignment or restrict `X-Forwarded-Host` to trusted proxy runtimes. | Medium | Fixed | Rejected requests missing both `Origin` and `Referer`, blocked empty/malformed/opaque `null` headers, enforced `https:` scheme matching on HTTPS requests, and limited `X-Forwarded-Host` resolution to Vercel/trusted-proxy runtimes. |
| Missing Content Security Policy (CSP) | `server/app.ts`, `vercel.json`, `index.html` | 227 | No `Content-Security-Policy` header was configured on Vercel static routes or Express responses, and `index.html` contained an inline theme-initialization script block. | Medium | Fixed | Extracted the dark-mode initializer to `/public/theme-init.js`, added `buildContentSecurityPolicy()` in `server/security.ts`, enforced a restrictive CSP (`script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`) in `server/app.ts` and `vercel.json` (`/((?!api(?:/\|$)).*)` to prevent duplicate headers). |

### Safeguards Verified

| Area | File | How It's Protected |
|---|---|---|
| Super Admin Authentication & Password Hashing | `server/security.ts`, `server/db.ts`, `server/postgres.ts` | Uses per-user random salt with `crypto.scrypt` and `crypto.timingSafeEqual`; enforces single Super Admin initialization atomically and locks duplicate setup requests with HTTP `403`. |
| Session Cookies & Authorization | `server/security.ts`, `server/app.ts` | Stores only SHA-256 hashes of random 32-byte tokens in `admin_sessions`, issues `HttpOnly` cookies (`SameSite=None; Secure; Partitioned` over HTTPS), and verifies `requireAdmin` on every protected route. |
| CSRF & Origin Protection | `server/security.ts`, `server/app.ts`, `src/lib/api.ts` | State-changing admin routes require `X-Requested-With: XMLHttpRequest` plus a valid same-origin `Origin` or `Referer` matching the request host and scheme; requests missing both headers are rejected with HTTP `403`. |
| Content Security Policy (CSP) | `server/security.ts`, `server/app.ts`, `vercel.json`, `index.html`, `public/theme-init.js` | Enforces `default-src 'self'`, `script-src 'self'` (no `unsafe-inline` or `unsafe-eval` in production), `script-src-attr 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-src 'none'`, `frame-ancestors 'none'`, and explicitly scoped Google Fonts & Vercel Blob origins without duplicate headers across Vercel CDN and `/api/*`. |
| Rate Limiting | `server/security.ts`, `server/db.ts`, `server/postgres.ts` | Enforces sliding-window IP rate limits on Super Admin auth endpoints (10 attempts / 15 min → `429`) and public form submissions (15 submissions / 10 min → `429`), using trusted proxy IP extraction and throttled expired-record cleanup. |
| Database Queries & Confinement | `server/db.ts`, `server/postgres.ts` | All queries use parameterized placeholders, targeted entity operations, and a `READ ONLY REPEATABLE READ` transaction for bootstrap snapshots, with strict `DATABASE_PATH` confinement inside `./data/`. |
| Input, URL & CSV Validation | `server/validators.ts`, `server/security.ts`, `server/app.ts` | Enforces plain-object JSON bodies, enum allowlists, bounded lengths, `http:`/`https:`/local `/uploads/` URL validation, and CSV formula-injection escaping (`escapeCsvCell`). |
| File Upload & Static Serving Security | `server/app.ts`, `server/security.ts` | Validates image magic bytes (PNG, JPEG, WEBP, GIF up to 4 MB), saves random UUID filenames to Vercel Blob or `./data/uploads/`, and serves local uploads with `X-Content-Type-Options: nosniff`. |
| Dependency & Client Rendering Safety | `bun.lock`, `src/` | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or client-side auth tokens exist; `bun audit` notes transitive advisories inside `@vercel/node`, `@vercel/blob`, and `express` build/runtime chains. |

## PoC Verification

### Missing Origin and Referer Fallback in CSRF Check

#### Summary
| Field | Value |
|---|---|
| Issue Type | Permissive Origin/Referer Fallback in State-Changing Route Guard |
| Impact | Medium |
| Affected File | `server/security.ts:345` |
| Test Scenario | `POST /api/admin/courses` sent with valid Super Admin session cookie and `X-Requested-With: XMLHttpRequest`, but omitting both `Origin` and `Referer` headers (as well as `Origin: null` and `Origin: https://attacker.example`). |

#### How It Was Fixed
Updated `verifyCsrf()` in `server/security.ts` so every state-changing admin request must provide `X-Requested-With: XMLHttpRequest` **and** either a valid same-origin `Origin` or `Referer` URL matching the resolved host (and `https:` scheme on HTTPS requests). Requests omitting both headers, sending `Origin: null`, or sending empty/malformed headers are rejected with HTTP `403`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request hits `POST /api/admin/courses` with `requireAdmin` and `requireCsrf` middleware (`server/app.ts`). | Reaches `verifyCsrf(req)` |
| 2 | `verifyCsrf(req)` confirms `X-Requested-With === 'XMLHttpRequest'`, resolves trusted host (`Host` locally or `X-Forwarded-Host` on Vercel/proxy), and checks `Origin` then `Referer` (`server/security.ts`). | Neither header is present (`undefined`) |
| 3 | Final fallback executes `return false`, and `requireCsrf` responds with HTTP `403`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - State-changing Super Admin requests without a trustworthy same-origin `Origin` or `Referer` header are rejected with HTTP `403`, while normal browser requests from `apiRequest()` and `uploadAdminImage()` continue to succeed.

### Unprotected Script & Resource Origins (Missing Content Security Policy)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing `Content-Security-Policy` Header and Inline HTML Boot Script |
| Impact | Medium |
| Affected File | `server/app.ts:226`, `vercel.json:10`, `index.html:24` |
| Test Scenario | Requesting `/`, `/courses`, `/admin/login`, or `/api/public/bootstrap` and inspecting `Content-Security-Policy` headers alongside any inline `<script>` blocks in `dist/index.html`. |

#### How It Was Fixed
Moved the dark-mode FOUC prevention snippet from an inline `<script>` in `index.html` into `/public/theme-init.js`, implemented `buildContentSecurityPolicy()` in `server/security.ts` (`script-src 'self'`, `script-src-attr 'none'`, `object-src 'none'`, `frame-ancestors 'none'`, Google Fonts, and Vercel Blob media origins), attached it in `server/app.ts`, and added matching headers in `vercel.json` scoped to `/((?!api(?:/|$)).*)` so `/api/*` never receives duplicate CSP headers.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Browser requests `/` or `/api/public/bootstrap`. | Routed to Vercel static CDN (`vercel.json`) or Express (`server/app.ts`) |
| 2 | Response middleware applies `Content-Security-Policy` once (`default-src 'self'; script-src 'self'; ...`). | Single CSP header attached |
| 3 | Built `dist/index.html` loads `/theme-init.js` and `/assets/index-*.js` from `'self'` with zero inline `<script>` blocks; injected inline scripts or unauthorized third-party origins are blocked by the browser. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Production HTML and API responses emit a single strict CSP header with zero inline `<script>` execution allowed.

