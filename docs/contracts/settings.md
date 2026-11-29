# 설정(Settings) 데이터 계약

코드 기준: `src/shared/settings/schema.ts`(키·기본값·검사), `src/main/core/settings/settingsRepository.ts`(저장), `src/main/ipc/settings.ts`(IPC). 키를 더하거나 값의 모양을 바꾸면 이 문서와 `tests/shared/settingsSchema.test.ts` 를 함께 고친다(설정 계약 추가는 사용자 승인이 필요하다).

## 저장과 규칙

- 저장소: 001 마이그레이션의 `app_meta(key, value)` 를 쓰고, 키 앞에 `settings.` 접두사를 붙여 다른 용도와 섞이지 않게 한다. 값은 JSON 문자열이다. 새 테이블은 없다.
- **모르는 키는 받지 않는다**(읽기·쓰기 모두 `invalid_input`/`key`).
- **저장 요청의 틀린 값**: `parseSetting` 이 null 이면 IPC 는 `invalid_input`/`value` 를 돌려주고 아무것도 저장하지 않는다(저장소를 직접 부르면 `SettingsValidationError`).
- **읽을 때 저장돼 있던 값이 깨졌거나 없으면**: `readSetting` 이 아래 표의 "읽을 때"처럼 기본값(또는 고칠 수 있는 만큼 고친 값)으로 바꿔 돌려준다. 저장된 글자가 JSON 으로 읽히지 않아도 같다. 깨진 값 때문에 앱이 멈추지 않는다.
- 화면은 `useSetting`(`src/renderer/settings/useSetting.ts`)으로 읽고 저장한다. 저장이 실패하면 [다시 시도]를 보인다(UI_STANDARD 3.3-8). 설정을 아예 못 읽으면(DB 없음 등) `defaultSetting` 값으로 계속 동작한다.

## 키

| 키 | 값 | 기본값 | 저장 요청의 틀린 값 | 읽을 때 깨졌거나 없으면 |
|---|---|---|---|---|
| `home.layout` | `{ version: 1, order: 카드 4개의 순서, col, row }` — 카드 id 는 `todo` `calendar` `memo` `shortcuts` 한 번씩, `col`·`row` 는 카드 사이 경계 비율 | `order: [todo, calendar, memo, shortcuts]`, `col`·`row` = 기본 비율(50) | 모양이 틀리면 거부(`version` ≠ 1, 카드 4개가 한 번씩이 아님, 비율이 숫자가 아님). 비율은 25~75 로 맞춰 저장 | 기본 배치 |
| `home.calendarView` | `'month' \| 'week'` — 홈 달력 카드의 보기 | `'month'` | `'month'`·`'week'` 가 아니면 거부 | `'month'` |
| `nav.collapsed` | boolean — 왼쪽 메뉴를 접었는지 | `false`(펼침) — 저장된 적이 없을 때도, 설정을 못 읽을 때의 대체값도 같다 | boolean 이 아니면 거부 | `false` |
| `pie.slots` | 원형 메뉴 8칸이 실행할 액션 id 8개(12시부터 시계 방향) | `command` `task:quickAdd` `calendar:local` `nav:tasks` `memo:quickAdd` `nav:routines` `arm:obsidian` `arms` | 8개가 아니거나 모르는 액션이 있으면 거부 | 8개가 아니거나 모르는 값이 있으면 전체 기본값. 다만 v0.1 에서 없어진 액션(`arm:mail`, `wiki`)은 그 칸만 기본값의 같은 자리 값 |
| `command.models` | 지시하기에서 고를 모델 목록(키는 여기에 없다) | 코드의 `DEFAULT_MODELS`(Claude 3종) | 비었거나 많거나 id 가 겹치거나 항목 모양이 틀리면 거부 | 기본 목록 |
| `command.model` | 고른 모델 id(60자 이하, 빈 문자열이면 목록의 첫 모델) | `''` | 문자열이 아니거나 60자 초과면 거부 | `''` |
| `arms.connected` | 연결돼 있는 Arm id 목록(앱을 켜면 다시 연결을 시도) | `[]` | 배열이 아니거나 50개 초과, id 가 소문자·숫자·하이픈이 아니면 거부(중복은 합침) | `[]` |
| `arms.autoAccept` | 들어온 후보를 확인 없이 수신함에 넣을 Arm id 목록 | `[]` | `arms.connected` 와 같음 | `[]` |
| `mcp.servers` | 추가한 MCP 서버(환경 변수는 이름만) | `[]` | 배열이 아니거나 50개 초과, 항목 모양이 틀리거나 id 가 겹치면 거부 | 읽을 수 있는 항목만 남김 |
| `mcp.approvals` | 실행을 허용한 stdio 명령의 지문(그 명령 그대로에만 유효) | `[]` | 100개 초과, 항목 모양(`id`, 64자리 16진 `hash`)이 틀리면 거부 | `[]` |
| `obsidian.config` | `{ vaultPath, mode, file, dailyNote, autoAcceptInitialized }` | `vaultPath: ''`, `mode: 'export'`, `file: 'Octopus/할 일.md'`, `dailyNote: false`, `autoAcceptInitialized: false` | 경로·모드·파일 이름·boolean 모양이 틀리면 거부 | 깨진 칸만 기본값으로 |
| `onboarding.done` | boolean — 첫 실행 안내를 끝내거나 건너뛰었는지 | `false` | boolean 이 아니면 거부 | `false` |

`nav.collapsed` 의 기본값은 `defaultSetting`(설정을 못 읽을 때의 대체값)과 `readSetting`(값이 없을 때)이 모두 `false` 다(8단계 S5에서 맞춤. 전에는 앞의 것이 `true` 였다). 좁은 창에서는 저장된 값과 상관없이 메뉴가 접힌 모양으로 보인다.

## 이 문서의 추가 이력

- 2026-11-29(8단계 S5): `nav.collapsed` 의 `defaultSetting` 을 `false` 로 맞춤(키·값 모양은 그대로).
- 2026-11-29: `home.calendarView` 추가(7단계 H2, 사용자 승인: 홈 달력 월/주 보기를 기억한다). 이 문서를 처음 만들며 그때의 키 전부를 적었다.
