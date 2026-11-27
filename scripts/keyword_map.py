"""블로그 키워드 지도. 검색광고 키워드 도구(월 검색량) + 블로그 검색(글 수·상위 글 나이). 표준 라이브러리만.

사용:
  python3 scripts/keyword_map.py            # 기반/키워드지도.csv 갱신 (매주 월요일)
  python3 scripts/keyword_map.py --selftest

씨앗 검색어: 기반/키워드씨앗.json (갈래: [검색어]). 키: .env 의 NAVER_AD_* (검색광고), NAVER_CLIENT_* (API HUB).
"""
import base64
import csv
import datetime as dt
import hashlib
import hmac
import json
import math
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from datalab import API, ROOT, call, load_keys  # noqa: E402

SEEDS = ROOT / "기반" / "키워드씨앗.json"
OUT = ROOT / "기반" / "키워드지도.csv"
MIN_VOL, MAX_VOL = 1000, 30000  # 노출 단계: 큰 검색어는 큰 블로그가 차지


def to_int(v):
    """검색광고는 10 미만을 '< 10' 문자열로 준다."""
    return 5 if isinstance(v, str) else int(v)


def ad_keywords(hints):
    ts = str(int(time.time() * 1000))
    uri = "/keywordstool"
    secret = os.environ["NAVER_AD_SECRET_KEY"].encode()
    sig = base64.b64encode(hmac.new(secret, f"{ts}.GET.{uri}".encode(), hashlib.sha256).digest()).decode()
    q = urllib.parse.urlencode({"hintKeywords": ",".join(h.replace(" ", "") for h in hints), "showDetail": 1})
    req = urllib.request.Request(f"https://api.searchad.naver.com{uri}?{q}", headers={
        "X-Timestamp": ts, "X-API-KEY": os.environ["NAVER_AD_ACCESS_LICENSE"],
        "X-Customer": os.environ["NAVER_AD_CUSTOMER_ID"], "X-Signature": sig})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)["keywordList"]


def blog_stats(word, headers, today):
    """블로그 글 수, 상위 10개 글의 평균 나이(일), 상위 10개 중 가장 최근 글 날짜."""
    q = urllib.parse.urlencode({"query": word, "display": 10, "sort": "sim"})
    for attempt in range(3):  # 수백 번 부르다 보면 연결이 가끔 끊긴다
        try:
            r = call(f"{API}/search/v1/blog?{q}", headers)
            break
        except (OSError, urllib.error.URLError):
            if attempt == 2:
                raise
            time.sleep(2)
    if "total" not in r:
        raise RuntimeError(f"블로그 검색 응답 이상({word}): {str(r)[:200]}")
    dates = [dt.datetime.strptime(i["postdate"], "%Y%m%d").date() for i in r.get("items", []) if i.get("postdate")]
    age = round(sum((today - d).days for d in dates) / len(dates)) if dates else 0
    return r["total"], age, max(dates).isoformat() if dates else ""


def score(vol, docs, age):
    # shortcut: 어림 점수(검색량 ÷ 글 수 자릿수 × 상위 글이 낡을수록 가산). 4주 뒤 실제 유입과 맞춰 고친다.
    return round(vol / max(1.0, math.log10(docs + 10)) * (1 + min(age, 180) / 60))


def main():
    headers = load_keys()
    raw = json.loads(SEEDS.read_text(encoding="utf-8"))
    topics = raw["_주제어"]  # 연관 키워드가 '집들이선물'처럼 멀리 새기 때문에 주제어가 든 것만 남긴다
    seeds = {k: v for k, v in raw.items() if not k.startswith("_")}
    found = {}  # 키워드 → (갈래, 씨앗, PC, 모바일, 광고경쟁)
    for branch, words in seeds.items():
        for i in range(0, len(words), 5):  # 한 번에 씨앗 5개까지
            chunk = words[i:i + 5]
            for k in ad_keywords(chunk):
                kw = k["relKeyword"]
                if kw not in found:
                    found[kw] = (branch, "/".join(chunk), to_int(k["monthlyPcQcCnt"]),
                                 to_int(k["monthlyMobileQcCnt"]), k.get("compIdx", ""))
            time.sleep(0.3)
    today = dt.date.today()
    rows = []
    for kw, (branch, seed, pc, mo, comp) in found.items():
        vol = pc + mo
        if not MIN_VOL <= vol <= MAX_VOL or not any(t in kw for t in topics):
            continue
        docs, age, latest = blog_stats(kw, headers, today)
        if docs == 0:  # 성인 검색어 등 블로그 검색이 막힌 말
            continue
        rows.append({"키워드": kw, "갈래": branch, "월검색량": vol, "모바일비율": round(mo / vol * 100),
                     "광고경쟁": comp, "블로그글수": docs, "상위10평균일수": age,
                     "상위글최근날짜": latest, "점수": score(vol, docs, age), "씨앗": seed})
    rows.sort(key=lambda r: -r["점수"])
    with OUT.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]) + ["갱신일"])
        w.writeheader()
        for r in rows:
            w.writerow({**r, "갱신일": today.isoformat()})
    print(f"{OUT.relative_to(ROOT)}: 후보 {len(found)}개 중 {len(rows)}개 저장")


def selftest():
    assert to_int("< 10") == 5 and to_int(120) == 120
    assert score(5000, 100000, 0) < score(5000, 1000, 0)  # 글이 적을수록 높다
    assert score(5000, 1000, 90) > score(5000, 1000, 3)  # 상위 글이 낡을수록 높다
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    else:
        main()
