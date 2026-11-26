"""카드뉴스 카드.json → 인스타그램용 PNG(1080×1350). 표준 라이브러리 + 맥의 크롬만 쓴다.

사용: python3 scripts/card_render.py 매일/2026-11-26/카드뉴스/카드.json
결과: 같은 폴더에 01.png … 0N.png, 캡션.txt
디자인: 인스타 피드 톤(크림 배경, 브라운 글씨, 명조 제목 + Pretendard 본문).
글꼴은 데이터/카드뉴스/글꼴/ (나눔명조 OFL, Pretendard OFL), 사진은 데이터/카드뉴스/사진/.
"""
import html
import json
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "데이터" / "카드뉴스" / "글꼴"
PHOTO = ROOT / "데이터" / "카드뉴스" / "사진"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W, H = 1080, 1350

CSS = """
@font-face{font-family:Myeongjo;font-weight:400;src:url('{FONT}/NanumMyeongjo-Regular.ttf')}
@font-face{font-family:Myeongjo;font-weight:700;src:url('{FONT}/NanumMyeongjo-Bold.ttf')}
@font-face{font-family:Myeongjo;font-weight:800;src:url('{FONT}/NanumMyeongjo-ExtraBold.ttf')}
@font-face{font-family:Pretendard;font-weight:400;src:url('{FONT}/Pretendard-Regular.woff2')}
@font-face{font-family:Pretendard;font-weight:700;src:url('{FONT}/Pretendard-Bold.woff2')}
:root{--cream:#F4EDE4;--sand:#E9DED1;--ink:#3A2A20;--sub:#76624F;--acc:#A9683F;--line:#D8C8B6}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1350px;overflow:hidden}
body{background:var(--cream);color:var(--ink);font-family:Pretendard,sans-serif;word-break:keep-all;position:relative}
.c{position:absolute;inset:0;padding:92px 96px;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center;font-size:26px;color:var(--sub);letter-spacing:.04em}
.logo{font-family:Myeongjo;font-weight:700;font-size:32px;letter-spacing:.32em;color:var(--ink)}
.kick{display:flex;align-items:center;gap:18px;margin-top:84px;font-size:30px;font-weight:700;color:var(--acc)}
.kick:before{content:"";width:44px;height:3px;background:var(--acc)}
h1{font-family:Myeongjo;font-weight:800;font-size:82px;line-height:1.36;letter-spacing:-.02em;margin-top:40px}
.body{font-size:40px;line-height:1.62;color:var(--sub);margin-top:44px}
.mid{margin:auto 0}
.mid>.kick{margin-top:0}
.rule{width:100%;height:2px;background:var(--line);margin-top:56px}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;font-size:26px;color:var(--sub)}
.big{position:absolute;right:64px;bottom:150px;font-family:Myeongjo;font-weight:800;font-size:330px;line-height:1;color:var(--acc);opacity:.13;letter-spacing:-.04em}
/* 표지 */
.cover h1{font-size:96px;margin-top:56px}
.door{position:absolute;right:120px;bottom:210px;width:300px;height:420px;border-radius:150px 150px 0 0;background:var(--ink);overflow:hidden}
.door:after{content:"";position:absolute;left:50px;right:50px;top:50px;bottom:0;border-radius:100px 100px 0 0;background:radial-gradient(circle at 50% 70%,#FFE3B0 0,#F2B872 45%,#C9834F 100%)}
.moon{position:absolute;right:470px;bottom:560px;width:70px;height:70px;border-radius:50%;box-shadow:-18px 10px 0 0 var(--acc);opacity:.7}
.floor{position:absolute;left:0;right:0;bottom:210px;height:2px;background:var(--ink);opacity:.85}
/* 장면 */
.scene{background:var(--sand)}
.scene h1{font-size:76px}
.scene .q{font-family:Myeongjo;font-weight:800;font-size:160px;line-height:.6;color:var(--acc);height:70px}
/* 할 일 */
.item{display:flex;gap:34px;margin-top:64px}
.num{flex:none;width:92px;height:92px;border-radius:50%;border:2px solid var(--acc);display:flex;align-items:center;justify-content:center;font-family:Myeongjo;font-weight:800;font-size:40px;color:var(--acc)}
.it{font-size:42px;font-weight:700;line-height:1.4;padding-top:16px}
.id{font-size:34px;line-height:1.55;color:var(--sub);margin-top:12px}
/* 말 */
.talk{background:var(--ink);color:var(--cream)}
.talk .top,.talk .foot,.talk .body{color:#CDBBA8}.talk .logo{color:var(--cream)}
.talk h1{font-size:92px;margin-top:0}
.talk .mid{margin:auto 0}
.mid>.kick{margin-top:0}
.rule{background:#5A4535}
/* 마무리 */
.end .ph{position:absolute;left:0;right:0;top:0;height:680px;background:#fff center 58%/cover no-repeat}
.end .c{padding-top:740px}
.end h1{font-size:68px;margin-top:0}
.end .body{font-size:32px;margin-top:26px;color:var(--ink);font-weight:700}
.save{display:flex;align-items:center;gap:18px;margin-top:44px;padding:26px 34px;border:2px solid var(--acc);border-radius:18px;font-size:34px;font-weight:700;color:var(--acc)}
"""

