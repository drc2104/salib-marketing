"""유튜브 채널 최근 영상 15개의 조회수·좋아요 수집 (공개 RSS, 무료, 키 없음).

사용: python3 scripts/collect_youtube.py
결과: 데이터/youtube.csv (오늘 스냅샷), 데이터/youtube_기록.csv (매일 누적)
"""
import csv
import datetime as dt
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

CHANNEL_ID = "UCpGgCiEk6ari9FepSPKOw5Q"  # youtube.com/@salib1947
ROOT = Path(__file__).resolve().parent.parent
NS = {"a": "http://www.w3.org/2005/Atom", "m": "http://search.yahoo.com/mrss/",
      "yt": "http://www.youtube.com/xml/schemas/2015"}
COLS = ["수집일", "영상ID", "제목", "올린날", "조회수", "좋아요"]


def parse(xml_text, today):
    rows = []
    for e in ET.fromstring(xml_text).findall("a:entry", NS):
        st, rt = e.find(".//m:statistics", NS), e.find(".//m:starRating", NS)
        rows.append({
            "수집일": today, "영상ID": e.findtext("yt:videoId", namespaces=NS),
            "제목": e.findtext("a:title", namespaces=NS), "올린날": e.findtext("a:published", namespaces=NS)[:10],
            "조회수": int(st.get("views")) if st is not None else 0,
            "좋아요": int(rt.get("count")) if rt is not None else 0,
        })
    return rows


def main():
    today = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).date().isoformat()
    url = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"
    rows = parse(urllib.request.urlopen(url, timeout=30).read(), today)
    out = ROOT / "데이터"
    out.mkdir(exist_ok=True)
    with open(out / "youtube.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, COLS)
        w.writeheader()
        w.writerows(rows)
    hist = out / "youtube_기록.csv"
    old = [r for r in csv.DictReader(open(hist, encoding="utf-8"))] if hist.exists() else []
    old = [r for r in old if r["수집일"] != today]  # 같은 날 다시 돌리면 덮어씀
    with open(hist, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, COLS)
        w.writeheader()
        w.writerows(old + rows)
    print(f"{today}: 영상 {len(rows)}개, 총 조회수 {sum(r['조회수'] for r in rows):,}")


if __name__ == "__main__":
    main()
