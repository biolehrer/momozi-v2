// Landschaften der HSK-5-Rollen 9–16 (Lenas viertes Jahr, April bis Juni), gezeichnet mit dem Werkzeugkasten aus ink.ts
// und den Häuserreihen aus scenery-hsk4.ts; Liste, Zusammenführung und Regeln in scenery-hsk5.ts. Aufbau wie dort: oben
// Himmel und Hauptmotiv auf einer gemeinsamen Grundlinie, in der Mitte Nebel und Hügel für die Stationen, unten ein
// schmaler Streifen mit Menschen zwischen den Stationen.

import {
  add,
  bamboo,
  between,
  bicycle,
  circle,
  crestAt,
  type Ctx,
  f,
  figure,
  flagpole,
  ginkgo,
  hills,
  lowOrder,
  lowSpots,
  mist,
  mountains,
  pavilion,
  person,
  pine,
  poplar,
  rect,
  roof,
  scholarTree,
  sky,
  stall,
  summerWillow,
  wheelchair,
  youngTree,
} from './ink'
import { drawTown, type FacadeStyle, house, type MiniKit, newTown, type TopKind, type Town } from './scenery-hsk4'

export const SCENES_HSK5_2 = ['morgengymnastik', 'birnbluete', 'heilkunde', 'yamen', 'olympiapark', 'akademie', 'drachenboot', 'flohmarkt'] as const
type Scene = (typeof SCENES_HSK5_2)[number]

/* ---------------------------------------------------------------- Helfer ---------------------------------------------------------------- */

/** Sammeltopf für Bäume einer Reihe, gezeichnet mit `drawTrees` */
type Trees = { trunk: string; crown: string; pads: string; under: string; white: string; pink: string }
const newTrees = (): Trees => ({ trunk: '', crown: '', pads: '', under: '', white: '', pink: '' })

function drawTrees(c: Ctx, t: Trees) {
  add(c.out, 'ink', t.trunk)
  add(c.out, 'arch', t.under)
  add(c.out, 'leaf', t.crown)
  add(c.out, 'inkfill', t.pads)
  add(c.out, 'snow', t.white)
  add(c.out, 'blossom', t.pink)
}

type TreeKind = 'pappel' | 'weide' | 'kiefer' | 'schnur' | 'ginkgo' | 'jung' | 'kampfer' | 'birne' | 'bambus'

/** Kampferbaum (樟树): kurzer kräftiger Stamm, breite, dichte, runde Krone aus vielen Ballen */
function camphor(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
  const trunk = `M${f(x)} ${f(y)} L${f(x + h * 0.02)} ${f(y - h * 0.45)} M${f(x + h * 0.01)} ${f(y - h * 0.3)} l${f(-h * 0.16)} ${f(-h * 0.18)} M${f(x + h * 0.015)} ${f(y - h * 0.36)} l${f(h * 0.18)} ${f(-h * 0.16)}`
  let crown = ''
  const n = 9 + Math.floor(r() * 4)
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (1.05 + (k / (n - 1)) * 0.9)
    const rr = h * (0.13 + r() * 0.06)
    crown += circle(x + Math.cos(a) * h * 0.3, y - h * 0.6 + Math.sin(a) * h * 0.28, rr)
  }
  crown += circle(x, y - h * 0.68, h * 0.24) + circle(x - h * 0.2, y - h * 0.52, h * 0.16) + circle(x + h * 0.22, y - h * 0.54, h * 0.15)
  return { trunk, crown }
}

/**
 * Birnbaum in voller Blüte (梨花): kurzer, krummer Stamm, ausladende Äste, darauf weiße Blütenballen über einer zarten
 * grauen Krone, damit das Weiß auf dem Papier steht; ein paar junge Blätter
 */
function pearTree(t: Trees, x: number, y: number, h: number, r: () => number) {
  const lean = r() < 0.5 ? -1 : 1
  t.trunk += `M${f(x)} ${f(y)} Q${f(x + lean * h * 0.06)} ${f(y - h * 0.25)} ${f(x + lean * h * 0.02)} ${f(y - h * 0.42)}`
  const tips: [number, number][] = []
  for (let k = 0; k < 4; k++) {
    const a = Math.PI * (1.15 + k * 0.23 + r() * 0.08)
    const len = h * (0.35 + r() * 0.12)
    const tx = x + lean * h * 0.02 + Math.cos(a) * len
    const ty = y - h * 0.42 + Math.sin(a) * len * 0.7
    t.trunk += ` M${f(x + lean * h * 0.02)} ${f(y - h * 0.42)} Q${f((x + tx) / 2)} ${f(ty + h * 0.05)} ${f(tx)} ${f(ty)}`
    tips.push([tx, ty])
  }
  t.under += `M${f(x - h * 0.48)} ${f(y - h * 0.5)} Q${f(x - h * 0.4)} ${f(y - h * 1.02)} ${f(x)} ${f(y - h * 0.98)} Q${f(x + h * 0.44)} ${f(y - h * 1.0)} ${f(x + h * 0.48)} ${f(y - h * 0.52)} Q${f(x)} ${f(y - h * 0.4)} ${f(x - h * 0.48)} ${f(y - h * 0.5)} Z`
  for (const [tx, ty] of tips)
    for (let k = 0; k < 6; k++) t.white += circle(tx + (r() - 0.5) * h * 0.26, ty + (r() - 0.6) * h * 0.2, h * (0.035 + r() * 0.03))
  for (let k = 0; k < 6; k++) t.crown += circle(x + (r() - 0.5) * h * 0.8, y - h * (0.55 + r() * 0.35), h * 0.018)
}

function plant(t: Trees, kind: TreeKind, x: number, y: number, h: number, r: () => number) {
  if (kind === 'pappel') {
    const p = poplar(x, y, h, r)
    t.trunk += p.trunk
    t.crown += p.crown
  } else if (kind === 'weide') {
    const w = summerWillow(x, y, h, r)
    t.trunk += w.trunk
    t.crown += w.crown
  } else if (kind === 'kiefer') {
    const p = pine(x, y, h, r, r() < 0.5 ? 1 : -1)
    t.trunk += p.trunk
    t.pads += p.pads
  } else if (kind === 'schnur') {
    const s = scholarTree(x, y, h, r)
    t.trunk += s.trunk
    t.crown += s.crown
  } else if (kind === 'ginkgo') {
    const g = ginkgo(x, y, h, r)
    t.trunk += g.trunk
    t.crown += g.crown
  } else if (kind === 'jung') {
    const g = youngTree(x, y, h, r)
    t.trunk += g.trunk + g.stakes
    t.crown += g.crown
  } else if (kind === 'kampfer') {
    const g = camphor(x, y, h, r)
    t.trunk += g.trunk
    t.crown += g.crown
  } else if (kind === 'bambus') {
    const b = bamboo(x, y, h, r)
    t.trunk += b.stems
    t.pads += b.leaves
  } else pearTree(t, x, y, h, r)
}

/** Ränder der Rolle: links und rechts je ein Baum, verschieden hoch */
function edges(c: Ctx, kind: TreeKind) {
  const t = newTrees()
  plant(t, kind, 12, c.H * 0.975, c.H * 0.5, c.r)
  plant(t, kind, c.W - 20, c.H * 0.975, c.H * 0.44, c.r)
  drawTrees(c, t)
}

/** gemeinsamer Unterbau: Nebel über der Grundlinie, Hügel für die Stationen, Boden */
function base(c: Ctx, mistY = 0.47) {
  mist(c, mistY, 0.15)
  add(c.out, 'mid', hills(c.r, c.W, c.H * 0.76, c.H * 0.012, 240, c.H))
  add(c.out, 'ground', hills(c.r, c.W, c.H * 0.94, c.H * 0.006, 240, c.H))
}

/** blasse Reihe ferner Wohnblöcke hinter der Hauptreihe */
function farBlocks(c: Ctx, y: number, lo: number, hi: number) {
  const { W, H, r } = c
  let d = ''
  for (let x = -20 + r() * 30; x < W + 20; x += H * (0.02 + r() * 0.06)) {
    const w = H * (0.04 + r() * 0.06)
    const h = H * (lo + r() * (hi - lo))
    d += rect(x, y - h, w, h)
    x += w
  }
  add(c.out, 'far', d)
}

/** liegt x in einer der Sperrzonen [Mitte, halbe Breite]? */
const inZone = (x: number, zones: [number, number][]) => zones.some(([m, w]) => Math.abs(x - m) < w)

/** Fahrerin auf dem E-Roller mit Helm, auf Wunsch ein Kind hinten drauf */
function ebike(c: Ctx, x: number, s: number, dir: number, kid = false, helmet: 'glow' | 'accent' = 'glow') {
  const y = c.H * 0.975
  const d = dir
  const wheel = (wx: number) => `M${f(wx - s * 0.1)} ${f(y - s * 0.1)} a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(s * 0.2)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(-s * 0.2)} 0`
  add(c.out, 'ink', wheel(x - d * s * 0.32) + wheel(x + d * s * 0.32))
  add(c.out, 'roof', `M${f(x - d * s * 0.36)} ${f(y - s * 0.16)} L${f(x - d * s * 0.2)} ${f(y - s * 0.32)} H${f(x + d * s * 0.12)} L${f(x + d * s * 0.32)} ${f(y - s * 0.12)} L${f(x + d * s * 0.22)} ${f(y - s * 0.62)} L${f(x + d * s * 0.16)} ${f(y - s * 0.62)} L${f(x + d * s * 0.2)} ${f(y - s * 0.2)} H${f(x - d * s * 0.3)} Z`)
  const hip = { x: x - d * s * 0.08, y: y - s * 0.36 }
  add(c.out, 'ink', `M${f(hip.x)} ${f(hip.y)} L${f(x + d * s * 0.02)} ${f(y - s * 0.78)} L${f(x + d * s * 0.18)} ${f(y - s * 0.62)} M${f(hip.x)} ${f(hip.y)} L${f(x + d * s * 0.08)} ${f(y - s * 0.32)} V${f(y - s * 0.18)}`)
  add(c.out, 'inkfill', circle(x + d * s * 0.04, y - s * 0.88, s * 0.09))
  add(c.out, helmet, `M${f(x + d * s * 0.04 - s * 0.11)} ${f(y - s * 0.88)} a${f(s * 0.11)} ${f(s * 0.1)} 0 0 1 ${f(s * 0.22)} 0 Z`)
  if (kid) {
    const kx = x - d * s * 0.28
    add(c.out, 'ink', `M${f(kx)} ${f(y - s * 0.34)} L${f(kx + d * s * 0.02)} ${f(y - s * 0.6)} M${f(kx)} ${f(y - s * 0.34)} l${f(d * s * 0.08)} ${f(s * 0.12)}`)
    add(c.out, 'inkfill', circle(kx + d * s * 0.02, y - s * 0.67, s * 0.065))
    add(c.out, 'accent', rect(kx - d * s * 0.1 - (d < 0 ? 0 : s * 0.06), y - s * 0.6, s * 0.08, s * 0.14))
  }
}

/** Regenschirm über einer Hand */
function umbrella(hx: number, hy: number, s: number): { canopy: string; stick: string } {
  const top = hy - s * 0.5
  const canopy = `M${f(hx - s * 0.36)} ${f(top + s * 0.1)} Q${f(hx)} ${f(top - s * 0.3)} ${f(hx + s * 0.36)} ${f(top + s * 0.1)} Q${f(hx + s * 0.18)} ${f(top + s * 0.02)} ${f(hx)} ${f(top + s * 0.1)} Q${f(hx - s * 0.18)} ${f(top + s * 0.02)} ${f(hx - s * 0.36)} ${f(top + s * 0.1)} Z`
  return { canopy, stick: `M${f(hx)} ${f(hy)} V${f(top - s * 0.08)}` }
}

/** Auto von der Seite: Körper, Fenster */
function car(x: number, y: number, s: number): { body: string; win: string } {
  const body = `M${f(x)} ${f(y - s * 0.1)} V${f(y - s * 0.28)} L${f(x + s * 0.2)} ${f(y - s * 0.3)} L${f(x + s * 0.32)} ${f(y - s * 0.48)} H${f(x + s * 0.7)} L${f(x + s * 0.82)} ${f(y - s * 0.3)} L${f(x + s)} ${f(y - s * 0.26)} V${f(y - s * 0.1)} Z` + circle(x + s * 0.22, y - s * 0.08, s * 0.09) + circle(x + s * 0.8, y - s * 0.08, s * 0.09)
  const win = `M${f(x + s * 0.36)} ${f(y - s * 0.44)} H${f(x + s * 0.66)} L${f(x + s * 0.74)} ${f(y - s * 0.31)} H${f(x + s * 0.3)} Z`
  return { body, win }
}

