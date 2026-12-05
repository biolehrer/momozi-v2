// Simulation über viele Tage: echte Planung (planSession, planPathRound), echte Bewertung (nextCard), „Nochmal“ wie in
// der Runde (requeue, requeueNear; die Wiederholung ist nur Übung, schedules) und ein ausgedachter Lerner mit leichten,
// mittleren und schweren Wörtern, der jeden Tag übt. Geprüft wird, was beim Üben auffallen würde: wie oft ein Wort am
// Tag kommt, ob eine Karte über ihren Termin hinaus warten muss, obwohl man sie dann schon vergessen haben könnte, und
// ob alle Abfragearten eines Wortes irgendwann drankommen.
import { createEmptyCard, State } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { makeRng, type Rng } from '../rng'
import { wordKey, type Word } from '../types'
import { dropSecond, requeue, requeueNear, schedules } from './order'
import { cardId, isDue, NEW_TYPE_MAX_WAIT, planPathRound, planSession, startOfDay, typesFor, WAIT_FLOOR } from './plan'
import { nextCard, recallAt, type Grade4 } from './scheduler'
import type { CardRecord, QuizType, SessionItem } from './types'

const ALL: Record<QuizType, boolean> = { write: true, pinyin: true, tone: true, meaning: true }
const DAY = 24 * 60 * 60 * 1000

/** leicht: immer „Leicht“; gut: immer „Gut“; mittel: weiß es so oft, wie FSRS erwartet; schwer: deutlich seltener */
type Kind = 'leicht' | 'gut' | 'mittel' | 'schwer'

interface Answer {
  day: number
  key: string
  type: QuizType
  grade: Grade4
  repeat: boolean
  /** hat die Antwort die Karte neu geplant? */
  plans: boolean
}

/** Antwort des ausgedachten Lerners */
function answer(kind: Kind, card: CardRecord | undefined, now: number, repeat: boolean, rng: Rng): Grade4 {
  if (kind === 'leicht') return 4
  if (kind === 'gut' || repeat) return kind === 'schwer' ? 2 : 3
  const fresh = !card || card.fsrs.state === State.New
  const recall = fresh ? (kind === 'mittel' ? 0.8 : 0.4) : recallAt(card.fsrs, now)
  if (rng() >= (kind === 'mittel' ? recall : recall ** 3)) return 1
  return kind === 'mittel' ? (rng() < 0.15 ? 2 : 3) : 2
}

const dayDiff = (a: number, b: number) => Math.round((startOfDay(b) - startOfDay(a)) / DAY)

