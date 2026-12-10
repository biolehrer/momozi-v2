import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import type { Word } from '../types'
import { formOf, isListening, itemsOf, remixed, shownExercise, type Exercise } from './exercises'
import { imeCandidates, imeTarget } from './ime'
import {
  addTyping,
  FIRST_UNIT_FROM,
  meaningRules,
  sentenceTypeable,
  splitIntoWords,
  TYPE_MIN_BOX,
  TYPE_PER_ROUND,
  typeable,
  typingIndex,
  typingStage,
} from './typing'

const q = (key: string, mode: 'zh-de' | 'de-zh' | 'audio-zh' = 'zh-de'): Exercise => ({ kind: 'word-choice', key, mode, options: [key] })
const build: Exercise = { kind: 'build', id: 's1', prompt: 'de', tiles: [] }

describe('Tippen in eine Runde streuen', () => {
  const plan: Exercise[] = [q('好|hao3'), q('你好|ni3 hao3', 'audio-zh'), build, build, q('茶|cha2', 'de-zh'), build, q('老师|lao3 shi1'), build, build, build]

  it('höchstens drei, je eine Wortabfrage ersetzt, in jedem Drittel; die Runde bleibt gleich lang', () => {
    for (let seed = 1; seed < 30; seed++) {
      const out = addTyping(plan, () => true, makeRng(seed))
      expect(out).toHaveLength(plan.length)
      const at = out.flatMap((e, i) => (e.kind === 'type' ? [i] : []))
      expect(at).toHaveLength(TYPE_PER_ROUND)
      expect(TYPE_PER_ROUND).toBe(3)
      expect(at[0]).toBeLessThan(3)
      expect(at[1]).toBeGreaterThanOrEqual(3)
      expect(at[1]).toBeLessThan(6)
      expect(at[2]).toBeGreaterThanOrEqual(6)
      for (const i of at) expect((out[i] as { key: string }).key).toBe((plan[i] as { key: string }).key)
      out.forEach((e, i) => {
        if (e.kind !== 'type') expect(e).toBe(plan[i])
      })
    }
  })

  it('nach dem Gehörten bleibt es beim Hören, mit stiller Fassung nach der Bedeutung; sonst nach der Bedeutung', () => {
    const out = addTyping([q('你好|ni3 hao3', 'audio-zh'), q('茶|cha2', 'de-zh')], () => true, makeRng(1))
    expect(out[0]).toMatchObject({ kind: 'type', key: '你好|ni3 hao3', prompt: 'audio', silent: { kind: 'type', key: '你好|ni3 hao3', prompt: 'de' } })
    expect(out[1]).toMatchObject({ kind: 'type', key: '茶|cha2', prompt: 'de' })
    expect('silent' in out[1] && out[1].silent).toBeFalsy()
    expect(shownExercise(out[0], true)).toMatchObject({ kind: 'type', prompt: 'de' })
  })

  it('Fälliges bleibt gekennzeichnet, auch in der stillen Fassung', () => {
    const due: Exercise = { kind: 'word-choice', key: '茶|cha2', mode: 'audio-zh', options: [], due: 'shaky' }
    const [out] = addTyping([due], () => true, makeRng(2), 1)
    expect(out).toMatchObject({ kind: 'type', due: 'shaky', silent: { due: 'shaky' } })
  })

  it('nur erlaubte Wörter, jedes höchstens einmal; was zuletzt schwerfiel, zuerst', () => {
    expect(addTyping(plan, () => false, makeRng(1))).toEqual(plan)
    expect(addTyping([build, build], () => true, makeRng(1))).toEqual([build, build])
    const same = addTyping([q('好|hao3'), build, q('好|hao3'), build], () => true, makeRng(3))
    expect(same.filter((e) => e.kind === 'type')).toHaveLength(1)
    for (let seed = 1; seed < 20; seed++) {
      const out = addTyping(plan, () => true, makeRng(seed), undefined, (k) => (k === '老师|lao3 shi1' ? 1 : 0))
      expect(out[6]).toMatchObject({ kind: 'type', key: '老师|lao3 shi1' })
    }
  })
})

