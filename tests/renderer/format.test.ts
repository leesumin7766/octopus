import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatDays,
  formatRepeat,
  formatTimestamp,
  isPastDate,
  msUntilNextMidnight,
  splitTags
} from '../../src/renderer/tasks/format'

describe('formatDate', () => {
  const today = '2026-03-10' // 화요일

  it('uses words near today', () => {
    expect(formatDate('2026-03-10', today)).toBe('오늘')
    expect(formatDate('2026-03-11', today)).toBe('내일')
    expect(formatDate('2026-03-09', today)).toBe('어제')
  })

  it('otherwise month/day with the weekday', () => {
    expect(formatDate('2026-03-12', today)).toBe('3/12 (목)')
    expect(formatDate('2026-02-01', today)).toBe('2/1 (일)')
  })

  it('adds the year when it is not this year', () => {
    expect(formatDate('2027-01-05', today)).toBe('2027/1/5 (화)')
  })

  it('year-end boundary: next day across the new year is still "내일", later dates show the new year', () => {
    expect(formatDate('2027-01-01', '2026-12-31')).toBe('내일')
    expect(formatDate('2027-01-05', '2026-12-31')).toBe('2027/1/5 (화)')
    expect(formatDate('2026-12-31', '2026-12-31')).toBe('오늘')
  })

  it('a past date in the previous year shows that year', () => {
    expect(formatDate('2026-12-30', '2027-01-02')).toBe('2026/12/30 (수)')
  })

  it('same year, two-digit month and day are not padded', () => {
    expect(formatDate('2026-11-27', '2026-11-24')).toBe('11/27 (금)')
  })
})

describe('dayHeading and formatClock', () => {
  it('near days show the word, then the date', async () => {
    const { dayHeading } = await import('../../src/renderer/tasks/format')
    const today = '2026-11-24'
    expect(dayHeading('2026-11-24', today)).toBe('오늘 · 11/24 (화)')
    expect(dayHeading('2026-11-25', today)).toBe('내일 · 11/25 (수)')
    expect(dayHeading('2026-11-23', today)).toBe('어제 · 11/23 (월)')
  })

  it('other days show the date only; across the year end the year is shown when it is not this year', async () => {
    const { dayHeading } = await import('../../src/renderer/tasks/format')
    expect(dayHeading('2026-11-27', '2026-11-24')).toBe('11/27 (금)')
    expect(dayHeading('2026-12-31', '2026-12-30')).toBe('내일 · 12/31 (목)')
    expect(dayHeading('2027-01-05', '2026-12-31')).toBe('2027/1/5 (화)')
  })

  it('formatClock is the local HH:mm', async () => {
    const { formatClock } = await import('../../src/renderer/tasks/format')
    expect(formatClock(new Date(2026, 10, 24, 9, 5).toISOString())).toBe('09:05')
    expect(formatClock(new Date(2026, 10, 24, 15, 20).toISOString())).toBe('15:20')
  })
})

describe('formatTimestamp', () => {
  it('uses the same day rule, then the time as HH:mm', () => {
    expect(formatTimestamp(new Date(2026, 2, 10, 15, 0).toISOString(), '2026-03-10')).toBe('오늘 15:00')
    expect(formatTimestamp(new Date(2026, 2, 3, 9, 5).toISOString(), '2026-03-10')).toBe('3/3 (화) 09:05')
  })
})

describe('formatRepeat', () => {
  it('daily / weekly / monthly / yearly', () => {
    expect(formatRepeat({ freq: 'daily', interval: 1 })).toBe('매일')
    expect(formatRepeat({ freq: 'weekly', interval: 1 })).toBe('매주')
    expect(formatRepeat({ freq: 'weekly', interval: 1, byWeekday: [5, 1, 3] })).toBe('매주 월 수 금')
    expect(formatRepeat({ freq: 'monthly', interval: 1 })).toBe('매월')
    expect(formatRepeat({ freq: 'monthly', interval: 1, byMonthDay: 15 })).toBe('매월 15일')
    expect(formatRepeat({ freq: 'yearly', interval: 1 })).toBe('매년')
  })

  it('weekdays', () => {
    expect(formatRepeat({ freq: 'weekly', interval: 1, byWeekday: [1, 2, 3, 4, 5] })).toBe('평일')
  })

  it('intervals', () => {
    expect(formatRepeat({ freq: 'daily', interval: 2 })).toBe('2일마다')
    expect(formatRepeat({ freq: 'weekly', interval: 2, byWeekday: [1] })).toBe('2주마다 월')
    expect(formatRepeat({ freq: 'monthly', interval: 3 })).toBe('3개월마다')
    expect(formatRepeat({ freq: 'yearly', interval: 2 })).toBe('2년마다')
  })
})

describe('helpers', () => {
  it('isPastDate', () => {
    expect(isPastDate('2026-03-09', '2026-03-10')).toBe(true)
    expect(isPastDate('2026-03-10', '2026-03-10')).toBe(false)
  })

  it('msUntilNextMidnight counts to the next local midnight', () => {
    expect(msUntilNextMidnight(new Date(2026, 2, 10, 23, 59, 0))).toBe(60_000)
    expect(msUntilNextMidnight(new Date(2026, 2, 10, 0, 0, 0))).toBe(24 * 60 * 60 * 1000)
    expect(msUntilNextMidnight(new Date(2026, 11, 31, 12, 0, 0))).toBe(12 * 60 * 60 * 1000)
  })

  it('splitTags trims, drops empties and duplicates', () => {
    expect(splitTags('a, b, ,a,  c ')).toEqual(['a', 'b', 'c'])
    expect(splitTags('')).toEqual([])
  })
})

describe('weekday words run Monday to Sunday (S6)', () => {
  it('formatDays: [0,1] → "월 일", [3,0,1] → "월 수 일", [1,6,0] → "월 토 일"; 매일·평일·주말([0,6] 정확히)은 이름 그대로', () => {
    expect(formatDays([0, 1])).toBe('월 일')
    expect(formatDays([1, 6, 0])).toBe('월 토 일')
    expect(formatDays([6, 0])).toBe('주말') // 토·일 둘뿐이면 이름이 이긴다
    expect(formatDays([3, 0, 1])).toBe('월 수 일')
    expect(formatDays([0, 1, 2, 3, 4, 5, 6])).toBe('매일')
    expect(formatDays([1, 2, 3, 4, 5])).toBe('평일')
    expect(formatDays([0, 6])).toBe('주말')
  })

  it('formatRepeat (the chip on a task) lists weekdays Monday first too', () => {
    expect(formatRepeat({ freq: 'weekly', interval: 1, byWeekday: [0, 1] })).toBe('매주 월 일')
    expect(formatRepeat({ freq: 'weekly', interval: 2, byWeekday: [6, 0] })).toContain('토 일')
  })
})

