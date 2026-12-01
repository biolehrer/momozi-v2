// Abschluss einer Einheit (components/momo/UnitBrush.svelte): Momo hüpft vom Rand neben ein Blatt mit 田字格, schnippt
// mit seinem Pinselschwanz für jeden Strich einen Tuschetropfen aufs Blatt, und der Strich zieht sich (Strichfolge aus
// hanzi-writer-data). Dann hüpft er auf den Rand des Blatts, stempelt das Siegel der Einheit und setzt sich wieder.
// Alles ist eine reine Funktion der Zeit: `brushPlan` legt die Ereignisse fest, `brushFrame` liefert das Bild zu einem
// Zeitpunkt. So lässt sich die Animation überspringen (Endbild), ohne Bewegung zeigen und testen.

export type Pt = readonly [number, number]

/** Strichdaten eines Zeichens (hanzi-writer-data): Umrisse als SVG-Pfade und Mittellinien, 1024er Raster, y nach oben */
export interface StrokeData {
  strokes: string[]
  medians: [number, number][][]
}

export function isStrokeData(x: unknown): x is StrokeData {
  const d = x as Partial<StrokeData> | null
  return (
    !!d &&
    Array.isArray(d.strokes) &&
    Array.isArray(d.medians) &&
    d.strokes.length > 0 &&
    d.strokes.length === d.medians.length &&
    d.medians.every((m) => Array.isArray(m) && m.length >= 2)
  )
}

// Punkte in Momos Bild (120er Raster, lib/momo/figure.ts), als Anteil seiner Größe: die Schwanzspitze in der Pose
// „erklaert“ (der Schwanz zeigt dort nach links, zum Blatt) und die Füße
export const TIP: Pt = [6.6 / 120, 50.6 / 120]
export const FEET: Pt = [0.5, 0.95]
/** Drehpunkte für Schwanz und Arm in Momos Bild (wie in MomoLayer.svelte) */
export const TAIL_PIVOT: Pt = [36, 106]
export const ARM_PIVOT: Pt = [80, 80]

/** Strichband: so weit vor dem Anfang der Mittellinie beginnen, dass auch der Strichkopf ganz gefüllt wird */
export const EXT = 90
const EXT_END = 24

/** Maße der Bühne in Pixeln: Blatt (Zeichenkästchen S, dazu rechts ein Rand für das Siegel), Momo M, Siegel Z */
export interface Stage {
  /** Breite der Bühne */
  W: number
  /** Höhe der Bühne (Blatt und Zeile darunter) */
  h: number
  /** Kantenlänge des Zeichenkästchens */
  S: number
  /** Momos Größe */
  M: number
  /** Siegel */
  Z: number
  /** linke obere Ecke des Blatts */
  sx: number
  sy: number
  /** Breite des Blatts (Kästchen und Rand) */
  sheetW: number
  /** Mitte des Siegels */
  seal: Pt
  /** Momos Platz rechts neben dem Blatt (linke obere Ecke seines Bilds) */
  seat: Pt
}

/** größtes Zeichenkästchen */
export const MAX_SHEET = 232

/** Bühne für eine Fläche von `width` × `height` Pixeln: so groß, wie beides erlaubt (Kästchen höchstens MAX_SHEET) */
export function brushStage(width: number, height: number): Stage {
  const S = Math.max(40, Math.floor(Math.min((width - 8) / 1.72, (height - 32) / 1.19, MAX_SHEET)))
  const M = Math.round(S * 0.42)
  const sheetW = Math.round(S * 1.3)
  const Z = Math.round(S * 0.26)
  const sx = Math.round((width - (sheetW + M * 0.9)) / 2)
  const sy = Math.round(M * 0.45)
  return {
    W: width,
    h: sy + S + 30,
    S,
    M,
    Z,
    sx,
    sy,
    sheetW,
    seal: [sx + S + (sheetW - S) / 2, sy + S - Z * 0.66],
    seat: [sx + sheetW - M * 0.12, sy + S - M * 0.86],
  }
}

/** Länge eines Linienzugs */
export function polyLength(pts: readonly Pt[]): number {
  let L = 0
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return L
}

/** Punkt nach der Strecke `s` auf einem Linienzug (davor der Anfang, danach das Ende) */
export function pointAt(pts: readonly Pt[], s: number): Pt {
  if (s <= 0) return pts[0]
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    if (s <= d && d > 0) {
      const f = s / d
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]
    }
    s -= d
  }
  return pts[pts.length - 1]
}