describe('Satz tippen', () => {
  const b = (id: string, extra: Partial<Extract<Exercise, { kind: 'build' }>> = {}): Exercise => ({ kind: 'build', id, prompt: 'de', tiles: [], ...extra })
  const plan: Exercise[] = [q('好|hao3'), b('s1'), q('茶|cha2'), b('s2', { of: 's0', due: 'older' }), q('老师|lao3 shi1'), b('s3', { prompt: 'zh' as never }), q('你|ni3')]

  it('höchstens ein Satz, nur ein erlaubter Satzbau nach dem Deutschen; dazu höchstens zwei Wörter', () => {
    for (let seed = 1; seed < 30; seed++) {
      const out = addTyping(plan, () => true, makeRng(seed), undefined, undefined, (id) => id !== 's1')
      expect(out).toHaveLength(plan.length)
      const sentences = out.filter((e) => e.kind === 'type-sentence')
      expect(sentences).toEqual([{ kind: 'type-sentence', id: 's2', of: 's0', due: 'older', seed: expect.any(Number) }])
      expect(out.filter((e) => e.kind === 'type').length).toBe(TYPE_PER_ROUND - 1)
    }
  })

  it('ohne passenden Satz bleibt es bei Wörtern', () => {
    const out = addTyping(plan, () => true, makeRng(3), undefined, undefined, () => false)
    expect(out.some((e) => e.kind === 'type-sentence')).toBe(false)
    expect(out.filter((e) => e.kind === 'type').length).toBe(TYPE_PER_ROUND)
    expect(addTyping(plan, () => true, makeRng(3)).some((e) => e.kind === 'type-sentence')).toBe(false)
  })

  it('eigene Form T, zählt für den Satz (auch für den Grundsatz einer Abwandlung), keine Hörübung', () => {
    const e: Exercise = { kind: 'type-sentence', id: 's2', of: 's0', seed: 4 }
    expect(formOf(e)).toBe('T')
    expect(itemsOf(e)).toEqual(itemsOf({ kind: 'build', id: 's0', prompt: 'de', tiles: [] }))
    expect(isListening(e)).toBe(false)
    expect(remixed(e, makeRng(1))).toMatchObject({ kind: 'type-sentence', seed: 5 })
  })

  it('drei bis fünf tippbare Wörter, schon einmal richtig', () => {
    const ok = (k: string) => k !== '马克'
    expect(sentenceTypeable(['我', '喝', '茶'], ok, 1)).toBe(true)
    expect(sentenceTypeable(['我', '喝', '茶', '吗', '你'], ok, 1)).toBe(true)
    expect(sentenceTypeable(['喝', '茶'], ok, 1)).toBe(false)
    expect(sentenceTypeable(['我', '喝', '茶', '吗', '你', '好'], ok, 1)).toBe(false)
    expect(sentenceTypeable(['马克', '喝', '茶'], ok, 1)).toBe(false)
    expect(sentenceTypeable(['我', '喝', '茶'], ok, 0)).toBe(false)
    expect(sentenceTypeable(['我', '喝', '茶'], ok, undefined)).toBe(false)
  })

  it('Getipptes in die Wörter des Satzes zerlegen, auch umgestellt', () => {
    const w = [{ s: '今天' }, { s: '我' }, { s: '喝' }, { s: '茶' }]
    expect(splitIntoWords('我今天喝茶', w)?.map((x) => x.s)).toEqual(['我', '今天', '喝', '茶'])
    expect(splitIntoWords('今天我喝茶', w)?.map((x) => x.s)).toEqual(['今天', '我', '喝', '茶'])
    expect(splitIntoWords('我喝茶', w)).toBeUndefined()
    expect(splitIntoWords('今天我喝水', w)).toBeUndefined()
  })
})

describe('Ab wann getippt wird', () => {
  const unit = (level: number, unitNumber: number, n: number) =>
    Array.from({ length: n }, () => ({ level, unitId: `h${level}-u${unitNumber}`, unitNumber }))
  const path = [...unit(1, 1, 8), ...unit(1, 2, 6), ...unit(1, 3, 6), ...unit(2, 1, 5)]

  it('Einheit 1 erst gegen Ende, Einheit 2 nur Wörter, ab Einheit 3 und in HSK 2 auch Sätze', () => {
    const first = Math.ceil(8 * FIRST_UNIT_FROM)
    expect(typingStage(path, 0)).toBe('none')
    expect(typingStage(path, first - 1)).toBe('none')
    expect(typingStage(path, first)).toBe('words')
    expect(typingStage(path, 7)).toBe('words')
    expect(typingStage(path, 8)).toBe('words')
    expect(typingStage(path, 13)).toBe('words')
    expect(typingStage(path, 14)).toBe('sentences')
    expect(typingStage(path, 20)).toBe('sentences')
    expect(typingStage(path, 99)).toBe('sentences')
    expect(typingStage([], 0)).toBe('none')
  })
})

