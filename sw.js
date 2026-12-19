/* ZYNO service worker — tiny: network-first pages, cache-first static shell.
   Never caches account/signup or cross-origin (Supabase) requests. */
var V = 'zyno-v5';
var SHELL = ['/', '/search.js', '/favourites.js', '/pwa.js?v=5', '/favicon.svg',
  '/icons/icon-192.png', '/icons/icon-512.png', '/site.webmanifest'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) { return k !== V ? caches.delete(k) : null; }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/^\/(account|signup)\//.test(u.pathname)) return;
  if (u.pathname.indexOf('/_vercel/')===0) return; /* analytics: never cache-first */
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(function (r) {
      var copy = r.clone();
      caches.open(V).then(function (c) { c.put(e.request, copy); });
      return r;
    }).catch(function () {
      return caches.match(e.request).then(function (m) { return m || caches.match('/'); });
    }));
    return;
  }
  if (/^\/(pwa|search|favourites|save-history)\.js$/.test(u.pathname)) {
    e.respondWith(fetch(e.request).then(function (r) {
      var copy = r.clone();
      caches.open(V).then(function (c) { c.put(e.request, copy); });
      return r;
    }).catch(function () { return caches.match(e.request); }));
    return;
  }
  if (/\.(js|css|svg|png|webmanifest)$/.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then(function (m) {
      var net = fetch(e.request).then(function (r) {
        var copy = r.clone();
        caches.open(V).then(function (c) { c.put(e.request, copy); });
        return r;
      }).catch(function () { return m; });
      return m || net;
    }));
  }
});
