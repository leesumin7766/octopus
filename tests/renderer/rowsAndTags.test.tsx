// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/renderer/App'
import { ko } from '../../src/renderer/i18n/ko'
import { installBackend, type Backend } from './backend'

// U4: 체크리스트 항목 행의 ⋯ 메뉴, 어디서나 같은 '체크리스트' 꼬리표, 묶음 머리와 겹치는 날짜 칩 빼기, 홈의 '지난 할 일' 버튼.
const TODAY = '2026-03-10'
const BADGE = ko.tasks.routineBadge

describe('U4 rows and tags', () => {
  let b: Backend
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
  })
  afterEach(() => {
    cleanup()
    b?.t.db.close()
    vi.useRealTimers()
  })
  const go = async (user: ReturnType<typeof userEvent.setup>, name: string): Promise<void> => {
    await screen.findByRole('navigation', { name: ko.nav.label })
    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name }))
  }

  it('checklist item row: ⋯ menu with 편집·끄기·삭제 (keyboard works); ↑↓ stay in the DOM for keyboard use', async () => {
    b = installBackend('routines')
    b.routineRepo.create({ title: '스트레칭', days: [0, 1, 2, 3, 4, 5, 6] }, TODAY)
    b.routineRepo.create({ title: '독서', days: [0, 1, 2, 3, 4, 5, 6] }, TODAY)
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    const manage = await screen.findByRole('region', { name: ko.routines.manageTitle })
    const more = await within(manage).findByRole('button', { name: ko.rowMenu.more('스트레칭') })
    more.focus()
    await user.keyboard('{Enter}')
    const menu = await screen.findByRole('menu', { name: ko.rowMenu.menu('스트레칭') })
    expect(within(menu).getAllByRole('menuitem').map((x) => x.textContent)).toEqual([ko.routines.edit, ko.routines.turnOff, ko.routines.remove])
    await user.keyboard('{ArrowDown}{Enter}') // 끄기
    await waitFor(() => expect(b.routines.update).toHaveBeenCalledWith(expect.any(String), { active: false }))
    expect(within(manage).getByRole('button', { name: `${ko.routines.moveDown}: 독서` })).toBeTruthy() // 순서 바꾸기도 키보드로 닿는다
  })

  it('the 체크리스트 tag shows on the home card, the day dialog, the calendar tab and the tasks tab', async () => {
    b = installBackend('home')
    b.routineRepo.create({ title: '아침 스트레칭', days: [0, 1, 2, 3, 4, 5, 6] }, TODAY)
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)

    // 홈 오늘 카드
    const card = await screen.findByRole('region', { name: ko.home.cards.todo })
    const row = (await within(card).findByText('아침 스트레칭')).closest('li') as HTMLElement
    expect(within(row).getByText(BADGE)).toBeTruthy()

    // 홈 날짜 상세
    await waitFor(() => expect(document.querySelector(`[data-date="${TODAY}"]`)).toBeTruthy())
    await user.click(document.querySelector(`[data-date="${TODAY}"]`) as HTMLElement)
    const dialog = await screen.findByRole('dialog')
    const dayRow = (await within(dialog).findByText('아침 스트레칭')).closest('li') as HTMLElement
    expect(within(dayRow).getByText(BADGE)).toBeTruthy()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    // 달력 탭 날짜 칸
    await go(user, ko.nav.calendar)
    const panelRow = (await screen.findAllByText('아침 스트레칭')).map((x) => x.closest('li')).find((li) => li && within(li).queryByText(BADGE))
    expect(panelRow).toBeTruthy()
    cleanup()

    // 할 일 탭 오늘
    render(<App />)
    await go(user, ko.nav.tasks)
    const taskRow = (await screen.findByText('아침 스트레칭')).closest('li') as HTMLElement
    expect(within(taskRow).getByText(BADGE)).toBeTruthy()
  })

  it('date chips: today view has no 오늘; upcoming has no chip for the heading date; done keeps a different date', async () => {
    b = installBackend('today')
    b.t.repo.create({ title: '날짜만', date: TODAY })
    b.t.repo.create({ title: '시각도', date: TODAY, time: '15:00' })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    const plain = (await screen.findByText('날짜만')).closest('li') as HTMLElement
    const timed = (await screen.findByText('시각도')).closest('li') as HTMLElement
    expect(plain.textContent).not.toContain(ko.tasks.relativeDay.today)
    expect(timed.textContent).toContain('15:00')
    expect(timed.textContent).not.toContain(ko.tasks.relativeDay.today)

    // 예정: 머리글과 같은 날짜는 칩에 없다
    b.t.repo.create({ title: '모레 일', date: '2026-03-12', time: '14:00' })
    cleanup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: new RegExp(`^${ko.tasks.views.upcoming}`) }))
    const up = (await screen.findByText('모레 일')).closest('li') as HTMLElement
    expect(up.textContent).toContain('14:00')
    expect(up.textContent).not.toContain('3/12')

    // 완료: 완료한 날과 할 날이 다르면 날짜가 남는다
    const other = b.t.repo.create({ title: '어제 할 일', date: '2026-03-08' })
    b.t.repo.setStatus(other.id, 'done')
    cleanup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: new RegExp(`^${ko.tasks.views.done}`) }))
    const done = (await screen.findByText('어제 할 일')).closest('li') as HTMLElement
    expect(done.textContent).toContain('3/8')
  })

  it('the home "지난 할 일 N개" button opens the tasks tab on 오늘 (overdue section visible)', async () => {
    b = installBackend('home')
    b.t.repo.create({ title: '밀린 일', date: '2026-03-08' })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    const card = await screen.findByRole('region', { name: ko.home.cards.todo })
    await user.click(await within(card).findByRole('button', { name: ko.home.todo.overdue(1) }))
    expect(await screen.findByRole('heading', { level: 1, name: ko.tasks.views.today })).toBeTruthy()
    expect(await screen.findByText('밀린 일')).toBeTruthy()
  })
})
