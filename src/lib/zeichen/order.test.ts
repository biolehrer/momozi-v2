import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import type { Word } from '../types'
import { interleave, MIN_GAP, orderSession, requeue, type DueCard } from './order'
import type { QuizType, SessionItem } from './types'

const w = (s: string, n = 'a1'): Word => ({ s, n, m: s })
const quiz = (word: Word, type: QuizType): SessionItem => ({ kind: 'quiz', word, type })
const TYPES: QuizType[] = ['write', 'pinyin', 'tone', 'meaning']

/** kleinster Abstand (andere Karten dazwischen) zwischen zwei Karten mit denselben Zeichen */
function minGap(items: SessionItem[]): number {
  const last = new Map<string, number>()
  let min = Infinity
  items.forEach((it, i) => {
    const prev = last.get(it.word.s)
    if (prev !== undefined) min = Math.min(min, i - prev - 1)
    last.set(it.word.s, i)
  })
  return min
}

describe('interleave', () => {
  it('hält Karten zum selben Wort auseinander, wenn genug Wörter da sind', () => {
    const words = ['一', '二', '三', '四', '五', '六'].map((s) => w(s))
    const queue = words.flatMap((x) => TYPES.map((t) => quiz(x, t)))
    const out = interleave(queue)
    expect(out).toHaveLength(queue.length)
    expect(minGap(out)).toBeGreaterThanOrEqual(MIN_GAP)
  })

  it('zählt gleiche Zeichen mit anderer Lesung als dasselbe Wort', () => {
    const a = w('好', 'hao3')
    const b = w('好', 'hao4')
    const others = ['一', '二', '三', '四', '五'].map((s) => quiz(w(s), 'write'))
    const out = interleave([quiz(a, 'write'), quiz(b, 'write'), ...others])
    const i = out.findIndex((x) => x.word.n === 'hao3')
    const j = out.findIndex((x) => x.word.n === 'hao4')
    expect(Math.abs(i - j) - 1).toBeGreaterThanOrEqual(MIN_GAP)
  })

  it('bringt Abfragen eines neuen Wortes erst nach seiner Kennenlern-Karte', () => {
    const neu = w('新')
    const queue: SessionItem[] = [quiz(neu, 'write'), quiz(neu, 'pinyin'), { kind: 'learn', word: neu }]
    const out = interleave(queue)
    expect(out[0].kind).toBe('learn')
    expect(out).toHaveLength(3)
  })

  it('verliert und verdoppelt nichts, auch wenn der Abstand nicht reicht', () => {
    const a = w('甲')
    const queue = TYPES.map((t) => quiz(a, t))
    const out = interleave(queue)
    expect(out.map((x) => x.kind === 'quiz' && x.type).sort()).toEqual([...TYPES].sort())
  })
})

describe('requeue', () => {
  it('bringt die Karte nach etwa MIN_GAP anderen Karten noch einmal', () => {
    const words = ['一', '二', '三', '四', '五', '六', '七'].map((s) => w(s))
    const items = words.map((x) => quiz(x, 'write'))
    const out = requeue(items, 0)
    expect(out).toHaveLength(items.length + 1)
    const again = out.findIndex((x, i) => i > 0 && x.word.s === '一')
    expect(again - 1).toBeGreaterThanOrEqual(MIN_GAP)
    // davor bleibt alles wie gehabt
    expect(out[0]).toEqual(items[0])
    // die Kopie zählt nicht als erster Versuch
    expect(out[again]).toEqual({ ...items[0], repeat: true })
    expect(out.filter((x) => x.kind === 'quiz' && x.repeat)).toHaveLength(1)
  })
})

describe('orderSession', () => {
  it('nimmt alle fälligen Karten und neuen Wörter mit, Wiederholungen nach Fälligkeit', () => {
    const old = ['一', '二', '三', '四', '五'].map((s) => w(s))
    const due: DueCard[] = old.map((x, i) => ({ item: quiz(x, 'write'), at: 1000 - i }))
    const fresh = [{ word: w('新'), types: ['write', 'meaning'] as QuizType[] }]
    const out = orderSession(due, fresh, makeRng(1))
    expect(out).toHaveLength(5 + 1 + 2)
    expect(out.filter((x) => x.kind === 'learn')).toHaveLength(1)
    // das am längsten fällige Wort (五, at 996) kommt vor dem jüngsten (一, at 1000)
    const pos = (s: string) => out.findIndex((x) => x.word.s === s)
    expect(pos('五')).toBeLessThan(pos('一'))
    const learn = out.findIndex((x) => x.kind === 'learn')
    for (const [i, x] of out.entries()) if (x.word.s === '新' && x.kind === 'quiz') expect(i).toBeGreaterThan(learn)
  })
})
