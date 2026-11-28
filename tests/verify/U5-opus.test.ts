// U5 독립 검증(Opus): 색 토큰이 읽기에 충분한 대비를 갖고, 화면 코드에 토큰 밖의 색(16진수·rgb()·기본 팔레트)이 없다.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..', 'src', 'renderer')
const css = readFileSync(join(ROOT, 'index.css'), 'utf8')

function token(name: string): string {
  const m = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css)
  if (!m) throw new Error(`token ${name} missing`)
  return m[1]
}
function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const WHITE = '#ffffff'

describe('U5 (Opus) token contrast', () => {
  // 본문·상태 글자는 4.5:1 이상(WCAG AA). faint 는 완료·비활성 글자 전용이라 3:1 이상만 본다.
  const pairs: [string, string, string, number][] = [
    ['ink on page', token('ink'), token('page'), 4.5],
    ['ink-2 on white', token('ink-2'), WHITE, 4.5],
    ['muted on white', token('muted'), WHITE, 4.5],
    ['muted on page', token('muted'), token('page'), 4.5],
    ['accent on white', token('accent'), WHITE, 4.5],
    ['white on accent (buttons)', WHITE, token('accent'), 4.5],
    ['danger on white', token('danger'), WHITE, 4.5],
    ['danger on danger-soft', token('danger'), token('danger-soft'), 4.5],
    ['success on success-soft', token('success'), token('success-soft'), 4.5],
    ['warn on warn-soft', token('warn'), token('warn-soft'), 4.5],
    ['info on white', token('info'), WHITE, 4.5],
    ['faint on white (done/disabled only)', token('faint'), WHITE, 3]
  ]
  it.each(pairs)('%s', (_name, fg, bg, min) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min)
  })
})

describe('U5 (Opus) no colors outside the tokens in screen code', () => {
  function files(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const p = join(dir, name)
      return statSync(p).isDirectory() ? files(p) : /\.(tsx|ts)$/.test(name) ? [p] : []
    })
  }
  const PALETTE = /\b(?:text|bg|border|ring|fill|stroke|from|to|via|outline|decoration|shadow|divide|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/
  const RAW = [/#[0-9a-fA-F]{3,8}\b(?![^\n]*\/\/ *token-ok)/, /\brgba?\(/, /\bhsla?\(/, PALETTE]

  it('renderer .ts/.tsx files use only token classes', () => {
    const offenders: string[] = []
    for (const f of files(ROOT)) {
      const lines = readFileSync(f, 'utf8').split('\n')
      lines.forEach((line, i) => {
        const code = line.replace(/\/\/.*$/, '').replace(/^\s*\*.*$/, '')
        // 주석과 '#프로젝트' 같은 글자(한글 뒤 #)는 색이 아니다.
        if (RAW.some((re) => re.test(code) && !/#[가-힣]/.test(code.match(re)?.[0] ?? ''))) offenders.push(`${relative(ROOT, f)}:${i + 1}: ${line.trim().slice(0, 90)}`)
      })
    }
    expect(offenders).toEqual([])
  })
})
