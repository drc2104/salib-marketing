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
    weekPeople: 6,    // 한 주에 체험단 최대 인원 (몰림 방지)
    weekCamps: 2,     // 한 주에 진행할 상품 수 최대
    roundMax: 3,      // 한 번(회차)에 모집하는 최대 인원 — 필요 인원이 많으면 여러 회차로 나눈다
    gapWeeks: 2,      // 같은 상품 회차 사이 최소 간격(주)
    targetTotal: 10,  // 판매 페이지마다 누적 리뷰 목표 (이보다 적으면 사는 사람이 불안해함)
    target30: 2,      // 판매 페이지마다 최근 30일 새 리뷰 목표
    goodRating: 4.5,  // 판매 페이지 평점이 이보다 낮으면 보강 대상
    horizon: 10,      // 몇 주 앞까지 제안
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
  // 쿠팡 판매 페이지(등록 상품)마다 따로 본다 — 상품별로 합치거나 평균 내지 않는다 (12-21 지시).
  // pages: stats.cp [{id, p(상품), name, 구성, 배송, total, rating, n30, low30, last, read}]. 점수가 높을수록 먼저
  function analyze(stats, cfg = DEFAULT) {
    const out = [];
    for (const g of stats.cp || []) {
      const why = []; let score = 0, need = 0;
      const total = g.total ?? 0, gap = g.total == null ? 0 : Math.max(0, cfg.targetTotal - total);
      if (g.total == null) { score += 6; need += 3; why.push('리뷰 수 아직 모름(오늘 밤 읽음)'); }
      if (gap) { score += gap * 2; need += gap; why.push(`누적 리뷰 ${total}개 (목표 ${cfg.targetTotal}개, ${gap}개 부족)`); }
      if (g.read) {
        const g30 = Math.max(0, cfg.target30 - (g.n30 || 0));
        if (g30) { score += g30 * 3; need = Math.max(need, g30); why.push(`최근 30일 리뷰 ${g.n30 || 0}개 (목표 ${cfg.target30}개)`); }
        if (!g.last) { score += 4; why.push('최근 35일 새 리뷰 없음'); }
        else { const d = days(g.last, stats.updated); if (d > 21) { score += Math.min(8, d / 4); why.push(`마지막 리뷰 ${d}일 전`); } }
      } else why.push('아직 페이지를 안 읽음 — 검색 화면 리뷰 수로만 판단');
      if (g.rating != null && g.rating < cfg.goodRating) { const e = Math.ceil((cfg.goodRating - g.rating) * 10); score += e * 3; need += e; why.push(`평점 ${g.rating} (목표 ${cfg.goodRating})`); }
      if (g.low30) { score += g.low30 * 6; need += g.low30; why.push(`최근 30일 3점 이하 ${g.low30}개`); }
      const size = Math.min(9, Math.max(2, need));
      out.push({ ...g, key: g.id, score: +score.toFixed(1), size, need: score >= 6, why });
    }
    return out.sort((a, b) => b.score - a.score);
  }

  const iso = d => d.toISOString().slice(0, 10);
  const monday = s => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return iso(d); };
  const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  // camps: 이미 확정·진행·완료된 일정 [{id,pg(판매 페이지 번호),p(상품),date,n,st}] — 그대로 두고 빈자리에만 제안을 넣는다.
  // 페이지마다 필요한 총인원(size)을 roundMax 이하 회차로 나눠, 같은 페이지는 gapWeeks 간격으로 넣는다.
  function schedule(an, camps, today, cfg = DEFAULT) {
    const live = camps.filter(c => c.st !== '취소'), weeks = [], K = c => c.pg || c.p;
    for (let w = 1; w <= cfg.horizon; w++) weeks.push(addDays(monday(today), 7 * w));
    const load = {}, lastWeek = {};
    for (const c of live) { const wk = monday(c.date); (load[wk] ||= { people: 0, camps: 0 }); load[wk].people += c.n; load[wk].camps++; if (!lastWeek[K(c)] || wk > lastWeek[K(c)]) lastWeek[K(c)] = wk; }
    const score = Object.fromEntries(an.map(a => [a.key, a.score])), out = [];
    const left = Object.fromEntries(an.map(a => [a.key, a.size - live.filter(c => K(c) === a.key && c.st !== '완료' && c.date >= today).reduce((s, c) => s + c.n, 0)]));
    for (const wk of weeks) {
      const L = load[wk] ||= { people: 0, camps: 0 };
      const cand = an.filter(a => a.need && left[a.key] > 0 && (!lastWeek[a.key] || days(lastWeek[a.key], wk) >= cfg.gapWeeks * 7) && !(lastWeek[a.key] > wk))
        .sort((a, b) => score[b.key] - score[a.key]);
      for (const a of cand) {
        if (L.camps >= cfg.weekCamps) break;
        const n = Math.min(left[a.key], cfg.roundMax, cfg.weekPeople - L.people);
        if (n < Math.min(2, left[a.key])) continue;
        const date = addDays(wk, [0, 2, 4][L.camps] ?? 0); // 같은 주 안에서도 월·수·금으로 나눈다
        out.push({ id: `${a.key}-${date}`, pg: a.key, p: a.p, name: a.name, 구성: a.구성 || '', date, n, st: '제안', why: a.why.join(' / ') });
        L.people += n; L.camps++; lastWeek[a.key] = wk; left[a.key] -= n; score[a.key] *= .8;
      }
    }
    return out;
  }

  const api = { NAMES, productOf, buildStats, analyze, schedule, monday, addDays, DEFAULT, CHS };
  if (typeof module !== 'undefined') module.exports = api; else root.RP = api;
})(typeof window !== 'undefined' ? window : globalThis);
