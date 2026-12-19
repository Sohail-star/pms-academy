import crypto from 'node:crypto';
import net from 'node:net';
import type { Request, Response } from 'express';
import { checkRateLimitInPg, isPostgresConfigured, resetRateLimitInPg } from './postgres.ts';
import { scheduleExpiredRateLimitCleanup } from './store.ts';

export const SESSION_COOKIE_NAME = 'pms_super_admin_session';
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
export const HSTS_HEADER_VALUE = 'max-age=31536000; includeSubDomains';
export const PERMISSIONS_POLICY_VALUE = 'camera=(), microphone=(), geolocation=(), payment=(), usb=()';

export interface CspOptions {
  isDevVite?: boolean;
  allowPreviewFraming?: boolean;
}

export function buildContentSecurityPolicy(options: CspOptions = {}): string {
  const scriptSrc = options.isDevVite ? "'self' 'unsafe-inline'" : "'self'";
  const connectSrc = options.isDevVite ? "'self' ws: wss:" : "'self'";

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://*.blob.vercel-storage.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    `connect-src ${connectSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-src 'none'",
  ];

  if (!options.allowPreviewFraming) {
    directives.push("frame-ancestors 'none'");
  }

  return directives.join('; ');
}

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      KEY_LENGTH,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      (err, key) => {
        if (err) reject(err);
        else resolve(key);
      }
    );
  });
  return `scrypt:${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, hexKey] = parts;
  if (!salt || !hexKey) return false;

  const expected = Buffer.from(hexKey, 'hex');
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      expected.length,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      (err, key) => {
        if (err) reject(err);
        else resolve(key);
      }
    );
  });

  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createSessionToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return { rawToken, tokenHash: hashSessionToken(rawToken) };
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function getCookieValues(cookieHeader: string | undefined, name: string): string[] {
  const values: string[] = [];
  if (!cookieHeader) return values;

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key !== name) continue;
    const rawValue = part.slice(eqIndex + 1).trim();
    let decoded = rawValue;
    try {
      decoded = decodeURIComponent(rawValue);
    } catch {
      decoded = rawValue;
    }
    if (decoded) {
      values.push(decoded);
    }
  }
  return values;
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
}

function isRequestHttps(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.get('x-forwarded-proto');
  if (proto && proto.split(',')[0].trim().toLowerCase() === 'https') {
    return true;
  }
  const origin = req.get('origin');
  if (origin && origin.toLowerCase().startsWith('https://')) {
    return true;
  }
  const referer = req.get('referer');
  if (referer && referer.toLowerCase().startsWith('https://')) {
    return true;
  }
  return false;
}

export function shouldSendHstsHeader(req: Request): boolean {
  if (Boolean(process.env.VERCEL?.trim())) return true;
  if (req.secure) return true;
  const isTrustedProxyRuntime =
    Boolean(process.env.K_SERVICE?.trim()) || isTruthyFlag(process.env.TRUST_PROXY);
  if (
    isTrustedProxyRuntime &&
    req.get('x-forwarded-proto')?.split(',')[0].trim().toLowerCase() === 'https'
  ) {
    return true;
  }
  return false;
}

export function setSessionCookie(req: Request, res: Response, rawToken: string, maxAgeMs: number): void {
  const maxAgeSeconds = Math.floor(maxAgeMs / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isRequestHttps(req)) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const base = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isRequestHttps(req)) {
    res.setHeader('Set-Cookie', [
      [...base, 'SameSite=None', 'Secure', 'Partitioned'].join('; '),
      [...base, 'SameSite=Lax', 'Secure'].join('; '),
    ]);
  } else {
    res.setHeader('Set-Cookie', [...base, 'SameSite=Lax'].join('; '));
  }
}

// Sliding-window rate limiter backed by PostgreSQL (production) or SQLite (local/staging)
const AUTH_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const AUTH_MAX_ATTEMPTS = 10;

async function loadSqliteRateLimitHelpers() {
  const dbMod = await import('./db.ts');
  const db = await dbMod.getDatabase();
  return {
    check: (key: string, windowMs: number, maxAttempts: number) =>
      dbMod.checkRateLimitInDb(db, key, windowMs, maxAttempts),
    reset: (key: string) => dbMod.resetRateLimitInDb(db, key),
  };
}

const PRIVATE_OR_LOOPBACK_BLOCKLIST = new net.BlockList();
PRIVATE_OR_LOOPBACK_BLOCKLIST.addSubnet('127.0.0.0', 8, 'ipv4');
PRIVATE_OR_LOOPBACK_BLOCKLIST.addSubnet('10.0.0.0', 8, 'ipv4');
PRIVATE_OR_LOOPBACK_BLOCKLIST.addSubnet('172.16.0.0', 12, 'ipv4');
PRIVATE_OR_LOOPBACK_BLOCKLIST.addSubnet('192.168.0.0', 16, 'ipv4');
PRIVATE_OR_LOOPBACK_BLOCKLIST.addSubnet('169.254.0.0', 16, 'ipv4');
PRIVATE_OR_LOOPBACK_BLOCKLIST.addSubnet('100.64.0.0', 10, 'ipv4');
PRIVATE_OR_LOOPBACK_BLOCKLIST.addAddress('::1', 'ipv6');
PRIVATE_OR_LOOPBACK_BLOCKLIST.addSubnet('fc00::', 7, 'ipv6');
PRIVATE_OR_LOOPBACK_BLOCKLIST.addSubnet('fe80::', 10, 'ipv6');

function normalizeIp(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let candidate = raw.trim();
  if (!candidate || candidate.length > 64) return null;

  const bracketMatch = candidate.match(/^\[([^\]]+)\](?::\d+)?$/);
  if (bracketMatch) {
    candidate = bracketMatch[1];
  } else if (net.isIP(candidate) === 0 && /^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    candidate = candidate.slice(0, candidate.lastIndexOf(':'));
  }

  const zoneIdx = candidate.indexOf('%');
  if (zoneIdx > 0) {
    candidate = candidate.slice(0, zoneIdx);
  }

  if (candidate.toLowerCase().startsWith('::ffff:')) {
    const v4 = candidate.slice(7);
    if (net.isIP(v4) === 4) {
      candidate = v4;
    }
  }

  const family = net.isIP(candidate);
  if (family === 0) return null;
  return family === 6 ? candidate.toLowerCase() : candidate;
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 0) return false;
  return PRIVATE_OR_LOOPBACK_BLOCKLIST.check(ip, family === 6 ? 'ipv6' : 'ipv4');
}

function extractRightmostValidIp(
  headerValue: string | string[] | undefined,
  preferNonPrivate = false
): string | null {
  if (!headerValue) return null;
  const rawList = Array.isArray(headerValue) ? headerValue.join(',') : headerValue;
  const parts = rawList.split(',');
  let rightmostValid: string | null = null;

  for (let i = parts.length - 1; i >= 0; i--) {
    const normalized = normalizeIp(parts[i]);
    if (!normalized) continue;
    if (!rightmostValid) {
      rightmostValid = normalized;
    }
    if (!preferNonPrivate || !isPrivateOrLoopbackIp(normalized)) {
      return normalized;
    }
  }

  return rightmostValid;
}

function isTruthyFlag(val: string | undefined): boolean {
  return /^(1|true|yes)$/i.test((val || '').trim());
}

export function getClientIp(req: Request): string {
  const socketIp = normalizeIp(req.socket?.remoteAddress);

  // On Vercel, Edge Network terminates TLS and overwrites x-vercel-forwarded-for & x-real-ip.
  // Never read leftmost x-forwarded-for entries because clients can prepend spoofed headers.
  if (Boolean(process.env.VERCEL?.trim())) {
    return (
      extractRightmostValidIp(req.get('x-vercel-forwarded-for')) ||
      normalizeIp(req.get('x-real-ip')) ||
      extractRightmostValidIp(req.get('x-forwarded-for'), true) ||
      socketIp ||
      'unknown'
    );
  }

  // Behind a configured reverse proxy (e.g. Cloud Run or TRUST_PROXY=true), only accept
  // proxy-appended rightmost headers when the TCP peer itself is a local/private proxy hop.
  const hasTrustedProxyEnv = Boolean(process.env.K_SERVICE?.trim()) || isTruthyFlag(process.env.TRUST_PROXY);
  if (hasTrustedProxyEnv && socketIp && isPrivateOrLoopbackIp(socketIp)) {
    return (
      extractRightmostValidIp(req.get('x-forwarded-for'), true) ||
      normalizeIp(req.get('x-real-ip')) ||
      socketIp
    );
  }

  // Direct / local development connections ignore all client-supplied forwarding headers.
  return socketIp || 'unknown';
}

export async function checkAuthRateLimit(
  ip: string
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const key = `auth:${ip}`;
  let result: { allowed: boolean; retryAfterSec: number };
  if (isPostgresConfigured()) {
    result = await checkRateLimitInPg(key, AUTH_WINDOW_MS, AUTH_MAX_ATTEMPTS);
  } else {
    const sqlite = await loadSqliteRateLimitHelpers();
    result = sqlite.check(key, AUTH_WINDOW_MS, AUTH_MAX_ATTEMPTS);
  }
  scheduleExpiredRateLimitCleanup();
  return result;
}

export async function resetAuthRateLimit(ip: string): Promise<void> {
  const key = `auth:${ip}`;
  if (isPostgresConfigured()) {
    await resetRateLimitInPg(key);
    return;
  }
  const sqlite = await loadSqliteRateLimitHelpers();
  sqlite.reset(key);
}

export async function checkPasswordChangeRateLimit(
  adminId: string,
  ip: string
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const key = `pwd:${adminId}:${ip}`;
  let result: { allowed: boolean; retryAfterSec: number };
  if (isPostgresConfigured()) {
    result = await checkRateLimitInPg(key, AUTH_WINDOW_MS, AUTH_MAX_ATTEMPTS);
  } else {
    const sqlite = await loadSqliteRateLimitHelpers();
    result = sqlite.check(key, AUTH_WINDOW_MS, AUTH_MAX_ATTEMPTS);
  }
  scheduleExpiredRateLimitCleanup();
  return result;
}

export async function resetPasswordChangeRateLimit(
  adminId: string,
  ip: string
): Promise<void> {
  const key = `pwd:${adminId}:${ip}`;
  if (isPostgresConfigured()) {
    await resetRateLimitInPg(key);
    return;
  }
  const sqlite = await loadSqliteRateLimitHelpers();
  sqlite.reset(key);
}

const PUBLIC_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const PUBLIC_MAX_SUBMISSIONS = 15;

export async function checkPublicRateLimit(
  ip: string,
  bucket: 'admissions' | 'reviews' | 'contact'
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const key = `pub:${bucket}:${ip}`;
  let result: { allowed: boolean; retryAfterSec: number };
  if (isPostgresConfigured()) {
    result = await checkRateLimitInPg(key, PUBLIC_WINDOW_MS, PUBLIC_MAX_SUBMISSIONS);
  } else {
    const sqlite = await loadSqliteRateLimitHelpers();
    result = sqlite.check(key, PUBLIC_WINDOW_MS, PUBLIC_MAX_SUBMISSIONS);
  }
  scheduleExpiredRateLimitCleanup();
  return result;
}

// Verify Origin / Referer and custom X-Requested-With header on state-changing admin routes
export function verifyCsrf(req: Request): boolean {
  const xRequestedWith = req.get('x-requested-with');
  if (xRequestedWith !== 'XMLHttpRequest') {
    return false;
  }

  const isTrustedProxyRuntime =
    Boolean(process.env.VERCEL?.trim()) ||
    Boolean(process.env.K_SERVICE?.trim()) ||
    isTruthyFlag(process.env.TRUST_PROXY);
  const forwardedHost = isTrustedProxyRuntime
    ? req.get('x-forwarded-host')?.split(',')[0].trim().toLowerCase()
    : undefined;
  const host = (forwardedHost || req.get('host') || '').trim().toLowerCase();
  if (!host) {
    return false;
  }

  const expectedHttps =
    req.secure ||
    (isTrustedProxyRuntime &&
      req.get('x-forwarded-proto')?.split(',')[0].trim().toLowerCase() === 'https');

  const matchesTrustedOrigin = (rawValue: string): boolean => {
    try {
      const parsed = new URL(rawValue.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return false;
      }
      if (expectedHttps && parsed.protocol !== 'https:') {
        return false;
      }
      return parsed.host.toLowerCase() === host;
    } catch {
      return false;
    }
  };

  const origin = req.get('origin');
  if (origin !== undefined) {
    return Boolean(origin.trim()) && matchesTrustedOrigin(origin);
  }

  const referer = req.get('referer');
  if (referer !== undefined) {
    return Boolean(referer.trim()) && matchesTrustedOrigin(referer);
  }

  // Reject state-changing requests that cannot establish a trustworthy same-origin header
  return false;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 160;
}

export function isValidOptionalHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const STRICT_UUID_IMAGE_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp|gif)$/i;
const VERCEL_BLOB_HOST_RE = /^[a-z0-9-]+(?:\.public)?\.blob\.vercel-storage\.com$/i;

export function isScopedAcademyBlobUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    if (
      parsed.protocol !== 'https:' ||
      parsed.username !== '' ||
      parsed.password !== '' ||
      parsed.port !== '' ||
      parsed.search !== '' ||
      parsed.hash !== '' ||
      !VERCEL_BLOB_HOST_RE.test(parsed.hostname)
    ) {
      return false;
    }
    if (!parsed.pathname.startsWith('/pms-academy/')) {
      return false;
    }
    let decodedPath: string;
    try {
      decodedPath = decodeURIComponent(parsed.pathname);
    } catch {
      return false;
    }
    if (!decodedPath.startsWith('/pms-academy/') || decodedPath.includes('%')) {
      return false;
    }
    const objectName = decodedPath.slice('/pms-academy/'.length);
    return STRICT_UUID_IMAGE_RE.test(objectName);
  } catch {
    return false;
  }
}

export function isSafeNavigationHref(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return !trimmed.includes('..') && trimmed.length <= 300;
  }
  return isValidOptionalHttpUrl(trimmed);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function detectImageExtension(buffer: Buffer): '.png' | '.jpg' | '.gif' | '.webp' | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return '.png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return '.jpg';
  }
  // GIF: GIF87a or GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return '.gif';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}
