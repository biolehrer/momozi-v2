// Landschaften der HSK-6-Rollen 1–10 (Lenas fünftes Jahr), gezeichnet mit dem Werkzeugkasten aus ink.ts; Liste,
// Zusammenführung und Regeln in scenery-hsk6.ts.

import {
  add,
  archBridge,
  archRail,
  crescent,
  firecrackers,
  flakes,
  chessGroup,
  wheelchair,
  gableHouse,
  kite,
  peachTree,
  barePoplar,
  gardenPavilion,
  highrises,
  inscriptionStone,
  jasmine,
  poplar,
  summerWillow,
  youngTree,
  fullMoon,
  hutongHouse,
  steam,
  stall,
  lanternString,
  bigDrum,
  type InkClass,
  type InkShape,
  lampAt,
  bareTree,
  between,
  circle,
  cloudStroke,
  coatPerson,
  type Ctx,
  f,
  figure,
  foreBank,
  hangLantern,
  lowOrder,
  lowSpots,
  mist,
  mountains,
  person,
  rect,
  roof,
  sky,
  skater,
  iceSled,
  tanghulu,
  train,
  smooth,
  type Q,
} from './ink'
import { arrowTower, bambooGrove, type Bag, bellTower, dotTree, emit, pine, put, rock, taihu, village, willowTree } from './scenery-hsk1'
import { bikeRider, farPine, snowRoof, walker } from './scenery-hsk2'
import type { MiniKit } from './scenery-hsk4'
import { scaled } from './scenery-hsk5-1'

export const SCENES_HSK6_1 = ['laba', 'buecherturm', 'eisfest', 'yangge', 'laternenraetsel', 'chengyu', 'gruene-mauer', 'qianmen', 'qingming', 'ditan'] as const
type Scene = (typeof SCENES_HSK6_1)[number]

/* ------------------------------------------------------------- eigene Helfer ------------------------------------------------------------- */

