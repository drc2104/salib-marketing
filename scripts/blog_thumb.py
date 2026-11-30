"""블로그 썸네일(대표 이미지) 00.png 만들기: ChatGPT 그림 + 블로그.md의 '썸네일 문구'. 표준 라이브러리 + 맥의 크롬.

사용:
  python3 scripts/blog_thumb.py 매일/2026-11-30      # 블로그이미지/썸네일그림.png → 블로그이미지/00.png (1080×1080)
  python3 scripts/blog_thumb.py --selftest
"""
import html
import re
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blog_page import IMG_DIR, section  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "데이터" / "카드뉴스" / "글꼴"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
S = 1080
MAX_CHARS = 26  # 두 줄 안에 들어가는 길이(72px, 줄당 약 13자)

PAGE = """<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:P;font-weight:800;src:url('{font}/Pretendard-ExtraBold.woff2')}}
@font-face{{font-family:P;font-weight:700;src:url('{font}/Pretendard-Bold.woff2')}}
html,body{{margin:0;width:{s}px;height:{s}px;overflow:hidden;font-family:P}}
.art{{position:absolute;inset:0 0 300px 0;background:url('{art}') center 30%/cover}}
.band{{position:absolute;left:0;right:0;bottom:0;height:300px;background:#f6efe6;display:flex;flex-direction:column;justify-content:center;padding:0 64px;box-sizing:border-box}}
h1{{margin:0;font-weight:800;font-size:72px;line-height:1.22;color:#3b2a1e;letter-spacing:-1px;word-break:keep-all}}
small{{margin-top:14px;font-weight:700;font-size:28px;color:#8a6d4f}}
</style><div class="art"></div><div class="band"><h1>{text}</h1><small>샐리브 · {category}</small></div>"""


def build(folder):
    folder = Path(folder)
    md = (folder / "블로그.md").read_text(encoding="utf-8")
    text = section(md, "썸네일 문구").splitlines()[0].strip(' "“”')
    m = re.search(r"카테고리[:：]\s*([^\n|]+)$", md, re.M)
    category = m.group(1).strip() if m else "부모님 돌봄 정보"
    if len(text) > MAX_CHARS:
        sys.exit(f"썸네일 문구가 {len(text)}자: {MAX_CHARS}자 이하로 줄이세요 ({text})")
    art = folder / IMG_DIR / "썸네일그림.png"
    assert art.exists(), f"그림 없음: {art}"
    out = folder / IMG_DIR / "00.png"
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
        f.write(PAGE.format(font=FONT.as_uri(), s=S, art=art.resolve().as_uri(), text=html.escape(text),
                            category=html.escape(category)))
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    f"--window-size={S},{S}", "--virtual-time-budget=3000", "--allow-file-access-from-files",
                    f"--screenshot={out}", Path(f.name).as_uri()], check=True, capture_output=True)
    print(f"{out}: '{text}'")


def selftest():
    assert "<h1>a &amp; b</h1>" in PAGE.format(font="", s=S, art="", text=html.escape("a & b"), category="")
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    elif len(sys.argv) == 2:
        build(sys.argv[1])
    else:
        print(__doc__)
