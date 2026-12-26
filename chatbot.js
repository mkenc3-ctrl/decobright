// 손님용 상담 챗봇 (질문 단추형, AI 없음 — 정해 둔 답만 보여 줌)
// 답 내용: e모델하우스 자주 묻는 질문 · 자주 쓰는 답장(common.js) · 가격표(prices-default.js) · 회사 정보 설정
// 사장님이 「챗봇 질문·답 고치기」(botedit.html)에서 고친 내용은 서버 pub/bot 에 올라가고, 손님 화면이 읽어 덮어씀
// 붙이는 법: <script src="chatbot.js" data-bottom="130"></script>  (data-bottom = 아래 고정 막대 높이, px)
//            data-cust-only : 주소에 c=1 이 있을 때만 · data-noui : 기본 질문 목록만 만들고 화면은 안 띄움 (고치기 화면용)
(function () {
  var me = document.currentScript;
  var D = window.DECO || {}, S = {};
  try { S = D.settings ? D.settings() : {}; } catch (e) {}
  var KAKAO = S.kakaoCh || 'http://pf.kakao.com/_NHdxnn/chat', PHONE = S.phone || '010-5854-2143',
    AREA = S.areaTxt || '부산 · 창원 · 경남 전 지역', BLOG = S.blogUrl || 'https://blog.naver.com/decobright', CO = S.company || '데코브라이트';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function man(n) { return (n / 10000).toLocaleString('ko-KR') + '만원'; }
  // 사장님이 쓴 글 → 화면용: 줄바꿈, **굵게**, {지역}{전화}{회사}
  function txt(t) { return esc(String(t || '').replace(/\{지역\}/g, AREA).replace(/\{전화\}/g, PHONE).replace(/\{회사\}/g, CO)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
  function pkgs() { var L = []; try { L = D.pkgs ? D.pkgs() : (window.DECO_PKGS0 || []); } catch (e) { L = window.DECO_PKGS0 || []; }
    return L.filter(function (p) { return p.price && !p.hide && !p.ad && p.id !== 'p6'; }); }
  var hasCalc = !!document.getElementById('pk');
  function talk(msg) { var tn = String(PHONE).replace(/[^\d]/g, '');
    return msg + '<div class="cb-go"><a class="kk" href="' + esc(KAKAO) + '" target="_blank" rel="noopener">💬 카톡 상담</a>' + (tn ? '<a class="tl" href="tel:' + tn + '">📞 ' + esc(PHONE) + '</a>' : '') + '</div>'; }

  // ── 자동으로 만드는 답 (가격표·추가 상품·회사 정보에서 가져옴) ──
  var AUTO = {
    price: { d: '가격표의 패키지 이름과 금액을 자동으로 보여 줍니다.', f: function () { var P = pkgs(); if (!P.length) return txt('집 크기와 원하시는 조명에 따라 금액이 달라집니다. 천장 사진과 평수를 보내 주시면 바로 견적 드립니다.');
      return '<b>패키지 가격</b> <small>(부가세 별도)</small><ul>' + P.map(function (p) { return '<li>' + esc(p.name) + (/^p[1-5]$/.test(p.id) ? ' <i>PVC몰드</i>' : '') + ' — <b>' + man(p.price) + '</b></li>'; }).join('') + '</ul>' +
        (hasCalc ? '이 화면 위쪽에서 패키지와 항목을 고르면 예상 금액이 바로 나옵니다.' : '<a href="calc.html">견적 계산기</a>에서 골라 보시면 예상 금액이 바로 나옵니다.') +
        '<br><small>실측 후 천장 구조·배선·실링팬 모델에 따라 금액이 달라질 수 있습니다.</small>'; } },
    wall: { d: '추가 상품의 도배 금액을 자동으로 보여 줍니다.', f: function () { var A = window.DECO_ADDONS, R = A ? A.rows.filter(function (r) { return /도배/.test(r[0]); }) : [];
      return '패키지 금액에는 <b>도배가 들어 있지 않습니다</b> (도배 별도).' + (R.length ? '<ul>' + R.map(function (r) { return '<li>' + esc(r[0]) + ' — <b>' + esc(r[1]) + '</b></li>'; }).join('') + '</ul><small>부가세 별도</small>' : ''); } },
    mold: { d: '추가 상품의 무몰딩 변경 금액을 자동으로 보여 줍니다.', f: function () { var A = window.DECO_ADDONS, n = A && A.note ? A.note : null;
      return '패키지는 기본이 <b>PVC몰드</b>(우물등박스) 방식입니다.<br>몰딩 없이 깔끔한 <b>무몰딩</b>(라운드·직각 목공)으로 바꾸시면 ' + (n ? '<b>' + esc(n[0].replace(/^.*?(\+?\d+만원).*$/, '$1')) + '</b>이 추가됩니다 <small>(부가세 별도)</small>.' : '금액이 추가됩니다.') + '<br>요즘 트렌드 시공은 무몰딩으로 합니다.'; } },
    case: { d: 'e모델하우스와 블로그 바로가기를 보여 줍니다.', f: function () { return '실제 시공한 집은 아래에서 보실 수 있습니다.<br><a href="emodel.html?c=1">e모델하우스 둘러보기 ›</a><br><a href="' + esc(BLOG) + '" target="_blank" rel="noopener">블로그 시공 사례 ›</a><br>마음에 드는 사진을 보내 주시면 같은 느낌으로 견적 드립니다.'; } },
    talk: { d: '카톡 상담·전화 버튼을 보여 줍니다.', f: function () { return talk(txt('편하신 방법으로 연락 주세요. 천장 사진과 평수를 보내 주시면 더 빠릅니다.')); } }
  };
  // ── 기본 질문과 답 ── (k: 손님이 쓸 만한 낱말, a: 답 글, auto: 자동 답)
  var T0 = [
    { id: 'price', q: '가격이 궁금해요', k: ['가격', '얼마', '금액', '비용', '견적', '패키지', '만원', '비싸', '싸'], auto: 'price' },
    { id: 'days', q: '공사는 며칠 걸려요?', k: ['며칠', '기간', '시간', '하루', '이틀', '오래', '언제 끝', '걸려'],
      a: '보통 30평대 아파트 기준 **하루**(아침 8시 ~ 오후) 안에 끝납니다.\n우물 목공(천장 모양 새로 만들기)이 있으면 **이틀 정도** 걸립니다.\n목수 작업 → 전기 작업 → 도배 마무리 순서로 하고, 끝나면 청소까지 해 드립니다.' },
    { id: 'area', q: '시공 지역은 어디예요?', k: ['지역', '어디', '부산', '창원', '김해', '양산', '경남', '울산', '출장', '멀'],
      a: '**{지역}** 시공합니다.\n그 밖의 지역은 카톡이나 전화로 물어봐 주세요.' },
    { id: 'visit', q: '실측 방문은 어떻게 해요?', k: ['실측', '방문', '와서', '보러', '측정', '견적 받'],
      a: '정확한 견적을 위해 **무료로 실측 방문**을 해 드립니다.\n편하신 날짜와 시간을 알려 주시면 맞춰 찾아뵙고, 20~30분 정도 걸립니다. 일요일은 쉽니다.' },
    { id: 'as', q: 'A/S는 어떻게 돼요?', k: ['as', 'a/s', '에이에스', '고장', '하자', '보증', '수리', '깜빡', '꺼져'],
      a: '시공 부위 하자는 **1년 동안 무상**으로 점검·보수해 드립니다.\n제품 자체 고장은 제조사 보증을 따릅니다.\n조명이 깜빡이거나 꺼지면 사진과 함께 연락 주세요.' },
    { id: 'wall', q: '도배도 해 주나요?', k: ['도배', '벽지', '실크', '디아망', '합지'], auto: 'wall' },
    { id: 'mold', q: 'PVC몰드랑 무몰딩 차이는?', k: ['무몰딩', '몰드', 'pvc', '목공', '라운드', '직각', '몰딩'], auto: 'mold' },
    { id: 'live', q: '살면서도 공사돼요?', k: ['살면서', '거주', '이사', '가구', '짐'],
      a: '네, 살고 계신 집에서도 합니다.\n공사하는 곳 아래 가구는 미리 옮기거나 덮어서 보호합니다.' },
    { id: 'fan', q: '실링팬 달면 천장 괜찮아요?', k: ['실링팬', '팬', '선풍기', '보강', '무거'],
      a: '실링팬 자리는 **천장을 보강한 뒤** 답니다.\n보강이 필요한지는 현장 확인 때 알려 드립니다.' },
    { id: 'color', q: '빛 색을 바꿀 수 있나요?', k: ['색', '빛', '전구색', '주백색', '주광색', '밝기', '디밍'],
      a: '색을 바꾸는 조명을 쓰면 스위치로 하얀 빛·중간 빛·따뜻한 빛을 바꿀 수 있습니다.\n제품에 따라 다르니 상담 때 말씀해 주세요.' },
    { id: 'elec', q: '전기요금 많이 나와요?', k: ['전기요금', '전기세', '요금', '전력', '전기료'],
      a: 'LED 조명을 쓰기 때문에 전기 사용량이 크지 않습니다.' },
    { id: 'pay', q: '계약은 어떻게 해요?', k: ['계약', '계약금', '입금', '결제', '카드', '계좌', '예약'],
      a: '실측 후 견적을 확인하시고, **계약금 입금 후 시공 날짜가 확정**됩니다.\n결제 방법은 상담 때 안내해 드립니다.' },
    { id: 'case', q: '시공 사례 보고 싶어요', k: ['사례', '사진', '후기', '블로그', '보고 싶', '모델하우스', '실제'], auto: 'case' },
    { id: 'talk', q: '사장님과 직접 상담', k: ['상담', '연락', '전화', '카톡', '문의', '사람', '사장'], auto: 'talk' }
  ];
  window.DECO_BOT0 = T0; window.DECO_BOT_AUTO = AUTO;
  // 고친 내용 합치기: ed = { items: { id: { q, k, a, hide } }, extra: [ { id, q, k, a } ] }
  function merge(ed) { ed = ed || {}; var I = ed.items || {};
    var L = T0.map(function (x) { var o = I[x.id] || {}; return { id: x.id, q: o.q || x.q, k: o.k && o.k.length ? o.k : x.k, a: o.a != null && o.a !== '' ? o.a : x.a, auto: (o.a != null && o.a !== '') ? null : x.auto, hide: !!o.hide }; });
    (ed.extra || []).forEach(function (x) { if (x && x.q && x.a) L.splice(L.length - 1, 0, { id: x.id, q: x.q, k: x.k || [], a: x.a, hide: !!x.hide }); });
    return L.filter(function (x) { return !x.hide; }); }
  window.DECO_BOT_MERGE = merge;

  // ── 손님이 직접 쓴 글 알아듣기 ── (띄어쓰기·흔한 오타 무시. 찾는 낱말 + 말투 규칙으로 점수를 매겨 가장 높은 답)
  var TYPO = [[/[실시씰][링린]\s*[팬펜]/g, '실링팬'], [/피브이씨|피비씨/g, 'pvc'], [/깜박/g, '깜빡'], [/엘이디/g, 'led'], [/에이에스|a\/s/g, 'as'], [/카카오톡|카톡/g, '카톡'], [/벽찌/g, '벽지'], [/올수리/g, '전체공사'], [/리뷰/g, '후기']];
  function norm(t) { t = String(t || '').toLowerCase(); TYPO.forEach(function (r) { t = t.replace(r[0], r[1]); }); return t.replace(/[\s.,?!~'"·…ㅋㅎㅠㅜ]+/g, ''); }
  // 여러 뜻으로 쓰이는 낱말은 1점만 (이것 하나만으로는 답하지 않음)
  var WEAK = ['사람', '어디', '실제', '사장', '싸', '색', '멀'];
  // 우리가 하지 않는 일·개인 일정·취소·세금 등은 짐작하지 않고 사장님께 넘김
  var PASS = /에어컨|욕실|화장실|(?:^|[^스])타일|줄눈|곰팡이|베란다|콘센트|손잡이|이삿짐|이사업체|세탁기|커피|컴퓨터|정수기|가전|장판|마루|싱크|샷시|샤시|창문|창호|방충망|커튼|블라인드|페인트|보일러|환풍|누수|수도|배관|도어락|현관문|붙박이|가구제작|못박|날씨|비와요|비오나|주식|로또|매매|(아파트|집)시세|이력서|맛집|벽걸이|변기|하수구|문닫|방문(닫|잠|열)|방문손|올수리해|집팔|집을사|전세|월세|옆집|윗집|아랫집|이웃|취소|환불|돌려(줘|주)|세금계산서|현금영수증|구인|직원구|채용|알바|사장님?(집|나이|이름)|(우리집?|저희집?|제|내)(시공|공사|예약|방문|실측)?(날짜|일정(?!도)|언제|몇시)|(날짜|일정(?!도)|시간)(를|을|좀)?(바꿔|바꾸|변경|미뤄|미루|옮)|언제로잡/;
  // 부산·경남에서 손님이 자주 쓸 곳 이름과 물어볼 만한 다른 지역
  var PLACE = /거제|김해|양산|진주|통영|울산|밀양|사천시|함안|경남고성|창녕|마산|진해|부산|창원|기장|거창|합천|하동|남해|산청|함양|의령|장유|웅상|물금|명지|정관|해운대|동래|서면|사상|사하구|연산|수영구|남구|북구|금정|영도|강서|성산구|의창|경주|포항|대구|서울|대전|광주|인천|경기도|제주|전주|여수|순천|강원|충청|전라|경북/;
  var SAY = {
    price: /얼마(?!나|정도걸|걸|동안)|얼만|(얼마|어느)정도(들|해|하|예상)|\d+평[^?]{0,8}(들어|들까|드나|드는)|가격|금액|비용|견적(?!받으러|내러)|예산|저렴|비싸|비싼|싼|싸(요|게|나)|만원|돈차이|할인|부가세|총액|단가|시세|추가금|추가비|네고|깎아|돈[^?]{0,3}(많이|얼마)|기본형/,
    days: /며칠|몇일|얼마(나|정도)?걸|얼마동안|(하루|이틀|오전|오후|저녁|당일|주말)[^?]{0,6}(끝|충분|되|돼|완료|마무리)|언제끝|몇시(부터|에)?(시작|와|오)|오래(하|걸)|(공사|시공|작업)(기간|시간)|빨리끝|몇시간|며칠|언제(쯤)?(마무리|완료)|몇시(쯤|에|까지)?끝|반나절|한나절|(점심|저녁|오후|밤)[^?]{0,3}(전|까지)[^?]{0,3}끝|(하루|이틀|사흘)(면|만|넘)/,
    area: /(까지)?(와주시|오시|오나|다니|출장)[^?]{0,3}(나|요|죠|세)|(어느|어떤|무슨)(동네|지역)|(시공|서비스|가능)[^?]{0,4}지역|(까지)(와|오|가|되|돼|해)|먼(데|곳)|가주시/,
    visit: /실측|방문|(보러|재러|측정하러|내러|보시러)|재(주시|어주|가시)|(와|오셔)서[^?]{0,3}(봐|보|재)|오셔서|사이즈재/,
    as: /(불|등|조명|전등|led|스위치)[^?]{0,6}(안들어|안켜|안와|안되|안돼|나갔|꺼져|꺼졌|나가|반응)|깜빡|고장|(불|등|조명|전등)[^?]{0,6}(고쳐|죽)|책임|벌어|떨어졌|깨졌|갈라|as보|지지직|전구[^?]{0,4}(나가|나갔|갈)|무상|보증|^as|as(기간|되|돼|몇|는|가|해|요)|(리모컨|리모콘|스위치)[^?]{0,6}(안|고장|반응)|하자|(문제|이상)[^?]{0,3}(생기|있으|나면)|수리/,
    wall: /도배|벽지|천장지|실크|합지|디아망/,
    mold: /몰딩|몰드|pvc|목공|목수|라운드|직각|둥글|모서리|우물(천장|등|목공)|등박스|평평|간접(등|조명)/,
    live: /(살고|살면|거주|사는집|사는중|입주)|지저분|더러|사람[^?]{0,3}있|(짐|살림|살림살이)(이|은)?많|(짐|가구|살림|소파|침대|냉장고|장롱|티비|tv)[^?]{0,6}(빼|옮|치|그대로|어떻|어떡|덮)|먼지|시끄|소음|이사(전|후|오기|가기)|(아기|아이|애기|애들|강아지|고양이)[^?]{0,10}(있|괜찮)|집에있어도|집[^?]{0,3}(비워|비우|나가)/,
    fan: /실링팬|선풍기|천(장|정)에?팬|팬[^?]{0,6}(달|설치|보강|흔들|떨어|소리|소음|무게|버티|안전)|날개/,
    color: /(노란|하얀|따뜻|흰|주황|하얗)[^?]{0,4}(색|빛|불)|(빛|불|불빛|조명|전구|등)[^?]{0,3}색|밝기|세기|부시|부신|눈부|디밍|(너무)?밝(으면|게|은)|어둡|은은|분위기|색(깔|상)?(조절|변환|변경|바꾸|바꿀|온도)|[23세]색|색[^?]{0,2}바뀌|전구색|주백색|주광색/,
    elec: /전기(요금|세|료|값|비)|전력|전기[^?]{0,4}(먹|나와|나오|많이|덜|적게|써|쓰|아끼|절약)|소비전력|관리비/,
    pay: /계약|예약금|현금|입금|잔금|선금|선불|후불|착수금|결제|카드(받|돼|되|로|가능|결제)|할부|무이자|완납|중도금|계좌|이체|예약(하|은|방법)|날짜[^?]{0,3}(잡|정하|예약|비어|비었|있)|(이번|다음)(주|달)[^?]{0,6}(가능|되|돼|비어|자리)|돈[^?]{0,3}(언제|드려|드리|내)/,
    'case': /사례|후기|블로그|인스타|유튜브|모델하우스|포트폴리오|(전후|완성|다른집|했던|하신|실제로?한)[^?]{0,6}(사진|모습|집|곳)|(시공|작업)(한|했|전후|완료)?[^?]{0,2}(사진|모습)|(사진|모습|집들)[^?]{0,5}(보여|보고|볼|있)|실제로(보|볼)|구경|한집|(시공|작업)하신집|같은아파트|하신적/,
    talk: /통화|전화|연락처|카톡|톡(드|보|주|해|으로)|번호[^?]{0,3}(뭐|알|좀)|상담(원|사|하|받|가능|좀)|(사장|직원|사람|담당)[^?]{0,4}(연결|바꿔|불러|답|얘기|이야기|말)|문의|직접(물어|이야기|얘기|상담)/
  };
  // 점수표 — 확실하면 답, 애매하면 비슷한 질문 둘까지 골라 보게 함
  function pick(L, t, near) { var s = norm(t), best = null, bn = 0; if (!s) return near ? [] : null;
    var d0 = {}; T0.forEach(function (x) { d0[x.id] = x.k; });
    var sc = L.map(function (x) { var n = 0, own = 0, base = d0[x.id];
      (x.k || []).forEach(function (w) { var k = norm(w); if (!k || s.indexOf(k) < 0) return;
        if (!base || base.indexOf(w) < 0) { own += k.length + 2; return; }              // 사장님이 직접 넣은 낱말은 늘 우선
        n += WEAK.indexOf(k) >= 0 ? 1 : Math.max(2, k.length); });
      if (base && SAY[x.id] && SAY[x.id].test(s)) n += 4;
      return { x: x, n: n, own: own }; });
    var mine = sc.filter(function (c) { return c.own; }).sort(function (a, b) { return (b.own + b.n) - (a.own + a.n); })[0]; if (mine && !near) return mine.x;
    if (PASS.test(s)) return near ? [] : null;
    if (PLACE.test(s)) sc.forEach(function (c) { if (c.x.id === 'area') c.n += 3; });
    // 금액을 물으면: 도배·몰딩·전기요금·계약금·실측비는 그 답, 나머지(실링팬 얼마·부산 얼마)는 가격 답
    var money = SAY.price.test(s), keep = { price: 1, wall: 1, mold: 1, elec: 1, pay: 1, visit: 1, as: 1 };
    if (near) return sc.filter(function (c) { return c.n > 0; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 2).map(function (c) { return c.x; });
    sc.forEach(function (c) { var n = c.n; if (money && !keep[c.x.id]) n -= 6; if (c.x.id === 'price') n = Math.min(n, 5); if (n > bn && n >= 2) { bn = n; best = c.x; } else if (n === bn && best && (best.id === 'price' || best.id === 'area' && c.x.id === 'visit')) best = c.x; });
    return best; }
  window.DECO_BOT_PICK = pick;
  if (me && me.hasAttribute('data-noui')) return;
  if (me && me.hasAttribute('data-cust-only') && !/[?&]c=1\b/.test(location.search)) return;
  var BOT = parseInt(me && me.getAttribute('data-bottom'), 10) || 20;

  // 고친 내용: ① 이 기기에 사장님이 저장한 것 ② 손님 기기에 받아 둔 것 → 서버에서 새로 받아 덮어씀
  var ED = null, AT = 0;
  try { var pub = JSON.parse(localStorage.getItem('deco-pub') || '[]').filter(function (x) { return x && x.id === 'bot'; })[0]; if (pub && pub.ed) { ED = pub.ed; AT = pub.at || 0; } } catch (e) {}
  if (!ED) try { var ca = JSON.parse(localStorage.getItem('deco-pubbot') || 'null'); if (ca && ca.ed) { ED = ca.ed; AT = ca.at || 0; } } catch (e) {}
  var T = merge(ED);
  function ans(x) { return x.auto && AUTO[x.auto] ? AUTO[x.auto].f() : (x.id === 'talk' ? talk(txt(x.a)) : txt(x.a)); }
  function find(t) { return pick(T, t); }

  // ── 화면 ──
  var css = document.createElement('style');
  css.textContent = [
    '.cb-fab{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(' + BOT + 'px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;align-items:center;gap:7px;border:0;border-radius:999px;padding:12px 18px 12px 14px;font:inherit;font-size:16px;font-weight:800;color:#14213D;background:linear-gradient(115deg,#E3C35A 0%,#C9A227 55%,#9C7C14 100%);box-shadow:0 10px 26px rgba(10,18,38,.35);cursor:pointer}',
    '.cb-fab span{font-size:20px}',
    '.cb{position:fixed;right:max(12px,env(safe-area-inset-right,0px));bottom:calc(' + BOT + 'px + env(safe-area-inset-bottom,0px));z-index:61;width:min(390px,calc(100vw - 24px));height:min(600px,calc(100vh - ' + (BOT + 40) + 'px));display:flex;flex-direction:column;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 22px 60px rgba(10,18,38,.42);font-size:16px;color:#1F2433}',
    '.cb[hidden]{display:none}',
    '.cb-h{display:flex;align-items:center;gap:10px;padding:14px 14px 14px 16px;color:#fff;background:linear-gradient(115deg,#0A1226 0%,#1E3566 52%,#7A6224 100%)}',
    '.cb-h b{flex:1;font-size:17px}.cb-h small{display:block;font-size:12.5px;font-weight:500;color:#E3C35A;margin-top:2px}',
    '.cb-h button{border:0;background:rgba(255,255,255,.16);color:#fff;width:38px;height:38px;border-radius:50%;font-size:18px;cursor:pointer}',
    '.cb-m{flex:1;overflow-y:auto;padding:14px 12px;background:#F4F6FA;display:flex;flex-direction:column;gap:10px}',
    '.cb-b{max-width:88%;padding:11px 13px;border-radius:14px;line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}',
    '.cb-b.bot{align-self:flex-start;background:#fff;border:1px solid #E1E5EE;border-top-left-radius:4px}',
    '.cb-b.me{align-self:flex-end;background:#14213D;color:#fff;border-top-right-radius:4px}',
    '.cb-b ul{margin:6px 0;padding-left:18px}.cb-b li{margin:2px 0}.cb-b small{color:#6B7183}.cb-b i{font-style:normal;font-size:11.5px;font-weight:800;color:#8C6A1F;border:1px solid #B8963E;border-radius:3px;padding:0 4px}',
    '.cb-b a{color:#2A4A8C;font-weight:700}',
    '.cb-go{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.cb-go a{flex:1;min-width:120px;text-align:center;text-decoration:none;padding:10px;border-radius:10px;font-weight:800;font-size:15px}',
    '.cb-go .kk{background:#FEE500;color:#191919}.cb-go .tl{background:#14213D;color:#fff}',
    '.cb-n{display:flex;flex-direction:column;gap:6px;margin:8px 0}.cb-n button{font:inherit;font-size:15px;font-weight:700;text-align:left;padding:10px 12px;border-radius:10px;border:1px solid #D9C27A;background:#FBF5E2;color:#5C4A10;cursor:pointer}',
    '.cb-c{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px;background:#fff;border-top:1px solid #E1E5EE;max-height:132px;overflow-y:auto}',
    '.cb-c button{font:inherit;font-size:14.5px;font-weight:700;padding:8px 12px;border-radius:999px;border:1px solid #D9C27A;background:#FBF5E2;color:#5C4A10;cursor:pointer}',
    '.cb-f{display:flex;gap:6px;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid #E1E5EE}',
    '.cb-f input{flex:1;min-width:0;font:inherit;font-size:16px;padding:11px 12px;border:1px solid #D5DAE4;border-radius:10px}',
    '.cb-b.wait{color:#6B7183}.cb-b.wait::after{content:"";display:inline-block;width:1.2em;text-align:left;animation:cbd 1.2s steps(4) infinite}',
    '@keyframes cbd{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}',
    '.cb-b .ain{display:block;margin-top:6px;font-size:12.5px;color:#8A8F9C}',
    '.cb-f button{font:inherit;font-size:15px;font-weight:800;padding:0 16px;border:0;border-radius:10px;background:#14213D;color:#fff;cursor:pointer}'
  ].join('\n');
  document.head.appendChild(css);
  var fab = document.createElement('button'); fab.type = 'button'; fab.className = 'cb-fab'; fab.innerHTML = '<span aria-hidden="true">💬</span>AI 챗봇';
  var box = document.createElement('section'); box.className = 'cb'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', CO + ' AI 챗봇');
  box.innerHTML = '<div class="cb-h"><b>' + esc(CO) + ' AI 챗봇<small class="cb-st">자주 묻는 질문에 바로 답해 드려요</small></b><button type="button" class="cb-x" aria-label="닫기">✕</button></div>' +
    '<div class="cb-m" aria-live="polite"></div><div class="cb-c" role="group" aria-label="자주 묻는 질문"></div>' +
    '<form class="cb-f"><input type="text" placeholder="예: 도배도 해 주나요?" aria-label="질문 쓰기" maxlength="200"><button type="submit">묻기</button></form>';
  document.body.appendChild(fab); document.body.appendChild(box);
  var M = box.querySelector('.cb-m'), C = box.querySelector('.cb-c'), I = box.querySelector('input'), started = false, asked = {};
  function say(html, who) { var b = document.createElement('div'); b.className = 'cb-b ' + (who || 'bot'); b.innerHTML = html; M.appendChild(b); M.scrollTop = M.scrollHeight; }
  function chips() { C.innerHTML = T.filter(function (x) { return !asked[x.id] || x.id === 'talk'; }).map(function (x) { return '<button type="button" data-q="' + esc(x.id) + '">' + esc(x.q) + '</button>'; }).join(''); }
  function unsure(t) { var L = pick(T, t, true).filter(function (x) { return x.id !== 'talk'; });
    return (L.length ? '혹시 이 질문인가요?<div class="cb-n">' + L.map(function (x) { return '<button type="button" data-near="' + esc(x.id) + '">' + esc(x.q) + '</button>'; }).join('') + '</div>아니면 ' : '그 질문은 사장님이 직접 답해 드리는 게 정확합니다. ') + talk('카톡이나 전화로 물어봐 주세요.'); }
  function answer(x, shown) { say(esc(shown || x.q), 'me'); asked[x.id] = 1; setTimeout(function () { say(ans(x)); chips(); }, 250); }
  function open() { box.hidden = false; fab.hidden = true;
    if (!started) { started = true; say('안녕하세요, <b>' + esc(CO) + '</b> AI 챗봇입니다 😊<br>궁금한 것을 아래에서 누르거나 직접 써 주세요.<br><small>직접 쓴 질문은 답을 드리기 위해 하루 동안 저장됩니다. 이름·전화번호 같은 개인 정보는 쓰지 말아 주세요.</small>'); chips(); }
    setTimeout(function () { M.scrollTop = M.scrollHeight; }, 0); }
  fab.addEventListener('click', open);
  box.querySelector('.cb-x').addEventListener('click', function () { box.hidden = true; fab.hidden = false; fab.focus(); });
  C.addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (!b) return; var x = T.filter(function (t) { return t.id === b.dataset.q; })[0]; if (x) answer(x); });
  box.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var t = I.value.trim(); if (!t) return; I.value = '';
    if (/\d{6}\s*-?\s*[1-4]\d{6}/.test(t)) { say('주민등록번호 같은 개인 정보는 여기에 쓰지 말아 주세요.'); return; }
    if (AION && NAI < 10) return aiAsk(t);
    var x = find(t); if (x) answer(x, t);
    else { say(esc(t), 'me'); setTimeout(function () { say(unsure(t)); }, 250); } });
  M.addEventListener('click', function (e) { var b = e.target.closest('[data-near]'); if (!b) return; var x = T.filter(function (t) { return t.id === b.dataset.near; })[0]; if (x) answer(x); });

  // ── AI 답변 (사장님 컴퓨터가 켜져 있을 때만: 컴퓨터가 30초마다 「켜짐」 신호를 남김) ──
  var SB = 'https://dypvqgaayumrhaiphatu.supabase.co/rest/v1/records', SK = 'sb_publishable_5-LUZwZQ3VwBxDKDA_nJpw_ddF6QKdE',
    SH = { apikey: SK, Authorization: 'Bearer ' + SK, 'Content-Type': 'application/json' }, AION = false, NAI = 0;
  function chkAlive() { if (!window.fetch) return;
    fetch(SB + '?select=data&coll=eq.botq&id=eq.alive', { headers: SH }).then(function (r) { return r.ok ? r.json() : []; }).then(function (j) {
      var at = j && j[0] && j[0].data && j[0].data.at; AION = !!at && Math.abs(Date.now() - at) < 90e3;
      var st = box.querySelector('.cb-st'); if (st) st.textContent = AION ? '지금은 AI가 바로 답해 드려요' : '자주 묻는 질문에 바로 답해 드려요';
      I.placeholder = AION ? '무엇이든 물어보세요 (예: 30평 거실 얼마예요?)' : '예: 도배도 해 주나요?'; }).catch(function () {}); }
  chkAlive(); fab.addEventListener('click', chkAlive);
  function aiAsk(t) { say(esc(t), 'me'); NAI++;
    var b = document.createElement('div'); b.className = 'cb-b bot wait'; b.textContent = '답을 찾고 있어요 (10초쯤 걸려요)'; M.appendChild(b); M.scrollTop = M.scrollHeight;
    var id = 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t0 = Date.now(), done = false;
    function fin(html) { if (done) return; done = true; b.className = 'cb-b bot'; b.innerHTML = html; M.scrollTop = M.scrollHeight; chips(); }
    function fallback() { var x = find(t); fin(x ? ans(x) : unsure(t)); }
    fetch(SB + '?on_conflict=coll,id', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, SH), body: JSON.stringify([{ coll: 'botq', id: id, data: { q: t.slice(0, 300), at: t0, st: 'wait', pg: location.pathname.split('/').pop() } }]) })
      .then(function (r) { if (!r.ok) throw 0; poll(); }).catch(fallback);
    function poll() { if (done) return; if (Date.now() - t0 > 40e3) { AION = false; return fallback(); }
      setTimeout(function () { fetch(SB + '?select=data&coll=eq.botq&id=eq.' + id, { headers: SH }).then(function (r) { return r.ok ? r.json() : []; }).then(function (j) {
        var d = j && j[0] && j[0].data; if (d && d.st === 'done' && d.a) fin(txt(d.a) + '<span class="ain">AI 답변이라 틀릴 수 있어요. 정확한 금액·일정은 실측 후 안내해 드립니다.</span>');
        else if (d && /fail|late|busy/.test(d.st)) fallback(); else poll(); }).catch(poll); }, 2000); } }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) box.querySelector('.cb-x').click(); });

  // 서버에 올린 최신 질문·답 받기 (손님 기기). 사장님 기기에 저장된 것이 있으면 그걸 씀
  try { if (localStorage.getItem('deco-pub') && ED && AT) return; } catch (e) {}
  if (!window.fetch) return;
  fetch('https://dypvqgaayumrhaiphatu.supabase.co/rest/v1/records?coll=eq.pub&id=eq.bot&select=data', { headers: { apikey: 'sb_publishable_5-LUZwZQ3VwBxDKDA_nJpw_ddF6QKdE' } })
    .then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) { var x = rows && rows[0] && rows[0].data; if (!x || x._del || !x.ed || x.at === AT) return;
      try { localStorage.setItem('deco-pubbot', JSON.stringify({ at: x.at, ed: x.ed })); } catch (e) {}
      ED = x.ed; AT = x.at; T = merge(ED); if (started) chips(); }).catch(function () {});
})();