/** Verschiebt einen Pfad um (dx, dy); absolute Befehle werden versetzt, relative bleiben */
function shiftPath(d: string, dx: number, dy: number): string {
  const tok = d.match(/[MLHVCSQTAZmlhvcsqtaz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? []
  let out = ''
  let cmd = ''
  let k = 0
  for (const t of tok) {
    if (/[A-Za-z]/.test(t)) {
      cmd = t
      k = 0
      out += t
      continue
    }
    let v = Number(t)
    const abs = cmd === cmd.toUpperCase()
    if (abs) {
      if (cmd === 'H') v += dx
      else if (cmd === 'V') v += dy
      else if (cmd === 'A') {
        const j = k % 7
        if (j === 5) v += dx
        else if (j === 6) v += dy
      } else if (cmd !== 'Z') v += k % 2 === 0 ? dx : dy
    }
    out += (out.length && !/[A-Za-z]$/.test(out) ? ' ' : '') + f(v)
    k++
  }
  return out
}

/**
 * Zeichnet eine Reihe hinten kleiner: `draw` bekommt ein Ctx mit H·s (alle Maße und die Grundlinie H·0,48 schrumpfen mit),
 * danach rückt alles so, dass die Grundlinie bei H·(0,48 − lift) liegt. So bekommen die Bauten dasselbe Verhältnis zu den
 * Leuten und Bäumen wie in HSK 5, und zwei Reihen mit verschiedenem s geben Tiefe statt einer geraden Linie
 */
function backRow(c: Ctx, s: number, lift: number, draw: (cv: Ctx) => void) {
  const tmp: InkShape[] = []
  draw({ ...c, H: c.H * s, out: tmp })
  const dy = c.H * 0.48 * (1 - s) - c.H * lift
  for (const sh of tmp) c.out.push({ c: sh.c, d: shiftPath(sh.d, 0, dy) })
}

/**
 * Sanft welliger Boden für die hintere Reihe, damit nicht alles auf einer geraden Linie steht: zeichnet ihn als `mid`
 * und gibt die Bodenhöhe je x zurück. In den Bereichen `flat` (z. B. Dorfplatz, Hauptmotiv) läuft er auf y0 aus
 */
function terrain(c: Ctx, y0: number, amp: number, flat: [number, number][]): (x: number) => number {
  const { W, H, r } = c
  const k1 = (Math.PI * 2) / (H * (1.4 + r() * 0.6))
  const k2 = (Math.PI * 2) / (H * (0.6 + r() * 0.3))
  const p1 = r() * 6
  const p2 = r() * 6
  const fade = H * 0.25
  const lift = (x: number) => {
    let a = amp * (0.55 + 0.45 * Math.sin(x * k1 + p1)) * (0.75 + 0.25 * Math.sin(x * k2 + p2))
    for (const [x0, x1] of flat) {
      const d = x < x0 ? x0 - x : x > x1 ? x - x1 : 0
      a *= Math.min(1, d / fade) ** 2 * (3 - 2 * Math.min(1, d / fade))
    }
    return a
  }
  let d = `M-20 ${f(y0 + H * 0.01)}`
  for (let x = -20; x <= W + 20; x += H * 0.04) d += ` L${f(x)} ${f(y0 - lift(x))}`
  d += ` L${f(W + 20)} ${f(y0 + H * 0.01)} Z`
  add(c.out, 'mid', d)
  return (x: number) => y0 - lift(x)
}

/** Steinterrasse (台基) unter einer Halle: weißer Sockel mit Brüstung und Mitteltreppe; Boden bei y, Höhe th */
function terrace(b: Bag, cx: number, y: number, w: number, th: number) {
  put(b, 'wall', rect(cx - w / 2, y - th, w, th + 1))
  let bal = `M${f(cx - w / 2)} ${f(y - th - th * 0.35)} H${f(cx - w * 0.08)} M${f(cx + w * 0.08)} ${f(y - th - th * 0.35)} H${f(cx + w / 2)}`
  for (let x = cx - w / 2; x <= cx + w / 2 + 0.1; x += w / 14) if (Math.abs(x - cx) > w * 0.08) bal += `M${f(x)} ${f(y - th)} v${f(-th * 0.4)}`
  let st = ''
  const n = Math.max(3, Math.round(th / 3))
  for (let k = 1; k < n; k++) st += `M${f(cx - w * 0.07 - k * 0.6)} ${f(y - (th * k) / n)} H${f(cx + w * 0.07 + k * 0.6)}`
  put(b, 'farline', bal + st)
}

/** Fester Zufall für kleine Bilder (Mini-Helfer mit `() => 0.5` legen sonst alles auf einen Punkt) */
function seeded(n: number): () => number {
  let s = n * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

/** Gerades Hallendach mit kräftigem Schwung, Firstwulst und zwei Firstfiguren; Traufe bei y, Breite w, Höhe h */
function hallRoof(cx: number, y: number, w: number, h: number): { tiles: string; ridge: string } {
  const a = w / 2
  const tiles =
    `M${f(cx - a)} ${f(y - h * 0.32)} Q${f(cx - a * 0.86)} ${f(y + h * 0.04)} ${f(cx - a * 0.68)} ${f(y)} H${f(cx + a * 0.68)} Q${f(cx + a * 0.86)} ${f(y + h * 0.04)} ${f(cx + a)} ${f(y - h * 0.32)}` +
    ` Q${f(cx + a * 0.74)} ${f(y - h * 0.42)} ${f(cx + a * 0.6)} ${f(y - h * 0.9)} H${f(cx - a * 0.6)} Q${f(cx - a * 0.74)} ${f(y - h * 0.42)} ${f(cx - a)} ${f(y - h * 0.32)} Z`
  const ridge =
    rect(cx - a * 0.6, y - h * 1.02, w * 0.6, h * 0.14) +
    `M${f(cx - a * 0.62)} ${f(y - h * 0.9)} q${f(-h * 0.04)} ${f(-h * 0.3)} ${f(h * 0.12)} ${f(-h * 0.34)} l${f(h * 0.02)} ${f(h * 0.22)} Z` +
    `M${f(cx + a * 0.62)} ${f(y - h * 0.9)} q${f(h * 0.04)} ${f(-h * 0.3)} ${f(-h * 0.12)} ${f(-h * 0.34)} l${f(-h * 0.02)} ${f(h * 0.22)} Z`
  return { tiles, ridge }
}

/**
 * Tempelhalle auf Steinsockel: rote Säulen und Wände, Gitterfenster und Türen, bemalter Balken unter der Traufe, Dach aus
 * `tiles`-Klasse (gelbe Glasur: 'glow', graue Ziegel: 'roof'), auf Wunsch mit Schnee und zweiter Traufe; Boden bei y
 */
function templeHall(
  b: Bag,
  cx: number,
  y: number,
  w: number,
  h: number,
  o: { tiles?: 'glow' | 'roof' | 'leaf'; double?: boolean; snow?: boolean; bays?: number; lit?: boolean } = {},
): number {
  const base = h * 0.16
  const body = h * 0.5
  const bays = o.bays ?? 5
  put(b, 'wall', rect(cx - w * 0.52, y - base, w * 1.04, base) + rect(cx - w * 0.12, y - base * 0.5, w * 0.24, base * 0.5))
  const top = y - base - body
  put(b, 'accent', rect(cx - w * 0.46, top, w * 0.92, body))
  const bw = (w * 0.92) / bays
  let lat = ''
  let cols = ''
  for (let k = 0; k <= bays; k++) cols += rect(cx - w * 0.46 + k * bw - h * 0.012, top, h * 0.024, body)
  for (let k = 0; k < bays; k++) {
    const x = cx - w * 0.46 + k * bw + bw * 0.16
    const ww = bw * 0.68
    const yy = top + body * 0.16
    const hh = body * (k === Math.floor(bays / 2) ? 0.84 : 0.56)
    lat += rect(x, yy, ww, hh)
    for (let q = 1; q < 4; q++) lat += `M${f(x + (ww * q) / 4)} ${f(yy)} V${f(yy + hh)}`
    for (let q = 1; q < 4; q++) lat += `M${f(x)} ${f(yy + (hh * q) / 4)} H${f(x + ww)}`
    if (o.lit && k === Math.floor(bays / 2)) put(b, 'glow', rect(x, yy, ww, hh))
  }
  put(b, 'twig', lat)
  put(b, 'inkfill', cols)
  // bemalter Balken (彩画) unter der Traufe
  put(b, 'leaf', rect(cx - w * 0.47, top - h * 0.07, w * 0.94, h * 0.07))
  put(b, 'glow', rect(cx - w * 0.47, top - h * 0.045, w * 0.94, h * 0.018))
  const rh = h * 0.42
  const r1 = hallRoof(cx, top - h * 0.06, w * 1.16, rh)
  const tiles = o.tiles ?? 'glow'
  let roofTop = top - h * 0.06 - rh
  if (o.double) {
    // zweite Traufe: kleiner Aufbau mit Fensterband, darüber das obere Dach
    const uw = w * 0.74
    const ut = top - h * 0.06 - rh * 0.55
    put(b, 'accent', rect(cx - uw * 0.46, ut - h * 0.2, uw * 0.92, h * 0.2))
    let ul = ''
    for (let k = 0; k < 5; k++) ul += rect(cx - uw * 0.42 + k * uw * 0.17, ut - h * 0.17, uw * 0.13, h * 0.13)
    put(b, 'twig', ul)
    const r2 = hallRoof(cx, ut - h * 0.2, uw * 1.2, rh * 0.9)
    put(b, tiles, r2.tiles)
    put(b, 'roof', r2.ridge)
    if (o.snow) put(b, 'snow', snowRoof(cx, ut - h * 0.2, uw * 1.14, rh * 0.86))
    roofTop = ut - h * 0.2 - rh * 0.9
  }
  put(b, tiles, r1.tiles)
  put(b, 'roof', r1.ridge)
  if (o.snow) put(b, 'snow', snowRoof(cx, top - h * 0.06, w * 1.1, rh * 0.95))
  return roofTop
}

/**
 * Bemaltes Holz-Ehrentor des Lamatempels: drei Durchgänge, vier rote Säulen mit Steinfüßen, bunte Balken, drei Dächlein
 * mit gelben Ziegeln, in der Mitte eine Tafel; Boden bei y
 */
function woodArch(b: Bag, cx: number, y: number, w: number, snow: boolean) {
  const h = w * 0.62
  let posts = ''
  let feet = ''
  for (const k of [-0.46, -0.17, 0.17, 0.46]) {
    posts += rect(cx + k * w - w * 0.018, y - h, w * 0.036, h)
    feet += rect(cx + k * w - w * 0.04, y - h * 0.12, w * 0.08, h * 0.12)
  }
  put(b, 'accent', posts)
  put(b, 'wall', feet)
  put(b, 'leaf', rect(cx - w * 0.5, y - h * 0.78, w, h * 0.07) + rect(cx - w * 0.5, y - h * 0.95, w, h * 0.1))
  put(b, 'glow', rect(cx - w * 0.08, y - h * 0.94, w * 0.16, h * 0.08))
  for (const [k, ww, lift] of [
    [0, 0.44, 0.06],
    [-0.32, 0.3, 0],
    [0.32, 0.3, 0],
  ] as const) {
    const r1 = hallRoof(cx + k * w, y - h * 0.95 - lift * h, w * ww, w * 0.1)
    put(b, 'glow', r1.tiles)
    put(b, 'roof', r1.ridge)
    if (snow) put(b, 'snow', snowRoof(cx + k * w, y - h * 0.95 - lift * h, w * ww * 0.94, w * 0.095))
  }
}

/** Alte Zypresse (古柏): knorriger Stamm, geneigte dunkle Nadelballen in Schichten; Boden bei y */
function oldCypress(b: Bag, x: number, y: number, h: number, r: () => number, snow = false) {
  const lean = (r() - 0.5) * h * 0.2
  put(
    b,
    'inkfill',
    `M${f(x - h * 0.05)} ${f(y)} Q${f(x - h * 0.03)} ${f(y - h * 0.3)} ${f(x + lean * 0.6)} ${f(y - h * 0.62)} l${f(h * 0.035)} 0 Q${f(x + h * 0.04)} ${f(y - h * 0.3)} ${f(x + h * 0.06)} ${f(y)} Z`,
  )
  let pads = ''
  let caps = ''
  for (let q = 0; q < 6; q++) {
    const t = q / 5
    const px = x + lean * t + (q % 2 ? 1 : -1) * h * (0.08 + r() * 0.08) * (1 - t * 0.5)
    const py = y - h * (0.45 + t * 0.5)
    const pw = h * (0.16 - t * 0.06 + r() * 0.04)
    pads += `M${f(px - pw)} ${f(py)} q${f(pw * 0.4)} ${f(-pw * 0.55)} ${f(pw)} ${f(-pw * 0.5)} q${f(pw * 0.7)} ${f(-pw * 0.05)} ${f(pw)} ${f(pw * 0.5)} q${f(-pw)} ${f(pw * 0.28)} ${f(-pw * 2)} 0 Z`
    if (snow) caps += `M${f(px - pw * 0.7)} ${f(py - pw * 0.28)} q${f(pw * 0.7)} ${f(-pw * 0.42)} ${f(pw * 1.4)} 0 q${f(-pw * 0.7)} ${f(pw * 0.12)} ${f(-pw * 1.4)} 0 Z`
  }
  put(b, 'leaf', pads)
  if (snow) put(b, 'snow', caps)
}

/** Kupferkessel (大铜锅) auf gemauertem Herd mit Feuerloch und Dampf; Boden bei y, Breite w */
function congeeCauldron(c: Ctx, x: number, y: number, w: number) {
  const { out } = c
  const h = w * 0.55
  add(out, 'wall', rect(x - w * 0.5, y - h * 0.5, w, h * 0.5))
  add(out, 'inkfill', `M${f(x - w * 0.16)} ${f(y)} v${f(-h * 0.26)} q${f(w * 0.16)} ${f(-h * 0.14)} ${f(w * 0.32)} 0 v${f(h * 0.26)} Z`)
  add(out, 'accent', `M${f(x - w * 0.1)} ${f(y)} q${f(w * 0.04)} ${f(-h * 0.24)} ${f(w * 0.1)} ${f(-h * 0.1)} q${f(w * 0.06)} ${f(-h * 0.16)} ${f(w * 0.1)} ${f(h * 0.1)} Z`)
  // Kessel: breiter Bauch mit Rand und zwei Ohren
  add(
    out,
    'roof',
    `M${f(x - w * 0.56)} ${f(y - h * 0.5)} Q${f(x - w * 0.5)} ${f(y - h * 1.05)} ${f(x - w * 0.46)} ${f(y - h * 1.08)} H${f(x + w * 0.46)} Q${f(x + w * 0.5)} ${f(y - h * 1.05)} ${f(x + w * 0.56)} ${f(y - h * 0.5)} Z` +
      rect(x - w * 0.52, y - h * 1.14, w * 1.04, h * 0.08) +
      `M${f(x - w * 0.56)} ${f(y - h * 0.95)} h${f(-w * 0.08)} v${f(h * 0.14)} h${f(w * 0.08)} Z M${f(x + w * 0.56)} ${f(y - h * 0.95)} h${f(w * 0.08)} v${f(h * 0.14)} h${f(-w * 0.08)} Z`,
  )
  add(out, 'glow', rect(x - w * 0.42, y - h * 0.8, w * 0.84, h * 0.04))
  let st = ''
  for (const k of [-0.25, 0.05, 0.3]) {
    const sx = x + k * w
    st += `M${f(sx)} ${f(y - h * 1.2)} c${f(-w * 0.12)} ${f(-h * 0.3)} ${f(w * 0.12)} ${f(-h * 0.5)} 0 ${f(-h * 0.85)} c${f(-w * 0.1)} ${f(-h * 0.3)} ${f(w * 0.1)} ${f(-h * 0.45)} ${f(w * 0.02)} ${f(-h * 0.7)}`
  }
  add(out, 'twig', st)
}

/** Räuchergefäß (香炉) auf drei Beinen mit Deckel und Rauchfaden; Boden bei y */
function incenseBurner(b: Bag, x: number, y: number, s: number) {
  put(
    b,
    'roof',
    `M${f(x - s * 0.3)} ${f(y)} l${f(s * 0.06)} ${f(-s * 0.22)} M${f(x + s * 0.3)} ${f(y)} l${f(-s * 0.06)} ${f(-s * 0.22)}` +
      `M${f(x - s * 0.36)} ${f(y - s * 0.2)} Q${f(x - s * 0.4)} ${f(y - s * 0.6)} ${f(x - s * 0.3)} ${f(y - s * 0.62)} H${f(x + s * 0.3)} Q${f(x + s * 0.4)} ${f(y - s * 0.6)} ${f(x + s * 0.36)} ${f(y - s * 0.2)} Z` +
      `M${f(x - s * 0.26)} ${f(y - s * 0.62)} Q${f(x)} ${f(y - s * 0.95)} ${f(x + s * 0.26)} ${f(y - s * 0.62)} Z` +
      rect(x - s * 0.03, y - s * 1.02, s * 0.06, s * 0.1) +
      rect(x - s * 0.44, y - s * 0.56, s * 0.08, s * 0.14) +
      rect(x + s * 0.36, y - s * 0.56, s * 0.08, s * 0.14),
  )
  put(b, 'twig', `M${f(x)} ${f(y - s * 1.04)} c${f(-s * 0.2)} ${f(-s * 0.4)} ${f(s * 0.3)} ${f(-s * 0.6)} ${f(s * 0.05)} ${f(-s * 1.2)} c${f(-s * 0.2)} ${f(-s * 0.4)} ${f(s * 0.25)} ${f(-s * 0.5)} ${f(s * 0.15)} ${f(-s * 0.9)}`)
}

/**
 * Wanfu-Pavillon (万福阁) des Lamatempels: dreistöckiger Mittelbau mit drei Traufen, links und rechts zweistöckige
 * Nebenpavillons, mit ihm durch überdachte Brücken (飞廊) im ersten Stock verbunden; Boden bei y, Gesamtbreite w
 */
function wanfuPavilion(b: Bag, cx: number, y: number, w: number, snow: boolean): number {
  const mw = w * 0.36
  const fh = w * 0.13
  put(b, 'wall', rect(cx - w * 0.54, y - fh * 0.3, w * 1.08, fh * 0.3))
  const y1 = y - fh * 0.3
  // Nebenpavillons
  for (const k of [-1, 1]) {
    const sx = cx + k * w * 0.37
    const sw = w * 0.2
    put(b, 'accent', rect(sx - sw / 2, y1 - fh, sw, fh) + rect(sx - sw * 0.42, y1 - fh * 1.95, sw * 0.84, fh * 0.75))
    let l = ''
    for (let q = 0; q < 3; q++) l += rect(sx - sw * 0.38 + q * sw * 0.27, y1 - fh * 0.82, sw * 0.2, fh * 0.6) + rect(sx - sw * 0.32 + q * sw * 0.23, y1 - fh * 1.82, sw * 0.16, fh * 0.48)
    put(b, 'twig', l)
    const ra = hallRoof(sx, y1 - fh, sw * 1.25, fh * 0.42)
    const rb = hallRoof(sx, y1 - fh * 1.95, sw * 1.12, fh * 0.5)
    put(b, 'glow', ra.tiles + rb.tiles)
    put(b, 'roof', ra.ridge + rb.ridge)
    if (snow) put(b, 'snow', snowRoof(sx, y1 - fh, sw * 1.2, fh * 0.4) + snowRoof(sx, y1 - fh * 1.95, sw * 1.06, fh * 0.48))
    // Brücke im ersten Stock mit Geländer und kleinem Dach
    const bx0 = k < 0 ? sx + sw * 0.5 : cx + mw * 0.5
    const bx1 = k < 0 ? cx - mw * 0.5 : sx - sw * 0.5
    put(b, 'accent', rect(bx0, y1 - fh * 1.5, bx1 - bx0, fh * 0.32))
    let rail = ''
    for (let x = bx0 + fh * 0.12; x < bx1; x += fh * 0.14) rail += `M${f(x)} ${f(y1 - fh * 1.5)} v${f(fh * 0.32)}`
    put(b, 'twig', rail + `M${f(bx0)} ${f(y1 - fh * 1.34)} H${f(bx1)}`)
    put(b, 'glow', `M${f(bx0 - fh * 0.1)} ${f(y1 - fh * 1.5)} L${f(bx0 + fh * 0.05)} ${f(y1 - fh * 1.72)} H${f(bx1 - fh * 0.05)} L${f(bx1 + fh * 0.1)} ${f(y1 - fh * 1.5)} Z`)
    put(b, 'inkfill', rect(bx0, y1 - fh * 1.18, bx1 - bx0, fh * 0.05))
  }
  // Mittelbau: drei Stockwerke, nach oben schmaler
  let top = y1
  for (let k = 0; k < 3; k++) {
    const ww = mw * (1 - k * 0.12)
    const hh = fh * (k === 0 ? 1.2 : 0.95)
    put(b, 'accent', rect(cx - ww / 2, top - hh, ww, hh))
    let l = ''
    const n = 5 - (k === 2 ? 2 : 0)
    for (let q = 0; q < n; q++) l += rect(cx - ww * 0.44 + (q * ww * 0.88) / n + ww * 0.02, top - hh * 0.86, (ww * 0.88) / n - ww * 0.04, hh * 0.66)
    put(b, 'twig', l)
    put(b, 'leaf', rect(cx - ww * 0.5, top - hh - fh * 0.08, ww, fh * 0.08))
    const rr = hallRoof(cx, top - hh - fh * 0.06, ww * (k === 2 ? 1.36 : 1.3), fh * (k === 2 ? 0.62 : 0.46))
    put(b, 'glow', rr.tiles)
    put(b, 'roof', rr.ridge)
    if (snow) put(b, 'snow', snowRoof(cx, top - hh - fh * 0.06, ww * 1.24, fh * (k === 2 ? 0.58 : 0.44)))
    top = top - hh - fh * (k === 2 ? 0.62 : 0.4)
  }
  put(b, 'glow', `M${f(cx)} ${f(top - fh * 0.32)} l${f(fh * 0.06)} ${f(fh * 0.3)} h${f(-fh * 0.12)} Z` + circle(cx, top - fh * 0.04, fh * 0.07))
  return top
}

/**
 * HSK 6, Die Zusage: Januarmorgen zu Laba am Lamatempel (雍和宫). Links die drei bemalten Holz-Ehrentore, dann
 * gestaffelte Hallen mit gelber Glasur und Schnee, Trommel- und Glockenturm, alte Zypressen und Schnurbäume; in der Mitte
 * der Wanfu-Pavillon mit seinen Brücken. Nach rechts wird es Abend: die Stadt, ein Hotel mit roten Laternen, in dem die
 * Jahresfeier des Verlags beginnt. Unten dampfen die Kupferkessel mit Laba-Brei, Leute stehen mit Schalen und
 * Thermosflaschen an, Räucherwerk vor den Hallen
 */
function laba(c: Ctx) {
  const { W, H, r, out } = c
  // Morgen links, Abend rechts
  add(out, 'dusk', `M${f(W * 0.62)} 0 H${f(W + 20)} V${f(H * 0.6)} H${f(W * 0.62)} Z`)
  const sunX = W * (0.08 + r() * 0.05)
  add(out, 'halo', circle(sunX, H * 0.2, H * 0.09))
  add(out, 'sun', circle(sunX, H * 0.2, H * 0.042))
  let clouds = ''
  for (let x = 200 + r() * 120; x < W * 0.7; x += 380 + r() * 260) clouds += cloudStroke(x, H * (0.08 + r() * 0.1), 60 + r() * 50)
  add(out, 'cloud', clouds)
  let stars = ''
  for (let k = 0; k < W / 90; k++) stars += circle(W * (0.8 + r() * 0.2), H * (0.03 + r() * 0.2), 0.6 + r() * 0.6)
  add(out, 'star', stars)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.28, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.2], shoulders: 1 })
  const y0 = H * 0.48
  const mx = between(c, W * (0.5 + r() * 0.06))
  const hotelX = Math.max(mx + H * 1.4, W - H * 0.9 - r() * H * 0.3)
  backRow(c, 0.75, 0, (cv) => {
    const { H, out } = cv
    const y0 = H * 0.48
    // ferne Hutong-Dächer und ein paar Wohntürme hinter den Mauern
    let far = ''
    for (let x = -20 + r() * 30; x < W; x += H * (0.1 + r() * 0.06)) {
      const w = H * (0.08 + r() * 0.05)
      if (r() < 0.16) far += rect(x, y0 - H * (0.14 + r() * 0.08), w * 0.6, H * 0.2)
      far += roof(x + w / 2, y0 - H * 0.04, w, H * 0.035) + rect(x + w * 0.1, y0 - H * 0.04, w * 0.8, H * 0.04)
    }
    add(out, 'far', far)
    // niedrige rote Tempelmauer mit gelber Kappe hinter den Hallen, zuerst gezeichnet
    add(out, 'accent', rect(-20, y0 - H * 0.04, Math.min(hotelX - H * 0.5, W) + 20, H * 0.04))
    add(out, 'roof', rect(-20, y0 - H * 0.048, Math.min(hotelX - H * 0.5, W) + 20, H * 0.009))
    const b: Bag = {}
    // Folge links → rechts: Ehrentore, Torhalle, Glocken-/Trommelturm, Halle der Himmelskönige, Haupthalle, (Wanfu), Halle
    type Item = 'tore' | 'torhalle' | 'turm' | 'halle' | 'haupthalle' | 'baeume' | 'zypressen' | 'ofen'
    const seq: Item[] = ['zypressen', 'tore', 'baeume', 'torhalle', 'turm', 'halle', 'zypressen', 'haupthalle', 'ofen', 'baeume', 'halle', 'zypressen', 'turm', 'baeume', 'halle']
    let x = -H * 0.05 + r() * H * 0.1
    let i = 0
    const smokeAt: number[] = []
    while (x < hotelX - H * 0.6) {
      if (x + H * 0.4 > mx - H * 0.5 && x < mx + H * 0.5) {
        x = mx + H * 0.52
        continue
      }
      const it = seq[i++ % seq.length]
      if (it === 'tore') {
        for (let k = 0; k < 3; k++) woodArch(b, x + H * 0.17 + k * H * 0.38, y0 + H * 0.005, H * 0.34, true)
        x += H * 1.2
      } else if (it === 'torhalle') {
        terrace(b, x + H * 0.16, y0, H * 0.36, H * 0.025)
        templeHall(b, x + H * 0.16, y0 - H * 0.025, H * 0.3, H * 0.2, { tiles: 'glow', snow: true, bays: 3 })
        x += H * 0.38
      } else if (it === 'turm') {
        // Glocken- oder Trommelturm: Sockel, Obergeschoss mit Bogenöffnung, doppeltes Dach
        const cx = x + H * 0.1
        put(b, 'wall', rect(cx - H * 0.08, y0 - H * 0.09, H * 0.16, H * 0.09))
        put(b, 'inkfill', `M${f(cx - H * 0.02)} ${f(y0)} v${f(-H * 0.05)} q${f(H * 0.02)} ${f(-H * 0.022)} ${f(H * 0.04)} 0 v${f(H * 0.05)} Z`)
        put(b, 'accent', rect(cx - H * 0.065, y0 - H * 0.16, H * 0.13, H * 0.07))
        put(b, 'glow', circle(cx, y0 - H * 0.125, H * 0.018))
        const ra = hallRoof(cx, y0 - H * 0.16, H * 0.2, H * 0.05)
        const rb = hallRoof(cx, y0 - H * 0.2, H * 0.15, H * 0.05)
        put(b, 'accent', rect(cx - H * 0.045, y0 - H * 0.2, H * 0.09, H * 0.04))
        put(b, 'glow', ra.tiles + rb.tiles)
        put(b, 'roof', ra.ridge + rb.ridge)
        put(b, 'snow', snowRoof(cx, y0 - H * 0.16, H * 0.19, H * 0.048) + snowRoof(cx, y0 - H * 0.2, H * 0.14, H * 0.048))
        x += H * 0.24
      } else if (it === 'halle' || it === 'haupthalle') {
        const big = it === 'haupthalle'
        const w = H * (big ? 0.5 : 0.36)
        const th = H * (big ? 0.08 : 0.035 + r() * 0.025)
        terrace(b, x + w / 2 + H * 0.02, y0, w * 1.18, th)
        templeHall(b, x + w / 2 + H * 0.02, y0 - th, w, H * (big ? 0.28 : 0.22), { tiles: 'glow', snow: true, double: big, bays: big ? 7 : 5, lit: big })
        smokeAt.push(x + w / 2)
        x += w + H * 0.1
      } else if (it === 'zypressen') {
        for (let k = 0; k < 2; k++) oldCypress(b, x + H * 0.05 + k * H * 0.09, y0 - H * 0.02, H * (0.2 + r() * 0.07), r)
        x += H * 0.24
      } else if (it === 'baeume') {
        put(b, 'ink', bareTree(x + H * 0.06, y0 - H * 0.02, H * (0.2 + r() * 0.05), r) + bareTree(x + H * 0.14, y0 - H * 0.02, H * (0.16 + r() * 0.04), r, -1))
        x += H * 0.22
      } else {
        // Räuchergefäß vor der Halle
        incenseBurner(b, x + H * 0.06, y0 + H * 0.01, H * 0.06)
        x += H * 0.14
      }
    }
    const wt = wanfuPavilion(b, mx, y0, H * 0.76, true)
    oldCypress(b, mx - H * 0.5, y0 - H * 0.01, H * 0.24, r)
    oldCypress(b, mx + H * 0.48, y0 - H * 0.01, H * 0.22, r)
    void wt
    emit(cv, b)
    // rechts im Abend: die Stadt mit Fenstern und das Hotel mit roten Laternen und Spruchband
    {
      const t: Bag = {}
      let lit = ''
      for (let x = hotelX - H * 0.55; x < W + 10; x += H * (0.14 + r() * 0.06)) {
        if (Math.abs(x - hotelX) < H * 0.3) continue
        const w = H * (0.09 + r() * 0.04)
        const h = H * (0.16 + r() * 0.12)
        put(t, 'arch-far', rect(x, y0 - h, w, h))
        for (let fy = y0 - h + H * 0.02; fy < y0 - H * 0.03; fy += H * 0.025)
          for (let fx = x + w * 0.15; fx < x + w * 0.8; fx += H * 0.02) if (r() < 0.35) lit += rect(fx, fy, H * 0.009, H * 0.011)
      }
      const hw = H * 0.32
      const hh = H * 0.36
      put(t, 'arch-far', rect(hotelX - hw / 2, y0 - hh, hw, hh) + rect(hotelX - hw * 0.4, y0 - hh - H * 0.03, hw * 0.8, H * 0.03))
      for (let fy = y0 - hh + H * 0.03; fy < y0 - H * 0.1; fy += H * 0.03)
        for (let fx = hotelX - hw * 0.42; fx < hotelX + hw * 0.4; fx += H * 0.026) lit += rect(fx, fy, H * 0.012, H * 0.014)
      // Krone mit Schild, senkrechtes Spruchband, Vordach, Festsaal im Erdgeschoss hell, Laternen an der Traufe
      put(t, 'arch-far', rect(hotelX - hw * 0.25, y0 - hh - H * 0.06, hw * 0.5, H * 0.03) + rect(hotelX - H * 0.003, y0 - hh - H * 0.1, H * 0.006, H * 0.04))
      put(t, 'accent', rect(hotelX + hw * 0.36, y0 - hh * 0.8, H * 0.03, hh * 0.55))
      put(t, 'roof', `M${f(hotelX - hw * 0.62)} ${f(y0 - H * 0.085)} H${f(hotelX + hw * 0.62)} L${f(hotelX + hw * 0.55)} ${f(y0 - H * 0.07)} H${f(hotelX - hw * 0.55)} Z`)
      put(t, 'glow', rect(hotelX - hw * 0.44, y0 - H * 0.068, hw * 0.88, H * 0.06))
      put(t, 'accent', rect(hotelX - hw * 0.3, y0 - H * 0.12, hw * 0.6, H * 0.026))
      emit(cv, t)
      add(out, 'glow', lit)
      for (let k = -2; k <= 2; k++) {
        const l = hangLantern(hotelX + k * hw * 0.26, y0 - H * 0.07, H * 0.022)
        add(out, 'accent', l.red)
        add(out, 'glow', l.gold)
      }
    }
  })
  mist(c, 0.48, 0.13)
  foreBank(c, 'schnee')
  // unten: Kessel mit Laba-Brei und Schlange, Leute mit Räucherstäbchen, Thermosflaschen, zum Hotel ein Taxi
  const Y = H * 0.975
  lowSpots(c, 120 + r() * 60, 190, 36).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 2, 1, 3])
    if (x > hotelX - H * 0.6) {
      // Gäste der Jahresfeier, eine mit Gutschein-Umschlag
      const hand = person(c, x, H * 0.115, 1, 'trag')
      add(out, 'accent', rect(hand.x - H * 0.005, hand.y - H * 0.02, H * 0.028, H * 0.018))
      coatPerson(c, x + H * 0.08, H * 0.12, -1, 'steh')
      return
    }
    if (k === 0) {
      congeeCauldron(c, x, Y, H * 0.14)
      // Mönch mit Kelle, Schlange mit Schalen
      const hand = person(c, x + H * 0.11, H * 0.12, -1, 'schieb')
      add(out, 'glow', `M${f(x + H * 0.03)} ${f(Y - H * 0.1)} H${f(x + H * 0.11)} L${f(x + H * 0.06)} ${f(Y - H * 0.13)} Z`)
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(x + H * 0.02)} ${f(Y - H * 0.1)}`)
      for (let q = 0; q < 3; q++) {
        const qx = x + H * (0.2 + q * 0.06)
        const hd = person(c, qx, H * (0.11 - q * 0.004), -1, 'trag')
        add(out, 'wall', `M${f(hd.x - H * 0.014)} ${f(hd.y - H * 0.008)} q${f(H * 0.014)} ${f(H * 0.014)} ${f(H * 0.028)} 0 Z`)
      }
    } else if (k === 1) {
      // Leute mit Räucherstäbchen, eine verneigt sich
      const hand = person(c, x, H * 0.115, 1, 'schau')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(H * 0.004)} ${f(-H * 0.03)}`)
      add(out, 'accent', circle(hand.x + H * 0.004, hand.y - H * 0.031, H * 0.004))
      add(out, 'twig', `M${f(hand.x + H * 0.004)} ${f(hand.y - H * 0.035)} c${f(-H * 0.01)} ${f(-H * 0.02)} ${f(H * 0.012)} ${f(-H * 0.03)} 0 ${f(-H * 0.06)}`)
      coatPerson(c, x + H * 0.08, H * 0.12, 1, 'steh')
    } else if (k === 2) {
      // Lena und Xinyi mit Thermosflasche und Schale
      const hand = coatPerson(c, x, H * 0.115, 1, 'trag')
      add(out, 'accent', rect(hand.x - H * 0.004, hand.y - H * 0.04, H * 0.012, H * 0.04))
      const h2 = person(c, x + H * 0.07, H * 0.11, -1, 'trag')
      add(out, 'wall', `M${f(h2.x - H * 0.014)} ${f(h2.y - H * 0.008)} q${f(H * 0.014)} ${f(H * 0.014)} ${f(H * 0.028)} 0 Z`)
    } else {
      // Kind mit Mütze im Schnee, Vater zieht einen Schlitten
      const hand = coatPerson(c, x, H * 0.12, 1, 'schieb')
      add(out, 'roof', rect(hand.x + H * 0.02, Y - H * 0.025, H * 0.07, H * 0.012) + `M${f(hand.x + H * 0.02)} ${f(Y - H * 0.008)} H${f(hand.x + H * 0.095)}`)
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + H * 0.02)} ${f(Y - H * 0.02)}`)
      const kid = figure(hand.x + H * 0.055, Y - H * 0.025, H * 0.07, -1, 'sitz')
      add(out, 'ink', kid.body)
      add(out, 'inkfill', kid.torso + kid.head)
      add(out, 'accent', circle(hand.x + H * 0.055, Y - H * 0.025 - H * 0.07 * 0.88, H * 0.008))
    }
  })
}

/**
 * Hartgiebeldach (硬山顶) von vorn: gerades Ziegelband zwischen den Giebelmauern, Ziegelreihen, Firstbalken mit zwei
 * Firstfiguren; Traufe bei y, Breite w, Höhe h. Gibt Ziegel, Linien und den Schnee auf First und Traufe zurück
 */
function gableRoof(cx: number, y: number, w: number, h: number): { tiles: string; lines: string; ridge: string; snow: string } {
  const a = w / 2
  const tiles = `M${f(cx - a)} ${f(y)} H${f(cx + a)} L${f(cx + a * 0.97)} ${f(y - h)} H${f(cx - a * 0.97)} Z`
  let lines = ''
  for (let x = cx - a * 0.94; x < cx + a * 0.95; x += Math.max(2.4, w * 0.022)) lines += `M${f(x)} ${f(y - h * 0.96)} V${f(y - h * 0.04)}`
  const ridge =
    rect(cx - a * 0.98, y - h * 1.14, w * 0.98, h * 0.16) +
    `M${f(cx - a * 0.98)} ${f(y - h * 0.98)} q${f(-h * 0.06)} ${f(-h * 0.36)} ${f(h * 0.16)} ${f(-h * 0.42)} l${f(h * 0.02)} ${f(h * 0.26)} Z` +
    `M${f(cx + a * 0.98)} ${f(y - h * 0.98)} q${f(h * 0.06)} ${f(-h * 0.36)} ${f(-h * 0.16)} ${f(-h * 0.42)} l${f(-h * 0.02)} ${f(h * 0.26)} Z`
  const snow =
    `M${f(cx - a * 0.97)} ${f(y - h * 1.14)} q${f(w * 0.25)} ${f(-h * 0.12)} ${f(w * 0.5)} ${f(-h * 0.05)} t${f(w * 0.47)} ${f(h * 0.02)} v${f(h * 0.06)} H${f(cx - a * 0.97)} Z` +
    `M${f(cx - a * 0.97)} ${f(y - h * 0.98)} H${f(cx + a * 0.97)} l${f(-w * 0.01)} ${f(h * 0.2)} q${f(-w * 0.3)} ${f(h * 0.08)} ${f(-w * 0.6)} ${f(-h * 0.02)} T${f(cx - a * 0.96)} ${f(y - h * 0.8)} Z`
  return { tiles, lines, ridge, snow }
}

/**
 * Kaiserlicher Bücherturm wie das 文津阁: außen zwei Geschosse (innen drei), sechs Joche, dunkelgrüne Säulen, graue
 * Giebelmauern, Schutzdach zwischen den Geschossen, Hartgiebeldach mit Schnee, in der Mitte oben die Namenstafel; Boden
 * bei y, Breite w. Gibt die Oberkante zurück
 */
function bookTower(b: Bag, cx: number, y: number, w: number, lit: boolean): number {
  const a = w / 2
  const base = w * 0.05
  const f1 = w * 0.2
  const f2 = w * 0.17
  put(b, 'wall', rect(cx - a * 1.04, y - base, w * 1.04 * 1.0, base) + rect(cx - w * 0.1, y - base * 0.55, w * 0.2, base * 0.55))
  const y1 = y - base
  const eave = y1 - f1 - f2 - w * 0.03
  // Giebelmauern bis unters Dach
  put(b, 'wall', rect(cx - a, eave, w * 0.07, y1 - eave) + rect(cx + a - w * 0.07, eave, w * 0.07, y1 - eave))
  const fx0 = cx - a + w * 0.07
  const fw = w - w * 0.14
  const bay = fw / 6
  let cols = ''
  let lat = ''
  let shelf = ''
  for (const [top, hh, rail] of [
    [y1 - f1, f1, false],
    [y1 - f1 - w * 0.03 - f2, f2, true],
  ] as const) {
    put(b, 'arch-far', rect(fx0, top, fw, hh))
    for (let k = 0; k <= 6; k++) cols += rect(fx0 + k * bay - w * 0.006, top, w * 0.012, hh)
    for (let k = 0; k < 6; k++) {
      const x = fx0 + k * bay + bay * 0.12
      const ww = bay * 0.76
      const yy = top + hh * 0.12
      const h2 = hh * (rail ? 0.62 : 0.82)
      lat += rect(x, yy, ww, h2)
      for (let q = 1; q < 4; q++) lat += `M${f(x + (ww * q) / 4)} ${f(yy)} V${f(yy + h2)}`
      for (let q = 1; q < 5; q++) lat += `M${f(x)} ${f(yy + (h2 * q) / 5)} H${f(x + ww)}`
      // hinter dem Gitter ein Regal mit Buchrücken, wo Licht brennt
      if (lit && !rail && (k === 2 || k === 3)) {
        put(b, 'glow', rect(x, yy, ww, h2))
        for (let s = 0; s < 3; s++) for (let q = 0; q < 6; q++) shelf += rect(x + ww * 0.08 + q * ww * 0.15, yy + h2 * (0.12 + s * 0.3), ww * 0.08, h2 * 0.2)
      }
    }
    if (rail) {
      let rl = `M${f(fx0)} ${f(top + hh * 0.8)} H${f(fx0 + fw)} M${f(fx0)} ${f(top + hh)} H${f(fx0 + fw)}`
      for (let x = fx0 + bay * 0.25; x < fx0 + fw; x += bay * 0.25) rl += `M${f(x)} ${f(top + hh * 0.8)} V${f(top + hh)}`
      lat += rl
    }
    // bemalter Balken unter jedem Geschoss
    put(b, 'leaf', rect(fx0, top - w * 0.012, fw, w * 0.012))
  }
  put(b, 'leaf', cols)
  put(b, 'twig', lat)
  put(b, 'inkfill', shelf)
  // Schutzdach zwischen den Geschossen
  const py = y1 - f1
  put(b, 'roof', `M${f(cx - a - w * 0.02)} ${f(py + w * 0.004)} H${f(cx + a + w * 0.02)} L${f(cx + a - w * 0.03)} ${f(py - w * 0.034)} H${f(cx - a + w * 0.03)} Z`)
  put(b, 'snow', `M${f(cx - a - w * 0.01)} ${f(py - w * 0.004)} L${f(cx - a + w * 0.03)} ${f(py - w * 0.034)} H${f(cx + a - w * 0.03)} L${f(cx + a + w * 0.01)} ${f(py - w * 0.004)} q${f(-w * 0.3)} ${f(-w * 0.012)} ${f(-w * 0.5)} ${f(-w * 0.006)} T${f(cx - a - w * 0.01)} ${f(py - w * 0.004)} Z`)
  // Namenstafel
  put(b, 'leaf', rect(cx - w * 0.06, eave + w * 0.004, w * 0.12, w * 0.045))
  put(b, 'glow', rect(cx - w * 0.05, eave + w * 0.01, w * 0.1, w * 0.033))
  const rr = gableRoof(cx, eave, w * 1.02, w * 0.16)
  put(b, 'roof', rr.tiles + rr.ridge)
  put(b, 'farline', rr.lines)
  put(b, 'snow', rr.snow)
  return eave - w * 0.16 * 1.14
}

/** Nebenhaus der Bibliothek mit Hartgiebeldach und breiten Gitterfenstern, hinter denen Licht auf Regale fällt; Boden bei y */
function shelfHall(b: Bag, cx: number, y: number, w: number, h: number, lit: number) {
  const a = w / 2
  put(b, 'wall', rect(cx - a * 1.02, y - h * 0.12, w * 1.02, h * 0.12))
  const top = y - h
  put(b, 'wall', rect(cx - a, top, w * 0.08, h * 0.88) + rect(cx + a - w * 0.08, top, w * 0.08, h * 0.88))
  put(b, 'arch-far', rect(cx - a + w * 0.08, top, w * 0.84, h * 0.88))
  const n = 3
  let lat = ''
  let shelf = ''
  for (let k = 0; k < n; k++) {
    const ww = (w * 0.84) / n
    const x = cx - a + w * 0.08 + k * ww + ww * 0.12
    const yy = top + h * 0.14
    const hh = h * 0.6
    if (k < lit) {
      put(b, 'glow', rect(x, yy, ww * 0.76, hh))
      for (let s = 0; s < 3; s++) for (let q = 0; q < 5; q++) shelf += rect(x + ww * 0.07 + q * ww * 0.14, yy + hh * (0.1 + s * 0.31), ww * 0.07, hh * 0.21)
    }
    lat += rect(x, yy, ww * 0.76, hh)
    for (let q = 1; q < 4; q++) lat += `M${f(x + (ww * 0.76 * q) / 4)} ${f(yy)} V${f(yy + hh)}`
    for (let q = 1; q < 4; q++) lat += `M${f(x)} ${f(yy + (hh * q) / 4)} H${f(x + ww * 0.76)}`
    put(b, 'leaf', rect(x - ww * 0.12 - h * 0.012, top, h * 0.024, h * 0.88))
  }
  put(b, 'twig', lat)
  put(b, 'inkfill', shelf)
  const rr = gableRoof(cx, top, w * 1.02, h * 0.42)
  put(b, 'roof', rr.tiles + rr.ridge)
  put(b, 'farline', rr.lines)
  put(b, 'snow', rr.snow)
}

/** Felsberg aus Taihu-Steinen (假山): gestapelte Blöcke mit Höhlen, Schnee auf den Kanten, obenauf ein kleiner Pavillon; Boden bei y, Breite w */
function rockery(b: Bag, cx: number, y: number, w: number, r: () => number) {
  const h = w * 0.46
  let stones = ''
  let holes = ''
  let caps = ''
  let edge = ''
  const rows = [5, 4, 2]
  let topY = y
  rows.forEach((n, row) => {
    const rw = w * (1 - row * 0.3)
    const sh = h * (0.38 - row * 0.04)
    const by = y - row * h * 0.3
    for (let k = 0; k < n; k++) {
      const sw = (rw / n) * (1.1 + r() * 0.3)
      const sx = cx - rw / 2 + (k + 0.5) * (rw / n) + (r() - 0.5) * sw * 0.2
      const th = sh * (0.8 + r() * 0.5)
      const ps: Q[] = [
        [sx - sw * 0.5, by],
        [sx - sw * 0.55, by - th * 0.45],
        [sx - sw * 0.3, by - th * (0.9 + r() * 0.2)],
        [sx + sw * 0.05, by - th],
        [sx + sw * 0.4, by - th * (0.8 + r() * 0.2)],
        [sx + sw * 0.52, by - th * 0.35],
        [sx + sw * 0.45, by],
      ]
      stones += smooth(ps)
      edge += smooth(ps.slice(1, 6), false)
      if (r() < 0.7) {
        const hx = sx + (r() - 0.5) * sw * 0.4
        const hy = by - th * (0.35 + r() * 0.3)
        holes += smooth([[hx - sw * 0.1, hy], [hx - sw * 0.02, hy - th * 0.14], [hx + sw * 0.1, hy - th * 0.04], [hx + sw * 0.02, hy + th * 0.1]])
      }
      caps += smooth([[sx - sw * 0.28, by - th * 0.86], [sx + sw * 0.05, by - th * 1.03], [sx + sw * 0.36, by - th * 0.8], [sx + sw * 0.05, by - th * 0.9]])
      if (row === rows.length - 1 && k === 0) topY = by - th
    }
  })
  put(b, 'arch', stones)
  put(b, 'farline', edge)
  put(b, 'inkfill', holes + `M${f(cx - w * 0.05)} ${f(y)} v${f(-h * 0.16)} q${f(w * 0.05)} ${f(-h * 0.1)} ${f(w * 0.1)} 0 v${f(h * 0.16)} Z`)
  put(b, 'snow', caps)
  // kleiner Pavillon obenauf
  const px = cx - w * 0.04
  const pw = w * 0.2
  const py = topY + h * 0.04
  put(b, 'leaf', rect(px - pw * 0.36, py - pw * 0.42, pw * 0.06, pw * 0.44) + rect(px + pw * 0.3, py - pw * 0.42, pw * 0.06, pw * 0.44))
  const rf = hallRoof(px, py - pw * 0.42, pw * 1.15, pw * 0.42)
  put(b, 'roof', rf.tiles + rf.ridge)
  put(b, 'snow', snowRoof(px, py - pw * 0.42, pw * 1.08, pw * 0.4))
}

/** Überdachter Wandelgang (游廊) mit roten Säulen, Geländer und Laternen; Boden bei y, Breite w */
function corridor(b: Bag, x0: number, y: number, w: number, H: number) {
  const h = H * 0.09
  put(b, 'wall', rect(x0, y - H * 0.012, w, H * 0.012))
  let cols = ''
  let rail = `M${f(x0)} ${f(y - h * 0.3)} H${f(x0 + w)}`
  for (let x = x0; x <= x0 + w + 0.1; x += w / 6) {
    cols += rect(x - H * 0.004, y - h, H * 0.008, h)
    rail += `M${f(x + w / 12)} ${f(y - h * 0.3)} V${f(y - H * 0.012)}`
  }
  put(b, 'accent', cols)
  put(b, 'leaf', rect(x0, y - h - H * 0.012, w, H * 0.012))
  put(b, 'twig', rail)
  put(b, 'roof', `M${f(x0 - H * 0.02)} ${f(y - h - H * 0.01)} H${f(x0 + w + H * 0.02)} l${f(-H * 0.02)} ${f(-H * 0.04)} H${f(x0)} Z`)
  put(b, 'snow', `M${f(x0 - H * 0.012)} ${f(y - h - H * 0.022)} L${f(x0 + H * 0.004)} ${f(y - h - H * 0.05)} H${f(x0 + w - H * 0.004)} L${f(x0 + w + H * 0.012)} ${f(y - h - H * 0.022)} q${f(-w * 0.5)} ${f(-H * 0.01)} ${f(-w - H * 0.024)} 0 Z`)
}

/**
 * HSK 6, Die Masterarbeit: Januar am alten kaiserlichen Bücherturm (wie 文津阁). Links verschneite Kiefern, eine graue
 * Hofmauer mit Mondtor und das Nebenhaus mit Regalen hinter den Gittern, Bambus, ein Felsberg mit Pavillon; in der Mitte
 * der Turm mit Hartgiebeldach, davor der Teich gegen Feuer mit Steinbrücke und Taihu-Felsen. Nach rechts wird es Nacht:
 * das Hochschulgebäude, in dem nur ein Fenster noch hell ist. Unten Studenten mit Thermosflasche und Bücherstapeln
 */
function buecherturm(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M${f(W * 0.68)} 0 H${f(W + 20)} V${f(H * 0.6)} H${f(W * 0.68)} Z`)
  let clouds = ''
  for (let x = 160 + r() * 120; x < W * 0.7; x += 340 + r() * 240) clouds += cloudStroke(x, H * (0.07 + r() * 0.12), 70 + r() * 60)
  add(out, 'cloud', clouds)
  add(out, 'flake', flakes(r, 0, W * 0.66, H * 0.02, H * 0.44, 0.5))
  let stars = ''
  for (let k = 0; k < W / 80; k++) stars += circle(W * (0.8 + r() * 0.2), H * (0.03 + r() * 0.22), 0.6 + r() * 0.6)
  add(out, 'star', stars)
  add(out, 'moon', crescent(W - H * (0.4 + r() * 0.3), H * 0.12, H * 0.035))
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.06, wide: [1.2, 2], gap: [-0.3, 0.3], shoulders: 1 })
  const y0 = H * 0.48
  const mx = between(c, W * (0.46 + r() * 0.06))
  const nightX = Math.max(mx + H * 1.3, W - H * 0.8 - r() * H * 0.3)
  backRow(c, 0.75, 0, (cv) => {
    const { H, out } = cv
    const y0 = H * 0.48
    const tw = H * 0.64
    // ferne verschneite Kiefern auf dem Hügel hinter dem Park
    const fb: Bag = {}
    for (let x = -10 + r() * 20; x < nightX - H * 0.4; x += H * (0.07 + r() * 0.09)) farPine(fb, x, y0 - H * 0.04, H * (0.12 + r() * 0.08), r, true)
    emit(cv, fb)
    // graue Hofmauer mit Ziegelkappe hinter allem
    let wall = rect(-20, y0 - H * 0.07, nightX - H * 0.3, H * 0.07)
    wall += `M-20 ${f(y0 - H * 0.07)} H${f(nightX - H * 0.32)}`
    add(out, 'wall', wall)
    add(out, 'roof', `M-20 ${f(y0 - H * 0.07)} H${f(nightX - H * 0.32)} l${f(-H * 0.01)} ${f(-H * 0.014)} H-20 Z`)
    add(out, 'snow', `M-20 ${f(y0 - H * 0.084)} H${f(nightX - H * 0.34)} l${f(-H * 0.004)} ${f(-H * 0.006)} H-20 Z`)
    const b: Bag = {}
    type Item = 'kiefern' | 'haus' | 'bambus' | 'felsberg' | 'mondtor' | 'stele' | 'gang' | 'baum'
    const seq: Item[] = ['kiefern', 'haus', 'bambus', 'mondtor', 'felsberg', 'kiefern', 'stele', 'gang', 'baum', 'bambus', 'kiefern', 'haus']
    let x = -H * 0.05 + r() * H * 0.1
    let i = 0
    let lit = 2
    while (x < nightX - H * 0.55) {
      if (x + H * 0.36 > mx - tw * 0.62 && x < mx + tw * 0.66) {
        x = mx + tw * 0.68
        continue
      }
      const it = seq[i++ % seq.length]
      if (it === 'kiefern') {
        pine(b, x + H * 0.06, y0, H * (0.3 + r() * 0.08), r, 1, false, true)
        pine(b, x + H * 0.16, y0, H * (0.24 + r() * 0.06), r, -1, false, true)
        x += H * 0.26
      } else if (it === 'haus') {
        const w = H * (0.34 + r() * 0.06)
        shelfHall(b, x + w / 2, y0, w, H * 0.14, lit)
        lit = lit === 2 ? 1 : 3
        x += w + H * 0.06
      } else if (it === 'bambus') {
        bambooGrove(b, x + H * 0.06, y0, H * 0.24, r, 6)
        put(b, 'snow', circle(x + H * 0.04, y0 - H * 0.2, H * 0.012) + circle(x + H * 0.1, y0 - H * 0.17, H * 0.01))
        x += H * 0.18
      } else if (it === 'felsberg') {
        rockery(b, x + H * 0.24, y0, H * 0.48, r)
        x += H * 0.52
      } else if (it === 'mondtor') {
        // Mondtor in der Mauer
        const cx = x + H * 0.08
        put(b, 'arch-far', circle(cx, y0 - H * 0.05, H * 0.05))
        put(b, 'wall', `M${f(cx - H * 0.05)} ${f(y0)} A${f(H * 0.05)} ${f(H * 0.05)} 0 1 1 ${f(cx + H * 0.05)} ${f(y0)} Z`)
        put(b, 'snow', `M${f(cx - H * 0.08)} ${f(y0 - H * 0.12)} h${f(H * 0.16)} v${f(H * 0.008)} h${f(-H * 0.16)} Z`)
        x += H * 0.18
      } else if (it === 'stele') {
        // Stelenpavillon: Schildkröte mit Steintafel unter einem Pyramidendach
        const cx = x + H * 0.1
        put(b, 'wall', rect(cx - H * 0.1, y0 - H * 0.02, H * 0.2, H * 0.02) + rect(cx - H * 0.025, y0 - H * 0.12, H * 0.05, H * 0.1))
        put(b, 'leaf', rect(cx - H * 0.09, y0 - H * 0.14, H * 0.012, H * 0.12) + rect(cx + H * 0.078, y0 - H * 0.14, H * 0.012, H * 0.12))
        const rf = hallRoof(cx, y0 - H * 0.14, H * 0.24, H * 0.08)
        put(b, 'roof', rf.tiles + rf.ridge)
        put(b, 'snow', snowRoof(cx, y0 - H * 0.14, H * 0.23, H * 0.075))
        x += H * 0.24
      } else if (it === 'gang') {
        corridor(b, x + H * 0.02, y0, H * 0.5, H)
        x += H * 0.56
      } else {
        put(b, 'ink', bareTree(x + H * 0.08, y0, H * (0.24 + r() * 0.06), r))
        x += H * 0.18
      }
    }
    // Hauptmotiv: Turm, Teich davor mit Steinbrücke und Taihu-Felsen, Kiefern daneben
    const top = bookTower(b, mx, y0 - H * 0.02, tw, true)
    void top
    pine(b, mx - tw * 0.7, y0, H * 0.3, r, 1, false, true)
    pine(b, mx + tw * 0.72, y0, H * 0.27, r, -1, false, true)
    emit(cv, b)
    {
      const p: Bag = {}
      const px0 = mx - tw * 0.46
      const px1 = mx + tw * 0.5
      const py = y0 + H * 0.005
      put(p, 'wall', rect(px0 - H * 0.01, py - H * 0.012, px1 - px0 + H * 0.02, H * 0.012))
      put(p, 'water', `M${f(px0)} ${f(py)} H${f(px1)} q${f(H * 0.03)} ${f(H * 0.05)} ${f(-H * 0.05)} ${f(H * 0.075)} H${f(px0 + H * 0.05)} q${f(-H * 0.08)} ${f(-H * 0.03)} ${f(-H * 0.05)} ${f(-H * 0.075)} Z`)
      // Spiegelbild der Säulen und der hellen Fenster
      let mir = ''
      for (let k = 0; k <= 6; k++) mir += `M${f(mx - tw * 0.43 + (k * tw * 0.86) / 6)} ${f(py + H * 0.008)} v${f(H * 0.05)}`
      put(p, 'farline', mir)
      put(p, 'glow', rect(mx - tw * 0.43 + (2 * tw * 0.86) / 6 + H * 0.006, py + H * 0.012, (2 * tw * 0.86) / 6 - H * 0.012, H * 0.03))
      let rip = ''
      for (let k = 0; k < 14; k++) rip += `M${f(px0 + H * 0.05 + r() * (px1 - px0 - H * 0.16))} ${f(py + H * (0.015 + r() * 0.05))} h${f(H * (0.03 + r() * 0.04))}`
      put(p, 'ripple', rip)
      put(p, 'farline', `M${f(px0)} ${f(py)} H${f(px1)}`)
      put(p, 'snow', `M${f(px0 + H * 0.1)} ${f(py + H * 0.02)} h${f(H * 0.12)} q${f(-H * 0.02)} ${f(H * 0.012)} ${f(-H * 0.12)} 0 Z`)
      // Steinbrücke links über den Zulauf, Taihu-Felsen rechts
      const bx = px0 + H * 0.02
      put(p, 'wall', archBridge(bx, py + H * 0.04, H * 0.22))
      put(p, 'farline', archRail(bx, py + H * 0.04, H * 0.22))
      put(p, 'snow', `M${f(bx - H * 0.08)} ${f(py + H * 0.02)} Q${f(bx)} ${f(py - H * 0.03)} ${f(bx + H * 0.08)} ${f(py + H * 0.02)} Q${f(bx)} ${f(py - H * 0.018)} ${f(bx - H * 0.08)} ${f(py + H * 0.02)} Z`)
      taihu(p, px1 - H * 0.02, py + H * 0.03, H * 0.16, r)
      taihu(p, px1 + H * 0.06, py + H * 0.035, H * 0.1, r)
      bambooGrove(p, px1 + H * 0.12, py + H * 0.02, H * 0.2, r, 4)
      emit(cv, p)
    }
    // rechts in der Nacht: Hochschulgebäude, nur ein Fenster hell
    {
      const t: Bag = {}
      let dark = ''
      let one = ''
      for (let x = nightX - H * 0.45; x < W + 10; x += H * (0.16 + r() * 0.08)) {
        const w = H * (0.12 + r() * 0.06)
        const h = H * (0.14 + r() * 0.1)
        put(t, 'arch-far', rect(x, y0 - h, w, h))
        for (let fy = y0 - h + H * 0.025; fy < y0 - H * 0.03; fy += H * 0.03)
          for (let fx = x + w * 0.12; fx < x + w * 0.82; fx += H * 0.024) dark += rect(fx, fy, H * 0.012, H * 0.014)
      }
      // das Institut: breiter Bau mit Vordach, ganz oben das eine helle Fenster
      const iw = H * 0.42
      const ih = H * 0.3
      const ix = nightX
      put(t, 'arch-far', rect(ix - iw / 2, y0 - ih, iw, ih))
      put(t, 'roof', rect(ix - iw * 0.54, y0 - ih - H * 0.012, iw * 1.08, H * 0.014) + rect(ix - iw * 0.2, y0 - H * 0.07, iw * 0.4, H * 0.01))
      for (let fy = y0 - ih + H * 0.03; fy < y0 - H * 0.09; fy += H * 0.04)
        for (let fx = ix - iw * 0.44; fx < ix + iw * 0.4; fx += H * 0.04) {
          if (!one && fy > y0 - ih + H * 0.06 && fx > ix) one = rect(fx, fy, H * 0.024, H * 0.026)
          else dark += rect(fx, fy, H * 0.024, H * 0.026)
        }
      put(t, 'inkfill', dark)
      emit(cv, t)
      const [ox, oy] = one.slice(1).split(' ').map(Number)
      add(out, 'halo', circle(ox + H * 0.012, oy + H * 0.013, H * 0.05))
      add(out, 'glow', one)
    }
  })
  mist(c, 0.48, 0.13)
  foreBank(c, 'schnee')
  // unten: Studenten mit Büchern und Thermosflasche, einer fegt Schnee, Rad mit Bücherkorb, am Abend die Laterne
  const Y = H * 0.975
  lowSpots(c, 120 + r() * 60, 180, 36).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [0, 1, 3, 2])
    if (x > nightX - H * 0.4) {
      lampAt(c, x, H * 0.2, -1)
      const hand = coatPerson(c, x + H * 0.08, H * 0.115, -1, 'trag')
      add(out, 'inkfill', rect(hand.x - H * 0.016, hand.y - H * 0.03, H * 0.03, H * 0.03))
      return
    }
    if (k === 0) {
      // zwei mit Bücherstapeln
      for (const [dx, dir] of [[0, 1], [H * 0.08, -1]] as const) {
        const hand = person(c, x + dx, H * 0.115, dir, 'trag')
        let st = ''
        for (let q = 0; q < 4; q++) st += rect(hand.x - H * 0.016 + (q % 2) * H * 0.003, hand.y - H * 0.008 * (q + 1), H * 0.03, H * 0.007)
        add(out, q0(dir), st)
      }
    } else if (k === 1) {
      // Lena mit Thermosflasche und Rucksack, daneben Professor mit Brille im Mantel
      const hand = coatPerson(c, x, H * 0.115, 1, 'trag')
      add(out, 'accent', rect(hand.x - H * 0.005, hand.y - H * 0.04, H * 0.012, H * 0.04))
      coatPerson(c, x + H * 0.08, H * 0.125, -1, 'steh')
    } else if (k === 2) {
      // Schneefeger mit Besen
      const hand = person(c, x, H * 0.12, 1, 'schieb')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + H * 0.05)} ${f(Y - H * 0.01)}`)
      add(out, 'twig', `M${f(hand.x + H * 0.04)} ${f(Y)} l${f(H * 0.03)} ${f(-H * 0.02)} M${f(hand.x + H * 0.045)} ${f(Y)} l${f(H * 0.035)} ${f(-H * 0.008)}`)
      add(out, 'snow', `M${f(hand.x + H * 0.06)} ${f(Y)} q${f(H * 0.03)} ${f(-H * 0.03)} ${f(H * 0.06)} 0 Z`)
    } else if (k === 3) {
      // Fahrrad mit Bücherkorb
      bikeRider(c, x, H * 0.12, 1)
    } else {
      // Mädchen liest im Gehen
      const hand = coatPerson(c, x, H * 0.115, 1, 'schau')
      add(out, 'snow', `M${f(hand.x - H * 0.014)} ${f(hand.y - H * 0.004)} l${f(H * 0.014)} ${f(H * 0.006)} l${f(H * 0.014)} ${f(-H * 0.006)} v${f(-H * 0.018)} l${f(-H * 0.014)} ${f(H * 0.006)} l${f(-H * 0.014)} ${f(-H * 0.006)} Z`)
    }
  })
}

const q0 = (dir: number): InkClass => (dir > 0 ? 'inkfill' : 'accent')

/** Ellipse um (cx, cy) mit Halbachsen rx, ry */
const oval = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f(cx - rx)} ${f(cy)} A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)} A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)} Z`