/** Linienzug an beiden Enden in seiner Richtung verlängert */
export function extendLine(pts: readonly Pt[], back: number, forward: number): Pt[] {
  const [a, b] = pts
  const da = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const y = pts[pts.length - 1]
  const z = pts[pts.length - 2]
  const dz = Math.hypot(y[0] - z[0], y[1] - z[1]) || 1
  return [
    [a[0] - ((b[0] - a[0]) / da) * back, a[1] - ((b[1] - a[1]) / da) * back],
    ...pts,
    [y[0] + ((y[0] - z[0]) / dz) * forward, y[1] + ((y[1] - z[1]) / dz) * forward],
  ]
}

/**
 * Je Strich ein breites Band entlang der verlängerten Mittellinie (im 1024er Raster, y nach oben), auf den Umriss des
 * Strichs beschnitten: Über die Strichlänge (stroke-dashoffset) wächst der Strich von seinem Anfang zum Ende.
 */
export function strokeBands(data: StrokeData): { outline: string; band: string; length: number }[] {
  return data.medians.map((m, i) => {
    const e = extendLine(m, EXT, EXT_END)
    return { outline: data.strokes[i], band: `M${e.map((p) => `${p[0]} ${p[1]}`).join('L')}`, length: polyLength(e) }
  })
}

export type BrushEvent =
  | { k: 'move'; t0: number; t1: number; a: Pt; b: Pt; hh: number; land?: number }
  | { k: 'flick' | 'drop' | 'stroke'; i: number; t0: number; t1: number }
  | { k: 'stamp'; t0: number; t1: number }
  | { k: 'cap' | 'pose'; t0: number }

export interface BrushPlan {
  events: BrushEvent[]
  /** Dauer in ms: danach steht das Endbild */
  end: number
  /** Anfang jedes Strichs auf der Bühne (dorthin fliegt der Tropfen) */
  starts: Pt[]
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x, 0, 1))

/** Momos Bild so, dass seine Füße auf Punkt p stehen */
const feetAt = (p: Pt, M: number): Pt => [p[0] - FEET[0] * M, p[1] - FEET[1] * M]

/**
 * Ablauf: Momo hüpft von unten auf seinen Platz (0,56 s). Je Strich schnippt er (Schwanz und Arm), ein Tropfen fliegt
 * zum Anfang des Strichs, dann zieht sich der Strich; alle Striche zusammen gut 1,3 bis 1,9 s, je nach Zahl der Striche,
 * jeder nach seiner Länge. Dann freut er sich, hüpft auf das Siegel (stempelt) und zurück. Insgesamt etwa 3 bis 3,8 s.
 * Die Zeiten hängen nur von den Strichen ab, nicht von der Größe der Bühne.
 */
export function brushPlan(data: StrokeData, G: Stage): BrushPlan {
  const px = (p: Pt): Pt => [G.sx + (p[0] * G.S) / 1024, G.sy + ((900 - p[1]) * G.S) / 1024]
  const lines = data.medians.map((m) => {
    const e = extendLine(m, EXT, EXT_END)
    return { med: m, length: polyLength(e) }
  })
  const n = lines.length
  const total = lines.reduce((a, s) => a + s.length, 0) || 1
  const events: BrushEvent[] = []
  events.push({ k: 'move', t0: 0, t1: 560, a: [G.seat[0] + G.M * 0.3, G.h + G.M * 0.6], b: G.seat, hh: G.S * 0.28, land: 1 })
  let t = 680
  const span = clamp(900 + 90 * n, 1350, 1900)
  const gap = 40
  lines.forEach((s, i) => {
    const dur = clamp(((span - gap * (n - 1)) * s.length) / total, 130, 400)
    events.push({ k: 'flick', i, t0: t - 150, t1: t + 30 })
    events.push({ k: 'drop', i, t0: t - 120, t1: t })
    events.push({ k: 'stroke', i, t0: t, t1: t + dur })
    t += dur + gap
  })
  t += 40
  const onSeal = feetAt(G.seal, G.M)
  events.push({ k: 'pose', t0: t })
  events.push({ k: 'move', t0: t, t1: t + 300, a: G.seat, b: onSeal, hh: G.S * 0.3 })
  t += 300
  events.push({ k: 'stamp', t0: t, t1: t + 170 })
  events.push({ k: 'cap', t0: t - 200 })
  t += 170
  events.push({ k: 'move', t0: t, t1: t + 300, a: onSeal, b: G.seat, hh: G.S * 0.2, land: 1 })
  t += 300
  return { events, end: t + 200, starts: lines.map((s) => px(s.med[0])) }
}