/** Kastenwagen (Krankenwagen, Polizeiauto): hohe Kabine, Streifen, Blaulicht; Boden bei y, Länge s */
function van(x: number, y: number, s: number, high: boolean): { body: string; win: string; stripe: string; light: string; wheels: string } {
  const h = s * (high ? 0.5 : 0.34)
  const body = high
    ? `M${f(x)} ${f(y - s * 0.08)} V${f(y - h)} H${f(x + s * 0.74)} L${f(x + s * 0.92)} ${f(y - h * 0.55)} L${f(x + s)} ${f(y - h * 0.5)} V${f(y - s * 0.08)} Z`
    : `M${f(x)} ${f(y - s * 0.08)} V${f(y - h * 0.7)} L${f(x + s * 0.24)} ${f(y - h * 0.74)} L${f(x + s * 0.34)} ${f(y - h)} H${f(x + s * 0.7)} L${f(x + s * 0.82)} ${f(y - h * 0.72)} L${f(x + s)} ${f(y - h * 0.66)} V${f(y - s * 0.08)} Z`
  const win = high ? rect(x + s * 0.78, y - h * 0.9, s * 0.1, h * 0.3) : `M${f(x + s * 0.37)} ${f(y - h * 0.92)} H${f(x + s * 0.66)} L${f(x + s * 0.74)} ${f(y - h * 0.74)} H${f(x + s * 0.3)} Z`
  const stripe = rect(x, y - h * (high ? 0.42 : 0.46), s * (high ? 0.98 : 1), h * 0.1)
  const light = rect(x + s * (high ? 0.62 : 0.48), y - h - s * 0.035, s * 0.08, s * 0.035)
  const wheels = circle(x + s * 0.2, y - s * 0.07, s * 0.075) + circle(x + s * 0.8, y - s * 0.07, s * 0.075)
  return { body, win, stripe, light, wheels }
}

/** Lange Halle mit geschwungenem grauem Dach (Hofhäuser, Akademie, Amt): Wand, Säulen, Gitterfenster; Boden bei y */
function hall(x: number, y: number, w: number, h: number, H: number, r: () => number): { body: string; cols: string; win: string; roofs: string } {
  const body = rect(x, y - h, w, h)
  const roofs = roof(x + w / 2, y - h + H * 0.005, w * 1.16, H * (0.034 + r() * 0.012))
  let cols = ''
  let win = ''
  const n = Math.max(3, Math.round(w / (H * 0.045)))
  for (let q = 1; q < n; q++) cols += rect(x + (q * w) / n - 0.9, y - h * 0.86, 1.8, h * 0.86)
  for (let q = 0; q < n; q++) if (q !== Math.floor(n / 2)) win += rect(x + (q * w) / n + w / n * 0.25, y - h * 0.72, (w / n) * 0.5, h * 0.36)
  return { body, cols, win, roofs }
}

/* ---------------------------------------------------------------- Rollen ---------------------------------------------------------------- */

/**
 * HSK 5, Rolle 9, Lenas frecher Schüler: Aprilmorgen an der Mittelschule, auf dem Sportplatz vor den Lehrgebäuden steht
 * die Schule in langen Reihen zur Morgengymnastik, alle Arme oben, einer tanzt aus der Reihe; vorn auf dem Podest die
 * Lehrerin, daneben der Fahnenmast. Unten Eltern auf E-Rollern am Tor, Kinder mit Ranzen
 */
function morgengymnastik(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.08 + r() * 60, 0.09)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const yb = y0 - H * 0.085
  farBlocks(c, yb, 0.08, 0.15)
  // Sportplätze vor den Gebäuden: einer links, einer rechts, die Mitte für Lehrgebäude
  const fields: [number, number][] = [
    [between(c, W * 0.26), H * (0.55 + r() * 0.1)],
    [between(c, W * 0.74), H * (0.5 + r() * 0.1)],
  ]
  // Lehrgebäude in Gruppen mit Lücken: lange Riegel mit Fensterbändern, ein Haupthaus mit Turm und rotem Schild
  const t = newTown()
  const trees = newTrees()
  const styles: FacadeStyle[] = ['band', 'raster', 'balkon', 'hoch', 'paar']
  const tops: TopKind[] = ['flach', 'schild', 'staffel', 'haus', 'flach']
  let si = Math.floor(r() * styles.length)
  let ti = Math.floor(r() * tops.length)
  let gi = 0
  for (let x = -H * 0.06 + r() * 30; x < W + 20; gi++) {
    const n = 2 + Math.floor(r() * 2)
    for (let k = 0; k < n && x < W + 20; k++) {
      const w = H * (0.15 + r() * 0.16)
      const h = H * (0.1 + r() * 0.07)
      if (gi % 3 === 1 && k === 1) {
        // Haupthaus: höher, Mitte mit Treppenturm, oben das Schild mit dem Schulnamen
        house(t, x, yb, w * 1.2, H * 0.17, H, r, 'raster', 'flach', false, 0.04)
        house(t, x + w * 0.45, yb - H * 0.17, w * 0.3, H * 0.04, H, r, 'treppe', 'schild', false, 0)
        x += w * 1.2 + H * 0.006
        continue
      }
      house(t, x, yb, w, h, H, r, styles[si++ % styles.length], tops[ti++ % tops.length], false, 0.04)
      x += w + H * 0.006
    }
    const gap = H * (0.08 + r() * 0.12)
    const kinds: TreeKind[] = ['pappel', 'jung', 'schnur']
    const kind = kinds[gi % kinds.length]
    for (let q = 0; q < (kind === 'jung' ? 2 : 1); q++) plant(trees, kind, x + gap * (0.35 + q * 0.3), yb + H * 0.002, H * (kind === 'pappel' ? 0.17 : 0.11) * (0.85 + r() * 0.3), r)
    x += gap
  }
  drawTown(c, t)
  drawTrees(c, trees)
  // vorn die Schulmauer mit Gitter, wo kein Platz ist
  let wall = ''
  let rail = ''
  let cap = ''
  const strip = y0 - yb
  for (let x = -10; x < W + 10; x += H * 0.2) {
    if (inZone(x + H * 0.1, fields.map(([m, w]) => [m, w + H * 0.1]))) continue
    wall += rect(x, y0 - strip * 0.45, H * 0.2, strip * 0.45)
    cap += rect(x - 1, y0 - strip * 0.45 - 1.4, H * 0.2 + 2, 1.4)
    for (let q = 0; q < H * 0.2; q += H * 0.014) rail += `M${f(x + q)} ${f(y0 - strip * 0.45)} v${f(-strip * 0.55)}`
  }
  add(out, 'wall', wall)
  add(out, 'roof', cap)
  add(out, 'farline', rail)
  // die Plätze: Rasen, rote Laufbahn, Reihen von Schülern bei der Gymnastik
  let field = ''
  let track = ''
  let lanes = ''
  let body = ''
  let heads = ''
  fields.forEach(([m, hw], fi) => {
    field += rect(m - hw, y0 - strip, hw * 2, strip)
    track += rect(m - hw, y0 - H * 0.01, hw * 2, H * 0.01) + rect(m - hw, y0 - strip, hw * 2, H * 0.004)
    lanes += `M${f(m - hw)} ${f(y0 - H * 0.005)} H${f(m + hw)}`
    const odd = fi === 0 ? Math.floor(r() * 3) : -1
    for (let row = 2; row >= 0; row--) {
      const s = H * (0.075 - row * 0.01)
      const yy = y0 - H * 0.02 - row * H * 0.022
      const step = H * (0.06 - row * 0.007)
      let n = 0
      for (let x = m - hw + H * 0.05 + row * step * 0.5; x < m + hw - H * 0.03; x += step, n++) {
        if (fi === 0 && x < m - hw + H * 0.2) continue
        const cheeky = row === 0 && n === 4 + odd
        const p = cheeky ? figure(x, yy, s, -1, 'lauf') : gymnast(x, yy, s)
        body += p.body
        heads += p.head
      }
    }
    if (fi === 0) {
      // Fahnenmast und Podest mit der Lehrerin am Mikrofon
      const fp = flagpole(m - hw + H * 0.03, y0 - H * 0.03, H * 0.32, 1)
      add(out, 'ink', fp.pole)
      add(out, 'accent', fp.flag)
      add(out, 'wall', rect(m - hw + H * 0.08, y0 - H * 0.045, H * 0.1, H * 0.035))
      const p = figure(m - hw + H * 0.13, y0 - H * 0.045, H * 0.07, 1, 'jubel')
      body += p.body
      heads += p.head
      // Lautsprecher am Mast
      add(out, 'roof', `M${f(m - hw + H * 0.03)} ${f(y0 - H * 0.16)} l${f(H * 0.02)} ${f(-H * 0.008)} v${f(H * 0.022)} Z`)
    }
  })
  add(out, 'ground', field)
  add(out, 'accent', track)
  add(out, 'snow', lanes)
  add(out, 'ink', body)
  add(out, 'inkfill', heads)
  base(c)
  lowSpots(c, 140 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [0, 2, 3])
    const y = H * 0.975
    if (k === 0) {
      ebike(c, x - H * 0.06, H * 0.13, 1, true)
      if (r() < 0.6) ebike(c, x + H * 0.12, H * 0.12, -1, false, 'accent')
    } else if (k === 1) {
      // Lena stellt den frechen Schüler zur Rede, er grinst und hält einen Papierflieger
      const hand = person(c, x - H * 0.04, H * 0.13, 1, 'schau')
      add(out, 'wall', rect(hand.x - H * 0.03, hand.y + H * 0.03, H * 0.024, H * 0.03))
      const kid = person(c, x + H * 0.05, H * 0.09, -1, 'jubel')
      add(out, 'wall', `M${f(kid.x)} ${f(kid.y)} l${f(H * 0.04)} ${f(H * 0.01)} l${f(-H * 0.03)} ${f(H * 0.008)} Z`)
    } else if (k === 2) {
      // zwei Kinder mit Ranzen auf dem Schulweg
      for (const [dx, s] of [[-H * 0.03, 0.09], [H * 0.04, 0.085]] as const) {
        person(c, x + dx, H * s, 1, 'geh')
        add(out, 'accent', rect(x + dx - H * 0.03, y - H * s * 0.86, H * 0.024, H * s * 0.3))
      }
    } else if (k === 3) {
      // zu spät: ein Kind rennt, der Ranzen hüpft
      person(c, x, H * 0.1, 1, 'lauf')
      add(out, 'roof', rect(x - H * 0.035, y - H * 0.088, H * 0.026, H * 0.032))
    } else {
      // Basketballkorb am Rand des Hofs
      add(out, 'ink', `M${f(x + H * 0.08)} ${f(y)} V${f(y - H * 0.26)} h${f(-H * 0.04)}`)
      add(out, 'wall', rect(x + H * 0.02, y - H * 0.3, H * 0.04, H * 0.06))
      add(out, 'ink', `M${f(x + H * 0.005)} ${f(y - H * 0.255)} h${f(H * 0.035)} l${f(-H * 0.004)} ${f(H * 0.02)} h${f(-H * 0.027)} Z`)
      const hand = person(c, x - H * 0.04, H * 0.1, 1, 'jubel')
      add(out, 'glow', circle(hand.x + H * 0.02, hand.y - H * 0.03, H * 0.014))
    }
  })
  edges(c, 'pappel')
}

/** Schüler bei der Morgengymnastik, beide Arme seitlich hoch, Kopf etwas größer als bei `figure`, damit er klein noch steht */
function gymnast(x: number, y: number, s: number): { body: string; head: string } {
  const hip = y - s * 0.48
  const neck = y - s * 0.86
  const body =
    `M${f(x)} ${f(hip)} L${f(x)} ${f(neck)} M${f(x)} ${f(hip)} L${f(x - s * 0.1)} ${f(y)} M${f(x)} ${f(hip)} L${f(x + s * 0.1)} ${f(y)}` +
    ` M${f(x - s * 0.24)} ${f(neck - s * 0.2)} L${f(x)} ${f(neck + s * 0.06)} L${f(x + s * 0.24)} ${f(neck - s * 0.2)}`
  return { body, head: circle(x, neck - s * 0.1, s * 0.12) }
}

/** Folientunnel (大棚): langer flacher Bogen aus Folie über Spriegeln; Boden bei y */
function tunnel(x: number, y: number, w: number, h: number): { skin: string; ribs: string } {
  const skin = `M${f(x)} ${f(y)} C${f(x)} ${f(y - h * 1.3)} ${f(x + w)} ${f(y - h * 1.3)} ${f(x + w)} ${f(y)} Z`
  let ribs = ''
  for (let q = 1; q < 6; q++) {
    const rx = x + (q * w) / 6
    const t = (rx - x) / w
    const top = y - h * 1.3 * 3 * t * (1 - t) * 1.0
    ribs += `M${f(rx)} ${f(y)} V${f(top + 0.6)}`
  }
  return { skin, ribs }
}

