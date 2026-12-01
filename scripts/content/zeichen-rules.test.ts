// Prüft die Regel für die Zeichen-Knoten: Jedes Wort aus `write` kommt in einem Knoten dran, der Test nennt nur Wörter
// seiner Lektionen.
import { describe, expect, it } from 'vitest'
import type { Lesson, LessonFile, PathNode } from '../../src/lib/content.ts'
import { checkZeichenNodes } from './zeichen-rules.ts'

const R = { by: 'Claude', date: '2026-12-01' }
const lesson = (id: string, write?: string[], kind: Lesson['kind'] = 'neu'): Lesson => ({
  id,
  title: id,
  kind,
  words: [],
  grammar: [],
  sentences: [],
  practice: [],
  review: [],
  ...(write ? { write } : {}),
  reviewed: R,
})
const training = (id: string): PathNode => ({ id, kind: 'training', title: id, reviewed: R })
const file = (lessons: (Lesson | PathNode)[]): LessonFile[] => [{ level: 1, units: [{ id: 'u1', title: 'Eins', lessons }] }]

describe('checkZeichenNodes', () => {
  it('lässt Listen durch, die die Knoten ganz schreiben', () => {
    const r = checkZeichenNodes(file([lesson('a1', ['你|ni3', '好|hao3']), training('t1'), lesson('a2', ['我|wo3']), lesson('a3'), lesson('w1', ['你|ni3', '我|wo3'], 'wiederholung')]))
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('2 Zeichen-Knoten mit 3 Wörtern')
  })

  it('meldet Wörter, die über fünf Wörter oder acht Zeichen hinausgehen', () => {
    const words = checkZeichenNodes(file([lesson('a1', ['一|yi1', '二|er4', '三|san1', '四|si4', '五|wu3', '六|liu4']), training('t1'), lesson('a2')]))
    expect(words.problems).toEqual(['a1: „六|liu4“ aus write kommt in keinem Zeichen-Knoten dran (t1-zeichen hat schon 5 Wörter; höchstens 5 mit zusammen 8 Zeichen)'])
    const chars = checkZeichenNodes(file([lesson('a1', ['你好吗|x', '我很好|x', '他们呢|x']), training('t1'), lesson('a2')]))
    expect(chars.problems).toEqual(['a1: „他们呢|x“ aus write kommt in keinem Zeichen-Knoten dran (t1-zeichen hat schon 2 Wörter; höchstens 5 mit zusammen 8 Zeichen)'])
  })

  it('der Test nennt nur Wörter, die eine Lektion seiner Einheit schreiben lässt', () => {
    const r = checkZeichenNodes(file([lesson('a1', ['你|ni3']), training('t1'), lesson('a2'), lesson('w1', ['你|ni3', '好|hao3'], 'wiederholung')]))
    expect(r.problems).toEqual(['w1: „好|hao3“ aus write lässt keine Lektion der Einheit davor schreiben'])
  })
})
