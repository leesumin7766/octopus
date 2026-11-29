import { useMemo, useState, type ReactNode } from 'react'
import { countByDate } from '../../../shared/calendar/day'
import { limitItems, summarizeDay, weekItemsOf, weekTitle, type WeekItem } from '../../../shared/calendar/week'
import { gridRange, monthGridDates, monthOf, monthOfWeek, shiftMonth, shiftWeek, weekDates, weekStart, type MonthRef } from '../../../shared/calendar/month'
import type { CalendarToday } from '../../../shared/calendar/types'
import type { CalendarView } from '../../../shared/settings/schema'
import { ko } from '../../i18n/ko'
import { SaveFailedNotice } from '../../settings/SaveFailedNotice'
import { useSetting } from '../../settings/useSetting'
import { Icon } from '../../ui/Icon'
import { useNarrowerThan } from '../../ui/useNarrowerThan'
import { CardActions, cardActionClass } from '../CardFrame'
import { formatDayTitle, formatMonthTitle } from '../calendar/format'
import { useGhosts } from '../calendar/useGhosts'
import { useTasksInRange } from '../calendar/useTasksInRange'
import { countGhosts } from '../../../shared/calendar/ghosts'

const c = ko.home.calendar
const m = ko.home.localCalendar
const v = ko.home.calendarView

/** 카드 폭이 이 값(px)보다 좁으면 주 보기를 7줄 목록으로 보인다. */
export const WEEK_COLUMNS_MIN_PX = 420
/** 주 보기 한 열에 보이는 항목 수(나머지는 "+N") */
export const WEEK_COLUMN_MAX_ITEMS = 5

interface CalendarCardProps {
  /** Google 상태(아직 읽기 전이면 null). 달력 자체는 이것과 상관없이 보인다. */
  calendar: CalendarToday | null
  /** 바뀌면 할 일 수를 다시 읽는다(추가·완료 등 데이터가 바뀐 뒤) */
  refreshKey: number
  /** 오늘(로컬 날짜, YYYY-MM-DD) */
  today: string
  /** 마지막으로 고른 날짜(상세를 닫아도 남는다). 칸에 선택 표시를 한다. */
  selectedDay: string | null
  /** 날짜 칸(열)을 누르면: 날짜 상세를 연다 */
  onOpenDay: (date: string) => void
  onReconnect: () => void
}

const pad2 = (n: number): string => String(n).padStart(2, '0')

const arrowClass = 'flex size-6 items-center justify-center rounded-md text-muted hover:bg-black/5'

/**
 * 캘린더 카드: 월간 달력 또는 한 주(월~일) 보기(로컬 할 일의 날짜별 보기)와 아래 한 줄의 Google 상태.
 * [월 | 주] 는 카드 머리 오른쪽에 있고 고른 보기는 설정에 저장된다. 주 보기에서도 체크·편집은 없고, 열을 누르면 날짜 상세가 열린다.
 * Google 이 없거나 실패해도 달력은 그대로 보이고 쓸 수 있다.
 */
