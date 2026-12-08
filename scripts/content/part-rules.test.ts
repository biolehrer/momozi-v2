// Prüft die Regeln für Übungsteile: echte Fehler finden, gut gegliederte Lektionen durchlassen.
import { describe, expect, it } from 'vitest'
import type { LessonPart } from '../../src/lib/content.ts'
import { LESSON_PARTS_MAX, checkLessonSize, checkParts } from './part-rules.ts'

const SENTENCES: Record<string, string[]> = {
  s1: ['你好|ni3 hao3'],
  s2: ['你|ni3', '好|hao3'],
  s3: ['我|wo3', '是|shi4', '老师|lao3 shi1'],
  s4: ['你|ni3', '是|shi4', '学生|xue2 sheng1', '吗|ma5'],
  s5: ['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'],
  s6: ['我|wo3', '是|shi4', '学生|xue2 sheng1'],
  s7: ['你|ni3', '不|bu4', '是|shi4', '老师|lao3 shi1'],
  s8: ['我|wo3', '也|ye3', '是|shi4', '学生|xue2 sheng1'],
}
const wordsOf = (id: string) => SENTENCES[id]
const EXAMPLES: Record<string, string[]> = { g1: ['s3', 's6'], g2: ['s5', 's7'] }
const examplesOf = (g: string) => EXAMPLES[g]

/** zwei Regeln mit je einem Teil zum Üben danach: so soll es sein */
const good: LessonPart[] = [
  { words: ['我|wo3', '是|shi4', '老师|lao3 shi1', '学生|xue2 sheng1'], grammar: ['g1'], sentences: ['s3', 's6'], practice: ['s4', 's2'] },
  { words: ['吗|ma5', '你|ni3'], sentences: ['s6x'], practice: ['s4x', 's3x', 's2x'] },
  { words: ['不|bu4'], grammar: ['g2'], sentences: ['s5', 's7'], practice: ['a', 'b'] },
  { words: ['也|ye3'], sentences: ['s8'], practice: ['c', 'd', 'e'], review: ['r1'] },
]
const lesson = (parts: LessonPart[], kind = 'neu') => ({ kind, sentences: parts.flatMap((p) => p.sentences ?? []) })
const check = (parts: LessonPart[], kind = 'neu') => checkParts(lesson(parts, kind), parts, wordsOf, examplesOf)

describe('checkParts', () => {
  it('lässt eine gut gegliederte Lektion durch', () => {
    expect(check(good)).toEqual([])
  })

  it('findet zu viele neue Wörter in einem Teil, Zusatzwörter zählen mit', () => {
    const parts = structuredClone(good)
    parts[1].extra = ['丽娜|li4 na4', '欣怡|xin1 yi2', '保罗|bao3 luo2']
    expect(check(parts)).toEqual(['Teil 2: 5 neue Wörter, erlaubt sind 4 – Lektion in mehr Teile gliedern'])
  })

  it('findet zwei Regeln in einem Teil', () => {
    const parts = structuredClone(good)
    parts[0].grammar = ['g1', 'g2']
    expect(check(parts)).toContain('Teil 1: 2 neue Regeln, erlaubt ist 1')
  })

  it('verlangt nach einer Regel einen Teil ohne neue Regel', () => {
    const parts = structuredClone(good)
    parts[1].grammar = ['g3']
    expect(check(parts)).toEqual([
      'Teil 1: führt eine Regel ein, Teil 2 gleich die nächste – dazwischen einen Teil ohne neue Regel',
      'Teil 2: führt eine Regel ein, Teil 3 gleich die nächste – dazwischen einen Teil ohne neue Regel',
    ])
    expect(check(good.slice(0, 3))).toEqual(['Teil 3: führt eine Regel ein, danach fehlt ein Teil zum Üben ohne neue Regel'])
  })

  it('Kultur-Karten zum Lesen zählen nicht als Regel', () => {
    const parts = structuredClone(good)
    parts[1].grammar = ['k1']
    parts[3].grammar = ['k2']
    const isRule = (g: string) => !g.startsWith('k')
    expect(checkParts(lesson(parts), parts, wordsOf, examplesOf, isRule)).toEqual([])
    parts[0].grammar = ['g1', 'k1']
    expect(checkParts(lesson(parts), parts, wordsOf, examplesOf, isRule)).toEqual([])
  })

  it('verlangt genug, aber nicht zu viele eigene Sätze; Wiederholungen zählen nicht', () => {
    const few = structuredClone(good)
    few[3].practice = ['c', 'd']
    expect(check(few)).toEqual(['Teil 4: 3 eigene Sätze, nötig sind mindestens 4'])
    const many = structuredClone(good)
    many[1].practice = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9']
    expect(check(many)).toEqual(['Teil 2: 10 eigene Sätze, erlaubt sind 9 – Teil teilen'])
  })

  it('findet Lernsätze aus nur einem Wort', () => {
    const parts = structuredClone(good)
    parts[1].sentences = ['s1']
    expect(check(parts)).toEqual(['Lernsatz „s1“ hat weniger als 2 Wörter – beim Satzbau gäbe es nichts zu bauen; als Übungssatz (practice) eintragen'])
  })

  it('findet Beispiele einer Regel mit Wörtern aus späteren Teilen', () => {
    const parts = structuredClone(good)
    parts[0].words = ['我|wo3', '是|shi4', '老师|lao3 shi1']
    parts[1].words = ['吗|ma5', '你|ni3', '学生|xue2 sheng1']
    expect(check(parts)).toEqual(['Teil 1: Beispiel „s6“ zu „g1“ nutzt Wörter aus späteren Teilen: 学生|xue2 sheng1'])
  })

  it('prüft Wiederholungen und Tests nicht auf Teile', () => {
    expect(check([{ review: ['r1', 'r2'] }, { review: ['r3'] }], 'wiederholung')).toEqual([])
  })
})

describe('checkLessonSize', () => {
  it('lässt ab HSK 2 höchstens LESSON_PARTS_MAX Teile je neuer Lektion zu', () => {
    expect(checkLessonSize({ kind: 'neu' }, LESSON_PARTS_MAX, 2)).toEqual([])
    expect(checkLessonSize({ kind: 'neu' }, LESSON_PARTS_MAX + 1, 2)[0]).toContain('in zwei Lektionen teilen')
    expect(checkLessonSize({ kind: 'neu' }, 8, 4)).toHaveLength(1)
  })
  it('gilt nicht für HSK 1 und nicht für Tests', () => {
    expect(checkLessonSize({ kind: 'neu' }, 8, 1)).toEqual([])
    expect(checkLessonSize({ kind: 'test' }, 9, 2)).toEqual([])
  })
})
