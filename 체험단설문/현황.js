// 매일 새벽: 데이터/리뷰.csv + 리뷰_상태.csv → 데이터/체험단/리뷰현황.json (사이트 '일정·현황' 탭이 읽는 stat/latest 문서 내용)
//   node 현황.js            → 파일 만들고 요약 출력
//   node 현황.js --selftest
const fs = require('fs'), path = require('path');
const RP = require('./planner.js');
const BASE = process.env.RC_BASE || path.join(require('os').homedir(), 'salib-marketing', '데이터');
const parse = f => { // 따옴표 있는 CSV
  if (!fs.existsSync(f)) return [];
  const t = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''), rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += c; }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const [h, ...b] = rows; return b.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ''])));
};
const today = () => new Date().toLocaleDateString('sv', { timeZone: 'Asia/Seoul' });

// 쿠팡공개_<날짜>.json 들 → 판매 페이지별 최신 결과 {key: {r, day}}
function coupangPages(base = BASE) {
  const logd = path.join(base, '..', '_workspace', '로그'), out = {}, mine = new Set(pageList().map(x => x.id));
  if (!fs.existsSync(logd)) return out;
  for (const f of fs.readdirSync(logd).filter(x => /^쿠팡공개_.*\.json$/.test(x)).sort()) {
    const day = f.slice(5, 15);
    for (const r of JSON.parse(fs.readFileSync(path.join(logd, f), 'utf8'))) if (Array.isArray(r) && (mine.has(r[5]) || /샐리브/.test(r[0])))  // 데오는 이름에 '샐리브'가 없어 번호로도 거른다
      out[r[5] || r[0] + '|' + r[1]] = { r, day };
  }
  return out;
}

const pageList = () => JSON.parse(fs.readFileSync(path.join(__dirname, '쿠팡상품.json'), 'utf8')).페이지;

