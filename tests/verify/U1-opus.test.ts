// @vitest-environment jsdom
/// <reference lib="dom" />
/// <reference path="../../src/renderer/global.d.ts" />
// U1 독립 검증(Opus): 화면에 실제로 그려진 글과 옵시디언 파일 글에 영문·숫자 뒤 띄어 쓴 조사와 '~습니다' 가 없다.
// 옛 안내 줄이 든 파일도 안내가 한 줄로 정리된다.
import { createElement, type ComponentType } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ko } from '../../src/renderer/i18n/ko'
import { FILE_COMMENT, WRITING_HEADING, WRITING_NOTE, renderExport } from '../../src/main/arms/obsidian/render'
import { extractCaptured } from '../../src/main/arms/obsidian/writing'
import { installBackend, type Backend } from '../renderer/backend'

const TODAY = '2026-11-26'
const SPACED_PARTICLE = /[A-Za-z0-9"'’”)\]] (가|이|에|를|을|로|으로|의|은|는|와|과|에서|처럼|에만|에는|에게)(?=[\s.,!?·)]|$)/m
const FORMAL = /습니다|니다\./

function problems(text: string): string[] {
  const out: string[] = []
  for (const [name, re] of [['조사 띄어쓰기', SPACED_PARTICLE], ['습니다체', FORMAL]] as const) {
    const at = text.search(re)
    if (at >= 0) out.push(`${name}: …${text.slice(Math.max(0, at - 20), at + 20)}…`)
  }
  return out
}

let App: ComponentType
beforeAll(async () => {
  const p = '../../src/renderer/App'
  App = (await import(p)).App
})

let b: Backend
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 26, 12, 0, 0))
  b = installBackend('home')
  // 사용자 데이터는 한국어만(화면 문구만 본다).
  b.t.repo.create({ title: '보고서', date: TODAY })
  b.t.repo.create({ title: '정리', date: '2026-11-25' })
  b.routineRepo.create({ title: '스트레칭', days: [0, 1, 2, 3, 4, 5, 6] }, TODAY)
  b.memoRepo.create('장보기 목록')
})
afterEach(() => {
  cleanup()
  b.t.db.close()
  vi.useRealTimers()
})

function visibleWords(): string {
  const parts: string[] = [document.body.textContent ?? '']
  for (const el of Array.from(document.body.querySelectorAll('*'))) {
    for (const attr of ['aria-label', 'placeholder', 'title']) {
      const v = el.getAttribute(attr)
      if (v) parts.push(v)
    }
  }
  return parts.join('\n')
}

describe('U1 (Opus) rendered screens', () => {
  const tabs: [string, string][] = [
    ['tasks', ko.nav.tasks],
    ['calendar', ko.nav.calendar],
    ['checklist', ko.nav.routines],
    ['memos', ko.nav.memos],
    ['arms', ko.nav.arms],
    ['settings', ko.nav.settings]
  ]

  it('home and the pie menu', async () => {
    const user = userEvent.setup()
    render(createElement(App))
    await screen.findByRole('region', { name: ko.home.cards.todo })
    expect(problems(visibleWords()), 'home').toEqual([])
    await user.click(screen.getByRole('button', { name: ko.pie.menuLabel }))
    expect(problems(visibleWords()), 'pie').toEqual([])
  })

  it.each(tabs)('%s', async (name, label) => {
    const user = userEvent.setup()
    render(createElement(App))
    await screen.findByRole('region', { name: ko.home.cards.todo })
    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: label }))
    await new Promise((r) => setTimeout(r, 150))
    expect(problems(visibleWords()), name).toEqual([])
  })

  it('memo time reads "<when> 저장" (time first)', async () => {
    const user = userEvent.setup()
    render(createElement(App))
    await screen.findByRole('region', { name: ko.home.cards.todo })
    await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: ko.nav.memos }))
    await screen.findByText('장보기 목록')
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/오늘 \d{1,2}:\d{2} 저장/)
    expect(text).not.toMatch(/저장 오늘/)
  })
})

describe('U1 (Opus) Obsidian file text', () => {
  const task = (id: string, title: string, date: string | null) => ({
    id, title, notes: '', status: 'open' as const, bucket: date ? ('scheduled' as const) : ('inbox' as const), date, time: null, deadline: null,
    priority: 0 as const, project: null, tags: [], repeat: null, routineId: null, source: null, order: 0,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', doneAt: null
  })

  it('the exported file has no spaced particles or formal endings', () => {
    const out = renderExport(
      { today: TODAY, overdue: [task('o', '정리', '2026-11-25')], dueToday: [task('a', '보고서', TODAY)], upcoming: [], someday: [], inbox: [task('i', '메일', null)], doneToday: [] },
      { writingLines: [] }
    )
    expect(out.startsWith(FILE_COMMENT)).toBe(true)
    expect(problems(out)).toEqual([])
  })

  it('an old-wording note line is treated as the note, not as the user\'s text', () => {
    const oldNote = '<!-- 아래에 "- [ ] 할 일" 을 적으면 Octopus 수신함으로 가져가고, 가져간 줄은 지워져요. -->'
    expect(oldNote).not.toBe(WRITING_NOTE)
    const r = extractCaptured([oldNote, '- [ ] 새 할 일', '내가 쓴 글'])
    expect(r.items).toEqual(['새 할 일'])
    expect(r.rest).toEqual(['내가 쓴 글'])
    // 다시 그리면 안내 줄은 현재 문구 하나뿐.
    const out = renderExport({ today: TODAY, overdue: [], dueToday: [], upcoming: [], someday: [], inbox: [], doneToday: [] }, { writingLines: r.rest })
    const lines = out.split('\n')
    expect(lines.filter((l) => l.includes('적으면 Octopus 수신함으로'))).toEqual([WRITING_NOTE])
    expect(lines.indexOf(WRITING_HEADING)).toBeGreaterThan(0)
  })
})
