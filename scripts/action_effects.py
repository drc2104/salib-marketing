"""작업 등록부의 작업마다 시작 전 같은 길이 기간 대비 D+1·D+7·D+14·D+30 변화를 계산한다 (2026-12-01 부사장님 피드백).

쓰는 법
  python3 scripts/action_effects.py <작업폴더|작업.json>   → 데이터/작업성과.csv
  python3 scripts/action_effects.py --moves [<작업폴더>]  → 등록 안 된 큰 변화(상품군 7일 매출 ±30%)를 출력
  python3 scripts/action_effects.py --test                → 자체 점검

<작업폴더>는 ArtifactData list(collection data/team/actions, out_dir=...)가 저장한 JSON 파일들이 있는 폴더.
매출 자료: 데이터/상품_일별.csv (실적센터 통합실적 엑셀 '상품원본', scripts/product_daily_extract.js).
정한 기준(기록/회의/2026-12-01_피드백_반영_설계.md): 판정은 소비자 판매 채널만, 로켓배송은 참고,
±10%면 그대로, D+1은 참고, 주문이 적으면 판단 보류, 겹친 작업은 옆에 적는다.
"""
import csv
import json
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DAILY = ROOT / '데이터' / '상품_일별.csv'
OUT = ROOT / '데이터' / '작업성과.csv'

JUDGE_CH = {'스마트스토어', '쿠팡 판매자(윙)', '자사몰(카페24)'}
ROCKET = '쿠팡 로켓배송'
UNSPLIT = '(사방넷 수집 전'  # 최근 며칠은 스마트스토어 상품 구분이 아직 안 된 금액이 이 이름으로 들어온다
PERIODS = (1, 7, 14, 30)
SAME = 0.10        # ±10% 안이면 '그대로' (실적센터 실험 기록과 같은 기준)
MIN_QTY = 10       # 전·후 합쳐 수량이 이보다 적으면 판단 보류
MOVE = 0.30        # 등록 안 된 변화 알림 기준
ALL = '전체 상품'

COLS = ['id', '시작일', '종류', '상품군', '무엇', '기간', '전_기간', '후_기간', '전_일평균매출', '후_일평균매출', '매출변화율',
        '전_수량', '후_수량', '수량변화율', '볼지표', '판정', '로켓참고', '겹친작업', '메모']


def d(s):
    return date.fromisoformat(str(s)[:10])


def load_daily(path=DAILY):
    rows = []
    with open(path, encoding='utf-8') as f:
        for r in csv.DictReader(f):
            rows.append({'일자': d(r['일자']), '채널': r['채널'], '상품': r['상품'], '수량': float(r['수량'] or 0), '매출': float(r['매출'] or 0)})
    return rows


def load_actions(src):
    p = Path(src)
    files = sorted(p.rglob('*.json')) if p.is_dir() else [p]
    out = []
    for f in files:
        obj = json.loads(f.read_text(encoding='utf-8'))
        for doc in (obj if isinstance(obj, list) else [obj]):
            data = doc.get('data') if isinstance(doc.get('data'), dict) else doc
            a = dict(data)
            a.setdefault('id', doc.get('id') or f.stem)
            out.append(a)
    return out


def groups_of(a):
    g = a.get('상품군') or a.get('대상상품') or ''
    if isinstance(g, list):
        return [x.strip() for x in g if str(x).strip()]
    return [x.strip() for x in str(g).split(',') if x.strip()]


def span(a):
    s = d(a['시작일'])
    e = d(a['끝난날']) if a.get('끝난날') else None
    return s, e


def total(rows, groups, chans, lo, hi):
    """lo~hi(포함) 기간 groups 상품군·chans 채널 합계 (수량, 매출), 상품 구분 안 된 스마트스토어 금액이 있었나"""
    q = w = 0.0
    unsplit = False
    for r in rows:
        if not (lo <= r['일자'] <= hi) or r['채널'] not in chans:
            continue
        if r['상품'].startswith(UNSPLIT):
            unsplit = True
            continue
        if ALL in groups or r['상품'] in groups:
            q += r['수량']; w += r['매출']
    return q, w, unsplit


