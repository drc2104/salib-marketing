"""게시물 단위 성과: 발행된 블로그 글·유튜브 영상마다 D+1·D+7 조회를 모으고, 주제·형식별로 묶는다 (2026-12-01 부사장님 피드백 2번).

쓰는 법
  python3 scripts/post_performance.py           → 기록/게시물성과.csv 갱신, 기록/콘텐츠기록.csv 의 발행 글에 상태·링크 채움
  python3 scripts/post_performance.py --summary → 주제(기둥)·형식별 D+7 평균과 상위 글 (브리핑·주간 리뷰가 읽음)
  python3 scripts/post_performance.py --test    → 자체 점검

자료(모두 무료·키 없음)
- 블로그: 공개 RSS https://rss.blog.naver.com/salib_official.xml (발행일·제목·링크). 조회수는 월요일에 올리는 블로그 엑셀
  `데이터/블로그/조회수 순위_주간.csv` 의 주간 조회수라서, 블로그의 D+7 은 '발행한 주(월~일)의 주간 조회수'로 대신한다(순위 밖이면 빈칸).
  D+1 은 블로그에 없다.
- 유튜브: `데이터/youtube_기록.csv` (매일 RSS 조회수 기록, scripts/collect_youtube.py). D+n = 게시일+n일 이후 가장 이른 기록(3일 넘게 늦으면 빈칸).
1차는 블로그·유튜브만. 인스타·스레드는 게시물 표를 읽을 수 있는지 확인한 뒤 붙인다(설계: 기록/회의/2026-12-01_피드백_반영_설계.md).
"""
import csv
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOG = ROOT / '기록' / '콘텐츠기록.csv'
OUT = ROOT / '기록' / '게시물성과.csv'
YT = ROOT / '데이터' / 'youtube_기록.csv'
BLOG_RANK = ROOT / '데이터' / '블로그' / '조회수 순위_주간.csv'
RSS = 'https://rss.blog.naver.com/salib_official.xml'
COLS = ['채널', '게시일', '제목', '링크', '기둥', '주제', '형식', '훅', '연결작업', 'D1_조회', 'D7_조회', 'D7_좋아요', '비고']
SLACK = 3  # D+n 기록이 n일보다 이만큼 넘게 늦으면 비운다


def words(s):
    return {w for w in re.findall(r'[가-힣A-Za-z0-9]{2,}', str(s))}


def similar(a, b):
    wa, wb = words(a), words(b)
    return len(wa & wb) / max(1, min(len(wa), len(wb)))


def blog_posts(xml_text):
    out = []
    for it in ET.fromstring(xml_text).iter('item'):
        link = (it.findtext('link') or '').split('?')[0]
        out.append({'채널': '블로그', '게시일': parsedate_to_datetime(it.findtext('pubDate')).date().isoformat(),
                    '제목': (it.findtext('title') or '').strip(), '링크': link, '분류': it.findtext('category') or ''})
    return out


def yt_posts(rows):
    seen = {}
    for r in rows:
        seen.setdefault(r['영상ID'], {'채널': '유튜브', '게시일': r['올린날'], '제목': r['제목'],
                                     '링크': f"https://www.youtube.com/watch?v={r['영상ID']}", 'id': r['영상ID']})
    return list(seen.values())


def yt_at(rows, vid, day, n):
    """영상 vid 의 게시일+n 이후 가장 이른 기록 (조회수, 좋아요)"""
    want = day + timedelta(days=n)
    hits = sorted((date.fromisoformat(r['수집일']), r) for r in rows if r['영상ID'] == vid and date.fromisoformat(r['수집일']) >= want)
    if not hits or (hits[0][0] - want).days > SLACK:
        return None, None
    return int(hits[0][1]['조회수']), int(hits[0][1]['좋아요'])


def week_start(s):
    m = re.match(r'(\d{4})\.(\d{1,2})\.(\d{1,2})', s)
    return date(int(m[1]), int(m[2]), int(m[3])) if m else None


def blog_first_week(rank_rows, title, day):
    """발행일이 든 주간 순위에서 같은 글의 조회수"""
    for r in rank_rows:
        ws = week_start(r.get('데이터 기간', ''))
        if ws and ws <= day <= ws + timedelta(days=6) and similar(r.get('제목', ''), title) >= 0.8:
            return int(str(r['조회수']).replace(',', '') or 0)
    return None


