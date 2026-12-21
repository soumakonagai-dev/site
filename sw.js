// オフライン用の「覚えておく係」。
//  ・サイトのページは、開くたびにネットから新しいものを取り、取れなかったとき（オフライン）は、覚えているものを出す
//  ・「オフライン用に保存」を押したゲームは、ゲームの全ファイルをあらかじめ覚える
var CACHE = 'sgl-offline-v1', EXT = /^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;
self.addEventListener('install', function (e) {
  e.waitUntil(fetch('offline.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (m) {
    return caches.open(CACHE).then(function (c) { return Promise.all(m.shell.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); })); });
  }).catch(function () {}).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE && k.indexOf('sgl-offline-') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, u = new URL(req.url);
  var ext = EXT.test(u.hostname); // ゲームが使う three.js とフォントだけ、外のものも覚える
  if (req.method !== 'GET' || (u.origin !== location.origin && !ext)) return; // 回数・★などの外部サービスは、そのまま
  if (/\.(mp4|webm)$/.test(u.pathname)) return; // 動画は大きいので覚えない
  e.respondWith(fetch(req).then(function (res) {
    if (res && ((res.ok && res.type === 'basic') || (ext && (res.ok || res.type === 'opaque')))) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (m) { return m || (req.mode === 'navigate' ? caches.match('games.html') : undefined) || Response.error(); });
  }));
});
function save(c, u) { // 外のもの（three.js など）は、ふつうの読みこみと同じ形で取って覚える
  if (u.indexOf('http') !== 0) return c.add(new Request(u, { cache: 'reload' }));
  return fetch(u, { mode: u.indexOf('fonts.') > 0 ? 'cors' : 'no-cors' }).then(function (r) { if (!r.ok && r.type !== 'opaque') throw 0; return c.put(u, r); });
}
// ゲームを丸ごと保存：ページから { type:'save', slug, urls } を受け取る
self.addEventListener('message', function (e) {
  var d = e.data || {}; if (d.type !== 'save') return; var src = e.source;
  e.waitUntil(caches.open(CACHE).then(function (c) {
    var n = 0, total = d.urls.length, fail = 0;
    function say(t) { self.clients.matchAll().then(function (cs) { cs.forEach(function (k) { k.postMessage({ type: t, slug: d.slug, done: n, total: total, fail: fail }); }); }); }
    var q = d.urls.slice(), run = function () { var u = q.shift(); if (!u) return Promise.resolve(); return save(c, u).catch(function () { fail++; }).then(function () { n++; if (n % 5 === 0) say('progress'); return run(); }); };
    return Promise.all([run(), run(), run(), run()]).then(function () { say(fail ? 'savefail' : 'saved'); });
  }));
});
