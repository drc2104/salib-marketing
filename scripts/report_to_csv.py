"""실적센터 일일 리포트에서 뽑은 JSON(scripts/report_extract.js 결과)을 대시보드용 CSV 로 바꾼다. 표준 라이브러리만.

사용: python3 scripts/report_to_csv.py 데이터/실적리포트/원본.json
결과: 데이터/실적리포트/ 아래
  요약.csv      (리포트날짜, 결론)
  현안.csv      (번호, 등급, 제목, 상태, 마케팅)  ← 마케팅 = 온라인·광고·스토어·재고 관련이면 Y
  스토어_퍼널.csv, 제품_7일.csv, 손해_캠페인.csv, 광고_검색어.csv, 품절_예상.csv, 채널_이번달.csv
  금액 열은 원래 글자 그대로 두고, 옆에 '_만원' 숫자 열을 붙인다.
"""
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "데이터" / "실적리포트"
TABLES = {  # 리포트 표 이름(앞부분) → 저장 파일
    "스마트스토어 방문·구매": "스토어_퍼널.csv",
    "제품별 7일 증감": "제품_7일.csv",
    "본전 아래 캠페인": "손해_캠페인.csv",
    "검색어 — 손해 큰 곳과 잘 버는 곳": "광고_검색어.csv",
    "품절 예상 옵션": "품절_예상.csv",
    "채널별 숫자": "채널_이번달.csv",
}
MONEY_COLS = {"이번 달", "전월 같은 날까지", "증감", "그 전 7일", "최근 7일", "광고비", "본전 대비 손해", "본전 대비", "매출"}
MARKETING = re.compile(r"스마트스토어|광고|쿠팡|자사몰|방문|구매|품절|검색어|ROAS|자료 공백|사방넷")


def to_man(s):
    """'1억 7,136만' → 17136.0, '-59.2만' → -59.2, '+3,726' → 0.3726 (원), '0' → 0. 못 읽으면 None."""
    if s is None:
        return None
    t = str(s).replace(",", "").replace(" ", "")
    if t in ("", "—", "-"):
        return None
    sign = -1 if t.startswith("-") else 1
    t = t.lstrip("+-")
    m = re.fullmatch(r"(?:(\d+(?:\.\d+)?)억)?(?:(\d+(?:\.\d+)?)만)?(\d+(?:\.\d+)?)?", t)
    if not m or not any(m.groups()):
        return None
    eok, man, won = (float(g) if g else 0.0 for g in m.groups())
    if m.group(1) is None and m.group(2) is None:  # 단위 없는 숫자는 원
        return round(sign * won / 10000, 4)
    return round(sign * (eok * 10000 + man + won / 10000), 4)


def write(name, rows):
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / name, "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows(rows)


def main(path):
    d = json.load(open(path, encoding="utf-8"))
    date = (re.search(r"(\d{1,2})/(\d{1,2})", d.get("제목", "")) or [None]) and d.get("제목", "")
    write("요약.csv", [["리포트", "결론제목", "결론", "읽은시각"], [d.get("제목", ""), d.get("결론제목", ""), d.get("결론", ""), d.get("읽은시각", "")]])
    write("현안.csv", [["번호", "등급", "제목", "상태", "마케팅"]] + [
        [x["번호"], x["등급"], x["제목"], x["상태"], "Y" if MARKETING.search(x["제목"]) else "N"] for x in d.get("현안", [])])
    found = []
    for key, rows in d.get("표", {}).items():
        target = next((v for k, v in TABLES.items() if key.startswith(k)), None)
        if not target or not rows:
            continue
        head = rows[0]
        money = [i for i, h in enumerate(head) if h in MONEY_COLS]
        out = [head + [f"{head[i]}_만원" for i in money]]
        for r in rows[1:]:
            out.append(r + [to_man(r[i]) if i < len(r) else None for i in money])
        write(target, out)
        found.append(target)
    print(f"{d.get('제목')}: 현안 {len(d.get('현안', []))}건, 표 {len(found)}개 ({', '.join(found)})")
    missing = set(TABLES.values()) - set(found)
    if missing:
        print("못 찾은 표:", ", ".join(sorted(missing)))


def selftest():
    assert to_man("1억 7,136만") == 17136.0
    assert to_man("-59.2만") == -59.2 and to_man("+8,028만") == 8028.0
    assert to_man("+3,726") == 0.3726 and to_man("0") == 0.0 and to_man("—") is None
    print("selftest ok")


if __name__ == "__main__":
    selftest() if sys.argv[1:] == ["--selftest"] else main(sys.argv[1])
