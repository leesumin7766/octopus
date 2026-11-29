import { describe, expect, it } from 'vitest'
import { ko } from '../../src/renderer/i18n/ko'

// 말투·띄어쓰기 기준(6단계 U1): 영문·숫자·따옴표·괄호 뒤 조사는 붙여 쓰고, 문장은 해요체다.
// ko.ts 의 모든 문구(함수 문구는 예시 값을 넣어 만든 글)를 훑는다.
function strings(value: unknown, path: string, out: { path: string; text: string }[]): void {
  if (typeof value === 'string') out.push({ path, text: value })
  else if (typeof value === 'function') {
    const make = value as (...args: unknown[]) => unknown
    for (const args of [['Abc', 'Abc', 'Abc'], [3, 3, 3], [['Abc']]]) {
      try {
        const made = make(...args)
        if (typeof made === 'string') {
          out.push({ path, text: made })
          break
        }
      } catch {
        // 다음 예시로
      }
    }
  } else if (Array.isArray(value)) value.forEach((item, index) => strings(item, `${path}[${index}]`, out))
  else if (value !== null && typeof value === 'object') for (const [key, item] of Object.entries(value)) strings(item, `${path}.${key}`, out)
}

const PARTICLE = /[A-Za-z0-9"'”’)\]] (가|이|에서는|에서도|에서|에만|에도|에는|으로는|로는|를|을|으로|로|에|의|은|는|와|과|처럼)(?=[\s.,!?·)(]|$)/
const FORMAL = /습니다|니다\.|니다$/ // 마침표 없는 제목·한 줄 글의 '~니다'도 잡는다
/** '을(를)' 같은 괄호 조사는 쓰지 않는다(문장을 바꿔 조사가 필요 없게 쓴다). */
const PAREN_PARTICLE = /(을\(를\)|를\(을\)|이\(가\)|가\(이\)|은\(는\)|는\(은\)|와\(과\)|과\(와\))/

/** 꼭 필요한 예외(경로 앞부분 → 이유). 비어 있는 것이 정상이다. */
const EXCEPTIONS: Record<string, string> = {}

describe('ko.ts wording', () => {
  const all: { path: string; text: string }[] = []
  strings(ko, 'ko', all)
  const checked = all.filter((entry) => !Object.keys(EXCEPTIONS).some((prefix) => entry.path.startsWith(prefix)))

  it('has text to check', () => expect(all.length).toBeGreaterThan(300))

  it('attaches particles to Latin letters, digits, quotes and brackets', () => {
    expect(checked.filter((e) => PARTICLE.test(e.text)).map((e) => `${e.path}: ${e.text}`)).toEqual([])
  })

  it('has no bracketed particles like 을(를)', () => {
    expect(checked.filter((e) => PAREN_PARTICLE.test(e.text)).map((e) => `${e.path}: ${e.text}`)).toEqual([])
  })

  it('uses the polite 해요 style, not 합니다 style', () => {
    expect(checked.filter((e) => FORMAL.test(e.text)).map((e) => `${e.path}: ${e.text}`)).toEqual([])
  })
})
