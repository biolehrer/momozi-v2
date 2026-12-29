// Landschaften der acht HSK-1-Rollen (Lenas erste Wochen in China), gemalt wie eine Querrolle: oben Gipfel mit
// Pinselspuren, Tempel, Dörfer und Bäume in den Lücken zwischen den Stationen, in der Mitte Nebel, unten ein Ufer, eine
// Wiese oder eine Gasse mit kleinen Leuten. Die Bäume folgen den Mustern der Tuschmalerei: Kiefern mit Nadelfächern,
// Laubbäume aus Tupfen (点叶), Weiden mit hängenden Ruten, Bambus mit Blättern in der Form von 个

import {
  add,
  archBridge,
  archMirror,
  between,
  circle,
  cloudStroke,
  crescent,
  crestAt,
  type Ctx,
  dagoba,
  f,
  foreBank,
  free,
  geese,
  type InkClass,
  kite,
  lantern,
  lowSpots,
  mist,
  mountains,
  type Peak,
  person,
  type Q,
  rect,
  roof,
  sky,
  smooth,
  swallow,
  clusterSpots,
} from './ink'
import { tube } from './scenery-hsk5-1'

export const SCENES_HSK1 = ['ankunft', 'zuhause', 'peking', 'reisfelder', 'tageslauf', 'wasserstadt', 'park', 'mauer'] as const
type Scene = (typeof SCENES_HSK1)[number]

/* --------------------------------------------------------------- Werkzeug --------------------------------------------------------------- */

/** Sammelbeutel: Formen je Klasse, am Ende in fester Folge gezeichnet (ein Pfad je Klasse statt Hunderter) */
export type Bag = Partial<Record<InkClass, string>>
export const put = (b: Bag, c: InkClass, d: string) => {
  if (d) b[c] = (b[c] ?? '') + d
}
export const BACK: InkClass[] = ['water', 'ripple', 'arch-far', 'roof', 'wall', 'arch', 'ground', 'leaf', 'inkfill', 'farline', 'twig', 'ink', 'blossom', 'accent', 'glow', 'snow']
export function emit(c: Ctx, b: Bag, order: InkClass[] = BACK) {
  for (const k of order) add(c.out, k, b[k] ?? '')
}

/** Nebelschleier um eine Stelle: weich auslaufendes Band (der Verlauf der Klasse `mist` blendet oben und unten aus) */
export function wisp(c: Ctx, x: number, y: number, w: number, h: number) {
  const ps: Q[] = [
    [x - w / 2, y],
    [x - w * 0.3, y - h * 0.5],
    [x, y - h * 0.55],
    [x + w * 0.3, y - h * 0.45],
    [x + w / 2, y],
    [x + w * 0.25, y + h * 0.5],
    [x - w * 0.25, y + h * 0.45],
  ]
  add(c.out, 'mist', smooth(ps))
}

/** Stamm als Schlauch: von (x, y) nach oben, leicht gekrümmt, unten breit */
export function trunk(x: number, y: number, h: number, w: number, lean: number, r: () => number, bend = 0.12): { d: string; top: { x: number; y: number }; at: (t: number) => { x: number; y: number } } {
  const pts: { x: number; y: number; w: number }[] = []
  const wob = (r() - 0.5) * h * bend
  for (let i = 0; i <= 5; i++) {
    const t = i / 5
    pts.push({ x: x + lean * h * t * 0.25 + Math.sin(t * Math.PI) * wob, y: y - h * t, w: w * (1 - t * 0.6) * (i === 0 ? 1.35 : 1) })
  }
  const at = (t: number) => {
    const k = Math.min(4.999, t * 5)
    const i = Math.floor(k)
    const u = k - i
    return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * u, y: pts[i].y + (pts[i + 1].y - pts[i].y) * u }
  }
  return { d: tube(pts), top: pts[5], at }
}

/**
 * Kiefer (松) wie in der Tuschmalerei: krummer Stamm mit Rindenschuppen, waagrechte Äste, an deren Enden flache Nadelpolster
 * mit Fächern aus Nadelstrichen. `far` zeichnet sie blass für die Ferne
 */
export function pine(b: Bag, x: number, y: number, h: number, r: () => number, lean = 1, far = false, snow = false) {
  const t = trunk(x, y, h, Math.max(2.2, h * 0.07), lean * 0.6, r, 0.3)
  put(b, far ? 'arch' : 'inkfill', t.d)
  if (!far) {
    let bark = ''
    for (let k = 0; k < Math.max(3, h / 14); k++) {
      const p = t.at(0.1 + r() * 0.6)
      bark += `M${f(p.x - h * 0.015)} ${f(p.y)} q${f(h * 0.015)} ${f(-h * 0.012)} ${f(h * 0.03)} 0`
    }
    put(b, 'ink', bark)
  }
  const n = 3 + Math.floor(r() * 3)
  let limbs = ''
  let pads = ''
  let needles = ''
  for (let i = 0; i < n; i++) {
    const tt = 0.42 + (i / n) * 0.58
    const p = t.at(Math.min(1, tt))
    const side = i === n - 1 ? lean : i % 2 ? 1 : -1
    const len = h * (0.36 - tt * 0.18) * (0.8 + r() * 0.5)
    const ex = p.x + side * len
    const ey = p.y - h * (0.02 + r() * 0.06)
    limbs += `M${f(p.x)} ${f(p.y)} q${f(side * len * 0.5)} ${f(h * 0.03)} ${f(ex - p.x)} ${f(ey - p.y)}`
    const pw = h * (0.2 - tt * 0.06) * (0.85 + r() * 0.35)
    const ph = pw * 0.34
    const cx = ex - side * pw * 0.15
    pads += smooth([
      [cx - pw, ey + ph * 0.1],
      [cx - pw * 0.6, ey - ph * 0.8],
      [cx - pw * 0.1, ey - ph * 1.1],
      [cx + pw * 0.5, ey - ph * 0.9],
      [cx + pw, ey + ph * 0.05],
      [cx + pw * 0.3, ey + ph * 0.45],
      [cx - pw * 0.5, ey + ph * 0.42],
    ])
    if (snow)
      put(b, 'snow', smooth([
        [cx - pw * 0.95, ey - ph * 0.2],
        [cx - pw * 0.55, ey - ph * 0.95],
        [cx, ey - ph * 1.2],
        [cx + pw * 0.55, ey - ph * 0.95],
        [cx + pw * 0.95, ey - ph * 0.15],
        [cx + pw * 0.3, ey - ph * 0.5],
        [cx - pw * 0.4, ey - ph * 0.55],
      ]))
    if (!far) {
      // Nadelfächer: kurze Striche strahlen von drei Punkten auf dem Polster aus
      for (let k = 0; k < 3; k++) {
        const fx = cx + (k - 1) * pw * 0.55
        const fy = ey - ph * 0.2
        for (let a = -2; a <= 2; a++) {
          const ang = -Math.PI / 2 + a * 0.38
          const l = pw * (0.32 + r() * 0.12)
          needles += `M${f(fx)} ${f(fy + ph * 0.4)} l${f(Math.cos(ang) * l)} ${f(Math.sin(ang) * l)}`
        }
      }
    }
  }
  put(b, far ? 'farline' : 'ink', limbs)
  put(b, far ? 'arch' : 'inkfill', pads)
  put(b, 'twig', needles)
}

/** Laubbaum aus Tupfen (点叶): Stamm mit zwei, drei Ästen, Krone aus Ballen, darüber Blatttupfen in Gruppen, Schatten rechts unten */
export function dotTree(b: Bag, x: number, y: number, h: number, r: () => number, far = false, tint: InkClass = 'leaf') {
  const t = trunk(x, y, h * 0.55, Math.max(1.8, h * 0.06), (r() - 0.5) * 0.6, r)
  put(b, far ? 'arch' : 'inkfill', t.d)
  const cx = t.top.x
  const cy = y - h * 0.68
  const R = h * 0.34
  let limbs = ''
  for (const s of [-1, 1]) {
    const p = t.at(0.55 + r() * 0.3)
    limbs += `M${f(p.x)} ${f(p.y)} q${f(s * R * 0.3)} ${f(-R * 0.3)} ${f(s * R * 0.6)} ${f(-R * 0.55)}`
  }
  put(b, far ? 'farline' : 'ink', limbs)
  let crown = ''
  const balls = 4 + Math.floor(r() * 3)
  for (let k = 0; k < balls; k++) {
    const a = (k / balls) * Math.PI * 2 + r()
    const bx = cx + Math.cos(a) * R * 0.55
    const by = cy + Math.sin(a) * R * 0.38 - R * 0.1
    const br = R * (0.42 + r() * 0.2)
    crown += smooth([
      [bx - br, by + br * 0.2],
      [bx - br * 0.6, by - br * 0.7],
      [bx + br * 0.1, by - br],
      [bx + br * 0.8, by - br * 0.55],
      [bx + br, by + br * 0.25],
      [bx, by + br * 0.6],
    ])
  }
  put(b, far ? 'arch' : tint, crown)
  if (far) return
  // Tupfen: kleine schräge Blattflecken in Gruppen, dichter auf der Schattenseite
  let dots = ''
  for (let k = 0; k < 26 + h * 0.4; k++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * R * 0.95
    const px = cx + Math.cos(a) * d * 1.05 + (r() < 0.6 ? R * 0.15 : 0)
    const py = cy + Math.sin(a) * d * 0.75
    const s = R * (0.07 + r() * 0.05)
    dots += `M${f(px - s)} ${f(py)} q${f(s)} ${f(-s * 0.9)} ${f(s * 2)} ${f(-s * 0.2)} q${f(-s)} ${f(s * 0.9)} ${f(-s * 2)} ${f(s * 0.2)} Z`
  }
  put(b, 'inkfill', dots)
}

/** Blühender Baum (Pflaume, Pfirsich): knorriger Stamm, kantige Zweige, Blüten in Büscheln entlang der Zweige */
export function blossomTree(b: Bag, x: number, y: number, h: number, r: () => number, white = false) {
  const t = trunk(x, y, h * 0.45, Math.max(2, h * 0.07), (r() - 0.5) * 0.8, r, 0.4)
  put(b, 'inkfill', t.d)
  let wood = ''
  let bloom = ''
  let buds = ''
  const tips: { x: number; y: number }[] = []
  const grow = (x0: number, y0: number, a: number, len: number, depth: number) => {
    let px = x0
    let py = y0
    let d = `M${f(px)} ${f(py)}`
    const seg = 2 + Math.floor(r() * 2)
    for (let i = 0; i < seg; i++) {
      a += (r() - 0.5) * 0.7
      px += Math.cos(a) * (len / seg)
      py += Math.sin(a) * (len / seg)
      d += ` L${f(px)} ${f(py)}`
      if (depth > 0 && r() < 0.6) grow(px, py, a + (r() < 0.5 ? -0.7 : 0.7), len * 0.55, depth - 1)
    }
    wood += d
    tips.push({ x: px, y: py })
  }
  const top = t.top
  for (let k = 0; k < 4; k++) grow(top.x, top.y + h * 0.04 * k, -Math.PI / 2 + (k - 1.5) * 0.55 + (r() - 0.5) * 0.3, h * (0.32 + r() * 0.15), 2)
  put(b, 'ink', wood)
  for (const p of tips) {
    for (let k = 0; k < 4 + Math.floor(r() * 4); k++) {
      const bx = p.x + (r() - 0.5) * h * 0.12
      const by = p.y + (r() - 0.3) * h * 0.1
      const s = h * (0.014 + r() * 0.012)
      if (r() < 0.75) bloom += circle(bx, by, s)
      else buds += circle(bx, by, s * 0.55)
    }
  }
  put(b, white ? 'snow' : 'blossom', bloom)
  put(b, 'accent', buds)
}

