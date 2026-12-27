import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import type { Word } from '../types'
import {
  dropSecond,
  interleave,
  MAX_TYPE_RUN,
  MIN_GAP,
  mixCards,
  orderPathRound,
  orderSession,
  pathGroups,
  PORTION,
  dropSkipped,
  requeue,
  requeueNear,
  schedules,
  type DueCard,
  type PathFresh,
} from './order'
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

  // 60 Wörter mit je zwei fälligen Karten (Schreiben, Bedeutung), das älteste zuerst, dazu 6 neue
  const many = Array.from({ length: 60 }, (_, i) => w(String.fromCodePoint(0x4e00 + i)))
  const manyDue: DueCard[] = many.flatMap((x, i) => [
    { item: quiz(x, 'write'), at: i },
    { item: quiz(x, 'meaning'), at: i },
  ])
  const manyFresh = Array.from({ length: 6 }, (_, i) => ({ word: w(String.fromCodePoint(0x5000 + i)), types: ['write'] as QuizType[] }))

  it('bringt mit size eine Portion: die am längsten fälligen Wörter ganz, neue dazwischen', () => {
    const out = orderSession(manyDue, manyFresh, makeRng(2), PORTION)
    expect(out.length).toBeLessThanOrEqual(PORTION)
    expect(out.length).toBeGreaterThanOrEqual(PORTION - 2)
    const words = new Set(out.map((x) => x.word.s))
    // jedes Wort mit allen seinen Karten
    for (const s of words) {
      const n = out.filter((x) => x.word.s === s).length
      expect(n).toBe(2)
    }
    const old = many.filter((x) => words.has(x.s)).map((x) => many.indexOf(x))
    expect(Math.max(...old)).toBeLessThan(old.length)
    // anteilig ein neues Wort, mit Kennenlernen und Abfrage
    expect(out.filter((x) => x.kind === 'learn')).toHaveLength(1)
    expect(minGap(out)).toBeGreaterThanOrEqual(MIN_GAP)
  })

  it('nimmt mit size alles, wenn es hineinpasst, und ein zu großes einzelnes Wort trotzdem', () => {
    const small = manyDue.slice(0, 6)
    expect(orderSession(small, [], makeRng(1), PORTION)).toHaveLength(6)
    const big: DueCard[] = TYPES.map((t) => ({ item: quiz(many[0], t), at: 0 }))
    expect(orderSession(big, [], makeRng(1), 3)).toHaveLength(4)
  })
})

/** längste Folge von Karten derselben Abfrageart (Kennenlernen als eigene Art) */
function longestRun(items: SessionItem[]): number {
  const t = (it: SessionItem) => (it.kind === 'quiz' ? it.type : 'learn')
  let max = 0
  let run = 0
  items.forEach((it, i) => {
    run = i > 0 && t(items[i - 1]) === t(it) ? run + 1 : 1
    max = Math.max(max, run)
  })
  return max
}

