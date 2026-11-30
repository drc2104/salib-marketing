"""카드뉴스 카드.json → 인스타그램용 PNG(1080×1350). 표준 라이브러리 + 맥의 크롬만 쓴다.

사용: python3 scripts/card_render.py 매일/2026-11-26/카드뉴스2/카드.json
결과: 같은 폴더에 01.png … 0N.png, 캡션.txt
디자인 v2 (2026-11-26, salib__bside 카드뉴스): 흰 바탕, Pretendard 굵은 제목, 코럴 강조색 하나,
대화(말풍선) 표지, 큰 숫자, 신호 체크 카드. 글꼴은 데이터/카드뉴스/글꼴/, 사진은 데이터/카드뉴스/사진/.
카드 형: 대화표지 · 숫자 · 신호 · 대화마무리
"""
import html
import re
import json
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "데이터" / "카드뉴스" / "글꼴"
PHOTO = ROOT / "데이터" / "카드뉴스" / "사진"
ART = ROOT / "데이터" / "카드뉴스" / "그림"  # ChatGPT로 만든 그림(인물 설정: 인물설정.png)
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W, H = 1080, 1350

# 글자 크기: 휴대폰(약 390pt 폭)에서 본문 17pt 이상, 작은 글씨 10.8pt 이상이 되게 잡았다(40~50대 독자).
# 색: 샐리브 로고·피드의 웜 베이지·브라운. 아이보리 바탕 대비 ink 11.8 / sub 7.1 / acc 5.2 / taupe 4.8 (4.5:1 기준 통과)
CSS = """
@font-face{font-family:P;font-weight:400;src:url('{FONT}/Pretendard-Regular.woff2')}
@font-face{font-family:P;font-weight:700;src:url('{FONT}/Pretendard-Bold.woff2')}
@font-face{font-family:P;font-weight:800;src:url('{FONT}/Pretendard-ExtraBold.woff2')}
@font-face{font-family:Pen;src:url('{FONT}/NanumPenScript-Regular.ttf')}
:root{--bg:#F6EFE7;--warm:#EDE3D7;--ink:#3A2C24;--sub:#5E4C40;--acc:#9A4E35;--taupe:#786850;--line:#E2D6C8}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1350px;overflow:hidden}
body{background:var(--bg);color:var(--ink);font-family:P,sans-serif;word-break:keep-all;letter-spacing:-.02em}
.c{position:absolute;inset:0;padding:80px 88px 72px;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center}
.tag{background:var(--taupe);color:#fff;font-weight:700;font-size:34px;padding:14px 30px;border-radius:999px;letter-spacing:-.01em}
.pg{font-size:34px;color:var(--sub);font-weight:700}
h1{font-weight:800;font-size:80px;line-height:1.24;letter-spacing:-.045em}
h1 em{font-style:normal;background:linear-gradient(transparent 60%,rgba(154,78,53,.30) 60%);padding:0 4px}
.body{font-size:48px;line-height:1.5;color:var(--sub);margin-top:32px}
.src{font-size:30px;color:var(--sub);padding-top:28px}
.foot{display:flex;justify-content:space-between;align-items:center;font-size:30px;color:var(--sub);font-weight:700;margin-top:28px}
.mid{margin:auto 0}
/* 말풍선 */
.chat{display:flex;flex-direction:column;gap:22px}
.b{max-width:86%;font-size:46px;line-height:1.45;padding:26px 34px;border-radius:36px;font-weight:700}
.b.me{align-self:flex-end;background:var(--taupe);color:#fff;border-bottom-right-radius:10px}
.b.mom{align-self:flex-start;background:#fff;color:var(--ink);border-bottom-left-radius:10px;box-shadow:0 2px 0 var(--line)}
.who{font-size:32px;color:var(--sub);font-weight:700;margin-bottom:-10px}
.who.me{align-self:flex-end}
/* 대화표지 */
.cover .stage{background:var(--warm);border-radius:44px;padding:56px 48px;margin-top:44px}
.cover .b{font-size:50px;padding:30px 38px}
.cover h1{font-size:88px}
.cover .body{font-size:44px;margin-top:26px}
/* 그림 표지: 그림을 위에 꽉 채우고 아래로 아이보리에 녹인다. 엄마 대사는 손글씨 */
.cover2 .art{position:absolute;left:0;right:0;top:0;height:880px;background:var(--bg) center 30%/cover no-repeat}
.cover2 .art:after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(246,239,231,0) 55%,var(--bg) 97%)}
.cover2 .c{padding-top:48px}
.cover2 .top .pg{background:var(--bg);border-radius:999px;padding:8px 20px}
.quote{margin-top:auto;font-family:Pen;font-size:86px;line-height:1.1;color:var(--ink);letter-spacing:0;-webkit-text-stroke:.8px var(--ink)}
.quote small{display:block;font-family:P;font-size:30px;font-weight:700;color:var(--sub);letter-spacing:-.01em;margin-bottom:6px}
.cover2 h1{font-size:86px;margin-top:30px}
.cover2 .body{font-size:42px;margin-top:20px}
/* 그림이 있는 안쪽 장: 그림을 위에 꽉 채우고 아래로 녹인다(표지와 같은 방식) */
.pic .art{position:absolute;left:0;right:0;top:0;height:720px;background:var(--bg) center 28%/cover no-repeat}
.pic .art:after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(246,239,231,0) 50%,var(--bg) 96%)}
.pic .c{padding-top:48px}
.pic .top .pg{background:var(--bg);border-radius:999px;padding:8px 20px}
.pic .lab{margin-top:auto;display:flex;align-items:baseline;gap:14px;color:var(--acc);font-weight:800}
.pic .lab b{font-size:96px;line-height:.9;letter-spacing:-.05em}
.pic .lab span{font-size:40px}
.pic h1{font-size:72px;margin-top:18px}
.pic .why2{font-size:44px;line-height:1.5;color:var(--sub);margin-top:22px}
.pic .src{padding-top:18px;font-size:28px}
.pic.end .art{height:600px;background-position:center 20%}
.pic.end h1{font-size:70px;margin-top:0}
.pic.end .chat{margin-top:26px;gap:14px}
.pic.end .b{font-size:42px;padding:20px 30px}
.pic.end .prod2{font-size:36px;color:var(--sub);margin-top:24px}
.pic.end .prod2 b{color:var(--ink)}
.pic.end .save{margin-top:22px}
/* 사람 그림표: 10명 중 몇 명 */
.ppl{display:flex;gap:14px;margin-top:44px}
.ppl i{width:70px;height:120px;border-radius:35px 35px 14px 14px;background:var(--line);position:relative}
.ppl i:before{content:"";position:absolute;left:15px;top:-50px;width:40px;height:40px;border-radius:50%;background:inherit}
.ppl i.on{background:var(--acc)}
.ppl{margin-top:96px}
/* 숫자 */
.num{font-weight:800;font-size:200px;line-height:1;color:var(--acc);letter-spacing:-.06em}
.stat h1{font-size:74px;margin-top:40px}
/* 신호 */
.sig .no{display:flex;align-items:baseline;gap:18px;color:var(--acc);font-weight:800}
.sig .no b{font-size:170px;line-height:.9;letter-spacing:-.06em}
.sig .no span{font-size:44px}
.sig h1{font-size:82px;margin-top:36px}
.why{background:var(--warm);border-radius:36px;padding:40px 44px;margin-top:56px}
.why h2{font-size:36px;color:var(--acc);font-weight:800;letter-spacing:0}
.why p{font-size:48px;line-height:1.5;color:var(--ink);margin-top:14px}
/* 대화마무리 */
.end h1{font-size:70px}
.end .chat{margin-top:32px;gap:16px}
.end .b{font-size:44px;padding:24px 32px}
.prod{display:flex;gap:30px;align-items:center;margin-top:36px;padding-top:30px;border-top:2px solid var(--line)}
.prod .ph{flex:none;width:150px;height:150px;border-radius:28px;background:#fff center/cover no-repeat;border:2px solid var(--line)}
.prod p{font-size:38px;line-height:1.45;color:var(--sub)}
.prod p b{color:var(--ink);font-size:42px}
.save{display:flex;align-items:center;justify-content:center;gap:16px;margin-top:36px;padding:30px;border-radius:999px;background:var(--ink);color:#fff;font-size:40px;font-weight:700}
"""

