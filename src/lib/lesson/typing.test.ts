import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import type { Word } from '../types'
import { formOf, isListening, itemsOf, remixed, shownExercise, type Exercise } from './exercises'
import { imeCandidates, imeTarget } from './ime'
import { addTyping, meaningRules, TYPE_MIN_BOX, TYPE_PER_ROUND, typeable, typingIndex } from './typing'

const q = (key: string, mode: 'zh-de' | 'de-zh' | 'audio-zh' = 'zh-de'): Exercise => ({ kind: 'word-choice', key, mode, options: [key] })
const build: Exercise = { kind: 'build', id: 's1', prompt: 'de', tiles: [] }

describe('Tippen in eine Runde streuen', () => {
  const plan: Exercise[] = [q('好|hao3'), q('你好|ni3 hao3', 'audio-zh'), build, build, q('茶|cha2', 'de-zh'), build, q('老师|lao3 shi1'), build, build, build]

  it('höchstens zwei, je eine Wortabfrage ersetzt, in beiden Hälften; die Runde bleibt gleich lang', () => {
    for (let seed = 1; seed < 30; seed++) {
      const out = addTyping(plan, () => true, makeRng(seed))
      expect(out).toHaveLength(plan.length)
      const at = out.flatMap((e, i) => (e.kind === 'type' ? [i] : []))
      expect(at).toHaveLength(TYPE_PER_ROUND)
      expect(at[0]).toBeLessThan(5)
      expect(at[1]).toBeGreaterThanOrEqual(5)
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
