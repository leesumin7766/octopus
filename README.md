# Octopus

Octopus 는 누구나 쓸 수 있는 데스크톱 업무 허브입니다. 가운데의 "머리"(할 일·메모·체크리스트·지시하기)는 혼자서도 완전하게 동작하고, 필요하면 "다리"(Arms)를 끼워 캘린더·옵시디언·MCP 서버 같은 바깥 도구를 붙입니다. 다리를 빼도 머리는 멀쩡합니다. 모든 데이터는 이 PC 의 로컬 DB 에만 저장되며 계정이 필요 없습니다.

## 지금 되는 것

화면 문구·규칙의 기준은 [`docs/UI_STANDARD.md`](docs/UI_STANDARD.md)입니다.

**할 일**
- 보기: 수신함 · 오늘 · 예정 · 나중에 · 완료(안에서 [완료 | 안 하기로 함] 거르기). 오늘 보기 맨 위에 "지난 할 일"이 있고 [오늘로]·[나중에]·날짜 지정으로 바로 정리합니다. 수신함에는 연결 도구(Arm)에서 들어온 할 일(후보)이 위에 따로 보이고, 추가하기 전에는 내 할 일이 아닙니다.
- 검색: 할 일 탭 위의 검색칸이 모든 보기를 한 번에 찾습니다.
- 빠른 입력(홈·할 일 탭·날짜 상세·원형 메뉴·첫 실행 안내가 같은 한 부품): "내일 오후 3시 보고서 #업무 !높음"처럼 쓰면 날짜(오늘·내일·모레·요일·"이번주 수"·"다음주 월"·"11/30"), 시각, `#프로젝트`, `!높음`, 반복을 알아듣고 저장 전에 "알아들은 것"을 보여 줍니다. 반복은 "매일·평일·매주 월 수·격주 월·N일/N주/N개월/N년마다·매월·매년"을 말로 쓸 수 있습니다. 문장에서 읽은 날짜가 이미 지난 날이면 칩 옆에 "지난 날짜"가 뜨지만 저장은 막지 않습니다. 날짜 상세에서는 그 날짜가, 홈 '오늘 할 일' 카드에서는 오늘이 기본이고(할 일 탭·첫 실행 안내·원형 메뉴는 날짜 없으면 수신함) 문장에 날짜가 있으면 문장이 이깁니다.
- 체크하면 바로 줄이 그어지고, 어느 화면에서나 같은 [되돌리기] 알림으로 되돌립니다. 편집 패널(오른쪽, 위 ✕·아래 고정 버튼 줄)에서 제목·설명·날짜·시각·반복·우선순위·마감·프로젝트·태그를 고치고, 닫으면 초점이 그 행으로 돌아옵니다. 쓰던 내용이 있으면 화면을 옮기기·닫기·업데이트 재시작 전에 먼저 묻습니다(떠나기 보호).
- 행마다 ⋯ 메뉴(편집·나중에로·안 하기·삭제 등)가 늘 보이고, 마우스를 올리거나 키보드 초점이 오면 행 동작이 보입니다.

**메모**: 메모 화면(여러 줄, Enter 줄바꿈·Ctrl/Cmd+Enter 저장), 고정, 검색, 홈 메모 카드의 한 줄 추가. [할 일로 만들기]는 첫 줄을 빠른 입력 규칙으로 읽어 만들고, 첫 줄에 날짜가 없으면 **오늘 할 일**이 됩니다. 알림이 "오늘 할 일로 만들었어요 [보기]"처럼 간 곳을 말합니다.

**체크리스트**: 요일마다 저절로 생기는 항목. 그날 할 일에 '체크리스트' 꼬리표가 붙어 나타나고, 최근 14일 기록과 항목 관리(⋯ 메뉴, 순서 바꾸기)가 있습니다.