/** täglich um 18 Uhr ab dem 7.12.2026; Tag 0 auf Wunsch zuerst ein Zeichen-Knoten im Lernpfad mit `pathWords` */
function simulate(o: { words: { word: Word; kind: Kind }[]; days: number; seed: number; newPerDay?: number; pathWords?: Word[] }) {
  const rng = makeRng(o.seed)
  const words = o.words.map((x) => x.word)
  const kindOf = new Map(o.words.map((x) => [wordKey(x.word), x.kind]))
  const cards = new Map<string, CardRecord>()
  const answers: Answer[] = []
  const introDay = new Map<string, number>()
  const problems: string[] = []

  /** eine Runde spielen wie Practice.svelte; path: Zeichen-Knoten (zwei Tasten, requeueNear, dropSecond) */
  function play(items: SessionItem[], day: number, start: number, path: boolean) {
    let now = start
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      now += 20_000
      const k = wordKey(it.word)
      if (it.kind === 'learn') {
        // wie markIntroduced: leere Karten für die eingeschalteten Abfragearten
        for (const t of typesFor(it.word, ALL)) {
          const id = cardId(k, t)
          if (!cards.has(id)) cards.set(id, { id, wordKey: k, type: t, fsrs: createEmptyCard(new Date(now)), createdAt: now })
        }
        if (!introDay.has(k)) introDay.set(k, day)
        continue
      }
      const id = cardId(k, it.type)
      const card = cards.get(id)
      let grade = answer(kindOf.get(k)!, card, now, !!it.repeat, rng)
      // im Lernpfad gibt es kein „Leicht“: „Gewusst“ zählt höchstens als Gut
      if (path && grade === 4) grade = 3
      // wie rateCard: Übung plant nur, wenn die Karte noch nie bewertet wurde
      const plans = schedules(it) || !card || card.fsrs.state === State.New
      answers.push({ day, key: k, type: it.type, grade, repeat: !!it.repeat, plans })
      if (plans) {
        const fsrs = nextCard(card?.fsrs, new Date(now), grade)
        if (new Date(fsrs.due).getTime() - now < DAY - 1000) problems.push(`Tag ${day}: ${id} schon nach weniger als einem Tag wieder fällig`)
        cards.set(id, { id, wordKey: k, type: it.type, fsrs, createdAt: card?.createdAt ?? now })
      }
      if (grade === 1) items = path ? requeueNear(items, i) : requeue(items, i)
      else if (path && grade >= 3 && !it.repeat && !it.second) items = dropSecond(items, i)
    }
  }

  for (let day = 0; day < o.days; day++) {
    const start = new Date(2026, 11, 7 + day, 18, 0).getTime()
    if (day === 0 && o.pathWords) play(planPathRound(o.pathWords, cards, { enabled: ALL, now: start }, rng), day, start, true)
    const now = day === 0 && o.pathWords ? start + 30 * 60 * 1000 : start

    // Keine Karte wartet über ihren Termin hinaus, wenn man sie dann nicht mehr zu WAIT_FLOOR weiß
    for (const c of cards.values()) {
      if (c.fsrs.state !== State.Review || startOfDay(new Date(c.fsrs.due).getTime()) >= startOfDay(now)) continue
      const r = recallAt(c.fsrs, now)
      if (r < WAIT_FLOOR - 1e-9) problems.push(`Tag ${day}: ${c.id} überfällig bei ${(r * 100).toFixed(1)} %`)
    }

    const before = new Map(cards)
    const items = planSession(words, cards, { enabled: ALL, newLimit: o.newPerDay ?? 5, now }, rng)

    // Ein Wort, eine Abfrage am Tag: höchstens eine, die auch hätte warten können (fällige Wiederholung außer Schreiben,
    // die morgen noch sicher sitzt, oder neue Abfrageart vor Ablauf der Woche), und die nur, wenn sonst nichts kommen
    // muss; Schreiben kommt immer, wenn es fällig ist
    const byWord = new Map<string, QuizType[]>()
    for (const it of items) if (it.kind === 'quiz') byWord.set(wordKey(it.word), [...(byWord.get(wordKey(it.word)) ?? []), it.type])
    for (const [k, types] of byWord) {
      const mine = [...before.values()].filter((c) => c.wordKey === k)
      let optional = 0
      let must = 0
      for (const t of types) {
        const c = before.get(cardId(k, t))
        if (!c || c.fsrs.state === State.New) {
          const waited = mine.length ? dayDiff(Math.min(...mine.map((x) => x.createdAt)), now) : 0
          if (waited < NEW_TYPE_MAX_WAIT) optional++
        } else if (t !== 'write' && c.fsrs.state === State.Review && recallAt(c.fsrs, now + DAY) >= WAIT_FLOOR) optional++
        else must++
      }
      if (optional > 1 || (optional && must)) problems.push(`Tag ${day}: ${k} mit ${types.join(', ')} (${optional} ohne Not, ${must} nötig)`)
      if (new Set(types).size !== types.length) problems.push(`Tag ${day}: ${k} doppelt geplant`)
    }
    // Schreiben wartet nie: Jede fällige Schreib-Karte ist in der Runde
    for (const c of before.values()) {
      if (c.type !== 'write' || c.fsrs.state === State.New || !isDue(c, now)) continue
      if (!byWord.get(c.wordKey)?.includes('write')) problems.push(`Tag ${day}: ${c.id} fällig, aber nicht in der Runde`)
    }
    play(items, day, now, false)
  }

  // jede Karte wird am Tag höchstens einmal neu geplant
  const planned = new Map<string, number>()
  for (const a of answers.filter((x) => x.plans)) {
    const key = `${a.day}|${a.key}|${a.type}`
    planned.set(key, (planned.get(key) ?? 0) + 1)
  }
  for (const [key, n] of planned) if (n > 1) problems.push(`${key}: ${n}× neu geplant`)

  // alle Abfragearten eines Wortes kommen spätestens NEW_TYPE_MAX_WAIT Tage nach dem Kennenlernen, dann je Tag eine
  for (const w of words) {
    const k = wordKey(w)
    const d0 = introDay.get(k)
    const types = typesFor(w, ALL)
    const bound = (d0 ?? 0) + NEW_TYPE_MAX_WAIT + types.length - 2
    if (d0 === undefined || bound >= o.days) continue
    for (const t of types) {
      const first = answers.find((a) => a.key === k && a.type === t)
      if (!first || first.day > bound) problems.push(`${k} ${t}: erst an Tag ${first?.day ?? '–'} (Kennenlernen Tag ${d0})`)
    }
  }
  return { answers, introDay, problems }
}

