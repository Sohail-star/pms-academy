import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { checkRateLimitInPg, isPostgresConfigured, resetRateLimitInPg } from './postgres.ts';

export const SESSION_COOKIE_NAME = 'pms_super_admin_session';
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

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

// In-memory sliding-window rate limiter for auth endpoints
interface RateEntry {
  timestamps: number[];
}

const authAttempts = new Map<string, RateEntry>();
const AUTH_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const AUTH_MAX_ATTEMPTS = 10;

export function getClientIp(req: Request): string {
  const forwarded = req.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim() || req.ip || 'unknown';
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export async function checkAuthRateLimit(
  ip: string
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  if (isPostgresConfigured()) {
    return checkRateLimitInPg(`auth:${ip}`, AUTH_WINDOW_MS, AUTH_MAX_ATTEMPTS);
  }

  const now = Date.now();
  const cutoff = now - AUTH_WINDOW_MS;

  // Periodic lightweight sweep if map grows
  if (authAttempts.size > 500) {
    for (const [key, entry] of authAttempts.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => t > cutoff);
      if (entry.timestamps.length === 0) authAttempts.delete(key);
    }
  }

  const entry = authAttempts.get(ip) || { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= AUTH_MAX_ATTEMPTS) {
    const oldest = entry.timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + AUTH_WINDOW_MS - now) / 1000));
    authAttempts.set(ip, entry);
    return { allowed: false, retryAfterSec };
  }

  entry.timestamps.push(now);
  authAttempts.set(ip, entry);
  return { allowed: true, retryAfterSec: 0 };
}

export async function resetAuthRateLimit(ip: string): Promise<void> {
  if (isPostgresConfigured()) {
    await resetRateLimitInPg(`auth:${ip}`);
    return;
  }
  authAttempts.delete(ip);
}

const publicSubmissions = new Map<string, RateEntry>();
const PUBLIC_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const PUBLIC_MAX_SUBMISSIONS = 15;

export async function checkPublicRateLimit(
  ip: string,
  bucket: 'admissions' | 'reviews' | 'contact'
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const key = `${bucket}:${ip}`;
  if (isPostgresConfigured()) {
    return checkRateLimitInPg(`pub:${key}`, PUBLIC_WINDOW_MS, PUBLIC_MAX_SUBMISSIONS);
  }

  const now = Date.now();
  const cutoff = now - PUBLIC_WINDOW_MS;

  if (publicSubmissions.size > 500) {
    for (const [k, entry] of publicSubmissions.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => t > cutoff);
      if (entry.timestamps.length === 0) publicSubmissions.delete(k);
    }
  }

  const entry = publicSubmissions.get(key) || { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= PUBLIC_MAX_SUBMISSIONS) {
    const oldest = entry.timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + PUBLIC_WINDOW_MS - now) / 1000));
    publicSubmissions.set(key, entry);
    return { allowed: false, retryAfterSec };
  }

  entry.timestamps.push(now);
  publicSubmissions.set(key, entry);
  return { allowed: true, retryAfterSec: 0 };
}

// Verify Origin / Referer and custom X-Requested-With header on state-changing admin routes
export function verifyCsrf(req: Request): boolean {
  const xRequestedWith = req.get('x-requested-with');
  if (xRequestedWith !== 'XMLHttpRequest') {
    return false;
  }

  const forwardedHost = req.get('x-forwarded-host')?.split(',')[0].trim().toLowerCase();
  const host = (forwardedHost || req.get('host') || '').toLowerCase();

  const origin = req.get('origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return Boolean(host && originHost === host);
    } catch {
      return false;
    }
  }

  const referer = req.get('referer');
  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      return Boolean(host && refererHost === host);
    } catch {
      return false;
    }
  }

  return true;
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

export function isVercelBlobUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.public.blob.vercel-storage.com') ||
        parsed.hostname.endsWith('.blob.vercel-storage.com'))
    );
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
