import { describe, expect, it } from 'vitest'
import {
  holdAt,
  DEFAULT_TEXT_SIZE,
  LARGEST_TEXT_SIZE,
  PREVIEW_SENTENCE,
  TEXT_SIZES,
  isLargeText,
  previewSentence,
  rootFontSize,
  textScale,
  textSizeAt,
  textSizeIndex,
  textSizeLabel,
  textSizeOf,
} from './text-size'

describe('Schriftgröße', () => {
  it('hat fünf aufsteigende Stufen mit dem bisherigen Standard 17 an zweiter Stelle', () => {
    expect(TEXT_SIZES).toEqual([15, 17, 19, 21, 23])
    expect(DEFAULT_TEXT_SIZE).toBe(17)
    expect(textSizeIndex(DEFAULT_TEXT_SIZE)).toBe(1)
    expect(LARGEST_TEXT_SIZE).toBe(23)
  })

  it('macht aus dem gespeicherten Wert eine Stufe', () => {
    for (const size of TEXT_SIZES) expect(textSizeOf(size)).toBe(size)
    // fehlt oder kaputt: Standard
    expect(textSizeOf(undefined)).toBe(17)
    expect(textSizeOf(null)).toBe(17)
    expect(textSizeOf('19')).toBe(17)
    expect(textSizeOf(Number.NaN)).toBe(17)
    expect(textSizeOf(Number.POSITIVE_INFINITY)).toBe(17)
    // dazwischen oder außerhalb: nächste Stufe, bei Gleichstand die kleinere
    expect(textSizeOf(19.6)).toBe(19)
    expect(textSizeOf(20.4)).toBe(21)
    expect(textSizeOf(18)).toBe(17)
    expect(textSizeOf(10)).toBe(15)
    expect(textSizeOf(40)).toBe(23)
  })

  it('findet Stufen über die Stelle auf dem Regler', () => {
    TEXT_SIZES.forEach((size, i) => {
      expect(textSizeIndex(size)).toBe(i)
      expect(textSizeAt(i)).toBe(size)
    })
    expect(textSizeAt(-1)).toBe(15)
    expect(textSizeAt(9)).toBe(23)
    expect(textSizeAt(2.4)).toBe(19)
    expect(textSizeAt(Number.NaN)).toBe(17)
  })

  it('kennzeichnet die Stufen über dem Standard', () => {
    expect(TEXT_SIZES.filter(isLargeText)).toEqual([19, 21, 23])
  })

  it('benennt jede Stufe', () => {
    expect(TEXT_SIZES.map(textSizeLabel)).toEqual(['Klein', 'Standard', 'Groß', 'Größer', 'Sehr groß'])
  })

  it('rechnet die Stufe in die Schrift des Wurzelelements um', () => {
    expect(textScale(17)).toBe(1)
    expect(textScale(23)).toBeCloseTo(1.353, 3)
    // Standard: nichts setzen, die Schrift des Browsers gilt
    expect(rootFontSize(17)).toBe('')
    expect(rootFontSize(15)).toBe('88.24%')
    expect(rootFontSize(19)).toBe('111.76%')
    expect(rootFontSize(21)).toBe('123.53%')
    expect(rootFontSize(23)).toBe('135.29%')
  })

  it('wählt den Satz der Vorschau', () => {
    const fixed = { zh: '我学习汉语。' }
    const long = { zh: '我在大学学习汉语。' }
    const short = { zh: '你好！' }
    const fits = { zh: '他是中国人。' }
    expect(previewSentence(new Map([['x', long], [PREVIEW_SENTENCE, fixed]]))).toBe(fixed)
    // ohne ihn: der erste mit 4 bis 6 Zeichen
    expect(previewSentence(new Map([['a', long], ['b', short], ['c', fits]]))).toBe(fits)
    expect(previewSentence(new Map([['a', long], ['b', short]]))).toBeUndefined()
  })
})

describe('Übergänge zwischen den Stufen', () => {
  it('wächst stufenlos zwischen den Stufen, außerhalb gilt der Rand', async () => {
    const { textSizeBetween } = await import('./text-size')
    expect(textSizeBetween(0)).toBe(15)
    expect(textSizeBetween(1)).toBe(17)
    expect(textSizeBetween(1.5)).toBe(18)
    expect(textSizeBetween(4)).toBe(23)
    expect(textSizeBetween(-2)).toBe(15)
    expect(textSizeBetween(7)).toBe(23)
    expect(textSizeBetween(Number.NaN)).toBe(17)
    expect(rootFontSize(18)).toBe('105.88%')
  })
})

describe('holdAt', () => {
  it('scrollt um die Wanderung des Reglers und verschiebt die Seite bis dahin gegenläufig', () => {
    expect(holdAt(1000, 120, 5000)).toEqual({ scroll: 1120, shift: -120 })
    expect(holdAt(1000, -80, 5000)).toEqual({ scroll: 920, shift: 80 })
  })
  it('bleibt in den Grenzen des Scrollens; dort wandert der Regler mit', () => {
    expect(holdAt(50, -200, 5000)).toEqual({ scroll: 0, shift: 50 })
    expect(holdAt(900, 300, 1000)).toEqual({ scroll: 1000, shift: -100 })
    expect(holdAt(0, 40, -20)).toEqual({ scroll: 0, shift: 0 })
  })
  it('verschiebt um ganze Pixel', () => {
    expect(holdAt(100, 10.4, 5000).shift).toBe(-10)
    expect(holdAt(100, 0.2, 5000).shift).toBe(0)
    expect(Object.is(holdAt(100, 0.2, 5000).shift, -0)).toBe(false)
  })
})