**홈**: 오늘 할 일 · 달력 · 메모 · 바로가기 2×2 카드. 카드 동작 버튼([전체 보기], 바로가기의 [+ 추가]·[편집])은 카드 제목 줄 오른쪽에 있고, 경계를 끌어 크기를 조절하며, "화면 배치"에서 카드 자리를 바꿉니다(배치 모드에서는 이동 화살표만). 가운데 원 버튼을 누르고 끌면 8칸 원형 메뉴가 열리고 칸마다 동작을 설정에서 고릅니다. 좁은 창(약 760px 이하)에서는 한 열로 쌓입니다. 날짜 칸을 누르면 그 날의 날짜 상세가 열립니다.
- 홈 달력 카드는 [월 | 주] 보기입니다. **주는 월요일 시작**이고 고른 보기는 설정(`home.calendarView`)에 기억됩니다. 주 보기는 카드가 넓으면 월~일 7열(시각순 → 시각 없는 것 → 끝낸 것, 체크리스트 "✓", 반복 예정 "↻", 넘치면 "+N"), 좁으면 한 줄에 그날 남은 할 일 제목과 남은 수를 보입니다. 주 보기에서는 체크·편집을 하지 않고 열을 누르면 날짜 상세가 열립니다.

**달력 탭**: 월간 달력(월요일 시작)과 오른쪽 날짜 상세. 달 칸의 ●·◐·○ 진행 표시와 **↻ 반복 예정**(저장하지 않고 계산만 한 앞으로의 반복·체크리스트)을 범례로 설명합니다. Google 일정(오늘)은 연결했을 때만 보입니다.

**지시하기**(Ctrl/Cmd+K): 자연어로 Octopus에 일을 시킵니다. 승인 카드에는 "내일 15:00"처럼 할 일 칩과 같은 날짜 표기가 쓰이고, 쓰기 동작은 승인 후에만 실행됩니다. 모델 키가 없으면 "모델 연결하기" 안내만 보입니다.

**Arms(다리)**: Google 캘린더(읽기 전용), 옵시디언 내보내기, MCP 서버. 옵시디언은 파일 하나(기본 `Octopus/할 일.md`)를 통째로 다시 쓰고, '오늘' 구역에 오늘 끝낸 항목 중 할 날짜가 다른 것(지난 체크리스트 기록 등)에는 날짜를 붙입니다. 선택으로 "적어 넣기" 칸의 `- [ ]` 줄을 수신함으로 가져옵니다. Arm 화면은 끄거나 끊어도 코어는 그대로 동작합니다.

**글자·모양**: 한국어 해요체, 영문·숫자 뒤 조사는 붙여 씁니다(`Octopus가`). 한국어는 낱말 단위로 줄이 바뀝니다. 색은 `src/renderer/index.css` 토큰만 씁니다.

## 요구 사항

- Node.js 22.5 이상(`node:sqlite` 사용)
- Windows 또는 macOS (Windows 우선)
- Git

## 설치와 실행

```powershell
npm ci
npm run dev
```

`npm run dev` 는 main·preload 코드를 바꾸면 앱을 자동으로 다시 시작하고, 화면(renderer)은 바로 반영합니다. 개발 중 앱은 실제 사용자 데이터 폴더를 쓰므로, 화면만 확인하려면 아래 "화면 캡처"를 쓰세요(임시 데이터 폴더 사용).

> **주의: `ELECTRON_RUN_AS_NODE`** — 셸에 이 환경 변수가 켜져 있으면 Electron 이 일반 Node 로 떠서 창이 열리지 않거나 `bad option` 오류가 납니다. `npm run dev`·`npm run capture` 는 이 변수를 지우고 실행하지만, `Octopus.exe` 나 `electron` 을 직접 실행할 때는 먼저 지워 주세요(PowerShell: `Remove-Item Env:ELECTRON_RUN_AS_NODE`).

## 테스트

```powershell
npm run typecheck
npm test
```

