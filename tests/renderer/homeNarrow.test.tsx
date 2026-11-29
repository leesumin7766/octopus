// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/renderer/App'
import { ko } from '../../src/renderer/i18n/ko'
import { NARROW_MIN_PX } from '../../src/renderer/home/HomeScreen'
import { floatingShift } from '../../src/renderer/pie/PieMenu'
import { installBackend, type Backend } from './backend'

const t = ko.home
let b: Backend

function setWindowWidth(px: number): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: px })
}

describe('home screen in a narrow window', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
    setWindowWidth(700)
  })

  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
    setWindowWidth(1024)
  })

  it('stacks the cards in one column and hides the resize separators', async () => {
    b = installBackend('home')
    render(<App />)

    expect(await screen.findByRole('region', { name: t.cards.todo })).toBeTruthy()
    expect(screen.queryByRole('separator', { name: t.columnSeparator })).toBeNull()
    expect(screen.queryByRole('separator', { name: t.rowSeparator })).toBeNull()
  })

  it('keeps "전체 보기" in the card header, outside the scrolling part, so it is always visible', async () => {
    b = installBackend('home')
    render(<App />)

    const todo = await screen.findByRole('region', { name: t.cards.todo })
    const viewAll = Array.from(todo.querySelectorAll('button')).find((el) => el.textContent === t.todo.viewAll)
    expect(viewAll).toBeTruthy()
    expect(viewAll?.closest('.overflow-auto')).toBeNull()
    expect(viewAll?.parentElement?.parentElement?.querySelector('h2')?.textContent).toBe(t.cards.todo) // 제목(h2)과 같은 줄
  })

  it('the side menu folds to icons in a narrow window, and opens back up when the window is wide again', async () => {
    b = installBackend('home')
    render(<App />)

    expect(await screen.findByRole('button', { name: ko.nav.expand })).toBeTruthy()
    setWindowWidth(1024)
    fireEvent(window, new Event('resize'))
    expect(await screen.findByRole('button', { name: ko.nav.collapse })).toBeTruthy()
  })

  it('a wide window keeps the separators', async () => {
    setWindowWidth(1024)
    b = installBackend('home')
    render(<App />)

    expect(await screen.findByRole('separator', { name: t.columnSeparator })).toBeTruthy()
    expect(screen.getByRole('separator', { name: t.rowSeparator })).toBeTruthy()
  })
})

describe('floatingShift (the pie menu opened at the bottom-right corner of a narrow window)', () => {
  it('moves the menu left and up so its 320px circle stays inside the window', () => {
    // 원 버튼 중심은 오른쪽 아래에서 50px 떨어진 곳. 메뉴 반지름 160 + 여백 8 만큼은 창 안에 있어야 한다.
    expect(floatingShift(700, 700)).toEqual({ x: -118, y: -118 })
    expect(floatingShift(1200, 800)).toEqual({ x: -118, y: -118 })
  })

  it('a very small window clamps to the smallest allowed centre', () => {
    expect(floatingShift(300, 300)).toEqual({ x: -82, y: -82 })
  })
})

describe('narrow window leaves room under the grid for the round button', () => {
  let b3: Backend
  afterEach(() => {
    cleanup()
    b3?.t.db.close()
    setWindowWidth(1024)
  })

  it('all four cards have a minimum height in a narrow window, and none in a wide one', async () => {
    setWindowWidth(700)
    b3 = installBackend('home')
    render(<App />)
    for (const [card, px] of Object.entries(NARROW_MIN_PX)) {
      const region = await screen.findByRole('region', { name: t.cards[card as keyof typeof t.cards] as string })
      expect(region.style.minHeight).toBe(`${px}px`)
    }
    cleanup()
    b3.t.db.close()

    setWindowWidth(1024)
    b3 = installBackend('home')
    render(<App />)
    for (const card of Object.keys(NARROW_MIN_PX)) {
      const region = await screen.findByRole('region', { name: t.cards[card as keyof typeof t.cards] as string })
      expect(region.style.minHeight).toBe('')
    }
  })

  it('the scrolling grid has 80px of bottom space only in a narrow window', async () => {
    setWindowWidth(700)
    b3 = installBackend('home')
    render(<App />)
    const shortcuts = await screen.findByRole('region', { name: t.cards.shortcuts })
    const grid = shortcuts.parentElement as HTMLElement
    expect(grid.className).toContain('overflow-y-auto')
    expect(grid.className).toContain('pb-20')
    cleanup()
    b3.t.db.close()

    setWindowWidth(1024)
    b3 = installBackend('home')
    render(<App />)
    const wideGrid = (await screen.findByRole('region', { name: t.cards.shortcuts })).parentElement as HTMLElement
    expect(wideGrid.className).not.toContain('pb-20')
  })
})

describe('card header actions (H1)', () => {
  let b2: Backend
  afterEach(() => {
    cleanup()
    b2?.t.db.close()
  })
  const header = (card: HTMLElement): HTMLElement => card.querySelector('h2')!.parentElement as HTMLElement
  const bodyOf = (card: HTMLElement): HTMLElement => card.querySelector('.overflow-auto') as HTMLElement

  it('each card puts its action buttons on the h2 line, not below the body', async () => {
    b2 = installBackend('home')
    b2.shortcutRepo.createUrl({ url: 'https://example.com/', label: '예시' })
    render(<App />)
    const todo = await screen.findByRole('region', { name: t.cards.todo })
    const memo = await screen.findByRole('region', { name: t.cards.memo })
    const shortcuts = await screen.findByRole('region', { name: t.cards.shortcuts })
    expect(within(header(todo)).getByRole('button', { name: t.todo.viewAll })).toBeTruthy()
    expect(within(header(memo)).getByRole('button', { name: t.memo.viewAll })).toBeTruthy()
    await waitFor(() => expect(within(header(shortcuts)).getByRole('button', { name: t.shortcuts.add })).toBeTruthy())
    expect(within(header(shortcuts)).getByRole('button', { name: t.shortcuts.manage })).toBeTruthy()
    // 본문 아래에는 따로 줄이 없다
    for (const card of [todo, memo, shortcuts]) {
      expect(card.lastElementChild).toBe(bodyOf(card))
    }
  })

  it('the add menu opens in the body and the edit button toggles 편집 끝', async () => {
    b2 = installBackend('home')
    b2.shortcutRepo.createUrl({ url: 'https://example.com/', label: '예시' })
    const user = userEvent.setup()
    render(<App />)
    const shortcuts = await screen.findByRole('region', { name: t.cards.shortcuts })
    await user.click(await within(header(shortcuts)).findByRole('button', { name: t.shortcuts.add }))
    expect(within(bodyOf(shortcuts)).getByRole('group', { name: t.shortcuts.addMenuLabel })).toBeTruthy()
    await user.click(within(header(shortcuts)).getByRole('button', { name: t.shortcuts.manage }))
    expect(within(header(shortcuts)).getByRole('button', { name: t.shortcuts.doneManage }).getAttribute('aria-pressed')).toBe('true')
  })

  it('in arrange mode only the move arrows are in the header', async () => {
    b2 = installBackend('home-arrange')
    b2.shortcutRepo.createUrl({ url: 'https://example.com/', label: '예시' })
    render(<App />)
    for (const name of [t.cards.todo, t.cards.memo, t.cards.shortcuts]) {
      const card = await screen.findByRole('region', { name })
      const buttons = within(header(card)).getAllByRole('button')
      expect(buttons.length).toBeGreaterThan(0)
      for (const button of buttons) expect(button.getAttribute('aria-label') ?? '').toContain(name) // 이동 화살표뿐
    }
  })
})
