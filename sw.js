// Programmable Metronome v0.8 — all audio is embedded in index.html.
const base = self.registration.scope;
const PREFIX = 'programmable-metronome@'+base+'@';
const CACHE = PREFIX+'v0.8';
const entry = new URL('index.html', base).href;
const root = new URL('./', base).href;
const manifest = new URL('manifest.webmanifest', base).href;
const icons = ['icon-192.png','icon-512.png'].map(x => new URL(x,base).href);
const assets = new Set([entry, manifest, ...icons]);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Atomic installation: don't activate a partly downloaded offline package.
    await cache.addAll([...assets].map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Only remove older cache versions in this app's scope. Cache storage
    // is shared by other GitHub Pages repositories under the same origin.
    const keys = await caches.keys();
    for (const key of keys) {
      if(!key.startsWith(PREFIX) || key === CACHE) continue;
      await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if(request.method !== 'GET') return;
  const url = new URL(request.url);
  if(url.origin !== new URL(base).origin) return;
  const canonical = url.origin + url.pathname;
  if(request.mode === 'navigate' && (canonical === root || canonical === entry)){
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if(response.ok && (response.headers.get('content-type') || '').includes('text/html')) {
          try{await cache.put(entry,response.clone());}catch(e){}
          return response;
        }
        return (await cache.match(entry)) || response;
      } catch(e) {
        return (await cache.match(entry)) || Response.error();
      }
    })());
  } else if(assets.has(canonical)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(canonical)) || fetch(request);
    })());
  }
});