/** Glied als Umriss: Punkte [x, y, Breite], dazwischen gerade Kanten, Enden gerundet */
function limbShape(ps: [number, number, number][]): string {
  const left: Q[] = []
  const right: Q[] = []
  ps.forEach(([x, y, w], i) => {
    const [ax, ay] = ps[Math.max(0, i - 1)]
    const [bx, by] = ps[Math.min(ps.length - 1, i + 1)]
    const dx = bx - ax
    const dy = by - ay
    const l = Math.hypot(dx, dy) || 1
    left.push([x - (dy / l) * w * 0.5, y + (dx / l) * w * 0.5])
    right.push([x + (dy / l) * w * 0.5, y - (dx / l) * w * 0.5])
  })
  return smooth([...left, ...right.reverse()])
}

/**
 * Pferd von der Seite (Widerristhöhe s, Hufe auf y, Blick nach dir): Rumpf, gebogener Hals, Kopf mit Maul und Ohren,
 * Mähne, Schweif und vier Beine mit Knie, Sprunggelenk und Huf; `step` 0–1 setzt die Beine im Schritt
 */
function horse(x: number, y: number, s: number, dir: number, step = 0.5): { near: string; far: string; mane: string } {
  const P = (u: number, v: number, corner?: number): Q => (corner ? [x + dir * u * s, y - v * s, corner] : [x + dir * u * s, y - v * s])
  const L = (u: number, v: number, w: number): [number, number, number] => [x + dir * u * s, y - v * s, w * s]
  const body = smooth([
    P(0.18, 1.0), P(-0.1, 0.94), P(-0.42, 0.98), P(-0.56, 0.9), P(-0.62, 0.74), P(-0.56, 0.58), P(-0.3, 0.52),
    P(0.02, 0.5), P(0.26, 0.55), P(0.4, 0.7), P(0.52, 0.96), P(0.62, 1.12), P(0.7, 1.16), P(0.86, 1.02), P(0.93, 1.06),
    P(0.92, 1.16), P(0.8, 1.3), P(0.7, 1.42), P(0.68, 1.54, 1), P(0.63, 1.44), P(0.58, 1.43), P(0.42, 1.26), P(0.28, 1.08),
  ])
  const leg = (hx: number, sw: number, back: boolean) => {
    const a = sw * 0.12
    return back
      ? limbShape([L(hx, 0.66, 0.17), L(hx - 0.06 + a, 0.32, 0.08), L(hx - 0.02 + a * 1.4, 0.08, 0.05), L(hx + a * 1.6, 0.01, 0.07)])
      : limbShape([L(hx, 0.64, 0.13), L(hx + a * 0.6, 0.3, 0.07), L(hx + a * 1.2, 0.08, 0.05), L(hx + a * 1.5 + 0.03, 0.01, 0.07)])
  }
  const t = step * 2 - 1
  const near = body + leg(0.3, t, false) + leg(-0.46, -t, true)
  const far = leg(0.22, -t, false) + leg(-0.38, t, true)
  const mane =
    smooth([P(0.66, 1.46), P(0.52, 1.36), P(0.36, 1.18), P(0.2, 1.04), P(0.26, 1.12), P(0.42, 1.3), P(0.58, 1.48)]) +
    smooth([P(-0.56, 0.92), P(-0.7, 0.8), P(-0.74, 0.5), P(-0.7, 0.36), P(-0.64, 0.56), P(-0.6, 0.78)])
  return { near, far, mane }
}

/** Pferdeschlitten auf dem Eis: Pferd mit rotem Kummet, Glöckchen und Quaste, Deichsel, Kastenschlitten mit Kutscher und Fahrgästen */
function horseSleigh(c: Ctx, x: number, s: number, dir: number, step: number) {
  const { H, out } = c
  const y = H * 0.975
  const hs = horse(x, y, s, dir, step)
  add(out, 'inkfill', hs.far)
  add(out, 'roof', hs.near)
  add(out, 'inkfill', hs.mane)
  // Kummet, Geschirr, Glöckchen, rote Quaste am Kopf
  const cx = x + dir * s * 0.42
  add(out, 'accent', smooth([[cx - dir * s * 0.02, y - s * 0.66], [cx + dir * s * 0.12, y - s * 0.86], [cx + dir * s * 0.14, y - s * 1.14], [cx + dir * s * 0.04, y - s * 1.2], [cx + dir * s * 0.05, y - s * 0.9], [cx - dir * s * 0.08, y - s * 0.7]]))
  add(out, 'accent', circle(x + dir * s * 0.66, y - s * 1.46, s * 0.06))
  add(out, 'glow', circle(cx + dir * s * 0.06, y - s * 0.78, s * 0.035) + circle(cx + dir * s * 0.12, y - s * 0.92, s * 0.035))
  add(out, 'ink', `M${f(x - dir * s * 0.2)} ${f(y - s * 0.62)} H${f(x + dir * s * 0.3)} M${f(x - dir * s * 0.3)} ${f(y - s * 0.94)} L${f(x - dir * s * 0.32)} ${f(y - s * 0.56)}`)
  // Deichsel und Schlitten dahinter
  const sx = x - dir * s * 1.25
  add(out, 'ink', `M${f(cx)} ${f(y - s * 0.72)} L${f(sx + dir * s * 0.45)} ${f(y - s * 0.42)}`)
  add(out, 'ink', `M${f(sx - dir * s * 0.5)} ${f(y - s * 0.03)} H${f(sx + dir * s * 0.5)} q${f(dir * s * 0.16)} 0 ${f(dir * s * 0.16)} ${f(-s * 0.16)}`)
  add(out, 'accent', `M${f(sx - dir * s * 0.46)} ${f(y - s * 0.12)} H${f(sx + dir * s * 0.44)} L${f(sx + dir * s * 0.52)} ${f(y - s * 0.42)} H${f(sx - dir * s * 0.46)} Z`)
  add(out, 'glow', rect(sx - s * 0.42, y - s * 0.32, s * 0.84, s * 0.04))
  add(out, 'ink', `M${f(sx - dir * s * 0.3)} ${f(y - s * 0.03)} v${f(-s * 0.1)} M${f(sx + dir * s * 0.3)} ${f(y - s * 0.03)} v${f(-s * 0.1)}`)
  // Kutscher mit Fellmütze vorn, zwei Fahrgäste
  for (const [dx, sz] of [[0.3, 0.62], [-0.08, 0.56], [-0.32, 0.5]] as const) {
    const p = figure(sx + dir * s * dx, y - s * 0.38, s * sz, dir, 'sitz')
    add(out, 'ink', p.body)
    add(out, 'inkfill', p.torso + p.head)
  }
  add(out, 'roof', rect(sx + dir * s * 0.3 - s * 0.08, y - s * 0.38 - s * 0.62 * 0.98, s * 0.16, s * 0.08))
  add(out, 'ink', `M${f(sx + dir * s * 0.36)} ${f(y - s * 0.7)} Q${f(sx + dir * s * 0.8)} ${f(y - s * 1.3)} ${f(x - dir * s * 0.1)} ${f(y - s * 1.1)}`)
}

/**
 * Eisbau aus Blöcken (Harbiner Eisfest): Körper, Fugen, Licht von innen. `kind` 'tor' = Stadttor mit drei Bögen und
 * zweistöckigem Torturm, 'pagode' = siebenstöckige Eispagode, 'mauer' = Mauer mit Zinnen und Rutsche, 'halle' = Halle
 * mit Schwungdach; Boden bei y, Breite w. Gibt die Oberkante zurück
 */
function iceBuild(b: Bag, kind: 'tor' | 'pagode' | 'mauer' | 'halle', cx: number, y: number, w: number): number {
  const joints = (x: number, top: number, ww: number, hh: number, bh: number) => {
    let d = ''
    let row = 0
    for (let yy = y - bh; yy > top + 0.5; yy -= bh, row++) {
      d += `M${f(x)} ${f(yy)} H${f(x + ww)}`
      for (let xx = x + (row % 2 ? bh : bh * 2); xx < x + ww - 1; xx += bh * 2) d += `M${f(xx)} ${f(yy)} v${f(Math.min(bh, yy - top))}`
    }
    void hh
    return d
  }
  const bh = w * 0.045
  let top = y
  const iceRoof = (x: number, yy: number, ww: number, hh: number) => {
    const rr = hallRoof(x, yy, ww, hh)
    put(b, 'water', rr.tiles)
    put(b, 'glow', rr.ridge)
    put(b, 'snow', `M${f(x - ww * 0.5)} ${f(yy - hh * 0.32)} Q${f(x - ww * 0.43)} ${f(yy + hh * 0.04)} ${f(x - ww * 0.34)} ${f(yy)} H${f(x + ww * 0.34)} Q${f(x + ww * 0.43)} ${f(yy + hh * 0.04)} ${f(x + ww * 0.5)} ${f(yy - hh * 0.32)} L${f(x + ww * 0.47)} ${f(yy - hh * 0.22)} Q${f(x + ww * 0.4)} ${f(yy - hh * 0.1)} ${f(x + ww * 0.33)} ${f(yy - hh * 0.12)} H${f(x - ww * 0.33)} Q${f(x - ww * 0.4)} ${f(yy - hh * 0.1)} ${f(x - ww * 0.47)} ${f(yy - hh * 0.22)} Z`)
  }
  if (kind === 'tor') {
    const h = w * 0.34
    put(b, 'halo', oval(cx, y - h * 1.1, w * 0.62, h * 1.3))
    put(b, 'glow', rect(cx - w / 2, y - h, w, h))
    put(b, 'midline', rect(cx - w / 2, y - h, w, h))
    put(b, 'farline', joints(cx - w / 2, y - h, w, h, bh))
    let arches = ''
    for (const k of [-0.3, 0, 0.3]) {
      const aw = w * (k === 0 ? 0.17 : 0.12)
      const ah = h * (k === 0 ? 0.72 : 0.56)
      arches += `M${f(cx + k * w - aw / 2)} ${f(y)} V${f(y - ah + aw / 2)} A${f(aw / 2)} ${f(aw / 2)} 0 0 1 ${f(cx + k * w + aw / 2)} ${f(y - ah + aw / 2)} V${f(y)} Z`
    }
    put(b, 'snow', arches)
    // Zinnen
    let cren = ''
    for (let x = cx - w / 2; x < cx + w / 2 - 1; x += w / 14) cren += rect(x, y - h - w * 0.03, w / 28, w * 0.03)
    put(b, 'water', cren)
    // Torturm mit zwei Dächern
    const tw = w * 0.5
    const t1 = y - h - w * 0.03
    put(b, 'glow', rect(cx - tw / 2, t1 - h * 0.5, tw, h * 0.5) + rect(cx - tw * 0.36, t1 - h * 1.0, tw * 0.72, h * 0.32))
    put(b, 'midline', rect(cx - tw / 2, t1 - h * 0.5, tw, h * 0.5) + rect(cx - tw * 0.36, t1 - h * 1.0, tw * 0.72, h * 0.32))
    let win = ''
    for (let k = 0; k < 5; k++) win += rect(cx - tw * 0.4 + k * tw * 0.18, t1 - h * 0.4, tw * 0.1, h * 0.26)
    for (let k = 0; k < 3; k++) win += rect(cx - tw * 0.26 + k * tw * 0.2, t1 - h * 0.92, tw * 0.1, h * 0.18)
    put(b, 'snow', win)
    iceRoof(cx, t1 - h * 0.5, tw * 1.3, h * 0.28)
    iceRoof(cx, t1 - h * 1.0, tw * 0.98, h * 0.3)
    top = t1 - h * 1.3
  } else if (kind === 'pagode') {
    put(b, 'halo', oval(cx, y - w * 1.4, w * 0.9, w * 1.7))
    let yy = y
    let ww = w
    const fh = w * 0.34
    for (let k = 0; k < 7; k++) {
      const hh = fh * (k === 0 ? 1.2 : 0.8 - k * 0.03)
      put(b, 'glow', rect(cx - ww * 0.4, yy - hh, ww * 0.8, hh))
      put(b, 'midline', rect(cx - ww * 0.4, yy - hh, ww * 0.8, hh))
      put(b, 'farline', joints(cx - ww * 0.4, yy - hh, ww * 0.8, hh, bh * 0.8))
      put(b, 'snow', `M${f(cx - ww * 0.08)} ${f(yy - hh * 0.12)} V${f(yy - hh * 0.6)} A${f(ww * 0.08)} ${f(ww * 0.08)} 0 0 1 ${f(cx + ww * 0.08)} ${f(yy - hh * 0.6)} V${f(yy - hh * 0.12)} Z`)
      iceRoof(cx, yy - hh, ww * 1.15, fh * 0.42)
      yy -= hh + fh * 0.3
      ww *= 0.86
    }
    put(b, 'glow', `M${f(cx)} ${f(yy - w * 0.5)} l${f(w * 0.05)} ${f(w * 0.5)} h${f(-w * 0.1)} Z` + circle(cx, yy - w * 0.12, w * 0.06) + circle(cx, yy - w * 0.28, w * 0.05))
    top = yy - w * 0.5
  } else if (kind === 'halle') {
    const h = w * 0.3
    put(b, 'halo', oval(cx, y - h * 0.8, w * 0.62, h * 1.1))
    put(b, 'water', rect(cx - w * 0.5, y - w * 0.04, w, w * 0.04) + rect(cx - w * 0.44, y - h, w * 0.88, h))
    put(b, 'midline', rect(cx - w * 0.44, y - h, w * 0.88, h))
    put(b, 'farline', joints(cx - w * 0.44, y - h, w * 0.88, h, bh))
    let cols = ''
    for (let k = 0; k <= 5; k++) cols += rect(cx - w * 0.42 + k * w * 0.168, y - h, w * 0.03, h)
    put(b, 'glow', cols)
    iceRoof(cx, y - h, w * 1.18, h * 0.62)
    top = y - h - h * 0.62
  } else {
    const h = w * 0.16
    put(b, 'water', rect(cx - w / 2, y - h, w, h))
    put(b, 'midline', rect(cx - w / 2, y - h, w, h))
    put(b, 'farline', joints(cx - w / 2, y - h, w, h, bh * 0.6))
    let cren = ''
    for (let x = cx - w / 2; x < cx + w / 2 - 1; x += w / 18) cren += rect(x, y - h - w * 0.025, w / 36, w * 0.025)
    put(b, 'water', cren)
    put(b, 'glow', rect(cx - w / 2, y - h * 0.55, w, h * 0.12))
    top = y - h
  }
  return top
}

/** Birke im Reif: weißer Stamm mit dunklen Flecken, feine hängende Zweige, Rauhreif als helle Tupfen; Boden bei y */
function rimeBirch(b: Bag, x: number, y: number, h: number, r: () => number) {
  const lean = (r() - 0.5) * h * 0.08
  put(b, 'wall', `M${f(x - h * 0.016)} ${f(y)} L${f(x + lean - h * 0.006)} ${f(y - h)} h${f(h * 0.012)} L${f(x + h * 0.016)} ${f(y)} Z`)
  let marks = ''
  for (let k = 0; k < 6; k++) {
    const t = 0.1 + k * 0.14 + r() * 0.05
    marks += rect(x + lean * t - h * 0.012, y - h * t, h * 0.016, h * 0.008)
  }
  put(b, 'inkfill', marks)
  let tw = ''
  let rime = ''
  for (let k = 0; k < 9; k++) {
    const t = 0.35 + (k / 9) * 0.6
    const sx = x + lean * t
    const sy = y - h * t
    const side = k % 2 ? 1 : -1
    const ex = sx + side * h * (0.14 + r() * 0.1)
    const ey = sy - h * 0.08
    tw += `M${f(sx)} ${f(sy)} Q${f(sx + side * h * 0.08)} ${f(sy - h * 0.1)} ${f(ex)} ${f(ey)} q${f(side * h * 0.02)} ${f(h * 0.08)} ${f(side * h * 0.01)} ${f(h * 0.18)}`
    for (let q = 0; q < 3; q++) rime += circle(ex - side * q * h * 0.03, ey + q * h * 0.04, h * 0.014)
  }
  put(b, 'twig', tw)
  put(b, 'snow', rime)
}

/**
 * HSK 6, Nach Harbin: das Eis- und Schneefest in der Nacht. Links Birken im Reif und eine große Schneeskulptur mit
 * Tempelrelief, dann eine Eismauer mit Zinnen und einer Rutsche voller Kinder; in der Mitte das Eistor mit Torturm und
 * die leuchtende Eispagode, daneben Eishallen. Rechts der Songhua: in der Ferne die alte Eisenbrücke mit einem
 * Nachtzug. Unten auf dem gefrorenen Fluss ein Pferdeschlitten, Eisläufer, Kinder auf Eisstühlen, Leute in Daunenmänteln
 */
