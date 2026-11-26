"""부사장님 일일 리포트 화면 캡처(HTML)를 대시보드에 그대로 넣을 수 있게 정리한다. 표준 라이브러리만.

사용: python3 scripts/report_page.py [캡처 파일]   (기본: ~/Downloads 의 가장 최근 '실적리포트_캡처*.html')
결과: 데이터/실적리포트/리포트화면.txt  — <style> + 본문. 스크립트·동영상·폼·이벤트 속성·외부 링크 태그는 뺀다.
      (그래프는 캡처 때 이미 그려진 SVG 로 남는다.)
"""
import glob
import html
import os
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "데이터" / "실적리포트" / "리포트화면.txt"
DROP = {"script", "video", "audio", "source", "iframe", "object", "embed", "link", "meta", "noscript", "form", "textarea", "base"}
VOID = {"area", "br", "col", "hr", "img", "input", "wbr", "path", "circle", "rect", "line", "polyline", "polygon", "ellipse", "stop", "use",
        "link", "meta", "base", "source", "embed"}


class Clean(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.out, self.styles, self.skip, self.in_style, self.in_body = [], [], 0, False, False
        self.title = ""
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self._in_title = True
        if tag == "style":
            self.in_style = True
            return
        if tag == "body":
            self.in_body = True
            return
        if self.skip or tag in DROP:
            if tag not in VOID and tag in DROP:
                self.skip += 1
            return
        if not self.in_body:
            return
        keep = []
        for k, v in attrs:
            kl = k.lower()
            if kl.startswith("on") or kl in ("srcdoc", "formaction"):
                continue
            if kl in ("href", "src", "xlink:href") and v and not re.match(r"^(https://|#)", v.strip()):
                continue
            keep.append(f' {k}="{html.escape(v, quote=True)}"' if v is not None else f" {k}")
        if tag == "a":
            keep.append(' target="_blank" rel="noopener"')
        if tag == "button":  # 결정 복사 같은 버튼은 모양만 남기고 동작하지 않게
            keep.append(" disabled")
        self.out.append(f"<{tag}{''.join(keep)}>")

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if self.in_body and not self.skip and tag not in DROP and tag not in VOID:
            self.out.append(f"</{tag}>")

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        if tag == "style":
            self.in_style = False
            return
        if tag == "body":
            self.in_body = False
            return
        if tag in DROP:
            if self.skip:
                self.skip -= 1
            return
        if self.skip or not self.in_body or tag in VOID:
            return
        self.out.append(f"</{tag}>")

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self.in_style:
            self.styles.append(re.sub(r"@import[^;]+;", "", data))
        elif self.in_body and not self.skip:
            self.out.append(data)

    def handle_entityref(self, name):
        if self.in_body and not self.skip:
            self.out.append(f"&{name};")

    def handle_charref(self, name):
        if self.in_body and not self.skip:
            self.out.append(f"&#{name};")


def clean(src):
    p = Clean()
    p.feed(src)
    css = "\n".join(p.styles)
    # 리포트의 body/html 규칙이 대시보드로 새지 않게 :host 로 바꾼다
    css = re.sub(r"(^|[}\s,])(html|body|:root)(?=[\s{,.:#\[])", r"\1:host", css)
    css = re.sub(r"@media\s*\(prefers-color-scheme:\s*dark\)", "@media not all", css)  # 대시보드는 밝은 화면 고정
    body = "".join(p.out)
    return p.title.strip(), f"<style>{css}</style>\n<div class=\"rep-root\">{body}</div>"


def main(path=None):
    if not path:
        files = sorted(glob.glob(os.path.expanduser("~/Downloads/실적리포트_캡처*.html")), key=os.path.getmtime)
        if not files:
            sys.exit("캡처 파일이 없습니다 (~/Downloads/실적리포트_캡처*.html).")
        path = files[-1]
    title, page = clean(open(path, encoding="utf-8").read())
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(page, encoding="utf-8")
    print(f"{title} → {OUT.name} ({len(page):,}자, 원본 {os.path.basename(path)})")


def selftest():
    t, page = clean('<html><head><title>T</title><style>body{color:red}</style></head><body onload="x()">'
                    '<h1 onclick="y()">제목</h1><script>alert(1)</script><a href="javascript:z()">a</a>'
                    '<a href="https://ok">b</a><button>복사</button><video src="v.mp4"></video><svg><path d="M0"/></svg></body></html>')
    assert t == "T" and "alert" not in page and "onclick" not in page and "javascript:" not in page, page
    t2, p2 = clean('<html><head><link rel="stylesheet" href="x"><style>:root{--a:1}@media (prefers-color-scheme:dark){:root{--a:2}}</style></head><body><p>본문</p></body></html>')
    assert "<p>본문</p>" in p2 and ":host{--a:1}" in p2 and "@media not all" in p2, p2
    assert 'href="https://ok"' in page and "<button disabled>" in page and "<video" not in page and ":host{color:red}" in page, page
    print("selftest ok")


if __name__ == "__main__":
    selftest() if sys.argv[1:] == ["--selftest"] else main(sys.argv[1] if len(sys.argv) > 1 else None)
