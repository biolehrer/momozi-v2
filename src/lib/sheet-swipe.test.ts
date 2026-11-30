import { describe, expect, it } from 'vitest'
import { CLOSE_DISTANCE, FLICK_MIN, backdropFade, sheetCloses, sheetOffset } from './sheet-swipe'

describe('sheetOffset', () => {
  it('folgt dem Finger nach unten, nicht nach oben', () => {
    expect(sheetOffset(300, 350)).toBe(50)
    expect(sheetOffset(300, 250)).toBe(0)
  })
})

describe('sheetCloses', () => {
  it('weit gezogen schließt auch langsam', () => {
    expect(sheetCloses(CLOSE_DISTANCE, 2000)).toBe(true)
  })

  it('kurz, aber schnell gewischt schließt', () => {
    expect(sheetCloses(40, 50)).toBe(true)
  })

  it('kurz und langsam gleitet zurück', () => {
    expect(sheetCloses(40, 400)).toBe(false)
  })

  it('ein Antippen mit kleinem Zucken schließt nicht', () => {
    expect(sheetCloses(FLICK_MIN - 1, 5)).toBe(false)
    expect(sheetCloses(0, 0)).toBe(false)
  })
})

describe('backdropFade', () => {
  it('wird mit dem Weg heller und bleibt zwischen 0 und 1', () => {
    expect(backdropFade(0)).toBe(1)
    expect(backdropFade(CLOSE_DISTANCE)).toBeCloseTo(2 / 3)
    expect(backdropFade(10_000)).toBe(0)
  })
})
