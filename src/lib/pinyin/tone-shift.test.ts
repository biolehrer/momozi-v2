import { describe, expect, it } from 'vitest'
import { baseSyllable, marked, otherReadings, shiftKind, shiftReason, shifted, spokenNumeric, thirdToneSandhi, wordSyllables } from './tone-shift'

describe('baseSyllable: Grundform wie im Wörterbuch', () => {
  it('不 und 一 im Grundton', () => {
    expect(baseSyllable('不', 'bu2')).toBe('bu4')
    expect(baseSyllable('一', 'yi4')).toBe('yi1')
    expect(baseSyllable('一', 'yi2')).toBe('yi1')
  })
  it('leichtes 不 gehört zum Wort (对不起)', () => {
    expect(baseSyllable('不', 'bu5')).toBe('bu5')
  })
  it('andere Zeichen bleiben', () => {
    expect(baseSyllable('姨', 'yi2')).toBe('yi2')
    expect(baseSyllable('你', 'ni3')).toBe('ni3')
  })
})

describe('thirdToneSandhi', () => {
  it('zwei 3. Töne: der erste wie ein 2.', () => {
    expect(thirdToneSandhi(['ni3', 'hao3'])).toEqual(['ni2', 'hao3'])
  })
  it('Kette: alle außer dem letzten', () => {
    expect(thirdToneSandhi(['wo3', 'hen3', 'hao3'])).toEqual(['wo2', 'hen2', 'hao3'])
  })
  it('leichter Ton dazwischen: keine Änderung (你们好)', () => {
    expect(thirdToneSandhi(['ni3', 'men5', 'hao3'])).toEqual(['ni3', 'men5', 'hao3'])
  })
  it('Erhua zählt nicht als Silbe, leere Stellen (Satzzeichen) trennen', () => {
    expect(thirdToneSandhi(['you3', 'dian3', 'r5'])).toEqual(['you2', 'dian3', 'r5'])
    expect(thirdToneSandhi(['hao3', '', 'wo3'])).toEqual(['hao3', '', 'wo3'])
  })
})

describe('shifted und wordSyllables', () => {
  it('你好: ní, Grundform nǐ', () => {
    expect(wordSyllables('你好', 'ni3 hao3')).toEqual([{ syl: 'ni2', base: 'ni3' }, { syl: 'hao3' }])
    expect(spokenNumeric('你好', 'ni3 hao3')).toBe('ni2 hao3')
  })
  it('不客气 aus der Wortliste (bu2): bú, Grundform bù', () => {
    expect(wordSyllables('不客气', 'bu2 ke4 qi5')).toEqual([{ syl: 'bu2', base: 'bu4' }, { syl: 'ke4' }, { syl: 'qi5' }])
  })
  it('早上: leichter Ton des Wortes ist keine Änderung', () => {
    expect(wordSyllables('早上', 'zao3 shang5')).toEqual([{ syl: 'zao3' }, { syl: 'shang5' }])
  })
  it('一点儿: yì, Erhua ohne Grundform', () => {
    expect(wordSyllables('一点儿', 'yi4 dian3 r5')).toEqual([{ syl: 'yi4', base: 'yi1' }, { syl: 'dian3' }, { syl: 'r5' }])
  })
  it('Schreibweise aus der Grundform (Namen)', () => {
    expect(shifted('马', 'Ma3', 'ma2')).toEqual({ syl: 'Ma2', base: 'Ma3' })
  })
  it('ohne Zeichen (Silbenzahl passt nicht): nur der 3.-Ton-Sandhi', () => {
    expect(wordSyllables('x', 'ni3 hao3')[0]).toEqual({ syl: 'ni2', base: 'ni3' })
  })
})

describe('shiftKind und shiftReason', () => {
  it('Arten', () => {
    expect(shiftKind('你', 'ni3', 'ni2')).toBe('third')
    expect(shiftKind('不', 'bu4', 'bu2')).toBe('bu')
    expect(shiftKind('一', 'yi1', 'yi4')).toBe('yi')
    expect(shiftKind('个', 'ge4', 'ge5')).toBe('light')
  })
  it('Gründe', () => {
    expect(shiftReason('你', 'ni3', 'ni2')).toMatch(/3\. Ton/)
    expect(shiftReason('一', 'yi1', 'yi2')).toMatch(/4\. Ton \(auch vor 个\) wird 一 zum 2/)
    expect(shiftReason('一', 'yi1', 'yi4')).toMatch(/zum 4\. Ton/)
  })
})

describe('otherReadings', () => {
  it('ohne die Grundform von 不/一, andere Lesungen bleiben', () => {
    expect(otherReadings({ s: '不客气', n: 'bu2 ke4 qi5', a: ['bu4 ke4 qi5'] })).toEqual([])
    expect(otherReadings({ s: '太阳', n: 'tai4 yang5', a: ['tai4 yang2'] })).toEqual(['tai4 yang2'])
  })
})

describe('marked', () => {
  it('orange nur bei Tonregeln: 3.-Ton-Sandhi, 不, 一', () => {
    expect(marked({ syl: 'ni2', base: 'ni3' })).toBe(true)
    expect(marked({ syl: 'bu2', base: 'bu4' })).toBe(true)
    expect(marked({ syl: 'yi4', base: 'yi1' })).toBe(true)
  })
  it('leicht gesprochen (个 in 一个, 友 in 小朋友) ist keine Tonregel und bleibt ohne Farbe', () => {
    expect(marked(shifted('个', 'ge4', 'ge5'))).toBe(false)
    expect(marked(shifted('友', 'you3', 'you5'))).toBe(false)
    expect(shifted('个', 'ge4', 'ge5').base).toBe('ge4')
  })
  it('ohne Änderung nichts', () => {
    expect(marked({ syl: 'hao3' })).toBe(false)
  })
})