BOOKMARK = '<svg width="30" height="36" viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true"><path d="M4 2h16v24l-8-6-8 6z"/></svg>'


def t(s):
    """글자 이스케이프 + 줄바꿈 + **강조**."""
    # **강조** 는 강조색(<em>)으로
    return re.sub(r"\*\*(.+?)\*\*", r"<em>\1</em>", html.escape(s or "")).replace("\n", "<br>")


DAY_ART = None  # render()가 그날 폴더의 그림/ 로 정한다


def art_uri(name):
    """그날 폴더의 그림을 먼저, 없으면 공용 그림 폴더에서 찾는다."""
    if DAY_ART and (DAY_ART / name).exists():
        return (DAY_ART / name).as_uri()
    assert (ART / name).exists(), f"그림 없음: {name}"
    return (ART / name).as_uri()


def chat(lines):
    out, prev = [], None
    for who, msg in lines:
        cls = "me" if who == "나" else "mom"
        if who != prev:
            out.append(f'<div class="who {cls}">{t(who)}</div>')
        out.append(f'<div class="b {cls}">{t(msg)}</div>')
        prev = who
    return '<div class="chat">' + "".join(out) + "</div>"


def card_html(card, i, n, series):
    kind = card["형"]
    top = f'<div class="top"><span class="tag">{t(series)}</span><span class="pg">{i} / {n}</span></div>'
    foot = f'<div class="foot"><span>@salib__bside</span><span>{"넘겨서 보기 →" if i == 1 else "SALIB"}</span></div>'
    title = f'<h1>{t(card.get("제목"))}</h1>'
    body = f'<p class="body">{t(card.get("본문"))}</p>' if card.get("본문") else ""
    src = f'<p class="src">출처: {t(card["출처"])}</p>' if card.get("출처") else ""
    if kind == "대화표지" and card.get("그림"):
        art = f'<div class="art" style="background-image:url(\'{art_uri(card["그림"])}\')"></div>'
        quote = '<div style="margin-top:auto"></div>'  # 대사가 없어도 제목은 아래쪽에
        if card.get("대사"):  # 대사 없는 표지도 된다(엄마 대사 표지는 주 2번까지)
            who, line = card["대사"]
            quote = f'<p class="quote"><small>{t(who)}</small>“{t(line)}”</p>'
        return page_html("cover2", art, top + quote + title + body + foot)
    if kind == "대화표지":
        cls, inner = "cover", f'<div class="stage">{chat(card["대화"])}</div><div class="mid"></div>{title}{body}'
    elif kind == "숫자":
        ppl = ""
        if card.get("사람"):
            total, on = card["사람"]
            ppl = '<div class="ppl">' + "".join(f'<i class="{"on" if k < on else ""}"></i>' for k in range(total)) + "</div>"
        cls, inner = "stat", f'<div class="mid"><div class="num">{t(card["숫자"])}</div>{title}{body}{ppl}</div>{src}'
    elif kind == "신호" and card.get("그림"):
        pos = card.get("그림위치", "center 28%")  # 그림마다 중요한 부분(얼굴·발 등)이 보이게 세로 위치를 고른다
        art = f'<div class="art" style="background-image:url(\'{art_uri(card["그림"])}\');background-position:{pos}"></div>'
        lab = f'<div class="lab"><b>{card["번호"]:02d}</b><span>{t(card.get("꼬리", "번째 신호"))}</span></div>'
        return page_html("pic", art, top + lab + title + f'<p class="why2">{t(card["이유"])}</p>' + src + foot)
    elif kind == "대화마무리" and card.get("그림"):
        art = f'<div class="art" style="background-image:url(\'{art_uri(card["그림"])}\')"></div>'
        name, _, rest = (card.get("제품") or "").partition("\n")
        if card.get("사진"):  # 제품 사진이 있으면 사진 옆에 이름·설명
            ph = f'<div class="ph" style="background-image:url(\'{(PHOTO / card["사진"]).as_uri()}\')"></div>'
            prod = f'<div class="prod">{ph}<p><b>{t(name)}</b><br>{t(rest)}</p></div>'
        else:
            prod = f'<p class="prod2"><b>{t(name)}</b> · {t(rest)}</p>' if card.get("제품") else ""
        save = f'<div class="save">{BOOKMARK}{t(card["저장"])}</div>'
        return page_html("pic end", art, top + '<div style="margin-top:auto"></div>' + title + chat(card["대화"]) + prod + save + foot)
    elif kind == "신호":
        no = f'<div class="no"><b>{card["번호"]:02d}</b><span>{t(card.get("꼬리", "번째 신호"))}</span></div>'
        why = f'<div class="why"><h2>왜 그럴까요</h2><p>{t(card["이유"])}</p></div>'
        cls, inner = "sig", f'<div class="mid">{no}{title}{why}</div>{src}'
    elif kind == "대화마무리":
        ph = f'<div class="ph" style="background-image:url(\'{(PHOTO / card["사진"]).as_uri()}\')"></div>' if card.get("사진") else ""
        name, _, rest = (card.get("제품") or "").partition("\n")
        prod = f'<div class="prod">{ph}<p><b>{t(name)}</b><br>{t(rest)}</p></div>' if card.get("제품") else ""
        save = f'<div class="save">{BOOKMARK}{t(card["저장"])}</div>'
        cls, inner = "end", f'<div class="mid">{title}{chat(card["대화"])}{prod}{save}</div>'
    else:
        raise SystemExit(f"모르는 카드 형: {kind}")
    return page_html(cls, "", top + inner + foot)


