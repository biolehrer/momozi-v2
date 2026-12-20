import { describe, expect, it } from 'vitest'
import { LIQUID } from './liquid'
import {
  CORNER,
  COVER,
  GLIDE_FRAME,
  SHEET,
  TAP,
  coverDone,
  glideMs,
  glidePath,
  inFront,
  poseAt,
  settled,
  sheetAt,
  shotFit,
  tabFraction,
  type Pose,
} from './tab-pager'

describe('tabFraction', () => {
  const x = [50, 180, 310]
  it('liegt auf den Plätzen bei ganzen Zahlen', () => {
    expect(tabFraction(x, 50)).toBe(0)
    expect(tabFraction(x, 180)).toBe(1)
    expect(tabFraction(x, 310)).toBe(2)
  })
  it('teilt den Weg zwischen zwei Plätzen gleichmäßig', () => {
    expect(tabFraction(x, 115)).toBeCloseTo(0.5)
    expect(tabFraction(x, 277.5)).toBeCloseTo(1.75)
  })
  it('geht über die Enden hinaus mit dem letzten Abstand weiter', () => {
    expect(tabFraction(x, 37)).toBeCloseTo(-0.1)
    expect(tabFraction(x, 323)).toBeCloseTo(2.1)
  })
  it('ist bei einem Platz immer 0', () => {
    expect(tabFraction([40], 90)).toBe(0)
  })
})

describe('sheetAt', () => {
  it('liegt in Ruhe bildschirmfüllend, ohne Spalt und Ecken', () => {
    expect(sheetAt(390, 1, 1, 0)).toEqual({ scale: 1, pitch: 390, radius: 0, lag: 0 })
  })
  it('wird angehoben kleiner, mit Spalt zwischen den Seiten', () => {
    const k = sheetAt(390, 1, 1, 1)
    expect(k.scale).toBeCloseTo(1 - SHEET.shrink)
    expect(k.pitch - 390 * k.scale).toBeCloseTo(SHEET.gap)
    expect(k.radius).toBe(SHEET.radius)
  })
  it('lässt den Inhalt hinter der Kopfzeile zurück, aber höchstens lagMax', () => {
    expect(sheetAt(390, 1.1, 1, 1).lag).toBeGreaterThan(0)
    expect(sheetAt(390, 0.9, 1, 1).lag).toBeLessThan(0)
    expect(sheetAt(390, 3, 0, 1).lag).toBe(SHEET.lagMax)
  })
})

describe('CORNER', () => {
  it('rundet das voll angehobene, verkleinerte Blatt genau mit SHEET.radius', () => {
    expect(CORNER * sheetAt(390, 1, 1, 1).scale).toBeCloseTo(SHEET.radius)
  })
})

describe('inFront', () => {
  it('legt die Kopfzeile nach vorn, auch ohne eigenen z-index', () => {
    expect(inFront(true, null, 6)).toBe(true)
  })
  it('lässt den Inhalt unter der Kopfzeile hinten (er zieht nach)', () => {
    expect(inFront(false, null, 6)).toBe(false)
    expect(inFront(false, 6, 6)).toBe(false)
  })
  it('legt, was über der Kopfzeile liegt (Fenster), mit nach vorn', () => {
    expect(inFront(false, 40, 6)).toBe(true)
  })
  it('lässt ohne Kopfzeile alles hinten', () => {
    expect(inFront(false, 40, Infinity)).toBe(false)
  })
})

describe('shotFit', () => {
  const key = { w: 390, h: 844, font: '16px' }
  it('ist frisch auf demselben Bildschirm', () => {
    expect(shotFit(key, { ...key })).toBe('fresh')
  })
  it('bleibt brauchbar, wenn nur Höhe oder Schrift anders sind', () => {
    expect(shotFit(key, { ...key, h: 780 })).toBe('stale')
    expect(shotFit(key, { ...key, font: '18px' })).toBe('stale')
  })
  it('passt nicht mehr bei anderer Breite', () => {
    expect(shotFit(key, { ...key, w: 844 })).toBe('off')
  })
})

