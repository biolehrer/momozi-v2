import { describe, expect, it } from 'vitest'
import type { MemoryItem } from '../memory'
import {
  hearOptionPinyin,
  AUTO_AFTER_LESSONS,
  autoStatus,
  autoStatusShort,
  missedWords,
  pinyinModeOf,
  pinyinShow,
  reviewedOnce,
  secureWordCount,
  showsPinyin,
  type StrictContext,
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

describe('Automatisch ab HSK 3 (strenger)', () => {
  const entry = (key: string, seen: number, run: number, box = run): MemoryItem => ({ id: `w:${key}`, box, due: 0, seen, wrong: 0, last: 0, run })
  const levels: Record<string, number> = {
    '你好|ni3 hao3': 1,
    '再见|zai4 jian4': 1,
    '方便|fang1 bian4': 3,
    '电梯|dian4 ti1': 3,
    '办法|ban4 fa3': 3,
    '银行|yin2 hang2': 3,
    '看|kan4': 1,
  }
  const mem = new Map(
    [
      entry('电梯|dian4 ti1', 1, 1), // gerade neu gelernt, noch keine weitere Runde
      entry('办法|ban4 fa3', 2, 1), // einmal richtig wiederholt
      entry('银行|yin2 hang2', 3, 1, 2), // neue Lesung, einmal wiederholt, aber noch nicht sicher
      entry('方便|fang1 bian4', 4, 2, 3), // neue Lesung, sicher
    ].map((i) => [i.id, i]),
  )
  const strict: StrictContext = {
    base: (k) => (k === '看看|kan4 kan5' ? '看|kan4' : k),
    wordLevel: (k) => levels[k],
    names: new Set(['林娜|lin2 na4', '青岛|qing1 dao3']),
    introduced: (k) => k === '林娜|lin2 na4',
    newReading: (k) => k === '银行|yin2 hang2' || k === '方便|fang1 bian4',
  }
  const p = pinyinShow(state({ item: (id) => mem.get(id), strict, lessonsDone: 0 }))

  it('kein Pinyin über Wörtern aus HSK 1 und 2, auch unsicheren und in Formen wie 看看', () => {
    expect(showsPinyin(p, '你好|ni3 hao3')).toBe(false)
    expect(showsPinyin(p, '再见|zai4 jian4')).toBe(false)
    expect(showsPinyin(p, '看看|kan4 kan5')).toBe(false)
  })

  it('neue Wörter zeigen es, bis sie einmal in einer späteren Runde richtig waren', () => {
    expect(showsPinyin(p, '电梯|dian4 ti1')).toBe(true)
    expect(showsPinyin(p, '办法|ban4 fa3')).toBe(false)
    expect(showsPinyin(p, '还没见过|x')).toBe(true)
  })

  it('neue Lesungen behalten es, bis sie sicher sind', () => {
    expect(showsPinyin(p, '银行|yin2 hang2')).toBe(true)
    expect(showsPinyin(p, '方便|fang1 bian4')).toBe(false)
  })

  it('Namen: bekannte ohne, neue bis zu ihrer geschafften Lektion', () => {
    expect(showsPinyin(p, '林娜|lin2 na4')).toBe(false)
    expect(showsPinyin(p, '青岛|qing1 dao3')).toBe(true)
  })

  it('ein Fehler in der Runde bringt es zurück, auch über alten Wörtern', () => {
    const q = pinyinShow(state({ item: (id) => mem.get(id), strict, missed: new Set(['你好|ni3 hao3']) }))
    expect(showsPinyin(q, '你好|ni3 hao3')).toBe(true)
  })

  it('Immer und Aus bleiben, wie sie sind', () => {
    expect(pinyinShow(state({ mode: 'immer', strict }))).toBe(true)
    expect(pinyinShow(state({ mode: 'aus', strict }))).toBe(false)
  })

  it('reviewedOnce: erst nach der Runde, in der das Wort neu war, und zuletzt richtig', () => {
    expect(reviewedOnce(undefined)).toBe(false)
    expect(reviewedOnce(entry('a', 1, 1))).toBe(false)
    expect(reviewedOnce(entry('a', 2, 0))).toBe(false)
    expect(reviewedOnce(entry('a', 2, 1))).toBe(true)
    // beim Vorspringen übersprungen: Fach 3, aber noch nie geübt
    expect(reviewedOnce({ ...entry('a', 0, 0, 3) })).toBe(false)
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
    // nach einem Sprung zu HSK 3 gilt gleich die strengere Regel, auch ohne geschaffte Lektion
    expect(autoStatus(0, 0, true)).toContain('Ab HSK 3')
    expect(autoStatus(0, 0, true)).not.toContain('überall')
  })

  it('knapp fürs Zahnrad-Fenster', () => {
    expect(autoStatusShort(1, 0)).toBe(`Überall Pinyin, bis ${AUTO_AFTER_LESSONS} Lektionen geschafft sind`)
    expect(autoStatusShort(AUTO_AFTER_LESSONS, 0)).toBe('Noch kein Wort sicher')
    expect(autoStatusShort(AUTO_AFTER_LESSONS, 1)).toBe('1 Wort ohne Pinyin')
    expect(autoStatusShort(AUTO_AFTER_LESSONS, 14)).toBe('14 Wörter ohne Pinyin')
    expect(autoStatusShort(1, 0, true)).toContain('Ab HSK 3')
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

describe('Antworten bei „Was hörst du?“', () => {
  const neu = () => true
  it('ab HSK 4 nur Zeichen, außer bei „Immer“', () => {
    expect(hearOptionPinyin(neu, '傍晚|bang4 wan3', 4)).toBe(false)
    expect(hearOptionPinyin(neu, '年初|nian2 chu1', 5)).toBe(false)
    expect(hearOptionPinyin(true, '年初|nian2 chu1', 5)).toBe(true)
  })
  it('darunter wie beim gefragten Wort', () => {
    expect(hearOptionPinyin(neu, '电脑|dian4 nao3', 1)).toBe(true)
    expect(hearOptionPinyin(() => false, '电脑|dian4 nao3', 1)).toBe(false)
    expect(hearOptionPinyin(neu, '王|wang2', undefined)).toBe(true)
  })
})
