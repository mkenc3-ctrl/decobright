// 데코브라이트 견적 — 휴대폰 설치(홈 화면 추가)와 인터넷이 끊겼을 때 열기를 위한 서비스 워커
// 화면 파일은 네트워크 우선(고친 판이 바로 보이도록), 실패하면 저장본 사용
var CACHE = 'deco-v190';
var KEEP = 'deco-keep1'; // 글꼴·서버 연결 도구 저장본 (판이 바뀌어도 그대로)
var SHELL = ['index.html', 'refresh.html', 'swup.js', 'rel.html', 'rel-core.js', 'rel-sync.js', 'rel.webmanifest', 'botedit.html', 'paste.html', 'send.html', 'custedit.html', 'quote.html', 'list.html', 'print.html', 'settings.html', 'prices.html', 'photos.html', 'orders.html', 'order.html', 'customers.html', 'customer.html', 'calendar.html', 'partners.html', 'memo.html', 'sns.html', 'contract.html', 'stats.html', 'mats.html', 'sign.html', 'measure.html', 'stock.html', 'expense.html', 'emodel.html', 'house.html', 'reply.html', 'call.html', 'qr.html', 'demo.js', 'guide.html', 'trash.html', 'ledger.html',
  'common.css', 'common.js', 'design.css', 'design.js', 'showroom.css', 'sync.js', 'login.html', 'prices-default.js', 'chatbot.js', 'real-photos.js', 'manifest.webmanifest', 'icons/icon.svg'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== KEEP; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// 서버 알림 받기
self.addEventListener('push', function (e) { var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: '데코브라이트', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '데코브라이트', { body: d.body || '', tag: d.tag || undefined, icon: 'icons/icon.svg', badge: 'icons/icon.svg', data: { url: d.url || 'index.html' } })); });
// 알림을 누르면 해당 화면 열기
self.addEventListener('notificationclick', function (e) { e.notification.close(); var u = new URL((e.notification.data && e.notification.data.url) || 'index.html', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (L) { for (var i = 0; i < L.length; i++) { if ('navigate' in L[i]) return L[i].navigate(u).then(function (c) { return c && c.focus(); }); } return self.clients.openWindow(u); })); });
// 사진·글꼴은 저장본 먼저(빠름), 화면 파일은 새 판 먼저 — 3초 안에 안 오면 저장본
function first(name, req) { return caches.open(name).then(function (c) { return c.match(req).then(function (h) { return h || fetch(req).then(function (r) { if (r.status === 200 && r.type !== 'opaque') c.put(req, r.clone()); return r; }); }); }); }
self.addEventListener('fetch', function (e) {
  var q = e.request; if (q.method !== 'GET' || q.headers.has('range')) return;
  var u = new URL(q.url), same = u.origin === location.origin;
  if (!same) { if (/^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/.test(u.hostname)) e.respondWith(first(KEEP, q)); return; }
  if (/\.mp4$/.test(u.pathname) || /\/sw\.js$/.test(u.pathname)) return;
  if (/\/(img|icons)\//.test(u.pathname)) { e.respondWith(first(CACHE, q)); return; }
  var key = u.origin + u.pathname, net = fetch(q.url, { cache: 'no-cache' }).then(function (r) { if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(key, cp); }); } return r; });
  e.respondWith(new Promise(function (ok, no) {
    var t = setTimeout(function () { caches.match(key).then(function (h) { if (h) ok(h); }); }, 3000);
    net.then(function (r) { clearTimeout(t); ok(r); }, function (x) { clearTimeout(t); caches.match(key).then(function (h) { if (h) ok(h); else no(x); }); });
  }));
});
