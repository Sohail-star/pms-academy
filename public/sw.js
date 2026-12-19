const CACHE_VERSION = 'v3';
const SHELL_CACHE = `pms-academy-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `pms-academy-runtime-${CACHE_VERSION}`;
const FONTS_CACHE = `pms-academy-fonts-${CACHE_VERSION}`;
const PUBLIC_API_CACHE = `pms-academy-api-${CACHE_VERSION}`;

const VALID_CACHES = new Set([SHELL_CACHE, RUNTIME_CACHE, FONTS_CACHE, PUBLIC_API_CACHE]);

const PRECACHE_URLS = [
  '/offline.html',
  '/manifest.webmanifest',
  '/theme-init.js',
  '/icon.svg',
  '/favicon-32x32.png',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
];

const STATIC_EXT_PATTERN = /\.(?:js|mjs|css|png|jpg|jpeg|webp|svg|woff|woff2|ico|webmanifest)$/i;
const MAX_STATIC_CACHE_BYTES = 3 * 1024 * 1024;

function isPrivateOrUncacheableResponse(response) {
  if (!response) return true;
  if (response.headers.has('set-cookie')) return true;
  const cacheControl = (response.headers.get('cache-control') || '').toLowerCase();
  if (cacheControl.includes('no-store') || cacheControl.includes('private')) return true;
  const contentLength = Number(response.headers.get('content-length') || '0');
  if (contentLength > MAX_STATIC_CACHE_BYTES) return true;
  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('pms-academy-') && !VALID_CACHES.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Reserved for future authenticated Web Push backend integration.
// Intentionally does not display fake or placeholder notifications.
self.addEventListener('push', () => {
  // No-op until VAPID keys and authenticated push endpoints are configured.
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    event.notification && event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/';

  let safeUrl = '/';
  try {
    const parsed = new URL(targetUrl, self.location.origin);
    if (parsed.origin === self.location.origin) {
      safeUrl = parsed.pathname + parsed.search + parsed.hash;
    }
  } catch {
    safeUrl = '/';
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) {
            return client.navigate(safeUrl);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(safeUrl);
      }
      return undefined;
    })
  );
});

async function networkFirstPublicApi(request) {
  const cache = await caches.open(PUBLIC_API_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic' && !isPrivateOrUncacheableResponse(response)) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    return new Response(JSON.stringify({ error: 'Offline and no cached data available.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

async function cacheFirstFont(request) {
  const cache = await caches.open(FONTS_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidateStatic(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response.ok && response.type === 'basic' && !isPrivateOrUncacheableResponse(response)) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    return cached;
  }
  const fresh = await networkPromise;
  if (fresh) {
    return fresh;
  }
  return Response.error();
}

async function networkFirstNavigation(request, isPrivatePath) {
  const shellCache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (
      !isPrivatePath &&
      response.ok &&
      response.type === 'basic' &&
      !isPrivateOrUncacheableResponse(response)
    ) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        await shellCache.put('/', response.clone());
      }
    }
    return response;
  } catch {
    if (!isPrivatePath) {
      const cachedShell = await shellCache.match('/');
      if (cachedShell) {
        return cachedShell;
      }
    }
    const offlinePage = await shellCache.match('/offline.html');
    if (offlinePage) {
      return offlinePage;
    }
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Never intercept non-GET requests (POST/PUT/PATCH/DELETE mutations, logins, uploads)
  if (request.method !== 'GET') {
    return;
  }

  // Never intercept authenticated requests carrying Authorization headers
  if (request.headers.get('authorization')) {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  // Google Fonts: cache-first for fast repeat loads and offline typography
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(cacheFirstFont(request));
    return;
  }

  // Ignore other cross-origin requests
  if (url.origin !== self.location.origin) {
    return;
  }

  // Strictly bypass service worker cache for admin/auth APIs and all non-bootstrap APIs
  if (url.pathname.startsWith('/api/')) {
    if (url.pathname === '/api/public/bootstrap') {
      event.respondWith(networkFirstPublicApi(request));
    }
    return;
  }

  // Bypass service worker itself so updates apply promptly
  if (url.pathname === '/sw.js') {
    return;
  }

  // Dedicated offline fallback page should always serve itself, never the SPA shell
  if (request.mode === 'navigate' && url.pathname === '/offline.html') {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        try {
          const fresh = await fetch(request);
          if (fresh.ok && fresh.type === 'basic') {
            await cache.put('/offline.html', fresh.clone());
          }
          return fresh;
        } catch {
          const cached = await cache.match('/offline.html');
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Navigation requests for SPA routes
  if (request.mode === 'navigate') {
    const isPrivatePath =
      url.pathname.startsWith('/admin') || url.pathname.startsWith('/super-admin');
    event.respondWith(networkFirstNavigation(request, isPrivatePath));
    return;
  }

  // Skip Vite dev internal endpoints so development reloads stay reliable
  if (
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/src/')
  ) {
    return;
  }

  // Same-origin static assets (JS, CSS, images, icons, fonts, manifest)
  if (STATIC_EXT_PATTERN.test(url.pathname)) {
    event.respondWith(staleWhileRevalidateStatic(request));
  }
});
