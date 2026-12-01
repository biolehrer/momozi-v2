import ai from 'hanzi-writer-data/爱.json'
import chi from 'hanzi-writer-data/吃.json'
import hao from 'hanzi-writer-data/好.json'
import jia from 'hanzi-writer-data/家.json'
import kan from 'hanzi-writer-data/看.json'
import { describe, expect, it } from 'vitest'
import {
  FEET,
  MAX_SHEET,
  TIP,
  brushFrame,
  brushPlan,
  brushStage,
  extendLine,
  isStrokeData,
  momoTransform,
  pointAt,
  polyLength,
  strokeBands,
  type BrushEvent,
  type StrokeData,
} from './brush'

const DATA: Record<string, unknown> = { 爱: ai, 吃: chi, 好: hao, 家: jia, 看: kan }
const strokes = (ch: string): StrokeData => DATA[ch] as StrokeData

describe('brushStage', () => {
  it('passt in Breite und Höhe und wird nicht größer als MAX_SHEET', () => {
    for (const [w, h] of [
      [350, 400],
      [335, 230],
      [600, 900],
      [300, 120],
    ]) {
      const G = brushStage(w, h)
      expect(G.S).toBeLessThanOrEqual(MAX_SHEET)
      expect(G.sx).toBeGreaterThanOrEqual(0)
      // Blatt und Momo daneben passen in die Breite, Blatt und Zeile darunter in die Höhe
      expect(G.sx + G.sheetW + G.M * 0.9).toBeLessThanOrEqual(w + 1)
      if (G.S > 40) expect(G.h).toBeLessThanOrEqual(h)
    }
    expect(brushStage(600, 900).S).toBe(MAX_SHEET)
  })

  it('Siegel im rechten Rand des Blatts, Momo rechts daneben', () => {
    const G = brushStage(350, 400)
    expect(G.seal[0] - G.Z / 2).toBeGreaterThan(G.sx + G.S)
    expect(G.seal[0] + G.Z / 2).toBeLessThan(G.sx + G.sheetW)
    expect(G.seat[0]).toBeGreaterThan(G.sx + G.S)
  })
})

describe('Linienzüge', () => {
  const line = [
    [0, 0],
    [3, 4],
    [3, 10],
  ] as const

  it('Länge, Punkt auf dem Zug, Verlängerung', () => {
    expect(polyLength(line)).toBe(11)
    expect(pointAt(line, -2)).toEqual([0, 0])
    expect(pointAt(line, 2.5)).toEqual([1.5, 2])
    expect(pointAt(line, 8)).toEqual([3, 7])
    expect(pointAt(line, 20)).toEqual([3, 10])
    const e = extendLine(line, 5, 2)
    expect(e[0]).toEqual([-3, -4])
    expect(e[e.length - 1]).toEqual([3, 12])
    expect(polyLength(e)).toBe(18)
  })
})

describe('isStrokeData', () => {
  it('erkennt Strichdaten und lehnt anderes ab', () => {
    expect(isStrokeData(strokes('好'))).toBe(true)
    expect(isStrokeData(null)).toBe(false)
    expect(isStrokeData({ strokes: ['M0 0'], medians: [] })).toBe(false)
    expect(isStrokeData({ strokes: [], medians: [] })).toBe(false)
  })
})

describe('strokeBands', () => {
  it('je Strich Umriss, Band und Länge', () => {
    const d = strokes('好')
    const bands = strokeBands(d)
    expect(bands).toHaveLength(d.strokes.length)
    expect(bands[0].outline).toBe(d.strokes[0])
    expect(bands[0].band).toMatch(/^M[-\d. ]+(L[-\d. ]+)+$/)
    expect(bands[0].length).toBeGreaterThan(polyLength(d.medians[0]))
  })
})

