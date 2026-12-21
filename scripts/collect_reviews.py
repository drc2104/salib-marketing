"""샐리브 리뷰 매일 수집 (2026-12-21 마케터 지시: 전체 상품, 판매자센터는 읽기 전용).

채널마다 Aside(로그인된 브라우저 에이전트)에게 읽기만 시키고, 돌려받은 JSON 을
데이터/리뷰.csv 에 쌓은 뒤 데이터/리뷰_상태.csv(채널별 요약)를 만든다.
스마트스토어는 Claude in Chrome 접근이 막혀 있어 Aside 를 쓴다.

  py -3 scripts/collect_reviews.py            # 세 채널 수집
  py -3 scripts/collect_reviews.py --only 쿠팡
  py -3 scripts/collect_reviews.py --only 쿠팡 --json 파일   # 쿠팡은 공개 상품 페이지를 Chrome 으로 읽은 결과를 넣는다
  py -3 scripts/collect_reviews.py --selftest

쿠팡: 윙 '상품 리뷰'에는 로켓(판매자 쿠팡(주)) 상품 리뷰가 안 잡혀(2026-12-21 윙 0개, 공개 페이지 55개)
Aside 로 윙을 읽지 않는다. 체험단설문/coupang_reviews.js 결과 목록([[상품, 총리뷰수, [[날짜, 별점, 이벤트, 내용]]], ...])을 --json 으로 넣는다.
"""
import csv, json, re, subprocess, sys, datetime as dt
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
OUT = REPO / '데이터' / '리뷰.csv'
STATUS = REPO / '데이터' / '리뷰_상태.csv'
RAW = REPO / '_workspace' / '로그'
COLS = ['채널', '작성일', '상품', '별점', '내용', '답글', '사진', '수집일']
KEEP_DAYS = 120
PROFILE = '263cd4f6-7988-459a-a362-1926f629f751'  # Aside '샐리브 (직장)' — 윙·스마트스토어가 로그인된 프로필(12-21 확인, 다른 프로필은 로그아웃)

RULES = ("읽기만 한다. 메뉴 이동·기간 선택·조회(검색)·페이지 넘김 버튼만 눌러도 된다. "
         "답글 작성, 리뷰 전시·숨김 변경, 신고, 설정 변경, 엑셀 다운로드, 아이디·비밀번호 입력은 절대 하지 않는다. "
         "로그인 화면이 나오면 아무것도 입력하지 말고 결과를 {\"상태\":\"로그인 필요\",\"리뷰\":[]} 로 낸다. ")
FORMAT = ("마지막 답의 맨 끝에 아래 두 줄 사이에 JSON 하나만 적는다(다른 글 없이):\n===REVIEWS_JSON===\n"
          "{\"상태\":\"정상\",\"총리뷰수\":숫자 또는 null,\"리뷰\":[{\"작성일\":\"YYYY-MM-DD HH:MM\",\"상품\":\"상품명\",\"별점\":숫자,"
          "\"내용\":\"리뷰 전문(300자까지)\",\"답글\":\"Y\" 또는 \"N\" 또는 \"\",\"사진\":\"Y\" 또는 \"N\"}]}\n===END===\n"
          "화면에서 못 읽은 값은 빈칸으로 두고 지어내지 않는다.")

PROMPTS = {
    '스마트스토어': ("네이버 스마트스토어센터(https://sell.smartstore.naver.com)에서 상단 '스토어 이동'으로 '샐리브' 스토어를 고르고(이 클릭은 허용), "
                "리뷰 관리 화면(https://sell.smartstore.naver.com/#/review/search)에서 기간 '1개월'로 검색해 모든 페이지의 리뷰를 읽는다. "
                "다 읽으면 스토어를 처음 선택돼 있던 스토어로 되돌린다. "),
    '쿠팡': ("쿠팡 윙(https://wing.coupang.com)의 상품 리뷰 관리 화면(고객관리 또는 상품관리 아래 '상품 리뷰' 같은 메뉴)을 찾아, "
            "최근 1개월 리뷰를 모든 페이지 읽는다. 판매자 계정이 여럿이면 샐리브(벤더 A00476702) 기준이다. "),
    '자사몰': ("샐리브 자사몰 리뷰 게시판 https://salib.co.kr/board/product/list.html?board_no=4 을 열어(공개 페이지, 로그인 불필요) "
             "최근 30일 안에 등록된 리뷰를 모두 읽는다(필요하면 다음 페이지). 별점은 '만족/보통/불만족' 같은 말이면 5/3/1 로 바꾼다. "
             "판매자 답글 여부가 목록에서 안 보이면 답글은 빈칸으로 둔다. "),
}


