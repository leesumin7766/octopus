// @vitest-environment jsdom
/// <reference lib="dom" />
/// <reference path="../../src/renderer/global.d.ts" />
// H2 독립 검증(Opus): 월요일 시작 달력, 주 범위·제목·전환 규칙, 좁은 카드 요약 줄, 보기 기억(home.calendarView), 주 보기에서는 체크 없음.
import { createElement, type ComponentType } from 'react'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ko } from '../../src/renderer/i18n/ko'
import { monthGridDates, monthOfWeek, shiftWeek, weekDates, weekStart } from '../../src/shared/calendar/month'
import { summarizeDay, weekItemsOf, weekTitle } from '../../src/shared/calendar/week'
import { defaultSetting, parseSetting } from '../../src/shared/settings/schema'
import type { Task } from '../../src/shared/tasks/types'
import { installBackend, type Backend } from '../renderer/backend'

const v = ko.home.calendarView

function task(id: string, title: string, extra: Partial<Task> = {}): Task {
  return {
    id, title, notes: '', status: 'open', bucket: 'scheduled', date: '2026-11-26', time: null, deadline: null, priority: 0,
    project: null, tags: [], repeat: null, routineId: null, source: null, order: 0,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', doneAt: null, ...extra
  }
}

describe('H2 (Opus) weeks start on Monday', () => {
  it('every month grid starts on a Monday and covers the month', () => {
    for (const [year, month] of [[2026, 11], [2026, 2], [2024, 2], [2026, 12], [2027, 1], [2026, 6]] as const) {
      const cells = monthGridDates({ year, month })
      expect(new Date(`${cells[0]}T00:00:00`).getDay(), `${year}-${month}`).toBe(1)
      const key = `${year}-${String(month).padStart(2, '0')}`
      expect(cells).toContain(`${key}-01`)
      expect(cells.filter((d) => d.startsWith(key)).length).toBe(new Date(year, month, 0).getDate())
    }
  })

  it('weekStart/weekDates are Monday..Sunday, including when the day is a Sunday or crosses a year', () => {
    expect(weekStart('2026-11-29')).toBe('2026-11-23') // 일요일 → 그 주 월요일(다음 주가 아님)
    expect(weekStart('2026-11-23')).toBe('2026-11-23')
    expect(weekDates('2026-12-31')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
    expect(shiftWeek('2026-11-23', 1)).toBe('2026-11-30')
    expect(shiftWeek('2026-11-23', -1)).toBe('2026-11-16')
  })

  it('week titles and week → month use the Thursday rule', () => {
    expect(weekTitle('2026-11-23')).toBe('11월 23일 – 29일')
    expect(weekTitle('2026-11-30')).toBe('11월 30일 – 12월 6일')
    expect(weekTitle('2026-12-28')).toBe('2026년 12월 28일 – 2027년 1월 3일')
    expect(monthOfWeek('2026-11-30')).toEqual({ year: 2026, month: 12 }) // 목요일 12/3
    expect(monthOfWeek('2026-12-28')).toEqual({ year: 2026, month: 12 }) // 목요일 12/31
    expect(monthOfWeek('2027-01-25')).toEqual({ year: 2027, month: 1 })
  })
})

describe('H2 (Opus) a day summary in the narrow card', () => {
  it('open titles in order (timed first), done ones left out but counted elsewhere, ghosts counted', () => {
    const items = weekItemsOf(
      [task('a', '오후 회의', { time: '15:00' }), task('b', '아침 보고', { time: '09:00' }), task('c', '장보기'), task('d', '끝낸 일', { status: 'done' })],
      []
    )
    expect(items.map((i) => i.title)).toEqual(['아침 보고', '오후 회의', '장보기', '끝낸 일'])
    expect(summarizeDay(items)).toEqual({ titles: ['아침 보고', '오후 회의', '장보기'], remaining: 3, allDone: false, ghosts: 0 })
  })

  it('a day with only done tasks reads as all done; an empty day is not "all done"', () => {
    expect(summarizeDay(weekItemsOf([task('d', '끝낸 일', { status: 'done' })], []))).toMatchObject({ titles: [], remaining: 0, allDone: true })
    expect(summarizeDay(weekItemsOf([], []))).toMatchObject({ remaining: 0, allDone: false })
  })
})

describe('H2 (Opus) the remembered view setting', () => {
  it('home.calendarView defaults to month and only accepts month/week', () => {
    expect(defaultSetting('home.calendarView')).toBe('month')
    expect(parseSetting('home.calendarView', 'week')).toBe('week')
    expect(parseSetting('home.calendarView', 'day')).toBeNull()
    expect(parseSetting('home.calendarView', 1)).toBeNull()
  })
})

let App: ComponentType
beforeAll(async () => {
  const p = '../../src/renderer/App'
  App = (await import(p)).App
})

describe('H2 (Opus) on the home screen', () => {
  let b: Backend
  let user: ReturnType<typeof userEvent.setup>
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 26, 12, 0, 0)) // 목
    b = installBackend('home')
    user = userEvent.setup()
  })
  afterEach(() => {
    cleanup()
    b.t.db.close()
    vi.useRealTimers()
  })

  const calendarCard = (): HTMLElement => screen.getByRole('region', { name: ko.home.cards.calendar })

  it('switching to week is saved, survives a restart, and the week view never checks tasks off', async () => {
    b.t.repo.create({ title: '목요일 일', date: '2026-11-26' })
    render(createElement(App))
    await screen.findByRole('region', { name: ko.home.cards.calendar })
    await user.click(within(calendarCard()).getByRole('button', { name: v.week }))
    expect(within(calendarCard()).getByRole('button', { name: v.week }).getAttribute('aria-pressed')).toBe('true')
    expect(await within(calendarCard()).findByText(weekTitle('2026-11-23'))).toBeTruthy()

    // 주 보기의 그날을 누르면 날짜 상세가 열리고, 할 일은 끝나지 않는다.
    const thu = await within(calendarCard()).findByRole('button', { name: /11월 26일/ })
    await user.click(thu)
    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect(b.t.repo.listRange('2026-11-26', '2026-11-26').every((t) => t.status === 'open')).toBe(true)

    // 다시 켜도 주 보기.
    cleanup()
    render(createElement(App))
    await screen.findByRole('region', { name: ko.home.cards.calendar })
    await waitFor(() => expect(within(calendarCard()).getByRole('button', { name: v.week }).getAttribute('aria-pressed')).toBe('true'))
  })
})
