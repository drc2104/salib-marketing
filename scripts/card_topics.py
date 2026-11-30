"""카드뉴스 재료: 30~50대 검색 상승 + 최근 뉴스 + 모바일 검색 많은 키워드를 한 파일로.
맥 10시 30분 작업이 돌려 데이터/카드뉴스/재료.md 를 쓰고, 다음 평일 새벽 클라우드 card-news 가 읽는다
(키가 맥 .env 에만 있어서). 표준 라이브러리만.

사용: python3 scripts/card_topics.py
"""
import csv
import datetime as dt
import email.utils
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from datalab import ROOT, news_items, strip, trend_rows  # noqa: E402

AGES = ["5", "6", "7", "8", "9", "10"]  # 데이터랩 연령 코드: 30~59세 (자녀 30~50대 + 40~50대 본인)
NEWS_QUERIES = ["부모님 돌봄", "노인 건강", "기초연금", "장기요양", "요실금"]
OUT = ROOT / "데이터/카드뉴스/재료.md"


def recent(pub, now, days=3):
    return now - email.utils.parsedate_to_datetime(pub) <= dt.timedelta(days=days)


def mobile_score(row):
    """인스타는 휴대폰에서 보니 월검색량 × 모바일비율."""
    return int(row["월검색량"] or 0) * int(row["모바일비율"] or 0) // 100


def main():
    now = dt.datetime.now(dt.timezone(dt.timedelta(hours=9)))
    out = [f"# 카드뉴스 재료 ({now:%Y-%m-%d %H:%M} 맥에서 수집)", ""]

    rows, start, end = trend_rows(AGES)
    rising = [r for r in rows if r[1]]
    out += [f"## 30~59세 검색이 오른 주제 ({start}~{end}, 최근 7일 ÷ 이전 21일, 네이버 데이터랩)", "",
            "| 키워드 그룹 | 변화 |", "|---|---|"]
    out += [f"| {n} | {g:.2f}배 |" for n, g in rising]

    out += ["", "## 최근 3일 뉴스 (네이버 뉴스 검색, 최신순)", ""]
    seen = set()
    for q in dict.fromkeys(NEWS_QUERIES + [n for n, _ in rising[:2]]):
        items = [it for it in news_items(q, 20) if recent(it["pubDate"], now) and strip(it["title"]) not in seen][:4]
        if not items:
            continue
        out.append(f"**{q}**")
        for it in items:
            seen.add(strip(it["title"]))
            out.append(f"- {it['pubDate'][5:16]} | {strip(it['title'])} | {it.get('originallink') or it['link']}")
        out.append("")

    with open(ROOT / "기반/키워드지도.csv", encoding="utf-8-sig") as f:
        kw = sorted(csv.DictReader(f), key=mobile_score, reverse=True)[:20]
    out += [f"## 휴대폰에서 많이 찾는 키워드 상위 20 (기반/키워드지도.csv, 갱신 {kw[0]['갱신일'] if kw else '-'})",
            "", "| 키워드 | 갈래 | 월검색량 | 모바일 |", "|---|---|---|---|"]
    out += [f"| {r['키워드']} | {r['갈래']} | {int(r['월검색량']):,} | {r['모바일비율']}% |" for r in kw]

    OUT.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{OUT} (상승 {len(rising)}개, 뉴스 {len(seen)}개, 키워드 {len(kw)}개)")


if __name__ == "__main__":
    assert mobile_score({"월검색량": "1000", "모바일비율": "80"}) == 800
    main()