function build(base = BASE, day = today()) {
  const status = Object.fromEntries(parse(path.join(base, '리뷰_상태.csv')).map(r => [r.채널, { state: r.수집상태, time: r.수집시각, total: r.총리뷰수 }]));
  const rows = parse(path.join(base, '리뷰.csv')), st = RP.buildStats(rows, day, status);
  // 쿠팡 판매 페이지별 전체 평점·리뷰 수 (가장 최근 쿠팡공개_*.json: [상품, 총리뷰수, 리뷰들, 평점, [5점..1점 %], 상품번호])
  // 하룻밤에 일부만 읽으므로 지난 파일들을 합친다(같은 페이지는 최신 값)
  // 쿠팡 판매 페이지(세트 포함) 전부: 목록(쿠팡상품.json) + 밤마다 읽은 최신 값 + 리뷰.csv 의 최근 30일
  const seen = coupangPages(base), t30 = new Date(Date.parse(day) - 30 * 864e5).toISOString().slice(0, 10);
  st.cp = pageList().map(m => {
    const r = seen[m.id]?.r || [], mine = rows.filter(x => x.채널 === '쿠팡' && x.상품.endsWith('#' + m.id) && String(x.작성일).slice(0, 10) >= t30);
    const stars = mine.map(x => +x.별점).filter(Boolean);
    return { ...m, p: m.상품, name: m.이름, total: r[1] ?? (seen[m.id] ? 0 : m.리뷰),  // 읽었는데 리뷰 수가 없으면 0개
      rating: r[3] ?? null, dist: r[4] ?? null, attrs: r[6] || '', read: seen[m.id]?.day || '',
      n30: mine.length, low30: stars.filter(x => x <= 3).length, avg30: stars.length ? +(stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(2) : null,
      last: mine.map(x => String(x.작성일).slice(0, 10)).sort().pop() || '' };
  });
  // 최근 90일 3점 이하 리뷰 원문 (상품별 사유 확인용)
  const cut = new Date(Date.parse(day) - 90 * 864e5).toISOString().slice(0, 10);
  st.lows = rows.filter(r => +r.별점 && +r.별점 <= 3 && String(r.작성일).slice(0, 10) >= cut)
    .map(r => ({ p: RP.productOf(r.상품), pg: (String(r.상품).match(/#(\d+)$/) || [])[1] || '', ch: r.채널, d: String(r.작성일).slice(0, 10), s: +r.별점, t: String(r.내용 || '').replace(/^\(내용 없음 \d+\)$/, '').slice(0, 200) }));
  return st;
}

if (process.argv.includes('--coupang-next')) { // 오늘 밤 읽을 쿠팡 페이지: 한 번도 안 읽었거나 오래된 순서로 N개
  const n = +process.argv[process.argv.indexOf('--coupang-next') + 1] || 15, seen = coupangPages();  // 하룻밤 15개(12-22 29개 한 번에 읽다 23번째에서 차단) → 이틀에 한 바퀴
  const last = id => Object.values(seen).find(x => x.r[5] === id)?.day || '';
  const ids = pageList().map(x => x.id);
  console.log(ids.map((id, i) => [id, last(id), i]).sort((a, b) => a[1].localeCompare(b[1]) || a[2] - b[2]).slice(0, n).map(x => x[0]).join(' '));
} else if (process.argv.includes('--selftest')) {
  const assert = require('assert');
  assert.equal(RP.productOf('방탄팬티 샐리브 남성 요실금팬티 소취 전문 데오'), '방탄팬티');
  assert.equal(RP.productOf('샐리브 프리미엄 데오 나이트'), '나이트');
  assert.equal(RP.productOf('샐리브 여성요실금팬티 모달 심리스'), '모달심리스');
  assert.equal(RP.productOf('샐리브 여성 요실금팬티 50ml 프리미엄 뷰티 2p'), '프리미엄데오');
  assert.equal(RP.productOf('샐리브 여성 요실금팬티 40ml 맥시텐셀'), '맥시');
  const pg = (id, o) => ({ id, p: '방탄팬티', name: id, total: 20, read: '2026-12-21', n30: 3, last: '2026-12-20', ...o });
  assert(RP.analyze({ updated: '2026-12-21', cp: [pg('a', { rating: 3.6 })] })[0].why.some(w => /평점 3.6/.test(w)), '낮은 평점');
  const an = RP.analyze({ updated: '2026-12-21', cp: [pg('많음'), pg('적음', { total: 1, n30: 0, last: '' })] });
  assert.equal(an[0].id, '적음', '리뷰 적은 페이지가 먼저'); assert.equal(an.find(a => a.id === '많음').need, false, '리뷰 많은 페이지는 여유');
  // 일정(12-22 2차): 급한 3페이지 집중, 페이지마다 30일 5건·5일 간격, 주 5건, 하루 리뷰 2개, 리뷰 = 제공 + 3~5일
  const many = Array.from({ length: 10 }, (_, i) => ({ key: 'p' + i, id: 'p' + i, p: '안심퀸', rank: i + 1, size: i < 2 ? 4 : 9, need: true, why: [] }));
  const camps = [{ pg: 'p0', p: '안심퀸', date: '2026-12-26', n: 1, st: '확정' }];
  const sc = RP.schedule(many, camps, '2026-12-22'), all = sc.concat(camps.map(c => ({ ...c, rev: RP.addDays(c.date, 3) })));
  const grp = k => all.reduce((o, c) => ((o[k(c)] ||= []).push(c), o), {});
  for (const [w, xs] of Object.entries(grp(c => RP.monday(c.date)))) assert(xs.length <= 5, w + ' 주 5건');
  for (const [pg, xs] of Object.entries(grp(c => c.pg))) { const d = xs.map(c => c.date).sort(); for (let i = 1; i < d.length; i++) assert(RP.days(d[i - 1], d[i]) >= 5, pg + ' 5일 간격 ' + d); for (let i = 5; i < d.length; i++) assert(RP.days(d[i - 5], d[i]) >= 30, pg + ' 30일 5건'); }
  assert(Object.values(grp(c => c.rev)).every(x => x.length <= 2), '하루 리뷰 2개');
  assert(sc.every(c => RP.days(c.date, c.rev) >= 3 && RP.days(c.date, c.rev) <= 5), '리뷰 = 제공+3~5일');
  const first2w = sc.filter(c => c.date < '2027-01-04'); assert(new Set(first2w.map(c => c.pg)).size <= 3, '처음엔 급한 3페이지만 ' + [...new Set(first2w.map(c => c.pg))]);
  assert.equal(sc.filter(c => c.pg === 'p0').length, 3, 'p0 은 필요 4건 중 확정 1건 빼고 3건');
  assert(sc.some(c => c.pg === 'p3'), '앞 페이지가 다 차면 다음 페이지가 들어옴');
  const d0 = RP.suggestDue('2026-12-28', 'a', []), gap = d => RP.days('2026-12-28', d);
  assert(gap(d0) >= 3 && gap(d0) <= 5, '리뷰 날 = 제공+3~5일 ' + d0);
  assert.notEqual(RP.suggestDue('2026-12-28', 'a', [{ pg: 'b', due: d0 }, { pg: 'c', due: d0 }]), d0, '하루 2개 차면 다른 날');
  assert.equal(RP.analyze({ updated: '2026-12-21', cp: [pg('x', { total: 20, rating: 4.9 }), pg('y', { total: 20, low30: 1 })] })[0].id, 'y', '3점 이하 있으면 1등급');
  console.log('selftest ok — 제안', sc.length, '건');
} else {
  const s = build(), out = path.join(BASE, '체험단', '리뷰현황.json');
  fs.writeFileSync(out, JSON.stringify(s));
  console.log('저장:', out);
  for (const a of RP.analyze(s)) console.log(`${a.rank}. ${a.tierName} [${a.id}] ${a.name} (${a.구성 || ''} ${a.배송 || ''}) 리뷰 ${a.total}개${a.rating != null ? ' ★' + a.rating : ''} — 권장 ${a.need ? a.size + '명' : '-'} — ${a.why.join(' / ')}`);
}
module.exports = { build };
