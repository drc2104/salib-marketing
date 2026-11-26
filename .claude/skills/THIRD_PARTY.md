# 외부 스킬 복사본 (새벽 클라우드 작업에서도 쓰려고 저장소에 둔다)

맥에 설치한 플러그인은 클라우드 예약 작업으로 넘어가지 않아서, 필요한 스킬만 복사했다. 모두 MIT 라이선스이고 각 폴더에 LICENSE를 함께 두었다.

| 폴더 | 원본 | 버전 |
|---|---|---|
| copywriting, social, content-strategy | github.com/coreyhaines31/marketingskills (marketing-skills) | 2.14.28 |
| humanize-korean (+ scripts/, .claude/agents/humanize-*.md) | github.com/epoko77-ai/im-not-ai (humanize-korean) | 2.4.8 |
| ui-ux-pro-max | github.com/nextlevelbuilder/ui-ux-pro-max-skill | 2.15.0 |

- 바꾼 곳: ui-ux-pro-max/SKILL.md의 스크립트 경로를 `${CLAUDE_SKILL_DIR}`로(플러그인 경로 변수가 저장소 복사본에는 없어서). 그 밖에는 원본 그대로.
- 업데이트: 맥의 플러그인을 업데이트한 뒤 Claude에게 "외부 스킬 복사본 갱신해줘"라고 하면 같은 방식으로 다시 복사한다. 자동으로 따라가지 않는다.