def parse_output(text):
    """Aside 출력에서 마지막 ===REVIEWS_JSON=== 블록을 꺼낸다. 없으면 None."""
    m = re.findall(r'===REVIEWS_JSON===\s*(.*?)\s*===END===', text, re.S)
    if not m:
        return None
    body = m[-1].strip().strip('`')
    body = body[body.find('{'):body.rfind('}') + 1]
    return json.loads(body)


def from_coupang(items):
    """coupang_reviews.js 결과 목록 → 표준 형식. 같은 날 같은 상품의 내용 없는 리뷰가 겹치지 않게 내용 빈칸엔 순번을 단다."""
    out, total = [], 0
    for name, n, revs, *rest in items:
        total += n or 0
        pid = rest[2] if len(rest) > 2 and rest[2] else ''  # 같은 이름 판매 페이지(세트)를 번호로 구분
        for i, (d, star, _ev, text) in enumerate(revs):
            out.append({'작성일': d, '상품': f'{name} #{pid}' if pid else name, '별점': star, '내용': text or f'(내용 없음 {i + 1})', '답글': '', '사진': ''})
    return {'상태': '정상', '총리뷰수': total, '리뷰': out}


def norm_date(s):
    s = re.sub(r'[./]', '-', str(s or '').strip())
    m = re.match(r'(\d{4})-(\d{1,2})-(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?', s)
    if not m:
        return ''
    y, mo, d, h, mi = m.groups()
    out = f'{y}-{int(mo):02d}-{int(d):02d}'
    return out + (f' {int(h):02d}:{mi}' if h else '')


def key(r):
    return (r['채널'], r['작성일'][:10], re.sub(r'\s+', '', r['내용'])[:40], r['상품'][:20], r['별점'])


def merge(old, new, today):
    """같은 리뷰(채널·날짜·내용 앞부분·상품)는 새 값으로 덮고, KEEP_DAYS 넘은 것은 버린다."""
    by = {key(r): r for r in old}
    for r in new:
        k = key(r)
        if k in by and not r['답글'] and by[k]['답글']:
            r['답글'] = by[k]['답글']  # 이번에 답글을 못 읽었으면 지난 값 유지
        by[k] = r
    cut = (dt.date.fromisoformat(today) - dt.timedelta(days=KEEP_DAYS)).isoformat()
    rows = [r for r in by.values() if r['작성일'][:10] >= cut]
    return sorted(rows, key=lambda r: (r['작성일'], r['채널']), reverse=True)


def to_rows(channel, data, today):
    rows = []
    for x in data.get('리뷰') or []:
        star = x.get('별점')
        try:
            star = str(int(float(star))) if star not in (None, '') else ''
        except ValueError:
            star = ''
        rows.append({'채널': channel, '작성일': norm_date(x.get('작성일')), '상품': str(x.get('상품') or '').strip(),
                     '별점': star, '내용': re.sub(r'\s+', ' ', str(x.get('내용') or '')).strip()[:300],
                     '답글': (x.get('답글') or '').strip().upper()[:1], '사진': (x.get('사진') or '').strip().upper()[:1],
                     '수집일': today})
    return [r for r in rows if r['작성일']]


def status_rows(rows, states, today):
    since = (dt.date.fromisoformat(today) - dt.timedelta(days=30)).isoformat()
    out = []
    for ch in PROMPTS:
        rs = [r for r in rows if r['채널'] == ch and r['작성일'][:10] >= since]
        stars = [int(r['별점']) for r in rs if r['별점']]
        st = states.get(ch, {})
        out.append({'채널': ch, '최근30일': len(rs), '평균별점': round(sum(stars) / len(stars), 2) if stars else '',
                    '답글없음': sum(r['답글'] == 'N' for r in rs), '3점이하': sum(1 for s in stars if s <= 3),
                    '수집상태': st.get('상태', '안 돌림'), '수집시각': st.get('시각', ''), '총리뷰수': st.get('총리뷰수', '')})
    return out


def read_csv(p):
    if not p.exists():
        return []
    with p.open(encoding='utf-8-sig', newline='') as fh:
        return list(csv.DictReader(fh))


