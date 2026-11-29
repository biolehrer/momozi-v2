import { describe, expect, it } from 'vitest'
import type { TextLine, TextQuestion } from './content'
import { chatSides, namedLines, nextLineHelp, questionOrder, readingShare } from './story'

const line = (id: string, who?: string): TextLine => ({ id, ...(who ? { who } : {}), zh: '好。', words: ['好|hao3'], spoken: 'hao3 .', de: 'Gut.' })
const question = (q: string, at?: string): TextQuestion => ({ ...(at ? { at } : {}), q, options: ['Ja', 'Nein'], answer: 0 })

describe('questionOrder', () => {
  it('in der Reihenfolge des Texts: nach der Zeile at, Fragen ohne at am Ende', () => {
    const order = questionOrder({ lines: [line('a'), line('b'), line('c')], questions: [question('Ende'), question('zu c', 'c'), question('zu a', 'a'), question('auch zu c', 'c')] })
    expect(order.map((q) => q.q)).toEqual(['zu a', 'zu c', 'auch zu c', 'Ende'])
  })

  it('ohne at bleibt die Reihenfolge der Daten; eine Zeile, die es nicht gibt, zählt wie kein at', () => {
    const order = questionOrder({ lines: [line('a')], questions: [question('eins'), question('weg', 'x'), question('drei')] })
    expect(order.map((q) => q.q)).toEqual(['eins', 'weg', 'drei'])
  })

  it('ändert die Daten nicht', () => {
    const questions = [question('Ende'), question('zu a', 'a')]
    questionOrder({ lines: [line('a')], questions })
    expect(questions.map((q) => q.q)).toEqual(['Ende', 'zu a'])
  })
})

describe('readingShare', () => {
  it('Text und jede gelöste Frage sind je ein Schritt', () => {
    expect(readingShare(false, 0, 2)).toBe(0)
    expect(readingShare(true, 0, 2)).toBeCloseTo(1 / 3)
    expect(readingShare(true, 2, 2)).toBe(1)
  })

  it('ohne Fragen ist der gelesene Text alles', () => {
    expect(readingShare(true, 0, 0)).toBe(1)
  })
})

describe('chatSides', () => {
  it('die Rolle der Lernenden rechts, alle anderen links', () => {
    const sides = chatSides({ role: 'lena', lines: [line('1', 'verkaeufer'), line('2', 'lena'), line('3', 'kunde'), line('4', 'lena')] })
    expect(Object.fromEntries(sides)).toEqual({ verkaeufer: 'left', lena: 'right', kunde: 'left' })
  })

  it('ohne Rolle: wer zuerst spricht links, der Nächste rechts, weitere abwechselnd; Erzählzeilen ohne Seite', () => {
    const sides = chatSides({ lines: [line('0'), line('1', 'a'), line('2', 'b'), line('3', 'a'), line('4', 'c')] })
    expect(Object.fromEntries(sides)).toEqual({ a: 'left', b: 'right', c: 'left' })
  })
})

describe('namedLines', () => {
  it('zu zweit steht jeder Name nur über der ersten Zeile seiner Seite', () => {
    const lines = [line('1', 'lena'), line('2', 'passant'), line('3', 'lena'), line('4', 'passant'), line('5', 'passant')]
    const sides = chatSides({ role: 'lena', lines })
    expect([...namedLines(lines, sides)]).toEqual(['1', '2'])
  })

  it('wechselt auf einer Seite der Sprecher, steht der Name wieder da; Erzählzeilen haben keinen', () => {
    const lines = [line('0'), line('1', 'a'), line('2', 'lena'), line('3', 'b'), line('4', 'lena'), line('5', 'a')]
    const sides = chatSides({ role: 'lena', lines })
    expect([...namedLines(lines, sides)]).toEqual(['1', '2', '3', '5'])
  })
})

describe('nextLineHelp', () => {
  it('fehlt Pinyin: erst das Pinyin, dann die Übersetzung, dann wieder zu', () => {
    expect(nextLineHelp('keine', true)).toBe('pinyin')
    expect(nextLineHelp('pinyin', true)).toBe('übersetzung')
    expect(nextLineHelp('übersetzung', true)).toBe('keine')
  })

  it('steht über allen Wörtern Pinyin: gleich die Übersetzung', () => {
    expect(nextLineHelp('keine', false)).toBe('übersetzung')
    expect(nextLineHelp('übersetzung', false)).toBe('keine')
  })
})
