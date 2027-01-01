// 离线缓存：先用手机里的版本，同时在后台取新版，下次打开生效
const CACHE = 'kakeibo-shell-2';
const FILES = ['./', './index.html', './icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('kakeibo-shell-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // 汇率请求直接走网络
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const old = await c.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(async r => {
      if (r.ok) await c.put(e.request, r.clone());
      return r;
    });
    if (old) {
      e.waitUntil(fresh.catch(() => {}));
      return old;
    }
    return fresh;
  })());
});
