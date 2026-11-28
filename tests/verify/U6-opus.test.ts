// @vitest-environment jsdom
/// <reference lib="dom" />
/// <reference path="../../src/renderer/global.d.ts" />
// U6 독립 검증(Opus): 옵시디언 '오늘' 구역의 다른 날 끝낸 항목에 날짜, 빠른 입력이 지난 날짜로 읽히면 미리보기에 '지난 날짜'.
import { createElement, type ComponentType } from 'react'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ko } from '../../src/renderer/i18n/ko'
import { renderExport } from '../../src/main/arms/obsidian/render'
import type { Task } from '../../src/shared/tasks/types'
import { installBackend, type Backend } from '../renderer/backend'

const PAST = ko.tasks.chip.pastDate

function task(id: string, title: string, date: string | null, extra: Partial<Task> = {}): Task {
  return {
    id, title, notes: '', status: 'done', bucket: date ? 'scheduled' : 'inbox', date, time: null, deadline: null, priority: 0,
    project: null, tags: [], repeat: null, routineId: null, source: null, order: 0,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', doneAt: '2026-11-26T03:00:00.000Z', ...extra
  }
}

describe('U6 (Opus) Obsidian today section', () => {
  it('done items from another day carry their date; today and undated ones do not', () => {
    const out = renderExport(
      {
        today: '2026-11-26', overdue: [], dueToday: [], upcoming: [], someday: [], inbox: [],
        doneToday: [task('a', '오늘 끝낸 일', '2026-11-26'), task('b', '날짜 없는 일', null), task('c', '그제 스트레칭', '2026-11-24', { routineId: 'r1' })]
      },
      { writingLines: null }
    )
    const lines = out.split('\n')
    const line = (t: string) => lines.find((l) => l.includes(t)) ?? ''
    expect(line('오늘 끝낸 일')).toBe('- [x] 오늘 끝낸 일')
    expect(line('날짜 없는 일')).toBe('- [x] 날짜 없는 일')
    expect(line('그제 스트레칭')).toMatch(/^- \[x\] 그제 스트레칭 .*11\/24/)
    // 모두 '오늘' 구역 안에 있다.
    const todayAt = lines.findIndex((l) => l.startsWith('## 오늘'))
    expect(lines.indexOf(line('그제 스트레칭'))).toBeGreaterThan(todayAt)
  })
})

let App: ComponentType
beforeAll(async () => {
  const p = '../../src/renderer/App'
  App = (await import(p)).App
})

describe('U6 (Opus) past-date warning in quick input', () => {
  let b: Backend
  afterEach(() => {
    cleanup()
    b.t.db.close()
    vi.useRealTimers()
  })

  async function tasksTabAt(date: Date): Promise<ReturnType<typeof userEvent.setup>> {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(date)
    b = installBackend('home')
    const user = userEvent.setup()
    render(createElement(App))
    await screen.findByRole('region', { name: ko.home.cards.todo })
    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.tasks }))
    await screen.findByRole('heading', { level: 1, name: ko.tasks.views.today })
    return user
  }
  const input = (): HTMLInputElement => screen.getByLabelText(ko.tasks.quickInputLabel) as HTMLInputElement

  it('a sentence date in the past shows the warning, and saving still keeps that date', async () => {
    const user = await tasksTabAt(new Date(2026, 10, 29, 12, 0, 0)) // 일요일
    await user.type(input(), '이번주 수 정산')
    expect(await screen.findByText(PAST)).toBeTruthy()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(b.t.repo.listRange('2026-11-01', '2026-11-30').some((t) => t.title === '정산' && t.date === '2026-11-25')).toBe(true))
  })

  it('today, future and undated sentences show no warning', async () => {
    const user = await tasksTabAt(new Date(2026, 10, 26, 12, 0, 0))
    for (const text of ['오늘 회의', '다음주 월 회의', '12/25 휴가', '그냥 메모거리']) {
      await user.clear(input())
      await user.type(input(), text)
      await new Promise((r) => setTimeout(r, 300))
      expect(screen.queryByText(PAST), text).toBeNull()
    }
  })

  it('the warning goes away when the text changes to a future date', async () => {
    const user = await tasksTabAt(new Date(2026, 10, 26, 12, 0, 0))
    await user.type(input(), '이번주 월 보고')
    expect(await screen.findByText(PAST)).toBeTruthy()
    await user.clear(input())
    await user.type(input(), '내일 보고')
    await waitFor(() => expect(screen.queryByText(PAST)).toBeNull())
  })
})