function eisfest(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.58)} H-20 Z`)
  let stars = ''
  for (let k = 0; k < W / 40; k++) stars += circle(r() * W, H * (0.02 + r() * 0.26), 0.6 + r() * 0.7)
  add(out, 'star', stars)
  const moonX = W * (0.15 + r() * 0.1)
  add(out, 'halo', circle(moonX, H * 0.12, H * 0.08))
  add(out, 'moon', circle(moonX, H * 0.12, H * 0.04))
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.34, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.2], shoulders: 1 })
  const y0 = H * 0.48
  const mx = between(c, W * (0.44 + r() * 0.06))
  const riverX = Math.max(mx + H * 1.5, W - H * 1.3)
  backRow(c, 0.75, 0, (cv) => {
    const { H, out } = cv
    const y0 = H * 0.48
    // ferne Stadtlichter
    let far = ''
    let farLit = ''
    for (let x = -20 + r() * 30; x < riverX; x += H * (0.09 + r() * 0.06)) {
      const w = H * (0.06 + r() * 0.05)
      const h = H * (0.08 + r() * 0.1)
      far += rect(x, y0 - h, w, h)
      for (let q = 0; q < 3; q++) if (r() < 0.6) farLit += rect(x + w * (0.2 + r() * 0.5), y0 - h * (0.3 + r() * 0.5), H * 0.008, H * 0.01)
    }
    add(out, 'far', far)
    add(out, 'glow', farLit)
    const b: Bag = {}
    type Item = 'birken' | 'skulptur' | 'rutsche' | 'halle' | 'turm' | 'mauer'
    const seq: Item[] = ['birken', 'skulptur', 'rutsche', 'birken', 'halle', 'mauer', 'turm', 'halle', 'birken', 'mauer']
    let x = -H * 0.05 + r() * H * 0.1
    let i = 0
    const slides: [number, number, number, number][] = []
    while (x < riverX - H * 0.4) {
      if (x + H * 0.36 > mx - H * 0.62 && x < mx + H * 0.5) {
        x = mx + H * 0.52
        continue
      }
      const it = seq[i++ % seq.length]
      if (it === 'birken') {
        for (let k = 0; k < 3; k++) rimeBirch(b, x + H * (0.04 + k * 0.07), y0 + H * 0.005, H * (0.24 + r() * 0.1), r)
        x += H * 0.26
      } else if (it === 'skulptur') {
        // Schneeskulptur: weißer Block mit gemeißeltem Tempel, Wolken und Kranichen
        const sw = H * 0.48
        const sh = H * 0.26
        const sx = x + H * 0.02
        put(b, 'wall', smooth([[sx, y0, 1], [sx + sw * 0.02, y0 - sh * 0.7], [sx + sw * 0.2, y0 - sh * 0.95], [sx + sw * 0.5, y0 - sh], [sx + sw * 0.8, y0 - sh * 0.92], [sx + sw, y0 - sh * 0.6], [sx + sw, y0, 1]]))
        const tc = sx + sw * 0.5
        const rr = hallRoof(tc, y0 - sh * 0.45, sw * 0.42, sh * 0.2)
        put(b, 'farline', rr.tiles + rect(tc - sw * 0.16, y0 - sh * 0.45, sw * 0.32, sh * 0.3) + `M${f(tc - sw * 0.16)} ${f(y0 - sh * 0.15)} H${f(tc + sw * 0.16)}`)
        let cl = ''
        for (const [cx2, cy2, cw] of [[0.16, 0.62, 0.14], [0.84, 0.55, 0.12], [0.3, 0.25, 0.1], [0.72, 0.2, 0.1]] as const) cl += cloudStroke(sx + sw * cx2 - (sw * cw) / 2, y0 - sh * cy2, sw * cw)
        put(b, 'farline', cl)
        put(b, 'farline', `M${f(sx + sw * 0.62)} ${f(y0 - sh * 0.82)} q${f(sw * 0.05)} ${f(-sh * 0.08)} ${f(sw * 0.1)} 0 M${f(sx + sw * 0.67)} ${f(y0 - sh * 0.82)} l${f(sw * 0.06)} ${f(sh * 0.03)}`)
        x += sw + H * 0.06
      } else if (it === 'rutsche') {
        // Eisturm mit langer Rutsche nach rechts unten
        const tx = x + H * 0.06
        const top = iceBuild(b, 'mauer', tx, y0, H * 0.14)
        put(b, 'water', rect(tx - H * 0.05, y0 - H * 0.2, H * 0.1, H * 0.2 - (y0 - top)))
        put(b, 'farline', `M${f(tx - H * 0.05)} ${f(y0 - H * 0.1)} H${f(tx + H * 0.05)} M${f(tx - H * 0.05)} ${f(y0 - H * 0.15)} H${f(tx + H * 0.05)}`)
        put(b, 'glow', rect(tx - H * 0.015, y0 - H * 0.18, H * 0.03, H * 0.04))
        slides.push([tx + H * 0.05, y0 - H * 0.19, tx + H * 0.5, y0 - H * 0.01])
        x += H * 0.56
      } else if (it === 'halle') {
        iceBuild(b, 'halle', x + H * 0.16, y0, H * 0.3)
        x += H * 0.38
      } else if (it === 'turm') {
        iceBuild(b, 'pagode', x + H * 0.08, y0, H * 0.1)
        x += H * 0.2
      } else {
        iceBuild(b, 'mauer', x + H * 0.24, y0, H * 0.46)
        x += H * 0.52
      }
    }
    // Hauptmotiv: Eistor links, Eispagode rechts daneben, Eismauer dazwischen
    iceBuild(b, 'mauer', mx - H * 0.04, y0, H * 0.9)
    iceBuild(b, 'tor', mx - H * 0.28, y0, H * 0.46)
    iceBuild(b, 'pagode', mx + H * 0.26, y0, H * 0.14)
    emit(cv, b, ['halo', 'water', 'arch-far', 'roof', 'wall', 'arch', 'leaf', 'inkfill', 'glow', 'midline', 'farline', 'twig', 'ink', 'accent', 'snow'])
    for (const [x0, y1, x1, y2] of slides) {
      add(out, 'water', `M${f(x0)} ${f(y1)} Q${f(x0 + (x1 - x0) * 0.4)} ${f(y1 + (y2 - y1) * 0.9)} ${f(x1)} ${f(y2)} v${f(H * 0.012)} Q${f(x0 + (x1 - x0) * 0.4)} ${f(y1 + (y2 - y1) * 0.9 + H * 0.016)} ${f(x0)} ${f(y1 + H * 0.016)} Z`)
      add(out, 'glow', `M${f(x0)} ${f(y1 + H * 0.004)} Q${f(x0 + (x1 - x0) * 0.4)} ${f(y1 + (y2 - y1) * 0.9 + H * 0.004)} ${f(x1)} ${f(y2 + H * 0.004)} v${f(H * 0.003)} Q${f(x0 + (x1 - x0) * 0.4)} ${f(y1 + (y2 - y1) * 0.9 + H * 0.007)} ${f(x0)} ${f(y1 + H * 0.007)} Z`)
      // Kinder rutschen
      for (const t of [0.25, 0.62]) {
        const kx = x0 + (x1 - x0) * t
        const ky = y1 + (y2 - y1) * (1 - (1 - t) * (1 - t)) - H * 0.004
        const kid = figure(kx, ky, H * 0.05, 1, 'sitz')
        add(out, 'ink', kid.body)
        add(out, 'inkfill', kid.torso + kid.head)
        add(out, 'accent', circle(kx, ky - H * 0.05 * 0.88, H * 0.006))
      }
    }
    // rechts: der Songhua mit der alten Eisenbrücke und dem Nachtzug
    {
      const by = y0 - H * 0.07
      let truss = rect(riverX - H * 0.2, by, W - riverX + H * 0.4, H * 0.008)
      for (let px = riverX - H * 0.1; px < W + 20; px += H * 0.36) {
        truss += `M${f(px)} ${f(by)} Q${f(px + H * 0.18)} ${f(by - H * 0.07)} ${f(px + H * 0.36)} ${f(by)}`
        for (let q = 1; q < 6; q++) truss += `M${f(px + q * H * 0.06)} ${f(by)} L${f(px + q * H * 0.06 + H * 0.03)} ${f(by - H * 0.05 * Math.sin((q / 6) * Math.PI))}`
        truss += `M${f(px)} ${f(by + H * 0.008)} v${f(H * 0.07)}`
      }
      add(out, 'farline', truss)
      const tr = train(riverX + H * 0.1, by, H * 0.14, 6)
      add(out, 'far', tr.cars)
      add(out, 'glow', tr.windows)
      add(out, 'water', `M${f(riverX - H * 0.3)} ${f(y0)} H${f(W + 20)} V${f(y0 + H * 0.04)} H${f(riverX - H * 0.3)} Z`)
    }
  })
  mist(c, 0.48, 0.13)
  foreBank(c, 'schnee')
  // unten auf dem Eis
  const Y = H * 0.975
  lowSpots(c, 110 + r() * 60, 180, 36).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 2, 0, 3, 4])
    if (k === 0) {
      horseSleigh(c, x + H * 0.07, H * 0.09, 1, 0.3 + r() * 0.4)
    } else if (k === 1) {
      for (const [dx, dir] of [[0, 1], [H * 0.07, 1]] as const) {
        const s = skater(x + dx, Y, H * 0.1, dir)
        add(out, 'ink', s.body)
        add(out, 'inkfill', s.head)
        add(out, 'accent', s.scarf)
      }
    } else if (k === 2) {
      const s = iceSled(x, Y, H * 0.08, 1)
      add(out, 'ink', s.body)
      add(out, 'inkfill', s.head)
      add(out, 'roof', s.seat)
      coatPerson(c, x + H * 0.07, H * 0.12, -1, 'steh')
    } else if (k === 3) {
      // Lena und Xinyi in dicken Daunenmänteln, eine fotografiert
      const hand = coatPerson(c, x, H * 0.12, 1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.008, hand.y - H * 0.012, H * 0.018, H * 0.012))
      coatPerson(c, x + H * 0.075, H * 0.115, -1, 'steh')
    } else {
      // Verkäufer mit Bingtanghulu
      tanghulu(c, x, H * 0.12)
    }
  })
}

/**
 * Bauernhaus im Nordosten (东北): breiter Backsteinbau mit flachem Satteldach und Schnee, lange Fensterreihe mit
 * Scherenschnitten, Tür mit roten Spruchbändern und 福, freistehender Schornstein am Giebel (跨海烟囱) mit Rauch,
 * Mais- und Chilizöpfe; `v` wählt Fensterzahl, Schornsteinseite, Zaun, Laternenstange. Boden bei y
 */
function neHouse(b: Bag, x: number, y: number, w: number, h: number, v: number, r: () => number) {
  const wins = 2 + (v % 3)
  const chim = v % 2 ? 1 : -1
  put(b, 'wall', rect(x, y - h, w, h))
  // Backsteinlagen als feine Linien
  let brick = ''
  for (let yy = y - h * 0.1; yy > y - h; yy -= h * 0.12) brick += `M${f(x)} ${f(yy)} H${f(x + w)}`
  put(b, 'farline', brick)
  // Dach mit Schnee und Ziegelfirst
  const rh = h * (0.55 + (v % 2) * 0.12)
  const thatch = v % 3 === 2
  put(b, thatch ? 'glow' : 'roof', `M${f(x - w * 0.05)} ${f(y - h + h * 0.04)} L${f(x + w * 0.5)} ${f(y - h - rh)} L${f(x + w * 1.05)} ${f(y - h + h * 0.04)} Z`)
  if (thatch) {
    let st = ''
    for (let k = 1; k < 12; k++) st += `M${f(x - w * 0.05 + (k * w * 1.1) / 12)} ${f(y - h + h * 0.04)} L${f(x + w * 0.5 + ((k - 6) * w * 0.02))} ${f(y - h - rh * 0.7)}`
    put(b, 'twig', st)
  } else {
    let tl = ''
    for (let k = 1; k < 4; k++) tl += `M${f(x - w * 0.05 + (k * w * 0.55) / 4)} ${f(y - h + h * 0.04 - (k * (rh + h * 0.04)) / 4)} H${f(x + w * 1.05 - (k * w * 0.55) / 4)}`
    put(b, 'farline', tl)
  }
  put(b, 'snow', `M${f(x - w * 0.03)} ${f(y - h - h * 0.02)} L${f(x + w * 0.5)} ${f(y - h - rh)} L${f(x + w * 1.03)} ${f(y - h - h * 0.02)} q${f(-w * 0.2)} ${f(-h * 0.06)} ${f(-w * 0.32)} ${f(-h * 0.02)} T${f(x + w * 0.5)} ${f(y - h - rh * 0.78)} q${f(-w * 0.15)} ${f(rh * 0.3)} ${f(-w * 0.3)} ${f(rh * 0.5)} T${f(x - w * 0.03)} ${f(y - h - h * 0.02)} Z`)
  // Tür in der Mitte oder etwas versetzt, mit Spruchbändern und 福
  const dx = x + w * (0.42 + ((v * 7) % 3) * 0.06)
  const dw = w * 0.12
  put(b, 'roof', rect(dx, y - h * 0.72, dw, h * 0.72))
  put(b, 'accent', rect(dx - w * 0.035, y - h * 0.72, w * 0.025, h * 0.66) + rect(dx + dw + w * 0.01, y - h * 0.72, w * 0.025, h * 0.66) + rect(dx - w * 0.03, y - h * 0.82, dw + w * 0.06, h * 0.07))
  put(b, 'accent', `M${f(dx + dw / 2)} ${f(y - h * 0.5)} l${f(dw * 0.3)} ${f(dw * 0.3)} l${f(-dw * 0.3)} ${f(dw * 0.3)} l${f(-dw * 0.3)} ${f(-dw * 0.3)} Z`)
  // Fenster mit Gitter und roten Scherenschnitten
  let lat = ''
  let cut = ''
  const slots: number[] = []
  for (let k = 0; k < wins; k++) {
    const left = k < wins / 2
    const span = left ? dx - x - w * 0.08 : x + w - (dx + dw) - w * 0.08
    const n = left ? Math.ceil(wins / 2) : Math.floor(wins / 2)
    const idx = left ? k : k - Math.ceil(wins / 2)
    const ww = (span / Math.max(1, n)) * 0.78
    const wx = (left ? x + w * 0.04 : dx + dw + w * 0.04) + idx * (span / Math.max(1, n)) + (span / Math.max(1, n) - ww) / 2
    slots.push(wx)
    const wy = y - h * 0.78
    put(b, 'glow', rect(wx, wy, ww, h * 0.5))
    lat += rect(wx, wy, ww, h * 0.5)
    for (let q = 1; q < 4; q++) lat += `M${f(wx + (ww * q) / 4)} ${f(wy)} V${f(wy + h * 0.5)}`
    lat += `M${f(wx)} ${f(wy + h * 0.25)} H${f(wx + ww)}`
    cut += circle(wx + ww * 0.25, wy + h * 0.13, h * 0.05) + circle(wx + ww * 0.75, wy + h * 0.37, h * 0.05)
  }
  put(b, 'twig', lat)
  put(b, 'accent', cut)
  // Mais- und Chilizöpfe unter der Traufe
  let corn = ''
  let chili = ''
  for (const t of v % 2 ? [0.06, 0.94] : [0.06]) {
    const cx = x + w * t
    for (let k = 0; k < 5; k++) corn += `M${f(cx)} ${f(y - h + k * h * 0.1)} q${f(h * 0.05)} ${f(h * 0.05)} 0 ${f(h * 0.1)} q${f(-h * 0.05)} ${f(-h * 0.05)} 0 ${f(-h * 0.1)} Z`
  }
  const cx = x + w * (v % 2 ? 0.32 : 0.9)
  for (let k = 0; k < 5; k++) chili += `M${f(cx - h * 0.02)} ${f(y - h + k * h * 0.08)} q${f(h * 0.02)} ${f(h * 0.1)} ${f(h * 0.04)} 0 Z`
  put(b, 'glow', corn)
  put(b, 'accent', chili)
  // freistehender Schornstein am Giebel, mit Rauch
  const sx = chim > 0 ? x + w + w * 0.08 : x - w * 0.12
  put(b, 'arch', rect(sx, y - h - rh * 1.1, w * 0.05, h + rh * 1.1) + rect(chim > 0 ? x + w : sx + w * 0.05, y - h * 0.18, w * 0.08, h * 0.12))
  put(b, 'snow', rect(sx - w * 0.006, y - h - rh * 1.14, w * 0.062, h * 0.05))
  put(b, 'twig', `M${f(sx + w * 0.025)} ${f(y - h - rh * 1.2)} c${f(-w * 0.04)} ${f(-h * 0.3)} ${f(w * 0.06)} ${f(-h * 0.4)} ${f(w * 0.01)} ${f(-h * 0.8)} c${f(-w * 0.04)} ${f(-h * 0.25)} ${f(w * 0.05)} ${f(-h * 0.35)} ${f(w * 0.06)} ${f(-h * 0.6)}`)
  // Holzzaun (木障子) oder Laternenstange
  if (v % 3 === 1) {
    let fence = ''
    const fx = chim > 0 ? x - w * 0.36 : x + w + w * 0.04
    for (let k = 0; k < 10; k++) fence += `M${f(fx + k * w * 0.033)} ${f(y)} l${f((r() - 0.5) * h * 0.04)} ${f(-h * (0.42 + r() * 0.12))}`
    put(b, 'ink', fence + `M${f(fx)} ${f(y - h * 0.3)} H${f(fx + w * 0.32)}`)
  } else {
    const lx = chim > 0 ? x - w * 0.12 : x + w + w * 0.14
    put(b, 'ink', `M${f(lx)} ${f(y)} V${f(y - h * 2.3)}`)
    const l = hangLantern(lx, y - h * 2.2, h * 0.2)
    put(b, 'accent', l.red)
    put(b, 'glow', l.gold)
  }
  void slots
}

/** Holzstapel (柴火垛) mit Schnee: gestapelte Scheite, Stirnseiten als Kreise; Boden bei y */
function woodpile(b: Bag, x: number, y: number, w: number, h: number) {
  put(b, 'arch', `M${f(x)} ${f(y)} V${f(y - h * 0.8)} Q${f(x + w * 0.5)} ${f(y - h * 1.1)} ${f(x + w)} ${f(y - h * 0.8)} V${f(y)} Z`)
  let ends = ''
  for (let yy = y - h * 0.1; yy > y - h * 0.8; yy -= h * 0.16) for (let xx = x + h * 0.08; xx < x + w; xx += h * 0.16) ends += circle(xx, yy, h * 0.06)
  put(b, 'wall', ends)
  put(b, 'snow', `M${f(x - w * 0.02)} ${f(y - h * 0.8)} Q${f(x + w * 0.5)} ${f(y - h * 1.16)} ${f(x + w * 1.02)} ${f(y - h * 0.8)} Q${f(x + w * 0.5)} ${f(y - h * 0.98)} ${f(x - w * 0.02)} ${f(y - h * 0.8)} Z`)
}

/** Strohmiete: runder Haufen mit Spitze und Schneehaube; Boden bei y */
function strawStack(b: Bag, x: number, y: number, h: number) {
  put(b, 'glow', smooth([[x - h * 0.45, y, 1], [x - h * 0.42, y - h * 0.5], [x - h * 0.2, y - h * 0.85], [x, y - h], [x + h * 0.2, y - h * 0.85], [x + h * 0.42, y - h * 0.5], [x + h * 0.45, y, 1]]))
  let st = ''
  for (let k = -3; k <= 3; k++) st += `M${f(x + k * h * 0.12)} ${f(y)} Q${f(x + k * h * 0.08)} ${f(y - h * 0.5)} ${f(x + k * h * 0.02)} ${f(y - h * 0.85)}`
  put(b, 'twig', st)
  put(b, 'snow', smooth([[x - h * 0.3, y - h * 0.72], [x, y - h * 1.02], [x + h * 0.3, y - h * 0.72], [x, y - h * 0.8]]))
}

/**
 * Yangge-Tänzer auf Stelzen (高跷秧歌): Stelzen unter weiten Hosen, Jacke, rote Schärpe, in einer Hand der Fächer, in
 * der anderen ein langes rotes Seidentuch, Blumen im Kopfschmuck; Stelzenfuß auf y, Höhe s. `kind` 0 Frau, 1 Mann, 2 Alter mit Pfeife
 */
function stiltDancer(c: Ctx, x: number, y: number, s: number, dir: number, phase: number, kind: number) {
  const { out } = c
  const d = dir
  const foot = y - s * 0.3
  const lift = Math.sin(phase * Math.PI * 2) * s * 0.03
  // Stelzen
  add(out, 'ink', `M${f(x - s * 0.04)} ${f(y)} L${f(x - s * 0.05)} ${f(foot)} M${f(x + s * 0.05)} ${f(y - lift)} L${f(x + s * 0.06)} ${f(foot - lift)}`)
  const hip = { x, y: foot - s * 0.3 }
  const neck = { x: x + d * s * 0.02, y: hip.y - s * 0.24 }
  // weite Hosen bis über die Stelzen
  add(out, kind === 1 ? 'roof' : 'leaf', smooth([[hip.x - s * 0.07, hip.y], [hip.x + s * 0.08, hip.y], [x + s * 0.09, foot - lift - s * 0.01, 1], [x + s * 0.02, foot - lift + s * 0.02, 1], [x, hip.y + s * 0.12], [x - s * 0.02, foot + s * 0.02, 1], [x - s * 0.09, foot, 1]]))
  // Jacke mit Schärpe
  add(out, kind === 0 ? 'accent' : 'glow', smooth([[neck.x - s * 0.06, neck.y + s * 0.02], [neck.x + s * 0.06, neck.y + s * 0.02], [hip.x + s * 0.1, hip.y + s * 0.04, 1], [hip.x - s * 0.1, hip.y + s * 0.04, 1]]))
  add(out, kind === 0 ? 'glow' : 'accent', `M${f(hip.x - s * 0.09)} ${f(hip.y - s * 0.02)} H${f(hip.x + s * 0.09)} v${f(s * 0.03)} H${f(hip.x - s * 0.09)} Z`)
  // Arme: einer hoch mit Fächer, einer zur Seite mit Seidentuch
  const sh = { x: neck.x, y: neck.y + s * 0.04 }
  const up = { x: sh.x + d * s * 0.16, y: sh.y - s * (0.16 + Math.sin(phase * 6.3) * 0.04) }
  const side = { x: sh.x - d * s * 0.2, y: sh.y + s * 0.04 }
  add(out, 'ink', `M${f(sh.x)} ${f(sh.y)} Q${f(sh.x + d * s * 0.12)} ${f(sh.y - s * 0.02)} ${f(up.x)} ${f(up.y)} M${f(sh.x)} ${f(sh.y)} Q${f(sh.x - d * s * 0.1)} ${f(sh.y + s * 0.06)} ${f(side.x)} ${f(side.y)}`)
  if (kind === 2) {
    // Alter mit langer Pfeife und Hut
    add(out, 'ink', `M${f(up.x)} ${f(up.y)} L${f(up.x + d * s * 0.14)} ${f(up.y + s * 0.08)}`)
    add(out, 'roof', `M${f(neck.x - s * 0.1)} ${f(neck.y - s * 0.16)} H${f(neck.x + s * 0.1)} L${f(neck.x + s * 0.05)} ${f(neck.y - s * 0.22)} H${f(neck.x - s * 0.05)} Z`)
  } else {
    const fr = s * 0.1
    add(out, 'glow', `M${f(up.x)} ${f(up.y)} L${f(up.x - fr)} ${f(up.y - fr * 0.6)} A${f(fr * 1.15)} ${f(fr * 1.15)} 0 0 1 ${f(up.x + fr)} ${f(up.y - fr * 0.6)} Z`)
    add(out, 'twig', `M${f(up.x)} ${f(up.y)} L${f(up.x)} ${f(up.y - fr * 1.15)} M${f(up.x)} ${f(up.y)} L${f(up.x - fr * 0.6)} ${f(up.y - fr)} M${f(up.x)} ${f(up.y)} L${f(up.x + fr * 0.6)} ${f(up.y - fr)}`)
  }
  // langes Seidentuch in Wellen
  const w2 = s * 0.035
  const sx = side.x
  const sy = side.y
  add(out, 'accent', `M${f(sx)} ${f(sy)} q${f(-d * s * 0.08)} ${f(s * 0.08)} ${f(-d * s * 0.04)} ${f(s * 0.18)} t${f(-d * s * 0.06)} ${f(s * 0.16)} l${f(d * w2)} ${f(w2 * 0.3)} q${f(-d * s * 0.02)} ${f(-s * 0.08)} ${f(d * s * 0.05)} ${f(-s * 0.16)} T${f(sx + d * w2)} ${f(sy)} Z`)
  // Kopf und Kopfschmuck
  add(out, 'inkfill', circle(neck.x, neck.y - s * 0.06, s * 0.055))
  if (kind === 0) add(out, 'blossom', circle(neck.x - s * 0.04, neck.y - s * 0.11, s * 0.03) + circle(neck.x + s * 0.03, neck.y - s * 0.12, s * 0.028) + circle(neck.x, neck.y - s * 0.13, s * 0.024))
  if (kind === 1) add(out, 'accent', `M${f(neck.x - s * 0.06)} ${f(neck.y - s * 0.09)} h${f(s * 0.12)} v${f(s * 0.03)} h${f(-s * 0.12)} Z`)
}

/**
 * HSK 6, Neujahr im Norden: Dorf im Nordosten am ersten Neujahrstag. Breite Backsteinhäuser mit Schnee, roten
 * Spruchbändern, Scherenschnitten, Mais- und Chilizöpfen, freistehenden Schornsteinen; Holzstapel, Strohmieten, Birken,
 * Laternen an Stangen. In der Mitte auf dem Dorfplatz die Yangge-Truppe auf Stelzen mit Fächern und Seidentüchern, die
 * große Trommel und Becken. Unten Familien auf dem Weg zum Neujahrsbesuch, Kinder mit Knallern
 */
function yangge(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * (0.78 + r() * 0.1), 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.32, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.2], shoulders: 1 })
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.36, vary: 0.03, wide: [1, 1.6], gap: [-0.2, 0.3], shoulders: 1 })
  const y0 = H * 0.48
  const mx = between(c, W * (0.48 + r() * 0.06))
  backRow(c, 0.75, 0, (cv) => {
    const { H, out } = cv
    const y0 = H * 0.48
    const g = terrain(cv, y0, H * 0.16, [[mx - H * 0.62, mx + H * 0.6]])
    const b: Bag = {}
    type Item = 'haus' | 'holz' | 'stroh' | 'birken' | 'stangen'
    const seq: Item[] = ['birken', 'haus', 'holz', 'haus', 'stroh', 'birken', 'haus', 'stangen', 'haus', 'holz', 'birken', 'haus', 'stroh']
    let x = -H * 0.05 + r() * H * 0.1
    let i = 0
    let v = Math.floor(r() * 6)
    while (x < W + H * 0.1) {
      if (x + H * 0.5 > mx - H * 0.62 && x < mx + H * 0.6) {
        x = mx + H * 0.62
        continue
      }
      const it = seq[i++ % seq.length]
      if (it === 'haus') {
        const w = H * (0.36 + r() * 0.2)
        const h = H * (0.12 + r() * 0.04)
        neHouse(b, x + H * 0.12, Math.max(g(x + H * 0.12), g(x + H * 0.12 + w)) , w, h, v++, r)
        x += w + H * 0.26
      } else if (it === 'holz') {
        woodpile(b, x, g(x + H * 0.07), H * 0.14, H * 0.07)
        x += H * 0.18
      } else if (it === 'stroh') {
        strawStack(b, x + H * 0.08, g(x + H * 0.08), H * 0.13)
        if (r() < 0.6) strawStack(b, x + H * 0.2, g(x + H * 0.2), H * 0.1)
        x += H * 0.3
      } else if (it === 'stangen') {
        for (let k = 0; k < 2; k++) {
          const lx = x + H * (0.04 + k * 0.1)
          put(b, 'ink', `M${f(lx)} ${f(g(lx))} V${f(g(lx) - H * 0.3)}`)
          const l = hangLantern(lx, g(lx) - H * 0.29, H * 0.03)
          put(b, 'accent', l.red)
          put(b, 'glow', l.gold)
        }
        x += H * 0.22
      } else {
        for (let k = 0; k < 3; k++) rimeBirch(b, x + H * (0.04 + k * 0.06), g(x + H * (0.04 + k * 0.06)), H * (0.24 + r() * 0.1), r)
        x += H * 0.24
      }
    }
    emit(cv, b)
    // Hauptmotiv: Dorfplatz mit Lichterbogen, Trommel und der Stelzentruppe
    {
      const a = H * 0.6
      const ls = lanternString(mx - a, mx + a, y0 - H * 0.3, H * 0.03, 11, H * 0.014)
      add(out, 'ink', `M${f(mx - a)} ${f(y0)} V${f(y0 - H * 0.32)} M${f(mx + a)} ${f(y0)} V${f(y0 - H * 0.32)}` + ls.line)
      add(out, 'accent', ls.bodies)
      // große Trommel auf dem Gestell, Trommler, Beckenschläger
      const dr = bigDrum(mx - H * 0.46, y0, H * 0.12)
      add(out, 'ink', dr.stand)
      add(out, 'accent', dr.drum)
      add(out, 'glow', dr.gold)
      const dm = figure(mx - H * 0.37, y0, H * 0.13, -1, 'jubel')
      add(out, 'ink', dm.body)
      add(out, 'inkfill', dm.torso + dm.head)
      const cy = figure(mx + H * 0.5, y0, H * 0.13, -1, 'jubel')
      add(out, 'ink', cy.body)
      add(out, 'inkfill', cy.torso + cy.head)
      add(out, 'glow', circle(cy.hand.x, cy.hand.y, H * 0.016) + circle(cy.hand.x - H * 0.05, cy.hand.y, H * 0.016))
      const kinds = [0, 1, 0, 2, 0, 1]
      for (let k = 0; k < 6; k++) stiltDancer(cv, mx - H * 0.27 + k * H * 0.11, y0 + H * 0.005, H * (0.2 + (k % 2) * 0.015), k % 3 === 2 ? -1 : 1, r(), kinds[k])
    }
  })
  mist(c, 0.5, 0.12)
  foreBank(c, 'schnee')
  // unten: Familien zum Neujahrsbesuch mit Geschenken, Kinder mit Knallern, Zuschauer
  const Y = H * 0.975
  lowSpots(c, 110 + r() * 60, 170, 36).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 2, 1, 3])
    if (k === 0) {
      // Familie mit Geschenkkarton und Kind an der Hand
      const hand = coatPerson(c, x, H * 0.12, 1, 'trag')
      add(out, 'accent', rect(hand.x - H * 0.014, hand.y - H * 0.03, H * 0.03, H * 0.028))
      add(out, 'glow', rect(hand.x - H * 0.014, hand.y - H * 0.018, H * 0.03, H * 0.004))
      coatPerson(c, x + H * 0.07, H * 0.115, 1, 'geh')
      person(c, x + H * 0.12, H * 0.07, 1, 'geh')
    } else if (k === 1) {
      // Knallerkette am Ast, Kinder halten sich die Ohren zu
      const fc = firecrackers(x, Y - H * 0.14, H * 0.1)
      add(out, 'ink', fc.cord + `M${f(x - H * 0.04)} ${f(Y)} L${f(x)} ${f(Y - H * 0.15)}`)
      add(out, 'accent', fc.reds)
      person(c, x + H * 0.07, H * 0.07, -1, 'jubel')
    } else if (k === 2) {
      // Gastgeber verbeugt sich vor den Gästen (拜年)
      const h1 = coatPerson(c, x, H * 0.12, 1, 'steh')
      void h1
      coatPerson(c, x + H * 0.08, H * 0.115, -1, 'trag')
    } else {
      // Lena und Xinyi mit Mützen schauen der Truppe zu
      const hand = coatPerson(c, x, H * 0.115, 1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.008, hand.y - H * 0.012, H * 0.018, H * 0.012))
      coatPerson(c, x + H * 0.075, H * 0.12, 1, 'steh')
    }
  })
}

/**
 * Hutong-Hofhaus von der Gasse aus, in Varianten: `v` 0 graue Mauer mit Ziegelkappe und Hoftor (如意门) mit Stufen,
 * 1 Wohnhaus mit Fenstern unter flachem Dach, 2 kleines Obergeschoss (小楼) über der Mauer, 3 Tor mit Vordach und
 * Steintrommeln. Boden bei y, Breite w. Gibt die Traufhöhe zurück
 */
function laneHouse6(b: Bag, x: number, y: number, w: number, H: number, v: number): number {
  const h = H * (0.12 + (v % 2) * 0.02)
  const wallTop = y - h
  const cap = (x0: number, x1: number, yy: number) => {
    put(b, 'roof', `M${f(x0 - H * 0.008)} ${f(yy)} H${f(x1 + H * 0.008)} l${f(-H * 0.008)} ${f(-H * 0.016)} H${f(x0)} Z`)
  }
  if (v === 2) {
    // Obergeschoss hinter der Mauer
    const lw = w * 0.6
    const lx = x + w * 0.2
    put(b, 'wall', rect(lx, wallTop - H * 0.09, lw, H * 0.09))
    let lat = ''
    for (let k = 0; k < 4; k++) lat += rect(lx + lw * (0.08 + k * 0.23), wallTop - H * 0.075, lw * 0.16, H * 0.05)
    put(b, 'glow', lat)
    put(b, 'twig', lat)
    put(b, 'roof', `M${f(lx - H * 0.03)} ${f(wallTop - H * 0.09)} L${f(lx + lw * 0.1)} ${f(wallTop - H * 0.15)} H${f(lx + lw * 0.9)} L${f(lx + lw + H * 0.03)} ${f(wallTop - H * 0.09)} Z`)
  }
  if (v === 0 || v === 3) {
    // hinter der Mauer schaut das Dach des Haupthauses im Hof heraus, mit Giebelwand
    const rw = w * (v === 0 ? 0.62 : 0.5)
    const rx = x + w * (v === 0 ? 0.08 : 0.06)
    const rh = H * (v === 0 ? 0.07 : 0.055)
    put(b, 'arch-far', rect(rx + rw * 0.06, wallTop - rh * 0.5, rw * 0.88, rh * 0.5))
    put(b, 'roof', `M${f(rx)} ${f(wallTop - rh * 0.45)} L${f(rx + rw * 0.12)} ${f(wallTop - rh)} H${f(rx + rw * 0.88)} L${f(rx + rw)} ${f(wallTop - rh * 0.45)} Z`)
    let tl = ''
    for (let k = 1; k < 10; k++) tl += `M${f(rx + rw * (0.08 + k * 0.084))} ${f(wallTop - rh * 0.96)} v${f(rh * 0.46)}`
    put(b, 'twig', tl)
  }
  put(b, v === 1 ? 'wall' : 'arch-far', rect(x, wallTop, w, h))
  if (v !== 1) {
    let brick = ''
    for (let yy = y - h * 0.15; yy > wallTop + 1; yy -= h * 0.15) brick += `M${f(x)} ${f(yy)} H${f(x + w)}`
    put(b, 'farline', brick)
  }
  if (v === 1) {
    const hh = hutongHouse(x, y, w, h)
    put(b, 'roof', hh.roof)
    let win = ''
    for (let k = 0; k < 3; k++) win += rect(x + w * (0.08 + k * 0.32), y - h * 0.75, w * 0.2, h * 0.4)
    put(b, 'glow', win)
    put(b, 'twig', win)
    put(b, 'inkfill', hh.door)
    return y - h * 1.45
  }
  cap(x, x + w, wallTop)
  // Hoftor
  const gx = x + w * (v === 3 ? 0.5 : 0.7)
  const gw = H * 0.08
  put(b, 'wall', rect(gx - gw * 0.8, y - h * 1.15, gw * 1.6, h * 1.15))
  put(b, 'accent', rect(gx - gw * 0.36, y - h * 0.8, gw * 0.72, h * 0.76))
  put(b, 'twig', `M${f(gx)} ${f(y - h * 0.8)} V${f(y - h * 0.04)}`)
  put(b, 'glow', circle(gx - gw * 0.12, y - h * 0.42, H * 0.004) + circle(gx + gw * 0.12, y - h * 0.42, H * 0.004))
  put(b, 'wall', rect(gx - gw * 0.6, y - h * 0.04, gw * 1.2, h * 0.04))
  put(b, 'roof', roof(gx, y - h * 1.15, gw * 2.2, h * 0.32))
  put(b, 'accent', rect(gx - gw * 0.5, y - h * 0.96, gw * 0.18, h * 0.6) + rect(gx + gw * 0.32, y - h * 0.96, gw * 0.18, h * 0.6))
  if (v === 3) put(b, 'arch', circle(gx - gw * 0.62, y - h * 0.08, H * 0.012) + circle(gx + gw * 0.62, y - h * 0.08, H * 0.012))
  return wallTop
}

/** Leine mit Laternen und darunter hängenden Rätselzetteln (灯谜), von (x0, y0) nach (x1, y1) */
function riddleLine(c: Ctx, x0: number, y0: number, x1: number, y1: number, n: number) {
  const { H, out } = c
  const sag = H * 0.035
  const mxx = (x0 + x1) / 2
  const myy = (y0 + y1) / 2 + sag
  add(out, 'ink', `M${f(x0)} ${f(y0)} Q${f(mxx)} ${f(myy + sag)} ${f(x1)} ${f(y1)}`)
  let slips = ''
  let slipsGold = ''
  let lan = ''
  let gold = ''
  for (let i = 1; i < n; i++) {
    const t = i / n
    const px = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mxx + t * t * x1
    const py = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (myy + sag) + t * t * y1
    if (i % 2) {
      const l = hangLantern(px, py, H * 0.022)
      lan += l.red
      gold += l.gold
    } else {
      const sl = rect(px - H * 0.006, py + H * 0.004, H * 0.012, H * 0.045) + `M${f(px)} ${f(py)} v${f(H * 0.004)}`
      if (i % 4) slips += sl
      else slipsGold += sl
    }
  }
  add(out, 'accent', lan + slips)
  add(out, 'glow', gold + slipsGold)
}

/**
 * Das Café im alten Hof: Hoftor mit Spruchbändern, dahinter das Haupthaus, in der Mauer ein großes Rundfenster, durch
 * das man drei Bilder an der Wand und eine Lampe sieht; an der Wand ein Schild mit Tasse, davor Tischchen. Boden bei y,
 * Breite w
 */
function courtCafe(b: Bag, cx: number, y: number, w: number) {
  const h = w * 0.26
  // Haupthaus hinter der Mauer
  put(b, 'wall', rect(cx - w * 0.38, y - h * 1.5, w * 0.76, h * 0.5))
  let lat = ''
  for (let k = 0; k < 6; k++) lat += rect(cx - w * 0.34 + k * w * 0.115, y - h * 1.44, w * 0.08, h * 0.36)
  put(b, 'glow', lat)
  put(b, 'twig', lat)
  const rr = hallRoof(cx, y - h * 1.5, w * 0.9, h * 0.42)
  put(b, 'roof', rr.tiles + rr.ridge)
  // Mauer mit Kappe
  put(b, 'wall', rect(cx - w / 2, y - h, w, h))
  put(b, 'roof', `M${f(cx - w / 2 - w * 0.01)} ${f(y - h)} H${f(cx + w / 2 + w * 0.01)} l${f(-w * 0.01)} ${f(-h * 0.08)} H${f(cx - w / 2)} Z`)
  // Rundfenster mit Blick auf die Bilder
  const rx = cx - w * 0.18
  const ry = y - h * 0.52
  const R = h * 0.4
  put(b, 'glow', circle(rx, ry, R))
  put(b, 'inkfill', rect(rx - R * 0.7, ry - R * 0.45, R * 0.36, R * 0.5) + rect(rx - R * 0.2, ry - R * 0.6, R * 0.44, R * 0.62) + rect(rx + R * 0.36, ry - R * 0.4, R * 0.3, R * 0.44))
  put(b, 'leaf', `M${f(rx - R * 0.6)} ${f(ry)} l${f(R * 0.08)} ${f(-R * 0.25)} l${f(R * 0.08)} ${f(R * 0.25)} Z M${f(rx - R * 0.12)} ${f(ry - R * 0.05)} q${f(R * 0.14)} ${f(-R * 0.3)} ${f(R * 0.28)} 0 Z`)
  put(b, 'twig', `M${f(rx)} ${f(ry - R)} v${f(R * 0.24)}` + circle(rx, ry - R * 0.72, R * 0.06) + `M${f(rx - R)} ${f(ry + R * 0.5)} H${f(rx + R)}`)
  put(b, 'midline', circle(rx, ry, R))
  put(b, 'midline', circle(rx, ry, R * 1.08))
  // Hoftor rechts mit Spruchbändern
  const gx = cx + w * 0.24
  const gw = w * 0.13
  put(b, 'accent', rect(gx - gw / 2, y - h * 0.86, gw, h * 0.84))
  put(b, 'twig', `M${f(gx)} ${f(y - h * 0.86)} V${f(y - h * 0.02)}`)
  put(b, 'accent', rect(gx - gw * 0.78, y - h * 0.9, gw * 0.18, h * 0.76) + rect(gx + gw * 0.6, y - h * 0.9, gw * 0.18, h * 0.76))
  put(b, 'roof', roof(gx, y - h * 1.02, gw * 2, h * 0.3))
  // Schild mit Tasse an einem Arm
  const sx = cx + w * 0.46
  put(b, 'ink', `M${f(sx - w * 0.04)} ${f(y - h * 0.86)} H${f(sx + w * 0.06)}`)
  put(b, 'wall', rect(sx - w * 0.005, y - h * 0.84, w * 0.08, h * 0.32))
  put(b, 'inkfill', `M${f(sx + w * 0.012)} ${f(y - h * 0.74)} h${f(w * 0.04)} v${f(h * 0.08)} q${f(-w * 0.02)} ${f(h * 0.06)} ${f(-w * 0.04)} 0 Z` + circle(sx + w * 0.06, y - h * 0.7, h * 0.025))
  put(b, 'twig', `M${f(sx + w * 0.025)} ${f(y - h * 0.78)} q${f(-w * 0.01)} ${f(-h * 0.03)} 0 ${f(-h * 0.05)} M${f(sx + w * 0.04)} ${f(y - h * 0.78)} q${f(-w * 0.01)} ${f(-h * 0.03)} 0 ${f(-h * 0.05)}`)
}

/**
 * HSK 6, Das Café: Laternenfest (元宵) in einer Nebengasse des Hutongs. Hofmauern und Tore in verschiedenen Formen,
 * zwischen den Traufen Leinen mit roten Laternen und Rätselzetteln, kahle Schnurbäume, darüber der Vollmond. In der Mitte
 * der alte Hof mit dem Café: Rundfenster mit den Bildern des Schwagers, Schild mit Tasse. Unten Leute lesen und raten,
 * ein Tangyuan-Stand dampft, Kinder mit Hasenlaternen
 */
function laternenraetsel(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.56)} H-20 Z`)
  let stars = ''
  for (let k = 0; k < W / 70; k++) stars += circle(r() * W, H * (0.02 + r() * 0.2), 0.6 + r() * 0.6)
  add(out, 'star', stars)
  const moonX = W * (0.62 + r() * 0.1)
  const fm = fullMoon(moonX, H * 0.13, H * 0.06)
  add(out, 'halo', fm.glow)
  add(out, 'moon', fm.disc)
  add(out, 'cloud', cloudStroke(moonX - H * 0.3, H * 0.2, H * 0.3))
  const y0 = H * 0.48
  const mx = between(c, W * (0.36 + r() * 0.06))
  backRow(c, 0.75, 0, (cv) => {
    const { H, out } = cv
    const y0 = H * 0.48
    // ferne Dächer der Altstadt und der Trommelturm
    let far = ''
    for (let x = -20 + r() * 30; x < W; x += H * (0.08 + r() * 0.05)) {
      const w = H * (0.07 + r() * 0.05)
      far += roof(x + w / 2, y0 - H * 0.12, w, H * 0.04) + rect(x + w * 0.1, y0 - H * 0.12, w * 0.8, H * 0.12)
    }
    add(out, 'far', far)
    const bt: Bag = {}
    bellTower(bt, W * (0.8 + r() * 0.1), y0 - H * 0.1, H * 0.3, true, true)
    emit(cv, bt, ['arch-far', 'roof', 'wall', 'arch', 'inkfill', 'glow'])
    const b: Bag = {}
    const eaves: number[][] = []
    let x = -H * 0.05 + r() * H * 0.08
    let v = Math.floor(r() * 4)
    let i = 0
    while (x < W + H * 0.1) {
      if (x + H * 0.4 > mx - H * 0.44 && x < mx + H * 0.5) {
        x = mx + H * 0.5
        continue
      }
      if (i++ % 3 === 2) {
        put(b, 'ink', bareTree(x + H * 0.06, y0, H * (0.24 + r() * 0.1), r))
        x += H * (0.1 + r() * 0.08)
        continue
      }
      const w = H * (0.34 + r() * 0.16)
      const top = laneHouse6(b, x, y0, w, H, v++ % 4)
      eaves.push([x + w * 0.1, top], [x + w * 0.9, top])
      x += w + H * (0.02 + r() * 0.04)
    }
    courtCafe(b, mx, y0, H * 0.74)
    eaves.push([mx - H * 0.34, y0 - H * 0.2], [mx + H * 0.34, y0 - H * 0.2])
    emit(cv, b, ['arch-far', 'wall', 'roof', 'arch', 'leaf', 'inkfill', 'glow', 'midline', 'farline', 'twig', 'ink', 'accent'])
    // Leinen mit Laternen und Rätseln zwischen benachbarten Traufen, quer über die Gasse
    eaves.sort((a, b2) => a[0] - b2[0])
    for (let k = 1; k < eaves.length; k++) {
      const [ax, ay] = eaves[k - 1]
      const [bx, by] = eaves[k]
      if (bx - ax < H * 0.18 || bx - ax > H * 0.9) continue
      riddleLine(cv, ax, ay - H * 0.01, bx, by - H * 0.01, Math.max(4, Math.round((bx - ax) / (H * 0.06))))
    }
  })
  mist(c, 0.5, 0.12)
  foreBank(c, 'wiese')
  // unten: Leute lesen Zettel und raten, Tangyuan-Stand, Kinder mit Hasenlaternen
  const Y = H * 0.975
  lowSpots(c, 110 + r() * 60, 170, 36).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [1, 0, 3, 2])
    if (k === 0) {
      // Tangyuan-Stand: Kessel mit Dampf, Schalen, Verkäufer
      const st = stall(x, Y, H * 0.14)
      add(out, 'ink', st.frame)
      add(out, 'accent', st.stripes)
      add(out, 'wall', st.plain)
      add(out, 'roof', rect(x + H * 0.03, Y - H * 0.07, H * 0.06, H * 0.03))
      add(out, 'twig', steam(x + H * 0.06, Y - H * 0.075, H * 0.06))
      add(out, 'wall', circle(x + H * 0.11, Y - H * 0.06, H * 0.008) + circle(x + H * 0.125, Y - H * 0.06, H * 0.008))
      person(c, x + H * 0.19, H * 0.11, -1, 'trag')
    } else if (k === 1) {
      // Rätselrater: einer zeigt auf einen Zettel, einer zieht ihn ab
      const pole = x + H * 0.04
      add(out, 'ink', `M${f(pole - H * 0.05)} ${f(Y - H * 0.16)} H${f(pole + H * 0.1)}`)
      add(out, 'accent', rect(pole - H * 0.03, Y - H * 0.16, H * 0.012, H * 0.04) + rect(pole + H * 0.04, Y - H * 0.16, H * 0.012, H * 0.04))
      add(out, 'glow', rect(pole + H * 0.005, Y - H * 0.16, H * 0.012, H * 0.04))
      add(out, 'ink', `M${f(pole - H * 0.05)} ${f(Y)} V${f(Y - H * 0.16)} M${f(pole + H * 0.1)} ${f(Y)} V${f(Y - H * 0.16)}`)
      coatPerson(c, x - H * 0.02, H * 0.115, 1, 'schau')
      coatPerson(c, x + H * 0.1, H * 0.12, -1, 'jubel')
    } else if (k === 2) {
      // Kinder mit Hasenlaternen an Stöcken
      for (const dx of [0, H * 0.06]) {
        const hand = person(c, x + dx, H * 0.075, 1, 'trag')
        const lx = hand.x + H * 0.03
        add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(lx)} ${f(hand.y - H * 0.02)} v${f(H * 0.01)}`)
        add(out, 'wall', `M${f(lx - H * 0.018)} ${f(hand.y)} q${f(H * 0.018)} ${f(-H * 0.02)} ${f(H * 0.036)} 0 q${f(-H * 0.018)} ${f(H * 0.012)} ${f(-H * 0.036)} 0 Z`)
        add(out, 'accent', circle(lx + H * 0.012, hand.y - H * 0.004, H * 0.003) + `M${f(lx + H * 0.012)} ${f(hand.y - H * 0.008)} l${f(H * 0.004)} ${f(-H * 0.02)} l${f(H * 0.004)} ${f(H * 0.018)} Z`)
      }
    } else {
      // Lena, Xinyi und der Schwager vor dem Café
      coatPerson(c, x, H * 0.115, 1, 'steh')
      const hand = coatPerson(c, x + H * 0.07, H * 0.12, -1, 'trag')
      add(out, 'wall', rect(hand.x - H * 0.008, hand.y - H * 0.02, H * 0.016, H * 0.02))
      person(c, x + H * 0.14, H * 0.12, -1, 'steh')
    }
  })
}

/** Hase von der Seite, sitzend oder (`lying`) nach dem Aufprall liegend; Boden bei y, Länge s */
function hare(x: number, y: number, s: number, dir: number, lying = false): { body: string; eye: string } {
  const P = (u: number, v: number): Q => (lying ? [x + dir * u * s, y - v * s * 0.55 - s * 0.02] : [x + dir * u * s, y - v * s])
  const pts: Q[] = lying
    ? [P(-0.5, 0.1), P(-0.46, 0.3), P(-0.2, 0.42), P(0.12, 0.4), P(0.3, 0.32), P(0.42, 0.36), P(0.56, 0.34), P(0.6, 0.2), P(0.5, 0.08), P(0.1, 0.02), P(-0.3, 0.02)]
    : [P(-0.48, 0.04), P(-0.52, 0.26), P(-0.42, 0.5), P(-0.18, 0.6), P(0.06, 0.62), P(0.2, 0.74), P(0.34, 0.8), P(0.46, 0.74), P(0.5, 0.62), P(0.38, 0.5), P(0.3, 0.36), P(0.26, 0.06), P(0.12, 0), P(-0.3, 0)]
  let body = smooth(pts)
  // Ohren
  body += lying
    ? smooth([P(0.4, 0.4), P(0.3, 0.6), P(0.1, 0.7), P(0.16, 0.56), P(0.34, 0.36)])
    : smooth([P(0.3, 0.78), P(0.18, 1.0), P(0.08, 1.12), P(0.12, 0.96), P(0.24, 0.76)]) + smooth([P(0.36, 0.8), P(0.3, 1.04), P(0.24, 1.16), P(0.3, 0.98), P(0.4, 0.78)])
  // Schwanz und Hinterlauf
  body += lying ? circle(...(P(-0.52, 0.2) as [number, number]), s * 0.06) : circle(...(P(-0.52, 0.2) as [number, number]), s * 0.07) + smooth([P(-0.3, 0), P(-0.1, -0.01), P(0.02, 0.04), P(-0.14, 0.08)])
  const ep = lying ? P(0.48, 0.24) : P(0.4, 0.68)
  const eye = circle(ep[0], ep[1], s * 0.025)
  return { body, eye }
}

/** Frosch von der Seite, sitzend; Boden bei y, Länge s */
function frog(x: number, y: number, s: number, dir: number): { body: string; eye: string } {
  const P = (u: number, v: number): Q => [x + dir * u * s, y - v * s]
  let body = smooth([P(-0.5, 0.1), P(-0.42, 0.36), P(-0.1, 0.56), P(0.24, 0.6), P(0.46, 0.5), P(0.52, 0.34), P(0.4, 0.22), P(0.2, 0.12), P(-0.1, 0.04)])
  // gefaltetes Hinterbein, Vorderbein
  body += smooth([P(-0.46, 0.24), P(-0.2, 0.36), P(0.04, 0.2), P(-0.04, 0.02), P(0.2, 0.0), P(0.24, 0.04), P(-0.08, 0.06), P(-0.36, 0.06)])
  body += smooth([P(0.26, 0.2), P(0.32, 0.04), P(0.42, 0.0), P(0.36, 0.06), P(0.32, 0.2)])
  body += circle(...(P(0.3, 0.6) as [number, number]), s * 0.09)
  const ep = P(0.31, 0.62)
  const eye = circle(ep[0], ep[1], s * 0.04)
  return { body, eye }
}

/** Rind von der Seite, grasend (Kopf unten); Widerristhöhe s, Hufe auf y */
function ox(x: number, y: number, s: number, dir: number): { near: string; far: string; horn: string; tail: string } {
  const P = (u: number, v: number): Q => [x + dir * u * s, y - v * s]
  const L = (u: number, v: number, w: number): [number, number, number] => [x + dir * u * s, y - v * s, w * s]
  const body = smooth([
    P(0.28, 1.02), P(0.0, 0.98), P(-0.4, 1.0), P(-0.64, 0.96), P(-0.72, 0.8), P(-0.7, 0.56), P(-0.5, 0.44), P(-0.1, 0.4),
    P(0.22, 0.44), P(0.42, 0.5), P(0.56, 0.44), P(0.7, 0.22), P(0.82, 0.12), P(0.9, 0.18), P(0.86, 0.34), P(0.74, 0.56), P(0.6, 0.8), P(0.48, 0.96),
  ])
  const leg = (u: number, w: number, back: boolean) =>
    back ? limbShape([L(u, 0.6, 0.2 * w), L(u - 0.05, 0.3, 0.1 * w), L(u, 0.06, 0.08 * w), L(u + 0.02, 0.0, 0.1 * w)]) : limbShape([L(u, 0.56, 0.16 * w), L(u + 0.01, 0.28, 0.09 * w), L(u + 0.02, 0.05, 0.08 * w), L(u + 0.04, 0.0, 0.1 * w)])
  const near = body + leg(0.34, 1, false) + leg(-0.58, 1, true)
  const far = leg(0.22, 0.9, false) + leg(-0.46, 0.9, true)
  const horn = smooth([P(0.66, 0.5), P(0.6, 0.62), P(0.52, 0.66), P(0.58, 0.6), P(0.62, 0.48)])
  const tail = smooth([P(-0.7, 0.94), P(-0.78, 0.7), P(-0.8, 0.4), P(-0.84, 0.32), P(-0.76, 0.34), P(-0.76, 0.66)])
  return { near, far, horn, tail }
}

/**
 * HSK 6, Ein Buch für Kinder: Flusslandschaft wie eine alte Erzählrolle, in der nacheinander fünf Chengyu spielen: der
 * Bauer am Baumstumpf mit dem Hasen (守株待兔), der Mann, der die Bootswand markiert (刻舟求剑), der Bauer, der an den
 * Setzlingen zieht (揠苗助长), der Frosch im Brunnen (井底之蛙) und der Zitherspieler vor dem Ochsen (对牛弹琴); dazwischen
 * Dörfer, Kiefern, Weiden und Brücken, dahinter steile Berge in Herrn Bais Pinselstil
 */
function chengyu(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * (0.1 + r() * 0.1), 0.06)
  mountains(c, 'far2', 'steil', { base: 0.42, top: 0.14, vary: 0.08, wide: [0.8, 1.4], gap: [-0.1, 0.4], shoulders: 2 })
  mountains(c, 'far', 'steil', { base: 0.46, top: 0.24, vary: 0.08, wide: [0.6, 1.1], gap: [0, 0.6], shoulders: 2 })
  const y0 = H * 0.46
  // der Fluss vor allem: Uferlinie, Wasser bis unter die Mitte
  add(out, 'water', `M-20 ${f(y0 + H * 0.01)} H${f(W + 20)} V${f(y0 + H * 0.1)} H-20 Z`)
  let rip = ''
  for (let k = 0; k < W / 30; k++) rip += `M${f(r() * W)} ${f(y0 + H * (0.025 + r() * 0.06))} h${f(H * (0.03 + r() * 0.06))}`
  add(out, 'ripple', rip)
  // Episoden in fester Folge, dazwischen Landschaft
  const at: number[] = []
  const n = 5
  for (let k = 0; k < n; k++) at.push(between(c, W * (0.08 + (k * 0.66) / (n - 1))))
  const b: Bag = {}
  const busy = (x: number, m: number) => at.some((a) => Math.abs(a - x) < m)
  // Landschaft zwischen den Episoden: Dörfer, Kiefern, Weiden, Felsen, Brücken
  let x = -H * 0.05
  let i = 0
  while (x < W + H * 0.1) {
    if (busy(x + H * 0.15, H * 0.42)) {
      x += H * 0.08
      continue
    }
    const kind = i++ % 4
    if (kind === 0) {
      village(b, x + H * 0.2, y0 + H * 0.005, H * 0.4, r, H, false, 'bluete')
      x += H * 0.46
    } else if (kind === 1) {
      pine(b, x + H * 0.06, y0 + H * 0.01, H * (0.3 + r() * 0.08), r, 1)
      rock(b, x + H * 0.14, y0 + H * 0.015, H * 0.1, r)
      x += H * 0.22
    } else if (kind === 2) {
      put(b, 'wall', archBridge(x + H * 0.14, y0 + H * 0.05, H * 0.28))
      put(b, 'farline', archRail(x + H * 0.14, y0 + H * 0.05, H * 0.28))
      x += H * 0.3
    } else {
      willowTree(b, x + H * 0.08, y0 + H * 0.01, H * (0.3 + r() * 0.06), r)
      x += H * 0.2
    }
  }
  emit(c, b)
  // die fünf Geschichten
  const s = H * 0.15
  const fig = (px: number, py: number, sz: number, dir: number, pose: Parameters<typeof figure>[4], coat: InkClass = 'inkfill') => {
    const p = figure(px, py, sz, dir, pose)
    add(out, 'ink', p.body)
    add(out, coat, p.torso)
    add(out, 'inkfill', p.head)
    return p
  }
  const bank = (cx: number, w: number) => {
    add(out, 'ground', smooth([[cx - w / 2, y0 + H * 0.03, 1], [cx - w * 0.42, y0 - H * 0.01], [cx, y0 - H * 0.02], [cx + w * 0.42, y0 - H * 0.01], [cx + w / 2, y0 + H * 0.03, 1]]))
  }
  // 1 守株待兔: Bauer lehnt auf der Hacke am Stumpf, daneben der Hase; das Feld hinter ihm verwildert
  {
    const cx = at[0]
    bank(cx, H * 0.7)
    let weeds = ''
    for (let k = 0; k < 14; k++) {
      const wx = cx - H * 0.3 + k * H * 0.02
      weeds += `M${f(wx)} ${f(y0 - H * 0.01)} l${f(-H * 0.008)} ${f(-H * (0.03 + r() * 0.03))} M${f(wx)} ${f(y0 - H * 0.01)} l${f(H * 0.006)} ${f(-H * (0.02 + r() * 0.03))}`
    }
    add(out, 'twig', weeds)
    add(out, 'arch', `M${f(cx - H * 0.035)} ${f(y0 - H * 0.012)} L${f(cx - H * 0.03)} ${f(y0 - H * 0.07)} L${f(cx - H * 0.01)} ${f(y0 - H * 0.08)} L${f(cx + H * 0.012)} ${f(y0 - H * 0.066)} L${f(cx + H * 0.03)} ${f(y0 - H * 0.074)} L${f(cx + H * 0.035)} ${f(y0 - H * 0.012)} Z`)
    add(out, 'farline', `M${f(cx - H * 0.02)} ${f(y0 - H * 0.074)} q${f(H * 0.02)} ${f(H * 0.008)} ${f(H * 0.04)} 0`)
    const hr = hare(cx + H * 0.07, y0 - H * 0.012, H * 0.075, -1)
    add(out, 'arch', hr.body)
    add(out, 'inkfill', hr.eye)
    add(out, 'arch', smooth([[cx - H * 0.14, y0 - H * 0.01, 1], [cx - H * 0.135, y0 - s * 0.36], [cx - H * 0.1, y0 - s * 0.4], [cx - H * 0.07, y0 - s * 0.36], [cx - H * 0.065, y0 - H * 0.01, 1]]))
    const p = fig(cx - H * 0.1, y0 - H * 0.012, s, 1, 'sitz')
    add(out, 'ink', `M${f(p.hand.x)} ${f(p.hand.y)} L${f(p.hand.x - H * 0.03)} ${f(y0 - H * 0.01)} M${f(p.hand.x + H * 0.01)} ${f(p.hand.y - H * 0.06)} L${f(p.hand.x - H * 0.03)} ${f(y0 - H * 0.01)}`)
    add(out, 'roof', `M${f(p.hand.x + H * 0.004)} ${f(p.hand.y - H * 0.07)} l${f(H * 0.03)} ${f(-H * 0.004)} l${f(-H * 0.006)} ${f(H * 0.02)} Z`)
    // Hut aus Stroh
    add(out, 'glow', `M${f(cx - H * 0.1 - H * 0.04)} ${f(y0 - H * 0.012 - s * 0.95)} L${f(cx - H * 0.1)} ${f(y0 - H * 0.012 - s * 1.05)} L${f(cx - H * 0.1 + H * 0.045)} ${f(y0 - H * 0.012 - s * 0.95)} Z`)
  }
  // 2 刻舟求剑: Boot auf dem Fluss, der Mann ritzt die Bordwand, unter Wasser das Schwert
  {
    const cx = at[1]
    const by = y0 + H * 0.05
    const L = H * 0.34
    add(out, 'roof', `M${f(cx - L / 2)} ${f(by - H * 0.03)} Q${f(cx - L * 0.3)} ${f(by + H * 0.02)} ${f(cx)} ${f(by + H * 0.02)} Q${f(cx + L * 0.3)} ${f(by + H * 0.02)} ${f(cx + L / 2)} ${f(by - H * 0.035)} L${f(cx + L * 0.44)} ${f(by - H * 0.01)} H${f(cx - L * 0.44)} Z`)
    add(out, 'glow', rect(cx - L * 0.4, by - H * 0.012, L * 0.8, H * 0.004))
    // Schnittmarke rot
    add(out, 'accent', `M${f(cx + L * 0.08)} ${f(by - H * 0.008)} l${f(H * 0.006)} ${f(H * 0.014)}`)
    add(out, 'accent', rect(cx + L * 0.075, by - H * 0.006, H * 0.008, H * 0.012))
    const p = fig(cx + L * 0.12, by - H * 0.012, s * 0.95, -1, 'schau', 'leaf')
    add(out, 'ink', `M${f(p.hand.x)} ${f(p.hand.y)} L${f(cx + L * 0.085)} ${f(by - H * 0.006)}`)
    // Bootsmann mit Stange am Heck, ein Fahrgast sitzt
    fig(cx - L * 0.36, by - H * 0.012, s * 0.9, 1, 'schieb')
    add(out, 'ink', `M${f(cx - L * 0.36 + s * 0.3)} ${f(by - s * 0.5)} L${f(cx - L * 0.1)} ${f(by + H * 0.05)}`)
    fig(cx - L * 0.1, by - H * 0.012, s * 0.8, 1, 'sitz')
    // Schwert sinkt weit hinter dem Boot
    add(out, 'farline', `M${f(cx - L * 0.8)} ${f(by + H * 0.03)} l${f(H * 0.07)} ${f(H * 0.012)}`)
    add(out, 'ripple', `M${f(cx - L * 0.86)} ${f(by - H * 0.004)} q${f(H * 0.03)} ${f(-H * 0.012)} ${f(H * 0.06)} 0 M${f(cx - L * 0.9)} ${f(by + H * 0.006)} q${f(H * 0.05)} ${f(-H * 0.012)} ${f(H * 0.1)} 0`)
  }
  // 3 揠苗助长: Reisfeld, der Bauer zieht die Setzlinge hoch, sie welken
  {
    const cx = at[2]
    bank(cx, H * 0.76)
    let rice = ''
    let wilt = ''
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 10; k++) {
        const sx = cx - H * 0.3 + k * H * 0.028 + row * H * 0.012
        const sy = y0 - H * 0.012 - row * H * 0.012
        if (k > 5) wilt += `M${f(sx)} ${f(sy - H * 0.01)} q${f(H * 0.002)} ${f(-H * 0.04)} ${f(H * 0.02)} ${f(-H * 0.03)} M${f(sx)} ${f(sy - H * 0.01)} v${f(H * 0.01)}`
        else rice += `M${f(sx)} ${f(sy)} l${f(-H * 0.008)} ${f(-H * 0.03)} M${f(sx)} ${f(sy)} l${f(H * 0.006)} ${f(-H * 0.034)} M${f(sx)} ${f(sy)} v${f(-H * 0.036)}`
      }
    add(out, 'leaf', rice.replace(/l/g, 'l'))
    add(out, 'ink', rice)
    add(out, 'twig', wilt)
    const p = fig(cx + H * 0.05, y0 - H * 0.012, s, -1, 'schieb')
    add(out, 'ink', `M${f(p.hand.x)} ${f(p.hand.y)} l${f(-H * 0.002)} ${f(H * 0.03)} l${f(-H * 0.012)} ${f(-H * 0.04)} M${f(p.hand.x)} ${f(p.hand.y + H * 0.03)} l${f(H * 0.01)} ${f(-H * 0.035)}`)
    add(out, 'glow', `M${f(cx + H * 0.01)} ${f(y0 - H * 0.012 - s * 0.95)} L${f(cx + H * 0.045)} ${f(y0 - H * 0.012 - s * 1.05)} L${f(cx + H * 0.09)} ${f(y0 - H * 0.012 - s * 0.95)} Z`)
    // die Sonne steht hoch, Sohn rennt herbei
    fig(cx + H * 0.24, y0 - H * 0.012, s * 0.7, -1, 'lauf')
  }
  // 4 井底之蛙: Steinbrunnen mit Holzgestell, der Frosch sitzt drinnen auf einem Stein und schaut zum runden Himmel
  {
    const cx = at[3]
    bank(cx, H * 0.6)
    const ww = H * 0.18
    const wh = H * 0.1
    const wy = y0 - H * 0.012
    add(out, 'wall', rect(cx - ww / 2, wy - wh, ww, wh))
    let st = ''
    for (let yy = wy - wh * 0.33; yy > wy - wh; yy -= wh * 0.33) st += `M${f(cx - ww / 2)} ${f(yy)} H${f(cx + ww / 2)}`
    for (const [yy, o] of [[wy, 0], [wy - wh * 0.33, 0.5], [wy - wh * 0.66, 0]] as const)
      for (let q = o; q < 4; q++) st += `M${f(cx - ww / 2 + q * ww * 0.25)} ${f(yy)} v${f(-wh * 0.33)}`
    add(out, 'farline', st)
    add(out, 'arch', `M${f(cx - ww * 0.56)} ${f(wy - wh)} H${f(cx + ww * 0.56)} v${f(-H * 0.012)} H${f(cx - ww * 0.56)} Z`)
    // Gestell mit Kurbel und Dächlein
    add(out, 'ink', `M${f(cx - ww * 0.4)} ${f(wy - wh)} V${f(wy - wh - H * 0.12)} M${f(cx + ww * 0.4)} ${f(wy - wh)} V${f(wy - wh - H * 0.12)} M${f(cx - ww * 0.42)} ${f(wy - wh - H * 0.09)} H${f(cx + ww * 0.42)} M${f(cx)} ${f(wy - wh - H * 0.09)} V${f(wy - wh - H * 0.04)}`)
    add(out, 'roof', roof(cx, wy - wh - H * 0.12, ww * 1.1, H * 0.04))
    add(out, 'wall', `M${f(cx - H * 0.01)} ${f(wy - wh - H * 0.04)} h${f(H * 0.02)} l${f(H * 0.004)} ${f(H * 0.025)} h${f(-H * 0.028)} Z`)
    // Frosch auf dem Rand, großer Kopf nach oben
    const fr = frog(cx + ww * 0.24, wy - wh - H * 0.012, H * 0.05, -1)
    add(out, 'leaf', fr.body)
    add(out, 'inkfill', fr.eye)
    // Schildkröte vom Meer, die ihm erzählt (Fassung des Zhuangzi)
    add(out, 'arch', `M${f(cx + ww * 0.7)} ${f(wy)} q${f(H * 0.03)} ${f(-H * 0.05)} ${f(H * 0.07)} 0 Z` + circle(cx + ww * 0.7 + H * 0.08, wy - H * 0.012, H * 0.01))
    add(out, 'farline', `M${f(cx + ww * 0.7 + H * 0.015)} ${f(wy - H * 0.02)} l${f(H * 0.02)} ${f(H * 0.015)} l${f(H * 0.02)} ${f(-H * 0.015)}`)
  }
  // 5 对牛弹琴: Gelehrter unter der Kiefer spielt die Zither, der Ochse grast ungerührt
  {
    const cx = at[4]
    bank(cx, H * 0.8)
    const pb: Bag = {}
    pine(pb, cx - H * 0.28, y0 - H * 0.012, H * 0.34, r, 1)
    emit(c, pb)
    add(out, 'glow', `M${f(cx - H * 0.24)} ${f(y0 - H * 0.012)} h${f(H * 0.16)} l${f(-H * 0.01)} ${f(-H * 0.008)} h${f(-H * 0.14)} Z`)
    add(out, 'arch', smooth([[cx - H * 0.22, y0 - H * 0.012, 1], [cx - H * 0.215, y0 - s * 0.36], [cx - H * 0.18, y0 - s * 0.4], [cx - H * 0.145, y0 - s * 0.36], [cx - H * 0.14, y0 - H * 0.012, 1]]))
    const p = fig(cx - H * 0.18, y0 - H * 0.02, s * 0.95, 1, 'sitz', 'leaf')
    add(out, 'roof', `M${f(p.hand.x - H * 0.02)} ${f(p.hand.y + H * 0.004)} L${f(p.hand.x + H * 0.09)} ${f(p.hand.y - H * 0.006)} l${f(H * 0.002)} ${f(H * 0.008)} L${f(p.hand.x - H * 0.02)} ${f(p.hand.y + H * 0.012)} Z`)
    add(out, 'twig', `M${f(p.hand.x - H * 0.01)} ${f(p.hand.y + H * 0.002)} L${f(p.hand.x + H * 0.08)} ${f(p.hand.y - H * 0.006)}`)
    // Notenwölkchen
    add(out, 'farline', `M${f(p.hand.x + H * 0.04)} ${f(p.hand.y - H * 0.04)} q${f(H * 0.02)} ${f(-H * 0.02)} ${f(H * 0.04)} 0 t${f(H * 0.04)} 0`)
    const o = ox(cx + H * 0.14, y0 - H * 0.012, H * 0.11, 1)
    add(out, 'inkfill', o.far)
    add(out, 'arch', o.near)
    add(out, 'roof', o.horn + o.tail)
    let grass = ''
    for (let k = 0; k < 6; k++) grass += `M${f(cx + H * 0.22 + k * H * 0.008)} ${f(y0 - H * 0.012)} l${f((k - 3) * H * 0.003)} ${f(-H * 0.025)}`
    add(out, 'twig', grass)
  }
  mist(c, 0.5, 0.12)
  foreBank(c, 'ufer')
  // unten: Kinder lesen das Bilderbuch, Lena und Herr Bai, Spaziergänger am Ufer
  const Y = H * 0.975
  lowSpots(c, 110 + r() * 60, 190, 36).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2], [2, 0, 1])
    if (k === 0) {
      // Kind auf der Bank mit offenem Buch
      add(out, 'ink', `M${f(x - H * 0.06)} ${f(Y - H * 0.04)} h${f(H * 0.14)} M${f(x - H * 0.05)} ${f(Y - H * 0.04)} v${f(H * 0.04)} M${f(x + H * 0.07)} ${f(Y - H * 0.04)} v${f(H * 0.04)}`)
      const kid = figure(x, Y - H * 0.04, H * 0.08, 1, 'sitz')
      add(out, 'ink', kid.body)
      add(out, 'accent', kid.torso)
      add(out, 'inkfill', kid.head)
      add(out, 'glow', `M${f(kid.hand.x - H * 0.012)} ${f(kid.hand.y)} l${f(H * 0.012)} ${f(H * 0.005)} l${f(H * 0.012)} ${f(-H * 0.005)} v${f(-H * 0.016)} l${f(-H * 0.012)} ${f(H * 0.005)} l${f(-H * 0.012)} ${f(-H * 0.005)} Z`)
    } else if (k === 1) {
      // Lena mit der Mappe, Herr Bai mit Pinsel
      const hand = person(c, x, H * 0.115, 1, 'trag')
      add(out, 'wall', rect(hand.x - H * 0.01, hand.y - H * 0.03, H * 0.03, H * 0.03))
      const h2 = person(c, x + H * 0.08, H * 0.12, -1, 'schau')
      add(out, 'ink', `M${f(h2.x)} ${f(h2.y)} l${f(-H * 0.012)} ${f(-H * 0.025)}`)
    } else {
      // Fischer mit Angel am Ufer
      const hand = person(c, x, H * 0.11, 1, 'sitz')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} Q${f(hand.x + H * 0.08)} ${f(hand.y - H * 0.1)} ${f(hand.x + H * 0.16)} ${f(hand.y - H * 0.08)} M${f(hand.x + H * 0.16)} ${f(hand.y - H * 0.08)} V${f(Y - H * 0.01)}`)
    }
  })
}

