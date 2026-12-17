import { describe, expect, it } from 'vitest'
import { backdropFade, dragCloses, dragScale, dragStarts, endVelocity, SHRINK_MAX } from './sheet-swipe'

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

describe('dragCloses', () => {
  it('weit gezogen schließt auch langsam, in jede Richtung', () => {
    expect(dragCloses(0, 100, 0, 0)).toBe(true)
    expect(dragCloses(-100, 0, 0, 0)).toBe(true)
    expect(dragCloses(70, -70, 0, 0)).toBe(true)
  })
  it('kurz, aber zuletzt schnell weg schließt', () => {
    expect(dragCloses(40, 0, 0.8, 0)).toBe(true)
    expect(dragCloses(0, -40, 0, -0.8)).toBe(true)
  })
  it('kurz und langsam gleitet zurück', () => {
    expect(dragCloses(40, 0, 0.1, 0)).toBe(false)
  })
  it('zuletzt zurückgeschoben schließt nicht, auch weit gezogen', () => {
    expect(dragCloses(0, 150, 0, -0.5)).toBe(false)
    expect(dragCloses(-150, 0, 0.5, 0)).toBe(false)
  })
  it('ein Antippen mit kleinem Zucken schließt nicht', () => {
    expect(dragCloses(5, 5, 2, 2)).toBe(false)
    expect(dragCloses(0, 0, 0, 0)).toBe(false)
  })
})

describe('dragScale', () => {
  it('wird mit dem Weg etwas kleiner, aber nicht beliebig', () => {
    expect(dragScale(0)).toBe(1)
    expect(dragScale(150)).toBeCloseTo(0.9)
    expect(dragScale(5000)).toBe(1 - SHRINK_MAX)
  })
})

describe('backdropFade', () => {
  it('wird mit dem Weg heller und bleibt zwischen 0 und 1', () => {
    expect(backdropFade(0)).toBe(1)
    expect(backdropFade(135)).toBeCloseTo(0.5)
    expect(backdropFade(1000)).toBe(0)
  })
})

describe('dragStarts', () => {
  const at = (o: Partial<{ head: boolean; top: boolean; bottom: boolean; scrollsSideways: boolean }>) => ({
    head: false,
    top: false,
    bottom: false,
    scrollsSideways: false,
    ...o,
  })
  it('an der Kopfzeile in jede Richtung', () => {
    expect(dragStarts(0, -5, at({ head: true }))).toBe(true)
    expect(dragStarts(5, 1, at({ head: true }))).toBe(true)
  })
  it('im Inhalt seitlich immer, außer wo er selbst seitlich scrollt', () => {
    expect(dragStarts(6, 2, at({}))).toBe(true)
    expect(dragStarts(6, 2, at({ scrollsSideways: true }))).toBe(false)
  })
  it('im Inhalt nach unten nur ganz oben, nach oben nur ganz unten', () => {
    expect(dragStarts(0, 5, at({ top: true }))).toBe(true)
    expect(dragStarts(0, 5, at({ bottom: true }))).toBe(false)
    expect(dragStarts(0, -5, at({ bottom: true }))).toBe(true)
    expect(dragStarts(0, -5, at({ top: true }))).toBe(false)
  })
  it('ohne Bewegung zieht nichts', () => {
    expect(dragStarts(0, 0, at({ head: true }))).toBe(false)
  })
})
