import { createEmptyCard, fsrs, Rating, State, type Card } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { wordKey, type Word } from '../types'
import {
  cardId,
  CREDIT_GROWTH,
  CREDIT_RETENTION,
  dayString,
  dueOf,
  FIRM_DAYS,
  isDue,
  mixNew,
  COURSE_BLOCK,
  NEW_TYPE_MAX_WAIT,
  NEXT_SHOWN,
  overviewOf,
  pickForWord,
  planPathRound,
  planSession,
  SECURE_DAYS,
  targetOf,
  toneQuizPossible,
  typesFor,
  uniteWords,
  WAIT_MARGIN,
} from './plan'
import { recall, recallAt, RETENTION, type Grade4 } from './scheduler'
import type { CardRecord, QuizType } from './types'

const ALL: Record<QuizType, boolean> = { write: true, pinyin: true, tone: true, meaning: true }
const NOW = new Date('2026-11-30T09:00:00+01:00').getTime()
const DAY = 24 * 60 * 60 * 1000
const startOf = (t: number) => new Date(t).setHours(0, 0, 0, 0)

const ni: Word = { s: '你', n: 'ni3', m: 'du' }
const hao: Word = { s: '好', n: 'hao3', m: 'gut' }
const nihao: Word = { s: '你好', n: 'ni3 hao3', m: 'hallo' }
const er: Word = { s: '哪儿', n: 'na3 r5', m: 'wo' }

function record(w: Word, type: QuizType, due: number, state: State): CardRecord {
  const fsrsCard = { ...createEmptyCard(new Date(NOW - 10 * DAY)), due: new Date(due), state }
  return { id: cardId(wordKey(w), type), wordKey: wordKey(w), type, fsrs: fsrsCard, createdAt: NOW - 10 * DAY }
}

describe('isDue', () => {
  it('Wiederholungen sind ab ihrem Fälligkeitstag fällig, auch später am Tag', () => {
    const tonight = NOW + 10 * 60 * 60 * 1000 // 19 Uhr
    expect(isDue(record(ni, 'write', tonight, State.Review), NOW)).toBe(true)
    expect(isDue(record(ni, 'write', NOW + DAY, State.Review), NOW)).toBe(false)
  })

  it('Karten in der Lernphase erst ab ihrer genauen Zeit', () => {
    expect(isDue(record(ni, 'write', NOW + 10 * 60 * 1000, State.Learning), NOW)).toBe(false)
    expect(isDue(record(ni, 'write', NOW - 1, State.Relearning), NOW)).toBe(true)
  })

  it('verträgt Fälligkeiten als Text (aus einer Kopie)', () => {
    const c = record(ni, 'write', NOW - DAY, State.Review)
    const copy = JSON.parse(JSON.stringify(c)) as CardRecord
    expect(isDue(copy, NOW)).toBe(true)
  })

  it('eine heute bewertete Wiederholung ist heute nicht mehr fällig, auch wenn ihr Termin noch auf heute fällt', () => {
    // im Herbst kurz nach Mitternacht bewertet: 24 Stunden später ist wegen der Zeitumstellung noch derselbe Tag
    const c = record(ni, 'write', startOf(NOW) + 23.5 * 60 * 60 * 1000, State.Review)
    const rec = { ...c, fsrs: { ...c.fsrs, last_review: new Date(startOf(NOW) + 30 * 60 * 1000) } }
    expect(isDue(rec, NOW)).toBe(false)
    expect(isDue(rec, NOW + DAY)).toBe(true)
  })

  it('rechnet mit Karten, die ts-fsrs selbst geplant hat', () => {
    const f = fsrs({ enable_fuzz: false })
    const first = f.next(createEmptyCard(new Date(NOW)), new Date(NOW), Rating.Good).card
    const rec: CardRecord = { id: 'x', wordKey: 'x', type: 'write', fsrs: first, createdAt: NOW }
    expect(isDue(rec, NOW)).toBe(false)
    expect(isDue(rec, NOW + 2 * DAY)).toBe(true)
  })
})

