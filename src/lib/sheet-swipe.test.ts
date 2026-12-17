import { describe, expect, it } from 'vitest'
import { CLOSE_DISTANCE, FLICK_MIN, STRETCH_MAX, backdropFade, dragStarts, endVelocity, sheetCloses, sheetOffset } from './sheet-swipe'

describe('sheetOffset', () => {
  it('folgt dem Finger nach unten, nach oben gedämpft wie ein Gummiband', () => {
    expect(sheetOffset(300, 350)).toBe(50)
    expect(sheetOffset(300, 290)).toBeLessThan(0)
    expect(sheetOffset(300, 290)).toBeGreaterThan(-10)
    expect(sheetOffset(300, -2000)).toBeGreaterThan(-STRETCH_MAX)
  })
})

describe('endVelocity', () => {
  it('zählt nur das Ende des Zugs', () => {
    // erst schnell 100 px, dann 200 ms fast still
    const s = [
      { y: 0, t: 0 },
      { y: 100, t: 50 },
      { y: 102, t: 150 },
      { y: 104, t: 250 },
    ]
    expect(endVelocity(s)).toBeLessThan(0.05)
    // erst langsam, dann geschnippt
    const f = [
      { y: 0, t: 0 },
      { y: 10, t: 300 },
      { y: 50, t: 340 },
      { y: 100, t: 370 },
    ]
    expect(endVelocity(f)).toBeGreaterThan(1)
  })
  it('ohne Bewegung 0', () => {
    expect(endVelocity([])).toBe(0)
    expect(endVelocity([{ y: 5, t: 1 }])).toBe(0)
  })
})

describe('sheetCloses', () => {
  it('weit gezogen schließt auch langsam', () => {
    expect(sheetCloses(CLOSE_DISTANCE, 0)).toBe(true)
  })
  it('kurz, aber zuletzt schnell nach unten schließt', () => {
    expect(sheetCloses(40, 0.8)).toBe(true)
  })
  it('kurz und langsam gleitet zurück', () => {
    expect(sheetCloses(40, 0.1)).toBe(false)
  })
  it('zuletzt wieder nach oben geschoben schließt nicht, auch weit gezogen', () => {
    expect(sheetCloses(CLOSE_DISTANCE + 20, -0.6)).toBe(false)
  })
  it('ein Antippen mit kleinem Zucken schließt nicht', () => {
    expect(sheetCloses(FLICK_MIN - 1, 2)).toBe(false)
    expect(sheetCloses(0, 0)).toBe(false)
  })
})

describe('backdropFade', () => {
  it('wird mit dem Weg heller und bleibt zwischen 0 und 1', () => {
    expect(backdropFade(0)).toBe(1)
    expect(backdropFade(-20)).toBe(1)
    expect(backdropFade(CLOSE_DISTANCE)).toBeCloseTo(2 / 3)
    expect(backdropFade(10_000)).toBe(0)
  })
})

describe('dragStarts', () => {
  it('zieht an der Kopfzeile in beide Richtungen, auch wenn der Inhalt gescrollt ist', () => {
    expect(dragStarts(0, 3, true, false)).toBe(true)
    expect(dragStarts(0, -3, true, false)).toBe(true)
  })
  it('zieht im Inhalt nur nach unten und nur, wenn er ganz oben steht', () => {
    expect(dragStarts(1, 4, false, true)).toBe(true)
    expect(dragStarts(1, 4, false, false)).toBe(false)
    expect(dragStarts(0, -4, false, true)).toBe(false)
  })
  it('ohne Bewegung oder eher seitlich wischt man, statt zu ziehen', () => {
    expect(dragStarts(0, 0, true, true)).toBe(false)
    expect(dragStarts(6, 3, true, true)).toBe(false)
  })
})
