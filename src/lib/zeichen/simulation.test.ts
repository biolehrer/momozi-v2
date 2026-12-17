// Simulation über viele Tage: echte Planung (planSession, planPathRound), echte Bewertung (nextCard), „Nochmal“ wie in
// der Runde (requeue, requeueNear; die Wiederholung ist nur Übung, schedules) und ein ausgedachter Lerner mit leichten,
// mittleren und schweren Wörtern, der jeden Tag übt. Geprüft wird, was beim Üben auffallen würde: wie oft ein Wort am
// Tag kommt (Schreiben plus eine weitere), ob eine Karte über ihren Termin hinaus warten muss, obwohl man sie dann schon
// vergessen haben könnte, ob fehlerfreies Zeichnen Töne und Pinyin nach hinten schiebt und ob alle Abfragearten eines
// Wortes bald drankommen.
import { createEmptyCard, State } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { makeRng, type Rng } from '../rng'
import { wordKey, type Word } from '../types'
import { dropSecond, requeue, requeueNear, schedules } from './order'
import { cardId, dueOf, isDue, NEW_TYPE_MAX_WAIT, planPathRound, planSession, startOfDay, targetOf, typesFor, WAIT_MARGIN } from './plan'
import { nextCard, recallAt, type Grade4 } from './scheduler'
import { QUIZ_PRIORITY, type CardRecord, type QuizType, type SessionItem } from './types'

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

/** fehlerfrei geschrieben? Leichte und gute Wörter immer (außer mit `slips`), sonst nach „Gut“ meistens */
function flawless(kind: Kind, grade: Grade4, slips: boolean, rng: Rng): boolean {
  if (slips || grade < 3) return false
  return kind === 'leicht' || kind === 'gut' || grade === 4 || rng() < 0.7
}

const dayDiff = (a: number, b: number) => Math.round((startOfDay(b) - startOfDay(a)) / DAY)
const ratedSince = (c: CardRecord, start: number) => !!c.fsrs.last_review && new Date(c.fsrs.last_review).getTime() >= start

interface Options {
  words: { word: Word; kind: Kind }[]
  days: number
  seed: number
  newPerDay?: number
  /** Tag 0: zuerst ein Zeichen-Knoten im Lernpfad mit diesen Wörtern */
  pathWords?: Word[]
  /** Uhrzeiten der Runden, Standard: eine um 18 Uhr */
  hours?: number[]
  enabled?: Record<QuizType, boolean>
  /** beim Schreiben immer ein Fehler, auch wenn es mit Gut oder Leicht bewertet wird */
  slips?: boolean
}