def page_html(cls, extra, content):
    css = CSS.replace("{FONT}", FONT.as_uri())
    return (f'<!doctype html><html><head><meta charset="utf-8"><style>{css}</style></head>'
            f'<body class="{cls}">{extra}<div class="c">{content}</div></body></html>')


def png_size(p):
    with open(p, "rb") as f:
        head = f.read(24)
    assert head[:8] == b"\x89PNG\r\n\x1a\n", f"{p} 는 PNG가 아님"
    return struct.unpack(">II", head[16:24])


def budget(card, i):
    """글자 예산을 넘으면 경고 문장 목록을 돌려준다(공백·** 빼고 센다)."""
    n = lambda x: len(re.sub(r"\*\*|\s", "", x or ""))
    out = []
    pic = bool(card.get("그림"))
    lim_t = 12 if card["형"] == "대화표지" else 13
    for line in (card.get("제목") or "").split("\n"):
        if pic and n(line) > lim_t:
            out.append(f"{i}장 제목 한 줄 {n(line)}자 > {lim_t}")
    for line in (card.get("이유") or "").split("\n"):
        if n(line) > 20:
            out.append(f"{i}장 설명 한 줄 {n(line)}자 > 20")
    if card.get("대사") and n(card["대사"][1]) > 15:
        out.append(f"{i}장 대사 {n(card['대사'][1])}자 > 15")
    total = sum(n(card.get(k)) for k in ("제목", "본문", "이유", "저장")) + sum(n(m) for _, m in card.get("대화", []))
    if total > 60:
        out.append(f"{i}장 전체 {total}자 > 60")
    return out


