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
  await p.evaluateOnNewDocument(MOCK, stat); await p.setViewport({ width: 1280, height: 1300 });
  await p.goto(base + '/app.html#plan', { waitUntil: 'networkidle0' }); await sleep(500);
  const S = c => p.evaluate(c => Object.entries(window.__store).filter(([k]) => k.startsWith(c + '/')).map(e => e[1]), c);
  const day = n => p.evaluate(n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); }, n);
  const mid = s => p.$eval(s, e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  const D = n => day(n).then(d => `.cal .day[data-day="${d}"]`), sheet = () => p.$('.sheet');
  const put = g => p.evaluate(async g => { const db = await claude.use('db'); await db.doc('give/' + g.id).set(g); }, g).then(() => sleep(200));
  const mouse = async (from, to, pic) => { await p.mouse.move(...await mid(from)); await p.mouse.down(); await p.mouse.move(...await mid(to), { steps: 8 }); if (pic) await p.screenshot({ path: shot + pic }); await p.mouse.up(); await sleep(250); };
  const G = id => S('give').then(x => x.find(g => g.id === id));
  const evs = () => p.$$eval('.cal .ev', e => e.map(x => x.closest('.day').dataset.day + x.title)), stay = (a, z) => a.filter(x => !z.includes(x)).length === 1;
  // 마우스: 사람 미정
  const e0 = await evs(), t0 = await p.$eval('.cal .ev.rec', e => e.title);
  await mouse('.cal .ev.rec', await D(6), '/d_pc.png'); let c = await S('camp');
  const d6 = await day(6), e1 = await evs(); ok('마우스로 미정 일정 옮기기', !e1.includes(e0[0]) && c.some(x => x.date === d6 && x.rev > d6)); ok('나머지 일정은 제자리', stay(e0, e1) && e1.length === e0.length); ok('놓아도 창 안 열림', !(await sheet()));
  await p.click('.cal .ev.rec'); await sleep(200); ok('누르면 창 열림', !!(await sheet())); await p.click('.sheet [data-x]'); await sleep(100);
  // 배정된 일정
  const g0 = { id: 'a', who: '김시험', pg: 'x', name: '맥시텐셀', date: await day(1), due: await day(5), sent: '', rev: '', qty: 1, panel: '' };
  await put(g0); const mine = k => `.cal .ev[title*="김시험"][title*="${k}"]`;
  await mouse(mine('보내기'), await D(3)); let g = await G('a'); ok('보낼 날 옮기면 리뷰 날도 따라감', g.date === await day(3) && g.due === await day(7));
  await mouse(mine('리뷰'), await D(9)); g = await G('a'); ok('리뷰 날만 옮기기', g.date === await day(3) && g.due === await day(9));
  await mouse(mine('리뷰'), await D(1)); g = await G('a'); ok('보낸 날보다 빠른 리뷰 막기', g.due === await day(9));
  await mouse(mine('리뷰'), 'h1'); g = await G('a'); ok('달력 밖에 놓으면 그대로', g.due === await day(9) && !(await p.$('.drag')));
  await p.mouse.move(...await mid(mine('리뷰'))); await p.mouse.down(); await p.mouse.move(...await mid(await D(5)), { steps: 5 });
  await put({ ...g0, id: 'b', who: '다른창' }); ok('끄는 중 새 자료 와도 유지', !!(await p.$('.drag'))); await p.keyboard.press('Escape'); await p.mouse.up(); await sleep(150); ok('Esc 취소', (await G('a')).due === await day(9) && !(await p.$('.drag')));
  await p.keyboard.press('Tab'); if (await sheet()) { await p.click('.sheet [data-x]'); await sleep(100); }
  await put({ ...g0, sent: await day(0) }); await mouse(mine('보내기'), await D(2)); ok('끝난 일 미래로 막기', (await G('a')).sent === await day(0));
  await mouse(mine('보내기'), await D(-1)); ok('끝난 일 실제 날짜 고치기', (await G('a')).sent === await day(-1));
  await p.evaluate(() => { for (const k of Object.keys(window.__store)) if (/^give\//.test(k)) Reflect.deleteProperty(window.__store, k); }); await put(g0);
  // 손가락
  await p.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true }); await p.reload(); await sleep(600); await put(g0);
  await p.$eval('.calh', e => e.scrollIntoView()); await sleep(100);
  const finger = async (to, hold, pic) => { const a = await mid(mine('보내기')), z = await mid(to), T = p.touchscreen; await T.touchStart(...a); await sleep(hold); for (let i = 1; i <= 8; i++) { await T.touchMove(a[0] + (z[0] - a[0]) * i / 8, a[1] + (z[1] - a[1]) * i / 8); await sleep(16); } if (pic) await p.screenshot({ path: shot + pic }); await T.touchEnd(); await sleep(300); };
  const y0 = await p.evaluate(() => scrollY); await finger(await D(3), 450, '/d_m.png'); g = await G('a');
  ok('휴대폰 꾹 눌러 옮기기', g.date === await day(3) && g.due === await day(7)); ok('끄는 동안 화면 안 밀림', y0 === await p.evaluate(() => scrollY)); ok('휴대폰 창 안 열림', !(await sheet()));
  await finger(await D(-8), 0); ok('바로 밀면 스크롤만(안 옮겨짐)', (await G('a')).date === await day(3));
  await p.$eval('.calh', e => e.scrollIntoView()); await p.tap(mine('보내기')); await sleep(300); ok('휴대폰 톡 누르면 창', !!(await sheet()));
  ok('오류 없음 ' + errs, !errs.length); await b.close();
})().catch(e => { console.log('실패:', e.message); process.exit(1); });