describe('Abfragearten', () => {
  it('Ton-Abfrage nur, wenn jede Silbe zu einem Zeichen gehört', () => {
    expect(toneQuizPossible(nihao)).toBe(true)
    expect(toneQuizPossible({ s: '你好', n: 'ni3', m: '' })).toBe(false)
    expect(toneQuizPossible({ s: '你', n: '', m: '' })).toBe(false)
  })

  it('lässt ausgeschaltete und unmögliche Arten weg', () => {
    expect(typesFor(nihao, ALL)).toEqual(['write', 'pinyin', 'tone', 'meaning'])
    expect(typesFor(nihao, { ...ALL, pinyin: false })).toEqual(['write', 'tone', 'meaning'])
    expect(typesFor({ s: '你', n: '', m: 'du' }, ALL)).toEqual(['write', 'meaning'])
  })

  it('fragt Erhua als eigene Silbe nicht ab, das Wort aber schon', () => {
    // 哪儿 hat zwei Zeichen und zwei Silben (na3 r5)
    expect(typesFor(er, ALL)).toContain('tone')
  })
})

describe('uniteWords', () => {
  it('nimmt jedes Wort einmal, in der Reihenfolge der Decks', () => {
    expect(uniteWords([[ni, hao], [hao, nihao]]).map((x) => x.s)).toEqual(['你', '好', '你好'])
  })
})

describe('mixNew (neue Wörter gemischt)', () => {
  const list = Array.from({ length: 40 }, (_, i): Word => ({ s: String.fromCodePoint(0x4e00 + i), n: 'yi1', m: String(i) }))

  it('mischt die Liste, behält jedes Wort genau einmal', () => {
    const out = mixNew(list, '2026-12-05')
    expect(out).not.toEqual(list)
    expect([...out].sort((a, b) => Number(a.m) - Number(b.m))).toEqual(list)
  })

  it('ist am selben Tag gleich, am nächsten Tag anders', () => {
    expect(mixNew(list, '2026-12-05')).toEqual(mixNew([...list].reverse(), '2026-12-05'))
    expect(mixNew(list, '2026-12-06')).not.toEqual(mixNew(list, '2026-12-05'))
  })

  it('ein gelerntes Wort verschiebt die übrigen nicht', () => {
    const out = mixNew(list, '2026-12-05')
    expect(mixNew(list.filter((w) => w !== out[0]), '2026-12-05')).toEqual(out.slice(1))
  })

  it('beginnt nicht mit einem Block aus dem Listenanfang', () => {
    const first = mixNew(list, '2026-12-05').slice(0, 8).map((w) => list.indexOf(w))
    expect(first.filter((i) => i < 8).length).toBeLessThan(5)
  })
  it('mit Pfad-Reihenfolge: Blöcke in Kursreihenfolge, darin gemischt, Wörter außerhalb des Pfads zuletzt', () => {
    // die Liste rückwärts im Pfad: Wort 39 kommt zuerst dran; Wörter 0–4 stehen nicht im Pfad
    const order = new Map(list.slice(5).map((w, i) => [wordKey(w), 34 - i]))
    const out = mixNew(list, '2026-12-05', order).map((w) => Number(w.m))
    const blocks = out.slice(0, 35).map((i) => Math.floor((39 - i) / COURSE_BLOCK))
    expect(blocks).toEqual([...blocks].sort((a, b) => a - b))
    expect(out.slice(35).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4])
    expect(out.slice(0, COURSE_BLOCK)).not.toEqual([39, 38, 37, 36, 35, 34, 33, 32, 31, 30])
  })
})