/** Bauernhaus im Norden: helle Lehmmauer, flaches graues Ziegeldach, Gitterfenster, rote Spruchbänder am Tor */
function northHouse(t: Town, x: number, y: number, w: number, h: number, H: number, r: () => number, kind: number) {
  if (kind === 0) {
    // Satteldach mit Firstenden, zwei Gitterfenster, Tür mit roten Spruchbändern
    t.body += rect(x, y - h, w, h)
    t.roof += `M${f(x - H * 0.008)} ${f(y - h)} L${f(x + w * 0.1)} ${f(y - h - H * 0.026)} H${f(x + w * 0.9)} L${f(x + w + H * 0.008)} ${f(y - h)} Z`
    t.trim += rect(x + w * 0.06, y - h - H * 0.032, H * 0.01, H * 0.008) + rect(x + w * 0.94 - H * 0.01, y - h - H * 0.032, H * 0.01, H * 0.008)
    t.win += rect(x + w * 0.12, y - h * 0.72, w * 0.22, h * 0.36) + rect(x + w * 0.66, y - h * 0.72, w * 0.22, h * 0.36)
    t.trim += rect(x + w * 0.45, y - h * 0.8, w * 0.12, h * 0.8)
    t.red += rect(x + w * 0.41, y - h * 0.8, w * 0.03, h * 0.7) + rect(x + w * 0.58, y - h * 0.8, w * 0.03, h * 0.7)
  } else if (kind === 1) {
    // Flachdachhaus (平顶房) mit Brüstung, auf dem Dach eine Leiter und Säcke
    t.body += rect(x, y - h, w, h) + rect(x - 1, y - h - H * 0.008, w + 2, H * 0.008)
    t.win += rect(x + w * 0.1, y - h * 0.7, w * 0.25, h * 0.34) + rect(x + w * 0.62, y - h * 0.7, w * 0.25, h * 0.34)
    t.trim += `M${f(x + w * 0.9)} ${f(y)} L${f(x + w * 0.8)} ${f(y - h - H * 0.02)} M${f(x + w * 0.96)} ${f(y)} L${f(x + w * 0.86)} ${f(y - h - H * 0.02)}`
    t.roof += rect(x + w * 0.2, y - h - H * 0.02, H * 0.02, H * 0.012) + rect(x + w * 0.2 + H * 0.022, y - h - H * 0.018, H * 0.018, H * 0.01)
  } else if (kind === 2) {
    // Hoftor mit Dach in der Hofmauer
    t.body += rect(x, y - h * 0.5, w, h * 0.5)
    t.roof += rect(x - 1, y - h * 0.5 - H * 0.006, w + 2, H * 0.006)
    const gx = x + w * 0.4
    t.body += rect(gx, y - h * 0.85, w * 0.22, h * 0.85)
    t.roof += roof(gx + w * 0.11, y - h * 0.85 + H * 0.004, w * 0.34, H * 0.024)
    t.red += rect(gx + w * 0.05, y - h * 0.6, w * 0.12, h * 0.6)
    t.lit += rect(gx + w * 0.07, y - h * 0.82, w * 0.08, H * 0.008)
  } else {
    // neues zweistöckiges Haus mit Fliesen, rotem Ziegeldach und Balkon
    house(t, x, y, w, h * 1.5, H, r, 'balkon', 'ziegel', false, 0.04)
  }
}

/**
 * HSK 5, Rolle 10, Säen bei Xinyis Opa: April im Dorf im Norden (谷雨). Birnbäume blühen weiß in langen Reihen zwischen
 * den flachen Bauernhäusern, daneben Folientunnel; Pappeln an den Feldwegen. Unten zieht ein Esel den Pflug, jemand sät
 * aus dem Beutel, Enten am Teich, Schmetterlinge
 */
function birnbluete(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.55 + r() * 120, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.43, top: 0.22, vary: 0.06, wide: [1.2, 2.0], gap: [-0.2, 0.3], shoulders: 2 })
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.33, vary: 0.04, wide: [0.9, 1.4], gap: [0.2, 0.8], shoulders: 1 })
  const y0 = H * 0.48
  const t = newTown()
  const trees = newTrees()
  let tun = ''
  let ribs = ''
  let furrows = ''
  // Abschnitte im Wechsel: Dorf, Obstgarten, Folientunnel, Obstgarten …, nie zwei gleiche hintereinander
  const order = ['dorf', 'obst', 'tunnel', 'obst', 'dorf', 'tunnel', 'obst'] as const
  let oi = Math.floor(r() * 3)
  let hk = Math.floor(r() * 4)
  for (let x = -H * 0.05 + r() * 20; x < W + 20; oi++) {
    const part = order[oi % order.length]
    if (part === 'dorf') {
      const n = 2 + Math.floor(r() * 3)
      for (let k = 0; k < n; k++) {
        const kind = hk++ % 4
        const w = H * (kind === 2 ? 0.24 : 0.16 + r() * 0.08)
        northHouse(t, x, y0, w, H * (0.08 + r() * 0.025), H, r, kind)
        x += w + H * (0.004 + r() * 0.02)
      }
      plant(trees, 'pappel', x + H * 0.04, y0, H * (0.26 + r() * 0.06), r)
      x += H * 0.09
    } else if (part === 'obst') {
      const n = 3 + Math.floor(r() * 3)
      const x1 = x + n * H * 0.15
      furrows += `M${f(x)} ${f(y0 - H * 0.004)} H${f(x1)} M${f(x + H * 0.02)} ${f(y0 - H * 0.012)} H${f(x1 - H * 0.02)}`
      for (let k = 0; k < n; k++) plant(trees, 'birne', x + H * 0.08 + k * H * 0.15 + (r() - 0.5) * H * 0.03, y0, H * (0.15 + r() * 0.05), r)
      x = x1 + H * 0.03
    } else {
      const n = 2 + Math.floor(r() * 3)
      for (let k = 0; k < n; k++) {
        const w = H * (0.26 + r() * 0.1)
        const tt = tunnel(x, y0 - (k % 2) * H * 0.01, w, H * 0.075)
        tun += tt.skin
        ribs += tt.ribs
        x += w + H * 0.012
      }
      if (r() < 0.6) plant(trees, 'pappel', x + H * 0.03, y0, H * (0.24 + r() * 0.06), r)
      x += H * 0.05
    }
  }
  add(out, 'farline', furrows)
  add(out, 'wall', tun)
  add(out, 'farline', ribs)
  drawTown(c, t)
  drawTrees(c, trees)
  // Feld unter der Hauptreihe: frisch gepflügt in Streifen
  base(c)
  lowSpots(c, 130 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 3, 2])
    const y = H * 0.975
    if (k === 0) {
      // Esel am Pflug, der Bauer dahinter
      const s = H * 0.12
      add(out, 'inkfill', `M${f(x)} ${f(y - s * 0.62)} Q${f(x + s * 0.3)} ${f(y - s * 0.78)} ${f(x + s * 0.62)} ${f(y - s * 0.62)} L${f(x + s * 0.8)} ${f(y - s * 0.92)} l${f(s * 0.16)} ${f(s * 0.1)} L${f(x + s * 0.72)} ${f(y - s * 0.5)} Q${f(x + s * 0.3)} ${f(y - s * 0.38)} ${f(x)} ${f(y - s * 0.46)} Z`)
      add(out, 'ink', `M${f(x + s * 0.06)} ${f(y - s * 0.45)} V${f(y)} M${f(x + s * 0.16)} ${f(y - s * 0.43)} l${f(s * 0.04)} ${f(s * 0.43)} M${f(x + s * 0.5)} ${f(y - s * 0.45)} V${f(y)} M${f(x + s * 0.6)} ${f(y - s * 0.48)} l${f(s * 0.03)} ${f(s * 0.48)} M${f(x + s * 0.84)} ${f(y - s * 0.94)} l${f(-s * 0.02)} ${f(-s * 0.16)} M${f(x + s * 0.88)} ${f(y - s * 0.92)} l${f(s * 0.03)} ${f(-s * 0.15)} M${f(x)} ${f(y - s * 0.56)} l${f(-s * 0.08)} ${f(s * 0.12)}`)
      add(out, 'ink', `M${f(x + s * 0.2)} ${f(y - s * 0.6)} L${f(x - s * 0.5)} ${f(y - s * 0.3)} M${f(x - s * 0.38)} ${f(y)} L${f(x - s * 0.52)} ${f(y - s * 0.42)} M${f(x - s * 0.44)} ${f(y - s * 0.02)} l${f(-s * 0.2)} ${f(-s * 0.06)}`)
      person(c, x - s * 0.72, s, 1, 'schieb')
    } else if (k === 1) {
      // Aussaat aus dem Beutel, Körner fliegen
      const hand = person(c, x, H * 0.12, 1, 'geh')
      add(out, 'roof', rect(x - H * 0.025, y - H * 0.075, H * 0.03, H * 0.03))
      let seeds = ''
      for (let q = 0; q < 7; q++) seeds += circle(hand.x + H * (0.02 + r() * 0.06), hand.y + H * (r() * 0.05), 0.9)
      add(out, 'inkfill', seeds)
    } else if (k === 2) {
      // kleiner Teich mit Enten
      add(out, 'water', `M${f(x - H * 0.16)} ${f(y)} Q${f(x)} ${f(y - H * 0.05)} ${f(x + H * 0.16)} ${f(y)} Z`)
      for (const [dx, dir] of [[-H * 0.06, 1], [H * 0.03, -1], [H * 0.08, -1]] as const) {
        add(out, 'snow', `M${f(x + dx - H * 0.018)} ${f(y - H * 0.012)} q${f(H * 0.018)} ${f(H * 0.012)} ${f(H * 0.036)} 0 l${f(dir * H * 0.004)} ${f(-H * 0.014)} Z`)
        add(out, 'inkfill', circle(x + dx + dir * H * 0.016, y - H * 0.03, H * 0.008))
        add(out, 'glow', `M${f(x + dx + dir * H * 0.022)} ${f(y - H * 0.032)} l${f(dir * H * 0.012)} ${f(H * 0.003)} l${f(-dir * H * 0.012)} ${f(H * 0.003)} Z`)
        add(out, 'ink', `M${f(x + dx - H * 0.018)} ${f(y - H * 0.012)} q${f(H * 0.018)} ${f(H * 0.012)} ${f(H * 0.036)} 0 L${f(x + dx + dir * H * 0.016)} ${f(y - H * 0.026)}`)
      }
    } else if (k === 3) {
      // Opa und Lena tragen Saatgut, darüber Schmetterlinge
      person(c, x - H * 0.04, H * 0.12, 1, 'trag')
      const hand = person(c, x + H * 0.05, H * 0.115, -1, 'trag')
      add(out, 'roof', rect(hand.x - H * 0.02, hand.y - H * 0.005, H * 0.04, H * 0.025))
      let fl = ''
      for (let q = 0; q < 2; q++) {
        const bx = x + H * (q ? 0.12 : -0.12)
        const by = y - H * (0.2 + q * 0.04)
        fl += `M${f(bx)} ${f(by)} q${f(-H * 0.014)} ${f(-H * 0.016)} ${f(-H * 0.016)} ${f(-H * 0.002)} q${f(H * 0.002)} ${f(H * 0.012)} ${f(H * 0.016)} ${f(H * 0.002)} q${f(H * 0.014)} ${f(-H * 0.016)} ${f(H * 0.016)} ${f(-H * 0.002)} q${f(-H * 0.002)} ${f(H * 0.012)} ${f(-H * 0.016)} ${f(H * 0.002)} Z`
      }
      add(out, 'glow', fl)
    } else {
      // Hühner am Weg
      for (const dx of [-H * 0.05, H * 0.02, H * 0.07]) {
        add(out, 'inkfill', `M${f(x + dx)} ${f(y - H * 0.008)} q${f(-H * 0.022)} ${f(-H * 0.004)} ${f(-H * 0.016)} ${f(-H * 0.03)} l${f(H * 0.014)} ${f(H * 0.008)} q${f(H * 0.004)} ${f(-H * 0.012)} ${f(H * 0.012)} ${f(-H * 0.008)} q${f(H * 0.008)} ${f(H * 0.02)} ${f(-H * 0.01)} ${f(H * 0.03)} Z`)
        add(out, 'accent', circle(x + dx + H * 0.001, y - H * 0.042, H * 0.004))
      }
    }
  })
  edges(c, 'pappel')
}

/** Regenstriche über einem Bereich */
function rainStrokes(r: () => number, x0: number, x1: number, y0: number, y1: number, density: number): string {
  let d = ''
  const n = Math.round(((x1 - x0) * (y1 - y0) * density) / 4000)
  for (let k = 0; k < n; k++) d += `M${f(x0 + r() * (x1 - x0))} ${f(y0 + r() * (y1 - y0))} l-2.5 9`
  return d
}

/**
 * HSK 5, Rolle 11, Unfall und Notaufnahme: Mairegen über dem Krankenhaus für Chinesische Medizin, Bettenhäuser mit
 * geschwungenen Dächern, die Notaufnahme mit rotem Schild und Krankenwagen; davor der Kräutergarten mit Beeten und
 * Ginkgos. Unten Schirme, Sanitäter mit der Trage, ein Rollstuhl
 */
