# -*- coding: utf-8 -*-
"""체험단 화면(app.html + alt/planner/engine.js + reviews.json)을 마케팅 대시보드 '리뷰·체험단' 탭용 파일로 바꾼다.

    py -3 체험단설문/대시보드용_만들기.py   → 체험단설문/대시보드용/rc_*.js, rc.css

바꾸는 것: CSS를 .rc 안으로 가두기, 저장소 경로를 data/rc/<묶음> 으로, 주소(#)를 #reviews/<화면> 으로,
화면 요소 id 겹침 방지(rc- 접두), reviews.json → window.RC_REVIEWS. 원본(app.html 등)은 그대로 둔다(옛 사이트용).
"""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / '대시보드용'
OUT.mkdir(exist_ok=True)
src = (HERE / 'app.html').read_text(encoding='utf-8').replace('\r\n', '\n')

# ── CSS: 모든 선택자 앞에 .rc 를 붙인다 ──
css = src.split('<style>', 1)[1].split('</style>', 1)[0]


def scope_sel(sel: str) -> str:
    out = []
    for s in sel.split(','):
        s = s.strip()
        if not s:
            continue
        if s.startswith(':root[data-theme'):
            continue  # 테마 전환은 대시보드가 맡는다
        if s in (':root', 'body', 'html'):
            out.append('.rc')
        elif s == '*':
            out.append('.rc,.rc *')
        else:
            out.append('.rc ' + s)
    return ','.join(out)


def scope(block: str) -> str:
    res, i = [], 0
    while i < len(block):
        j = block.find('{', i)
        if j < 0:
            res.append(block[i:]); break
        head = block[i:j].strip()
        if head.startswith('@media') or head.startswith('@supports'):
            depth, k = 1, j + 1
            while depth:
                depth += {'{': 1, '}': -1}.get(block[k], 0); k += 1
            res.append(head + '{' + scope(block[j + 1:k - 1]) + '}\n')
            i = k; continue
        k = block.find('}', j)
        sel = scope_sel(head)
        if sel:
            res.append(sel + block[j:k + 1] + '\n')
        i = k + 1
    return ''.join(res)


rc_css = scope(css)
# 대시보드는 어두운 화면이라 어두운 색으로 고정, 바깥 여백·배경은 대시보드에 맡긴다
rc_css = rc_css.replace('color-scheme:light dark', 'color-scheme:dark', 1)
rc_css = re.sub(r'\.rc\{margin:0;background:var\(--bg\);', '.rc{margin:0;background:transparent;', rc_css)
rc_css = rc_css.replace('.rc main{max-width:860px;margin:0 auto;padding:16px 16px 120px}', '.rc main{padding:8px 0 40px}')
# 대시보드 바깥 틀 이름(.sm)과 겹치면 한 줄이 화면 높이만큼 늘어난다 → rc-sm 으로
rc_css = re.sub(r'\.sm\b(?!-)', '.rc-sm', rc_css)
rc_css = rc_css.replace('.rc nav{display:flex;gap:6px;overflow-x:auto;', '.rc nav{display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;', 1)
(OUT / 'rc.css').write_text(rc_css, encoding='utf-8')

