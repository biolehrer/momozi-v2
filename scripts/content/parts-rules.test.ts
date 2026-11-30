import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types'
import { MAX_PART, checkWordParts } from './parts-rules'

const W = (s: string, n: string): [string, Word] => [`${s}|${n}`, { s, n, m: 'x' }]
const words = new Map<string, Word>([W('你好', 'ni3 hao3'), W('好', 'hao3'), W('出租车', 'chu1 zu1 che1'), W('一点儿', 'yi4 dian3 r5')])
const TODAY = '2026-11-30'
const ctx = { words, today: TODAY }
const FILE = 'content/hsk1/word-parts.json'

function valid(): { level?: number; reviewed?: { by: string; date: string }; words: Record<string, unknown> } {
  return {
    level: 1,
    reviewed: { by: 'Claude', date: TODAY },
    words: {
      '你好|ni3 hao3': [
        ['你', 'du'],
        ['好', 'gut'],
      ],
      '出租车|chu1 zu1 che1': [
        ['出租', 'vermieten'],
        ['车', 'Wagen'],
      ],
      '一点儿|yi4 dian3 r5': [
        ['一', 'eins'],
        ['点', 'Punkt'],
        ['儿', '(r-Endung)'],
      ],
    },
  }
}

describe('checkWordParts', () => {
  it('lässt eine gültige Datei durch', () => {
    const r = checkWordParts(FILE, valid(), ctx)
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('3 Wörter')
  })

  it('verlangt Prüfvermerk und passende Stufe', () => {
    const d = valid()
    delete d.reviewed
    d.level = 2
    const problems = checkWordParts(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('Prüfvermerk')
    expect(problems).toContain('level muss 1 sein')
  })

  it('kennt nur Wörter der Listen aus mehreren Zeichen', () => {
    const d = valid()
    d.words['你们|ni3 men5'] = [
      ['你', 'du'],
      ['们', '(Mehrzahl)'],
    ]
    d.words['好|hao3'] = [
      ['好', 'gut'],
      ['好', 'gut'],
    ]
    const problems = checkWordParts(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('„你们|ni3 men5“ ist kein Wort')
    expect(problems).toContain('nur Wörter aus mehreren Zeichen')
  })

  it('verlangt Teile, die genau das Wort ergeben', () => {
    const d = valid()
    d.words['你好|ni3 hao3'] = [
      ['好', 'gut'],
      ['你', 'du'],
    ]
    d.words['一点儿|yi4 dian3 r5'] = [['一点儿', 'ein bisschen']]
    const problems = checkWordParts(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('ergeben nicht das Wort')
    expect(problems).toContain('mindestens zwei Teile')
  })

  it('verlangt kurze deutsche Bedeutungen', () => {
    const d = valid()
    d.words['你好|ni3 hao3'] = [
      ['你', ''],
      ['好', 'x'.repeat(MAX_PART + 1)],
    ]
    d.words['出租车|chu1 zu1 che1'] = [
      ['出租', '出租'],
      ['车', 'Wagen'],
    ]
    const problems = checkWordParts(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('Bedeutung) fehlt')
    expect(problems).toContain(`höchstens ${MAX_PART}`)
    expect(problems).toContain('keine chinesischen Zeichen')
  })
})