describe('Abwechslung der Abfragearten (interleave, orderSession)', () => {
  // je Wort Schreiben plus eine weitere Art, meist Töne
  const words = Array.from({ length: 30 }, (_, i) => w(String.fromCodePoint(0x4e00 + i)))
  const due = (rng: () => number): DueCard[] =>
    words.flatMap((x, i) => {
      const other: QuizType = rng() < 0.7 ? 'tone' : 'meaning'
      return [
        { item: quiz(x, 'write'), at: i },
        { item: quiz(x, other), at: i },
      ]
    })
  const fresh = [0, 1, 2].map((i) => ({ word: w(String.fromCodePoint(0x5000 + i)), types: ['write'] as QuizType[] }))

  it('keine langen Folgen derselben Art mehr (früher erst alle Schreib-Karten, dann alle Töne)', () => {
    // gemischt wie im Alltag: Schreiben und Töne, nur Töne, nur Bedeutung, nur Schreiben fällig
    const mixed = (rng: () => number): DueCard[] =>
      words.flatMap((x, i) => {
        const r = rng()
        const types: QuizType[] = r < 0.4 ? ['write', 'tone'] : r < 0.7 ? ['tone'] : r < 0.85 ? ['meaning'] : ['write']
        return types.map((t) => ({ item: quiz(x, t), at: i + rng() }))
      })
    // vorher: meist 5 bis 7 gleiche am Stück, bis zu 13
    const runs = Array.from({ length: 100 }, (_, seed) =>
      longestRun(orderSession(mixed(makeRng(seed)), seed % 2 ? fresh : [], makeRng(seed), PORTION)),
    )
    expect(runs.filter((n) => n <= 3).length).toBeGreaterThanOrEqual(90)
    expect(Math.max(...runs)).toBeLessThanOrEqual(7)
    for (let seed = 1; seed <= 20; seed++) {
      // jedes Wort mit Schreiben: Die ersten fünf sind zwangsläufig Schreiben (Wortabstand), danach wechselt es
      expect(longestRun(orderSession(due(makeRng(seed)), fresh, makeRng(seed), PORTION))).toBeLessThanOrEqual(5)
      expect(longestRun(orderSession(due(makeRng(seed)), fresh, makeRng(seed)))).toBeLessThanOrEqual(6)
    }
  })

  it('ändert nur die Reihenfolge: dieselben Karten, Wortabstand, Kennenlernen bzw. Schreiben zuerst', () => {
    const id = (it: SessionItem) => `${it.word.s}|${it.kind === 'quiz' ? it.type : 'learn'}`
    for (let seed = 1; seed <= 20; seed++) {
      const d = due(makeRng(seed))
      const out = orderSession(d, fresh, makeRng(seed))
      const expected: SessionItem[] = [...d.map((x) => x.item), ...fresh.flatMap((f): SessionItem[] => [{ kind: 'learn', word: f.word }, quiz(f.word, 'write')])]
      expect(out.map(id).sort()).toEqual(expected.map(id).sort())
      expect(minGap(out)).toBeGreaterThanOrEqual(MIN_GAP)
      for (const x of [...words, ...fresh.map((f) => f.word)]) {
        const first = out.find((it) => it.word.s === x.s)!
        expect(first.kind === 'learn' || first.type === 'write').toBe(true)
      }
    }
  })

  it('bleibt ungefähr bei der Fälligkeit: das am längsten fällige Wort kommt unter den ersten Karten', () => {
    const out = orderSession(due(makeRng(3)), [], makeRng(3))
    expect(out.findIndex((it) => it.word.s === words[0].s)).toBeLessThan(MIN_GAP)
  })

  it('beachtet die zuletzt gespielten Karten (Nochmal)', () => {
    const tones = words.slice(0, 8).map((x) => quiz(x, 'tone'))
    const writes = words.slice(8, 16).map((x) => quiz(x, 'write'))
    const recent = words.slice(20, 20 + MAX_TYPE_RUN).map((x) => quiz(x, 'tone'))
    const out = interleave([...tones, ...writes], MIN_GAP, recent)
    expect(longestRun([...recent, ...out])).toBeLessThanOrEqual(MAX_TYPE_RUN)
  })

  it('nur eine Art fällig: bleibt, wie es ist', () => {
    const only = words.slice(0, 10).map((x) => quiz(x, 'tone'))
    expect(interleave(only).map((it) => it.word.s)).toEqual(only.map((it) => it.word.s))
  })
})

/** Stellen, an denen zwei Karten zum selben Wort direkt aufeinander folgen */
function sameNeighbours(items: SessionItem[]): number {
  return items.filter((it, i) => i > 0 && items[i - 1].word.s === it.word.s).length
}

describe('pathGroups', () => {
  it('teilt in Zweiergruppen, ein übriges Wort kommt zur letzten dazu', () => {
    expect(pathGroups(0)).toEqual([])
    expect(pathGroups(1)).toEqual([1])
    expect(pathGroups(2)).toEqual([2])
    expect(pathGroups(3)).toEqual([3])
    expect(pathGroups(4)).toEqual([2, 2])
    expect(pathGroups(5)).toEqual([2, 3])
    expect(pathGroups(7)).toEqual([2, 2, 3])
  })
})