function heilkunde(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, null, 0.06)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.28, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  farBlocks(c, y0 - H * 0.02, 0.1, 0.18)
  const main = between(c, W * 0.38)
  const t = newTown()
  const trees = newTrees()
  // das Hauptgebäude: hoher Mittelbau mit doppeltem Dach, Flügel mit eigenem Dach, Notaufnahme davor
  const mw = H * 0.34
  const mh = H * 0.23
  house(t, main - mw / 2, y0, mw, mh, H, r, 'hoch', 'flach', false, 0.05)
  t.roof += roof(main, y0 - mh + H * 0.006, mw * 1.14, H * 0.05)
  t.body += rect(main - mw * 0.3, y0 - mh - H * 0.07, mw * 0.6, H * 0.05)
  t.roof += roof(main, y0 - mh - H * 0.064, mw * 0.76, H * 0.04)
  t.red += rect(main - mw * 0.16, y0 - mh - H * 0.058, mw * 0.32, H * 0.03)
  for (const s of [-1, 1]) {
    const ww = H * 0.22
    const wx = s < 0 ? main - mw / 2 - ww : main + mw / 2
    house(t, wx, y0, ww, H * 0.15, H, r, s < 0 ? 'band' : 'raster', 'flach', false, 0.05)
    t.roof += roof(wx + ww / 2, y0 - H * 0.15 + H * 0.006, ww * 1.1, H * 0.038)
  }
  // Notaufnahme rechts vom Hauptbau: flacher Bau, Vordach, rotes Schild, Krankenwagen mit Blaulicht
  const ex = main + mw / 2 + H * 0.24
  t.body += rect(ex, y0 - H * 0.06, H * 0.22, H * 0.06)
  t.roof += rect(ex - H * 0.02, y0 - H * 0.066, H * 0.26, H * 0.008)
  t.red += rect(ex + H * 0.05, y0 - H * 0.058, H * 0.12, H * 0.016)
  t.lit += rect(ex + H * 0.02, y0 - H * 0.034, H * 0.18, H * 0.026)
  const amb = van(ex + H * 0.25, y0, H * 0.16, true)
  add(out, 'wall', amb.body)
  add(out, 'accent', amb.stripe)
  add(out, 'glow', amb.light)
  add(out, 'roof', amb.win)
  add(out, 'inkfill', amb.wheels)
  const amb2 = van(ex - H * 0.15, y0, H * 0.12, true)
  // weitere Häuser in Gruppen: Bettenhäuser mit Ziegeldach, Wohnblöcke, Apotheke mit langem Dach
  const zones: [number, number][] = [[main, mw / 2 + H * 0.3], [ex + H * 0.2, H * 0.38], [between(c, W * 0.8), H * 0.42]]
  const styles: FacadeStyle[] = ['raster', 'paar', 'band', 'balkon', 'hoch']
  const tops: TopKind[] = ['schwung', 'flach', 'ziegel', 'haus', 'staffel']
  let si = Math.floor(r() * 5)
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    if (inZone(x, zones) || inZone(x + H * 0.12, zones)) {
      x += H * 0.05
      continue
    }
    const n = 2 + Math.floor(r() * 2)
    for (let k = 0; k < n && !inZone(x + H * 0.12, zones); k++) {
      const w = H * (0.12 + r() * 0.12)
      house(t, x, y0, w, H * (0.1 + r() * 0.08), H, r, styles[si % 5], tops[si % 5], r() < 0.3, 0.06)
      si++
      x += w + H * 0.008
    }
    plant(trees, si % 2 ? 'ginkgo' : 'kampfer', x + H * 0.05, y0, H * (0.15 + r() * 0.04), r)
    x += H * 0.1
  }
  drawTown(c, t)
  add(out, 'wall', amb2.body)
  add(out, 'accent', amb2.stripe)
  add(out, 'roof', amb2.win)
  add(out, 'inkfill', amb2.wheels)
  // Kräutergarten rechts: Beete mit Reihen, Holzgestell, Schilder, Ginkgos
  const gx = between(c, W * 0.8)
  let beds = ''
  let sprouts = ''
  let tags = ''
  for (let k = 0; k < 5; k++) {
    const bx = gx - H * 0.44 + k * H * 0.18
    beds += rect(bx, y0 - H * 0.018, H * 0.15, H * 0.018)
    for (let q = 0; q < 9; q++) sprouts += `M${f(bx + H * 0.01 + q * H * 0.016)} ${f(y0 - H * 0.018)} l${f(-H * 0.006)} ${f(-H * 0.022)} M${f(bx + H * 0.01 + q * H * 0.016)} ${f(y0 - H * 0.018)} l${f(H * 0.006)} ${f(-H * 0.02)}`
    tags += rect(bx + H * 0.004, y0 - H * 0.046, H * 0.024, H * 0.014) + rect(bx + H * 0.015, y0 - H * 0.032, 1, H * 0.014)
  }
  add(out, 'roof', beds)
  add(out, 'ink', sprouts)
  add(out, 'wall', tags)
  plant(trees, 'ginkgo', gx - H * 0.52, y0, H * 0.24, r)
  plant(trees, 'ginkgo', gx + H * 0.5, y0, H * 0.22, r)
  add(out, 'arch', pavilion(gx, y0 - H * 0.02, H * 0.12))
  drawTrees(c, trees)
  add(out, 'rain', rainStrokes(r, 0, W, H * 0.02, H * 0.92, 0.9))
  base(c)
  lowSpots(c, 130 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [3, 1, 0])
    const y = H * 0.975
    if (k === 0) {
      // Sanitäter tragen die Trage
      person(c, x - H * 0.1, H * 0.12, 1, 'trag')
      person(c, x + H * 0.1, H * 0.12, 1, 'trag')
      add(out, 'wall', rect(x - H * 0.09, y - H * 0.065, H * 0.18, H * 0.014))
      add(out, 'inkfill', circle(x + H * 0.06, y - H * 0.074, H * 0.01))
      add(out, 'accent', rect(x - H * 0.06, y - H * 0.076, H * 0.1, H * 0.012))
    } else if (k === 1) {
      // zwei unter Schirmen
      for (const [dx, dir, cls] of [[-H * 0.04, 1, 'accent'], [H * 0.05, -1, 'roof']] as const) {
        const hand = person(c, x + dx, H * 0.12, dir, 'geh')
        const u = umbrella(hand.x, hand.y, H * 0.12)
        add(out, 'ink', u.stick)
        add(out, cls, u.canopy)
      }
    } else if (k === 2) {
      // Rollstuhl, geschoben, mit Schirm
      const wc = wheelchair(x, y, H * 0.1, 1)
      add(out, 'ink', wc.frame + wc.wheels)
      person(c, x + H * 0.005, H * 0.08, 1, 'sitz', y - H * 0.03)
      person(c, wc.grip.x - H * 0.03, H * 0.12, 1, 'schieb')
      const u = umbrella(x + H * 0.01, y - H * 0.1, H * 0.1)
      add(out, 'ink', u.stick)
      add(out, 'glow', u.canopy)
    } else {
      // Pfütze mit Ringen, ein Kind springt hinein
      add(out, 'water', `M${f(x - H * 0.08)} ${f(y)} q${f(H * 0.08)} ${f(-H * 0.02)} ${f(H * 0.16)} 0 Z`)
      add(out, 'ripple', `M${f(x - H * 0.05)} ${f(y - H * 0.006)} q${f(H * 0.05)} ${f(-H * 0.01)} ${f(H * 0.1)} 0`)
      add(out, 'glow', `M${f(x)} ${f(y - H * 0.1)} L${f(x - H * 0.03)} ${f(y - H * 0.05)} H${f(x + H * 0.03)} Z`)
      person(c, x, H * 0.09, 1, 'jubel', y - H * 0.02)
    }
  })
  edges(c, 'ginkgo')
}

/** Trommel im Holzgestell (鸣冤鼓) neben dem Tor; Boden bei y */
function standDrum(x: number, y: number, s: number): { frame: string; drum: string; rim: string } {
  const frame = `M${f(x - s * 0.4)} ${f(y)} V${f(y - s)} M${f(x + s * 0.4)} ${f(y)} V${f(y - s)} M${f(x - s * 0.5)} ${f(y - s)} H${f(x + s * 0.5)}`
  const drum = `M${f(x - s * 0.3)} ${f(y - s * 0.75)} Q${f(x)} ${f(y - s * 0.95)} ${f(x + s * 0.3)} ${f(y - s * 0.75)} V${f(y - s * 0.35)} Q${f(x)} ${f(y - s * 0.2)} ${f(x - s * 0.3)} ${f(y - s * 0.35)} Z`
  const rim = rect(x - s * 0.3, y - s * 0.7, s * 0.6, s * 0.04) + rect(x - s * 0.3, y - s * 0.42, s * 0.6, s * 0.04)
  return { frame, drum, rim }
}

/** steinerner Löwe auf Sockel, sitzend; Boden bei y */
function stoneLion(x: number, y: number, s: number, dir: number): string {
  const d = dir
  return rect(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.3) + `M${f(x - d * s * 0.22)} ${f(y - s * 0.3)} V${f(y - s * 0.7)} Q${f(x)} ${f(y - s * 0.95)} ${f(x + d * s * 0.22)} ${f(y - s * 0.78)} L${f(x + d * s * 0.24)} ${f(y - s * 0.3)} Z`
}

/**
 * HSK 5, Rolle 12, Polizei und Versicherung: Mai im alten Kreisamt (衙门): gegenüber die Geisterwand, das Tor mit den
 * Steinlöwen und der Klagetrommel im Gestell, dahinter die Gerichtshalle mit Tafel und zwei Fahnenmasten; rechts davon
 * die heutige Polizeiwache mit Wagen, dazwischen graue Hofhäuser und alte Schnurbäume. Unten ein Unfall: Roller umgekippt,
 * zwei streiten, der Polizist schreibt, der Versicherer fotografiert
 */