def write_csv(p, rows, cols):
    with p.open('w', encoding='utf-8-sig', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=cols)
        w.writeheader()
        w.writerows(rows)


def run_aside(channel):
    prompt = PROMPTS[channel] + RULES + FORMAT
    p = subprocess.run(['aside', 'exec', '--profile', PROFILE, '--agent', 'claude-code', '--title', f'리뷰 수집 {channel}(읽기 전용)', prompt],
                       capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=1500)
    text = (p.stdout or '') + (p.stderr or '')
    RAW.mkdir(parents=True, exist_ok=True)
    (RAW / f'리뷰_{channel}_원본.txt').write_text(text, encoding='utf-8')
    return text


def main(argv):
    today = dt.date.today().isoformat()
    only = argv[argv.index('--only') + 1] if '--only' in argv else None
    cp_json = argv[argv.index('--json') + 1] if '--json' in argv else None
    old_states = {r['채널']: r for r in read_csv(STATUS)}
    states = {ch: {'상태': r['수집상태'], '시각': r['수집시각'], '총리뷰수': r['총리뷰수']} for ch, r in old_states.items()}
    rows = read_csv(OUT)
    for ch in PROMPTS:
        if only and ch != only:
            continue
        if ch == '쿠팡' and not cp_json:
            continue  # 쿠팡은 --json 으로만(위 설명)
        now = dt.datetime.now().strftime('%Y-%m-%d %H:%M')
        try:
            data = from_coupang(json.loads(Path(cp_json).read_text(encoding='utf-8'))) if ch == '쿠팡' else parse_output(run_aside(ch))
        except (subprocess.TimeoutExpired, OSError, ValueError) as e:
            data, err = None, str(e)[:80]
        else:
            err = 'JSON 없음'
        if data is None:
            states[ch] = {**states.get(ch, {}), '상태': f'실패({err})', '시각': now}
        elif data.get('상태') != '정상':
            states[ch] = {**states.get(ch, {}), '상태': str(data.get('상태'))[:30], '시각': now}
        else:
            new = to_rows(ch, data, today)
            rows = merge(rows, new, today)
            states[ch] = {'상태': f'정상 {len(new)}개 읽음', '시각': now, '총리뷰수': data.get('총리뷰수') or ''}
        print(ch, '→', states[ch]['상태'])
    write_csv(OUT, rows, COLS)
    st = status_rows(rows, states, today)
    write_csv(STATUS, st, list(st[0].keys()))
    print('리뷰.csv', len(rows), '줄 ·', '; '.join(f"{r['채널']} 30일 {r['최근30일']}·답글없음 {r['답글없음']}·3점이하 {r['3점이하']}" for r in st))


def selftest():
    out = 'blah\n===REVIEWS_JSON===\n{"상태":"정상","총리뷰수":2,"리뷰":[{"작성일":"2026.12.21 11:06","상품":"안심퀸","별점":5,"내용":"좋아요  아주","답글":"n","사진":"N"},{"작성일":"2026-12-01","상품":"방탄","별점":"2","내용":"작아요","답글":"Y","사진":""}]}\n===END===\n'
    d = parse_output(out)
    rs = to_rows('스마트스토어', d, '2026-12-21')
    assert rs[0]['작성일'] == '2026-12-21 11:06' and rs[0]['답글'] == 'N' and rs[0]['내용'] == '좋아요 아주', rs[0]
    old = [{**rs[1], '답글': 'Y'}, {**rs[0], '작성일': '2026-01-01', '내용': '옛날'}]
    m = merge(old, [{**rs[1], '답글': ''}, rs[0]], '2026-12-21')
    assert len(m) == 2 and m[0]['작성일'].startswith('2026-12-21') and m[1]['답글'] == 'Y', m
    st = status_rows(m, {}, '2026-12-21')
    assert st[0]['최근30일'] == 2 and st[0]['3점이하'] == 1 and st[0]['답글없음'] == 1, st[0]
    assert parse_output('로그인 필요') is None
    c = to_rows('쿠팡', from_coupang([['모달', 55, [['2026-12-10', 2, 0, ''], ['2026-12-10', 2, 0, '']]], ['방탄', 18, []]]), '2026-12-21')
    assert len(merge([], c, '2026-12-21')) == 2 and from_coupang([['a', 3, []], ['b', 4, []]])['총리뷰수'] == 7, c
    print('selftest ok')


if __name__ == '__main__':
    selftest() if '--selftest' in sys.argv else main(sys.argv[1:])
