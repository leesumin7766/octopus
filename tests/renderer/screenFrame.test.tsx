// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/renderer/App'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from './backend'
import { fakeArm } from '../arms/helpers'

// U3: 모든 탭의 화면 제목(보이는 h1), 할 일 편집 패널의 틀, 들어온 할 일 행의 배치, 달력 탭의 입력칸과 범례.
describe('screen frame', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })

  const nav = (name: string) => within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name })

  it.each([
    ['tasks', ko.nav.tasks, ko.tasks.views.today],
    ['calendar', ko.nav.calendar, ko.calendarScreen.title],
    ['routines', ko.nav.routines, ko.routines.title],
    ['memos', ko.nav.memos, ko.memos.title],
    ['settings', ko.nav.settings, ko.settings.title]
  ])('%s has a visible h1 (not sr-only) with the screen name', async (_id, navName, heading) => {
    b = installBackend('home')
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await screen.findByRole('region', { name: ko.home.cards.todo })
    await user.click(nav(navName))
    const h1 = await screen.findByRole('heading', { level: 1, name: heading })
    expect(h1.className).not.toContain('sr-only')
  })

  it('the checklist screen: h1 "체크리스트" with an h2 "오늘" under it', async () => {
    b = installBackend('routines')
    render(<App />)
    await screen.findByRole('heading', { level: 1, name: ko.routines.title })
    expect(screen.getByRole('heading', { level: 2, name: ko.routines.todayTitle })).toBeTruthy()
  })
})

describe('task edit panel frame', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })

  it('has a title row with ✕ 닫기 and the save/close/someday/cancel/delete row inside the panel, in that order', async () => {
    b = installBackend('today')
    b.t.repo.create({ title: '패널 일', date: '2026-03-10' })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(await screen.findByText('패널 일'))
    const panel = await screen.findByRole('complementary', { name: ko.tasks.detail.title })
    expect(within(panel).getByRole('heading', { level: 2, name: ko.tasks.detail.heading })).toBeTruthy()
    const names = within(panel).getAllByRole('button').map((x) => x.getAttribute('aria-label') ?? x.textContent)
    expect(names[0]).toBe(ko.tasks.detail.close) // ✕
    const d = ko.tasks.detail
    const footer = names.slice(names.indexOf(d.save))
    expect(footer.slice(0, 5)).toEqual([d.save, d.close, d.moveToSomeday, d.cancelTask, d.remove])
  })

  it('✕ goes through the same leave check as [닫기]: with unsaved edits it asks first', async () => {
    b = installBackend('today')
    b.t.repo.create({ title: '쓰던 일', date: '2026-03-10' })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(await screen.findByText('쓰던 일'))
    const panel = await screen.findByRole('complementary', { name: ko.tasks.detail.title })
    await user.type(within(panel).getByLabelText(ko.tasks.detail.titleField), ' 고침')
    await user.click(within(panel).getAllByRole('button', { name: ko.tasks.detail.close })[0])
    expect(await screen.findByText(ko.home.localCalendar.editDiscardTitle)).toBeTruthy()
    expect(screen.getByRole('complementary', { name: ko.tasks.detail.title })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: ko.home.localCalendar.discardNo }))
    // 고친 게 없으면 바로 닫힌다
    cleanup()
    b.t.db.close()
    b = installBackend('today')
    b.t.repo.create({ title: '그냥 닫을 일', date: '2026-03-10' })
    render(<App />)
    await user.click(await screen.findByText('그냥 닫을 일'))
    const again = await screen.findByRole('complementary', { name: ko.tasks.detail.title })
    await user.click(within(again).getAllByRole('button', { name: ko.tasks.detail.close })[0])
    await waitFor(() => expect(screen.queryByRole('complementary', { name: ko.tasks.detail.title })).toBeNull())
  })
})