def match_log(log, post):
    """콘텐츠기록에서 이 게시물에 해당하는 줄 (같은 채널 계열, 날짜 ±3일, 제목 단어가 가장 많이 겹침)"""
    ch = '블로그' if post['채널'] == '블로그' else '유튜브'
    day = date.fromisoformat(post['게시일'])
    best, score = None, 0.0
    for r in log:
        if not str(r.get('채널', '')).startswith(ch) or not r.get('날짜'):
            continue
        if abs((date.fromisoformat(r['날짜']) - day).days) > 3:
            continue
        sc = similar(f"{r.get('주제', '')} {r.get('키워드', '').replace(';', ' ')}", post['제목'])
        if r['날짜'] == post['게시일']:
            sc += 0.5  # 초안 날짜에 바로 발행하는 일이 많다. 조사 때문에 단어 겹침이 낮게 나온다
        if sc > score:
            best, score = r, sc
    return best if score >= 0.3 else None


def build(log, posts, yt_rows, rank_rows, old):
    prev = {r['링크']: r for r in old}
    out = []
    for p in sorted(posts, key=lambda x: (x['게시일'], x['채널'])):
        day = date.fromisoformat(p['게시일'])
        row = {k: '' for k in COLS}
        row.update({k: p[k] for k in ('채널', '게시일', '제목', '링크')})
        m = match_log(log, p)
        if m:
            row.update({'기둥': m.get('기둥') or '', '주제': m.get('주제') or '', '형식': m.get('형식') or '', '훅': m.get('훅') or '', '연결작업': m.get('연결작업') or ''})
            if p['채널'] == '블로그' and m.get('상태') != '발행':
                m['상태'], m['링크'] = '발행', p['링크']
        elif p.get('분류'):
            row['기둥'] = p['분류']
        if p['채널'] == '유튜브':
            d1, _ = yt_at(yt_rows, p['id'], day, 1)
            d7, l7 = yt_at(yt_rows, p['id'], day, 7)
            row.update({'D1_조회': d1 if d1 is not None else '', 'D7_조회': d7 if d7 is not None else '', 'D7_좋아요': l7 if l7 is not None else ''})
            if d1 is None and d7 is None:
                row['비고'] = '조회 기록 시작(11/26) 전 영상'
        else:
            w = blog_first_week(rank_rows, p['제목'], day)
            row['D7_조회'] = w if w is not None else ''
            row['비고'] = '블로그 D+7 = 발행한 주의 주간 조회수(순위 엑셀)'
        o = prev.get(p['링크'])
        if o:  # 엑셀이 덮어써져 이번에 못 구한 값은 지난번 값을 지킨다
            for k in ('D1_조회', 'D7_조회', 'D7_좋아요', '형식', '훅', '연결작업', '주제'):
                if row[k] in ('', None) and o.get(k):
                    row[k] = o[k]
        out.append(row)
    return out


def summary(rows):
    groups = {}
    for r in rows:
        if r.get('D7_조회') in ('', None):
            continue
        key = (r['채널'], r.get('기둥') or '-', r.get('형식') or '-')
        groups.setdefault(key, []).append(int(r['D7_조회']))
    lines = [f'{c} · {g} · {f}: D+7 평균 {sum(v) / len(v):.0f} ({len(v)}개)' for (c, g, f), v in sorted(groups.items(), key=lambda x: -sum(x[1]) / len(x[1]))]
    top = sorted((r for r in rows if r.get('D7_조회') not in ('', None)), key=lambda r: -int(r['D7_조회']))[:5]
    return lines, [f"{r['채널']} {r['게시일']} {r['제목']} — D+7 {r['D7_조회']}" + (f" · 훅: {r['훅']}" if r.get('훅') else '') for r in top]


def read_csv(p):
    if not p.exists():
        return []
    with open(p, encoding='utf-8') as f:
        return list(csv.DictReader(f))


