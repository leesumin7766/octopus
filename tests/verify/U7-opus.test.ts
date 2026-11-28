// @vitest-environment jsdom
/// <reference lib="dom" />
/// <reference path="../../src/renderer/global.d.ts" />
// U7 독립 검증(Opus): 키보드만으로 할 일 편집 패널을 열고 닫으면 초점이 패널 안 → 원래 행으로. 고친 게 있으면 Esc 도 먼저 묻는다.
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
  b.t.repo.create({ title: '첫째 일', date: TODAY })
  b.t.repo.create({ title: '둘째 일', date: TODAY })
  user = userEvent.setup()
})
afterEach(() => {
  cleanup()
  b.t.db.close()
  vi.useRealTimers()
})

async function openTasks(): Promise<void> {
  render(createElement(App))
  await screen.findByRole('region', { name: ko.home.cards.todo })
  await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.tasks }))
  await screen.findByRole('heading', { level: 1, name: ko.tasks.views.today })
}
const rowButton = (title: string): HTMLElement => screen.getByText(title).closest('[data-task-open]') as HTMLElement
const panel = (): HTMLElement | null => screen.queryByRole('complementary', { name: d.title })

describe('U7 (Opus) keyboard round trip on the task edit panel', () => {
  it('Enter on a row opens the panel with focus inside; Esc closes it and focus returns to that row', async () => {
    await openTasks()
    const row = rowButton('둘째 일')
    row.focus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(panel()).toBeTruthy())
    expect(panel()!.contains(document.activeElement)).toBe(true)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(panel()).toBeNull())
    expect(document.activeElement).toBe(rowButton('둘째 일'))
  })

  it('Esc with an unsaved edit asks first and keeps focus in the panel when the user keeps writing', async () => {
    await openTasks()
    rowButton('첫째 일').focus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(panel()).toBeTruthy())
    await user.keyboard('!')
    await user.keyboard('{Escape}')
    const strip = screen.queryByRole('group', { name: h.discardTitle }) ?? screen.queryByRole('group', { name: h.editDiscardTitle })
    expect(strip).toBeTruthy()
    await user.click(within(strip!).getByRole('button', { name: h.discardNo }))
    expect(panel()).toBeTruthy()
    expect((within(panel()!).getByLabelText(d.titleField) as HTMLInputElement).value).toBe('첫째 일!')
    expect(b.tasks.update).not.toHaveBeenCalled()
  })

  it('[닫기] at the bottom also returns focus to the row', async () => {
    await openTasks()
    await user.click(rowButton('첫째 일'))
    await waitFor(() => expect(panel()).toBeTruthy())
    await user.click(within(panel()!).getAllByRole('button', { name: d.close }).at(-1)!)
    await waitFor(() => expect(panel()).toBeNull())
    expect(document.activeElement).toBe(rowButton('첫째 일'))
  })
})
