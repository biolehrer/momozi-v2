import ren from 'hanzi-writer-data/人.json'
import { describe, expect, it } from 'vitest'
import { buildMorph, frameCount, packAtlas, shapeEase, ATLAS_COLS } from './morph'
import { inkParts } from './kontur'
import { fillPath, type Matrix } from './raster'
import { GRID } from './place'

const data = (_ch: string) => ren as { strokes: string[]; medians: [number, number][][] }

const S = GRID
/** wie Hanzi Writer, Zeichen auf 0,86 · S */
const written: Matrix = [(0.86 * S) / 1024, 0, 0, (-0.86 * S) / 1024, 0.07 * S, 0.07 * S + (0.86 * S * 900) / 1024]

/** „Druckschrift“ für die Tests: dieselben Striche, etwas kleiner, versetzt und dicker */
function print(ch: string, k = 0.92, dx = 6, dy = -4): Float32Array {
  const m: Matrix = [written[0] * k, 0, 0, written[3] * k, written[4] + dx + (1 - k) * 0.5 * S, written[5] * k + dy + (1 - k) * 0.5 * S]
  const out = new Float32Array(S * S)
  for (const d of data(ch).strokes) {
    const a = fillPath(d, m, S)
    for (let i = 0; i < out.length; i++) out[i] += a[i] * (1 - out[i])
  }
  return out
}

describe('Morph geschrieben → gedruckt', () => {
  it('Form gleitet ohne Überschwingen genau auf 1', () => {
    let last = 0
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const v = shapeEase(p)
      expect(v).toBeGreaterThanOrEqual(last - 1e-9)
      expect(v).toBeLessThanOrEqual(1 + 1e-9)
      last = v
    }
    expect(shapeEase(1)).toBeCloseTo(1, 6)
    expect(shapeEase(0)).toBe(0)
  })

  it('verformt 人 Bild für Bild, ohne dass ein Strich durchreißt', () => {
    const d = data('人')
    const r = buildMorph({ S, strokes: d.strokes, medians: d.medians, m: written, print: print('人') })
    expect(r.ok).toBe(true)
    expect(r.frames).toHaveLength(frameCount())
    const first = r.frames[0]
    const end = r.frames[r.frames.length - 1]
    const parts = Math.max(inkParts(first, S), inkParts(end, S))
    for (const f of r.frames) expect(inkParts(f, S)).toBeLessThanOrEqual(parts)
    // die Mitte liegt zwischen beiden Formen: Tinte, wo beide Tinte haben
    const mid = r.frames[r.frames.length >> 1]
    let both = 0
    let kept = 0
    for (let i = 0; i < S * S; i++)
      if (first[i] < -2 && end[i] < -2) {
        both++
        if (mid[i] < 0) kept++
      }
    expect(kept / both).toBeGreaterThan(0.9)
  })

  it('gibt auf, wenn ein Strich keine Druckform findet (dann wird übergeblendet)', () => {
    const d = data('人')
    // nur der erste Strich gedruckt
    const m: Matrix = written
    const r = buildMorph({ S, strokes: d.strokes, medians: d.medians, m, print: fillPath(d.strokes[0], m, S) })
    expect(r.ok).toBe(false)
    expect(r.tried).toHaveLength(2)
  })

  it('packt die Bilder als 8-Bit-Abstandsfelder in Kacheln', () => {
    const f = [new Float32Array(4).fill(-1), new Float32Array(4).fill(2)]
    const a = packAtlas(f, 2)
    expect(a.width).toBe(2 * ATLAS_COLS)
    expect(a.height).toBe(2)
    expect(a.data[0]).toBe(144)
    expect(a.data[2]).toBe(96)
  })
})