function yamen(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.72 + r() * 100, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.25, vary: 0.05, wide: [1.3, 2.0], gap: [-0.3, 0.2], shoulders: 2 })
  const y0 = H * 0.48
  const ax = between(c, W * 0.3)
  const px = between(c, W * 0.72)
  const arch = { body: '', cols: '', win: '', roofs: '', wall: '', red: '', gold: '' }
  // Gerichtshalle (大堂) hinten, auf Terrasse, breit, mit Tafel
  const hw = H * 0.5
  arch.wall += rect(ax - hw / 2 - H * 0.02, y0 - H * 0.12, hw + H * 0.04, H * 0.02)
  const big = hall(ax - hw / 2, y0 - H * 0.12, hw, H * 0.08, H, r)
  arch.body += big.body
  arch.cols += big.cols
  arch.win += big.win
  arch.roofs += roof(ax, y0 - H * 0.2 + H * 0.008, hw * 1.2, H * 0.07)
  arch.red += rect(ax - H * 0.04, y0 - H * 0.24, H * 0.08, H * 0.025)
  // Hofmauer, vorn das Tor (大门) mit drei Feldern und Löwen, links und rechts davon die Mauer mit Ziegelkappe
  arch.wall += rect(ax - H * 0.6, y0 - H * 0.045, H * 1.2, H * 0.045)
  arch.roofs += rect(ax - H * 0.6 - 2, y0 - H * 0.052, H * 1.2 + 4, H * 0.008)
  const gw = H * 0.22
  arch.body += rect(ax - gw / 2, y0 - H * 0.075, gw, H * 0.075)
  arch.roofs += roof(ax, y0 - H * 0.075 + H * 0.006, gw * 1.3, H * 0.05)
  for (let q = 0; q < 3; q++) arch.red += rect(ax - gw * 0.4 + q * gw * 0.29, y0 - H * 0.06, gw * 0.22, H * 0.06)
  arch.gold += rect(ax - H * 0.03, y0 - H * 0.074, H * 0.06, H * 0.012)
  arch.body += stoneLion(ax - gw * 0.68, y0, H * 0.035, 1) + stoneLion(ax + gw * 0.68, y0, H * 0.035, -1)
  // Fahnenmasten vor der Halle
  for (const s of [-1, 1]) {
    const fp = flagpole(ax + s * H * 0.36, y0 - H * 0.045, H * 0.22, s)
    add(out, 'ink', fp.pole)
    arch.red += fp.flag
  }
  // Geisterwand gegenüber, links, mit rundem Bild
  const sx = ax - H * 0.78
  arch.wall += rect(sx - H * 0.1, y0 - H * 0.07, H * 0.2, H * 0.07)
  arch.roofs += roof(sx, y0 - H * 0.07 + H * 0.004, H * 0.24, H * 0.025)
  arch.red += circle(sx, y0 - H * 0.036, H * 0.018)
  // Klagetrommel rechts neben dem Tor
  const dr = standDrum(ax + gw * 0.95, y0, H * 0.06)
  add(out, 'wall', arch.wall)
  add(out, 'arch-far', arch.body)
  add(out, 'accent', arch.cols + arch.red)
  add(out, 'wall', arch.win)
  add(out, 'roof', arch.roofs)
  add(out, 'glow', arch.gold)
  add(out, 'ink', dr.frame)
  add(out, 'accent', dr.drum)
  add(out, 'roof', dr.rim)
  // Polizeiwache: weißer Bau mit Band und Emblem, Fahne auf dem Dach, Wagen davor
  const t = newTown()
  const pw = H * 0.48
  house(t, px - pw / 2, y0, pw, H * 0.19, H, r, 'raster', 'flach', false, 0.05)
  t.trim += rect(px - pw / 2, y0 - H * 0.145, pw, H * 0.014)
  t.body += rect(px - pw * 0.16, y0 - H * 0.04, pw * 0.32, H * 0.04)
  t.trim += rect(px - pw * 0.2, y0 - H * 0.046, pw * 0.4, H * 0.008)
  t.lit += circle(px, y0 - H * 0.17, H * 0.014)
  const fp = flagpole(px + pw * 0.3, y0 - H * 0.19, H * 0.11, 1)
  // Hofhäuser und Läden des alten Städtchens in Gruppen, alte Schnurbäume dazwischen
  const trees = newTrees()
  const zones: [number, number][] = [[ax - H * 0.12, H * 0.9], [px, pw / 2 + H * 0.24]]
  let kind = Math.floor(r() * 3)
  let ti = Math.floor(r() * 4)
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    if (inZone(x, zones) || inZone(x + H * 0.12, zones)) {
      x += H * 0.05
      continue
    }
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n && !inZone(x + H * 0.2, zones); k++) {
      const w = H * (0.14 + r() * 0.1)
      kind = (kind + 1 + Math.floor(r() * 2)) % 4
      if (kind === 0) {
        const h = hall(x, y0, w, H * 0.07, H, r)
        t.body += h.body
        t.win += h.win
        t.roof += h.roofs
      } else if (kind === 1) house(t, x, y0, w, H * 0.1, H, r, 'paar', 'ziegel', true, 0.1)
      else if (kind === 2) {
        // zweistöckiges Ladenhaus mit Galerie
        t.body += rect(x, y0 - H * 0.12, w, H * 0.12)
        t.roof += roof(x + w / 2, y0 - H * 0.12 + H * 0.005, w * 1.16, H * 0.036) + rect(x - H * 0.006, y0 - H * 0.065, w + H * 0.012, H * 0.006)
        for (let q = x + w * 0.1; q < x + w * 0.85; q += w * 0.14) t.win += rect(q, y0 - H * 0.105, w * 0.08, H * 0.028)
        t.lit += rect(x + w * 0.1, y0 - H * 0.045, w * 0.8, H * 0.03)
      } else house(t, x, y0, w, H * 0.16, H, r, 'balkon', 'flach', false, 0.06)
      x += w + H * 0.006
    }
    const tk = (['kiefer', 'jung', 'schnur', 'pappel'] as const)[ti++ % 4]
    plant(trees, tk, x + H * 0.05, y0, H * (tk === 'schnur' ? 0.14 : tk === 'pappel' ? 0.22 : 0.15) * (0.9 + r() * 0.2), r)
    x += H * 0.1
  }
  drawTown(c, t)
  add(out, 'ink', fp.pole)
  add(out, 'accent', fp.flag)
  const pc = car(px - pw * 0.3, y0, H * 0.09)
  add(out, 'wall', pc.body)
  add(out, 'roof', pc.win + rect(px - pw * 0.3, y0 - H * 0.016, H * 0.09, H * 0.006))
  add(out, 'glow', rect(px - pw * 0.3 + H * 0.04, y0 - H * 0.048, H * 0.01, H * 0.005))
  plant(trees, 'schnur', ax - H * 0.5, y0, H * 0.2, r)
  plant(trees, 'kiefer', ax + H * 0.5, y0, H * 0.18, r)
  drawTrees(c, trees)
  base(c)
  lowSpots(c, 130 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [3, 2])
    const y = H * 0.975
    if (k === 0) {
      // Unfall: umgekippter Roller, ein Auto mit Delle, zwei zeigen aufeinander
      const s = H * 0.12
      add(out, 'roof', `M${f(x - s * 0.5)} ${f(y)} l${f(s * 0.62)} ${f(-s * 0.06)} l${f(s * 0.05)} ${f(-s * 0.12)} l${f(-s * 0.6)} ${f(s * 0.04)} Z`)
      add(out, 'ink', circle(x - s * 0.36, y - s * 0.07, s * 0.07) + circle(x + s * 0.06, y - s * 0.12, s * 0.07))
      const a = car(x + s * 0.3, y, s * 1.3)
      add(out, 'arch', a.body)
      add(out, 'wall', a.win)
      person(c, x - s * 0.8, s, 1, 'schau')
      person(c, x + s * 1.75, s, -1, 'schau')
    } else if (k === 1) {
      // Polizist schreibt das Protokoll
      const hand = person(c, x, H * 0.12, 1, 'trag')
      add(out, 'wall', rect(hand.x - H * 0.01, hand.y - H * 0.03, H * 0.025, H * 0.032))
      add(out, 'roof', rect(x - H * 0.012, y - H * 0.138, H * 0.026, H * 0.008))
      add(out, 'glow', rect(x - H * 0.006, y - H * 0.09, H * 0.008, H * 0.01))
    } else if (k === 2) {
      // der Versicherer fotografiert den Schaden
      const hand = person(c, x, H * 0.12, 1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.008, hand.y - H * 0.012, H * 0.02, H * 0.014))
      add(out, 'wall', rect(x - H * 0.04, y - H * 0.075, H * 0.024, H * 0.032))
    } else {
      // Besucher am Amtstor mit Fächer
      person(c, x - H * 0.03, H * 0.12, 1, 'geh')
      const hand = person(c, x + H * 0.04, H * 0.1, 1, 'schau')
      add(out, 'accent', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.02)} ${f(-H * 0.03)} a${f(H * 0.036)} ${f(H * 0.036)} 0 0 1 ${f(H * 0.04)} 0 Z`)
    }
  })
  edges(c, 'schnur')
}

/** Linglong-Turm (玲珑塔): schlanker Schaft, oben ein gestaffelter Kopf aus versetzten Scheiben, Antenne; Boden bei y */
function linglong(cx: number, y: number, h: number): { shaft: string; plates: string; glass: string } {
  const sw = h * 0.11
  const shaft = rect(cx - sw / 2, y - h * 0.72, sw, h * 0.72) + rect(cx - sw * 0.8, y - h * 0.05, sw * 1.6, h * 0.05)
  let plates = ''
  let glass = ''
  for (let k = 0; k < 5; k++) {
    const pw = h * (0.24 - k * 0.02)
    const off = (k % 2 ? 1 : -1) * h * 0.03
    const py = y - h * 0.72 - k * h * 0.05
    plates += rect(cx - pw / 2 + off, py - h * 0.01, pw, h * 0.01)
    glass += rect(cx - pw / 2 + off + h * 0.008, py - h * 0.044, pw - h * 0.016, h * 0.034)
  }
  plates += rect(cx - 0.8, y - h * 1.04, 1.6, h * 0.1)
  return { shaft, plates, glass }
}

/** Kongresszentrum: lange Glashalle mit wellenförmigem Dachrand und Rippen; Boden bei y */
function congress(x: number, y: number, w: number, h: number): { body: string; glass: string; ribs: string; wave: string } {
  const body = rect(x, y - h, w, h)
  let wave = `M${f(x - h * 0.05)} ${f(y - h)}`
  for (let k = 0; k < 6; k++) {
    const sx = x - h * 0.05 + (k * (w + h * 0.1)) / 6
    const ex = sx + (w + h * 0.1) / 6
    wave += ` Q${f((sx + ex) / 2)} ${f(y - h - h * (k % 2 ? 0.28 : 0.12))} ${f(ex)} ${f(y - h)}`
  }
  wave += ` V${f(y - h + h * 0.08)} H${f(x - h * 0.05)} Z`
  const glass = rect(x + w * 0.03, y - h * 0.82, w * 0.94, h * 0.62)
  let ribs = ''
  for (let q = x + w * 0.03; q < x + w * 0.97; q += h * 0.16) ribs += rect(q, y - h * 0.82, 1, h * 0.62)
  ribs += rect(x + w * 0.03, y - h * 0.5, w * 0.94, 1)
  return { body, glass, ribs, wave }
}

/** Vogelnest (Nationalstadion) ganz blass in der Ferne: flache Schale mit Gitter */
function birdsNest(cx: number, y: number, w: number, h: number): { shell: string; lattice: string } {
  const shell = `M${f(cx - w / 2)} ${f(y)} Q${f(cx - w / 2)} ${f(y - h * 1.15)} ${f(cx)} ${f(y - h)} Q${f(cx + w / 2)} ${f(y - h * 1.15)} ${f(cx + w / 2)} ${f(y)} Z`
  let lattice = ''
  for (let k = -14; k <= 14; k++) lattice += `M${f(cx + (k * w) / 30)} ${f(y)} L${f(cx + ((k + 4) * w) / 30)} ${f(y - h * 1.02)} M${f(cx + (k * w) / 30)} ${f(y)} L${f(cx + ((k - 4) * w) / 30)} ${f(y - h * 1.02)}`
  return { shell, lattice }
}

/** Messezelt: weißes Spitzdach auf vier Pfosten, Wimpel */
function fairTent(x: number, y: number, w: number): { canopy: string; posts: string } {
  const h = w * 0.55
  const canopy = `M${f(x - w * 0.06)} ${f(y - h * 0.62)} L${f(x + w / 2)} ${f(y - h)} L${f(x + w * 1.06)} ${f(y - h * 0.62)} Z`
  const posts = `M${f(x)} ${f(y)} V${f(y - h * 0.62)} M${f(x + w)} ${f(y)} V${f(y - h * 0.62)} M${f(x + w / 2)} ${f(y - h)} v${f(-h * 0.14)}`
  return { canopy, posts }
}

/** Serviceroboter: runder Körper, Bildschirmkopf mit Augen, Räder */
function robot(c: Ctx, x: number, s: number) {
  const y = c.H * 0.975
  add(c.out, 'wall', `M${f(x - s * 0.18)} ${f(y - s * 0.06)} V${f(y - s * 0.4)} Q${f(x)} ${f(y - s * 0.52)} ${f(x + s * 0.18)} ${f(y - s * 0.4)} V${f(y - s * 0.06)} Z`)
  add(c.out, 'wall', rect(x - s * 0.15, y - s * 0.72, s * 0.3, s * 0.22))
  add(c.out, 'glow', rect(x - s * 0.11, y - s * 0.68, s * 0.22, s * 0.14))
  add(c.out, 'inkfill', circle(x - s * 0.05, y - s * 0.61, s * 0.02) + circle(x + s * 0.05, y - s * 0.61, s * 0.02) + circle(x - s * 0.1, y - s * 0.03, s * 0.04) + circle(x + s * 0.1, y - s * 0.03, s * 0.04))
  add(c.out, 'ink', `M${f(x)} ${f(y - s * 0.72)} v${f(-s * 0.08)} M${f(x + s * 0.18)} ${f(y - s * 0.35)} l${f(s * 0.14)} ${f(-s * 0.1)}`)
}

/**
 * HSK 5, Rolle 13, Das E-Bike auf der Messe: Mai im Olympiapark, der Linglong-Turm mit dem gestaffelten Kopf, das
 * Kongresszentrum mit Wellendach, in dem die Messe ist, davor Zelte und Reihen bunter Leihräder; weit hinten blass das
 * Vogelnest. Unten ein Roboter führt Besucher, jemand fährt Probe auf dem E-Bike zwischen Hütchen
 */
function olympiapark(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.85 + r() * 80, 0.09)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.3, 2.0], gap: [-0.3, 0.2], shoulders: 2 })
  const y0 = H * 0.48
  const tx = between(c, W * 0.2)
  const cx = between(c, W * 0.58)
  const cw = H * 1.1
  const nx = Math.min(W - H * 0.4, cx + cw / 2 + H * 0.5)
  const bn = birdsNest(nx, y0 - H * 0.02, H * 0.7, H * 0.13)
  add(out, 'far', bn.shell)
  add(out, 'farline', bn.lattice)
  farBlocks(c, y0 - H * 0.03, 0.05, 0.11)
  // Bürotürme und Hotels in Gruppen, dazwischen junge Bäume
  const t = newTown()
  const trees = newTrees()
  const zones: [number, number][] = [[tx, H * 0.14], [cx, cw / 2 + H * 0.06], [nx, H * 0.3]]
  const styles: FacadeStyle[] = ['band', 'hoch', 'raster', 'paar']
  const tops: TopKind[] = ['staffel', 'flach', 'haus', 'pult']
  let si = Math.floor(r() * 4)
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    if (inZone(x, zones) || inZone(x + H * 0.1, zones)) {
      x += H * 0.04
      continue
    }
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n && !inZone(x + H * 0.12, zones); k++) {
      const w = H * (0.09 + r() * 0.08)
      house(t, x, y0, w, H * (0.12 + r() * 0.12), H, r, styles[si % 4], tops[si % 4], false, 0.06)
      si++
      x += w + H * 0.01
    }
    plant(trees, si % 2 ? 'jung' : 'weide', x + H * 0.04, y0, H * (0.12 + r() * 0.04), r)
    x += H * 0.09
  }
  drawTown(c, t)
  const ll = linglong(tx, y0, H * 0.46)
  add(out, 'arch-far', ll.shaft)
  add(out, 'roof', ll.plates)
  add(out, 'wall', ll.glass)
  const cg = congress(cx - cw / 2, y0, cw, H * 0.1)
  add(out, 'arch-far', cg.body)
  add(out, 'wall', cg.glass)
  add(out, 'roof', cg.ribs + cg.wave)
  add(out, 'accent', rect(cx - H * 0.12, y0 - H * 0.105, H * 0.24, H * 0.012))
  // Messezelte und Fahnen vor der Halle, Reihen von Leihrädern
  let canopy = ''
  let posts = ''
  for (let k = 0; k < 3; k++) {
    const ft = fairTent(cx - cw * 0.4 + k * cw * 0.3, y0, H * 0.08)
    canopy += ft.canopy
    posts += ft.posts
  }
  add(out, 'ink', posts)
  add(out, 'wall', canopy)
  let bikes = ''
  const cols = ['accent', 'glow', 'leaf'] as const
  const fend: Record<(typeof cols)[number], string> = { accent: '', glow: '', leaf: '' }
  for (const [bx0, n] of [[tx + H * 0.12, 6], [cx + cw * 0.22, 7]] as const) {
    const col = cols[Math.floor(r() * 3)]
    for (let k = 0; k < n; k++) {
      const s = H * 0.022
      const bx = bx0 + k * s * 1.4
      bikes += bicycle(bx, y0, s)
      fend[k % 3 === 2 ? cols[(cols.indexOf(col) + 1) % 3] : col] += rect(bx + s * 0.7, y0 - s * 1.08, s * 0.9, s * 0.16) + rect(bx + s * 1.6, y0 - s * 1.3, s * 0.3, s * 0.2)
    }
  }
  add(out, 'farline', bikes)
  for (const k of cols) add(out, k, fend[k])
  drawTrees(c, trees)
  base(c)
  lowSpots(c, 130 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [1, 2, 3])
    const y = H * 0.975
    if (k === 0) {
      // ein Roboter führt Besucher
      robot(c, x - H * 0.07, H * 0.16)
      person(c, x + H * 0.04, H * 0.12, -1, 'schau')
      person(c, x + H * 0.1, H * 0.09, -1, 'geh')
    } else if (k === 1) {
      // Probefahrt auf dem E-Bike zwischen Hütchen
      ebike(c, x, H * 0.13, 1, false, 'accent')
      let cones = ''
      for (const dx of [-H * 0.14, H * 0.12, H * 0.2]) cones += `M${f(x + dx - H * 0.012)} ${f(y)} L${f(x + dx)} ${f(y - H * 0.035)} L${f(x + dx + H * 0.012)} ${f(y)} Z`
      add(out, 'accent', cones)
    } else if (k === 2) {
      // Stand mit Akku-Schild, der Verkäufer erklärt
      const st = stall(x - H * 0.1, y, H * 0.16)
      add(out, 'ink', st.frame)
      add(out, 'glow', st.stripes)
      add(out, 'wall', st.plain + rect(x - H * 0.06, y - H * 0.07, H * 0.06, H * 0.03))
      add(out, 'leaf', rect(x - H * 0.055, y - H * 0.065, H * 0.03, H * 0.02))
      person(c, x + H * 0.1, H * 0.12, -1, 'schau')
    } else {
      // jemand schiebt ein Leihrad weg
      add(out, 'ink', bicycle(x - H * 0.02, y, H * 0.05))
      add(out, 'glow', rect(x + H * 0.015, y - H * 0.054, H * 0.045, H * 0.008))
      person(c, x - H * 0.05, H * 0.12, 1, 'schieb')
    }
  })
  edges(c, 'weide')
}

/** Brandmauern der Hunan-Bauten: weiße Wand mit gestuftem Giebel und schwarzer Kappe; Boden bei y */
function fireWall(x: number, y: number, w: number, h: number, H: number): { wall: string; caps: string } {
  const st = H * 0.022
  let d = `M${f(x)} ${f(y)} V${f(y - h)}`
  let caps = ''
  const steps = [0, 1, 2, 1, 0]
  for (let k = 0; k < steps.length; k++) {
    const sx = x + (k * w) / steps.length
    const sy = y - h - steps[k] * st
    d += ` V${f(sy)} H${f(sx + w / steps.length)}`
    caps += `M${f(sx - H * 0.004)} ${f(sy)} H${f(sx + w / steps.length + H * 0.004)} l${f(-H * 0.004)} ${f(-H * 0.008)} H${f(sx)} Z`
  }
  d += ` V${f(y)} Z`
  return { wall: d, caps }
}

/**
 * HSK 5, Rolle 14, Lenas erster Vortrag: Juni an der Yuelu-Akademie (岳麓书院) in Changsha: weiße Mauern mit gestuften
 * Brandgiebeln, schwarze Ziegel, das Tor mit Tafel und die offene Vortragshalle am Fuß des grünen Yuelu-Bergs, auf dem
 * Hang der Aiwan-Pavillon, große Kampferbäume; davor der Xiang-Fluss mit der langen Orangeninsel. Unten Lena am Pult
 */
function akademie(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.7 + r() * 100, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.26, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const ax = between(c, W * 0.42)
  // der Yuelu-Berg: breiter, grüner Rücken hinter der Akademie, auf dem Hang der Aiwan-Pavillon
  const yb = H * 0.47
  const peaks = mountains(c, 'far', 'sanft', { base: 0.47, top: 0.15, vary: 0.05, wide: [1.0, 1.5], gap: [0.1, 0.6], shoulders: 2, folds: true })
  const pvx = ax + H * 0.55
  const pvy = crestAt(peaks, yb, pvx, 'sanft') + H * 0.05
  if (pvy < yb - H * 0.16) {
    add(out, 'accent', pavilion(pvx, pvy, H * 0.07))
    const pt = newTrees()
    plant(pt, 'kiefer', pvx - H * 0.06, pvy + H * 0.005, H * 0.07, r)
    drawTrees(c, pt)
  }
  const y0 = H * 0.47
  const a = { wall: '', caps: '', body: '', cols: '', win: '', roofs: '', red: '', gold: '' }
  // Haupttor mit Tafel 千年学府
  const gx = ax - H * 0.7
  const gw = H * 0.26
  a.body += rect(gx - gw / 2, y0 - H * 0.1, gw, H * 0.1)
  a.roofs += roof(gx, y0 - H * 0.1 + H * 0.007, gw * 1.28, H * 0.065)
  for (const s of [-1, 1]) a.red += rect(gx + s * gw * 0.36 - gw * 0.04, y0 - H * 0.09, gw * 0.08, H * 0.09)
  a.wall += rect(gx - gw * 0.18, y0 - H * 0.07, gw * 0.36, H * 0.07)
  a.red += rect(gx - gw * 0.1, y0 - H * 0.06, gw * 0.2, H * 0.06)
  a.gold += rect(gx - gw * 0.22, y0 - H * 0.096, gw * 0.44, H * 0.018)
  // Vortragshalle (讲堂): offen, breites Dach, Säulen, darin Tafel und Pult
  const lw = H * 0.58
  const lh = hall(ax - lw / 2, y0, lw, H * 0.1, H, r)
  a.body += lh.body
  a.cols += lh.cols
  a.roofs += roof(ax, y0 - H * 0.1 + H * 0.008, lw * 1.2, H * 0.08)
  a.gold += rect(ax - H * 0.05, y0 - H * 0.094, H * 0.1, H * 0.018)
  a.win += rect(ax - H * 0.016, y0 - H * 0.04, H * 0.032, H * 0.04)
  // Bibliothek (御书楼): zweistöckig mit doppeltem Dach, und Höfe hinter weißen Brandmauern
  const lib = ax + lw / 2 + H * 0.5
  const zones: [number, number][] = [[gx, gw / 2 + H * 0.06], [ax, lw / 2 + H * 0.06], [lib, H * 0.16]]
  a.body += rect(lib - H * 0.1, y0 - H * 0.16, H * 0.2, H * 0.16)
  a.roofs += roof(lib, y0 - H * 0.16 + H * 0.006, H * 0.27, H * 0.06) + roof(lib, y0 - H * 0.08 + H * 0.005, H * 0.29, H * 0.04)
  for (let q = 0; q < 4; q++) a.win += rect(lib - H * 0.08 + q * H * 0.043, y0 - H * 0.14, H * 0.026, H * 0.035)
  a.cols += rect(lib - H * 0.02, y0 - H * 0.06, H * 0.04, H * 0.06)
  const trees = newTrees()
  const tk: TreeKind[] = ['kampfer', 'bambus', 'kiefer', 'kampfer', 'jung']
  let k = Math.floor(r() * tk.length)
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    if (inZone(x, zones) || inZone(x + H * 0.1, zones)) {
      x += H * 0.04
      continue
    }
    const n = 1 + Math.floor(r() * 3)
    for (let q = 0; q < n && !inZone(x + H * 0.2, zones); q++) {
      const w = H * (0.16 + r() * 0.1)
      const h = H * (0.08 + r() * 0.03)
      const fw = fireWall(x, y0, w, h, H)
      a.wall += fw.wall
      a.caps += fw.caps
      // eine Halle dahinter schaut mit dem Dach heraus, manche Wand hat ein Gitterfenster oder ein Mondtor
      if (q % 2 === 0) a.roofs += roof(x + w / 2, y0 - h - H * 0.026, w * 0.7, H * 0.035)
      const v = Math.floor(r() * 3)
      if (v === 0) a.win += rect(x + w * 0.3, y0 - h * 0.6, w * 0.4, h * 0.22)
      else if (v === 1) a.win += circle(x + w / 2, y0 - h * 0.55, h * 0.14)
      x += w + H * 0.006
    }
    const kind = tk[k++ % tk.length]
    plant(trees, kind, x + H * 0.07, y0 + H * 0.004, H * (kind === 'kampfer' ? 0.12 : kind === 'bambus' ? 0.16 : 0.14) * (0.85 + r() * 0.3), r)
    x += H * 0.14
  }
  plant(trees, 'kampfer', ax - lw / 2 - H * 0.12, y0 + H * 0.004, H * 0.15, r)
  add(out, 'wall', a.wall)
  add(out, 'roof', a.caps)
  add(out, 'arch-far', a.body)
  add(out, 'accent', a.cols + a.red)
  add(out, 'wall', a.win)
  add(out, 'roof', a.roofs)
  add(out, 'glow', a.gold)
  drawTrees(c, trees)
  // der Xiang-Fluss davor mit der langen, schmalen Orangeninsel, darauf Baumgruppen mit Lücken
  add(out, 'water', `M-20 ${f(y0 + H * 0.004)} H${f(W + 20)} V${f(y0 + H * 0.09)} H-20 Z`)
  const ix0 = W * (0.04 + r() * 0.08)
  const ix1 = W * (0.88 + r() * 0.08)
  const iy = y0 + H * 0.05
  add(out, 'mid', `M${f(ix0)} ${f(iy)} Q${f(ix0 + H * 0.2)} ${f(iy - H * 0.018)} ${f(ix0 + H * 0.5)} ${f(iy - H * 0.016)} H${f(ix1 - H * 0.4)} Q${f(ix1 - H * 0.1)} ${f(iy - H * 0.014)} ${f(ix1)} ${f(iy)} Z`)
  let isle = ''
  let stems = ''
  for (let x = ix0 + H * 0.25; x < ix1 - H * 0.2; x += H * (0.12 + r() * 0.2)) {
    const n = 2 + Math.floor(r() * 3)
    for (let q = 0; q < n; q++) {
      const tx = x + q * H * 0.022
      const th = H * (0.02 + r() * 0.015)
      stems += `M${f(tx)} ${f(iy - H * 0.014)} v${f(-th * 0.6)}`
      isle += circle(tx, iy - H * 0.014 - th, th * 0.55)
    }
  }
  add(out, 'ink', stems)
  add(out, 'leaf', isle)
  base(c, 0.52)
  lowSpots(c, 130 + r() * 60, 170, 34).forEach((x, i) => {
    const k2 = lowOrder(i, [0, 1, 2, 3], [3, 2, 1])
    const y = H * 0.975
    if (k2 === 0) {
      // Lena am Pult, davor sitzen Zuhörer
      add(out, 'roof', `M${f(x - H * 0.1)} ${f(y)} l${f(H * 0.008)} ${f(-H * 0.07)} h${f(H * 0.05)} l${f(H * 0.008)} ${f(H * 0.07)} Z`)
      person(c, x - H * 0.13, H * 0.13, 1, 'schau')
      for (const dx of [H * 0.04, H * 0.1, H * 0.16]) person(c, x + dx, H * 0.09, -1, 'sitz')
    } else if (k2 === 1) {
      // Studenten mit Büchern unter dem Arm
      for (const dx of [-H * 0.03, H * 0.04]) {
        const hand = person(c, x + dx, H * 0.12, 1, 'trag')
        add(out, 'wall', rect(hand.x - H * 0.01, hand.y - H * 0.02, H * 0.02, H * 0.026))
      }
    } else if (k2 === 2) {
      // ein Angler am Ufer des Xiang
      const hand = person(c, x, H * 0.1, 1, 'sitz')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} Q${f(hand.x + H * 0.08)} ${f(hand.y - H * 0.1)} ${f(hand.x + H * 0.16)} ${f(hand.y - H * 0.05)} V${f(y)}`)
    } else {
      // jemand mit Schirm gegen die Sonne
      const hand = person(c, x, H * 0.12, -1, 'geh')
      const u = umbrella(hand.x, hand.y, H * 0.11)
      add(out, 'ink', u.stick)
      add(out, 'blossom', u.canopy)
    }
  })
  edges(c, 'bambus')
}

