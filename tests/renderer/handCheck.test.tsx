// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/renderer/App'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from './backend'

// 8단계(S1·S2·S4): 실제 앱에서 값을 넣어 보고 나온 정합성. 2026-11-25(수) 정오.
const TODAY = '2026-11-25'
const t = ko.tasks

describe('S1 wording', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 10, 25, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })
  const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  it('first-run 2/3: the title is 해요체 and fits the situation (no tool chosen → 나중에 연결해도 돼요)', async () => {
    expect(ko.onboarding.step2.title).toBe('로그인만 하면 돼요')
    expect(ko.onboarding.step2.titleNone).toBe('나중에 연결해도 돼요')
    b = installBackend('welcome-2')
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: ko.onboarding.step2.titleNone })).toBeTruthy()
  })

  it('first-run 3/3 says where the first task went with the same rule', async () => {
    b = installBackend('welcome-3')
    const u = user()
    render(<App />)
    await u.type(await screen.findByLabelText(t.quickInputLabel), '오늘 첫 할 일{Enter}')
    expect(await screen.findByText('오늘 할 일로 추가했어요')).toBeTruthy()
  })

  it('the day-detail preview chip shows the real date with a small "(이 날짜)" note', async () => {
    b = installBackend('home')
    const u = user()
    render(<App />)
    await waitFor(() => expect(document.querySelector(`[data-date="${TODAY}"]`)).toBeTruthy())
    await u.click(document.querySelector(`[data-date="${TODAY}"]`) as HTMLElement)
    const dialog = await screen.findByRole('dialog')
    await u.type(within(dialog).getByLabelText(ko.home.localCalendar.addLabel), '회의')
    const chips = await within(dialog).findByRole('list', { name: t.previewLabel })
    expect(chips.textContent).toContain('오늘')
    expect(chips.textContent).toContain(t.chip.thisDate)
  })
})

it('the add notice is one rule: 오늘/내일/날짜 + "할 일로 추가했어요", 수신함·나중에 보기 — also in first-run 3/3', () => {
  expect(t.added.on('오늘')).toBe('오늘 할 일로 추가했어요')
  expect(t.added.on('11/30 (월)')).toBe('11/30 (월) 할 일로 추가했어요')
  expect(t.added.inbox).toBe('수신함에 추가했어요')
  expect(t.added.someday).toBe('나중에 보기에 추가했어요')
  expect(JSON.stringify(ko)).not.toContain('일정으로 추가했어요')
})


it('the input hint says 시각 (as the chip does), the check/cancel notices are "끝냈어요: …" and "안 하기로 했어요: …", and 반복 예정 is one name', () => {
  expect(t.parseHint).toContain('시각(3시)')
  expect(t.parseHint).not.toContain('시간(3시)')
  expect(t.undo.done('운동')).toBe('끝냈어요: 운동')
  expect(t.undo.canceled('운동')).toBe('안 하기로 했어요: 운동')
  const m = ko.home.localCalendar
  expect(m.ghostHeading).toBe(ko.calendarScreen.legend.ghost)
  expect(m.ghostCount(2)).toBe('반복 예정 2개')
  expect(m.ghostOpen('점검')).toContain('반복 예정')
  expect(JSON.stringify(ko)).not.toContain('예정(반복)')
})


describe('S2 weekday buttons start on Monday', () => {
  let b: Backend
  afterEach(() => {
    cleanup()
    b?.t.db.close()
  })

  it('the checklist form lists 월 화 수 목 금 토 일 and still saves the same day numbers', async () => {
    b = installBackend('routines')
    const u = userEvent.setup()
    render(<App />)
    const form = (await screen.findByRole('region', { name: ko.routines.manageTitle })) as HTMLElement
    const group = within(form).getByRole('group', { name: ko.routines.daysLabel })
    const names = within(group).getAllByRole('button').slice(0, 7).map((x) => x.textContent)
    expect(names).toEqual(['월', '화', '수', '목', '금', '토', '일'])
    await u.type(within(form).getByLabelText(ko.routines.nameLabel), '요일 시험')
    await u.click(within(group).getByRole('button', { name: ko.routines.weekdayLong[0] })) // 일요일 끄기
    await u.click(within(form).getByRole('button', { name: ko.routines.add }))
    await waitFor(() => expect(b.routines.create).toHaveBeenCalledWith(expect.objectContaining({ title: '요일 시험', days: [1, 2, 3, 4, 5, 6] })))
  })

  it('the repeat editor of the edit panel also lists Monday first for 매주', async () => {
    b = installBackend('today')
    b.t.repo.create({ title: '주간 일', date: TODAY, repeat: { freq: 'weekly', interval: 1, byWeekday: [1], anchor: TODAY } })
    const u = userEvent.setup()
    render(<App />)
    await u.click(await screen.findByText('주간 일'))
    const panel = await screen.findByRole('complementary', { name: t.detail.title })
    const group = within(panel).getByRole('group', { name: t.detail.repeatEdit.weekdaysLabel })
    expect(within(group).getAllByRole('button').map((x) => x.textContent)).toEqual(['월', '화', '수', '목', '금', '토', '일'])
  })
})

