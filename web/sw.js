// Always tries the internet first. The saved copy is only for when you are offline.
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open('ai-news').then(cache => cache.addAll(['./', 'style.css', 'app.js', 'advice.js', 'sound.js', 'guide.js', 'learn.js', 'prompt.js', 'dots.js', 'covers.js', 'text.js', 'bn.js', 'earn.js', 'words.js', 'news.json', 'font.woff2', 'serif.woff2', 'icon.svg'])));
});
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open('ai-news');
    try {
      const response = await fetch(e.request);
      if (response.ok) e.waitUntil(cache.put(e.request, response.clone()));
      return response;
    } catch (error) {
      const saved = await cache.match(e.request);
      if (saved) return saved;
      throw error;
    }
  })());
});
