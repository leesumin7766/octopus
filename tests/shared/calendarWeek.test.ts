import { describe, expect, it } from 'vitest'
import type { Ghost } from '../../src/shared/calendar/ghosts'
import { limitItems, summarizeDay, weekItemsOf, weekTitle } from '../../src/shared/calendar/week'
import type { Task } from '../../src/shared/tasks/types'

const task = (over: Partial<Task>): Task => ({
  id: over.title ?? 'x', title: 'x', notes: '', status: 'open', bucket: 'scheduled', date: '2026-11-25', time: null, deadline: null, priority: 0,
  project: null, tags: [], repeat: null, routineId: null, source: null, order: 0, createdAt: '', updatedAt: '', doneAt: null, ...over
})
const ghost = (over: Partial<Ghost>): Ghost => ({ id: 'g', date: '2026-11-26', title: 'g', time: null, kind: 'repeat', openTaskId: null, openDate: null, ...over })

describe('weekTitle', () => {
  it('same month: "11월 23일 – 29일"; month crossing; year crossing keeps both years', () => {
    expect(weekTitle('2026-11-23')).toBe('11월 23일 – 29일')
    expect(weekTitle('2026-11-30')).toBe('11월 30일 – 12월 6일')
    expect(weekTitle('2026-12-28')).toBe('2026년 12월 28일 – 2027년 1월 3일')
  })
})

describe('weekItemsOf', () => {
  it('timed by time, then untimed, then done, then dimmed repeats; checklist items are marked', () => {
    const items = weekItemsOf(
      [task({ title: '늦은 일', time: '15:00' }), task({ title: '끝낸 일', status: 'done' }), task({ title: '시각 없음' }), task({ title: '이른 일', time: '09:00' }), task({ title: '체크 항목', routineId: 'R' })],
      [ghost({ id: 'a', title: '반복 B', time: '10:00' }), ghost({ id: 'b', title: '반복 A', time: null })]
    )
    expect(items.map((i) => i.title)).toEqual(['이른 일', '늦은 일', '시각 없음', '체크 항목', '끝낸 일', '반복 B', '반복 A'])
    expect(items.find((i) => i.title === '체크 항목')?.checklist).toBe(true)
    expect(items.find((i) => i.title === '끝낸 일')?.done).toBe(true)
    expect(items.filter((i) => i.kind === 'ghost')).toHaveLength(2)
  })

  it('limitItems keeps the first N and counts the rest; summarizeDay gives first title, others and repeats', () => {
    expect(limitItems([1, 2, 3, 4, 5, 6, 7], 5)).toEqual({ shown: [1, 2, 3, 4, 5], more: 2 })
    expect(limitItems([1, 2], 5)).toEqual({ shown: [1, 2], more: 0 })
    const items = weekItemsOf([task({ title: '첫째' }), task({ title: '둘째' }), task({ title: '셋째' })], [ghost({})])
    expect(summarizeDay(items)).toEqual({ titles: ['첫째', '둘째', '셋째'], remaining: 3, allDone: false, ghosts: 1 })
    expect(summarizeDay(weekItemsOf([], [ghost({})]))).toEqual({ titles: [], remaining: 0, allDone: false, ghosts: 1 })
  })

  it('the summary leaves finished tasks out of the titles; a day with only finished tasks is allDone', () => {
    const mixed = weekItemsOf([task({ title: '남은', time: '10:00' }), task({ title: '끝', status: 'done' }), task({ title: '시각 없음' })], [])
    expect(summarizeDay(mixed)).toEqual({ titles: ['남은', '시각 없음'], remaining: 2, allDone: false, ghosts: 0 })
    const done = weekItemsOf([task({ title: '끝1', status: 'done' }), task({ title: '끝2', status: 'done' })], [])
    expect(summarizeDay(done)).toEqual({ titles: [], remaining: 0, allDone: true, ghosts: 0 })
    expect(summarizeDay([])).toEqual({ titles: [], remaining: 0, allDone: false, ghosts: 0 })
  })
})
