import { describe, expect, it } from 'vitest'
import { CLOSE_DISTANCE, FLICK_MIN, backdropFade, dragStarts, sheetCloses, sheetOffset } from './sheet-swipe'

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

describe('dragStarts', () => {
  it('zieht nach unten an der Kopfzeile, auch wenn der Inhalt gescrollt ist', () => {
    expect(dragStarts(0, 3, true, false)).toBe(true)
  })

  it('zieht im Inhalt nur, wenn er ganz oben steht', () => {
    expect(dragStarts(1, 4, false, true)).toBe(true)
    expect(dragStarts(1, 4, false, false)).toBe(false)
  })

  it('nach oben oder eher seitlich scrollt bzw. wischt man, statt zu ziehen', () => {
    expect(dragStarts(0, -4, false, true)).toBe(false)
    expect(dragStarts(0, 0, true, true)).toBe(false)
    expect(dragStarts(6, 3, true, true)).toBe(false)
  })
})
