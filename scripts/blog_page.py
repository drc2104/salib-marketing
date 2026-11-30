"""블로그.md → 붙여넣기.html (네이버 스마트에디터에 복사해 붙이는 페이지). 표준 라이브러리만.

사용:
  python3 scripts/blog_page.py 매일/2026-11-27        # 그 폴더의 블로그.md → 붙여넣기.html
  python3 scripts/blog_page.py --selftest

이미지: 같은 폴더 `블로그이미지/` 의 00.png(썸네일·대표), 01.png, 02.png … 가 본문 [이미지: …] 순서와 맞으면 페이지에 보인다.
없으면 회색 칸에 무엇을 넣을지 적힌다. 본문 복사에는 이미지 대신 '▶ 이미지 01 자리' 한 줄이 들어간다(그 자리에 사진을 끌어다 놓고 그 줄은 지운다).
"""
import html
import re
import sys
from pathlib import Path

IMG_DIR = "블로그이미지"


def section(md, name):
    """'## <name>…' 다음 줄부터 다음 '## ' 전까지."""
    m = re.search(rf"^## {re.escape(name)}[^\n]*\n(.*?)(?=^## |\Z)", md, re.S | re.M)
    return m.group(1).strip() if m else ""


def body_md(md):
    """본문 ~ FAQ (태그 전까지). 핵심 요약·FAQ 제목은 본문 소제목으로 내린다."""
    m = re.search(r"^## 본문[^\n]*\n(.*?)(?=^## 태그|\Z)", md, re.S | re.M)
    text = m.group(1) if m else ""
    return re.sub(r"^## ", "### ", text, flags=re.M).strip()


def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    return re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r'<a href="\2">\1</a>', s)


def to_html(md, img_url):
    """작은 마크다운 변환: ###, **, >, -, 1., ---, 빈 줄 문단, [이미지: …]."""
    out, para, lst, n = [], [], None, 0

    def flush():
        nonlocal para, lst
        if para:
            out.append("<p>" + "<br>".join(inline(x) for x in para) + "</p>")
            para = []
        if lst:
            tag, items = lst
            out.append(f"<{tag}>" + "".join(f"<li>{inline(i)}</li>" for i in items) + f"</{tag}>")
            lst = None

    for line in md.splitlines():
        s = line.strip()
        img = re.fullmatch(r"\[이미지:\s*(.+)\]", s)
        if not s:
            flush()
        elif img:
            flush()
            n += 1
            url = img_url(n)
            pic = f'<img src="{url}" alt="">' if url else ""
            out.append(f'<div class="img" data-n="{n:02d}">{pic}<span>이미지 {n:02d}: {html.escape(img.group(1))}</span></div>')
        elif s.startswith("### "):
            flush()
            out.append(f"<h3>{inline(s[4:])}</h3>")
        elif s == "---":
            flush()
            out.append("<hr>")
        elif s.startswith("> "):
            flush()
            out.append(f"<blockquote>{inline(s[2:])}</blockquote>")
        elif re.match(r"[-*] ", s) or re.match(r"\d+\. ", s):
            tag = "ul" if s[0] in "-*" else "ol"
            if para:
                flush()
            if not lst or lst[0] != tag:
                flush()
                lst = (tag, [])
            lst[1].append(re.sub(r"^([-*]|\d+\.) ", "", s))
        else:
            if lst:
                flush()
            para.append(s)
    flush()
    return "\n".join(out), n


