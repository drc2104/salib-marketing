// 유튜브 쇼츠 만들기: 장면.json → 같은 폴더 쇼츠.mp4 (1080×1920, 30fps)
// 화면은 HTML을 시각 t마다 다시 그려 크롬으로 찍고, 목소리는 맥 say, 합치기는 ffmpeg-static. 모두 무료.
// 설치(한 번): cd scripts/shorts && npm install
// 사용: node scripts/shorts/build.mjs 매일/2026-12-01/쇼츠/장면.json
// 형식: 카톡 대화형(items: room/who/text/typing, card, end). 다른 요일 형식은 여기에 형을 더한다.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ffmpeg from 'ffmpeg-static';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '../..');
const FONT = path.join(ROOT, '데이터/카드뉴스/글꼴');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FPS = 30, W = 1080, H = 1920, GAP = 0.25;

const src = path.resolve(process.argv[2] || '');
if (!fs.existsSync(src)) throw new Error('장면.json 경로를 주세요');
const S = JSON.parse(fs.readFileSync(src, 'utf8'));
const dir = path.dirname(src), tmp = path.join(dir, '.작업');
fs.mkdirSync(tmp, { recursive: true });

// 1) 목소리: 줄마다 aiff, 길이는 afinfo로
const clean = s => s.replace(/[\u{1F300}-\u{1FAFF}❤️#]/gu, '').replace(/\n/g, ' ').trim();
let n = 0;
function speak(text) {
  const f = path.join(tmp, `v${n++}.aiff`);
  execFileSync('say', ['-v', S.voice || 'Yuna', '-r', String(S.rate || 185), '-o', f, clean(text)]);
  const d = parseFloat(execFileSync('afinfo', [f]).toString().match(/estimated duration: ([\d.]+)/)[1]);
  return { f, d };
}

// 2) 시간표
const audio = [], blips = [];
let t = 0.2;
const hook = speak(S.hook);
audio.push({ f: hook.f, at: t });
t += hook.d + GAP;
let room = '';
const items = S.items.map(it => {
  const x = { ...it };
  if (it.room) room = it.room;
  x.room = room;
  if (it.typing) { x.typeAt = t; t += it.typing; }
  const v = speak(it.end?.say || it.card || it.text);
  x.at = t;
  audio.push({ f: v.f, at: t });
  if (it.text) blips.push(t);
  t += v.d + (it.card ? 0.7 : GAP);
  return x;
});
const END = t + 1.5;

// 3) 소리 합치기 (목소리 + 메시지 알림음)
const blip = path.join(tmp, 'blip.wav');
execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i',
  "aevalsrc='0.25*sin(2*PI*1320*t)*exp(-t*28)':d=0.18", blip]);
