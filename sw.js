// Keeps a copy of the app so it opens and runs without a connection once installed.
// The app's own files come from the network first (so an update shows on the next launch) and from the stored copy
// when the network does not answer. Drum loops and icons never change, so they come from the stored copy first.
// Raise CACHE when a file is added to or removed from the list.
const CACHE = 'walker-v1';
const ASSETS = [
  './index.html', './styles.css', './app.js', './listen.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './drums/ballad-4-4-80bpm.mp3', './drums/medium-4-4-100bpm.mp3', './drums/medium-4-4-120bpm.mp3', './drums/up-4-4-180bpm.mp3',
];
const keyOf = (url) => { const u = new URL(url); u.search = ''; u.hash = ''; if (u.pathname.endsWith('/')) u.pathname += 'index.html'; return u.href; };

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('walker-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const key = keyOf(req.url);
  const store = (r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); } return r; };
  if (/\.(mp3|png)$/.test(url.pathname)) {
    event.respondWith(caches.match(key).then((hit) => hit || fetch(req).then(store)));
    return;
  }
  event.respondWith(fetch(req, { cache: 'no-cache' }).then(store).catch(() => caches.match(key).then((hit) => hit || Response.error())));
});
