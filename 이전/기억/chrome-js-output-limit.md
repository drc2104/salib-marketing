---
name: chrome-js-output-limit
description: "Claude in Chrome javascript_tool 결과는 1,000자에서 잘림 — 긴 JSON·CSV는 Blob 다운로드로 받아 옮긴다"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 8c393876-ffc4-4743-99b1-0f1abb0e60e0
  modified: 2026-12-21T01:40:41.844Z
---

Claude in Chrome 의 javascript_tool 은 돌려주는 문자열을 1,000자에서 자른다(2026-12-21 10시 실행에서 확인). report_extract.js·product_daily_extract.js·product_profit_extract.js 결과가 모두 잘렸다.

**Why:** 지시문은 "돌아온 JSON 을 그대로 저장"이라고 하지만 잘린 JSON은 깨진다.
**How to apply:** 스크립트 결과를 `new Blob([...])` + `a.download='이름'` 으로 다운로드 폴더에 저장하게 감싸고, 화면에는 길이·오류·날짜만 돌려받은 뒤 `~/Downloads/이름` 을 저장소 경로로 옮긴다. [[cli-automation]]
