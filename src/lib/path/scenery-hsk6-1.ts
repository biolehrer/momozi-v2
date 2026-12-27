// Landschaften der HSK-6-Rollen 1–10 (Lenas fünftes Jahr), gezeichnet mit dem Werkzeugkasten aus ink.ts; Liste,
// Zusammenführung und Regeln in scenery-hsk6.ts.

import {
  add,
  archBridge,
  archRail,
  crescent,
  flakes,
  type InkClass,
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
  hills,
  lowOrder,
  lowSpots,
  mist,
  mountains,
  person,
  rect,
  roof,
  sky,
  smooth,
  type Q,
} from './ink'
import { bambooGrove, type Bag, emit, pine, put, taihu } from './scenery-hsk1'
import { bikeRider, farPine, snowRoof } from './scenery-hsk2'
import type { MiniKit } from './scenery-hsk4'
import { scaled } from './scenery-hsk5-1'

export const SCENES_HSK6_1 = ['laba', 'buecherturm', 'eisfest', 'yangge', 'laternenraetsel', 'chengyu', 'gruene-mauer', 'qianmen', 'qingming', 'ditan'] as const
type Scene = (typeof SCENES_HSK6_1)[number]

/** Vorzeichnung: nur Himmel, Berge, Nebel, Hügel und Boden */
function sketch(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.2 + r() * 100)
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.2, vary: 0.08, wide: [1, 1.6], gap: [-0.2, 0.4], shoulders: 2 })
  mist(c, 0.42, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
}


/* ------------------------------------------------------------- eigene Helfer ------------------------------------------------------------- */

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
      templeHall(b, x + H * 0.16, y0, H * 0.3, H * 0.2, { tiles: 'glow', snow: true, bays: 3 })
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
      templeHall(b, x + w / 2 + H * 0.02, y0, w, H * (big ? 0.28 : 0.22), { tiles: 'glow', snow: true, double: big, bays: big ? 7 : 5, lit: big })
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
  emit(c, b)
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
    emit(c, t)
    add(out, 'glow', lit)
    for (let k = -2; k <= 2; k++) {
      const l = hangLantern(hotelX + k * hw * 0.26, y0 - H * 0.07, H * 0.022)
      add(out, 'accent', l.red)
      add(out, 'glow', l.gold)
    }
  }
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
  const tw = H * 0.64
  const nightX = Math.max(mx + H * 1.3, W - H * 0.8 - r() * H * 0.3)
  // ferne verschneite Kiefern auf dem Hügel hinter dem Park
  const fb: Bag = {}
  for (let x = -10 + r() * 20; x < nightX - H * 0.4; x += H * (0.07 + r() * 0.09)) farPine(fb, x, y0 - H * 0.04, H * (0.12 + r() * 0.08), r, true)
  emit(c, fb)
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
  emit(c, b)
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
    emit(c, p)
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
    emit(c, t)
    const [ox, oy] = one.slice(1).split(' ').map(Number)
    add(out, 'halo', circle(ox + H * 0.012, oy + H * 0.013, H * 0.05))
    add(out, 'glow', one)
  }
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

export const DRAW_HSK6_1: Record<Scene, (c: Ctx) => void> = {
  laba,
  buecherturm,
  eisfest: sketch,
  yangge: sketch,
  laternenraetsel: sketch,
  chengyu: sketch,
  'gruene-mauer': sketch,
  qianmen: sketch,
  qingming: sketch,
  ditan: sketch,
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
    default:
      if (!(SCENES_HSK6_1 as readonly string[]).includes(kind)) return false
      hills2(0.7, 'sanft', 0.36, [44, 66], [-8, 6])
      add(k.out, 'arch', `M20 ${k.H * 0.86} h30 v-8 h-30 Z`)
      ground(0.86)
      return true
  }
}
