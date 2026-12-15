const CACHE = 'allin-v27';
const ASSETS = [
  './',
  './index.html',
  './manifest-allin.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './logo.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

function saveCopy(req, res) {
  if (res && res.status === 200 && res.type !== 'opaque') {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy));
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const isPage = req.mode === 'navigate' || /\.html?$/.test(new URL(req.url).pathname) || new URL(req.url).pathname.endsWith('/');
  if (isPage) {
    // Pages: get the newest version when online, use the saved copy when offline.
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(res => saveCopy(req, res))
        .catch(() => caches.match(req, { ignoreSearch: true }).then(c => c || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => saveCopy(req, res)))
  );
});