const make = (n: number, kind: Kind, offset: number): { word: Word; kind: Kind }[] =>
  Array.from({ length: n }, (_, i) => {
    const s = String.fromCodePoint(0x4e00 + offset + i) + String.fromCodePoint(0x4e80 + offset + i)
    return { word: { s, n: 'ni3 hao3', m: `${kind} ${i}` }, kind }
  })

const DECK = [...make(6, 'leicht', 0), ...make(6, 'gut', 10), ...make(12, 'mittel', 20), ...make(8, 'schwer', 40)]

describe('Simulation: 60 Tage tägliches Üben', () => {
  for (const seed of [1, 2, 3]) {
    it(`hält alle Regeln ein (Startwert ${seed})`, () => {
      const { problems } = simulate({ words: DECK, days: 60, seed })
      expect(problems).toEqual([])
    })
  }

  it('ein leichtes Wort: am ersten Tag kennenlernen und eine Abfrage, danach höchstens eine am Tag und bald Ruhe', () => {
    const { answers, introDay } = simulate({ words: DECK, days: 60, seed: 4 })
    for (const { word, kind } of DECK.filter((x) => x.kind === 'leicht' || x.kind === 'gut')) {
      const k = wordKey(word)
      const mine = answers.filter((a) => a.key === k)
      const perDay = new Map<number, number>()
      for (const a of mine) perDay.set(a.day, (perDay.get(a.day) ?? 0) + 1)
      expect(perDay.get(introDay.get(k)!)).toBe(1)
      expect(Math.max(...perDay.values())).toBe(1)
      // bisher kam ein neues Wort am ersten Tag allein bis zu 15-mal. Jetzt je Abfrageart in 60 Tagen mit „Leicht“
      // zwei-, mit Streuung selten dreimal (etwa 8 und 60 Tage Abstand), mit „Gut“ vier-, selten fünfmal (2, 11, 46 Tage)
      expect(mine.length).toBeLessThanOrEqual(kind === 'leicht' ? 10 : 18)
    }
  })

  it('schwere Wörter kommen öfter als mittlere, mittlere öfter als leichte', () => {
    const { answers } = simulate({ words: DECK, days: 60, seed: 5 })
    const mean = (kind: Kind) => {
      const keys = new Set(DECK.filter((x) => x.kind === kind).map((x) => wordKey(x.word)))
      return answers.filter((a) => keys.has(a.key)).length / keys.size
    }
    expect(mean('leicht')).toBeLessThan(mean('gut'))
    expect(mean('gut')).toBeLessThan(mean('mittel'))
    expect(mean('mittel')).toBeLessThan(mean('schwer'))
  })

  it('nach einem Zeichen-Knoten im Lernpfad: dieselben Regeln, die übrigen Abfragearten folgen unter „Zeichen üben“', () => {
    const path = DECK.filter((_, i) => i % 6 === 0).map((x) => x.word)
    const { problems, answers, introDay } = simulate({ words: DECK, days: 40, seed: 6, pathWords: path })
    expect(problems).toEqual([])
    for (const w of path) {
      const k = wordKey(w)
      expect(introDay.get(k)).toBe(0)
      // im Knoten nur Schreiben
      expect(new Set(answers.filter((a) => a.key === k && a.day === 0).map((a) => a.type))).toEqual(new Set(['write']))
    }
  })
})
