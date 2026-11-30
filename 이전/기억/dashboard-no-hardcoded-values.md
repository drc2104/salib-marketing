---
name: dashboard-no-hardcoded-values
description: 샐리브 대시보드 화면에 숫자·날짜를 글자로 박지 말 것 — 모두 데이터셋에서 읽게
metadata:
  node_type: memory
  type: feedback
  originSessionId: 22e72f37-ea3f-4b7e-a92e-6b100ac77556
  modified: 2026-11-27T02:28:34.684Z
---

대시보드(`대시보드/index.html`)에 보이는 숫자·날짜는 전부 데이터셋에서 읽게 만든다. 글자로 고정하지 않는다.

**Why:** 2026-11-27 마케터가 "매출 기준일 2026-11-25"가 고정돼 있어서 데이터가 11-26으로 바뀌어도 그대로인 걸 보고 "데이터가 바뀌었는데 왜 고정시키냐"고 지적했다. 매출 기준일은 이제 `실적_요약.csv` 마지막 줄(`항목=기준일`)에서 읽는다.

**How to apply:** 화면을 고칠 때마다 `grep -nE '20[0-9]{2}-[0-9]{2}-[0-9]{2}' 대시보드/index.html`로 고정 날짜를 확인한다. 갱신 주기 문구는 평일 기준으로 쓴다("평일 8:30·10:30"). 예약 작업 지시문 `~/.claude/scheduled-tasks/salib-dashboard-refresh/SKILL.md`에도 같은 규칙이 있다.
