import { describe, expect, it } from 'vitest'
import {
  alsoPinyin,
  displayPinyin,
  inputToNumeric,
  isToneVariant,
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
  it('displayPinyin hängt Erhua an', () => {
    expect(displayPinyin('ni3 hao3')).toBe('nǐ hǎo')
    expect(displayPinyin('yi1 dian3 r5')).toBe('yī diǎnr')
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
    expect(alsoPinyin(['tai4 yang5'])).toBe('auch tài yang')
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

describe('isToneVariant', () => {
  it('neutraler Ton und 一/不 bei mehrsilbigen Wörtern', () => {
    expect(isToneVariant('那边', 'na4 bian1', 'na4 bian5')).toBe(true)
    expect(isToneVariant('一起', 'yi4 qi3', 'yi1 qi3')).toBe(true)
    expect(isToneVariant('不要', 'bu2 yao4', 'bu4 yao4')).toBe(true)
  })
  it('nicht bei einsilbigen Wörtern oder anderen Silben', () => {
    expect(isToneVariant('子', 'zi3', 'zi5')).toBe(false)
    expect(isToneVariant('上课', 'shang4 ke4', 'shang3 ke4')).toBe(false)
    expect(isToneVariant('你好', 'ni3 hao3', 'ni3 hao3 ma5')).toBe(false)
  })
})