- 테스트는 가짜 서버·가짜 클라이언트만 씁니다. 진짜 Google·LLM·MCP 서버로는 나가지 않고, `tests/net/` 은 이 PC 의 `127.0.0.1` 에서만 서버를 엽니다.
- **Windows 에서는 PowerShell 에서, 경로를 대문자 드라이브(`C:\...`)로 연 터미널을 권장합니다.** Git Bash 처럼 소문자 `c:/...` 경로로 실행하면 vitest 가 `TypeError: Cannot read properties of undefined (reading 'config')` 를 내며 모든 시험이 실패하는 일이 있습니다(코드 문제가 아니라 경로 대소문자 문제입니다).
- 이 PC 의 네트워크 계층이 가끔 `127.0.0.1` 연결을 `EFAULT` 로 거절하는 환경이 있어, `tests/net/` 의 일부 시험은 다시 시도하도록 되어 있습니다.

## 화면 캡처

개발용 화면 캡처는 빌드한 앱을 화면마다 한 번씩 띄워 `.captures/<이름>.png` 를 만듭니다(임시 데이터 폴더와 표본 데이터 사용, 사용자 데이터는 건드리지 않음).

```powershell
npm run capture                 # 빌드 후 전부 찍기
npm run capture -- --no-build   # 이미 빌드했을 때
```

찍는 화면은 `scripts/capture.mjs` 의 목록이며, 환경 변수 `OCTOPUS_CAPTURE_VIEW` 로 처음 보여 줄 화면을 고릅니다(`OCTOPUS_CAPTURE` 에 `.png` 경로를 주면 그 한 장만 찍고 끝납니다). 값(`scripts/capture.mjs` 목록과 같음, 41장): `home` `home-arrange` `home-pie` `home-day` `home-narrow` `home-narrow-bottom` `home-week` `home-week-narrow` `upcoming` `done` `task-detail` `settings` `command` `command-nokey` `command-streaming` `arms` `arms-mcp` `inbox` `obsidian` `welcome-1` `welcome-2` `welcome-3` `today` `routines` `memos` `calendar` `calendar-ghost` `memos-search` `task-search` `task-detail-bottom` `today-narrow` `inbox-narrow` `task-detail-narrow` `calendar-narrow` `routines-narrow` `memos-narrow` `settings-narrow` `arms-narrow` `obsidian-narrow` `home-day-narrow` `command-narrow`. 파일 이름은 장면 이름이고 `home-arrange` 만 `home-layout.png` 로 저장됩니다. 이름이 `-narrow` 로 끝나는 장면은 같은 화면을 700px 창으로 찍은 것입니다. 홈 달력의 주 보기가 목록이 될지 7열이 될지는 창이 아니라 카드 폭(약 420px)으로 정해지므로 `home-week`(기본 창, 카드가 좁아 목록)와 `home-week-narrow`(좁은 창은 한 열이라 카드가 넓어 7열)가 서로 반대처럼 보입니다. 캡처 코드는 설치된(패키지된) 앱에서는 동작하지 않습니다.

## 설치 파일 만들기

```powershell
npm run dist:win     # Windows NSIS 설치 파일 → dist/Octopus-Setup-<버전>.exe
npm run dist:mac     # macOS dmg (macOS 에서만 빌드 가능)
```

- 릴리스를 올리지 않습니다(`--publish never`). 자동 업데이트는 GitHub Releases 를 제공처로 설정만 되어 있습니다.
- **코드 서명을 하지 않으므로** 설치 파일을 처음 실행하면 Windows SmartScreen 이 "PC 보호 — 인식할 수 없는 앱" 경고를 띄웁니다. [추가 정보] → [실행] 으로 진행합니다. macOS 도 서명·공증이 없으면 "확인되지 않은 개발자" 경고가 뜹니다.
- 패키지된 앱을 임시 데이터 폴더로 시험하려면 `Octopus.exe --user-data-dir=<임시 폴더>` 로 실행합니다.
- **아이콘은 임시입니다.** 지금 `build/icon.png`(256px)·`build/icon.ico`(16~256px)는 **ATDT 의 아이콘을 그대로 복사해 쓰는 것**이라 Octopus 정식 아이콘이 아닙니다(2026-11-28, 사용자 지시). 정식 아이콘이 생기면 두 파일을 교체합니다. `npm run icons` 를 실행하면 이 임시 아이콘을 예전에 만든 선 그림 아이콘으로 덮어쓰니 주의하세요. macOS 설치 파일은 512px 이상 그림이 필요하므로 정식 아이콘 때 함께 맞춥니다.

