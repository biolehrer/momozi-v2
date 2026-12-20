import { describe, expect, it } from 'vitest'
import { checkParenPinyin, splitMarked } from './paren-pinyin-rules.ts'
import type { Readings } from './rules.ts'

const readings: Readings = new Map(
  Object.entries({
    高: ['gao1'], 西: ['xi1'], 考: ['kao3'], 哪: ['na3'], 有: ['you3'], 平: ['ping2'], 安: ['an1'], 一: ['yi1'], 起: ['qi3'],
    千: ['qian1'], 万: ['wan4'], 丽: ['li4'], 娜: ['na4'], 点: ['dian3'], 儿: ['er2'], 过: ['guo4', 'guo5'],
  }).map(([k, v]) => [k, new Set(v)]),
)
const ctx = (apart: string[] = []) => ({ readings, exceptions: new Set<string>(), words: new Set(['高考', '平安', '一起', '千万', '一点儿']), apart: new Set(apart) })

describe('splitMarked', () => {
  it('zerlegt zusammengeschriebenes Pinyin, Apostroph und Bindestrich trennen', () => {
    expect(splitMarked('gāokǎo')).toEqual(['gāo', 'kǎo'])
    expect(splitMarked('Lìnà')).toEqual(['Lì', 'nà'])
    expect(splitMarked('píng’ān')).toEqual(['píng', 'ān'])
    expect(splitMarked('dì-wǔ')).toEqual(['dì', 'wǔ'])
    expect(splitMarked('yìdiǎnr')).toEqual(['yì', 'diǎn', 'r'])
    expect(splitMarked('weit')).toBeUndefined()
  })
})

describe('checkParenPinyin', () => {
  it('lässt richtiges Pinyin und Klammern ohne Pinyin durch', () => {
    expect(checkParenPinyin('t', 'Die Prüfung 高考 (gāokǎo) und 哪有 (nǎ yǒu).', ctx())).toEqual([])
    expect(checkParenPinyin('t', '一起 (yìqǐ), 一点儿 (yìdiǎnr)', ctx())).toEqual([])
    expect(checkParenPinyin('t', '点 (Uhr), 有 (danke)', ctx())).toEqual([])
  })
  it('liest eine Silbe ohne Tonzeichen hinter einem Zeichen als leichten Ton und prüft sie', () => {
    expect(checkParenPinyin('t', 'Verb + 过 (guo)', ctx())).toEqual([])
    expect(checkParenPinyin('t', 'Verb + 高 (ba)', ctx())[0]).toContain('„高 (ba)“')
    // hinter mehreren Zeichen ist es kein Pinyin für die App (readingOf), also auch hier nicht
    expect(checkParenPinyin('t', '高考 (ba)', ctx())).toEqual([])
  })
  it('verlangt Wörter zusammen und den Apostroph', () => {
    expect(checkParenPinyin('t', '高考 (gāo kǎo)', ctx())).toEqual(['t: „高考 (gāo kǎo)“: 高考 ist ein Wort, sein Pinyin steht zusammen (gāokǎo)'])
    // píngān wäre pín-gān, das findet schon der Lesungsabgleich
    expect(checkParenPinyin('t', '西安 (Xīān)', ctx())).toEqual(['t: „西安 (Xīān)“: vor „ān“ fehlt der Apostroph (Xī’ān)'])
  })
  it('meldet gesprochene Tonänderung des 3. Tons, erlaubt sie bei 一', () => {
    expect(checkParenPinyin('t', '哪有 (ná yǒu)', ctx())[0]).toContain('„哪“ mit Ton 2')
    expect(checkParenPinyin('t', '一起 (yìqǐ)', ctx())).toEqual([])
  })
  it('lässt getrennte Silben mit Grund durch', () => {
    expect(checkParenPinyin('t', '一千万 (yìqiān wàn)', ctx())).toHaveLength(1)
    expect(checkParenPinyin('t', '一千万 (yìqiān wàn)', ctx(['千万|qiān wàn']))).toEqual([])
  })
})
