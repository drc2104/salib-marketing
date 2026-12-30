# -*- coding: utf-8 -*-
"""CS 문의 모으기 (2026-12-30, CS 허브 대신) — 답변 기다리는 스마트스토어 상품문의·1:1 문의 + 답글 없는 리뷰를 한 파일로.

    py -3 scripts/cs_collect.py            → 데이터/CS_대기.json
    py -3 scripts/cs_collect.py --test     → 자체 점검만

- 네이버 커머스API(샐리브 스토어 키 .env NAVER_SALIB_*), 읽기만 한다. 답변 등록은 사람이 판매자센터에서.
- 리뷰는 API가 없어 리뷰 수집 결과(데이터/리뷰.csv)에서 가져온다.
- 고객 이름·연락처는 가린다(대시보드는 회사 밖 손님도 볼 수 있다).
- 이미 써 둔 AI 초안(draft)은 같은 건이면 그대로 이어받는다.
"""
import base64, csv, hashlib, json, re, sys, time, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

import bcrypt

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / '데이터' / 'CS_대기.json'
API = 'https://api.commerce.naver.com/external'
KST = timezone(timedelta(hours=9))
DAYS = 30


def env():
    v = {}
    for line in (ROOT / '.env').read_text(encoding='utf-8').splitlines():
        m = re.match(r'\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$', line)
        if m:
            v[m.group(1)] = m.group(2)
    return v


def mask(t):
    t = re.sub(r'01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}', '010-****-****', t or '')
    t = re.sub(r'[\w.+-]+@[\w-]+\.[\w.]+', '****@****', t)
    return re.sub(r'\d{6}[-\s]?\d{7}', '******-*******', t)


def token(cid, secret):
    ts = str(int(time.time() * 1000))
    sign = base64.b64encode(bcrypt.hashpw(f'{cid}_{ts}'.encode(), secret.encode())).decode()
    body = urllib.parse.urlencode({'client_id': cid, 'timestamp': ts, 'client_secret_sign': sign, 'grant_type': 'client_credentials', 'type': 'SELF'}).encode()
    with urllib.request.urlopen(urllib.request.Request(API + '/v1/oauth2/token', body), timeout=20) as r:
        return json.load(r)['access_token']


