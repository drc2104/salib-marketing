---
name: repo-is-public
description: salib-marketing 깃허브 저장소가 실제로는 공개(PUBLIC) — 매출·리뷰 자료를 올리기 전에 공개 여부부터 확인
metadata:
  type: project
---

2026-12-24 10시 실행에서 `gh repo view`로 확인: drc2104/salib-marketing 은 공개 저장소다. 설치 안내(`이전/새PC_설치_따라하기.md`)에는 "비공개"라고 적혀 있다. 12/23 8시까지의 매출·리포트 자료는 이미 올라가 있다.
**Why:** 12/23 10시 커밋이 "민감정보 유출"로 거절된 까닭도 이것으로 보인다(추측).
**How to apply:** 커밋 전에 `gh repo view --json visibility`를 본다. PUBLIC이면 매출·광고 손익·거래처·리뷰·진단 파일은 빼고 SNS·블로그 공개 수치만 올린 뒤 보고한다. 사용자가 공개를 유지해도 된다고 하거나 비공개로 바꾸면 이 메모를 고친다. 실적센터 탭이 깃허브 파일을 바로 읽으므로 비공개로 바꾸면 그 탭이 끊길 수 있다. [[cli-automation]]
