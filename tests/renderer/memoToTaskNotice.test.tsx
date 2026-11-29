// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/renderer/App'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from './backend'

// H3: 메모 → 할 일. 날짜가 없으면 오늘 할 일로, 알림은 간 곳을 말한다. 2026-11-25(수) 정오.
const t = ko.memos

describe('memo → task notice says where the task went', () => {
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

  async function make(body: string): Promise<ReturnType<typeof userEvent.setup>> {
    b = installBackend('memos')
    b.memoRepo.create(body)
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    const list = await screen.findByRole('region', { name: t.listLabel })
    await user.click(await within(list).findByRole('button', { name: t.toTask }))
    return user
  }

  it('no date in the first line → "오늘 할 일로 만들었어요", and the task is on the home 오늘 할 일 card', async () => {
    const user = await make('치과 예약 전화')
    expect(await screen.findByText(t.madeTaskAt('오늘'))).toBeTruthy()
    expect(t.madeTaskAt('오늘')).toBe('오늘 할 일로 만들었어요')
    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.home }))
    const card = await screen.findByRole('region', { name: ko.home.cards.todo })
    expect(await within(card).findByText('치과 예약 전화')).toBeTruthy()
  })

  it('"내일 …" → "내일 할 일로 만들었어요"; a later date uses the shared date words ("12/1 (화)")', async () => {
    await make('내일 보고서 제출')
    expect(await screen.findByText('내일 할 일로 만들었어요')).toBeTruthy()
    cleanup()
    b.t.db.close()
    await make('12/1 회의')
    expect(await screen.findByText('12/1 (화) 할 일로 만들었어요')).toBeTruthy()
  })

  it('[보기] still goes to that task', async () => {
    const user = await make('보기 확인용')
    await user.click(await screen.findByRole('button', { name: t.madeTaskView }))
    expect(await screen.findByRole('complementary', { name: ko.tasks.detail.title })).toBeTruthy()
  })
})

it('the inbox and someday messages are spelled out in ko', () => {
  expect(t.madeTaskInbox).toBe('수신함에 할 일로 만들었어요')
  expect(t.madeTaskSomeday).toBe('나중에 할 일로 만들었어요')
})
