// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/renderer/App'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from './backend'

// U7: 대화상자·패널을 Esc 나 닫기로 닫으면 포커스가 연 버튼(또는 그 행)으로 돌아온다.
const TODAY = '2026-03-10'

describe('focus returns to what opened it', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })
  const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  it('day detail: Esc and ✕ both put focus back on the day cell', async () => {
    b = installBackend('home')
    const user = setup()
    render(<App />)
    await waitFor(() => expect(document.querySelector(`[data-date="${TODAY}"]`)).toBeTruthy())
    const cell = document.querySelector(`[data-date="${TODAY}"]`) as HTMLElement
    cell.focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(cell)

    await user.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: ko.home.dialogs.close }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(cell)
  })

  it('command dialog: Esc puts focus back on the 지시하기 button of the menu', async () => {
    b = installBackend('home')
    const user = setup()
    render(<App />)
    const nav = await screen.findByRole('navigation', { name: ko.nav.label })
    const opener = within(nav).getByRole('button', { name: ko.nav.command })
    opener.focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(opener)
  })

  it.each([
    ['task', ko.pie.labels['task:quickAdd'], ko.home.dialogs.taskTitle],
    ['memo', ko.pie.labels['memo:quickAdd'], ko.home.dialogs.memoTitle]
  ])('pie menu quick %s: Esc puts focus back on the round button', async (_name, wedgeName, dialogName) => {
    b = installBackend('home')
    const user = setup()
    render(<App />)
    const circle = await screen.findByRole('button', { name: ko.pie.menuLabel })
    circle.focus()
    await user.keyboard('{Enter}')
    await user.click(await screen.findByRole('menuitem', { name: wedgeName }))
    await screen.findByRole('dialog', { name: dialogName })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(circle)
  })

  it('task edit panel: closing with Esc or [닫기] puts focus on that task row', async () => {
    b = installBackend('today')
    b.t.repo.create({ title: '돌아올 일', date: TODAY })
    const user = setup()
    render(<App />)
    const title = await screen.findByText('돌아올 일')
    const rowButton = title.closest('button') as HTMLElement
    rowButton.focus()
    await user.keyboard('{Enter}')
    const panel = await screen.findByRole('complementary', { name: ko.tasks.detail.title })
    expect(panel).toBeTruthy()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull())
    expect(document.activeElement).toBe(rowButton)

    await user.keyboard('{Enter}')
    const again = await screen.findByRole('complementary', { name: ko.tasks.detail.title })
    await user.click(within(again).getAllByRole('button', { name: ko.tasks.detail.close }).at(-1)!)
    await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull())
    expect(document.activeElement).toBe(rowButton)
  })
})