BOOKMARK = '<svg width="34" height="40" viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M4 2h16v24l-8-6-8 6z"/></svg>'


def t(s):
    """글자 이스케이프 + 줄바꿈."""
    return html.escape(s or "").replace("\n", "<br>")


def card_html(card, i, n, kicker):
    kind = card["형"]
    page = f"{i:02d} / {n:02d}"
    top = f'<div class="top"><span class="logo">SALIB</span><span>{page}</span></div>'
    foot_text = "넘겨서 보기 →" if kind == "표지" else ""
    foot = f'<div class="foot"><span>@salib__official</span><span>{foot_text}</span></div>'
    title = f'<h1>{t(card.get("제목"))}</h1>'
    body = f'<p class="body">{t(card.get("본문"))}</p>' if card.get("본문") else ""
    kick = f'<div class="kick">{t(kicker)}</div>'
    cls, extra, inner = "", "", ""
    if kind == "표지":
        cls, extra = "cover", '<div class="moon"></div><div class="door"></div><div class="floor"></div>'
        inner = kick + title + body
    elif kind == "장면":
        cls, inner = "scene", '<div class="q">“</div>' + title + '<div class="rule"></div>' + body
    elif kind == "정보":
        extra = f'<div class="big">{t(card.get("큰글자"))}</div>'
        inner = kick + title + '<div class="rule"></div>' + body
    elif kind == "할일":
        items = "".join(
            f'<div class="item"><div class="num">{k:02d}</div><div><p class="it">{t(a)}</p><p class="id">{t(b)}</p></div></div>'
            for k, (a, b) in enumerate(card["항목"], 1))
        inner = kick + title + items
    elif kind == "말":
        cls, inner = "talk", title + '<div class="rule"></div>' + body
    elif kind == "마무리":
        cls = "end"
        extra = f'<div class="ph" style="background-image:url(\'{(PHOTO / card["사진"]).as_uri()}\')"></div>'
        top = ""
        inner = title + body + f'<div class="save">{BOOKMARK}{t(card.get("저장"))}</div>'
    else:
        raise SystemExit(f"모르는 카드 형: {kind}")
    if kind not in ("표지", "마무리"):
        inner = f'<div class="mid">{inner}</div>'
    css = CSS.replace("{FONT}", FONT.as_uri())
    return (f'<!doctype html><html><head><meta charset="utf-8"><style>{css}</style></head>'
            f'<body class="{cls}">{extra}<div class="c">{top}{inner}{foot}</div></body></html>')


def png_size(p):
    with open(p, "rb") as f:
        head = f.read(24)
    assert head[:8] == b"\x89PNG\r\n\x1a\n", f"{p} 는 PNG가 아님"
    return struct.unpack(">II", head[16:24])


def render(json_path):
    jp = Path(json_path).resolve()
    data = json.loads(jp.read_text(encoding="utf-8"))
    out = jp.parent
    cards = data["카드"]
    work = out / ".html"
    work.mkdir(exist_ok=True)
    for i, card in enumerate(cards, 1):
        h = work / f"{i:02d}.html"
        h.write_text(card_html(card, i, len(cards), data.get("머리말", "")), encoding="utf-8")
        png = out / f"{i:02d}.png"
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                        f"--window-size={W},{H}", "--virtual-time-budget=3000", f"--screenshot={png}", h.as_uri()],
                       check=True, capture_output=True, timeout=60)
        assert png_size(png) == (W, H), f"{png.name} 크기가 {png_size(png)}"
    (out / "캡션.txt").write_text(data["캡션"] + "\n\n" + data["해시태그"] + "\n", encoding="utf-8")
    print(f"{data['주제']} → {out} ({len(cards)}장 + 캡션.txt)")


if __name__ == "__main__":
    render(sys.argv[1])
