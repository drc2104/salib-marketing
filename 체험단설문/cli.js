// 체험단 설문 명령:  node cli.js 링크 <제품> <명수> | 초안 [응답.json] | 검사 | 현황
// 제품: 모달심리스 감쪽안심 방탄팬티 안심퀸 프리미엄데오 나이트 (별칭 허용)
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const E = require('./engine.js');
const DIR = process.env.RC_DIR || path.join(os.homedir(), 'salib-marketing', '데이터', '체험단'); // RC_DIR: 시험용 폴더
const ASSIGN = path.join(DIR, '설문배정.csv'), LEDGER = path.join(DIR, '관리대장.csv'), DRAFTS = path.join(DIR, '초안');
const SIMPY = path.join(os.homedir(), '.claude', 'skills', 'review-campaign', 'similarity.py');
const BASE = process.env.RC_BASE || fs.readFileSync(path.join(__dirname, 'site.txt'), 'utf8').trim(); // 설문 화면 주소
const LEDGER_HEAD = ['번호', '관리번호', '플랫폼', '제품명', '응답일', '배정 질문', '선택 답변', '핵심 소재', '사용 키워드', '글자 수', '유사도', '중복 여부', '차별점', '검토 상태', '사용 여부'];
const ALIAS = { 감쪽안심팬티: '감쪽안심', 감쪽: '감쪽안심', 모달: '모달심리스', 방탄: '방탄팬티', 남성방탄팬티: '방탄팬티', 안심퀸프리미엄: '안심퀸', 데오: '프리미엄데오', 나이트팬티: '나이트' };

const q = v => /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
function readCsv(f) { // 따옴표 안 줄바꿈까지 읽는 작은 파서
  if (!fs.existsSync(f)) return [];
  const t = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''), rows = [[]]; let cur = '', inq = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inq) { if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') inq = false; else cur += c; }
    else if (c === '"') inq = true; else if (c === ',') { rows[rows.length - 1].push(cur); cur = ''; }
    else if (c === '\n') { rows[rows.length - 1].push(cur.replace(/\r$/, '')); cur = ''; rows.push([]); } else cur += c;
  }
  if (cur || rows[rows.length - 1].length) rows[rows.length - 1].push(cur);
  const [h, ...body] = rows.filter(r => r.length > 1);
  return h ? body.map(r => Object.fromEntries(h.map((k, i) => [k, r[i] ?? '']))) : [];
}
const writeCsv = (f, head, rows) => fs.writeFileSync(f, '\uFEFF' + [head, ...rows.map(r => head.map(k => r[k] ?? ''))].map(r => r.map(q).join(',')).join('\n') + '\n');
const today = () => new Date().toLocaleDateString('sv');

function links(prodArg, n) {
  const p = ALIAS[prodArg] || prodArg;
  if (!E.PRODUCTS[p]) throw new Error('제품 이름을 모르겠어요: ' + prodArg + ' (가능: ' + Object.keys(E.PRODUCTS).join(', ') + ')');
  const rows = readCsv(ASSIGN), hist = {};
  for (const r of rows.slice(-50)) for (const x of (r['질문계획'] || '').split(' ').filter(Boolean)) hist[x] = (hist[x] || 0) + 1; // 최근 50명에게 배정된 질문
  const ymd = today().slice(2).replace(/-/g, ''), pre = E.PRODUCTS[p].code + '-' + ymd + '-';
  let k = rows.filter(r => r['관리번호'].startsWith(pre)).length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const id = pre + String(++k).padStart(2, '0'), cfg = E.plan(p, id, hist);
    cfg.x.slice(0, cfg.n).forEach(x => hist[x] = (hist[x] || 0) + 1); // 같은 회차 안에서도 질문 조합이 몰리지 않게
    const url = BASE + '?c=' + E.encode(cfg);
    rows.push({ 관리번호: id, 제품: p, 배정일: today(), 질문계획: cfg.x.slice(0, cfg.n).join(' '), 링크: url });
    out.push(`${id}  ${url}`);
  }
  writeCsv(ASSIGN, ['관리번호', '제품', '배정일', '질문계획', '링크'], rows);
  console.log(out.join('\n'));
}

async function responses(file) {
  if (file) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const cfgTxt = fs.readFileSync(path.join(__dirname, 'config.js'), 'utf8'), url = (cfgTxt.match(/endpoint:\s*'([^']*)'/) || [])[1];
  if (!url) throw new Error('응답 저장소 주소가 없어요. 관리자 화면에서 "JSON 복사" 후 파일로 주세요.');
  return (await fetch(url + '?key=' + encodeURIComponent(process.env.RC_KEY || ''))).json();
}

