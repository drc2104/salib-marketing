# -*- coding: utf-8 -*-
"""CS 답변 초안 쓰기 (2026-12-30) — 데이터/CS_대기.json 에서 초안 없는 답변 대기 건만 Claude(구독, claude -p)로 쓴다.

    py -3 scripts/cs_drafts.py         → 파일에 draft/check/ai 채움
    py -3 scripts/cs_drafts.py --test  → 자체 점검만
규칙은 ~/.claude/skills/salib-cs/SKILL.md 와 같다. 리뷰 고정 인사·마무리는 코드가 붙인다(빠뜨리지 않게).
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / '데이터' / 'CS_대기.json'
CLAUDE = Path.home() / '.local' / 'bin' / 'claude.exe'
HEAD = '안녕하세요 ! 현대 여성의 자유를 선사하는 기능성 언더웨어 전문 브랜드 샐리브입니다😊\n소중한 후기 남겨주셔서 감사합니다!\n\n'
TAIL = ('\n\n이외 문의 사항 있으시면 언제든지 편하실때 문의 부탁드립니다😊\n♥ 상담톡 연결 방법\n'
        '-카카오톡 친구 목록 상단[@샐리브 검색] > 1:1 채팅하기 > 상품문의 > 상담원 연결하기\n♥ 샐리브 고객센터 유선연결\n'
        '-02-862-1237\n♥ 운영시간 안내\n-고객센터 : 09:00~17:00 (주말&공휴일 제외) / 12:30~13:30 점심시간')
BANNED = ['치료', '완치', '예방', '100%', '절대', '새지 않', '누수 없', '부작용 없', '영구', 'AI', '자동 응답']

RULES = """너는 샐리브(기능성 요실금 언더웨어) 고객센터 상담원이다. 아래 '대상' 각각에 답변 본문을 쓴다.
- 한국어만. 짧고 정확하게, 사람 상담원처럼. 고객 문장 되풀이·장황한 말투 금지.
- 문의: 본문만(인사 '안녕하세요 고객님! 샐리브입니다😊' 로 시작해도 됨). 리뷰: 본문만 1~4문장(고정 인사·마무리는 따로 붙인다).
- 근거는 '표준답변·상품', '담당자 실제 답변 예시', '리뷰 가이드'뿐. 근거에 없는 사실(배송일·재고·정책·가격·포장 표기 등)은 지어내지 말고 '확인 후 안내드리겠습니다' + check 에 무엇을 확인할지.
- 금지: 치료·완치·예방·효능 단정, 100%·절대, 새지 않음·누수 없음, 부작용 없음, 할인 약속, AI·자동 같은 내부 말.
- 건강·의료·환불 분쟁·욕설·반복 불만은 조심스러운 초안 + check 에 '사람이 직접 확인'.
- 내용 없는 낮은 별점 리뷰: 짧게 사과 + 불편한 점 문의 안내, check 에 '원래 리뷰 확인'.
출력: JSON 배열만. 원소 {"k": 대상의 k, "body": 본문, "check": 사람이 확인할 점 또는 ""}"""


def build_prompt(targets, data):
    kb = (ROOT / '기반' / 'CS_표준답변.json').read_text(encoding='utf-8')
    guide = ROOT / '기반' / '리뷰가이드.md'
    parts = [RULES, '## 표준답변·상품\n' + kb, '## 담당자 실제 답변 예시\n' + json.dumps(data.get('examples', []), ensure_ascii=False)]
    if guide.exists():
        parts.append('## 리뷰 가이드\n' + guide.read_text(encoding='utf-8')[:6000])
    parts.append('## 대상\n' + json.dumps([{k: t.get(k) for k in ('k', 'type', 'ch', 'product', 'q', 'rating')} for t in targets], ensure_ascii=False))
    return '\n\n'.join(parts)


def parse(text):
    m = re.search(r'\[.*\]', text, re.S)
    return json.loads(m.group(0)) if m else []


def finish(t, body, check):
    body = (body or '').strip()
    hits = [w for w in BANNED if w in body]
    if hits:
        check = (check + ' / ' if check else '') + f"금지 표현 의심: {', '.join(hits)}"
    t['draft'] = body  # 리뷰는 화면에서 본문만 고치고, 복사할 때 head/tail 을 붙인다
    if t['type'] == '리뷰 답글':
        t['head'], t['tail'] = HEAD, TAIL
    t['check'], t['ai'] = check or '', True


def main():
    data = json.loads(DATA.read_text(encoding='utf-8'))
    targets = [t for t in data['items'] if not t.get('done') and not t.get('draft')][:25]
    if not targets:
        print('초안 쓸 건 없음'); return
    r = subprocess.run([str(CLAUDE), '-p', '--output-format', 'json', '--max-turns', '1'], input=build_prompt(targets, data),
                       capture_output=True, text=True, encoding='utf-8', timeout=600)
    out = parse(json.loads(r.stdout).get('result', '')) if r.returncode == 0 else []
    by = {o.get('k'): o for o in out}
    n = 0
    for t in targets:
        o = by.get(t['k'])
        if o and o.get('body') and not re.search(r'[A-Za-z]{25,}', o['body']):
            finish(t, o['body'], o.get('check', '')); n += 1
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'초안 {n}/{len(targets)}건 작성' + ('' if r.returncode == 0 else f' (claude 실패: {r.stderr[:200]})'))


def selftest():
    t = {'type': '리뷰 답글'}; finish(t, '감사합니다.', '')
    assert t['draft'] == '감사합니다.' and t['head'] == HEAD and t['tail'].endswith('점심시간')
    t = {'type': '상품문의'}; finish(t, '절대 새지 않아요', '')
    assert '금지 표현' in t['check'] and t['draft'] == '절대 새지 않아요'
    assert parse('앞말 [{"k":"q1","body":"a"}] 뒷말')[0]['k'] == 'q1'
    print('자체 점검 통과')


if __name__ == '__main__':
    selftest() if '--test' in sys.argv else main()
