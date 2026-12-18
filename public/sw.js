/* A&L service worker: offline screen, fast repeat visits, sale alerts.
   Never caches the dashboard's data (/api/*) or personal pages: those always come from the network. */
const V = 'al-v3';
const STATIC = 'al-static-' + V;
const PAGES = 'al-pages-' + V;
const PRECACHE = ['/offline.html', '/icons/icon-192-c.png', '/icons/icon-512-c.png', '/icons/icon-maskable-512-c.png', '/icons/apple-touch-icon-c.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(STATIC).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('al-') && k !== STATIC && k !== PAGES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isStatic(url) {
  if (url.origin === self.location.origin) {
    return url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/landing/') || url.pathname.startsWith('/icons/');
  }
  return url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
}

// Public pages that may be shown offline from the last visit. The dashboard (/app) and settings are not kept.
const PUBLIC_PAGES = ['/', '/install', '/privacy', '/terms', '/refund', '/accessibility'];

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.headers.has('range')) return; // songs: let the browser stream them

  // Pages: always the network first, so sales are live. Offline: last copy of a public page, else the offline screen.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected && url.origin === self.location.origin && PUBLIC_PAGES.includes(url.pathname) && !url.search) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(() => caches.match(url.pathname, { cacheName: PAGES }).then((r) => r || caches.match('/offline.html')))
    );
    return;
  }

  // Build files, images, fonts: from the cache, refreshed in the background.
  if (isStatic(url)) {
    e.respondWith(
      caches.open(STATIC).then((c) =>
        c.match(req).then((hit) => {
          const net = fetch(req)
            .then((res) => {
              if (res.ok || res.type === 'opaque') c.put(req, res.clone());
              return res;
            })
            .catch(() => hit);
          return hit || net;
        })
      )
    );
  }
  // Everything else (/api/*, /app data, songs): straight to the network.
});

// ===== Sale alerts =====
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  const title = d.title || 'A&L';
  e.waitUntil(
    self.registration.showNotification(title, {
      body: d.body || '',
      icon: '/icons/icon-192-c.png',
      badge: '/icons/icon-192-c.png',
      tag: d.tag === 'sale' ? 'sale-' + Date.now() : d.tag || 'al',
      data: { url: d.url || '/app' },
      renotify: true,
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || '/app', self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.location.origin) && 'focus' in c) {
          if (c.url !== target && 'navigate' in c) c.navigate(target);
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});

// The browser replaced the alert subscription: save the new one.
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil(
    fetch('/api/push').then((r) => r.json()).then((k) =>
      self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k.publicKey })
    ).then((sub) =>
      fetch('/api/push', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'subscribe', sub: sub.toJSON() }) })
    ).catch(() => {})
  );
});