describe('brushPlan und brushFrame', () => {
  const G = brushStage(350, 420)

  it('dauert gut 3 Sekunden, mit mehr Strichen etwas länger, unabhängig von der Bühne', () => {
    const few = brushPlan(strokes('好'), G)
    const many = brushPlan(strokes('爱'), G)
    expect(few.end).toBeGreaterThanOrEqual(2900)
    expect(many.end).toBeGreaterThan(few.end)
    expect(many.end).toBeLessThanOrEqual(3800)
    expect(brushPlan(strokes('爱'), brushStage(600, 900)).end).toBe(many.end)
  })

  it('Anfang: Momo noch unter der Bühne, nichts geschrieben', () => {
    const P = brushPlan(strokes('看'), G)
    const f = brushFrame(P, G, 0)
    expect(f.box[1]).toBeGreaterThan(G.h)
    expect(f.strokes.every((s) => s === 0)).toBe(true)
    expect(f.seal).toBe(0)
    expect(f.caption).toBe(0)
    expect(f.pose).toBe('erklaert')
  })

  it('Striche nacheinander in ihrer Reihenfolge, je mit Tropfen und Schnippen davor', () => {
    const d = strokes('家')
    const P = brushPlan(d, G)
    const strokesOf = P.events.filter((e) => e.k === 'stroke') as Extract<BrushEvent, { i: number }>[]
    expect(strokesOf.map((e) => e.i)).toEqual(d.strokes.map((_, i) => i))
    for (let i = 1; i < strokesOf.length; i++) expect(strokesOf[i].t0).toBeGreaterThan(strokesOf[i - 1].t1)
    // kurz vor dem dritten Strich: Tropfen unterwegs, Schwanz ausgeschlagen, die ersten beiden fertig, der dritte nicht
    const third = strokesOf[2]
    const f = brushFrame(P, G, third.t0 - 30)
    expect(f.drop).not.toBeNull()
    expect(f.tail).toBeLessThan(0)
    expect(f.strokes.slice(0, 3)).toEqual([1, 1, 0])
    // Der Tropfen landet am Anfang des Strichs
    const landing = brushFrame(P, G, third.t0)
    expect(landing.drop!.x).toBeCloseTo(P.starts[2][0])
    expect(landing.drop!.y).toBeCloseTo(P.starts[2][1])
  })

  it('stempelt auf das Siegel und sitzt am Ende wieder auf seinem Platz', () => {
    const P = brushPlan(strokes('吃'), G)
    const stamp = P.events.find((e) => e.k === 'stamp')!
    const pressing = brushFrame(P, G, stamp.t0 + 40)
    // Füße auf dem Siegel, gestaucht
    expect(pressing.box[0] + FEET[0] * G.M).toBeCloseTo(G.seal[0])
    expect(pressing.box[1] + FEET[1] * G.M).toBeCloseTo(G.seal[1])
    expect(pressing.sy).toBeLessThan(1)
    expect(pressing.pose).toBe('freut')
    const end = brushFrame(P, G, P.end)
    expect(end.strokes.every((s) => s === 1)).toBe(true)
    expect(end).toMatchObject({ seal: 1, caption: 1, pose: 'freut', box: G.seat, rot: 0, sx: 1, sy: 1, drop: null, tail: 0, arm: 0 })
    expect(brushFrame(P, G, P.end + 5000)).toEqual(end)
  })

  it('Transform für Momo: Platz, Neigung um die Schwanzspitze, Stauchung an den Füßen', () => {
    const P = brushPlan(strokes('好'), G)
    const css = momoTransform(brushFrame(P, G, P.end), 100)
    const r = (x: number) => Number(x.toFixed(1))
    const [ax, ay] = [r(TIP[0] * 100), r(TIP[1] * 100)]
    expect(css).toBe(
      `translate(${r(G.seat[0])}px,${r(G.seat[1])}px) translate(${ax}px,${ay}px) rotate(0deg) ` +
        `translate(${-ax}px,${-ay}px) translate(50px,95px) scale(1,1) translate(-50px,-95px)`,
    )
  })
})
