import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { del, put } from '@vercel/blob';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  checkAuthRateLimit,
  checkPublicRateLimit,
  clearSessionCookie,
  createSessionToken,
  detectImageExtension,
  getClientIp,
  getCookieValues,
  getInitials,
  hashPassword,
  hashSessionToken,
  isSafeMediaUrl,
  isSafeNavigationHref,
  isValidEmail,
  isValidOptionalHttpUrl,
  isVercelBlobUrl,
  resetAuthRateLimit,
  setSessionCookie,
  verifyCsrf,
  verifyPassword,
} from './security.ts';
import {
  UPLOAD_DIR,
  checkDatabaseHealth,
  createAdminSessionInStore,
  deleteAdminSessionFromStore,
  deleteRecordFromStore,
  getAuthStatusFromStore,
  mutateStore,
  readStore,
  setupSuperAdminInStore,
  updateAdminPasswordInStore,
} from './store.ts';
import {
  ADMISSION_STATUSES,
  AVATAR_TONES,
  COURSE_FORMATS,
  COURSE_LEVELS,
  COURSE_VISUAL_THEMES,
  GALLERY_CATEGORIES,
  HOMEPAGE_SECTION_KEYS,
  PROJECT_CATEGORIES,
  PROJECT_VISUAL_SCHEMES,
  REVIEW_STATUSES,
  WEBSITE_CONTROL_KEYS,
  buildPublicBootstrapPayload,
  buildPublicContactPayload,
  escapeCsvCell,
  generateAdmissionReferenceCode,
  isOneOf,
  isPlainObject,
  safeSlug,
  sanitizeString,
} from './validators.ts';
import type {
  AboutAchievement,
  AboutContent,
  AdmissionApplication,
  AdmissionStatus,
  Course,
  GalleryItem,
  HomepageContent,
  HomepageSectionConfig,
  NavLinkConfig,
  ReviewModerationStatus,
  SiteSettings,
  StudentProject,
  StudentReview,
  SuccessStory,
  TeamMember,
  WebsiteControls,
} from '../src/types/academy.ts';

interface AdminRequest extends Request {
  adminEmail?: string;
  sessionTokenHash?: string;
}

export interface CreateAppOptions {
  mountVite?: boolean;
  serveStatic?: boolean;
}

const IMAGE_MIME_BY_EXT: Record<'.png' | '.jpg' | '.gif' | '.webp', string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

type BlobAuthOptions = {
  token?: string;
  oidcToken?: string;
  storeId?: string;
};

function getBlobOidcToken(req?: Request): string | undefined {
  const headerToken = req?.get('x-vercel-oidc-token')?.trim();
  if (headerToken) return headerToken;
  const envToken = process.env.VERCEL_OIDC_TOKEN?.trim();
  return envToken || undefined;
}

function isBlobConfigured(req?: Request): boolean {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return true;
  }
  const storeId = process.env.BLOB_STORE_ID?.trim();
  if (!storeId) {
    return false;
  }
  return Boolean(getBlobOidcToken(req));
}

function getBlobAuthOptions(req?: Request): BlobAuthOptions {
  const storeId = process.env.BLOB_STORE_ID?.trim();
  const oidcToken = getBlobOidcToken(req);
  if (storeId && oidcToken) {
    return { oidcToken, storeId };
  }
  const readWriteToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (readWriteToken) {
    return { token: readWriteToken };
  }
  return {};
}

async function requireAdmin(req: AdminRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawTokens = getCookieValues(req.headers.cookie, SESSION_COOKIE_NAME);
    if (rawTokens.length === 0) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    for (const rawToken of rawTokens) {
      const tokenHash = hashSessionToken(rawToken);
      const auth = await getAuthStatusFromStore(tokenHash);
      if (auth.authenticated && auth.adminUser && auth.sessionTokenHash) {
        req.adminEmail = auth.adminUser.email;
        req.sessionTokenHash = auth.sessionTokenHash;
        next();
        return;
      }
    }

    res.status(401).json({ error: 'Session expired or invalid.' });
  } catch (err) {
    next(err);
  }
}

function requireCsrf(req: Request, res: Response, next: NextFunction): void {
  if (!verifyCsrf(req)) {
    res.status(403).json({ error: 'CSRF validation failed.' });
    return;
  }
  next();
}

function requireJsonObjectBody(req: Request, res: Response, next: NextFunction): void {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Request body must be a JSON object.' });
    return;
  }
  next();
}