export function CalendarCard({ calendar, refreshKey, today, selectedDay, onOpenDay, onReconnect }: CalendarCardProps) {
  const setting = useSetting('home.calendarView')
  const view: CalendarView = setting.value ?? 'month'
  const [shown, setShown] = useState<MonthRef>(() => monthOf(today))
  /** 주 보기에서 보는 주의 월요일 */
  const [weekOf, setWeekOf] = useState<string>(() => weekStart(today))
  const [rootRef, narrowCard] = useNarrowerThan(WEEK_COLUMNS_MIN_PX)

  const cells = useMemo(() => monthGridDates(shown), [shown])
  const days = useMemo(() => weekDates(weekOf), [weekOf])
  const range = view === 'week' ? { from: days[0], to: days[6] } : gridRange(shown)
  // 갱신 신호나 오늘 날짜가 바뀌면 같은 구간을 다시 읽는다(자정 경과 포함).
  const { state, retry } = useTasksInRange(range.from, range.to, `${refreshKey}|${today}`)
  const tasks = state.status === 'ready' ? state.tasks : null
  const counts = useMemo(() => (tasks ? countByDate(tasks) : null), [tasks])
  // 앞으로의 반복 회차(저장하지 않고 계산만 한 것)는 흐린 표시로만 보인다.
  const ghosts = useGhosts(range.from, range.to, `${refreshKey}|${today}`, tasks)
  const ghostCounts = useMemo(() => countGhosts(ghosts), [ghosts])
  const monthKey = `${shown.year}-${pad2(shown.month)}`

  function switchTo(next: CalendarView): void {
    if (next === view) return
    if (next === 'week') setWeekOf(weekStart(selectedDay ?? today)) // 고른 날(없으면 오늘)이 든 주
    else setShown(monthOfWeek(weekOf)) // 그 주 목요일이 든 달
    setting.setLocal(next)
    setting.persist(next)
  }

  const todayVisible = view === 'week' ? days.includes(today) : cells.some((date) => date === today && date.startsWith(monthKey))
  const title = view === 'week' ? weekTitle(weekOf) : formatMonthTitle(shown)
  const move = (delta: number): void => (view === 'week' ? setWeekOf((w) => shiftWeek(w, delta)) : setShown((s) => shiftMonth(s, delta)))
  const goToday = (): void => (view === 'week' ? setWeekOf(weekStart(today)) : setShown(monthOf(today)))

  /** 날짜 칸(열)의 접근성 이름: "11월 23일 (월), 할 일 3개, 완료 1개, 반복 예정 1개" 형식(월·주 보기 같음). */
  function labelOf(date: string): string {
    const count = counts?.get(date)
    const ghostCount = ghostCounts.get(date) ?? 0
    const real = count ? `${formatDayTitle(date, today)}, ${m.dayCount(count.total, count.done)}` : formatDayTitle(date, today)
    const base = ghostCount > 0 ? `${real}, ${m.ghostCount(ghostCount)}` : real
    return date === selectedDay ? `${base}, ${m.selectedMark}` : base
  }

  const tasksOn = (date: string) => (tasks ?? []).filter((task) => task.date === date)
  const itemsOn = (date: string): WeekItem[] =>
    weekItemsOf(
      tasksOn(date),
      ghosts.filter((ghost) => ghost.date === date)
    )
  const googleCount = calendar !== null && calendar.configured && calendar.status.state === 'on' ? calendar.events.length : null

  return (
    <div ref={rootRef} className="flex min-h-0 flex-1 flex-col gap-2">
      <CardActions>
        <div role="group" aria-label={v.label} className="flex overflow-hidden rounded-md border border-line-strong text-[13px]">
          {(['month', 'week'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => switchTo(option)}
              className={`px-2 py-0.5 ${view === option ? 'bg-accent-soft font-semibold text-accent-strong' : 'text-muted hover:bg-black/5'}`}
            >
              {option === 'month' ? v.month : v.week}
            </button>
          ))}
        </div>
      </CardActions>

      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label={view === 'week' ? v.prevWeek : m.prevMonth} onClick={() => move(-1)} className={arrowClass}>
          <Icon name="prev" size={16} />
        </button>
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-sm font-semibold">{title}</p>
          {!todayVisible && (
            <button type="button" onClick={goToday} className={`${cardActionClass} text-accent`}>
              {m.today}
            </button>
          )}
        </div>
        <button type="button" aria-label={view === 'week' ? v.nextWeek : m.nextMonth} onClick={() => move(1)} className={arrowClass}>
          <Icon name="next" size={16} />
        </button>
      </div>

      {setting.saveFailed && <SaveFailedNotice onRetry={setting.retry} saving={setting.saving} />}

      {state.status === 'error' && (
        <div className="flex items-center gap-2 text-xs text-danger">
          <span>{m.countsFailed}</span>
          <button type="button" onClick={retry} className="min-h-7 rounded-md border border-line bg-white px-2 text-ink hover:bg-black/5">
            {m.retry}
          </button>
        </div>
      )}

      {view === 'month' ? (
        <div className="grid grid-cols-7 gap-0.5 text-center text-[10px]">
          {ko.tasks.weekdaysMonFirst.map((weekday) => (
            <span key={weekday} className="leading-4 text-muted">
              {weekday}
            </span>
          ))}
          {cells.map((date) => {
            const inMonth = date.startsWith(monthKey)
            const isToday = date === today
            const isSelected = date === selectedDay
            const count = counts?.get(date)
            const ghostCount = ghostCounts.get(date) ?? 0
            return (
              <button
                key={date}
                type="button"
                data-date={date}
                aria-current={isToday ? 'date' : undefined}
                aria-pressed={isSelected ? true : undefined}
                aria-label={labelOf(date)}
                onClick={() => onOpenDay(date)}
                className={`relative flex h-6 items-center justify-center rounded-md border text-xs hover:bg-black/5 ${
                  isSelected ? 'bg-accent-soft ring-2 ring-accent' : ''
                } ${isToday ? 'border-accent font-bold text-accent-strong' : 'border-transparent'} ${inMonth ? 'text-ink' : 'text-faint'}`}
              >
                <span>{Number(date.slice(8))}</span>
                {ghostCount > 0 && <span aria-hidden="true" className="absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent/30" />}
                {count && (
                  <span aria-hidden="true" className="absolute right-0.5 top-0 text-[9px] leading-none text-accent-strong">
                    {count.total}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      ) : narrowCard ? (
        <ul aria-label={title} className="flex flex-col">
          {days.map((date, index) => {
            const summary = summarizeDay(itemsOn(date))
            const isToday = date === today
            return (
              <li key={date}>
                <button
                  type="button"
                  data-date={date}
                  aria-current={isToday ? 'date' : undefined}
                  aria-pressed={date === selectedDay ? true : undefined}
                  aria-label={labelOf(date)}
                  onClick={() => onOpenDay(date)}
                  className={`flex w-full min-w-0 items-baseline gap-1.5 rounded-md px-2 py-0.5 text-left text-[12px] leading-5 hover:bg-black/5 ${
                    isToday ? 'bg-accent-soft' : ''
                  } ${date === selectedDay ? 'ring-1 ring-accent' : ''}`}
                >
                  <span className={`w-9 shrink-0 font-semibold ${isToday ? 'text-accent-strong' : 'text-ink'}`}>
                    {ko.tasks.weekdaysMonFirst[index]} {Number(date.slice(8))}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-ink-2">
                    {summary.titles.join(' · ')}
                    {summary.allDone && <span className="text-muted">{v.allDone}</span>}
                    {isToday && googleCount !== null && (
                      <span className="text-muted">
                        {summary.titles.length > 0 || summary.allDone ? ' · ' : ''}
                        {v.google(googleCount)}
                      </span>
                    )}
                  </span>
                  {summary.ghosts > 0 && <span className="shrink-0 text-faint">{v.ghostCount(summary.ghosts)}</span>}
                  {summary.remaining > 0 && (
                    <span data-remaining={summary.remaining} className="w-4 shrink-0 text-right text-[11px] text-accent-strong">
                      {summary.remaining}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-7 gap-1">
          {days.map((date, index) => {
            const isToday = date === today
            const { shown: visible, more } = limitItems(itemsOn(date), WEEK_COLUMN_MAX_ITEMS)
            return (
              <button
                key={date}
                type="button"
                data-date={date}
                aria-current={isToday ? 'date' : undefined}
                aria-pressed={date === selectedDay ? true : undefined}
                aria-label={labelOf(date)}
                onClick={() => onOpenDay(date)}
                className={`flex min-w-0 flex-col items-stretch gap-0.5 rounded-md border p-1 text-left hover:bg-black/5 ${
                  isToday ? 'border-accent' : 'border-line'
                } ${date === selectedDay ? 'bg-accent-soft' : ''}`}
              >
                <span className={`text-[11px] font-semibold ${isToday ? 'text-accent-strong' : 'text-muted'}`}>
                  {ko.tasks.weekdaysMonFirst[index]} {Number(date.slice(8))}
                </span>
                {visible.map((item) => (
                  <span
                    key={item.key}
                    className={`block truncate text-[11px] leading-tight ${
                      item.kind === 'ghost' ? 'text-faint' : item.done ? 'text-faint line-through' : 'text-ink'
                    }`}
                  >
                    {item.kind === 'ghost' ? `${v.ghostMark} ` : item.checklist ? `${v.checklistMark} ` : ''}
                    {item.title}
                  </span>
                ))}
                {more > 0 && <span className="text-[11px] text-muted">{v.more(more)}</span>}
                {isToday && googleCount !== null && <span className="mt-auto text-[10px] text-muted">{v.google(googleCount)}</span>}
              </button>
            )
          })}
        </div>
      )}

      {googleLine(calendar, onReconnect, view === 'week')}
    </div>
  )
}

/**
 * 카드 아래 한 줄: Google 이 연결돼 있거나 연결이 끊겼을 때만 보인다.
 * 연결하지 않았거나 준비 중이면 아무것도 쓰지 않는다(연결은 Arms 화면에서). 달력을 가리지 않는다.
 * 주 보기에서는 정상일 때의 개수를 오늘 열에 보이므로 이 줄은 오류일 때만 쓴다.
 */
function googleLine(calendar: CalendarToday | null, onReconnect: () => void, hideCount: boolean): ReactNode {
  if (calendar === null || !calendar.configured) return null
  const line = (children: ReactNode): ReactNode => <div className="mt-auto border-t border-line pt-1.5 text-[11px]">{children}</div>
  switch (calendar.status.state) {
    case 'error':
      return line(
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-danger">
            {calendar.status.reason}
          </p>
          <button type="button" onClick={onReconnect} className="min-h-7 rounded-md bg-accent px-2 font-semibold text-white hover:bg-accent-strong">
            {c.reconnect}
          </button>
        </div>
      )
    case 'on':
      return hideCount ? null : line(<p className="text-muted">{m.googleTodayCount(calendar.events.length)}</p>)
    default:
      return null
  }
}
