// 화면 문구 (한국어). 새 문구는 여기에 추가한다.
import { RELATIVE_DAY, WEEKDAY_NAMES } from '../../shared/tasks/formatDate'

export const ko = {
  appTitle: 'Octopus',

  // 제목 줄의 알림 표시(ATDT 와 같은 자리). 알림이 있을 때만 보이고, 누르면 그 안에서 바로 처리한다.
  notices: {
    button: (count: number) => `알림 ${count}`,
    buttonLabel: (count: number) => `알림 ${count}개 보기`,
    panel: '알림',
    later: '다시 알림',
    update: {
      available: (version: string) => `새 버전 ${version}`,
      downloading: (version: string) => `새 버전 ${version} 받는 중`,
      ready: (version: string) => `새 버전 ${version} 준비됨`,
      readyBody: '다시 시작하면 설치돼요.',
      download: '받기',
      install: '다시 시작해서 설치',
      failed: { check: '확인하지 못했어요.', download: '받지 못했어요.', install: '설치를 시작하지 못했어요.' },
      retry: '다시 시도'
    }
  },
  // 달력 화면(왼쪽 메뉴 '달력')
  calendarScreen: {
    title: '달력',
    monthDone: (done: number, total: number) => `이 달 완료 ${done}/${total}`,
    /** 달 칸의 '반복 예정' 표시(범례와 칸이 같은 기호를 쓴다) */
    ghostMark: '↻',
    /** 달 칸의 표시 뜻(달 머리 아래 한 줄) */
    legend: { label: '표시 뜻', done: '다 함', partial: '일부 함', none: '아직 안 함', ghost: '반복 예정' }
  },
  nav: {
    label: '메뉴',
    collapse: '메뉴 접기',
    expand: '메뉴 펼치기',
    home: '홈',
    tasks: '할 일',
    calendar: '달력',
    routines: '체크리스트',
    memos: '메모',
    command: '지시하기',
    arms: 'Arms',
    soon: '준비 중',
    commandNeedsModel: '모델을 연결하면 쓸 수 있어요',
    settings: '설정',
    arrange: '화면 배치',
    arrangeHint: '홈 화면에서 카드를 옮기고 크기를 바꿀 수 있어요.'
  },

  pie: {
    menuLabel: 'Octopus 메뉴',
    menuHint: '누르고 끌어서 고르기 · 짧게 누르면 펼침',
    wedgesLabel: '원형 메뉴',
    // 원형 메뉴 칸에 쓰는 짧은 이름
    labels: {
      'nav:home': '홈',
      'nav:tasks': '할 일 보기',
      'nav:routines': '체크리스트',
      'nav:memos': '메모 보기',
      'nav:settings': '설정',
      'task:quickAdd': '할 일 추가',
      'memo:quickAdd': '메모 추가',
      command: '지시하기',
      'arm:google-calendar': 'Google 캘린더',
      'calendar:local': '달력',
      'arm:obsidian': '옵시디언',
      arms: 'Arms'
    },
    // 설정 화면의 목록에서 이름 뒤에 덧붙이는 짧은 보조 글(이름 자체는 칸에 보이는 것과 같다)
    hints: {
      'arm:google-calendar': 'Arm 연결 필요',
      'arm:obsidian': 'Arm 연결 필요'
    },
    // 지금 쓸 수 없는 칸에 가리키면 보이는 이유
    reasons: {
      command: '설정의 "모델 연결"에서 키나 서버 주소를 넣으면 쓸 수 있어요.',
      'arm:google-calendar': 'Google 캘린더 Arm을 연결하면 쓸 수 있어요.',
      'arm:obsidian': '옵시디언 Arm을 연결하면 쓸 수 있어요.',
      arms: 'Arms 화면은 곧 준비돼요.'
    },
    deletedShortcut: '삭제된 바로가기',
    deletedShortcutReason: '삭제된 바로가기예요. 설정에서 다른 동작을 골라 주세요.',
    shortcutLong: (label: string) => `바로가기: ${label}`
  },

  settings: {
    title: '설정',
    pieTitle: '원형 메뉴',
    pieHelp: '홈 가운데 원을 누르고 끌면 나오는 8칸이에요. 칸마다 하고 싶은 동작을 골라 주세요.',
    slotLabel: (n: number, position: string) => `원형 메뉴 ${n}번 칸 (${position})`,
    // 12시부터 시계 방향
    positions: ['위', '오른쪽 위', '오른쪽', '오른쪽 아래', '아래', '왼쪽 아래', '왼쪽', '왼쪽 위'],
    reset: '기본값으로',
    saveFailed: '설정을 저장하지 못했어요. 화면의 내용은 아직 저장되지 않았어요.',
    saveRetry: '다시 시도',
    soon: '준비 중',
    update: {
      title: '업데이트',
      current: '현재 버전',
      status: {
        disabled: '개발 모드에서는 업데이트를 확인하지 않아요. 설치한 앱에서만 동작해요.',
        idle: '아직 확인하지 않았어요.',
        checking: '확인하는 중…',
        latest: '최신 버전이에요.',
        available: (version: string) => `새 버전 ${version}이 있어요.`,
        downloading: (version: string) => `새 버전 ${version}을 받는 중…`,
        ready: (version: string) => `새 버전 ${version}을 받았어요. 다시 시작하면 설치돼요.`,
        error: '업데이트를 확인하지 못했어요.'
      },
      errors: {
        offline: '인터넷 연결을 확인한 뒤 다시 확인해 보세요.',
        noRelease: '배포된 업데이트 정보를 찾지 못했어요. 잠시 뒤 다시 확인해 보세요.',
        other: '잠시 뒤 다시 확인해 보세요.'
      },
      check: '업데이트 확인',
      download: '업데이트 받기',
      install: '다시 시작해서 설치',
      failed: { check: '업데이트를 확인하지 못했어요.', download: '업데이트를 받지 못했어요.', install: '설치를 시작하지 못했어요.' },
      retry: '다시 시도',
      installHelp: '누르면 앱이 닫히고 새 버전이 설치된 뒤 다시 켜져요. 할 일·메모·설정은 그대로 남아요.',
      progress: '업데이트 받는 중',
      notes: '바뀐 점'
    },
    model: {
      title: '모델 연결',
      help: '지시하기가 쓸 AI 모델을 연결해요. 키는 이 PC에 암호화해 저장하고, 화면에는 다시 보여 주지 않아요.',
      providerLabel: '연결 방식',
      providers: { anthropic: 'Anthropic', 'openai-compatible': 'OpenAI 호환' },
      keyLabel: 'API 키',
      keyOptionalLabel: 'API 키 (선택)',
      keyPlaceholder: '키를 붙여 넣고 저장하세요',
      saveKey: '키 저장',
      saved: '저장됨',
      notSaved: '저장된 키 없음',
      clearKey: '키 삭제',
      clearConfirm: '저장된 키를 삭제할까요? 삭제하면 지시하기를 쓸 수 없어요.',
      clearYes: '삭제',
      clearNo: '취소',
      modelLabel: '모델',
      baseUrlLabel: '서버 주소',
      baseUrlPlaceholder: 'https://api.openai.com/v1  또는  http://localhost:1234/v1',
      modelNameLabel: '모델 이름',
      saveServer: '서버 저장',
      serverSaved: '서버 설정을 저장했어요.',
      keySaved: '키를 저장했어요.',
      keyCleared: '키를 삭제했어요.',
      errors: {
        baseUrl: '주소는 http:// 또는 https:// 로 시작해야 해요.',
        modelName: '모델 이름을 적어 주세요.',
        key: '키를 붙여 넣어 주세요.'
      }
    }
  },

  home: {
    dateHeading: (month: number, day: number, weekday: string) => `${month}월 ${day}일 ${weekday}요일`,
    cards: {
      todo: '오늘 할 일',
      calendar: '달력',
      memo: '메모',
      shortcuts: '바로가기'
    },
    moveLabel: (card: string, direction: string) => `${card} 카드를 ${direction}`,
    directions: { up: '위로', down: '아래로', left: '왼쪽으로', right: '오른쪽으로' },
    arrows: { up: '↑', down: '↓', left: '←', right: '→' },
    arranging: '화면 배치 중 — 화살표로 카드 자리를 바꾸고, 카드 사이 경계를 끌어 크기를 바꿔요. 경계를 두 번 누르면 반반으로 돌아와요.',
    resetLayout: '기본 배치',
    doneArranging: '배치 끝',
    columnSeparator: '왼쪽·오른쪽 카드 너비 조절',
    rowSeparator: '위·아래 카드 높이 조절',
    todo: {
      overdue: (n: number) => `지난 할 일 ${n}개`,
      empty: '오늘 할 일이 없어요. 위 입력창에 적어 추가해 보세요.',
      viewAll: '전체 보기'
    },
    calendar: {
      empty: '연결된 Google 캘린더가 없어요.',
      connect: 'Google 캘린더 연결하기',
      loading: '일정을 불러오는 중…',
      connecting: '연결 중…',
      notConnected: 'Google 캘린더가 연결되어 있지 않아요.',
      retry: '다시 시도',
      noEvents: '오늘 일정이 없어요.',
      allDay: '종일',
      now: '진행 중',
      reconnect: '다시 연결',
      notConfigured: 'Google 캘린더 연결은 아직 준비 중이에요.',
      eventLabel: (title: string) => `일정 열기: ${title}`,
      openFailed: '일정을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.',
      loadFailed: '일정을 불러오지 못했어요. 잠시 뒤 자동으로 다시 시도해요.'
    },
    /** 홈 달력 카드의 월/주 보기 */
    calendarView: {
      label: '달력 보기',
      month: '월',
      week: '주',
      prevWeek: '이전 주',
      nextWeek: '다음 주',
      /** 칸에 다 안 들어간 항목 수 */
      more: (n: number) => `+${n}`,
      /** 좁은 카드 한 줄에서 그날 할 일을 다 끝냈을 때 */
      allDone: '다 함',
      ghostCount: (n: number) => `↻ ${n}`,
      google: (n: number) => `Google ${n}`,
      checklistMark: '✓',
      ghostMark: '↻'
    },
    localCalendar: {
      prevMonth: '이전 달',
      nextMonth: '다음 달',
      today: '오늘',
      todayMark: '오늘',
      selectedMark: '선택한 날짜',
      googleTodayCount: (n: number) => `Google 일정 ${n}개 (오늘)`,
      countsFailed: '할 일 수를 불러오지 못했어요.',
      retry: '다시 시도',
      ghostHeading: '예정(반복)',
      ghostCount: (n: number) => `예정(반복) ${n}개`,
      ghostOpen: (title: string) => `예정(반복): ${title} — 실제 할 일 열기`,
      dayCount: (total: number, done: number) => (done > 0 ? `할 일 ${total}개, 완료 ${done}개` : `할 일 ${total}개`),
      prevDay: '이전 날',
      nextDay: '다음 날',
      timedHeading: '시간 지정',
      untimedHeading: '시간 미지정',
      done: '완료',
      overdue: '지난',
      emptyDay: '이 날짜에 등록된 할 일이 없어요.',
      loading: '할 일을 불러오는 중…',
      loadFailed: '할 일을 불러오지 못했어요.',
      googleSection: 'Google 일정',
      addLabel: '새 할 일 제목',
      addPlaceholder: '할 일 추가 · 예: 3시 회의',
      addFailed: '저장하지 못했어요. 입력한 내용은 그대로 있어요. 다시 시도해 주세요.',
      toggleLabel: (title: string) => `완료 표시: ${title}`,
      rowFailed: '완료 상태를 바꾸지 못했어요. 다시 시도해 주세요. 표시는 그대로예요.',
      editText: '편집',
      editSaved: '저장했어요.',
      editButton: (title: string) => `편집: ${title}`,
      discardTitle: '작성 중인 내용이 있어요. 버릴까요?',
      discardYes: '버리기',
      discardNo: '계속 쓰기',
      editDiscardTitle: '편집 중인 내용이 있어요. 버릴까요?',
      busyNav: '저장이 끝난 뒤에 옮길 수 있어요.',
      movedNotice: (text: string) => `${text}로 옮겼어요.`,
      movedAway: '날짜 없는 곳으로 옮겼어요. 이 날짜 목록에서는 사라져요.',
      editFailed: '저장하지 못했어요. 입력한 내용은 그대로 있어요.',
      removeFailed: '삭제하지 못했어요. 다시 시도해 주세요.',
      cancelFailed: '안 하기로 하지 못했어요. 다시 시도해 주세요.'
    },
    memo: {
      empty: '메모가 없어요.',
      quickLabel: '빠른 메모',
      quickPlaceholder: '메모 추가',
      viewAll: '전체 보기'
    },
    dialogs: {
      taskTitle: '할 일 추가',
      memoTitle: '메모 추가',
      close: '닫기',
      memoLabel: '메모 내용',
      memoPlaceholder: '메모 추가',
      taskAdded: '할 일을 추가했어요.',
      memoSaved: '메모를 저장했어요.'
    },
    shortcuts: {
      empty: '자주 쓰는 링크, 파일, 폴더를 여기에 모아 두세요.',
      add: '+ 추가',
      addMenuLabel: '바로가기 추가',
      addLink: '링크',
      addFile: '파일',
      addFolder: '폴더',
      urlLabel: '링크 주소',
      urlPlaceholder: 'https://',
      nameLabel: '이름 (선택)',
      submit: '추가',
      cancel: '취소',
      manage: '편집',
      doneManage: '편집 끝',
      editHint: '편집 중에는 눌러도 열리지 않아요. 이름·순서를 바꾸거나 삭제할 수 있어요.',
      saving: '저장 중…',
      loadFailed: '바로가기 목록을 불러오지 못했어요. 다시 시도해 주세요.',
      retry: '다시 시도',
      rename: '이름 바꾸기',
      renameLabel: (name: string) => `이름: ${name}`,
      save: '저장',
      moveUp: (name: string) => `위로 옮기기: ${name}`,
      moveDown: (name: string) => `아래로 옮기기: ${name}`,
      remove: '삭제',
      confirmRemove: '이 바로가기를 삭제할까요? (파일이나 폴더는 삭제되지 않아요.)',
      confirmRemoveYes: '삭제',
      kinds: { url: '링크', file: '파일', folder: '폴더' },
      errors: {
        url: '주소를 확인해 주세요. http:// 또는 https:// 로 시작해야 해요.',
        label: '이름은 1~100자로 적어 주세요.'
      }
    }
  },

  routines: {
    title: '체크리스트',
    todayTitle: '오늘',
    todayEmpty: '오늘 해당하는 체크리스트 항목이 없어요. 아래에서 항목을 추가해 보세요.',
    manageTitle: '체크리스트 항목',
    nameLabel: '항목 이름',
    namePlaceholder: '체크리스트 항목 추가 · 예: 아침 스트레칭',
    daysLabel: '반복 요일',
    everyDay: '매일',
    weekdays: '평일',
    weekend: '주말',
    weekdayNames: ['일', '월', '화', '수', '목', '금', '토'],
    weekdayLong: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
    add: '추가',
    save: '저장',
    cancel: '취소',
    edit: '편집',
    turnOff: '끄기',
    turnOn: '켜기',
    remove: '삭제',
    off: '꺼짐',
    confirmRemove: '이 체크리스트 항목을 삭제할까요? 오늘 이후의 미완료 항목만 삭제되고, 지난 기록은 남아요.',
    confirmRemoveYes: '삭제',
    empty: '아직 체크리스트 항목이 없어요. 위에서 이름과 요일을 정해 추가해 보세요.',
    historyTitle: (days: number) => `최근 ${days}일 기록`,
    historyEmpty: '체크리스트 항목을 추가하면 기록이 여기에 쌓여요.',
    cell: { done: '완료', missed: '못 함', pending: '진행 중', closed: '앱을 안 켠 날', none: '해당 없음' },
    legend: '✓ 완료   ✕ 못 함   ○ 오늘 진행 중   – 앱을 안 켠 날   · 해당 없음',
    moveUp: '위로 옮기기',
    moveDown: '아래로 옮기기',
    fieldErrors: {
      title: '이름을 입력해 주세요.',
      days: '요일을 하나 이상 골라 주세요.',
      general: '입력한 내용을 확인해 주세요.'
    }
  },

  // 행의 더보기(⋯) 버튼과 메뉴
  rowMenu: {
    more: (title: string) => `${title} 더보기`,
    menu: (title: string) => `${title} 동작`
  },

  // 여러 줄 입력 공통(메모 화면·원형 메뉴의 메모 추가)
  multiline: {
    save: '저장',
    keyHint: 'Enter 줄바꿈 · Ctrl+Enter 저장',
    keyHintMac: 'Enter 줄바꿈 · ⌘+Enter 저장'
  },

  memos: {
    title: '메모',
    newLabel: '새 메모',
    newPlaceholder: '메모 추가',
    searchLabel: '메모 검색',
    searchPlaceholder: '메모 검색',
    listLabel: '메모 목록',
    empty: '메모가 없어요.',
    noResults: '검색 결과가 없어요.',
    pinned: '고정',
    pin: '고정',
    unpin: '고정 해제',
    toTask: '할 일로 만들기',
    hasTask: '할 일 있음',
    edit: '편집',
    editLabel: '메모 편집',
    remove: '삭제',
    confirmRemove: '이 메모를 삭제할까요? 연결된 할 일은 그대로 남아요.',
    confirmRemoveYes: '삭제',
    cancel: '취소',
    updated: (when: string) => `${when} 저장`,
    madeTask: '할 일로 만들었어요',
    /** 만든 할 일이 간 곳을 말한다: "오늘"·"11/30 (월)" 같은 날짜 말, 또는 "수신함"·"나중에" */
    madeTaskAt: (where: string) => `${where} 할 일로 만들었어요`,
    madeTaskInbox: '수신함에 할 일로 만들었어요',
    madeTaskSomeday: '나중에 할 일로 만들었어요',
    madeTaskView: '보기',
    fieldErrors: { body: '메모 내용을 입력해 주세요.' }
  },

  tasks: {
    candidates: {
      title: (n: number) => `들어온 할 일 (${n})`,
      help: '추가하기 전에는 내 할 일이 아니에요',
      accept: '수신함에 추가',
      dismiss: '무시',
      acceptAll: '전체 추가',
      dismissAll: '전체 무시',
      openSource: '원본 열기',
      from: (name: string) => `출처: ${name}`,
      due: (date: string) => `마감 ${date}`,
      acceptLabel: (title: string) => `수신함에 추가: ${title}`,
      dismissLabel: (title: string) => `무시: ${title}`,
      openLabel: (title: string) => `원본 열기: ${title}`
    },
    viewsNavLabel: '보기',
    search: {
      label: '할 일 검색',
      placeholder: '제목·설명으로 찾기',
      clear: '검색 끝',
      title: '검색 결과',
      summary: (n: number) => `${n}개 찾았어요`,
      empty: (text: string) => `"${text}"에 맞는 할 일이 없어요. 다른 낱말로 찾아 보세요.`,
      resultLabel: (view: string, title: string) => `${view}: ${title}`
    },
    rowMenu: { edit: '편집' },
    routineBadge: '체크리스트',
    views: {
      inbox: '수신함',
      today: '오늘',
      upcoming: '예정',
      someday: '나중에',
      done: '완료'
    },

    quickInputLabel: '빠른 입력',
    quickAddButton: '추가',
    parsedLabel: '알아들은 것',
    parseHint: '날짜(오늘·내일) · 시간(3시) · #프로젝트 · !높음 · 매주/매월을 알아들어요',
    subtitles: { inbox: '날짜를 정하지 않은 할 일', upcoming: '앞으로의 할 일', someday: '날짜 없는 할 일', done: '끝낸 할 일' } as Record<string, string>,
    hints: {
      upcoming: '날짜가 정해진 것. 그날이 되면 저절로 오늘에 나타나요.',
      someday: '언젠가 할 것. 날짜를 붙이면 예정으로 가요.',
      done: '끝낸 날짜별로 모아 두었어요.'
    } as Record<string, string>,
    doneAt: (time: string) => `${time} 완료`,
    /** 완료 보기 안의 거르기: 끝낸 것 / 안 하기로 한 것 */
    doneFilter: { label: '완료 보기 거르기', done: '완료', canceled: '안 하기로 함' },
    reopen: '다시 열기',
    reopenLabel: (title: string) => `다시 열기: ${title}`,
    undo: {
      done: (title: string) => `"${title}" 을(를) 끝냈어요.`,
      canceled: (title: string) => `"${title}" 을(를) 안 하기로 했어요.`,
      button: '되돌리기',
      dismiss: '닫기'
    },
    added: {
      inbox: '수신함에 추가했어요',
      someday: '나중에 보기에 추가했어요',
      on: (date: string) => `${date} 일정으로 추가했어요`,
      view: '보기'
    },
    quickInputPlaceholder: '할 일 추가 · 예: 내일 3시 보고서 #업무',
    /** 입력칸이 좁아 긴 안내가 잘리는 곳(홈 카드)에서 쓰는 짧은 판 */
    quickInputPlaceholderShort: '할 일 추가',
    previewLabel: '인식한 내용',
    chip: {
      date: '날짜',
      time: '시각',
      project: '프로젝트',
      priority: '우선순위',
      repeat: '반복',
      thisDate: '이 날짜',
      /** 문장에서 읽은 날짜가 오늘보다 앞일 때 날짜 칩 옆에 붙이는 경고 */
      pastDate: '지난 날짜',
      fromText: (date: string) => `${date}(문장)`
    },
    timeFieldLabel: '시각(선택)',

    loading: '불러오는 중이에요…',
    listLabel: '할 일 목록',
    // 같은 화면의 "오늘" 보기 영역과 이름이 겹치지 않게 다르게 쓴다.
    todaySection: '오늘 할 일',
    complete: '완료',

    priority: {
      0: '없음',
      1: '낮음',
      2: '중간',
      3: '높음'
    },
    deadline: '마감',
    relativeDay: RELATIVE_DAY,
    weekdays: WEEKDAY_NAMES,
    /** 월요일 시작 달력의 요일 머리 */
    weekdaysMonFirst: [WEEKDAY_NAMES[1], WEEKDAY_NAMES[2], WEEKDAY_NAMES[3], WEEKDAY_NAMES[4], WEEKDAY_NAMES[5], WEEKDAY_NAMES[6], WEEKDAY_NAMES[0]],
    repeat: {
      daily: '매일',
      weekdays: '평일',
      weekly: '매주',
      monthly: '매월',
      monthlyDay: (day: number) => `매월 ${day}일`,
      yearly: '매년',
      everyDays: (n: number) => `${n}일마다`,
      everyWeeks: (n: number) => `${n}주마다`,
      everyMonths: (n: number) => `${n}개월마다`,
      everyYears: (n: number) => `${n}년마다`
    },

    overdue: {
      title: '지난 할 일',
      allToToday: '전부 오늘로',
      allToSomeday: '전부 나중에',
      keptRepeating: (n: number) => `반복 할 일 ${n}개는 그대로 뒀어요.`,
      toToday: '오늘로',
      toSomeday: '나중에',
      reschedule: '날짜…',
      dateLabel: '옮길 날짜',
      repeatBlocksSomeday: '반복하는 할 일은 나중에로 보낼 수 없어요.',
      routineBlocksSomeday: '체크리스트 항목은 체크리스트에서 관리해요. 나중에로 보낼 수 없어요.'
    },

    empty: {
      inbox: '수신함이 비어 있어요. 위 입력창에 할 일을 적어 보세요.',
      today: "오늘 할 일이 없어요. 입력창에 '오늘 회의'처럼 적어 추가해 보세요.",
      upcoming: "예정된 할 일이 없어요. '내일 …', '다음주 월 …'처럼 날짜를 함께 적어 보세요.",
      someday: "나중에 할 일이 없어요. 언젠가 할 일은 상세 화면의 [나중에로] 버튼으로 보내 두세요.",
      done: '완료한 할 일이 아직 없어요. 할 일을 체크하면 여기에 모여요.',
      canceled: '안 하기로 한 할 일이 없어요.'
    },

    detail: {
      title: '할 일 편집',
      heading: '할 일 편집',
      titleField: '제목',
      notes: '설명',
      moveToSomeday: '나중에로',
      date: '날짜',
      time: '시각',
      deadline: '마감일',
      priority: '우선순위',
      project: '프로젝트',
      tags: '태그 (쉼표로 구분)',
      repeat: '반복',
      save: '저장',
      cancel: '취소',
      remove: '삭제',
      confirmRemove: '이 할 일을 삭제할까요? 되돌릴 수 없어요.',
      confirmRemoveYes: '삭제',
      close: '닫기',
      linkedMemo: '연결된 메모',
      routineLocksDate: '체크리스트 항목은 날짜를 바꿀 수 없어요. 체크리스트 화면에서 설정을 바꿔 주세요.',
      routineManage: '체크리스트 항목은 체크리스트에서 관리해요.',
      cancelTask: '안 하기',
      cancelHelp: '안 하기로 한 할 일은 완료 보기에서 다시 열 수 있어요.',
      repeatEdit: {
        kinds: { none: '없음', daily: '매일', weekdays: '평일', weekly: '매주', monthly: '매월', yearly: '매년' } as Record<string, string>,
        interval: '간격',
        every: { daily: '일마다', weekly: '주마다', monthly: '개월마다', yearly: '년마다' } as Record<string, string>,
        weekdaysLabel: '요일',
        monthDayLabel: '날짜(일)',
        preview: (text: string) => `미리보기: ${text}`,
        errors: {
          interval: '간격은 1부터 99 사이의 숫자로 적어 주세요.',
          weekdays: '요일을 하나 이상 골라 주세요.',
          monthDay: '날짜는 1일부터 31일 사이로 골라 주세요.'
        },
        routineLocked: '체크리스트 항목은 반복을 바꿀 수 없어요. 체크리스트에서 설정해 주세요.'
      }
    },

    fieldErrors: {
      title: '제목을 입력해 주세요.',
      notes: '설명을 확인해 주세요.',
      date: '날짜를 확인해 주세요.',
      time: '시각을 확인해 주세요. 예: 15:30',
      deadline: '마감일을 확인해 주세요.',
      priority: '우선순위를 확인해 주세요.',
      project: '프로젝트를 확인해 주세요.',
      tags: '태그를 확인해 주세요.',
      repeat: '반복하는 할 일에는 날짜가 필요해요. 날짜를 정해 주세요.',
      general: '입력한 내용을 확인해 주세요.'
    },

    errors: {
      dismiss: '닫기',
      emptyTitle: '할 일 내용이 비어 있어요. 내용을 적고 다시 Enter를 눌러 주세요.',
      emptyBody: '메모 내용이 비어 있어요. 내용을 적고 다시 저장해 주세요.',
      alreadyLinked: '이 메모에는 이미 할 일이 연결되어 있어요.',
      textTooLong: '입력이 너무 길어요. 줄여서 다시 시도해 주세요.',
      invalid_input: '입력한 내용을 확인한 뒤 다시 시도해 주세요.',
      not_found: '이미 삭제되었거나 찾을 수 없는 항목이에요. 목록을 새로 불러왔어요.',
      not_found_path: '파일이 없어요. 바로가기를 편집하거나 삭제하세요.',
      db_unavailable:
        '저장소를 열지 못했어요. 앱을 완전히 종료한 뒤 다시 시작해 주세요. 계속되면 octopus.db 파일을 백업해 두세요.',
      secure_unavailable: '이 PC에서는 키를 안전하게 저장할 수 없어요. Windows에 로그인한 상태인지 확인한 뒤 다시 시도해 주세요.',
      forbidden: '이 화면에서는 요청을 처리할 수 없어요. 앱을 다시 시작해 주세요.',
      internal: '문제가 생겼어요. 잠시 뒤 다시 시도해 주세요. 계속되면 앱을 다시 시작해 주세요.'
    }
  },
  command: {
    title: '지시하기',
    shortcutHint: 'Ctrl+K',
    close: '닫기',
    chatsLabel: '대화 목록',
    newChat: '새 대화',
    recentChats: '최근 대화',
    noChats: '아직 대화가 없어요.',
    deleteChat: (title: string) => `대화 삭제: ${title}`,
    deleteConfirm: '이 대화를 삭제할까요?',
    deleteYes: '삭제',
    deleteNo: '취소',
    modelLabel: '모델',
    inputLabel: '지시 내용',
    placeholder: '무엇을 시킬까요?  (Enter 보내기 · Shift+Enter 줄바꿈)',
    send: '보내기',
    stop: '중지',
    thinking: '생각 중…',
    refusalReplaced: '응답을 이어 갈 수 없어요.',
    runningLines: {
      list_tasks: '할 일 목록을 보는 중…',
      search_tasks: '할 일을 찾는 중…',
      list_memos: '메모 목록을 보는 중…',
      search_memos: '메모를 찾는 중…',
      list_routines_today: '오늘 체크리스트를 보는 중…'
    } as Record<string, string>,
    runningFallback: (name: string) => `${name} 도구로 읽는 중…`,
    empty: '할 일을 찾거나 추가하고, 메모를 정리하도록 시켜 보세요.',
    conversationLabel: '대화',
    you: '나',
    assistant: 'Octopus',
    approvalLabel: '승인 요청',
    approvalHint: '승인해야 실행돼요. 승인 전에 새 메시지를 보내면 이 요청은 거절 처리돼요.',
    approve: '실행',
    reject: '거절',
    approved: '실행하기로 했어요',
    rejected: '거절했어요',
    sources: { core: '기본', arm: 'Arm', mcp: 'MCP' } as const,
    toolDone: (label: string) => `${label} 완료`,
    toolError: (label: string) => `${label} 실패`,
    toolRejected: (label: string) => `${label} 거절함`,
    unknownTool: (name: string) => `${name} 도구`,
    toolLabels: {
      add_task: '할 일 추가',
      update_task: '할 일 편집',
      complete_task: '할 일 완료',
      add_memo: '메모 추가'
    } as Record<string, string>,
    readLines: {
      list_tasks: '할 일 목록을 봤어요',
      search_tasks: '할 일을 찾아봤어요',
      list_memos: '메모 목록을 봤어요',
      search_memos: '메모를 찾아봤어요',
      list_routines_today: '오늘 체크리스트를 봤어요'
    } as Record<string, string>,
    readFallback: (name: string) => `${name} 도구로 읽었어요`,
    noKey: {
      title: '모델을 연결해 주세요',
      body: '지시하기를 쓰려면 AI 모델의 키(또는 내 서버 주소)가 필요해요. 설정에서 한 번만 넣으면 돼요. 다른 기능은 그대로 쓸 수 있어요.',
      button: '모델 연결하기'
    },
    errors: {
      no_key: '모델이 연결되어 있지 않아요. 모델 연결하기를 눌러 키를 넣어 주세요.',
      auth: '키가 맞지 않아요. 설정의 모델 연결에서 키를 다시 넣어 주세요.',
      rate_limit: '요청이 너무 많아요. 잠시 뒤 다시 보내 주세요.',
      network: '네트워크에 연결하지 못했어요. 인터넷(또는 서버 주소)을 확인하고 다시 보내 주세요.',
      no_response: '서버가 응답하지 않아요. 잠시 뒤 다시 보내 주세요. 계속되면 설정의 모델 연결에서 서버 주소를 확인해 주세요.',
      overloaded: '서비스가 지금 바빠요. 잠시 뒤 다시 보내 주세요.',
      bad_request: '요청을 처리하지 못했어요. 설정의 모델 이름과 서버 주소를 확인해 주세요.',
      refusal: '모델이 이 요청에는 답하지 않았어요. 표현을 바꿔서 다시 말해 보세요.',
      too_long: '답이 길어서 중간에 잘렸어요. 요청을 더 짧게 나눠서 다시 보내 주세요.',
      step_limit: '한 번에 너무 많은 단계가 필요했어요. 요청을 나눠서 다시 보내 주세요.',
      unknown: '문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.'
    } as Record<string, string>
  },
  arms: {
    title: 'Arms',
    subtitle: '다리',
    listLabel: 'Arm 목록',
    empty: '아직 연결할 수 있는 Arm이 없어요.',
    statuses: { off: '연결 안 됨', connecting: '연결 중…', on: '연결됨', error: '문제가 있어요' },
    connect: '연결',
    connecting: '연결 중…',
    reconnect: '다시 연결',
    settings: '설정',
    disconnect: '연결 끊기',
    disconnectConfirm: '저장된 로그인 정보가 삭제돼요. 할 일은 그대로 남아요.',
    disconnectYes: '연결 끊기',
    disconnectNo: '취소',
    autoAccept: '들어온 할 일을 확인 없이 수신함에 추가',
    cardLabel: (name: string) => `${name} Arm`,
    capabilities: {
      'tasks.import': '할 일 가져오기',
      'tasks.export': '할 일 내보내기',
      'events.read': '일정 읽기',
      'events.write': '일정 쓰기(승인 후)',
      links: '원본 링크',
      notify: '알림',
      'command.tools': '지시하기 도구',
      'home.card': '홈 카드'
    } as Record<string, string>,
    mcp: {
      title: 'MCP 서버 꽂기',
      help: '위에 없는 도구는 MCP 서버로 연결해 지시하기(Ctrl+K)에서 써요. 바꾸는 동작은 실행 전에 물어요.',
      kindLabel: '종류',
      kinds: { http: '주소', stdio: '실행 명령' },
      nameLabel: '이름',
      urlLabel: '서버 주소',
      urlPlaceholder: 'https://mcp.example.com/mcp',
      commandLabel: '실행 명령',
      commandPlaceholder: 'npx',
      argsLabel: '인자 (한 줄에 하나)',
      argsPlaceholder: '-y\n서버-패키지-이름',
      envTitle: '환경 변수 (선택)',
      envName: '이름',
      envValue: '값',
      envAdd: '+ 환경 변수',
      envRemove: '환경 변수 삭제',
      envHelp: '값은 이 PC에 암호화해 저장하고 화면에는 다시 보여 주지 않아요.',
      add: '추가',
      adding: '추가하는 중…',
      list: 'MCP 서버 목록',
      empty: '추가한 MCP 서버가 없어요.',
      toolCount: (n: number) => `도구 ${n}개`,
      showTools: '도구 보기',
      hideTools: '도구 접기',
      noTools: '이 서버는 도구를 알려 주지 않았어요.',
      readOnly: '읽기',
      write: '쓰기(승인 필요)',
      reconnect: '다시 연결',
      remove: '삭제',
      removeConfirm: '이 서버와의 연결을 끊고 목록에서 삭제해요. 저장된 환경 변수도 함께 삭제돼요.',
      removeYes: '삭제',
      removeNo: '취소',
      serverLabel: (name: string) => `MCP 서버 ${name}`,
      envNames: (names: string[]) => `환경 변수: ${names.join(', ')}`,
      errors: {
        name: '이름을 적어 주세요(40자까지).',
        url: '주소는 https:// 로 시작해야 해요. http:// 는 이 PC 안에서 도는 서버 주소만 쓸 수 있어요.',
        command: '실행할 명령을 적어 주세요.',
        args: '인자가 너무 길거나 너무 많아요.',
        env: '환경 변수 이름은 영문·숫자·밑줄로 적고(숫자로 시작 불가), 같은 이름을 두 번 쓸 수 없어요.'
      }
    },
    advanced: {
      summary: '고급',
      title: '내 OAuth 클라이언트 쓰기',
      googleFallbackHint: '고급에서 직접 만든 OAuth 클라이언트로 연결할 수 있어요.',
      help: '기본 방법이 아니에요. Google Cloud에서 직접 만든 데스크톱 클라이언트를 쓰려는 경우에만 쓰세요. 입력한 값은 이 PC에 암호화해 저장하고 화면에는 다시 보여 주지 않아요. 연결을 끊으면 함께 삭제돼요.',
      clientId: '클라이언트 ID',
      clientSecret: '클라이언트 시크릿 (선택)',
      save: '저장',
      saved: '내 클라이언트 저장됨',
      clear: '삭제',
      errors: { clientId: '클라이언트 ID는 8~200자의 영문·숫자·점·하이픈으로 적어 주세요.', clientSecret: '시크릿에 쓸 수 없는 글자가 있어요.' }
    }
  },
  obsidian: {
    title: '옵시디언',
    back: '← Arms',
    intro: '할 일은 Octopus에 있어요. 옵시디언에는 읽기 쉬운 사본을 파일 하나로 내보내요. 그 파일은 Octopus가 통째로 다시 쓰니, 고치려면 Octopus에서 해 주세요.',
    notConnected: '옵시디언이 연결되어 있지 않아요. Arms 화면에서 연결하면 내보내기가 시작돼요.',
    modeTitle: '쓰는 방식',
    modes: {
      off: { title: '쓰지 않음', desc: '아무것도 내보내지 않아요.' },
      export: { title: '내보내기만', desc: '할 일을 파일 하나로 내보내요. 옵시디언에서는 보기만 해요.', recommended: '권장' },
      both: { title: '내보내기 + 적어 넣기', desc: '파일 맨 아래 "적어 넣기" 칸에 "- [ ] 할 일"을 적으면 Octopus 수신함으로 가져가요.' }
    },
    vaultTitle: '내보낼 곳',
    vault: '볼트',
    changeVault: '바꾸기',
    notVault: '옵시디언 볼트가 아닌 것 같아요(.obsidian 폴더가 없어요). 그래도 쓸 수는 있어요.',
    fileLabel: '파일 하나 (볼트 안 경로, .md)',
    saveFile: '저장',
    fileSaved: '저장했어요.',
    fileError: '경로가 올바르지 않아요. 볼트 안의 경로(예: Octopus/할 일.md)로 .md 파일을 적어 주세요. 볼트 밖을 가리키는 경로(../ 나 C:\\ 로 시작하는 전체 경로)는 쓸 수 없어요.',
    daily: '오늘 일일노트 맨 끝에 이 파일 링크 한 줄 추가',
    dailyHelp: '기본은 꺼짐. 켜도 오늘 일일노트가 이미 있을 때만, 하루에 한 번만 추가하고 새 노트는 만들지 않아요.',
    lastExport: (time: string) => `마지막으로 내보낸 시각 ${time}`,
    neverExported: '아직 내보내지 않았어요.',
    exportNow: '지금 내보내기',
    exporting: '내보내는 중…',
    syncTitle: '동기화 점검',
    gitNone: '볼트를 버전 관리(git)하지 않아요. 점검할 것이 없어요.',
    gitOk: '볼트를 버전 관리(git)하고 있어요. 옵시디언의 작업 영역 파일은 이미 제외되어 있어요.',
    gitMissing: '볼트를 버전 관리(git)하는데, 옵시디언이 계속 바꾸는 작업 영역 파일이 제외되어 있지 않아요(충돌이 자주 생겨요).',
    gitAdd: (line: string) => `제외 목록에 추가: ${line}`,
    gitHelp: '누르면 추가할 줄을 보여 주고 확인을 받아요. 자동으로 바꾸지 않아요.',
    previewTitle: '옵시디언에 보이는 모습',
    previewHelp: '지금 할 일로 만든 내용이에요. 할 일을 바꾸면 몇 초 안에 파일에도 반영돼요.',
    noPreview: '연결하면 미리보기가 보여요.'
  },
  onboarding: {
    stepLabel: (n: number) => `${n}/3`,
    progressLabel: '진행 상황',
    skip: '건너뛰기',
    back: '이전',
    next: '다음',
    nextLater: '나중에 하고 넘어가기',
    home: '홈으로',
    privacy: '계정 없이 이 PC에만 저장돼요.',
    step1: {
      title: '무엇으로 일하세요?',
      body: '쓰는 것만 골라 주세요. 아무것도 고르지 않아도 할 일과 메모는 바로 쓸 수 있어요.',
      group: '쓰는 도구',
      mcpNote: 'MCP 서버는 나중에 Arms 화면에서 추가할 수 있어요.',
      loading: '연결할 수 있는 도구를 불러오는 중…'
    },
    step2: {
      title: '로그인만 하면 됩니다',
      body: '버튼을 누르면 브라우저나 폴더 선택 창이 열려요. 키나 비밀번호를 직접 입력하지 않아요.',
      none: '고른 도구가 없어요. 나중에 Arms 화면에서 언제든 연결할 수 있어요.',
      connect: '연결',
      connecting: '연결 중…',
      retry: '다시 연결',
      connected: '연결됨',
      list: '고른 도구'
    },
    step3: {
      title: '준비됐어요',
      body: '첫 할 일을 적어 보세요. "내일 3시", "#프로젝트", "!높음", "매주 월" 같은 말을 알아들어요.',
      inputLabel: '첫 할 일',
      added: (title: string) => `추가했어요: ${title}`,
      addedGeneric: '추가했어요. 이제 홈으로 가요.'
    }
  }
} as const