describe('Überblick und Übungsrunde', () => {
  const cards = new Map<string, CardRecord>()
  for (const t of ['write', 'pinyin', 'tone', 'meaning'] as QuizType[]) {
    const c = record(ni, t, t === 'write' ? NOW - DAY : NOW + 3 * DAY, State.Review)
    cards.set(c.id, c)
  }
  const words = [ni, hao, nihao]
  // die neuen Wörter 好 und 你好 in der gemischten Reihenfolge dieses Tages
  const mixed = mixNew([hao, nihao], dayString(new Date(NOW)))

  it('zählt fällige Karten, neue Wörter und gelernte Wörter', () => {
    const ov = overviewOf(words, cards, { enabled: ALL, newLimit: 1, now: NOW })
    expect(ov).toEqual({ due: 1, newToday: 1, learned: 1, secure: 0, firm: 0, total: 3, next: [mixed[0]] })
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: 0, now: NOW }).newToday).toBe(0)
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: Infinity, now: NOW }).newToday).toBe(2)
  })

  it('zeigt als Nächstes die neuen Wörter von heute in ihrer Reihenfolge, höchstens NEXT_SHOWN', () => {
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: 2, now: NOW }).next).toEqual(mixed)
    expect(overviewOf(words, cards, { enabled: ALL, newLimit: 0, now: NOW }).next).toEqual([])
    const many = Array.from({ length: 20 }, (_, i): Word => ({ s: String.fromCodePoint(0x4e00 + i), n: 'yi1', m: String(i) }))
    expect(overviewOf(many, cards, { enabled: ALL, newLimit: Infinity, now: NOW }).next).toHaveLength(NEXT_SHOWN)
  })

  it('zählt ein Wort als sicher, wenn jede eingeschaltete Abfrageart stabil in der Wiederholung ist', () => {
    const stable = (w: Word, t: QuizType, stability: number, state: State = State.Review): CardRecord => {
      const c = record(w, t, NOW + 30 * DAY, state)
      return { ...c, fsrs: { ...c.fsrs, stability } }
    }
    const all = (stability: number, skip?: QuizType, state?: State) =>
      new Map(
        (['write', 'pinyin', 'tone', 'meaning'] as QuizType[])
          .filter((t) => t !== skip)
          .map((t) => [cardId(wordKey(hao), t), stable(hao, t, t === 'tone' ? stability : SECURE_DAYS + 5, state)]),
      )
    const secure = (m: Map<string, CardRecord>, enabled = ALL) => overviewOf([hao], m, { enabled, newLimit: 0, now: NOW }).secure
    expect(secure(all(SECURE_DAYS))).toBe(1)
    expect(secure(all(SECURE_DAYS - 1))).toBe(0)
    // eine Abfrageart ohne Karte (etwa später eingeschaltet): noch nicht sicher
    expect(secure(all(SECURE_DAYS, 'pinyin'))).toBe(0)
    // ausgeschaltet zählt sie nicht
    expect(secure(all(SECURE_DAYS, 'pinyin'), { ...ALL, pinyin: false })).toBe(1)
    // vergessen und neu gelernt: wackelt wieder
    expect(secure(all(SECURE_DAYS + 10, undefined, State.Relearning))).toBe(0)

    // dazwischen gefestigt: jede Abfrageart hält mindestens FIRM_DAYS Tage, die schwächste entscheidet
    const firm = (m: Map<string, CardRecord>) => overviewOf([hao], m, { enabled: ALL, newLimit: 0, now: NOW })
    expect(firm(all(FIRM_DAYS))).toMatchObject({ learned: 1, secure: 0, firm: 1 })
    expect(firm(all(SECURE_DAYS - 1))).toMatchObject({ secure: 0, firm: 1 })
    expect(firm(all(FIRM_DAYS - 1))).toMatchObject({ secure: 0, firm: 0 })
    // sicher zählt nicht noch einmal als gefestigt
    expect(firm(all(SECURE_DAYS))).toMatchObject({ secure: 1, firm: 0 })
    expect(firm(all(FIRM_DAYS, 'pinyin'))).toMatchObject({ firm: 0 })
  })

  it('„Markiert“ übt alle Karten, auch nicht fällige', () => {
    expect(overviewOf([ni], cards, { enabled: ALL, newLimit: 0, everything: true, now: NOW }).due).toBe(4)
  })

  it('plant fällige Karten und so viele neue Wörter, wie das Limit erlaubt', () => {
    const items = planSession(words, cards, { enabled: ALL, newLimit: 1, now: NOW }, makeRng(3))
    const learn = items.filter((x) => x.kind === 'learn')
    expect(learn.map((x) => x.word)).toEqual([mixed[0]])
    // 你: nur die fällige Schreib-Karte; das neue Wort: Kennenlernen und eine Abfrage, Schreiben (die übrigen Arten
    // kommen an den folgenden Tagen, pickForWord)
    expect(items.filter((x) => x.word.s === '你')).toEqual([{ kind: 'quiz', word: ni, type: 'write' }])
    expect(items.filter((x) => x.word === mixed[0] && x.kind === 'quiz')).toEqual([{ kind: 'quiz', word: mixed[0], type: 'write' }])
    expect(items.findIndex((x) => x.word === mixed[0] && x.kind === 'learn')).toBeLessThan(
      items.findIndex((x) => x.word === mixed[0] && x.kind === 'quiz'),
    )
  })

  it('neues Wort ohne Schreiben: Kennenlernen und die erste eingeschaltete Abfrageart nach Vorrang (Bedeutung)', () => {
    const items = planSession([hao], new Map(), { enabled: { ...ALL, write: false }, newLimit: 1, now: NOW })
    expect(items).toEqual([
      { kind: 'learn', word: hao },
      { kind: 'quiz', word: hao, type: 'meaning' },
    ])
    const tones = planSession([hao], new Map(), { enabled: { ...ALL, write: false, meaning: false }, newLimit: 1, now: NOW })
    expect(tones.map((x) => (x.kind === 'quiz' ? x.type : 'learn'))).toEqual(['learn', 'tone'])
  })

  it('„Markiert“ stellt ein neues Wort mit allen Abfragen vor', () => {
    const items = planSession([hao], new Map(), { enabled: ALL, newLimit: Infinity, everything: true, now: NOW })
    expect(items.filter((x) => x.kind === 'quiz').map((x) => (x.kind === 'quiz' ? x.type : '')).sort()).toEqual(['meaning', 'pinyin', 'tone', 'write'])
  })

  it('ein Wort ohne mögliche Abfrageart kommt gar nicht dran, auch nicht als neues', () => {
    // nur Töne an, 你 ohne Pinyin hat keinen Ton
    const bare: Word = { s: '你', n: '', m: 'du' }
    const o = { enabled: { write: false, pinyin: false, tone: true, meaning: false }, newLimit: 5, now: NOW }
    expect(planSession([bare], new Map(), o)).toEqual([])
    expect(overviewOf([bare], new Map(), o)).toMatchObject({ due: 0, newToday: 0, learned: 0, total: 1 })
  })

  it('Karten ausgeschalteter Abfragearten kommen nicht dran', () => {
    const items = planSession([ni], cards, { enabled: { ...ALL, write: false }, newLimit: 0, now: NOW })
    expect(items).toEqual([])
  })
})

