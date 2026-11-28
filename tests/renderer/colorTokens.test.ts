import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// 화면 기준(UI_STANDARD) 4장: 색은 index.css 토큰만 쓴다. 화면 코드(.tsx)에 16진수 색이나 Tailwind 기본 색 이름(red-600 같은 것)을 직접 쓰지 못하게 막는다.
const ROOT = join(__dirname, '..', '..', 'src', 'renderer')

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.(tsx|css)$/.test(name) ? [path] : []
  })
}

// 'translate-x-1/2' 같은 이름 안의 'slate-' 는 제외한다.
const OLD_COLOR = /(?<![\w-])(slate|indigo)-\d/

describe('color tokens', () => {
  const all = files(ROOT)

  it('finds the renderer files', () => {
    expect(all.length).toBeGreaterThan(40)
  })

  it('no renderer .tsx/.css uses Tailwind slate-* or indigo-*', () => {
    const found = all
      .flatMap((file) =>
        readFileSync(file, 'utf8')
          .split('\n')
          .map((line, index) => ({ file, line: index + 1, text: line }))
      )
      .filter((entry) => OLD_COLOR.test(entry.text))
      .map((entry) => `${entry.file.slice(ROOT.length + 1)}:${entry.line}: ${entry.text.trim().slice(0, 100)}`)
    expect(found).toEqual([])
  })

  const tsx = all.filter((file) => file.endsWith('.tsx'))
  const lines = (file: string): { where: string; text: string }[] =>
    readFileSync(file, 'utf8')
      .split('\n')
      .map((text, index) => ({ where: `${file.slice(ROOT.length + 1)}:${index + 1}`, text }))

  // 꼭 필요한 예외: 파일 경로(renderer 기준) → 이유. 지금은 없다(원형 메뉴 SVG 도 index.css 의 --color-wedge* 를 쓴다).
  const EXCEPTIONS: Record<string, string> = {}

  it('no .tsx writes a hex colour; use a token from index.css', () => {
    const found = tsx
      .filter((file) => !(file.slice(ROOT.length + 1).replaceAll('\\', '/') in EXCEPTIONS))
      .flatMap(lines)
      .filter((entry) => /#[0-9a-fA-F]{3,8}\b/.test(entry.text))
      .map((entry) => `${entry.where}: ${entry.text.trim().slice(0, 100)}`)
    expect(found).toEqual([])
  })

  it('no .tsx uses a Tailwind default colour name with a shade (red-600, amber-50 ...)', () => {
    const NAMED = /(?<![\w-])(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/
    const found = tsx
      .flatMap(lines)
      .filter((entry) => NAMED.test(entry.text))
      .map((entry) => `${entry.where}: ${entry.text.trim().slice(0, 100)}`)
    expect(found).toEqual([])
  })

  it('every token the screens use exists in index.css', () => {
    const css = readFileSync(join(ROOT, 'index.css'), 'utf8')
    for (const name of ['ink-2', 'muted', 'faint', 'line-strong', 'tint', 'accent-line', 'danger', 'danger-soft', 'success', 'success-soft', 'warn', 'warn-soft', 'info', 'wedge', 'wedge-off', 'wedge-line']) {
      expect(css).toContain(`--color-${name}:`)
    }
  })
})

describe('Korean line breaking and the Obsidian layout', () => {
  it('index.css breaks Korean at words (keep-all) but lets long unspaced strings wrap anywhere', () => {
    const css = readFileSync(join(ROOT, 'index.css'), 'utf8')
    expect(css).toMatch(/body\s*\{[^}]*word-break:\s*keep-all/)
    expect(css).toMatch(/body\s*\{[^}]*overflow-wrap:\s*anywhere/)
  })

  it('the Obsidian screen stacks into one column below 760px of its own width (container query), two columns above', () => {
    const src = readFileSync(join(ROOT, 'arms', 'ObsidianScreen.tsx'), 'utf8')
    expect(src).toContain('@container')
    expect(src).toContain('grid-cols-1')
    expect(src).toContain('@min-[760px]:grid-cols-2')
    expect(src).not.toContain('min-[640px]:grid-cols-2') // 창 폭이 아니라 화면 자신의 폭을 본다
  })
})
