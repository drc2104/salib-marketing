"""부사장님 일일 리포트 원본 HTML 을 대시보드 '실적 리포트' 탭용 묶음(JSON)으로 만든다. 표준 라이브러리만.

사용: python3 scripts/report_bundle.py <원본.html> [영상 asset id]
결과: 데이터/실적리포트/리포트번들.json
  {"제목", "css", "body", "CH", "PLAN", "video"}
  - css: 원본 <style> 그대로. 단 :root/html/body 선택자는 그림자 영역의 :host 로 바꾼다.
  - body: <body> 안 HTML. <script> 는 빼고(그래프 코드는 대시보드에 옮겨 둔 원본 코드가 그린다),
          on… 속성과 https 가 아닌 링크는 지운다. <video src="brief.mp4"> 는 대시보드에 올린 영상 주소로 바꾼다.
  - CH, PLAN: 원본 스크립트 첫 줄의 그래프 데이터(JSON).
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "데이터" / "실적리포트" / "리포트번들.json"


def bundle(src, video_id=None):
    title = (re.search(r"<title>(.*?)</title>", src, re.S) or [None, ""])[1].strip()
    css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", src, re.S))
    css = re.sub(r"(^|[{}\s,])(html|body|:root)(?=[\s{,.:#\[])", r"\1:host", css)
    # 대시보드는 블랙 테마로 통일: 원본의 다크 모드 색을 항상 쓴다(미디어 조건을 벗긴다)
    css = re.sub(r"@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*(:host\s*\{[^}]*\})\s*\}", r"\1", css)
    m = re.search(r"<body[^>]*>(.*)</body>", src, re.S)
    body = m.group(1) if m else ""
    script = "\n".join(re.findall(r"<script[^>]*>(.*?)</script>", body, re.S))
    body = re.sub(r"<script[^>]*>.*?</script>", "", body, flags=re.S)
    body = re.sub(r"\s on[a-z]+\s*=\s*(\"[^\"]*\"|'[^']*'|[^\s>]+)".replace(" ", "", 1), "", body, flags=re.I)
    body = re.sub(r"""\s(href|src)\s*=\s*(["'])\s*(javascript|data|vbscript):[^"']*\2""", "", body, flags=re.I)
    if video_id:
        body = re.sub(r'(<video[^>]*\ssrc=")brief\.mp4(")', rf"\1/_blob/{video_id}\2", body)
    else:
        body = re.sub(r"<video[^>]*>.*?</video>", "", body, flags=re.S)
    ch = re.search(r"const CH=(.*?);const PLAN=(.*?);\s*\n", script, re.S)
    if not ch:
        raise SystemExit("원본 스크립트에서 그래프 데이터(const CH=…;const PLAN=…;)를 못 찾았습니다. 리포트 모양이 바뀌었는지 확인하세요.")
    return {"제목": title, "css": css, "body": body, "CH": json.loads(ch.group(1)), "PLAN": json.loads(ch.group(2)), "video": f"/_blob/{video_id}" if video_id else None}


def main(path, video_id=None):
    b = bundle(Path(path).read_text(encoding="utf-8"), video_id)
    OUT.write_text(json.dumps(b, ensure_ascii=False), encoding="utf-8")
    print(f"{b['제목']} → {OUT.name} (css {len(b['css']):,}자, 본문 {len(b['body']):,}자, 그래프 데이터 {len(b['CH'])}개, 영상 {'있음' if video_id else '없음'})")


def selftest():
    src = ('<html><head><title>T</title><style>:root{--a:1}body{x:1}@media (prefers-color-scheme:dark){:root{--a:2}}</style></head><body><h1 onclick="x()">제목</h1>'
           '<video class="brief" src="brief.mp4" autoplay></video><a href="javascript:z()">a</a>'
           '<script>\nconst CH={"m":[1]};const PLAN="P";\nconst x=1;</script></body></html>')
    b = bundle(src, "abc")
    assert b["CH"] == {"m": [1]} and b["PLAN"] == "P" and b["제목"] == "T", b
    assert "onclick" not in b["body"] and "javascript:" not in b["body"] and "<script" not in b["body"], b["body"]
    assert 'src="/_blob/abc"' in b["body"] and ":host{--a:1}" in b["css"] and ":host{x:1}" in b["css"], b
    assert "<video" not in bundle(src)["body"]
    assert ":host{--a:2}" in b["css"] and "prefers-color-scheme" not in b["css"], b["css"]
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    else:
        main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