describe('mixCards', () => {
  it('verliert nichts und stellt Karten zum selben Wort nicht nebeneinander, wenn es geht', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const items = [w('一'), w('二'), w('三')].flatMap((x) => TYPES.map((t) => quiz(x, t)))
      const out = mixCards(items, undefined, makeRng(seed))
      expect(out).toHaveLength(items.length)
      expect(new Set(out)).toEqual(new Set(items))
      expect(sameNeighbours(out)).toBe(0)
    }
  })

  it('beachtet die Karte davor', () => {
    const a = w('一')
    const b = w('二')
    for (let seed = 1; seed <= 20; seed++) {
      const out = mixCards([quiz(a, 'write'), quiz(b, 'write'), quiz(a, 'pinyin')], { kind: 'learn', word: a }, makeRng(seed))
      // 一 kam gerade dran: erst 二, danach geht es nicht mehr ohne zwei 一 hintereinander
      expect(out.map((x) => x.word.s)).toEqual(['二', '一', '一'])
    }
  })

  it('wiederholt dieselbe Abfrageart nicht direkt, wenn es eine andere gibt', () => {
    const a = w('一')
    const b = w('二')
    for (let seed = 1; seed <= 20; seed++) {
      const items = [quiz(a, 'write'), quiz(a, 'meaning'), quiz(b, 'write'), quiz(b, 'meaning')]
      const out = mixCards(items, quiz(w('三'), 'write'), makeRng(seed))
      expect(out[0].kind === 'quiz' && out[0].type).toBe('meaning')
    }
  })
})

describe('orderPathRound (Zeichen-Knoten im Lernpfad)', () => {
  const fresh = (s: string): PathFresh => ({ word: w(s), types: [...TYPES], later: ['write'] })
  const words = ['一', '二', '三', '四', '五']
  const learnAt = (out: SessionItem[], s: string) => out.findIndex((x) => x.kind === 'learn' && x.word.s === s)

  it('höchstens drei neue Wörter am Stück, und jede Gruppe ist abgefragt, bevor die nächste kommt', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const out = orderPathRound(words.map(fresh), [], makeRng(seed))
      // längste Folge von Kennenlern-Karten
      let run = 0
      let longest = 0
      for (const x of out) longest = Math.max(longest, (run = x.kind === 'learn' ? run + 1 : 0))
      expect(longest).toBeLessThanOrEqual(3)
      // Gruppen 2 + 3: erst 一 二 und ihre ersten Abfragen, dann 三 四 五
      expect([learnAt(out, '一'), learnAt(out, '二')]).toEqual([0, 1])
      const third = learnAt(out, '三')
      for (const s of ['一', '二']) {
        const first = out.filter((x) => x.kind === 'quiz' && x.word.s === s).slice(0, TYPES.length)
        for (const q of first) expect(out.indexOf(q)).toBeLessThan(third)
      }
      expect([learnAt(out, '四'), learnAt(out, '五')]).toEqual([third + 1, third + 2])
    }
  })

  it('nimmt jede Karte genau einmal mit: Kennenlernen, Abfragen, später ein zweites Schreiben', () => {
    const known = [quiz(w('六'), 'write'), quiz(w('七'), 'write'), quiz(w('七'), 'tone')]
    const out = orderPathRound(words.map(fresh), known, makeRng(3))
    expect(out).toHaveLength(words.length * 6 + known.length)
    for (const s of words) {
      const mine = out.filter((x) => x.word.s === s)
      expect(mine[0].kind).toBe('learn')
      expect(mine.map((x) => (x.kind === 'learn' ? 'learn' : x.type)).sort()).toEqual(['learn', 'meaning', 'pinyin', 'tone', 'write', 'write'])
    }
    for (const k of known) expect(out).toContain(k)
  })

  it('das zweite Schreiben kommt eine Gruppe später, zwischen den Abfragen der nächsten Wörter', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const out = orderPathRound(words.map(fresh), [], makeRng(seed))
      const third = learnAt(out, '三')
      for (const s of ['一', '二']) {
        const writes = out.flatMap((x, i) => (x.kind === 'quiz' && x.type === 'write' && x.word.s === s ? [i] : []))
        expect(writes).toHaveLength(2)
        expect(writes[0]).toBeLessThan(third)
        expect(writes[1]).toBeGreaterThan(third)
      }
    }
  })

  it('keine zwei Karten zum selben Wort direkt hintereinander', () => {
    for (let seed = 1; seed <= 30; seed++) {
      expect(sameNeighbours(orderPathRound(words.map(fresh), [quiz(w('六'), 'write')], makeRng(seed)))).toBe(0)
    }
  })

  it('nur bekannte Wörter: gemischt, ohne Kennenlernen', () => {
    const known = [quiz(w('六'), 'write'), quiz(w('六'), 'tone'), quiz(w('七'), 'write')]
    const out = orderPathRound([], known, makeRng(1))
    expect(out).toHaveLength(3)
    expect(out.every((x) => x.kind === 'quiz')).toBe(true)
    expect(sameNeighbours(out)).toBe(0)
  })
})

