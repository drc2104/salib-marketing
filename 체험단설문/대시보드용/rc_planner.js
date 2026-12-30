// 리뷰 현황 → 체험단이 필요한 상품 분석 → 몰리지 않게 주별로 나눈 일정 제안.
// 화면(index.html)·명령어(현황.js)·시험(test_planner.js)이 같이 쓴다.
(function (root) {
  // 리뷰 상품명 → 제품 키 (앞에서부터 먼저 맞는 것)
  const MATCH = [['방탄팬티', /방탄/], ['나이트', /나이트/], ['안심퀸', /안심퀸/], ['감쪽안심', /감쪽/], ['모달심리스', /모달/], ['프리미엄데오', /데오|뷰티/], ['맥시', /맥시/], ['미디', /미디/]];
  // 제품 팩트시트(기반/제품.md) 기준: 프리미엄 뷰티 = 프리미엄 데오(50ml). 맥시·미디는 설문이 아직 없다.
  const NAMES = { 맥시: '맥시 3종', 미디: '미디', 기타: '기타' };
  const productOf = name => (MATCH.find(([, re]) => re.test(name || '')) || ['기타'])[0];
  const CHS = ['쿠팡', '스마트스토어', '자사몰'];
  const DEFAULT = {
    focus: 3,         // 한 번에 집중하는 판매 페이지 수 — 급한 페이지부터, 다 채우면 다음 페이지 (12-22 "너무 분산하지 말고 급한 것 위주")
    pageMonth: 5,     // 판매 페이지 하나에 30일 동안 최대 리뷰 수 (12-22 "한 제품 한 달 최대 5번")
    pageGapDays: 5,   // 같은 페이지 제공 사이 최소 일수 (5건/30일이 고르게)
    weekMax: 5,       // 한 주 전체 최대 제공 수
    dayMax: 2,        // 하루에 올라가는 체험단 리뷰 전체 최대
    useDays: 3,       // 제공 → 도착까지(약 3일). 리뷰는 도착한 날~2일 안 (사진과 함께 바로)
    monthMax: 99,     // (예전 '한 달 전체 3건' 상한 — 12-22 페이지별 5건으로 바뀌며 풂)
    targetTotal: 10,  // 판매 페이지마다 누적 리뷰 목표 (이보다 적으면 사는 사람이 불안해함)
    target30: 2,      // 판매 페이지마다 최근 30일 새 리뷰 목표
    goodRating: 4.5,  // 판매 페이지 평점이 이보다 낮으면 보강 대상
    fewTotal: 5,      // 누적 리뷰가 이보다 적으면 '리뷰 부족'(2등급)
    horizon: 6,       // 몇 주 앞까지 추천
  };

  // CSV 행(채널·작성일·상품·별점) → 상품×채널 현황
  function buildStats(rows, today, status = {}) {
    const t0 = new Date(today + 'T00:00:00'), prod = {};
    for (const r of rows) {
      const p = productOf(r.상품), ch = r.채널, d = String(r.작성일 || '').slice(0, 10);
      if (!CHS.includes(ch) || !d) continue;
      const age = (t0 - new Date(d + 'T00:00:00')) / 864e5;
      const s = ((prod[p] ||= {})[ch] ||= { n30: 0, sum: 0, low: 0, last: '' });
      if (age <= 30) { s.n30++; s.sum += +r.별점 || 0; if (+r.별점 && +r.별점 <= 3) s.low++; }
      if (d > s.last) s.last = d;
    }
    for (const p in prod) for (const ch in prod[p]) { const s = prod[p][ch]; s.avg = s.n30 ? +(s.sum / s.n30).toFixed(2) : null; delete s.sum; }
    return { updated: today, status, prod };
  }

  const days = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
  // 급한 순서 = 등급(1~4) → 같은 등급 안에서는 정해진 기준 하나로 줄 세운다 (12-22 "어떤 기준인지 모르겠다").
  const TIERS = { 1: '평점 방어', 2: '리뷰 부족', 3: '꾸준히 보강', 4: '여유' };
  const tierRule = cfg => ({
    1: `평점이 ${cfg.goodRating} 미만이거나 최근 30일에 3점 이하 리뷰가 있음 → 평점 낮은 순`,
    2: `누적 리뷰 ${cfg.fewTotal}개 미만 (사는 사람이 망설임) → 리뷰 적은 순`,
    3: `누적 리뷰 ${cfg.targetTotal}개 미만이거나 최근 30일 새 리뷰 ${cfg.target30}개 미만 → 리뷰 적은 순`,
    4: '위에 해당 없음 — 체험단 안 넣음' });
  // 쿠팡 판매 페이지(등록 상품)마다 따로 본다 — 상품별로 합치거나 평균 내지 않는다 (12-21 지시).
  function analyze(stats, cfg = DEFAULT) {
    cfg = { ...DEFAULT, ...cfg };
    const out = (stats.cp || []).map(g => {
      const why = [], total = g.total, n30 = g.n30 || 0, lowR = g.rating != null && g.rating < cfg.goodRating;
      if (lowR) why.push(`평점 ${g.rating} (목표 ${cfg.goodRating})`);
      if (g.low30) why.push(`최근 30일 3점 이하 ${g.low30}개`);
      if (total == null) why.push('리뷰 수 아직 모름');
      else if (total < cfg.targetTotal) why.push(`누적 리뷰 ${total}개 (목표 ${cfg.targetTotal}개)`);
      if (g.read && n30 < cfg.target30) why.push(`최근 30일 새 리뷰 ${n30}개 (목표 ${cfg.target30}개)`);
      const tier = lowR || g.low30 ? 1 : total == null || total < cfg.fewTotal ? 2 : total < cfg.targetTotal || (g.read && n30 < cfg.target30) ? 3 : 4;
      const fix = lowR ? Math.ceil((cfg.goodRating - g.rating) * 10) : 0;
      const size = tier === 4 ? 0 : Math.min(9, Math.max(2, Math.max(cfg.targetTotal - (total || 0), cfg.target30 - n30, 0) + fix + (g.low30 || 0)));
      return { ...g, key: g.id, tier, tierName: TIERS[tier], need: tier < 4, size, why };
    });
    const k = x => x.tier === 1 ? [x.rating ?? 5, -(x.low30 || 0)] : [x.total ?? 0, x.n30 || 0];
    out.sort((a, b) => a.tier - b.tier || k(a)[0] - k(b)[0] || k(a)[1] - k(b)[1] || (a.배송 === '로켓' ? 0 : 1) - (b.배송 === '로켓' ? 0 : 1));
    out.forEach((x, i) => x.rank = i + 1);
    return out;
  }

  const iso = d => d.toISOString().slice(0, 10);
  const monday = s => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return iso(d); };
  // 요일이 매주 똑같지 않게(12-22 "무슨 매주 월요일이냐"): 글자로 정해지는 0..n-1 — 같은 입력이면 늘 같은 값이라 화면을 다시 열어도 안 바뀐다
  const jit = (key, n) => { let h = 7; for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % n; };
  const useOf = (key, cfg) => cfg.useDays + jit(key, 3); // 리뷰 = 제공 + 도착(useDays) + 0~2일
  const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  // 추천 일정. fixed: 이미 잡힌 것 [{pg, date, rev?, st}] (확정 일정·배정 기록) — 그대로 두고 빈자리에 추천을 넣는다.
  // 급한 순서 앞의 focus 개 페이지에 집중: 페이지마다 pageGapDays 간격·30일 pageMonth 건, 한 주 전체 weekMax, 리뷰 날은 하루 dayMax 개까지.
  // 필요한 만큼(size) 다 채운 페이지는 빠지고 다음 급한 페이지가 들어온다.
  function schedule(an, fixed, today, cfg = DEFAULT) {
    cfg = { ...DEFAULT, ...cfg };
    const all = fixed.filter(c => c.st !== '취소').map(c => ({ pg: c.pg || c.p, date: c.date, rev: c.rev || c.slots?.[0]?.rev || addDays(c.date, cfg.useDays) })), out = [];
    const left = Object.fromEntries(an.map(a => [a.key, a.size - all.filter(c => c.pg === a.key && c.date >= today).length]));
    const queue = an.filter(a => a.need && left[a.key] > 0);
    const end = addDays(monday(today), 7 * cfg.horizon);
    for (let d = addDays(today, 1); d < end; d = addDays(d, 1)) {
      if (new Date(d + 'T00:00:00Z').getUTCDay() === 0) continue; // 일요일엔 제공 안 함
      const wk = monday(d);
      for (const a of queue.filter(a => left[a.key] > 0).slice(0, cfg.focus)) {
        if (all.filter(c => monday(c.date) === wk).length >= cfg.weekMax) break;
        if (all.filter(c => c.date === d).length >= 2) break; // 하루 제공 2건까지
        const mine = all.filter(c => c.pg === a.key);
        if (mine.some(c => Math.abs(days(c.date, d)) < cfg.pageGapDays + jit(a.key + c.date, 3))) continue; // 간격 5~7일로 섞어 페이지끼리 같은 날 짝지어 나오지 않게
        if (mine.filter(c => Math.abs(days(c.date, d)) < 30).length >= cfg.pageMonth) continue;
        const rev = addDays(d, useOf(a.key + d, cfg));
        if (all.filter(c => c.rev === rev).length >= cfg.dayMax) continue;
        const r = { id: `${a.key}-${d}`, pg: a.key, p: a.p, name: a.name, 구성: a.구성 || '', date: d, rev, n: 1, st: '제안', why: a.why.join(' / '), slots: [{ buy: d, rev }] };
        out.push(r); all.push(r); left[a.key]--;
      }
    }
    return out;
  }

  // 회차 안의 사람마다 구매일·리뷰일을 띄운다 (12-22 "하루에 3개 올리면 이상하다").
  // 같은 회차는 pageGapDays 간격으로 한 명씩 사고, 리뷰는 useDays 뒤. 하루 전체 리뷰는 dayMax 개까지 — 넘으면 하루씩 민다.
  // 확정 때 저장한 slots 는 그대로 쓴다.
  function withSlots(rounds, cfg = DEFAULT) {
    cfg = { ...DEFAULT, ...cfg };
    const busy = {}, pgDays = {}, ord = rounds.slice().sort((a, b) => (b.slots ? 1 : 0) - (a.slots ? 1 : 0) || a.date.localeCompare(b.date));
    const res = new Map();
    for (const c of ord) {
      let slots = c.slots && c.slots.length === c.n ? c.slots : null;
      if (!slots) {
        slots = []; let buy = c.date;
        for (let i = 0; i < c.n; i++) {
          if (i) buy = addDays(buy, cfg.pageGapDays);
          const ok = b => { const r = addDays(b, useOf((c.pg || c.p) + b, cfg)); return (busy[r] || 0) < cfg.dayMax && !(pgDays[c.pg || c.p] || []).some(d => Math.abs(days(d, r)) < cfg.pageGapDays); };
          for (let t = 0; t < 30 && !ok(buy); t++) buy = addDays(buy, 1);
          slots.push({ buy, rev: addDays(buy, useOf((c.pg || c.p) + buy, cfg)) });
        }
      }
      for (const s of slots) { busy[s.rev] = (busy[s.rev] || 0) + 1; (pgDays[c.pg || c.p] ||= []).push(s.rev); }
      res.set(c, { ...c, slots });
    }
    return rounds.map(c => res.get(c));
  }

  // 달력에 올릴 할 일: 🎁 제공하는 날 · ✍️ 리뷰 올리는 날 + 금요일 리뷰 확인 (12-22 "모집보다 언제 리뷰를 올릴지가 중요")
  function tasks(rounds, from, to, label = c => c.name) {
    const out = [];
    for (const c of rounds) (c.slots || []).forEach((s, i) => {
      const who = label(c) + (c.n > 1 ? ` ${i + 1}/${c.n}` : '');
      if (s.buy >= from && s.buy <= to) out.push({ date: s.buy, kind: 'buy', text: `${who} 제공`, c });
      if (s.rev >= from && s.rev <= to) out.push({ date: s.rev, kind: 'rev', text: `${who} 리뷰 올리는 날`, c });
    });
    for (let d = monday(from); d <= to; d = addDays(d, 7)) { const fri = addDays(d, 4); if (fri >= from && fri <= to) out.push({ date: fri, kind: 'job', text: '리뷰 올라왔는지 확인 · 3점 이하 점검' }); }
    return out.sort((a, b) => a.date.localeCompare(b.date) || 'jobbuyrev'.indexOf(a.kind) - 'jobbuyrev'.indexOf(b.kind));
  }

  // 리뷰 올릴 날 추천: 제공일 + useDays, 그날 다른 리뷰가 dayMax 개 있거나 같은 페이지 리뷰가 pageGapDays 안에 있으면 하루씩 민다.
  // taken: [{pg, due}] 이미 잡힌 리뷰 날
  function suggestDue(date, pg, taken, cfg = DEFAULT) {
    cfg = { ...DEFAULT, ...cfg };
    let d = addDays(date, useOf(pg + date, cfg));
    const bad = x => taken.filter(t => t.due === x).length >= cfg.dayMax || taken.some(t => t.pg === pg && Math.abs(days(t.due, x)) < cfg.pageGapDays);
    for (let i = 0; i < 30 && bad(d); i++) d = addDays(d, 1);
    return d;
  }

  const api = { NAMES, TIERS, tierRule, productOf, buildStats, analyze, schedule, withSlots, tasks, suggestDue, monday, addDays, days, DEFAULT, CHS };
  if (typeof module !== 'undefined') module.exports = api; else root.RP = api;
})(typeof window !== 'undefined' ? window : globalThis);