const all = [...audio, ...blips.map(at => ({ f: blip, at }))];
const mix = path.join(tmp, 'mix.wav');
execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...all.flatMap(a => ['-i', a.f]), '-filter_complex',
  all.map((a, i) => `[${i}]aresample=44100,adelay=${Math.round(a.at * 1000)}:all=1[a${i}]`).join(';') +
  ';' + all.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${all.length}:normalize=0,apad[o]`,
  '-map', '[o]', '-t', String(END), mix]);

// 4) 화면
const css = `
@font-face{font-family:P;font-weight:400;src:url('file://${FONT}/Pretendard-Regular.woff2')}
@font-face{font-family:P;font-weight:700;src:url('file://${FONT}/Pretendard-Bold.woff2')}
@font-face{font-family:P;font-weight:800;src:url('file://${FONT}/Pretendard-ExtraBold.woff2')}
:root{--bg:#F6EFE7;--warm:#EDE3D7;--ink:#3A2C24;--sub:#5E4C40;--acc:#9A4E35;--taupe:#786850;--line:#E2D6C8}
*{margin:0;padding:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;background:var(--bg);color:var(--ink);font-family:P,sans-serif;word-break:keep-all;letter-spacing:-.02em;position:relative}
.top{position:absolute;left:64px;right:64px;top:150px}
.tag{display:inline-block;background:var(--taupe);color:#fff;font-weight:700;font-size:34px;padding:12px 28px;border-radius:999px}
h1{font-weight:800;font-size:82px;line-height:1.22;letter-spacing:-.045em;margin-top:28px;white-space:pre-line}
h1 em{font-style:normal;color:var(--acc)}
.panel{position:absolute;left:48px;right:120px;top:560px;height:960px;background:var(--warm);border-radius:44px;overflow:hidden}
.room{height:96px;display:flex;align-items:center;padding:0 40px;font-size:38px;font-weight:800;border-bottom:2px solid var(--line);background:#efe6db}
.view{position:absolute;left:0;right:0;top:96px;bottom:0;overflow:hidden}
.list{position:absolute;left:32px;right:32px;bottom:32px;display:flex;flex-direction:column;gap:18px}
.row{display:flex;gap:16px;align-items:flex-start;transform-origin:left bottom}
.row.me{justify-content:flex-end;transform-origin:right bottom}
.av{width:76px;height:76px;border-radius:26px;background:var(--taupe);color:#fff;font-weight:800;font-size:34px;display:flex;align-items:center;justify-content:center;flex:none}
.nm{font-size:30px;color:var(--sub);font-weight:700;margin-bottom:6px}
.b{font-size:44px;line-height:1.42;padding:22px 30px;border-radius:32px;font-weight:700;background:#fff;max-width:640px;border-top-left-radius:8px}
.me .b{background:var(--taupe);color:#fff;border-top-left-radius:32px;border-top-right-radius:8px}
.dots span{display:inline-block;width:16px;height:16px;border-radius:50%;background:var(--sub);margin:0 5px}
.ov{position:absolute;inset:0;display:none;flex-direction:column;justify-content:center;padding:0 80px 300px}
.card{background:var(--ink);color:#fff}
.card p{font-size:92px;font-weight:800;line-height:1.3;letter-spacing:-.045em;white-space:pre-line}
.end{background:var(--bg)}
.end h2{font-size:76px;font-weight:800;line-height:1.28;letter-spacing:-.045em;white-space:pre-line}
.end .body{font-size:48px;line-height:1.5;color:var(--sub);margin-top:40px;white-space:pre-line}
.end .cta{margin-top:60px;display:inline-block;align-self:flex-start;background:var(--acc);color:#fff;font-size:44px;font-weight:800;padding:24px 40px;border-radius:999px}
.end .brand{margin-top:56px;font-size:34px;color:var(--sub);font-weight:700}
`;
const avColor = { 엄마: '#9A4E35', 아빠: '#5E4C40', 오빠: '#786850' };
const page = `<!doctype html><meta charset=utf-8><style>${css}</style><body>
<div class=top><span class=tag>연출된 이야기</span><h1 id=hook></h1></div>
<div class=panel><div class=room id=room></div><div class=view><div class=list id=list></div></div></div>
<div class="ov card" id=card><p></p></div>
<div class="ov end" id=end><h2></h2><div class=body></div><span class=cta></span><div class=brand>샐리브 · 연출된 이야기입니다</div></div>
<script>
const I=${JSON.stringify(items)}, AV=${JSON.stringify(avColor)};
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
document.getElementById('hook').innerHTML=esc(${JSON.stringify(S.hook)}).replace('진짜 이유','<em>진짜 이유</em>');
const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
function row(it,body){const me=it.who==='나';
 return '<div class="row'+(me?' me':'')+'" data-at="'+it.at+'">'+(me?'':'<div class=av style="background:'+(AV[it.who]||'#786850')+'">'+it.who[0]+'</div>')+
 '<div>'+(me?'':'<div class=nm>'+esc(it.who)+'</div>')+'<div class=b>'+body+'</div></div></div>'}
window.render=t=>{
 const shown=I.filter(it=>(it.typeAt??it.at)<=t), cur=shown[shown.length-1];
 const room=cur?cur.room:I[0].room; document.getElementById('room').textContent=room;
 let h='';
 for(const it of shown){ if(!it.text||it.room!==room) continue;
  h+= it.at<=t? row(it,esc(it.text)) : row(it,'<span class=dots><span></span><span></span><span></span></span>'); }
 const L=document.getElementById('list'); L.innerHTML=h;
 const rows=L.children; if(rows.length){const r=rows[rows.length-1], at=+r.dataset.at;
  const p=ease((t-(at<=t?at:I.find(i=>i.at==at).typeAt))/0.22); r.style.transform='scale('+(0.6+0.4*p)+')'; r.style.opacity=p;}
 const card=[...I].reverse().find(it=>it.card&&it.at<=t), nxt=card&&I[I.indexOf(card)+1];
 const C=document.getElementById('card'), on=card&&(!nxt||(nxt.typeAt??nxt.at)>t);
 C.style.display=on?'flex':'none'; if(on){C.firstChild.textContent=card.card; C.firstChild.style.opacity=ease((t-card.at)/0.25);}
 const e=I.find(it=>it.end), E=document.getElementById('end');
 if(e&&e.at<=t){E.style.display='flex';E.style.opacity=ease((t-e.at)/0.3);
  E.querySelector('h2').textContent=e.end.title;E.querySelector('.body').textContent=e.end.body;E.querySelector('.cta').textContent=e.end.cta;}
 else E.style.display='none';
};
</script>`;
const html = path.join(tmp, 'page.html');
fs.writeFileSync(html, page);

// 5) 프레임을 찍어 ffmpeg에 바로 넘긴다
const out = path.join(dir, '쇼츠.mp4');
const ff = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-i', mix, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '160k', '-t', String(END), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--allow-file-access-from-files'] });
const pg = await browser.newPage();
await pg.setViewport({ width: W, height: H });
await pg.goto('file://' + html);
await pg.evaluate(() => document.fonts.ready);
const frames = Math.ceil(END * FPS);
for (let i = 0; i < frames; i++) {
  await pg.evaluate(x => window.render(x), i / FPS);
  const buf = await pg.screenshot({ type: 'jpeg', quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (i % 150 === 0) process.stdout.write(`${Math.round(i / FPS)}s `);
}
await browser.close();
ff.stdin.end();
await new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r()));
fs.writeFileSync(path.join(dir, '올리기.txt'), `제목: ${S.제목}\n\n설명:\n${S.설명}\n`);
console.log(`\n완성: ${out} (${END.toFixed(1)}초)`);