async function drafts(file) {
  const all = await responses(file), led = readCsv(LEDGER);
  const done = new Set(led.map(r => r['관리번호']));
  const doneResp = path.join(DIR, '설문응답.json'), kept = fs.existsSync(doneResp) ? JSON.parse(fs.readFileSync(doneResp, 'utf8')) : [];
  fs.mkdirSync(DRAFTS, { recursive: true });
  let made = 0;
  const ALL = E.draftAll(all.filter(r => r && r.i && E.PRODUCTS[r.p] && r.done !== false)); // 앞 초안들과 말투·형식이 겹치지 않게
  for (const r of all) {
    if (!r || !r.i || !E.PRODUCTS[r.p] || r.done === false || r.test || done.has(r.i)) continue; // 응답 중인 것은 건너뜀
    const twin = kept.find(o => E.answerSim(o, r) >= 0.8); // 같은 응답을 여러 사람 리뷰로 쓰지 않는다
    const text = ALL[r.i].text, f = path.join(DRAFTS, `${r.i}.txt`);
    fs.writeFileSync(f, text);
    const simOut = execFileSync('py', [SIMPY, f, E.PRODUCTS[r.p].short], { encoding: 'utf8' });
    const top = (simOut.match(/- (중복 의심|유사|통과) ([\d.]+)\s+(.*)/) || []);
    const negs = Object.entries(r.a).flatMap(([qq, v]) => v.filter(t => E.QM[qq].opts.find(o => o.t === t)?.neg));
    const lacking = ['q9', 'q10', 'q8', 'q12', 'q11', 'q14'].filter(qq => (r.a[qq] || []).some(t => E.QM[qq].opts.find(o => o.t === t && (o.s || o.f) && !o.ex)));
    led.push({
      번호: led.length + 1, 관리번호: r.i, 플랫폼: '', 제품명: E.PRODUCTS[r.p].name, 응답일: r.d,
      '배정 질문': r.asked.join(' '), '선택 답변': Object.entries(r.a).map(([k, v]) => k + ':' + v.join('/')).join(' | '),
      '핵심 소재': (r.a.q18 || []).join('/') + (negs.length ? ' · 아쉬움: ' + negs.join('/') : ''),
      '사용 키워드': E.PRODUCTS[r.p].short, '글자 수': text.length, 유사도: top[2] ? `${top[2]} ${top[3]}` : '',
      '중복 여부': twin ? `응답 중복(${twin.i})` : top[1] || '', 차별점: lacking.map(qq => E.QM[qq].title.replace(/[?은요]+$/, '')).join(', '),
      '검토 상태': '체험단 검토 전', '사용 여부': '미사용',
    });
    kept.push({ i: r.i, p: r.p, a: r.a });
    made++;
    console.log(`■ ${r.i} · ${E.PRODUCTS[r.p].name}\n${text}\n검수: ${top[1] || '-'} ${top[2] || ''}${twin ? ' · 응답 중복 ' + twin.i : ''}\n`);
  }
  writeCsv(LEDGER, LEDGER_HEAD, led);
  fs.writeFileSync(doneResp, JSON.stringify(kept));
  console.log(`새 초안 ${made}건 · 관리대장 ${led.length}건`);
}

function check() {
  for (const f of fs.readdirSync(DRAFTS).filter(x => x.endsWith('.txt'))) {
    const out = execFileSync('py', [SIMPY, path.join(DRAFTS, f)], { encoding: 'utf8' }).split('\n')[1];
    console.log(f.replace('.txt', ''), out);
  }
}

function status() {
  const a = readCsv(ASSIGN), l = readCsv(LEDGER), done = new Set(l.map(r => r['관리번호']));
  const by = {};
  for (const r of a) { const b = by[r['제품']] ||= { 배정: 0, 초안: 0 }; b.배정++; if (done.has(r['관리번호'])) b.초안++; }
  for (const [p, b] of Object.entries(by)) console.log(`${p}: 배정 ${b.배정} · 응답·초안 ${b.초안} · 미응답 ${b.배정 - b.초안}`);
  const st = {}; l.forEach(r => st[r['검토 상태']] = (st[r['검토 상태']] || 0) + 1);
  console.log('검토 상태:', JSON.stringify(st), '· 사용:', l.filter(r => r['사용 여부'] === '사용').length);
}

const [cmd, ...args] = process.argv.slice(2);
(async () => {
  if (cmd === '링크') links(args[0], +args[1] || 1);
  else if (cmd === '초안') await drafts(args[0]);
  else if (cmd === '검사') check();
  else if (cmd === '현황') status();
  else console.log('사용: node cli.js 링크 <제품> <명수> | 초안 [응답.json] | 검사 | 현황');
})().catch(e => { console.error(e.message); process.exit(1); });
