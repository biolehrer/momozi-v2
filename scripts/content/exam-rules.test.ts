import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types'
import { checkExamFile, type ExamRulesContext } from './exam-rules'

const TODAY = '2026-12-01'
const R = { by: 'Claude', date: TODAY }
const KEYS = ['好|hao3', '本|ben3', '喝|he1', '叫|jiao4', '呢|ne5', '太|tai4', '在|zai4', '我|wo3', '王|wang2', '没|mei2']
const words = new Map(KEYS.map((k) => [k, { s: k.split('|')[0], n: k.split('|')[1] } as Word]))

/** Zeile mit eigenem Text (die Antworten einer Aufgabe müssen verschieden lauten) */
const line = (id: string, zh = id, w: string[] = ['好|hao3']) => ({ id, zh, words: w, spoken: 'hao3', de: 'gut' })
const heard = (id: string, voice = 'f', zh = id) => ({ ...line(id, zh), voice })
const three = (id: string) => ['a', 'b', 'c'].map((c) => line(`${id}${c}`))
const five = <T>(make: (n: number) => T) => Array.from({ length: 5 }, (_, i) => make(i + 1))
const GAP = ['本|ben3', '喝|he1', '叫|jiao4', '呢|ne5', '太|tai4', '在|zai4']

function valid() {
  return {
    level: 1,
    hearReply: [
      {
        id: 'h1-pt-ha1',
        example: { ask: heard('h1-pt-ha1-0'), options: three('h1-pt-ha1-0'), answer: 0 },
        items: five((i) => ({ ask: heard(`h1-pt-ha1-${i}`), options: three(`h1-pt-ha1-${i}`), answer: 1 })),
        reviewed: R,
      },
    ],
    hearQuestion: [
      {
        id: 'h1-pt-hf1',
        example: { say: heard('h1-pt-hf1-0'), ask: heard('h1-pt-hf1-0q', 'm', '问：好吗？'), options: three('h1-pt-hf1-0'), answer: 2 },
        items: five((i) => ({ say: heard(`h1-pt-hf1-${i}`), ask: heard(`h1-pt-hf1-${i}q`, 'm', '问：好吗？'), options: three(`h1-pt-hf1-${i}`), answer: 0 })),
        reviewed: R,
      },
    ],
    readReply: [
      {
        id: 'h1-pt-la1',
        options: 'abcdef'.split('').map((c) => line(`h1-pt-la1-${c}`)),
        example: { line: line('h1-pt-la1-0'), answer: 5 },
        items: five((i) => ({ line: line(`h1-pt-la1-${i}`), answer: i - 1 })),
        reviewed: R,
      },
    ],
    readGap: [
      {
        id: 'h1-pt-ll1',
        options: [...GAP],
        example: { line: line('h1-pt-ll1-0', 'x', ['我|wo3', '叫|jiao4']), gap: 1 },
        items: ['本|ben3', '喝|he1', '呢|ne5', '太|tai4', '在|zai4'].map((k, i) => ({ line: line(`h1-pt-ll1-${i + 1}`, 'x', ['我|wo3', k]), gap: 1 })),
        reviewed: R,
      },
    ],
    readText: [
      {
        id: 'h1-pt-lt1',
        example: { text: [line('h1-pt-lt1-0')], ask: line('h1-pt-lt1-0q'), options: three('h1-pt-lt1-0'), answer: 0 },
        items: five((i) => ({ text: [line(`h1-pt-lt1-${i}-1`), line(`h1-pt-lt1-${i}-2`)], ask: line(`h1-pt-lt1-${i}q`), options: three(`h1-pt-lt1-${i}`), answer: 2 })),
        reviewed: R,
      },
    ],
  }
}

const ctx: ExamRulesContext = {
  checkLine: (o, fields) => Object.keys(o).filter((k) => !fields.includes(k)).map((k) => `Feld ${k}`),
  words,
  allowed: (k) => k !== '没|mei2',
  takenBy: (id) => (id === 'h1-l01-s01' ? 'content/hsk1/sentences.json' : undefined),
  today: TODAY,
}
const check = (d: unknown) => checkExamFile(d, 1, ctx)
/** gültigen Abschlusstest ändern und prüfen */
const changed = (edit: (d: ReturnType<typeof valid>) => void) => {
  const d = valid()
  edit(d)
  return check(d).problems
}