describe('pickForWord (Schreiben plus eine weitere)', () => {
  const TYPES: QuizType[] = ['write', 'pinyin', 'tone', 'meaning']
  const HOUR = 60 * 60 * 1000
  /** bewertete Karte: Stabilität s Tage, zuletzt vor `ago` Tagen bewertet, fällig in `due` Tagen (negativ: überfällig) */
  const rated = (type: QuizType, s: number, ago: number, due: number, more: Partial<Card> = {}, createdAt = NOW - 3 * DAY): CardRecord => {
    const c = record(nihao, type, NOW + due * DAY, State.Review)
    return { ...c, createdAt, fsrs: { ...c.fsrs, stability: s, difficulty: 5, reps: 1, last_review: new Date(NOW - ago * DAY), ...more } }
  }
  /** leere Karte vom Kennenlernen */
  const empty = (type: QuizType, createdAt = NOW - 3 * DAY): CardRecord => ({
    id: cardId(wordKey(nihao), type),
    wordKey: wordKey(nihao),
    type,
    fsrs: createEmptyCard(new Date(createdAt)),
    createdAt,
  })
  /** heute vor einer Stunde bewertet, nächste Abfrage in zwei Tagen */
  const today = (type: QuizType, createdAt?: number) => rated(type, 2.3, 0, 2, { last_review: new Date(NOW - HOUR) }, createdAt)
  /** nicht fällig */
  const later = (type: QuizType) => rated(type, 20, 5, 15)
  const pick = (existing: (CardRecord | undefined)[], now = NOW) => pickForWord(TYPES, existing, now).map((p) => p.type)
  const canWait = (c: CardRecord) => recallAt(c.fsrs, NOW + DAY) >= RETENTION - WAIT_MARGIN

  it('Schreiben kommt, wenn es fällig ist, und dazu höchstens eine weitere: die wackeligste', () => {
    const write = rated('write', 10, 10, 0)
    const pinyin = rated('pinyin', 5, 7, -2)
    const meaning = rated('meaning', 10, 10, 0)
    expect(recallAt(pinyin.fsrs, NOW)).toBeLessThan(recallAt(meaning.fsrs, NOW))
    expect([canWait(write), canWait(pinyin), canWait(meaning)]).toEqual([true, true, true])
    expect(pick([write, pinyin, later('tone'), meaning])).toEqual(['write', 'pinyin'])
    // Schreiben wartet auch dann nicht, wenn es warten könnte
    expect(pick([write, later('pinyin'), later('tone'), later('meaning')])).toEqual(['write'])
  })

  it('ohne fälliges Schreiben: von mehreren fälligen Abfragen nur die wackeligste, die übrigen warten', () => {
    const meaning = rated('meaning', 5, 7, -2)
    const pinyin = rated('pinyin', 10, 10, 0)
    expect(recallAt(meaning.fsrs, NOW)).toBeLessThan(recallAt(pinyin.fsrs, NOW))
    expect([canWait(meaning), canWait(pinyin)]).toEqual([true, true])
    expect(pick([later('write'), pinyin, later('tone'), meaning])).toEqual(['meaning'])
    // andersherum: dann eben Pinyin
    expect(pick([later('write'), rated('pinyin', 5, 7, -2), later('tone'), rated('meaning', 10, 10, 0)])).toEqual(['pinyin'])
  })

  it('bei Gleichstand nach Vorrang: Bedeutung vor Tönen vor Pinyin', () => {
    const same = (t: QuizType) => rated(t, 10, 10, 0)
    expect(pick([later('write'), same('pinyin'), same('tone'), same('meaning')])).toEqual(['meaning'])
    expect(pick([later('write'), same('pinyin'), same('tone'), later('meaning')])).toEqual(['tone'])
  })

  it('was keinen Tag warten kann, kommt trotzdem dazu, und dann keine weitere, die warten könnte', () => {
    const pinyin = rated('pinyin', 0.212, 1, 0)
    const tone = rated('tone', 0.5, 1, 0)
    const meaning = rated('meaning', 10, 11, -1)
    expect([canWait(pinyin), canWait(tone), canWait(meaning)]).toEqual([false, false, true])
    expect(pick([later('write'), pinyin, tone, meaning])).toEqual(['tone', 'pinyin'])
    // Schreiben fällig und eine andere kann nicht warten: beide, die wartende nicht
    expect(pick([rated('write', 10, 10, 0), later('pinyin'), tone, meaning])).toEqual(['write', 'tone'])
    // die wackeligste kann warten, eine andere nicht: nur die, die nicht warten kann
    const sure = rated('meaning', 60, 80, -20)
    expect(recallAt(sure.fsrs, NOW)).toBeLessThan(recallAt(tone.fsrs, NOW) + 0.05)
    expect(canWait(sure)).toBe(true)
    expect(pick([later('write'), later('pinyin'), tone, sure])).toEqual(['tone'])
  })

  it('Schreiben heute schon bewertet (etwa im Lernpfad): eine weitere darf noch kommen', () => {
    expect(pick([today('write'), rated('pinyin', 10, 10, 0), later('tone'), later('meaning')])).toEqual(['pinyin'])
  })

  it('eine andere Abfrageart heute schon bewertet: nur noch Schreiben und was nicht warten kann', () => {
    const meaning = today('meaning')
    expect(pick([later('write'), rated('pinyin', 10, 10, 0), later('tone'), meaning])).toEqual([])
    expect(pick([rated('write', 10, 10, 0), rated('pinyin', 10, 10, 0), later('tone'), meaning])).toEqual(['write'])
    expect(pick([later('write'), rated('pinyin', 0.212, 1, 0), later('tone'), meaning])).toEqual(['pinyin'])
    // gestern Abend zählt nicht als heute
    const yesterday = rated('meaning', 2.3, 0, 2, { last_review: new Date(startOf(NOW) - HOUR) })
    expect(pick([later('write'), rated('pinyin', 10, 10, 0), later('tone'), yesterday])).toEqual(['pinyin'])
  })

  it('neue Abfragearten kommen ab dem Tag nach dem Kennenlernen auf dem freien Platz: Bedeutung, Töne, Pinyin', () => {
    const write = rated('write', 2.3, 1, 1)
    expect(pick([write, empty('pinyin'), empty('tone'), empty('meaning')])).toEqual(['meaning'])
    expect(pick([write, empty('pinyin'), empty('tone'), rated('meaning', 2.3, 1, 1)])).toEqual(['tone'])
    expect(pick([write, empty('pinyin'), rated('tone', 2.3, 1, 1), rated('meaning', 2.3, 1, 1)])).toEqual(['pinyin'])
    // auch neben fälligem Schreiben
    expect(pick([rated('write', 2.3, 2, 0), empty('pinyin'), empty('tone'), empty('meaning')])).toEqual(['write', 'meaning'])
    // Abfrageart erst später eingeschaltet: Karte fehlt ganz
    expect(pick([write, undefined, undefined, rated('meaning', 2.3, 1, 1)])).toEqual(['tone'])
  })

  it('Schreiben noch nie abgefragt (etwa erst eingeschaltet, als das Wort schon gelernt war): kommt sofort', () => {
    expect(pick([undefined, later('pinyin'), later('tone'), later('meaning')])).toEqual(['write'])
    expect(pick([undefined, rated('pinyin', 10, 10, 0), later('tone'), later('meaning')])).toEqual(['write', 'pinyin'])
  })

  it('eine neue Abfrageart wartet, solange eine andere fällig ist oder heute dran war', () => {
    expect(pick([later('write'), empty('pinyin'), empty('tone'), rated('meaning', 10, 10, 0)])).toEqual(['meaning'])
    expect(pick([later('write'), empty('pinyin'), empty('tone'), today('meaning')])).toEqual([])
  })

  it('am Tag des Kennenlernens nur Schreiben, die übrigen Arten ab dem nächsten Tag', () => {
    const intro = NOW - 2 * HOUR
    expect(pick([today('write', intro), empty('pinyin', intro), empty('tone', intro), empty('meaning', intro)])).toEqual([])
    const yesterday = NOW - DAY
    const write = rated('write', 2.3, 1, 1, {}, yesterday)
    expect(pick([write, empty('pinyin', yesterday), empty('tone', yesterday), empty('meaning', yesterday)])).toEqual(['meaning'])
  })

  it('Kennenlernen ohne Abfrage (Runde vorher beendet): die Abfrage, die dazugehört, auch noch am selben Tag', () => {
    const intro = NOW - HOUR
    expect(pick(TYPES.map((t) => empty(t, intro)))).toEqual(['write'])
    // ohne Schreiben: die erste eingeschaltete nach Vorrang
    const three: QuizType[] = ['pinyin', 'tone', 'meaning']
    expect(pickForWord(three, three.map((t) => empty(t, intro)), NOW).map((p) => p.type)).toEqual(['meaning'])
  })

  it('ab NEW_TYPE_MAX_WAIT Kalendertagen nach dem Kennenlernen kommt sie auch, wenn der Platz besetzt ist', () => {
    // vor sieben Kalendertagen spät abends kennengelernt: zählt als sieben Tage, auch wenn es noch keine 7 × 24 Stunden sind
    const intro = new Date(NOW - NEW_TYPE_MAX_WAIT * DAY)
    intro.setHours(23, 0, 0, 0)
    const at = intro.getTime()
    expect(NOW - at).toBeLessThan(NEW_TYPE_MAX_WAIT * DAY)
    const rest = (type: QuizType, createdAt: number) => rated(type, 20, 5, 15, {}, createdAt)
    const due = (createdAt: number) => rated('pinyin', 10, 10, 0, {}, createdAt)
    expect(pick([rest('write', at), due(at), empty('tone', at), empty('meaning', at)])).toEqual(['pinyin', 'meaning'])
    // auch an einem Tag, an dem schon eine andere dran war
    const pinyinToday = rated('pinyin', 2.3, 0, 2, { last_review: new Date(NOW - HOUR) }, at)
    expect(pick([rest('write', at), pinyinToday, empty('tone', at), empty('meaning', at)])).toEqual(['meaning'])
    // einen Tag früher noch nicht
    const day6 = at + DAY
    expect(pick([rest('write', day6), due(day6), empty('tone', day6), empty('meaning', day6)])).toEqual(['pinyin'])
  })

  it('alte Karten in der Lernphase (von vor der Umstellung) warten nie', () => {
    const learning = (type: QuizType, minutes: number) =>
      rated(type, 2.3, 0, 0, { state: State.Learning, due: new Date(NOW - minutes * 60 * 1000), last_review: new Date(NOW - 20 * 60 * 1000) })
    expect(pick([learning('write', 10), learning('pinyin', 5), later('tone'), later('meaning')])).toEqual(['write', 'pinyin'])
  })

  it('nichts fällig und alles beantwortet: nichts', () => {
    expect(pick(TYPES.map((t) => later(t)))).toEqual([])
  })
})

