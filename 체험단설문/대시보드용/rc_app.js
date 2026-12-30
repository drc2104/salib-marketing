// 체험단 관리 — 마케팅 대시보드 '리뷰·체험단' 탭 안에서 돈다(체험단설문/대시보드용_만들기.py 로 만듦, 직접 고치지 말 것).
window.RCROUTE = window.RCROUTE || {};
const rcView = () => { const h = decodeURIComponent((location.hash || '').slice(1)); return RCROUTE.view || (h.startsWith('reviews/') && h.slice(8)) || 'plan'; };
// 대시보드 안 주소(#)는 claude.ai 링크로 넘어가지 않아, 복사 문구는 대시보드 주소 + 찾아가는 길로 준다
const rcLink = (id) => `샐리브 마케팅 대시보드 → 리뷰·체험단 → 체험단 배정 → 관리번호 ${id} '설문 열기'\nhttps://claude.ai/artifact/KRmYZzQiVhdCNDrtQpeffG`;
const rcGo = (v) => { RCROUTE.view = v; try { dash.setLink('reviews/' + v); } catch (e) {} RCROUTE.route && RCROUTE.route(); };
document.getElementById('rc-root').addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  e.preventDefault(); rcGo(decodeURIComponent(a.getAttribute('href').slice(1)));
});