/** Weide: schräger Stamm, ein paar Hauptäste, viele hängende Ruten bis weit nach unten */
export function willowTree(b: Bag, x: number, y: number, h: number, r: () => number, lean = 1) {
  const t = trunk(x, y, h * 0.5, Math.max(2, h * 0.06), lean * 0.5, r, 0.3)
  put(b, 'inkfill', t.d)
  let limbs = ''
  let rods = ''
  let rods2 = ''
  const crown: { x: number; y: number }[] = []
  for (let k = 0; k < 4; k++) {
    const p = t.at(0.7 + k * 0.08)
    const a = -Math.PI / 2 + (k - 1.5) * 0.5 + lean * 0.2
    const len = h * (0.22 + r() * 0.12)
    const ex = p.x + Math.cos(a) * len
    const ey = p.y + Math.sin(a) * len
    limbs += `M${f(p.x)} ${f(p.y)} Q${f(p.x + Math.cos(a) * len * 0.3)} ${f(ey)} ${f(ex)} ${f(ey)}`
    crown.push({ x: ex, y: ey })
  }
  put(b, 'ink', limbs)
  for (const c of crown) {
    for (let k = 0; k < 9; k++) {
      const sx = c.x + (k - 4) * h * 0.035 + (r() - 0.5) * h * 0.02
      const sy = c.y + Math.abs(k - 4) * h * 0.018
      const len = h * (0.3 + r() * 0.35)
      const sway = (r() - 0.5) * h * 0.06
      const d = `M${f(sx)} ${f(sy)} q${f(sway * 0.3 + (k - 4) * h * 0.012)} ${f(-h * 0.03)} ${f(sway + (k - 4) * h * 0.02)} ${f(len * 0.35)} t${f(sway * 0.5)} ${f(len * 0.65)}`
      if (k % 3 === 0) rods += d
      else rods2 += d
    }
  }
  put(b, 'ink', rods)
  put(b, 'twig', rods2)
}

/** Bambushain: Halme mit Knoten, Blätter in Gruppen wie das Zeichen 个 */
export function bambooGrove(b: Bag, x: number, y: number, h: number, r: () => number, n = 5) {
  let stems = ''
  let nodes = ''
  let leaves = ''
  for (let k = 0; k < n; k++) {
    const sx = x + (k - n / 2) * h * 0.06 + (r() - 0.5) * h * 0.03
    const sh = h * (0.6 + r() * 0.4)
    const lean = (r() - 0.5) * h * 0.12
    stems += `M${f(sx)} ${f(y)} q${f(lean * 0.2)} ${f(-sh * 0.5)} ${f(lean)} ${f(-sh)}`
    for (let j = 1; j < 6; j++) {
      const t = j / 6
      const nx = sx + lean * t * t
      const ny = y - sh * t
      nodes += `M${f(nx - 2)} ${f(ny)} h4`
      if (j >= 2) {
        // 个: drei Blätter von einem Punkt, schräg nach unten
        const dir = (j + k) % 2 ? 1 : -1
        for (let l = 0; l < 3; l++) {
          const tilt = 0.25 + l * 0.38 + (r() - 0.5) * 0.2
          const a = dir > 0 ? tilt : Math.PI - tilt
          const len = h * (0.08 + r() * 0.05)
          const ex = nx + Math.cos(a) * len
          const ey = ny + Math.sin(a) * len
          const mx = (nx + ex) / 2
          const my = (ny + ey) / 2
          const nxv = -(ey - ny) / len
          const nyv = (ex - nx) / len
          const wd = len * 0.12
          leaves += `M${f(nx)} ${f(ny)} Q${f(mx + nxv * wd)} ${f(my + nyv * wd)} ${f(ex)} ${f(ey)} Q${f(mx - nxv * wd)} ${f(my - nyv * wd)} ${f(nx)} ${f(ny)} Z`
        }
      }
    }
  }
  put(b, 'ink', stems)
  put(b, 'twig', nodes)
  put(b, 'inkfill', leaves)
}

/**
 * Dorfhaus: weiße Wand, Ziegeldach mit geschwungener Traufe und Firstlinie, Ziegelreihen, Tür und Gitterfenster. `far`
 * zeichnet nur Körper und Dach blass. Gibt die Traufhöhe zurück
 */
export function house(b: Bag, x: number, y: number, w: number, h: number, r: () => number, far = false, kind = 0): number {
  const eave = y - h
  const rh = h * (0.45 + r() * 0.15)
  put(b, far ? 'arch-far' : 'wall', rect(x, eave, w, h))
  const rf = roof(x + w / 2, eave + 1, w * 1.22, rh)
  put(b, 'roof', rf)
  if (far) return eave
  // Ziegelreihen und Firstlinie
  const ridge = `M${f(x - w * 0.05)} ${f(eave + 1 - rh - 1.5)} H${f(x + w * 1.05)} M${f(x - w * 0.05)} ${f(eave + 1 - rh - 1.5)} l-2 -3 M${f(x + w * 1.05)} ${f(eave + 1 - rh - 1.5)} l2 -3`
  put(b, 'ink', ridge)
  let tiles = ''
  for (let tx = x + w * 0.04; tx < x + w * 0.98; tx += Math.max(4, w * 0.11)) tiles += `M${f(tx)} ${f(eave - rh + 3)} V${f(eave - 2)}`
  put(b, 'twig', tiles)
  put(b, 'farline', `M${f(x)} ${f(y - 1)} H${f(x + w)}`)
  const door = kind % 3 === 1 ? 'accent' : 'inkfill'
  const dw = w * 0.16
  const dx = x + w * (kind % 2 ? 0.62 : 0.22)
  put(b, door, rect(dx, y - h * 0.62, dw, h * 0.62))
  // Gitterfenster
  const wx = x + w * (kind % 2 ? 0.2 : 0.6)
  const ww = w * 0.22
  const wy = y - h * 0.72
  const wh = h * 0.3
  put(b, 'inkfill', rect(wx, wy, ww, wh))
  put(b, 'wall', `M${f(wx + ww / 2)} ${f(wy)} V${f(wy + wh)} M${f(wx)} ${f(wy + wh / 2)} H${f(wx + ww)}`)
  return eave
}

/** Dorf aus drei bis sechs Häusern verschiedener Größe, versetzt, mit Bäumen dazwischen; y ist die Grundlinie */
export function village(b: Bag, cx: number, y: number, w: number, r: () => number, H: number, far = false, trees: 'laub' | 'bluete' | 'bambus' | 'none' = 'laub') {
  let x = cx - w / 2
  let k = 0
  while (x < cx + w / 2 - H * 0.04) {
    const hw = H * (far ? 0.07 + r() * 0.05 : 0.1 + r() * 0.07)
    const hh = hw * (0.55 + r() * 0.2)
    const dy = (r() - 0.5) * H * (far ? 0.01 : 0.015)
    if (trees !== 'none' && k % 2 === 1 && r() < 0.7) {
      const th = H * (far ? 0.11 : 0.18) * (0.8 + r() * 0.4)
      if (trees === 'bluete') blossomTree(b, x + hw * 0.2, y + dy, th, r)
      else if (trees === 'bambus' && !far) bambooGrove(b, x + hw * 0.2, y + dy, th * 1.2, r, 3)
      else dotTree(b, x + hw * 0.2, y + dy, th, r, far)
      x += hw * 0.35
    }
    house(b, x, y + dy, hw, hh, r, far, k)
    x += hw * (1.05 + r() * 0.25)
    k++
  }
}

/** Uferfelsen mit heller Deckfläche, dunkler Seite und Pinselspuren; dazu Moospunkte */
export function rock(b: Bag, x: number, y: number, w: number, r: () => number) {
  const h = w * (0.45 + r() * 0.3)
  const p: Q[] = [
    [x - w / 2, y, 1],
    [x - w * 0.42, y - h * 0.5, 1],
    [x - w * 0.15, y - h, 1],
    [x + w * 0.2, y - h * 0.88, 1],
    [x + w * 0.45, y - h * 0.4, 1],
    [x + w / 2, y, 1],
  ]
  put(b, 'arch', smooth(p))
  put(b, 'ground', smooth([p[1], p[2], p[3], [x + w * 0.05, y - h * 0.62, 1], [x - w * 0.3, y - h * 0.4, 1]]))
  put(b, 'inkfill', smooth([p[3], p[4], p[5], [x + w * 0.15, y, 1], [x + w * 0.1, y - h * 0.55, 1]]))
  put(b, 'farline', smooth(p) + `M${f(x - w * 0.25)} ${f(y - h * 0.45)} l${f(w * 0.06)} ${f(h * 0.4)} M${f(x - w * 0.02)} ${f(y - h * 0.6)} l${f(w * 0.04)} ${f(h * 0.5)}`)
  let moss = ''
  for (let k = 0; k < 4; k++) moss += `M${f(x - w * 0.3 + r() * w * 0.5)} ${f(y - h * (0.85 + r() * 0.1))} h1.5`
  put(b, 'twig', moss)
}