PAGE = """<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>붙여넣기 {date}</title>
<style>
body{{font-family:-apple-system,'Apple SD Gothic Neo',sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#222;line-height:1.75}}
h1{{font-size:20px}} h2{{font-size:15px;margin:28px 0 8px;color:#555}}
.row{{display:flex;gap:8px;align-items:center;margin:6px 0}} .row span{{flex:1}}
button{{font:inherit;font-size:14px;padding:6px 12px;border:1px solid #8a6d4f;background:#fff;color:#5b4331;border-radius:6px;cursor:pointer}}
button.main{{background:#5b4331;color:#fff;padding:10px 18px;font-weight:700}} button.ok{{background:#2e7d32;color:#fff;border-color:#2e7d32}}
#body{{border:1px solid #ddd;border-radius:8px;padding:20px 24px;margin-top:8px}}
#body h3{{font-size:19px;margin:28px 0 8px}} #body blockquote{{border-left:4px solid #c9b29a;margin:16px 0;padding:4px 14px;font-weight:700}}
.img{{border:2px dashed #c9b29a;border-radius:8px;padding:10px;margin:16px 0;background:#faf6f1;color:#8a6d4f;font-size:14px}}
.img img{{display:block;max-width:100%;border-radius:6px;margin-bottom:6px}}
.steps{{background:#faf6f1;border-radius:8px;padding:10px 18px;font-size:14px}} .thumb img{{max-width:240px;border-radius:8px}}
</style>
<h1>블로그 붙여넣기 · {date}</h1>
<ol class="steps">
<li>스마트에디터에서 제목 후보 하나를 <b>복사</b>해 제목 칸에 붙인다.</li>
<li><b>본문 복사</b> → 본문 칸에 붙인다(소제목·굵은 글씨가 같이 들어감).</li>
<li>'▶ 이미지 NN 자리' 줄마다 <code>{img_dir}/NN.png</code>를 끌어다 놓고 그 줄을 지운다. 썸네일(00.png)은 맨 위에 넣고 <b>대표</b>로 지정.</li>
<li><b>태그 복사</b> → 태그 칸에 붙인다. 카테고리는 '{category}'.</li>
</ol>
<h2>제목 후보</h2>{titles}
<h2>썸네일 · 대표 이미지</h2><div class="thumb">{thumb}</div>
<h2>본문 <button class="main" onclick="copyBody(this)">본문 복사</button></h2>
<div id="body">{body}</div>
<h2>태그</h2><div class="row"><span id="tags">{tags}</span><button onclick="copyText('tags',this)">태그 복사</button></div>
<script>
function done(b){{const t=b.textContent;b.classList.add('ok');b.textContent='복사됨';setTimeout(()=>{{b.classList.remove('ok');b.textContent=t}},1500)}}
function copyNode(node){{const r=document.createRange();r.selectNodeContents(node);const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('copy');s.removeAllRanges()}}
function copyText(id,b){{copyNode(document.getElementById(id));done(b)}}
function copyBody(b){{
  // 이미지는 붙여넣어도 올라가지 않으니 자리 표시 한 줄로 바꿔 복사한다
  const c=document.getElementById('body').cloneNode(true);
  c.querySelectorAll('.img').forEach(d=>{{const p=document.createElement('p');p.textContent='▶ 이미지 '+d.dataset.n+' 자리';d.replaceWith(p)}});
  // 스마트에디터는 문단 간격을 버리니 덩어리 사이마다 빈 줄을 넣는다 (2026-11-30 마케터 요청)
  [...c.children].slice(0,-1).forEach(e=>{{const g=document.createElement('p');g.innerHTML='&nbsp;';e.after(g)}});
  c.style.position='fixed';c.style.left='-9999px';document.body.appendChild(c);copyNode(c);c.remove();done(b)}}
</script></html>
"""


def build(folder):
    folder = Path(folder)
    md = (folder / "블로그.md").read_text(encoding="utf-8")
    imgs = folder / IMG_DIR

    def img_url(n):
        p = imgs / f"{n:02d}.png"
        return f"{IMG_DIR}/{n:02d}.png" if p.exists() else None

    body, count = to_html(body_md(md), img_url)
    titles = [re.sub(r"^\d+\.\s*|\s*\(\d+자\)$", "", t.strip()) for t in section(md, "제목 후보").splitlines() if t.strip()]
    title_rows = "".join(
        f'<div class="row"><span id="t{i}">{html.escape(t)}</span><button onclick="copyText(\'t{i}\',this)">복사</button></div>'
        for i, t in enumerate(titles))
    thumb_text = html.escape(section(md, "썸네일 문구"))
    thumb = (f'<img src="{IMG_DIR}/00.png" alt=""><br>' if (imgs / "00.png").exists() else "") + f"문구: {thumb_text}"
    m = re.search(r"카테고리[:：]\s*(\S[^\n]*)", md)
    page = PAGE.format(date=folder.name, img_dir=IMG_DIR, titles=title_rows, thumb=thumb, body=body,
                       tags=html.escape(section(md, "태그").replace("\n", " ")),
                       category=html.escape(m.group(1).strip()) if m else "글에 맞는 것")
    out = folder / "붙여넣기.html"
    out.write_text(page, encoding="utf-8")
    print(f"{out}: 제목 {len(titles)}개, 이미지 자리 {count}개, 받은 이미지 {len(list(imgs.glob('*.png'))) if imgs.exists() else 0}장")


def selftest():
    h, n = to_html("첫 줄 **굵게**\n\n### 소제목\n- 가\n- 나\n[이미지: 식탁]\n> 결론\n---\n1. 하나", lambda n: None)
    assert "<b>굵게</b>" in h and "<h3>소제목</h3>" in h and "<ul><li>가</li><li>나</li></ul>" in h
    assert n == 1 and 'data-n="01"' in h and "<blockquote>결론</blockquote>" in h and "<ol><li>하나</li></ol>" in h
    md = "## 본문 (여기서부터 복사)\n본문\n## 핵심 요약\n- a\n## 태그 (10개)\n#x"
    assert body_md(md) == "본문\n### 핵심 요약\n- a" and section(md, "태그") == "#x"
    assert inline("<a> & **b**") == "&lt;a&gt; &amp; <b>b</b>"
    assert inline("[글](https://blog.naver.com/x/1)") == '<a href="https://blog.naver.com/x/1">글</a>'
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    elif len(sys.argv) == 2:
        build(sys.argv[1])
    else:
        print(__doc__)