/** jeden Tag ab dem 7.12.2026 */
function simulate(o: Options) {
  const rng = makeRng(o.seed)
  const enabled = o.enabled ?? ALL
  const words = o.words.map((x) => x.word)
  const kindOf = new Map(o.words.map((x) => [wordKey(x.word), x.kind]))
  const cards = new Map<string, CardRecord>()
  const answers: Answer[] = []
  const introDay = new Map<string, number>()
  const problems: string[] = []
  /** Zielerinnerung jeder Karte bei der letzten Planung: Gewartet hat sie mit dem Ziel, das damals galt */
  const lastTarget = new Map<string, number>()
  /** Schreib-Karte des Wortes, wenn Schreiben eingeschaltet ist (wie collect in plan.ts) */
  const writeOf = (k: string, from: ReadonlyMap<string, CardRecord>) => (enabled.write ? from.get(cardId(k, 'write')) : undefined)
  const firstType = (w: Word) => QUIZ_PRIORITY.find((t) => typesFor(w, enabled).includes(t))

  /** eine Runde spielen wie Practice.svelte; path: Zeichen-Knoten (zwei Tasten, requeueNear, dropSecond) */
  function play(items: SessionItem[], day: number, start: number, path: boolean) {
    let now = start
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      now += 20_000
      const k = wordKey(it.word)
      const kind = kindOf.get(k)!
      if (it.kind === 'learn') {
        // wie markIntroduced: leere Karten für die eingeschalteten Abfragearten
        for (const t of typesFor(it.word, enabled)) {
          const id = cardId(k, t)
          if (!cards.has(id)) cards.set(id, { id, wordKey: k, type: t, fsrs: createEmptyCard(new Date(now)), createdAt: now })
        }
        if (!introDay.has(k)) introDay.set(k, day)
        continue
      }
      const id = cardId(k, it.type)
      const card = cards.get(id)
      let grade = answer(kind, card, now, !!it.repeat, rng)
      const clean = it.type === 'write' && flawless(kind, grade, !!o.slips, rng)
      // im Lernpfad gibt es nur „Nochmal“ und „Gewusst“: fehlerfrei Gut, sonst Schwer
      if (path && grade >= 3) grade = clean ? 3 : 2
      // wie rateCard: Übung plant nur, wenn die Karte noch nie bewertet wurde
      const plans = schedules(it) || !card || card.fsrs.state === State.New
      answers.push({ day, key: k, type: it.type, grade, repeat: !!it.repeat, plans })
      if (plans) {
        const fsrs = nextCard(card?.fsrs, new Date(now), grade)
        if (new Date(fsrs.due).getTime() - now < DAY - 1000) problems.push(`Tag ${day}: ${id} schon nach weniger als einem Tag wieder fällig`)
        const rec: CardRecord = { id, wordKey: k, type: it.type, fsrs, createdAt: card?.createdAt ?? now, grade }
        if (it.type === 'write') rec.clean = grade >= 3 && clean
        cards.set(id, rec)
      }
      if (grade === 1) items = path ? requeueNear(items, i) : requeue(items, i)
      else if (path && grade >= 3 && !it.repeat && !it.second) items = dropSecond(items, i)
    }
  }

  for (let day = 0; day < o.days; day++) {
    let introducedToday = 0
    for (const [round, hour] of (o.hours ?? [18]).entries()) {
      const start = new Date(2026, 11, 7 + day, hour, 0).getTime()
      const prelude = day === 0 && round === 0 && !!o.pathWords
      if (prelude) play(planPathRound(o.pathWords!, cards, { enabled, now: start }, rng), day, start, true)
      const now = prelude ? start + 30 * 60 * 1000 : start

      // Keine Karte wartet über ihren Termin hinaus, wenn man sie dann nicht mehr mit ihrer Zielerinnerung minus
      // WAIT_MARGIN weiß (Töne und Pinyin nach fehlerfreiem Zeichnen: 80 % minus WAIT_MARGIN)
      for (const c of cards.values()) {
        if (c.fsrs.state !== State.Review) continue
        const write = c.type === 'write' ? undefined : writeOf(c.wordKey, cards)
        if (startOfDay(dueOf(c, write)) >= startOfDay(now)) continue
        const floor = Math.min(targetOf(c, write), lastTarget.get(c.id) ?? 1) - WAIT_MARGIN
        const r = recallAt(c.fsrs, now)
        if (r < floor - 1e-9) problems.push(`Tag ${day}: ${c.id} überfällig bei ${(r * 100).toFixed(1)} %`)
      }

      const before = new Map(cards)
      const newLimit = (o.newPerDay ?? 5) - introducedToday
      const items = planSession(words, cards, { enabled, newLimit, now }, rng)
      for (const c of before.values()) lastTarget.set(c.id, targetOf(c, c.type === 'write' ? undefined : writeOf(c.wordKey, before)))

      // Schreiben plus eine weitere: höchstens eine andere Abfrageart, die auch hätte warten können (fällige
      // Wiederholung, die morgen noch sicher sitzt, oder neue Abfrageart vor Ablauf der Woche), und die nur, wenn nichts
      // dringend ist und heute noch keine andere Abfrageart dran war; neue Abfragearten nie am Tag des Kennenlernens
      const byWord = new Map<string, QuizType[]>()
      for (const it of items) if (it.kind === 'quiz') byWord.set(wordKey(it.word), [...(byWord.get(wordKey(it.word)) ?? []), it.type])
      for (const [k, types] of byWord) {
        if (new Set(types).size !== types.length) problems.push(`Tag ${day}: ${k} doppelt geplant`)
        const mine = [...before.values()].filter((c) => c.wordKey === k)
        if (!mine.length) {
          // neues Wort: Kennenlernen und die erste Abfrageart nach Vorrang
          const w = words.find((x) => wordKey(x) === k)!
          if (types.join() !== firstType(w)) problems.push(`Tag ${day}: neues Wort ${k} mit ${types.join(', ')}`)
          continue
        }
        const write = writeOf(k, before)
        const waited = dayDiff(Math.min(...mine.map((x) => x.createdAt)), now)
        const earlier = mine.some((c) => c.type !== 'write' && ratedSince(c, startOfDay(now)))
        let free = 0
        let urgent = 0
        for (const t of types) {
          if (t === 'write') continue
          const c = before.get(cardId(k, t))
          if (!c || c.fsrs.state === State.New) {
            if (waited < 1) problems.push(`Tag ${day}: ${k} ${t} schon am Tag des Kennenlernens`)
            if (waited < NEW_TYPE_MAX_WAIT) free++
          } else if (c.fsrs.state === State.Review && recallAt(c.fsrs, now + DAY) >= targetOf(c, write) - WAIT_MARGIN) free++
          else urgent++
        }
        if (free > 1 || (free && urgent) || (free && earlier)) {
          problems.push(`Tag ${day}: ${k} mit ${types.join(', ')} (${free} ohne Not, ${urgent} dringend${earlier ? ', heute schon dran' : ''})`)
        }
      }
      // Schreiben wartet nie: Jede fällige Schreib-Karte ist in der Runde
      for (const c of before.values()) {
        if (c.type !== 'write' || c.fsrs.state === State.New || !isDue(c, now)) continue
        if (!byWord.get(c.wordKey)?.includes('write')) problems.push(`Tag ${day}: ${c.id} fällig, aber nicht in der Runde`)
      }
      play(items, day, now, false)
      introducedToday += items.filter((x) => x.kind === 'learn').length
    }
  }

  // jede Karte wird am Tag höchstens einmal neu geplant
  const planned = new Map<string, number>()
  for (const a of answers.filter((x) => x.plans)) {
    const key = `${a.day}|${a.key}|${a.type}`
    planned.set(key, (planned.get(key) ?? 0) + 1)
  }
  for (const [key, n] of planned) if (n > 1) problems.push(`${key}: ${n}× neu geplant`)

  for (const w of words) {
    const k = wordKey(w)
    const d0 = introDay.get(k)
    if (d0 === undefined) continue
    // am Tag des Kennenlernens nur die erste Abfrageart
    const first = firstType(w)
    for (const a of answers) if (a.key === k && a.day === d0 && a.type !== first) problems.push(`${k} ${a.type}: schon am Tag des Kennenlernens`)
    // die übrigen spätestens nach NEW_TYPE_MAX_WAIT Tagen, dann je Tag eine; neben Schreiben kommt die zweite schon am
    // Tag nach dem Kennenlernen (ohne Schreiben kann die erste, solange sie fällig ist, den freien Platz belegen)
    const types = typesFor(w, enabled)
    const bound = d0 + NEW_TYPE_MAX_WAIT + types.length - (enabled.write ? 3 : 2)
    if (bound >= o.days) continue
    for (const t of types) {
      const at = answers.find((a) => a.key === k && a.type === t)
      if (!at || at.day > bound) problems.push(`${k} ${t}: erst an Tag ${at?.day ?? '–'} (Kennenlernen Tag ${d0})`)
    }
  }
  return { answers, introDay, problems, cards }
}