describe('incoming tasks rows', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })

  it('every row has the same button order (원본 열기 only when there is a link): 무시 then 수신함에 추가; the header has 전체 무시 then 전체 추가', async () => {
    b = installBackend('inbox')
    b.armManager.register(fakeArm({ manifest: { id: 'example', name: '예시 Arm' } }))
    b.candidateRepo.add('example', { ref: 'r1', title: '링크 있는 것', url: 'https://example.com/1' })
    b.candidateRepo.add('example', { ref: 'r2', title: '링크 없는 것' })
    render(<App />)
    const section = await screen.findByRole('region', { name: ko.tasks.candidates.title(2) })
    const rows = within(section).getAllByRole('listitem')
    const order = (row: HTMLElement): string[] => within(row).getAllByRole('button').map((x) => x.textContent ?? '')
    const t = ko.tasks.candidates
    expect(order(rows[0])).toEqual([t.openSource, t.dismiss, t.accept])
    expect(order(rows[1])).toEqual([t.dismiss, t.accept])
    const header = within(section).getAllByRole('button').slice(0, 2).map((x) => x.textContent)
    expect(header).toEqual([t.dismissAll, t.acceptAll])
  })
})

describe('calendar tab', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })

  it('explains the month marks in a legend and the day input shows its hint', async () => {
    b = installBackend('home')
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await screen.findByRole('region', { name: ko.home.cards.todo })
    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.calendar }))
    const legend = await screen.findByLabelText(ko.calendarScreen.legend.label)
    for (const word of Object.values(ko.calendarScreen.legend).filter((w) => w !== ko.calendarScreen.legend.label)) expect(legend.textContent).toContain(word)
    expect(legend.textContent).toContain(`${ko.calendarScreen.ghostMark} ${ko.calendarScreen.legend.ghost}`)
    const input = screen.getByLabelText(ko.home.localCalendar.addLabel) as HTMLInputElement
    expect(input.placeholder).toBe(ko.home.localCalendar.addPlaceholder)
  })
})

describe('calendar tab: repeat marks', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })

  it('a future repeat shows the same ↻ mark in the day cell as in the legend (and not ○)', async () => {
    b = installBackend('home')
    b.t.repo.create({ title: '매일 하는 일', date: '2026-03-10', repeat: { freq: 'daily', interval: 1 } })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await screen.findByRole('region', { name: ko.home.cards.todo })
    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.calendar }))
    const legend = await screen.findByLabelText(ko.calendarScreen.legend.label)
    expect(legend.textContent).toContain(ko.calendarScreen.ghostMark)
    await waitFor(() => expect(document.querySelector('[data-date="2026-03-15"]')?.textContent).toContain(ko.calendarScreen.ghostMark))
    expect(document.querySelector('[data-date="2026-03-15"]')?.textContent).not.toContain('○')
  })
})

describe('quick input: past date warning', () => {
  let b: Backend
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })

  const open = async (): Promise<ReturnType<typeof userEvent.setup>> => {
    // 2026-11-29 는 일요일: "이번주 수"는 이 주(월~일) 안의 지난 수요일(11-25)이다.
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 10, 29, 12, 0, 0))
    b = installBackend('today')
    render(<App />)
    return userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  }

  it('Sunday "이번주 수 회의" shows 지난 날짜 and still saves on that date', async () => {
    const user = await open()
    const input = await screen.findByLabelText(ko.tasks.quickInputLabel)
    await user.type(input, '이번주 수 회의')
    const chips = await screen.findByRole('list', { name: ko.tasks.previewLabel })
    expect(within(chips).getByText(ko.tasks.chip.pastDate).className).toContain('text-warn')
    await user.keyboard('{Enter}')
    await waitFor(() => expect(b.t.repo.listRange('2026-11-01', '2026-11-30').some((t) => t.title === '회의' && t.date === '2026-11-25')).toBe(true))
  })

  it('today and future dates, and no date, show no warning', async () => {
    const user = await open()
    const input = await screen.findByLabelText(ko.tasks.quickInputLabel)
    for (const text of ['오늘 회의', '내일 회의', '이번주 일 회의', '회의']) {
      await user.clear(input)
      await user.type(input, text)
      await screen.findByText(ko.tasks.parsedLabel)
      await waitFor(() => expect(screen.queryByText(ko.tasks.chip.pastDate)).toBeNull())
    }
  })
})
