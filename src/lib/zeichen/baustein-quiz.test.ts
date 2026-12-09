import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import {
  again,
  answerOf,
  bausteinRound,
  charTask,
  meaningTask,
  MIN_OPTIONS,
  noteAnswer,
  OPTIONS,
  partTask,
  pickParts,
  ROUND_TASKS,
  WEAK_MAX,
  type BausteinTask,
} from './baustein-quiz'
import type { BausteinCard } from './bausteine'

const card = (part: string, de: string, chars: string, extra: Partial<BausteinCard> = {}): BausteinCard => ({
  part,
  de,
  level: 2,
  unit: 'h2-u01',
  chars: [...chars],
  near: [],
  ...extra,
})

const cards: BausteinCard[] = [
  card('辶', 'Bewegung', '近远进这', { near: ['走'], info: { part: '辶', alsoIn: ['起'] } }),
  card('土', 'Erde', '场坏地', { info: { part: '土', alsoIn: ['起', '玩'] } }),
  card('王', 'Jade', '玩球'),
  card('走', 'gehen', '起走', { near: ['辶'] }),
  card('氵', 'Wasser', '游泳汉'),
  card('囗', 'Umrandung', '回国', { info: { part: '囗', alsoIn: ['吗'] } }),
]

describe('Bausteine üben: Aufgaben', () => {
  it('Bedeutung: nie eine ähnliche Bedeutung (near) unter den falschen', () => {
    for (let seed = 0; seed < 200; seed++) {
      const t = meaningTask(cards[0], cards, makeRng(seed))!
      expect(t.options).toHaveLength(OPTIONS)
      expect(t.options).toContain('辶')
      expect(t.options).not.toContain('走')
    }
  })

  it('Zeichen: falsche Zeichen enthalten den Baustein nicht, auch nicht laut alsoIn', () => {
    for (let seed = 0; seed < 200; seed++) {
      const t = charTask(cards[1], cards, makeRng(seed)) as Extract<BausteinTask, { kind: 'char' }>
      expect([...'场坏地']).toContain(t.answer)
      expect(t.options).toContain(t.answer)
      for (const o of t.options) if (o !== t.answer) expect('场坏地起玩').not.toContain(o)
    }
  })

  it('Baustein: kein falscher Baustein, der im Zeichen steckt', () => {
    for (let seed = 0; seed < 200; seed++) {
      // 起: 走 ist richtig; 土 und 辶 stehen dort unter alsoIn
      const t = partTask(cards[3], cards, makeRng(seed), '起')!
      expect(t.options).toContain('走')
      expect(t.options).not.toContain('土')
      expect(t.options).not.toContain('辶')
      // 玩: 王 ist richtig, 土 steckt auch drin
      expect(partTask(cards[2], cards, makeRng(seed), '玩')!.options).not.toContain('土')
    }
  })

  it('der Baustein selbst als Zeichen ist keine Aufgabe', () => {
    const sun = card('日', 'Sonne', '日晴')
    const all = [...cards, sun]
    for (let seed = 0; seed < 100; seed++) {
      expect((charTask(sun, all, makeRng(seed)) as Extract<BausteinTask, { kind: 'char' }>).answer).toBe('晴')
      expect((partTask(sun, all, makeRng(seed)) as Extract<BausteinTask, { kind: 'part' }>).char).toBe('晴')
    }
    expect(charTask(card('女', 'Frau', '女'), all, makeRng(1))).toBeUndefined()
    // Grundform: 足 zu ⻊
    const foot = card('⻊', 'Fuß', '足跑', { info: { part: '⻊', full: '足', fullPinyin: 'zu2' } })
    for (let seed = 0; seed < 50; seed++)
      expect((charTask(foot, [...all, foot], makeRng(seed)) as Extract<BausteinTask, { kind: 'char' }>).answer).toBe('跑')
  })

  it('zu wenige passende Antworten: keine Aufgabe', () => {
    const few = [cards[0], cards[3], cards[1]]
    // 辶: 走 ist nah, bleibt nur 土 → zwei Antworten, zu wenig
    expect(meaningTask(few[0], few, makeRng(1))).toBeUndefined()
    expect(MIN_OPTIONS).toBe(3)
  })

  it('Runde: zehn Aufgaben, Arten im Wechsel, nie derselbe Baustein hintereinander', () => {
    const round = bausteinRound(cards, {}, makeRng(7))
    expect(round).toHaveLength(ROUND_TASKS)
    for (let i = 1; i < round.length; i++) {
      expect(round[i].part).not.toBe(round[i - 1].part)
      expect(round[i].kind).not.toBe(round[i - 1].kind)
    }
    for (const t of round) expect(t.options).toContain(answerOf(t))
  })

  it('Runde: unter drei Bausteinen keine Übung', () => {
    expect(bausteinRound(cards.slice(0, 2), {}, makeRng(1))).toEqual([])
  })

  it('noch einmal: dieselbe Aufgabe, Antworten neu gemischt', () => {
    const t = meaningTask(cards[4], cards, makeRng(3))!
    const u = again(t, makeRng(9))
    expect(u.part).toBe(t.part)
    expect([...u.options].sort()).toEqual([...t.options].sort())
  })
})

describe('Bausteine üben: Schwächen', () => {
  it('falsch +2, richtig −1, gedeckelt, 0 fällt heraus', () => {
    let w = noteAnswer({}, '土', false)
    expect(w).toEqual({ 土: 2 })
    w = noteAnswer(noteAnswer(noteAnswer(w, '土', false), '土', false), '土', false)
    expect(w['土']).toBe(WEAK_MAX)
    w = noteAnswer({ 土: 1 }, '土', true)
    expect(w).toEqual({})
  })

  it('schwache Bausteine kommen öfter dran, jeder aber in jedem Durchgang', () => {
    const parts = cards.map((c) => c.part)
    let first = 0
    for (let seed = 0; seed < 500; seed++) {
      const picked = pickParts(parts, { 氵: WEAK_MAX }, parts.length, makeRng(seed))
      expect([...picked].sort()).toEqual([...parts].sort())
      if (picked[0] === '氵') first++
    }
    // Gewicht 6 von 11: etwa jede zweite Runde beginnt mit 氵 (ohne Schwäche jede sechste)
    expect(first).toBeGreaterThan(200)
  })
})
