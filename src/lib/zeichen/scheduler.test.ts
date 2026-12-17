import { createEmptyCard, fsrs, Rating, State, type Card } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { calendarDays, GRADES, GROWTH, intervalAt, MAX_INTERVAL_DAYS, nextCard, recall, recallAt, RETENTION, scheduler, type Grade4 } from './scheduler'

const NOW = new Date('2026-12-05T10:00:00+01:00').getTime()
const MIN = 60 * 1000
const DAY = 24 * 60 * MIN
const days = (c: Card, from: number) => (new Date(c.due).getTime() - from) / DAY

describe('Bewertung ohne Lernschritte in Minuten', () => {
  it('neue Karte: jede Bewertung plant gleich einen Tag, nie in ein paar Minuten', () => {
    const at = new Date(NOW)
    expect(days(nextCard(undefined, at, 1), NOW)).toBe(1)
    expect(days(nextCard(undefined, at, 2), NOW)).toBe(1)
    expect(days(nextCard(undefined, at, 3), NOW)).toBe(2)
    // „Leicht“: rund acht Tage (FSRS-6-Standard 8,3 Tage, mit Streuung)
    const easy = days(nextCard(undefined, at, 4), NOW)
    expect(easy).toBeGreaterThanOrEqual(6)
    expect(easy).toBeLessThanOrEqual(10)
    for (const g of GRADES) expect(nextCard(undefined, at, g).state).toBe(State.Review)
  })

  it('leichte Wörter fallen schnell heraus, schwere kommen bald wieder', () => {
    let easy = nextCard(undefined, new Date(NOW), 4)
    let hard = nextCard(undefined, new Date(NOW), 2)
    for (let i = 0; i < 2; i++) {
      easy = nextCard(easy, new Date(easy.due), 4)
      hard = nextCard(hard, new Date(hard.due), 2)
    }
    expect(days(easy, NOW)).toBeGreaterThan(60)
    expect(days(hard, NOW)).toBeLessThan(15)
  })

  it('ein „Gut“ am selben Tag nach „Nochmal“ gäbe zwei Tage statt einem: darum plant die Wiederholung in der Runde nicht neu (order.ts, schedules)', () => {
    const again = nextCard(undefined, new Date(NOW), 1)
    expect(days(again, NOW)).toBe(1)
    const at = NOW + 3 * MIN
    const repeat = nextCard(again, new Date(at), 3)
    expect(days(repeat, at)).toBe(2)
  })

  it('vergessen nach einer Wiederholung: morgen wieder, nicht in 10 Minuten', () => {
    const good = nextCard(undefined, new Date(NOW), 3)
    const lapse = nextCard(good, new Date(good.due), 1)
    expect(lapse.state).toBe(State.Review)
    expect(lapse.lapses).toBe(1)
    expect(days(lapse, new Date(good.due).getTime())).toBe(1)
  })

  it('in zufälligen Folgen nie eine Lernphase und nie weniger als ein Tag Pause', () => {
    const rng = makeRng(11)
    for (let run = 0; run < 200; run++) {
      let at = NOW
      let card: Card | undefined
      for (let step = 0; step < 12; step++) {
        const grade = (1 + Math.floor(rng() * 4)) as Grade4
        card = nextCard(card, new Date(at), grade)
        expect(card.state).toBe(State.Review)
        expect(days(card, at)).toBeGreaterThanOrEqual(1)
        expect(days(card, at)).toBeLessThanOrEqual(MAX_INTERVAL_DAYS + 1)
        // mal pünktlich, mal zu früh in derselben Runde, mal zu spät
        const r = rng()
        at = r < 0.15 ? at + 3 * MIN : r < 0.85 ? new Date(card.due).getTime() : new Date(card.due).getTime() + Math.floor(rng() * 20) * DAY
      }
    }
  })

  it('„Schwer“ holt eine gekonnte Karte nach vorne: halber Abstand statt längerem', () => {
    let card = nextCard(undefined, new Date(NOW), 3)
    for (let i = 0; i < 4; i++) card = nextCard(card, new Date(card.due), 3)
    const at = new Date(card.due).getTime()
    const last = new Date(card.last_review!).getTime()
    const elapsed = calendarDays(last, at)
    expect(elapsed).toBeGreaterThan(60)
    const hard = nextCard(card, new Date(at), 2)
    const plain = scheduler.next(card, new Date(at), 2).card
    // FSRS allein würde verlängern
    expect(days(plain, at)).toBeGreaterThan(elapsed)
    expect(days(hard, at)).toBe(Math.round(elapsed / 2))
    // Gedächtniszustand wie bei FSRS, nur der Termin ist früher
    expect(hard.stability).toBe(plain.stability)
    expect(hard.difficulty).toBe(plain.difficulty)
    expect(hard.state).toBe(State.Review)
  })

  it('„Schwer“ nie später als FSRS es plant, und mindestens einen Tag', () => {
    // neue Karte: FSRS plant einen Tag, halber Abstand gibt es noch keinen
    expect(days(nextCard(undefined, new Date(NOW), 2), NOW)).toBe(1)
    // am selben Tag noch einmal (etwa im Deck „Markiert“): morgen
    const good = nextCard(undefined, new Date(NOW), 3)
    expect(days(nextCard(good, new Date(NOW + 5 * MIN), 2), NOW + 5 * MIN)).toBe(1)
    // in zufälligen Folgen nie später als FSRS selbst
    const rng = makeRng(5)
    for (let run = 0; run < 100; run++) {
      let at = NOW
      let card: Card | undefined
      for (let step = 0; step < 10; step++) {
        const grade = (1 + Math.floor(rng() * 4)) as Grade4
        const next = nextCard(card, new Date(at), grade)
        if (grade === 2 && card) expect(new Date(next.due).getTime()).toBeLessThanOrEqual(new Date(scheduler.next(card, new Date(at), 2).card.due).getTime())
        card = next
        at = new Date(card.due).getTime() + Math.floor(rng() * 3) * DAY
      }
    }
  })

  it('„Gut“ und „Leicht“ strecken den Abstand höchstens um GROWTH, Schwer < Gut < Leicht', () => {
    expect(GROWTH).toEqual({ 3: 2.5, 4: 4 })
    let card = nextCard(undefined, new Date(NOW), 3)
    // vorher: 2, 10, 45, 150 Tage
    const steps = [days(card, NOW)]
    for (let i = 0; i < 4; i++) {
      const at = new Date(card.due).getTime()
      card = nextCard(card, new Date(at), 3)
      steps.push(days(card, at))
    }
    expect(steps).toEqual([2, 5, 13, 33, 83])
    // zuletzt vor 13 Tagen: Schwer 7, Gut 33 (FSRS allein 58), Leicht 52 (FSRS allein 95)
    let c = nextCard(undefined, new Date(NOW), 3)
    for (let i = 0; i < 2; i++) c = nextCard(c, new Date(c.due), 3)
    const at = new Date(c.due).getTime()
    expect(calendarDays(new Date(c.last_review!).getTime(), at)).toBe(13)
    const [hard, good, easy] = ([2, 3, 4] as Grade4[]).map((g) => nextCard(c, new Date(at), g))
    expect([hard, good, easy].map((x) => days(x, at))).toEqual([7, 33, 52])
    for (const [g, x] of [[3, good], [4, easy]] as const) {
      const plain = scheduler.next(c, new Date(at), g).card
      expect(days(plain, at)).toBeGreaterThan(days(x, at))
      // Gedächtniszustand wie bei FSRS, nur der Termin ist früher
      expect(x.stability).toBe(plain.stability)
      expect(x.difficulty).toBe(plain.difficulty)
      expect(x.scheduled_days).toBe(days(x, at))
    }
    // neue Karten plant FSRS allein: Gut 2 Tage, Leicht rund 8
    expect(days(nextCard(undefined, new Date(NOW), 4), NOW)).toBeGreaterThan(6)
  })

  it('vorzeitig „Gut“ oder „Leicht“ verkürzt den geplanten Abstand nie (Zeichen-Knoten im Lernpfad fragt vor dem Termin)', () => {
    let card = nextCard(undefined, new Date(NOW), 3)
    for (let i = 0; i < 3; i++) card = nextCard(card, new Date(card.due), 3)
    const planned = card.scheduled_days
    expect(planned).toBeGreaterThan(20)
    const last = new Date(card.last_review!).getTime()
    for (const early of [0, 1, 2, 5, planned - 1]) {
      const at = last + early * DAY + 3 * 60 * MIN
      for (const g of [3, 4] as Grade4[]) {
        const next = nextCard(card, new Date(at), g)
        expect(days(next, at)).toBeGreaterThanOrEqual(planned)
        expect(next.scheduled_days).toBe(Math.round(days(next, at)))
      }
      // „Schwer“ holt weiter nach vorne
      expect(days(nextCard(card, new Date(at), 2), at)).toBeLessThan(planned)
    }
    // pünktlich oder später wächst der Abstand wie gewohnt
    const onTime = new Date(card.due).getTime()
    expect(days(nextCard(card, new Date(onTime), 3), onTime)).toBeGreaterThan(planned)
  })

  it('höchstens ein Jahr Pause, auch nach vielen „Leicht“', () => {
    let card = nextCard(undefined, new Date(NOW), 4)
    for (let i = 0; i < 8; i++) card = nextCard(card, new Date(card.due), 4)
    expect(days(card, new Date(card.last_review!).getTime())).toBeLessThanOrEqual(MAX_INTERVAL_DAYS)
  })

  it('alte Karten in der Lernphase (von vor der Umstellung) gehen mit der nächsten Bewertung in die Wiederholung', () => {
    const old = { ...createEmptyCard(new Date(NOW - 20 * MIN)), state: State.Learning, learning_steps: 1, stability: 2.3, difficulty: 2.1, reps: 1, last_review: new Date(NOW - 20 * MIN), due: new Date(NOW - 10 * MIN) }
    const next = nextCard(old, new Date(NOW), 3)
    expect(next.state).toBe(State.Review)
    expect(days(next, NOW)).toBeGreaterThanOrEqual(1)
  })
})

