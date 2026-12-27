import { describe, expect, it } from 'vitest'
import { textShape, wordHelps } from '../../src/lib/text-shape.ts'
import { checkTextSize, checkZhQuestions } from './text-shape-rules.ts'

type Obj = Record<string, unknown>

/** n Zeilen mit je `han` Schriftzeichen; para an den Stellen aus `paras` */
function lines(prefix: string, n: number, han = 10, paras: number[] = [], who?: (i: number) => string): Obj[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${prefix}-${String(i + 1).padStart(2, '0')}`,
    zh: `${'好'.repeat(han)}。`,
    ...(paras.includes(i) && { para: true }),
    ...(who && { who: who(i) }),
  }))
}
const q = (n: number): Obj[] => Array.from({ length: n }, () => ({ q: 'Frage?', options: ['a', 'b'], answer: 0 }))
const zh = (extra: Obj = {}): Obj => ({ type: 'zh', q: {}, options: [], answer: 0, ...extra })

/** eine Geschichte, die HSK 3 genau einhält: 10 Zeilen à 20 Zeichen in zwei Absätzen, 6 Aufgaben, 2 Fragen auf Chinesisch */
function story3(): Obj {
  return {
    lines: lines('h3-st01', 10, 20, [5]),
    questions: [...q(6), zh({ at: 'h3-st01-03' }), zh({ from: 'h3-st01-06', at: 'h3-st01-10' })],
  }
}
function podcast3(): Obj {
  return {
    lines: lines('h3-pc01', 16, 15, [], (i) => (i % 2 ? 'a' : 'b')),
    questions: [...q(7), zh({ at: 'h3-pc01-02' }), zh({ from: 'h3-pc01-10', at: 'h3-pc01-12' })],
  }
}
function conversation3(): Obj {
  return {
    role: 'lena',
    lines: lines('h3-cv01', 12, 8, [], (i) => (i % 2 ? 'lena' : 'xinyi')),
    questions: [...q(7), zh({ from: 'h3-cv01-01', at: 'h3-cv01-03' }), zh({ at: 'h3-cv01-09' })],
  }
}
const all = (t: Obj, kind: Parameters<typeof checkTextSize>[1], level: number) => [...checkTextSize(t, kind, level), ...checkZhQuestions(t, kind, level)]

/** Aushang in HSK 3: Überschrift, zwei Absätze (Zeile 2–4 und 5–6), Unterschrift */
function aushang3(): Obj {
  const body = lines('h3-st02', 6, 20, [4]).slice(1)
  const lines_ = [{ id: 'h3-st02-01', zh: '通知', look: 'title' }, ...body, { id: 'h3-st02-07', zh: '服务中心', look: 'sign' }]
  return { form: 'aushang', lines: lines_, questions: [...q(6), zh({ at: 'h3-st02-03' }), zh({ from: 'h3-st02-05', at: 'h3-st02-06' })] }
}

describe('Umfang der Texte je Stufe', () => {
  it('HSK 3 ist länger als HSK 1 und 2 und hat mehr Worthilfen', () => {
    expect(textShape(3, 'geschichte').lines[0]).toBeGreaterThan(textShape(2, 'geschichte').lines[1])
    expect(textShape(3, 'podcast').lines[0]).toBeGreaterThan(textShape(2, 'podcast').lines[1])
    expect(wordHelps(1)).toBe(3)
    expect(wordHelps(2)).toBe(3)
    expect(wordHelps(3)).toBe(5)
    // HSK 4 noch einmal länger, eine Worthilfe mehr; über der letzten Stufe gilt deren Umfang
    expect(textShape(4, 'geschichte').lines[0]).toBeGreaterThan(textShape(3, 'geschichte').lines[0])
    expect(textShape(4, 'podcast').han![0]).toBeGreaterThan(textShape(3, 'podcast').han![1])
    expect(wordHelps(4)).toBe(6)
    expect(textShape(7, 'gespraech')).toEqual(textShape(6, 'gespraech'))
    expect(wordHelps(undefined)).toBe(3)
  })

  it('Texte, die ihre Stufe einhalten, bestehen', () => {
    expect(all(story3(), 'geschichte', 3)).toEqual([])
    expect(all(podcast3(), 'podcast', 3)).toEqual([])
    expect(all(conversation3(), 'gespraech', 3)).toEqual([])
  })

  it('Zeilen, Schriftzeichen und Absätze', () => {
    const t = story3()
    t.lines = lines('h3-st01', 7, 20, [3])
    expect(checkTextSize(t, 'geschichte', 3)).toContain('7 Zeilen (Geschichte in HSK 3: 8 bis 12)')
    t.lines = lines('h3-st01', 10, 30, [5])
    expect(checkTextSize(t, 'geschichte', 3)).toContain('300 Schriftzeichen ohne Satzzeichen (Geschichte in HSK 3: 150 bis 250)')
    t.lines = lines('h3-st01', 10, 20)
    expect(checkTextSize(t, 'geschichte', 3)).toContain('ein Absatz (Geschichte in HSK 3: 2 bis 3; para an der ersten Zeile jedes weiteren)')
    // Satzzeichen zählen nicht mit
    t.lines = [...lines('h3-st01', 9, 20, [5]), { id: 'h3-st01-10', zh: '好，好！' }]
    expect(checkTextSize(t, 'geschichte', 3).join(' ')).not.toContain('Schriftzeichen')
    // HSK 1 hat keine Grenze für Schriftzeichen und Absätze
    expect(checkTextSize({ lines: lines('h1-st01', 4, 80), questions: q(5) }, 'geschichte', 1)).toEqual([])
  })

  it('Aufgaben ohne die Fragen auf Chinesisch und die eigene Rolle im Gespräch', () => {
    const t = story3()
    ;(t.questions as Obj[]).shift()
    expect(checkTextSize(t, 'geschichte', 3)).toContain('5 Aufgaben ohne die Fragen auf Chinesisch (Geschichte in HSK 3: 6)')
    const c = conversation3()
    c.lines = lines('h3-cv01', 12, 8, [], (i) => (i < 3 ? 'lena' : 'xinyi'))
    expect(checkTextSize(c, 'gespraech', 3)).toContain('die eigene Rolle spricht 3 Zeilen (Gespräch in HSK 3: mindestens 4)')
  })

  it('Fragen auf Chinesisch: Zahl je Stufe', () => {
    const t = story3()
    ;(t.questions as Obj[]).pop()
    expect(checkZhQuestions(t, 'geschichte', 3)).toContain('questions: 1 Fragen auf Chinesisch (type zh), in HSK 3 genau 2 je Text')
    expect(checkZhQuestions({ lines: [], questions: q(5) }, 'geschichte', 2)).toEqual(['questions: 0 Fragen auf Chinesisch (type zh), in HSK 2 genau 1 je Text'])
    expect(checkZhQuestions({ lines: [], questions: q(5) }, 'geschichte', 1)).toEqual([])
  })

  it('Frage nach einem Abschnitt: in der Geschichte genau ein Absatz, sonst mindestens drei Zeilen', () => {
    const missing = 'zu wenige Fragen auf Chinesisch nach einem ganzen Absatz'
    const t = story3()
    // ohne from: keine Frage nach einem Abschnitt
    t.questions = [...q(6), zh({ at: 'h3-st01-03' }), zh({ at: 'h3-st01-10' })]
    expect(checkZhQuestions(t, 'geschichte', 3).join(' ')).toContain(missing)
    // nur ein Teil des Absatzes
    t.questions = [...q(6), zh({ at: 'h3-st01-03' }), zh({ from: 'h3-st01-06', at: 'h3-st01-08' })]
    expect(checkZhQuestions(t, 'geschichte', 3).join(' ')).toContain(missing)
    // über die Absatzgrenze hinweg
    t.questions = [...q(6), zh({ from: 'h3-st01-04', at: 'h3-st01-07' }), zh({ at: 'h3-st01-10' })]
    expect(checkZhQuestions(t, 'geschichte', 3).join(' ')).toContain(missing)
    // der erste Absatz ganz
    t.questions = [...q(6), zh({ from: 'h3-st01-01', at: 'h3-st01-05' }), zh({ at: 'h3-st01-10' })]
    expect(checkZhQuestions(t, 'geschichte', 3)).toEqual([])
    const p = podcast3()
    p.questions = [...q(7), zh({ at: 'h3-pc01-02' }), zh({ from: 'h3-pc01-10', at: 'h3-pc01-11' })]
    expect(checkZhQuestions(p, 'podcast', 3)).toEqual([
      'zu wenige Fragen auf Chinesisch nach einem Abschnitt von mindestens 3 Zeilen (from: seine erste Zeile, at: seine letzte), in HSK 3 mindestens 1',
    ])
  })

  it('Alltagstexte: eigener Umfang, erst ab HSK 3, Abschnittsfrage über einen Absatz ohne Überschrift', () => {
    expect(all(aushang3(), 'geschichte', 3)).toEqual([])
    expect(checkTextSize(aushang3(), 'geschichte', 2)).toEqual(['Alltagstexte (form) gibt es in HSK 2 noch nicht'])
    const t = aushang3()
    // Abschnitt mit der Überschrift ist kein Absatz
    t.questions = [...q(6), zh({ from: 'h3-st02-01', at: 'h3-st02-04' }), zh({ at: 'h3-st02-06' })]
    expect(checkZhQuestions(t, 'geschichte', 3).join(' ')).toContain('zu wenige Fragen auf Chinesisch nach einem ganzen Absatz')
    t.questions = [...q(6), zh({ from: 'h3-st02-02', at: 'h3-st02-04' }), zh({ at: 'h3-st02-06' })]
    expect(checkZhQuestions(t, 'geschichte', 3)).toEqual([])
    t.lines = (t.lines as Obj[]).slice(0, 3)
    expect(checkTextSize(t, 'geschichte', 3)[0]).toBe('3 Zeilen (Alltagstext in HSK 3: 4 bis 10)')
  })
})

describe('Umfang in HSK 4', () => {
  it('eine Geschichte mit 14 Zeilen, 330 Zeichen in drei Absätzen und 7 Aufgaben besteht; die Länge von HSK 3 nicht', () => {
    const story4 = {
      lines: lines('h4-st01', 14, 23, [5, 10]),
      questions: [...q(7), zh({ at: 'h4-st01-03' }), zh({ from: 'h4-st01-06', at: 'h4-st01-10' })],
    }
    expect(checkTextSize(story4, 'geschichte', 4)).toEqual([])
    expect(checkZhQuestions(story4, 'geschichte', 4)).toEqual([])
    expect(checkTextSize(story3(), 'geschichte', 4)).toEqual([
      '10 Zeilen (Geschichte in HSK 4: 12 bis 16)',
      '200 Schriftzeichen ohne Satzzeichen (Geschichte in HSK 4: 260 bis 400)',
      '2 Absätze (Geschichte in HSK 4: 3 bis 4; para an der ersten Zeile jedes weiteren)',
      '6 Aufgaben ohne die Fragen auf Chinesisch (Geschichte in HSK 4: 7)',
    ])
  })
})

describe('Umfang in HSK 5', () => {
  it('eine Geschichte mit 16 Zeilen, 480 Zeichen in vier Absätzen, 7 Aufgaben und drei Fragen auf Chinesisch besteht', () => {
    const story5 = {
      lines: lines('h5-st01', 16, 30, [4, 8, 12]),
      questions: [...q(7), zh({ at: 'h5-st01-03' }), zh({ from: 'h5-st01-05', at: 'h5-st01-08' }), zh({ at: 'h5-st01-14' })],
    }
    expect(checkTextSize(story5, 'geschichte', 5)).toEqual([])
    expect(checkZhQuestions(story5, 'geschichte', 5)).toEqual([])
    expect(wordHelps(5)).toBe(7)
    // die Länge von HSK 4 reicht nicht mehr, zwei Fragen auf Chinesisch auch nicht
    const story4 = { lines: lines('h5-st02', 13, 23, [5, 10]), questions: [...q(7), zh({ at: 'h5-st02-03' }), zh({ from: 'h5-st02-06', at: 'h5-st02-10' })] }
    expect(checkTextSize(story4, 'geschichte', 5)).toEqual([
      '13 Zeilen (Geschichte in HSK 5: 14 bis 20)',
      '299 Schriftzeichen ohne Satzzeichen (Geschichte in HSK 5: 380 bis 600)',
      '3 Absätze (Geschichte in HSK 5: 4 bis 5; para an der ersten Zeile jedes weiteren)',
    ])
    expect(checkZhQuestions(story4, 'geschichte', 5)[0]).toContain('2 Fragen auf Chinesisch (type zh), in HSK 5 genau 3 je Text')
  })
})

describe('Umfang in HSK 6', () => {
  it('schließt an HSK 5 an: 20 Zeilen mit 600 Zeichen in fünf Absätzen und vier Fragen auf Chinesisch', () => {
    const story6 = {
      lines: lines('h6-st01', 20, 30, [4, 8, 12, 16]),
      questions: [...q(7), zh({ at: 'h6-st01-03' }), zh({ from: 'h6-st01-05', at: 'h6-st01-08' }), zh({ at: 'h6-st01-14' }), zh({ at: 'h6-st01-18' })],
    }
    expect(checkTextSize(story6, 'geschichte', 6)).toEqual([])
    expect(checkZhQuestions(story6, 'geschichte', 6)).toEqual([])
    expect(wordHelps(6)).toBe(8)
    // eine Geschichte vom unteren Rand von HSK 5 ist zu kurz
    const story5 = { lines: lines('h6-st02', 16, 30, [4, 8, 12]), questions: [...q(7)] }
    expect(checkTextSize(story5, 'geschichte', 6)).toEqual([
      '16 Zeilen (Geschichte in HSK 6: 18 bis 26)',
      '480 Schriftzeichen ohne Satzzeichen (Geschichte in HSK 6: 560 bis 850)',
      '4 Absätze (Geschichte in HSK 6: 5 bis 6; para an der ersten Zeile jedes weiteren)',
    ])
  })
})
