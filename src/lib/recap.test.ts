import { describe, expect, it } from 'vitest'
import type { Lesson, LessonFile, RecapFile } from './content'
import { countLine, recapsOf, unitCounts } from './recap'

const R = { by: 'Claude', date: '2026-12-01' }
const lesson = (id: string, words: string[], extra?: string[]): Lesson => ({
  id,
  title: id,
  kind: 'neu',
  words,
  ...(extra ? { extra } : {}),
  grammar: [],
  sentences: [],
  practice: [],
  review: [],
  reviewed: R,
})

describe('unitCounts', () => {
  it('zählt neue Wörter samt Zusatzwörtern und Zeichen, die noch nicht vorkamen', () => {
    const files: LessonFile[] = [
      {
        level: 2,
        units: [{ id: 'h2-u01', title: 'C', lessons: [lesson('h2-l01', ['好吃|hao3 chi1', '你们|ni3 men5'])] }],
      },
      {
        level: 1,
        units: [
          {
            id: 'h1-u01',
            title: 'A',
            lessons: [
              lesson('h1-l01', ['你好|ni3 hao3', '好|hao3'], ['保罗|bao3 luo2']),
              { id: 'h1-t01', kind: 'training', title: 'Training', reviewed: R },
              lesson('h1-l02', [], ['好|hao3']),
            ],
          },
          { id: 'h1-u02', title: 'B', lessons: [lesson('h1-l03', ['你|ni3', '吃|chi1'])] },
        ],
      },
    ]
    const counts = unitCounts(files)
    // 你好, 好, 保罗 (好 in h1-l02 schon gezählt); Zeichen 你 好 保 罗
    expect(counts.get('h1-u01')).toEqual({ words: 3, chars: 4 })
    // 你 ist neu als Wort, sein Zeichen aber nicht
    expect(counts.get('h1-u02')).toEqual({ words: 2, chars: 1 })
    // Stufe 2 nach Stufe 1, auch wenn die Datei vorne steht: nur 们 ist neu
    expect(counts.get('h2-u01')).toEqual({ words: 2, chars: 1 })
  })
})

describe('recapsOf', () => {
  const file = (reviewed?: { by: string; date: string }): RecapFile =>
    ({
      level: 1,
      reviewed,
      units: [{ unit: 'h1-u01', hanzi: '好', pinyin: 'hao3', meaning: 'gut', from: '好|hao3', can: [] }],
    }) as RecapFile

  it('nimmt nur geprüfte Dateien', () => {
    expect([...recapsOf([file(R), undefined]).keys()]).toEqual(['h1-u01'])
    expect(recapsOf([file()]).size).toBe(0)
    expect(recapsOf([file(R)], '2026-11-30').size).toBe(0)
  })
})

describe('countLine', () => {
  it('Einzahl und Mehrzahl, ohne neue Zeichen nur Wörter', () => {
    expect(countLine({ words: 69, chars: 89 })).toBe('69 Wörter und 89 Zeichen')
    expect(countLine({ words: 1, chars: 1 })).toBe('1 Wort und 1 Zeichen')
    expect(countLine({ words: 4, chars: 0 })).toBe('4 Wörter')
  })
})
