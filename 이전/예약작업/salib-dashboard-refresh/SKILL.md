---
name: salib-dashboard-refresh
description: 실적센터 매출·광고, 인스타·스레드·X·틱톡 팔로워와 게시물 성과를 샐리브 마케팅 대시보드에 올리고, 매일 진단·현황판까지 한다
---

샐리브 마케팅 대시보드(https://claude.ai/artifact/KRmYZzQiVhdCNDrtQpeffG, slug `9539cc39-93c7-459e-a120-468cee5df65b`)를 갱신한다. 2026-12-07 옛 대시보드(V635S2LURMj52UofjZe2NB, 다른 계정 소유)를 이 계정으로 똑같이 옮겨 만들었다(대표 지시). 옛 대시보드는 더 고치지 않는다. 폴더: C:/Users/herb4/salib-marketing. 답은 한국어로 짧게. 평일(월~금) 하루 두 번(8시 30분, 10시 30분), 주말(토·일) 10시 30분에 한 번 돈다. 실행할 때 받은 말이 '8시 실행'인지 '10시 실행'인지 '블로그 실행'인지 알려 준다. **'블로그 실행'(주말, 2026-12-08 대표 지시: 블로그 데이터는 매일)은 0 → P-1 → C2 → P-2 → D(커밋·푸시와 보고 2줄: 블로그 새 날짜 수, 막힌 곳)만 한다. 크롬은 쓰지 않는다.** 아래의 "8시 실행"은 8시 30분, "10시 실행"은 10시 30분 실행을 뜻한다. 각 사이트에서는 읽기만 하고, 버튼을 누르거나 글을 쓰거나 설정을 바꾸지 않는다. 로그인 화면이 나오면 그 사이트는 건너뛰고 "로그인 필요"라고 보고한다. 로그인은 절대 직접 하지 않는다.

**화면에 숫자·날짜를 글자로 박아 두지 않는다(2026-11-27 마케터 지적: '매출 기준일 2026-11-25'가 고정돼 데이터가 바뀌어도 그대로였다).** 화면에 보이는 숫자·날짜는 모두 데이터셋에서 읽는다. 대시보드 화면(`대시보드/index.html`)을 고칠 일이 있으면 `grep -nE '20[0-9]{2}-[0-9]{2}-[0-9]{2}' 대시보드/index.html` 로 고정 날짜가 없는지 확인한다. 이 작업이 데이터는 올렸는데 화면 글자가 따라오지 않는 곳을 보면 고치지 말고 보고에 적는다.

**실행 환경 (2026-12-03 마케터 결정: Claude 앱 대신 Claude Code CLI).** 이 작업은 윈도우 작업 스케줄러가 `scripts/run_refresh.ps1` 로 `claude -p --chrome` 을 불러 돈다. 도구는 이렇게 쓴다.
- 브라우저는 모두 Claude in Chrome(`mcp__claude-in-chrome__`). 내장 브라우저는 CLI에 없다.
- 대시보드 데이터: `mcp__claude-artifacts__db_get`·`db_list`·`db_query`·`db_write` (slug = 대시보드 주소). 이미 있는 문서를 고칠 때는 먼저 읽어 version 을 얻고 `ifVersion` 을 붙인다.
- 파일 올리기: `mcp__claude-artifacts__upload_asset` (이 계정이 주인이라 shared_live 는 get_artifact 의 read 값이 owner 면 빼고, 공유했으면 그 값을 넣는다). 돌려받은 url(`/_blob/<id>`)을 데이터셋 `source.url` 에 넣는다.
- 이 계정이 대시보드 주인이라 올린 파일 읽기(read_asset)·옛 asset 지우기(delete_asset)가 된다. 옛 asset 은 그래도 지우지 않는다(지난 화면 되돌리기용).
- 권한 검사로 거절된 도구가 있으면 같은 일을 다른 방법으로 우회하지 말고 그 단계를 건너뛴 뒤, 보고 맨 위에 "권한 막힘: <도구> (<단계>)"라고 적는다.
- 현황판은 Claude Docs 커넥터(`mcp__claude_ai_Claude_Docs__`)로 고친다.

**크롬 고르기 (2026-11-30 마케터 결정: 11/30 8시 30분에 크롬 확장이 두 개 연결돼 C·F를 건너뜀).** Claude in Chrome 을 쓰는 단계(A, A2, A3, A4, A5, C, K-1. C2 는 크롬을 쓰지 않는다)에 들어가기 전에 한 번 `list_connected_browsers` 를 부른다. 'Browser 1/2' 같은 이름은 연결 순서에 따라 바뀌므로 이름으로 고르지 않고 deviceId 로 고른다.
- 목록에 deviceId `b0139589-64ad-450c-ab96-425ff31c824a` 가 있으면 `select_browser` 로 그것을 고른다(마케터가 고른 크롬. 하나만 연결돼 있어도 고른다).
- 그 id 가 없으면 크롬 단계를 모두 건너뛰고 보고 맨 위에 "크롬 선택 필요: 연결된 크롬 <이름·id 목록>. 시스템 대화에 '크롬 다시 골라줘'라고 해 주세요"라고 적는다. 다른 크롬을 대신 고르지 않는다.

> **범위(2026-12-03 마케터 결정)**: 블로그 글은 새 PC의 '블로그 팩토리'가 맡아 이 작업에서 블로그 키워드 고르기(옛 H)를 뺐고, 유튜브는 필요 없어 조회수 수집(옛 B)과 유튜브 스튜디오 통계를 뺐다 → **2026-12-22 대표 지시로 다시 넣음(아래 B, C 표 유튜브 줄)**. 블로그 통계 엑셀 반영(C2)과 블로그 RSS 게시물 성과는 대시보드용이라 그대로 둔다.

## 0. 시작 전 동기화
`cd C:/Users/herb4/salib-marketing && git pull --rebase --autostash origin main` (새벽 클라우드 작업이 올린 브리핑·초안을 받는다). 실패하면 보고하고 계속한다.

## P. 파이프라인 현황판 (2026-12-08 대표 지시: 시각적인 파이프라인으로 매번 현황 갱신)
현황은 파이프라인 대시보드 https://claude.ai/artifact/GBceS7aGoLSVF2R7AfqiMN (slug `7af47c1f-8359-42de-afc7-a6dfa80fd061`)에 쓴다. 옛 Claude Docs 현황판(Y5NHgj2hrx7uBTLUQA1pxR)은 더 고치지 않는다.
- 단계 문서 `data/team/stages/<id>` (id: sales, report, channels, blog, posts_raw, competitors, product_daily, effects, prod_profit, post_perf, diagnosis, weekly, dashboard, git). 고치는 칸은 `상태`·`마지막실행`·`결과`·`막힌곳`·`할일` 만이다(순서·묶음·이름·설명·언제·다음은 그대로).
- 상태는 다섯 중 하나: `잘 돔`(결과물이 나왔고 막힌 것 없음) / `손볼 곳`(나왔지만 빠진 것·확인할 것) / `멈춤`(이번에 결과물 없음) / `대기`(오늘 하는 단계인데 이번 실행 몫이 아님) / `쉼`(오늘 하지 않는 단계: 월요일 아닌 날의 competitors·weekly, 주말의 블로그 밖 단계).
- 실행마다 하는 단계: 8시 = sales, channels, blog, dashboard, git / 10시 = 그 전부 + report, posts_raw, product_daily, effects, prod_profit, post_perf, diagnosis (월요일은 competitors, weekly 도) / 블로그(주말) = blog, git.
- 결과는 한 줄로 숫자를 넣는다(예: "기준일 12/8 최종본 반영", "인스타 927 · 스레드 27"). 막힌곳은 무엇이 왜 막혔는지, 할일은 사람이 할 일 한 줄(로그인 등). 막힌 게 없으면 둘 다 "".

**P-1 시작 (0단계 바로 뒤).** db_write 한 번: `data/team/runs/<오늘>_<8|10|blog>` 를 set `{"날짜": 오늘, "슬롯": "8시"|"10시"|"블로그", "시작": 지금 UTC ISO, "결과": "도는 중", "요약": "", "단계": {}}`, 그리고 이번 실행에서 하는 단계 문서를 update(먼저 db_list 로 version 을 읽어 ifVersion) `{"상태": "도는 중"}`. 오늘 하지 않는 단계는 `쉼`, 오늘 하지만 이번 몫이 아닌 단계는 `대기` 로 같이 바꾼다.
**P-2 끝 (D 단계의 커밋 앞).** db_write 한 번: 이번 실행에서 한 단계마다 상태·마지막실행(지금)·결과·막힌곳·할일을 update 하고, runs 문서를 update `{"끝": 지금, "결과": "완료"(멈춤이 있어도 실행이 끝까지 갔으면 완료), "요약": "한 문장: 잘 돔 N·손볼 곳 N·멈춤 N, 가장 중요한 막힌 곳", "단계": {"<id>": "<상태>", …이번 실행에서 한 단계만}}`. 권한 막힘·로그인 필요는 그 단계의 막힌곳·할일에 그대로 적는다.

## A. 실적센터 숫자 (Claude in Chrome)
실적센터는 매일 새벽 6시쯤과 9시 30분쯤 두 번 새로 만들어진다. 9시 30분 이후 것이 그날 최종이다.
1. Claude in Chrome 으로 tabs_context_mcp(createIfEmpty: true) → 그 그룹 탭에서 https://drc-siljeok.vercel.app/#/mkt 를 연다. 실적센터 단계(A~A5)는 이 탭 하나를 같이 쓰고, A5 가 끝나면 닫는다.
2. get_page_text 로 "기준일 YYYY-MM-DD · 만든 시각 YYYY-MM-DD HH:MM" 을 찾는다.
3. `데이터/실적_갱신.txt` 의 마지막 반영 '만든 시각'과 같으면 A를 건너뛴다. 8시 실행이면 보고에 "1차 자료"라고 적는다. 만든 시각이 바뀌었으면 숫자가 같아도 4~7을 모두 한다(마지막 '기준일' 줄의 만든 시각이 바뀌므로).
4. 화면의 '기간별 주요 수치' 표, '광고 뒤에 돈이 남았나요?', '스토어에서 많이 팔린 상품'(30일)에서 숫자를 읽어 두 파일을 같은 열 구성으로 다시 쓴다. 지금 파일을 먼저 읽고 행 구성을 지킨다. 금액은 만 원 단위 숫자, 변화율은 ▲ 양수 ▼ 음수(%).
   - `데이터/실적_요약.csv` (항목,기간,값,단위,비교기준,변화율). **마지막 줄은 항상** `기준일,실적센터,<기준일 YYYY-MM-DD>,날짜,만든 시각 <YYYY-MM-DD HH:MM>,` (대시보드 맨 위 '매출 기준일'이 이 줄을 읽는다).
   - `데이터/상품_30일.csv` (상품,결제건수,매출_만원; 30일 상위 5개)
   화면에서 찾지 못한 숫자는 지어내지 말고 빈칸으로 두고 보고한다.
5. 두 파일을 대시보드에 asset 으로 올린다(upload_asset, 파일 하나씩).
6. db_get 으로 `datasets/sales`, `datasets/products` 를 읽고(version 기억), db_write update(ifVersion)로 `source.url` 을 새 `/_blob/<id>`, `updated` 를 `{at: 지금 UTC ISO, by: "Claude"}`, description 의 '기준일 ...' 을 화면의 기준일로 바꾼다. 옛 asset 은 지우지 않는다.
7. `데이터/실적_갱신.txt` 에 반영한 '만든 시각'을 덮어쓴다.

## A2. 부사장님 일일 리포트 (10시 실행에서만, Claude in Chrome)
리포트는 매일 09:45 에 새 숫자로 다시 만들어진다. 읽기만 하고 '결정 문장 복사' 등 아무 버튼도 누르지 않는다.
1. A 의 실적센터 탭에서 https://drc-siljeok.vercel.app/report/daily/ 를 연다. 로그인 화면이면 건너뛰고 "실적센터 로그인 필요"로 보고.
2. 페이지 제목("실적 원인 분석 MM/DD(요일)")의 날짜가 `데이터/실적리포트/요약.csv` 의 '리포트'와 같으면 A2를 끝낸다(새 리포트 아직 없음, 보고에 적기).
3. `scripts/report_extract.js` 파일 내용을 Read 로 읽어 그대로 javascript_tool 로 실행한다. 돌아온 JSON 문자열을 `데이터/실적리포트/원본.json` 에 그대로 저장한다.
4. `python3 scripts/report_to_csv.py 데이터/실적리포트/원본.json` 을 실행한다. "못 찾은 표"가 있으면 보고에 적는다(리포트 모양이 바뀐 것).
5. 아래 파일을 asset 으로 올리고(하나씩) 대시보드 데이터셋을 A-6 방식으로 갱신한다(source.url, updated, description 끝의 '<리포트 날짜> 기준' 을 새 날짜로). 옛 asset 은 지우지 않는다.
   요약.csv → rep_summary / 현안.csv → rep_issues / 스토어_퍼널.csv → rep_funnel / 제품_7일.csv → rep_products / 손해_캠페인.csv → rep_campaigns / 광고_검색어.csv → rep_keywords / 품절_예상.csv → rep_stock

## A3. 리포트 원본 그대로 옮기기 (10시 실행, A2에서 새 리포트가 있었을 때만, Claude in Chrome)
대시보드 '실적 리포트' 탭은 부사장님 리포트의 원본 HTML·그래프 데이터·브리핑 영상으로 원본과 똑같이 그린다(그래프 코드는 대시보드에 이미 옮겨 둠). 읽기·저장만 하고 리포트의 버튼은 누르지 않는다.
1. A 의 실적센터 탭에서 https://drc-siljeok.vercel.app/report/daily/ 를 연다. 로그인 화면이면 건너뛰고 보고.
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
3. 10초쯤 기다린 뒤 `mv "$(ls -t ~/Downloads/실적리포트_원본*.html | head -1)" 데이터/실적리포트/원본/실적리포트_원본.html` 와 (영상이 있으면) `mv "$(ls -t ~/Downloads/실적리포트_brief*.mp4 | head -1)" 데이터/실적리포트/원본/brief.mp4` 로 옮기고, 남은 `~/Downloads/실적리포트_*` 는 지운다(모두 이 작업이 받은 파일).
4. 영상이 있으면 `데이터/실적리포트/원본/brief.mp4` 를 asset 으로 올려 id 를 얻는다.
5. `python3 scripts/report_bundle.py 데이터/실적리포트/원본/실적리포트_원본.html <영상 asset id>` 로 `데이터/실적리포트/리포트번들.json` 을 만든다("그래프 데이터를 못 찾았습니다"가 나오면 리포트 모양이 바뀐 것: 보고하고 멈춘다). 제목 날짜가 A2 의 리포트 날짜와 다르면 보고하고 멈춘다.
6. `리포트번들.json` 을 asset 으로 올리고 `datasets/rep_bundle` 을 A-6 방식으로 갱신한다(format "json" 그대로, description 끝 날짜). 옛 번들·영상 asset 은 지우지 않는다.
7. 확인: 대시보드 `data/users/<db_whoami 의 id>/check` 가 failed 면 보고한다.

## A4. 상품별 하루 매출과 작업 성과 (10시 실행에서만, A2 뒤. 2026-12-01 부사장님 피드백, 설계: `기록/회의/2026-12-01_피드백_반영_설계.md`)
읽기만 한다. 실적센터의 통합실적 엑셀을 브라우저 안에서 읽을 뿐 내려받아 저장하지 않는다.
1. A 의 실적센터 탭(https://drc-siljeok.vercel.app/ 아무 화면)에서 `scripts/product_daily_extract.js` 내용을 Read 로 읽어 그대로 javascript_tool 로 실행한다. 돌아온 JSON 에 `오류` 가 있으면 보고에 적고 A4 를 끝낸다(엑셀 모양이 바뀐 것).
2. JSON 의 `csv` 를 그대로 `데이터/상품_일별.csv` 에 덮어쓴다(엑셀에 지난 날짜가 모두 있어 덧붙이지 않는다). `마지막날` 이 A 의 기준일과 다르면 보고에 적는다.
3. db_list(collection `data/team/actions`, limit 1000, nextCursor 가 있으면 끝까지)로 작업 등록부를 받아 `데이터/작업등록/작업등록.json` 에 `[{"id": …, "data": {…}}, …]` JSON 배열로 덮어쓴다(저장소에 백업으로도 남는다). 옛 형식 폴더 `데이터/작업등록/data/` 는 지운다.
4. `python3 scripts/action_effects.py 데이터/작업등록` → `데이터/작업성과.csv`. 이 파일을 asset 으로 올리고 `datasets/effects` 를 A-6 방식으로 갱신한다(source.url, updated).
5. `python3 scripts/action_effects.py --moves 데이터/작업등록` 출력을 E(매일 진단)에 넘긴다.

## A5. 상품군별 광고 손익 (10시 실행에서만, A4 뒤. 2026-12-01 주간 리뷰용, 같은 날 마케터 요청으로 대시보드 '매출·광고' 4번에도 올리며 매일로)
읽기만 한다. 실적센터 '마케팅 상세'의 하위 탭(상품·공헌이익)은 화면에 모두 들어 있어 아무것도 누르지 않는다.
1. A 의 실적센터 탭에서 https://drc-siljeok.vercel.app/#/mkt 를 열고 `scripts/product_profit_extract.js` 내용을 Read 로 읽어 그대로 javascript_tool 로 실행한다.
2. `오류` 가 비어 있지 않으면 보고에 적는다. `광고손익`·`공헌이익`·`스토어전환` 을 각각 `데이터/상품군_광고손익.csv`·`데이터/상품군_공헌이익.csv`·`데이터/상품군_스토어전환.csv` 에 덮어쓴다. `기준일` 이 A 의 기준일과 다르면 보고에 적는다.
3. 세 파일을 asset 으로 하나씩 올리고 `datasets/prod_ads`(광고손익)·`datasets/prod_contrib`(공헌이익)·`datasets/prod_funnel`(스토어전환)을 A-6 방식으로 갱신한다(source.url, updated, description 의 '기준일 …'). 그다음 실적센터 탭을 닫는다.

## B. 유튜브 조회수 (2026-12-22 대표 지시로 복구. 실행 시각과 상관없이, `데이터/youtube_기록.csv` 에 오늘 날짜가 이미 있으면 건너뜀)
1. `py -3 scripts/collect_youtube.py` (공개 RSS, 키 없음). 503 등으로 실패하면 한 번만 다시 하고, 그래도 안 되면 보고에 적고 넘어간다.
2. 결과 `데이터/youtube.csv`·`데이터/youtube_기록.csv` 는 D 단계 커밋에 넣는다(실적센터 탭이 깃허브에서 바로 읽음).

## C. 채널별 상세 통계 (실행 시각과 상관없이, Claude in Chrome. 대시보드 `data/team/channels` 에 오늘 날짜 문서가 이미 있는 채널은 건너뜀)
Claude in Chrome(mcp__claude-in-chrome__) 도구를 쓴다. 먼저 tabs_context_mcp(createIfEmpty: true)를 부르고 그 그룹의 탭 하나에서만 일한 뒤, 끝나면 그 탭을 닫는다. 크롬이 연결돼 있지 않으면 C를 건너뛰고 보고한다. 각 주소를 열고 3~5초 기다린 뒤 get_page_text 로 읽는다(숫자가 안 보이면 한 번 더 기다리거나 read_page). 로그인 화면이나 "권한이 없습니다"가 나오면 그 채널은 건너뛰고 "로그인 필요"로 보고한다. 읽기만 하고 아무 버튼도 누르지 않는다(기간 바꾸기 버튼도 누르지 않는다).

**인스타그램 계정 전환 (2026-11-27 마케터 허락):** 크롬 인스타에는 salib__official 과 salib_care(옛 salib__bside) 가 함께 로그인돼 있다. '인스타그램' 줄을 읽기 전에 왼쪽 '프로필' 링크 이름으로 지금 계정을 확인하고, 필요하면 '더 보기 → 계정 전환' 창에서 그 계정을 눌러 바꾼다(이 클릭만 예외로 허용). 창에 계정이 없거나 비밀번호를 물으면 전환하지 말고 "인스타 <계정> 로그인 필요"로 보고한다. 인스타를 다 읽은 뒤에는 처음에 켜져 있던 계정으로 되돌린다(마케터가 쓰던 계정을 바꿔 두지 않는다).
- '인스타그램' 줄(인사이트)은 salib__official 로 켜져 있을 때만 읽힌다. 다른 계정이면 official 로 전환해 읽는다.
- '인스타그램 bside' 줄은 공개 값만 모은다(2026-11-27 마케터 결정: bside 는 개인 계정 유지, 인사이트 수집 안 함). 공개 프로필이라 계정 전환 없이 읽는다.

| 채널(문서 id 끝) | 주소 | 읽을 값 |
|---|---|---|
| 인스타그램 (instagram) | https://www.instagram.com/accounts/insights/?timeframe=30 | 기간일수 30, 조회수(계정 인사이트 '조회수'), 도달('조회한 사람'), 반응, 프로필방문('프로필 방문'), 팔로워('총 팔로워'). 메모: 팔로워가 아닌 사람 비중, 콘텐츠 유형 비중, 외부 링크 누름 |
| 스레드 (threads) | https://www.threads.com/insights | 기간일수 30, 조회수, 도달('조회한 사람'), 반응. 메모: 순 팔로워 증감. 팔로워 수는 https://www.threads.com/@salib__official 의 "팔로워 N명" |
| 틱톡 (tiktok) | https://www.tiktok.com/tiktokstudio/analytics | 기간일수 7, 조회수('동영상 조회 수'), 반응('좋아요'), 프로필방문('프로필 조회 수'), 댓글. 메모: 트래픽 소스 상위, 검색 쿼리 상위 3개 |
| 유튜브 (youtube) | https://studio.youtube.com/channel/UCpGgCiEk6ari9FepSPKOw5Q/analytics/tab-overview/period-default (2026-12-22 복구) | 기간일수 28, 조회수, 도달('월간 시청자'), 팔로워('총 구독자 수'). 메모: 시청 시간, 구독자 증감, 유입 경로 상위 2개. **권한 없음 화면이면** https://www.youtube.com/@salib1947 공개 화면의 구독자 수만 팔로워로 쓰고(예 1.13천→1130) 나머지 null, 메모에 "스튜디오 로그인 필요(샐리브 채널 권한 계정)" |
| X (x) | https://x.com/SALIB_X | 팔로워('N 팔로워'). 나머지는 null |
| 인스타그램 bside (instagram_bside) | https://www.instagram.com/salib__care/ (2026-11-30 salib__bside에서 이름 변경. 밑줄 두 개, 2026-12-01 확인. 채널 이름·키는 bside 그대로 둬 기록을 잇는다) | 팔로워('팔로워 N'). 메모: 게시물 수, 가장 최근 게시물 좋아요 수(게시물을 열어 '좋아요 N개'만 읽고 닫는다). 나머지는 null. 채널 이름은 "인스타그램(bside)" |

읽은 값은 db_write(ops 여러 개)로 대시보드 `data/team/channels` 에 쓴다. 문서 id 는 `<오늘 YYYY-MM-DD>_<id 끝>`, 내용은
`{"날짜": 오늘, "채널": "인스타그램"|"인스타그램(bside)"|"스레드"|"유튜브"|"틱톡"|"X", "팔로워": 숫자|null, "기간일수": 숫자|null, "조회수": 숫자|null, "도달": 숫자|null, "반응": 숫자|null, "프로필방문": 숫자|null, "댓글": 숫자|null, "메모": "한 줄"}`.
숫자는 쉼표·단위를 빼고 숫자로(예: "1.2천" → 1200). 화면에서 못 찾은 값은 null 로 두고 지어내지 않는다. 같은 id 가 이미 있으면 읽고 ifVersion 을 붙여 update 한다. 네이버 블로그는 열지 않는다(Claude 접속이 막혀 있다).

## C2. 네이버 블로그 (블로그 팩토리 로그인으로 통계 엑셀 받기. 2026-12-07 대표 지시)
블로그 사이트를 크롬으로 열지 않는다. 블로그 팩토리가 글 올릴 때 쓰는 salib_official 로그인 브라우저로 '지표 다운로드' 엑셀 5개(조회수·순방문자수·평균 사용 시간 일간 90일, 유입분석·조회수 순위 주간)를 받는다. 이 PC는 브랜드 블로그 글을 올리지 않고 통계만 받는다.
0. `cd "C:/Users/herb4/클로드 폴더/blog_factory" && PYTHONPATH=".deps;.;src" PYTHONIOENCODING=utf-8 py -3 autopilot_cli.py stats` (BLOG_FACTORY_HOME 을 넣지 않는다 — 넣으면 블로그2 통계가 받아진다). 결과는 `C:/Users/herb4/BlogFactory/stats/*.xlsx`. 첫 줄이 "[실패] 네이버 로그인 필요"면 보고 맨 위에 "브랜드 블로그 로그인 필요: 바탕화면\클로드작업\07_프로그램\블로그팩토리_데이터\브랜드블로그_통계용_네이버로그인.bat 실행"이라고 적고 아래 1번은 다운로드 폴더 엑셀만으로 한다.
0-1. 대시보드 `data/team/blog_uploads` 에 '상태'가 "대기"인 문서가 있으면 read_asset(assetId) 으로 받은 JSON 의 `b64` 를 풀어 `데이터/블로그/올린파일/<파일명>` 으로 저장한다. 읽힌 문서는 상태를 "반영됨", 못 읽은 문서는 "읽지 못함"으로 update(ifVersion) 한다.
1. `python3 scripts/import_naver_blog.py C:/Users/herb4/BlogFactory/stats/*.xlsx ~/Downloads/*.xlsx 데이터/블로그/올린파일/*.xlsx` 를 실행한다. 다 읽은 `데이터/블로그/올린파일/` 은 비운다. 출력에서 "→ 지표이름"으로 읽힌 파일과 못 읽힌 파일을 구분한다. "새 날짜 0개"이고 새 표 파일도 없으면 2~3번은 건너뛴다. 마지막 날짜가 3일 넘게 지났으면 보고에 "블로그 통계가 멈춤(로그인 확인)"이라고 적는다.
1-1. `데이터/블로그/` 의 표 CSV 가 이번에 새로 쓰였으면 asset 으로 올리고 대시보드 데이터셋의 `source.url`·`updated`·description 의 기간을 A-6 방식으로 갱신한다: `유입분석_주간.csv` → `datasets/blog_inflow`, `조회수 순위_주간.csv` → `datasets/blog_rank`. 그 밖의 새 표 파일이 생기면 화면은 고치지 않고 보고에 "새 블로그 표 <이름> 이 들어왔으니 화면에 넣을지 물어보세요"라고 적는다.
(매 실행마다 자동으로 받으므로 마케터가 엑셀을 올릴 필요는 없다. 대시보드 올리기 칸은 자동 받기가 막혔을 때의 예비용.)
2. 새 날짜가 있으면 `데이터/블로그_일간.csv` 를 asset 으로 올리고 `datasets/blog` 를 A-6과 같은 방식으로 갱신한다(description 의 기간을 파일의 첫 날짜 ~ 마지막 날짜로).
2-1. **정보형 블로그 kdh6173121 (2026-12-09 대표 지시: 블로그도 매일 자동, 사람이 넣지 않음).** 블로그 팩토리 블로그2 로그인으로 받는다:
   `cd "C:/Users/herb4/클로드 폴더/blog_factory" && BLOG_FACTORY_HOME="C:\Users\herb4\BlogFactory_info" PYTHONPATH=".deps;.;src" PYTHONIOENCODING=utf-8 py -3 autopilot_cli.py stats` → `C:/Users/herb4/BlogFactory_info/stats/*.xlsx`.
   그다음 저장소에서 `py -3 scripts/import_naver_blog.py --into 블로그2 C:/Users/herb4/BlogFactory_info/stats/*.xlsx` → `데이터/블로그2_일간.csv`, `데이터/블로그2/*.csv`. 이 파일들은 D 단계 커밋에 넣는다(실적센터 탭이 깃허브에서 바로 읽음). 새로 쓰였으면 대시보드에도 1-1·2번과 같은 방식으로 asset 을 올리고 데이터셋을 갱신한다: `블로그2_일간.csv` → `datasets/blog2`, `블로그2/유입분석_주간.csv` → `datasets/blog2_inflow`, `블로그2/조회수 순위_주간.csv` → `datasets/blog2_rank`. `실적센터탭/계정목록.csv` 가 바뀌었으면 `datasets/accounts` 도 같은 방식으로. "[실패] 네이버 로그인 필요"면 보고 맨 위에 "정보형 블로그 로그인 필요: BlogFactory_info\블로그2_네이버_직접로그인.bat 실행"이라고 적는다. 블로그2 글 예약 발행 시각(08:20·16:20)과 겹치면 같은 브라우저 프로필을 쓰므로 실패할 수 있다 — 한 번만 다시 해 보고 안 되면 보고에 적고 넘어간다.
   (실적센터 탭은 두 블로그 모두 이 통계 CSV로 7일 합을 직접 계산하므로 `data/team/channels` 에 블로그2 줄은 쓰지 않는다.)
3. `데이터/블로그_일간.csv` 의 '조회수_일간' 마지막 7일 합을 구해 `data/team/channels` 에 문서 id `<마지막 날짜>_blog` 로 쓴다: `{"날짜": 마지막 날짜, "채널": "네이버 블로그", "팔로워": null, "기간일수": 7, "조회수": 7일 합, "도달": null, "반응": null, "프로필방문": null, "댓글": null, "메모": "최근 7일 N회(이전 7일 M회)"}`. 이미 있으면 읽고 ifVersion 으로 update.

## K. 게시물 성과 (10시 실행에서만, C2 뒤. 2026-12-01 부사장님 피드백)
**K-1. 인스타·스레드 게시물 인사이트 (Claude in Chrome, C 와 같은 탭·계정 전환 규칙. 오늘 날짜 줄이 `데이터/SNS_게시물기록.csv` 에 이미 있으면 건너뜀).** 읽기만 한다. 인사이트는 누적값이라 매일 한 번 읽어 쌓고, D+1·D+7 은 스크립트가 고른다(2026-12-01 확인: 버튼 없이 주소만으로 읽힘).
- 인스타는 salib__official 로 켜져 있어야 한다(C 의 전환 규칙대로 바꾸고, 끝나면 처음 계정으로 되돌린다). care 카드는 official 공동 작업 게시물이라 official 로 읽힌다.
- 게시물 목록: https://www.instagram.com/salib__official/ 와 https://www.instagram.com/salib__care/ 의 `main a[href*="/p/"], main a[href*="/reel/"]` 주소에서 끝 코드를 뽑는다(official 맨 앞 고정 게시물 3개는 오래된 것이라 날짜로 거른다). 각 코드의 https://www.instagram.com/p/<코드>/ 에서 `time` 의 datetime(UTC, +9시간 해서 한국 날짜)과 캡션 첫 줄(og:description 의 따옴표 안)을 읽는다. 게시일이 오늘부터 9일 넘게 지난 것은 건너뛴다(고정 게시물 뒤 최근 것부터 보다가 9일 넘으면 그 계정은 멈춤).
- 게시물 인사이트: 코드를 미디어 id 로 바꿔(javascript_tool: `A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; n=0n; for(c of 코드) n=n*64n+BigInt(A.indexOf(c)); n.toString()`) https://www.instagram.com/insights/media/<id>/ 를 열고 get_page_text 로 조회수, 팔로워가 아닌 사람 %(조회수 바로 아래 것), 조회한 사람, 좋아요, 저장, 공유, 팔로우를 읽는다. 숫자가 안 나오면 그 게시물은 건너뛴다.
- 스레드: https://www.threads.com/@salib__official 의 `a[href*="/post/"]` 코드와 `time` datetime 으로 9일 안 게시물을 고르고, https://www.threads.com/insights/post/<코드> 에서 조회수, 조회한 사람, 팔로우를 읽는다(좋아요·저장·공유·비팔로워 비율은 없음 → 빈칸). 제목은 본문 첫 줄.
- 게시물마다 `데이터/SNS_게시물기록.csv` 끝에 한 줄을 붙인다: `수집일,채널,코드,게시일,제목,조회,도달,비팔로워비율,좋아요,저장,공유,팔로우` (채널은 `인스타(official)`·`인스타(care)`·`스레드`, 숫자는 쉼표·%·단위 없이, 못 읽은 값은 빈칸, 제목은 큰따옴표로 감싼다). 지어내지 않는다. 로그인 화면이면 건너뛰고 "인스타/스레드 로그인 필요"로 보고.

**K-2.** `python3 scripts/post_performance.py` → `기록/게시물성과.csv`(블로그 RSS·K-1 기록으로 게시물별 D+1·D+7 조회, 인스타·스레드는 도달·비팔로워 비율·저장·공유·팔로우도), 발행된 블로그 글·카드뉴스는 `기록/콘텐츠기록.csv` 에 상태 '발행'과 링크가 채워진다. 실패하면 오류 한 줄을 보고에 적고 넘어간다.

**K-3.** `기록/게시물성과.csv` 를 asset 으로 올리고 `datasets/posts` 를 A-6 방식으로 갱신한다(source.url, updated). 대시보드 '작업 성과' 탭 3번 '게시물 성과'가 이 파일을 읽는다. (2026-12-01)

## R. 리뷰 (10시 실행에서만, K 뒤. 2026-12-21 마케터 지시: 샐리브 전체 상품, 판매자센터는 읽기 전용)
스마트스토어는 Claude in Chrome 이 막혀 있어 Aside 로 읽는다. 스크립트가 채널마다 `aside exec` 를 불러 읽기만 시킨다(답글·전시 변경·다운로드·로그인 입력 금지는 스크립트 지시문에 들어 있다). 이 단계에서는 크롬을 쓰지 않는다.
1. (2026-12-21~) 새벽 5시 체험단 수집(`체험단설문/새벽절차.md`)이 오늘 돌았고 `데이터/리뷰_상태.csv`의 수집시각이 오늘·상태가 '정상'인 채널이 있으면 수집을 건너뛰고 그 파일을 쓴다. 아니면 `PYTHONIOENCODING=utf-8 py -3 -I scripts/collect_reviews.py` (세 채널, 15~30분). 출력의 채널별 상태를 보고에 그대로 적는다. '로그인 필요'면 보고 맨 위에 "<채널> 로그인 필요: Aside 브라우저에서 직접 로그인"이라고 적는다. Aside 원문은 `_workspace/로그/리뷰_<채널>_원본.txt`.
2. `데이터/리뷰.csv` → `datasets/reviews`, `데이터/리뷰_상태.csv` → `datasets/review_status` 를 asset 으로 올리고 A-6 방식으로 갱신한다(source.url, updated). 답글은 달지 않는다 — 대시보드 '리뷰' 탭에서 사람이 보고 판매자센터에서 직접 단다. 답글 문구 기준은 `기반/리뷰가이드.md`.
3. E(매일 진단)에 넘길 것: 최근 30일 3점 이하 리뷰와 같은 불만(사이즈·밴드·냄새·샘 등)이 한 주에 2번 넘게 나온 것.

## F. 카드뉴스 — 하지 않는다 (2026-12-07 대표 결정: "인스타그램 카드뉴스는 일단 하지마", 자동 업로드는 대표가 따로 정리)

## E. 매일 진단 (10시 실행에서만, A~C2가 끝난 뒤)
`.claude/skills/daily-diagnosis/SKILL.md` 절차대로 `매일/<오늘>/진단.md` 와 대시보드 `data/team/diagnosis/<오늘>` 을 만든다. 오늘 문서가 이미 있으면 데이터가 바뀐 경우에만 다시 쓴다(ifVersion).

## J. 주간 성과 리뷰 (월요일 10시 실행에서만, E 뒤 G 앞. 2026-12-01 부사장님 피드백)
`.claude/skills/weekly-review/SKILL.md` 절차대로 `매일/<오늘>/주간리뷰.md`, 대시보드 `data/team/proposals`, `데이터/경쟁사_기록.csv` 를 만든다. 경쟁사 화면도 읽기만 한다. 보고에 weekly-review 의 한 줄을 더한다.

## G. 현황판 — P 로 바뀜 (2026-12-08 대표 지시)
옛 Claude Docs 현황판은 더 쓰지 않는다. 현황은 P(파이프라인 대시보드)의 P-2 가 매 실행 끝에 쓴다.

## D. 마무리
- 대시보드 `data/users/<db_whoami 의 id>/check` 를 읽어 passed/failed 를 확인한다.
- P-2 를 한다(파이프라인 대시보드 단계·실행 기록).
- 보고 4줄(10시 실행은 5줄): 실적센터 반영 여부와 기준일 / 작업 성과(새로 판정이 나온 작업 수, 등록 안 된 큰 변화 수) / 어제 온라인 매출과 이번 달 누계(변화율) / 채널별 팔로워·하루 평균 조회수와 지난 기록 대비 증감, 못 가져온 채널(로그인 필요 등) / (10시) 리뷰: 채널별 최근 30일 수·답글 없음·3점 이하, 수집 실패 채널.
- 그 밖의 문서·파일은 고치지 않는다(G의 현황판 위쪽 네 칸, A4의 상품_일별·작업성과·작업등록 파일, A5의 상품군_* 파일, K의 게시물성과·콘텐츠기록(상태·링크), R의 리뷰·리뷰_상태 파일, J의 주간리뷰·경쟁사_기록·학습노트 한두 줄은 예외).
- 실적센터 탭 자료 맞추기(2026-12-09 대표 지시: 대시보드 일부를 실적센터 탭으로 옮김. 설명 `실적센터탭/사무실PC_적용방법.md`): `실적센터탭/store/전환됨.txt` 가 **없을 때만** 한다. db_list(limit 1000, nextCursor 끝까지)로 `data/team/channels`·`actions`·`competitors`·`projects`·`proposals` 를 읽어 각각 `실적센터탭/store/<이름>.json` 에 `{"<문서 id>": <data>, …}` 꼴로 덮어쓴다(UTF-8, 한글 그대로). 파일이 **있으면** 하지 않는다 — 그때부터는 실적센터 탭이 원본이므로 `전환_체크리스트.md` 대로 바뀐 절차를 따른다.
- 커밋 전에 기억 사본을 맞춘다(2026-12-01. 지시문은 2026-12-03부터 이 파일이 원본이라 따로 맞출 것 없음): `cp ~/.claude/projects/C--Users-herb4-salib-marketing/memory/*.md 이전/기억/`
- 마지막으로 바뀐 파일을 커밋하고 올린다: `git add -A && git commit -m "아침 갱신 <오늘> <8시|10시>" && git push origin main` (바뀐 것이 없으면 건너뜀). 푸시가 거절되면 `git pull --rebase origin main` 후 한 번만 다시 푸시하고, 그래도 안 되면 보고한다.