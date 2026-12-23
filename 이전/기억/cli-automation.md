---
name: cli-automation
description: 2026-12-03부터 샐리브 아침 자동화는 Claude 앱이 아니라 윈도우 PC의 Claude Code CLI + 작업 스케줄러로 돈다
metadata:
  node_type: memory
  type: project
  originSessionId: 975828e1-7091-4c20-a4d3-04fa28681a1f
  modified: 2026-12-03T03:26:47.911Z
---

2026-12-03 마케터 결정: Claude 앱 예약 작업 대신 Claude Code CLI로 운영한다.
- 작업 스케줄러 `salib-dashboard-refresh-8`/`-10`(평일 08:30·10:30) → `scripts/run_refresh.ps1 -Slot 8|10` → 대화형 `claude --chrome --permission-mode auto` 창. 지시문 원본은 `이전/예약작업/salib-dashboard-refresh/SKILL.md`.
- `claude -p`에는 `mcp__claude-artifacts__`(대시보드 db·asset 도구)가 없어서 대화형 창을 쓴다. `claude setup-token`도 쓰면 안 된다(claude.ai 커넥터가 빠짐).
- 대시보드는 다른 조직 소유·링크 공개이고 이 계정은 편집자: db 쓰기는 되지만 delete_asset/read_asset 불가, upload_asset(CSV)은 auto 모드 분류기가 민감정보 유출로 막았다(2026-12-03).
- 로그인: 2026-12-03 다시 로그인함, 만료 2026-12-29~2027-01-01. 12월 넷째 주에 다시 로그인하라고 알릴 것.
- 새벽 카드뉴스 루틴: 클라우드 trig_01ENnMpfcMXsB5NusQ64n7ya. 크롬은 Browser 1(b0139589-64ad-450c-ab96-425ff31c824a).

- 2026-12-23 10시: 넓은 커밋(`git add -A`에서 일부만 뺀 것, 리뷰·체험단·리포트 원본 포함)이 auto 모드 분류기에 "민감정보 유출"로 거절됐고 보고 파일이 안 생겨 창이 끝나지 않았다. 그날 10시 자료는 12-24 8시까지 커밋되지 않은 채 남아 있었다.
- 2026-12-24 8시: 지정 크롬 b0139589가 연결 목록에 없어 실적센터·SNS를 건너뜀(12-11에도 같은 일). 이 PC에는 크롬 확장이 여러 개 붙었다 떨어졌다 하므로 끝내기 전에 목록을 한 번 더 본다.

**Why:** 마케터가 앱 대신 CLI에서 일하기로 함.
**How to apply:** 자동화를 고칠 때 앱 전용 도구(내장 브라우저, ArtifactData, 앱 예약 작업)를 쓰지 말고 CLI 도구 이름으로 쓴다. 로그인 만료(`claude auth status --text`) 전에 마케터에게 `claude auth login`을 알린다. [[dashboard-no-hardcoded-values]]