describe('Erinnerung (Vergessenskurve)', () => {
  it('stimmt mit ts-fsrs überein', () => {
    for (const s of [0.2, 1, 2.3, 8.3, 40]) {
      const card = { ...createEmptyCard(new Date(NOW)), state: State.Review, stability: s, difficulty: 5, reps: 1, last_review: new Date(NOW) }
      for (const d of [0, 1, 2, 5, 30]) {
        expect(recall(d, s)).toBeCloseTo(scheduler.retrievability(card, new Date(NOW + d * DAY)), 6)
      }
    }
  })

  it('90 % nach so vielen Tagen, wie die Stabilität angibt; neue Karten 0', () => {
    expect(recall(10, 10)).toBeCloseTo(0.9, 6)
    expect(recall(0, 3)).toBe(1)
    expect(recallAt(createEmptyCard(new Date(NOW)), NOW)).toBe(0)
  })

  it('Abstand für eine Zielerinnerung: bei 90 % so viele Tage wie die Stabilität, bei 80 % gut dreimal so viele', () => {
    for (const s of [2.3, 8.3, 11, 46]) {
      expect(intervalAt(s, RETENTION)).toBe(Math.round(s))
      expect(recall(intervalAt(s, 0.8), s)).toBeCloseTo(0.8, 1)
      expect(intervalAt(s, 0.8) / s).toBeGreaterThan(3)
      expect(intervalAt(s, 0.8) / s).toBeLessThan(3.6)
    }
    expect(intervalAt(0.1, 0.8)).toBe(1)
    expect(intervalAt(200, 0.8)).toBe(MAX_INTERVAL_DAYS)
  })

  it('Abstand für eine Zielerinnerung wie ts-fsrs ihn plant', () => {
    for (const retention of [0.9, 0.8]) {
      const f = fsrs({ request_retention: retention, enable_fuzz: false, learning_steps: [], relearning_steps: [], maximum_interval: MAX_INTERVAL_DAYS })
      let card = f.next(createEmptyCard(new Date(NOW)), new Date(NOW), Rating.Good).card
      expect(card.scheduled_days).toBe(intervalAt(card.stability, retention))
      for (let i = 0; i < 3; i++) {
        const at = new Date(card.due)
        card = f.next(card, at, Rating.Good).card
        expect(card.scheduled_days).toBe(intervalAt(card.stability, retention))
      }
    }
  })

  it('zählt Kalendertage wie ts-fsrs', () => {
    expect(calendarDays(NOW, NOW + 3 * MIN)).toBe(0)
    expect(calendarDays(NOW, NOW + DAY)).toBe(1)
    expect(calendarDays(new Date('2026-12-05T23:50:00Z').getTime(), new Date('2026-12-06T00:10:00Z').getTime())).toBe(1)
  })
})
