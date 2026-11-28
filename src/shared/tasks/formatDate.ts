import { diffDays, parseDate, weekdayOf } from './dates'

// 날짜를 사람이 읽는 말로: 할 일 칩·입력 미리보기·지시하기 승인 카드가 모두 이 함수를 쓴다(main·renderer 공용).

export const RELATIVE_DAY = { today: '오늘', tomorrow: '내일', yesterday: '어제' } as const
export const WEEKDAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'] as const

/** 오늘·내일·어제는 말로, 나머지는 "3/11 (수)" (다른 해면 연도 포함). */
export function formatDate(date: string, today: string): string {
  const offset = diffDays(date, today)
  if (offset === 0) return RELATIVE_DAY.today
  if (offset === 1) return RELATIVE_DAY.tomorrow
  if (offset === -1) return RELATIVE_DAY.yesterday

  const { year, month, day } = parseDate(date)
  const base = `${month}/${day} (${WEEKDAY_NAMES[weekdayOf(date)]})`
  return year === parseDate(today).year ? base : `${year}/${base}`
}

/** 날짜와 시각을 이어서: "내일 15:00", "12/1 (화) 14:00". 시각이 없으면 날짜만. */
export function formatWhen(date: string, time: string | null, today: string): string {
  return time ? `${formatDate(date, today)} ${time}` : formatDate(date, today)
}
