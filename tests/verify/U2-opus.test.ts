// @vitest-environment jsdom
/// <reference lib="dom" />
/// <reference path="../../src/renderer/global.d.ts" />
// U2 독립 검증(Opus): 같은 동작은 같은 이름·같은 예시. 입력 안내, 원형 메뉴 이름, 승인 미리보기 날짜 표기, 겹친 설명.
import { createElement, type ComponentType } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ko } from '../../src/renderer/i18n/ko'
import { formatWhen } from '../../src/shared/tasks/formatDate'
import { installBackend, type Backend } from '../renderer/backend'

const TODAY = '2026-11-26' // 목
const FULL = ko.tasks.quickInputPlaceholder
const SHORT = ko.tasks.quickInputPlaceholderShort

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
  b.t.repo.create({ title: '보고서', date: TODAY })
  b.memoRepo.create('장보기 목록')
  user = userEvent.setup()
})
afterEach(() => {
  cleanup()
  b.t.db.close()
  vi.useRealTimers()
})

const placeholders = (root: ParentNode = document): string[] =>
  Array.from(root.querySelectorAll('input[placeholder], textarea[placeholder]')).map((el) => el.getAttribute('placeholder') ?? '')

async function openHome(): Promise<void> {
  render(createElement(App))
  await screen.findByRole('region', { name: ko.home.cards.todo })
}
async function goTo(label: string): Promise<void> {
  await user.click(within(screen.getByRole('navigation', { name: ko.nav.label })).getByRole('button', { name: label }))
  await new Promise((r) => setTimeout(r, 150))
}

describe('U2 (Opus) input hints', () => {
  it('the undated task inputs share one sentence (short form allowed on the narrow home card)', async () => {
    expect(FULL).toContain('예:')
    expect(SHORT.length).toBeLessThan(FULL.length)
    expect(FULL.startsWith(SHORT)).toBe(true)
    await openHome()
    const home = placeholders(screen.getByRole('region', { name: ko.home.cards.todo }))
    expect(home.some((p) => p === FULL || p === SHORT)).toBe(true)
    await goTo(ko.nav.tasks)
    expect(placeholders()).toContain(FULL)
  })

  it('date-specific inputs keep the date-less example (no "내일")', async () => {
    const day = ko.home.localCalendar.addPlaceholder
    expect(day).toContain('예:')
    expect(day).not.toMatch(/내일|오늘/)
    await openHome()
    await goTo(ko.nav.calendar)
    expect(placeholders()).toContain(day)
  })

  it('every memo input says the same thing', async () => {
    await openHome()
    const homeMemo = placeholders(screen.getByRole('region', { name: ko.home.cards.memo }))
    expect(homeMemo).toEqual(['메모 추가'])
    await goTo(ko.nav.memos)
    expect(placeholders()).toContain('메모 추가')
  })

  it('checklist item input uses "체크리스트 항목 추가" with an example and no Enter hint', async () => {
    await openHome()
    await goTo(ko.nav.routines)
    const hint = placeholders().find((p) => p.startsWith('체크리스트 항목 추가'))
    expect(hint).toBeTruthy()
    expect(hint).not.toMatch(/Enter/)
  })
})

describe('U2 (Opus) pie menu names', () => {
  it('each wedge name is the name in the settings list (no parentheses, no 바로)', async () => {
    await openHome()
    await user.click(screen.getByRole('button', { name: ko.pie.menuLabel }))
    const wedges = within(await screen.findByRole('menu')).getAllByRole('menuitem').map((el) => el.getAttribute('aria-label') ?? '')
    expect(wedges.length).toBe(8)
    await user.keyboard('{Escape}')
    await goTo(ko.nav.settings)
    const options = new Set(Array.from(document.querySelectorAll('select option')).map((o) => (o.textContent ?? '').trim()))
    for (const w of wedges) {
      const match = [...options].some((o) => o === w || o.startsWith(`${w} · `))
      expect(match, `wedge "${w}" not in settings`).toBe(true)
    }
    for (const o of options) {
      expect(o, o).not.toMatch(/바로 추가|\(연결/)
    }
  })
})

describe('U2 (Opus) dates in previews', () => {
  it('formatWhen reads like the task chips', () => {
    expect(formatWhen('2026-11-27', '15:00', TODAY)).toBe('내일 15:00')
    expect(formatWhen('2026-11-26', null, TODAY)).toBe('오늘')
    expect(formatWhen('2026-12-01', '14:00', TODAY)).toBe('12/1 (화) 14:00')
    expect(formatWhen('2027-01-04', null, TODAY)).toMatch(/^2027\/1\/4 \(월\)$/)
  })

  it('add_task approval preview has no ISO date', async () => {
    const p = '../../src/main/core/command/tools/coreTools'
    const mod = (await import(p)) as Record<string, unknown>
    const src = Object.values(mod).map(String).join('\n')
    // 미리보기가 공용 표기 함수를 쓰는지 코드로 확인(ISO 를 그대로 잇는 템플릿이 없다).
    expect(src).not.toMatch(/날짜: \$\{[^}]*\.date\}/)
  })
})

describe('U2 (Opus) said once', () => {
  it('inbox header is one line and the incoming section explains once; detail [안 하기] help is not body text', async () => {
    await openHome()
    await goTo(ko.nav.tasks)
    await user.click(within(screen.getByRole('navigation', { name: ko.tasks.viewsNavLabel })).getByRole('button', { name: new RegExp(ko.tasks.views.inbox) }))
    await screen.findByRole('heading', { level: 1, name: ko.tasks.views.inbox })
    const text = document.body.textContent ?? ''
    expect(text.match(/연결된 도구/g)?.length ?? 0).toBeLessThanOrEqual(1)
    await goTo(ko.nav.tasks)
    await user.click(within(screen.getByRole('navigation', { name: ko.tasks.viewsNavLabel })).getByRole('button', { name: new RegExp(ko.tasks.views.today) }))
    await user.click(await screen.findByText('보고서'))
    const detail = await screen.findByRole('complementary', { name: ko.tasks.detail.title })
    const help = ko.tasks.detail.cancelHelp
    const cancelBtn = within(detail).getByRole('button', { name: ko.tasks.detail.cancelTask })
    // 보이는 본문 단락으로는 없고, 버튼 설명으로만 있다.
    const visibleParas = Array.from(detail.querySelectorAll('p')).filter((p) => !p.className.includes('sr-only') && p.textContent === help)
    expect(visibleParas).toEqual([])
    const describedBy = cancelBtn.getAttribute('aria-describedby')
    expect(cancelBtn.getAttribute('title') === help || (describedBy && document.getElementById(describedBy)?.textContent === help)).toBe(true)
  })
})
