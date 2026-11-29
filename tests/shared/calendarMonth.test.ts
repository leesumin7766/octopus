import { describe, expect, it } from 'vitest'
import { gridRange, monthGridDates, monthOf, monthOfWeek, shiftWeek, weekDates, weekStart, shiftMonth } from '../../src/shared/calendar/month'

// C1-06: 월·연도 경계, 윤년, 42칸(6주) 격자. 날짜는 모두 YYYY-MM-DD 문자열이다.

describe('month grid', () => {
  it('November 2026 starts on the Monday on or before the 1st and always has 42 cells', () => {
    const cells = monthGridDates({ year: 2026, month: 11 }) // 2026-11-01 은 일요일 → 그 주의 월요일은 10-26
    expect(cells).toHaveLength(42)
    expect(cells[0]).toBe('2026-10-26')
    expect(cells[6]).toBe('2026-11-01')
    expect(cells.at(-1)).toBe('2026-12-06')
  })

  it('a month that starts mid-week is padded with the end of the previous month', () => {
    const cells = monthGridDates({ year: 2026, month: 12 }) // 2026-12-01 은 화요일
    expect(cells[0]).toBe('2026-11-30')
    expect(cells[1]).toBe('2026-12-01')
    expect(cells.at(-1)).toBe('2027-01-10')
  })

  it('December to January crosses the year boundary without skipping or repeating days', () => {
    const cells = monthGridDates({ year: 2026, month: 12 })
    const i = cells.indexOf('2026-12-31')
    expect(cells[i + 1]).toBe('2027-01-01')
    expect(new Set(cells).size).toBe(42)
  })

  it('February 2028 (leap year) contains the 29th and no 30th', () => {
    const cells = monthGridDates({ year: 2028, month: 2 })
    expect(cells).toContain('2028-02-29')
    expect(cells.filter((c) => c.startsWith('2028-02-')).length).toBe(29)
    expect(cells.some((c) => c === '2028-02-30')).toBe(false)
  })

  it('February 2027 (common year) ends on the 28th', () => {
    const cells = monthGridDates({ year: 2027, month: 2 })
    expect(cells.filter((c) => c.startsWith('2027-02-')).length).toBe(28)
    expect(cells).not.toContain('2027-02-29')
  })

  it('gridRange returns the first and last cell', () => {
    expect(gridRange({ year: 2026, month: 11 })).toEqual({ from: '2026-10-26', to: '2026-12-06' })
  })

  it('rejects months outside 1-12', () => {
    expect(() => monthGridDates({ year: 2026, month: 0 })).toThrow(RangeError)
    expect(() => monthGridDates({ year: 2026, month: 13 })).toThrow(RangeError)
  })
})

describe('month navigation', () => {
  it('shiftMonth wraps the year in both directions', () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth({ year: 2027, month: 1 }, -1)).toEqual({ year: 2026, month: 12 })
    expect(shiftMonth({ year: 2026, month: 3 }, 9)).toEqual({ year: 2026, month: 12 })
  })

  it('monthOf reads the year and month of a date string', () => {
    expect(monthOf('2027-01-01')).toEqual({ year: 2027, month: 1 })
    expect(monthOf('2028-02-29')).toEqual({ year: 2028, month: 2 })
  })
})

describe('Monday-start grid and weeks', () => {
  it('a month whose 1st is a Monday starts its grid on the 1st; always begins on a Monday', () => {
    expect(monthGridDates({ year: 2026, month: 6 })[0]).toBe('2026-06-01') // 2026-06-01 은 월요일
    for (const [year, month] of [[2024, 2], [2026, 2], [2027, 1], [2026, 8]]) {
      expect(new Date(monthGridDates({ year, month })[0] + 'T00:00:00').getDay()).toBe(1)
    }
  })

  it('leap day and year change fall into the right cells', () => {
    expect(monthGridDates({ year: 2028, month: 2 })).toContain('2028-02-29')
    const cells = monthGridDates({ year: 2027, month: 1 }) // 2027-01-01 은 금요일
    expect(cells[0]).toBe('2026-12-28')
    expect(cells[4]).toBe('2027-01-01')
  })

  it('weekStart/weekDates give Monday..Sunday of the week a date is in (a Sunday belongs to the week before)', () => {
    expect(weekStart('2026-11-25')).toBe('2026-11-23')
    expect(weekStart('2026-11-29')).toBe('2026-11-23') // 일요일
    expect(weekStart('2026-11-23')).toBe('2026-11-23')
    expect(weekDates('2026-11-25')).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'])
    expect(weekDates('2026-12-30').at(-1)).toBe('2027-01-03') // 해를 걸침
  })

  it('shiftWeek moves whole weeks (to the Monday); monthOfWeek is the month holding the Thursday', () => {
    expect(shiftWeek('2026-11-25', 1)).toBe('2026-11-30')
    expect(shiftWeek('2026-11-25', -1)).toBe('2026-11-16')
    expect(monthOfWeek('2026-11-30')).toEqual({ year: 2026, month: 12 }) // 11/30(월)~12/6, 목요일은 12/3
    expect(monthOfWeek('2026-12-28')).toEqual({ year: 2026, month: 12 }) // 목요일 12/31
    expect(monthOfWeek('2025-12-29')).toEqual({ year: 2026, month: 1 }) // 목요일 2026-01-01: 해가 걸쳐도 목요일의 달
  })
})
