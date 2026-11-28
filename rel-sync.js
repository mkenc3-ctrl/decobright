// 인맥 관리 서버 함께 보기 (이상호·박정언 전용)
// - 서버 규칙(데코브라이트-도구/인맥_서버규칙.sql)을 적용하고, 명단에 있는 이메일로 로그인했을 때만 동작
// - 규칙 적용 전·로그인 전·인터넷이 끊겼을 때는 지금처럼 이 기기에만 저장
// - 서버 표: rel_people(id, data) / 명함: 비공개 저장 공간 relcard / 기록: rel_history(서버가 자동으로 남김)
(function () {
  var URL = 'https://dypvqgaayumrhaiphatu.supabase.co', KEY = 'sb_publishable_5-LUZwZQ3VwBxDKDA_nJpw_ddF6QKdE';
  var LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.js';
  var K_SENT = 'deco-rel-sent', K_PULL = 'deco-rel-pull', K_INIT = 'deco-rel-srv', K_CUP = 'deco-rel-cardup';
  var S = { st: 'off', email: '', name: '', busy: false, err: '' }, H = null, C = null, tm = null;
  function rd(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function emit() { if (H && H.status) H.status(S); }
  function js(p) { return JSON.stringify(p); }
  function lib() { return window.supabase ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }

  // 상태: off(준비 중) / nolib(불러오기 실패) / out(로그인 전) / nosrv(서버 규칙 적용 전) / notmember(명단에 없음) / on(함께 보는 중)
  function check() { return C.auth.getSession().then(function (r) { var u = r.data && r.data.session && r.data.session.user;
      if (!u) { S.st = 'out'; S.email = ''; emit(); return; } S.email = u.email;
      return C.rpc('rel_me').then(function (x) {
        if (x.error) { S.st = /PGRST202|not find|does not exist|404/i.test((x.error.code || '') + ' ' + x.error.message) ? 'nosrv' : 'err'; S.err = x.error.message; emit(); return; }
        if (!x.data) { S.st = 'notmember'; emit(); return; }
        S.st = 'on'; S.name = x.data; if (DECO_REL.OPS.indexOf(x.data) >= 0) DECO_REL.me(x.data); emit();
        if (!localStorage.getItem(K_INIT) && !H.get().people.length) { localStorage.setItem(K_INIT, '1'); }
        if (localStorage.getItem(K_INIT)) sync(); }); }); }

  // ── 서버 → 기기 ──
  function merge(rows) { var DB = H.get(), sent = rd(K_SENT, {}), n = 0, over = [];
    DB.gone = DB.gone || {};
    rows.forEach(function (row) { var q = row.data || {}, id = row.id;
      if (id === '_cfg') { if ((q.upd || 0) > (DB.cfgUpd || 0)) { DB.tpl = q.tpl || {}; DB.org = q.org != null ? q.org : DB.org; var om = DB.mycard || {}; DB.mycard = q.mycard || om;
          Object.keys(DB.mycard).forEach(function (nm) { ['f', 'b'].forEach(function (s) { if ((DB.mycard[nm] || {})[s] !== (om[nm] || {})[s] && H.cardPut) H.cardPut('me_' + nm + '_' + s, null); }); }); DB.cfgUpd = q.upd; n++; } return; }
      var i = -1; DB.people.forEach(function (p, k) { if (p.id === id) i = k; }); var p = i >= 0 ? DB.people[i] : null;
      if (q._del) { if (p && (p.upd || 0) <= (q.upd || 0)) { DB.people.splice(i, 1); n++; if (H.cardPut) H.cardPut(id, null); } DB.gone[id] = Math.max(DB.gone[id] || 0, q.upd || 1); sent[id] = js({ _del: true, upd: q.upd }); return; }
      if (!p) { if (DB.gone[id] && DB.gone[id] >= (q.upd || 0)) return; DB.people.push(q); sent[id] = js(q); n++; return; }
      var dirty = sent[id] !== js(p), logs = {}; (p.log || []).concat(q.log || []).forEach(function (l) { logs[l.at + '|' + l.kind] = l; });
      var done = Object.assign({}, p.done || {}, q.done || {});
      if ((q.upd || 0) > (p.upd || 0) && String(q.cardAt || q.card || '') !== String(p.cardAt || p.card || '') && H.cardPut) H.cardPut(id, null);
      if ((q.upd || 0) > (p.upd || 0)) { if (dirty && js(p) !== js(q)) over.push((q.editBy || '상대') + '님이 ' + (q.name || '') + ' 자료를 더 최근에 고쳐 그 내용으로 바꿨습니다');
        Object.keys(p).forEach(function (k) { if (!(k in q)) delete p[k]; }); Object.keys(q).forEach(function (k) { p[k] = q[k]; }); n++; }
      p.done = done; p.log = Object.keys(logs).map(function (k) { return logs[k]; }).sort(function (a, b) { return a.at - b.at; });
      if (js(p) === js(q)) sent[id] = js(p); });
    wr(K_SENT, sent);
    if (n) { DECO_REL.save(DB); H.draw && H.draw(); }
    over.forEach(function (t) { H.toast && H.toast('⚠ ' + t); });
    return n; }
  function pull(all) { var from = all ? '1970-01-01T00:00:00Z' : (localStorage.getItem(K_PULL) || '1970-01-01T00:00:00Z'), got = 0;
    function page(f) { return C.from('rel_people').select('id,data,updated_at').gt('updated_at', f).order('updated_at').limit(500).then(function (r) {
        if (r.error) throw r.error; var L = r.data || []; if (!L.length) return; merge(L); got += L.length; var last = L[L.length - 1].updated_at; localStorage.setItem(K_PULL, last); if (L.length === 500) return page(last); }); }
    return page(from).then(function () { return got; }); }

  // ── 기기 → 서버 ──
  function push() { var DB = H.get(), sent = rd(K_SENT, {}), rows = [];
    DB.people.forEach(function (p) { if (sent[p.id] !== js(p)) rows.push({ id: p.id, data: p }); });
    Object.keys(DB.gone || {}).forEach(function (id) { var d = { _del: true, upd: DB.gone[id] }; if (sent[id] !== js(d) && !DB.people.some(function (p) { return p.id === id; })) rows.push({ id: id, data: d }); });
    var cfg = { tpl: DB.tpl || {}, org: DB.org, mycard: DB.mycard || {}, upd: DB.cfgUpd || 0 }; if (DB.cfgUpd && sent._cfg !== js(cfg)) rows.push({ id: '_cfg', data: cfg });
    if (!rows.length) return Promise.resolve(0);
    var chunks = []; for (var i = 0; i < rows.length; i += 50) chunks.push(rows.slice(i, i + 50));
    return chunks.reduce(function (pr, ch) { return pr.then(function () { return C.from('rel_people').upsert(ch, { onConflict: 'id' }).then(function (r) { if (r.error) throw r.error;
        var s2 = rd(K_SENT, {}); ch.forEach(function (x) { s2[x.id] = js(x.data); }); wr(K_SENT, s2); }); }); }, Promise.resolve()).then(function () { return rows.length; }); }

  // ── 명함 사진 (비공개 저장 공간) ──
  function d2b(u) { var a = u.split(','), b = atob(a[1]), n = b.length, x = new Uint8Array(n); while (n--) x[n] = b.charCodeAt(n); return new Blob([x], { type: 'image/jpeg' }); }
  function b2d(b) { return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.readAsDataURL(b); }); }
  function cards() { var DB = H.get(), up = rd(K_CUP, {}), B = C.storage.from('relcard'), L = DB.people.map(function (p) { return { id: p.id, card: p.card, cardAt: p.cardAt }; });
    Object.keys(DB.mycard || {}).forEach(function (nm) { ['f', 'b'].forEach(function (s) { var t = (DB.mycard[nm] || {})[s]; L.push({ id: 'me_' + nm + '_' + s, card: !!t, cardAt: t }); }); });
    return L.reduce(function (pr, p) { return pr.then(function () { var v = String(p.cardAt || p.card || '');
      if (p.card && up[p.id] !== v) return H.cardGet(p.id).then(function (d) { if (d) return B.upload('c/' + p.id + '.jpg', d2b(d), { upsert: true, contentType: 'image/jpeg' }).then(function (r) { if (!r.error) { up[p.id] = v; wr(K_CUP, up); } });
          return B.download('c/' + p.id + '.jpg').then(function (r) { if (r.data) return b2d(r.data).then(function (u) { up[p.id] = v; wr(K_CUP, up); return H.cardPut(p.id, u); }); }); });
      if (!p.card && up[p.id]) { delete up[p.id]; wr(K_CUP, up); return B.remove(['c/' + p.id + '.jpg']); } }).catch(function () {}); }, Promise.resolve()); }

  function sync() { if (S.st !== 'on' || S.busy || !localStorage.getItem(K_INIT)) return Promise.resolve(); S.busy = true; emit();
    return pull().then(push).then(cards).then(function () { S.err = ''; S.at = Date.now(); }, function (e) { S.err = (e && e.message) || '연결 실패'; }).then(function () { S.busy = false; emit(); }); }

  window.DECO_RELSYNC = {
    init: function (h) { H = h; lib().then(function () { C = window.supabase.createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'deco-rel-auth' } });
        C.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') check(); });
        check(); setInterval(function () { if (!document.hidden) sync(); }, 60000);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); }); window.addEventListener('online', sync);
      }, function () { S.st = 'nolib'; emit(); }); },
    state: function () { return S; },
    changed: function () { if (S.st !== 'on' || !localStorage.getItem(K_INIT)) return; clearTimeout(tm); tm = setTimeout(sync, 1500); },
    sync: sync,
    // 처음 한 번: 이 기기 자료를 서버와 합쳐 올리기
    upload: function () { if (S.st !== 'on') return Promise.reject(new Error('서버에 연결되지 않았습니다')); S.busy = true; emit();
      return pull(true).then(function () { wr(K_SENT, {}); return push(); }).then(function (n) { localStorage.setItem(K_INIT, '1'); return cards().then(function () { S.busy = false; emit(); return n; }); }, function (e) { S.busy = false; emit(); throw e; }); },
    inited: function () { return !!localStorage.getItem(K_INIT); },
    login: function (email) { var to = location.href.replace(/[^\/]*([?#].*)?$/, '') + 'rel.html#set'; return C.auth.signInWithOtp({ email: email, options: { emailRedirectTo: to, shouldCreateUser: true } }); },
    logout: function () { return C.auth.signOut().then(function () { [K_SENT, K_PULL, K_INIT, K_CUP].forEach(function (k) { localStorage.removeItem(k); }); check(); }); },
    history: function (pid) { if (S.st !== 'on') return Promise.resolve([]); return C.from('rel_history').select('act,by_name,at').eq('pid', pid).order('at', { ascending: false }).limit(30).then(function (r) { return r.data || []; }); }
  };
})();
