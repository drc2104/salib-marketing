---
name: shorts-plan
description: "유튜브 쇼츠는 Claude가 기획·제작·업로드까지, 요일마다 다른 형식, 나중에 힉스필드 연결 예정"
metadata:
  node_type: memory
  type: project
  originSessionId: e40aff29-71f6-476d-a68c-197436c6ac77
  modified: 2026-12-01T01:11:24.079Z
---

2026-12-01 마케터 결정: 유튜브 쇼츠를 월~금 매일 다른 형식으로, Claude가 기획·제작·업로드까지 한다. 대본 문서는 따로 필요 없다. 예전 유튜브 영상 형식은 참고하지 않는다.
- 지금 제작: `scripts/shorts/build.mjs`(HTML→크롬 프레임, 맥 say 목소리, ffmpeg-static). 첫 샘플은 월요일 카톡 대화형 `매일/2026-12-01/쇼츠/`.
- 요일 형식 제안: 월 카톡 대화형, 화 OX 퀴즈, 수 숫자 한 장, 목 고르는 법, 금 할머니·할아버지 한마디.
- 유튜브 API 업로드는 심사를 받지 않은 앱이면 비공개로 묶여서, Chrome으로 스튜디오에 예약 업로드하는 방식을 제안했다.

**Why:** 마케터 1명이 손을 대지 않고 매일 올리려고.
**How to apply:** 나중에 **힉스필드(Higgsfield)** 를 연결해 실사·AI 영상 장면도 만들 예정이다. 그때 build.mjs에 영상 클립 장면 형을 추가하는 식으로 붙이고, 처음부터 새로 만들지 않는다.
