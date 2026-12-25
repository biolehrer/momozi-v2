import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  LIQUID,
  advance,
  course,
  edgesOf,
  liquid,
  overrun,
  pickIndex,
  restAt,
  resting,
  shapeOf,
  stretchFor,
  wallShift,
  type Course,
  type Drop,
  type DropTarget,
} from './liquid'

/** den Tropfen in 60-Hz-Schritten laufen lassen, bis er ruht (höchstens `ms`) */
function run(b: Drop, t: DropTarget, ms = 3000) {
  const frames: Drop[] = [b]
  for (let i = 0; i < (ms / 1000) * 60 && !resting(b, t); i++) frames.push((b = advance(b, t, 1 / 60)))
  return frames
}

describe('liquid', () => {
  it('gleitet zum Ziel und kommt dort zur Ruhe', () => {
    const t = { x: 200, w: 80, lift: 0, held: false }
    const frames = run(restAt({ x: 40, w: 60 }), t)
    const end = frames.at(-1)!
    expect(resting(end, t)).toBe(true)
    expect(frames.length).toBeLessThan(120)
  })

  it('schwingt beim Gleiten leicht über das Ziel hinaus', () => {
    const t = { x: 200, w: 60, lift: 0, held: false }
    const max = Math.max(...run(restAt({ x: 40, w: 60 }), t).map((b) => b.x))
    expect(max).toBeGreaterThan(200.5)
    expect(max).toBeLessThan(230)
  })

  it('dehnt sich unterwegs und wird beim Bremsen kurz gestaucht (wabbelt)', () => {
    const t = { x: 300, w: 60, lift: 0, held: false }
    const d = run(restAt({ x: 0, w: 60 }), t).map((b) => b.d)
    expect(Math.max(...d)).toBeGreaterThan(1.1)
    expect(Math.min(...d)).toBeLessThan(0.97)
  })

  it('folgt am Finger straff', () => {
    const t = { x: 100, w: 60, lift: 1, held: true }
    let b = restAt({ x: 0, w: 60 })
    for (let i = 0; i < 12; i++) b = advance(b, t, 1 / 60)
    expect(Math.abs(b.x - 100)).toBeLessThan(5)
  })

  it('wächst angehoben und wird gedehnt flacher', () => {
    const lifted = shapeOf({ ...restAt({ x: 0, w: 50 }), lift: 1 }, 40)
    expect(lifted.w).toBeCloseTo(50 * (1 + LIQUID.grow))
    expect(lifted.h).toBeCloseTo(40 * (1 + LIQUID.grow))
    const long = shapeOf({ ...restAt({ x: 0, w: 50 }), d: 1.2 }, 40)
    expect(long.w).toBeGreaterThan(50)
    expect(long.h).toBeLessThan(40)
  })

  it('zeigt gedämpft nur einen Teil der Verformung, in Fahrtrichtung wächst er angehoben weiter ganz', () => {
    const drop = { ...restAt({ x: 0, w: 50 }), d: 1.2, lift: 1 }
    const full = shapeOf(drop, 40)
    const calm = shapeOf(drop, 40, 0.35)
    expect(shapeOf(drop, 40, 1)).toEqual(full)
    expect(calm.sx).toBeCloseTo((1 + LIQUID.grow) * (1 + 0.2 * 0.35))
    expect(calm.sy).toBeCloseTo((1 + LIQUID.grow * 0.35) * (1 - LIQUID.flatten * 0.2 * 0.35))
    expect(calm.grow).toBe(full.grow)
  })

  it('dehnt sich mit dem Tempo, aber begrenzt', () => {
    expect(stretchFor(0)).toBe(1)
    expect(stretchFor(-500)).toBe(stretchFor(500))
    expect(stretchFor(1e6)).toBe(1 + LIQUID.stretchMax)
  })

  it('läuft weich in die Wand: vorn staucht es zuerst, hinten läuft es nach', () => {
    // letzter Platz bei 200, die Wand eine halbe Breite dahinter
    const t = { x: 200, w: 60, lift: 0, held: false, lo: 0, hi: 200 }
    const frames = run({ ...restAt({ x: 0, w: 60 }), v: 1500 }, t)
    const right = frames.map((b) => edgesOf(b)[1])
    const left = frames.map((b) => edgesOf(b)[0])
    const maxRight = Math.max(...right)
    // ein Stück über das Ende hinaus, aber nicht weit
    expect(maxRight).toBeGreaterThan(234)
    expect(maxRight).toBeLessThan(230 + 0.3 * 60)
    // die hintere Kante kommt erst später zum Stehen als die vordere
    expect(left.indexOf(Math.max(...left))).toBeGreaterThan(right.indexOf(maxRight))
    expect(Math.min(...frames.filter((b) => b.into).map((b) => b.d))).toBeLessThan(0.95)
    expect(Math.min(...frames.slice(right.indexOf(maxRight)).map((b) => b.d))).toBeLessThan(0.8)
    // und federt danach ein Stück von der Wand zurück
    expect(Math.min(...right.slice(right.indexOf(maxRight)))).toBeLessThan(229)
    expect(resting(frames.at(-1)!, t)).toBe(true)
  })

  it('die Verformung sitzt hinten: vorn bleibt die Kante, wo sie wäre', () => {
    const b = { ...restAt({ x: 100, w: 60 }), d: 1.4, lean: 1 }
    expect(edgesOf(b)[1]).toBeCloseTo(130)
    expect(edgesOf(b)[0]).toBeCloseTo(130 - 60 * 1.4)
    expect(edgesOf({ ...b, lean: -1 })[0]).toBeCloseTo(70)
    expect(edgesOf({ ...b, lean: 0 })).toEqual([100 - 42, 100 + 42])
  })

  it('am Finger über das Ende: folgt zäh ein Stück und drückt sich in die Wand', () => {
    expect(overrun(0, 60)).toBe(0)
    expect(overrun(30, 60)).toBeGreaterThan(0)
    expect(overrun(-30, 60)).toBeLessThan(0)
    expect(overrun(1e6, 60)).toBeLessThanOrEqual(LIQUID.overrun * 60)
    const t = { x: 200 + overrun(80, 60), w: 60, lift: 1, held: true, lo: 0, hi: 200 }
    let b = restAt({ x: 200, w: 60 })
    for (let i = 0; i < 90; i++) b = advance(b, t, 1 / 60)
    expect(b.x).toBeGreaterThan(200)
    expect(b.into).toBeGreaterThan(0)
    expect(b.d).toBeLessThan(0.9)
    expect(b.d).toBeGreaterThan(0.6)
    // angehoben (breiter) wächst er an der Wand nach innen
    expect(wallShift(restAt({ x: 200, w: 60 }), t, 75, 60)).toBeCloseTo(-7.5)
    expect(wallShift(restAt({ x: 100, w: 60 }), t, 75, 60)).toBe(0)
  })

  it('rastet dort ein, wohin der Schwung trägt', () => {
    const centers = [50, 150, 250]
    expect(pickIndex(centers, 90, 0)).toBe(0)
    expect(pickIndex(centers, 90, 800)).toBe(1)
    expect(pickIndex(centers, 210, -900)).toBe(1)
    expect(pickIndex(centers, 400, 0)).toBe(2)
  })
})

