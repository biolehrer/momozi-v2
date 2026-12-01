import { describe, expect, it } from 'vitest'
import { buildPath, type GrammarPoint, type LessonFile } from '../../src/lib/content'
import { checkGrammarPractice, type PracticeContext } from './practice-rules'

const TODAY = '2026-12-01'
const R = { by: 'Claude', date: TODAY }
const FILE = 'content/hsk1/grammar-practice.json'
const files: LessonFile[] = [
  {
    level: 1,
    units: [
      {
        id: 'u1',
        title: 'Eins',
        lessons: [
          { id: 'l1', title: 'Hallo', kind: 'neu', words: [], grammar: [], sentences: ['s1'], practice: [], review: [], reviewed: R },
          {
            id: 'l2',
            title: 'Ich',
            kind: 'neu',
            words: [],
            grammar: ['g1', 'g2'],
            sentences: ['s2', 's3', 's4'],
            practice: ['s5'],
            review: [],
            parts: [
              { grammar: ['g1'], sentences: ['s2', 's3'] },
              { grammar: ['g2'], sentences: ['s4'], practice: ['s5'] },
            ],
            reviewed: R,
          },
          { id: 'l3', title: 'Er', kind: 'neu', words: [], grammar: [], sentences: ['s6'], practice: ['s7', 's8'], review: [], reviewed: R },
        ],
      },
    ],
  },
]
const two = { words: ['a|a1', 'b|b1'] }
const ctx: PracticeContext = {
  level: 1,
  path: buildPath(files),
  // s8 hat nur ein Wort, s9 führt keine Lektion ein
  sentences: new Map(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's9'].map((id) => [id, two] as const).concat([['s8', { words: ['a|a1'] }]])),
  grammar: new Map<string, Pick<GrammarPoint, 'level' | 'examples'>>([
    ['g1', { level: 1, examples: ['s2', 's3'] }],
    ['g2', { level: 1, examples: ['s4'] }],
    ['g9', { level: 1, examples: [] }],
    ['g7', { level: 2, examples: [] }],
  ]),
  today: TODAY,
}

function valid() {
  return {
    level: 1,
    practice: [
      { grammar: 'g1', sentences: ['s4', 's5', 's6'], reviewed: R },
      { grammar: 'g2', sentences: ['s5', 's7'], reviewed: R },
    ] as Record<string, unknown>[],
  }
}

describe('checkGrammarPractice', () => {
  it('lässt eine gültige Datei durch', () => {
    const r = checkGrammarPractice(FILE, valid(), ctx)
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('5 Sätze zu 2 Regeln mit Prüfvermerk')
  })

  it('prüft Form, Stufe und Prüfvermerk', () => {
    const d = { ...valid(), level: 2, extra: true }
    d.practice[0].reviewed = { by: 'Claude', date: '2099-01-01' }
    d.practice[1].note = 'x'
    const problems = checkGrammarPractice(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('unbekannte Felder: extra')
    expect(problems).toContain('level ist 2, laut Ordner 1')
    expect(problems).toContain('„g1“: Prüfvermerk: Datum 2099-01-01 liegt in der Zukunft')
    expect(problems).toContain('„g2“: unbekannte Felder: note')
    expect(checkGrammarPractice(FILE, { level: 1 }, ctx).problems.join()).toContain('practice fehlt')
    // ohne Prüfvermerk ein Entwurf: kein Fehler, zählt aber nicht mit
    const draft = valid()
    delete draft.practice[1].reviewed
    expect(checkGrammarPractice(FILE, draft, ctx)).toEqual({ summary: '3 Sätze zu 1 Regel mit Prüfvermerk', problems: [] })
  })

  it('kennt nur geprüfte Regeln der Stufe, die der Lernpfad einführt, jede einmal', () => {
    const d = valid()
    d.practice.push({ grammar: 'g1', sentences: ['s6'], reviewed: R })
    d.practice.push({ grammar: 'gx', sentences: ['s6'], reviewed: R })
    d.practice.push({ grammar: 'g9', sentences: ['s6'], reviewed: R })
    d.practice.push({ grammar: 'g7', sentences: ['s6'], reviewed: R })
    d.practice.push({ sentences: ['s6'], reviewed: R })
    const problems = checkGrammarPractice(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('„g1“: steht doppelt in der Datei')
    expect(problems).toContain('„gx“: Grammatikpunkt unbekannt oder ohne Prüfvermerk')
    expect(problems).toContain('„g9“: keine Lektion im Lernpfad führt diesen Grammatikpunkt ein')
    expect(problems).toContain('„g7“: Grammatikpunkt gehört zu HSK 2, die Datei zu HSK 1')
    expect(problems).toContain('Eintrag 7: grammar fehlt')
  })

  it('verlangt baubare Sätze aus dem Lernpfad, nicht vor der Regel und nicht schon Beispiel', () => {
    const d = valid()
    d.practice[0].sentences = ['s1', 's3', 's6', 's6', 's8', 's9', 'sx']
    d.practice[1].sentences = ['s2', 's5']
    const problems = checkGrammarPractice(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('„g1“: Satz „s1“ kommt im Lernpfad vor der Regel (l1 Teil 1, die Regel erst in l2 Teil 1)')
    expect(problems).toContain('„g1“: Satz „s3“ steht schon unter den Beispielen der Regel')
    expect(problems).toContain('„g1“: Sätze doppelt: s6')
    expect(problems).toContain('„g1“: Satz „s8“ hat weniger als zwei Wörter')
    expect(problems).toContain('„g1“: Satz „s9“ führt keine Lektion im Lernpfad ein')
    expect(problems).toContain('„g1“: Satz „sx“ gibt es nicht')
    // s2 steht im Teil vor der Regel g2 (Teil 2 von l2)
    expect(problems).toContain('„g2“: Satz „s2“ kommt im Lernpfad vor der Regel (l2 Teil 1, die Regel erst in l2 Teil 2)')
    expect(problems).not.toContain('„s5“')
    d.practice[1].sentences = []
    expect(checkGrammarPractice(FILE, d, ctx).problems.join()).toContain('„g2“: sentences muss eine nicht leere Liste von Satz-IDs sein')
  })
})
