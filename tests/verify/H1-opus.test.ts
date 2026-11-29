// @vitest-environment jsdom
/// <reference lib="dom" />
/// <reference path="../../src/renderer/global.d.ts" />
// H1 독립 검증(Opus): 홈 카드의 동작 버튼이 제목 줄 오른쪽에 있고 카드 아래 줄은 없다. 배치 모드에서는 숨는다. 누르면 하던 일 그대로.
import { createElement, type ComponentType } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from '../renderer/backend'

const t = ko.home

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
  await screen.findByRole('region', { name: t.cards.todo })
}
const card = (id: keyof typeof t.cards): HTMLElement => screen.getByRole('region', { name: t.cards[id] })
/** 카드의 제목 줄: h2 를 담은 요소 */
const header = (el: HTMLElement): HTMLElement => el.querySelector('h2')!.parentElement as HTMLElement
const buttonsIn = (el: Element): string[] => Array.from(el.querySelectorAll('button')).map((x) => (x.textContent ?? '').trim())

describe('H1 (Opus) card actions live in the header', () => {
  it('todo and memo [전체 보기], shortcuts [+ 추가]·[편집] are in the title row, and nothing follows the body', async () => {
    await openHome()
    expect(buttonsIn(header(card('todo')))).toContain(t.todo.viewAll)
    expect(buttonsIn(header(card('memo')))).toContain(t.memo.viewAll)
    const sc = buttonsIn(header(card('shortcuts'))).join('|')
    expect(sc).toContain(t.shortcuts.add.replace(/^\+\s*/, ''))
    // [편집] 은 바로가기가 있을 때만 생긴다. 있다면 머리에 있어야 하고 본문에는 없어야 한다.
    const body = card('shortcuts').lastElementChild as HTMLElement
    expect(buttonsIn(body)).not.toContain(t.shortcuts.manage)
    expect(buttonsIn(body).some((x) => x.includes(t.shortcuts.add.replace(/^\+\s*/, '')))).toBe(false)
    for (const id of ['todo', 'memo', 'shortcuts'] as const) {
      const section = card(id)
      const last = section.lastElementChild as HTMLElement
      // 마지막 요소는 스크롤되는 본문이고, 그 뒤에 [전체 보기] 같은 아래 줄이 없다.
      expect(last.contains(section.querySelector('h2'))).toBe(false)
      expect(buttonsIn(last)).not.toContain(t.todo.viewAll)
    }
    expect(t.todo.viewAll).not.toMatch(/→/)
  })

  it('the header buttons still do their jobs', async () => {
    await openHome()
    await user.click(within(header(card('todo'))).getByRole('button', { name: t.todo.viewAll }))
    expect(await screen.findByRole('heading', { level: 1, name: ko.tasks.views.today })).toBeTruthy()

    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.home }))
    await screen.findByRole('region', { name: t.cards.memo })
    await user.click(within(header(card('memo'))).getByRole('button', { name: t.memo.viewAll }))
    expect(await screen.findByRole('heading', { level: 1, name: ko.memos.title })).toBeTruthy()

    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.home }))
    await screen.findByRole('region', { name: t.cards.shortcuts })
    const addBtn = Array.from(header(card('shortcuts')).querySelectorAll('button')).find((x) => (x.textContent ?? '').includes(t.shortcuts.add.replace(/^\+\s*/, '')))!
    await user.click(addBtn)
    // 추가 메뉴는 본문에 열린다(머리가 아니라).
    const menu = within(card('shortcuts')).getByRole('group', { name: t.shortcuts.addMenuLabel })
    expect(header(card('shortcuts')).contains(menu)).toBe(false)
  })

  it('arrange mode shows only the move arrows in each header', async () => {
    await openHome()
    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.arrange }))
    for (const id of ['todo', 'memo', 'shortcuts', 'calendar'] as const) {
      const names = Array.from(header(card(id)).querySelectorAll('button')).map((x) => x.getAttribute('aria-label') ?? x.textContent ?? '')
      expect(names.length).toBeGreaterThan(0)
      for (const n of names) expect(n, `${id}: ${n}`).toMatch(new RegExp(`^${t.cards[id]} 카드를`))
    }
  })
})