describe('vorausgerechneter Weg', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('rechnet bis zur Ruhe, setzt sich unterwegs genau einmal und meldet den Anprall an der Wand', () => {
    const t: DropTarget = { x: 300, w: 60, lift: 1, held: false, lo: 60, hi: 300 }
    const c = course(restAt({ x: 60, w: 60 }), t, 240)
    const end = c.frames.at(-1)!
    expect(end.x).toBeCloseTo(300)
    expect(end.lift).toBe(0)
    expect(c.events.filter((e) => e.kind === 'landed')).toHaveLength(1)
    expect(c.events.find((e) => e.kind === 'bumped')).toMatchObject({ side: 1 })
    // das Ziel draußen bleibt unberührt
    expect(t.lift).toBe(1)
    // Bild für Bild dieselbe Rechnung wie advance in 60-Hz-Schritten (bis er sich setzt)
    const landed = c.events.find((e) => e.kind === 'landed')!.i
    let b = restAt({ x: 60, w: 60 })
    for (let i = 1; i < landed; i++) {
      b = advance(b, t, 1 / 60)
      expect(c.frames[i].x).toBeCloseTo(b.x, 6)
    }
  })

  /** Schleife mit eigener Uhr: rAF nur alle `every` ms (gedrosselt), Browser spielt den Weg ab */
  function setup(every: number) {
    let now = 1000
    let pending: FrameRequestCallback | null = null
    vi.stubGlobal('performance', { now: () => now })
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => ((pending = cb), 1))
    vi.stubGlobal('cancelAnimationFrame', () => (pending = null))
    const shown: [Drop, boolean][] = []
    const plays: (Course | null)[] = []
    const landed = vi.fn()
    const drop = liquid(
      (b, s = false) => shown.push([b, s]),
      landed,
      undefined,
      (c) => (plays.push(c), !!c),
    )
    const run = (ms: number) => {
      for (let t = 0; t < ms; t += every) {
        now += every
        const cb = pending
        pending = null
        cb?.(now)
      }
    }
    return { drop, shown, plays, landed, run, at: () => now }
  }

  it('spielt den Weg ab und liest gedrosselt nur das Bild zur Zeit ab', () => {
    const { drop, shown, plays, landed, run } = setup(1000 / 30)
    drop.set({ x: 0, w: 60, lo: 0, hi: 200 }, true)
    drop.set({ x: 200, w: 60 })
    const c = plays[0]!
    expect(c.frames.length).toBeGreaterThan(10)
    run(200)
    // gezeigt wird er vom Browser; die Schleife setzt nur Zustände, mit dem Bild zur jeweiligen Zeit
    const mid = shown.at(-1)!
    expect(mid[1]).toBe(true)
    expect(c.frames).toContain(mid[0])
    run(3000)
    expect(landed).toHaveBeenCalledTimes(1)
    // am Ende setzt die Schleife den Stand selbst und beendet das Abspielen
    expect(shown.at(-1)![1]).toBe(false)
    expect(shown.at(-1)![0].x).toBeCloseTo(200)
    expect(plays.at(-1)).toBeNull()
    expect(drop.target.lift).toBe(0)
  })

  it('greift der Finger mitten im Weg zu, übernimmt die Schleife den Stand von jetzt', () => {
    const { drop, shown, plays, run } = setup(1000 / 30)
    drop.set({ x: 0, w: 60, lo: 0, hi: 200 }, true)
    drop.set({ x: 200, w: 60 })
    const c = plays[0]!
    run(150)
    drop.set({ x: 120, held: true, lift: 1 })
    expect(plays.at(-1)).toBeNull()
    // Stand von jetzt (5 gedrosselte Bilder, 167 ms): Bild 10 bei 60 Hz, auch wenn zuletzt Bild 9 abgelesen wurde
    const now = shown.at(-1)!
    expect(now[1]).toBe(false)
    expect(now[0].x).toBeCloseTo(c.frames[10].x, 3)
    expect(now[0].lift).toBeCloseTo(c.frames[10].lift, 3)
    // am Finger wird nichts vorausgerechnet
    expect(plays.filter((p) => p)).toHaveLength(1)
  })

  it('kommt kein Bild mehr, steht er nach STALL_MS am Ziel', async () => {
    const { STALL_MS } = await import('./liquid')
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const { drop, shown, plays, run } = setup(1000 / 30)
      drop.set({ x: 0, w: 60, lo: 0, hi: 200 }, true)
      drop.set({ x: 200, w: 60 })
      run(100)
      // ab jetzt keine Bilder mehr (der Browser drosselt ganz)
      vi.advanceTimersByTime(STALL_MS + 10)
      const last = shown.at(-1)!
      expect(last[1]).toBe(false)
      expect(last[0].x).toBe(200)
      expect(last[0].lift).toBe(0)
      expect(plays.at(-1)).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Lupe und Leiste', () => {
  it('vergrößert mitten unter dem Tropfen am stärksten, am Rand nicht mehr', async () => {
    const { lensScale, LENS } = await import('./liquid')
    expect(lensScale(0, 40, 1)).toBeCloseTo(1 + LENS)
    expect(lensScale(20, 40, 1)).toBeGreaterThan(1)
    expect(lensScale(20, 40, 1)).toBeLessThan(1 + LENS)
    expect(lensScale(40, 40, 1)).toBe(1)
    expect(lensScale(0, 40, 0)).toBe(1)
  })

  it('gedrückt etwas größer, über das Ende gezogen in diese Richtung gedehnt', async () => {
    const { frameStretch } = await import('./liquid')
    const rest = frameStretch(0, 300, 0)
    expect(rest).toEqual({ sx: 1, sy: 1, anchor: 'center' })
    expect(frameStretch(0, 300, 1).sx).toBeCloseTo(1.015)
    const right = frameStretch(30, 300, 1)
    expect(right.anchor).toBe('left')
    expect(right.sx).toBeGreaterThan(1.015)
    expect(right.sy).toBeLessThan(right.sx)
    expect(frameStretch(-1000, 300, 1).sx).toBeCloseTo(1.135)
    expect(frameStretch(-30, 300, 1).anchor).toBe('right')
  })
})
