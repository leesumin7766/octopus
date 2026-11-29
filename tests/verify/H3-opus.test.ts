// @vitest-environment jsdom
/// <reference lib="dom" />
/// <reference path="../../src/renderer/global.d.ts" />
// H3 독립 검증(Opus): 메모로 만든 할 일은 첫 줄에 날짜가 없으면 오늘, 있으면 그 날짜. 알림은 간 곳을 말하고, 홈 '오늘 할 일'에 보인다.
import { createElement, type ComponentType } from 'react'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from '../renderer/backend'

const TODAY = '2026-11-26' // 목
const t = ko.memos

let App: ComponentType
beforeAll(async () => {
  const p = '../../src/renderer/App'
  App = (await import(p)).App
})

let b: Backend
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 26, 12, 0, 0))
})
afterEach(() => {
  cleanup()
  b.t.db.close()
  vi.useRealTimers()
})

describe('H3 (Opus) where a memo-made task lands (repository)', () => {
  it.each([
    ['치과 예약 전화\n두 번째 줄 설명', TODAY, '치과 예약 전화'],
    ['내일 보고서 제출', '2026-11-27', '보고서 제출'],
    ['금 회식 장소 정하기', '2026-11-27', '회식 장소 정하기'],
    ['12/25 선물 사기', '2026-12-25', '선물 사기']
  ])('%s → %s', (body, date, title) => {
    b = installBackend('memos')
    const memo = b.memoRepo.create(body)
    const { task } = b.memoRepo.toTask(memo.id, TODAY)
    expect(task.date).toBe(date)
    expect(task.title).toBe(title)
    expect(task.bucket).not.toBe('inbox')
  })

  it('a memo already turned into a task cannot be turned again (unchanged rule)', () => {
    b = installBackend('memos')
    const memo = b.memoRepo.create('한 번만')
    b.memoRepo.toTask(memo.id, TODAY)
    expect(() => b.memoRepo.toTask(memo.id, TODAY)).toThrow()
  })
})

describe('H3 (Opus) on screen', () => {
  async function makeFromMemo(body: string): Promise<ReturnType<typeof userEvent.setup>> {
    b = installBackend('memos')
    b.memoRepo.create(body)
    const user = userEvent.setup()
    render(createElement(App))
    const list = await screen.findByRole('region', { name: t.listLabel })
    await user.click(await within(list).findByRole('button', { name: t.toTask }))
    return user
  }

  it('an undated memo: the notice says 오늘 and the task appears on the home 오늘 할 일 card', async () => {
    const user = await makeFromMemo('세금 계산서 확인')
    expect(await screen.findByText(t.madeTaskAt('오늘'))).toBeTruthy()
    expect(screen.queryByText(t.madeTask)).toBeNull()
    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.home }))
    const card = await screen.findByRole('region', { name: ko.home.cards.todo })
    await waitFor(() => expect(within(card).getByText('세금 계산서 확인')).toBeTruthy())
  })

  it('a dated memo: the notice names that day, not 오늘', async () => {
    await makeFromMemo('12/1 정기 점검')
    const notice = await screen.findByText(/할 일로 만들었어요/)
    expect(notice.textContent).toContain('12/1 (화)')
    expect(notice.textContent).not.toContain('오늘')
  })
})
