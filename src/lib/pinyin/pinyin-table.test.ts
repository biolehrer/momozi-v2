import { describe, expect, it } from 'vitest'
import {
  cellOf,
  isTableKey,
  markSyllable,
  plainSyllableKey,
  splitSyllableKey,
  type SyllableQuality,
  syllableAt,
  TABLE_FINALS,
  TABLE_INITIALS,
  TABLE_SYLLABLES,
} from './pinyin-table.ts'
import { SYLLABLES } from './syllables.ts'

describe('Silbentabelle', () => {
  it('enthält alle gängigen Silben, aber keine Ausrufe ohne Vokal', () => {
    expect(TABLE_SYLLABLES).toHaveLength(410)
    for (const s of ['ma', 'zhi', 'nv', 'lve', 'jiong', 'weng', 'er', 'shei', 'yue']) expect(TABLE_SYLLABLES).toContain(s)
    for (const s of ['m', 'n', 'ng', 'hm', 'hng', 'lo', 'yo', 'cei']) expect(TABLE_SYLLABLES).not.toContain(s)
    for (const s of TABLE_SYLLABLES) expect(SYLLABLES.has(s)).toBe(true)
  })

  it('setzt jede Silbe in genau eine Zelle und jede Zelle hat höchstens eine Silbe', () => {
    const finals = new Set(TABLE_FINALS.map((f) => f.id))
    const cells = new Set<string>()
    for (const s of TABLE_SYLLABLES) {
      const c = cellOf(s)
      expect((TABLE_INITIALS as readonly string[]).includes(c.initial), s).toBe(true)
      expect(finals.has(c.final), s).toBe(true)
      const key = `${c.initial}|${c.final}`
      expect(cells.has(key), s).toBe(false)
      cells.add(key)
      expect(syllableAt(c.initial, c.final)).toBe(s)
    }
  })

  it('schreibt Silben ohne Anlaut mit y und w und ü nach j, q, x ohne Punkte', () => {
    expect(syllableAt('', 'i')).toBe('yi')
    expect(syllableAt('', 'iou')).toBe('you')
    expect(syllableAt('', 'uei')).toBe('wei')
    expect(syllableAt('', 'v')).toBe('yu')
    expect(syllableAt('j', 'v')).toBe('ju')
    expect(syllableAt('q', 'van')).toBe('quan')
    expect(syllableAt('n', 'v')).toBe('nv')
    expect(syllableAt('l', 've')).toBe('lve')
    expect(syllableAt('g', 'uei')).toBe('gui')
    expect(syllableAt('d', 'uen')).toBe('dun')
  })

  it('trennt das i nach z, c, s, zh, ch, sh, r vom i nach anderen Anlauten', () => {
    expect(syllableAt('zh', '-i')).toBe('zhi')
    expect(syllableAt('s', '-i')).toBe('si')
    expect(syllableAt('zh', 'i')).toBeUndefined()
    expect(syllableAt('j', 'i')).toBe('ji')
    expect(syllableAt('j', '-i')).toBeUndefined()
  })

  it('lässt Verbindungen leer, die es nicht gibt', () => {
    expect(syllableAt('j', 'a')).toBeUndefined()
    expect(syllableAt('b', 'ong')).toBeUndefined()
    expect(syllableAt('f', 'i')).toBeUndefined()
    expect(syllableAt('', 'ong')).toBeUndefined()
  })

  it('zerlegt und zeigt Silben mit Ton', () => {
    expect(splitSyllableKey('lv3')).toEqual({ syllable: 'lv', tone: 3 })
    expect(splitSyllableKey('ma')).toBeNull()
    expect(markSyllable('lv', 3)).toBe('lǚ')
    expect(markSyllable('jv', 3)).toBe('jǚ')
    expect(markSyllable('gui', 4)).toBe('guì')
    expect(isTableKey('ju3')).toBe(true)
    expect(isTableKey('jv3')).toBe(false)
    expect(isTableKey('ma5')).toBe(false)
    expect(isTableKey('hng2')).toBe(false)
  })

  it('wählt je Silbe eine Aufnahme: den 1. Ton, bei unsicherer Silbe einen sicheren anderen Ton', () => {
    const q = (m: Record<string, SyllableQuality>) => (k: string) => m[k]
    expect(plainSyllableKey('ma', q({ ma1: 'silbe', ma3: 'wort' }))).toBe('ma1')
    expect(plainSyllableKey('ma', q({ ma1: 'tonmass', ma2: 'silbe', ma3: 'wort', ma4: 'ton' }))).toBe('ma4')
    expect(plainSyllableKey('ma', q({ ma1: 'tonmass', ma2: 'silbe', ma3: 'wort' }))).toBe('ma3')
    expect(plainSyllableKey('ma', q({ ma2: 'silbe' }))).toBe('ma2')
    expect(plainSyllableKey('ei', q({ ei1: 'tonmass', ei4: 'tonmass' }))).toBe('ei1')
    expect(plainSyllableKey('er', q({ er2: 'tonmass' }))).toBe('er2')
    expect(plainSyllableKey('nv', q({}))).toBeUndefined()
  })
})
