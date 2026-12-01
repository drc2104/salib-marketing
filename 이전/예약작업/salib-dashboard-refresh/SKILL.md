---
name: salib-dashboard-refresh
description: 실적센터 매출·광고, 유튜브 조회수, 인스타·스레드·X·틱톡 팔로워를 샐리브 마케팅 대시보드에 올린다
---

샐리브 마케팅 대시보드(https://claude.ai/artifact/V635S2LURMj52UofjZe2NB)를 갱신한다. 폴더: /Users/echo/Desktop/salib-marketing. 답은 한국어로 짧게. 평일(월~금) 하루 두 번(8시 30분, 10시 30분) 돈다. 아래의 "8시 실행"은 8시 30분, "10시 실행"은 10시 30분 실행을 뜻한다. 각 사이트에서는 읽기만 하고, 버튼을 누르거나 글을 쓰거나 설정을 바꾸지 않는다. 로그인 화면이 나오면 그 사이트는 건너뛰고 "로그인 필요"라고 보고한다. 로그인은 절대 직접 하지 않는다.

**화면에 숫자·날짜를 글자로 박아 두지 않는다(2026-11-27 마케터 지적: '매출 기준일 2026-11-25'가 고정돼 데이터가 바뀌어도 그대로였다).** 화면에 보이는 숫자·날짜는 모두 데이터셋에서 읽는다. 대시보드 화면(`대시보드/index.html`)을 고칠 일이 있으면 `grep -nE '20[0-9]{2}-[0-9]{2}-[0-9]{2}' 대시보드/index.html` 로 고정 날짜가 없는지 확인한다. 이 작업이 데이터는 올렸는데 화면 글자가 따라오지 않는 곳을 보면 고치지 말고 보고에 적는다.

**크롬 고르기 (2026-11-30 마케터 결정: 11/30 8시 30분에 크롬 확장이 두 개 연결돼 C·F를 건너뜀).** Claude in Chrome 을 쓰는 단계(A3, C, F)에 들어가기 전에 한 번 `list_connected_browsers` 를 부른다. 'Browser 1/2' 같은 이름은 연결 순서에 따라 바뀌므로 이름으로 고르지 않고 deviceId 로 고른다.
- 목록에 deviceId `a6f908fc-ee3f-41f5-b7ef-84e96d30efde` 가 있으면 `select_browser` 로 그것을 고른다(마케터가 고른 크롬. 하나만 연결돼 있어도 고른다).
- 그 id 가 없으면 크롬 단계를 모두 건너뛰고 보고 맨 위에 "크롬 선택 필요: 연결된 크롬 <이름·id 목록>. 시스템 대화에 '크롬 다시 골라줘'라고 해 주세요"라고 적는다. 다른 크롬을 대신 고르지 않는다.

## 0. 시작 전 동기화
`cd /Users/echo/Desktop/salib-marketing && git pull --rebase --autostash origin main` (새벽 클라우드 작업이 올린 브리핑·초안을 받는다). 실패하면 보고하고 계속한다.

## A. 실적센터 숫자 (내장 브라우저)
실적센터는 매일 새벽 6시쯤과 9시 30분쯤 두 번 새로 만들어진다. 9시 30분 이후 것이 그날 최종이다.
1. 내장 브라우저(mcp__Claude_Browser__)로 https://drc-siljeok.vercel.app/#/mkt 를 연다(열린 탭이 있으면 새로고침).
2. get_page_text 로 "기준일 YYYY-MM-DD · 만든 시각 YYYY-MM-DD HH:MM" 을 찾는다.
3. `데이터/실적_갱신.txt` 의 마지막 반영 '만든 시각'과 같으면 A를 건너뛴다. 8시 실행이면 보고에 "1차 자료"라고 적는다. 만든 시각이 바뀌었으면 숫자가 같아도 4~7을 모두 한다(마지막 '기준일' 줄의 만든 시각이 바뀌므로).
4. 화면의 '기간별 주요 수치' 표, '광고 뒤에 돈이 남았나요?', '스토어에서 많이 팔린 상품'(30일)에서 숫자를 읽어 두 파일을 같은 열 구성으로 다시 쓴다. 지금 파일을 먼저 읽고 행 구성을 지킨다. 금액은 만 원 단위 숫자, 변화율은 ▲ 양수 ▼ 음수(%).
   - `데이터/실적_요약.csv` (항목,기간,값,단위,비교기준,변화율). **마지막 줄은 항상** `기준일,실적센터,<기준일 YYYY-MM-DD>,날짜,만든 시각 <YYYY-MM-DD HH:MM>,` (대시보드 맨 위 '매출 기준일'이 이 줄을 읽는다).
   - `데이터/상품_30일.csv` (상품,결제건수,매출_만원; 30일 상위 5개)
   화면에서 찾지 못한 숫자는 지어내지 말고 빈칸으로 두고 보고한다.
5. 두 파일을 대시보드에 asset 으로 올린다(Artifact publish, url=대시보드, asset: true, CSV 하나씩 따로).
6. ArtifactData 로 `datasets/sales`, `datasets/products` 를 읽고(version 기억), update 로 `source.url` 을 새 `/_blob/<id>`, `updated` 를 `{at: 지금 UTC ISO, by: "Claude"}`, description 의 '기준일 ...' 을 화면의 기준일로 바꾼다. 성공하면 옛 asset id 를 Artifact delete(url=대시보드, path=옛 id)로 지운다.
7. `데이터/실적_갱신.txt` 에 반영한 '만든 시각'을 덮어쓴다.

## A2. 부사장님 일일 리포트 (10시 실행에서만, 내장 브라우저)
리포트는 매일 09:45 에 새 숫자로 다시 만들어진다. 읽기만 하고 '결정 문장 복사' 등 아무 버튼도 누르지 않는다.
1. 내장 브라우저로 https://drc-siljeok.vercel.app/report/daily/ 를 연다(열린 탭이 있으면 새로고침). 로그인 화면이면 건너뛰고 "실적센터 로그인 필요"로 보고.
2. 페이지 제목("실적 원인 분석 MM/DD(요일)")의 날짜가 `데이터/실적리포트/요약.csv` 의 '리포트'와 같으면 A2를 끝낸다(새 리포트 아직 없음, 보고에 적기).
3. `scripts/report_extract.js` 파일 내용을 Read 로 읽어 그대로 javascript_tool 로 실행한다. 돌아온 JSON 문자열을 `데이터/실적리포트/원본.json` 에 그대로 저장한다.
4. `python3 scripts/report_to_csv.py 데이터/실적리포트/원본.json` 을 실행한다. "못 찾은 표"가 있으면 보고에 적는다(리포트 모양이 바뀐 것).
5. 아래 파일을 asset 으로 올리고(하나씩) 대시보드 데이터셋을 A-6 방식으로 갱신한다(source.url, updated, description 끝의 '<리포트 날짜> 기준' 을 새 날짜로). 성공하면 옛 asset 은 지운다.
   요약.csv → rep_summary / 현안.csv → rep_issues / 스토어_퍼널.csv → rep_funnel / 제품_7일.csv → rep_products / 손해_캠페인.csv → rep_campaigns / 광고_검색어.csv → rep_keywords / 품절_예상.csv → rep_stock

## A3. 리포트 원본 그대로 옮기기 (10시 실행, A2에서 새 리포트가 있었을 때만, Claude in Chrome)
대시보드 '실적 리포트' 탭은 부사장님 리포트의 원본 HTML·그래프 데이터·브리핑 영상으로 원본과 똑같이 그린다(그래프 코드는 대시보드에 이미 옮겨 둠). 읽기·저장만 하고 리포트의 버튼은 누르지 않는다.
1. Claude in Chrome 으로 tabs_context_mcp(createIfEmpty: true) → 그 그룹 탭에서 https://drc-siljeok.vercel.app/report/daily/ 를 연다. 로그인 화면이면 건너뛰고 보고.
2. javascript_tool 로 아래를 실행한다(원본 HTML 과 영상을 다운로드 폴더에 저장):
```
const save=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();};
const html=await fetch('/report/daily/',{cache:'no-store'}).then(r=>r.text());
save(new Blob([html],{type:'text/html'}),'실적리포트_원본.html');
await new Promise(r=>setTimeout(r,2000));
const mp4=await fetch('/report/daily/brief.mp4',{cache:'no-store'}).then(r=>r.ok?r.blob():null);
if(mp4) save(mp4,'실적리포트_brief.mp4');
JSON.stringify({html: html.length, mp4: mp4?mp4.size:0})
```
   그다음 탭을 닫는다.
3. 10초쯤 기다린 뒤 `mv "$(ls -t ~/Downloads/실적리포트_원본*.html | head -1)" 데이터/실적리포트/원본/실적리포트_원본.html` 와 (영상이 있으면) `mv "$(ls -t ~/Downloads/실적리포트_brief*.mp4 | head -1)" 데이터/실적리포트/원본/brief.mp4` 로 옮기고, 남은 `~/Downloads/실적리포트_*` 는 지운다(모두 이 작업이 받은 파일).
4. 영상이 있으면 `데이터/실적리포트/원본/brief.mp4` 를 asset 으로 올려 id 를 얻는다.
5. `python3 scripts/report_bundle.py 데이터/실적리포트/원본/실적리포트_원본.html <영상 asset id>` 로 `데이터/실적리포트/리포트번들.json` 을 만든다("그래프 데이터를 못 찾았습니다"가 나오면 리포트 모양이 바뀐 것: 보고하고 멈춘다). 제목 날짜가 A2 의 리포트 날짜와 다르면 보고하고 멈춘다.
6. `리포트번들.json` 을 asset 으로 올리고 `datasets/rep_bundle` 을 A-6 방식으로 갱신한다(format "json" 그대로, description 끝 날짜). 성공하면 옛 번들 asset 과 옛 영상 asset 을 지운다.
7. 확인: 대시보드 `data/users/me/check` 가 failed 면 보고한다.

## A4. 상품별 하루 매출과 작업 성과 (10시 실행에서만, A2 뒤. 2026-12-01 부사장님 피드백, 설계: `기록/회의/2026-12-01_피드백_반영_설계.md`)
읽기만 한다. 실적센터의 통합실적 엑셀을 브라우저 안에서 읽을 뿐 내려받아 저장하지 않는다.
1. 내장 브라우저의 실적센터 탭(https://drc-siljeok.vercel.app/ 아무 화면)에서 `scripts/product_daily_extract.js` 내용을 Read 로 읽어 그대로 javascript_tool 로 실행한다. 돌아온 JSON 에 `오류` 가 있으면 보고에 적고 A4 를 끝낸다(엑셀 모양이 바뀐 것).
2. JSON 의 `csv` 를 그대로 `데이터/상품_일별.csv` 에 덮어쓴다(엑셀에 지난 날짜가 모두 있어 덧붙이지 않는다). `마지막날` 이 A 의 기준일과 다르면 보고에 적는다.
3. ArtifactData list(url=대시보드, collection `data/team/actions`, query.limit 1000, out_dir `/Users/echo/Desktop/salib-marketing/데이터/작업등록`)로 작업 등록부를 받는다(저장소에 백업으로도 남는다).
4. `python3 scripts/action_effects.py 데이터/작업등록` → `데이터/작업성과.csv`. 이 파일을 asset 으로 올리고 `datasets/effects` 를 A-6 방식으로 갱신한다(source.url, updated). 성공하면 옛 asset 을 지운다.
5. `python3 scripts/action_effects.py --moves 데이터/작업등록` 출력을 E(매일 진단)에 넘긴다.

## A5. 상품군별 광고 손익 (10시 실행에서만, A4 뒤. 2026-12-01 주간 리뷰용, 같은 날 마케터 요청으로 대시보드 '매출·광고' 4번에도 올리며 매일로)
읽기만 한다. 실적센터 '마케팅 상세'의 하위 탭(상품·공헌이익)은 화면에 모두 들어 있어 아무것도 누르지 않는다.
1. 내장 브라우저로 https://drc-siljeok.vercel.app/#/mkt 를 열고 `scripts/product_profit_extract.js` 내용을 Read 로 읽어 그대로 javascript_tool 로 실행한다.
2. `오류` 가 비어 있지 않으면 보고에 적는다. `광고손익`·`공헌이익`·`스토어전환` 을 각각 `데이터/상품군_광고손익.csv`·`데이터/상품군_공헌이익.csv`·`데이터/상품군_스토어전환.csv` 에 덮어쓴다. `기준일` 이 A 의 기준일과 다르면 보고에 적는다.
3. 세 파일을 asset 으로 하나씩 올리고 `datasets/prod_ads`(광고손익)·`datasets/prod_contrib`(공헌이익)·`datasets/prod_funnel`(스토어전환)을 A-6 방식으로 갱신한다(source.url, updated, description 의 '기준일 …'). 성공하면 옛 asset 을 지운다.

## B. 유튜브 조회수 (실행 시각과 상관없이, `데이터/youtube_기록.csv` 에 오늘 날짜가 이미 있으면 건너뜀)
1. `python3 scripts/collect_youtube.py`
2. `datasets/youtube` 를 A-5, A-6 과 같은 방식으로 갱신한다(description: "유튜브 채널 공개 RSS에서 모은 최근 영상 15개의 조회수와 좋아요 (<오늘> 수집).").

## C. 채널별 상세 통계 (실행 시각과 상관없이, Claude in Chrome. 대시보드 `data/team/channels` 에 오늘 날짜 문서가 이미 있는 채널은 건너뜀)
Claude in Chrome(mcp__claude-in-chrome__) 도구를 쓴다. 먼저 tabs_context_mcp(createIfEmpty: true)를 부르고 그 그룹의 탭 하나에서만 일한 뒤, 끝나면 그 탭을 닫는다. 크롬이 연결돼 있지 않으면 C를 건너뛰고 보고한다. 각 주소를 열고 3~5초 기다린 뒤 get_page_text 로 읽는다(숫자가 안 보이면 한 번 더 기다리거나 read_page). 로그인 화면이나 "권한이 없습니다"가 나오면 그 채널은 건너뛰고 "로그인 필요"로 보고한다. 읽기만 하고 아무 버튼도 누르지 않는다(기간 바꾸기 버튼도 누르지 않는다).

**인스타그램 계정 전환 (2026-11-27 마케터 허락):** 크롬 인스타에는 salib__official 과 salib_care(옛 salib__bside) 가 함께 로그인돼 있다. '인스타그램' 줄을 읽기 전에 왼쪽 '프로필' 링크 이름으로 지금 계정을 확인하고, 필요하면 '더 보기 → 계정 전환' 창에서 그 계정을 눌러 바꾼다(이 클릭만 예외로 허용). 창에 계정이 없거나 비밀번호를 물으면 전환하지 말고 "인스타 <계정> 로그인 필요"로 보고한다. 인스타를 다 읽은 뒤에는 처음에 켜져 있던 계정으로 되돌린다(마케터가 쓰던 계정을 바꿔 두지 않는다).
- '인스타그램' 줄(인사이트)은 salib__official 로 켜져 있을 때만 읽힌다. 다른 계정이면 official 로 전환해 읽는다.
- '인스타그램 bside' 줄은 공개 값만 모은다(2026-11-27 마케터 결정: bside 는 개인 계정 유지, 인사이트 수집 안 함). 공개 프로필이라 계정 전환 없이 읽는다.

| 채널(문서 id 끝) | 주소 | 읽을 값 |
|---|---|---|
| 인스타그램 (instagram) | https://www.instagram.com/accounts/insights/?timeframe=30 | 기간일수 30, 조회수(계정 인사이트 '조회수'), 도달('조회한 사람'), 반응, 프로필방문('프로필 방문'), 팔로워('총 팔로워'). 메모: 팔로워가 아닌 사람 비중, 콘텐츠 유형 비중, 외부 링크 누름 |
| 스레드 (threads) | https://www.threads.com/insights | 기간일수 30, 조회수, 도달('조회한 사람'), 반응. 메모: 순 팔로워 증감. 팔로워 수는 https://www.threads.com/@salib__official 의 "팔로워 N명" |
| 유튜브 (youtube) | https://studio.youtube.com/channel/UCpGgCiEk6ari9FepSPKOw5Q/analytics/tab-overview/period-default | 기간일수 28, 조회수, 도달('월간 시청자'), 팔로워('총 구독자 수'). 메모: 시청 시간, 구독자 증감, 유입 경로 상위 2개, 신규 시청자 비중 |
| 틱톡 (tiktok) | https://www.tiktok.com/tiktokstudio/analytics | 기간일수 7, 조회수('동영상 조회 수'), 반응('좋아요'), 프로필방문('프로필 조회 수'), 댓글. 메모: 트래픽 소스 상위, 검색 쿼리 상위 3개 |
| X (x) | https://x.com/SALIB_X | 팔로워('N 팔로워'). 나머지는 null |
| 인스타그램 bside (instagram_bside) | https://www.instagram.com/salib__care/ (2026-11-30 salib__bside에서 이름 변경. 밑줄 두 개, 2026-12-01 확인. 채널 이름·키는 bside 그대로 둬 기록을 잇는다) | 팔로워('팔로워 N'). 메모: 게시물 수, 가장 최근 게시물 좋아요 수(게시물을 열어 '좋아요 N개'만 읽고 닫는다). 나머지는 null. 채널 이름은 "인스타그램(bside)" |

읽은 값은 ArtifactData batch 로 대시보드 `data/team/channels` 에 쓴다. 문서 id 는 `<오늘 YYYY-MM-DD>_<id 끝>`, 내용은
`{"날짜": 오늘, "채널": "인스타그램"|"인스타그램(bside)"|"스레드"|"유튜브"|"틱톡"|"X", "팔로워": 숫자|null, "기간일수": 숫자|null, "조회수": 숫자|null, "도달": 숫자|null, "반응": 숫자|null, "프로필방문": 숫자|null, "댓글": 숫자|null, "메모": "한 줄"}`.
숫자는 쉼표·단위를 빼고 숫자로(예: "1.2천" → 1200). 화면에서 못 찾은 값은 null 로 두고 지어내지 않는다. 같은 id 가 이미 있으면 읽고 if_version 을 붙여 update 한다. 네이버 블로그는 열지 않는다(Claude 접속이 막혀 있다).

## C2. 네이버 블로그 (대시보드에 올린 파일 + 다운로드 폴더의 엑셀)
마케터가 블로그 통계에서 '지표 다운로드'로 받은 엑셀을 대시보드에 올리거나(윈도우·맥 어디서든) 맥 ~/Downloads 에 둔다. 블로그 사이트는 열지 않는다.
0. ArtifactData 로 대시보드 `data/team/blog_uploads` 를 읽어 '상태'가 "대기"인 문서를 고른다. 각 문서의 `assetId` 를 Artifact read(url=대시보드, path=assetId, out_dir=`/Users/echo/Desktop/salib-marketing/데이터/올린파일`)로 받는다. 받은 JSON 파일 경로들을 1번 명령의 인자로 넘기고, 다운로드 폴더 파일도 함께 읽도록 `~/Downloads/*.xlsx` 도 인자에 붙인다(셸 glob).
1. `python3 scripts/import_naver_blog.py [0번에서 받은 파일들] ~/Downloads/*.xlsx` 를 실행한다(0번 파일이 없으면 인자 없이). 출력에서 "→ 지표이름"으로 읽힌 파일과 못 읽힌 파일을 구분한다. 0번 문서마다 '상태'를 "반영됨"(읽힘) 또는 "읽지 못함"으로 if_version 붙여 update 한다. "새 날짜 0개"이고 새 표 파일도 없으면 2~3번은 건너뛴다. 마지막 날짜가 7일 넘게 지났으면 보고에 "블로그 엑셀 새로 받아 주세요"라고 적는다.
1-1. `데이터/블로그/` 의 표 CSV 가 이번에 새로 쓰였으면 asset 으로 올리고 대시보드 데이터셋의 `source.url`·`updated`·description 의 기간을 A-6 방식으로 갱신한다: `유입분석_주간.csv` → `datasets/blog_inflow`, `조회수 순위_주간.csv` → `datasets/blog_rank`. 그 밖의 새 표 파일이 생기면 화면은 고치지 않고 보고에 "새 블로그 표 <이름> 이 들어왔으니 화면에 넣을지 물어보세요"라고 적는다.
(마케터는 매주 월요일 8시 30분쯤 올린다. 월요일 10시 실행에서 반드시 반영되어야 한다.)
2. 새 날짜가 있으면 `데이터/블로그_일간.csv` 를 asset 으로 올리고 `datasets/blog` 를 A-6과 같은 방식으로 갱신한다(description 의 기간을 파일의 첫 날짜 ~ 마지막 날짜로).
3. `데이터/블로그_일간.csv` 의 '조회수_일간' 마지막 7일 합을 구해 `data/team/channels` 에 문서 id `<마지막 날짜>_blog` 로 쓴다: `{"날짜": 마지막 날짜, "채널": "네이버 블로그", "팔로워": null, "기간일수": 7, "조회수": 7일 합, "도달": null, "반응": null, "프로필방문": null, "댓글": null, "메모": "최근 7일 N회(이전 7일 M회)"}`. 이미 있으면 읽고 if_version 으로 update.

## K. 게시물 성과 (10시 실행에서만, B·C2 뒤. 2026-12-01 부사장님 피드백)
**K-1. 인스타·스레드 게시물 인사이트 (Claude in Chrome, C 와 같은 탭·계정 전환 규칙. 오늘 날짜 줄이 `데이터/SNS_게시물기록.csv` 에 이미 있으면 건너뜀).** 읽기만 한다. 인사이트는 누적값이라 매일 한 번 읽어 쌓고, D+1·D+7 은 스크립트가 고른다(2026-12-01 확인: 버튼 없이 주소만으로 읽힘).
- 인스타는 salib__official 로 켜져 있어야 한다(C 의 전환 규칙대로 바꾸고, 끝나면 처음 계정으로 되돌린다). care 카드는 official 공동 작업 게시물이라 official 로 읽힌다.
- 게시물 목록: https://www.instagram.com/salib__official/ 와 https://www.instagram.com/salib__care/ 의 `main a[href*="/p/"], main a[href*="/reel/"]` 주소에서 끝 코드를 뽑는다(official 맨 앞 고정 게시물 3개는 오래된 것이라 날짜로 거른다). 각 코드의 https://www.instagram.com/p/<코드>/ 에서 `time` 의 datetime(UTC, +9시간 해서 한국 날짜)과 캡션 첫 줄(og:description 의 따옴표 안)을 읽는다. 게시일이 오늘부터 9일 넘게 지난 것은 건너뛴다(고정 게시물 뒤 최근 것부터 보다가 9일 넘으면 그 계정은 멈춤).
- 게시물 인사이트: 코드를 미디어 id 로 바꿔(javascript_tool: `A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; n=0n; for(c of 코드) n=n*64n+BigInt(A.indexOf(c)); n.toString()`) https://www.instagram.com/insights/media/<id>/ 를 열고 get_page_text 로 조회수, 팔로워가 아닌 사람 %(조회수 바로 아래 것), 조회한 사람, 좋아요, 저장, 공유, 팔로우를 읽는다. 숫자가 안 나오면 그 게시물은 건너뛴다.
- 스레드: https://www.threads.com/@salib__official 의 `a[href*="/post/"]` 코드와 `time` datetime 으로 9일 안 게시물을 고르고, https://www.threads.com/insights/post/<코드> 에서 조회수, 조회한 사람, 팔로우를 읽는다(좋아요·저장·공유·비팔로워 비율은 없음 → 빈칸). 제목은 본문 첫 줄.
- 게시물마다 `데이터/SNS_게시물기록.csv` 끝에 한 줄을 붙인다: `수집일,채널,코드,게시일,제목,조회,도달,비팔로워비율,좋아요,저장,공유,팔로우` (채널은 `인스타(official)`·`인스타(care)`·`스레드`, 숫자는 쉼표·%·단위 없이, 못 읽은 값은 빈칸, 제목은 큰따옴표로 감싼다). 지어내지 않는다. 로그인 화면이면 건너뛰고 "인스타/스레드 로그인 필요"로 보고.

**K-2.** `python3 scripts/post_performance.py` → `기록/게시물성과.csv`(블로그 RSS·유튜브 기록·K-1 기록으로 게시물별 D+1·D+7 조회, 인스타·스레드는 도달·비팔로워 비율·저장·공유·팔로우도), 발행된 블로그 글·카드뉴스는 `기록/콘텐츠기록.csv` 에 상태 '발행'과 링크가 채워진다. 실패하면 오류 한 줄을 보고에 적고 넘어간다.

**K-3.** `기록/게시물성과.csv` 를 asset 으로 올리고 `datasets/posts` 를 A-6 방식으로 갱신한다(source.url, updated). 성공하면 옛 asset 을 지운다. 대시보드 '작업 성과' 탭 3번 '게시물 성과'가 이 파일을 읽는다. (2026-12-01)

## F. 카드뉴스 그림·이미지 (8시 실행. 8시에 못 했으면 10시에. Claude in Chrome)
`매일/<오늘>/카드뉴스/카드.json` 이 있고 `매일/<오늘>/카드뉴스/01.png` 가 없을 때만 한다. 카드.json 이 없으면 "카드뉴스 문구 없음(새벽 작업 확인)"으로 보고하고 넘어간다.
`.claude/skills/card-news/SKILL.md` 의 '2단계: 그림과 이미지'와 '3단계' 절차를 그대로 따른다(ChatGPT 프로젝트 대화에서 그림을 받아 그날 폴더 `그림/` 에 저장 → 그림 확인 → `python3 scripts/card_render.py` → 휴대폰 크기 확인 → 한눈에.png). ChatGPT 로그인 화면이면 멈추고 "ChatGPT 로그인 필요"로 보고한다. 이 단계에서는 카드뉴스 폴더와 그림 파일만 만들고 고친다(글자 예산을 넘으면 카드.json 문구 줄이기 포함). 보고에 한눈에.png 경로와 캡션 첫 줄을 적는다.

## E. 매일 진단 (10시 실행에서만, A~C2가 끝난 뒤)
`.claude/skills/daily-diagnosis/SKILL.md` 절차대로 `매일/<오늘>/진단.md` 와 대시보드 `data/team/diagnosis/<오늘>` 을 만든다. 오늘 문서가 이미 있으면 데이터가 바뀐 경우에만 다시 쓴다(if_version).

## J. 주간 성과 리뷰 (월요일 10시 실행에서만, E 뒤 G 앞. 2026-12-01 부사장님 피드백)
`.claude/skills/weekly-review/SKILL.md` 절차대로 `매일/<오늘>/주간리뷰.md`, 대시보드 `data/team/proposals`, `데이터/경쟁사_기록.csv` 를 만든다. 경쟁사 화면도 읽기만 한다. 보고에 weekly-review 의 한 줄을 더한다.

## G. 현황판 갱신 (10시 실행에서만, E 뒤. 2026-11-27 마케터 요청)
`.claude/skills/status-board/SKILL.md` 절차대로 현황판(https://claude.ai/artifact/DFVVV2mEGN1AEg74CWHTkY)의 위쪽 네 칸을 오늘 결과로 다시 쓴다. 이번 실행에서 못 한 것(로그인 필요, 권한 없음, 실패)도 '막힌 곳'에 넣는다. 보고에 status-board 의 한 줄을 더한다.

## I. 다음 평일 카드뉴스 재료 (10시 실행, G 뒤. 2026-11-30 마케터와 정함)
새벽 클라우드 카드뉴스가 읽을 실시간 재료를 맥에서 모은다(키가 이 맥의 `.env`에만 있음). 금요일에는 H를 먼저 하고 이 단계를 해서 새 키워드 지도를 쓴다.
`python3 scripts/card_topics.py` → `데이터/카드뉴스/재료.md`. 실패하면 오류 한 줄을 보고에 적고 넘어간다.

## H. 다음 주 블로그 키워드 (금요일 10시 실행에서만, G 뒤. 2026-11-27 마케터와 정함)
월요일 새벽 클라우드 초안이 쓸 다음 주 키워드를 맥에서 미리 고른다(키가 이 맥의 `.env`에만 있음).
1. `python3 scripts/keyword_map.py` → `기반/키워드지도.csv` 갱신 (3~5분).
2. `기록/블로그키워드_주간.md` 맨 위 기준대로 다음 주 월~금 5개를 고른다. 지난 2주 `기록/콘텐츠기록.csv`와 겹치는 것, 지난주 키워드는 뺀다.
3. 고른 키워드마다 `python3 scripts/datalab.py blog "<키워드>"`로 상위 10개를 보고 '상위 글이 다루는 것 → 우리가 쓸 각도'를 한 줄로 채운다.
4. 같은 파일에 `## <다음 주 월요일> ~ <금요일>` 표를 맨 위 표 앞에 넣는다(기존 표는 지우지 않음). 보고에 5개 키워드를 한 줄로 더한다.

## D. 마무리
- 대시보드 `data/users/me/check` 를 읽어 passed/failed 를 확인한다.
- 보고 5줄: 실적센터 반영 여부와 기준일 / 작업 성과(새로 판정이 나온 작업 수, 등록 안 된 큰 변화 수) / 어제 온라인 매출과 이번 달 누계(변화율) / 유튜브 총 조회수와 전날보다 많이 오른 영상 1개(데이터/youtube_기록.csv 비교) / 채널별 팔로워·하루 평균 조회수와 지난 기록 대비 증감, 못 가져온 채널(로그인 필요 등).
- 그 밖의 문서·파일은 고치지 않는다(F의 카드뉴스 폴더·그림, G의 현황판 위쪽 네 칸, H의 키워드 지도·주간 키워드 파일, I의 카드뉴스 재료 파일, A4의 상품_일별·작업성과·작업등록 파일, A5의 상품군_* 파일, K의 게시물성과·콘텐츠기록(상태·링크), J의 주간리뷰·경쟁사_기록·학습노트 한두 줄은 예외).
- 커밋 전에 예약 작업 지시문 사본을 맞춘다(이전 대비, 2026-11-30): `for d in ~/.claude/scheduled-tasks/salib-*/; do mkdir -p "이전/예약작업/$(basename $d)" && cp "$d/SKILL.md" "이전/예약작업/$(basename $d)/"; done` 기억 사본도 맞춘다(2026-12-01): `cp ~/.claude/projects/-Users-echo-Desktop-salib-marketing/memory/*.md 이전/기억/`
- 마지막으로 바뀐 파일을 커밋하고 올린다: `git add -A && git commit -m "아침 갱신 <오늘> <8시|10시>" && git push origin main` (바뀐 것이 없으면 건너뜀). 푸시가 거절되면 `git pull --rebase origin main` 후 한 번만 다시 푸시하고, 그래도 안 되면 보고한다.