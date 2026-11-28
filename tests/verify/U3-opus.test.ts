// @vitest-environment jsdom
/// <reference lib="dom" />
/// <reference path="../../src/renderer/global.d.ts" />
// U3 독립 검증(Opus): 화면 틀. 모든 탭에 보이는 제목, 할 일 편집 패널의 위 ✕·아래 버튼 줄, 달력 탭 범례·입력 안내.
import { createElement, type ComponentType } from 'react'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from '../renderer/backend'

const TODAY = '2026-11-26'
const d = ko.tasks.detail
const h = ko.home.localCalendar

let App: ComponentType
beforeAll(async () => {
  const p = '../../src/renderer/App'
  App = (await import(p)).App
})

let b: Backend
let user: ReturnType<typeof userEvent.setup>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 26, 12, 0, 0))
  b = installBackend('home')
  user = userEvent.setup()
})
afterEach(() => {
  cleanup()
  b.t.db.close()
  vi.useRealTimers()
})

async function openHome(): Promise<void> {
  render(createElement(App))
  await screen.findByRole('region', { name: ko.home.cards.todo })
}
async function goTo(label: string): Promise<void> {
  await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: label }))
}
const isHidden = (el: Element): boolean => /\bsr-only\b/.test(el.className)
const panel = (): HTMLElement => screen.getByRole('complementary', { name: d.title })

describe('U3 (Opus) every tab has a visible title', () => {
  it.each([
    ['tasks', ko.nav.tasks],
    ['calendar', ko.nav.calendar],
    ['checklist', ko.nav.routines],
    ['memos', ko.nav.memos],
    ['arms', ko.nav.arms],
    ['settings', ko.nav.settings]
  ])('%s: exactly one visible h1', async (_name, label) => {
    await openHome()
    await goTo(label)
    await waitFor(() => expect(document.querySelectorAll('h1').length).toBeGreaterThan(0))
    const visible = Array.from(document.querySelectorAll('h1')).filter((el) => !isHidden(el))
    expect(visible.length).toBe(1)
    expect(visible[0].textContent?.trim()).not.toBe('')
  })

  it('checklist: the tab title is "체크리스트" and today is a section under it', async () => {
    await openHome()
    await goTo(ko.nav.routines)
    expect(await screen.findByRole('heading', { level: 1, name: '체크리스트' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: '오늘' })).toBeTruthy()
  })
})

describe('U3 (Opus) task edit panel', () => {
  async function openDetail(title: string): Promise<void> {
    await openHome()
    await goTo(ko.nav.tasks)
    await user.click(await screen.findByText(title))
    await screen.findByRole('complementary', { name: d.title })
  }

  it('has a title row with ✕ and one footer with save/close/someday/cancel/remove in that order', async () => {
    b.t.repo.create({ title: '보통 일', date: TODAY })
    await openDetail('보통 일')
    const p = panel()
    expect(within(p).getByRole('heading', { name: '할 일 편집' })).toBeTruthy()
    const closes = within(p).getAllByRole('button', { name: d.close })
    expect(closes.length).toBe(2)
    const names = within(p).getAllByRole('button').map((el) => el.textContent?.trim() ?? '')
    const order = [d.save, d.close, d.moveToSomeday, d.cancelTask, d.remove].map((n) => names.lastIndexOf(n))
    expect(order.every((i) => i >= 0)).toBe(true)
    expect([...order].sort((a, b2) => a - b2)).toEqual(order)
    // ✕ 는 맨 위(첫 버튼), 아래 [닫기] 는 [저장] 바로 뒤.
    expect(within(p).getAllByRole('button')[0]).toBe(closes[0])
  })

  it('✕ with an unsaved edit asks first; without an edit it just closes', async () => {
    b.t.repo.create({ title: '고칠 일', date: TODAY })
    await openDetail('고칠 일')
    await user.type(within(panel()).getByLabelText(d.titleField), '!')
    await user.click(within(panel()).getAllByRole('button', { name: d.close })[0])
    const strip = screen.queryByRole('group', { name: h.discardTitle }) ?? screen.queryByRole('group', { name: h.editDiscardTitle })
    expect(strip).toBeTruthy()
    await user.click(within(strip!).getByRole('button', { name: h.discardYes }))
    await waitFor(() => expect(screen.queryByRole('complementary', { name: d.title })).toBeNull())
    expect(b.tasks.update).not.toHaveBeenCalled()

    await user.click(await screen.findByText('고칠 일'))
    await screen.findByRole('complementary', { name: d.title })
    await user.click(within(panel()).getAllByRole('button', { name: d.close })[0])
    await waitFor(() => expect(screen.queryByRole('complementary', { name: d.title })).toBeNull())
  })
})

describe('U3 (Opus) calendar tab', () => {
  it('shows a legend for the day marks and a visible hint in the day input', async () => {
    await openHome()
    await goTo(ko.nav.calendar)
    await screen.findByRole('heading', { level: 1, name: ko.calendarScreen.title })
    const c = ko.calendarScreen
    const legend = screen.getByLabelText(c.legend.label)
    for (const word of [c.legend.done, c.legend.partial, c.legend.none, c.legend.ghost]) expect(legend.textContent).toContain(word)
    // 반복 예정 기호는 '아직 안 함'(○)과 다른 모양이어야 한다.
    expect(c.ghostMark).not.toBe('○')
    expect(c.ghostMark).not.toBe('◌')
    expect(legend.textContent).toContain(c.ghostMark)
    const input = document.querySelector(`input[placeholder="${h.addPlaceholder}"]`)
    expect(input).toBeTruthy()
  })
})
