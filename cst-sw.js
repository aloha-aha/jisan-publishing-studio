const CACHE_NAME = 'mimi-cst-v1';
const CORE_ASSETS = [
  './cst.html',
  './cst-manifest.json',
  'https://aloha-aha.github.io/mimi-jp-study/icon-192.png',
  'https://aloha-aha.github.io/mimi-jp-study/icon-512.png',
  'https://aloha-aha.github.io/mimi-jp-study/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const isCstPage = url.origin === self.location.origin && url.pathname.endsWith('/cst.html');
  const isCstAsset = url.origin === self.location.origin &&
    (url.pathname.endsWith('/cst-manifest.json') || url.pathname.includes('/audio/cst-'));

  if (!isCstPage && !isCstAsset) {
    return;
  }

  if (event.request.mode === 'navigate' || isCstPage) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./cst.html', copy));
          return response;
        })
        .catch(() => caches.match('./cst.html'))
    );
    return;
  }

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