def pct(before, after):
    if before == 0:
        return None
    return (after - before) / before


def fmt_pct(x):
    return '' if x is None else f'{x * 100:+.0f}%'


def judge(n, metric_change, qty_sum, before, after):
    if n == 1:
        return '참고'
    if qty_sum < MIN_QTY:
        return '판단 보류(주문 적음)'
    if metric_change is None:
        return '새로 생김' if after > 0 else '판단 보류(주문 적음)'
    if metric_change > SAME:
        return '올랐다'
    if metric_change < -SAME:
        return '떨어졌다'
    return '그대로'


def project_rows(live):
    """액션이 2개 이상인 과제마다 '과제 전체' 가상 작업 하나: 첫 액션 시작일부터, 상품군은 합친 것 (2026-12-08 타임라인)"""
    by = {}
    for a in live:
        if a.get('과제id'):
            by.setdefault(a['과제id'], []).append(a)
    out = []
    for pid, acts in sorted(by.items()):
        if len(acts) < 2:
            continue
        gs = sorted({g for a in acts for g in groups_of(a)})
        ends = [a.get('끝난날') for a in acts]
        out.append({'id': f'과제:{pid}', '과제id': pid, '종류': '과제', '시작일': min(a['시작일'] for a in acts),
                    '끝난날': max(ends) if all(ends) else '', '상품군': ALL if ALL in gs else ', '.join(gs),
                    '무엇': acts[0].get('과제') or pid, '볼지표': '매출', '기준기간': '시작 전 같은 길이'})
    return out


def effects(actions, rows):
    last = max(r['일자'] for r in rows)
    live = [a for a in actions if a.get('상태') != '취소' and a.get('시작일')]
    out = []
    for a in sorted(live, key=lambda x: (x['시작일'], x['id'])) + project_rows(live):
        s, e = span(a)
        groups = groups_of(a)
        metric = '수량' if str(a.get('볼지표', '')).startswith('수량') else '매출'
        base = str(a.get('기준기간', ''))
        for n in PERIODS:
            hi = s + timedelta(days=n - 1)
            row = {'id': a['id'], '시작일': s.isoformat(), '종류': a.get('종류', ''), '상품군': ', '.join(groups),
                   '무엇': a.get('무엇', ''), '기간': f'D+{n}', '볼지표': metric}
            if hi > last:
                row['판정'] = f'아직({hi.isoformat()} 자료 뒤)'
                out.append(row)
                continue
            bn = next((k for k in (7, 14, 30) if f'{k}일' in base), n)  # '시작 전 7일' 등을 고르면 그 길이, 기본은 같은 길이
            blo, bhi = s - timedelta(days=bn), s - timedelta(days=1)
            bq, bw, _ = total(rows, groups, JUDGE_CH, blo, bhi)
            aq, aw, unsplit = total(rows, groups, JUDGE_CH, s, hi)
            bw_d, aw_d = bw / bn, aw / n
            bq_d, aq_d = bq / bn, aq / n
            mch, qch = pct(bw_d, aw_d), pct(bq_d, aq_d)
            change = qch if metric == '수량' else mch
            row.update({'전_기간': f'{blo.isoformat()}~{bhi.isoformat()}', '후_기간': f'{s.isoformat()}~{hi.isoformat()}',
                        '전_일평균매출': round(bw_d), '후_일평균매출': round(aw_d), '매출변화율': fmt_pct(mch),
                        '전_수량': round(bq), '후_수량': round(aq), '수량변화율': fmt_pct(qch),
                        '판정': judge(n, change, bq + aq, bq_d if metric == '수량' else bw_d, aq_d if metric == '수량' else aw_d)})
            rbq, rbw, _ = total(rows, groups, {ROCKET}, blo, bhi)
            raq, raw, _ = total(rows, groups, {ROCKET}, s, hi)
            if rbw or raw:
                row['로켓참고'] = f'로켓 입고 {round(rbw / 10000)}만→{round(raw / 10000)}만(같은 기간 합, 입고 기준)'
            others = []
            for o in live:
                if o['id'] == a['id'] or (a.get('종류') == '과제' and o.get('과제id') == a['과제id']):
                    continue  # 과제 줄은 자기 액션들을 겹침으로 세지 않는다
                os_, oe = span(o)
                og = groups_of(o)
                if not (ALL in og or ALL in groups or set(og) & set(groups)):
                    continue
                if os_ <= hi and (oe is None or oe >= blo):
                    others.append(f"{o.get('종류', '')} {o.get('무엇', '')}({os_.isoformat()})".strip())
            row['겹친작업'] = ' / '.join(others)
            memo = []
            if unsplit:
                memo.append('스마트스토어 최근 금액 일부가 아직 상품별로 안 나뉨(며칠 뒤 다시 계산됨)')
            if e and e < hi:
                memo.append(f'{e.isoformat()}에 끝남')
            row['메모'] = ' · '.join(memo)
            out.append(row)
    return out


