// Gym log service worker: works offline and shows reminder notifications.
const CACHE = 'gymlog-v10';
const SHELL = [
  './', 'index.html', 'config.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'badge-64.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/591.supabase.js'
];

self.addEventListener('install', e => {
  // App files must cache; the library files are cached if reachable (and again on first use).
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([
    c.addAll(SHELL.filter(u => !u.startsWith('http')).map(u => new Request(u, { cache: 'reload' }))),
    ...SHELL.filter(u => u.startsWith('http')).map(u => c.add(u).catch(() => {}))
  ])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Serve the app from cache straight away, refresh the cache in the background.
// Supabase requests (sign-in, data) always go to the network.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) return;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== self.location.origin && !isFont && !SHELL.includes(req.url)) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const key = req.mode === 'navigate' ? 'index.html' : req;
    const cached = await cache.match(key, { ignoreSearch: req.mode === 'navigate' });
    // no-cache: always ask GitHub whether the file changed, so updates show up on the next open
    const fresh = fetch(req, { cache: url.origin === self.location.origin ? 'no-cache' : 'default' }).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
      return res;
    }).catch(() => cached);
    return cached || fresh;
  }));
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Gym log', {
    body: d.body || '',
    tag: d.tag || 'gymlog',
    icon: 'icon-192.png',
    badge: 'badge-64.png',
    data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL(e.notification.data && e.notification.data.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus();
    return self.clients.openWindow(target);
  }));
});
