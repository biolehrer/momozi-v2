import { describe, expect, it } from 'vitest'
import type { CompleteItem } from '../content'
import type { Exercise } from '../lesson/exercises'
import { isGraded, itemsOf, remixed } from '../lesson/exercises'
import { makeRng } from '../rng'
import {
  addCompleting,
  COMPLETE_MIN_OPTIONS,
  COMPLETE_OPTIONS,
  COMPLETE_PER_PART,
  COMPLETE_PER_ROUND,
  COMPLETE_PER_TEST_PART,
  completeIndex,
  completeTask,
  partsByPlace,
  slotBox,
  type CompleteCard,
} from './complete'

const item = (char: string, part: string, place: CompleteItem['place'], extra: Partial<CompleteItem> = {}): CompleteItem => ({
  char,
  part,
  place,
  hide: [0, 1, 2],
  ...extra,
})
const reviewed = { by: 'Claude', date: '2026-12-12' }
const index = completeIndex(
  [
    {
      level: 2,
      reviewed,
      items: [
        item('睛', '目', 'left', { hide: [0, 1, 2, 3, 4], forms: { 日: '晴', 讠: '请' } }),
        item('晴', '日', 'left', { forms: { 讠: '请' } }),
        item('饭', '饣', 'left'),
        item('红', '纟', 'left'),
        item('字', '宀', 'top'),
        item('花', '艹', 'top'),
        item('他', '亻', 'left', { forms: { 女: '她' } }),
        item('她', '女', 'left', { forms: { 亻: '他' } }),
        item('请', '讠', 'left'),
      ],
    },
    { level: 3, items: [item('错', '钅', 'left')] },
  ],
  (f) => !!f.reviewed,
)
const card = (part: string, de: string, seen = ''): CompleteCard => ({ part, de, seen: new Set([...seen]) })
const cards = [card('目', 'Auge', '睛眼'), card('日', 'Sonne', '晴睛'), card('讠', 'Sprache'), card('饣', 'Essen'), card('纟', 'Faden'), card('宀', 'Dach'), card('艹', 'Pflanze'), card('亻', 'Mensch'), card('女', 'Frau')]

describe('Zeichen ergänzen: Feld für den fehlenden Baustein', () => {
  it('Umriss mit Luft, Mindestgröße, innerhalb des Kästchens', () => {
    // ein Strich von (100, 800) bis (150, 100) in den Strichdaten: y zählt dort nach oben, Grundlinie 900
    const s = slotBox(['M 100 800 L 150 100'])!
    expect(s.x).toBe(35)
    expect(s.w).toBe(180)
    expect(s.y).toBe(60)
    expect(s.y + s.h).toBe(840)
    expect(slotBox(['M -50 950 L 1100 -200'])).toEqual({ x: 24, y: 24, w: 976, h: 976 })
    expect(slotBox([])).toBeNull()
  })
})