export interface BrushFrame {
  /** wie weit jeder Strich gezogen ist, 0 bis 1 */
  strokes: number[]
  pose: 'erklaert' | 'freut'
  /** Siegel: 0 unsichtbar, 1 fest aufgedrückt */
  seal: number
  /** Zeile unter dem Blatt (Lesung und Bedeutung): Deckkraft */
  caption: number
  /** Drehung von Schwanz und Arm in Grad (Schnippen) */
  tail: number
  arm: number
  /** fliegender Tuschetropfen */
  drop: { x: number; y: number; opacity: number; scale: number } | null
  /** Momo: linke obere Ecke seines Bilds, Neigung in Grad, Stauchung beim Landen und Stempeln */
  box: Pt
  rot: number
  sx: number
  sy: number
}

/** Das Bild zur Zeit t (ms, ab 0; ab `plan.end` das Endbild) */
export function brushFrame(plan: BrushPlan, G: Stage, t: number): BrushFrame {
  const f: BrushFrame = {
    strokes: plan.starts.map(() => 0),
    pose: 'erklaert',
    seal: 0,
    caption: 0,
    tail: 0,
    arm: 0,
    drop: null,
    box: G.seat,
    rot: 0,
    sx: 1,
    sy: 1,
  }
  // Momos Platz aus den Sprüngen: vor dem ersten am Start, danach am Ziel des letzten
  let placed = false
  for (const e of plan.events) {
    if (e.k !== 'move') continue
    if (t < e.t0) {
      if (!placed) f.box = e.a
      break
    }
    placed = true
    if (t <= e.t1) {
      const q = (t - e.t0) / (e.t1 - e.t0)
      f.box = [e.a[0] + (e.b[0] - e.a[0]) * q, e.a[1] + (e.b[1] - e.a[1]) * q - e.hh * 4 * q * (1 - q)]
      f.rot = clamp(((e.b[0] - e.a[0]) / (e.t1 - e.t0)) * 6, -10, 10) * Math.sin(Math.PI * q)
      break
    }
    f.box = e.b
  }
  for (const e of plan.events) {
    if (e.k === 'stroke') f.strokes[e.i] = t < e.t0 ? 0 : ease((t - e.t0) / (e.t1 - e.t0))
    else if (e.k === 'stamp' && t >= e.t0) {
      const q = (t - e.t0) / (e.t1 - e.t0)
      f.seal = clamp((t - e.t0) / 220, 0, 1)
      if (q <= 1) {
        const a = Math.sin(Math.PI * q)
        f.sx = 1 + 0.12 * a
        f.sy = 1 - 0.14 * a
      }
    } else if (e.k === 'cap' && t >= e.t0) f.caption = clamp((t - e.t0) / 300, 0, 1)
    else if (e.k === 'pose' && t >= e.t0) f.pose = 'freut'
    else if (e.k === 'flick' && t >= e.t0 && t <= e.t1) {
      const a = Math.sin((Math.PI * (t - e.t0)) / (e.t1 - e.t0))
      f.tail = -16 * a
      f.arm = -12 * a
    } else if (e.k === 'drop' && t >= e.t0 && t <= e.t1) {
      const q = (t - e.t0) / (e.t1 - e.t0)
      const a: Pt = [G.seat[0] + TIP[0] * G.M, G.seat[1] + TIP[1] * G.M]
      const b = plan.starts[e.i]
      f.drop = {
        x: a[0] + (b[0] - a[0]) * q,
        y: a[1] + (b[1] - a[1]) * q - G.S * 0.35 * 4 * q * (1 - q),
        opacity: q < 0.85 ? 1 : (1 - q) / 0.15,
        scale: 1 - 0.35 * q,
      }
    } else if (e.k === 'move' && e.land && t >= e.t1 && t <= e.t1 + 150) {
      const a = Math.sin((Math.PI * (t - e.t1)) / 150) * e.land
      f.sx = 1 + 0.07 * a
      f.sy = 1 - 0.08 * a
    }
  }
  return f
}

/** CSS-Transform für Momos Bild (Ursprung oben links, Größe M): Platz, Neigung um die Schwanzspitze, Stauchung an den Füßen */
export function momoTransform(f: BrushFrame, M: number): string {
  const ax = TIP[0] * M
  const ay = TIP[1] * M
  const fx = FEET[0] * M
  const fy = FEET[1] * M
  const n = (x: number, d = 1) => Number(x.toFixed(d))
  return (
    `translate(${n(f.box[0])}px,${n(f.box[1])}px) translate(${n(ax)}px,${n(ay)}px) rotate(${n(f.rot, 2)}deg) ` +
    `translate(${n(-ax)}px,${n(-ay)}px) translate(${n(fx)}px,${n(fy)}px) scale(${n(f.sx, 3)},${n(f.sy, 3)}) translate(${n(-fx)}px,${n(-fy)}px)`
  )
}