## Google 캘린더 연결 준비

Google 캘린더 Arm 은 읽기 전용(`calendar.readonly`)이며, 공용 OAuth 클라이언트는 **빌드할 때** 환경 변수로 넣습니다. 클라이언트 값은 저장소·커밋·테스트에 넣지 않습니다. 값이 없는 빌드에서는 Arms 화면의 Google 캘린더 카드가 "연결이 설정되지 않았어요" 로 보이고 연결 버튼이 꺼집니다.

1. Google Cloud Console 에서 프로젝트를 만들고 **Google Calendar API** 를 사용 설정합니다.
2. **OAuth 동의 화면**을 구성하고 범위에 `https://www.googleapis.com/auth/calendar.readonly` 를 추가합니다. 외부 앱이고 게시 전이면 본인 계정을 "테스트 사용자"에 추가해야 합니다(테스트 상태에서는 refresh token 이 7일 뒤 만료됩니다). 일반 배포에는 이 범위가 민감 범위라 구글의 검증 심사가 필요합니다.
3. **사용자 인증 정보 → OAuth 클라이언트 ID 만들기 → 애플리케이션 유형: 데스크톱 앱** 으로 만들어 클라이언트 ID(와 보안 비밀)를 확보합니다.
4. 환경 변수를 설정한 셸에서 실행·빌드합니다.

   ```powershell
   $env:OCTOPUS_GOOGLE_CLIENT_ID = '<클라이언트 ID>'
   $env:OCTOPUS_GOOGLE_CLIENT_SECRET = '<보안 비밀>'   # 데스크톱 클라이언트의 값은 공개 값으로 취급, 필요할 때만
   npm run dev        # 또는 npm run dist:win
   ```

   빌드 없이 시험만 하려면 Arms 화면 → Google 캘린더 → **고급 → 내 OAuth 클라이언트 쓰기** 에 같은 값을 입력해도 됩니다(이 PC 에 암호화해 저장되고, 연결을 끊으면 지워집니다).
5. Arms 화면에서 **[연결]** → 브라우저에서 허용 → 홈의 "오늘 일정" 카드에 일정이 보입니다.

지시하기(LLM)는 설정 → **모델 연결** 에서 Anthropic API 키(또는 OpenAI 호환 서버 주소)를 넣으면 Ctrl+K 로 쓸 수 있습니다. 키는 이 PC 에 암호화해 저장되고 화면에 다시 보이지 않습니다.

## 폴더 구조

```
src/
  main/            Electron main 프로세스
    core/          할 일·메모·루틴·지시하기·DB (Arm 을 import 하지 않음)
    arms/          Arm SDK(sdk/), Google 캘린더, MCP, 옵시디언
    platform/      보안 저장소, OAuth(루프백+PKCE), 대화상자, 업데이트
    ipc/           IPC 핸들러(입력 검증)
    dev/           개발용 화면 캡처 지원
  preload/         contextBridge 로 노출하는 좁은 API
  renderer/        React 화면
  shared/          타입·검증·순수 로직(main·renderer 공용)
tests/             vitest (tests/net 은 127.0.0.1 서버를 여는 시험)
docs/
  contracts/       Arm 등 계약 문서
  acceptance/      인수 테스트 보고서
  design/          화면 목업
scripts/           dev·capture·아이콘 스크립트
build/             설치 파일용 아이콘
```

## 문서

- [`CLAUDE.md`](CLAUDE.md) — 프로젝트 규칙과 범위, 마일스톤 (사용자 승인 없이 고치지 않음)
- [`docs/contracts/arm.md`](docs/contracts/arm.md) — Arm 계약(매니페스트·수명주기·OAuth·MCP·옵시디언)
- [`docs/acceptance/v0.1.0.md`](docs/acceptance/v0.1.0.md) — v0.1.0 인수 테스트 보고서
