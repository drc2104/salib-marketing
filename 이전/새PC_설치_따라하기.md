# 새 PC(윈도우) 설치 따라하기 — 처음 하는 사람용

이전 매뉴얼의 '2. 새 PC 설치'를 한 단계씩 풀어 쓴 것입니다(2026-12-03). 30분쯤 걸립니다.
막히면 그 화면을 캡처해서 Claude에게 "여기서 막혔어"라고 보여 주면 됩니다.

---

## 0. 먼저 알아 둘 말

- **터미널** = 글자로 명령을 입력하는 검은 창. 윈도우에서는 **Git Bash**라는 프로그램을 씁니다(아래 1단계에서 설치).
- **명령 붙여넣기**: 이 문서의 회색 상자 안 한 줄을 복사해서 Git Bash 창에 붙여 넣고 **엔터**를 누르면 됩니다.
  - Git Bash에서는 **Ctrl+V가 안 될 수 있습니다.** 창 안에서 **마우스 오른쪽 클릭 → Paste**, 또는 **Shift+Insert** 를 누르세요.
  - 한 번에 한 상자씩. 엔터를 누르고 글자가 멈춘 뒤(맨 아래에 `$` 표시가 다시 보이면) 다음 상자로 갑니다.
- 상자 맨 앞에 `$` 가 있으면 그건 빼고 복사합니다(이 문서에는 없습니다).

---

## 1. 프로그램 설치 (마우스로)

새 PC에 이미 블로그 팩토리용 **Claude 앱**과 **크롬**이 있으니 그 둘은 건너뜁니다. 아래 둘만 확인합니다.

### 1-1. Git for Windows (Git Bash가 같이 깔림)
먼저 이미 있는지 봅니다: 키보드 **윈도우 키** → `git bash` 입력 → 'Git Bash'가 보이면 **이미 있음**, 1-2로 넘어갑니다.
없으면:
1. 크롬에서 https://git-scm.com/download/win 접속
2. **"Click here to download"** (또는 64-bit Git for Windows Setup) 클릭 → 받은 파일 실행
3. 설치 창이 여러 번 나오는데 **전부 기본값 그대로 [Next]** → 마지막 **[Install]** → **[Finish]**

### 1-2. Python
1. 크롬에서 https://www.python.org/downloads/ 접속 → 노란 버튼 **"Download Python 3.x.x"** 클릭 → 받은 파일 실행
2. 첫 화면 **맨 아래 "Add python.exe to PATH" 칸을 꼭 체크** ← 이게 가장 중요합니다
3. **[Install Now]** → 끝나면 **[Close]**

> 쇼츠는 이번 1차 이전 범위가 아니라서 Node.js는 지금 설치하지 않아도 됩니다.

---

## 2. Git Bash 열고 확인

1. **윈도우 키** → `git bash` 입력 → 엔터. 검은 창이 뜹니다. (설치 직후라면 창을 새로 여세요)
2. 아래를 한 줄씩 붙여 넣고 엔터:

```bash
git --version
```
→ `git version 2.xx` 처럼 나오면 됩니다.

```bash
python --version
```
→ `Python 3.1x.x` 처럼 나오면 됩니다.
**Microsoft Store 창이 열리거나 "Python was not found"가 나오면**: 1-2에서 PATH 체크를 안 한 것입니다. Python 설치 파일을 다시 실행 → **Modify** 또는 제거 후 재설치하면서 'Add to PATH' 체크 → Git Bash를 닫았다 다시 열고 다시 확인.

---

## 3. 샐리브 폴더 받기

```bash
cd ~
```
(내 사용자 폴더 `C:\Users\<이름>` 으로 이동. 바탕화면은 원드라이브와 겹칠 수 있어 피합니다)

```bash
git clone https://github.com/drc2104/salib-marketing.git
```
- 저장소가 비공개라 **GitHub 로그인 창**이 뜹니다 → **"Sign in with your browser"** → 크롬에서 **drc2104 계정**(또는 drc2104가 초대한 계정)으로 로그인 → 'Authorize' → 창이 닫히면 받기가 계속됩니다.
- 끝에 `done.` 이 보이면 성공. 폴더 위치: `C:\Users\<이름>\salib-marketing`