describe('S4 view headers, 안 하기로 함 rows, edit panel footer', () => {
  let b: Backend
  afterEach(() => {
    cleanup()
    b?.t.db.close()
  })

  it.each([['inbox'], ['upcoming'], ['someday'], ['done']] as const)('%s: the header is the title plus one short line (no second explanation line)', async (view) => {
    b = installBackend(view)
    render(<App />)
    const h1 = await screen.findByRole('heading', { level: 1, name: t.views[view] })
    const section = h1.closest('section') as HTMLElement
    expect(within(section).getByText(t.subtitles[view])).toBeTruthy()
    expect(section.querySelectorAll('p.text-xs.text-muted.mb-3')).toHaveLength(0)
    expect((t as unknown as Record<string, unknown>).hints).toBeUndefined()
  })

  it('choosing 안 하기로 함 in the done view changes the header line too, and its rows have one [다시 열기] button', async () => {
    b = installBackend('done')
    const task = b.t.repo.create({ title: '안 한 일', date: TODAY })
    b.t.repo.setStatus(task.id, 'canceled')
    const u = userEvent.setup()
    render(<App />)
    await u.click(await screen.findByRole('button', { name: t.doneFilter.canceled }))
    expect(await screen.findByText(t.subtitles.canceled)).toBeTruthy()
    expect(screen.queryByText(t.subtitles.done)).toBeNull()
    expect(screen.getByRole('button', { name: t.reopenLabel('안 한 일') }).className).not.toContain('opacity-0') // 늘 보임
    expect(screen.queryByRole('button', { name: ko.rowMenu.more('안 한 일') })).toBeNull() // ⋯ 없음
  })

  it('the edit panel footer is built to fit 320px on one line: five compact buttons, delete at the right end', async () => {
    b = installBackend('today')
    b.t.repo.create({ title: '한 줄 시험', date: TODAY })
    const u = userEvent.setup()
    render(<App />)
    await u.click(await screen.findByText('한 줄 시험'))
    const panel = await screen.findByRole('complementary', { name: t.detail.title })
    const save = within(panel).getByRole('button', { name: t.detail.save })
    const row = save.parentElement as HTMLElement
    const names = Array.from(row.querySelectorAll('button')).map((x) => x.textContent)
    expect(names).toEqual([t.detail.save, t.detail.close, t.detail.moveToSomeday, t.detail.cancelTask, t.detail.remove])
    for (const button of Array.from(row.querySelectorAll('button'))) expect(button.className).toContain('text-[13px]')
    expect(within(row).getByRole('button', { name: t.detail.remove }).className).toContain('ml-auto')
  })
})

describe('S3 the home 오늘 할 일 card: no date means today', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 10, 25, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })
  const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  it('"장보기 우유" on the card is saved for today, shows in the card list at once, and the inbox stays as it was', async () => {
    b = installBackend('home')
    const u = user()
    render(<App />)
    const card = await screen.findByRole('region', { name: ko.home.cards.todo })
    const input = within(card).getByLabelText(t.quickInputLabel)
    await u.type(input, '장보기 우유')
    const chips = await within(card).findByRole('list', { name: t.previewLabel })
    expect(chips.textContent).toContain('오늘')
    expect(chips.textContent).not.toContain(t.chip.thisDate) // 이 카드에서는 기본이 당연해서 작은 표시를 붙이지 않는다
    await u.keyboard('{Enter}')
    expect(await within(card).findByText('장보기 우유')).toBeTruthy()
    const saved = b.t.repo.listRange(TODAY, TODAY).find((x) => x.title === '장보기 우유')
    expect(saved).toMatchObject({ date: TODAY, bucket: 'scheduled' })
    expect(b.t.repo.listView('inbox', TODAY)).toHaveLength(0)
    expect(within(card).queryByRole('status')).toBeNull() // 보이는 목록에 나타났으니 안내 없음
  })

  it('"내일 회의" on the card still goes to tomorrow, with the notice', async () => {
    b = installBackend('home')
    const u = user()
    render(<App />)
    const card = await screen.findByRole('region', { name: ko.home.cards.todo })
    await u.type(within(card).getByLabelText(t.quickInputLabel), '내일 회의{Enter}')
    expect(await within(card).findByText('내일 할 일로 추가했어요')).toBeTruthy()
    expect(b.t.repo.listRange('2026-11-26', '2026-11-26').some((x) => x.title === '회의')).toBe(true)
  })

  it('the tasks tab input is unchanged: "장보기" without a date goes to the inbox', async () => {
    b = installBackend('today')
    const u = user()
    render(<App />)
    await u.type(await screen.findByLabelText(t.quickInputLabel), '장보기{Enter}')
    await waitFor(() => expect(b.t.repo.listView('inbox', TODAY).map((x) => x.title)).toEqual(['장보기']))
  })
})
