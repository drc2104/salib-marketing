// 일정·현황 탭 시험: 가짜 저장소에 리뷰 현황을 넣고 제안 확정 → 설문 만들기 → 진행 표시까지
const puppeteer = require('C:/Users/herb4/salib-marketing/scripts/shorts/node_modules/puppeteer-core');
const fs = require('fs');
const [base, shot] = process.argv.slice(2);
const stat = JSON.parse(fs.readFileSync('C:/Users/herb4/salib-marketing/데이터/체험단/리뷰현황.json', 'utf8'));
if (process.env.FAKE_RATING) stat.cp.forEach((x, i) => { x.rating = [3.6, 4.8, 4.2][i % 3]; x.dist = [70, 10, 5, 5, 10]; });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MOCK = seed => {
  const store = { 'stat/latest': seed }, subs = [];
  const snapDoc = (id, d) => ({ id, exists: !!d, data: () => d, metadata: { fromCache: false } });
  const fire = () => subs.forEach(([col, fn]) => { const docs = Object.entries(store).filter(([k]) => k.startsWith(col + '/')).map(([k, v]) => snapDoc(k.split('/')[1], v)); fn({ docs, metadata: { fromCache: false } }); });
  const db = {
    collection: col => ({ onSnapshot: fn => { subs.push([col, fn]); setTimeout(fire, 50); return () => {}; } }),
    doc: path => ({ set: async d => { store[path] = JSON.parse(JSON.stringify(d)); setTimeout(fire, 10); }, update: async d => { Object.assign(store[path], d); setTimeout(fire, 10); }, delete: async () => { Reflect.deleteProperty(store, path); setTimeout(fire, 10); } }),
  };
  window.__store = store;
  window.claude = { use: async n => n === 'db' ? db : null };
};
(async () => {
  const [base, shot] = process.argv.slice(2), ok = (n, v) => { console.log(v ? 'ok ' : '실패', n); if (!v) process.exitCode = 1; };
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(MOCK, stat); await p.setViewport({ width: 1280, height: 900 });
  await p.goto(base + '/app.html#plan', { waitUntil: 'networkidle0' }); await sleep(500);
  const S = c => p.evaluate(c => Object.entries(window.__store).filter(([k]) => k.startsWith(c + '/')).map(e => e[1]), c);
  const tap = async s => { await p.click(s); await sleep(300); }, day = n => p.evaluate(n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); }, n);
  const setv = (s, v) => p.$eval(s, (e, v) => { e.value = v; e.dispatchEvent(new Event('change')); }, v);
  await p.screenshot({ path: shot + '/n_pc.png', fullPage: true });
  ok('미정 일정엔 리뷰 날 안 보임', !(await p.$$eval('.cal .ev', e => e.some(x => x.innerText.includes('✍')))));
  // 할 일 → 정하기 → 날짜 오늘로 → 배정
  await tap('.td [data-e]'); await p.screenshot({ path: shot + '/n_sheet.png' });
  await setv('.sheet [data-d]', await day(0)); await p.type('.sheet [data-w]', '김미영'); await tap('#mk'); await sleep(400);
  let g = await S('give'); ok('창에서 바로 배정', g.length === 1 && g[0].who === '김미영' && g[0].date === await day(0) && g[0].due > g[0].date && g[0].panel); ok('창 닫힘', !(await p.$('.sheet')));
  ok('설문 생김', (await S('panel')).length === 1);
  await tap('.td [data-do]'); g = await S('give'); ok('보냈어요', g[0].sent === await day(0));
  await tap('.cal .ev.plan'); await tap('.sheet [data-a=rev]'); g = await S('give'); ok('리뷰 올라왔어요', g[0].rev === await day(0));
  await tap('.cal .ev.done'); await tap('.sheet summary'); await setv('.sheet [data-k=rev]', ''); await p.screenshot({ path: shot + '/n_give.png' }); await tap('.sheet [data-a=save]'); g = await S('give'); ok('되돌리기', g[0].rev === '' && g[0].sent);
  // 같은 사람 경고 → 그래도 배정
  await tap('.td [data-e]'); await p.type('.sheet [data-w]', '김미영'); await tap('#mk'); ok('같은 사람 경고·이름 유지', (await p.$eval('#mk', e => e.textContent)) === '그래도 배정' && (await p.$eval('.sheet [data-w]', e => e.value)) === '김미영');
  await p.evaluate(() => { const m = document.querySelector('#mk'); m.click(); m.click(); }); await sleep(500); ok('두 번 눌러도 하나만', (await S('give')).length === 2);
  // 빈 날 → 날짜만 저장 → 배정(camp 연결)
  const d = await day(6), sel = `.cal .day[data-day="${d}"]`; if (!(await p.$(sel))) await tap('#nm');
  await p.$eval(sel, e => e.click()); await sleep(200); await p.$eval('.sheet [data-pg]', e => { e.selectedIndex = 20; e.dispatchEvent(new Event('change')); }); await tap('.sheet [data-a=save]');
  let c = await S('camp'); const mine = c.find(x => x.why === '직접 추가'); ok('날짜만 저장', mine?.date === d && mine.rev > d && mine.st === '확정');
  const short = await p.evaluate((s, n) => [...document.querySelectorAll(s + ' .ev')].findIndex(e => e.title && n && e.title.includes(n.replace(/^\d+ml\s*/, '').split(' ')[0])), sel, mine.name);
  await (await p.$$(sel + ' .ev'))[Math.max(0, short)].click(); await sleep(200); await setv('.sheet [data-d]', await day(7)); await tap('.sheet [data-a=save]'); c = await S('camp'); ok('날짜 옮기기', c.some(x => x.date > d));
  await p.evaluate(() => { calM = null; }).catch(() => {});
  const n0 = (await S('camp')).filter(x => x.st === '취소').length; await p.reload(); await sleep(600); const e0 = await p.$$eval('.cal .ev', e => e.length); await tap('.cal .ev.rec'); await tap('.sheet [data-a=del]'); ok('빼면 하나만 사라짐', (await p.$$eval('.cal .ev', e => e.length)) === e0 - 1); ok('빼기', (await S('camp')).some(x => x.st === '취소') && n0 === 0);
  // 지난 일정
  await p.evaluate(async y => { const db = await claude.use('db'); await db.doc('give/z').set({ id: 'z', who: '박지난', pg: 'x', name: '맥시텐셀', date: y, due: y, sent: '', rev: '', qty: 1, panel: '' }); }, await day(-3)); await sleep(300);
  ok('늦음 표시', (await p.$eval('.td .warn', e => e.innerText)).includes('3일 지남'));
  await p.click('#more > summary'); await sleep(100); await tap('#nm'); ok('접은 목록 열린 채 유지', await p.$eval('#more', e => e.open)); await tap('#pm'); await p.click('#more > summary');
  await p.setViewport({ width: 390, height: 844 }); await sleep(200); ok('휴대폰 가로 넘침 없음', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await p.screenshot({ path: shot + '/n_m.png', fullPage: true });
  await tap('.mlist .it'); await p.screenshot({ path: shot + '/n_ms.png' });
  for (const t of ['admin', 'give', 'status', 'drafts']) { await p.evaluate(t => location.hash = t, t); await sleep(200); } ok('다른 탭', !(await p.$('.sheet')));
  ok('오류 없음 ' + errs, !errs.length); await b.close();
})().catch(e => { console.log('실패:', e.message); process.exit(1); });
