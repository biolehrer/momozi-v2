import { describe, expect, it } from 'vitest'
import { partCount, partsOf, sentencesByGrammar, insertKind, type Lesson } from './content'

describe('Einschübe: Grammatik oder Kultur', () => {
  it('Titel mit „Kultur:“ ist ein Kultur-Einschub, die Vorsilbe fällt weg', () => {
    expect(insertKind('Kultur: So funktionieren chinesische Namen')).toEqual({ label: 'Kultur', title: 'So funktionieren chinesische Namen' })
  })

  it('alles andere ist Grammatik und bleibt unverändert', () => {
    expect(insertKind('Fragen mit Fragewort: 什么, 谁, 哪')).toEqual({ label: 'Grammatik', title: 'Fragen mit Fragewort: 什么, 谁, 哪' })
    expect(insertKind('Kultur:')).toEqual({ label: 'Grammatik', title: 'Kultur:' })
  })
})

describe('Lernsätze je Grammatikpunkt', () => {
  const examples: Record<string, string[]> = { g1: ['s1', 's3', 'x9'], g2: ['s3', 's4'], g3: [] }
  const of = (id: string) => examples[id]

  it('jeder Satz beim letzten Grammatikpunkt, unter dessen Beispielen er steht', () => {
    const r = sentencesByGrammar({ grammar: ['g1', 'g2'], sentences: ['s1', 's2', 's3', 's4'] }, of)
    expect(r.groups).toEqual([
      { grammar: 'g1', sentences: ['s1'] },
      { grammar: 'g2', sentences: ['s3', 's4'] },
    ])
    expect(r.rest).toEqual(['s2'])
  })

  it('Reihenfolge der Lernsätze bleibt, Beispiele aus anderen Lektionen zählen nicht', () => {
    const r = sentencesByGrammar({ grammar: ['g2', 'g1'], sentences: ['s4', 's3', 's1'] }, of)
    expect(r.groups).toEqual([
      { grammar: 'g2', sentences: ['s4'] },
      { grammar: 'g1', sentences: ['s3', 's1'] },
    ])
    expect(r.rest).toEqual([])
  })

  it('Punkte ohne eigene Sätze und unbekannte Punkte ergeben leere Gruppen', () => {
    const r = sentencesByGrammar({ grammar: ['g3', 'gx'], sentences: ['s1'] }, of)
    expect(r.groups).toEqual([
      { grammar: 'g3', sentences: [] },
      { grammar: 'gx', sentences: [] },
    ])
    expect(r.rest).toEqual(['s1'])
  })
})

describe('Teile einer Lektion', () => {
  const lesson: Lesson = {
    id: 'l1',
    title: 'Eins',
    kind: 'neu',
    words: ['a|a1', 'b|b1', 'c|c1'],
    extra: ['x|x1'],
    grammar: ['g1'],
    sentences: ['s1', 's2'],
    practice: ['s3'],
    review: ['s0'],
    drills: [
      { s: 's3', gap: 0, wrong: ['b|b1'] },
      { s: 's0', gap: 1, wrong: ['a|a1'] },
      { s: 's1', gap: 0, wrong: ['c|c1'] },
    ],
  }

  it('ohne parts ist die ganze Lektion ein Teil', () => {
    expect(partCount(lesson)).toBe(1)
    expect(partsOf(lesson)).toEqual([
      {
        words: ['a|a1', 'b|b1', 'c|c1'],
        extra: ['x|x1'],
        grammar: ['g1'],
        sentences: ['s1', 's2'],
        practice: ['s3'],
        review: ['s0'],
        drills: lesson.drills,
      },
    ])
  })

  it('Teile mit allen Listen, Lücken beim Teil ihres Satzes', () => {
    const parted: Lesson = {
      ...lesson,
      parts: [{ words: ['a|a1', 'b|b1'], grammar: ['g1'], sentences: ['s1'] }, { words: ['c|c1'], extra: ['x|x1'], sentences: ['s2'], practice: ['s3'] }, { review: ['s0'] }],
    }
    const parts = partsOf(parted)
    expect(partCount(parted)).toBe(3)
    expect(parts.map((p) => p.words)).toEqual([['a|a1', 'b|b1'], ['c|c1'], []])
    expect(parts.map((p) => p.extra)).toEqual([[], ['x|x1'], []])
    expect(parts.map((p) => p.drills.map((d) => d.s))).toEqual([['s1'], ['s3'], ['s0']])
    expect(parts[2]).toMatchObject({ grammar: [], sentences: [], practice: [] })
  })

  it('eine leere Liste von Teilen zählt wie keine', () => {
    expect(partCount({ parts: [] })).toBe(1)
    expect(partsOf({ ...lesson, parts: [] })).toHaveLength(1)
  })
})