```bash
cd ~/salib-marketing
```

---

## 4. 비밀값 파일(.env) 넣기

네이버 키가 들어 있는 파일입니다. 카드뉴스 재료(검색 추이)를 모을 때 필요합니다.

**예전 맥에서 값 꺼내기** (마케터가 직접, 채팅·카톡 단체방·저장소에는 올리지 않기):
1. 예전 맥 Finder → 바탕화면 → `salib-marketing` 폴더 열기
2. **Command + Shift + . (마침표)** 를 누르면 숨은 파일 `.env` 가 보입니다
3. `.env` 를 USB에 복사하거나, 텍스트 편집기로 열어 내용을 개인 메모(나만 보는 곳)에 옮겨 둡니다

**새 PC에 넣기:** Git Bash에서

```bash
notepad .env
```
- "새 파일을 만들까요?"가 나오면 **[예]** → 메모장이 열립니다
- 예전 `.env` 내용을 **통째로 붙여 넣고 저장(Ctrl+S)** → 메모장 닫기
- (USB로 옮겼다면 그 파일을 `C:\Users\<이름>\salib-marketing` 폴더에 복사해도 됩니다. 이름이 `.env.txt` 가 되지 않게 주의)

---

## 5. 준비 스크립트 실행

```bash
bash scripts/setup_new_pc.sh
```
1~2분 걸립니다. **마지막 줄이 `준비 끝.`** 이면 설치는 끝입니다.
- `없음: 파이썬 ...` → 2단계로 돌아가 Python 확인
- `크롬을 못 찾음` → 크롬이 기본 위치가 아닌 것. 이 메시지를 캡처해서 Claude에게 보여 주세요
- `node 없음` 줄은 무시해도 됩니다(쇼츠용)
- 그 밖의 `실패` 줄 → 캡처해서 Claude에게

---

## 6. 다음 (설치 끝난 뒤)

1. Claude 앱(새 계정)을 열고 **Code** 탭 → 폴더 고르기에서 `C:\Users\<이름>\salib-marketing` 선택
2. 이전 매뉴얼의 **3절(로그인)** 을 합니다: 크롬에 Claude in Chrome 확장, ChatGPT·인스타·스레드·틱톡·X 로그인, Claude 앱 내장 브라우저에서 실적센터 로그인
3. Code 탭 대화창에 이렇게 입력:
   > 이전/자동화_다시만들기.md 대로 자동화를 다시 만들어줘

---

### 더 쉬운 길 (터미널이 어려우면)
1단계(Git·Python 설치)만 마우스로 한 뒤, Claude 앱 Code 탭에서 아무 폴더(예: 내 사용자 폴더)를 열고 이렇게 말하면 Claude가 3·5단계를 대신 해 줍니다:
> github.com/drc2104/salib-marketing 저장소를 내 사용자 폴더에 받고, 그 폴더에서 bash scripts/setup_new_pc.sh 를 실행해서 결과를 알려줘. GitHub 로그인 창이 뜨면 내가 할게.

`.env`(4단계)는 비밀값이라 직접 넣어 주세요.

## CS 문의 (2026-12-30 추가)
- 대시보드 'CS 문의' 탭: 네이버 상품문의·1:1 문의·톡톡·리뷰 + AI 초안. 스킬 사본 `이전/스킬/salib-cs/SKILL.md` → 새 PC `%USERPROFILE%\.claude\skills\salib-cs\` 로 복사.
- 30분 자동 수집(`scripts/cs_run.ps1`, 작업 스케줄러 "샐리브-CS수집")은 **사무실 herb4 PC에서만** 돌린다(두 곳에서 돌리면 대시보드 올리기가 겹침). 다른 PC는 화면 수정·대화 작업만.
- 고객 문의 원문(`데이터/CS_대기.json`, `데이터/톡톡.json`)은 저장소에 올리지 않는다(.gitignore).
