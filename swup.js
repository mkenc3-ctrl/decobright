// 데코브라이트 — 앱을 열 때·다시 앞으로 올 때 새 판이 있으면 저절로 바꿈
// (화면 저장본만 바뀜. 견적·고객·인맥 자료(localStorage·IndexedDB)는 건드리지 않음)
(function () {
  if (window.DECO_SWUP || !('serviceWorker' in navigator) || !/^(https:|http:\/\/localhost)/.test(location.href)) return;
  window.DECO_SWUP = true;
  var sw = navigator.serviceWorker, had = !!sw.controller, pend = false;
  function busy() { var a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'button'; }
  function reload() { var t = 0; try { t = +sessionStorage.getItem('deco-swr') || 0; } catch (e) {}
    if (Date.now() - t < 15000) return; // 같은 15초 안에 두 번 다시 부르지 않음 (무한 반복 막기)
    try { sessionStorage.setItem('deco-swr', String(Date.now())); } catch (e) {}
    location.reload(); }
  sw.addEventListener('controllerchange', function () { if (!had) { had = true; return; } if (busy()) { pend = true; return; } reload(); });
  function check() { sw.getRegistration().then(function (r) { if (r) return r.update(); }).catch(function () {}); }
  function reg() { sw.register('sw.js').then(check).catch(function () {}); }
  if (document.readyState === 'complete') reg(); else window.addEventListener('load', reg);
  document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (pend && !busy()) { pend = false; reload(); return; } check(); });
})();
