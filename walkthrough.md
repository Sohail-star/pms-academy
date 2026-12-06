# Security Summary

**Reviewed Files**: 9 (`server.ts`, `server/db.ts`, `server/store.ts`, `server/security.ts`, `server/validators.ts`, `src/data/academyData.ts`, `src/lib/api.ts`, `src/context/AcademyContext.tsx`, `src/pages/AdminLoginPage.tsx`)
**Issues Resolved**: 0

### Safeguards Verified

| Area | File | How It's Protected |
|---|---|---|
| Super Admin Authentication & Password Hashing | `server/security.ts`, `server/db.ts`, `server.ts` | Uses per-user random salt with `crypto.scrypt` and `crypto.timingSafeEqual`; enforces single Super Admin initialization inside a `BEGIN IMMEDIATE` transaction and locks duplicate setup requests with HTTP `403`. |
| Session Cookies & Authorization | `server/security.ts`, `server.ts` | Stores only SHA-256 hashes of random 32-byte tokens in SQLite `admin_sessions`, issues `HttpOnly` cookies (`SameSite=None; Secure; Partitioned` over HTTPS), and verifies `requireAdmin` on every protected route. |
| CSRF & Origin Protection | `server/security.ts`, `server.ts`, `src/lib/api.ts` | State-changing admin routes require both `X-Requested-With: XMLHttpRequest` and matching `Origin`/`Referer` host against `X-Forwarded-Host`/`Host`; no wildcard CORS headers are emitted. |
| Rate Limiting | `server/security.ts`, `server.ts` | Enforces sliding-window IP rate limits on Super Admin auth endpoints (10 attempts / 15 min → `429` with `Retry-After`) and public form submissions (15 submissions / 10 min → `429`). |
| Database Queries & Confinement | `server/db.ts` | All SQLite operations use prepared/parameterized statements, an explicit table allowlist (`ALLOWED_DELETE_TABLES`) for deletion, and strict path confinement of `DATABASE_PATH` inside `./data/`. |
| Input, URL & CSV Validation | `server/validators.ts`, `server/security.ts`, `server.ts` | Enforces plain-object JSON bodies, enum allowlists, bounded lengths, `http:`/`https:`/local `/uploads/` URL validation (blocking `javascript:` and `data:` links), and CSV formula-injection escaping (`escapeCsvCell`). |
| File Upload & Static Serving Security | `server.ts`, `server/security.ts` | Validates image magic bytes (PNG, JPEG, WEBP, GIF up to 4 MB), ignores client filenames in favor of random UUIDs confined to `data/uploads/`, serves `/uploads` with `X-Content-Type-Options: nosniff`, and restricts deletions with regex + path confinement. |
| 12 Website Controls Enforcement | `server.ts`, `server/validators.ts` | Public bootstrap, contact, course, story, project, review, gallery, and admission APIs actively redact hidden contact/social fields, return empty/404 responses for disabled sections, and block paused form submissions with HTTP `403`. |
| Dependency & Client Rendering Safety | `bun.lock`, `src/` | `bun audit` across 264 packages found 0 vulnerabilities; no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or client-side auth tokens exist. |
