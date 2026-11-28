// @vitest-environment jsdom
/// <reference lib="dom" />
/// <reference path="../../src/renderer/global.d.ts" />
// U4 독립 검증(Opus): 체크리스트 항목 행의 ⋯ 메뉴, '체크리스트' 꼬리표가 할 일이 보이는 곳마다 같음, 묶음 머리와 겹친 날짜 없음, 지난 할 일로 가는 길.
import { createElement, type ComponentType } from 'react'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from '../renderer/backend'

const TODAY = '2026-11-26' // 목
const BADGE = ko.tasks.routineBadge
const r = ko.routines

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
/** 제목 글자를 가진 요소에서 위로 올라가 '한 행'을 찾는다(li 또는 article, 없으면 부모 3단계). */
function rowOf(el: HTMLElement): HTMLElement {
  return (el.closest('li, article, [role="listitem"]') as HTMLElement | null) ?? (el.parentElement?.parentElement?.parentElement as HTMLElement)
}

describe('U4 (Opus) checklist item rows', () => {
  it('each item has an always-present ⋯ menu with 편집·끄기·삭제, usable from the keyboard', async () => {
    b.routineRepo.create({ title: '스트레칭', days: [0, 1, 2, 3, 4, 5, 6] }, TODAY)
    await openHome()
    await goTo(ko.nav.routines)
    const manage = await screen.findByRole('region', { name: r.manageTitle })
    const more = within(manage).getByRole('button', { name: ko.rowMenu.more('스트레칭') })
    more.focus()
    await user.keyboard('{Enter}')
    const menu = await screen.findByRole('menu', { name: ko.rowMenu.menu('스트레칭') })
    const items = within(menu).getAllByRole('menuitem').map((el) => el.textContent?.trim())
    expect(items).toEqual([r.edit, r.turnOff, r.remove])
    await user.click(within(menu).getByRole('menuitem', { name: r.turnOff }))
    expect(await within(manage).findByText(r.off)).toBeTruthy()
    // 순서 바꾸기 버튼은 화면에서 숨겨져 있어도 DOM 에 있어 키보드로 닿는다.
    expect(within(manage).getByRole('button', { name: `${r.moveUp}: 스트레칭` })).toBeTruthy()
  })
})

describe('U4 (Opus) the checklist tag is the same everywhere', () => {
  beforeEach(() => {
    b.routineRepo.create({ title: '스트레칭', days: [0, 1, 2, 3, 4, 5, 6] }, TODAY)
    b.t.repo.create({ title: '보통 일', date: TODAY })
  })

  it('home today card: the checklist item is tagged, the plain task is not', async () => {
    await openHome()
    const card = screen.getByRole('region', { name: ko.home.cards.todo })
    const item = rowOf(await within(card).findByText('스트레칭'))
    expect(within(item).getByText(BADGE)).toBeTruthy()
    expect(within(rowOf(within(card).getByText('보통 일'))).queryByText(BADGE)).toBeNull()
  })

  it('tasks tab today view: same tag', async () => {
    await openHome()
    await goTo(ko.nav.tasks)
    await screen.findByRole('heading', { level: 1, name: ko.tasks.views.today })
    const item = rowOf(await screen.findByText('스트레칭'))
    expect(within(item).getByText(BADGE)).toBeTruthy()
    expect(within(rowOf(screen.getByText('보통 일'))).queryByText(BADGE)).toBeNull()
  })

  it('calendar tab day panel: same tag', async () => {
    await openHome()
    await goTo(ko.nav.calendar)
    await screen.findByRole('heading', { level: 1, name: ko.calendarScreen.title })
    const hits = await screen.findAllByText('스트레칭')
    expect(hits.some((h) => within(rowOf(h)).queryByText(BADGE))).toBe(true)
  })
})

describe('U4 (Opus) chips do not repeat the group date', () => {
  it('today view shows only the time; upcoming under a date header shows only the time; overdue keeps its date', async () => {
    b.t.repo.create({ title: '오후 회의', date: TODAY, time: '15:00' })
    b.t.repo.create({ title: '내일 점검', date: '2026-11-27', time: '09:00' })
    b.t.repo.create({ title: '밀린 정산', date: '2026-11-20' })
    await openHome()
    await goTo(ko.nav.tasks)
    const meeting = rowOf(await screen.findByText('오후 회의'))
    expect(meeting.textContent).toContain('15:00')
    expect(meeting.textContent).not.toMatch(/오늘/)
    const overdue = rowOf(screen.getByText('밀린 정산'))
    expect(overdue.textContent).toMatch(/11\/20/)

    await user.click(within(screen.getByRole('navigation', { name: ko.tasks.viewsNavLabel })).getByRole('button', { name: new RegExp(ko.tasks.views.upcoming) }))
    const check = rowOf(await screen.findByText('내일 점검'))
    expect(check.textContent).toContain('09:00')
    expect(check.textContent).not.toMatch(/내일 09|11\/27/)
  })
})

describe('U4 (Opus) overdue line on home leads to the overdue tasks', () => {
  it('"지난 할 일 N개" is a button that opens the tasks tab on 오늘 with the overdue section', async () => {
    b.t.repo.create({ title: '밀린 정산', date: '2026-11-20' })
    await openHome()
    const card = screen.getByRole('region', { name: ko.home.cards.todo })
    await user.click(await within(card).findByRole('button', { name: new RegExp(ko.home.todo.overdue(1)) }))
    await screen.findByRole('heading', { level: 1, name: ko.tasks.views.today })
    await waitFor(() => expect(screen.getByText('밀린 정산')).toBeTruthy())
  })
})
