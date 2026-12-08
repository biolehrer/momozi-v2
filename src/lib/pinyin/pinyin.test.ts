import { describe, expect, it } from 'vitest'
import {
  alsoPinyin,
  displayPinyin,
  inputToNumeric,
  joinSyllables,
  markedSyllables,
  normalizeNumeric,
  numSyllableToMarked,
  searchKey,
  tonesOf,
  toneSearchKey,
} from './pinyin'

describe('numSyllableToMarked: Tonzeichen an der richtigen Stelle', () => {
  it.each([
    ['ma1', 'mā'],
    ['ma2', 'má'],
    ['ma3', 'mǎ'],
    ['ma4', 'mà'],
    ['ma5', 'ma'],
    ['ma0', 'ma'],
    ['hao3', 'hǎo'], // a vor o
    ['xie4', 'xiè'], // e
    ['dou1', 'dōu'], // ou: auf o
    ['liu2', 'liú'], // iu: auf den letzten Vokal
    ['gui4', 'guì'], // ui: auf den letzten Vokal
    ['zhuo2', 'zhuó'],
    ['er4', 'èr'],
    ['nv3', 'nǚ'],
    ['lu:4', 'lǜ'],
    ['lve4', 'lüè'],
    ['ng4', 'ǹg'], // silbischer Nasal
    ['m2', 'ḿ'],
    ['Zhong1', 'Zhōng'], // Großschreibung bleibt
  ])('%s -> %s', (num, marked) => {
    expect(numSyllableToMarked(num)).toBe(marked)
  })
})

describe('Anzeige', () => {
  it('displayPinyin schreibt ein Wort zusammen und hängt Erhua an', () => {
    expect(displayPinyin('ni3 hao3')).toBe('nǐhǎo')
    expect(displayPinyin('lao3 shi1')).toBe('lǎoshī')
    expect(displayPinyin('yi1 dian3 r5')).toBe('yīdiǎnr')
    expect(displayPinyin('De2 guo2')).toBe('Déguó')
    expect(displayPinyin('hao3')).toBe('hǎo')
  })
  it('joinSyllables trennt a, o, e mitten im Wort mit Apostroph', () => {
    expect(displayPinyin('nv3 er2')).toBe('nǚ’ér')
    expect(displayPinyin('fang1 an4')).toBe('fāng’àn')
    expect(displayPinyin('ou3 er3')).toBe('ǒu’ěr')
    expect(displayPinyin('Xi1 an1')).toBe('Xī’ān')
    expect(joinSyllables(['tiān', 'ān', 'mén'])).toBe('tiān’ānmén')
    // am Wortanfang kein Apostroph, auch nicht vor dem Erhua-r
    expect(displayPinyin('an1 quan2')).toBe('ānquán')
    expect(displayPinyin('zhe4 r5')).toBe('zhèr')
  })
  it('markedSyllables: eine Silbe je Zeichen, Erhua als r', () => {
    expect(markedSyllables('yi1 dian3 r5')).toEqual(['yī', 'diǎn', 'r'])
  })
  it('tonesOf: neutraler Ton 5, Erhua ohne Ton', () => {
    expect(tonesOf('ba4 ba5')).toEqual([4, 5])
    expect(tonesOf('ma0')).toEqual([5])
    expect(tonesOf('yi1 dian3 r5')).toEqual([1, 3, null])
  })
  it('alsoPinyin nennt weitere Lesungen', () => {
    expect(alsoPinyin(['tai4 yang5'])).toBe('auch tàiyang')
    expect(alsoPinyin(undefined)).toBe('')
    expect(alsoPinyin([])).toBe('')
  })
})

describe('Schlüssel und Suche', () => {
  it('normalizeNumeric vereinheitlicht ü, Großschreibung und neutralen Ton', () => {
    expect(normalizeNumeric('Lu:4 se4')).toBe('lv4 se4')
    expect(normalizeNumeric('lü4')).toBe('lv4')
    expect(normalizeNumeric('ma0')).toBe('ma5')
    expect(normalizeNumeric('ma')).toBe('ma5')
    expect(normalizeNumeric('  ni3   hao3 ')).toBe('ni3 hao3')
  })
  it('searchKey ohne Töne und Leerzeichen', () => {
    expect(searchKey('Nǐ hǎo')).toBe('nihao')
    expect(searchKey('lǜ')).toBe('lv')
    expect(searchKey('ni3 hao3')).toBe('nihao')
  })
  it('toneSearchKey mit Tönen', () => {
    expect(toneSearchKey('ni3 hao3')).toBe('ni3hao3')
  })
})

describe('inputToNumeric: Eingaben der Lernenden', () => {
  it('Tonzeichen', () => {
    expect(inputToNumeric('nǐ hǎo')).toEqual({ numeric: 'ni3 hao3', hasTones: true })
  })
  it('Zahlen', () => {
    expect(inputToNumeric('ni3 hao3')).toEqual({ numeric: 'ni3 hao3', hasTones: true })
  })
  it('ohne Töne', () => {
    expect(inputToNumeric('ni hao')).toEqual({ numeric: 'ni5 hao5', hasTones: false })
  })
  it('ü und Apostroph', () => {
    expect(inputToNumeric('lǜ')).toEqual({ numeric: 'lv4', hasTones: true })
    expect(inputToNumeric("xī'ān")).toEqual({ numeric: 'xi1 an1', hasTones: true })
  })
  it('zerlegte Unicode-Zeichen (NFD) werden wie fertige behandelt', () => {
    expect(inputToNumeric('hǎo')).toEqual({ numeric: 'hao3', hasTones: true })
  })
})