describe('fehlerfreies Zeichnen schiebt Töne und Pinyin nach hinten (CREDIT_RETENTION)', () => {
  const TYPES: QuizType[] = ['write', 'pinyin', 'tone', 'meaning']
  /** Karte mit Stabilität s Tagen, zuletzt vor `ago` Tagen mit `grade` bewertet, laut FSRS fällig in `due` Tagen */
  const card = (type: QuizType, s: number, ago: number, due: number, grade?: Grade4): CardRecord => {
    const c = record(nihao, type, NOW + due * DAY, State.Review)
    return { ...c, grade, fsrs: { ...c.fsrs, stability: s, difficulty: 5, reps: 3, scheduled_days: ago + due, last_review: new Date(NOW - ago * DAY) } }
  }
  const write = (clean: boolean): CardRecord => ({ ...card('write', 46, 5, 41, 3), clean })
  const later = (type: QuizType) => card(type, 20, 5, 15, 3)
  const pick = (existing: (CardRecord | undefined)[], types = TYPES) => pickForWord(types, existing, NOW).map((p) => p.type)

  it('streckt den Abstand bis 80 % statt 90 %, höchstens um die Hälfte (CREDIT_GROWTH)', () => {
    const tone = card('tone', 11, 0, 11, 3)
    expect(targetOf(tone, write(true))).toBe(CREDIT_RETENTION)
    expect(targetOf(tone, write(false))).toBe(RETENTION)
    expect(dueOf(tone, write(false))).toBe(NOW + 11 * DAY)
    // bei 80 % wären es 36 Tage, die Grenze lässt 17 zu
    expect(recall(36, 11)).toBeCloseTo(CREDIT_RETENTION, 2)
    expect(CREDIT_GROWTH).toBe(1.5)
    expect(dueOf(tone, write(true))).toBe(NOW + 17 * DAY)
    // früh geplant (Grenze für Gut in scheduler.ts): 80 % erst nach 36 Tagen, die Grenze lässt 6 statt 4 zu
    expect(dueOf(card('tone', 11, 0, 4, 3), write(true))).toBe(NOW + 6 * DAY)
    // nie früher, als FSRS sie geplant hat
    const late = card('pinyin', 1.18, 0, 6, 3)
    expect(dueOf(late, write(true))).toBe(NOW + 6 * DAY)
  })

  it('heute laut FSRS fällige Töne kommen nach fehlerfreiem Zeichnen noch nicht, nach 17 Tagen schon', () => {
    const tone = card('tone', 11, 11, 0, 3)
    expect(pick([write(false), later('pinyin'), tone, later('meaning')])).toEqual(['tone'])
    expect(pick([write(true), later('pinyin'), tone, later('meaning')])).toEqual([])
    expect(pick([write(true), later('pinyin'), card('tone', 11, 17, -6, 3), later('meaning')])).toEqual(['tone'])
    expect(pick([write(true), card('pinyin', 11, 11, 0, 4), later('tone'), later('meaning')])).toEqual([])
  })

  it('die Bedeutung bleibt eigenständig', () => {
    const meaning = card('meaning', 11, 11, 0, 3)
    expect(targetOf(meaning, write(true))).toBe(RETENTION)
    expect(pick([write(true), later('pinyin'), later('tone'), meaning])).toEqual(['meaning'])
  })

  it('nicht nach „Nochmal“ oder „Schwer“ bei Tönen oder Pinyin und nicht bei Karten ohne gespeicherte Bewertung', () => {
    for (const grade of [1, 2, undefined] as (Grade4 | undefined)[]) {
      expect(pick([write(true), later('pinyin'), card('tone', 11, 11, 0, grade), later('meaning')])).toEqual(['tone'])
    }
  })

  it('nicht, wenn das letzte Schreiben Fehler hatte, und nicht ohne Schreiben', () => {
    const tone = card('tone', 11, 11, 0, 3)
    expect(pick([write(false), later('pinyin'), tone, later('meaning')])).toEqual(['tone'])
    // Schreiben ausgeschaltet: Die Schreib-Karte zählt dann nicht
    expect(pick([later('pinyin'), tone, later('meaning')], ['pinyin', 'tone', 'meaning'])).toEqual(['tone'])
  })

  it('beim freien Platz zählt der Abstand zur Zielerinnerung: Töne bei 80 % stehen hinter einer fälligen Bedeutung zurück', () => {
    const tone = card('tone', 11, 36, -25, 3)
    const meaning = card('meaning', 11, 11, 0, 3)
    expect(recallAt(tone.fsrs, NOW)).toBeLessThan(recallAt(meaning.fsrs, NOW))
    expect(pick([write(true), later('pinyin'), tone, meaning])).toEqual(['meaning'])
    // ohne fehlerfreies Zeichnen wären die Töne weit überfällig und kämen trotzdem dazu
    expect(pick([write(false), later('pinyin'), tone, meaning])).toEqual(['tone'])
  })

  it('wer weit unter 80 % gerutscht ist, kann nicht mehr warten', () => {
    const tone = card('tone', 11, 80, -69, 3)
    expect(recallAt(tone.fsrs, NOW + DAY)).toBeLessThan(CREDIT_RETENTION - WAIT_MARGIN)
    expect(pick([write(true), later('pinyin'), tone, card('meaning', 11, 11, 0, 3)])).toEqual(['tone'])
  })
})