# ── 화면 코드 ──
js = src.split('<script src="engine.js"></script>', 1)[1].split('<script>', 1)[1].rsplit('</script>', 1)[0]
rep = [
    ("$('app')", "$('rc-app')"), ("$('foot')", "$('rc-foot')"), ("$('next')", "$('rc-next')"), ("$('toast')", "$('rc-toast')"),
    ("fetch('reviews.json').then(r => r.json()).then(x => { reviews = x; route(); }).catch(() => {});",
     "reviews = window.RC_REVIEWS || [];"),
    ("location.hash.slice(1) || 'plan'", "rcView()"),
    ("location.hash = 'admin'", "rcGo('admin')"),
    ("addEventListener('hashchange', () => route());", "RCROUTE.route = route;"),
    ("location.href.split('#')[0] + '#s-' + ", "rcLink("),
    ("document.body.append(", "$('rc-root').append("),
    ("<h1>체험단 관리</h1>", "<h3 class=\"rc-h\">체험단 관리</h3>"),
    # 대시보드 '오늘' 탭이 체험단 할 일을 같이 보여 준다
    ("    const todoRow = e => {",
     "    window.RCTODO = todo.map(e => ({ date: e.date, late: e.s === 'late', t: e.src !== 'give' ? `${short(e.x)} 받을 사람 정하기` : e.k === 'give' ? `${String(e.x.who).replace(/님$/, '')}님에게 ${short(e.x)} 보내기` : `${String(e.x.who).replace(/님$/, '')}님 ${short(e.x)} 리뷰 확인` }));\n"
     "    dispatchEvent(new Event('rc-todo'));\n    const todoRow = e => {"),
]
for a, b in rep:
    n = js.count(a)
    assert n, f'못 찾음: {a}'
    js = js.replace(a, b)
js = js.replace('${e.x.who}님', "${String(e.x.who).replace(/님$/, '')}님")  # '차장님' 처럼 이미 님이 붙은 이름
js = re.sub(r'class="[^"]*"', lambda m: re.sub(r'(?<![\w-])sm(?![\w-])', 'rc-sm', m.group(0)), js)
# rcLink( 뒤 인자를 닫는다: rcLink(x.panel) 형태로
js = re.sub(r"rcLink\(([\w.]+)\)", r"rcLink(\1))", js)
js = re.sub(r"db\.collection\('(\w+)'\)", r"db.collection('data/rc/\1')", js)
js = re.sub(r"db\.doc\('(\w+)/", r"db.doc('data/rc/\1/", js)
js = re.sub(r"db\.doc\(`(\w+)/", r"db.doc(`data/rc/\1/", js)
assert 'location.hash' not in js, '남은 location.hash'
assert not re.search(r"db\.(collection|doc)\(['`](?!data/rc/)", js), '남은 저장소 경로'

head = r"""// 체험단 관리 — 마케팅 대시보드 '리뷰·체험단' 탭 안에서 돈다(체험단설문/대시보드용_만들기.py 로 만듦, 직접 고치지 말 것).
window.RCROUTE = window.RCROUTE || {};
const rcView = () => { const h = decodeURIComponent((location.hash || '').slice(1)); return RCROUTE.view || (h.startsWith('reviews/') && h.slice(8)) || 'plan'; };
// 대시보드 안 주소(#)는 claude.ai 링크로 넘어가지 않아, 복사 문구는 대시보드 주소 + 찾아가는 길로 준다
const rcLink = (id) => `샐리브 마케팅 대시보드 → 리뷰·체험단 → 체험단 배정 → 관리번호 ${id} '설문 열기'\nhttps://claude.ai/artifact/KRmYZzQiVhdCNDrtQpeffG`;
const rcGo = (v) => { RCROUTE.view = v; try { dash.setLink('reviews/' + v); } catch (e) {} RCROUTE.route && RCROUTE.route(); };
document.getElementById('rc-root').addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  e.preventDefault(); rcGo(decodeURIComponent(a.getAttribute('href').slice(1)));
});
"""
# 화면 코드는 { ... } 블록이라 안에서 boot() 가 불린다. 그 앞에 주소 도우미를 둔다.
(OUT / 'rc_app.js').write_text(head + js, encoding='utf-8')

for name in ('alt', 'planner', 'engine'):
    t = (HERE / f'{name}.js').read_text(encoding='utf-8').replace('\r\n', '\n')
    t = t.replace('})(this);', '})(window);')  # 대시보드 스크립트에서는 this 가 window 가 아닐 수 있다
    (OUT / f'rc_{name}.js').write_text(t, encoding='utf-8')
rv = (HERE / 'reviews.json').read_text(encoding='utf-8')
(OUT / 'rc_reviews.js').write_text('window.RC_REVIEWS = ' + rv.strip() + ';\n', encoding='utf-8')

for p in sorted(OUT.iterdir()):
    print(p.name, p.stat().st_size)