describe('Abschlusstest: Prüfregeln', () => {
  it('ein gültiger Abschlusstest besteht, mit allen Zeilen-IDs und Wörtern', () => {
    const r = check(valid())
    expect(r.problems).toEqual([])
    expect(r.notes).toEqual([])
    expect(r.sets).toBe(5)
    expect(r.lineIds).toContain('h1-pt-hf1-3q')
    expect(r.lineIds).toContain('h1-pt-la1-f')
    expect(new Set(r.lineIds).size).toBe(r.lineIds.length)
    expect([...r.words].sort()).toEqual(['好|hao3', '我|wo3', ...GAP].sort())
  })

  it('Aufbau: Stufe, alle Formen, fünf Aufgaben, Prüfvermerk', () => {
    expect(check([]).problems).toHaveLength(1)
    expect(checkExamFile(valid(), 2, ctx).problems.some((p) => p.includes('level 1 passt nicht'))).toBe(true)
    expect(changed((d) => (d.readGap = []))).toEqual(['readGap: mindestens ein Satz (Beispiel und 5 Aufgaben)'])
    expect(changed((d) => d.readText[0].items.pop())).toContain('readText h1-pt-lt1: genau 5 Aufgaben (items), nicht 4')
    const d = valid()
    delete (d.hearReply[0] as { reviewed?: unknown }).reviewed
    expect(check(d).notes).toEqual(['hearReply h1-pt-ha1: ohne Prüfvermerk, erscheint nicht in der App'])
    expect(changed((d) => ((d as Record<string, unknown>).extra = 1))).toContain('unbekanntes Feld „extra“')
  })

  it('IDs: Präfix der Stufe und eindeutig, auch gegenüber Sätzen', () => {
    expect(changed((d) => (d.hearReply[0].id = 'h2-pt-ha1')).some((p) => p.includes('beginnt nicht mit „h1-pt-“'))).toBe(true)
    expect(changed((d) => (d.readText[0].items[1].ask.id = 'h1-pt-lt1-1q')).some((p) => p.includes('id schon vergeben'))).toBe(true)
    expect(changed((d) => (d.hearReply[0].items[0].ask.id = 'h1-l01-s01')).some((p) => p.includes('schon vergeben (content/hsk1/sentences.json)'))).toBe(true)
  })

  it('Wortschatz: nur erlaubte Wörter (bis zum Test gelernt, dazu Namen, Orte, Sprachen)', () => {
    const p = changed((d) => (d.readText[0].items[0].ask.words = ['没|mei2']))
    expect(p).toEqual(['readText h1-pt-lt1 items[0] ask h1-pt-lt1-1q: Wort „没|mei2“ ist bis zum Abschlusstest nicht gelernt (erlaubt sind dazu nur Namen, Orte und Sprachen)'])
  })

  it('Hören: Stimme je Zeile, in Teil 4 „问：“ und eine andere Stimme für die Frage', () => {
    expect(changed((d) => delete (d.hearReply[0].items[0].ask as { voice?: string }).voice).some((p) => p.includes('voice fehlt'))).toBe(true)
    expect(changed((d) => ((d.readReply[0].example.line as Record<string, unknown>).voice = 'f')).some((p) => p.includes('Feld voice'))).toBe(true)
    expect(changed((d) => (d.hearQuestion[0].items[2].ask.zh = '好吗？')).some((p) => p.includes('„问：“'))).toBe(true)
    expect(changed((d) => (d.hearQuestion[0].items[2].ask.voice = 'f')).some((p) => p.includes('verschiedene Stimmen'))).toBe(true)
  })

  it('drei verschiedene Antworten und eine gültige Lösung', () => {
    expect(changed((d) => d.hearReply[0].items[0].options.pop()).some((p) => p.includes('genau 3 Antworten'))).toBe(true)
    expect(changed((d) => (d.readText[0].items[0].options[1].zh = d.readText[0].items[0].options[0].zh)).some((p) => p.includes('zwei Antworten lauten gleich'))).toBe(true)
    expect(changed((d) => (d.hearQuestion[0].items[0].answer = 3)).some((p) => p.includes('answer muss'))).toBe(true)
  })

  it('Lesen Teil 2: jede der sechs Antworten passt zu genau einer Aufgabe', () => {
    expect(changed((d) => (d.readReply[0].items[0].answer = 5)).some((p) => p.includes('genau einer Aufgabe'))).toBe(true)
    expect(changed((d) => (d.readReply[0].items[0].answer = 6)).some((p) => p.includes('(0 bis 5)'))).toBe(true)
    expect(changed((d) => d.readReply[0].options.pop()).some((p) => p.includes('genau 6 Antworten'))).toBe(true)
  })

  it('Lesen Teil 3: sechs Wörter, jedes füllt genau eine Lücke, die nur einmal im Satz steht', () => {
    expect(changed((d) => (d.readGap[0].items[0].line.words = ['我|wo3', '喝|he1']))).toContain(
      'readGap h1-pt-ll1: Jedes der 6 Wörter füllt genau eine Lücke (eine davon im Beispiel)',
    )
    expect(changed((d) => (d.readGap[0].items[0].line.words = ['我|wo3', '好|hao3']))).toContain(
      'readGap h1-pt-ll1: Das Lückenwort jeder Aufgabe muss eines der 6 Wörter in options sein',
    )
    expect(changed((d) => (d.readGap[0].items[0].line.words = ['本|ben3', '本|ben3'])).some((p) => p.includes('mehrmals im Satz'))).toBe(true)
    expect(changed((d) => (d.readGap[0].items[0].gap = 2)).some((p) => p.includes('gap muss'))).toBe(true)
    expect(changed((d) => (d.readGap[0].options[5] = '没|mei2')).some((p) => p.includes('Wort „没|mei2“ ist bis zum Abschlusstest nicht gelernt'))).toBe(true)
    expect(changed((d) => (d.readGap[0].options[5] = '猫|mao1')).some((p) => p.includes('in keiner Wortliste'))).toBe(true)
  })

  it('Lesen Teil 4: ein Text aus ein bis zwei Zeilen', () => {
    expect(changed((d) => (d.readText[0].items[0].text = [])).some((p) => p.includes('text hat 1 bis 2 Zeilen, nicht 0'))).toBe(true)
    expect(
      changed((d) => d.readText[0].items[0].text.push(line('h1-pt-lt1-1-3'))).some((p) => p.includes('text hat 1 bis 2 Zeilen, nicht 3')),
    ).toBe(true)
  })
})
