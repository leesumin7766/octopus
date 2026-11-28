// U8 독립 검증(Opus): 한국어는 낱말 단위로 줄바꿈하되, 긴 경로·주소·미리보기는 넘치지 않게 글자 단위로 접힌다.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const R = join(__dirname, '..', '..', 'src', 'renderer')
const read = (p: string): string => readFileSync(join(R, p), 'utf8')

describe('U8 (Opus) line breaking', () => {
  it('body keeps Korean words whole but lets unbroken strings wrap anywhere', () => {
    const css = read('index.css').replace(/\/\*[\s\S]*?\*\//g, '')
    const body = /body\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(body).toMatch(/word-break:\s*keep-all/)
    expect(body).toMatch(/overflow-wrap:\s*anywhere/)
  })

  it('places that show paths, URLs or file text still break inside long strings', () => {
    const obsidian = read('arms/ObsidianScreen.tsx')
    // 볼트 경로는 글자 단위, 미리보기 pre 는 줄바꿈 유지 + 긴 낱말 접기.
    expect(obsidian).toMatch(/font-mono[^"']*break-all|break-all[^"']*font-mono/)
    expect(obsidian).toMatch(/<pre[^>]*className="[^"]*(whitespace-pre-wrap|break-words|break-all)/)
    const mcp = read('arms/McpSection.tsx')
    expect(mcp).toMatch(/break-all|break-words|overflow-wrap|truncate/)
  })

  it('Obsidian screen stacks by its own width, not the window width', () => {
    const obsidian = read('arms/ObsidianScreen.tsx')
    expect(obsidian).toMatch(/@container/)
    expect(obsidian).toMatch(/@min-\[\d+px\]:grid-cols-2/)
    expect(obsidian).not.toMatch(/\bmin-\[640px\]:grid-cols-2/)
  })
})
