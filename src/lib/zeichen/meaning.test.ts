import { describe, expect, it } from 'vitest'
import { alsoMeanings, maskWord, shortMeaning, WORD_MASK } from './meaning'

describe('shortMeaning', () => {
  it('nimmt Begriffe aus der ersten Gruppe, dann einen aus der nächsten', () => {
    expect(shortMeaning('Jade / Radikal Nr. 96 = Jade')).toBe('Jade')
    expect(shortMeaning('gehen / verlassen')).toBe('gehen; verlassen')
    expect(shortMeaning('gehen; laufen / verlassen')).toBe('gehen; laufen')
    expect(shortMeaning('a; b; c; d / e')).toBe('a; b; c')
  })

  it('bleibt kurz', () => {
    const long = 'eine sehr lange Bedeutung mit vielen Wörtern; noch eine sehr lange Bedeutung'
    expect(shortMeaning(long)).toBe('eine sehr lange Bedeutung mit vielen Wörtern')
  })
})

describe('maskWord', () => {
  it('verdeckt das Wort und seine Zeichen in Beispielen', () => {
    expect(maskWord('Partikel (我的 = mein)', '的')).toBe(`Partikel (我${WORD_MASK} = mein)`)
    expect(maskWord('vorne (前面 und 面前)', '前面')).toBe(`vorne (${WORD_MASK} und ${WORD_MASK}${WORD_MASK})`)
    expect(maskWord('ohne Zeichen', '好')).toBe('ohne Zeichen')
  })
})

describe('alsoMeanings', () => {
  it('nur bei von Hand sortierten weiteren Bedeutungen', () => {
    expect(alsoMeanings({ m: 'lieben', x: 'gern tun / neigen zu / Liebe / x', h: 1 })).toBe('auch: gern tun · neigen zu · Liebe')
    expect(alsoMeanings({ m: 'lieben', x: 'gern tun' })).toBe('')
    expect(alsoMeanings({ m: 'lieben', x: 'lieben', h: 1 })).toBe('')
  })
})