/** Drachenboot: langer flacher Rumpf, Drachenkopf vorn, Schwanz hinten, Ruderer, Trommler in der Mitte; Wasserlinie y */
function dragonBoat(x: number, y: number, len: number, s: number, dir: number, r: () => number): { hull: string; red: string; gold: string; crew: string; heads: string; drum: string } {
  const d = dir
  const x0 = x
  const x1 = x + d * len
  const hull = `M${f(x0)} ${f(y - s * 0.14)} L${f(x1)} ${f(y - s * 0.14)} L${f(x1 - d * len * 0.04)} ${f(y)} L${f(x0 + d * len * 0.04)} ${f(y)} Z`
  // Kopf mit Maul und Hörnern, Schwanz geschwungen, rotes Band am Rumpf
  const red =
    `M${f(x1 - d * s * 0.05)} ${f(y - s * 0.14)} L${f(x1 + d * s * 0.2)} ${f(y - s * 0.55)} L${f(x1 + d * s * 0.46)} ${f(y - s * 0.44)} L${f(x1 + d * s * 0.28)} ${f(y - s * 0.34)} L${f(x1 + d * s * 0.4)} ${f(y - s * 0.22)} L${f(x1 + d * s * 0.1)} ${f(y - s * 0.12)} Z` +
    `M${f(x0)} ${f(y - s * 0.14)} Q${f(x0 - d * s * 0.2)} ${f(y - s * 0.22)} ${f(x0 - d * s * 0.3)} ${f(y - s * 0.6)} Q${f(x0 - d * s * 0.12)} ${f(y - s * 0.34)} ${f(x0 + d * s * 0.1)} ${f(y - s * 0.14)} Z` +
    rect(Math.min(x0, x1) + len * 0.03, y - s * 0.08, len * 0.94, s * 0.035)
  const gold = circle(x1 + d * s * 0.25, y - s * 0.46, s * 0.04) + `M${f(x1 + d * s * 0.18)} ${f(y - s * 0.53)} l${f(-d * s * 0.06)} ${f(-s * 0.14)} l${f(d * s * 0.03)} ${f(s * 0.06)} Z`
  let crew = ''
  let heads = ''
  // Ruderer in Paaren hintereinander, alle im selben Schlag vorgebeugt; die Paddel tauchen schräg ins Wasser
  const n = Math.max(5, Math.round(len / (s * 0.42)))
  const pull = r() < 0.5
  const mx = x0 + (d * len) / 2
  for (let k = 1; k < n; k++) {
    const rx = x0 + (d * k * len) / n
    if (Math.abs(rx - mx) < s * 0.25) continue
    const lean = pull ? s * 0.1 : -s * 0.04
    const sh = { x: rx + d * lean, y: y - s * 0.42 }
    crew += `M${f(rx)} ${f(y - s * 0.16)} L${f(sh.x)} ${f(sh.y)}`
    crew += `M${f(sh.x)} ${f(sh.y + s * 0.06)} L${f(rx + d * s * (pull ? -0.04 : 0.16))} ${f(y - s * 0.24)}`
    crew += `M${f(rx + d * s * (pull ? 0.02 : 0.22))} ${f(y - s * 0.34)} L${f(rx + d * s * (pull ? -0.2 : 0.02))} ${f(y + s * 0.08)}`
    heads += circle(sh.x + d * s * 0.03, sh.y - s * 0.09, s * 0.085)
  }
  // Trommler sitzt mittschiffs vor der roten Trommel, ein Arm erhoben; vorn der Steuermann steht am Heck
  const drum = `M${f(mx - s * 0.1)} ${f(y - s * 0.14)} V${f(y - s * 0.36)} H${f(mx + s * 0.1)} V${f(y - s * 0.14)} Z`
  crew += `M${f(mx - d * s * 0.2)} ${f(y - s * 0.16)} V${f(y - s * 0.46)} l${f(d * s * 0.14)} ${f(-s * 0.1)} M${f(x0 + d * s * 0.12)} ${f(y - s * 0.14)} L${f(x0 + d * s * 0.12)} ${f(y - s * 0.62)} M${f(x0 + d * s * 0.12)} ${f(y - s * 0.5)} L${f(x0 - d * s * 0.22)} ${f(y + s * 0.04)}`
  heads += circle(mx - d * s * 0.2, y - s * 0.55, s * 0.085) + circle(x0 + d * s * 0.12, y - s * 0.71, s * 0.085)
  return { hull, red, gold, crew, heads, drum }
}

