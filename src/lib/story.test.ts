import { describe, expect, it } from 'vitest'
import type { TextLine, TextQuestion } from './content'
import { chatSides, storyItems, visibleCount } from './story'

const line = (id: string, who?: string): TextLine => ({ id, ...(who ? { who } : {}), zh: '好。', words: ['好|hao3'], spoken: 'hao3 .', de: 'Gut.' })
const question = (q: string, at?: string): TextQuestion => ({ ...(at ? { at } : {}), q, options: ['Ja', 'Nein'], answer: 0 })
const shape = (items: ReturnType<typeof storyItems>) => items.map((x) => (x.kind === 'line' ? x.line.id : `F${x.number}:${x.question.q}`))

describe('storyItems', () => {
  it('Fragen direkt nach ihrer Zeile, ohne at am Ende, fortlaufend nummeriert', () => {
    const items = storyItems({ lines: [line('a'), line('b'), line('c')], questions: [question('Ende'), question('nach b', 'b'), question('auch nach b', 'b')] })
    expect(shape(items)).toEqual(['a', 'b', 'F1:nach b', 'F2:auch nach b', 'c', 'F3:Ende'])
  })

  it('Frage zu einer Zeile, die es nicht gibt: am Ende', () => {
    expect(shape(storyItems({ lines: [line('a')], questions: [question('weg', 'x')] }))).toEqual(['a', 'F1:weg'])
  })
})

describe('visibleCount', () => {
  const items = storyItems({ lines: [line('a'), line('b'), line('c')], questions: [question('nach a', 'a'), question('Ende')] })

  it('bis einschließlich der nächsten offenen Frage, dann alles', () => {
    expect(visibleCount(items, 0)).toBe(2)
    expect(visibleCount(items, 1)).toBe(5)
    expect(visibleCount(items, 2)).toBe(5)
  })

  it('ohne Fragen ist alles zu sehen', () => {
    const plain = storyItems({ lines: [line('a'), line('b')], questions: [] })
    expect(visibleCount(plain, 0)).toBe(2)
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
