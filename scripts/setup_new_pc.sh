#!/usr/bin/env bash
# 새 PC 준비: 저장소를 받은 폴더에서 `bash scripts/setup_new_pc.sh` 한 번.
# 맥은 터미널, 윈도우는 Git Bash 에서 실행한다. 표준 도구(git, curl, python)만 쓴다.
# 하는 일: 도구 확인 → git 에 없는 글꼴 받기 → .env 틀 만들기 → 스크립트 자가 점검.
set -u
cd "$(dirname "$0")/.."
ok=1
say() { printf '%s\n' "$*"; }

say "== 1. 도구 확인"
for t in git curl; do command -v $t >/dev/null || { say "  없음: $t (설치 필요)"; ok=0; }; done
PY=""  # 윈도우의 python3 는 Microsoft Store 바로가기일 수 있어 실제로 돌아가는 것을 고른다
for c in python3 python py; do command -v $c >/dev/null && $c -c 'import sys; assert sys.version_info >= (3, 9)' 2>/dev/null && { PY=$(command -v $c); break; }; done
if [ -z "$PY" ]; then
  say "  없음: 파이썬 3.9 이상 (python.org 에서 설치, 윈도우는 'Add to PATH' 체크)"; ok=0
else say "  파이썬: $PY"; fi
command -v node >/dev/null && say "  node: $(node -v)" || say "  node 없음(쇼츠 제작에만 필요): nodejs.org 에서 LTS 설치"
command -v gh >/dev/null && say "  gh: $(gh auth status 2>&1 | grep -m1 -o 'account [^ ]*' || echo '로그인 안 됨 → gh auth login')" \
  || say "  gh 없음(선택): cli.github.com — 없어도 git 으로 pull/push 가능"

say "== 2. 글꼴 받기 (무료 글꼴, git 에 안 올라가 있음)"
PRE=https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/woff2
GF=https://github.com/google/fonts/raw/main/ofl
get() { # get <폴더> <파일> <주소>
  mkdir -p "$1"
  if [ -s "$1/$2" ]; then say "  있음: $1/$2"; return; fi
  if curl -fsSL "$3" -o "$1/$2"; then say "  받음: $1/$2"; else say "  실패: $1/$2 ($3)"; rm -f "$1/$2"; ok=0; fi
}
for d in 데이터/카드뉴스/글꼴 데이터/실적리포트/글꼴; do
  for w in Regular Bold ExtraBold; do get "$d" "Pretendard-$w.woff2" "$PRE/Pretendard-$w.woff2"; done
done
get 데이터/카드뉴스/글꼴 NanumPenScript-Regular.ttf "$GF/nanumpenscript/NanumPenScript-Regular.ttf"
for w in Regular Bold ExtraBold; do get 데이터/카드뉴스/글꼴 "NanumMyeongjo-$w.ttf" "$GF/nanummyeongjo/NanumMyeongjo-$w.ttf"; done

if command -v npm >/dev/null && [ -f scripts/shorts/package-lock.json ] && [ ! -d scripts/shorts/node_modules ]; then
  (cd scripts/shorts && npm ci --silent) && say "  쇼츠 제작 도구 설치: 끝" || say "  쇼츠 제작 도구 설치 실패: cd scripts/shorts && npm ci"
fi

say "== 3. 비밀값 파일(.env)"
if [ -f .env ]; then say "  .env 있음"
else cp 이전/env.example .env && say "  .env 틀을 만들었습니다. 예전 PC의 .env 값을 직접 옮겨 적으세요(채팅·저장소에 올리지 않기)."; fi

say "== 4. 자가 점검"
if [ -n "$PY" ]; then
  "$PY" scripts/chrome_path.py >/dev/null 2>&1 && say "  크롬: $("$PY" scripts/chrome_path.py)" || { say "  크롬을 못 찾음: 크롬 설치 또는 환경 변수 CHROME"; ok=0; }
  "$PY" scripts/card_render.py --selftest >/dev/null 2>&1 && say "  카드뉴스 그리기: 통과" || { say "  카드뉴스 그리기 점검 실패: $PY scripts/card_render.py --selftest"; ok=0; }
  for t in action_effects post_performance; do  # 12/1 부사장님 피드백 반영분
    "$PY" scripts/$t.py --test >/dev/null 2>&1 && say "  $t: 통과" || { say "  $t 점검 실패: $PY scripts/$t.py --test"; ok=0; }
  done
fi
git remote get-url origin >/dev/null 2>&1 && git fetch -q origin && say "  저장소 연결: $(git remote get-url origin)" || { say "  저장소 fetch 실패(gh auth login 또는 git 로그인)"; ok=0; }

say ""
[ $ok = 1 ] && say "준비 끝. 다음: 이전_매뉴얼.md 의 '4. 자동화 다시 만들기'." || say "위의 '없음/실패' 줄을 해결한 뒤 다시 실행하세요."