describe('requeueNear (Nochmal im Lernpfad)', () => {
  const items = ['一', '二', '三', '四', '五', '六', '七'].map((s) => quiz(w(s), 'write'))

  it('bringt eine Kopie nach etwa drei Karten und lässt den Rest, wie er ist', () => {
    const out = requeueNear(items, 1)
    expect(out).toHaveLength(items.length + 1)
    expect(out[5]).toEqual({ ...items[1], repeat: true })
    expect(out.filter((x) => !(x.kind === 'quiz' && x.repeat))).toEqual(items)
  })

  it('weicht einer Karte zum selben Wort aus', () => {
    const a = w('一')
    const list = [quiz(a, 'write'), quiz(w('二'), 'write'), quiz(w('三'), 'write'), quiz(a, 'tone'), quiz(w('四'), 'write'), quiz(w('五'), 'write')]
    const out = requeueNear(list, 0)
    expect(sameNeighbours(out)).toBe(0)
    expect(out.filter((x) => x.kind === 'quiz' && x.repeat)).toHaveLength(1)
  })

  it('am Ende der Runde: hinten anhängen', () => {
    expect(requeueNear(items, items.length - 1).at(-1)).toEqual({ ...items[items.length - 1], repeat: true })
    expect(requeueNear(items, items.length - 2).at(-1)).toEqual({ ...items[items.length - 2], repeat: true })
  })
})

describe('dropSecond und schedules (zweites Schreiben, Übung ohne neue Planung)', () => {
  const a = w('一')
  const b = w('二')
  const second = (word: Word): SessionItem => ({ kind: 'quiz', word, type: 'write', second: true })
  const repeated = (word: Word): SessionItem => ({ kind: 'quiz', word, type: 'write', repeat: true })

  it('erstes Schreiben fehlerfrei: das zweite Schreiben desselben Wortes fällt weg, sonst nichts', () => {
    const list = [quiz(a, 'write'), quiz(b, 'write'), second(a), second(b)]
    expect(dropSecond(list, 0)).toEqual([quiz(a, 'write'), quiz(b, 'write'), second(b)])
    expect(dropSecond([quiz(a, 'write'), quiz(b, 'write')], 0)).toEqual([quiz(a, 'write'), quiz(b, 'write')])
  })

  it('nimmt nur ein zweites Schreiben nach der Karte weg, nie eine Wiederholung', () => {
    const list: SessionItem[] = [second(a), quiz(a, 'write'), repeated(a)]
    expect(dropSecond(list, 1)).toEqual(list)
  })

  it('„Nochmal“ beim zweiten Schreiben: Die Kopie ist eine Wiederholung, kein zweites Schreiben mehr', () => {
    const list = [second(a), quiz(b, 'write'), quiz(w('三'), 'write'), quiz(w('四'), 'write'), quiz(w('五'), 'write')]
    for (const out of [requeueNear(list, 0), requeue(list, 0)]) {
      expect(out.filter((x, i) => i > 0 && x.word === a)).toEqual([{ kind: 'quiz', word: a, type: 'write', repeat: true }])
    }
  })

  it('nur die erste Abfrage plant die Karte; Wiederholung und zweites Schreiben sind Übung', () => {
    expect(schedules(quiz(a, 'write'))).toBe(true)
    expect(schedules(repeated(a))).toBe(false)
    expect(schedules(second(a))).toBe(false)
    expect(schedules({ kind: 'learn', word: a })).toBe(false)
  })
})

describe('dropSkipped', () => {
  it('nimmt die weiteren Karten des übersprungenen Wortes aus der Runde, die anderen bleiben', () => {
    const a = w('欧洲')
    const b = w('好')
    const items: SessionItem[] = [quiz(b, 'pinyin'), { kind: 'learn', word: a }, quiz(b, 'tone'), quiz(a, 'write'), quiz(a, 'meaning')]
    expect(dropSkipped(items, 1)).toEqual([quiz(b, 'pinyin'), { kind: 'learn', word: a }, quiz(b, 'tone')])
  })
})
