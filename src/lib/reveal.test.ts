import { describe, expect, it } from 'vitest'
import { SOFT_PX, SWEEP_MS, maskAt, revealMs, rowsOf, type Piece } from './reveal'

const line = (y: number, x = 0, w = 200): Piece => ({ x, y, w, h: 20 })

describe('Inhalt in Lesereihenfolge', () => {
  it('ordnet Stücke zu Zeilen von oben nach unten, Nachbarn derselben Höhe in eine Zeile', () => {
    const rows = rowsOf([line(40), line(0, 120, 80), line(0, 0, 100), line(20)])
    expect(rows.map((r) => r.pieces.map((p) => [p.y, p.x]))).toEqual([
      [
        [0, 0],
        [0, 120],
      ],
      [[20, 0]],
      [[40, 0]],
    ])
    // jede Zeile beginnt später als die vorige
    expect(rows[0].at).toBe(0)
    expect(rows[1].at).toBeGreaterThan(0)
    expect(rows[2].at).toBeGreaterThan(rows[1].at)
  })

  it('Flächen kommen mit der Zeile, in der ihr oberer Rand liegt', () => {
    const card: Piece = { x: 0, y: 18, w: 300, h: 80, block: true }
    const rows = rowsOf([line(0), line(20), line(40), card])
    expect(rows[1].pieces).toContain(card)
  })

  it('viele Zeilen ziehen nicht: die letzte beginnt spätestens nach gut einer halben Sekunde', () => {
    const rows = rowsOf(Array.from({ length: 40 }, (_, i) => line(i * 22)))
    expect(rows.at(-1)!.at).toBeLessThanOrEqual(520)
    expect(revealMs(rows)).toBeLessThanOrEqual(520 + SWEEP_MS)
  })

  it('Maske: erst alles verborgen, dann zieht die Kante von links auf, am Ende alles deckend', () => {
    const rows = rowsOf([line(0, 0, 300), line(20, 0, 300)])
    expect(maskAt(rows, -10, 300)).toBe('linear-gradient(transparent, transparent)')
    const mid = maskAt(rows, SWEEP_MS / 2, 300)
    expect(mid).toMatch(/^linear-gradient\(to right, #000 [\d.]+px, transparent [\d.]+px\) 0px 0px/)
    const edge = Number(mid.match(/#000 ([\d.]+)px/)![1])
    expect(edge).toBeGreaterThan(0)
    expect(edge).toBeLessThan(300)
    expect(Number(mid.match(/transparent ([\d.]+)px/)![1]) - edge).toBeCloseTo(SOFT_PX, 0)
    const end = maskAt(rows, revealMs(rows), 300)
    expect(end.split('linear-gradient(#000, #000)').length - 1).toBe(2)
  })
})

describe('Zeilen außerhalb des Bildschirms', () => {
  it('bremsen die sichtbaren nicht', () => {
    const many = Array.from({ length: 60 }, (_, i) => line(i * 22))
    const rows = rowsOf(many, 5 * 22)
    // die ersten fünf laufen im vollen Abstand, der Rest kommt mit der letzten sichtbaren
    expect(rows[1].at).toBe(55)
    expect(rows.at(-1)!.at).toBe(rows[4].at)
  })
})