def moves(actions, rows):
    """상품군별 최근 7일 매출이 이전 28일 주평균 대비 ±30%인데, 최근 14일 안에 시작한 등록 작업이 없는 것"""
    last = max(r['일자'] for r in rows)
    lo7 = last - timedelta(days=6)
    lo35 = last - timedelta(days=34)
    groups = sorted({r['상품'] for r in rows if r['채널'] in JUDGE_CH and not r['상품'].startswith(UNSPLIT)})
    recent = [a for a in actions if a.get('상태') != '취소' and a.get('시작일') and d(a['시작일']) >= last - timedelta(days=14)]
    found = []
    for g in groups:
        q7, w7, _ = total(rows, [g], JUDGE_CH, lo7, last)
        q28, w28, _ = total(rows, [g], JUDGE_CH, lo35, lo7 - timedelta(days=1))
        if q7 + q28 / 4 < 3:
            continue  # 너무 적게 팔리는 상품군은 흔들려도 묻지 않는다
        ch = pct(w28 / 4, w7)
        if ch is None or abs(ch) < MOVE:
            continue
        if any(ALL in groups_of(a) or g in groups_of(a) for a in recent):
            continue
        found.append(f'{g}: 최근 7일 매출 {round(w7 / 10000)}만 원, 이전 4주 주평균 {round(w28 / 4 / 10000)}만 원 대비 {fmt_pct(ch)} — 등록된 작업 없음')
    return last, found


