import { describe, expect, it } from 'vitest'
import { insertKind, sentencesByGrammar } from './content'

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
