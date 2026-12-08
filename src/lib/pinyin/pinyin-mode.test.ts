import { describe, expect, it } from 'vitest'
import type { MemoryItem } from '../memory'
import {
  AUTO_AFTER_LESSONS,
  autoStatus,
  autoStatusShort,
  missedWords,
  pinyinModeOf,
  pinyinShow,
  secureWordCount,
  showsPinyin,
  writePromptPinyin,
  type PinyinState,
} from './pinyin-mode'

const item = (key: string, box: number, run = box): MemoryItem => ({ id: `w:${key}`, box, due: 0, seen: box, wrong: 0, last: 0, run })
const items = new Map([item('你好|ni3 hao3', 4), item('老师|lao3 shi1', 2), item('再见|zai4 jian4', 5, 0)].map((i) => [i.id, i]))
const state = (over: Partial<PinyinState> = {}): PinyinState => ({
  mode: 'automatisch',
  lessonsDone: AUTO_AFTER_LESSONS,
  item: (id) => items.get(id),
  ...over,
})

describe('pinyinShow', () => {
  it('Immer und Aus: über allen bzw. keinem Wort', () => {
    expect(pinyinShow(state({ mode: 'immer' }))).toBe(true)
    expect(pinyinShow(state({ mode: 'aus' }))).toBe(false)
  })

  it('Automatisch: kein Pinyin über sicheren Wörtern, über allen anderen schon', () => {
    const p = pinyinShow(state())
    expect(showsPinyin(p, '你好|ni3 hao3')).toBe(false)
    // noch nicht sicher (Fach 2), neu (kein Eintrag), zuletzt falsch (Fach 5, keine richtige Runde seitdem)
    expect(showsPinyin(p, '老师|lao3 shi1')).toBe(true)
    expect(showsPinyin(p, '大家|da4 jia1')).toBe(true)
    expect(showsPinyin(p, '再见|zai4 jian4')).toBe(true)
  })

  it('Automatisch: in den ersten Lektionen überall Pinyin', () => {
    expect(pinyinShow(state({ lessonsDone: AUTO_AFTER_LESSONS - 1 }))).toBe(true)
  })

  it('Automatisch: ein Fehler in der laufenden Runde bringt das Pinyin gleich zurück', () => {
    const p = pinyinShow(state({ missed: new Set(['你好|ni3 hao3']) }))
    expect(showsPinyin(p, '你好|ni3 hao3')).toBe(true)
  })
})

describe('missedWords', () => {
  it('nur Wörter, die beim ersten Versuch falsch waren; Sätze zählen nicht', () => {
    const missed = missedWords({ 'w:你好|ni3 hao3': false, 'w:好|hao3': true, 's:h1-l01-s02': false })
    expect([...missed]).toEqual(['你好|ni3 hao3'])
  })
})

describe('secureWordCount und autoStatus', () => {
  it('zählt sichere Wörter, keine Sätze', () => {
    const all = [...items.values(), { ...item('x', 6), id: 's:h1-l01-s02' }]
    expect(secureWordCount(all)).toBe(1)
  })

  it('sagt, wann es losgeht und wie viele Wörter ohne Pinyin stehen', () => {
    expect(autoStatus(0, 0)).toContain(`${AUTO_AFTER_LESSONS} weiteren Lektionen`)
    expect(autoStatus(AUTO_AFTER_LESSONS - 1, 0)).toContain('einer weiteren Lektion')
    expect(autoStatus(AUTO_AFTER_LESSONS, 0)).toContain('kein Wort sicher')
    expect(autoStatus(AUTO_AFTER_LESSONS, 1)).toBe('Gerade steht 1 Wort ohne Pinyin.')
    expect(autoStatus(AUTO_AFTER_LESSONS + 4, 12)).toBe('Gerade stehen 12 Wörter ohne Pinyin.')
  })

  it('knapp fürs Zahnrad-Fenster', () => {
    expect(autoStatusShort(1, 0)).toBe(`Überall Pinyin, bis ${AUTO_AFTER_LESSONS} Lektionen geschafft sind`)
    expect(autoStatusShort(AUTO_AFTER_LESSONS, 0)).toBe('Noch kein Wort sicher')
    expect(autoStatusShort(AUTO_AFTER_LESSONS, 1)).toBe('1 Wort ohne Pinyin')
    expect(autoStatusShort(AUTO_AFTER_LESSONS, 14)).toBe('14 Wörter ohne Pinyin')
  })
})

describe('pinyinModeOf', () => {
  it('liest die gespeicherte Stufe', () => {
    expect(pinyinModeOf({ pinyin: 'immer' })).toBe('immer')
    expect(pinyinModeOf({ pinyin: 'aus', showPinyin: true })).toBe('aus')
  })

  it('übernimmt die alte Einstellung: an wird Automatisch, aus bleibt aus; ohne Angabe Automatisch', () => {
    expect(pinyinModeOf({ showPinyin: true })).toBe('automatisch')
    expect(pinyinModeOf({ showPinyin: false })).toBe('aus')
    expect(pinyinModeOf(undefined)).toBe('automatisch')
    expect(pinyinModeOf({ pinyin: 'bunt' })).toBe('automatisch')
  })
})

describe('writePromptPinyin', () => {
  const secure = (key: string) => key !== '你好|ni3 hao3'
  it('folgt der Pinyin-Stufe, wenn das Wort eine Aufnahme hat', () => {
    expect(writePromptPinyin(true, '好|hao3', true)).toBe(true)
    expect(writePromptPinyin(false, '好|hao3', true)).toBe(false)
    expect(writePromptPinyin((k) => !secure(k), '你好|ni3 hao3', true)).toBe(true)
    expect(writePromptPinyin((k) => !secure(k), '好|hao3', true)).toBe(false)
  })

  it('zeigt es ohne eigene Aufnahme immer, auch bei „Aus“', () => {
    expect(writePromptPinyin(false, '龙卷风|long2 juan3 feng1', false)).toBe(true)
  })
})
