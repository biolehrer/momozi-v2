// Prüft die Regel für Strichdaten: Schreibwörter der Lektionen brauchen sie, übrige Wörter geben nur einen Hinweis.
import { describe, expect, it } from 'vitest'
import { checkStrokes } from './stroke-rules.ts'

const has = (c: string) => '你好我叫'.includes(c)

describe('checkStrokes', () => {
  it('lässt Schreibwörter mit Strichdaten durch', () => {
    const r = checkStrokes({ write: [{ where: 'h1-l01', keys: ['你好|ni3 hao3', '叫|jiao4'] }], words: ['我|wo3'], has })
    expect(r.problems).toEqual([])
    expect(r.notes).toEqual([])
    expect(r.summary).toBe('3 Zeichen zum Schreiben aus den Lektionen')
  })

  it('meldet Schreibwörter ohne Strichdaten als Fehler', () => {
    const r = checkStrokes({ write: [{ where: 'h1-l02', keys: ['谢谢|xie4 xie5'] }], words: [], has })
    expect(r.problems).toEqual(['h1-l02: keine Strichdaten für „谢“ (write: „谢谢|xie4 xie5“)'])
  })

  it('übrige Wörter ohne Strichdaten nur als Hinweis, ohne Buchstaben und Satzzeichen', () => {
    const r = checkStrokes({ write: [], words: ['卡拉OK|ka3 la1 o1 k', '谢谢|xie4 xie5'], has })
    expect(r.problems).toEqual([])
    expect(r.notes[0]).toMatch(/^3 Zeichen der Wortlisten ohne Strichdaten .*: 卡 拉 谢$/)
  })
})