{
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { $('rc-toast').textContent = m; $('rc-toast').classList.add('on'); setTimeout(() => $('rc-toast').classList.remove('on'), 1600); };
  const copy = t => navigator.clipboard.writeText(t).then(() => toast('복사했어요'), () => toast('복사가 막혔어요. 길게 눌러 복사해 주세요'));
  const today = () => new Date().toLocaleDateString('sv');
  let db = null, panel = [], resp = {}, reviews = [], loaded = { p: false, r: false };
  let stat = null, camps = [], pcfg = {}, calM = null, pickEv = null, moreOpen = false, making = false, drag = null, hold = ''; // 일정·현황
  let gives = [], gWarn = '', gSure = null, gForm = {}; // 제공 기록(give/*): 누구에게 어떤 상품 몇 개, 리뷰 확인
  let sel = {}; // 체험단 배정 입력값 {pg, who, date, due, qty, memo, camp}
  const picked = new Set(), opened = new Set(); let show = '전체', sure = false; // 선택·펼침·보기 필터 (다시 그려도 유지)
  async function delIds(ids) {
    for (const id of ids) {
      try { await db.doc('data/rc/resp/' + id).delete(); await db.doc('data/rc/panel/' + id).delete(); picked.delete(id); }
      catch (e) { toast('삭제 실패: ' + (e.code || e.message)); return; }
    }
    toast(`${ids.length}건 삭제했어요`); sure = false; route(true);
  }
  // 선택 도구 줄: 전체 선택 · 선택 삭제(두 번 눌러 확인) · 시험 응답 전부 삭제
  function tools(ids, testIds, extra = '') {
    const all = ids.length && ids.every(i => picked.has(i)), n = ids.filter(i => picked.has(i)).length;
    return `<div class="tools"><label class="row" style="gap:6px;font-size:14px"><input type="checkbox" class="ck" id="all" ${all ? 'checked' : ''}>전체 선택</label>${extra}<span class="sp"></span>
      <button class="del ${sure ? 'sure' : ''}" id="delsel" ${n ? '' : 'disabled'}>${sure ? `정말 ${n}건 삭제?` : `선택 삭제 (${n})`}</button>
      <button class="del" id="deltest" ${testIds.length ? '' : 'disabled'}>시험 응답 전부 삭제 (${testIds.length})</button></div>`;
  }
  function bindTools(ids, testIds) {
    $('all').onchange = e => { ids.forEach(i => e.target.checked ? picked.add(i) : picked.delete(i)); sure = false; route(true); };
    $('delsel').onclick = () => { const x = ids.filter(i => picked.has(i)); if (!sure) { sure = true; return route(true); } delIds(x); };
    $('deltest').onclick = e => { if (e.target.dataset.s) return delIds(testIds); e.target.dataset.s = 1; e.target.classList.add('sure'); e.target.textContent = `정말 시험 응답 ${testIds.length}건 삭제?`; };
  }
  const onPick = (id, on) => { on ? picked.add(id) : picked.delete(id); sure = false; route(true); };

  // ── 데이터 ──
  async function boot() {
    reviews = window.RC_REVIEWS || [];
    db = await window.claude?.use?.('db');
    if (!db) { $('rc-app').innerHTML = '<h1>저장소에 연결할 수 없어요</h1><p class="sub">claude.ai에 로그인한 상태로 열어 주세요.</p>'; return; }
    const timer = setTimeout(() => { if (!loaded.p) toast('데이터를 아직 못 받았어요. 잠시 뒤 다시 보여 드릴게요'); }, 10000);
    db.collection('data/rc/panel').onSnapshot(s => { panel = s.docs.map(d => d.data()); if (!s.metadata.fromCache) { loaded.p = true; clearTimeout(timer); } route(true); }, e => toast('배정 목록 오류: ' + e.code));
    db.collection('data/rc/stat').onSnapshot(s => { stat = s.docs.find(d => d.id === 'latest')?.data() || null; route(true); }, e => toast('현황 오류: ' + e.code));
    db.collection('data/rc/camp').onSnapshot(s => { camps = s.docs.map(d => d.data()); route(true); }, e => toast('일정 오류: ' + e.code));
    db.collection('data/rc/give').onSnapshot(s => { gives = s.docs.map(d => d.data()); route(true); }, e => toast('제공 기록 오류: ' + e.code));
    db.collection('data/rc/cfg').onSnapshot(s => { hold = s.docs.find(d => d.id === 'hold')?.data()?.until || ''; pcfg = s.docs.find(d => d.id === 'plan')?.data() || {}; route(true); }, () => {});
    db.collection('data/rc/resp').onSnapshot(s => { resp = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); loaded.r = !s.metadata.fromCache || loaded.r; route(true); }, e => toast('응답 오류: ' + e.code));
  }
  let saving = Promise.resolve();
  const save = (id, data) => (saving = saving.then(() => db.doc('data/rc/resp/' + id).set(data)).catch(e => toast('저장 실패: ' + e.code)));

  // ── 화면 전환 (#admin #status #drafts #s-<관리번호>) ──
  let sv = null; // 진행 중인 설문 상태
  function route(fromData) {
    if (drag && fromData) return; // 끄는 중에는 다시 그리지 않는다(놓으면 그린다)
    const h = rcView();
    if (h.startsWith('s-')) { if (!fromData || !sv) survey(h.slice(2)); return; }
    sv = null; $('rc-foot').hidden = true;
    if (h !== 'plan') { if (pickEv) sel = {}; pickEv = null; document.querySelector('.sheet')?.remove(); }
    const tabs = [['plan', '일정 달력'], ['admin', '체험단 배정'], ['give', '체험단 기록'], ['status', '설문 현황'], ['drafts', '응답·초안']];
    $('rc-app').innerHTML = `<h3 class="rc-h">체험단 관리</h3><p class="sub">리뷰 현황 → 체험단 일정 → 배정 → 버튼만 눌러 응답 → 리뷰 초안. 사내 시험용.</p>
      <nav>${tabs.map(([k, t]) => `<a href="#${k}" ${k === h ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav><section id="v"></section>`;
    ({ plan, give, admin, status, drafts }[h] || plan)();
  }
  RCROUTE.route = route;

  // ── 일정·현황: 매일 새벽 수집한 리뷰 현황(stat/latest) → 분석 → 몰리지 않게 나눈 일정 제안 + 확정 일정(camp/*) ──
  const PKEYS = Object.keys(RC.PRODUCTS);
  const RP_short = n => String(n).replace(/^\d+ml\s*/, '').replace(/\s*요실금\s*팬티\s*/g, ' ').replace(/\s+/g, ' ').trim(); // 달력용 짧은 이름
  function plan() {
    const cfg = { ...RP.DEFAULT, ...pcfg }, td = today();
    if (!calM) calM = td.slice(0, 7);
    const an = stat ? RP.analyze(stat, cfg) : []; // 쿠팡 판매 페이지마다 따로 (상품별로 합치지 않음)
    const nm = p => RC.PRODUCTS[p]?.short || RP.NAMES[p] || p;
    const pgOf = c => (stat?.cp || []).find(x => x.id === c.pg);
    const short = c => RP_short(pgOf(c)?.name || c.name || nm(c.p));
    const revOf = c => c.rev || c.slots?.[0]?.rev || RP.suggestDue(c.date, c.pg, [], cfg);
    const dueOf = g => g.due || RP.addDays(g.date, cfg.useDays);
    // 일정 = 받는 사람 미정(계산한 추천 pro · 날짜를 잡아 둔 camp) → 배정(give). 화면에서는 추천·확정을 나누지 않는다(12-22 "복잡해")
    const fixed = camps.filter(c => c.st !== '취소' && !gives.some(g => g.camp === c.id)).map(c => ({ ...c, rev: revOf(c) }));
    const taken = fixed.concat(gives.map(g => ({ pg: g.pg, date: g.date, rev: g.rev || dueOf(g), st: '진행' })));
    const pro = stat ? RP.schedule(an, taken, td, cfg).filter(x => x.date > hold && !camps.some(c => c.id === x.id)) : [];
    // 한 번이라도 손대면 보이는 추천을 그 자리에 고정한다 — 하나 옮겼다고 나머지가 다시 배치되지 않게. 새 추천은 그 뒤 날짜에만 생긴다
    const freeze = but => {
      if (!pro.length) return;
      for (const { slots, ...c } of pro) if (c.id !== but) db.doc('data/rc/camp/' + c.id).set({ ...c, st: '확정' }).catch(e => toast('저장 실패: ' + e.code));
      db.doc('data/rc/cfg/hold').set({ until: pro[pro.length - 1].date }).catch(e => toast('저장 실패: ' + e.code));
    };
    const E = [];
    for (const [src, xs] of [['pro', pro], ['camp', fixed]]) for (const x of xs) E.push({ date: x.date, k: 'give', s: x.date < td ? 'late' : 'rec', src, x }); // 리뷰 날은 사람이 정해진 뒤에만 보인다
    for (const g of gives) {
      E.push({ date: g.sent || g.date, k: 'give', s: g.sent || g.rev ? 'done' : g.date < td ? 'late' : 'plan', src: 'give', x: g });
      E.push({ date: g.rev || dueOf(g), k: 'rev', s: g.rev ? 'done' : dueOf(g) < td ? 'late' : 'plan', src: 'give', x: g });
    }
    E.sort((a, b) => a.date.localeCompare(b.date) || (a.k === 'give' ? -1 : 1));
    const IC = { give: '🎁', rev: '✍️' }, ST = { rec: '사람 미정', plan: '배정됨', done: '끝남', late: '늦음' }, DW = ['일', '월', '화', '수', '목', '금', '토'];
    const dlabel = d => `${+d.slice(5, 7)}/${+d.slice(8)} (${DW[new Date(d + 'T00:00:00Z').getUTCDay()]})`;
    const ic = e => IC[e.k] + (e.s === 'done' ? '✓' : ''), name = e => `${e.x.who ? e.x.who + ' · ' : ''}${short(e.x)}`;
    const full = e => `${dlabel(e.date)} ${name(e)} ${e.k === 'give' ? '보내기' : '리뷰'} · ${ST[e.s]}`;
    const st = stat?.status || {}, cnt = t => an.filter(a => a.tier === t).length;
    const nextOf = id => E.find(e => e.k === 'give' && e.x.pg === id && e.date >= td && e.s !== 'done');
    const [Y, M] = calM.split('-').map(Number), start = RP.monday(`${calM}-01`);
    const row = x => {
      const lw = (stat.lows || []).filter(l => l.pg === x.id && l.d >= RP.addDays(td, -30)), nx = nextOf(x.id);
      return `<tr><td data-l="순위"><b class="rk">${x.rank}</b></td>
        <td data-l="판매 페이지"><a href="https://www.coupang.com/vp/products/${esc(x.id)}" target="_blank" rel="noopener"><b>${esc(x.name)}</b></a> <span class="sub rc-sm">${esc(x.구성 || '')} · ${esc(x.배송 || '')}${x.가격 ? ' · ' + x.가격.toLocaleString() + '원' : ''}</span>
          ${lw.map(l => `<span class="warn rc-sm" style="display:block">${esc(l.d.slice(5).replace('-', '/'))} ★${l.s} ${esc(l.t || '(글 없이 별점만)')}</span>`).join('')}</td>
        <td data-l="평점">${x.rating != null ? `<b class="${x.rating < cfg.goodRating ? 'warn' : ''}">★${x.rating}</b>` : '<span class="sub">–</span>'}</td>
        <td data-l="리뷰">${x.total ?? '–'}개 <span class="sub rc-sm">· 30일 ${x.n30 || 0}</span></td>
        <td data-l="이유" class="rc-sm">${esc(x.why.join(' · ') || '—')}</td>
        <td data-l="다음 제공" class="rc-sm">${nx ? `${esc(dlabel(nx.date))} <span class="pill ${nx.s}">${ST[nx.s]}</span>` : x.need ? '<span class="sub">대기</span>' : '—'}</td></tr>`;
    };
    const tierTable = t => { const xs = an.filter(a => a.tier === t); return xs.length ? `<table class="stack cp"><thead><tr><th>#</th><th>판매 페이지</th><th>평점</th><th>리뷰</th><th>이유</th><th>다음 제공</th></tr></thead><tbody>${xs.map(row).join('')}</tbody></table>` : '<p class="sub rc-sm">없음</p>'; };
    const rule = RP.tierRule(cfg);
    // 오늘 할 일: 줄마다 버튼 하나
    const todo = E.filter(e => e.src === 'give' ? e.date <= td && e.s !== 'done' && (e.k === 'give' || e.x.sent) : e.date <= RP.addDays(td, 3));
    window.RCTODO = todo.map(e => ({ date: e.date, late: e.s === 'late', t: e.src !== 'give' ? `${short(e.x)} 받을 사람 정하기` : e.k === 'give' ? `${String(e.x.who).replace(/님$/, '')}님에게 ${short(e.x)} 보내기` : `${String(e.x.who).replace(/님$/, '')}님 ${short(e.x)} 리뷰 확인` }));
    dispatchEvent(new Event('rc-todo'));
    const todoRow = e => { const n = RP.days(e.date, td), i = E.indexOf(e);
      const [t, b] = e.src !== 'give' ? [`${short(e.x)} 받을 사람 정하기`, '정하기'] : e.k === 'give' ? [`${String(e.x.who).replace(/님$/, '')}님에게 ${short(e.x)} 보내기`, '보냈어요'] : [`${String(e.x.who).replace(/님$/, '')}님 ${short(e.x)} 리뷰 확인`, '올라왔어요'];
      return `<div class="td"><span>${IC[e.k]} <b>${esc(t)}</b> <span class="rc-sm ${e.s === 'late' ? 'warn' : 'sub'}">${esc(dlabel(e.date))}${e.s === 'late' ? ` · ${Math.abs(n)}일 지남` : ''}</span></span><button class="${e.src === 'give' ? 'go' : 'ghost'}" ${e.src === 'give' ? 'data-do' : 'data-e'}="${i}">${b}</button></div>`; };
    const next = E.find(e => e.date > td && e.s !== 'done');
    const collect = RP.CHS.map(ch => `${ch} ${st[ch]?.state || '기록 없음'}`).join(' · '), bad = !stat || RP.CHS.some(ch => !/^정상/.test(st[ch]?.state || ''));
    $('v').innerHTML = `
      ${bad ? `<p class="warn rc-sm" style="margin:0 0 10px">${stat ? '리뷰 수집 확인 필요: ' + esc(collect) : '아직 새벽 수집 결과가 없어요.'}</p>` : ''}
      <h2 class="h2" style="margin-top:4px">할 일</h2>
      <div class="agenda">${todo.map(todoRow).join('') || `<p class="empty" style="padding:14px">지금 할 일이 없어요.${next ? ` 다음은 ${esc(full(next))}` : ''}</p>`}</div>

      <div class="calh"><button class="ghost" id="pm" aria-label="이전 달">‹</button><h2>${Y}년 ${M}월</h2><button class="ghost" id="nm" aria-label="다음 달">›</button></div>
      <p class="sub rc-sm" style="margin:6px 0 0">🎁 보내는 날 · ✍️ 리뷰 날<br><b>일정을 끌어서 다른 날로 옮기세요</b> (휴대폰은 꾹 눌러서) · 빈 날짜를 누르면 추가</p>
      <div class="legend rc-sm">${Object.keys(ST).map(k => `<span class="ev ${k}">${ST[k]}</span>`).join('')}</div>
      <div class="cal" id="cal"></div>
      <div class="mlist"><h3 class="h3">${M}월 일정</h3><div class="agenda">${E.filter(e => e.date.slice(0, 7) === calM).map(e =>
        `<button class="it" data-e="${E.indexOf(e)}"><b>${dlabel(e.date)}</b> ${ic(e)} ${esc(name(e))} <span class="pill ${e.s}">${ST[e.s]}</span></button>`).join('') || '<p class="empty" style="padding:14px">이 달에는 일정이 없어요.</p>'}</div></div>

      <details id="more" ${moreOpen ? 'open' : ''}><summary>상품별 리뷰 상황과 일정 기준 (평점 방어 ${cnt(1)} · 리뷰 부족 ${cnt(2)})</summary>
      ${stat ? `<p class="rc-sm" style="margin:8px 0 0">리뷰 수집 ${esc(stat.updated)} · ${esc(collect)}</p>` : ''}
      <ol class="rule rc-sm">${[1, 2, 3, 4].map(t => `<li><b>${RP.TIERS[t]}</b> — ${esc(rule[t])}</li>`).join('')}</ol>
      ${stat ? [1, 2, 3, 4].map(t => `<details class="tier" ${t === 1 ? 'open' : ''}><summary><span class="h3 t${t}">${t}. ${RP.TIERS[t]}</span> <span class="sub rc-sm">${cnt(t)}개</span></summary>${tierTable(t)}</details>`).join('') : ''}
      <details style="margin-top:14px"><summary>추천 기준 바꾸기</summary><div class="cfg" style="margin-top:8px">
        ${[['focus', '집중할 페이지 수'], ['pageMonth', '페이지당 30일 최대 리뷰'], ['pageGapDays', '같은 페이지 최소 간격(일)'], ['weekMax', '주당 최대 제공'], ['dayMax', '하루 리뷰 최대(전체)'], ['useDays', '제공→도착(일)'], ['goodRating', '목표 평점'], ['fewTotal', '리뷰 부족 기준(개 미만)'], ['targetTotal', '누적 리뷰 목표'], ['target30', '30일 새 리뷰 목표']].map(([k, t]) => `<label>${t}<input type="number" min="1" step="any" data-cfg="${k}" value="${cfg[k]}"></label>`).join('')}
        <button class="ghost" id="cfgsave">저장</button></div></details></details>`;
    // 달력
    let h = ['월', '화', '수', '목', '금', '토', '일'].map(d => `<div class="dw">${d}</div>`).join('');
    for (let i = 0; i < 42; i++) {
      const d = RP.addDays(start, i); // 늘 6주: 월말 일정을 다음 달로 끌 수 있게
      h += `<div class="day ${d.slice(0, 7) !== calM ? 'out' : ''} ${d === td ? 'today' : ''}" data-day="${d}"><span class="dn">${+d.slice(8)}</span>${E.filter(e => e.date === d).map(e =>
        `<button class="ev ${e.s}" data-e="${E.indexOf(e)}" title="${esc(full(e))}" aria-label="${esc(full(e))}">${ic(e)}<span class="t"> ${esc(name(e))}</span></button>`).join('')}</div>`;
    }
    $('cal').innerHTML = h;
    const open = o => { // 일정 창 열기: 입력값은 sel 에 둔다(다시 그려도 유지, 배정은 make 가 처리)
      const x = o.x; pickEv = { add: o.add, src: o.src, id: x?.id }; gWarn = '';
      sel = o.add ? { pg: an[0]?.id, date: o.add } : o.src === 'give' ? {} : { pg: x.pg, date: x.date, due: x.rev, camp: o.src === 'camp' ? x.id : '' };
      route(true);
    };
    const put = g => db.doc('data/rc/give/' + g.id).set(g).then(() => toast('저장했어요'), e => toast('저장 실패: ' + e.code));
    const sent = g => put({ ...g, sent: td });
    const reviewed = g => { put({ ...g, rev: td }); if (g.panel && resp[g.panel]) db.doc('data/rc/resp/' + g.panel).update({ used: true }).catch(() => {}); };
    const month = n => { calM = new Date(Date.UTC(Y, M - 1 + n, 1)).toISOString().slice(0, 7); route(true); };
    $('pm').onclick = () => month(-1); $('nm').onclick = () => month(1);
    $('more').ontoggle = () => { moreOpen = $('more').open; };
    $('cal').querySelectorAll('[data-day]').forEach(c => c.onclick = ev => { if (!ev.target.closest('[data-e]')) open({ add: c.dataset.day }); });
    $('v').querySelectorAll('[data-e]').forEach(b => b.onclick = () => open(E[+b.dataset.e]));
    $('v').querySelectorAll('[data-do]').forEach(b => b.onclick = () => { const e = E[+b.dataset.do]; (e.k === 'give' ? sent : reviewed)(e.x); });
    $('v').querySelector('#cfgsave').onclick = () => { const o = {}; $('v').querySelectorAll('[data-cfg]').forEach(i => o[i.dataset.cfg] = Math.max(1, +i.value || 1)); db.doc('data/rc/cfg/plan').set(o).then(() => toast('기준을 바꿨어요'), e => toast(e.code)); };
    // 끌어서 옮기기(구글 캘린더처럼): 마우스는 바로, 손가락은 꾹 눌러서. 스크롤·누르기는 그대로 된다
    const drop = (e, d) => {
      const x = e.x, n = RP.days(e.date, d);
      const no = d === e.date ? ' ' : e.src !== 'give' ? d < td && '지난 날짜로는 옮길 수 없어요' : e.s === 'done' && d > td ? '이미 끝난 일은 앞으로의 날짜로 옮길 수 없어요'
        : e.k === 'rev' ? d < (x.sent || x.date) && '리뷰 날은 보낸 날보다 빠를 수 없어요' : x.rev && d > x.rev && '보낸 날은 리뷰 날보다 늦을 수 없어요';
      if (no) { if (no !== ' ') toast(no); return; }
      const ok = () => toast(`${dlabel(d)}로 옮겼어요`), err = er => toast('저장 실패: ' + er.code);
      freeze(x.id);
      if (e.src !== 'give') {
        const { slots, ...c } = x;
        db.doc('data/rc/camp/' + x.id).set({ ...c, date: d, rev: RP.suggestDue(d, x.pg, taken.filter(t => t !== x).map(t => ({ pg: t.pg, due: t.rev })), cfg), n: 1, st: '확정' }).then(ok, err);
      } else db.doc('data/rc/give/' + x.id).set({ ...x, ...(e.k === 'rev' ? (x.rev ? { rev: d } : { due: d }) : e.s === 'done' ? { sent: d } : { date: d, due: RP.addDays(dueOf(x), n) }) }).then(ok, err); // 보낼 날을 옮기면 리뷰 날도 같은 만큼 따라간다
    };
    $('cal').addEventListener('touchmove', ev => { if (drag) ev.preventDefault(); }, { passive: false });
    $('cal').oncontextmenu = ev => { if (ev.target.closest('.ev')) ev.preventDefault(); };
    $('cal').onpointerdown = ev => {
      const b = ev.target.closest('[data-e]'); if (!b || ev.button || drag) return;
      const e = E[+b.dataset.e], touch = ev.pointerType !== 'mouse', x0 = ev.clientX, y0 = ev.clientY; let g = null, to = null;
      const at = (x, y) => {
        g.style.left = x + 'px'; g.style.top = y + 'px';
        const c = document.elementFromPoint(x, y)?.closest('.cal [data-day]') || null;
        if (c !== to) { to?.classList.remove('drop'); c?.classList.add('drop'); to = c; }
      };
      const begin = (x, y) => { drag = e; g = b.cloneNode(true); g.classList.add('drag'); $('rc-root').append(g); b.style.opacity = .3; at(x, y); };
      const hold = touch && setTimeout(() => begin(x0, y0), 350);
      const move = m => {
        if (m.pointerId !== ev.pointerId) return;
        if (!g && Math.hypot(m.clientX - x0, m.clientY - y0) > 6) { if (touch) return end(); begin(m.clientX, m.clientY); }
        if (g) at(m.clientX, m.clientY);
      };
      const end = u => {
        if (u?.pointerId !== undefined && u.pointerId !== ev.pointerId) return;
        clearTimeout(hold); EV.forEach(([k, f]) => document.removeEventListener(k, f));
        if (!g) return;
        g.remove(); drag = null;
        const stop = c => { c.stopPropagation(); c.preventDefault(); }; // 놓을 때 생기는 '누르기'로 창이 열리지 않게
        document.addEventListener('click', stop, true); setTimeout(() => document.removeEventListener('click', stop, true), 50);
        if (u?.type === 'pointerup' && to) drop(e, to.dataset.day);
        route(true);
      };
      const EV = [['pointermove', move], ['pointerup', end], ['pointercancel', end], ['keydown', k => { if (k.key === 'Escape') end(); }]];
      EV.forEach(([k, f]) => document.addEventListener(k, f));
    };
    // 일정 창
    document.querySelector('.sheet')?.remove();
    if (!pickEv) return;
    const x = pickEv.add ? null : { pro, camp: fixed, give: gives }[pickEv.src].find(c => c.id === pickEv.id);
    if (!pickEv.add && !x) { pickEv = null; sel = {}; return; }
    const el = document.createElement('div'); el.className = 'sheet';
    const inp = 'font:inherit;padding:10px;border:1.5px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)';
    const close = () => { pickEv = null; sel = {}; gWarn = ''; route(true); };
    const head = t => `<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b style="font-size:18px">${esc(t)}</b><button class="ghost" data-x>닫기</button></div>`;
    const on = (a, f) => el.querySelector(`[data-a=${a}]`)?.addEventListener('click', f);
    if (pickEv.src === 'give') {
      const step = x.rev ? 3 : x.sent ? 2 : 1, dt = (k, t, v) => `<label class="rc-sm">${t}<br><input type="date" data-k="${k}" value="${esc(v)}" style="${inp}"></label>`;
      el.innerHTML = `${head(`${x.who} · ${short(x)}`)}
        <p class="sub" style="margin:4px 0 12px">🎁 ${dlabel(x.sent || x.date)} ${x.sent ? '보냄 ✓' : '보낼 예정'} → ✍️ ${dlabel(x.rev || dueOf(x))} ${x.rev ? '리뷰 올라옴 ✓' : '리뷰 예정'}</p>
        <div class="row">${step === 1 ? '<button class="go" data-a="sent">🎁 보냈어요</button>' : step === 2 ? '<button class="go" data-a="rev">✍️ 리뷰 올라왔어요</button>' : '<b>모두 끝났어요</b>'}${x.panel && step < 3 ? '<button class="ghost" data-a="link">설문 링크 복사</button>' : ''}</div>
        <details><summary>날짜 고치기 · 삭제</summary><div class="row" style="align-items:end;margin-top:8px">${dt('date', '보낼 날', x.date)}${dt('due', '리뷰 올릴 날', dueOf(x))}${dt('sent', '실제 보낸 날', x.sent)}${dt('rev', '실제 올라온 날', x.rev)}</div>
        <p class="rc-sm" style="margin:6px 0">실제 날짜를 비우면 '아직 안 함'으로 돌아가요.</p><div class="row"><button class="ghost" data-a="save">고친 날짜 저장</button><button class="del" data-a="del">삭제</button></div></details>`;
      on('sent', () => { sent(x); close(); });
      on('rev', () => { reviewed(x); close(); });
      on('link', () => copy(rcLink(x.panel)));
      on('save', () => {
        const v = Object.fromEntries([...el.querySelectorAll('[data-k]')].map(i => [i.dataset.k, i.value]));
        if (!v.date || !v.due) { toast('보낼 날과 리뷰 올릴 날을 넣어 주세요'); return; }
        put({ ...x, ...v }); if (x.panel && resp[x.panel]) db.doc('data/rc/resp/' + x.panel).update({ used: !!v.rev }).catch(() => {}); close();
      });
      on('del', e => { if (!e.target.dataset.s) { e.target.dataset.s = 1; e.target.classList.add('sure'); e.target.textContent = '정말 삭제?'; return; } db.doc('data/rc/give/' + x.id).delete().then(() => toast('삭제했어요'), er => toast(er.code)); close(); });
    } else {
      const due = () => sel.date ? RP.suggestDue(sel.date, sel.pg, taken.filter(c => c !== x).map(c => ({ pg: c.pg, due: c.rev })), cfg) : '';
      sel.due ||= due();
      
      el.innerHTML = `${head(x ? short(x) : '일정 넣기')}
        ${x ? `<p class="sub rc-sm" style="margin:2px 0 8px">${esc(x.why || '')}</p>` : `<label class="rc-sm">상품 (급한 순)<br><select data-pg style="${inp};width:100%">${an.map(a => `<option value="${esc(a.id)}" ${a.id === sel.pg ? 'selected' : ''}>${a.rank}. ${esc(a.name)}${a.구성 ? ' · ' + esc(a.구성) : ''}</option>`).join('')}</select></label>`}
        <div class="row" style="margin:8px 0;align-items:end"><label class="rc-sm">받는 사람<br><input data-w value="${esc(sel.who || '')}" placeholder="이름 또는 별명" style="${inp};width:150px"></label>
        <label class="rc-sm">🎁 보낼 날<br><input type="date" data-d value="${esc(sel.date)}" style="${inp}"></label></div>
        <p class="sub rc-sm" style="margin:0 0 10px">✍️ 리뷰 날은 <b data-due>${sel.due ? dlabel(sel.due) : ''}</b>로 자동으로 잡혀요.</p>
        ${gWarn ? `<p class="warn rc-sm">${esc(gWarn)}</p>` : ''}
        <div class="row"><button class="go" id="mk">${gWarn ? '그래도 배정' : '배정하기'}</button><button class="ghost" data-a="save">사람은 나중에, 날짜만 저장</button>${x ? '<button class="del" data-a="del">빼기</button>' : ''}</div>`;
      const redo = () => { sel.due = due(); el.querySelector('[data-due]').textContent = sel.due ? dlabel(sel.due) : ''; };
      el.querySelector('[data-w]').oninput = e => { sel.who = e.target.value; };
      el.querySelector('[data-d]').onchange = e => { sel.date = e.target.value; redo(); };
      if (!x) el.querySelector('[data-pg]').onchange = e => { sel.pg = e.target.value; redo(); };
      const camp = c => db.doc('data/rc/camp/' + c.id).set(c).catch(e => toast('저장 실패: ' + e.code));
      on('save', () => {
        if (!sel.date || !sel.pg) { toast('상품과 날짜를 넣어 주세요'); return; }
        const { slots, ...c } = x || { id: `${sel.pg}-${sel.date}-u${Date.now().toString(36).slice(-3)}`, pg: sel.pg, p: pageNow()?.p, name: pageNow()?.name || '', why: '직접 추가' };
        freeze(x?.id); camp({ ...c, date: sel.date, rev: sel.due, n: 1, st: '확정' }); toast('저장했어요'); close();
      });
      on('del', () => { const { slots, ...c } = x; freeze(x.id); camp({ ...c, st: '취소' }); toast('뺐어요'); close(); });
    }
    el.querySelector('[data-x]').onclick = close;
    $('rc-root').append(el);
    if ($('mk')) $('mk').onclick = () => { if (!sel.date) { toast('보낼 날을 넣어 주세요'); return; } once(async () => { if (await make(pageNow(), cfg)) { freeze(x?.id); close(); } }); };
    function pageNow() { return an.find(a => a.id === sel.pg) || pgOf(sel); }
  }

  // ── 체험단 기록: 배정할 때 자동으로 쌓인다(12-22 "수기로 따로 입력하게 하지 말고 배정할 때 같이"). 여기서는 리뷰 올린 걸 확인만 누른다 ──
  function give() {
    const cfg = { ...RP.DEFAULT, ...pcfg }, td = today(), mon = td.slice(0, 7), pages = stat?.cp || [];
    const pname = g => pages.find(p => p.id === g.pg)?.name || g.name || g.pg;
    const qty = g => +g.qty || 1, used = gives.filter(g => g.date.slice(0, 7) === mon).length;
    const dueOf = g => g.due || RP.addDays(g.date, cfg.useDays);
    const lateBy = g => !g.rev && RP.addDays(dueOf(g), 3) < td ? Math.round((new Date(td) - new Date(dueOf(g))) / 864e5) : 0;
    const wait = gives.filter(g => !g.rev).length, late = gives.filter(lateBy).length;
    const list = gives.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.id > a.id ? 1 : -1));
    const ALL = RC.draftAll(Object.values(resp).filter(r => r.done)); // 그 사람 설문으로 만든 리뷰 글
    $('v').innerHTML = `
      <div class="tiers"><div class="tc t3"><b>${used}</b>이번 달 제공</div><div class="tc"><b>${wait}</b>리뷰 기다리는 중</div><div class="tc ${late ? 't1' : ''}"><b>${late}</b>리뷰 날 3일 지남</div><div class="tc"><b>${gives.length}</b>전체</div></div>
      <p class="sub rc-sm" style="margin:12px 0 4px">'체험단 배정'에서 배정하면 여기와 달력에 자동으로 들어와요. 쿠팡에 리뷰가 올라온 걸 보면 <b>올림 확인</b>만 누르세요.</p>
      ${list.length ? `<table class="stack"><thead><tr><th>받은 사람</th><th>상품 (쿠팡 판매 페이지)</th><th>제공일</th><th>실제 제공</th><th>리뷰 올릴 날</th><th>리뷰 글</th><th>올림 확인</th><th></th></tr></thead><tbody>${list.map(g => {
        const d = dueOf(g), n = Math.round((new Date(d) - new Date(td)) / 864e5), r = g.panel && resp[g.panel], txt = r?.done && ALL[g.panel]?.text;
        const pg = pages.find(x => x.id === g.pg), seen = !g.rev && pg?.last && pg.last >= g.date;
        return `<tr>
        <td data-l="받은 사람"><b>${esc(g.who)}</b>${g.memo ? `<span class="sub rc-sm" style="display:block">${esc(g.memo)}</span>` : ''}</td>
        <td data-l="상품"><a href="https://www.coupang.com/vp/products/${esc(g.pg)}" target="_blank" rel="noopener">${esc(pname(g))}</a>${qty(g) > 1 ? ` <span class="sub rc-sm">${qty(g)}개</span>` : ''}</td>
        <td data-l="제공일">${esc(g.date.slice(5).replace('-', '/'))}</td>
        <td data-l="실제 제공">${g.sent ? `✅ <button class="ghost rc-sm" data-unsent="${esc(g.id)}">되돌리기</button>` : `<button class="ghost rc-sm" data-sent="${esc(g.id)}">제공함</button>`}</td>
        <td data-l="리뷰 올릴 날"><b>${esc(d.slice(5).replace('-', '/'))}</b> ${g.rev ? '' : `<span class="rc-sm ${n < 0 ? 'warn' : 'sub'}">${n > 0 ? `D-${n}` : n === 0 ? '오늘' : `${-n}일 지남`}</span>`}</td>
        <td data-l="리뷰 글" class="rc-sm">${txt ? `<button class="ghost rc-sm" data-cp="${esc(g.panel)}">글 복사</button>` : g.panel ? `<span class="sub">설문 ${esc(stateOf(g.panel))}</span> <button class="ghost rc-sm" data-link="${esc(g.panel)}">설문 링크</button>` : '<span class="sub">설문 없음</span>'}</td>
        <td data-l="올림 확인">${g.rev ? `✅ ${esc(g.rev.slice(5).replace('-', '/'))} <button class="ghost rc-sm" data-un="${esc(g.id)}">되돌리기</button>` : `<button class="go rc-sm" data-ok="${esc(g.id)}">올림 확인</button>${seen ? ` <span class="rc-sm" style="color:light-dark(#17723f,#7fd3a0)">🔔 이 페이지에 새 리뷰(${esc(pg.last.slice(5).replace('-', '/'))})</span>` : ''}`}</td>
        <td><button class="del ${gSure === g.id ? 'sure' : ''}" data-del="${esc(g.id)}">${gSure === g.id ? '정말 삭제?' : '삭제'}</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="empty">아직 배정한 체험단이 없어요. \'체험단 배정\'에서 배정하면 여기에 쌓여요.</p>'}`;
    const set = g => db.doc('data/rc/give/' + g.id).set(g).catch(e => toast('저장 실패: ' + e.code));
    const G = id => gives.find(g => g.id === id);
    $('v').querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { const g = G(b.dataset.ok); set({ ...g, rev: td }); if (g.panel && resp[g.panel]) db.doc('data/rc/resp/' + g.panel).update({ used: true }).catch(() => {}); toast('올림 확인했어요'); });
    $('v').querySelectorAll('[data-un]').forEach(b => b.onclick = () => set({ ...G(b.dataset.un), rev: '' }));
    $('v').querySelectorAll('[data-sent]').forEach(b => b.onclick = () => set({ ...G(b.dataset.sent), sent: td }));
    $('v').querySelectorAll('[data-unsent]').forEach(b => b.onclick = () => set({ ...G(b.dataset.unsent), sent: '' }));
    $('v').querySelectorAll('[data-cp]').forEach(b => b.onclick = () => copy(ALL[b.dataset.cp].text));
    $('v').querySelectorAll('[data-link]').forEach(b => b.onclick = () => copy(rcLink(b.dataset.link)));
    $('v').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const id = b.dataset.del; if (gSure !== id) { gSure = id; return route(true); } gSure = null; db.doc('data/rc/give/' + id).delete().then(() => toast('삭제했어요'), e => toast(e.code)); });
  }

  // 체험단 배정: 받는 사람·판매 페이지·제공일을 넣으면 설문(있는 상품만) + 체험단 기록 + 달력(제공일·리뷰 올릴 날)이 한 번에 생긴다
  function admin() {
    const P = RC.PRODUCTS, cfg = { ...RP.DEFAULT, ...pcfg }, td = today();
    const an = stat ? RP.analyze(stat, cfg) : [], pages = an.length ? an : (stat?.cp || []);
    if (!sel.pg && pages[0]) sel.pg = pages[0].id;
    const pg = pages.find(x => x.id === sel.pg), date = sel.date || td;
    const due = sel.due || RP.suggestDue(date, sel.pg, gives.map(x => ({ pg: x.pg, due: x.due || RP.addDays(x.date, cfg.useDays) })), cfg);
    const inp = 'font:inherit;padding:8px;border:1.5px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)';
    $('v').innerHTML = `
      <div class="row" style="flex-wrap:wrap;gap:8px;align-items:end">
        <label class="rc-sm">받는 사람<br><input id="aw" value="${esc(sel.who || '')}" placeholder="이름 또는 별명" style="${inp};width:150px"></label>
        <label class="rc-sm" style="flex:1;min-width:240px">상품 (쿠팡 판매 페이지 · 급한 순)<br><select id="ap" style="${inp};width:100%">${pages.map(x => `<option value="${esc(x.id)}" ${x.id === sel.pg ? 'selected' : ''}>${x.rank ? x.rank + '. ' : ''}${esc(x.name)}${x.구성 ? ' · ' + esc(x.구성) : ''}${P[x.p] ? '' : ' (설문 없음)'}</option>`).join('')}</select></label>
        <label class="rc-sm">제공일<br><input type="date" id="ad" value="${esc(date)}" style="${inp}"></label>
        <label class="rc-sm">리뷰 올릴 날 <span class="sub">(자동)</span><br><input type="date" id="au" value="${esc(due)}" style="${inp}"></label>
        <label class="rc-sm">개수<br><input type="number" id="aq" min="1" value="${esc(sel.qty || 1)}" style="${inp};width:64px"></label>
        <label class="rc-sm" style="flex:1;min-width:180px">메모<br><input id="am" value="${esc(sel.memo || '')}" placeholder="짧게 (연락처는 적지 마세요)" style="${inp};width:100%"></label>
        <button class="go" id="mk" ${pages.length && loaded.p ? '' : 'disabled'}>${gWarn ? '그래도 배정' : '배정하기'}</button>
      </div>
      ${gWarn ? `<p class="warn rc-sm" style="margin:6px 0 0">${esc(gWarn)}</p>` : ''}
      <p class="sub rc-sm" style="margin:6px 0 0">${pg ? (P[pg.p] ? '배정하면 이분 설문이 만들어지고(링크를 보내 주세요), 체험단 기록과 달력에 제공일·리뷰 올릴 날이 들어가요.' : '이 상품은 설문이 아직 없어서 체험단 기록과 달력에만 들어가요.') : '새벽 리뷰 수집 결과가 있어야 판매 페이지를 고를 수 있어요.'}</p>
      <h2 style="font-size:18px;margin:26px 0 6px">배정된 설문</h2>
      <div class="row" style="margin-bottom:8px"><button class="ghost" id="rnd" ${panel.some(r => !resp[r.i]?.done) ? '' : 'disabled'}>🎲 미응답 전부 무작위로 답하기 (시험용)</button></div><div id="plist"></div>`;
    const keep = () => { sel.who = $('aw').value; sel.qty = $('aq').value; sel.memo = $('am').value; };
    $('ap').onchange = e => { keep(); sel.pg = e.target.value; delete sel.due; gWarn = ''; route(true); };
    $('ad').onchange = e => { keep(); sel.date = e.target.value; delete sel.due; gWarn = ''; route(true); };
    $('au').onchange = e => { sel.due = e.target.value; };
    ['aw', 'aq', 'am'].forEach(k => $(k).oninput = () => { keep(); if (gWarn) { gWarn = ''; $('mk').textContent = '배정하기'; } });
    $('mk').onclick = () => { keep(); sel.due = $('au').value; once(() => make(pg, cfg)); };
    $('rnd').onclick = randomFill;
    const rows = panel.slice().sort((a, b) => b.i.localeCompare(a.i)), ids = rows.map(r => r.i), testIds = ids.filter(i => resp[i]?.test);
    const whoOf = i => gives.find(g => g.panel === i)?.who || '';
    $('plist').innerHTML = rows.length ? tools(ids, testIds) + `<table class="stack"><thead><tr><th></th><th>관리번호</th><th>받는 사람</th><th>제품</th><th>상태</th><th>설문</th></tr></thead><tbody>${rows.map(r =>
      `<tr><td><input type="checkbox" class="ck" data-k="${esc(r.i)}" ${picked.has(r.i) ? 'checked' : ''} aria-label="${esc(r.i)} 선택"></td><td>${esc(r.i)}${resp[r.i]?.test ? ' <span class="tag t">시험</span>' : ''}</td><td>${esc(whoOf(r.i))}</td><td>${esc(P[r.p]?.short)}</td><td>${stateOf(r.i)}</td><td><a href="#s-${esc(r.i)}">설문 열기</a></td></tr>`).join('')}</tbody></table>` : '<p class="empty">아직 배정한 체험단이 없어요.</p>';
    if (rows.length) { bindTools(ids, testIds); $('plist').querySelectorAll('[data-k]').forEach(c => c.onchange = () => onPick(c.dataset.k, c.checked)); }
  }
  const stateOf = i => { const r = resp[i]; return !r ? '미응답' : !r.done ? '응답 중' : r.used ? '사용' : r.review === '검토 완료' ? '검토 완료' : '초안 생성'; };
  const once = async f => { if (making) return; making = true; try { await f(); } finally { making = false; } }; // 두 번 눌러 배정이 둘 생기지 않게
  // 시험용 자동 응답: test 표시 → 관리대장(cli)에는 안 들어간다
  async function randomFill() {
    $('rnd').disabled = true;
    const todo = panel.filter(r => !resp[r.i]?.done);
    for (const cfg of todo) {
      const seed = cfg.i + '|' + Date.now(), a = RC.randomAnswers(cfg, seed);
      const d = { i: cfg.i, p: cfg.p, d: today(), asked: RC.sequence(cfg, a), a, pos: 0, done: true, test: true, draft: RC.draft({ i: cfg.i, p: cfg.p, a }), review: '검토 전', used: false };
      try { await db.doc('data/rc/resp/' + cfg.i).set(d); } catch (e) { toast('저장 실패: ' + e.code); break; }
    }
    toast(`${todo.length}건을 무작위로 답했어요`);
  }
  async function make(pg, cfg) {
    const who = (sel.who || '').trim(), date = sel.date || today(), qty = Math.max(1, +sel.qty || 1);
    if (!who || !pg) { toast('받는 사람과 상품을 넣어 주세요'); return; }
    // 한 번 더 확인: 같은 사람 90일 안 재제공 · 이번 달 상한(쿠팡이 몰아 사기·같은 사람 반복을 의심하지 않게)
    const again = gives.find(x => x.who === who && Math.abs(new Date(x.date) - new Date(date)) < 90 * 864e5);
    const mUsed = gives.filter(x => x.pg === pg.id && Math.abs(RP.days(x.date, date)) < 30).length; // 같은 페이지 30일 안
    const w = [again && `${who}님은 ${again.date}에 이미 받았어요(90일 안)`, mUsed + 1 > cfg.pageMonth && `이 페이지는 30일 안에 ${mUsed + 1}건이 돼요(페이지당 ${cfg.pageMonth}건)`].filter(Boolean).join(' · ');
    if (w && gWarn !== w) { gWarn = w; return route(true); }
    $('mk').disabled = true;
    let pid = '';
    if (RC.PRODUCTS[pg.p]) { // 설문 1개
      const p = pg.p, pre = `${RC.PRODUCTS[p].code}-${today().slice(2).replace(/-/g, '')}-`, hist = {};
      panel.slice().sort((a, b) => a.i.localeCompare(b.i)).slice(-50).forEach(r => r.x.slice(0, r.n).forEach(q => hist[q] = (hist[q] || 0) + 1));
      pid = pre + String(panel.filter(r => r.i.startsWith(pre)).length + 1).padStart(2, '0');
      try { await db.doc('data/rc/panel/' + pid).set({ ...RC.plan(p, pid, hist), date: today() }); } catch (e) { toast('설문 만들기 실패: ' + e.code); $('mk').disabled = false; return; }
    }
    const g = { id: pid || Date.now().toString(36), who, pg: pg.id, name: pg.name, date, due: sel.due || RP.addDays(date, cfg.useDays), qty, memo: (sel.memo || '').trim(), panel: pid, sent: '', rev: '', ...(sel.camp ? { camp: sel.camp } : {}) };
    try { await db.doc('data/rc/give/' + g.id).set(g); } catch (e) { toast('기록 실패: ' + e.code); return; }
    if (sel.camp) db.doc('data/rc/camp/' + sel.camp).update({ st: '진행' }).catch(() => {});
    gWarn = ''; sel = { pg: pg.id };
    if (pid) copy(rcLink(pid)).then(() => toast(`${who}님 배정 · 설문 링크를 복사했어요`)); else toast(`${who}님 배정했어요`);
    return true;
  }

  // 현황
  function status() {
    const P = RC.PRODUCTS, by = {};
    for (const r of panel) { const b = by[r.p] ||= { 배정: 0, 미응답: 0, '응답 중': 0, '초안 생성': 0, '검토 완료': 0, 사용: 0 }; b.배정++; b[stateOf(r.i)]++; }
    const all = Object.values(by).reduce((a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; }, {});
    $('v').innerHTML = `<div class="stats">${['배정', '미응답', '응답 중', '초안 생성', '검토 완료', '사용'].map(k => `<div>${k}<b>${all[k] || 0}</b></div>`).join('')}</div>
      ${Object.keys(by).length ? `<table class="stack"><thead><tr><th>제품</th><th>배정</th><th>미응답</th><th>응답 중</th><th>초안</th><th>검토 완료</th><th>사용</th></tr></thead><tbody>${Object.entries(by).map(([p, b]) =>
      `<tr><td>${esc(P[p]?.short || p)}</td><td>${b.배정}</td><td>${b.미응답}</td><td>${b['응답 중']}</td><td>${b['초안 생성']}</td><td>${b['검토 완료']}</td><td>${b.사용}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">배정된 체험단이 없어요.</p>'}`;
  }

  // 응답·초안 + 중복 검사. 초안은 저장된 글이 아니라 고른 답으로 매번 새로 만든다(엔진을 고치면 바로 반영)
  function drafts() {
    let done = Object.entries(resp).filter(([, r]) => r.done).sort((a, b) => b[0].localeCompare(a[0]));
    const ALL = RC.draftAll(done.map(([, r]) => r)); // 모든 응답을 관리번호 순으로: 앞 초안과 말투·형식이 안 겹치게
    const testIds = done.filter(([, r]) => r.test).map(([i]) => i);
    if (show === '시험') done = done.filter(([, r]) => r.test); else if (show === '실제') done = done.filter(([, r]) => !r.test);
    const ids = done.map(([i]) => i);
    const seg = `<div class="seg">${['전체', '실제', '시험'].map(k => `<button data-show="${k}" aria-pressed="${show === k}">${k}</button>`).join('')}</div>`;
    $('v').innerHTML = tools(ids, testIds, seg) + (done.length ? '' : '<p class="empty">완료된 응답이 아직 없어요.</p>');
    bindTools(ids, testIds);
    $('v').querySelectorAll('[data-show]').forEach(b => b.onclick = () => { show = b.dataset.show; sure = false; route(true); });
    const texts = Object.fromEntries(done.map(([id]) => [id, ALL[id].text]));
    for (const [id, r] of done) {
      const t = texts[id];
      let s = 0, sw = '', a = 0, aw = '';
      for (const v of reviews) { const x = RC.sim(t, v.t); if (x > s) { s = x; sw = (v.src ? '경쟁사 ' + v.src : '기존 리뷰'); } }
      for (const [oid, o] of done) if (oid !== id) { const x = RC.sim(t, texts[oid]); if (x > s) { s = x; sw = '초안 ' + oid; } const y = RC.answerSim(r, o); if (y > a) { a = y; aw = oid; } }
      const bad = s >= .35 || a >= .8, st = stateOf(id);
      const c = document.createElement('div'); c.className = 'dc' + (picked.has(id) ? ' on' : '');
      c.innerHTML = `<input type="checkbox" class="ck" ${picked.has(id) ? 'checked' : ''} aria-label="${esc(id)} 선택">
        <div><div class="hd"><b>${esc(id)}</b><span class="tag">${esc(RC.PRODUCTS[r.p]?.short)}</span><span class="tag">${esc(r.a.q1?.[0] || '')}</span>
          ${r.test ? '<span class="tag t">시험</span>' : ''}<span class="tag ${st === '검토 완료' || st === '사용' ? 'ok' : ''}">${esc(st)}</span>
          <span class="tag ${bad ? 'bad' : 'ok'}" title="${esc(sw)}">${bad ? '중복 의심' : '중복 없음'} ${s.toFixed(2)}</span><span>${t.length}자</span></div>
        <div class="txt ${opened.has(id) ? 'open' : ''}"></div>
        <div class="acts"><button class="cp" data-a="copy">복사</button><button data-a="more">${opened.has(id) ? '접기' : '전체 보기'}</button>
          <button data-a="rev" aria-pressed="${r.review === '검토 완료'}">${r.review === '검토 완료' ? '✓ 검토 완료' : '검토 완료'}</button>
          <button data-a="use" aria-pressed="${!!r.used}">${r.used ? '✓ 사용함' : '사용함'}</button></div>
        <p class="note"></p></div>`;
      c.querySelector('.txt').textContent = t;
      const cons = RC.consOf(r);
      c.querySelector('.note').textContent = [`가장 비슷한 글: ${sw || '없음'}`, a >= .5 ? `응답 겹침 ${a.toFixed(2)} (${aw})${a >= .8 ? ' — 같은 응답 재사용 의심' : ''}` : '', cons.length ? `고른 아쉬운 점(초안엔 안 넣음): ${cons.join(' · ')}` : ''].filter(Boolean).join('  ·  ');
      if (cons.length) { const b = document.createElement('button'); b.textContent = '아쉬운 점 넣은 판 복사'; b.onclick = () => copy(RC.draft(r, { withCons: true, prof: ALL[id].prof })); c.querySelector('.acts').append(b); }
      c.querySelector('.ck').onchange = e => onPick(id, e.target.checked);
      c.querySelector('[data-a=copy]').onclick = () => copy(t);
      c.querySelector('[data-a=more]').onclick = () => { opened.has(id) ? opened.delete(id) : opened.add(id); route(true); };
      c.querySelector('[data-a=rev]').onclick = () => db.doc('data/rc/resp/' + id).update({ review: r.review === '검토 완료' ? '검토 전' : '검토 완료' }).catch(e => toast(e.code));
      c.querySelector('[data-a=use]').onclick = () => db.doc('data/rc/resp/' + id).update({ used: !r.used }).catch(e => toast(e.code));
      $('v').append(c);
    }
  }

  // ── 설문 ──
  function survey(id) {
    const cfg = panel.find(r => r.i === id);
    if (!cfg || !loaded.r) { $('rc-app').innerHTML = loaded.p && loaded.r ? '<h1>설문을 찾을 수 없어요</h1><p class="sub"><a href="#admin">처음으로</a></p>' : '<h1>설문을 불러오는 중…</h1>'; return; }
    const r = resp[id];
    sv = { cfg, a: r ? { ...r.a } : {}, pos: r?.pos || 0, done: !!r?.done, draft: r?.draft || '' };
    $('rc-app').innerHTML = `<div class="sv"><div class="bar"><i id="prog" style="width:0"></i></div>
      <div class="meta"><button class="back" id="back">← 이전</button><span id="count"></span></div><div id="q"></div></div>`;
    $('back').onclick = () => { if (sv.pos > 0) { sv.pos--; persist(); draw(); } else rcGo('admin'); };
    draw();
  }
  const persist = () => save(sv.cfg.i, { i: sv.cfg.i, p: sv.cfg.p, d: today(), asked: RC.sequence(sv.cfg, sv.a), a: sv.a, pos: sv.pos, done: sv.done, draft: sv.draft, review: resp[sv.cfg.i]?.review || '검토 전', used: !!resp[sv.cfg.i]?.used });
  function draw() {
    if (sv.done) return finish();
    const seq = RC.sequence(sv.cfg, sv.a);
    for (const q of Object.keys(sv.a)) if (!seq.includes(q)) delete sv.a[q]; // 앞 답을 바꿔 빠진 질문의 답은 지운다
    sv.pos = Math.min(sv.pos, seq.length - 1);
    const qid = seq[sv.pos], q = RC.QM[qid], total = seq.includes('…') ? 10 : seq.length;
    $('prog').style.width = (sv.pos / total * 100) + '%';
    $('count').textContent = `${sv.pos + 1} / ${total}`;
    $('back').textContent = sv.pos ? '← 이전' : '← 목록';
    const cur = sv.a[qid] || [], opts = RC.options(qid, sv.cfg, sv.a);
    $('q').innerHTML = `<h1>${esc(q.title)}</h1><p class="sub">${q.m ? (q.max ? `최대 ${q.max}개까지 고를 수 있어요` : '여러 개 골라도 돼요') : '하나만 골라 주세요'}</p>
      <div class="opts" role="group">${opts.map((o, i) => `<button class="opt" data-i="${i}" aria-pressed="${cur.includes(o.t)}">${esc(o.t)}</button>`).join('')}</div>`;
    $('rc-foot').hidden = !q.m;
    $('rc-next').disabled = !cur.length;
    $('rc-next').textContent = sv.pos === seq.length - 1 ? '완료하고 리뷰 초안 보기' : '다음';
    $('q').querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const t = opts[+b.dataset.i].t, before = sv.a[qid] || [], nx = RC.toggle(qid, before, t);
      if (q.max && nx === before && !before.includes(t)) toast(`최대 ${q.max}개까지예요`);
      if (nx.length) sv.a[qid] = nx; else delete sv.a[qid];
      if (!q.m) { persist(); return setTimeout(advance, 180); } // 하나 고르면 바로 다음
      persist(); draw();
    });
  }
  function advance() {
    const seq = RC.sequence(sv.cfg, sv.a);
    if (sv.pos >= seq.length - 1) {
      sv.done = true; sv.draft = RC.draft({ i: sv.cfg.i, p: sv.cfg.p, a: sv.a });
      persist(); return finish();
    }
    sv.pos++; persist(); draw(); scrollTo(0, 0);
  }
  function finish() {
    $('prog').style.width = '100%'; $('count').textContent = '완료'; $('back').textContent = '← 목록'; $('back').onclick = () => rcGo('admin');
    $('q').innerHTML = `<h1>응답 고맙습니다</h1><p class="sub">고르신 답으로 만든 리뷰 초안이에요. 사실과 다른 곳은 고쳐서 올려 주세요.</p><div class="draft" id="dr"></div>`;
    const me = { i: sv.cfg.i, p: sv.cfg.p, a: sv.a, done: true };
    const ALL = RC.draftAll(Object.values(resp).filter(r => r.done && r.i !== me.i).concat(me)); // 다른 초안과 안 겹치게
    sv.draft = ALL[me.i].text; sv.prof = ALL[me.i].prof;
    $('dr').textContent = sv.draft;
    const cons = RC.consOf({ a: sv.a });
    if (cons.length) { const n = document.createElement('div'); n.className = 'card'; n.innerHTML = '<b>고르신 아쉬운 점</b><p class="sub" style="margin:4px 0 8px"></p><button class="ghost">아쉬운 점도 넣은 초안 복사</button>';
      n.querySelector('p').textContent = cons.join(' · ') + ' — 넣을지는 직접 정해 주세요.'; n.querySelector('button').onclick = () => copy(RC.draft({ i: sv.cfg.i, p: sv.cfg.p, a: sv.a }, { withCons: true, prof: sv.prof })); $('q').append(n); }
    $('rc-foot').hidden = false; $('rc-next').disabled = false; $('rc-next').textContent = '초안 복사';
  }
  $('rc-next').onclick = () => { if (!sv) return; if (sv.done) return copy(sv.draft); persist(); advance(); };

  route(); boot();
}
