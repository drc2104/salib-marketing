# 실적센터에 「샐리브 마케팅」 탭 붙이기 (사무실 PC)

claude.ai 마케팅 대시보드에서 **오늘·매출·광고·실적 리포트를 뺀 나머지**(채널·블로그·유튜브·작업 성과·올리기·입력)를 실적센터(drc-siljeok.vercel.app) 탭으로 옮긴 것이다.

## 이 폴더에 든 것
| 파일 | 하는 일 |
|---|---|
| `index.html` | 탭 화면 한 장. 실적센터의 `/salib/` 주소로 올린다 |
| `api/salib.js` | Vercel 함수. 자료를 깃허브 `drc2104/salib-marketing` 에서 바로 읽고, 입력은 `실적센터탭/store/*.json` 에 커밋한다 |
| `api/salib-files.json` | 읽어도 되는 파일 목록(이 밖의 파일은 거절) |
| `store/*.json` | 작업 등록·경쟁사·과제·제안·채널 입력 자료 |
| `미리보기.py` | 내 PC에서 미리 보기: `py -3 실적센터탭/미리보기.py` → http://localhost:8765/salib/ |

자료는 깃허브에서 실시간으로 읽으므로 **실적센터는 한 번만 배포**하면 된다. 이후 자료가 바뀌어도 다시 배포할 필요 없다.

## 대표가 먼저 할 일 (5분)
1. 깃허브 drc2104 로 로그인 → Settings → Developer settings → Fine-grained tokens → Generate new token
   - Repository access: **Only select repositories → drc2104/salib-marketing**
   - Permissions: **Contents → Read and write** (나머지는 건드리지 않음)
   - 만료일: 1년
2. 만든 토큰을 Vercel(wonyul01-8527 계정) → 프로젝트 **drc-siljeok** → Settings → Environment Variables 에
   이름 `SALIB_GH_TOKEN`, 값 = 토큰, 환경 Production 으로 넣는다. **토큰을 채팅·파일에 붙이지 않는다.**

## 사무실 PC 클로드에게 그대로 붙여 넣을 지시
```
실적센터(C:\Users\User\클로드 폴더\daily_sales_report, sales_center/online.py, dist_online → vercel deploy --prod)에
「샐리브 마케팅」 탭을 붙여 줘. 재료는 깃허브 drc2104/salib-marketing 의 실적센터탭 폴더다
(설명: 실적센터탭/사무실PC_적용방법.md).

1. salib-marketing 저장소를 받는다(이미 있으면 git pull).
2. 배포할 때마다 dist_online 에 아래를 복사하도록 배포 과정에 넣는다
   (publish_site.py 가 보고 파일을 다시 넣는 방식과 똑같이. exe 가 dist_online 을 새로 만들기 때문):
   - 실적센터탭/index.html        → dist_online/salib/index.html
   - 실적센터탭/api/salib.js       → dist_online/api/salib.js
   - 실적센터탭/api/salib-files.json → dist_online/api/salib-files.json
3. 실적센터 왼쪽 메뉴 「마케팅 상세」 아래에 「샐리브 마케팅」 항목을 만든다.
   누르면 같은 사이트의 /salib/ 를 화면 오른쪽에 iframe 으로 띄운다(높이는 화면 가득). 새 창으로 열기 링크도 하나.
4. middleware.js 의 로그인 검사가 /salib/ 와 /api/salib 에도 걸리는지 확인한다(로그인 안 하면 막혀야 함).
5. Vercel 프로젝트 drc-siljeok 에 환경 변수 SALIB_GH_TOKEN 이 있는지 이름만 확인한다(없으면 멈추고 알려 줘).
6. 배포한 뒤 확인:
   - 로그아웃 상태로 /salib/ 와 /api/salib?f=youtube 를 열면 로그인 화면으로 가야 한다.
   - 로그인 후 「샐리브 마케팅」 탭에서 채널·블로그·유튜브·작업 성과·올리기·입력 다섯 탭이 숫자로 채워져야 한다.
   - 「올리기·입력 → 비교할 경쟁사」에 '시험' 을 추가 → 깃허브 store/competitors.json 에 커밋이 생기는지 확인 →
     상태를 '뺌' 으로 바꾸고, 그 줄은 깃허브에서 지운다(시험 흔적 정리).
7. 끝나면 바뀐 파일과 확인 결과를 짧게 보고.
```

## 주의
- 이 탭은 저장할 때마다 깃허브에 커밋한다. 다른 PC에서 `salib-marketing` 을 고칠 땐 먼저 `git pull`.
- 전환을 마치면 `전환_체크리스트.md` 대로 자동 작업이 claude.ai 대시보드 대신 이 파일들을 읽고 쓰게 바꾼다.