describe('Übungsart', () => {
  const audio: Exercise = { kind: 'type', key: '茶|cha2', prompt: 'audio', seed: 5 }
  const de: Exercise = { kind: 'type', key: '茶|cha2', prompt: 'de', seed: 5 }

  it('eigene Formen in der Lernkartei, nach dem Gehörten eine Hörübung', () => {
    expect(formOf(de)).toBe('type-de')
    expect(formOf(audio)).toBe('type-audio')
    expect(itemsOf(de)).toEqual(['w:茶|cha2'])
    expect(isListening(audio)).toBe(true)
    expect(isListening(de)).toBe(false)
  })

  it('nach einem Fehler mischt ein neuer Startwert die Leiste neu', () => {
    expect(remixed(de, makeRng(1))).toEqual({ ...de, seed: 6 })
  })
})

describe('Welche Wörter', () => {
  it('HSK-Wort, kein Name, tippbar, schon sicher', () => {
    const w = { s: '茶', n: 'cha2' }
    expect(typeable(w, true, false, TYPE_MIN_BOX)).toBe(true)
    expect(typeable(w, true, false, TYPE_MIN_BOX - 1)).toBe(false)
    expect(typeable(w, true, false, undefined)).toBe(false)
    expect(typeable(w, false, false, 5)).toBe(false)
    expect(typeable(w, true, true, 5)).toBe(false)
    expect(typeable({ s: '嗯', n: 'ng4' }, true, false, 5)).toBe(false)
    expect(typeable(undefined, true, false, 5)).toBe(false)
  })
})

describe('nach der Bedeutung', () => {
  const W = (s: string, n: string, m: string): Word => ({ s, n, m })
  const zhidao = W('知道', 'zhi1 dao4', 'wissen; kennen; Bescheid wissen')
  const renshi = W('认识', 'ren4 shi5', 'kennen; kennenlernen')
  const liaojie = W('了解', 'liao3 jie3', 'verstehen; Bescheid wissen')
  const zhidao2 = W('直到', 'zhi2 dao4', 'bis')
  const words = [zhidao, renshi, liaojie, zhidao2]

  it('gelernte Wörter mit derselben Bedeutung zählen auch, ungelernte kommen nicht in die Leiste', () => {
    const rules = meaningRules(zhidao, words, (w) => w !== liaojie)
    expect(rules.alternatives).toEqual(['认识'])
    expect(rules.exclude('了解')).toBe(true)
    expect(rules.exclude('认识')).toBe(false)
    expect(rules.exclude('直到')).toBe(false)
    expect(rules.exclude('知道')).toBe(false)
  })

  it('Wörter, deren Unterschied der Kurs lehrt (apart), zählen nicht als Alternative', () => {
    const duibuqi = W('对不起', 'dui4 bu5 qi3', 'Es tut mir leid!; Entschuldigung!')
    const buhaoyisi = W('不好意思', 'bu4 hao3 yi4 si5', 'Entschuldigung! (kleines Sorry); verlegen sein')
    expect(meaningRules(buhaoyisi, [duibuqi, buhaoyisi], () => true).alternatives).toEqual(['对不起'])
    const apart = (a: Word, b: Word) => [a.s, b.s].sort().join() === ['不好意思', '对不起'].sort().join()
    expect(meaningRules(buhaoyisi, [duibuqi, buhaoyisi], () => true, apart).alternatives).toEqual([])
  })

  it('Leiste aus den HSK-Listen, je Kurs einmal gebaut', () => {
    const map = new Map(words.map((w) => [`${w.s}|${w.n}`, w]))
    const levels = new Map([...map.keys()].map((k, i) => [k, i + 1]))
    const index = typingIndex(map, levels)
    expect(typingIndex(map, levels)).toBe(index)
    const rules = meaningRules(zhidao, words, (w) => w !== liaojie)
    const bar = imeCandidates('zhidao', index, { target: imeTarget([zhidao]), exclude: rules.exclude }).map((c) => c.text)
    expect(bar).toEqual(expect.arrayContaining(['知道', '直到']))
    expect(imeCandidates('liaojie', index, { target: imeTarget([zhidao]), exclude: rules.exclude }).map((c) => c.text)).not.toContain('了解')
  })
})
