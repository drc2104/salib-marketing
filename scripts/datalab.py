"""네이버 데이터랩 검색 추이 + 뉴스 검색. 표준 라이브러리만 쓴다.

사용:
  python3 scripts/datalab.py trend            # 기반/키워드그룹.json 그룹별 추이
  python3 scripts/datalab.py news "기초연금"   # 최신 뉴스 10개
  python3 scripts/datalab.py blog "오줌소태"   # 상위 블로그 글 10개 (각도 비교용)
  python3 scripts/datalab.py --selftest

키: 환경 변수 NAVER_CLIENT_ID, NAVER_CLIENT_SECRET (없으면 폴더의 .env 파일에서 읽음).
발급: 네이버 클라우드 플랫폼 NAVER API HUB (2026-07-31부터 개발자센터 신규 발급 종료).
"""
import datetime as dt
import html
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://naverapihub.apigw.ntruss.com"


def load_keys():
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))
    cid, secret = os.environ.get("NAVER_CLIENT_ID"), os.environ.get("NAVER_CLIENT_SECRET")
    if not cid or not secret:
        sys.exit("네이버 API 키가 없습니다: NAVER_CLIENT_ID, NAVER_CLIENT_SECRET 를 설정하세요.")
    return {"X-NCP-APIGW-API-KEY-ID": cid, "X-NCP-APIGW-API-KEY": secret}


def call(url, headers, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers={**headers, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def growth(ratios):
    """최근 7일 평균 ÷ 그 이전 평균. 이전이 0이면 None."""
    recent, before = ratios[-7:], ratios[:-7]
    if not recent or not before or sum(before) == 0:
        return None
    return (sum(recent) / len(recent)) / (sum(before) / len(before))


def trend():
    rows, start, end = trend_rows()
    print(f"검색 추이 {start}~{end} (최근 7일 ÷ 이전 21일, 1.00 = 변화 없음)")
    print("| 키워드 그룹 | 변화 |\n|---|---|")
    for name, g in rows:
        print(f"| {name} | {'자료 없음' if g is None else f'{g:.2f}배'} |")


def trend_rows(ages=None):
    """그룹별 (이름, 최근 7일 ÷ 이전 21일). ages: 데이터랩 연령 코드 목록(5=30~34세 … 10=55~59세)."""
    headers = load_keys()
    groups = {k: v for k, v in json.loads((ROOT / "기반/키워드그룹.json").read_text(encoding="utf-8")).items()
              if not k.startswith("_")}
    end = dt.date.today() - dt.timedelta(days=1)
    start = end - dt.timedelta(days=27)
    rows = []
    items = list(groups.items())
    for i in range(0, len(items), 5):  # 데이터랩은 한 번에 5그룹까지
        body = {
            "startDate": start.isoformat(), "endDate": end.isoformat(), "timeUnit": "date",
            "keywordGroups": [{"groupName": n, "keywords": kws[:20]} for n, kws in items[i:i + 5]],
        }
        if ages:
            body["ages"] = ages
        for res in call(f"{API}/search-trend/v1/search", headers, body)["results"]:
            by_day = {d["period"]: d["ratio"] for d in res["data"]}
            days = [(start + dt.timedelta(days=n)).isoformat() for n in range(28)]
            g = growth([by_day.get(d, 0.0) for d in days])
            rows.append((res["title"], g))
    rows.sort(key=lambda r: (r[1] is None, -(r[1] or 0)))
    return rows, start, end


def strip(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s))


def news(query, display=10):
    for it in news_items(query, display):
        print(f"- {it['pubDate'][5:16]} | {strip(it['title'])} | {it.get('originallink') or it['link']}")


def news_items(query, display=10):
    q = urllib.parse.urlencode({"query": query, "display": display, "sort": "date", "format": "json"})
    return call(f"{API}/search/v1/news?{q}", load_keys())["items"]


def blog(query):
    """키워드 상위 블로그 글 10개(정확도순): 날짜 | 제목 | 블로그 | 요약 앞부분."""
    headers = load_keys()
    q = urllib.parse.urlencode({"query": query, "display": 10, "sort": "sim"})
    r = call(f"{API}/search/v1/blog?{q}", headers)
    print(f"'{query}' 블로그 글 {r['total']:,}개, 상위 10개:")
    for it in r.get("items", []):
        print(f"- {it['postdate']} | {strip(it['title'])} | {it['bloggername']} | {strip(it['description'])[:60]}")


def selftest():
    assert growth([1] * 21 + [2] * 7) == 2.0
    assert growth([0] * 28) is None
    assert growth([5] * 7) is None
    assert strip("<b>기초연금</b> &amp; 복지") == "기초연금 & 복지"
    print("selftest ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "trend":
        trend()
    elif cmd == "news" and len(sys.argv) > 2:
        news(sys.argv[2])
    elif cmd == "blog" and len(sys.argv) > 2:
        blog(sys.argv[2])
    elif cmd == "--selftest":
        selftest()
    else:
        print(__doc__)
