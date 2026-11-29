// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/renderer/App'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from './backend'

// H2: 홈 달력 카드의 월/주 보기. 2026-11-25(수) 정오. 이 주는 11/23(월) ~ 11/29(일).
const m = ko.home.localCalendar
const v = ko.home.calendarView

describe('home calendar card: month / week', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 10, 25, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const open = async (view: Parameters<typeof installBackend>[0] = 'home'): Promise<HTMLElement> => {
    b = installBackend(view)
    render(<App />)
    return screen.findByRole('region', { name: ko.home.cards.calendar })
  }
  const toWeek = async (u: ReturnType<typeof user>, card: HTMLElement): Promise<void> => {
    await u.click(within(card).getByRole('button', { name: v.week }))
  }
  const column = (card: HTMLElement, date: string): HTMLElement => card.querySelector(`[data-date="${date}"]`) as HTMLElement

  it('month view starts on Monday (weekday header 월~일) and the grid is Monday-first', async () => {
    const card = await open()
    const header = Array.from(card.querySelectorAll('.grid.grid-cols-7 > span')).map((el) => el.textContent)
    expect(header.slice(0, 7)).toEqual(['월', '화', '수', '목', '금', '토', '일'])
    expect(card.querySelector('[data-date]')?.getAttribute('data-date')).toBe('2026-10-26')
  })

  it('[월 | 주] sits in the card header; 주 shows the week title and seven day columns', async () => {
    const u = user()
    const card = await open()
    const header = card.querySelector('h2')!.parentElement as HTMLElement
    const group = within(header).getByRole('group', { name: v.label })
    expect(within(group).getByRole('button', { name: v.month }).getAttribute('aria-pressed')).toBe('true')
    await toWeek(u, card)
    expect(within(group).getByRole('button', { name: v.week }).getAttribute('aria-pressed')).toBe('true')
    expect(within(card).getByText('11월 23일 – 29일')).toBeTruthy()
    expect(Array.from(card.querySelectorAll('[data-date]')).map((el) => el.getAttribute('data-date'))).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'])
    expect(column(card, '2026-11-23').textContent).toContain('월 23')
    expect(column(card, '2026-11-25').getAttribute('aria-current')).toBe('date')
  })

  it('a column lists timed tasks by time, then untimed, then done (struck through); ✓ for checklist items, dimmed ↻ for repeats', async () => {
    const u = user()
    b = installBackend('home')
    b.t.repo.create({ title: '늦은 일', date: '2026-11-25', time: '15:00' })
    b.t.repo.create({ title: '시각 없음', date: '2026-11-25' })
    b.t.repo.create({ title: '이른 일', date: '2026-11-25', time: '09:00' })
    const finished = b.t.repo.create({ title: '끝낸 일', date: '2026-11-25' })
    b.t.repo.setStatus(finished.id, 'done')
    b.routineRepo.create({ title: '아침 스트레칭', days: [0, 1, 2, 3, 4, 5, 6] }, '2026-11-25')
    b.t.repo.create({ title: '매일 점검', date: '2026-11-24', repeat: { freq: 'daily', interval: 1, anchor: '2026-11-24' } })
    render(<App />)
    const card = await screen.findByRole('region', { name: ko.home.cards.calendar })
    await toWeek(u, card)
    const today = column(card, '2026-11-25')
    await waitFor(() => expect(today.textContent).toContain('끝낸 일'))
    const lines = Array.from(today.querySelectorAll('span.truncate')).map((el) => el.textContent)
    expect(lines.indexOf('이른 일')).toBeLessThan(lines.indexOf('늦은 일'))
    expect(lines.indexOf('늦은 일')).toBeLessThan(lines.indexOf('시각 없음'))
    expect(lines.indexOf('시각 없음')).toBeLessThan(lines.indexOf('끝낸 일'))
    expect(lines.some((line) => line?.startsWith('✓ ') && line.includes('아침 스트레칭'))).toBe(true)
    const doneEl = Array.from(today.querySelectorAll('span.truncate')).find((el) => el.textContent === '끝낸 일')!
    expect(doneEl.className).toContain('line-through')
    // 내일 열에는 앞으로의 반복이 흐린 "↻ 제목"
    await waitFor(() => expect(column(card, '2026-11-26').textContent).toContain('↻ 매일 점검'))
  })

  it('more than five items: the first five and "+N"', async () => {
    const u = user()
    b = installBackend('home')
    for (let i = 1; i <= 7; i++) b.t.repo.create({ title: `일${i}`, date: '2026-11-25' })
    render(<App />)
    const card = await screen.findByRole('region', { name: ko.home.cards.calendar })
    await toWeek(u, card)
    const today = column(card, '2026-11-25')
    await waitFor(() => expect(today.textContent).toContain(v.more(2)))
    expect(Array.from(today.querySelectorAll('span.truncate'))).toHaveLength(5)
  })

  it('column buttons are named like the month cells, and a click opens the day detail (no checkboxes in the column)', async () => {
    const u = user()
    b = installBackend('home')
    b.t.repo.create({ title: '둘', date: '2026-11-26' })
    render(<App />)
    const card = await screen.findByRole('region', { name: ko.home.cards.calendar })
    await toWeek(u, card)
    const col = column(card, '2026-11-26')
    await waitFor(() => expect(col.getAttribute('aria-label')).toBe(`2026년 11월 26일 (목), ${m.dayCount(1, 0)}`))
    expect(within(col).queryByRole('checkbox')).toBeNull()
    await u.click(col)
    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect(screen.getByText('2026년 11월 26일 (목)')).toBeTruthy()
  })

  it('‹ › move a whole week; [오늘] shows only when today is out of view; week→month uses the Thursday\'s month', async () => {
    const u = user()
    const card = await open()
    await toWeek(u, card)
    expect(within(card).queryByRole('button', { name: m.today })).toBeNull()
    await u.click(within(card).getByRole('button', { name: v.nextWeek }))
    expect(within(card).getByText('11월 30일 – 12월 6일')).toBeTruthy()
    expect(within(card).getByRole('button', { name: m.today })).toBeTruthy()
    // 이 주의 목요일은 12/3 → 월 보기는 12월
    await u.click(within(card).getByRole('button', { name: v.month }))
    expect(within(card).getByText('2026년 12월')).toBeTruthy()
    await u.click(within(card).getByRole('button', { name: m.today }))
    expect(within(card).getByText('2026년 11월')).toBeTruthy()
    await u.click(within(card).getByRole('button', { name: v.week }))
    expect(within(card).getByText('11월 23일 – 29일')).toBeTruthy() // 고른 날이 없으면 오늘이 든 주
    await u.click(within(card).getByRole('button', { name: v.prevWeek }))
    expect(within(card).getByText('11월 16일 – 22일')).toBeTruthy()
  })

  it('the choice is saved and comes back; arrange mode hides the buttons', async () => {
    const u = user()
    const card = await open()
    await toWeek(u, card)
    await waitFor(() => expect(b.settingsRepo.get('home.calendarView')).toBe('week'))
    cleanup()
    render(<App />) // 같은 저장소로 다시 켠다
    const again = await screen.findByRole('region', { name: ko.home.cards.calendar })
    await waitFor(() => expect(within(again).getByText('11월 23일 – 29일')).toBeTruthy())
    expect(within(again).getByRole('button', { name: v.week }).getAttribute('aria-pressed')).toBe('true')
    cleanup()
    b.t.db.close()

    const arranging = await open('home-arrange')
    expect(within(arranging).queryByRole('button', { name: v.week })).toBeNull()
    expect(within(arranging).queryByRole('group', { name: v.label })).toBeNull()
  })

  it('in a narrow card the week is seven lines: titles joined with " · ", ↻ N, and the remaining count at the right', async () => {
    class FakeResizeObserver {
      constructor(private cb: (entries: { contentRect: { width: number } }[]) => void) {}
      observe(): void {
        this.cb([{ contentRect: { width: 300 } }])
      }
      disconnect(): void {}
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    const u = user()
    b = installBackend('home')
    b.t.repo.create({ title: '첫째', date: '2026-11-26' })
    b.t.repo.create({ title: '둘째', date: '2026-11-26' })
    b.t.repo.create({ title: '셋째', date: '2026-11-26' })
    b.t.repo.setStatus(b.t.repo.create({ title: '끝낸 일', date: '2026-11-26' }).id, 'done')
    b.t.repo.setStatus(b.t.repo.create({ title: '끝낸 하나', date: '2026-11-27' }).id, 'done')
    b.t.repo.create({ title: '매일 점검', date: '2026-11-24', repeat: { freq: 'daily', interval: 1, anchor: '2026-11-24' } })
    render(<App />)
    const card = await screen.findByRole('region', { name: ko.home.cards.calendar })
    await toWeek(u, card)
    const list = within(card).getByRole('list', { name: '11월 23일 – 29일' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(7)
    const col = column(card, '2026-11-26')
    await waitFor(() => expect(col.textContent).toContain('첫째 · 둘째 · 셋째'))
    expect(col.textContent).toContain('↻ 1')
    expect(col.querySelector('[data-remaining]')?.textContent).toBe('3')
    // 끝낸 것은 제목에서 빠지고 남은 수에도 안 센다
    expect(col.textContent).not.toContain('끝낸 일')
    // 다 끝낸 날은 '다 함', 남은 수 표시는 없다
    const day27 = column(card, '2026-11-27')
    expect(day27.textContent).toContain(v.allDone)
    expect(day27.textContent).not.toContain('끝낸 하나')
    expect(day27.querySelector('[data-remaining]')).toBeNull()
  })

  it('the calendar tab is Monday-first too', async () => {
    const u = user()
    await open()
    await u.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.calendar }))
    const screenRegion = await screen.findByRole('region', { name: ko.calendarScreen.title })
    expect(screenRegion.querySelector('[data-date]')?.getAttribute('data-date')).toBe('2026-10-26')
    const header = Array.from(screenRegion.querySelectorAll('.grid.grid-cols-7 > span')).map((el) => el.textContent)
    expect(header.slice(0, 7)).toEqual(['월', '화', '수', '목', '금', '토', '일'])
  })
})