const make = (n: number, kind: Kind, offset: number): { word: Word; kind: Kind }[] =>
  Array.from({ length: n }, (_, i) => {
    const s = String.fromCodePoint(0x4e00 + offset + i) + String.fromCodePoint(0x4e80 + offset + i)
    return { word: { s, n: 'ni3 hao3', m: `${kind} ${i}` }, kind }
  })

const DECK = [...make(6, 'leicht', 0), ...make(6, 'gut', 10), ...make(12, 'mittel', 20), ...make(8, 'schwer', 40)]

/** Antworten je Wort und Tag */
function perDay(answers: Answer[], k: string): Map<number, number> {
  const out = new Map<number, number>()
  for (const a of answers) if (a.key === k) out.set(a.day, (out.get(a.day) ?? 0) + 1)
  return out
}

describe('Simulation: 60 Tage tägliches Üben', () => {
  for (const seed of [1, 2, 3]) {
    it(`hält alle Regeln ein (Startwert ${seed})`, () => {
      const { problems } = simulate({ words: DECK, days: 60, seed })
      expect(problems).toEqual([])
    })
  }

  it('ein leichtes Wort: am ersten Tag kennenlernen und schreiben, danach höchstens zwei Abfragen am Tag und bald Ruhe', () => {
    const { answers, introDay } = simulate({ words: DECK, days: 60, seed: 4 })
    for (const { word, kind } of DECK.filter((x) => x.kind === 'leicht' || x.kind === 'gut')) {
      const k = wordKey(word)
      const days = perDay(answers, k)
      expect(days.get(introDay.get(k)!)).toBe(1)
      expect(Math.max(...days.values())).toBeLessThanOrEqual(2)
      // bisher kam ein neues Wort am ersten Tag allein bis zu 15-mal. Jetzt je Abfrageart in 60 Tagen mit „Leicht“
      // zwei- bis dreimal (8 und 32 Tage Abstand, GROWTH in scheduler.ts), mit „Gut“ vier- bis fünfmal (2, 5, 13, 33
      // Tage; Töne und Pinyin nach fehlerfreiem Zeichnen bis zu anderthalbmal so lange)
      expect(answers.filter((a) => a.key === k).length).toBeLessThanOrEqual(kind === 'leicht' ? 10 : 18)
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

describe('Simulation: andere Arten zu üben', () => {
  for (const seed of [7, 8]) {
    it(`zwei Runden am Tag, morgens und abends: dieselben Regeln über den ganzen Tag (Startwert ${seed})`, () => {
      const { problems, answers } = simulate({ words: DECK, days: 45, seed, hours: [8, 19] })
      expect(problems).toEqual([])
      for (const { word } of DECK.filter((x) => x.kind === 'leicht' || x.kind === 'gut')) {
        expect(Math.max(...perDay(answers, wordKey(word)).values())).toBeLessThanOrEqual(2)
      }
    })
  }

  it('ohne Schreiben: dieselben Regeln, ein leichtes Wort kommt höchstens einmal am Tag', () => {
    const { problems, answers } = simulate({ words: DECK, days: 45, seed: 9, enabled: { ...ALL, write: false } })
    expect(problems).toEqual([])
    expect(answers.some((a) => a.type === 'write')).toBe(false)
    for (const { word } of DECK.filter((x) => x.kind === 'leicht' || x.kind === 'gut')) {
      expect(Math.max(...perDay(answers, wordKey(word)).values())).toBe(1)
    }
  })
})

describe('Simulation: fehlerfreies Zeichnen zählt für Töne und Pinyin mit', () => {
  const count = (answers: Answer[], kind: Kind, types: QuizType[]) => {
    const keys = new Set(DECK.filter((x) => x.kind === kind).map((x) => wordKey(x.word)))
    return answers.filter((a) => keys.has(a.key) && types.includes(a.type) && !a.repeat).length
  }

  it('Töne und Pinyin kommen seltener, wenn das Zeichnen fehlerfrei ist, Schreiben gleich oft', () => {
    const sum = { clean: { gut: 0, mittel: 0, write: 0 }, slips: { gut: 0, mittel: 0, write: 0 } }
    for (let seed = 1; seed <= 8; seed++) {
      for (const run of ['clean', 'slips'] as const) {
        const { answers, problems } = simulate({ words: DECK, days: 60, seed, slips: run === 'slips' })
        expect(problems).toEqual([])
        sum[run].gut += count(answers, 'gut', ['tone', 'pinyin'])
        sum[run].mittel += count(answers, 'mittel', ['tone', 'pinyin'])
        sum[run].write += count(answers, 'gut', ['write']) + count(answers, 'mittel', ['write'])
      }
    }
    // gute Wörter: Töne und Pinyin nach 2 und 8 statt 2, 2 und 11 Tagen, gut ein Drittel weniger
    expect(sum.clean.gut).toBeLessThan(0.75 * sum.slips.gut)
    // mittlere Wörter: Bei 80 % vergisst man öfter, unterm Strich bleibt trotzdem weniger zu tun
    expect(sum.clean.mittel).toBeLessThan(sum.slips.mittel)
    expect(Math.abs(sum.clean.write - sum.slips.write)).toBeLessThan(0.05 * sum.slips.write)
  })
})
