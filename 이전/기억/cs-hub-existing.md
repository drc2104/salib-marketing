---
name: cs-hub-existing
description: CS 문의 답변은 마케팅 대시보드 'CS 문의' 탭 + salib-cs 스킬로 (12-30 CS 허브 폐기)
metadata:
  type: project
---
12-30 사용자 결정: "기존꺼(DRC CS 허브) 폐기하고 여기(마케팅 대시보드)에 접목". 답변은 자동 생성, 등록은 사람이 복사·붙여넣기면 충분.

- 방식: `salib-cs` 스킬 — `salib-marketing/scripts/cs_collect.py`(커머스API 샐리브 키 + 리뷰.csv) → Claude가 초안 → 대시보드 `data/cs/hub/latest`.
- 표준답변·상품 정보는 `salib-marketing/기반/CS_표준답변.json` 으로 옮김.
- CS 허브(`C:\drc-cs-hub`)는 꺼 둠: 자동 시작 바로가기·예약 "DRC-CS-AI초안" 삭제, 파일은 보관. 동료(wonyul01-collab) 저장소라 푸시 안 함.
- 예약 "샐리브-CS수집": 평일 08:00~18:00 30분마다 `scripts/cs_run.ps1`(모으기→초안 claude -p→바뀐 게 있으면 대화형 claude 창으로 대시보드 올리기), 주말 쉼·월요일 08:00이 주말분 채움. 기록은 `_workspace/cs/실행기록.txt`. 12-30 첫 회차 성공.
- 톡톡도 수집(12-30): 에고라이트로 파트너센터 내부 주소를 읽기만, updateRead=false 로 읽음 표시 안 남김. 자세한 건 salib-cs 스킬.
- 대시보드 CS 탭은 상태(대기/완료)·종류·채널(네이버/쿠팡)로 나눔, 최근 30일 답변 완료 문의도 표시(사용자 요청).

**Why:** 화면을 여러 개 쓰기 싫어함, 대시보드 하나로 업무 보기(체험단도 합친 것과 같은 이유).
**How to apply:** CS 관련 요청은 CS 허브를 다시 켜지 말고 salib-cs 스킬로. 관련: [[review-campaign]], [[one-page-artifact-cleanup]]
- 12-30 화면 재정리: CS 탭 = '답변할 것'(왼쪽 고객/톡톡 말풍선, 오른쪽 고칠 수 있는 초안 + 복사·열기) + 아래 '최근 30일 답변 완료' 접힘 목록. 필터 없앰, 쿠팡 제외("쿠팡은 필요없고").
- 예약·에고라이트 톡톡 로그인·.env 키(NAVER_SALIB_*)는 이 PC(herb4)에만 있음. 오예은 PC(OYEPC)로 옮길 땐 한 PC에서만 예약을 돌릴 것(두 곳이면 대시보드 올리기 겹침). CS_대기.json·톡톡.json 은 .gitignore(salib-marketing 저장소가 PUBLIC).
