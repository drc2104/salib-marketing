---
name: salib-blog-images
description: 오늘 블로그 초안의 썸네일·본문 그림을 ChatGPT로 받아 붙여넣기 페이지를 완성한다
---

샐리브 네이버 블로그 오늘 그림 작업. 폴더: /Users/echo/Desktop/salib-marketing. 답은 한국어로 짧게.

0. `git pull --rebase origin main` 으로 새벽 클라우드가 만든 초안을 받는다.
1. `매일/<오늘 날짜 YYYY-MM-DD>/블로그.md` 가 없으면 "오늘 블로그 초안 없음"으로 보고하고 끝. `블로그이미지/00.png` 가 이미 있으면 "이미 완료"로 끝.
2. `.claude/skills/blog-draft/SKILL.md` 의 '6. 그림 받기' 절차를 그대로 따른다(Claude in Chrome, 카드뉴스와 같은 ChatGPT 대화, 썸네일그림 + 본문 [이미지: …] 순서대로 01·02…, 제품 자리는 실제 사진, 그림 확인, blog_thumb.py → blog_page.py, 커밋·푸시).
3. 로그인 화면이 나오면 로그인하지 말고 "ChatGPT 로그인 필요"로 보고하고 끝. 다른 ChatGPT 대화·설정·사이트는 건드리지 않는다.
4. 보고 3줄: 받은 그림 수(실패·비운 자리와 이유) / 썸네일 문구 / 붙여넣기 페이지 경로.