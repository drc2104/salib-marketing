"""네이버 블로그 통계 '지표 다운로드' 엑셀을 읽어 데이터/블로그_일간.csv 에 합친다. 표준 라이브러리만.

사용: python3 scripts/import_naver_blog.py [엑셀 파일 ...]
파일을 안 주면 ~/Downloads 에서 네이버 블로그 통계 엑셀(조회수_일간_*.xlsx, 방문 횟수 등)을 모두 찾는다.
같은 날짜·지표는 나중에 받은 파일 값으로 덮어쓴다. 새로 들어온 날짜 수를 출력한다.
"""
import csv
import glob
import os
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "데이터" / "블로그_일간.csv"
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
COLS = ["날짜", "지표", "전체", "피이웃", "서로이웃", "기타"]


def read_rows(path):
    z = zipfile.ZipFile(path)
    ss = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS):
            ss.append("".join(t.text or "" for t in si.iter("{%s}t" % NS["m"])))
    out = []
    for r in ET.fromstring(z.read("xl/worksheets/sheet1.xml")).findall(".//m:row", NS):
        vals = []
        for c in r.findall("m:c", NS):
            v, t = c.findtext("m:v", namespaces=NS), c.get("t")
            if t == "s" and v is not None:
                v = ss[int(v)]
            elif t == "inlineStr":
                v = "".join(x.text or "" for x in c.iter("{%s}t" % NS["m"]))
            vals.append(v)
        out.append(vals)
    return out


def parse(path):
    """→ (지표 이름, [{날짜, 전체, ...}]). 블로그 통계 파일이 아니면 (None, [])."""
    rows = read_rows(path)
    meta = {r[0]: r[1] for r in rows if len(r) >= 2 and r[0] and r[1]}
    if meta.get("서비스명") != "블로그 통계":
        return None, []
    name = f"{meta.get('데이터명', '')}_{meta.get('데이터 단위', '')}".strip("_")
    head = next((i for i, r in enumerate(rows) if r and r[0] == "날짜"), None)
    if head is None:
        return name, []
    keys = rows[head]
    data = []
    for r in rows[head + 1:]:
        if not r or not r[0]:
            continue
        row = dict(zip(keys, r))
        data.append({k: row.get(k) for k in COLS if k in row} | {"지표": name})
    return name, data


def main(files):
    if not files:
        files = sorted(glob.glob(os.path.expanduser("~/Downloads/*.xlsx")), key=os.path.getmtime)
    merged = {}
    if OUT.exists():
        for r in csv.DictReader(open(OUT, encoding="utf-8")):
            merged[(r["날짜"], r["지표"])] = r
    before = len(merged)
    used = []
    for p in files:
        try:
            name, data = parse(p)
        except (zipfile.BadZipFile, KeyError):
            continue
        if not name:
            continue
        used.append(os.path.basename(p))
        for r in data:
            merged[(r["날짜"], r["지표"])] = r
    OUT.parent.mkdir(exist_ok=True)
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, COLS, extrasaction="ignore")
        w.writeheader()
        w.writerows(sorted(merged.values(), key=lambda r: (r["지표"], r["날짜"])))
    print(f"읽은 파일 {len(used)}개, 새 날짜 {len(merged) - before}개, 전체 {len(merged)}줄")
    for u in used:
        print(" -", u)


def selftest():
    import tempfile
    sheet = ('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
             '<row><c t="inlineStr"><is><t>서비스명</t></is></c><c t="inlineStr"><is><t>블로그 통계</t></is></c></row>'
             '<row><c t="inlineStr"><is><t>데이터명</t></is></c><c t="inlineStr"><is><t>조회수</t></is></c></row>'
             '<row><c t="inlineStr"><is><t>데이터 단위</t></is></c><c t="inlineStr"><is><t>일간</t></is></c></row>'
             '<row><c t="inlineStr"><is><t>날짜</t></is></c><c t="inlineStr"><is><t>전체</t></is></c></row>'
             '<row><c t="inlineStr"><is><t>2026-11-25</t></is></c><c><v>157</v></c></row>'
             '</sheetData></worksheet>')
    with tempfile.NamedTemporaryFile(suffix=".xlsx", delete=False) as t:
        with zipfile.ZipFile(t.name, "w") as z:
            z.writestr("xl/worksheets/sheet1.xml", sheet)
        name, data = parse(t.name)
    assert name == "조회수_일간" and data == [{"날짜": "2026-11-25", "전체": "157", "지표": "조회수_일간"}], (name, data)
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    else:
        main(sys.argv[1:])