def get(tok, path, params):
    req = urllib.request.Request(f'{API}{path}?{urllib.parse.urlencode(params)}', headers={'Authorization': f'Bearer {tok}'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def qnas(tok, start, end):
    out, page = [], 1
    while True:
        j = get(tok, '/v1/contents/qnas', {'fromDate': start.isoformat(), 'toDate': end.isoformat(), 'page': page, 'size': 100})
        out += j.get('contents', [])
        if j.get('last', True) or page >= j.get('totalPages', 1):
            return out
        page += 1


def inquiries(tok, start, end):
    out, page = [], 1
    while True:
        j = get(tok, '/v1/pay-user/inquiries', {'startSearchDate': start.strftime('%Y-%m-%d'), 'endSearchDate': end.strftime('%Y-%m-%d'), 'page': page, 'size': 100})
        out += j.get('content', [])
        if j.get('last', True):
            return out
        page += 1


def reviews_waiting():
    p = ROOT / '데이터' / '리뷰.csv'
    if not p.exists():
        return []
    out = []
    for r in csv.DictReader(p.open(encoding='utf-8-sig')):
        rating = int(r['별점']) if (r.get('별점') or '').isdigit() else None
        if r.get('채널') != '스마트스토어':
            continue  # 12-30 사용자: 쿠팡은 CS에서 필요 없음
        reply = (r.get('답글') or '').strip()
        # shortcut: 쿠팡은 수집기가 답글 여부를 못 읽어 빈칸 → 3점 이하만 답글 대기로 본다. 수집기가 읽게 되면 빈칸 처리를 없앤다.
        if reply == 'Y' or (reply == '' and (rating or 5) > 3):
            continue
        key = 'r' + hashlib.sha1('|'.join([r['채널'], r['작성일'], r['상품'], r['내용']]).encode()).hexdigest()[:12]
        out.append({'k': key, 'type': '리뷰 답글', 'ch': '네이버' if r['채널'] == '스마트스토어' else r['채널'], 'at': r['작성일'], 'product': r['상품'][:60], 'q': mask(r['내용'])[:600], 'rating': rating, 'route': '답글'})
    return out


def talktalk(examples):
    """데이터/톡톡.json(talktalk_collect.js 결과) → 항목. 마지막 말이 고객이면 답변 대기. 고객 닉네임은 넣지 않는다."""
    p = ROOT / '데이터' / '톡톡.json'
    if not p.exists():
        return []
    d = json.loads(p.read_text(encoding='utf-8'))
    out = []
    for c in d.get('chats', []) if d.get('ok') else []:
        msgs = c.get('msgs') or []
        if not msgs:
            continue
        convo = '\n'.join(f"{m['who']}: {mask(m['text'])[:200]}" for m in msgs[-6:])
        done = msgs[-1]['who'] == '샐리브' or c.get('status') == 'END'  # 종료된 상담에 고객이 다시 말하면 WAIT 로 바뀜
        at = datetime.fromtimestamp(c['last'] / 1000, KST).strftime('%Y-%m-%d')
        row = {'k': f"t{c['id']}", 'type': '톡톡', 'ch': '네이버', 'at': at, 'product': '', 'q': convo[:900], 'route': '확인 후 답변'}
        if done:
            row.update(done=True, answer=mask(next((m['text'] for m in reversed(msgs) if m['who'] == '샐리브'), ''))[:800])
            last_q = next((m['text'] for m in reversed(msgs) if m['who'] == '고객'), '')
            if last_q:
                examples.append({'문의': mask(last_q)[:300], '실제답변': row['answer']})
        out.append(row)
    return out


def collect():
    e = env()
    end = datetime.now(KST)
    start = end - timedelta(days=DAYS)
    tok = token(e['NAVER_SALIB_CLIENT_ID'], e['NAVER_SALIB_CLIENT_SECRET'])
    items, examples = [], []
    for q in qnas(tok, start, end):
        ans = q.get('answer') or ''
        row = {'k': f"q{q['questionId']}", 'type': '상품문의', 'ch': '네이버', 'at': str(q.get('createDate', ''))[:10],
               'product': (q.get('productName') or '')[:60], 'q': mask(q.get('question'))[:600], 'route': '확인 후 답변'}
        if q.get('answered') or ans:
            examples.append({'문의': row['q'], '실제답변': mask(ans)[:800]})
            row.update(done=True, answer=mask(ans)[:800])
        items.append(row)
    for i in inquiries(tok, start, end):
        row = {'k': f"i{i['inquiryNo']}", 'type': '1:1 문의', 'ch': '네이버', 'at': str(i.get('inquiryRegistrationDateTime', ''))[:10],
               'product': (i.get('productName') or '')[:60], 'q': mask(f"[{i.get('category') or ''}] {i.get('title') or ''}\n{i.get('inquiryContent') or ''}")[:600],
               'route': '확인 후 답변'}
        if i.get('answered'):
            examples.append({'문의': row['q'], '실제답변': mask(i.get('answerContent'))[:800]})
            row.update(done=True, answer=mask(i.get('answerContent'))[:800])
        items.append(row)
    items += talktalk(examples)
    items += reviews_waiting()
    # 이미 쓴 초안 이어받기
    old = {}
    if OUT.exists():
        old = {x['k']: x for x in json.loads(OUT.read_text(encoding='utf-8')).get('items', [])}
    for x in items:
        if x['k'] in old:
            for f in ('draft', 'check', 'ai'):
                if old[x['k']].get(f):
                    x[f] = old[x['k']][f]
    # 답변 대기 먼저(오래된 순), 그다음 답변 완료(최근 순)
    items = sorted([x for x in items if not x.get('done')], key=lambda x: x['at']) + sorted([x for x in items if x.get('done')], key=lambda x: x['at'], reverse=True)
    data = {'at': datetime.now(timezone.utc).isoformat(), 'items': items, 'examples': examples[:20]}
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    need = sum(1 for x in items if not x.get('draft') and not x.get('done'))
    print(f'CS {len(items)}건 (답변 완료 {sum(1 for x in items if x.get("done"))}건, 초안 필요 {need}건), 지난 답변 예시 {len(examples)}건 → {OUT}')


def selftest():
    assert mask('연락 010-1234-5678 주세요') == '연락 010-****-**** 주세요'
    assert '****@****' in mask('a.b@naver.com')
    print('자체 점검 통과')


if __name__ == '__main__':
    selftest() if '--test' in sys.argv else collect()