def render(json_path):
    jp = Path(json_path).resolve()
    data = json.loads(jp.read_text(encoding="utf-8"))
    out = jp.parent
    cards = data["카드"]
    global DAY_ART
    DAY_ART = out / "그림"
    warn = [w for i, c in enumerate(cards, 1) for w in budget(c, i)]
    for w in warn:
        print("글자 예산 넘음:", w)
    work = out / ".html"
    work.mkdir(exist_ok=True)
    for i, card in enumerate(cards, 1):
        h = work / f"{i:02d}.html"
        h.write_text(card_html(card, i, len(cards), data.get("시리즈", "")), encoding="utf-8")
        png = out / f"{i:02d}.png"
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                        f"--window-size={W},{H}", "--virtual-time-budget=3000", f"--screenshot={png}", h.as_uri()],
                       check=True, capture_output=True, timeout=60)
        assert png_size(png) == (W, H), f"{png.name} 크기가 {png_size(png)}"
    # 한눈에.png: 4장씩 한 줄, 세트 전체 구도를 한 번에 본다
    cw, ch, gap = W // 4, H // 4, 12
    rows = -(-len(cards) // 4)
    grid = work / "한눈에.html"
    grid.write_text(f'<body style="margin:0;padding:{gap}px;background:#E9DFD3;display:grid;'
                    f'grid-template-columns:repeat(4,{cw}px);gap:{gap}px">'
                    + "".join(f'<img src="{(out / f"{i:02d}.png").as_uri()}" width="{cw}" height="{ch}">'
                              for i in range(1, len(cards) + 1)) + "</body>", encoding="utf-8")
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    f"--window-size={4 * cw + 5 * gap},{rows * ch + (rows + 1) * gap}", "--virtual-time-budget=3000",
                    f"--screenshot={out / '한눈에.png'}", grid.as_uri()], check=True, capture_output=True, timeout=60)
    alt = f"\n\n[대체 텍스트: 인스타 고급 설정에 붙여넣기]\n{data['대체텍스트']}" if data.get("대체텍스트") else ""
    how = f"\n\n[게시 방법]\n{data['게시 방법']}" if data.get("게시 방법") else ""
    (out / "캡션.txt").write_text(data["캡션"] + "\n\n" + data["해시태그"] + alt + how + "\n", encoding="utf-8")
    print(f"{data['주제']} → {out} ({len(cards)}장 + 캡션.txt)")


def selftest():
    assert budget({"형": "신호", "그림": "a.png", "제목": "가나다라마바사아자차카타파하\n짧다", "이유": "짧은 설명"}, 3) == ["3장 제목 한 줄 14자 > 13"]
    assert budget({"형": "숫자", "제목": "가나다라마바사아자차카타파하"}, 2) == []  # 그림 없는 장은 제목 줄 예산 없음
    assert t("a **b**") == "a <em>b</em>"
    print("selftest ok")


if __name__ == "__main__":
    selftest() if sys.argv[1:] == ["--selftest"] else render(sys.argv[1])