def selftest():
    xml = '''<rss><channel><item><title>요실금 증세, 엄마가 말 안 해도</title><link>https://blog.naver.com/x/1?fromRss=true</link>
    <pubDate>Tue, 01 Dec 2026 10:00:05 +0900</pubDate><category>부모님 돌봄 정보</category></item>
    <item><title>기초연금 신청 후 얼마나 기다리나요</title><link>https://blog.naver.com/x/2</link><pubDate>Thu, 29 Oct 2026 15:10:00 +0900</pubDate></item></channel></rss>'''
    bp = blog_posts(xml)
    assert bp[0]['게시일'] == '2026-12-01' and bp[0]['링크'] == 'https://blog.naver.com/x/1'
    log = [{'날짜': '2026-12-01', '채널': '블로그', '기둥': '정보', '주제': '부모님 요실금 증세 장면과 종류별 차이', '키워드': '요실금증세;복압성요실금', '상태': '초안', '형식': '장면', '훅': '엄마가 말을 안 해도'},
           {'날짜': '2026-12-01', '채널': '인스타(care)', '주제': '요실금 증세'}]
    yt = [{'수집일': '2026-11-27', '영상ID': 'v', '제목': '쇼츠', '올린날': '2026-11-26', '조회수': '10', '좋아요': '1'},
          {'수집일': '2026-12-02', '영상ID': 'v', '제목': '쇼츠', '올린날': '2026-11-26', '조회수': '50', '좋아요': '3'},
          {'수집일': '2026-12-05', '영상ID': 'v', '제목': '쇼츠', '올린날': '2026-11-26', '조회수': '60', '좋아요': '4'}]
    rank = [{'데이터 기간': '2026.10.26. 주간', '제목': '기초연금 신청 후 얼마나 기다리나요? 결과 확인법', '조회수': '199'}]
    rows = build(log, bp + yt_posts(yt), yt, rank, [])
    by = lambda pre: next(r for r in rows if r['제목'].startswith(pre))
    b = by('요실금')
    assert b['형식'] == '장면' and b['훅'] == '엄마가 말을 안 해도' and log[0]['상태'] == '발행' and log[0]['링크'] == 'https://blog.naver.com/x/1', b
    assert '링크' not in log[1]                                                    # 인스타 줄은 블로그 글과 짝짓지 않는다
    assert by('기초연금')['D7_조회'] == 199                                       # 10/29 발행 → 10/26 주간
    v = by('쇼츠')
    assert v['D1_조회'] == 10 and v['D7_조회'] == 60 and v['D7_좋아요'] == 4, v       # D+7 = 12/3 이후 가장 이른 기록(12/5, 2일 늦음)
    print('자체 점검 통과')


def main(argv):
    if argv[:1] == ['--test']:
        return selftest()
    old = read_csv(OUT)
    if argv[:1] == ['--summary']:
        lines, top = summary(old)
        print('주제(기둥)·형식별 D+7 조회 평균 (블로그는 발행 주 주간 조회수):')
        print('\n'.join('- ' + x for x in lines) or '- 아직 D+7 이 나온 게시물이 없음')
        print('D+7 상위 5:')
        print('\n'.join('- ' + x for x in top) or '- 없음')
        return
    xml = urllib.request.urlopen(urllib.request.Request(RSS, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20).read().decode('utf-8')
    log = read_csv(LOG)
    yt_rows = read_csv(YT)
    rows = build(log, blog_posts(xml) + yt_posts(yt_rows), yt_rows, read_csv(BLOG_RANK), old)
    with open(OUT, 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=COLS, lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
    if log:
        with open(LOG, 'w', encoding='utf-8', newline='') as f:
            w = csv.DictWriter(f, fieldnames=list(log[0].keys()), lineterminator='\n', restval='')
            w.writeheader()
            w.writerows({k: (v if v is not None else '') for k, v in r.items() if k is not None} for r in log)
    print(f'{OUT.relative_to(ROOT)}: 게시물 {len(rows)}개 (블로그 {sum(r["채널"] == "블로그" for r in rows)}, 유튜브 {sum(r["채널"] == "유튜브" for r in rows)}), D+7 있는 것 {sum(1 for r in rows if r["D7_조회"] != "")}')


if __name__ == '__main__':
    main(sys.argv[1:])