/**
 * HSK 6, Ein Baum für Opa: von links nach rechts vom Sandsturm zum Grün. Links kahle Lösshügel mit Erosionsrinnen unter
 * gelbem Staubhimmel, blasse Sonnenscheibe, eine Düne mit Strohgittern (草方格) und ersten Sträuchern; zur Mitte
 * Schutzwaldstreifen aus Pappeln und Weiden mit erstem Grün; rechts ein Park am Stadtrand: am Gedenkstein der junge
 * Baum mit rotem Band, Winterjasmin über Felsen, Familien pflanzen mit Spaten und Eimer
 */
function grueneMauer(c: Ctx) {
  const { W, H, r, out } = c
  // Staub links: mehrere Schleier, nach rechts kürzer, dadurch dichter am Rand
  for (const t of [0.22, 0.32, 0.42, 0.5]) add(out, 'halo', `M-20 0 H${f(W * t)} Q${f(W * (t + 0.04))} ${f(H * 0.3)} ${f(W * t)} ${f(H * 0.56)} H-20 Z`)
  const sunX = W * (0.12 + r() * 0.06)
  add(out, 'halo', circle(sunX, H * 0.16, H * 0.06))
  add(out, 'wall', circle(sunX, H * 0.16, H * 0.04))
  let dust = ''
  for (let x = 40 + r() * 80; x < W * 0.4; x += 160 + r() * 120) dust += cloudStroke(x, H * (0.1 + r() * 0.22), 80 + r() * 80)
  add(out, 'cloud', dust)
  sky(c, null, 0.08)
  const y0 = H * 0.48
  const sandEnd = W * 0.34
  const beltEnd = W * 0.6
  const mx = between(c, Math.max(beltEnd + H * 0.4, W * 0.7))
  // Lösshügel links mit Rinnen, dahinter flach, rechts ferne Berge grünlich
  {
    let loess = ''
    let gully = ''
    for (let x = -40; x < sandEnd + H * 0.3; ) {
      const w = H * (0.5 + r() * 0.5)
      const h = H * (0.12 + r() * 0.1)
      loess += `M${f(x)} ${f(y0)} Q${f(x + w * 0.1)} ${f(y0 - h)} ${f(x + w * 0.45)} ${f(y0 - h * 1.02)} T${f(x + w)} ${f(y0)} Z`
      for (let k = 0; k < 6; k++) {
        const gx = x + w * (0.15 + k * 0.13)
        gully += `M${f(gx)} ${f(y0 - h * (0.55 + r() * 0.3))} q${f(H * 0.01)} ${f(h * 0.3)} ${f(-H * 0.004)} ${f(h * 0.55)}`
      }
      // Terrassenkanten an manchen Hängen
      if (r() < 0.5) for (let q = 1; q < 4; q++) gully += `M${f(x + w * (0.2 + q * 0.06))} ${f(y0 - h * (0.25 * q))} h${f(w * (0.5 - q * 0.1))}`
      x += w * (0.7 + r() * 0.2)
    }
    add(out, 'far', loess)
    add(out, 'farline', gully)
  }
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.3, vary: 0.05, wide: [1.2, 2], gap: [-0.3, 0.2], shoulders: 1 })
  const b: Bag = {}
  // Düne mit Strohgittern und Saxaul-Sträuchern
  {
    const dx0 = H * 0.2
    const dx1 = sandEnd
    put(b, 'halo', `M${f(dx0)} ${f(y0 + H * 0.01)} Q${f(dx0 + (dx1 - dx0) * 0.3)} ${f(y0 - H * 0.16)} ${f(dx0 + (dx1 - dx0) * 0.6)} ${f(y0 - H * 0.12)} T${f(dx1)} ${f(y0 + H * 0.01)} Z`)
    put(b, 'glow', `M${f(dx0)} ${f(y0 + H * 0.01)} Q${f(dx0 + (dx1 - dx0) * 0.3)} ${f(y0 - H * 0.16)} ${f(dx0 + (dx1 - dx0) * 0.6)} ${f(y0 - H * 0.12)} T${f(dx1)} ${f(y0 + H * 0.01)} Z`)
    // Strohgitter: Reihen kleiner Quadrate in Hangrichtung
    let grid = ''
    let shrub = ''
    for (let row = 0; row < 5; row++) {
      const yy = y0 - H * 0.008 - row * H * 0.022
      const sq = H * (0.028 - row * 0.003)
      for (let x = dx0 + H * 0.06 + row * H * 0.05; x < dx1 - H * 0.08 - row * H * 0.04; x += sq * 1.15) {
        grid += `M${f(x)} ${f(yy)} l${f(sq * 0.2)} ${f(-sq * 0.5)} h${f(sq)} l${f(-sq * 0.2)} ${f(sq * 0.5)} Z`
        if (r() < 0.08) shrub += `M${f(x + sq * 0.5)} ${f(yy - sq * 0.25)} l${f(-sq * 0.3)} ${f(-sq * 0.6)} M${f(x + sq * 0.5)} ${f(yy - sq * 0.25)} l${f(sq * 0.1)} ${f(-sq * 0.8)} M${f(x + sq * 0.5)} ${f(yy - sq * 0.25)} l${f(sq * 0.4)} ${f(-sq * 0.5)}`
      }
    }
    put(b, 'twig', grid)
    put(b, 'ink', shrub)
  }
  // Schutzwald: Pappelreihen, nach rechts dichter und grüner, dazwischen Weiden
  {
    let trunks = ''
    let crowns = ''
    let bare = ''
    for (let x = sandEnd - H * 0.05; x < mx - H * 0.55; x += H * (0.05 + r() * 0.03)) {
      const t = (x - sandEnd) / (mx - sandEnd)
      const h = H * (0.18 + t * 0.14 + r() * 0.05)
      if (r() < t * 1.4) {
        const p = poplar(x, y0, h, r)
        trunks += p.trunk
        crowns += p.crown
      } else bare += barePoplar(x, y0, h, r).wood
      if (r() < 0.12 && t > 0.3) {
        willowTree(b, x + H * 0.02, y0, H * 0.22, r)
        x += H * 0.06
      }
    }
    put(b, 'ink', trunks + bare)
    put(b, 'leaf', crowns)
  }
  // Park am Stadtrand: ferne Hochhäuser, niedrige Mauer mit Gittern, Pavillon, Gedenkstein mit dem jungen Baum
  {
    const hr = highrises(r, mx - H * 0.5, W + 20, y0 - H * 0.02, H, false)
    add(out, 'far', hr.body)
    put(b, 'farline', `M${f(mx - H * 0.55)} ${f(y0 - H * 0.03)} H${f(W + 20)}`)
    let fence = ''
    for (let x = mx - H * 0.55; x < W + 20; x += H * 0.02) fence += `M${f(x)} ${f(y0 - H * 0.03)} v${f(-H * 0.025)}`
    put(b, 'farline', fence + `M${f(mx - H * 0.55)} ${f(y0 - H * 0.05)} H${f(W + 20)}`)
    const gp = gardenPavilion(mx + H * 0.6, y0, H * 0.2)
    put(b, 'accent', gp.posts)
    put(b, 'roof', gp.tiles)
    put(b, 'ink', gp.bench)
    for (let x = mx + H * 0.9; x < W + 20; x += H * (0.14 + r() * 0.08)) {
      const p = summerWillow(x, y0, H * (0.2 + r() * 0.06), r)
      put(b, 'ink', p.trunk)
      put(b, 'leaf', p.crown)
    }
    for (let x = mx - H * 0.5; x < mx - H * 0.2; x += H * 0.1) {
      const t = poplar(x, y0, H * (0.26 + r() * 0.04), r)
      put(b, 'ink', t.trunk)
      put(b, 'leaf', t.crown)
    }
  }
  emit(c, b, ['halo', 'glow', 'water', 'arch-far', 'roof', 'wall', 'arch', 'leaf', 'inkfill', 'farline', 'twig', 'ink', 'accent', 'snow'])
  // Hauptmotiv: Felsen mit Winterjasmin, Gedenkstein, der junge Baum mit rotem Band
  {
    const rb: Bag = {}
    rock(rb, mx - H * 0.36, y0, H * 0.3, r)
    rock(rb, mx - H * 0.14, y0 + H * 0.005, H * 0.18, r)
    emit(c, rb)
    for (const [jx, len] of [[mx - H * 0.3, H * 0.3], [mx - H * 0.12, H * 0.22]] as const) {
      const j = jasmine(jx, y0 - H * 0.13, len, r)
      add(out, 'twig', j.twigs)
      add(out, 'glow', j.flowers)
    }
    const st = inscriptionStone(mx + H * 0.03, y0, H * 0.17, H * 0.26, r)
    add(out, 'arch', st.rock)
    add(out, 'wall', st.base)
    add(out, 'accent', st.script)
    {
      // junger Baum: schlanker Stamm, Stützpfähle, feine Äste mit lockeren Blattbüscheln
      const tx = mx + H * 0.34
      const th = H * 0.4
      let wood = `M${f(tx)} ${f(y0)} Q${f(tx + th * 0.02)} ${f(y0 - th * 0.4)} ${f(tx - th * 0.01)} ${f(y0 - th * 0.7)}`
      wood += `M${f(tx - th * 0.16)} ${f(y0)} L${f(tx)} ${f(y0 - th * 0.3)} L${f(tx + th * 0.16)} ${f(y0)} M${f(tx - th * 0.05)} ${f(y0)} L${f(tx)} ${f(y0 - th * 0.3)}`
      let leaves = ''
      for (let k = 0; k < 7; k++) {
        const t = 0.45 + k * 0.08
        const side = k % 2 ? 1 : -1
        const sx = tx + th * 0.005
        const sy = y0 - th * t
        const ex = sx + side * th * (0.18 - k * 0.012)
        const ey = sy - th * 0.12
        wood += `M${f(sx)} ${f(sy)} Q${f(sx + side * th * 0.06)} ${f(sy - th * 0.02)} ${f(ex)} ${f(ey)}`
        for (let q = 0; q < 6; q++) {
          const lx = sx + (ex - sx) * (0.4 + q * 0.12) + (r() - 0.5) * th * 0.03
          const ly = sy + (ey - sy) * (0.4 + q * 0.12) - th * 0.015 + (r() - 0.5) * th * 0.03
          leaves += smooth([[lx, ly], [lx + th * 0.024, ly - th * 0.02], [lx + th * 0.048, ly], [lx + th * 0.024, ly + th * 0.014]])
        }
      }
      add(out, 'ink', wood)
      add(out, 'leaf', leaves)
    }
    // rotes Band um den Stamm, Enden flattern
    const bx = mx + H * 0.34
    const by = y0 - H * 0.15
    add(out, 'accent', rect(bx - H * 0.008, by, H * 0.016, H * 0.01) + `M${f(bx + H * 0.006)} ${f(by + H * 0.004)} q${f(H * 0.03)} ${f(H * 0.004)} ${f(H * 0.05)} ${f(H * 0.03)} l${f(-H * 0.008)} ${f(H * 0.002)} q${f(-H * 0.016)} ${f(-H * 0.02)} ${f(-H * 0.042)} ${f(-H * 0.022)} Z` + `M${f(bx + H * 0.006)} ${f(by + H * 0.006)} q${f(H * 0.016)} ${f(H * 0.02)} ${f(H * 0.02)} ${f(H * 0.05)} l${f(-H * 0.007)} 0 q${f(-H * 0.004)} ${f(-H * 0.026)} ${f(-H * 0.02)} ${f(-H * 0.044)} Z`)
    // frisch gegrabene Erde, Eimer und Spaten
    add(out, 'arch', `M${f(bx - H * 0.08)} ${f(y0 + H * 0.004)} q${f(H * 0.08)} ${f(-H * 0.03)} ${f(H * 0.16)} 0 Z`)
    add(out, 'roof', `M${f(bx + H * 0.1)} ${f(y0)} l${f(-H * 0.006)} ${f(-H * 0.04)} h${f(H * 0.04)} l${f(-H * 0.006)} ${f(H * 0.04)} Z`)
    add(out, 'ink', `M${f(bx - H * 0.12)} ${f(y0 - H * 0.09)} L${f(bx - H * 0.1)} ${f(y0)}`)
    add(out, 'roof', `M${f(bx - H * 0.106)} ${f(y0 - H * 0.02)} l${f(H * 0.014)} ${f(-H * 0.003)} l${f(H * 0.006)} ${f(H * 0.03)} l${f(-H * 0.014)} ${f(H * 0.003)} Z`)
    // Lena, Haoran und die Kinder um den Baum
    const p1 = figure(bx - H * 0.18, y0, H * 0.15, 1, 'schieb')
    add(out, 'ink', p1.body)
    add(out, 'inkfill', p1.torso + p1.head)
    const p2 = figure(bx + H * 0.2, y0, H * 0.155, -1, 'steh')
    add(out, 'ink', p2.body)
    add(out, 'leaf', p2.torso)
    add(out, 'inkfill', p2.head)
    const k1 = figure(bx + H * 0.08, y0, H * 0.09, -1, 'trag')
    add(out, 'ink', k1.body)
    add(out, 'accent', k1.torso)
    add(out, 'inkfill', k1.head)
  }
  mist(c, 0.5, 0.12)
  foreBank(c, 'wiese')
  // unten: links Wind und Sand, rechts pflanzende Familien und Spaziergänger
  const Y = H * 0.975
  lowSpots(c, 110 + r() * 60, 170, 36).forEach((x) => {
    if (x < sandEnd) {
      // Leute gegen den Wind mit Tuch vor dem Mund
      const hand = coatPerson(c, x, H * 0.115, 1, 'geh')
      add(out, 'accent', rect(hand.x - H * 0.03, hand.y - H * 0.055, H * 0.02, H * 0.008))
      add(out, 'cloud', cloudStroke(x - H * 0.2, Y - H * 0.06, H * 0.15))
    } else if (x < mx - H * 0.4) {
      // Förster mit Setzlingen im Korb
      const hand = person(c, x, H * 0.12, 1, 'trag')
      add(out, 'roof', `M${f(hand.x - H * 0.015)} ${f(hand.y)} h${f(H * 0.035)} l${f(-H * 0.004)} ${f(H * 0.03)} h${f(-H * 0.027)} Z`)
      add(out, 'leaf', circle(hand.x, hand.y - H * 0.01, H * 0.012) + circle(hand.x + H * 0.014, hand.y - H * 0.014, H * 0.01))
    } else {
      // Familie pflanzt: Vater gräbt, Kind gießt aus dem Eimer
      const hand = person(c, x, H * 0.12, 1, 'schieb')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + H * 0.03)} ${f(Y)}`)
      add(out, 'roof', `M${f(hand.x + H * 0.024)} ${f(Y - H * 0.02)} l${f(H * 0.014)} ${f(-H * 0.003)} l${f(H * 0.006)} ${f(H * 0.024)} l${f(-H * 0.014)} ${f(H * 0.003)} Z`)
      const yt = youngTree(x + H * 0.1, Y, H * 0.13, r)
      add(out, 'ink', yt.trunk)
      add(out, 'leaf', yt.crown)
      const kh = person(c, x + H * 0.16, H * 0.075, -1, 'trag')
      add(out, 'roof', `M${f(kh.x - H * 0.01)} ${f(kh.y)} h${f(H * 0.022)} l${f(-H * 0.003)} ${f(H * 0.02)} h${f(-H * 0.016)} Z`)
      add(out, 'ripple', `M${f(kh.x - H * 0.01)} ${f(kh.y + H * 0.004)} q${f(-H * 0.02)} ${f(H * 0.01)} ${f(-H * 0.03)} ${f(H * 0.03)}`)
    }
  })
}

/**
 * Hölzernes Ehrentor mit fünf Durchgängen und sechs Säulen (五牌楼 vor dem Qianmen): rote Säulen auf Steinfüßen, bunte
 * Balken, fünf Dächlein (das mittlere höher), in der Mitte die goldene Tafel; Boden bei y, Breite w
 */
function fiveArch(b: Bag, cx: number, y: number, w: number) {
  const h = w * 0.42
  let posts = ''
  let feet = ''
  for (let k = 0; k < 6; k++) {
    const px = cx - w * 0.47 + (k * w * 0.94) / 5
    posts += rect(px - w * 0.011, y - h, w * 0.022, h)
    feet += rect(px - w * 0.022, y - h * 0.1, w * 0.044, h * 0.1)
  }
  put(b, 'accent', posts)
  put(b, 'wall', feet)
  put(b, 'leaf', rect(cx - w * 0.49, y - h * 0.76, w * 0.98, h * 0.06) + rect(cx - w * 0.49, y - h * 0.92, w * 0.98, h * 0.08))
  put(b, 'glow', rect(cx - w * 0.49, y - h * 0.735, w * 0.98, h * 0.012) + rect(cx - w * 0.49, y - h * 0.885, w * 0.98, h * 0.014))
  // Tafel „正阳桥“ als goldenes Feld mit Rahmen
  put(b, 'leaf', rect(cx - w * 0.07, y - h * 1.0, w * 0.14, h * 0.1))
  put(b, 'glow', rect(cx - w * 0.06, y - h * 0.99, w * 0.12, h * 0.08))
  for (let k = 0; k < 5; k++) {
    const bx = cx - w * 0.376 + (k * w * 0.94) / 5
    const lift = k === 2 ? h * 0.2 : k === 1 || k === 3 ? h * 0.1 : 0
    const r1 = hallRoof(bx, y - h * 0.92 - lift, w * 0.22, w * 0.06)
    put(b, 'roof', r1.tiles)
    put(b, 'inkfill', r1.ridge)
    if (lift) put(b, 'accent', rect(bx - w * 0.06, y - h * 0.92 - lift, w * 0.12, lift))
  }
  put(b, 'farline', `M${f(cx - w * 0.47)} ${f(y - h * 0.6)} v${f(h * 0.5)}`)
}

/**
 * Altes Ladenhaus (老字号) an der Qianmen-Straße: zweistöckig, Front mit geschnitztem, vergoldetem Gitterwerk, oben
 * Ladenbalkon, senkrechtes Schild, Brokatfahnen mit Quasten; `v` wechselt Dachform (Ziegel, Zierattika, Stufengiebel) und
 * ob im Fenster der Entenbratofen glüht. Boden bei y, Breite w, Höhe h
 */
function oldShop(b: Bag, x: number, y: number, w: number, h: number, v: number) {
  put(b, v % 2 ? 'arch-far' : 'wall', rect(x, y - h, w, h))
  // Erdgeschoss: Fenster mit goldenem Gitter
  let lat = ''
  const bays = 3 + (v % 2)
  const bw = w / bays
  for (let k = 0; k < bays; k++) {
    const wx = x + k * bw + bw * 0.1
    const ww = bw * 0.8
    const wy = y - h * 0.46
    lat += rect(wx, wy, ww, h * 0.42)
    for (let q = 1; q < 3; q++) lat += `M${f(wx + (ww * q) / 3)} ${f(wy)} V${f(wy + h * 0.42)}`
    lat += `M${f(wx)} ${f(wy + h * 0.14)} H${f(wx + ww)}`
  }
  put(b, 'glow', lat.replace(/M([\d.-]+) ([\d.-]+) V/g, 'M$1 $2 V'))
  put(b, 'twig', lat)
  // Balken, Balkon mit Geländer, Obergeschoss
  put(b, 'accent', rect(x - w * 0.02, y - h * 0.52, w * 1.04, h * 0.06))
  let rail = `M${f(x)} ${f(y - h * 0.62)} H${f(x + w)}`
  for (let xx = x + w * 0.04; xx < x + w; xx += w * 0.06) rail += `M${f(xx)} ${f(y - h * 0.62)} V${f(y - h * 0.52)}`
  put(b, 'twig', rail)
  let up = ''
  for (let k = 0; k < bays; k++) up += rect(x + k * bw + bw * 0.2, y - h * 0.88, bw * 0.6, h * 0.22)
  put(b, 'glow', up)
  put(b, 'twig', up)
  // Dach
  const kind = v % 3
  if (kind === 0) {
    put(b, 'roof', roof(x + w / 2, y - h + h * 0.02, w * 1.12, h * 0.22))
  } else if (kind === 1) {
    // Zierattika mit vergoldeten Schnitzereien (冲天牌楼式)
    put(b, 'accent', rect(x - w * 0.02, y - h * 1.12, w * 1.04, h * 0.14))
    let carve = ''
    for (let xx = x + w * 0.05; xx < x + w * 0.95; xx += w * 0.1) carve += circle(xx, y - h * 1.05, h * 0.025)
    put(b, 'glow', carve)
    for (const px of [x, x + w]) put(b, 'roof', `M${f(px - w * 0.03)} ${f(y - h * 1.12)} h${f(w * 0.06)} l${f(-w * 0.03)} ${f(-h * 0.08)} Z`)
  } else {
    put(b, 'roof', `M${f(x - w * 0.02)} ${f(y - h)} H${f(x + w * 1.02)} V${f(y - h * 1.08)} H${f(x + w * 0.85)} V${f(y - h * 1.16)} H${f(x + w * 0.15)} V${f(y - h * 1.08)} H${f(x - w * 0.02)} Z`)
  }
  // senkrechtes Schild und Brokatfahnen
  const sx = x + w * (v % 2 ? 0.06 : 0.86)
  put(b, 'accent', rect(sx, y - h * 0.94, w * 0.08, h * 0.4))
  put(b, 'glow', rect(sx + w * 0.015, y - h * 0.92, w * 0.05, h * 0.36))
  const fx = x + w * (v % 2 ? 0.8 : 0.16)
  put(b, 'ink', `M${f(fx)} ${f(y - h * 0.52)} h${f(w * 0.08)}`)
  put(b, 'accent', `M${f(fx + w * 0.04)} ${f(y - h * 0.52)} h${f(w * 0.05)} v${f(h * 0.2)} l${f(-w * 0.025)} ${f(h * 0.05)} l${f(-w * 0.025)} ${f(-h * 0.05)} Z`)
  put(b, 'glow', rect(fx + w * 0.04, y - h * 0.48, w * 0.05, h * 0.02))
  if (v % 4 === 1) {
    // Entenbratofen: Bogen mit Glut, Enten an Haken
    const ox = x + w * 0.5
    put(b, 'glow', `M${f(ox - w * 0.1)} ${f(y - h * 0.05)} V${f(y - h * 0.24)} A${f(w * 0.1)} ${f(w * 0.1)} 0 0 1 ${f(ox + w * 0.1)} ${f(y - h * 0.24)} V${f(y - h * 0.05)} Z`)
    let ducks = ''
    for (const dxx of [-0.05, 0, 0.05]) ducks += smooth([[ox + w * dxx, y - h * 0.3], [ox + w * (dxx + 0.018), y - h * 0.24], [ox + w * dxx, y - h * 0.16], [ox + w * (dxx - 0.018), y - h * 0.24]])
    put(b, 'accent', ducks)
  }
}

/** Alte rote Straßenbahn (铛铛车) mit Stromabnehmer am Fahrdraht; Schienen bei y, Länge s */
function oldTram(c: Ctx, x: number, y: number, s: number, wireY: number) {
  const { out } = c
  const h = s * 0.34
  add(out, 'accent', `M${f(x)} ${f(y - s * 0.03)} V${f(y - h)} Q${f(x)} ${f(y - h * 1.12)} ${f(x + s * 0.06)} ${f(y - h * 1.12)} H${f(x + s * 0.94)} Q${f(x + s)} ${f(y - h * 1.12)} ${f(x + s)} ${f(y - h)} V${f(y - s * 0.03)} Z`)
  add(out, 'wall', rect(x, y - h * 0.5, s, h * 0.08))
  let win = ''
  for (let k = 0; k < 6; k++) win += rect(x + s * (0.06 + k * 0.15), y - h * 0.92, s * 0.1, h * 0.34)
  add(out, 'wall', win)
  add(out, 'twig', win)
  add(out, 'roof', rect(x + s * 0.1, y - h * 1.2, s * 0.8, h * 0.08))
  add(out, 'inkfill', circle(x + s * 0.2, y - s * 0.02, s * 0.03) + circle(x + s * 0.8, y - s * 0.02, s * 0.03))
  add(out, 'ink', `M${f(x + s * 0.4)} ${f(y - h * 1.2)} L${f(x + s * 0.55)} ${f(wireY)} L${f(x + s * 0.65)} ${f(y - h * 1.2)}`)
  add(out, 'roof', rect(x + s * 0.06, y - h * 0.32, s * 0.06, h * 0.2))
}

/**
 * HSK 6, Das Angebot: die Qianmen-Straße im März. In der Mitte das hölzerne Ehrentor mit fünf Durchgängen, dahinter der
 * Pfeilturm; zu beiden Seiten alte Läden mit vergoldeten Fronten, Schildern und Brokatfahnen, ein Entenbratofen, Weiden
 * mit erstem Grün. Die rote alte Straßenbahn fährt am Fahrdraht; rechts gegenüber die glatte Filiale der Kette mit
 * Glasfront. Unten Spaziergänger, eine Rikscha, Lena vor dem Laden mit der Mappe
 */
function qianmen(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * (0.2 + r() * 0.1), 0.08)
  const mx = between(c, W * (0.42 + r() * 0.06))
  // ferne Stadt, der Pfeilturm hinter dem Tor
  let far = ''
  const yf = H * 0.43
  for (let x = -20 + r() * 30; x < W; x += H * (0.08 + r() * 0.05)) {
    const w = H * (0.06 + r() * 0.04)
    const h = H * (0.06 + r() * 0.05)
    far += roof(x + w / 2, yf - h, w, H * 0.03) + rect(x + w * 0.1, yf - h, w * 0.8, h)
  }
  add(out, 'far', far)
  backRow(c, 0.8, 0.03, (cv) => {
    const tb: Bag = {}
    arrowTower(tb, mx + cv.H * 0.04, cv.H * 0.48 - cv.H * 0.07, cv.H * 0.4)
    emit(cv, tb, ['arch-far', 'roof', 'wall', 'arch', 'leaf', 'inkfill', 'farline', 'twig', 'ink', 'accent', 'glow'])
  })
  mist(c, 0.38, 0.1)
  const wireY = H * 0.48 - H * 0.18
  backRow(c, 0.75, 0, (cv) => {
    const H = cv.H
    const y0 = H * 0.48
    const chainX = Math.max(mx + H * 1.6, W - H * 1.1)
    const b: Bag = {}
    let x = -H * 0.05 + r() * H * 0.08
    let v = Math.floor(r() * 4)
    let i = 0
    while (x < chainX - H * 0.4) {
      if (x + H * 0.36 > mx - H * 0.62 && x < mx + H * 0.62) {
        x = mx + H * 0.66
        continue
      }
      if (i++ % 2 === 1) {
        willowTree(b, x + H * 0.1, y0, H * (0.32 + r() * 0.06), r)
        x += H * (0.24 + r() * 0.06)
        continue
      }
      const w = H * (0.24 + r() * 0.12)
      const h = H * (0.18 + r() * 0.06)
      oldShop(b, x, y0, w, h, v++)
      x += w + H * (0.04 + r() * 0.06)
    }
    // die Filiale der Kette: glatte Glasfront, Logo, Topfbäumchen
    {
      const cw = W - chainX + H * 0.1
      const ch = H * 0.24
      put(b, 'arch-far', rect(chainX, y0 - ch, cw, ch))
      let gl = ''
      for (let xx = chainX + H * 0.02; xx < W; xx += H * 0.06) gl += `M${f(xx)} ${f(y0 - ch * 0.8)} V${f(y0)}`
      put(b, 'farline', gl + `M${f(chainX)} ${f(y0 - ch * 0.8)} H${f(W + 20)}`)
      put(b, 'glow', rect(chainX + H * 0.04, y0 - ch * 0.96, H * 0.18, ch * 0.12))
      put(b, 'accent', circle(chainX + H * 0.025, y0 - ch * 0.9, ch * 0.05))
    }
    fiveArch(b, mx, y0, H * 1.0)
    emit(cv, b)
  })
  // Fahrdraht über der Straße, Masten, die Straßenbahn in Häuserhöhe von unten
  const y0 = H * 0.48
  const wireEnd = mx - H * 0.4
  let wire = `M-20 ${f(wireY)} H${f(wireEnd)}`
  for (let x2 = H * 0.3; x2 < wireEnd; x2 += H * 0.9) wire += `M${f(x2)} ${f(y0)} V${f(wireY - H * 0.015)} h${f(H * 0.025)}`
  add(out, 'ink', wire)
  const tx = Math.max(H * 0.1, mx - H * 1.1 - r() * H * 0.4)
  add(out, 'farline', `M-20 ${f(y0 + H * 0.004)} H${f(W + 20)} M-20 ${f(y0 + H * 0.01)} H${f(W + 20)}`)
  oldTram(c, tx, y0 + H * 0.004, H * 0.25, wireY)
  mist(c, 0.5, 0.12)
  foreBank(c, 'wiese')
  // unten: Spaziergänger, Rikscha, Lena mit Mappe, Kind mit Zuckerfigur
  const Y = H * 0.975
  lowSpots(c, 110 + r() * 60, 170, 36).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [1, 3, 0, 2])
    if (k === 0) {
      // Rikscha mit Fahrer und Gast
      const hand = person(c, x, H * 0.12, 1, 'schieb')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x - H * 0.12)} ${f(Y - H * 0.05)}`)
      add(out, 'ink', circle(x - H * 0.1, Y - H * 0.03, H * 0.03))
      add(out, 'accent', `M${f(x - H * 0.16)} ${f(Y - H * 0.05)} h${f(H * 0.08)} v${f(-H * 0.05)} q${f(-H * 0.04)} ${f(-H * 0.06)} ${f(-H * 0.08)} 0 Z`)
      const g = figure(x - H * 0.12, Y - H * 0.05, H * 0.08, 1, 'sitz')
      add(out, 'ink', g.body)
      add(out, 'inkfill', g.torso + g.head)
    } else if (k === 1) {
      // Lena mit Mappe, Haoran zeigt auf die Läden
      const hand = person(c, x, H * 0.115, 1, 'trag')
      add(out, 'inkfill', rect(hand.x - H * 0.004, hand.y - H * 0.03, H * 0.026, H * 0.034))
      person(c, x + H * 0.08, H * 0.12, -1, 'schau')
    } else if (k === 2) {
      // Paar mit Tüten
      const hand = person(c, x, H * 0.115, 1, 'geh')
      add(out, 'accent', rect(hand.x - H * 0.01, hand.y, H * 0.02, H * 0.026))
      person(c, x + H * 0.06, H * 0.11, 1, 'geh')
    } else {
      // Tourist mit Fähnchen
      const hand = person(c, x, H * 0.12, -1, 'jubel')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} v${f(-H * 0.03)}`)
      add(out, 'accent', `M${f(hand.x)} ${f(hand.y - H * 0.03)} h${f(H * 0.02)} l${f(-H * 0.006)} ${f(H * 0.007)} l${f(H * 0.006)} ${f(H * 0.007)} h${f(-H * 0.02)} Z`)
      person(c, x + H * 0.05, H * 0.1, -1, 'geh')
      person(c, x + H * 0.1, H * 0.11, -1, 'geh')
    }
  })
}

/**
 * Ahnenhalle (祠堂) eines Bergdorfs: weiße Mauer mit gestuften Pferdekopfgiebeln, in der Mitte der hohe Torbau mit
 * schwarzen Ziegeln, Schnitzbalken und Namenstafel, Steinschwelle mit Stufen, zwei Steintrommeln, davor die Fahnenmast-
 * steine und der halbrunde Teich; Boden bei y, Breite w
 */
function ancestralHall(b: Bag, cx: number, y: number, w: number) {
  const h = w * 0.3
  const step = h * 0.16
  // Mauer mit drei Stufen je Seite
  let wall = `M${f(cx - w / 2)} ${f(y)} V${f(y - h)}`
  let caps = ''
  const seg = (w * 0.5 - w * 0.14) / 3
  for (let k = 0; k < 3; k++) {
    const x0 = cx - w / 2 + k * seg
    const yy = y - h - k * step
    wall += ` V${f(yy)} H${f(x0 + seg)}`
    caps += `M${f(x0 - w * 0.008)} ${f(yy)} L${f(x0)} ${f(yy - w * 0.014)} H${f(x0 + seg)} L${f(x0 + seg + w * 0.008)} ${f(yy)} Z`
    caps += `M${f(x0 - w * 0.006)} ${f(yy - w * 0.012)} l${f(-w * 0.012)} ${f(-w * 0.012)} l${f(w * 0.016)} ${f(w * 0.006)} Z`
  }
  wall += ` V${f(y - h - step * 3)} H${f(cx + w * 0.14)}`
  for (let k = 2; k >= 0; k--) {
    const x1 = cx + w / 2 - k * seg
    const yy = y - h - k * step
    wall += ` V${f(yy)} H${f(x1)}`
    caps += `M${f(x1 - seg - w * 0.008)} ${f(yy)} L${f(x1 - seg)} ${f(yy - w * 0.014)} H${f(x1)} L${f(x1 + w * 0.008)} ${f(yy)} Z`
    caps += `M${f(x1 + w * 0.006)} ${f(yy - w * 0.012)} l${f(w * 0.012)} ${f(-w * 0.012)} l${f(-w * 0.016)} ${f(w * 0.006)} Z`
  }
  wall += ` V${f(y)} Z`
  put(b, 'wall', wall)
  put(b, 'roof', caps)
  // Torbau: höher, mit doppeltem Dach
  const gw = w * 0.3
  const gh = h * 1.5
  put(b, 'wall', rect(cx - gw / 2, y - gh, gw, gh))
  put(b, 'leaf', rect(cx - gw * 0.46, y - gh * 0.84, gw * 0.92, gh * 0.06) + rect(cx - gw * 0.4, y - gh * 0.72, gw * 0.8, gh * 0.05))
  put(b, 'glow', rect(cx - gw * 0.12, y - gh * 0.94, gw * 0.24, gh * 0.08))
  put(b, 'inkfill', rect(cx - gw * 0.2, y - gh * 0.62, gw * 0.4, gh * 0.62))
  put(b, 'accent', rect(cx - gw * 0.19, y - gh * 0.6, gw * 0.18, gh * 0.58) + rect(cx + gw * 0.01, y - gh * 0.6, gw * 0.18, gh * 0.58))
  const r1 = hallRoof(cx, y - gh, gw * 1.25, h * 0.28)
  const r2 = hallRoof(cx, y - gh - h * 0.3, gw * 0.9, h * 0.26)
  put(b, 'roof', r1.tiles + r1.ridge + r2.tiles + r2.ridge)
  put(b, 'wall', rect(cx - gw * 0.36, y - gh - h * 0.3, gw * 0.72, h * 0.08))
  // Schwelle, Stufen, Steintrommeln
  put(b, 'arch', rect(cx - gw * 0.5, y - h * 0.04, gw, h * 0.04) + rect(cx - gw * 0.6, y - h * 0.01, gw * 1.2, h * 0.04))
  put(b, 'arch', circle(cx - gw * 0.32, y - h * 0.1, h * 0.06) + circle(cx + gw * 0.32, y - h * 0.1, h * 0.06))
  // kleine Fenster in der Mauer
  let win = ''
  for (const t of [-0.36, -0.26, 0.26, 0.36]) win += rect(cx + t * w - w * 0.015, y - h * 0.7, w * 0.03, h * 0.12)
  put(b, 'inkfill', win)
  // Fahnenmaststeine
  let posts = ''
  for (const t of [-0.42, -0.36, 0.36, 0.42]) posts += rect(cx + t * w - w * 0.004, y - h * 0.5, w * 0.008, h * 0.5)
  put(b, 'arch', posts)
}

/** Grabhügel am Hang mit kleinem Stein und weißen Papierstreifen (挂纸); Boden bei y, Breite w */
function graveMound(b: Bag, x: number, y: number, w: number) {
  put(b, 'arch', `M${f(x - w / 2)} ${f(y)} Q${f(x)} ${f(y - w * 0.7)} ${f(x + w / 2)} ${f(y)} Z`)
  put(b, 'wall', rect(x - w * 0.08, y - w * 0.3, w * 0.16, w * 0.3))
  let strips = ''
  for (let k = 0; k < 4; k++) strips += rect(x - w * 0.24 + k * w * 0.14, y - w * 0.34 + Math.abs(k - 1.5) * w * 0.06, w * 0.035, w * 0.16)
  put(b, 'snow', strips)
}

/** Terrassenhang mit Raps und jungem Reis: unregelmäßiger Hang, die Stufen folgen den Höhenlinien, manche gelb blühend; Fuß bei y */
function terraceSlope(b: Bag, cx: number, y: number, w: number, h: number, r: () => number) {
  const peak = cx - w * 0.5 + w * (0.3 + r() * 0.3)
  const prof = (x: number) => {
    const t = x < peak ? (x - (cx - w / 2)) / (peak - (cx - w / 2)) : 1 - (x - peak) / (cx + w / 2 - peak)
    return h * Math.sin((Math.max(0, Math.min(1, t)) * Math.PI) / 2) ** 1.4
  }
  const hill: Q[] = []
  for (let k = 0; k <= 12; k++) {
    const x = cx - w / 2 + (k * w) / 12
    hill.push([x, y - prof(x) - (k > 0 && k < 12 ? (r() - 0.5) * h * 0.06 : 0)])
  }
  put(b, 'mid', smooth([...hill, [cx + w / 2, y, 1], [cx - w / 2, y, 1]]))
  const n = 6
  let lines = ''
  let rape = ''
  let green = ''
  for (let i = 1; i <= n; i++) {
    const lv = (i / (n + 1)) * h
    const lv2 = ((i + 0.8) / (n + 1)) * h
    // Punkte auf dem Hang, wo die Höhe lv erreicht ist
    const pts: [number, number][] = []
    for (let k = 0; k <= 40; k++) {
      const x = cx - w / 2 + (k * w) / 40
      if (prof(x) >= lv) pts.push([x, y - lv + Math.sin(k * 0.9 + i) * h * 0.012])
    }
    if (pts.length < 2) continue
    const top: [number, number][] = []
    for (let k = 0; k <= 40; k++) {
      const x = cx - w / 2 + (k * w) / 40
      if (prof(x) >= lv2) top.push([x, y - lv2 + Math.sin(k * 0.9 + i + 1) * h * 0.012])
    }
    const edge = 'M' + pts.map(([px, py]) => `${f(px)} ${f(py)}`).join(' L')
    lines += edge
    if (top.length > 1) {
      const band = edge + ' L' + top.reverse().map(([px, py]) => `${f(px)} ${f(py)}`).join(' L') + ' Z'
      if (r() < 0.4) rape += band
      else green += band
    }
  }
  put(b, 'glow', rape)
  put(b, 'leaf', green)
  put(b, 'farline', lines)
}

/**
 * HSK 6, Qingming im Dorf: Bergdorf am Fluss im Nieselregen. Steile grüne Berge mit Terrassen, gelber Raps, Steinhäuser
 * mit Pferdekopfgiebeln am Hang, Pfirsichblüte, Weiden mit frischem Grün, Grabhügel mit weißen Papierstreifen am Hang;
 * in der Mitte die Ahnenhalle mit Torbau und Teich, eine Steinbrücke über den Fluss. Unten Leute mit Schirmen und Körben
 * auf dem Weg zu den Gräbern, ein Bauer pflügt mit dem Ochsen, Kinder lassen einen Drachen steigen
 */
function qingming(c: Ctx) {
  const { W, H, r, out } = c
  let haze = ''
  for (let x = 100 + r() * 100; x < W; x += 300 + r() * 200) haze += cloudStroke(x, H * (0.06 + r() * 0.12), 90 + r() * 60)
  add(out, 'cloud', haze)
  mountains(c, 'far2', 'steil', { base: 0.4, top: 0.12, vary: 0.08, wide: [0.8, 1.3], gap: [-0.1, 0.3], shoulders: 2 })
  mountains(c, 'far', 'steil', { base: 0.46, top: 0.22, vary: 0.08, wide: [0.7, 1.1], gap: [0, 0.4], shoulders: 2 })
  mist(c, 0.3, 0.1)
  const y0 = H * 0.48
  const mx = between(c, W * (0.48 + r() * 0.06))
  backRow(c, 0.75, 0, (cv) => {
    const { H, out } = cv
    const y0 = H * 0.48
    const g = terrain(cv, y0, H * 0.18, [[mx - H * 0.58, mx + H * 0.56]])
    const b: Bag = {}
    type Item = 'terrasse' | 'haeuser' | 'graeber' | 'pfirsich' | 'weide' | 'bruecke'
    const seq: Item[] = ['terrasse', 'haeuser', 'pfirsich', 'graeber', 'weide', 'terrasse', 'bruecke', 'haeuser', 'graeber', 'pfirsich', 'weide']
    let x = -H * 0.05 + r() * H * 0.08
    let i = 0
    while (x < W + H * 0.1) {
      if (x + H * 0.4 > mx - H * 0.58 && x < mx + H * 0.56) {
        x = mx + H * 0.58
        continue
      }
      const it = seq[i++ % seq.length]
      if (it === 'terrasse') {
        terraceSlope(b, x + H * 0.36, g(x + H * 0.36) + H * 0.04, H * 0.72, H * 0.24, r)
        x += H * 0.7
      } else if (it === 'haeuser') {
        // Steinhäuser am Hang, gestaffelt, mit Pferdekopfgiebeln
        for (let k = 0; k < 3; k++) {
          const hw = H * (0.13 + r() * 0.05)
          const hh = hw * (0.6 + r() * 0.2)
          const hx = x + k * H * 0.12
          const gy = Math.max(g(hx), g(hx + hw))
          const hy = gy - (k % 2) * H * 0.05
          if (k % 2) put(b, 'mid', `M${f(hx - H * 0.04)} ${f(gy + 1)} L${f(hx)} ${f(hy)} H${f(hx + hw)} L${f(hx + hw + H * 0.04)} ${f(gy + 1)} Z`)
          const gh = gableHouse(hx, hy, hw, hh)
          put(b, 'wall', gh.wall)
          put(b, 'roof', gh.caps)
        }
        x += H * 0.42
      } else if (it === 'graeber') {
        const gy = g(x + H * 0.25)
        put(b, 'mid', `M${f(x)} ${f(y0)} Q${f(x + H * 0.12)} ${f(gy - H * 0.14)} ${f(x + H * 0.3)} ${f(gy - H * 0.12)} T${f(x + H * 0.5)} ${f(y0)} Z`)
        graveMound(b, x + H * 0.16, gy - H * 0.07, H * 0.07)
        graveMound(b, x + H * 0.3, gy - H * 0.08, H * 0.06)
        pine(b, x + H * 0.42, gy - H * 0.03, H * 0.18, r, -1)
        x += H * 0.52
      } else if (it === 'pfirsich') {
        const p = peachTree(x + H * 0.08, g(x + H * 0.08), H * (0.22 + r() * 0.06), r)
        put(b, 'ink', p.branches)
        put(b, 'blossom', p.blossoms)
        x += H * 0.2
      } else if (it === 'weide') {
        willowTree(b, x + H * 0.08, g(x + H * 0.08), H * (0.28 + r() * 0.05), r)
        x += H * 0.2
      } else {
        put(b, 'water', `M${f(x)} ${f(y0 + H * 0.005)} H${f(x + H * 0.4)} V${f(y0 + H * 0.06)} H${f(x)} Z`)
        put(b, 'wall', archBridge(x + H * 0.2, y0 + H * 0.04, H * 0.34))
        put(b, 'farline', archRail(x + H * 0.2, y0 + H * 0.04, H * 0.34))
        x += H * 0.44
      }
    }
    // Ahnenhalle mit halbrundem Teich und zwei alten Kampferbäumen am Dorfeingang
    const tb: Bag = {}
    dotTree(tb, mx - H * 0.5, y0, H * 0.34, r)
    dotTree(tb, mx + H * 0.5, y0, H * 0.3, r)
    emit(cv, tb)
    emit(cv, b, ['mid', 'water', 'arch-far', 'roof', 'wall', 'arch', 'glow', 'leaf', 'inkfill', 'farline', 'twig', 'ink', 'blossom', 'accent', 'snow'])
    const hb: Bag = {}
    ancestralHall(hb, mx, y0 - H * 0.01, H * 0.72)
    emit(cv, hb)
    add(out, 'water', `M${f(mx - H * 0.3)} ${f(y0 + H * 0.005)} H${f(mx + H * 0.3)} Q${f(mx + H * 0.28)} ${f(y0 + H * 0.06)} ${f(mx)} ${f(y0 + H * 0.065)} Q${f(mx - H * 0.28)} ${f(y0 + H * 0.06)} ${f(mx - H * 0.3)} ${f(y0 + H * 0.005)} Z`)
    add(out, 'ripple', `M${f(mx - H * 0.12)} ${f(y0 + H * 0.03)} h${f(H * 0.08)} M${f(mx + H * 0.04)} ${f(y0 + H * 0.045)} h${f(H * 0.1)}`)
  })
  // Nieselregen über allem
  let rain = ''
  const n = Math.round((W * H * 0.55) / 1400)
  for (let k = 0; k < n; k++) rain += `M${f(r() * W)} ${f(H * (0.02 + r() * 0.92))} l-2 7`
  mist(c, 0.5, 0.12)
  foreBank(c, 'feld')
  add(out, 'rain', rain)
  // unten: Leute mit Schirmen und Körben, Bauer mit Pflug und Ochse, Drachen
  const Y = H * 0.975
  lowSpots(c, 110 + r() * 60, 175, 36).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [1, 3, 2, 0])
    if (k === 0) {
      // Bauer mit Pflug hinter dem Ochsen
      const o = ox(x + H * 0.04, Y, H * 0.085, 1)
      add(out, 'inkfill', o.far)
      add(out, 'arch', o.near.replace(/^/, ''))
      add(out, 'roof', o.horn + o.tail)
      add(out, 'ink', `M${f(x - H * 0.02)} ${f(Y - H * 0.055)} L${f(x - H * 0.12)} ${f(Y - H * 0.03)} L${f(x - H * 0.1)} ${f(Y)} M${f(x - H * 0.12)} ${f(Y - H * 0.03)} L${f(x - H * 0.14)} ${f(Y - H * 0.06)}`)
      const hand = person(c, x - H * 0.18, H * 0.11, 1, 'schieb')
      add(out, 'glow', `M${f(hand.x - H * 0.06)} ${f(Y - H * 0.105)} L${f(hand.x - H * 0.025)} ${f(Y - H * 0.125)} L${f(hand.x + H * 0.01)} ${f(Y - H * 0.105)} Z`)
    } else if (k === 1) {
      // Familie mit Schirmen und Korb mit Opfergaben
      walker(c, x, H * 0.12, 1, 'schirm')
      const hand = person(c, x + H * 0.08, H * 0.115, 1, 'trag')
      add(out, 'roof', `M${f(hand.x - H * 0.018)} ${f(hand.y)} h${f(H * 0.036)} l${f(-H * 0.005)} ${f(H * 0.022)} h${f(-H * 0.026)} Z`)
      add(out, 'snow', rect(hand.x - H * 0.01, hand.y - H * 0.008, H * 0.02, H * 0.008))
    } else if (k === 2) {
      // Kinder mit Drachen über dem Feld
      const hand = person(c, x, H * 0.08, 1, 'jubel')
      const kt = kite(hand.x + H * 0.14, Y - H * 0.3, H * 0.022)
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} Q${f(hand.x + H * 0.08)} ${f(Y - H * 0.16)} ${f(hand.x + H * 0.14)} ${f(Y - H * 0.3 + H * 0.026)}` + kt.tail)
      add(out, 'accent', kt.body)
      person(c, x + H * 0.06, H * 0.075, 1, 'lauf')
    } else {
      // Lena unter dem Schirm, Oma mit Weidenzweig an der Tür
      walker(c, x, H * 0.115, 1, 'schirm')
      const hand = person(c, x + H * 0.07, H * 0.11, -1, 'trag')
      add(out, 'leaf', `M${f(hand.x)} ${f(hand.y)} q${f(H * 0.01)} ${f(-H * 0.04)} ${f(H * 0.03)} ${f(-H * 0.05)} M${f(hand.x)} ${f(hand.y)} q${f(H * 0.02)} ${f(-H * 0.02)} ${f(H * 0.04)} ${f(-H * 0.02)}`)
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} q${f(H * 0.01)} ${f(-H * 0.04)} ${f(H * 0.03)} ${f(-H * 0.05)} M${f(hand.x)} ${f(hand.y)} q${f(H * 0.02)} ${f(-H * 0.02)} ${f(H * 0.04)} ${f(-H * 0.02)}`)
    }
  })
}


/**
 * Erdaltar (地坛, 方泽坛) von vorn: hinten die Halle mit gelbem Dach (皇祇室), davor der Altar auf zwei Stufen mit weißen
 * Marmorbrüstungen und Mitteltreppe, vorn die niedrige rote Umfassungsmauer mit gelber Kappe und in ihrer Mitte das weiße
 * Marmortor (棂星门) mit drei Durchgängen und Wolkenköpfen auf den Pfosten. Boden bei y, Breite w; zeichnet in Lagen
 */
function earthAltar(c: Ctx, cx: number, y: number, w: number) {
  const { out } = c
  // hinten: Halle mit gelbem Dach über dem oberen Altar
  const hw = w * 0.3
  const hy = y - w * 0.15
  add(out, 'accent', rect(cx - hw * 0.45, hy - w * 0.075, hw * 0.9, w * 0.075))
  let lat = ''
  for (let k = 0; k < 5; k++) lat += rect(cx - hw * 0.4 + k * hw * 0.165, hy - w * 0.065, hw * 0.13, w * 0.05)
  add(out, 'twig', lat)
  const hr = hallRoof(cx, hy - w * 0.075, hw * 1.15, w * 0.065)
  add(out, 'glow', hr.tiles)
  add(out, 'roof', hr.ridge)
  // Altar: zwei Stufen weißer Marmor mit Brüstung
  const tier = (tw: number, ty: number, th: number) => {
    add(out, 'wall', rect(cx - tw / 2, ty - th, tw, th))
    let bal = `M${f(cx - tw / 2)} ${f(ty - th - th * 0.55)} H${f(cx + tw / 2)}`
    for (let x = cx - tw / 2; x <= cx + tw / 2 + 0.1; x += tw / 22) bal += `M${f(x)} ${f(ty - th)} v${f(-th * 0.6)}`
    add(out, 'farline', bal + `M${f(cx - tw / 2)} ${f(ty - th * 0.45)} H${f(cx + tw / 2)}`)
  }
  tier(w * 0.86, y - w * 0.035, w * 0.055)
  tier(w * 0.58, y - w * 0.105, w * 0.045)
  add(out, 'wall', `M${f(cx - w * 0.055)} ${f(y - w * 0.035)} L${f(cx - w * 0.035)} ${f(y - w * 0.15)} H${f(cx + w * 0.035)} L${f(cx + w * 0.055)} ${f(y - w * 0.035)} Z`)
  let st = ''
  for (let k = 1; k < 6; k++) st += `M${f(cx - w * 0.055 + k * w * 0.0035)} ${f(y - w * 0.035 - k * w * 0.019)} H${f(cx + w * 0.055 - k * w * 0.0035)}`
  add(out, 'farline', st)
  // vorn: niedrige rote Mauer mit gelber Kappe, links und rechts vom Tor
  const gw = w * 0.32
  const wallH = w * 0.04
  for (const [x0, x1] of [[cx - w * 0.52, cx - gw / 2], [cx + gw / 2, cx + w * 0.52]]) {
    add(out, 'accent', rect(x0, y - wallH, x1 - x0, wallH))
    add(out, 'glow', `M${f(x0 - w * 0.006)} ${f(y - wallH)} H${f(x1 + w * 0.006)} l${f(-w * 0.008)} ${f(-w * 0.012)} H${f(x0 + w * 0.002)} Z`)
  }
  // Marmortor: sechs Pfosten mit Wolkenköpfen, drei Durchgänge mit Querbalken
  let posts = ''
  let heads = ''
  let beams = ''
  const px = (k: number) => cx - gw / 2 + w * 0.01 + (k * (gw - w * 0.02)) / 5
  for (let k = 0; k < 6; k++) {
    const x = px(k)
    posts += rect(x - w * 0.007, y - w * 0.13, w * 0.014, w * 0.13)
    heads += smooth([[x - w * 0.012, y - w * 0.13], [x - w * 0.011, y - w * 0.145], [x, y - w * 0.153], [x + w * 0.011, y - w * 0.145], [x + w * 0.012, y - w * 0.13]])
  }
  for (const k of [0, 2, 4]) {
    beams += rect(px(k), y - w * 0.112, px(k + 1) - px(k), w * 0.012)
    beams += rect(px(k) + w * 0.006, y - w * 0.098, px(k + 1) - px(k) - w * 0.012, w * 0.006)
  }
  // kurze Mauerstücke zwischen den Durchgängen
  for (const k of [1, 3]) add(out, 'accent', rect(px(k), y - w * 0.06, px(k + 1) - px(k), w * 0.06))
  add(out, 'wall', posts + heads + beams)
}

/** Blühender Blauglockenbaum (泡桐): krummer Stamm, wenige dicke Äste, lila Blütenrispen, noch fast ohne Laub; Boden bei y */
function paulownia(b: Bag, x: number, y: number, h: number, r: () => number) {
  let wood = `M${f(x)} ${f(y)} C${f(x + h * 0.02)} ${f(y - h * 0.3)} ${f(x - h * 0.03)} ${f(y - h * 0.45)} ${f(x)} ${f(y - h * 0.55)}`
  let fl = ''
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI * (0.15 + (k / 5) * 0.7)
    const ex = x + Math.cos(a) * h * (0.32 + r() * 0.1)
    const ey = y - h * 0.55 + Math.sin(a) * h * (0.38 + r() * 0.08)
    wood += `M${f(x)} ${f(y - h * 0.55)} Q${f((x + ex) / 2)} ${f(ey + h * 0.06)} ${f(ex)} ${f(ey)}`
    for (let q = 0; q < 5; q++) {
      const t = 0.45 + q * 0.13
      const px = x + (ex - x) * t + (r() - 0.5) * h * 0.06
      const py = y - h * 0.55 + (ey - (y - h * 0.55)) * t - h * 0.02 + (r() - 0.5) * h * 0.05
      const ph = h * (0.07 + r() * 0.03)
      fl += smooth([[px - ph * 0.32, py], [px - ph * 0.2, py - ph * 0.7], [px, py - ph], [px + ph * 0.2, py - ph * 0.7], [px + ph * 0.32, py], [px, py + ph * 0.2]])
    }
  }
  put(b, 'inkfill', wood.replace(/M/g, 'M'))
  put(b, 'ink', wood)
  put(b, 'blossom', fl)
}

/** Rosskastanie im April: runde Krone aus Laubballen, darauf weiße Blütenkerzen; Boden bei y */
function chestnut(b: Bag, x: number, y: number, h: number, r: () => number) {
  put(b, 'ink', `M${f(x)} ${f(y)} Q${f(x + h * 0.02)} ${f(y - h * 0.3)} ${f(x)} ${f(y - h * 0.45)}`)
  let crown = ''
  let candles = ''
  for (let k = 0; k < 8; k++) {
    const a = Math.PI * (k / 7)
    const cx = x - Math.cos(a) * h * 0.26
    const cy = y - h * 0.6 - Math.sin(a) * h * 0.24
    crown += circle(cx, cy, h * (0.12 + r() * 0.04))
    candles += `M${f(cx - h * 0.015)} ${f(cy - h * 0.02)} L${f(cx)} ${f(cy - h * 0.09)} L${f(cx + h * 0.015)} ${f(cy - h * 0.02)} Z`
  }
  crown += circle(x, y - h * 0.68, h * 0.2)
  put(b, 'leaf', crown)
  put(b, 'snow', candles)
}

/**
 * HSK 6, Im Krankenhaus: April im Park am Erdaltar (地坛). In der Mitte das Marmortor in der roten Mauer, dahinter der
 * Altar auf zwei Stufen und die Halle mit gelbem Dach; uralte Zypressen, blühende Blauglockenbäume, Rosskastanien mit
 * weißen Kerzen, ein langer Wandelgang. Rechts hinter den Bäumen Pauls Klinik mit grünem Ziegeldach. Unten alte Leute
 * beim Taiji und beim Xiangqi, eine Oma mit Rollator, ein Mann im Rollstuhl, vom Enkel geschoben
 */
function ditan(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * (0.15 + r() * 0.1), 0.08)
  const y0 = H * 0.48
  const mx = between(c, W * (0.42 + r() * 0.06))
  const clinicX = Math.max(mx + H * 1.3, W - H * 0.9)
  backRow(c, 0.72, 0, (cv) => {
    const { H, out } = cv
    const y0 = H * 0.48
    // ferne Stadt, der Klinikbau rechts mit grünem Ziegeldach
    const hr = highrises(r, -20, clinicX - H * 0.4, y0 - H * 0.04, H, false)
    add(out, 'far', hr.body)
    {
      const t: Bag = {}
      const cw = H * 0.6
      const ch = H * 0.24
      put(t, 'arch-far', rect(clinicX - cw / 2, y0 - ch, cw, ch) + rect(clinicX - cw * 0.2, y0 - ch - H * 0.08, cw * 0.4, H * 0.08))
      let win = ''
      for (let fy = y0 - ch + H * 0.03; fy < y0 - H * 0.03; fy += H * 0.035) for (let fx = clinicX - cw * 0.45; fx < clinicX + cw * 0.44; fx += H * 0.03) win += rect(fx, fy, H * 0.016, H * 0.02)
      put(t, 'farline', win)
      const r1 = hallRoof(clinicX, y0 - ch, cw * 1.1, H * 0.06)
      const r2 = hallRoof(clinicX, y0 - ch - H * 0.08, cw * 0.5, H * 0.06)
      put(t, 'leaf', r1.tiles + r2.tiles)
      put(t, 'roof', r1.ridge + r2.ridge)
      // rotes Kreuz am Eingang
      put(t, 'accent', rect(clinicX - H * 0.004, y0 - H * 0.09, H * 0.008, H * 0.03) + rect(clinicX - H * 0.015, y0 - H * 0.079, H * 0.03, H * 0.008))
      emit(cv, t, ['arch-far', 'leaf', 'roof', 'farline', 'accent'])
    }
    const g = terrain(cv, y0, H * 0.11, [[mx - H * 0.78, mx + H * 0.78]])
    const b: Bag = {}
    type Item = 'zypressen' | 'paulownie' | 'kastanie' | 'gang' | 'mauer'
    const seq: Item[] = ['zypressen', 'paulownie', 'gang', 'kastanie', 'zypressen', 'mauer', 'paulownie', 'zypressen', 'kastanie']
    let x = -H * 0.05 + r() * H * 0.08
    let i = 0
    while (x < W + H * 0.1) {
      if (x + H * 0.36 > mx - H * 0.8 && x < mx + H * 0.8) {
        x = mx + H * 0.82
        continue
      }
      if (x > clinicX - H * 0.4 && x < clinicX + H * 0.36) {
        // vor der Klinik nur niedrige Büsche und eine Paulownie
        paulownia(b, x + H * 0.1, g(x + H * 0.1), H * 0.3, r)
        x += H * 0.28
        continue
      }
      const it = seq[i++ % seq.length]
      if (it === 'zypressen') {
        for (let k = 0; k < 3; k++) oldCypress(b, x + H * (0.05 + k * 0.09), g(x + H * (0.05 + k * 0.09)), H * (0.26 + r() * 0.08), r)
        x += H * 0.32
      } else if (it === 'paulownie') {
        paulownia(b, x + H * 0.14, g(x + H * 0.14), H * (0.36 + r() * 0.04), r)
        x += H * 0.3
      } else if (it === 'kastanie') {
        chestnut(b, x + H * 0.12, g(x + H * 0.12), H * (0.3 + r() * 0.05), r)
        x += H * 0.28
      } else if (it === 'gang') {
        corridor(b, x + H * 0.02, Math.max(g(x), g(x + H * 0.5)), H * 0.5, H)
        x += H * 0.56
      } else {
        // rote Parkmauer mit gelber Kappe und Mondtor, dahinter eine Zypresse
        const wy = Math.max(g(x), g(x + H * 0.42))
        oldCypress(b, x + H * 0.3, wy - H * 0.04, H * 0.26, r)
        const mh = H * 0.1
        put(b, 'accent', rect(x, wy - mh, H * 0.42, mh + H * 0.01))
        put(b, 'glow', `M${f(x - H * 0.006)} ${f(wy - mh)} H${f(x + H * 0.426)} l${f(-H * 0.01)} ${f(-H * 0.016)} H${f(x + H * 0.004)} Z`)
        put(b, 'snow', `M${f(x + H * 0.15)} ${f(wy)} A${f(H * 0.055)} ${f(H * 0.055)} 0 1 1 ${f(x + H * 0.24)} ${f(wy)} Z`)
        x += H * 0.48
      }
    }
    oldCypress(b, mx - H * 0.8, y0, H * 0.36, r)
    oldCypress(b, mx + H * 0.8, y0, H * 0.34, r)
    emit(cv, b, ['arch-far', 'roof', 'wall', 'arch', 'ground', 'leaf', 'inkfill', 'farline', 'twig', 'ink', 'accent', 'glow', 'blossom', 'snow'])
    earthAltar(cv, mx, y0, H * 1.4)
  })
  mist(c, 0.5, 0.12)
  foreBank(c, 'wiese')
  // unten: Taiji, Xiangqi, Rollator, Rollstuhl, Vogelkäfige
  const Y = H * 0.975
  lowSpots(c, 110 + r() * 60, 175, 36).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 3, 1, 2])
    if (k === 0) {
      for (let q = 0; q < 3; q++) person(c, x + q * H * 0.06, H * (0.11 + (q % 2) * 0.005), 1, 'taiji')
    } else if (k === 1) {
      chessGroup(c, x, H * 0.1)
    } else if (k === 2) {
      // Oma mit Rollator
      const hand = person(c, x, H * 0.11, 1, 'schieb')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} h${f(H * 0.01)} L${f(hand.x + H * 0.03)} ${f(Y - H * 0.01)} M${f(hand.x + H * 0.01)} ${f(hand.y)} L${f(hand.x + H * 0.045)} ${f(Y - H * 0.01)} M${f(hand.x + H * 0.015)} ${f(hand.y + H * 0.025)} h${f(H * 0.025)}`)
      add(out, 'inkfill', circle(hand.x + H * 0.03, Y - H * 0.006, H * 0.006) + circle(hand.x + H * 0.045, Y - H * 0.006, H * 0.006))
      add(out, 'roof', rect(hand.x + H * 0.014, hand.y + H * 0.012, H * 0.026, H * 0.012))
    } else {
      // Opa im Rollstuhl, vom Enkel geschoben
      const wc = wheelchair(x + H * 0.04, Y, H * 0.1, 1)
      add(out, 'ink', wc.frame + wc.wheels)
      const g = figure(x + H * 0.055, Y - H * 0.04, H * 0.1, 1, 'sitz')
      add(out, 'ink', g.body)
      add(out, 'inkfill', g.torso + g.head)
      const hand = person(c, x - H * 0.05, H * 0.115, 1, 'schieb')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(wc.grip.x)} ${f(wc.grip.y)}`)
    }
  })
}

export const DRAW_HSK6_1: Record<Scene, (c: Ctx) => void> = {
  laba,
  buecherturm,
  eisfest,
  yangge,
  laternenraetsel,
  chengyu,
  'gruene-mauer': grueneMauer,
  qianmen,
  qingming,
  ditan,
}

/** Kleines Bild der Rollen 1–10 für „Alle Rollen“; false, wenn `kind` nicht hierher gehört */
export function miniHsk6_1(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  const y = H * 0.84
  switch (kind as Scene) {
    case 'laba': {
      add(out, 'halo', circle(10, 9, 4.6))
      add(out, 'sun', circle(10, 9, 2.4))
      hills2(0.72, 'sanft', 0.5, [50, 70], [-8, 6])
      scaled(k, 60, (c) => {
        const b: Bag = {}
        put(b, 'accent', rect(0, y - 2, k.W, 2))
        woodArch(b, 15, y - 2, 22, true)
        wanfuPavilion(b, 52, y - 2, 40, true)
        oldCypress(b, 80, y - 2, 18, seeded(3))
        emit(c, b)
        congeeCauldron(c, 98, y + 5, 13)
      })
      ground(0.86)
      return true
    }
    case 'buecherturm': {
      hills2(0.72, 'sanft', 0.5, [50, 70], [-8, 6])
      scaled(k, 60, (c) => {
        const b: Bag = {}
        rockery(b, 14, y - 1, 24, seeded(5))
        bookTower(b, 50, y - 2, 42, true)
        pine(b, 76, y - 1, 20, seeded(2), -1, false, true)
        emit(c, b)
      })
      add(out, 'water', `M34 ${f(y)} H68 q2 3 -3 4 H37 q-5 -1 -3 -4 Z`)
      ground(0.9)
      return true
    }
    case 'eisfest': {
      add(out, 'moon', circle(10, 9, 3.2))
      add(out, 'star', circle(24, 5, 0.6) + circle(40, 12, 0.5) + circle(70, 4, 0.6) + circle(110, 14, 0.5))
      hills2(0.74, 'sanft', 0.56, [50, 70], [-8, 6])
      scaled(k, 60, (c) => {
        const b: Bag = {}
        rimeBirch(b, 8, y, 22, seeded(4))
        rimeBirch(b, 14, y, 18, seeded(6))
        iceBuild(b, 'mauer', 52, y, 60)
        iceBuild(b, 'tor', 42, y, 34)
        iceBuild(b, 'pagode', 70, y, 11)
        emit(c, b, ['halo', 'water', 'wall', 'inkfill', 'glow', 'farline', 'twig', 'snow'])
      })
      ground(0.86)
      return true
    }
    case 'yangge': {
      hills2(0.74, 'sanft', 0.56, [50, 70], [-8, 6])
      scaled(k, 60, (c) => {
        const b: Bag = {}
        neHouse(b, 4, y, 30, 9, 1, seeded(2))
        strawStack(b, 44, y, 9)
        emit(c, b)
        const kinds = [0, 1, 0]
        for (let q = 0; q < 3; q++) stiltDancer(c, 56 + q * 9, y + 1, 22, 1, q * 0.3, kinds[q])
      })
      ground(0.88)
      return true
    }
    case 'laternenraetsel': {
      add(out, 'halo', circle(12, 9, 6))
      add(out, 'snow', circle(12, 9, 3.6))
      hills2(0.74, 'sanft', 0.56, [50, 70], [-8, 6])
      scaled(k, 60, (c) => {
        const b: Bag = {}
        laneHouse6(b, 0, y, 22, 60, 0)
        courtCafe(b, 52, y, 50)
        emit(c, b, ['arch-far', 'wall', 'roof', 'arch', 'leaf', 'inkfill', 'glow', 'farline', 'twig', 'ink', 'accent'])
        riddleLine(c, 6, y - 10, 30, y - 12, 5)
      })
      ground(0.86)
      return true
    }
    case 'chengyu': {
      hills2(0.7, 'steil', 0.3, [30, 46], [-6, 10])
      add(out, 'water', `M0 ${f(y - 4)} H${k.W} V${H} H0 Z`)
      scaled(k, 60, (c) => {
        const b: Bag = {}
        pine(b, 12, y - 3, 26, seeded(7), 1)
        emit(c, b)
      })
      add(out, 'roof', `M30 ${f(y - 3)} Q36 ${f(y + 1)} 44 ${f(y + 1)} Q52 ${f(y + 1)} 58 ${f(y - 4)} L56 ${f(y - 2)} H32 Z`)
      const p = figure(48, y - 2, 9, -1, 'schau')
      add(out, 'ink', p.body)
      add(out, 'inkfill', p.torso + p.head)
      add(out, 'ground', `M62 ${f(y - 3)} H${k.W} V${H} H62 Z`)
      const o = ox(70, y - 3, 9, 1)
      add(out, 'inkfill', o.far)
      add(out, 'arch', o.near)
      add(out, 'roof', o.horn + o.tail)
      return true
    }
    case 'gruene-mauer': {
      add(out, 'halo', `M0 0 H50 Q56 14 46 30 H0 Z`)
      add(out, 'halo', circle(12, 10, 4))
      hills2(0.72, 'sanft', 0.56, [50, 70], [-8, 6])
      add(out, 'glow', `M0 ${f(y)} Q14 ${f(y - 9)} 30 ${f(y - 7)} T48 ${f(y)} Z`)
      let grid = ''
      for (let q = 0; q < 6; q++) grid += `M${f(8 + q * 6)} ${f(y - 2)} l1 -3 h4 l-1 3 Z`
      add(out, 'ink', grid)
      for (let q = 0; q < 5; q++) {
        const p = poplar(38 + q * 5, y, 12 + q * 1.6, seeded(q + 2))
        add(out, 'ink', p.trunk)
        add(out, 'arch', p.crown)
      }
      add(out, 'roof', `M64 ${f(y)} L63 ${f(y - 8)} Q65 ${f(y - 13)} 70 ${f(y - 13)} Q75 ${f(y - 12)} 75 ${f(y - 6)} L76 ${f(y)} Z`)
      add(out, 'accent', rect(68, y - 10, 1, 6) + rect(71, y - 10, 1, 6))
      add(out, 'ink', `M80 ${f(y)} V${f(y - 14)} M80 ${f(y - 8)} l-3 -3 M80 ${f(y - 10)} l3 -3`)
      add(out, 'accent', rect(79.4, y - 7, 1.4, 1))
      ground(0.86)
      return true
    }
    case 'qianmen': {
      hills2(0.72, 'sanft', 0.56, [50, 70], [-8, 6])
      scaled(k, 60, (c) => {
        const b: Bag = {}
        oldShop(b, 0, y, 18, 13, 1)
        fiveArch(b, 46, y, 40)
        oldShop(b, 70, y, 16, 12, 2)
        emit(c, b)
        oldTram(c, 9, y + 1, 16, y - 11)
      })
      ground(0.86)
      return true
    }
    case 'qingming': {
      hills2(0.7, 'steil', 0.36, [34, 50], [-6, 8])
      scaled(k, 60, (c) => {
        const b: Bag = {}
        terraceSlope(b, 14, y, 30, 12, seeded(3))
        const p = peachTree(32, y, 16, seeded(4))
        put(b, 'ink', p.branches)
        put(b, 'blossom', p.blossoms)
        emit(c, b, ['mid', 'glow', 'leaf', 'farline', 'ink', 'blossom'])
        const hb: Bag = {}
        ancestralHall(hb, 58, y, 38)
        emit(c, hb)
      })
      ground(0.86)
      return true
    }
    case 'ditan': {
      hills2(0.5, 'sanft', 0.3, [40, 70], [-6, 6])
      scaled(k, 64, (c) => {
        const b: Bag = {}
        chestnut(b, 6, y, 24, seeded(5))
        paulownia(b, 67, y, 16, seeded(6))
        emit(c, b, ['leaf', 'inkfill', 'ink', 'blossom', 'snow'])
        earthAltar(c, 36, y, 48)
      })
      ground(0.86)
      return true
    }
    default:
      if (!(SCENES_HSK6_1 as readonly string[]).includes(kind)) return false
      hills2(0.7, 'sanft', 0.36, [44, 66], [-8, 6])
      add(k.out, 'arch', `M20 ${k.H * 0.86} h30 v-8 h-30 Z`)
      ground(0.86)
      return true
  }
}