def selftest():
    s = date(2026, 11, 10)
    rows = []
    for i in range(-30, 31):
        day = s + timedelta(days=i)
        rows.append({'일자': day, '채널': '스마트스토어', '상품': '방탄팬티', '수량': 2 if i < 0 else 3, '매출': 80000 if i < 0 else 120000})
        rows.append({'일자': day, '채널': '스마트스토어', '상품': '감쪽안심', '수량': 2, '매출': 50000})
        rows.append({'일자': day, '채널': ROCKET, '상품': '방탄팬티', '수량': 100 if i == 3 else 0, '매출': 2000000 if i == 3 else 0})
    acts = [{'id': 'a1', '시작일': '2026-11-10', '종류': '쿠폰/이벤트', '상품군': '방탄팬티', '무엇': '장바구니 쿠폰', '볼지표': '매출'},
            {'id': 'a2', '시작일': '2026-11-12', '종류': '상세페이지', '상품군': '감쪽안심', '무엇': '썸네일'},
            {'id': 'a3', '시작일': '2026-11-12', '종류': '광고', '상품군': '전체 상품', '무엇': '끄기', '상태': '취소'},
            {'id': 'a4', '시작일': '2026-12-08', '종류': '상품명', '상품군': '방탄팬티', '무엇': '검색어 추가'}]
    res = {(r['id'], r['기간']): r for r in effects(acts, rows)}
    a7 = res[('a1', 'D+7')]
    assert a7['전_일평균매출'] == 80000 and a7['후_일평균매출'] == 120000 and a7['매출변화율'] == '+50%', a7
    assert a7['판정'] == '올랐다', a7
    assert res[('a1', 'D+1')]['판정'] == '참고'
    assert '로켓' in a7['로켓참고'] and a7['겹친작업'] == '', a7      # 로켓은 판정에 안 들어가고 참고로만, 다른 상품군 작업은 안 겹침
    assert res[('a2', 'D+7')]['판정'] == '그대로'
    assert not any(k[0] == 'a3' for k in res)                          # 취소는 계산 안 함
    assert res[('a4', 'D+7')]['판정'].startswith('아직')                 # 자료 뒤 날짜
    assert 'a1' not in res[('a4', 'D+1')].get('겹친작업', '')
    few = [{'일자': s + timedelta(days=i), '채널': '스마트스토어', '상품': '바름', '수량': 1 if i in (-3, 2) else 0, '매출': 30000 if i in (-3, 2) else 0} for i in range(-10, 10)]
    assert effects([{'id': 'b', '시작일': '2026-11-10', '상품군': '바름'}], few)[1]['판정'] == '판단 보류(주문 적음)'
    pj = effects([{'id': 'p1', '시작일': '2026-11-10', '상품군': '방탄팬티', '과제id': 'P', '과제': '방탄 살리기'},
                  {'id': 'p2', '시작일': '2026-11-12', '상품군': '방탄팬티', '과제id': 'P'}], rows)
    p7 = next(r for r in pj if r['id'] == '과제:P' and r['기간'] == 'D+7')
    assert p7['시작일'] == '2026-11-10' and p7['무엇'] == '방탄 살리기' and p7['겹친작업'] == '', p7  # 과제 전체 줄, 자기 액션은 겹침 아님
    assert '과제' not in next(r for r in pj if r['id'] == 'p2' and r['기간'] == 'D+7')['겹친작업']
    # 등록 안 된 변화: 마지막 7일만 방탄팬티가 두 배, 감쪽안심은 평평
    end = date(2026, 11, 30)
    jump = []
    for i in range(35):
        day = end - timedelta(days=i)
        jump.append({'일자': day, '채널': '스마트스토어', '상품': '방탄팬티', '수량': 2 if i < 7 else 1, '매출': 80000 if i < 7 else 40000})
        jump.append({'일자': day, '채널': '스마트스토어', '상품': '감쪽안심', '수량': 1, '매출': 50000})
    _, mv = moves([], jump)
    assert len(mv) == 1 and mv[0].startswith('방탄팬티') and '+100%' in mv[0], mv
    _, mv2 = moves([{'id': 'x', '시작일': '2026-11-25', '상품군': '방탄팬티'}], jump)
    assert mv2 == [], mv2                                               # 등록된 작업이 있으면 묻지 않는다
    print('자체 점검 통과')


def main(argv):
    if argv[:1] == ['--test']:
        return selftest()
    rows = load_daily()
    if argv[:1] == ['--moves']:
        acts = load_actions(argv[1]) if len(argv) > 1 else []
        last, found = moves(acts, rows)
        print(f'자료 마지막 날 {last.isoformat()} · 등록 안 된 큰 변화 {len(found)}건')
        if total(rows, [ALL], JUDGE_CH, last - timedelta(days=6), last)[2]:
            print('(주의: 최근 스마트스토어 금액 일부가 아직 상품별로 안 나뉘어 최근 7일이 낮게 보일 수 있음)')
        for line in found:
            print('- ' + line)
        return
    if not argv:
        sys.exit('쓰는 법: python3 scripts/action_effects.py <작업폴더|작업.json> | --moves [<작업폴더>] | --test')
    res = effects(load_actions(argv[0]), rows)
    with open(OUT, 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=COLS, lineterminator='\n')
        w.writeheader()
        w.writerows(res)
    print(f'{OUT.relative_to(ROOT)}: 작업 {len({r["id"] for r in res})}개, {len(res)}줄 (자료 마지막 날 {max(r["일자"] for r in rows).isoformat()})')


if __name__ == '__main__':
    main(sys.argv[1:])
