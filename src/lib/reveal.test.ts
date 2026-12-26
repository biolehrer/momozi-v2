import { describe, expect, it } from 'vitest'
import { FADE_IN_MS, maskAt, revealMs, rowAlpha, rowsOf, type Piece } from './reveal'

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

  it('viele Zeilen ziehen nicht: die letzte beginnt spätestens nach gut einer Drittelsekunde', () => {
    const rows = rowsOf(Array.from({ length: 40 }, (_, i) => line(i * 22)))
    expect(rows.at(-1)!.at).toBeLessThanOrEqual(360)
    expect(revealMs(rows)).toBeLessThanOrEqual(360 + FADE_IN_MS)
  })

  it('Maske: erst alles verborgen, dann blendet jede Zeile als Ganzes ein, die obere vor der unteren', () => {
    const rows = rowsOf([line(0, 0, 300), line(20, 0, 300)])
    expect(maskAt(rows, -10)).toBe('linear-gradient(transparent, transparent)')
    const t = rows[1].at + FADE_IN_MS / 3
    expect(rowAlpha(rows[0], t)).toBeGreaterThan(rowAlpha(rows[1], t))
    expect(rowAlpha(rows[1], t)).toBeGreaterThan(0)
    expect(maskAt(rows, t)).toMatch(
      /^linear-gradient\(rgb\(0 0 0 \/ 0\.\d+\), rgb\(0 0 0 \/ 0\.\d+\)\) 0px 0px \/ 300px 20px/,
    )
    expect(maskAt(rows, revealMs(rows))).toBe('linear-gradient(#000, #000)')
  })

  it('Maske bleibt klein: fertige Zeilen oben sind eine Ebene, jede laufende Zeile eine', () => {
    const rows = rowsOf(Array.from({ length: 30 }, (_, i) => [line(i * 22, 0, 90), line(i * 22, 100, 90)]).flat())
    const t = rows[3].at + FADE_IN_MS + 1
    const mask = maskAt(rows, t)
    const running = rows.filter((row) => rowAlpha(row, t) > 0 && rowAlpha(row, t) < 1).length
    expect(mask.split('linear-gradient(').length - 1).toBe(1 + running)
    // die fertige Ebene reicht bis zur ersten laufenden Zeile, die laufende Zeile umfasst beide Stücke
    const first = rows.findIndex((row) => rowAlpha(row, t) < 1)
    expect(mask).toContain(`0 0 / 100% ${first * 22}px`)
    expect(mask).toContain(`0px ${first * 22}px / 190px 20px`)
  })
})

describe('Zeilen außerhalb des Bildschirms', () => {
  it('bremsen die sichtbaren nicht', () => {
    const many = Array.from({ length: 60 }, (_, i) => line(i * 22))
    const rows = rowsOf(many, 5 * 22)
    // die ersten fünf laufen im vollen Abstand, der Rest kommt mit der letzten sichtbaren
    expect(rows[1].at).toBe(28)
    expect(rows.at(-1)!.at).toBe(rows[4].at)
  })
})