export async function createApp(options: CreateAppOptions = {}): Promise<express.Express> {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.set('etag', false);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  app.use((req, _res, next) => {
    const reqWithBodyFlag = req as Request & { _body?: boolean };
    if (req.body !== undefined && !reqWithBodyFlag._body) {
      if (typeof req.body === 'string') {
        const ct = (req.headers['content-type'] || '').toLowerCase();
        if (ct.includes('application/json')) {
          try {
            req.body = req.body.trim() ? JSON.parse(req.body) : {};
          } catch {
            // Leave raw string so route validation rejects malformed JSON with 400
          }
        }
      }
      reqWithBodyFlag._body = true;
    }
    next();
  });

  // Upload endpoint accepts either raw binary image streams (staying well under Vercel's 4.5MB limit)
  // or JSON base64 payloads for local/API compatibility.
  app.use(
    '/api/admin/upload',
    express.raw({
      type: ['application/octet-stream', 'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'],
      limit: '4.2mb',
    }),
    express.json({ limit: '6mb' })
  );
  app.use(express.json({ limit: '1mb' }));

  // Serve local uploaded files when not running in Vercel serverless runtime
  if (!process.env.VERCEL) {
    app.use(
      '/uploads',
      express.static(UPLOAD_DIR, {
        fallthrough: false,
        index: false,
        maxAge: '7d',
        setHeaders: (res) => {
          res.setHeader('X-Content-Type-Options', 'nosniff');
        },
      })
    );

    // Return clean 404 JSON instead of 500 when a requested /uploads asset does not exist
    app.use('/uploads', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
      const httpErr = err as { status?: number; statusCode?: number; code?: string };
      if (httpErr?.status === 404 || httpErr?.statusCode === 404 || httpErr?.code === 'ENOENT') {
        res.status(404).json({ error: 'Uploaded file not found.' });
        return;
      }
      next(err);
    });
  }

  // =========================================================================
  // HEALTH & DATABASE CONNECTIVITY ENDPOINT
  // =========================================================================
  app.get('/api/health', async (_req, res) => {
    try {
      const dbStatus = await checkDatabaseHealth();
      if (!dbStatus.ok) {
        res.status(503).json({ ok: false, error: 'Database connectivity check failed.' });
        return;
      }
      res.json(dbStatus);
    } catch {
      res.status(503).json({ ok: false, error: 'Database unavailable.' });
    }
  });

  // =========================================================================
  // PUBLIC API ENDPOINTS (WEBSITE CONTROLS & PUBLISHED FILTERING ENFORCED)
  // =========================================================================
  app.get('/api/public/bootstrap', async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(buildPublicBootstrapPayload(store));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/courses', async (req, res, next) => {
    try {
      const store = await readStore();
      if (!store.siteSettings.controls.showCoursesSection) {
        res.json([]);
        return;
      }
      const category = sanitizeString(req.query.category, 80);
      const level = sanitizeString(req.query.level, 40);
      const query = sanitizeString(req.query.q, 120).toLowerCase();
      const featuredOnly = req.query.featured === 'true';

      const items = store.courses.filter((c) => {
        if (!c.published) return false;
        if (category && category !== 'All' && c.category !== category) return false;
        if (level && level !== 'All' && c.level !== level) return false;
        if (featuredOnly && !c.featured) return false;
        if (
          query &&
          !c.title.toLowerCase().includes(query) &&
          !c.shortDescription.toLowerCase().includes(query) &&
          !c.category.toLowerCase().includes(query)
        ) {
          return false;
        }
        return true;
      });
      res.json(items);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/courses/:slug', async (req, res, next) => {
    try {
      const store = await readStore();
      if (!store.siteSettings.controls.showCoursesSection) {
        res.status(404).json({ error: 'Courses section is currently hidden.' });
        return;
      }
      const slugOrId = sanitizeString(req.params.slug, 180);
      const course = store.courses.find(
        (c) => c.published && (c.slug === slugOrId || c.id === slugOrId)
      );
      if (!course) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }
      res.json(course);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/stories', async (req, res, next) => {
    try {
      const store = await readStore();
      if (!store.siteSettings.controls.showSuccessStoriesSection) {
        res.json([]);
        return;
      }
      const featuredOnly = req.query.featured === 'true';
      res.json(
        store.stories.filter((s) => s.published && (!featuredOnly || Boolean(s.featured)))
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/projects', async (req, res, next) => {
    try {
      const store = await readStore();
      if (!store.siteSettings.controls.showStudentProjectsSection) {
        res.json([]);
        return;
      }
      const category = sanitizeString(req.query.category, 80);
      const featuredOnly = req.query.featured === 'true';
      res.json(
        store.projects.filter((p) => {
          if (!p.published) return false;
          if (category && category !== 'All' && p.category !== category) return false;
          if (featuredOnly && !p.featured) return false;
          return true;
        })
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/reviews', async (req, res, next) => {
    try {
      const store = await readStore();
      if (!store.siteSettings.controls.showReviewsSection) {
        res.json([]);
        return;
      }
      const featuredOnly = req.query.featured === 'true';
      res.json(
        store.reviews.filter(
          (r) => r.published && r.status === 'approved' && (!featuredOnly || Boolean(r.featured))
        )
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/gallery', async (req, res, next) => {
    try {
      const store = await readStore();
      if (!store.siteSettings.controls.showGallerySection) {
        res.json([]);
        return;
      }
      const category = sanitizeString(req.query.category, 60);
      res.json(
        store.gallery.filter((g) => g.published && (!category || category === 'All' || g.category === category))
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/homepage', async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.homepageContent);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/about', async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json({
        ...store.aboutContent,
        teamMembers: store.aboutContent.teamMembers.filter((m) => m.published),
        sectionVisibility: {
          ...store.aboutContent.sectionVisibility,
          showGallery:
            store.aboutContent.sectionVisibility.showGallery &&
            store.siteSettings.controls.showGallerySection,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/contact', async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(buildPublicContactPayload(store.siteSettings));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/public/controls', async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.siteSettings.controls);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/public/admissions', requireJsonObjectBody, async (req, res, next) => {
    try {
      const ip = getClientIp(req);
      const limit = await checkPublicRateLimit(ip, 'admissions');
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        res.status(429).json({ error: 'Too many admission submissions. Please wait a few minutes and try again.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const fullName = sanitizeString(body.fullName, 120);
      const fatherName = sanitizeString(body.fatherName, 120);
      const whatsappNumber = sanitizeString(body.whatsappNumber, 30);
      const email = sanitizeString(body.email, 160).toLowerCase();
      const city = sanitizeString(body.city, 80);
      const courseId = sanitizeString(body.courseId, 80);
      const educationQualification = sanitizeString(body.educationQualification, 120);
      const preferredTiming = sanitizeString(body.preferredTiming, 120);
      const studyMode: 'Online' | 'Physical' | null =
        body.studyMode === 'Online' ? 'Online' : body.studyMode === 'Physical' ? 'Physical' : null;
      const additionalMessage = sanitizeString(body.additionalMessage, 1000);

      const digits = whatsappNumber.replace(/\D/g, '');
      if (!fullName || !fatherName || !city || !courseId || !educationQualification || !preferredTiming || !studyMode) {
        res.status(400).json({ error: 'Please complete all required admission fields.' });
        return;
      }
      if (digits.length < 9 || digits.length > 15) {
        res.status(400).json({ error: 'Please provide a valid WhatsApp number (9–15 digits).' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }

      const created = await mutateStore((store) => {
        if (!store.siteSettings.controls.showAdmissionForm || !store.siteSettings.admissionsOpen) {
          return 'disabled' as const;
        }
        const course = store.courses.find((c) => c.id === courseId && c.published);
        if (!course) {
          return null;
        }
        const existingCodes = new Set(store.admissions.map((a) => a.referenceCode));
        const record: AdmissionApplication = {
          id: `adm-${crypto.randomUUID().slice(0, 8)}`,
          referenceCode: generateAdmissionReferenceCode(existingCodes),
          fullName,
          fatherName,
          whatsappNumber,
          email,
          city,
          courseId: course.id,
          courseTitle: course.title,
          educationQualification,
          preferredTiming,
          studyMode,
          additionalMessage,
          submittedAt: new Date().toISOString().split('T')[0],
          status: 'Pending Review',
        };
        store.admissions.unshift(record);
        return record;
      });

      if (created === 'disabled') {
        res.status(403).json({ error: 'Online admissions are currently closed by the administrator.' });
        return;
      }
      if (!created) {
        res.status(400).json({ error: 'Selected course is not available.' });
        return;
      }

      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/public/reviews', requireJsonObjectBody, async (req, res, next) => {
    try {
      const ip = getClientIp(req);
      const limit = await checkPublicRateLimit(ip, 'reviews');
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        res.status(429).json({ error: 'Too many review submissions. Please try again later.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const studentName = sanitizeString(body.studentName, 120);
      const courseName = sanitizeString(body.courseName, 140) || 'Academy Student';
      const reviewText = sanitizeString(body.reviewText, 1200);
      const rating = Number(body.rating);

      if (!studentName || reviewText.length < 12 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
        res.status(400).json({ error: 'Please enter your name, a rating (1-5), and at least 12 characters of feedback.' });
        return;
      }

      const formattedDate = new Date().toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });

      const created = await mutateStore((store) => {
        if (!store.siteSettings.controls.showReviewsSection || !store.siteSettings.allowReviewSubmissions) {
          return null;
        }
        const record: StudentReview = {
          id: `rev-${crypto.randomUUID().slice(0, 8)}`,
          studentName,
          initials: getInitials(studentName),
          courseName,
          rating,
          reviewText,
          reviewDate: formattedDate,
          status: 'pending',
          featured: false,
          published: false,
        };
        store.reviews.unshift(record);
        return record;
      });

      if (!created) {
        res.status(403).json({ error: 'Student review submissions are currently paused by the administrator.' });
        return;
      }

      res.status(201).json({
        id: created.id,
        status: created.status,
        message: 'Thank you! Your review has been submitted and will appear once approved by PMS Academy.',
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/public/contact', requireJsonObjectBody, async (req, res, next) => {
    try {
      const ip = getClientIp(req);
      const limit = await checkPublicRateLimit(ip, 'contact');
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        res.status(429).json({ error: 'Too many inquiries sent. Please try again in a few minutes.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const name = sanitizeString(body.name, 120);
      const email = sanitizeString(body.email, 160).toLowerCase();
      const subject = sanitizeString(body.subject, 160) || 'General Inquiry';
      const message = sanitizeString(body.message, 2000);

      if (!name || !isValidEmail(email) || !message) {
        res.status(400).json({ error: 'Please enter your name, valid email address, and message.' });
        return;
      }

      const created = await mutateStore((store) => {
        if (!store.siteSettings.controls.showContactSection || !store.siteSettings.allowContactSubmissions) {
          return null;
        }
        const record = {
          id: `inq-${crypto.randomUUID().slice(0, 8)}`,
          name,
          email,
          subject,
          message,
          submittedAt: new Date().toISOString().split('T')[0],
          status: 'New' as const,
        };
        store.contactInquiries.unshift(record);
        return record;
      });

      if (!created) {
        res.status(403).json({ error: 'Contact form submissions are currently paused by the administrator.' });
        return;
      }

      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // SUPER ADMIN AUTHENTICATION API (SINGLE SUPER ADMIN ONLY)
  // =========================================================================
  app.get('/api/admin/auth/setup-status', async (_req, res, next) => {
    try {
      const auth = await getAuthStatusFromStore();
      res.json({
        setupRequired: auth.setupRequired,
        adminExists: !auth.setupRequired,
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/auth/status', async (req, res, next) => {
    try {
      const rawTokens = getCookieValues(req.headers.cookie, SESSION_COOKIE_NAME);
      if (rawTokens.length === 0) {
        const auth = await getAuthStatusFromStore();
        res.json({
          authenticated: false,
          email: null,
          setupRequired: auth.setupRequired,
        });
        return;
      }

      let lastAuth = await getAuthStatusFromStore(hashSessionToken(rawTokens[0]));
      if (!lastAuth.authenticated) {
        for (let i = 1; i < rawTokens.length; i++) {
          const candidate = await getAuthStatusFromStore(hashSessionToken(rawTokens[i]));
          lastAuth = candidate;
          if (candidate.authenticated) break;
        }
      }

      res.json({
        authenticated: lastAuth.authenticated,
        email: lastAuth.email,
        setupRequired: lastAuth.setupRequired,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/auth/setup', requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const ip = getClientIp(req);
      const limit = await checkAuthRateLimit(ip);
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        res.status(429).json({ error: 'Too many authentication attempts. Please try again shortly.' });
        return;
      }

      const existing = await getAuthStatusFromStore();
      if (!existing.setupRequired) {
        res.status(403).json({ error: 'Super Admin account is already configured. Please sign in.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const email = sanitizeString(body.email, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';

      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please provide a valid Super Admin email address.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
        return;
      }

      const passwordHash = await hashPassword(password);
      const nowIso = new Date().toISOString();

      const result = await setupSuperAdminInStore({
        id: 'super-admin-1',
        email,
        passwordHash,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      if (result.conflict || !result.account) {
        res.status(403).json({ error: 'Super Admin account is already configured. Please sign in.' });
        return;
      }

      await resetAuthRateLimit(ip);
      clearSessionCookie(req, res);
      res.status(201).json({
        ok: true,
        authenticated: false,
        setupRequired: false,
        email: result.account.email,
        message: 'Super Admin account created and permanently locked. Please sign in.',
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/auth/login', requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const ip = getClientIp(req);
      const limit = await checkAuthRateLimit(ip);
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes and try again.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const email = sanitizeString(body.email, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';

      const auth = await getAuthStatusFromStore();
      if (!auth.adminUser) {
        res.status(400).json({ error: 'Super Admin setup has not been completed yet.' });
        return;
      }

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const emailMatches = email === auth.adminUser.email.toLowerCase();
      const passwordMatches = await verifyPassword(password, auth.adminUser.passwordHash);

      if (!emailMatches || !passwordMatches) {
        res.status(401).json({ error: 'Invalid Super Admin email or password.' });
        return;
      }

      const { rawToken, tokenHash } = createSessionToken();
      const now = Date.now();
      await createAdminSessionInStore({
        tokenHash,
        adminId: auth.adminUser.id,
        createdAt: now,
        expiresAt: now + SESSION_TTL_MS,
      });

      await resetAuthRateLimit(ip);
      setSessionCookie(req, res, rawToken, SESSION_TTL_MS);
      res.json({ authenticated: true, email: auth.adminUser.email, setupRequired: false });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/auth/logout', requireCsrf, async (req, res, next) => {
    try {
      const rawTokens = getCookieValues(req.headers.cookie, SESSION_COOKIE_NAME);
      for (const rawToken of rawTokens) {
        const tokenHash = hashSessionToken(rawToken);
        await deleteAdminSessionFromStore(tokenHash);
      }
      clearSessionCookie(req, res);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/auth/me', requireAdmin, (req: AdminRequest, res) => {
    res.json({ authenticated: true, email: req.adminEmail });
  });

  app.post('/api/admin/auth/password', requireAdmin, requireCsrf, requireJsonObjectBody, async (req: AdminRequest, res, next) => {
    try {
      const body = req.body as Record<string, unknown>;
      const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

      if (!currentPassword || newPassword.length < 8 || newPassword.length > 128) {
        res.status(400).json({ error: 'Current password is required and new password must be 8–128 characters.' });
        return;
      }

      const auth = await getAuthStatusFromStore(req.sessionTokenHash);
      if (!auth.adminUser || !(await verifyPassword(currentPassword, auth.adminUser.passwordHash))) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }

      const nextHash = await hashPassword(newPassword);
      await updateAdminPasswordInStore(auth.adminUser.id, nextHash, req.sessionTokenHash);

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // PROTECTED SUPER ADMIN API ENDPOINTS
  // =========================================================================
  app.get('/api/admin/bootstrap', requireAdmin, async (req: AdminRequest, res, next) => {
    try {
      const store = await readStore();
      res.json({
        courses: store.courses,
        stories: store.stories,
        projects: store.projects,
        reviews: store.reviews,
        admissions: store.admissions,
        gallery: store.gallery,
        contactInquiries: store.contactInquiries,
        homepageContent: store.homepageContent,
        aboutContent: store.aboutContent,
        siteSettings: store.siteSettings,
        adminEmail: req.adminEmail || store.adminUser?.email || '',
      });
    } catch (err) {
      next(err);
    }
  });

  // Secure image upload (supports Vercel Blob in production and local disk in development)
  app.post('/api/admin/upload', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      let buffer: Buffer;

      if (Buffer.isBuffer(req.body)) {
        buffer = req.body;
      } else if (isPlainObject(req.body) && typeof req.body.dataBase64 === 'string') {
        const rawData = req.body.dataBase64;
        if (!rawData) {
          res.status(400).json({ error: 'Image data payload is required.' });
          return;
        }
        const base64Clean = rawData.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
        buffer = Buffer.from(base64Clean, 'base64');
      } else {
        res.status(400).json({ error: 'Image data payload is required.' });
        return;
      }

      if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be non-empty and under 4MB.' });
        return;
      }

      const ext = detectImageExtension(buffer);
      if (!ext) {
        res.status(400).json({ error: 'Unsupported image format. Allowed: PNG, JPEG, WEBP, GIF.' });
        return;
      }

      const safeFilename = `${crypto.randomUUID()}${ext}`;

      if (isBlobConfigured(req)) {
        const blob = await put(`pms-academy/${safeFilename}`, buffer, {
          access: 'public',
          contentType: IMAGE_MIME_BY_EXT[ext],
          addRandomSuffix: false,
          ...getBlobAuthOptions(req),
        });
        res.status(201).json({ url: blob.url, filename: safeFilename, storage: 'vercel-blob' });
        return;
      }

      if (process.env.VERCEL) {
        res.status(503).json({
          error:
            'Vercel Blob storage is not configured. Set BLOB_READ_WRITE_TOKEN, or set BLOB_STORE_ID with VERCEL_OIDC_TOKEN.',
        });
        return;
      }

      const targetPath = path.resolve(UPLOAD_DIR, safeFilename);
      if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      await fs.writeFile(targetPath, buffer);
      res.status(201).json({ url: `/uploads/${safeFilename}`, filename: safeFilename, storage: 'local' });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/admin/uploads', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Record<string, unknown>;
      const url = sanitizeString(body.url, 500);
      if (!url) {
        res.status(400).json({ error: 'Upload URL is required.' });
        return;
      }

      if (isVercelBlobUrl(url)) {
        if (!isBlobConfigured(req)) {
          res.status(503).json({ error: 'Vercel Blob storage is not configured.' });
          return;
        }
        await del(url, getBlobAuthOptions(req));
        res.json({ ok: true });
        return;
      }

      if (url.startsWith('/uploads/') && !process.env.VERCEL) {
        const filename = url.slice('/uploads/'.length);
        if (!/^[a-f0-9-]+\.(png|jpg|webp|gif)$/i.test(filename)) {
          res.status(400).json({ error: 'Invalid uploaded filename.' });
          return;
        }
        const targetPath = path.resolve(UPLOAD_DIR, filename);
        if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
          res.status(400).json({ error: 'Invalid file path.' });
          return;
        }
        try {
          await fs.unlink(targetPath);
        } catch (error: unknown) {
          const nodeErr = error as { code?: string };
          if (nodeErr.code === 'ENOENT') {
            res.status(404).json({ error: 'Uploaded file not found.' });
            return;
          }
          throw error;
        }
        res.json({ ok: true });
        return;
      }

      res.status(400).json({ error: 'Unsupported upload URL.' });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/admin/uploads/:filename', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      if (process.env.VERCEL) {
        res.status(400).json({ error: 'Use DELETE /api/admin/uploads with { url } for Vercel Blob assets.' });
        return;
      }
      const filename = sanitizeString(req.params.filename, 120);
      if (!/^[a-f0-9-]+\.(png|jpg|webp|gif)$/i.test(filename)) {
        res.status(400).json({ error: 'Invalid uploaded filename.' });
        return;
      }
      const targetPath = path.resolve(UPLOAD_DIR, filename);
      if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid file path.' });
        return;
      }
      try {
        await fs.unlink(targetPath);
      } catch (error: unknown) {
        const nodeErr = error as { code?: string };
        if (nodeErr.code === 'ENOENT') {
          res.status(404).json({ error: 'Uploaded file not found.' });
          return;
        }
        throw error;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // COURSES CRUD (ADMIN)
  // =========================================================================
  app.get('/api/admin/courses', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.courses);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/courses/:id', requireAdmin, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const store = await readStore();
      const course = store.courses.find((c) => c.id === id);
      if (!course) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }
      res.json(course);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/courses', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Partial<Course>;
      const title = sanitizeString(body.title, 160);
      if (!title) {
        res.status(400).json({ error: 'Course title is required.' });
        return;
      }
      const imageUrl = sanitizeString(body.imageUrl, 400);
      if (!isSafeMediaUrl(imageUrl)) {
        res.status(400).json({ error: 'Invalid course image URL.' });
        return;
      }
      if (body.level !== undefined && !isOneOf(body.level, COURSE_LEVELS)) {
        res.status(400).json({ error: 'Invalid course level.' });
        return;
      }
      if (body.format !== undefined && !isOneOf(body.format, COURSE_FORMATS)) {
        res.status(400).json({ error: 'Invalid course format.' });
        return;
      }
      if (body.visualTheme !== undefined && !isOneOf(body.visualTheme, COURSE_VISUAL_THEMES)) {
        res.status(400).json({ error: 'Invalid course visual theme.' });
        return;
      }

      const cleanCurriculum = Array.isArray(body.curriculum)
        ? body.curriculum
            .slice(0, 20)
            .map((mod) => ({
              module: sanitizeString(mod?.module, 160),
              topics: Array.isArray(mod?.topics)
                ? mod.topics.map((t) => sanitizeString(t, 160)).filter(Boolean).slice(0, 15)
                : [],
            }))
            .filter((mod) => mod.module.length > 0)
        : [];

      const created = await mutateStore((store) => {
        const category = sanitizeString(body.category, 80) || 'Web Development';
        if (!store.siteSettings.courseCategories.includes(category)) {
          store.siteSettings.courseCategories.push(category);
        }
        const suffix = crypto.randomUUID().slice(0, 4);
        const course: Course = {
          id: `course-${crypto.randomUUID().slice(0, 8)}`,
          slug: `${safeSlug(title)}-${suffix}`,
          title,
          category,
          shortDescription:
            sanitizeString(body.shortDescription, 500) ||
            'Practical mentor-led track with real project deliverables.',
          fullDescription:
            sanitizeString(body.fullDescription, 3000) ||
            sanitizeString(body.shortDescription, 500) ||
            'Practical mentor-led track with weekly portfolio labs.',
          duration: sanitizeString(body.duration, 60) || '12 Weeks',
          fee: sanitizeString(body.fee, 60) || 'PKR 20,000',
          level: body.level || 'Beginner',
          schedule: sanitizeString(body.schedule, 120) || 'Mon / Wed / Fri · Evening Batch',
          format: body.format || 'Online & On-Campus',
          visualTheme: body.visualTheme || 'fullstack',
          imageUrl: imageUrl || undefined,
          featured: typeof body.featured === 'boolean' ? body.featured : false,
          outcomes:
            Array.isArray(body.outcomes) && body.outcomes.length > 0
              ? body.outcomes.slice(0, 12).map((o) => sanitizeString(o, 240)).filter(Boolean)
              : ['Complete real portfolio projects', 'Master modern tools and workflows'],
          curriculum:
            cleanCurriculum.length > 0
              ? cleanCurriculum
              : [
                  {
                    module: '01. Core Foundations & Lab Practice',
                    topics: ['Structured Fundamentals', 'Weekly Assignments', 'Capstone Project'],
                  },
                ],
          published: typeof body.published === 'boolean' ? body.published : true,
        };
        store.courses.unshift(course);
        return course;
      });

      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  const handleUpdateCourse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const body = req.body as Partial<Course>;
      if (typeof body.imageUrl === 'string' && !isSafeMediaUrl(body.imageUrl)) {
        res.status(400).json({ error: 'Invalid course image URL.' });
        return;
      }
      if (body.level !== undefined && !isOneOf(body.level, COURSE_LEVELS)) {
        res.status(400).json({ error: 'Invalid course level.' });
        return;
      }
      if (body.format !== undefined && !isOneOf(body.format, COURSE_FORMATS)) {
        res.status(400).json({ error: 'Invalid course format.' });
        return;
      }
      if (body.visualTheme !== undefined && !isOneOf(body.visualTheme, COURSE_VISUAL_THEMES)) {
        res.status(400).json({ error: 'Invalid course visual theme.' });
        return;
      }

      const updated = await mutateStore((store) => {
        const idx = store.courses.findIndex((c) => c.id === id);
        if (idx === -1) return null;
        const current = store.courses[idx];
        const nextCategory =
          typeof body.category === 'string' && body.category.trim()
            ? sanitizeString(body.category, 80)
            : undefined;
        if (nextCategory && !store.siteSettings.courseCategories.includes(nextCategory)) {
          store.siteSettings.courseCategories.push(nextCategory);
        }
        const nextCurriculum = Array.isArray(body.curriculum)
          ? body.curriculum
              .slice(0, 20)
              .map((mod) => ({
                module: sanitizeString(mod?.module, 160),
                topics: Array.isArray(mod?.topics)
                  ? mod.topics.map((t) => sanitizeString(t, 160)).filter(Boolean).slice(0, 15)
                  : [],
              }))
              .filter((mod) => mod.module.length > 0)
          : undefined;

        const nextCourse: Course = {
          ...current,
          ...(typeof body.title === 'string' && body.title.trim() ? { title: sanitizeString(body.title, 160) } : {}),
          ...(nextCategory ? { category: nextCategory } : {}),
          ...(typeof body.shortDescription === 'string' ? { shortDescription: sanitizeString(body.shortDescription, 500) } : {}),
          ...(typeof body.fullDescription === 'string' ? { fullDescription: sanitizeString(body.fullDescription, 3000) } : {}),
          ...(typeof body.duration === 'string' ? { duration: sanitizeString(body.duration, 60) } : {}),
          ...(typeof body.fee === 'string' ? { fee: sanitizeString(body.fee, 60) } : {}),
          ...(body.level ? { level: body.level } : {}),
          ...(typeof body.schedule === 'string' ? { schedule: sanitizeString(body.schedule, 120) } : {}),
          ...(body.format ? { format: body.format } : {}),
          ...(body.visualTheme ? { visualTheme: body.visualTheme } : {}),
          ...(typeof body.imageUrl === 'string' ? { imageUrl: sanitizeString(body.imageUrl, 400) || undefined } : {}),
          ...(typeof body.featured === 'boolean' ? { featured: body.featured } : {}),
          ...(Array.isArray(body.outcomes)
            ? { outcomes: body.outcomes.slice(0, 12).map((o) => sanitizeString(o, 240)).filter(Boolean) }
            : {}),
          ...(nextCurriculum ? { curriculum: nextCurriculum } : {}),
          ...(typeof body.published === 'boolean' ? { published: body.published } : {}),
        };
        store.courses[idx] = nextCourse;
        return nextCourse;
      });
      if (!updated) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  };

  app.patch('/api/admin/courses/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateCourse);
  app.put('/api/admin/courses/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateCourse);

  app.delete('/api/admin/courses/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const removed = await deleteRecordFromStore('courses', id);
      if (!removed) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }
      res.json({ ok: true, id });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // ADMISSIONS & STUDENT RECORDS (ADMIN)
  // =========================================================================
  app.get('/api/admin/admissions', requireAdmin, async (req, res, next) => {
    try {
      const store = await readStore();
      const status = sanitizeString(req.query.status, 40);
      const courseId = sanitizeString(req.query.courseId, 80);
      const items = store.admissions.filter((a) => {
        if (status && status !== 'All' && a.status !== status) return false;
        if (courseId && courseId !== 'All' && a.courseId !== courseId) return false;
        return true;
      });
      res.json(items);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/admissions/export/csv', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      const headers = [
        'Reference Code',
        'Full Name',
        'Father Name',
        'WhatsApp',
        'Email',
        'City',
        'Course',
        'Qualification',
        'Preferred Timing',
        'Study Mode',
        'Status',
        'Submitted At',
        'Admin Notes',
      ];
      const rows = store.admissions.map((a) =>
        [
          a.referenceCode,
          a.fullName,
          a.fatherName,
          a.whatsappNumber,
          a.email,
          a.city,
          a.courseTitle,
          a.educationQualification,
          a.preferredTiming,
          a.studyMode,
          a.status,
          a.submittedAt,
          a.adminNotes || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
      const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="pms-academy-admissions.csv"');
      res.send(csv);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/admissions/:id', requireAdmin, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const store = await readStore();
      const record = store.admissions.find((a) => a.id === id);
      if (!record) {
        res.status(404).json({ error: 'Admission record not found.' });
        return;
      }
      res.json(record);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/students', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      const enrolledStudents = store.admissions.filter(
        (a) => a.status === 'Enrolled' || a.status === 'Approved'
      );
      res.json(enrolledStudents);
    } catch (err) {
      next(err);
    }
  });

  const handleUpdateAdmission = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const body = req.body as { status?: AdmissionStatus; adminNotes?: string };
      if (body.status !== undefined && !isOneOf(body.status, ADMISSION_STATUSES)) {
        res.status(400).json({ error: 'Invalid admission status.' });
        return;
      }
      const updated = await mutateStore((store) => {
        const idx = store.admissions.findIndex((a) => a.id === id);
        if (idx === -1) return null;
        store.admissions[idx] = {
          ...store.admissions[idx],
          ...(body.status ? { status: body.status } : {}),
          ...(typeof body.adminNotes === 'string' ? { adminNotes: sanitizeString(body.adminNotes, 1000) } : {}),
        };
        return store.admissions[idx];
      });
      if (!updated) {
        res.status(404).json({ error: 'Admission record not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  };

  app.patch('/api/admin/admissions/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateAdmission);
  app.put('/api/admin/admissions/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateAdmission);

  app.delete('/api/admin/admissions/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const removed = await deleteRecordFromStore('admissions', id);
      if (!removed) {
        res.status(404).json({ error: 'Admission record not found.' });
        return;
      }
      res.json({ ok: true, id });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // SUCCESS STORIES CRUD (ADMIN)
  // =========================================================================
  app.get('/api/admin/stories', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.stories);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/stories/:id', requireAdmin, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const store = await readStore();
      const story = store.stories.find((s) => s.id === id);
      if (!story) {
        res.status(404).json({ error: 'Success story not found.' });
        return;
      }
      res.json(story);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/stories', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Partial<SuccessStory>;
      const studentName = sanitizeString(body.studentName, 120);
      if (!studentName) {
        res.status(400).json({ error: 'Student name is required.' });
        return;
      }
      const photoUrl = sanitizeString(body.photoUrl, 400);
      if (!isSafeMediaUrl(photoUrl)) {
        res.status(400).json({ error: 'Invalid student photo URL.' });
        return;
      }
      if (body.avatarTone !== undefined && !isOneOf(body.avatarTone, AVATAR_TONES)) {
        res.status(400).json({ error: 'Invalid avatar tone.' });
        return;
      }

      const created = await mutateStore((store) => {
        const story: SuccessStory = {
          id: `story-${crypto.randomUUID().slice(0, 8)}`,
          studentName,
          initials: getInitials(studentName),
          avatarTone: body.avatarTone || 'blue',
          photoUrl: photoUrl || undefined,
          featured: typeof body.featured === 'boolean' ? body.featured : false,
          courseCompleted: sanitizeString(body.courseCompleted, 140) || 'Full-Stack Web Development',
          cohort: sanitizeString(body.cohort, 60) || 'Batch 2026',
          achievement: sanitizeString(body.achievement, 240) || 'Completed capstone project and portfolio',
          currentRole: sanitizeString(body.currentRole, 120) || 'Academy Graduate',
          shortTestimonial:
            sanitizeString(body.shortTestimonial, 600) ||
            'Practical mentorship helped me launch my digital career.',
          fullStory:
            sanitizeString(body.fullStory, 3000) ||
            sanitizeString(body.shortTestimonial, 600) ||
            'Completed structured hands-on modules at PMS Academy.',
          beforeAfter: {
            before:
              sanitizeString(body.beforeAfter?.before, 400) ||
              'Aspiring learner building foundational skills',
            outcome:
              sanitizeString(body.beforeAfter?.outcome, 400) ||
              sanitizeString(body.achievement, 240) ||
              'Graduated with completed portfolio projects',
          },
          published: typeof body.published === 'boolean' ? body.published : true,
        };
        store.stories.unshift(story);
        return story;
      });
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  const handleUpdateStory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const body = req.body as Partial<SuccessStory>;
      if (typeof body.photoUrl === 'string' && !isSafeMediaUrl(body.photoUrl)) {
        res.status(400).json({ error: 'Invalid student photo URL.' });
        return;
      }
      if (body.avatarTone !== undefined && !isOneOf(body.avatarTone, AVATAR_TONES)) {
        res.status(400).json({ error: 'Invalid avatar tone.' });
        return;
      }
      const updated = await mutateStore((store) => {
        const idx = store.stories.findIndex((s) => s.id === id);
        if (idx === -1) return null;
        const current = store.stories[idx];
        const nextName =
          typeof body.studentName === 'string' && body.studentName.trim()
            ? sanitizeString(body.studentName, 120)
            : current.studentName;
        store.stories[idx] = {
          ...current,
          studentName: nextName,
          initials: getInitials(nextName),
          ...(body.avatarTone ? { avatarTone: body.avatarTone } : {}),
          ...(typeof body.photoUrl === 'string' ? { photoUrl: sanitizeString(body.photoUrl, 400) || undefined } : {}),
          ...(typeof body.featured === 'boolean' ? { featured: body.featured } : {}),
          ...(typeof body.courseCompleted === 'string' ? { courseCompleted: sanitizeString(body.courseCompleted, 140) } : {}),
          ...(typeof body.cohort === 'string' ? { cohort: sanitizeString(body.cohort, 60) } : {}),
          ...(typeof body.currentRole === 'string' ? { currentRole: sanitizeString(body.currentRole, 120) } : {}),
          ...(typeof body.achievement === 'string' ? { achievement: sanitizeString(body.achievement, 240) } : {}),
          ...(typeof body.shortTestimonial === 'string' ? { shortTestimonial: sanitizeString(body.shortTestimonial, 600) } : {}),
          ...(typeof body.fullStory === 'string' ? { fullStory: sanitizeString(body.fullStory, 3000) } : {}),
          ...(body.beforeAfter && isPlainObject(body.beforeAfter)
            ? {
                beforeAfter: {
                  before: sanitizeString(body.beforeAfter.before, 400) || current.beforeAfter.before,
                  outcome: sanitizeString(body.beforeAfter.outcome, 400) || current.beforeAfter.outcome,
                },
              }
            : {}),
          ...(typeof body.published === 'boolean' ? { published: body.published } : {}),
        };
        return store.stories[idx];
      });
      if (!updated) {
        res.status(404).json({ error: 'Success story not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  };

  app.patch('/api/admin/stories/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateStory);
  app.put('/api/admin/stories/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateStory);

  app.delete('/api/admin/stories/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const removed = await deleteRecordFromStore('success_stories', id);
      if (!removed) {
        res.status(404).json({ error: 'Success story not found.' });
        return;
      }
      res.json({ ok: true, id });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // STUDENT PROJECTS CRUD (ADMIN)
  // =========================================================================
  app.get('/api/admin/projects', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.projects);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/projects/:id', requireAdmin, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const store = await readStore();
      const project = store.projects.find((p) => p.id === id);
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json(project);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/projects', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Partial<StudentProject>;
      const title = sanitizeString(body.title, 160);
      if (!title) {
        res.status(400).json({ error: 'Project title is required.' });
        return;
      }
      const liveUrl = sanitizeString(body.liveUrl, 400);
      const githubUrl = sanitizeString(body.githubUrl, 400);
      const screenshotUrl = sanitizeString(body.screenshotUrl, 400);

      if (!isValidOptionalHttpUrl(liveUrl) || !isValidOptionalHttpUrl(githubUrl) || !isSafeMediaUrl(screenshotUrl)) {
        res.status(400).json({ error: 'Please provide valid http/https links and uploaded image URLs.' });
        return;
      }
      if (body.category !== undefined && !isOneOf(body.category, PROJECT_CATEGORIES)) {
        res.status(400).json({ error: 'Invalid project category.' });
        return;
      }
      if (body.visualScheme !== undefined && !isOneOf(body.visualScheme, PROJECT_VISUAL_SCHEMES)) {
        res.status(400).json({ error: 'Invalid project visual scheme.' });
        return;
      }

      const created = await mutateStore((store) => {
        const project: StudentProject = {
          id: `proj-${crypto.randomUUID().slice(0, 8)}`,
          title,
          studentAuthor: sanitizeString(body.studentAuthor, 120) || 'PMS Student',
          category: body.category || 'Web Development',
          description: sanitizeString(body.description, 1000) || 'Responsive student portfolio website project.',
          technologies:
            Array.isArray(body.technologies) && body.technologies.length > 0
              ? body.technologies.map((t) => sanitizeString(t, 50)).filter(Boolean).slice(0, 12)
              : ['React', 'Tailwind CSS'],
          liveUrl: liveUrl || 'https://example.com/demo',
          githubUrl: githubUrl || undefined,
          screenshotUrl: screenshotUrl || undefined,
          visualScheme: body.visualScheme || 'saas',
          highlights:
            Array.isArray(body.highlights) && body.highlights.length > 0
              ? body.highlights.map((h) => sanitizeString(h, 200)).filter(Boolean).slice(0, 8)
              : ['Responsive desktop & mobile layout', 'Clean UI components'],
          featured: typeof body.featured === 'boolean' ? body.featured : false,
          published: typeof body.published === 'boolean' ? body.published : true,
        };
        store.projects.unshift(project);
        return project;
      });

      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  const handleUpdateProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const body = req.body as Partial<StudentProject>;
      if (typeof body.liveUrl === 'string' && !isValidOptionalHttpUrl(body.liveUrl)) {
        res.status(400).json({ error: 'Invalid live website URL.' });
        return;
      }
      if (typeof body.githubUrl === 'string' && !isValidOptionalHttpUrl(body.githubUrl)) {
        res.status(400).json({ error: 'Invalid GitHub URL.' });
        return;
      }
      if (typeof body.screenshotUrl === 'string' && !isSafeMediaUrl(body.screenshotUrl)) {
        res.status(400).json({ error: 'Invalid screenshot URL.' });
        return;
      }
      if (body.category !== undefined && !isOneOf(body.category, PROJECT_CATEGORIES)) {
        res.status(400).json({ error: 'Invalid project category.' });
        return;
      }
      if (body.visualScheme !== undefined && !isOneOf(body.visualScheme, PROJECT_VISUAL_SCHEMES)) {
        res.status(400).json({ error: 'Invalid project visual scheme.' });
        return;
      }

      const updated = await mutateStore((store) => {
        const idx = store.projects.findIndex((p) => p.id === id);
        if (idx === -1) return null;
        const current = store.projects[idx];
        store.projects[idx] = {
          ...current,
          ...(typeof body.title === 'string' && body.title.trim() ? { title: sanitizeString(body.title, 160) } : {}),
          ...(typeof body.studentAuthor === 'string' ? { studentAuthor: sanitizeString(body.studentAuthor, 120) } : {}),
          ...(body.category ? { category: body.category } : {}),
          ...(typeof body.description === 'string' ? { description: sanitizeString(body.description, 1000) } : {}),
          ...(Array.isArray(body.technologies) ? { technologies: body.technologies.map((t) => sanitizeString(t, 50)).filter(Boolean).slice(0, 12) } : {}),
          ...(typeof body.liveUrl === 'string' ? { liveUrl: sanitizeString(body.liveUrl, 400) } : {}),
          ...(typeof body.githubUrl === 'string' ? { githubUrl: sanitizeString(body.githubUrl, 400) || undefined } : {}),
          ...(typeof body.screenshotUrl === 'string' ? { screenshotUrl: sanitizeString(body.screenshotUrl, 400) || undefined } : {}),
          ...(body.visualScheme ? { visualScheme: body.visualScheme } : {}),
          ...(Array.isArray(body.highlights) ? { highlights: body.highlights.map((h) => sanitizeString(h, 200)).filter(Boolean).slice(0, 8) } : {}),
          ...(typeof body.featured === 'boolean' ? { featured: body.featured } : {}),
          ...(typeof body.published === 'boolean' ? { published: body.published } : {}),
        };
        return store.projects[idx];
      });
      if (!updated) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  };

  app.patch('/api/admin/projects/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateProject);
  app.put('/api/admin/projects/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateProject);

  app.delete('/api/admin/projects/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const removed = await deleteRecordFromStore('student_projects', id);
      if (!removed) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ ok: true, id });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // REVIEWS MODERATION & FULL EDITING (ADMIN)
  // =========================================================================
  app.get('/api/admin/reviews', requireAdmin, async (req, res, next) => {
    try {
      const store = await readStore();
      const status = sanitizeString(req.query.status, 20);
      if (status && status !== 'all' && isOneOf(status, REVIEW_STATUSES)) {
        res.json(store.reviews.filter((r) => r.status === status));
        return;
      }
      res.json(store.reviews);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/reviews', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Partial<StudentReview>;
      const studentName = sanitizeString(body.studentName, 120);
      const reviewText = sanitizeString(body.reviewText, 1200);
      const rating = body.rating !== undefined ? Number(body.rating) : 5;

      if (!studentName || !reviewText || !Number.isInteger(rating) || rating < 1 || rating > 5) {
        res.status(400).json({ error: 'Student name, review text, and integer rating (1–5) are required.' });
        return;
      }
      if (body.status !== undefined && !isOneOf(body.status, REVIEW_STATUSES)) {
        res.status(400).json({ error: 'Invalid review moderation status.' });
        return;
      }

      const status: ReviewModerationStatus = body.status || 'approved';
      const published = typeof body.published === 'boolean' ? body.published : status === 'approved';
      const formattedDate =
        sanitizeString(body.reviewDate, 60) ||
        new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

      const created = await mutateStore((store) => {
        const record: StudentReview = {
          id: `rev-${crypto.randomUUID().slice(0, 8)}`,
          studentName,
          initials: getInitials(studentName),
          courseName: sanitizeString(body.courseName, 140) || undefined,
          rating,
          reviewText,
          reviewDate: formattedDate,
          status,
          featured: typeof body.featured === 'boolean' ? body.featured : false,
          published,
        };
        store.reviews.unshift(record);
        return record;
      });
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  const handleUpdateReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const body = req.body as Partial<StudentReview>;
      if (body.status !== undefined && !isOneOf(body.status, REVIEW_STATUSES)) {
        res.status(400).json({ error: 'Invalid review moderation status.' });
        return;
      }
      if (body.rating !== undefined && (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5)) {
        res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
        return;
      }

      const updated = await mutateStore((store) => {
        const idx = store.reviews.findIndex((r) => r.id === id);
        if (idx === -1) return null;
        const current = store.reviews[idx];
        let nextStatus: ReviewModerationStatus = current.status;
        let nextPublished = current.published;

        if (body.status && typeof body.published === 'boolean') {
          nextStatus = body.status;
          nextPublished = body.published;
        } else if (body.status) {
          nextStatus = body.status;
          nextPublished = body.status === 'approved';
        } else if (typeof body.published === 'boolean') {
          nextPublished = body.published;
          if (body.published && current.status !== 'approved') {
            nextStatus = 'approved';
          }
        }

        const nextName =
          typeof body.studentName === 'string' && body.studentName.trim()
            ? sanitizeString(body.studentName, 120)
            : current.studentName;

        store.reviews[idx] = {
          ...current,
          studentName: nextName,
          initials: getInitials(nextName),
          ...(typeof body.courseName === 'string' ? { courseName: sanitizeString(body.courseName, 140) || undefined } : {}),
          ...(typeof body.rating === 'number' ? { rating: body.rating } : {}),
          ...(typeof body.reviewText === 'string' && body.reviewText.trim()
            ? { reviewText: sanitizeString(body.reviewText, 1200) }
            : {}),
          ...(typeof body.reviewDate === 'string' && body.reviewDate.trim()
            ? { reviewDate: sanitizeString(body.reviewDate, 60) }
            : {}),
          ...(typeof body.featured === 'boolean' ? { featured: body.featured } : {}),
          status: nextStatus,
          published: nextPublished,
        };
        return store.reviews[idx];
      });

      if (!updated) {
        res.status(404).json({ error: 'Review not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  };

  app.patch('/api/admin/reviews/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateReview);
  app.put('/api/admin/reviews/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateReview);

  app.post('/api/admin/reviews/:id/approve', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const updated = await mutateStore((store) => {
        const idx = store.reviews.findIndex((r) => r.id === id);
        if (idx === -1) return null;
        store.reviews[idx] = {
          ...store.reviews[idx],
          status: 'approved',
          published: true,
        };
        return store.reviews[idx];
      });
      if (!updated) {
        res.status(404).json({ error: 'Review not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/reviews/:id/reject', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const updated = await mutateStore((store) => {
        const idx = store.reviews.findIndex((r) => r.id === id);
        if (idx === -1) return null;
        store.reviews[idx] = {
          ...store.reviews[idx],
          status: 'rejected',
          published: false,
        };
        return store.reviews[idx];
      });
      if (!updated) {
        res.status(404).json({ error: 'Review not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const removed = await deleteRecordFromStore('student_reviews', id);
      if (!removed) {
        res.status(404).json({ error: 'Review not found.' });
        return;
      }
      res.json({ ok: true, id });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // GALLERY MANAGEMENT (ADMIN)
  // =========================================================================
  app.get('/api/admin/gallery', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.gallery);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/gallery/:id', requireAdmin, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const store = await readStore();
      const item = store.gallery.find((g) => g.id === id);
      if (!item) {
        res.status(404).json({ error: 'Gallery item not found.' });
        return;
      }
      res.json(item);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/gallery', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Partial<GalleryItem>;
      const title = sanitizeString(body.title, 160);
      const imageUrl = sanitizeString(body.imageUrl, 400);
      if (!title || !imageUrl || !isSafeMediaUrl(imageUrl)) {
        res.status(400).json({ error: 'Valid gallery title and image are required.' });
        return;
      }
      if (body.category !== undefined && !isOneOf(body.category, GALLERY_CATEGORIES)) {
        res.status(400).json({ error: 'Invalid gallery category.' });
        return;
      }

      const created = await mutateStore((store) => {
        const item: GalleryItem = {
          id: `gal-${crypto.randomUUID().slice(0, 8)}`,
          title,
          category: body.category || 'Campus',
          caption: sanitizeString(body.caption, 400),
          imageUrl,
          createdAt: new Date().toISOString().split('T')[0],
          published: typeof body.published === 'boolean' ? body.published : true,
        };
        store.gallery.unshift(item);
        return item;
      });

      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  const handleUpdateGallery = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const body = req.body as Partial<GalleryItem>;
      if (typeof body.imageUrl === 'string' && !isSafeMediaUrl(body.imageUrl)) {
        res.status(400).json({ error: 'Invalid gallery image URL.' });
        return;
      }
      if (body.category !== undefined && !isOneOf(body.category, GALLERY_CATEGORIES)) {
        res.status(400).json({ error: 'Invalid gallery category.' });
        return;
      }

      const updated = await mutateStore((store) => {
        const idx = store.gallery.findIndex((g) => g.id === id);
        if (idx === -1) return null;
        store.gallery[idx] = {
          ...store.gallery[idx],
          ...(typeof body.title === 'string' && body.title.trim() ? { title: sanitizeString(body.title, 160) } : {}),
          ...(body.category ? { category: body.category } : {}),
          ...(typeof body.caption === 'string' ? { caption: sanitizeString(body.caption, 400) } : {}),
          ...(typeof body.imageUrl === 'string' && body.imageUrl.trim() ? { imageUrl: sanitizeString(body.imageUrl, 400) } : {}),
          ...(typeof body.published === 'boolean' ? { published: body.published } : {}),
        };
        return store.gallery[idx];
      });
      if (!updated) {
        res.status(404).json({ error: 'Gallery item not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  };

  app.patch('/api/admin/gallery/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateGallery);
  app.put('/api/admin/gallery/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateGallery);

  app.delete('/api/admin/gallery/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const removed = await deleteRecordFromStore('gallery_items', id);
      if (!removed) {
        res.status(404).json({ error: 'Gallery item not found.' });
        return;
      }
      res.json({ ok: true, id });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // CONTACT INQUIRIES (ADMIN)
  // =========================================================================
  app.get('/api/admin/inquiries', requireAdmin, async (req, res, next) => {
    try {
      const store = await readStore();
      const status = sanitizeString(req.query.status, 20);
      if (status === 'New' || status === 'Reviewed') {
        res.json(store.contactInquiries.filter((i) => i.status === status));
        return;
      }
      res.json(store.contactInquiries);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/inquiries/:id', requireAdmin, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const store = await readStore();
      const inquiry = store.contactInquiries.find((i) => i.id === id);
      if (!inquiry) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      res.json(inquiry);
    } catch (err) {
      next(err);
    }
  });

  const handleUpdateInquiry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const body = req.body as { status?: 'New' | 'Reviewed'; adminReply?: string };
      if (body.status !== undefined && body.status !== 'New' && body.status !== 'Reviewed') {
        res.status(400).json({ error: 'Invalid inquiry status.' });
        return;
      }
      const status = body.status === 'Reviewed' ? 'Reviewed' : body.status === 'New' ? 'New' : undefined;
      const updated = await mutateStore((store) => {
        const idx = store.contactInquiries.findIndex((i) => i.id === id);
        if (idx === -1) return null;
        const current = store.contactInquiries[idx];
        const hasReply = typeof body.adminReply === 'string';
        const cleanReply = hasReply ? sanitizeString(body.adminReply, 2000) : current.adminReply;
        store.contactInquiries[idx] = {
          ...current,
          ...(status ? { status } : {}),
          ...(hasReply ? { adminReply: cleanReply || undefined } : {}),
          ...(hasReply && cleanReply ? { repliedAt: new Date().toISOString().split('T')[0], status: status || 'Reviewed' } : {}),
        };
        return store.contactInquiries[idx];
      });
      if (!updated) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  };

  app.patch('/api/admin/inquiries/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateInquiry);
  app.put('/api/admin/inquiries/:id', requireAdmin, requireCsrf, requireJsonObjectBody, handleUpdateInquiry);

  app.delete('/api/admin/inquiries/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const removed = await deleteRecordFromStore('contact_inquiries', id);
      if (!removed) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      res.json({ ok: true, id });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // HOMEPAGE CONTENT MANAGEMENT (ADMIN)
  // =========================================================================
  app.get('/api/admin/homepage', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.homepageContent);
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/admin/homepage', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Partial<HomepageContent>;
      if (typeof body.heroImageUrl === 'string' && !isSafeMediaUrl(body.heroImageUrl)) {
        res.status(400).json({ error: 'Invalid hero image URL.' });
        return;
      }
      if (body.promoBanner && isPlainObject(body.promoBanner) && typeof body.promoBanner.ctaLink === 'string' && !isSafeNavigationHref(body.promoBanner.ctaLink)) {
        res.status(400).json({ error: 'Invalid promo banner CTA link.' });
        return;
      }

      if (Array.isArray(body.sections)) {
        for (const sec of body.sections) {
          if (!isPlainObject(sec)) {
            res.status(400).json({ error: 'Invalid section item.' });
            return;
          }
          if (typeof sec.imageUrl === 'string' && !isSafeMediaUrl(sec.imageUrl)) {
            res.status(400).json({ error: 'Invalid section image URL.' });
            return;
          }
          if (typeof sec.ctaLink === 'string' && !isSafeNavigationHref(sec.ctaLink)) {
            res.status(400).json({ error: 'Invalid section CTA link.' });
            return;
          }
        }
      }

      const updated = await mutateStore((store) => {
        const cleanSections: HomepageSectionConfig[] | undefined = Array.isArray(body.sections)
          ? body.sections
              .slice(0, 20)
              .map((sec) => ({
                id: sanitizeString(sec.id, 60) || `sec-${crypto.randomUUID().slice(0, 8)}`,
                key: isOneOf(sec.key, HOMEPAGE_SECTION_KEYS) ? sec.key : 'custom',
                label: sanitizeString(sec.label, 100) || 'Custom Section',
                visible: typeof sec.visible === 'boolean' ? sec.visible : true,
                ...(typeof sec.eyebrow === 'string' ? { eyebrow: sanitizeString(sec.eyebrow, 80) } : {}),
                ...(typeof sec.title === 'string' ? { title: sanitizeString(sec.title, 160) } : {}),
                ...(typeof sec.body === 'string' ? { body: sanitizeString(sec.body, 1500) } : {}),
                ...(typeof sec.ctaLabel === 'string' ? { ctaLabel: sanitizeString(sec.ctaLabel, 60) } : {}),
                ...(typeof sec.ctaLink === 'string' ? { ctaLink: sanitizeString(sec.ctaLink, 300) } : {}),
                ...(typeof sec.imageUrl === 'string' ? { imageUrl: sanitizeString(sec.imageUrl, 400) || undefined } : {}),
                tone: sec.tone === 'soft' || sec.tone === 'navy' ? sec.tone : 'white',
              }))
          : undefined;

        const nextHome: HomepageContent = {
          ...store.homepageContent,
          ...(typeof body.heroBadge === 'string' ? { heroBadge: sanitizeString(body.heroBadge, 160) } : {}),
          ...(typeof body.heroTitle === 'string' && body.heroTitle.trim() ? { heroTitle: sanitizeString(body.heroTitle, 160) } : {}),
          ...(typeof body.heroSubtitle === 'string' ? { heroSubtitle: sanitizeString(body.heroSubtitle, 500) } : {}),
          ...(typeof body.heroImageUrl === 'string' ? { heroImageUrl: sanitizeString(body.heroImageUrl, 400) || undefined } : {}),
          ...(typeof body.primaryCtaLabel === 'string' ? { primaryCtaLabel: sanitizeString(body.primaryCtaLabel, 60) } : {}),
          ...(typeof body.secondaryCtaLabel === 'string' ? { secondaryCtaLabel: sanitizeString(body.secondaryCtaLabel, 60) } : {}),
          ...(body.promoBanner && isPlainObject(body.promoBanner)
            ? {
                promoBanner: {
                  enabled: Boolean(body.promoBanner.enabled),
                  eyebrow: sanitizeString(body.promoBanner.eyebrow, 80),
                  text: sanitizeString(body.promoBanner.text, 300),
                  ctaLabel: sanitizeString(body.promoBanner.ctaLabel, 60),
                  ctaLink: sanitizeString(body.promoBanner.ctaLink, 300) || '/admission',
                },
              }
            : {}),
          ...(typeof body.coursesEyebrow === 'string' ? { coursesEyebrow: sanitizeString(body.coursesEyebrow, 80) } : {}),
          ...(typeof body.coursesTitle === 'string' ? { coursesTitle: sanitizeString(body.coursesTitle, 140) } : {}),
          ...(typeof body.coursesSubtitle === 'string' ? { coursesSubtitle: sanitizeString(body.coursesSubtitle, 400) } : {}),
          ...(typeof body.storiesEyebrow === 'string' ? { storiesEyebrow: sanitizeString(body.storiesEyebrow, 80) } : {}),
          ...(typeof body.storiesTitle === 'string' ? { storiesTitle: sanitizeString(body.storiesTitle, 140) } : {}),
          ...(typeof body.storiesSubtitle === 'string' ? { storiesSubtitle: sanitizeString(body.storiesSubtitle, 400) } : {}),
          ...(typeof body.projectsEyebrow === 'string' ? { projectsEyebrow: sanitizeString(body.projectsEyebrow, 80) } : {}),
          ...(typeof body.projectsTitle === 'string' ? { projectsTitle: sanitizeString(body.projectsTitle, 140) } : {}),
          ...(typeof body.projectsSubtitle === 'string' ? { projectsSubtitle: sanitizeString(body.projectsSubtitle, 400) } : {}),
          ...(typeof body.reviewsEyebrow === 'string' ? { reviewsEyebrow: sanitizeString(body.reviewsEyebrow, 80) } : {}),
          ...(typeof body.reviewsTitle === 'string' ? { reviewsTitle: sanitizeString(body.reviewsTitle, 140) } : {}),
          ...(typeof body.ctaEyebrow === 'string' ? { ctaEyebrow: sanitizeString(body.ctaEyebrow, 80) } : {}),
          ...(typeof body.ctaTitle === 'string' ? { ctaTitle: sanitizeString(body.ctaTitle, 160) } : {}),
          ...(typeof body.ctaSubtitle === 'string' ? { ctaSubtitle: sanitizeString(body.ctaSubtitle, 400) } : {}),
          ...(cleanSections && cleanSections.length > 0 ? { sections: cleanSections } : {}),
        };
        store.homepageContent = nextHome;
        return nextHome;
      });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // ABOUT US MANAGEMENT (ADMIN)
  // =========================================================================
  app.get('/api/admin/about', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.aboutContent);
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/admin/about', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Partial<AboutContent>;
      if (typeof body.showcaseImageUrl === 'string' && !isSafeMediaUrl(body.showcaseImageUrl)) {
        res.status(400).json({ error: 'Invalid showcase image URL.' });
        return;
      }
      if (Array.isArray(body.teamMembers)) {
        for (const member of body.teamMembers) {
          if (member?.photoUrl && !isSafeMediaUrl(member.photoUrl)) {
            res.status(400).json({ error: 'Invalid team member photo URL.' });
            return;
          }
        }
      }

      const updated = await mutateStore((store) => {
        const cleanAchievements: AboutAchievement[] | undefined = Array.isArray(body.achievements)
          ? body.achievements
              .slice(0, 8)
              .map((a) => ({
                id: sanitizeString(a?.id, 60) || `ach-${crypto.randomUUID().slice(0, 8)}`,
                value: sanitizeString(a?.value, 40),
                label: sanitizeString(a?.label, 120),
              }))
              .filter((a) => a.value && a.label)
          : undefined;

        const cleanTeam: TeamMember[] | undefined = Array.isArray(body.teamMembers)
          ? body.teamMembers
              .slice(0, 20)
              .map((m) => ({
                id: sanitizeString(m?.id, 60) || `team-${crypto.randomUUID().slice(0, 8)}`,
                name: sanitizeString(m?.name, 120),
                role: sanitizeString(m?.role, 120),
                bio: sanitizeString(m?.bio, 500),
                photoUrl: sanitizeString(m?.photoUrl, 400) || undefined,
                published: typeof m?.published === 'boolean' ? m.published : true,
              }))
              .filter((m) => m.name)
          : undefined;

        const nextAbout: AboutContent = {
          ...store.aboutContent,
          ...(typeof body.pageTitle === 'string' && body.pageTitle.trim() ? { pageTitle: sanitizeString(body.pageTitle, 180) } : {}),
          ...(typeof body.pageDescription === 'string' ? { pageDescription: sanitizeString(body.pageDescription, 500) } : {}),
          ...(typeof body.introEyebrow === 'string' ? { introEyebrow: sanitizeString(body.introEyebrow, 80) } : {}),
          ...(typeof body.introTitle === 'string' ? { introTitle: sanitizeString(body.introTitle, 160) } : {}),
          ...(typeof body.introParagraph1 === 'string' ? { introParagraph1: sanitizeString(body.introParagraph1, 1200) } : {}),
          ...(typeof body.introParagraph2 === 'string' ? { introParagraph2: sanitizeString(body.introParagraph2, 1200) } : {}),
          ...(typeof body.showcaseImageUrl === 'string' ? { showcaseImageUrl: sanitizeString(body.showcaseImageUrl, 400) || undefined } : {}),
          ...(typeof body.stat1Value === 'string' ? { stat1Value: sanitizeString(body.stat1Value, 40) } : {}),
          ...(typeof body.stat1Label === 'string' ? { stat1Label: sanitizeString(body.stat1Label, 80) } : {}),
          ...(typeof body.stat2Value === 'string' ? { stat2Value: sanitizeString(body.stat2Value, 40) } : {}),
          ...(typeof body.stat2Label === 'string' ? { stat2Label: sanitizeString(body.stat2Label, 80) } : {}),
          ...(cleanAchievements ? { achievements: cleanAchievements } : {}),
          ...(typeof body.missionTitle === 'string' ? { missionTitle: sanitizeString(body.missionTitle, 80) } : {}),
          ...(typeof body.missionText === 'string' ? { missionText: sanitizeString(body.missionText, 800) } : {}),
          ...(typeof body.visionTitle === 'string' ? { visionTitle: sanitizeString(body.visionTitle, 80) } : {}),
          ...(typeof body.visionText === 'string' ? { visionText: sanitizeString(body.visionText, 800) } : {}),
          ...(Array.isArray(body.pillars) && body.pillars.length > 0
            ? {
                pillars: body.pillars.slice(0, 6).map((p) => ({
                  title: sanitizeString(p?.title, 120),
                  description: sanitizeString(p?.description, 500),
                })),
              }
            : {}),
          ...(cleanTeam ? { teamMembers: cleanTeam } : {}),
          ...(body.sectionVisibility && isPlainObject(body.sectionVisibility)
            ? {
                sectionVisibility: {
                  showIntro: typeof body.sectionVisibility.showIntro === 'boolean' ? body.sectionVisibility.showIntro : store.aboutContent.sectionVisibility.showIntro,
                  showAchievements: typeof body.sectionVisibility.showAchievements === 'boolean' ? body.sectionVisibility.showAchievements : store.aboutContent.sectionVisibility.showAchievements,
                  showMissionVision: typeof body.sectionVisibility.showMissionVision === 'boolean' ? body.sectionVisibility.showMissionVision : store.aboutContent.sectionVisibility.showMissionVision,
                  showPillars: typeof body.sectionVisibility.showPillars === 'boolean' ? body.sectionVisibility.showPillars : store.aboutContent.sectionVisibility.showPillars,
                  showTeam: typeof body.sectionVisibility.showTeam === 'boolean' ? body.sectionVisibility.showTeam : store.aboutContent.sectionVisibility.showTeam,
                  showGallery: typeof body.sectionVisibility.showGallery === 'boolean' ? body.sectionVisibility.showGallery : store.aboutContent.sectionVisibility.showGallery,
                },
              }
            : {}),
        };
        store.aboutContent = nextAbout;
        return nextAbout;
      });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // WEBSITE, NAVIGATION, SEO & CONTACT SETTINGS (ADMIN)
  // =========================================================================
  app.get('/api/admin/settings', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.siteSettings);
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/admin/settings', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Partial<SiteSettings>;
      if (typeof body.email === 'string' && !isValidEmail(body.email)) {
        res.status(400).json({ error: 'Please enter a valid contact email address.' });
        return;
      }

      if (typeof body.logoUrl === 'string' && !isSafeMediaUrl(body.logoUrl)) {
        res.status(400).json({ error: 'Invalid logo image URL.' });
        return;
      }
      if (typeof body.faviconUrl === 'string' && !isSafeMediaUrl(body.faviconUrl)) {
        res.status(400).json({ error: 'Invalid favicon image URL.' });
        return;
      }

      const urlFields: Array<keyof SiteSettings> = [
        'linkedinUrl',
        'tiktokUrl',
        'facebookUrl',
        'youtubeUrl',
        'instagramUrl',
        'mapEmbedUrl',
      ];
      for (const field of urlFields) {
        const val = body[field];
        if (typeof val === 'string' && !isValidOptionalHttpUrl(val)) {
          res.status(400).json({ error: `Invalid URL format for ${field}. Use https://...` });
          return;
        }
      }

      if (Array.isArray(body.navLinks)) {
        for (const item of body.navLinks) {
          if (!isSafeNavigationHref(item?.path)) {
            res.status(400).json({ error: `Invalid navigation path: ${item?.path}` });
            return;
          }
        }
      }
      if (Array.isArray(body.footerQuickLinks)) {
        for (const item of body.footerQuickLinks) {
          if (!isSafeNavigationHref(item?.path)) {
            res.status(400).json({ error: `Invalid footer link path: ${item?.path}` });
            return;
          }
        }
      }

      if (typeof body.whatsappNumber === 'string') {
        const digits = body.whatsappNumber.replace(/\D/g, '');
        if (digits.length < 9 || digits.length > 15) {
          res.status(400).json({ error: 'WhatsApp international number must be 9–15 digits (e.g., 923285490043).' });
          return;
        }
      }

      const sanitizeLinkList = (links: NavLinkConfig[]): NavLinkConfig[] =>
        links
          .slice(0, 15)
          .map((item) => ({
            id: sanitizeString(item?.id, 60) || `link-${crypto.randomUUID().slice(0, 8)}`,
            label: sanitizeString(item?.label, 60),
            path: sanitizeString(item?.path, 300) || '/',
            visible: typeof item?.visible === 'boolean' ? item.visible : true,
          }))
          .filter((item) => item.label.length > 0);

      const updated = await mutateStore((store) => {
        const nextSettings: SiteSettings = {
          ...store.siteSettings,
          ...(typeof body.academyName === 'string' && body.academyName.trim() ? { academyName: sanitizeString(body.academyName, 100) } : {}),
          ...(typeof body.tagline === 'string' ? { tagline: sanitizeString(body.tagline, 140) } : {}),
          ...(typeof body.logoUrl === 'string' ? { logoUrl: sanitizeString(body.logoUrl, 400) || '' } : {}),
          ...(typeof body.faviconUrl === 'string' ? { faviconUrl: sanitizeString(body.faviconUrl, 400) || '' } : {}),
          ...(typeof body.footerDescription === 'string' ? { footerDescription: sanitizeString(body.footerDescription, 400) } : {}),
          ...(typeof body.copyrightText === 'string' ? { copyrightText: sanitizeString(body.copyrightText, 160) } : {}),
          ...(typeof body.email === 'string' ? { email: sanitizeString(body.email, 160) } : {}),
          ...(typeof body.phoneNumber === 'string' ? { phoneNumber: sanitizeString(body.phoneNumber, 40) } : {}),
          ...(typeof body.whatsappNumber === 'string' ? { whatsappNumber: body.whatsappNumber.replace(/\D/g, '').slice(0, 15) } : {}),
          ...(typeof body.whatsappDisplay === 'string' ? { whatsappDisplay: sanitizeString(body.whatsappDisplay, 40) } : {}),
          ...(typeof body.whatsappDefaultMessage === 'string' ? { whatsappDefaultMessage: sanitizeString(body.whatsappDefaultMessage, 300) } : {}),
          ...(typeof body.address === 'string' ? { address: sanitizeString(body.address, 260) } : {}),
          ...(typeof body.officeHours === 'string' ? { officeHours: sanitizeString(body.officeHours, 120) } : {}),
          ...(typeof body.mapEmbedUrl === 'string' ? { mapEmbedUrl: sanitizeString(body.mapEmbedUrl, 500) } : {}),
          ...(typeof body.linkedinUrl === 'string' ? { linkedinUrl: sanitizeString(body.linkedinUrl, 300) } : {}),
          ...(typeof body.tiktokUrl === 'string' ? { tiktokUrl: sanitizeString(body.tiktokUrl, 300) } : {}),
          ...(typeof body.facebookUrl === 'string' ? { facebookUrl: sanitizeString(body.facebookUrl, 300) } : {}),
          ...(typeof body.youtubeUrl === 'string' ? { youtubeUrl: sanitizeString(body.youtubeUrl, 300) } : {}),
          ...(typeof body.instagramUrl === 'string' ? { instagramUrl: sanitizeString(body.instagramUrl, 300) } : {}),
          ...(typeof body.allowReviewSubmissions === 'boolean' ? { allowReviewSubmissions: body.allowReviewSubmissions } : {}),
          ...(typeof body.allowContactSubmissions === 'boolean' ? { allowContactSubmissions: body.allowContactSubmissions } : {}),
          ...(typeof body.contactPageTitle === 'string' ? { contactPageTitle: sanitizeString(body.contactPageTitle, 160) } : {}),
          ...(typeof body.contactPageDescription === 'string' ? { contactPageDescription: sanitizeString(body.contactPageDescription, 400) } : {}),
          ...(typeof body.contactFormTitle === 'string' ? { contactFormTitle: sanitizeString(body.contactFormTitle, 120) } : {}),
          ...(typeof body.contactFormSubtitle === 'string' ? { contactFormSubtitle: sanitizeString(body.contactFormSubtitle, 400) } : {}),
          ...(typeof body.seoTitle === 'string' ? { seoTitle: sanitizeString(body.seoTitle, 160) } : {}),
          ...(typeof body.seoDescription === 'string' ? { seoDescription: sanitizeString(body.seoDescription, 400) } : {}),
          ...(typeof body.seoKeywords === 'string' ? { seoKeywords: sanitizeString(body.seoKeywords, 300) } : {}),
          ...(body.defaultTheme === 'dark' || body.defaultTheme === 'light' ? { defaultTheme: body.defaultTheme } : {}),
          ...(typeof body.showHeaderApplyButton === 'boolean' ? { showHeaderApplyButton: body.showHeaderApplyButton } : {}),
          ...(typeof body.showFooter === 'boolean' ? { showFooter: body.showFooter } : {}),
          ...(Array.isArray(body.courseCategories)
            ? {
                courseCategories: body.courseCategories
                  .map((c) => sanitizeString(c, 80))
                  .filter(Boolean)
                  .slice(0, 20),
              }
            : {}),
          ...(Array.isArray(body.navLinks) && body.navLinks.length > 0
            ? { navLinks: sanitizeLinkList(body.navLinks) }
            : {}),
          ...(Array.isArray(body.footerQuickLinks) && body.footerQuickLinks.length > 0
            ? { footerQuickLinks: sanitizeLinkList(body.footerQuickLinks) }
            : {}),
          ...(typeof body.admissionsOpen === 'boolean'
            ? {
                admissionsOpen: body.admissionsOpen,
                controls: {
                  ...store.siteSettings.controls,
                  showAdmissionForm: body.admissionsOpen,
                },
              }
            : {}),
        };
        store.siteSettings = nextSettings;
        return nextSettings;
      });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // WEBSITE CONTROLS (12 FUNCTIONAL ON/OFF FEATURE SWITCHES)
  // =========================================================================
  app.get('/api/admin/controls', requireAdmin, async (_req, res, next) => {
    try {
      const store = await readStore();
      res.json(store.siteSettings.controls);
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/admin/controls', requireAdmin, requireCsrf, requireJsonObjectBody, async (req, res, next) => {
    try {
      const body = req.body as Record<string, unknown>;
      const patch: Partial<WebsiteControls> = {};
      for (const key of WEBSITE_CONTROL_KEYS) {
        if (key in body) {
          if (typeof body[key] !== 'boolean') {
            res.status(400).json({ error: `Control "${key}" must be a boolean.` });
            return;
          }
          patch[key] = body[key] as boolean;
        }
      }

      const updatedControls = await mutateStore((store) => {
        const nextControls: WebsiteControls = {
          ...store.siteSettings.controls,
          ...patch,
        };
        store.siteSettings = {
          ...store.siteSettings,
          admissionsOpen: nextControls.showAdmissionForm,
          controls: nextControls,
        };
        return nextControls;
      });

      res.json(updatedControls);
    } catch (err) {
      next(err);
    }
  });

  // Never fall through to SPA HTML for missing /api routes
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (options.serveStatic) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else if (options.mountVite) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const httpErr = err as { status?: number; statusCode?: number; type?: string };
    if (!res.headersSent) {
      if (httpErr?.type === 'entity.parse.failed' || (err instanceof SyntaxError && httpErr?.status === 400)) {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
      if (httpErr?.type === 'entity.too.large' || httpErr?.status === 413) {
        res.status(413).json({ error: 'Request payload is too large.' });
        return;
      }
      if (typeof httpErr?.status === 'number' && httpErr.status >= 400 && httpErr.status < 500) {
        res.status(httpErr.status).json({ error: 'Request could not be processed.' });
        return;
      }
      console.error('Server error:', err);
      res.status(500).json({ error: 'An unexpected server error occurred.' });
    }
  });

  return app;
}
