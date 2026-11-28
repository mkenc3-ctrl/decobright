// 인맥 관리(관계 이어가기) 공통: 문구·순서표·오늘 보낼 메시지 계산
// 자료는 이 기기에만 저장 (localStorage 'deco-rel', 명함 사진은 IndexedDB 'deco-rel').
// 서버 동기화(sync.js MAP)에 넣지 않음 — 연락처·명함이 공개 키로 읽히는 서버에 올라가지 않게.
(function () {
  var R = {}, KEY = 'deco-rel', ME = 'deco-rel-me';
  R.OPS = ['이상호', '박정언'];
  R.RELS = [
    { k: 'hyung', n: '형님·누님', calls: ['형님', '누님'] },
    { k: 'dong', n: '동생' },
    { k: 'ceo', n: '대표님' },
    { k: 'cust', n: '고객님' }];
  R.STEPS = [
    { k: 'd1', n: '다음 날', d: 1, tip: '반가웠다는 인사 + 그날 이야기' },
    { k: 'd3', n: '3일 뒤', d: 3, tip: '가벼운 안부' },
    { k: 'w1', n: '1주 뒤', d: 7, tip: '도움 되는 것 주기 (영업 이야기 아직 안 함)' },
    { k: 'w2', n: '2주 뒤', d: 14, tip: '만남 제안' }];
  R.REPLY = [
    { k: 'thanks', n: '고맙다·반갑다', w: ['감사', '고맙', '고마워', '반가', '반갑', '좋았', '덕분', '즐거웠'] },
    { k: 'busy', n: '바쁘다·나중에', w: ['바쁘', '바빠', '바쁜', '정신없', '나중에', '다음에', '출장', '시간이 안', '여유가'] },
    { k: 'meet', n: '만나자', w: ['만나', '뵙', '봅시다', '보자', '식사', '밥 ', '밥한', '밥 한', '커피', '한잔', '한 잔', '언제 시간', '시간 되'] },
    { k: 'ask', n: '질문·견적 문의', w: ['견적', '얼마', '가격', '비용', '시공', '문의', '상담', '어떻게', '궁금', '조명', '실링팬', '천장', '?'] },
    { k: 'intro', n: '소개해 주겠다', w: ['소개', '연결해', '아는 분', '아는 사람', '지인', '알아봐', '추천해'] },
    { k: 'bad', n: '안 좋은 소식', w: ['아프', '아파', '병원', '입원', '수술', '힘들', '상중', '부고', '돌아가', '장례', '안 좋', '안좋', '다쳐', '다쳤'] },
    { k: 'good', n: '축하할 일', w: ['축하', '합격', '승진', '개업', '오픈', '결혼', '출산', '이사', '계약했', '취업'] },
    { k: 'none', n: '답 없음 (순서대로)', w: [] }];
  // 명절 (양력 날짜, 참고용) — 3일 전부터 당일까지 보낼 메시지에 뜸
  R.HOL = [{ n: '설', d: '2027-02-06' }, { n: '추석', d: '2027-09-15' }, { n: '설', d: '2028-01-26' }, { n: '추석', d: '2028-10-03' }, { n: '설', d: '2029-02-13' }, { n: '추석', d: '2029-09-22' }];

  // ── 기본 문구 ({이름} {호칭} {곳} {이야기} {나} {달} {명절}) ──
  var D = '– {나} 드림', C = '– 데코브라이트 {나} 드림', N = '– {나}';
  R.T0 = {
    hyung: {
      d1: '{이름} {호칭}, 어제 {곳}에서 뵙게 되어 정말 반가웠습니다. 말씀해 주신 {이야기} 이야기가 계속 생각나더라고요. 앞으로 자주 연락드리겠습니다. ' + D,
      d3: '{호칭}, 잘 지내고 계시죠? 며칠 지났는데도 그날 이야기 나눈 게 기억에 남습니다. 날씨가 오락가락하니 건강 잘 챙기세요. ' + D,
      w1: '{호칭}, 지난번 {이야기} 말씀하신 게 생각나서 연락드렸습니다. 혹시 도움이 될 만한 것 있으면 제가 알아봐 드릴게요. 편하게 말씀만 주세요. ' + D,
      w2: '{이름} {호칭}, 다음 주쯤 시간 괜찮으시면 식사 한번 대접하고 싶습니다. 편하신 날 알려 주시면 제가 맞추겠습니다. ' + D,
      m: '{호칭}, {달}월 시작입니다. 이번 달도 하시는 일 잘되시고 건강하시길 바랍니다. 생각나서 안부 여쭙니다. ' + D,
      m2: '{호칭}, 요즘 어떻게 지내세요? 문득 생각이 나서 연락드렸습니다. 가까이 오실 일 있으면 꼭 연락 주세요. 차 한잔 대접하겠습니다. ' + D,
      birth: '{호칭}, 생신 진심으로 축하드립니다! 오늘 하루 가족분들과 행복한 시간 보내세요. 늘 건강하시길 바랍니다. ' + D,
      hol: '{호칭}, 곧 {명절}입니다. 가족분들과 넉넉하고 편안한 {명절} 보내세요. 늘 감사드립니다. ' + D,
      year: '{호칭}, 올 한 해 인연이 되어 정말 감사했습니다. 새해에도 건강하시고 하시는 일 모두 잘되시길 바랍니다. ' + D,
      r_thanks: '{호칭}, 답장 주셔서 감사합니다! 저도 정말 반가웠습니다. 자주 안부 여쭐게요. ' + D,
      r_busy: '{호칭}, 바쁘신데 답장 주셔서 감사합니다. 일 잘 마무리하시고 여유 생기실 때 편하게 연락 주세요. 건강 챙기시고요! ' + D,
      r_meet: '{호칭}, 좋습니다! 말씀 주신 날 비워 두겠습니다. 시간·장소 편하신 대로 정해 주시면 제가 맞추겠습니다. ' + D,
      r_ask: '{호칭}, 물어봐 주셔서 감사합니다. 자세히 확인해서 정확하게 말씀드릴게요. 편하실 때 통화 한번 가능하실까요? ' + D,
      r_intro: '{호칭}, 이렇게 마음 써 주셔서 정말 감사합니다. 소개해 주시는 분께 {호칭} 얼굴에 누가 되지 않도록 정성껏 하겠습니다. ' + D,
      r_bad: '{호칭}, 마음이 많이 쓰이시겠습니다. 제가 도울 수 있는 일이 있으면 언제든 말씀해 주세요. 힘내시고 건강 꼭 챙기세요. ' + D,
      r_good: '{호칭}, 정말 축하드립니다! 제 일처럼 기쁩니다. 조만간 축하 자리 한번 마련하겠습니다. ' + D },
    dong: {
      d1: '{이름}, 어제 {곳}에서 만나서 정말 반가웠어. 네가 말한 {이야기} 이야기가 계속 생각나더라. 앞으로 자주 연락하자! ' + N,
      d3: '{이름}, 잘 지내지? 며칠 지났는데 그날 이야기가 기억에 남네. 밥 잘 챙겨 먹고 무리하지 마. ' + N,
      w1: '{이름}, 저번에 {이야기} 얘기했던 거 생각나서 연락했어. 내가 도울 수 있는 거 있으면 편하게 말해. ' + N,
      w2: '{이름}, 다음 주에 시간 되면 밥 한번 먹자. 내가 살게. 편한 날 알려 줘. ' + N,
      m: '{이름}, 벌써 {달}월이네! 이번 달도 하는 일 잘되고 건강하게 지내. 생각나서 연락했어. ' + N,
      m2: '{이름}, 요즘 어떻게 지내? 문득 생각나서 연락했어. 근처 올 일 있으면 꼭 연락해. 커피 한잔하자. ' + N,
      birth: '{이름}, 생일 진짜 축하해! 오늘 맛있는 거 많이 먹고 행복한 하루 보내. ' + N,
      hol: '{이름}, 곧 {명절}이네. 가족들이랑 즐겁고 편안하게 보내! ' + N,
      year: '{이름}, 올해 알게 돼서 정말 반가웠어. 새해에도 건강하고 하는 일 다 잘되길 바랄게. ' + N,
      r_thanks: '{이름}, 답장 고마워! 나도 진짜 반가웠어. 자주 연락하자. ' + N,
      r_busy: '{이름}, 바쁜데 답장 고마워. 일 잘 마무리하고 여유 생기면 연락해. 무리하지 말고! ' + N,
      r_meet: '{이름}, 좋아! 그날 비워 둘게. 시간이랑 장소 편한 데로 정해 줘. ' + N,
      r_ask: '{이름}, 물어봐 줘서 고마워. 자세히 알아보고 정확하게 알려 줄게. 편할 때 통화 한번 하자. ' + N,
      r_intro: '{이름}, 이렇게 챙겨 줘서 진짜 고마워. 소개해 주는 분께 네 얼굴에 누 안 되게 잘할게. ' + N,
      r_bad: '{이름}, 많이 힘들겠다. 내가 도울 수 있는 거 있으면 언제든 말해. 힘내고 몸 잘 챙겨. ' + N,
      r_good: '{이름}, 진짜 축하해! 내 일처럼 기쁘다. 조만간 축하 밥 한번 살게. ' + N },
    ceo: {
      d1: '{이름} 대표님, 어제 {곳}에서 인사드리게 되어 반가웠습니다. 말씀해 주신 {이야기} 이야기가 인상 깊었습니다. 앞으로 좋은 인연 이어 가고 싶습니다. ' + D,
      d3: '{이름} 대표님, 평안하시지요? 그날 나눈 이야기를 다시 떠올려 보며 많이 배웠습니다. 바쁘신 중에도 건강 잘 챙기십시오. ' + D,
      w1: '대표님, 지난번 {이야기} 말씀이 생각나 연락드립니다. 제가 도움 드릴 만한 일이 있으면 언제든 편하게 말씀 주십시오. ' + D,
      w2: '{이름} 대표님, 다음 주 중 시간 괜찮으시면 식사 한번 모시고 싶습니다. 편하신 날짜 알려 주시면 맞추겠습니다. ' + D,
      m: '대표님, {달}월을 맞아 안부 여쭙니다. 이번 달도 사업 번창하시고 건강하시길 바랍니다. ' + D,
      m2: '대표님, 요즘 어떻게 지내십니까? 생각이 나서 연락드렸습니다. 가까이 오실 일 있으시면 차 한잔 모시겠습니다. ' + D,
      birth: '{이름} 대표님, 생신을 진심으로 축하드립니다. 오늘 하루 기쁜 일만 가득하시길 바랍니다. ' + D,
      hol: '대표님, 곧 {명절}입니다. 가족분들과 풍성하고 편안한 {명절} 보내십시오. 늘 감사드립니다. ' + D,
      year: '대표님, 올 한 해 좋은 인연에 감사드립니다. 새해에도 사업 번창하시고 건강하시길 기원합니다. ' + D,
      r_thanks: '대표님, 답장 주셔서 감사합니다. 저도 뜻깊은 만남이었습니다. 종종 안부 여쭙겠습니다. ' + D,
      r_busy: '대표님, 바쁘신 중에 답장 주셔서 감사합니다. 여유 생기실 때 편하게 연락 주십시오. 건강 잘 챙기십시오. ' + D,
      r_meet: '대표님, 감사합니다. 말씀 주신 일정에 맞추겠습니다. 장소는 대표님 편하신 곳으로 정해 주시면 됩니다. ' + D,
      r_ask: '대표님, 문의 주셔서 감사합니다. 정확히 확인해서 자세히 말씀드리겠습니다. 편하신 시간에 잠시 통화 가능하실까요? ' + D,
      r_intro: '대표님, 소개해 주신다니 정말 감사합니다. 대표님께 누가 되지 않도록 최선을 다하겠습니다. ' + D,
      r_bad: '대표님, 마음이 많이 무거우시겠습니다. 제가 도움 드릴 일이 있으면 언제든 말씀 주십시오. 건강 잘 챙기시길 바랍니다. ' + D,
      r_good: '대표님, 진심으로 축하드립니다! 앞으로 더 큰 발전 있으시길 바랍니다. ' + D },
    cust: {
      d1: '{이름} 고객님, 어제 {곳}에서 만나 뵙게 되어 반가웠습니다. 말씀해 주신 {이야기} 이야기 잘 기억하고 있겠습니다. 좋은 하루 보내세요. ' + C,
      d3: '{이름} 고객님, 잘 지내고 계시지요? 그날 시간 내어 이야기 나눠 주셔서 다시 한번 감사드립니다. ' + C,
      w1: '고객님, 지난번 {이야기} 말씀하신 게 생각나 연락드립니다. 집 꾸미실 때 궁금하신 것 있으면 편하게 여쭤 주세요. 아는 만큼 성심껏 알려 드리겠습니다. ' + C,
      w2: '{이름} 고객님, 시간 괜찮으실 때 댁 천장 한번 편하게 봐 드려도 될까요? 부담 없이 상담만 받으셔도 됩니다. 편하신 날 알려 주세요. ' + C,
      m: '고객님, {달}월입니다. 이번 달도 댁에 좋은 일만 가득하시길 바랍니다. 조명이나 천장 관련 궁금하신 점 있으면 언제든 연락 주세요. ' + C,
      m2: '고객님, 잘 지내고 계시지요? 문득 생각나 안부 여쭙니다. 환절기 건강 유의하세요. ' + C,
      birth: '{이름} 고객님, 생일 진심으로 축하드립니다! 행복한 하루 보내세요. ' + C,
      hol: '고객님, 곧 {명절}입니다. 가족분들과 즐겁고 편안한 {명절} 보내세요. ' + C,
      year: '고객님, 올 한 해 인연이 되어 감사했습니다. 새해 복 많이 받으세요. ' + C,
      r_thanks: '고객님, 답장 주셔서 감사합니다. 앞으로도 궁금하신 점 있으면 언제든 편하게 연락 주세요. ' + C,
      r_busy: '고객님, 바쁘신데 답장 주셔서 감사합니다. 여유 생기실 때 편하게 연락 주세요. ' + C,
      r_meet: '고객님, 감사합니다! 말씀 주신 날짜에 맞춰 찾아뵙겠습니다. 시간과 주소를 알려 주시면 일정 잡아 두겠습니다. ' + C,
      r_ask: '고객님, 문의 감사합니다. 평수와 원하시는 느낌(간접등·실링팬 등)을 알려 주시면 예상 금액을 바로 안내해 드리겠습니다. 실측은 무료입니다. ' + C,
      r_intro: '고객님, 소개해 주신다니 정말 감사합니다. 소개받고 오신 분께도 정성껏 해 드리겠습니다. ' + C,
      r_bad: '고객님, 많이 힘드시겠습니다. 마음 추스르실 때까지 연락은 잠시 미뤄 두겠습니다. 건강 잘 챙기세요. ' + C,
      r_good: '고객님, 정말 축하드립니다! 좋은 일 가득하시길 바랍니다. ' + C } };
  R.TNAME = { d1: '다음 날', d3: '3일 뒤', w1: '1주 뒤', w2: '2주 뒤', m: '매달 초 (홀수 달)', m2: '매달 초 (짝수 달)', birth: '생일', hol: '명절', year: '연말' };
  R.REPLY.forEach(function (r) { if (r.k !== 'none') R.TNAME['r_' + r.k] = '답장: ' + r.n; });

  // ── 저장 ──
  R.load = function () { try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); d.people = d.people || []; d.tpl = d.tpl || {}; return d; } catch (e) { return { people: [], tpl: {} }; } };
  R.save = function (d) { localStorage.setItem(KEY, JSON.stringify(d)); };
  R.me = function (v) { try { if (v) localStorage.setItem(ME, v); return localStorage.getItem(ME) || ''; } catch (e) { return v || ''; } };

  // ── 날짜 ──
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function pd(s) { var a = String(s || '').split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function add(s, n) { var d = pd(s); d.setDate(d.getDate() + n); return ymd(d); }
  R.ymd = ymd; R.add = add; R.today = function () { return ymd(new Date()); };
  R.diff = function (a, b) { return Math.round((pd(b) - pd(a)) / 864e5); };
  R.md = function (s) { var d = pd(s); return (d.getMonth() + 1) + '/' + d.getDate(); };

  // ── 문구 채우기 ──
  R.tpl = function (data, rel, k) { var t = data && data.tpl && data.tpl[rel + '.' + k]; return t != null && t !== '' ? t : ((R.T0[rel] || R.T0.hyung)[k] || ''); };
  R.callName = function (p) { var n = String(p.name || '').trim(); if (p.rel === 'dong' && /^[가-힣]{3}$/.test(n)) n = n.slice(1); return n; };
  R.honor = function (p) { return p.rel === 'hyung' ? (p.call || '형님') : p.rel === 'ceo' ? '대표님' : p.rel === 'cust' ? '고객님' : ''; };
  R.fill = function (t, p, ex) { ex = ex || {}; var m = new Date().getMonth() + 1;
    return String(t || '').replace(/\{이름\}/g, R.callName(p)).replace(/\{호칭\}/g, R.honor(p)).replace(/\{곳\}/g, p.place || '그 자리')
      .replace(/\{이야기\}/g, p.story || '여러 가지').replace(/\{나\}/g, p.who || R.me() || '').replace(/\{달\}/g, ex.month || m).replace(/\{명절\}/g, ex.hol || '명절')
      .replace(/\s+–\s*$/, '').replace(/  +/g, ' ').trim(); };

  // ── 답장 유형 추천 (규칙, AI 없음) ──
  R.guess = function (txt) { var s = String(txt || ''), best = null, bn = 0, ORDER = ['bad', 'ask', 'meet', 'intro', 'good', 'busy', 'thanks'];
    if (!s.trim()) return null;
    ORDER.forEach(function (k) { var r = R.REPLY.filter(function (x) { return x.k === k; })[0], n = 0; r.w.forEach(function (w) { if (s.indexOf(w) >= 0) n++; }); if (n > bn) { bn = n; best = k; } });
    return best || 'thanks'; };

  // ── 이 사람에게 지금 보낼 것 ──
  // 반환: [{k:보낸 표시 키, t:문구 종류, n:이름표, date, late:늦은 날수, ex}]
  R.due = function (p, today) { today = today || R.today(); var out = [], dn = p.done || {}, sh = p.shift || 0;
    if (p.stop || !p.met) return out;
    // 1) 처음 순서: 날짜가 지난 것 중 가장 늦은 단계 하나만 (앞 단계는 건너뜀)
    var last = -1; R.STEPS.forEach(function (s, i) { if (dn[s.k]) last = i; });
    var cand = null; R.STEPS.forEach(function (s, i) { if (i <= last) return; var dt = add(p.met, s.d + sh); if (dt <= today) cand = { s: s, dt: dt }; });
    if (cand) out.push({ k: cand.s.k, t: cand.s.k, n: cand.s.n, tip: cand.s.tip, date: cand.dt, late: R.diff(cand.dt, today) });
    // 2) 매달 초: 2주 단계가 끝났거나 지난 뒤, 그 달 1~10일
    var w2 = add(p.met, 14 + sh), d = pd(today), first = ymd(new Date(d.getFullYear(), d.getMonth(), 1)), mk = 'm' + today.slice(0, 7);
    if (!cand && first > w2 && (dn.w2 || today > add(w2, 7)) && d.getDate() <= 10 && !dn[mk] && !(p.paused && p.paused >= today))
      out.push({ k: mk, t: (d.getMonth() % 2 ? 'm2' : 'm'), n: (d.getMonth() + 1) + '월 안부', tip: '정기 안부', date: first, late: 0, ex: { month: d.getMonth() + 1 } });
    // 3) 생일: 하루 전 ~ 이틀 뒤
    if (/^\d{2}-\d{2}$/.test(p.birth || '')) { var bd = today.slice(0, 4) + '-' + p.birth, bk = 'b' + today.slice(0, 4);
      if (!dn[bk] && R.diff(bd, today) >= -1 && R.diff(bd, today) <= 2) out.push({ k: bk, t: 'birth', n: '생일 (' + R.md(bd) + ')', tip: '생일 축하', date: bd, late: 0 }); }
    // 4) 명절: 3일 전 ~ 당일 (만난 날 이후 명절만)
    R.HOL.forEach(function (h) { var x = R.diff(h.d, today); if (x >= -3 && x <= 0 && p.met < h.d && !dn['h' + h.d]) out.push({ k: 'h' + h.d, t: 'hol', n: h.n + ' 인사 (' + R.md(h.d) + ')', tip: '명절 인사', date: add(h.d, -3), late: 0, ex: { hol: h.n } }); });
    // 5) 연말: 12월 24~31일
    if (today.slice(5) >= '12-24' && p.met < today.slice(0, 4) + '-12-01' && !dn['y' + today.slice(0, 4)]) out.push({ k: 'y' + today.slice(0, 4), t: 'year', n: '연말 인사', tip: '한 해 감사', date: today.slice(0, 4) + '-12-24', late: 0 });
    return out; };
  // 다음 예정 (목록에 「다음: …」)
  R.next = function (p, today) { today = today || R.today(); if (p.stop) return '멈춤'; var dn = p.done || {}, sh = p.shift || 0, last = -1;
    R.STEPS.forEach(function (s, i) { if (dn[s.k]) last = i; });
    for (var i = last + 1; i < R.STEPS.length; i++) { var dt = add(p.met, R.STEPS[i].d + sh); if (dt > today) return R.STEPS[i].n + ' (' + R.md(dt) + ')'; }
    var d = pd(today); return '매달 초 안부 (' + (d.getMonth() + 2 > 12 ? 1 : d.getMonth() + 2) + '/1)'; };
  R.todayList = function (data, today) { var L = []; (data || R.load()).people.forEach(function (p) { R.due(p, today).forEach(function (x) { L.push({ p: p, x: x }); }); }); return L; };
  R.todayCount = function () { try { return R.todayList().length; } catch (e) { return 0; } };
  window.DECO_REL = R;
})();