/** Boot mit Bambusverdeck (乌篷船) und stehendem Bootsmann mit Hut und langer Stange; y ist die Wasserlinie */
export function canopyBoat(b: Bag, x: number, y: number, s: number, dir: number) {
  const a = s / 2
  put(
    b,
    'inkfill',
    `M${f(x - a)} ${f(y - s * 0.1)} Q${f(x - a * 0.5)} ${f(y + s * 0.07)} ${f(x)} ${f(y + s * 0.07)} Q${f(x + a * 0.5)} ${f(y + s * 0.07)} ${f(x + a)} ${f(y - s * 0.12)} L${f(x + a * 0.9)} ${f(y - s * 0.03)} H${f(x - a * 0.88)} Z`,
  )
  // Verdeck aus zwei Bögen mit Rippen
  const c0 = x - dir * s * 0.08
  let ribs = ''
  for (const [o, w, hh] of [[-0.12, 0.22, 0.17], [0.11, 0.2, 0.14]] as const) {
    const cx = c0 + dir * s * o
    put(b, 'roof', `M${f(cx - s * w)} ${f(y - s * 0.03)} Q${f(cx)} ${f(y - s * (0.03 + hh * 2))} ${f(cx + s * w)} ${f(y - s * 0.03)} Z`)
    for (let k = -2; k <= 2; k++) ribs += `M${f(cx + k * s * w * 0.4)} ${f(y - s * 0.03)} L${f(cx + k * s * w * 0.3)} ${f(y - s * (0.03 + hh * 0.9))}`
  }
  put(b, 'farline', ribs)
  // Bootsmann am Heck
  const mx = x + dir * s * 0.38
  const my = y - s * 0.06
  put(b, 'inkfill', `M${f(mx - s * 0.035)} ${f(my)} L${f(mx - s * 0.03)} ${f(my - s * 0.2)} L${f(mx + s * 0.035)} ${f(my - s * 0.2)} L${f(mx + s * 0.04)} ${f(my)} Z`)
  put(b, 'inkfill', `M${f(mx - s * 0.07)} ${f(my - s * 0.22)} L${f(mx)} ${f(my - s * 0.27)} L${f(mx + s * 0.07)} ${f(my - s * 0.22)} Z`)
  put(b, 'ink', `M${f(mx + dir * s * 0.18)} ${f(y + s * 0.12)} L${f(mx - dir * s * 0.1)} ${f(my - s * 0.34)}`)
  put(b, 'ripple', `M${f(x - a * 0.8)} ${f(y + s * 0.12)} h${f(s * 0.5)} M${f(x - a * 0.2)} ${f(y + s * 0.17)} h${f(s * 0.6)}`)
}

/** Tempelanlage am Hang: Mauer mit Ziegelkappe, Haupthalle mit Doppeldach, seitliche Hallen, Kiefern; y ist der Boden */
export function temple(b: Bag, cx: number, y: number, w: number, r: () => number) {
  const wh = w * 0.06
  put(b, 'arch-far', rect(cx - w / 2, y - wh, w, wh))
  put(b, 'roof', rect(cx - w / 2 - 1, y - wh - 2, w + 2, 2.5))
  const hw = w * 0.34
  const hh = w * 0.11
  put(b, 'arch-far', rect(cx - hw / 2, y - wh - hh, hw, hh))
  put(b, 'roof', roof(cx, y - wh - hh + 1, hw * 1.35, w * 0.08) + roof(cx, y - wh - hh - w * 0.07, hw * 0.95, w * 0.07))
  let cols = ''
  for (let k = 1; k < 6; k++) cols += rect(cx - hw / 2 + (hw / 6) * k - 0.6, y - wh - hh * 0.85, 1.2, hh * 0.85)
  put(b, 'roof', cols)
  for (const s of [-1, 1]) {
    const sx = cx + s * w * 0.32
    put(b, 'arch-far', rect(sx - w * 0.09, y - wh - w * 0.06, w * 0.18, w * 0.06))
    put(b, 'roof', roof(sx, y - wh - w * 0.06 + 1, w * 0.26, w * 0.05))
  }
  pine(b, cx - w * 0.5, y, w * 0.3, r, -1, true)
  pine(b, cx + w * 0.52, y, w * 0.26, r, 1, true)
}

/* ----------------------------------------------------------------- Rollen ----------------------------------------------------------------- */

