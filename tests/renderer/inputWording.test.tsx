// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/renderer/App'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from './backend'

// U2: 같은 동작은 같은 안내 글. 할 일 입력은 날짜가 정해지지 않은 칸 모두 같은 문장(날짜 상세만 다름), 메모 입력은 세 곳 모두 같다.
const TODAY = '2026-11-25'
const RULE = '할 일 추가 · 예: 내일 3시 보고서 #업무'

describe('input placeholders', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 25, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })

  const placeholderOf = (label: string, root: HTMLElement | typeof document.body = document.body): string => (within(root as HTMLElement).getByLabelText(label) as HTMLInputElement).placeholder

  it('task inputs: home card and tasks tab share one sentence; the day dialog differs only by its default date', async () => {
    expect(ko.tasks.quickInputPlaceholder).toBe(RULE)
    b = installBackend('home')
    render(<App />)
    const card = await screen.findByRole('region', { name: ko.home.cards.todo })
    expect(placeholderOf(ko.tasks.quickInputLabel, card)).toBe(RULE)
    cleanup()
    b.t.db.close()

    b = installBackend('today')
    render(<App />)
    await screen.findByRole('heading', { level: 1 })
    expect(placeholderOf(ko.tasks.quickInputLabel)).toBe(RULE)
    expect(ko.home.localCalendar.addPlaceholder).toBe('할 일 추가 · 예: 3시 회의')
  })

  it('the day detail uses the day sentence', async () => {
    b = installBackend('home')
    render(<App />)
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await waitFor(() => expect(document.querySelector(`[data-date="${TODAY}"]`)).toBeTruthy())
    await user.click(document.querySelector(`[data-date="${TODAY}"]`) as HTMLElement)
    const dialog = await screen.findByRole('dialog')
    expect(placeholderOf(ko.home.localCalendar.addLabel, dialog)).toBe(ko.home.localCalendar.addPlaceholder)
  })

  it('memo inputs: the memo card, the memos screen and the pie quick memo all say "메모 추가"', async () => {
    b = installBackend('home')
    render(<App />)
    const card = await screen.findByRole('region', { name: ko.home.cards.memo })
    expect(placeholderOf(ko.home.memo.quickLabel, card)).toBe('메모 추가')
    expect(ko.home.dialogs.memoPlaceholder).toBe('메모 추가')
    cleanup()
    b.t.db.close()

    b = installBackend('memos')
    render(<App />)
    expect((await screen.findByLabelText(ko.memos.newLabel) as HTMLTextAreaElement).placeholder).toBe('메모 추가')
  })
})

it('the checklist item input names itself', () => {
  expect(ko.routines.namePlaceholder).toBe('체크리스트 항목 추가 · 예: 아침 스트레칭')
})
