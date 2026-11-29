// 홈 달력의 주 보기: 한 날짜에 보일 항목의 순서와 제목 글. 순수 함수만 있다.
import { addDays, parseDate } from '../tasks/dates'
import type { Task } from '../tasks/types'
import type { Ghost } from './ghosts'
import { groupDayTasks } from './day'

export interface WeekItem {
  key: string
  title: string
  /** 할 일은 'task', 앞으로의 반복 예정은 'ghost' */
  kind: 'task' | 'ghost'
  done: boolean
  /** 체크리스트 항목(앞에 ✓) */
  checklist: boolean
}

/**
 * 한 날의 항목을 보일 순서로: 시각 있는 할 일(시각순) → 시각 없는 할 일 → 끝낸 것 → 반복 예정(시각순).
 * tasks 는 그 날의 것만 넘긴다.
 */
export function weekItemsOf(tasks: readonly Task[], ghosts: readonly Ghost[]): WeekItem[] {
  const open = tasks.filter((task) => task.status !== 'done')
  const done = tasks.filter((task) => task.status === 'done')
  const { timed, untimed } = groupDayTasks(open)
  const toItem = (task: Task, isDone: boolean): WeekItem => ({ key: task.id, title: task.title, kind: 'task', done: isDone, checklist: task.routineId !== null })
  const ghostItems = [...ghosts]
    .sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'))
    .map((ghost): WeekItem => ({ key: `ghost-${ghost.id}`, title: ghost.title, kind: 'ghost', done: false, checklist: ghost.kind === 'checklist' }))
  return [...timed.map((t) => toItem(t, false)), ...untimed.map((t) => toItem(t, false)), ...done.map((t) => toItem(t, true)), ...ghostItems]
}

/** 칸에 다 안 들어가면 앞에서 max 개만 보이고 나머지는 "+N". */
export function limitItems<T>(items: readonly T[], max: number): { shown: T[]; more: number } {
  return { shown: items.slice(0, max), more: Math.max(0, items.length - max) }
}

/**
 * 좁은 카드 한 줄의 요약: 남은(끝나지 않은) 할 일 제목들(7열과 같은 순서), 남은 수, 끝낸 것만 있는지, 반복 예정 개수.
 * 끝낸 것은 제목에서 뺀다(열 버튼 이름의 개수에는 그대로 들어간다).
 */
export function summarizeDay(items: readonly WeekItem[]): { titles: string[]; remaining: number; allDone: boolean; ghosts: number } {
  const real = items.filter((item) => item.kind === 'task')
  const titles = real.filter((item) => !item.done).map((item) => item.title)
  return { titles, remaining: titles.length, allDone: titles.length === 0 && real.length > 0, ghosts: items.length - real.length }
}

/**
 * 주 제목: "11월 23일 – 29일", 달이 걸치면 "11월 30일 – 12월 6일", 해가 걸치면 "2026년 12월 28일 – 2027년 1월 3일".
 * start 는 그 주의 월요일.
 */
export function weekTitle(start: string): string {
  const a = parseDate(start)
  const b = parseDate(addDays(start, 6))
  if (a.year !== b.year) return `${a.year}년 ${a.month}월 ${a.day}일 – ${b.year}년 ${b.month}월 ${b.day}일`
  if (a.month !== b.month) return `${a.month}월 ${a.day}일 – ${b.month}월 ${b.day}일`
  return `${a.month}월 ${a.day}일 – ${b.day}일`
}