describe('planPathRound (Zeichen-Knoten im Lernpfad)', () => {
  const rng = () => makeRng(7)
  const kinds = (items: ReturnType<typeof planPathRound>, w: Word) =>
    items.filter((x) => x.word.s === w.s).map((x) => (x.kind === 'learn' ? 'learn' : x.type))

  it('höchstens drei neue Wörter am Stück: Gruppen werden abgefragt, bevor die nächsten kommen', () => {
    const words = ['一', '二', '三', '四', '五'].map((s): Word => ({ s, n: 'yi1', m: s }))
    const items = planPathRound(words, new Map(), { enabled: ALL, now: NOW }, rng())
    expect(items.slice(0, 2).map((x) => x.kind)).toEqual(['learn', 'learn'])
    expect(items[2].kind).toBe('quiz')
    expect(items.filter((x) => x.kind === 'learn').map((x) => x.word.s)).toEqual(['一', '二', '三', '四', '五'])
    // je Wort: kennenlernen, schreiben, zweites Schreiben
    expect(items).toHaveLength(15)
  })

  it('neues Wort: kennenlernen, schreiben und ein zweites Mal schreiben (markiert), nur Schreiben', () => {
    const items = planPathRound([ni, hao], new Map(), { enabled: ALL, now: NOW }, rng())
    for (const w of [ni, hao]) {
      expect(kinds(items, w)).toEqual(['learn', 'write', 'write'])
      const quizzes = items.filter((x) => x.word.s === w.s && x.kind === 'quiz')
      expect(quizzes.map((x) => x.kind === 'quiz' && !!x.second)).toEqual([false, true])
    }
  })

  it('schreiben ist immer dabei, auch wenn es unter „Zeichen üben“ aus ist', () => {
    const items = planPathRound([ni], new Map(), { enabled: { ...ALL, write: false, tone: false }, now: NOW }, rng())
    expect(kinds(items, ni)).toEqual(['learn', 'write', 'write'])
  })

  it('schon eingeführtes Wort: einmal schreiben, ohne Kennenlernen; Fälliges anderer Arten bleibt für „Zeichen üben“', () => {
    const cards = new Map(
      [
        record(ni, 'write', NOW + 5 * DAY, State.Review),
        record(ni, 'pinyin', NOW - DAY, State.Review),
        record(ni, 'tone', NOW + 5 * DAY, State.Review),
        record(ni, 'meaning', NOW + 5 * DAY, State.Review),
      ].map((c) => [c.id, c]),
    )
    const items = planPathRound([ni], cards, { enabled: ALL, now: NOW }, rng())
    expect(kinds(items, ni)).toEqual(['write'])
    expect(items[0]).toEqual({ kind: 'quiz', word: ni, type: 'write' })
  })

  it('ohne Wörter keine Karten', () => {
    expect(planPathRound([], new Map(), { enabled: ALL, now: NOW })).toEqual([])
  })
})