/** Einheit 1, Ankunft: Frühling am See, Ehrentor vor einem Tempel am Hang, Pagode, Dörfer mit blühenden Bäumen, Lena kommt an */
function ankunft(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.12 + 150)
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.12, vary: 0.08, wide: [1.1, 1.8], gap: [-0.3, 0.2], shoulders: 2 })
  const hill = mountains(c, 'far', 'sanft', { base: 0.5, top: 0.2, vary: 0.1, wide: [0.7, 1.2], gap: [0.1, 0.9], shoulders: 2 })
  const back: Bag = {}
  // Tempel hinter dem Ehrentor, die Pagode auf ihrem eigenen Hügel
  const tx = between(c, W * 0.4)
  temple(back, tx, H * 0.43, H * 0.62, r)
  const px = between(c, W * 0.76)
  const py = crestAt(hill, H * 0.5, px, 'sanft')
  emit(c, back, ['arch', 'farline', 'arch-far', 'roof'])
  add(out, 'arch-far', pagodaFine(px, Math.min(py + 4, H * 0.44), H * 0.11, 7))
  // Dörfer in den Lücken, mit blühenden Bäumen
  const vil: Bag = {}
  for (const fx of [0.14, 0.58, 0.93]) village(vil, between(c, W * fx), H * 0.45, H * 0.6, r, H, true, 'bluete')
  emit(c, vil, ['arch', 'farline', 'arch-far', 'roof'])
  mist(c, 0.38, 0.2)
  add(out, 'arch-far', paifangFine(tx, H * 0.5, H * 0.3))
  for (let x = W * 0.3 + r() * 200; x < W - 200; x += 500 + r() * 400) wisp(c, x, H * (0.3 + r() * 0.08), H * (0.9 + r() * 0.6), H * 0.06)
  add(out, 'mid', smooth(midHills(c, 0.7, 0.04), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  foreBank(c, 'ufer')
  const low: Bag = {}
  const bx = between(c, W * 0.5, true)
  add(out, 'arch-far', archBridge(bx, H * 0.88, H * 0.5))
  add(out, 'ripple', archMirror(bx, H * 0.88, H * 0.5))
  const spots = lowSpots(c, 120, 330).filter((x) => Math.abs(x - bx) > H * 0.5)
  spots.forEach((x, i) => {
    if (i % 3 === 0) canopyBoat(low, x, H * 0.885, H * 0.2, i % 2 ? -1 : 1)
    else if (i % 3 === 1) blossomTree(low, x, H * 0.93, H * 0.3, r)
    else rock(low, x, H * 0.94, H * 0.12, r)
  })
  willowTree(low, 20, H * 0.95, H * 0.62, r, 1)
  willowTree(low, W - 50, H * 0.95, H * 0.58, r, -1)
  emit(c, low)
  // Lena mit Koffer am Ufer, nahe dem Anfang
  const lx = between(c, 260, true)
  if (free(c, lx, 26)) {
    const hand = person(c, lx, H * 0.09, 1, 'geh', H * 0.93)
    add(out, 'inkfill', rect(hand.x - H * 0.03, H * 0.93 - H * 0.032, H * 0.024, H * 0.03))
  }
  const pb: Bag = {}
  plumBough(pb, -6, H * 0.02, Math.min(260, H * 0.8), r)
  emit(c, pb, ['inkfill', 'ink', 'twig', 'blossom', 'accent'])
  add(out, 'bird', geese(W * 0.55, H * 0.1, 3) + swallow(W * 0.3, H * 0.2, H * 0.03) + swallow(W * 0.33, H * 0.25, H * 0.025, -1))
}

/** Pflaumenzweig von oben links ins Bild: kantige Äste in drei Ordnungen, Blüten und Knospen */
export function plumBough(b: Bag, x: number, y: number, len: number, r: () => number) {
  let wood = ''
  let twigs = ''
  let bloom = ''
  let buds = ''
  const go = (x0: number, y0: number, a: number, l: number, d: number) => {
    let px = x0
    let py = y0
    let s = `M${f(px)} ${f(py)}`
    for (let i = 0; i < 3; i++) {
      a += (r() - 0.5) * 0.6
      px += Math.cos(a) * l / 3
      py += Math.sin(a) * l / 3
      s += ` L${f(px)} ${f(py)}`
      if (d > 0 && r() < 0.7) go(px, py, a + (r() < 0.5 ? 0.8 : -0.5), l * 0.5, d - 1)
      if (r() < 0.6) {
        const s2 = len * (0.016 + r() * 0.012)
        if (r() < 0.7) bloom += circle(px + (r() - 0.5) * 6, py + (r() - 0.5) * 6, s2)
        else buds += circle(px, py, s2 * 0.6)
      }
    }
    if (d >= 2) wood += s
    else twigs += s
  }
  go(x, y, 0.35, len, 2)
  go(x, y + len * 0.1, 0.7, len * 0.6, 1)
  // der alte Ast selbst als Fläche: dick am Rand, schnell dünner
  const js: { x: number; y: number; w: number }[] = []
  for (let i = 0; i <= 4; i++) js.push({ x: x + len * 0.12 * i, y: y + len * (0.05 * i + (i % 2) * 0.03), w: len * 0.05 * (1 - i * 0.2) })
  b.inkfill = (b.inkfill ?? '') + tube(js)
  b.ink = (b.ink ?? '') + wood
  b.twig = (b.twig ?? '') + twigs
  b.blossom = (b.blossom ?? '') + bloom
  b.accent = (b.accent ?? '') + buds
}

/** Ehrentor (牌坊) mit Steinsockeln, drei Dächern mit Firstzier und einer Tafel */
export function paifangFine(cx: number, y: number, w: number): string {
  const h = w * 0.62
  let d = ''
  for (const k of [-0.46, -0.18, 0.18, 0.46]) d += rect(cx + k * w - 1.8, y - h, 3.6, h) + rect(cx + k * w - 3.5, y - h * 0.12, 7, h * 0.12)
  d += rect(cx - w * 0.5, y - h * 0.8, w, 2.6)
  d += rect(cx - w * 0.5, y - h * 0.98, w, 4)
  d += rect(cx - w * 0.08, y - h * 0.94, w * 0.16, h * 0.13)
  d += roof(cx, y - h - 2, w * 0.44, w * 0.15)
  d += roof(cx - w * 0.33, y - h + 3, w * 0.3, w * 0.11)
  d += roof(cx + w * 0.33, y - h + 3, w * 0.3, w * 0.11)
  return d
}

/** Pagode mit `n` Stockwerken, schlanker und mit aufgebogenen Traufen */
export function pagodaFine(cx: number, y: number, w: number, n: number): string {
  let d = rect(cx - w * 0.36, y - w * 0.12, w * 0.72, w * 0.12)
  let top = y - w * 0.12
  for (let i = 0; i < n; i++) {
    const k = 1 - i * (0.45 / n)
    const fh = w * (i === 0 ? 0.5 : 0.3) * k
    d += rect(cx - w * 0.24 * k, top - fh, w * 0.48 * k, fh)
    top -= fh
    d += roof(cx, top + 2, w * 0.9 * k, w * 0.16 * k)
    top -= w * 0.1 * k
  }
  d += rect(cx - 1, top - w * 0.45, 2, w * 0.45)
  for (let k = 0; k < 3; k++) d += circle(cx, top - w * (0.12 + k * 0.1), 1.6)
  return d
}

/** Linie der mittleren Hügel als Bildpunkte (sanft, lange Wellen) */
export function midHills(c: Ctx, base: number, amp: number): Q[] {
  const { W, H, r } = c
  const ps: Q[] = []
  for (let x = -40; x < W + 40; x += H * (0.6 + r() * 0.6)) ps.push([x, H * (base + (r() - 0.5) * 2 * amp)])
  ps.push([W + 40, H * base])
  return ps
}

/** drei verschiedene Höfe für Einheit 2: Hof mit Tor, Laternen und Hallen dahinter */
export function gateHome(b: Bag, c: Ctx, cx: number, w: number, y: number) {
  const { H, r } = c
  const x = cx - w / 2
  const wh = H * 0.065
  // Hallen hinter der Mauer, von leicht oben gesehen: zwei Dächer mit Firsten, ein Baum im Hof
  for (const [o, ww, hh] of [[-0.24, 0.42, 0.11], [0.25, 0.36, 0.09]] as const) {
    const hx = cx + w * o
    put(b, 'arch', rect(hx - w * ww * 0.42, y - wh - H * hh * 0.55, w * ww * 0.84, H * hh * 0.55))
    put(b, 'roof', roof(hx, y - wh - H * hh * 0.5, w * ww, H * hh * 0.55))
    put(b, 'ink', `M${f(hx - w * ww * 0.25)} ${f(y - wh - H * hh * 1.03)} H${f(hx + w * ww * 0.25)}`)
  }
  dotTree(b, cx + w * 0.02, y - wh + 2, H * 0.22, r)
  // Hofmauer: grau, Ziegelkappe, Sockel, ein paar Ziegelstriche
  put(b, 'arch', rect(x, y - wh, w, wh))
  put(b, 'roof', rect(x - 2, y - wh - 3, w + 4, 3.5))
  put(b, 'ground', rect(x, y - H * 0.012, w, H * 0.012))
  let brick = ''
  for (let k = 0; k < 8; k++) {
    const bx = x + r() * w
    const by = y - wh * (0.3 + r() * 0.5)
    brick += `M${f(bx)} ${f(by)} h${f(H * 0.025)} M${f(bx + H * 0.012)} ${f(by + 4)} h${f(H * 0.025)}`
  }
  put(b, 'farline', brick)
  // Tor mit eigenem Dach, roten Flügeln, Türklopfern, Steintrommeln und Laternen
  const gw = w * 0.16
  const gh = wh * 1.5
  put(b, 'arch', rect(cx - gw / 2, y - gh, gw, gh))
  put(b, 'roof', roof(cx, y - gh + 1, gw * 1.6, H * 0.045))
  put(b, 'accent', rect(cx - gw * 0.36, y - gh * 0.78, gw * 0.34, gh * 0.78) + rect(cx + gw * 0.02, y - gh * 0.78, gw * 0.34, gh * 0.78))
  put(b, 'glow', circle(cx - gw * 0.08, y - gh * 0.42, 1.3) + circle(cx + gw * 0.08, y - gh * 0.42, 1.3))
  put(b, 'arch', circle(cx - gw * 0.62, y - H * 0.012, H * 0.012) + circle(cx + gw * 0.62, y - H * 0.012, H * 0.012))
  for (const k of [-1, 1]) {
    const l = lantern(cx + k * gw * 0.75, y - gh * 0.92, H * 0.02)
    put(b, 'ink', l.cord)
    put(b, 'accent', l.body)
  }
}

function moonGateHome(b: Bag, c: Ctx, cx: number, w: number, y: number) {
  const { H, r } = c
  const h = H * 0.1
  const x = cx - w / 2
  // Kakibaum hinter der Mauer
  const tx = cx - w * 0.28
  const tb: Bag = {}
  dotTree(tb, tx, y - h, H * 0.26, r, false, 'leaf')
  let fruit = ''
  for (let k = 0; k < 9; k++) fruit += circle(tx - H * 0.06 + r() * H * 0.12, y - h - H * (0.1 + r() * 0.08), 1.8)
  Object.entries(tb).forEach(([k, v]) => put(b, k as InkClass, v))
  put(b, 'accent', fruit)
  put(b, 'roof', roof(cx + w * 0.2, y - h - 1, w * 0.5, h * 0.55))
  put(b, 'wall', rect(x, y - h, w, h))
  put(b, 'roof', roof(cx, y - h + 1, w * 1.04, H * 0.022))
  // Zierfenster (漏窗) mit Gitter
  let lat = ''
  for (const k of [0.16, 0.32, 0.86]) {
    const lx = x + w * k
    const R = h * 0.2
    const ly = y - h * 0.55
    put(b, 'arch', circle(lx, ly, R))
    lat += `M${f(lx - R)} ${f(ly)} H${f(lx + R)} M${f(lx)} ${f(ly - R)} V${f(ly + R)} M${f(lx - R * 0.7)} ${f(ly - R * 0.7)} L${f(lx + R * 0.7)} ${f(ly + R * 0.7)} M${f(lx + R * 0.7)} ${f(ly - R * 0.7)} L${f(lx - R * 0.7)} ${f(ly + R * 0.7)}`
  }
  put(b, 'wall', lat)

  const gr = h * 0.42
  put(b, 'ground', circle(cx + w * 0.08, y - gr - 1, gr))
  put(b, 'farline', circle(cx + w * 0.08, y - gr - 1, gr))
  // Blick durch das Mondtor: ein Bambusbüschel im Hof
  put(b, 'twig', `M${f(cx + w * 0.06)} ${f(y - 2)} v${f(-gr * 1.5)} M${f(cx + w * 0.1)} ${f(y - 2)} v${f(-gr * 1.3)}`)
}

function farmHome(b: Bag, c: Ctx, cx: number, w: number, y: number) {
  const { H, r } = c
  const e1 = house(b, cx - w * 0.42, y, w * 0.42, H * 0.1, r, false, 0)
  house(b, cx + w * 0.06, y, w * 0.3, H * 0.085, r, false, 1)
  // Schornstein mit Rauch
  const sx = cx - w * 0.42 + w * 0.42 * 0.8
  put(b, 'roof', rect(sx - 2, e1 - H * 0.07, 4, H * 0.05))
  put(b, 'twig', `M${f(sx)} ${f(e1 - H * 0.075)} q-6 -6 0 -12 t0 -12 t-2 -10`)
  // Bambuszaun mit Querlatte
  let fence = `M${f(cx + w * 0.38)} ${f(y - H * 0.03)} h${f(w * 0.3)}`
  for (let xx = cx + w * 0.39; xx < cx + w * 0.68; xx += 5) fence += ` M${f(xx)} ${f(y)} v${f(-H * 0.045)}`
  put(b, 'ink', fence)
  // Mais an der Traufe
  put(b, 'glow', rect(cx - w * 0.06, e1 + 2, 3, H * 0.03) + rect(cx - w * 0.1, e1 + 2, 3, H * 0.025))
}

/** Einheit 2, Zuhause: Dörfer am Hang mit Rauch, alte Kiefer auf dem Hügel, Bambus, unten drei verschiedene Höfe mit Familie */
function zuhause(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 80)
  mountains(c, 'far2', 'sanft', { base: 0.46, top: 0.18, vary: 0.06, wide: [1.2, 2], gap: [-0.4, 0.1], shoulders: 1 })
  const hill = mountains(c, 'far', 'sanft', { base: 0.5, top: 0.24, vary: 0.08, wide: [0.8, 1.3], gap: [0.2, 0.8], shoulders: 2 })
  const top: Bag = {}
  const mid = hill.filter((p) => p.x > W * 0.3 && p.x < W * 0.7).sort((a, b) => a.y - b.y)[0]
  if (mid) pine(top, mid.x, crestAt(hill, H * 0.5, mid.x, 'sanft') + 3, H * 0.26, r, -1)
  for (const fx of [0.2, 0.82]) village(top, between(c, W * fx), H * 0.45, H * 0.65, r, H, true)
  emit(c, top, ['arch', 'farline', 'arch-far', 'roof', 'inkfill', 'ink', 'twig'])
  let smoke = ''
  for (const fx of [0.2, 0.82]) {
    const sx = between(c, W * fx) + H * 0.05
    smoke += `M${f(sx)} ${f(H * 0.43)} q-8 -10 0 -20 t2 -18 t-4 -14`
  }
  add(out, 'twig', smoke)
  mist(c, 0.4, 0.2)
  add(out, 'mid', smooth(midHills(c, 0.68, 0.035), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  foreBank(c, 'wiese')
  const low: Bag = {}
  const kinds = [gateHome, moonGateHome, farmHome]
  const start = Math.floor(r() * 3)
  const homes: number[] = []
  ;[0.2, 0.5, 0.8].forEach((fx, i) => {
    const hx = between(c, W * fx, true)
    homes.push(hx)
    kinds[(start + i) % 3](low, c, hx, H * (1.0 + r() * 0.3), H * 0.965)
  })
  bambooGrove(low, 14, H * 0.98, H * 0.6, r, 6)
  bambooGrove(low, W - 40, H * 0.98, H * 0.56, r, 5)
  emit(c, low)
  // Familie vor den Höfen: Eltern mit Kind, Großmutter auf der Bank, Geschwister
  homes.forEach((hx, i) => {
    const fx = hx + H * (i % 2 ? -0.5 : 0.5)
    if (!free(c, fx, 24)) return
    if (i === 0) {
      person(c, fx, H * 0.095, -1, 'steh')
      person(c, fx + H * 0.06, H * 0.09, -1, 'steh')
      person(c, fx + H * 0.03, H * 0.055, -1, 'jubel')
    } else if (i === 1) {
      person(c, fx, H * 0.07, 1, 'sitz')
      add(out, 'ink', `M${f(fx - H * 0.03)} ${f(H * 0.975)} v${f(-H * 0.035)} h${f(H * 0.08)} v${f(H * 0.035)}`)
    } else {
      person(c, fx, H * 0.05, 1, 'lauf')
      person(c, fx + H * 0.07, H * 0.055, -1, 'jubel')
    }
  })
  add(out, 'bird', geese(W * 0.66, H * 0.12, 2) + swallow(W * 0.4, H * 0.22, H * 0.03))
}

/** Pfeilturm (箭楼) auf der Stadtmauer: mächtiger Sockel mit Torbogen, hoher Körper mit Reihen kleiner Fenster, Doppeldach */
export function arrowTower(b: Bag, cx: number, y: number, w: number) {
  const bh = w * 0.3
  const a = w * 0.08
  put(b, 'arch-far', `M${f(cx - w * 0.6)} ${f(y)} L${f(cx - w * 0.55)} ${f(y - bh)} H${f(cx + w * 0.55)} L${f(cx + w * 0.6)} ${f(y)} H${f(cx + a)} V${f(y - bh * 0.45)} A${f(a)} ${f(a)} 0 0 0 ${f(cx - a)} ${f(y - bh * 0.45)} V${f(y)} Z`)
  const t = y - bh
  const bw = w * 0.82
  const bodyH = w * 0.34
  put(b, 'arch-far', rect(cx - bw / 2, t - bodyH, bw, bodyH))
  let win = ''
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 9; k++) win += rect(cx - bw / 2 + bw * (0.07 + k * 0.1), t - bodyH + bodyH * (0.12 + row * 0.28), bw * 0.04, bodyH * 0.12)
  put(b, 'inkfill', win)
  put(b, 'roof', roof(cx, t - bodyH + 1, w * 1.05, w * 0.1) + rect(cx - bw * 0.42, t - bodyH - w * 0.16, bw * 0.84, w * 0.08) + roof(cx, t - bodyH - w * 0.15, w * 0.95, w * 0.12))
  put(b, 'farline', `M${f(cx - w * 0.6)} ${f(y - bh * 0.55)} H${f(cx - a * 1.6)} M${f(cx + a * 1.6)} ${f(y - bh * 0.55)} H${f(cx + w * 0.6)}`)
}

/** Einheit 3, Peking: Westberge, Stadtmauer mit Pfeilturm, Weiße Pagode im Park, Hofhäuser mit Bäumen, unten eine Gasse mit Leuten */
function peking(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 60)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.15, vary: 0.06, wide: [1.0, 1.6], gap: [-0.2, 0.3], shoulders: 2 })
  // Hügel mit der Weißen Pagode und einer Halle darunter, Kiefern am Hang
  const dx = between(c, W * 0.7)
  const pk: Bag = {}
  put(pk, 'far', `M${f(dx - H * 0.5)} ${f(H * 0.46)} Q${f(dx - H * 0.12)} ${f(H * 0.3)} ${f(dx)} ${f(H * 0.3)} Q${f(dx + H * 0.14)} ${f(H * 0.3)} ${f(dx + H * 0.5)} ${f(H * 0.46)} Z`)
  emit(c, pk, ['far'])
  const hl: Bag = {}
  for (const k of [-0.36, -0.22, 0.2, 0.34]) pine(hl, dx + k * H, H * (0.37 + Math.abs(k) * 0.12), H * 0.1, r, k < 0 ? -1 : 1, true)
  put(hl, 'arch-far', rect(dx - H * 0.08, H * 0.38, H * 0.16, H * 0.035))
  put(hl, 'roof', roof(dx, H * 0.382, H * 0.22, H * 0.035))
  emit(c, hl, ['arch', 'farline', 'arch-far', 'roof'])
  add(out, 'snow', dagoba(dx, H * 0.315, H * 0.1))
  add(out, 'farline', dagoba(dx, H * 0.315, H * 0.1))
  // Stadtmauer mit Zinnen und Wehrvorsprüngen, Pfeilturm, Eckturm am Ende
  let crenel = ''
  for (let x = 0; x < W; x += 9) crenel += rect(x, H * 0.43, 4, 3)
  let bast = ''
  for (let x = 120 + r() * 80; x < W; x += 260 + r() * 120) bast += rect(x, H * 0.425, 14, H * 0.08)
  add(out, 'arch-far', `M-20 ${f(H * 0.44)} H${f(W + 20)} V${f(H * 0.5)} H-20 Z` + crenel + bast)
  const tw: Bag = {}
  arrowTower(tw, between(c, W * 0.3), H * 0.47, H * 0.42)
  emit(c, tw, ['arch-far', 'farline', 'inkfill', 'roof'])
  mist(c, 0.44, 0.16)
  // Hofhäuser: graue Dächer mit Firsten, dazwischen Schnurbäume
  const hu: Bag = {}
  // in Gruppen wie Höfe um eine Gasse, mal näher, mal ferner, dazwischen Schnurbäume statt Dächer im Takt
  for (const p of clusterSpots(r, -10 + r() * 20, W, [H * 0.13, H * 0.2], [2, 5], [H * 0.25, H * 0.6])) {
    const y = H * (0.7 + p.dy * 0.025)
    const s = 0.8 + r() * 0.35
    put(hu, 'mid', roof(p.x, y, H * 0.17 * s, H * 0.045 * s))
    put(hu, 'farline', `M${f(p.x - H * 0.06 * s)} ${f(y - H * 0.045 * s)} H${f(p.x + H * 0.06 * s)}`)
    if (p.first || r() < 0.3) dotTree(hu, p.x - H * 0.09, y + 2, H * (0.12 + r() * 0.06), r, true)
  }
  emit(c, hu, ['arch', 'farline', 'mid'])
  add(out, 'mid', `M-20 ${f(H * 0.7)} H${f(W + 20)} V${f(H)} H-20 Z`)
  // Gasse: graue Ziegelmauer mit Toren, davor Leute, Fahrräder und Bäume
  const ln: Bag = {}
  const wy = H * 0.93
  put(ln, 'ground', `M-20 ${f(wy - H * 0.09)} H${f(W + 20)} V${f(wy)} H-20 Z`)
  put(ln, 'roof', `M-20 ${f(wy - H * 0.1)} H${f(W + 20)} v${f(H * 0.012)} H-20 Z`)
  let brick = `M-20 ${f(wy - H * 0.088)} H${f(W + 20)} M-20 ${f(wy - H * 0.012)} H${f(W + 20)}`
  for (let x = r() * 30; x < W; x += 40 + r() * 90) {
    const yy = wy - H * (0.015 + r() * 0.035)
    brick += `M${f(x)} ${f(yy)} h${f(H * 0.03)} M${f(x + H * 0.015)} ${f(yy + H * 0.012)} h${f(H * 0.03)}`
  }
  put(ln, 'farline', brick)
  put(ln, 'ground', `M-20 ${f(wy)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  const gates = lowSpots(c, 160, 420)
  gates.forEach((gx) => {
    put(ln, 'arch', rect(gx - H * 0.06, wy - H * 0.13, H * 0.12, H * 0.13))
    put(ln, 'roof', roof(gx, wy - H * 0.128, H * 0.2, H * 0.05))
    put(ln, 'accent', rect(gx - H * 0.04, wy - H * 0.1, H * 0.038, H * 0.1) + rect(gx + H * 0.002, wy - H * 0.1, H * 0.038, H * 0.1))
    put(ln, 'glow', circle(gx - H * 0.01, wy - H * 0.055, 1.3) + circle(gx + H * 0.012, wy - H * 0.055, 1.3))
    put(ln, 'arch', circle(gx - H * 0.08, wy - H * 0.014, H * 0.014) + circle(gx + H * 0.08, wy - H * 0.014, H * 0.014))
    const l = lantern(gx + H * 0.08, wy - H * 0.1, H * 0.018)
    put(ln, 'ink', l.cord)
    put(ln, 'accent', l.body)
  })
  const trees = lowSpots(c, 60, 300, 30).filter((x) => gates.every((g) => Math.abs(g - x) > H * 0.25))
  trees.forEach((tx, i) => dotTree(ln, tx, wy + H * 0.01, H * (0.28 + (i % 2) * 0.06), r))
  emit(c, ln)
  const ppl: number[] = []
  for (let x = 80 + r() * 80; x < W - 80; x += H * (0.55 + r() * 0.5)) if (gates.every((g) => Math.abs(g - x) > H * 0.14) && trees.every((t) => Math.abs(t - x) > H * 0.08)) ppl.push(x)
  ppl.forEach((x, i) => {
    if (i % 3 === 0) person(c, x, H * 0.09, i % 2 ? 1 : -1, 'geh')
    else if (i % 3 === 1) {
      person(c, x, H * 0.08, 1, 'sitz')
      person(c, x + H * 0.1, H * 0.08, -1, 'sitz')
      add(out, 'roof', rect(x + H * 0.02, H * 0.945, H * 0.05, H * 0.03))
    } else bikeRider(c, x, H * 0.1, i % 2 ? 1 : -1)
  })
  add(out, 'bird', geese(W * 0.5, H * 0.1, 4))
}

/** Radfahrer auf einem alten Fahrrad (Räder als Kreise, Rahmen als Striche) */
export function bikeRider(c: Ctx, x: number, s: number, dir: number) {
  const y = c.H * 0.975
  const R = s * 0.22
  const w1 = x - dir * s * 0.35
  const w2 = x + dir * s * 0.35
  add(c.out, 'ink', `M${f(w1 + R)} ${f(y - R)} A${f(R)} ${f(R)} 0 1 0 ${f(w1 - R)} ${f(y - R)} A${f(R)} ${f(R)} 0 1 0 ${f(w1 + R)} ${f(y - R)} M${f(w2 + R)} ${f(y - R)} A${f(R)} ${f(R)} 0 1 0 ${f(w2 - R)} ${f(y - R)} A${f(R)} ${f(R)} 0 1 0 ${f(w2 + R)} ${f(y - R)}`)
  add(c.out, 'ink', `M${f(w1)} ${f(y - R)} L${f(x)} ${f(y - R)} L${f(x - dir * s * 0.12)} ${f(y - s * 0.5)} M${f(x)} ${f(y - R)} L${f(w2 - dir * R * 0.4)} ${f(y - s * 0.52)} L${f(w2)} ${f(y - R)}`)
  person(c, x - dir * s * 0.1, s, dir, 'sitz', y - s * 0.42)
}

/** Einheit 4, Reisfelder: Karstkegel in Nebelschichten, Dorf mit Bambus am Fuß, Terrassen, Fluss mit Bambusfloß und Fischer */
function reisfelder(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 80 + r() * 80, 0.07)
  mountains(c, 'far2', 'karst', { base: 0.42, top: 0.08, vary: 0.12, wide: [0.4, 0.6], gap: [-0.25, 0.05], shoulders: 2 })
  for (let x = r() * 300; x < W; x += 400 + r() * 300) wisp(c, x, H * (0.3 + r() * 0.06), H * (1 + r()), H * 0.07)
  mountains(c, 'far', 'karst', { base: 0.5, top: 0.18, vary: 0.12, wide: [0.42, 0.66], gap: [0, 0.8], shoulders: 2, folds: true })
  const vb: Bag = {}
  for (const fx of [0.25, 0.6, 0.9]) village(vb, between(c, W * fx), H * 0.45, H * 0.55, r, H, true, 'bambus')
  emit(c, vb, ['arch', 'farline', 'arch-far', 'roof'])
  mist(c, 0.38, 0.22)
  add(out, 'mid', smooth(midHills(c, 0.72, 0.045), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  // Fluss unten mit Sandbänken, Floß und Fischer mit Kormoranen, Leute bei der Arbeit am Ufer
  foreBank(c, 'ufer')
  // Reisterrassen auf Hügeln am Ufer: Stufen als Bänder, das Wasser darin glänzt, junge Pflanzen als Punktreihen
  const tb: Bag = {}
  const terr = lowSpots(c, 200, 700, 60)
  for (const x of terr) terraceHill(tb, x, H * 0.93, H * (0.75 + r() * 0.3), H * 0.17, r)
  emit(c, tb, ['mid', 'ground', 'water', 'midline', 'farline', 'twig'])
  const low: Bag = {}
  const spots = lowSpots(c, 90, 300).filter((x) => terr.every((t) => Math.abs(t - x) > H * 0.45))
  spots.forEach((x, i) => {
    if (i % 3 === 0) raft(low, c, x, H * 0.88, H * 0.24, i % 2 ? -1 : 1)
    else if (i % 3 === 1) bambooGrove(low, x, H * 0.94, H * 0.36, r, 4)
    else canopyBoat(low, x, H * 0.885, H * 0.18, -1)
  })
  pine(low, 18, H * 0.94, H * 0.42, r, 1)
  bambooGrove(low, W - 40, H * 0.98, H * 0.5, r, 5)
  emit(c, low)
}

/** Hügel mit Reisterrassen: Stufen von unten nach oben schmaler, jede mit Wasserstreifen und Kante */
function terraceHill(b: Bag, cx: number, y: number, w: number, h: number, r: () => number) {
  put(b, 'mid', `M${f(cx - w / 2)} ${f(y)} Q${f(cx - w * 0.22)} ${f(y - h * 1.2)} ${f(cx)} ${f(y - h)} Q${f(cx + w * 0.25)} ${f(y - h * 1.1)} ${f(cx + w / 2)} ${f(y)} Z`)
  const n = 6
  let edges = ''
  let rice = ''
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n
    const yy = y - h * t * 0.92
    const ww = w * 0.5 * Math.sqrt(1 - t * 0.92)
    const sag = h * 0.06
    put(b, 'water', `M${f(cx - ww)} ${f(yy)} Q${f(cx)} ${f(yy - sag)} ${f(cx + ww)} ${f(yy)} L${f(cx + ww * 0.9)} ${f(yy + h * 0.07)} Q${f(cx)} ${f(yy - sag + h * 0.07)} ${f(cx - ww * 0.9)} ${f(yy + h * 0.07)} Z`)
    // Kante als gebrochener Pinselstrich
    let x0 = cx - ww
    while (x0 < cx + ww) {
      const x1 = Math.min(cx + ww, x0 + ww * (0.3 + r() * 0.5))
      const u0 = (x0 - cx) / ww
      const u1 = (x1 - cx) / ww
      edges += `M${f(x0)} ${f(yy - sag * 0.5 * (1 - u0 * u0))} Q${f((x0 + x1) / 2)} ${f(yy - sag * 0.5 * (1 - ((u0 + u1) / 2) ** 2) - sag * 0.2)} ${f(x1)} ${f(yy - sag * 0.5 * (1 - u1 * u1))}`
      x0 = x1 + ww * 0.06
    }
    if (k % 2 === 0) for (let px = cx - ww * 0.7; px < cx + ww * 0.7; px += h * 0.1) rice += `M${f(px)} ${f(yy + h * 0.05 - sag * 0.5 * (1 - ((px - cx) / ww) ** 2))} v-2.5`
  }
  put(b, 'farline', edges)
  put(b, 'twig', rice + edges)
}

/** Bambusfloß mit Fischer (Hut, Stange) und zwei Kormoranen; y ist die Wasserlinie */
function raft(b: Bag, c: Ctx, x: number, y: number, s: number, dir: number) {
  put(b, 'inkfill', `M${f(x - s * 0.5)} ${f(y - s * 0.03)} H${f(x + s * 0.5)} Q${f(x + s * 0.56)} ${f(y - s * 0.07)} ${f(x + s * 0.58)} ${f(y - s * 0.1)} L${f(x + s * 0.5)} ${f(y + s * 0.01)} H${f(x - s * 0.5)} Z`)
  let poles = ''
  for (let k = 0; k < 5; k++) poles += `M${f(x - s * 0.5)} ${f(y - s * 0.025 + k * s * 0.008)} H${f(x + s * 0.5)}`
  put(b, 'farline', poles)
  const mx = x - dir * s * 0.15
  put(b, 'inkfill', `M${f(mx - s * 0.03)} ${f(y - s * 0.03)} L${f(mx - s * 0.025)} ${f(y - s * 0.2)} L${f(mx + s * 0.03)} ${f(y - s * 0.2)} L${f(mx + s * 0.035)} ${f(y - s * 0.03)} Z`)
  put(b, 'inkfill', `M${f(mx - s * 0.075)} ${f(y - s * 0.21)} L${f(mx)} ${f(y - s * 0.26)} L${f(mx + s * 0.075)} ${f(y - s * 0.21)} Z`)
  put(b, 'ink', `M${f(mx + dir * s * 0.3)} ${f(y + s * 0.1)} L${f(mx - dir * s * 0.12)} ${f(y - s * 0.38)}`)
  for (const k of [0.2, 0.38]) {
    const bx = x + dir * s * k
    put(b, 'inkfill', smooth([[bx - s * 0.04, y - s * 0.04], [bx - s * 0.02, y - s * 0.1], [bx + dir * s * 0.02, y - s * 0.14], [bx + dir * s * 0.05, y - s * 0.13, 1], [bx + dir * s * 0.02, y - s * 0.09], [bx + s * 0.04, y - s * 0.04]]))
  }
  put(b, 'ripple', `M${f(x - s * 0.45)} ${f(y + s * 0.05)} h${f(s * 0.4)} M${f(x)} ${f(y + s * 0.08)} h${f(s * 0.45)}`)
  void c
}

/** Glocken- oder Trommelturm mit Säulen, Balustrade, Doppeldach; beim Trommelturm Trommeln zwischen den Säulen */
export function bellTower(b: Bag, cx: number, y: number, w: number, drum: boolean, lit: boolean) {
  const bh = w * 0.55
  const a = w * 0.1
  put(b, 'arch-far', `M${f(cx - w * 0.5)} ${f(y)} L${f(cx - w * 0.45)} ${f(y - bh)} H${f(cx + w * 0.45)} L${f(cx + w * 0.5)} ${f(y)} H${f(cx + a)} V${f(y - bh * 0.35)} A${f(a)} ${f(a)} 0 0 0 ${f(cx - a)} ${f(y - bh * 0.35)} V${f(y)} Z`)
  let brick = ''
  for (let yy = y - bh + 4; yy < y - 4; yy += 5) brick += `M${f(cx - w * 0.47)} ${f(yy)} H${f(cx - a * 1.4)} M${f(cx + a * 1.4)} ${f(yy)} H${f(cx + w * 0.47)}`
  put(b, 'farline', brick)
  const t = y - bh
  const hw = w * 0.66
  const hh = w * 0.2
  put(b, 'arch-far', rect(cx - hw / 2, t - hh, hw, hh))
  let cols = ''
  for (let k = 0; k <= 6; k++) cols += rect(cx - hw / 2 + (hw / 6) * k - 1, t - hh, 2, hh)
  put(b, 'roof', cols + rect(cx - hw / 2 - 2, t - 3, hw + 4, 3))
  if (drum) {
    let dr = ''
    for (let k = 0; k < 3; k++) dr += circle(cx - hw * 0.3 + k * hw * 0.3, t - hh * 0.5, hh * 0.26)
    put(b, 'accent', dr)
  } else put(b, 'inkfill', `M${f(cx - hh * 0.25)} ${f(t - hh * 0.2)} Q${f(cx)} ${f(t - hh * 0.95)} ${f(cx + hh * 0.25)} ${f(t - hh * 0.2)} Z`)
  if (lit) put(b, 'glow', rect(cx - hw * 0.4, t - hh * 0.75, hw * 0.8, hh * 0.5))
  put(b, 'roof', roof(cx, t - hh + 1, w * 0.92, w * 0.13) + rect(cx - w * 0.26, t - hh - w * 0.19, w * 0.52, w * 0.09) + roof(cx, t - hh - w * 0.18, w * 0.74, w * 0.16))
}

/** Einheit 5, Tageslauf: links Morgen mit Sonne und Taiji im Park, rechts Abend mit Mond, Sternen und Licht in den Fenstern */
function tageslauf(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M${f(W * 0.5)} 0 H${f(W + 20)} V${f(H * 0.55)} H${f(W * 0.5)} Z`)
  add(out, 'sun', circle(80, H * 0.24, Math.max(15, H * 0.05)))
  add(out, 'moon', crescent(W - 80, H * 0.14, Math.max(14, H * 0.05)))
  let stars = ''
  for (let x = W * 0.7; x < W - 20; x += 36 + r() * 50) stars += circle(x, H * (0.05 + r() * 0.22), 1.4)
  add(out, 'star', stars)
  for (let x = 220 + r() * 200; x < W * 0.6; x += 420 + r() * 300) add(out, 'cloud', cloudStroke(x, H * (0.1 + r() * 0.08), 60 + r() * 40))
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.17, vary: 0.08, wide: [1.0, 1.7], gap: [-0.3, 0.2], shoulders: 2 })
  mountains(c, 'far', 'sanft', { base: 0.5, top: 0.25, vary: 0.1, wide: [0.7, 1.1], gap: [0.2, 1.0], shoulders: 2 })
  // Altstadt um die beiden Türme: Dächer, Bäume, abends erleuchtete Fenster
  const town: Bag = {}
  // Häuser in Gruppen um die Türme, gestaffelt in der Tiefe, Bäume zwischen den Gruppen
  for (const p of clusterSpots(r, -20 + r() * 40, W, [H * 0.1, H * 0.15], [3, 6], [H * 0.2, H * 0.55])) {
    const x = p.x
    const by = H * (0.47 + p.dy * 0.02)
    const lit = x > W * 0.62 && r() < 0.7
    const w = H * (0.08 + r() * 0.06)
    const h = H * (0.035 + r() * 0.025)
    put(town, 'arch-far', rect(x, by - h, w, h))
    put(town, 'roof', roof(x + w / 2, by - h + 1, w * 1.2, h * 0.7))
    if (lit) put(town, 'glow', rect(x + w * 0.3, by - h * 0.7, w * 0.15, h * 0.35))
    if (p.first) dotTree(town, x - H * 0.05, by + 2, H * (0.09 + r() * 0.05), r, true)
    else if (r() < 0.2) dotTree(town, x + w * 1.1, by + 2, H * 0.08, r, true)
  }
  emit(c, town, ['arch', 'farline', 'arch-far', 'roof', 'glow'])
  const tw: Bag = {}
  bellTower(tw, between(c, W * 0.36), H * 0.47, H * 0.3, false, false)
  bellTower(tw, between(c, W * 0.62), H * 0.47, H * 0.34, true, true)
  emit(c, tw, ['arch-far', 'farline', 'roof', 'inkfill', 'accent', 'glow'])
  mist(c, 0.42, 0.18)
  add(out, 'mid', smooth(midHills(c, 0.7, 0.04), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  foreBank(c, 'wiese')
  // unten der Tag: morgens Taiji, mittags Leute unterwegs, abends Laternen an einem Imbiss
  const low: Bag = {}
  const spots = lowSpots(c, 80, 200, 30)
  willowTree(low, 14, H * 0.95, H * 0.55, r, 1)
  dotTree(low, W - 50, H * 0.96, H * 0.4, r)
  emit(c, low)
  spots.forEach((x, i) => {
    const t = x / W
    if (t < 0.35) {
      person(c, x, H * 0.09, 1, 'taiji')
      if (i % 2 === 0 && free(c, x + H * 0.1, 24)) person(c, x + H * 0.1, H * 0.085, 1, 'taiji')
    } else if (t < 0.65) person(c, x, H * 0.09, i % 2 ? 1 : -1, i % 3 ? 'geh' : 'trag')
    else {
      const sb: Bag = {}
      put(sb, 'roof', rect(x - H * 0.06, H * 0.975 - H * 0.05, H * 0.12, H * 0.05))
      put(sb, 'accent', `M${f(x - H * 0.08)} ${f(H * 0.975 - H * 0.07)} H${f(x + H * 0.08)} L${f(x + H * 0.065)} ${f(H * 0.975 - H * 0.05)} H${f(x - H * 0.065)} Z`)
      put(sb, 'glow', circle(x, H * 0.975 - H * 0.03, H * 0.012))
      const l = lantern(x + H * 0.07, H * 0.975 - H * 0.07, H * 0.014)
      put(sb, 'ink', l.cord + `M${f(x - H * 0.07)} ${f(H * 0.975)} v${f(-H * 0.07)} M${f(x + H * 0.07)} ${f(H * 0.975)} v${f(-H * 0.07)}`)
      put(sb, 'accent', l.body)
      emit(c, sb, ['roof', 'accent', 'glow', 'ink'])
      person(c, x + H * 0.11, H * 0.088, -1, 'steh')
    }
  })
  add(out, 'bird', geese(W * 0.26, H * 0.1, 3))
}

/** Einheit 6, Wasserstadt: Kanal mit zwei Häuserreihen, Pferdekopfgiebel, Fenster, Laternen, Bogenbrücke mit Leuten, Boote */
function wasserstadt(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 100 + r() * 100)
  mountains(c, 'far2', 'sanft', { base: 0.46, top: 0.24, vary: 0.06, wide: [1.4, 2.2], gap: [0, 0.6], shoulders: 2 })
  const fp = between(c, W * 0.8)
  add(out, 'arch-far', pagodaFine(fp, H * 0.42, H * 0.08, 6))
  mist(c, 0.4, 0.2)
  // hintere Reihe blass, dann die vordere am Wasser mit Fenstern, Türen, Laternen und Wäsche
  const rowB: Bag = {}
  for (let x = -20; x < W; ) {
    const w = H * (0.1 + r() * 0.1)
    const h = H * (0.06 + r() * 0.06)
    const y = H * (0.72 - r() * 0.02)
    if (r() < 0.3) {
      dotTree(rowB, x + w * 0.4, y, H * (0.16 + r() * 0.08), r, true)
      x += w * 0.7
      continue
    }
    if (r() < 0.4) {
      const top = y - h
      put(rowB, 'arch-far', `M${f(x)} ${f(y)} V${f(top + h * 0.15)} H${f(x + w * 0.2)} V${f(top)} H${f(x + w * 0.8)} V${f(top + h * 0.15)} H${f(x + w)} V${f(y)} Z`)
      put(rowB, 'roof', rect(x + w * 0.2 - 1, top - 2, w * 0.6 + 2, 2.5) + rect(x - 1, top + h * 0.15 - 2, w * 0.2 + 2, 2.5) + rect(x + w * 0.8 - 1, top + h * 0.15 - 2, w * 0.2 + 2, 2.5))
    } else house(rowB, x, y, w, h, r, true)
    x += w + H * (0.005 + r() * 0.03)
  }
  emit(c, rowB, ['arch', 'farline', 'arch-far', 'roof'])
  add(out, 'mid', smooth(midHills(c, 0.74, 0.02), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  const front: Bag = {}
  const bx = between(c, W * 0.5, true)
  const fy = H * 0.86
  for (let gx = r() * 60 - 30; gx < W; gx += H * (1.0 + r() * 0.5)) {
    let x = gx
    const n = 2 + Math.floor(r() * 3)
    for (let i = 0; i < n; i++) {
      const w = H * (0.17 + r() * 0.08)
      const h = H * (0.12 + r() * 0.07)
      if (Math.abs(x + w / 2 - bx) > H * 0.32) gableFine(front, x, fy, w, h, r)
      x += w + H * 0.012
    }
  }
  emit(c, front, ['wall', 'roof', 'inkfill', 'farline', 'ink', 'accent', 'twig'])
  // Kanal mit Spiegelungen
  add(out, 'water', `M-20 ${f(fy)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  let rip = ''
  for (let x = r() * 40; x < W; x += 24 + r() * 50) rip += `M${f(x)} ${f(fy + H * (0.02 + r() * 0.1))} h${f(H * (0.03 + r() * 0.06))}`
  add(out, 'ripple', rip)
  add(out, 'farline', `M-20 ${f(fy + 1)} H${f(W + 20)}`)
  const bridge: Bag = {}
  put(bridge, 'arch-far', archBridge(bx, H * 0.87, H * 0.55))
  put(bridge, 'ripple', archMirror(bx, H * 0.87, H * 0.55))
  emit(c, bridge, ['arch-far', 'ripple'])
  person(c, bx - H * 0.05, H * 0.06, 1, 'geh', H * 0.87 - H * 0.17)
  person(c, bx + H * 0.08, H * 0.055, -1, 'trag', H * 0.87 - H * 0.155)
  const boats: Bag = {}
  lowSpots(c, 140, 360).filter((x) => Math.abs(x - bx) > H * 0.4).forEach((x, i) => canopyBoat(boats, x, H * 0.935, H * 0.22, i % 2 ? -1 : 1))
  willowTree(boats, 16, H * 0.9, H * 0.55, r, 1)
  emit(c, boats)
}

/** Haus mit Pferdekopfgiebeln an einem Kanal: weiße Wand, Stufengiebel, Fenster mit Läden, Tür, Laterne, manchmal Wäsche */
export function gableFine(b: Bag, x: number, y: number, w: number, h: number, r: () => number) {
  const top = y - h
  const step = h * 0.13
  put(b, 'wall', `M${f(x)} ${f(y)} V${f(top + step)} H${f(x + w * 0.18)} V${f(top)} H${f(x + w * 0.82)} V${f(top + step)} H${f(x + w)} V${f(y)} Z`)
  put(b, 'roof', rect(x - 2, top + step - 2, w * 0.18 + 4, 3) + rect(x + w * 0.18 - 2, top - 2, w * 0.64 + 4, 3) + rect(x + w * 0.82 - 2, top + step - 2, w * 0.18 + 4, 3))
  put(b, 'roof', roof(x + w / 2, top + h * 0.38, w * 0.8, h * 0.14))
  const wy = top + h * 0.48
  let win = ''
  for (const k of [0.2, 0.62]) win += rect(x + w * k, wy, w * 0.16, h * 0.16)
  put(b, 'inkfill', win + rect(x + w * 0.44, y - h * 0.34, w * 0.13, h * 0.34))
  put(b, 'farline', `M${f(x)} ${f(y - h * 0.05)} H${f(x + w)}`)
  if (r() < 0.6) {
    const l = lantern(x + w * (r() < 0.5 ? 0.12 : 0.88), top + h * 0.45, h * 0.09)
    put(b, 'ink', l.cord)
    put(b, 'accent', l.body)
  }
  if (r() < 0.35) {
    const ly = top + h * 0.42
    put(b, 'ink', `M${f(x + w * 0.4)} ${f(ly)} H${f(x + w * 1.05)}`)
    let cl = ''
    for (let k = 0; k < 3; k++) cl += rect(x + w * (0.48 + k * 0.17), ly, w * 0.1, h * (0.08 + r() * 0.06))
    put(b, r() < 0.5 ? 'accent' : 'twig', cl)
  }
}

/** Einheit 7, Park: See mit Zickzackbrücke und Pavillon im Wasser, Lotus, Taihu-Steine, Drachen an Schnüren, am Ende Regen */
function park(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 60)
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.2, vary: 0.08, wide: [1.0, 1.6], gap: [-0.2, 0.3], shoulders: 2 })
  mountains(c, 'far', 'sanft', { base: 0.5, top: 0.27, vary: 0.08, wide: [0.7, 1.0], gap: [0.3, 1.1], shoulders: 1 })
  const hb: Bag = {}
  const pv = between(c, W * 0.34)
  put(hb, 'arch-far', pavilionFine(pv, H * 0.48, H * 0.22))
  for (const k of [-1, 1]) pine(hb, pv + k * H * 0.22, H * 0.49, H * 0.14, r, k, true)
  put(hb, 'arch-far', pagodaFine(between(c, W * 0.64), H * 0.46, H * 0.09, 5))
  emit(c, hb, ['arch', 'farline', 'arch-far'])
  mist(c, 0.42, 0.18)
  add(out, 'mid', smooth(midHills(c, 0.72, 0.03), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  // See
  const wy = H * 0.84
  add(out, 'water', `M-20 ${f(wy)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  add(out, 'farline', `M-20 ${f(wy)} H${f(W + 20)}`)
  let rip = ''
  for (let x = r() * 40; x < W; x += 30 + r() * 60) rip += `M${f(x)} ${f(wy + H * (0.02 + r() * 0.12))} h${f(H * (0.03 + r() * 0.05))}`
  add(out, 'ripple', rip)
  const low: Bag = {}
  // Pavillon im Wasser mit Zickzackbrücke
  const wp = between(c, W * 0.55, true)
  put(low, 'arch', pavilionFine(wp, H * 0.86, H * 0.2))
  let zz = ''
  let rail = ''
  let x0 = wp + H * 0.1
  let yy = H * 0.86
  for (let k = 0; k < 4; k++) {
    const x1 = x0 + H * 0.14
    const y1 = yy + (k % 2 ? -1 : 1) * H * 0.02
    zz += `M${f(x0)} ${f(yy)} L${f(x1)} ${f(y1)} L${f(x1)} ${f(y1 + 3)} L${f(x0)} ${f(yy + 3)} Z`
    rail += `M${f(x0)} ${f(yy - H * 0.02)} L${f(x1)} ${f(y1 - H * 0.02)}`
    for (let p = 0; p <= 3; p++) rail += `M${f(x0 + (x1 - x0) * (p / 3))} ${f(yy + (y1 - yy) * (p / 3))} v${f(-H * 0.02)}`
    x0 = x1
    yy = y1
  }
  put(low, 'arch', zz)
  put(low, 'farline', rail)
  // Lotus: große und kleine Blätter, aufrecht und flach, Blüten und Knospen
  for (let x = 40 + r() * 30; x < W - 30; x += 34 + r() * 50) {
    if (!free(c, x, 30) || Math.abs(x - wp) < H * 0.5) continue
    const y = H * (0.9 + r() * 0.06)
    const s = H * (0.03 + r() * 0.035)
    const up = r() < 0.5
    if (up) {
      put(low, 'ink', `M${f(x)} ${f(y + s)} q${f(s * 0.2)} ${f(-s)} 0 ${f(-s * 1.4)}`)
      put(low, 'leaf', `M${f(x - s)} ${f(y - s * 1.3)} Q${f(x)} ${f(y - s * 0.6)} ${f(x + s)} ${f(y - s * 1.3)} Q${f(x)} ${f(y - s * 1.6)} ${f(x - s)} ${f(y - s * 1.3)} Z`)
    } else put(low, 'leaf', `M${f(x - s * 1.1)} ${f(y)} Q${f(x)} ${f(y - s * 0.5)} ${f(x + s * 1.1)} ${f(y)} Q${f(x)} ${f(y + s * 0.3)} ${f(x - s * 1.1)} ${f(y)} Z`)
    if (r() < 0.35) {
      const fx = x + s * 0.6
      put(low, 'ink', `M${f(fx)} ${f(y)} q${f(s * 0.2)} ${f(-s)} 0 ${f(-s * 2)}`)
      put(low, 'blossom', `M${f(fx - s * 0.35)} ${f(y - s * 2)} Q${f(fx - s * 0.4)} ${f(y - s * 2.6)} ${f(fx)} ${f(y - s * 2.9)} Q${f(fx + s * 0.4)} ${f(y - s * 2.6)} ${f(fx + s * 0.35)} ${f(y - s * 2)} Q${f(fx)} ${f(y - s * 1.8)} ${f(fx - s * 0.35)} ${f(y - s * 2)} Z`)
    }
  }
  const rk = lowSpots(c, 200, 700)
  for (const x of rk) if (Math.abs(x - wp) > H * 0.5) taihu(low, x, H * 0.97, H * 0.16, r)
  willowTree(low, W - 34, H * 0.9, H * 0.6, r, -1)
  willowTree(low, 14, H * 0.9, H * 0.54, r, 1)
  emit(c, low, ['arch', 'ground', 'leaf', 'inkfill', 'farline', 'twig', 'ink', 'blossom'])
  // Drachen mit Schnur zu Leuten am Ufer
  for (const fx of [0.22, 0.46]) {
    const kx = W * fx + r() * 60
    const ky = H * (0.1 + r() * 0.06)
    const k = kite(kx, ky, H * 0.032)
    add(out, 'accent', k.body)
    add(out, 'ink', k.tail)
    const px = between(c, kx - H * 0.9, true)
    if (free(c, px, 24)) {
      const hand = person(c, px, H * 0.09, 1, 'schau', H * 0.975)
      add(out, 'twig', `M${f(hand.x)} ${f(hand.y)} Q${f(hand.x + (kx - hand.x) * 0.7)} ${f(hand.y - H * 0.1)} ${f(kx)} ${f(ky + H * 0.03)}`)
    }
  }
  let rain = ''
  for (let x = W * 0.74; x < W; x += 9 + r() * 8) for (let y = H * (0.03 + r() * 0.05); y < H * 0.36; y += 18 + r() * 14) rain += `M${f(x)} ${f(y)} l-3 9`
  add(out, 'rain', rain)
  add(out, 'cloud', cloudStroke(W * 0.78, H * 0.06, 100) + cloudStroke(W * 0.9, H * 0.09, 80))
  const ux = between(c, W * 0.88, true)
  if (free(c, ux, 24)) {
    const hand = person(c, ux, H * 0.09, -1, 'geh', H * 0.975)
    const top = H * 0.975 - H * 0.11
    add(out, 'accent', `M${f(hand.x - H * 0.055)} ${f(top)} Q${f(hand.x)} ${f(top - H * 0.05)} ${f(hand.x + H * 0.055)} ${f(top)} Z`)
    add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} V${f(top - H * 0.03)}`)
  }
}

/** Pavillon (亭) mit Säulen, Geländer, Doppeldach mit aufgebogenen Ecken und Knauf */
export function pavilionFine(cx: number, y: number, w: number): string {
  const h = w * 0.5
  let d = ''
  for (const k of [-0.36, -0.12, 0.12, 0.36]) d += rect(cx + k * w - w * 0.025, y - h, w * 0.05, h)
  d += rect(cx - w * 0.42, y - h * 0.32, w * 0.84, 1.6) + rect(cx - w * 0.45, y - 2, w * 0.9, 3)
  d += roof(cx, y - h + 1, w * 1.1, w * 0.22) + roof(cx, y - h - w * 0.2, w * 0.66, w * 0.2)
  d += `M${f(cx - 1.5)} ${f(y - h - w * 0.4)} L${f(cx)} ${f(y - h - w * 0.52)} L${f(cx + 1.5)} ${f(y - h - w * 0.4)} Z`
  return d
}

/** Taihu-Stein mit Löchern auf einem Sockel */
export function taihu(b: Bag, x: number, y: number, h: number, r: () => number) {
  const w = h * 0.5
  const p: Q[] = [
    [x - w * 0.3, y],
    [x - w * 0.5, y - h * 0.4],
    [x - w * 0.3, y - h * 0.7],
    [x - w * 0.55, y - h * 0.95],
    [x, y - h],
    [x + w * 0.55, y - h * 0.85],
    [x + w * 0.3, y - h * 0.55],
    [x + w * 0.45, y - h * 0.25],
    [x + w * 0.3, y],
  ]
  put(b, 'arch', smooth(p))
  put(b, 'farline', smooth(p))
  let holes = ''
  for (let k = 0; k < 3; k++) holes += circle(x + (r() - 0.5) * w * 0.5, y - h * (0.3 + k * 0.22), w * (0.08 + r() * 0.06))
  put(b, 'inkfill', holes)
  put(b, 'ground', rect(x - w * 0.45, y - 2, w * 0.9, 3))
}

/** Einheit 8, Ausflug: steile Gipfel mit Axthieb-Spuren, Große Mauer auf dem Kamm mit Wanderern, Kiefern, Wasserfall, Wolken in den Tälern */
function mauer(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 60, 0.07)
  const far2 = mountains(c, 'far2', 'steil', { base: 0.42, top: 0.05, vary: 0.12, wide: [0.55, 0.9], gap: [-0.35, 0.05], shoulders: 2 })
  const fw = greatWallFine(far2, H * 0.42, 'steil', -10, W + 10, 3, H * 0.9, 0.6)
  add(out, 'arch-far', fw.wall + fw.towers)
  for (let x = r() * 200; x < W; x += 380 + r() * 300) wisp(c, x, H * (0.34 + r() * 0.05), H * (0.8 + r() * 0.6), H * 0.07)
  const base = 0.54
  const front = mountains(c, 'far', 'steil', { base, top: 0.16, vary: 0.1, wide: [0.7, 1.1], gap: [-0.25, 0.15], shoulders: 3, folds: true })
  const wall = greatWallFine(front, H * base, 'steil', -10, W + 10, 5, H * 0.6, 1)
  add(out, 'arch', wall.wall)
  add(out, 'arch', wall.towers)
  add(out, 'farline', wall.lines)
  // Wasserfall in einer Schlucht
  const mainPeaks = front.filter((p) => p.x > W * 0.25 && p.x < W * 0.75).sort((a, b) => a.y - b.y)
  const wp = mainPeaks[0]
  if (wp) {
    const wx = wp.x + wp.w * 0.22
    const wy = crestAt(front, H * base, wx, 'steil') + 12
    add(out, 'snow', `M${f(wx)} ${f(wy)} q2 ${f(H * 0.1)} 0 ${f(H * 0.24)} h5 q-2 ${f(-H * 0.12)} 0 ${f(-H * 0.24)} Z`)
    add(out, 'farline', `M${f(wx + 1.5)} ${f(wy + 4)} q1.5 ${f(H * 0.08)} 0 ${f(H * 0.2)} M${f(wx + 3.5)} ${f(wy + 8)} q1 ${f(H * 0.06)} 0 ${f(H * 0.16)}`)
  }
  const pb: Bag = {}
  for (let k = 0; k < 5; k++) {
    const x = W * (0.1 + k * 0.2) + r() * 40
    pine(pb, x, crestAt(front, H * base, x, 'steil') + 10, H * 0.12, r, k % 2 ? -1 : 1)
  }
  emit(c, pb, ['inkfill', 'ink', 'twig'])
  // Wanderer auf der Mauer
  for (let x = W * 0.2 + r() * 100; x < W - 100; x += 420 + r() * 300) {
    const y = crestAt(front, H * base, x, 'steil') + 5
    if (y > H * 0.44) continue
    for (let k = 0; k < 2; k++) {
      const p = { x: x + k * H * 0.025, y: crestAt(front, H * base, x + k * H * 0.025, 'steil') + 5 }
      person(c, p.x, H * 0.035, 1, 'geh', p.y)
    }
  }
  mist(c, 0.44, 0.18)
  add(out, 'mid', smooth(midHills(c, 0.74, 0.045), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  foreBank(c, 'hang')
  const low: Bag = {}
  pine(low, 16, H * 0.97, H * 0.52, r, 1)
  pine(low, W - 40, H * 0.97, H * 0.42, r, -1)
  emit(c, low, ['inkfill', 'ink', 'twig'])
  lowSpots(c, 140, 420, 30).forEach((x, i) => {
    const hand = person(c, x, H * 0.09, i % 2 ? -1 : 1, 'geh')
    add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f((i % 2 ? -1 : 1) * H * 0.02)} ${f(H * 0.035)}`)
    if (free(c, x + H * 0.07, 22)) person(c, x + H * 0.07, H * 0.085, i % 2 ? -1 : 1, 'geh')
  })
  add(out, 'bird', geese(W * 0.45, H * 0.05, 5) + geese(W * 0.82, H * 0.09, 3))
}

/** Große Mauer auf dem Kamm: Mauerband mit Zinnen auf beiden Seiten, Wachtürme mit Fenstern und Dach; Linien für die Steinlagen */
export function greatWallFine(peaks: Peak[], base: number, style: 'steil', from: number, to: number, drop: number, every: number, size: number) {
  const pts: { x: number; y: number }[] = []
  for (let x = from; x <= to; x += 5) pts.push({ x, y: crestAt(peaks, base, x, style) + drop })
  const th = 4.5 * size
  let wall = `M${f(pts[0].x)} ${f(pts[0].y)}`
  for (const p of pts.slice(1)) wall += ` L${f(p.x)} ${f(p.y)}`
  for (const p of [...pts].reverse()) wall += ` L${f(p.x)} ${f(p.y + th)}`
  wall += ' Z'
  for (let i = 0; i < pts.length; i += 2) wall += rect(pts[i].x - 1.1 * size, pts[i].y - 2.4 * size, 2.2 * size, 2.6 * size)
  let lines = ''
  for (let i = 0; i < pts.length - 1; i++) lines += `M${f(pts[i].x)} ${f(pts[i].y + th * 0.55)} L${f(pts[i + 1].x)} ${f(pts[i + 1].y + th * 0.55)}`
  let towers = ''
  for (let x = from + every * 0.4; x < to - 8; x += every) {
    const y = crestAt(peaks, base, x, style) + drop
    const tw = 12 * size
    const tt = 12 * size
    towers += rect(x - tw / 2, y - tt, tw, tt + th)
    lines += `M${f(x - tw * 0.25)} ${f(y - tt * 0.6)} v${f(tt * 0.3)} M${f(x + tw * 0.25)} ${f(y - tt * 0.6)} v${f(tt * 0.3)}`
    towers += roof(x, y - tt + 0.5, tw * 1.35, 4.5 * size)
  }
  return { wall, towers, lines }
}

export const DRAW_HSK1: Record<Scene, (c: Ctx) => void> = {
  ankunft,
  zuhause,
  peking,
  reisfelder,
  tageslauf,
  wasserstadt,
  park,
  mauer,
}