describe('Zeichen ergänzen: Aufgaben', () => {
  it('nur geprüfte Dateien', () => {
    expect(index.has('错')).toBe(false)
    expect(partsByPlace(index).get('left')?.has('钅')).toBe(false)
    expect(partsByPlace(index).get('top')).toEqual(new Set(['宀', '艹']))
  })

  it('Antworten: der gesuchte Baustein und andere an derselben Stelle, nicht schon im Zeichen', () => {
    for (let seed = 1; seed < 40; seed++) {
      const t = completeTask('眼睛|yan3 jing5', '眼睛', index, cards, makeRng(seed))!
      expect(t.kind).toBe('complete')
      expect(t.at).toBe(1)
      expect(t.part).toBe('目')
      expect(t.hide).toEqual([0, 1, 2, 3, 4])
      const parts = t.options.map((o) => o.part)
      expect(parts).toContain('目')
      expect(parts).toHaveLength(COMPLETE_OPTIONS)
      expect(new Set(parts).size).toBe(parts.length)
      // 日 steckt laut seen schon in 睛 (wie alsoIn): nie eine falsche Antwort; oben stehende Bausteine auch nicht
      for (const p of ['日', '宀', '艹']) expect(parts).not.toContain(p)
    }
  })

  it('ein falscher Baustein, der ein bekanntes Zeichen ergibt, kommt bevorzugt und nennt es', () => {
    for (let seed = 1; seed < 20; seed++) {
      const t = completeTask('晴|qing2', '晴', index, cards.filter((c) => c.part !== '目'), makeRng(seed), (ch) => (ch === '请' ? '请|qing3' : undefined))!
      expect(t.options.find((o) => o.part === '讠')).toEqual({ part: '讠', de: 'Sprache', forms: '请|qing3' })
    }
  })

  it('kein falscher Baustein, der ein Wort gleicher Bedeutung ergäbe', () => {
    const clash = (_at: number, ch: string) => ch === '她'
    for (let seed = 1; seed < 20; seed++) {
      const t = completeTask('他们|ta1 men5', '他们', index, cards, makeRng(seed), undefined, clash)!
      expect(t.options.map((o) => o.part)).not.toContain('女')
    }
  })

  it('nur erreichte Bausteine; zu wenige falsche Antworten: keine Aufgabe', () => {
    expect(completeTask('饭|fan4', '饭', index, [card('目', 'Auge')], makeRng(1))).toBeUndefined()
    const t = completeTask('饭|fan4', '饭', index, [card('饣', 'Essen'), card('纟', 'Faden'), card('宀', 'Dach')], makeRng(1))
    expect(t).toBeUndefined()
    const u = completeTask('饭|fan4', '饭', index, [card('饣', 'Essen'), card('纟', 'Faden'), card('目', 'Auge')], makeRng(1))!
    expect(u.options).toHaveLength(COMPLETE_MIN_OPTIONS)
    expect(completeTask('茶|cha2', '茶', index, cards, makeRng(1))).toBeUndefined()
  })

  it('noMeaning geht mit', () => {
    const idx = completeIndex([{ level: 2, reviewed, items: [item('思', '田', 'top', { noMeaning: true }), item('字', '宀', 'top'), item('花', '艹', 'top')] }], () => true)
    const t = completeTask('思|si1', '思', idx, [card('田', 'Feld'), card('宀', 'Dach'), card('艹', 'Pflanze')], makeRng(2))!
    expect(t.noMeaning).toBe(true)
  })

  it('zählt als Antwort, aber nicht für die Lernkartei; nach einem Fehler neu gemischt', () => {
    const t = completeTask('饭|fan4', '饭', index, cards, makeRng(3))!
    expect(isGraded(t)).toBe(true)
    expect(itemsOf(t)).toEqual([])
    const r = remixed(t, makeRng(4)) as typeof t
    expect(r.options.map((o) => o.part).sort()).toEqual(t.options.map((o) => o.part).sort())
    r.options.forEach((o, i) => expect(o.part).not.toBe(t.options[i].part))
  })
})

describe('Zeichen ergänzen in eine Runde streuen', () => {
  const q = (key: string): Exercise => ({ kind: 'word-choice', key, mode: 'zh-de', options: [key] })
  const build: Exercise = { kind: 'build', id: 's1', prompt: 'de', tiles: [] }
  const plan: Exercise[] = [q('好|hao3'), build, q('饭|fan4'), build, q('字|zi4'), build, q('红|hong2'), build]
  const task = (key: string) => completeTask(key, key.split('|')[0], index, cards, makeRng(9))
  const completes = (p: readonly Exercise[]) => p.flatMap((e, i) => (e.kind === 'complete' ? [{ i, key: e.key }] : []))

  it('je Abschnitt eine, direkt vor der Abfrage desselben Worts', () => {
    expect(COMPLETE_PER_ROUND).toBe(3)
    expect(COMPLETE_PER_PART).toBe(2)
    expect(COMPLETE_PER_TEST_PART).toBe(3)
    for (let seed = 1; seed < 30; seed++) {
      const out = addCompleting(plan, task, makeRng(seed), 2)
      const c = completes(out)
      expect(c).toHaveLength(2)
      expect(c[0].key).not.toBe(c[1].key)
      expect(out.filter((e) => e.kind !== 'complete')).toEqual(plan)
      for (const { i, key } of c) expect(out[i + 1]).toEqual(q(key))
    }
    expect(completes(addCompleting(plan, task, makeRng(3), 1))).toHaveLength(1)
  })

  it('ein Abschnitt ohne passendes Wort: andere Wörter füllen auf', () => {
    // alle passenden Wörter in der ersten Hälfte
    const front: Exercise[] = [build, q('饭|fan4'), q('红|hong2'), build, build, build, build, build]
    for (let seed = 1; seed < 20; seed++) {
      const c = completes(addCompleting(front, task, makeRng(seed), 2))
      expect(c.map((x) => x.key).sort()).toEqual(['红|hong2', '饭|fan4'])
    }
  })

  it('nicht ganz am Anfang, nicht bei neu vorgestellten Wörtern, ohne Aufgabe bleibt die Runde', () => {
    expect(completes(addCompleting([q('饭|fan4'), build, build, build], task, makeRng(1)))).toHaveLength(0)
    const intro: Exercise[] = [build, { kind: 'word-intro', key: '饭|fan4' }, q('饭|fan4'), build]
    expect(completes(addCompleting(intro, task, makeRng(1)))).toHaveLength(0)
    expect(addCompleting(plan, () => undefined, makeRng(1))).toEqual(plan)
  })
})