describe('coverDone', () => {
  it('deckt die neue Seite mindestens ein paar Bilder und COVER.min ms', () => {
    expect(coverDone(COVER.frames - 1, COVER.max, false)).toBe(false)
    expect(coverDone(COVER.frames, COVER.min - 1, false)).toBe(false)
    expect(coverDone(COVER.frames, COVER.min, false)).toBe(true)
  })
  it('wartet auf Animationen der Seite, aber höchstens COVER.max ms', () => {
    expect(coverDone(COVER.frames, COVER.min, true)).toBe(false)
    expect(coverDone(COVER.frames, COVER.max, true)).toBe(true)
  })
})

describe('glidePath', () => {
  const at = (f: number, v = 0): Pose => ({ f, v, trail: f, vtrail: 0, lift: 0, vlift: 0 })

  it('fährt zum Ziel und endet genau dort, nach einem Tipp in gut einer halben Sekunde', () => {
    const path = glidePath(at(0), 2, TAP, TAP.lift)
    expect(path[0]).toEqual(at(0))
    expect(path.at(-1)).toEqual({ f: 2, v: 0, trail: 2, vtrail: 0, lift: 0, vlift: 0 })
    expect(glideMs(path)).toBeGreaterThan(400)
    expect(glideMs(path)).toBeLessThan(1500)
    expect(settled(path.at(-1)!, 2)).toBe(true)
  })

  it('hebt die Seiten unterwegs an, höchstens bis `lift`, und setzt sie am Ende', () => {
    const lifts = glidePath(at(0), 2, TAP, TAP.lift).map((p) => p.lift)
    expect(Math.max(...lifts)).toBeGreaterThan(0.3)
    expect(Math.max(...lifts)).toBeLessThanOrEqual(TAP.lift + 0.01)
  })

  it('springt nicht: kleine Schritte, auch der letzte auf das genaue Ziel', () => {
    const path = glidePath(at(0), 2, TAP, TAP.lift)
    for (let i = 1; i < path.length; i++) expect(Math.abs(path[i].f - path[i - 1].f)).toBeLessThan(0.2)
    const [a, b] = path.slice(-2)
    expect(Math.abs(b.f - a.f)).toBeLessThan(0.002)
    expect(Math.abs(b.lift - a.lift)).toBeLessThan(0.005)
  })

  it('nimmt den Schwung vom Loslassen mit', () => {
    const calm = glidePath(at(0.4), 1, LIQUID.glide, 1)
    const fast = glidePath(at(0.4, 3), 1, LIQUID.glide, 1)
    expect(fast[3].f).toBeGreaterThan(calm[3].f)
    expect(fast.at(-1)!.f).toBe(1)
  })

  it('steht schon am Ziel: nur Anfang und Ende', () => {
    expect(glidePath(at(1), 1, TAP, TAP.lift)).toHaveLength(2)
  })
})

describe('poseAt', () => {
  const path: Pose[] = [
    { f: 0, v: 0, trail: 0, vtrail: 0, lift: 0, vlift: 0 },
    { f: 0.2, v: 6, trail: 0.1, vtrail: 3, lift: 0.4, vlift: 2 },
    { f: 1, v: 0, trail: 1, vtrail: 0, lift: 0, vlift: 0 },
  ]
  const ms = GLIDE_FRAME * 1000

  it('trifft die Stände im Takt und mittelt dazwischen, wie der Browser die Animation abspielt', () => {
    expect(poseAt(path, 0)).toEqual(path[0])
    expect(poseAt(path, ms).f).toBeCloseTo(0.2)
    expect(poseAt(path, ms * 1.5).f).toBeCloseTo(0.6)
    expect(poseAt(path, ms * 1.5).lift).toBeCloseTo(0.2)
  })

  it('bleibt am Ende stehen', () => {
    expect(poseAt(path, glideMs(path) + 500)).toEqual(path[2])
    expect(poseAt(path, -10)).toEqual(path[0])
  })
})