/**
 * HSK 5, Rolle 15, Der Podcast geht live: Drachenbootfest (端午) im Juni, auf dem Kanal rennen die langen Boote mit
 * Trommlern, am anderen Ufer Häuser mit Beifuß an den Türen, Weiden, eine Tribüne mit roten Bändern. Unten Zuschauer
 * mit Handys auf Stativen und Ringlichtern, ein Zongzi-Stand
 */
function drachenboot(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.3 + r() * 120, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.36, top: 0.2, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const yb = H * 0.36
  const y0 = H * 0.48
  // anderes Ufer: Häuser mit weißen Wänden, grauen Dächern, Beifuß an den Türen, Tribüne in der Mitte
  const t = newTown()
  const trees = newTrees()
  const sx = between(c, W * 0.5)
  const zones: [number, number][] = [[sx, H * 0.36]]
  let ai = ''
  let kind = Math.floor(r() * 4)
  for (let x = -H * 0.04 + r() * 30; x < W + 20; ) {
    if (inZone(x, zones) || inZone(x + H * 0.1, zones)) {
      x += H * 0.04
      continue
    }
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n && !inZone(x + H * 0.2, zones); k++) {
      kind = (kind + 1 + Math.floor(r() * 2)) % 4
      const w = H * (0.12 + r() * 0.08)
      const h = H * (0.065 + r() * 0.03)
      if (kind === 0) {
        t.body += rect(x, yb - h, w, h)
        t.roof += `M${f(x - H * 0.006)} ${f(yb - h)} L${f(x + w * 0.1)} ${f(yb - h - H * 0.022)} H${f(x + w * 0.9)} L${f(x + w + H * 0.006)} ${f(yb - h)} Z`
        t.win += rect(x + w * 0.15, yb - h * 0.75, w * 0.2, h * 0.3)
      } else if (kind === 1) {
        const fw = fireWall(x, yb, w, h, H)
        t.body += fw.wall
        t.roof += fw.caps
        t.win += rect(x + w * 0.6, yb - h * 0.7, w * 0.18, h * 0.25)
      } else if (kind === 2) {
        t.body += rect(x, yb - h * 1.4, w, h * 1.4)
        t.roof += roof(x + w / 2, yb - h * 1.4 + H * 0.004, w * 1.15, H * 0.026) + rect(x - H * 0.004, yb - h * 0.75, w + H * 0.008, H * 0.005)
        for (let q = x + w * 0.1; q < x + w * 0.85; q += w * 0.2) t.win += rect(q, yb - h * 1.3, w * 0.1, h * 0.3)
      } else house(t, x, yb, w, h * 1.9, H, r, 'balkon', 'flach', false, 0.04)
      // Tür mit zwei Bündeln Beifuß
      const dx = x + w * 0.42
      t.trim += rect(dx, yb - h * 0.45, w * 0.14, h * 0.45)
      ai += `M${f(dx - H * 0.004)} ${f(yb - h * 0.45)} l${f(-H * 0.003)} ${f(H * 0.02)} l${f(H * 0.006)} 0 Z M${f(dx + w * 0.14 + H * 0.004)} ${f(yb - h * 0.45)} l${f(-H * 0.003)} ${f(H * 0.02)} l${f(H * 0.006)} 0 Z`
      x += w + H * 0.004
    }
    plant(trees, 'weide', x + H * 0.05, yb + H * 0.002, H * (0.15 + r() * 0.04), r)
    x += H * 0.11
  }
  // Tribüne: lange offene Halle mit roten Bändern, Wimpel
  const th = hall(sx - H * 0.3, yb, H * 0.6, H * 0.08, H, r)
  t.body += th.body
  t.roof += th.roofs
  t.red += th.cols + rect(sx - H * 0.28, yb - H * 0.066, H * 0.56, H * 0.012)
  drawTown(c, t)
  add(out, 'leaf', ai)
  drawTrees(c, trees)
  // der Kanal mit den Bahnen
  add(out, 'water', `M-20 ${f(yb)} H${f(W + 20)} V${f(y0 + H * 0.06)} H-20 Z`)
  let buoys = ''
  for (const ly of [yb + H * 0.06, y0 + H * 0.012]) for (let x = 6; x < W; x += H * 0.05) buoys += circle(x, ly, 1.2)
  add(out, 'ripple', `M0 ${f(yb + H * 0.012)} H${f(W)}`)
  add(out, 'accent', buoys)
  // Boote: zwei hinten kleiner, zwei vorn größer, versetzt
  let nb = 0
  const lanes = [
    [yb + H * 0.052, H * 0.075, H * 0.6],
    [y0 + H * 0.004, H * 0.1, H * 0.8],
  ] as const
  lanes.forEach(([ly, s, len], li) => {
    let bx = -len * 0.1 + r() * H * 0.3 + li * H * 0.5
    while (bx < W) {
      const b = dragonBoat(bx, ly, len, s, 1, r)
      add(out, ++nb % 2 ? 'glow' : 'arch', b.hull)
      add(out, 'accent', b.red + b.drum)
      add(out, 'glow', b.gold)
      add(out, 'ink', b.crew)
      add(out, 'inkfill', b.heads)
      bx += len + H * (0.6 + r() * 0.7)
    }
  })
  base(c, 0.5)
  lowSpots(c, 130 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 3, 1])
    const y = H * 0.975
    if (k === 0) {
      // Handy auf dem Stativ mit Ringlicht, dahinter jemand, der live spricht
      add(out, 'ink', `M${f(x)} ${f(y - H * 0.13)} L${f(x - H * 0.03)} ${f(y)} M${f(x)} ${f(y - H * 0.13)} L${f(x + H * 0.03)} ${f(y)} M${f(x)} ${f(y - H * 0.13)} V${f(y)}`)
      add(out, 'halo', circle(x, y - H * 0.15, H * 0.03))
      add(out, 'glow', `M${f(x - H * 0.03)} ${f(y - H * 0.15)} a${f(H * 0.03)} ${f(H * 0.03)} 0 1 0 ${f(H * 0.06)} 0 a${f(H * 0.03)} ${f(H * 0.03)} 0 1 0 ${f(-H * 0.06)} 0 Z M${f(x - H * 0.022)} ${f(y - H * 0.15)} a${f(H * 0.022)} ${f(H * 0.022)} 0 1 1 ${f(H * 0.044)} 0 a${f(H * 0.022)} ${f(H * 0.022)} 0 1 1 ${f(-H * 0.044)} 0 Z`)
      add(out, 'inkfill', rect(x - H * 0.008, y - H * 0.164, H * 0.016, H * 0.028))
      person(c, x + H * 0.08, H * 0.12, -1, 'schau')
    } else if (k === 1) {
      // Zongzi-Stand: Dampftopf, grüne Päckchen
      const st = stall(x - H * 0.1, y, H * 0.18)
      add(out, 'ink', st.frame)
      add(out, 'accent', st.stripes)
      add(out, 'wall', st.plain)
      let z = ''
      for (let q = 0; q < 5; q++) z += `M${f(x - H * 0.08 + q * H * 0.03)} ${f(y - H * 0.072)} l${f(H * 0.012)} ${f(-H * 0.022)} l${f(H * 0.012)} ${f(H * 0.022)} Z`
      add(out, 'leaf', z)
      person(c, x + H * 0.12, H * 0.12, -1, 'schau')
    } else if (k === 2) {
      // Zuschauer jubeln mit Handys
      for (const dx of [-H * 0.04, H * 0.03, H * 0.09]) {
        const hand = person(c, x + dx, H * (0.11 + r() * 0.02), 1, 'jubel')
        add(out, 'inkfill', rect(hand.x - H * 0.006, hand.y - H * 0.02, H * 0.012, H * 0.02))
      }
    } else {
      // Kind mit Duftsäckchen (香囊) an der Hand der Mutter
      person(c, x - H * 0.03, H * 0.12, 1, 'geh')
      const hand = person(c, x + H * 0.03, H * 0.08, 1, 'geh')
      add(out, 'accent', `M${f(hand.x)} ${f(hand.y)} v${f(H * 0.01)} l${f(-H * 0.01)} ${f(H * 0.012)} l${f(H * 0.01)} ${f(H * 0.012)} l${f(H * 0.01)} ${f(-H * 0.012)} Z`)
    }
  })
  edges(c, 'weide')
}

