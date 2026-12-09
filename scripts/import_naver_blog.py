"""네이버 블로그 통계 '지표 다운로드' 엑셀을 읽어 데이터/블로그_일간.csv 에 합친다. 표준 라이브러리만.

사용: python3 scripts/import_naver_blog.py [--into 블로그2] [엑셀 또는 업로드 JSON 파일 ...]
파일을 안 주면 ~/Downloads 에서 네이버 블로그 통계 엑셀을 모두 찾는다.
업로드 JSON 은 대시보드가 올린 {"name": 파일명, "b64": 엑셀 base64} 형식이다.
- 날짜별 지표(조회수·순방문자수·평균 사용 시간 등, 첫 열이 '날짜'): 데이터/블로그_일간.csv 에 합친다.
  같은 날짜·지표는 나중 파일 값으로 덮어쓴다.
- 그 밖의 표(조회수 순위, 유입분석 등): 데이터/블로그/<지표>.csv 로 가장 최근 파일 그대로 저장한다.
"""
import csv
import glob
import os
import sys
import xml.etree.ElementTree as ET
import base64
import io
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "데이터" / "블로그_일간.csv"
TABLES = ROOT / "데이터" / "블로그"
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
COLS = ["날짜", "지표", "전체", "피이웃", "서로이웃", "기타"]


def open_book(path):
    if str(path).endswith(".json"):
        blob = json.load(open(path, encoding="utf-8"))
        return zipfile.ZipFile(io.BytesIO(base64.b64decode(blob["b64"])))
    return zipfile.ZipFile(path)


def read_rows(path):
    z = open_book(path)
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


def to_seconds(s):
    """'4m 40s' / '1h 2m' / '35s' → 초(정수). 못 읽으면 None."""
    import re
    if not s:
        return None
    parts = dict((u, int(n)) for n, u in re.findall(r"(\d+)\s*([hms])", str(s)))
    if not parts:
        return None
    return parts.get("h", 0) * 3600 + parts.get("m", 0) * 60 + parts.get("s", 0)


def parse(path):
    """→ (지표 이름, 날짜별 행 목록, 그 밖의 표(머리줄, 행들) 또는 None). 블로그 통계 파일이 아니면 (None, [], None)."""
    rows = read_rows(path)
    meta = {r[0]: r[1] for r in rows if len(r) >= 2 and r[0] and r[1]}
    if meta.get("서비스명") != "블로그 통계":
        return None, [], None
    name = f"{meta.get('데이터명', '')}_{meta.get('데이터 단위', '')}".strip("_")
    # 위쪽은 '항목, 값' 정보 줄, 빈 줄 하나 뒤가 표의 머리줄
    blank = next((i for i, r in enumerate(rows) if not r or not any(r)), None)
    start = blank + 1 if blank is not None else 0
    head = next((i for i, r in enumerate(rows[start:], start) if r and any(r)), None)
    if head is None:
        return name, [], None
    keys, seen = [], {}
    for j, k in enumerate(rows[head]):
        k = k or f"열{j + 1}"
        seen[k] = seen.get(k, 0) + 1
        keys.append(k if seen[k] == 1 else f"{keys[-1]}_{k}" if keys else f"{k}{seen[k]}")  # 같은 이름이면 앞 열 이름을 붙임
    body = [r for r in rows[head + 1:] if r and any(v not in (None, "") for v in r)]
    if keys[0] != "날짜":
        return name, [], (["데이터 기간"] + keys, [[meta.get("데이터 기간", "")] + r for r in body])
    data = []
    for r in body:
        row = dict(zip(keys, r))
        if "사용시간" in row and "전체" not in row:  # 평균사용시간: "4m 40s" → 초
            row["전체"] = to_seconds(row["사용시간"])
        data.append({k: row.get(k) for k in COLS if k in row} | {"지표": name})
    return name, data, None


def main(files):
    if not files:
        files = glob.glob(os.path.expanduser("~/Downloads/*.xlsx"))
    files = sorted((f for f in files if os.path.isfile(f)), key=os.path.getmtime)  # 셸이 못 푼 *.xlsx 는 건너뜀
    merged = {}
    if OUT.exists():
        for r in csv.DictReader(open(OUT, encoding="utf-8")):
            merged[(r["날짜"], r["지표"])] = r
    before = len(merged)
    used = []
    for p in files:
        try:
            name, data, table = parse(p)
        except (zipfile.BadZipFile, KeyError, ValueError, json.JSONDecodeError):
            continue
        if not name:
            continue
        used.append(f"{os.path.basename(p)} → {name}")
        for r in data:
            merged[(r["날짜"], r["지표"])] = r
        if table:
            TABLES.mkdir(parents=True, exist_ok=True)
            with open(TABLES / f"{name}.csv", "w", newline="", encoding="utf-8") as f:
                csv.writer(f).writerows([table[0]] + table[1])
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
             '<row></row>'
             '<row><c t="inlineStr"><is><t>날짜</t></is></c><c t="inlineStr"><is><t>전체</t></is></c></row>'
             '<row><c t="inlineStr"><is><t>2026-11-25</t></is></c><c><v>157</v></c></row>'
             '</sheetData></worksheet>')
    with tempfile.NamedTemporaryFile(suffix=".xlsx", delete=False) as t:
        with zipfile.ZipFile(t.name, "w") as z:
            z.writestr("xl/worksheets/sheet1.xml", sheet)
        name, data, table = parse(t.name)
    assert name == "조회수_일간" and data == [{"날짜": "2026-11-25", "전체": "157", "지표": "조회수_일간"}] and table is None, (name, data)
    raw = open(t.name, "rb").read()
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as j:
        json.dump({"name": "x.xlsx", "b64": base64.b64encode(raw).decode()}, j)
    assert parse(j.name)[0] == "조회수_일간"
    assert to_seconds("4m 40s") == 280 and to_seconds("35s") == 35 and to_seconds("") is None
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    else:
        args = sys.argv[1:]
        if args[:1] == ["--into"]:  # 다른 블로그: --into 블로그2 → 데이터/블로그2_일간.csv, 데이터/블로그2/
            OUT, TABLES = ROOT / "데이터" / f"{args[1]}_일간.csv", ROOT / "데이터" / args[1]
            args = args[2:]
        main(args)