/** Gardenienbusch (栀子): dunkle runde Blätterballen, darauf weiße Blüten; Boden bei y */
function gardenia(t: Trees, x: number, y: number, w: number, r: () => number) {
  const h = w * 0.45
  t.crown += `M${f(x - w / 2)} ${f(y)} Q${f(x - w / 2)} ${f(y - h)} ${f(x)} ${f(y - h)} Q${f(x + w / 2)} ${f(y - h)} ${f(x + w / 2)} ${f(y)} Z`
  for (let k = 0; k < 6; k++) t.white += circle(x + (r() - 0.5) * w * 0.8, y - h * (0.3 + r() * 0.6), w * 0.06)
}

/**
 * HSK 5, Rolle 16, Bewerbung für Hamburg: Juni auf dem Campus, vor den Wohnheimen mit roten Spruchbändern an den
 * Fenstern liegt der Flohmarkt der Absolventen auf Decken: Räder, Bücherstapel, Ventilatoren; Gardenien blühen. Unten
 * wird gehandelt, jemand schiebt ein Rad weg, Kartons mit Büchern
 */
function flohmarkt(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.45 + r() * 120, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.26, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const yb = y0 - H * 0.07
  farBlocks(c, yb, 0.06, 0.12)
  // Wohnheime und Lehrgebäude, an manchen hängen rote Spruchbänder quer über die Fenster
  const t = newTown()
  const trees = newTrees()
  const styles: FacadeStyle[] = ['balkon', 'raster', 'paar', 'treppe', 'band']
  const tops: TopKind[] = ['ziegel', 'flach', 'haus', 'flach', 'staffel']
  let si = Math.floor(r() * 5)
  let gi = 0
  for (let x = -H * 0.06 + r() * 30; x < W + 20; gi++) {
    const n = 2 + Math.floor(r() * 2)
    for (let k = 0; k < n; k++) {
      const w = H * (0.13 + r() * 0.12)
      const h = H * (0.1 + r() * 0.07)
      house(t, x, yb, w, h, H, r, styles[si % 5], tops[si % 5], false, 0.05)
      if ((si + gi) % 2 === 0) t.red += rect(x + w * 0.1, yb - h * (0.4 + r() * 0.3), w * 0.8, H * 0.014)
      si++
      x += w + H * 0.006
    }
    const gap = H * (0.1 + r() * 0.1)
    plant(trees, gi % 2 ? 'schnur' : 'weide', x + gap / 2, yb + H * 0.002, H * (0.14 + r() * 0.04), r)
    x += gap
  }
  drawTown(c, t)
  drawTrees(c, trees)
  // vorn der Platz mit Decken, Waren, Verkäufern; Gardenien in Kübeln am Rand
  add(out, 'ground', rect(-10, yb, W + 20, y0 - yb))
  const front = newTrees()
  const mats = { accent: '', glow: '', leaf: '', roof: '' }
  let goods = ''
  let books = ''
  let body = ''
  let heads = ''
  let mi = Math.floor(r() * 4)
  for (let x = 10 + r() * 30; x < W - 10; ) {
    if (r() < 0.15) {
      gardenia(front, x + H * 0.05, y0 - H * 0.004, H * 0.1, r)
      x += H * 0.12
      continue
    }
    const mw = H * (0.12 + r() * 0.05)
    const my = y0 - H * (0.008 + r() * 0.035)
    const col = (['accent', 'glow', 'leaf', 'roof'] as const)[mi++ % 4]
    mats[col] += `M${f(x)} ${f(my)} L${f(x + H * 0.012)} ${f(my - H * 0.012)} H${f(x + mw + H * 0.012)} L${f(x + mw)} ${f(my)} Z`
    // Ware: Rad, Ventilator, Bücherstapel, Lampe
    const ware = Math.floor(r() * 4)
    const wx = x + mw * 0.3
    if (ware === 0) goods += bicycle(wx - H * 0.01, my - H * 0.008, H * 0.026)
    else if (ware === 1) goods += `M${f(wx + H * 0.015)} ${f(my - H * 0.008)} v${f(-H * 0.03)}` + circle(wx + H * 0.015, my - H * 0.05, H * 0.017)
    else if (ware === 2) for (let q = 0; q < 3; q++) books += rect(wx + q * H * 0.003, my - H * (0.018 + q * 0.009), H * 0.03, H * 0.009)
    else goods += `M${f(wx)} ${f(my - H * 0.008)} h${f(H * 0.018)} M${f(wx + H * 0.009)} ${f(my - H * 0.008)} l${f(H * 0.012)} ${f(-H * 0.03)} l${f(H * 0.012)} ${f(H * 0.006)}`
    const p = figure(x + mw * 0.8, my - H * 0.006, H * 0.05, -1, 'sitz')
    body += p.body
    heads += p.head
    if (r() < 0.5) {
      const q = figure(x + mw * 0.45, my + H * 0.02, H * 0.064, 1, 'schau')
      body += q.body
      heads += q.head
    }
    x += mw + H * (0.03 + r() * 0.06)
  }
  for (const k of ['accent', 'glow', 'leaf', 'roof'] as const) add(out, k, mats[k])
  add(out, 'wall', books)
  add(out, 'ink', goods + body)
  add(out, 'inkfill', heads)
  drawTrees(c, front)
  base(c)
  lowSpots(c, 130 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 3, 1])
    const y = H * 0.975
    if (k === 0) {
      // Decke mit Büchern und Ventilator, ein Käufer feilscht
      add(out, 'accent', `M${f(x - H * 0.12)} ${f(y)} l${f(H * 0.02)} ${f(-H * 0.025)} h${f(H * 0.18)} l${f(-H * 0.02)} ${f(H * 0.025)} Z`)
      for (let q = 0; q < 4; q++) add(out, 'wall', rect(x - H * 0.08 + q * H * 0.003, y - H * (0.035 + q * 0.012), H * 0.05, H * 0.012))
      add(out, 'ink', `M${f(x + H * 0.03)} ${f(y - H * 0.02)} v${f(-H * 0.04)}` + circle(x + H * 0.03, y - H * 0.08, H * 0.022))
      person(c, x - H * 0.16, H * 0.09, 1, 'sitz')
      person(c, x + H * 0.11, H * 0.12, -1, 'schau')
    } else if (k === 1) {
      // jemand schiebt das gekaufte Rad weg
      add(out, 'ink', bicycle(x - H * 0.02, y, H * 0.05))
      person(c, x - H * 0.05, H * 0.12, 1, 'schieb')
    } else if (k === 2) {
      // Kartons mit Büchern, Pappschild
      add(out, 'roof', rect(x - H * 0.06, y - H * 0.05, H * 0.06, H * 0.05) + rect(x + H * 0.005, y - H * 0.04, H * 0.05, H * 0.04))
      add(out, 'wall', rect(x - H * 0.04, y - H * 0.11, H * 0.06, H * 0.04))
      add(out, 'ink', `M${f(x - H * 0.01)} ${f(y - H * 0.07)} V${f(y - H * 0.05)}`)
      person(c, x + H * 0.1, H * 0.12, -1, 'trag')
    } else {
      // zwei Absolventen verabschieden sich
      person(c, x - H * 0.03, H * 0.12, 1, 'steh')
      person(c, x + H * 0.04, H * 0.115, -1, 'jubel')
    }
  })
  edges(c, 'schnur')
}

export const DRAW_HSK5_2: Record<Scene, (c: Ctx) => void> = {
  morgengymnastik,
  birnbluete,
  heilkunde,
  yamen,
  olympiapark,
  akademie,
  drachenboot,
  flohmarkt,
}

/** Kleines Bild der Rollen 9–16 für „Alle Rollen“; false, wenn `kind` nicht hierher gehört */
export function miniHsk5_2(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  const one = () => 0.5
  switch (kind as Scene) {
    case 'morgengymnastik': {
      hills2(0.66, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'arch', rect(4, H * 0.7 - 14, 30, 14) + rect(36, H * 0.7 - 10, 26, 10))
      add(out, 'ground', `M-2 ${f(H * 0.7)} H${f(k.W + 2)} V${f(H + 2)} H-2 Z`)
      add(out, 'accent', rect(-2, H * 0.84, k.W + 4, 2.5) + `M66 ${f(H * 0.4)} q4 -1 8 0 v4 q-4 -1 -8 0 Z`)
      add(out, 'ink', `M66 ${f(H * 0.86)} V${f(H * 0.38)}`)
      let b = ''
      for (let x = 10; x < 60; x += 6) b += figure(x, H * 0.82, 7, 1, 'jubel').body
      add(out, 'ink', b)
      return true
    }
    case 'birnbluete': {
      hills2(0.7, 'sanft', 0.36, [50, 70], [-8, 6])
      ground(0.84)
      const t = newTrees()
      for (const x of [10, 24, 38]) pearTree(t, x, H * 0.84, 18, one)
      add(out, 'arch', t.under)
      add(out, 'ink', t.trunk)
      add(out, 'snow', t.white)
      const tn = tunnel(50, H * 0.84, 24, 6)
      add(out, 'wall', tn.skin)
      return true
    }
    case 'heilkunde': {
      hills2(0.72, 'sanft', 0.42, [50, 70], [-8, 6])
      add(out, 'arch', rect(12, H * 0.82 - 20, 26, 20) + rect(2, H * 0.82 - 12, 10, 12) + rect(38, H * 0.82 - 12, 10, 12))
      add(out, 'roof', roof(25, H * 0.82 - 19, 32, 6) + roof(25, H * 0.82 - 25, 20, 5))
      add(out, 'accent', rect(54, H * 0.82 - 6, 16, 2))
      add(out, 'wall', rect(54, H * 0.82 - 9, 16, 8))
      ground(0.82)
      add(out, 'ink', 'M8 4 l-2 7 M30 2 l-2 7 M52 6 l-2 7 M70 3 l-2 7')
      return true
    }
    case 'yamen': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'arch', rect(20, H * 0.82 - 10, 30, 10))
      add(out, 'roof', roof(35, H * 0.82 - 9, 40, 9))
      add(out, 'accent', rect(26, H * 0.82 - 8, 5, 8) + rect(33, H * 0.82 - 8, 5, 8) + rect(40, H * 0.82 - 8, 5, 8))
      add(out, 'accent', `M58 ${f(H * 0.82 - 10)} q5 -3 10 0 v7 q-5 3 -10 0 Z`)
      add(out, 'ink', `M56 ${f(H * 0.82)} V${f(H * 0.82 - 14)} M70 ${f(H * 0.82)} V${f(H * 0.82 - 14)} M55 ${f(H * 0.82 - 14)} H71`)
      ground(0.82)
      return true
    }
    case 'olympiapark': {
      hills2(0.72, 'sanft', 0.42, [50, 70], [-8, 6])
      const ll = linglong(16, H * 0.84, 34)
      add(out, 'arch', ll.shaft)
      add(out, 'roof', ll.plates)
      const cg = congress(30, H * 0.84, 40, 8)
      add(out, 'arch', cg.body)
      add(out, 'roof', cg.wave)
      ground(0.84)
      return true
    }
    case 'akademie': {
      hills2(0.72, 'sanft', 0.26, [40, 60], [-8, 6])
      const fw = fireWall(4, H * 0.78, 22, 8, 20)
      add(out, 'wall', fw.wall)
      add(out, 'roof', fw.caps + roof(42, H * 0.78 - 8, 30, 8))
      add(out, 'arch', rect(30, H * 0.78 - 8, 24, 8))
      add(out, 'accent', pavilion(60, H * 0.42, 9))
      ground(0.78, true)
      add(out, 'leaf', `M10 ${f(H * 0.92)} Q40 ${f(H * 0.84)} 70 ${f(H * 0.92)} Z`)
      return true
    }
    case 'drachenboot': {
      hills2(0.6, 'sanft', 0.36, [50, 70], [-8, 6])
      ground(0.64, true)
      const b = dragonBoat(6, H * 0.86, 58, 12, 1, one)
      add(out, 'arch', b.hull)
      add(out, 'accent', b.red)
      add(out, 'ink', b.crew)
      add(out, 'inkfill', b.heads)
      return true
    }
    case 'flohmarkt': {
      hills2(0.66, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'arch', rect(4, H * 0.7 - 16, 26, 16) + rect(32, H * 0.7 - 12, 24, 12))
      add(out, 'accent', rect(7, H * 0.7 - 10, 20, 2.4) + rect(35, H * 0.7 - 8, 18, 2.4))
      ground(0.7)
      add(out, 'glow', `M8 ${f(H * 0.9)} l3 -3 h16 l-3 3 Z`)
      add(out, 'leaf', `M34 ${f(H * 0.9)} l3 -3 h16 l-3 3 Z`)
      add(out, 'ink', bicycle(12, H * 0.87, 4))
      return true
    }
  }
  return false
}
