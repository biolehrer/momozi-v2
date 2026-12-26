// Landschaften der HSK-5-Rollen 9–16 (Lenas viertes Jahr, April bis Juni), gezeichnet mit dem Werkzeugkasten aus ink.ts
// und den Häuserreihen aus scenery-hsk4.ts; Liste, Zusammenführung und Regeln in scenery-hsk5.ts. Aufbau wie dort: oben
// Himmel und Hauptmotiv auf einer gemeinsamen Grundlinie, in der Mitte Nebel und Hügel für die Stationen, unten ein
// schmaler Streifen mit Menschen zwischen den Stationen.

import {
  add,
  foreBank,
  type ForeKind,
  bamboo,
  between,
  bicycle,
  circle,
  crestAt,
  type Ctx,
  type InkShape,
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
import { drawTown, facade, house, type MiniKit, newTown, type Town } from './scenery-hsk4'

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

/** gemeinsamer Unterbau: Nebel über der Grundlinie, Hügel für die Stationen, Boden; mit `fore` ein eigener Vordergrund */
function base(c: Ctx, mistY = 0.47, fore?: ForeKind) {
  mist(c, mistY, 0.15)
  if (fore) return foreBank(c, fore)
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

/** Gitterfenster: Fläche mit Sprossenkreuz */
function lattice(t: Town, x: number, y: number, w: number, h: number) {
  t.win += rect(x, y, w, h)
  t.trim += rect(x + w / 2 - 0.4, y, 0.8, h) + rect(x, y + h / 2 - 0.4, w, 0.8)
}

/** Eingang: Glastür mit Mittelpfosten, Vordach, Stufe */
function porch(t: Town, cx: number, y: number, w: number, H: number) {
  t.lit += rect(cx - w * 0.32, y - H * 0.032, w * 0.64, H * 0.032)
  t.trim += rect(cx - 0.6, y - H * 0.032, 1.2, H * 0.032) + rect(cx - w / 2, y - H * 0.04, w, H * 0.007)
  t.body += rect(cx - w * 0.6, y - H * 0.005, w * 1.2, H * 0.005)
}

/** rotes Schild mit hellen Schriftzeichen, auf Wunsch auf zwei Stützen */
function signBoard(t: Town, cx: number, y: number, w: number, H: number, n: number, posts = false) {
  t.red += rect(cx - w / 2, y - H * 0.02, w, H * 0.02)
  const cw = (w * 0.84) / n
  for (let q = 0; q < n; q++) t.lit += rect(cx - w * 0.42 + q * cw + cw * 0.2, y - H * 0.015, cw * 0.6, H * 0.01)
  if (posts) t.trim += rect(cx - w * 0.3, y, 1, H * 0.01) + rect(cx + w * 0.3 - 1, y, 1, H * 0.01)
}

/** Klimageräte an der Wand, neben Fenstern */
function acUnits(t: Town, xs: number[], ys: number[], H: number) {
  for (let q = 0; q < xs.length; q++) t.win += rect(xs[q], ys[q], H * 0.014, H * 0.01) + rect(xs[q] + H * 0.003, ys[q] + H * 0.003, H * 0.004, H * 0.004)
}

/** Ziegeldach mit Traufe und aufgebogenen Firstenden über der Breite w */
function tileRoof(t: Town, x: number, top: number, w: number, H: number, rh = H * 0.03) {
  const e = H * 0.01
  t.roof += `M${f(x - e)} ${f(top)} Q${f(x + w * 0.06)} ${f(top - rh * 0.3)} ${f(x + w * 0.1)} ${f(top - rh)} H${f(x + w * 0.9)} Q${f(x + w * 0.94)} ${f(top - rh * 0.3)} ${f(x + w + e)} ${f(top)} Z`
  t.trim += rect(x + w * 0.08, top - rh - H * 0.006, w * 0.84, H * 0.006)
  t.trim += `M${f(x + w * 0.08)} ${f(top - rh - H * 0.006)} l${f(-H * 0.008)} ${f(-H * 0.008)} l${f(H * 0.004)} ${f(H * 0.008)} Z M${f(x + w * 0.92)} ${f(top - rh - H * 0.006)} l${f(H * 0.008)} ${f(-H * 0.008)} l${f(-H * 0.004)} ${f(H * 0.008)} Z`
}

/** neuere Bauten in Stadt und Hochschule, jeder mit eigenen Kleinteilen */
type Bau = 'lehr' | 'wohnheim' | 'kantine' | 'turnhalle' | 'altbau' | 'labor' | 'laden' | 'kolonnade' | 'hoch'

/** zeichnet einen Bau der Breite w auf die Grundlinie y */
function bau(t: Town, k: Bau, x: number, y: number, w: number, H: number, r: () => number) {
  if (k === 'lehr') {
    // Lehrgebäude: Fensterraster, Treppenhausrisalit mit schmalen Fenstern, Vordach, Schild auf dem Dach
    const h = H * (0.15 + r() * 0.03)
    const bw = H * 0.06
    const bx = x + w * (0.3 + r() * 0.3) - bw / 2
    t.body += rect(x, y - h, w, h)
    facade(t, x, y - h, bx - x, h - H * 0.04, H, r, 'raster', 0.05)
    facade(t, bx + bw, y - h, x + w - bx - bw, h - H * 0.04, H, r, 'raster', 0.05)
    for (let q = x + H * 0.012; q < x + w - H * 0.03; q += H * 0.04) if (q + H * 0.03 < bx || q > bx + bw) t.win += rect(q, y - H * 0.032, H * 0.024, H * 0.022)
    t.body += rect(bx, y - h - H * 0.03, bw, h + H * 0.03)
    for (let fy = y - h - H * 0.02; fy < y - H * 0.06; fy += H * 0.03) t.win += rect(bx + bw * 0.32, fy, bw * 0.36, H * 0.018)
    t.trim += rect(x - H * 0.003, y - h - H * 0.004, w + H * 0.006, H * 0.004) + rect(bx - H * 0.003, y - h - H * 0.034, bw + H * 0.006, H * 0.004)
    porch(t, bx + bw / 2, y, bw * 1.3, H)
    signBoard(t, x + w * (bx - x > w / 2 ? 0.25 : 0.75), y - h - H * 0.012, w * 0.3, H, 4, true)
  } else if (k === 'wohnheim') {
    // Wohnheim: Balkone je Stockwerk, Wäsche, Klimageräte, Treppenhaus mit Aufbau
    const fh = H * 0.032
    const floors = 5 + Math.floor(r() * 2)
    const h = floors * fh + H * 0.01
    t.body += rect(x, y - h, w, h)
    const cols = Math.max(2, Math.floor(w / (H * 0.045)))
    const cw = w / cols
    const ax: number[] = []
    const ay: number[] = []
    for (let i = 0; i < floors; i++) {
      const fy = y - h + H * 0.008 + i * fh
      t.trim += rect(x + w * 0.02, fy + fh * 0.62, w * 0.96, fh * 0.12)
      for (let q = 0; q < cols; q++) {
        const wx = x + q * cw + cw * 0.22
        if (r() < 0.12) t.lit += rect(wx, fy + fh * 0.1, cw * 0.56, fh * 0.48)
        else t.win += rect(wx, fy + fh * 0.1, cw * 0.56, fh * 0.48)
        if (r() < 0.22) (r() < 0.5 ? (t.red += rect(wx + cw * 0.1, fy + fh * 0.74, cw * 0.12, fh * 0.22)) : (t.lit += rect(wx + cw * 0.3, fy + fh * 0.74, cw * 0.14, fh * 0.2)))
        if (r() < 0.14) {
          ax.push(wx + cw * 0.6)
          ay.push(fy + fh * 0.2)
        }
      }
    }
    acUnits(t, ax, ay, H)
    const sx = x + w * (0.2 + r() * 0.6)
    t.body += rect(sx - H * 0.02, y - h - H * 0.026, H * 0.04, H * 0.026)
    t.trim += rect(sx - H * 0.023, y - h - H * 0.029, H * 0.046, H * 0.004) + rect(x - H * 0.003, y - h - H * 0.004, w + H * 0.006, H * 0.004)
    porch(t, sx, y, H * 0.05, H)
  } else if (k === 'kantine') {
    // Kantine: Glasband unten, Fenster oben, flaches Ziegeldach, großes Schild, Lüfter
    const h = H * 0.09
    t.body += rect(x, y - h, w, h)
    t.lit += rect(x + w * 0.05, y - H * 0.036, w * 0.9, H * 0.03)
    for (let q = x + w * 0.05; q <= x + w * 0.951; q += w * 0.075) t.trim += rect(q - 0.5, y - H * 0.036, 1, H * 0.03)
    for (let q = x + w * 0.08; q < x + w * 0.9; q += w * 0.1) lattice(t, q, y - h + H * 0.014, w * 0.06, H * 0.026)
    t.trim += rect(x - H * 0.004, y - H * 0.044, w + H * 0.008, H * 0.006)
    tileRoof(t, x, y - h, w, H, H * 0.026)
    signBoard(t, x + w / 2, y - H * 0.048, Math.min(w * 0.5, H * 0.12), H, 3)
    t.body += rect(x + w * 0.18, y - h - H * 0.04, H * 0.012, H * 0.016) + rect(x + w * 0.74, y - h - H * 0.04, H * 0.012, H * 0.016)
  } else if (k === 'turnhalle') {
    // Turnhalle: Tonnendach mit Rippen, Oberlichtband, großes Tor
    const h = H * 0.07
    const rh = H * 0.045
    t.body += `M${f(x)} ${f(y)} V${f(y - h)} Q${f(x + w / 2)} ${f(y - h - rh * 2)} ${f(x + w)} ${f(y - h)} V${f(y)} Z`
    for (let q = 1; q < 6; q++) {
      const qx = x + (q * w) / 6
      const tt = q / 6
      t.trim += rect(qx - 0.5, y - h - rh * 4 * tt * (1 - tt), 1, rh * 4 * tt * (1 - tt))
    }
    t.win += rect(x + w * 0.06, y - h + H * 0.008, w * 0.88, H * 0.014)
    for (let q = x + w * 0.06; q < x + w * 0.94; q += w * 0.08) t.trim += rect(q, y - h + H * 0.008, 1, H * 0.014)
    t.trim += rect(x + w * 0.38, y - H * 0.04, w * 0.24, H * 0.04)
    for (let q = 0; q < 4; q++) t.win += rect(x + w * 0.39, y - H * 0.037 + q * H * 0.009, w * 0.22, H * 0.004)
    signBoard(t, x + w * 0.5, y - H * 0.044, w * 0.22, H, 3)
  } else if (k === 'altbau') {
    // älterer Backsteinbau: drei Geschosse, hohe Fenster mit Stürzen, Walmdach, Schornsteine, Giebel über dem Eingang
    const h = H * 0.13
    t.body += rect(x, y - h, w, h)
    const cols = Math.max(3, Math.floor(w / (H * 0.036)))
    const cw = w / cols
    for (let i = 0; i < 3; i++) {
      const fy = y - h + H * 0.012 + i * H * 0.038
      for (let q = 0; q < cols; q++) {
        if (i === 2 && Math.abs(x + q * cw + cw / 2 - x - w / 2) < cw * 0.8) continue
        t.win += rect(x + q * cw + cw * 0.3, fy, cw * 0.4, H * 0.024)
        t.trim += rect(x + q * cw + cw * 0.26, fy - H * 0.004, cw * 0.48, H * 0.004)
      }
    }
    t.trim += rect(x - H * 0.003, y - h + H * 0.044, w + H * 0.006, H * 0.003) + rect(x - H * 0.003, y - h + H * 0.082, w + H * 0.006, H * 0.003)
    t.roof += `M${f(x - H * 0.008)} ${f(y - h)} L${f(x + w * 0.12)} ${f(y - h - H * 0.04)} H${f(x + w * 0.88)} L${f(x + w + H * 0.008)} ${f(y - h)} Z`
    t.body += rect(x + w * 0.22, y - h - H * 0.055, H * 0.014, H * 0.03) + rect(x + w * 0.72, y - h - H * 0.055, H * 0.014, H * 0.03)
    t.body += `M${f(x + w / 2 - H * 0.04)} ${f(y - H * 0.045)} L${f(x + w / 2)} ${f(y - H * 0.065)} L${f(x + w / 2 + H * 0.04)} ${f(y - H * 0.045)} Z`
    t.red += circle(x + w / 2, y - H * 0.052, H * 0.005)
    porch(t, x + w / 2, y, H * 0.05, H)
  } else if (k === 'labor') {
    // Laborbau: Fensterbänder, Staffelgeschoss mit Schüssel, runder Treppenturm
    const h = H * 0.13
    t.body += rect(x, y - h, w, h)
    for (let fy = y - h + H * 0.014; fy < y - H * 0.03; fy += H * 0.032) {
      t.win += rect(x + w * 0.06, fy, w * 0.62, H * 0.014)
      for (let q = x + w * 0.06; q < x + w * 0.68; q += H * 0.03) t.trim += rect(q, fy, 0.8, H * 0.014)
    }
    const tx = x + w * 0.84
    t.body += rect(tx - H * 0.022, y - h - H * 0.02, H * 0.044, h + H * 0.02) + circle(tx, y - h - H * 0.02, H * 0.022)
    for (let fy = y - h + H * 0.006; fy < y - H * 0.04; fy += H * 0.024) t.win += rect(tx - H * 0.004, fy, H * 0.008, H * 0.014)
    t.body += rect(x + w * 0.1, y - h - H * 0.024, w * 0.4, H * 0.024)
    t.trim += rect(x + w * 0.1 - H * 0.003, y - h - H * 0.027, w * 0.4 + H * 0.006, H * 0.004) + `M${f(x + w * 0.32)} ${f(y - h - H * 0.024)} l${f(H * 0.006)} ${f(-H * 0.016)}`
    t.win += `M${f(x + w * 0.32 - H * 0.012)} ${f(y - h - H * 0.046)} a${f(H * 0.014)} ${f(H * 0.008)} -30 0 0 ${f(H * 0.028)} ${f(-H * 0.004)} Z`
    porch(t, x + w * 0.4, y, H * 0.06, H)
  } else if (k === 'laden') {
    // Ladenzeile: zwei Geschosse, unten Schaufenster mit Markisen und Schildern, oben Fenster mit Klimageräten
    const h = H * 0.09
    t.body += rect(x, y - h, w, h)
    const n = Math.max(2, Math.round(w / (H * 0.07)))
    const sw = w / n
    const ax: number[] = []
    const ay: number[] = []
    for (let q = 0; q < n; q++) {
      const sx = x + q * sw
      t.lit += rect(sx + sw * 0.1, y - H * 0.03, sw * 0.8, H * 0.03)
      const red = (q + Math.floor(r() * 2)) % 2 === 0
      const aw = `M${f(sx + sw * 0.06)} ${f(y - H * 0.04)} H${f(sx + sw * 0.94)} L${f(sx + sw)} ${f(y - H * 0.028)} H${f(sx)} Z`
      if (red) t.red += aw
      else t.trim += aw
      t.red += rect(sx + sw * 0.16, y - H * 0.054, sw * 0.68, H * 0.01)
      lattice(t, sx + sw * 0.25, y - h + H * 0.012, sw * 0.5, H * 0.024)
      if (r() < 0.6) {
        ax.push(sx + sw * 0.78)
        ay.push(y - h + H * 0.02)
      }
    }
    acUnits(t, ax, ay, H)
    t.trim += rect(x - H * 0.003, y - h - H * 0.006, w + H * 0.006, H * 0.006)
  } else if (k === 'kolonnade') {
    // Bibliothek: Säulenhalle über Freitreppe, Attika mit Inschrift, flache Kuppel
    const h = H * 0.12
    t.body += rect(x, y - h, w, h) + rect(x - H * 0.01, y - H * 0.012, w + H * 0.02, H * 0.012)
    const n = Math.max(4, Math.floor(w / (H * 0.03)))
    for (let q = 0; q < n; q++) t.win += rect(x + w * 0.06 + (q * w * 0.88) / n + H * 0.006, y - h + H * 0.03, H * 0.012, h - H * 0.045)
    t.trim += rect(x - H * 0.004, y - h + H * 0.022, w + H * 0.008, H * 0.006) + rect(x - H * 0.004, y - h - H * 0.004, w + H * 0.008, H * 0.004)
    t.lit += rect(x + w * 0.3, y - h + H * 0.008, w * 0.4, H * 0.01)
    t.body += `M${f(x + w * 0.35)} ${f(y - h)} Q${f(x + w / 2)} ${f(y - h - H * 0.05)} ${f(x + w * 0.65)} ${f(y - h)} Z`
    t.trim += rect(x + w / 2 - 0.6, y - h - H * 0.05, 1.2, H * 0.014)
  } else {
    // Hochhaus: schmal, hohe Fenster, Krone mit Antenne
    const h = H * (0.24 + r() * 0.06)
    t.body += rect(x, y - h, w, h)
    facade(t, x, y - h + H * 0.02, w, h - H * 0.04, H, r, 'hoch', 0.1)
    t.body += rect(x + w * 0.15, y - h - H * 0.02, w * 0.7, H * 0.02)
    t.trim += rect(x + w / 2 - 0.6, y - h - H * 0.06, 1.2, H * 0.04) + rect(x - H * 0.003, y - h - H * 0.003, w + H * 0.006, H * 0.003)
    porch(t, x + w / 2, y, w * 0.4, H)
  }
}

/** alte Bauten (Dorf, Altstadt, Ufer), jeder mit eigenen Kleinteilen */
type Alt = 'hof' | 'holzladen' | 'wohn' | 'tempel' | 'teehaus' | 'speicher' | 'torhaus'

function altBau(t: Town, k: Alt, x: number, y: number, w: number, H: number, r: () => number) {
  if (k === 'hof') {
    // Hof: Mauer mit Ziegelkappe, Tor mit eigenem Dach und roten Flügeln, dahinter das Dach der Haupthalle und ein Baum
    const mh = H * 0.05
    t.body += rect(x, y - mh, w, mh)
    t.trim += rect(x - H * 0.003, y - mh - H * 0.006, w + H * 0.006, H * 0.006)
    t.roof += roof(x + w * 0.55, y - mh - H * 0.005, w * 0.8, H * 0.04)
    const gx = x + w * (0.15 + r() * 0.15)
    const gw = H * 0.05
    t.body += rect(gx, y - H * 0.07, gw, H * 0.07)
    tileRoof(t, gx, y - H * 0.07, gw, H, H * 0.016)
    t.red += rect(gx + gw * 0.18, y - H * 0.05, gw * 0.64, H * 0.05)
    t.trim += rect(gx + gw / 2 - 0.4, y - H * 0.05, 0.8, H * 0.05)
    t.lit += circle(gx + gw * 0.4, y - H * 0.026, H * 0.0025) + circle(gx + gw * 0.6, y - H * 0.026, H * 0.0025)
    for (let q = gx + gw + H * 0.03; q < x + w - H * 0.04; q += H * 0.05) t.win += rect(q, y - mh * 0.7, H * 0.016, H * 0.016)
  } else if (k === 'holzladen') {
    // zweistöckiges Holzhaus mit Laden: unten Klappläden, oben Galerie mit Geländer, Gitterfenster, Laterne, Schild
    const h = H * 0.11
    t.body += rect(x, y - h, w, h)
    for (let q = x + w * 0.06; q < x + w * 0.94; q += H * 0.012) t.trim += rect(q, y - H * 0.04, 0.8, H * 0.04)
    t.lit += rect(x + w * 0.35, y - H * 0.04, w * 0.3, H * 0.04)
    t.roof += roof(x + w / 2, y - H * 0.046, w * 1.1, H * 0.018)
    t.trim += rect(x, y - H * 0.066, w, H * 0.003)
    for (let q = x + H * 0.004; q < x + w; q += H * 0.008) t.trim += rect(q, y - H * 0.066, 0.7, H * 0.012)
    for (let q = x + w * 0.08; q < x + w * 0.85; q += w * 0.22) lattice(t, q, y - h + H * 0.01, w * 0.14, H * 0.03)
    tileRoof(t, x, y - h, w, H, H * 0.028)
    t.red += rect(x + w * 0.04, y - H * 0.095, H * 0.012, H * 0.04)
    t.red += circle(x + w * 0.9, y - H * 0.03, H * 0.007)
  } else if (k === 'wohn') {
    // Wohnhaus: graue Ziegelwand, Gitterfenster, Tür mit Spruchbändern, Satteldach mit Firstenden, Schornstein
    const h = H * (0.07 + r() * 0.015)
    t.body += rect(x, y - h, w, h)
    lattice(t, x + w * 0.1, y - h * 0.75, w * 0.24, h * 0.4)
    lattice(t, x + w * 0.66, y - h * 0.75, w * 0.24, h * 0.4)
    t.trim += rect(x + w * 0.44, y - h * 0.72, w * 0.14, h * 0.72)
    t.red += rect(x + w * 0.4, y - h * 0.74, w * 0.03, h * 0.6) + rect(x + w * 0.59, y - h * 0.74, w * 0.03, h * 0.6) + rect(x + w * 0.42, y - h * 0.8, w * 0.18, h * 0.05)
    tileRoof(t, x, y - h, w, H, H * 0.03)
    t.body += rect(x + w * 0.76, y - h - H * 0.045, H * 0.012, H * 0.03)
  } else if (k === 'tempel') {
    // kleiner Tempel: rote Wand, gelbe Tafel, zwei Dächer übereinander, Weihrauchkessel davor
    const h = H * 0.08
    t.red += rect(x + w * 0.1, y - h, w * 0.8, h)
    t.body += rect(x, y - H * 0.008, w, H * 0.008)
    t.trim += rect(x + w * 0.4, y - h * 0.62, w * 0.2, h * 0.62)
    lattice(t, x + w * 0.16, y - h * 0.62, w * 0.16, h * 0.34)
    lattice(t, x + w * 0.68, y - h * 0.62, w * 0.16, h * 0.34)
    t.roof += roof(x + w / 2, y - h + H * 0.004, w * 1.16, H * 0.03) + roof(x + w / 2, y - h - H * 0.024, w * 0.7, H * 0.026)
    t.lit += rect(x + w * 0.42, y - h - H * 0.02, w * 0.16, H * 0.012)
    t.trim += `M${f(x + w * 0.5 - H * 0.012)} ${f(y)} l${f(H * 0.004)} ${f(-H * 0.016)} h${f(H * 0.016)} l${f(H * 0.004)} ${f(H * 0.016)} Z`
  } else if (k === 'teehaus') {
    // Teehaus: zwei Geschosse, oben umlaufender Balkon mit Geländer, Laternen unter der Traufe, Wimpel
    const h = H * 0.12
    t.body += rect(x + w * 0.06, y - h, w * 0.88, h)
    t.roof += roof(x + w / 2, y - H * 0.055, w * 1.14, H * 0.022)
    t.trim += rect(x, y - H * 0.074, w, H * 0.003)
    for (let q = x + H * 0.003; q < x + w; q += H * 0.007) t.trim += rect(q, y - H * 0.074, 0.7, H * 0.012)
    for (let q = x + w * 0.14; q < x + w * 0.86; q += w * 0.18) t.win += rect(q, y - h + H * 0.012, w * 0.1, H * 0.034)
    for (let q = x + w * 0.12; q < x + w * 0.86; q += w * 0.25) t.lit += rect(q, y - H * 0.04, w * 0.16, H * 0.03)
    t.roof += roof(x + w / 2, y - h + H * 0.004, w * 1.2, H * 0.036)
    for (const lx of [x + w * 0.08, x + w * 0.92]) {
      t.trim += rect(lx - 0.4, y - H * 0.052, 0.8, H * 0.006)
      t.red += circle(lx, y - H * 0.041, H * 0.006)
    }
  } else if (k === 'speicher') {
    // Speicher auf Steinsockel mit kleinen hohen Luken und Lüftungsreiter auf dem First
    const h = H * 0.1
    t.body += rect(x, y - h, w, h)
    t.trim += rect(x, y - H * 0.02, w, H * 0.003)
    for (let q = x + w * 0.15; q < x + w * 0.85; q += w * 0.24) t.win += rect(q, y - h + H * 0.02, H * 0.012, H * 0.02)
    t.trim += rect(x + w * 0.42, y - H * 0.05, w * 0.16, H * 0.05)
    tileRoof(t, x, y - h, w, H, H * 0.03)
    t.body += rect(x + w * 0.4, y - h - H * 0.05, w * 0.2, H * 0.014)
    t.roof += roof(x + w / 2, y - h - H * 0.05 + H * 0.002, w * 0.3, H * 0.012)
  } else {
    // Torhaus über der Gasse: Bogen, darüber ein Stockwerk mit Fenstern und Dach, Tafel
    const h = H * 0.12
    t.body += `M${f(x)} ${f(y)} V${f(y - h)} H${f(x + w)} V${f(y)} H${f(x + w * 0.68)} V${f(y - H * 0.04)} A${f(w * 0.18)} ${f(w * 0.18)} 0 0 0 ${f(x + w * 0.32)} ${f(y - H * 0.04)} V${f(y)} Z`
    for (let q = x + w * 0.15; q < x + w * 0.85; q += w * 0.25) lattice(t, q, y - h + H * 0.014, w * 0.14, H * 0.026)
    t.lit += rect(x + w * 0.36, y - H * 0.07, w * 0.28, H * 0.012)
    tileRoof(t, x, y - h, w, H, H * 0.032)
  }
}

/**
 * HSK 5, Rolle 9, Lenas frecher Schüler: Aprilmorgen an der Mittelschule. In der Mitte das große Lehrgebäude mit Uhr und
 * rotem Schriftband, davor die überdachte Tribüne mit Spruchband, auf der die Lehrerin vorturnt, daneben der Fahnenmast;
 * auf dem Sportplatz steht die Schule in vier Reihen zur Morgengymnastik, alle Arme oben, einer tanzt aus der Reihe.
 * Links das Schultor mit Wachhäuschen, Kantine und Turnhalle, rechts Klassenhaus mit Balkonen, Fahrradschuppen und
 * Wohnheim; Pappeln und junge Bäume. Unten Eltern auf E-Rollern am Tor, Kinder mit Ranzen
 */
function morgengymnastik(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.08 + r() * 60, 0.09)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const yb = y0 - H * 0.11
  farBlocks(c, yb, 0.08, 0.14)
  const cx = between(c, W * 0.5)
  const fw = Math.min(H * 0.95, W * 0.3)
  const t = newTown()
  const trees = newTrees()
  // das Lehrgebäude: Flügel mit Fensterreihen, Mittelbau höher, oben Uhr und rotes Schriftband auf Stützen
  const mw = fw * 1.5
  house(t, cx - mw / 2, yb, mw * 0.36, H * 0.17, H, r, 'raster', 'flach', false, 0.05)
  house(t, cx + mw * 0.14, yb, mw * 0.36, H * 0.17, H, r, 'balkon', 'flach', false, 0.05)
  house(t, cx - mw * 0.14, yb, mw * 0.28, H * 0.23, H, r, 'band', 'flach', false, 0.03)
  t.trim += rect(cx - mw * 0.14, yb - H * 0.23, mw * 0.28, H * 0.008)
  t.win += circle(cx, yb - H * 0.2, H * 0.016)
  t.trim += `M${f(cx)} ${f(yb - H * 0.2)} v${f(-H * 0.01)} M${f(cx)} ${f(yb - H * 0.2)} h${f(H * 0.008)}`
  let chars = ''
  for (let q = 0; q < 6; q++) chars += rect(cx - mw * 0.1 + q * mw * 0.034, yb - H * 0.262, mw * 0.024, H * 0.022)
  t.trim += rect(cx - mw * 0.09, yb - H * 0.238, 1.2, H * 0.008) + rect(cx + mw * 0.09, yb - H * 0.238, 1.2, H * 0.008)
  t.red += chars
  // links: Schultor mit Wachhäuschen, Kantine mit Ziegeldach, Turnhalle mit Pultdach
  // rechts: Klassenhaus mit Balkonen, Fahrradschuppen, Wohnheim mit Treppenhaus; nie zweimal dieselbe Form
  const left = cx - mw / 2 - H * 0.08
  const right = cx + mw / 2 + H * 0.08
  const kinds = ['kantine', 'halle', 'block', 'schuppen', 'wohnheim', 'altbau', 'tor'] as const
  let ki = Math.floor(r() * kinds.length)
  let tk = 0
  const place = (x: number, dir: 1 | -1): number => {
    const k = kinds[ki++ % kinds.length]
    const w = H * (k === 'tor' ? 0.36 : k === 'schuppen' ? 0.26 : k === 'block' ? 0.32 + r() * 0.08 : 0.22 + r() * 0.1)
    const x0 = dir > 0 ? x : x - w
    if (k === 'kantine') bau(t, 'kantine', x0, yb, w, H, r)
    else if (k === 'halle') bau(t, 'turnhalle', x0, yb, w, H, r)
    else if (k === 'block') bau(t, 'lehr', x0, yb, w, H, r)
    else if (k === 'wohnheim') bau(t, 'wohnheim', x0, yb, w, H, r)
    else if (k === 'altbau') bau(t, 'altbau', x0, yb, w, H, r)
    else if (k === 'schuppen') {
      // Fahrradschuppen: Pultdach auf Stützen, darunter Räder
      t.roof += `M${f(x0)} ${f(yb - H * 0.05)} L${f(x0 + w)} ${f(yb - H * 0.042)} V${f(yb - H * 0.036)} L${f(x0)} ${f(yb - H * 0.044)} Z`
      for (let q = 0; q <= 4; q++) t.trim += rect(x0 + (q * w) / 4 - 0.6, yb - H * 0.044, 1.2, H * 0.044)
      let b = ''
      for (let q = x0 + H * 0.01; q < x0 + w - H * 0.04; q += H * 0.034) b += bicycle(q, yb, H * 0.016)
      add(out, 'farline', b)
    } else {
      // Schultor: zwei Pfeiler, Querbalken mit rotem Schild, Schiebegitter, Wachhäuschen
      const p = H * 0.03
      t.body += rect(x0 + w * 0.2, yb - H * 0.11, p, H * 0.11) + rect(x0 + w * 0.8 - p, yb - H * 0.11, p, H * 0.11) + rect(x0 + w * 0.18, yb - H * 0.12, w * 0.64, H * 0.02)
      t.red += rect(x0 + w * 0.32, yb - H * 0.116, w * 0.36, H * 0.012)
      for (let q = x0 + w * 0.2 + p; q < x0 + w * 0.8 - p; q += H * 0.01) t.trim += rect(q, yb - H * 0.035, 0.8, H * 0.035)
      t.body += rect(x0, yb - H * 0.05, w * 0.15, H * 0.05)
      t.roof += rect(x0 - H * 0.004, yb - H * 0.056, w * 0.15 + H * 0.008, H * 0.006)
      t.lit += rect(x0 + w * 0.03, yb - H * 0.04, w * 0.09, H * 0.016)
    }
    const kind: TreeKind = (['pappel', 'jung', 'kiefer'] as const)[tk++ % 3]
    const gap = H * (0.07 + r() * 0.06)
    const tx = dir > 0 ? x0 + w + gap / 2 : x0 - gap / 2
    plant(trees, kind, tx, yb + H * 0.002, H * (kind === 'pappel' ? 0.22 : 0.13) * (0.85 + r() * 0.3), r)
    return dir > 0 ? x0 + w + gap : x0 - gap
  }
  for (let x = right; x < W + 20; ) x = place(x, 1)
  for (let x = left; x > -20; ) x = place(x, -1)
  drawTown(c, t)
  drawTrees(c, trees)
  // Tribüne (主席台) vor dem Lehrgebäude: Sockel, Dach auf Säulen, Spruchband, oben die Lehrerin
  const sw = H * 0.36
  const sx = cx - sw / 2
  add(out, 'wall', rect(sx, yb - H * 0.035, sw, H * 0.035))
  add(out, 'roof', rect(sx + sw * 0.06, yb - H * 0.11, 1.6, H * 0.075) + rect(sx + sw * 0.94 - 1.6, yb - H * 0.11, 1.6, H * 0.075) + roof(cx, yb - H * 0.105, sw * 1.08, H * 0.03))
  add(out, 'accent', rect(sx + sw * 0.08, yb - H * 0.028, sw * 0.84, H * 0.014))
  const teacher = gymnast(cx, yb - H * 0.035, H * 0.075)
  // Fahnenmast links der Tribüne, Lautsprecher daran
  const fp = flagpole(sx - H * 0.12, yb, H * 0.32, 1)
  add(out, 'ink', fp.pole + teacher.body)
  add(out, 'accent', teacher.shirt)
  add(out, 'inkfill', teacher.head)
  add(out, 'accent', fp.flag)
  add(out, 'roof', `M${f(sx - H * 0.12)} ${f(yb - H * 0.16)} l${f(H * 0.024)} ${f(-H * 0.01)} v${f(H * 0.028)} Z`)
  // der Sportplatz: Rasen mit runden Enden, rote Laufbahn vorn und hinten, Schüler in vier Reihen
  const fx0 = cx - fw
  const fx1 = cx + fw
  const fh = y0 - yb
  add(out, 'ground', `M${f(fx0 + fh / 2)} ${f(yb)} H${f(fx1 - fh / 2)} A${f(fh / 2)} ${f(fh / 2)} 0 0 1 ${f(fx1 - fh / 2)} ${f(y0)} H${f(fx0 + fh / 2)} A${f(fh / 2)} ${f(fh / 2)} 0 0 1 ${f(fx0 + fh / 2)} ${f(yb)} Z`)
  add(out, 'accent', rect(fx0 + fh / 2, y0 - H * 0.012, fx1 - fx0 - fh, H * 0.012) + rect(fx0 + fh / 2, yb, fx1 - fx0 - fh, H * 0.006))
  add(out, 'snow', `M${f(fx0 + fh / 2)} ${f(y0 - H * 0.006)} H${f(fx1 - fh / 2)}`)
  let body = ''
  let heads = ''
  let shirts = ''
  const odd = 3 + Math.floor(r() * 4)
  for (let row = 2; row >= 0; row--) {
    const s = H * (0.088 - row * 0.012)
    const yy = y0 - H * 0.018 - row * H * 0.03
    const step = s * 1.05
    let n = 0
    for (let x = fx0 + fh * 0.7 + (row % 2) * step * 0.5; x < fx1 - fh * 0.6; x += step, n++) {
      if (row === 0 && n === odd) {
        // der freche Schüler dreht sich um und rennt weg
        const p = figure(x, yy, s, -1, 'lauf')
        body += p.body
        heads += p.head
        continue
      }
      const p = gymnast(x, yy, s)
      body += p.body
      heads += p.head
      shirts += p.shirt
    }
  }
  add(out, 'ink', body)
  add(out, 'wall', shirts)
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

/**
 * Schüler bei der Morgengymnastik in Schuluniform: weißes Oberteil (Fläche), Beine und beide Arme seitlich hoch als
 * Striche, Kopf etwas größer als bei `figure`, damit er auch klein noch steht
 */
function gymnast(x: number, y: number, s: number): { body: string; head: string; shirt: string } {
  const hip = y - s * 0.46
  const neck = y - s * 0.84
  const body =
    `M${f(x)} ${f(hip)} L${f(x - s * 0.1)} ${f(y)} M${f(x)} ${f(hip)} L${f(x + s * 0.1)} ${f(y)}` +
    ` M${f(x - s * 0.26)} ${f(neck - s * 0.22)} L${f(x - s * 0.07)} ${f(neck + s * 0.04)} M${f(x + s * 0.26)} ${f(neck - s * 0.22)} L${f(x + s * 0.07)} ${f(neck + s * 0.04)}`
  const shirt = `M${f(x - s * 0.08)} ${f(neck)} H${f(x + s * 0.08)} L${f(x + s * 0.07)} ${f(hip + s * 0.02)} H${f(x - s * 0.07)} Z`
  return { body, head: circle(x, neck - s * 0.1, s * 0.12), shirt }
}

/** Esel nach rechts: Rumpf mit Beinen und langen Ohren, helles Maul und Bauch, rotes Kumt, Mähne und Schwanz als Linie */
function donkey(x: number, y: number, s: number): { body: string; light: string; collar: string; line: string } {
  const P = (dx: number, dy: number) => `${f(x + dx * s)} ${f(y - dy * s)}`
  let body = `M${P(0.02, 0.66)} C${P(0.2, 0.74)} ${P(0.42, 0.68)} ${P(0.6, 0.7)} C${P(0.66, 0.78)} ${P(0.74, 0.9)} ${P(0.8, 0.96)} C${P(0.86, 0.96)} ${P(0.96, 0.86)} ${P(1.0, 0.8)} C${P(1.02, 0.76)} ${P(0.98, 0.73)} ${P(0.94, 0.73)} C${P(0.88, 0.74)} ${P(0.82, 0.76)} ${P(0.78, 0.74)} C${P(0.74, 0.66)} ${P(0.7, 0.56)} ${P(0.64, 0.5)} C${P(0.5, 0.44)} ${P(0.3, 0.44)} ${P(0.14, 0.48)} C${P(0.04, 0.5)} ${P(-0.02, 0.58)} ${P(0.02, 0.66)} Z`
  for (const lx of [0.52, 0.6]) body += ` M${P(lx, 0.52)} L${P(lx + 0.045, 0.52)} L${P(lx + 0.035, 0.05)} L${P(lx + 0.05, 0)} L${P(lx + 0.005, 0)} L${P(lx + 0.01, 0.05)} Z`
  for (const lx of [0.06, 0.15]) body += ` M${P(lx, 0.52)} L${P(lx + 0.09, 0.5)} L${P(lx + 0.07, 0.28)} L${P(lx + 0.05, 0.05)} L${P(lx + 0.065, 0)} L${P(lx + 0.02, 0)} L${P(lx + 0.025, 0.05)} L${P(lx + 0.03, 0.28)} Z`
  body += ` M${P(0.77, 0.94)} L${P(0.71, 1.2)} L${P(0.795, 0.96)} Z M${P(0.815, 0.95)} L${P(0.84, 1.22)} L${P(0.855, 0.95)} Z`
  body += ` M${P(-0.06, 0.36)} q${f(s * 0.02)} ${f(-s * 0.08)} ${f(s * 0.05)} 0 Z`
  const light = `M${P(0.93, 0.74)} C${P(0.98, 0.73)} ${P(1.01, 0.76)} ${P(0.99, 0.8)} C${P(0.96, 0.8)} ${P(0.92, 0.78)} ${P(0.93, 0.74)} Z M${P(0.28, 0.47)} C${P(0.38, 0.45)} ${P(0.5, 0.46)} ${P(0.56, 0.5)} C${P(0.46, 0.52)} ${P(0.36, 0.51)} ${P(0.28, 0.47)} Z`
  const collar = `M${P(0.65, 0.8)} L${P(0.71, 0.82)} L${P(0.66, 0.5)} L${P(0.61, 0.52)} Z`
  const line = `M${P(0.6, 0.72)} C${P(0.67, 0.82)} ${P(0.74, 0.92)} ${P(0.79, 0.97)} M${P(0.02, 0.64)} Q${P(-0.07, 0.52)} ${P(-0.04, 0.36)} M${P(0.9, 0.86)} h${f(s * 0.01)}`
  return { body, light, collar, line }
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
    // Ziegelhaus mit Satteldach und Firstenden, Gitterfenster, Tür mit Spruchbändern, Maiskolben an der Wand, Schornstein
    t.body += rect(x, y - h, w, h)
    tileRoof(t, x, y - h, w, H, H * 0.028)
    t.body += rect(x + w * 0.8, y - h - H * 0.045, H * 0.014, H * 0.03)
    lattice(t, x + w * 0.1, y - h * 0.74, w * 0.22, h * 0.38)
    lattice(t, x + w * 0.68, y - h * 0.74, w * 0.22, h * 0.38)
    t.trim += rect(x + w * 0.45, y - h * 0.78, w * 0.12, h * 0.78)
    t.red += rect(x + w * 0.41, y - h * 0.78, w * 0.03, h * 0.68) + rect(x + w * 0.58, y - h * 0.78, w * 0.03, h * 0.68) + rect(x + w * 0.43, y - h * 0.86, w * 0.16, h * 0.06)
    for (let q = 0; q < 4; q++) t.lit += `M${f(x + w * 0.36)} ${f(y - h * 0.8 + q * h * 0.13)} a${f(H * 0.005)} ${f(h * 0.065)} 0 1 0 0.1 0 Z`
  } else if (kind === 1) {
    // Flachdachhaus (平顶房) mit Brüstung, Gitterfenster, Türvorhang; auf dem Dach Leiter, Säcke und trocknende Chilis
    t.body += rect(x, y - h, w, h) + rect(x - 1, y - h - H * 0.008, w + 2, H * 0.008)
    for (let q = x; q < x + w; q += H * 0.012) t.win += rect(q, y - h - H * 0.006, H * 0.006, H * 0.004)
    lattice(t, x + w * 0.1, y - h * 0.7, w * 0.25, h * 0.36)
    lattice(t, x + w * 0.62, y - h * 0.7, w * 0.25, h * 0.36)
    t.red += rect(x + w * 0.42, y - h * 0.66, w * 0.12, h * 0.66)
    t.trim += rect(x + w * 0.4, y - h * 0.7, w * 0.16, h * 0.04)
    t.trim += `M${f(x + w * 0.9)} ${f(y)} L${f(x + w * 0.8)} ${f(y - h - H * 0.02)} M${f(x + w * 0.96)} ${f(y)} L${f(x + w * 0.86)} ${f(y - h - H * 0.02)}`
    for (let q = 0; q < 4; q++) t.trim += `M${f(x + w * (0.885 - q * 0.022))} ${f(y - (q + 1) * h * 0.22)} h${f(w * 0.06)}`
    t.roof += rect(x + w * 0.2, y - h - H * 0.02, H * 0.02, H * 0.012) + rect(x + w * 0.2 + H * 0.022, y - h - H * 0.018, H * 0.018, H * 0.01)
    for (let q = 0; q < 6; q++) t.red += circle(x + w * (0.4 + q * 0.05), y - h - H * 0.011, H * 0.003)
  } else if (kind === 2) {
    // Hoftor mit eigenem Ziegeldach in der Hofmauer, rote Flügel mit Nägeln, Spruchbänder
    t.body += rect(x, y - h * 0.5, w, h * 0.5)
    t.trim += rect(x - 1, y - h * 0.5 - H * 0.006, w + 2, H * 0.006)
    const gx = x + w * 0.4
    t.body += rect(gx, y - h * 0.85, w * 0.22, h * 0.85)
    tileRoof(t, gx, y - h * 0.85, w * 0.22, H, H * 0.02)
    t.red += rect(gx + w * 0.04, y - h * 0.62, w * 0.14, h * 0.62)
    t.trim += rect(gx + w * 0.11 - 0.4, y - h * 0.62, 0.8, h * 0.62)
    t.lit += rect(gx + w * 0.05, y - h * 0.8, w * 0.12, H * 0.008) + circle(gx + w * 0.09, y - h * 0.32, H * 0.0025) + circle(gx + w * 0.13, y - h * 0.32, H * 0.0025)
    t.red += rect(gx - w * 0.04, y - h * 0.7, w * 0.03, h * 0.6) + rect(gx + w * 0.23, y - h * 0.7, w * 0.03, h * 0.6)
  } else if (kind === 3) {
    // neues zweistöckiges Haus mit Fliesen, rotem Ziegeldach, Balkon und Hoftor aus Metall
    house(t, x, y, w * 0.8, h * 1.5, H, r, 'balkon', 'ziegel', false, 0.04)
    t.body += rect(x + w * 0.8, y - h * 0.45, w * 0.2, h * 0.45)
    for (let q = x + w * 0.82; q < x + w * 0.98; q += H * 0.008) t.trim += rect(q, y - h * 0.4, 0.8, h * 0.4)
  } else {
    // Maisspeicher (苞米楼子): Gitterkasten auf Pfählen voller gelber Kolben, Schutzdach
    const cw = w * 0.5
    const cx = x + w * 0.25
    for (const px of [cx, cx + cw - H * 0.006]) t.trim += rect(px, y - h * 0.3, H * 0.006, h * 0.3)
    t.lit += rect(cx, y - h * 1.05, cw, h * 0.75)
    for (let q = cx; q <= cx + cw; q += H * 0.009) t.trim += rect(q, y - h * 1.05, 0.7, h * 0.75)
    for (let q = y - h * 1.05; q <= y - h * 0.3; q += H * 0.009) t.trim += rect(cx, q, cw, 0.7)
    t.roof += `M${f(cx - H * 0.008)} ${f(y - h * 1.05)} L${f(cx + cw / 2)} ${f(y - h * 1.3)} L${f(cx + cw + H * 0.008)} ${f(y - h * 1.05)} Z`
    // daneben ein Holzstapel
    for (let q = 0; q < 3; q++) for (let k = 0; k < 4 - q; k++) t.body += circle(x + w * 0.82 + k * H * 0.014 + q * H * 0.007, y - H * 0.007 - q * H * 0.012, H * 0.0068)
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
  const order = ['dorf', 'obst', 'tunnel', 'obst', 'dorf', 'obst', 'dorf', 'tunnel', 'obst'] as const
  let oi = Math.floor(r() * 3)
  let hk = Math.floor(r() * 4)
  // in der Mitte Opas Hof: Hauptgebäude erhöht hinter der Hofmauer, Tor mit Spruchbändern, Seitenflügel, zwei alte
  // Birnbäume im Hof, vor dem Tor der Brunnen mit Winde
  const cx = between(c, W * 0.5)
  const hw = H * 0.62 * 1.3
  {
  // der Hof ist größer gezeichnet als die Dorfhäuser
  const H = c.H * 1.3
  const yh = y0 - H * 0.03
  t.body += rect(cx - H * 0.3, yh - H * 0.11, H * 0.6, H * 0.11) + rect(cx - H * 0.32, yh - H * 0.012, H * 0.64, H * 0.012)
  tileRoof(t, cx - H * 0.3, yh - H * 0.11, H * 0.6, H, H * 0.045)
  t.body += rect(cx - H * 0.22, yh - H * 0.18, H * 0.016, H * 0.03) + rect(cx + H * 0.2, yh - H * 0.18, H * 0.016, H * 0.03)
  for (const dx of [-0.25, -0.15, 0.06, 0.16]) lattice(t, cx + H * dx, yh - H * 0.088, H * 0.08, H * 0.05)
  t.trim += rect(cx - H * 0.3, yh - H * 0.03, H * 0.6, H * 0.004)
  t.trim += rect(cx - H * 0.035, yh - H * 0.095, H * 0.07, H * 0.083) + rect(cx - 0.4, yh - H * 0.095, 0.8, H * 0.083)
  t.red += rect(cx - H * 0.055, yh - H * 0.1, H * 0.014, H * 0.088) + rect(cx + H * 0.041, yh - H * 0.1, H * 0.014, H * 0.088) + rect(cx - H * 0.04, yh - H * 0.108, H * 0.08, H * 0.008)
  for (const dx of [-0.075, 0.075]) {
    t.trim += rect(cx + H * dx - 0.4, yh - H * 0.11, 0.8, H * 0.01)
    t.red += `M${f(cx + H * dx - H * 0.009)} ${f(yh - H * 0.092)} a${f(H * 0.009)} ${f(H * 0.0085)} 0 1 0 ${f(H * 0.018)} 0 a${f(H * 0.009)} ${f(H * 0.0085)} 0 1 0 ${f(-H * 0.018)} 0 Z`
  }
  for (let q = 0; q < 5; q++) t.lit += `M${f(cx + H * 0.265)} ${f(yh - H * 0.1 + q * H * 0.016)} a${f(H * 0.005)} ${f(H * 0.008)} 0 1 0 0.1 0 Z`
  northHouse(t, cx + H * 0.34, y0, H * 0.22, H * 0.09, H, r, 0)
  t.body += rect(cx - hw + H * 0.04, y0 - H * 0.045, hw * 2 - H * 0.08, H * 0.045)
  t.roof += rect(cx - hw + H * 0.035, y0 - H * 0.052, hw * 2 - H * 0.07, H * 0.008)
  northHouse(t, cx - H * 0.5, y0, H * 0.2, H * 0.11, H, r, 2)
  plant(trees, 'birne', cx - H * 0.2, y0, H * 0.3, r)
  plant(trees, 'birne', cx + H * 0.14, y0, H * 0.26, r)
  plant(trees, 'pappel', cx + hw - H * 0.02, y0, H * 0.3, r)
  t.body += rect(cx - H * 0.64, y0 - H * 0.025, H * 0.06, H * 0.025)
  t.trim += `M${f(cx - H * 0.64)} ${f(y0 - H * 0.025)} V${f(y0 - H * 0.07)} H${f(cx - H * 0.58)} V${f(y0 - H * 0.025)} M${f(cx - H * 0.61)} ${f(y0 - H * 0.07)} v${f(H * 0.02)}`
  t.roof += `M${f(cx - H * 0.66)} ${f(y0 - H * 0.07)} L${f(cx - H * 0.61)} ${f(y0 - H * 0.09)} L${f(cx - H * 0.56)} ${f(y0 - H * 0.07)} Z`
  }
  for (let x = -H * 0.05 + r() * 20; x < W + 20; oi++) {
    if (x + H * 0.2 > cx - hw - H * 0.06 && x < cx + hw) {
      x = cx + hw + H * 0.06
      continue
    }
    const part = order[oi % order.length]
    if (part === 'dorf') {
      const n = 2 + Math.floor(r() * 3)
      for (let k = 0; k < n && !(x + H * 0.26 > cx - hw - H * 0.06 && x < cx + hw); k++) {
        const kind = hk++ % 5
        const w = H * (kind === 2 ? 0.28 : kind === 4 ? 0.16 : 0.2 + r() * 0.08)
        northHouse(t, x, y0, w, H * (0.1 + r() * 0.03), H, r, kind)
        x += w + H * (0.004 + r() * 0.02)
      }
      if (r() < 0.5) plant(trees, 'pappel', x + H * 0.04, y0, H * (0.26 + r() * 0.06), r)
      else plant(trees, 'birne', x + H * 0.08, y0, H * (0.2 + r() * 0.05), r)
      x += H * 0.12
    } else if (part === 'obst') {
      const n = Math.max(1, Math.min(3 + Math.floor(r() * 3), x < cx ? Math.floor((cx - hw - H * 0.08 - x) / (H * 0.15)) : 9))
      const x1 = x + n * H * 0.15
      furrows += `M${f(x)} ${f(y0 - H * 0.004)} H${f(x1)} M${f(x + H * 0.02)} ${f(y0 - H * 0.012)} H${f(x1 - H * 0.02)}`
      for (let k = 0; k < n; k++) plant(trees, 'birne', x + H * 0.08 + k * H * 0.15 + (r() - 0.5) * H * 0.03, y0, H * (0.14 + r() * 0.09), r)
      x = x1 + H * 0.03
    } else {
      const n = 1 + Math.floor(r() * 3)
      for (let k = 0; k < n && !(x + H * 0.3 > cx - hw && x < cx + hw); k++) {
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
  base(c, 0.47, 'ufer')
  lowSpots(c, 130 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 3, 2])
    const y = H * 0.975
    if (k === 0) {
      // Esel am Pflug, der Bauer dahinter
      const s = H * 0.13
      const d = donkey(x, y, s)
      add(out, 'inkfill', d.body)
      add(out, 'snow', d.light)
      add(out, 'accent', d.collar)
      add(out, 'ink', d.line)
      const P = (dx: number, dy: number) => `${f(x + dx * s)} ${f(y - dy * s)}`
      add(out, 'ink', `M${P(0.62, 0.62)} L${P(-0.32, 0.3)} Q${P(-0.45, 0.25)} ${P(-0.5, 0.06)} L${P(-0.36, 0)} M${P(-0.5, 0.06)} L${P(-0.64, 0.44)} M${P(-0.68, 0.42)} L${P(-0.6, 0.46)}`)
      add(out, 'roof', circle(x - 0.3 * s, y - 0.02 * s, s * 0.025) + circle(x - 0.24 * s, y - 0.015 * s, s * 0.018))
      person(c, x - s * 0.78, s * 0.95, 1, 'schieb')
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
 * HSK 5, Rolle 11, Unfall und Notaufnahme: Mairegen über dem Krankenhaus für Chinesische Medizin. In der Mitte der hohe
 * Bau mit doppeltem geschwungenem Dach und roter Tafel, Flügel mit Pavillons auf den Ecken, davor die Säulenhalle des
 * Eingangs; rechts die Notaufnahme mit Krankenwagen, links der Kräutergarten mit Beeten, Pavillon und der Statue des
 * Arztes Li Shizhen. Weiter außen die alte Apothekengasse mit Schildern und Kürbis an der Traufe, Siebe mit Kräutern,
 * das Bettenhaus mit Laubengang. Unten Schirme, Sanitäter mit der Trage, ein Rollstuhl
 */
function heilkunde(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, null, 0.06)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.28, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  farBlocks(c, y0 - H * 0.02, 0.08, 0.15)
  const cx = between(c, W * 0.45)
  const t = newTown()
  const trees = newTrees()
  // das Hauptgebäude
  const tw = H * 0.34
  const th = H * 0.26
  house(t, cx - tw / 2, y0, tw, th, H, r, 'hoch', 'flach', false, 0.06)
  t.roof += roof(cx, y0 - th + H * 0.008, tw * 1.18, H * 0.055)
  t.body += rect(cx - tw * 0.32, y0 - th - H * 0.085, tw * 0.64, H * 0.05)
  t.roof += roof(cx, y0 - th - H * 0.08, tw * 0.84, H * 0.05)
  t.red += rect(cx - tw * 0.2, y0 - th - H * 0.074, tw * 0.4, H * 0.032)
  let gold = ''
  for (let q = 0; q < 5; q++) gold += rect(cx - tw * 0.16 + q * tw * 0.07, y0 - th - H * 0.066, tw * 0.04, H * 0.016)
  const ww = H * 0.3
  for (const s of [-1, 1]) {
    const wx = s < 0 ? cx - tw / 2 - ww : cx + tw / 2
    house(t, wx, y0, ww, H * 0.15, H, r, s < 0 ? 'raster' : 'paar', 'flach', false, 0.06)
    t.roof += roof(wx + ww / 2, y0 - H * 0.15 + H * 0.006, ww * 1.08, H * 0.04)
    const px = s < 0 ? wx + ww * 0.12 : wx + ww * 0.88
    t.roof += pavilion(px, y0 - H * 0.18, H * 0.06)
  }
  // Säulenhalle am Eingang
  const pw = tw * 1.2
  t.body += rect(cx - pw / 2, y0 - H * 0.055, pw, H * 0.055)
  t.roof += roof(cx, y0 - H * 0.055 + H * 0.005, pw * 1.12, H * 0.032)
  for (let q = 1; q < 8; q++) t.red += rect(cx - pw / 2 + (q * pw) / 8 - 1, y0 - H * 0.05, 2, H * 0.05)
  t.lit += rect(cx - pw * 0.12, y0 - H * 0.04, pw * 0.24, H * 0.04)
  // Notaufnahme rechts mit Vordach, rotem Schild und zwei Krankenwagen
  const ex = cx + tw / 2 + ww + H * 0.06
  const ew = H * 0.3
  t.body += rect(ex, y0 - H * 0.08, ew, H * 0.08)
  t.roof += rect(ex - H * 0.02, y0 - H * 0.086, ew + H * 0.04, H * 0.008)
  t.red += rect(ex + ew * 0.2, y0 - H * 0.076, ew * 0.6, H * 0.02)
  gold += `M${f(ex + ew * 0.1)} ${f(y0 - H * 0.066)} h${f(H * 0.016)} M${f(ex + ew * 0.1 + H * 0.008)} ${f(y0 - H * 0.074)} v${f(H * 0.016)}`
  t.lit += rect(ex + ew * 0.06, y0 - H * 0.045, ew * 0.88, H * 0.035)
  // links der Kräutergarten, Mitte für die Statue
  const gx = cx - tw / 2 - ww - H * 0.42
  const zones: [number, number][] = [[cx, tw / 2 + ww + H * 0.04], [ex + ew / 2 + H * 0.12, ew / 2 + H * 0.2], [gx, H * 0.42]]
  // außen: Apothekengasse, Siebgestell, Bettenhaus mit Laubengang, Wohnblock; Bäume wechseln
  const kinds = ['apotheke', 'betten', 'siebe', 'laden', 'apotheke2', 'altbau', 'wohnen'] as const
  let ki = Math.floor(r() * kinds.length)
  let tki = Math.floor(r() * 3)
  const place = (x: number, dir: 1 | -1): number => {
    const k = kinds[ki++ % kinds.length]
    const w = H * (k === 'siebe' ? 0.16 : k === 'betten' ? 0.34 : k === 'laden' ? 0.28 : 0.2 + r() * 0.08)
    const x0 = dir > 0 ? x : x - w
    if (inZone(x0 + w / 2, zones) || inZone(x0, zones) || inZone(x0 + w, zones)) return x + dir * H * 0.05
    if (k === 'laden' || k === 'altbau') bau(t, k, x0, y0, w, H, r)
    else if (k === 'apotheke' || k === 'apotheke2') {
      // zweistöckiges Ladenhaus, Galerie, hängende Schilder am Arm, Kürbis an der Traufe
      const h = H * (0.12 + r() * 0.02)
      t.body += rect(x0, y0 - h, w, h)
      tileRoof(t, x0, y0 - h, w, H, H * 0.032)
      t.roof += rect(x0 - H * 0.006, y0 - h * 0.52, w + H * 0.012, H * 0.006)
      for (let q = x0 + w * 0.08; q < x0 + w * 0.86; q += w * 0.2) lattice(t, q, y0 - h * 0.88, w * 0.12, h * 0.26)
      for (let q = x0 + H * 0.003; q < x0 + w; q += H * 0.008) t.trim += rect(q, y0 - h * 0.6, 0.7, h * 0.08)
      t.lit += rect(x0 + w * 0.3, y0 - h * 0.4, w * 0.4, h * 0.4)
      for (let q = x0 + w * 0.06; q < x0 + w * 0.94; q += H * 0.011) if (q < x0 + w * 0.29 || q > x0 + w * 0.7) t.trim += rect(q, y0 - h * 0.4, 0.8, h * 0.4)
      t.red += rect(x0 + w * 0.32, y0 - h * 0.48, w * 0.36, H * 0.014)
      const sx = k === 'apotheke' ? x0 + w * 0.15 : x0 + w * 0.8
      t.trim += rect(sx - H * 0.002, y0 - h * 0.5, H * 0.03, 1.2) + rect(sx + H * 0.02, y0 - h * 0.5, 1, H * 0.008)
      t.red += rect(sx + H * 0.012, y0 - h * 0.5 + H * 0.008, H * 0.018, H * 0.05)
      const gk = k === 'apotheke' ? x0 + w * 0.7 : x0 + w * 0.25
      t.trim += rect(gk - 0.5, y0 - h * 0.52, 1, H * 0.008)
      t.red += circle(gk, y0 - h * 0.52 + H * 0.014, H * 0.007) + circle(gk, y0 - h * 0.52 + H * 0.028, H * 0.01)
    } else if (k === 'betten') {
      // Bettenhaus mit Balkonen, davor Laubengang mit Ziegeldach
      house(t, x0, y0, w, H * 0.2, H, r, 'balkon', 'haus', false, 0.08)
      t.roof += rect(x0 - H * 0.04, y0 - H * 0.04, w * 0.5, H * 0.008)
      for (let q = 0; q < 5; q++) t.trim += rect(x0 - H * 0.04 + q * w * 0.12, y0 - H * 0.032, 1.2, H * 0.032)
    } else if (k === 'siebe') {
      // Gestell mit runden Bambussieben, darauf Kräuter zum Trocknen (unter dem Vordach, damit sie trocken bleiben)
      t.roof += `M${f(x0 - H * 0.01)} ${f(y0 - H * 0.09)} L${f(x0 + w + H * 0.01)} ${f(y0 - H * 0.08)} V${f(y0 - H * 0.074)} L${f(x0 - H * 0.01)} ${f(y0 - H * 0.084)} Z`
      t.trim += rect(x0, y0 - H * 0.08, 1.2, H * 0.08) + rect(x0 + w - 1.2, y0 - H * 0.076, 1.2, H * 0.076)
      for (let q = 0; q < 3; q++) {
        const sy = y0 - H * (0.018 + q * 0.022)
        t.trim += rect(x0, sy, w, 1)
        for (let k2 = 0; k2 < 3; k2++) t.leaf += `M${f(x0 + w * (0.06 + k2 * 0.31))} ${f(sy)} q${f(w * 0.13)} ${f(-H * 0.012)} ${f(w * 0.26)} 0 Z`
      }
    } else bau(t, 'hoch', x0, y0, w * 0.8, H, r)
    const kind: TreeKind = (['ginkgo', 'weide', 'kampfer'] as const)[tki++ % 3]
    const gap = H * (0.08 + r() * 0.06)
    const tx = dir > 0 ? x0 + w + gap / 2 : x0 - gap / 2
    if (!inZone(tx, zones)) plant(trees, kind, tx, y0, H * (kind === 'kampfer' ? 0.12 : 0.18) * (0.85 + r() * 0.3), r)
    return dir > 0 ? x0 + w + gap : x0 - gap
  }
  for (let x = ex + ew + H * 0.36; x < W + 20; ) x = place(x, 1)
  for (let x = gx - H * 0.44; x > -20; ) x = place(x, -1)
  drawTown(c, t)
  add(out, 'glow', gold)
  // Krankenwagen vor der Notaufnahme, ein zweiter kommt mit Blaulicht
  for (const [ax, s, lit] of [[ex + ew * 0.1, H * 0.17, false], [ex + ew + H * 0.06, H * 0.16, true]] as const) {
    const v = van(ax, y0, s, true)
    add(out, 'wall', v.body)
    add(out, 'accent', v.stripe + `M${f(ax + s * 0.3)} ${f(y0 - s * 0.36)} h${f(s * 0.12)} M${f(ax + s * 0.36)} ${f(y0 - s * 0.42)} v${f(s * 0.12)}`)
    add(out, 'roof', v.win)
    add(out, 'inkfill', v.wheels)
    add(out, 'glow', v.light)
    if (lit) add(out, 'halo', circle(ax + s * 0.66, y0 - s * 0.52, s * 0.12))
  }
  // Kräutergarten: niedrige Mauer mit Mondtor, Beete mit Schildern, Pavillon, Statue auf dem Sockel, Ginkgos
  add(out, 'wall', rect(gx - H * 0.4, y0 - H * 0.03, H * 0.8, H * 0.03))
  add(out, 'roof', rect(gx - H * 0.4 - 2, y0 - H * 0.036, H * 0.8 + 4, H * 0.007))
  let beds = ''
  let sprouts = ''
  let tags = ''
  for (const k of [-3, -2, 1, 2]) {
    const bx = gx + k * H * 0.13 - H * 0.05
    beds += rect(bx, y0 - H * 0.016, H * 0.11, H * 0.016)
    for (let q = 0; q < 7; q++) sprouts += `M${f(bx + H * 0.01 + q * H * 0.015)} ${f(y0 - H * 0.016)} l${f(-H * 0.006)} ${f(-H * 0.022)} M${f(bx + H * 0.01 + q * H * 0.015)} ${f(y0 - H * 0.016)} l${f(H * 0.006)} ${f(-H * 0.02)}`
    tags += rect(bx + H * 0.004, y0 - H * 0.046, H * 0.024, H * 0.014)
    sprouts += `M${f(bx + H * 0.016)} ${f(y0 - H * 0.032)} v${f(H * 0.016)}`
  }
  add(out, 'roof', beds)
  add(out, 'ink', sprouts)
  add(out, 'wall', tags)
  add(out, 'wall', rect(gx - H * 0.035, y0 - H * 0.05, H * 0.07, H * 0.05))
  // Statue: stehender Gelehrter mit Kräuterkorb auf dem Rücken
  const st = figure(gx, y0 - H * 0.05, H * 0.11, 1, 'steh')
  add(out, 'ink', st.body)
  add(out, 'inkfill', st.head)
  add(out, 'roof', `M${f(gx - H * 0.03)} ${f(y0 - H * 0.1)} h${f(H * 0.024)} v${f(H * 0.03)} h${f(-H * 0.024)} Z M${f(gx - H * 0.015)} ${f(y0 - H * 0.05)} l${f(-H * 0.015)} ${f(-H * 0.045)} h${f(H * 0.03)} Z`)
  add(out, 'arch', pavilion(gx + H * 0.33, y0 - H * 0.03, H * 0.1))
  plant(trees, 'ginkgo', gx - H * 0.46, y0, H * 0.26, r)
  plant(trees, 'ginkgo', gx + H * 0.2, y0, H * 0.2, r)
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
  const hw = H * 0.64
  arch.wall += rect(ax - hw / 2 - H * 0.03, y0 - H * 0.13, hw + H * 0.06, H * 0.03)
  const big = hall(ax - hw / 2, y0 - H * 0.13, hw, H * 0.1, H, r)
  arch.body += big.body
  arch.cols += big.cols
  arch.win += big.win
  arch.roofs += roof(ax, y0 - H * 0.23 + H * 0.008, hw * 1.2, H * 0.085)
  arch.red += rect(ax - H * 0.05, y0 - H * 0.29, H * 0.1, H * 0.03)
  // Hofmauer, vorn das Tor (大门) mit drei Feldern und Löwen, links und rechts davon die Mauer mit Ziegelkappe
  arch.wall += rect(ax - H * 0.66, y0 - H * 0.055, H * 1.32, H * 0.055)
  arch.roofs += rect(ax - H * 0.66 - 2, y0 - H * 0.063, H * 1.32 + 4, H * 0.009)
  const gw = H * 0.3
  arch.body += rect(ax - gw / 2, y0 - H * 0.1, gw, H * 0.1)
  arch.roofs += roof(ax, y0 - H * 0.1 + H * 0.007, gw * 1.3, H * 0.065)
  for (let q = 0; q < 3; q++) arch.red += rect(ax - gw * 0.4 + q * gw * 0.29, y0 - H * 0.08, gw * 0.22, H * 0.08)
  arch.gold += rect(ax - H * 0.04, y0 - H * 0.098, H * 0.08, H * 0.016)
  for (let q = 0; q < 3; q++) arch.gold += circle(ax - gw * 0.4 + q * gw * 0.29 + gw * 0.11, y0 - H * 0.045, H * 0.004)
  arch.body += stoneLion(ax - gw * 0.7, y0, H * 0.055, 1) + stoneLion(ax + gw * 0.7, y0, H * 0.055, -1)
  // Fahnenmasten vor der Halle
  for (const s of [-1, 1]) {
    const fp = flagpole(ax + s * H * 0.46, y0 - H * 0.055, H * 0.3, s)
    add(out, 'ink', fp.pole)
    arch.red += fp.flag
  }
  // Geisterwand gegenüber, links, mit rundem Bild
  const sx = ax - H * 0.86
  arch.wall += rect(sx - H * 0.14, y0 - H * 0.09, H * 0.28, H * 0.09)
  arch.roofs += roof(sx, y0 - H * 0.09 + H * 0.005, H * 0.33, H * 0.032)
  arch.red += circle(sx, y0 - H * 0.046, H * 0.026)
  // Klagetrommel rechts neben dem Tor
  const dr = standDrum(ax + gw * 1.0, y0, H * 0.085)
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
  const zones: [number, number][] = [[ax - H * 0.14, H * 1.04], [px, pw / 2 + H * 0.24]]
  let kind = Math.floor(r() * 3)
  let ti = Math.floor(r() * 4)
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    if (inZone(x, zones) || inZone(x + H * 0.12, zones)) {
      x += H * 0.05
      continue
    }
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n && !inZone(x + H * 0.2, zones); k++) {
      kind = (kind + 1 + Math.floor(r() * 2)) % 6
      const w = H * (kind === 1 ? 0.26 : kind === 3 ? 0.16 : 0.16 + r() * 0.08)
      if (kind === 0) {
        const h = hall(x, y0, w, H * 0.07, H, r)
        t.body += h.body
        t.win += h.win
        t.roof += h.roofs
        t.red += h.cols
      } else if (kind === 1) altBau(t, 'hof', x, y0, w, H, r)
      else if (kind === 2) bau(t, 'laden', x, y0, w, H, r)
      else if (kind === 3) altBau(t, 'torhaus', x, y0, w, H, r)
      else if (kind === 4) bau(t, 'altbau', x, y0, w, H, r)
      else altBau(t, 'wohn', x, y0, w, H, r)
      x += w + H * 0.006
    }
    const tk = (['kiefer', 'jung', 'schnur', 'pappel'] as const)[ti++ % 4]
    plant(trees, tk, x + H * 0.05, y0, H * (tk === 'schnur' ? 0.14 : tk === 'pappel' ? 0.22 : 0.15) * (0.9 + r() * 0.2), r)
    x += H * 0.1
  }
  drawTown(c, t)
  add(out, 'ink', fp.pole)
  add(out, 'accent', fp.flag)
  // Streifenwagen vor der Wache: weiß mit dunklem Band und Lichtbalken
  for (const [vx, s] of [[px - pw * 0.46, H * 0.14], [px + pw * 0.12, H * 0.13]] as const) {
    const pc = car(vx, y0, s)
    add(out, 'wall', pc.body)
    add(out, 'roof', pc.win + rect(vx, y0 - s * 0.22, s, s * 0.06))
    add(out, 'glow', rect(vx + s * 0.42, y0 - s * 0.53, s * 0.08, s * 0.05))
    add(out, 'accent', rect(vx + s * 0.5, y0 - s * 0.53, s * 0.08, s * 0.05))
  }
  plant(trees, 'schnur', ax - H * 0.56, y0 - H * 0.05, H * 0.22, r)
  plant(trees, 'kiefer', ax + H * 0.58, y0 - H * 0.05, H * 0.2, r)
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
function linglong(cx: number, y: number, h: number): { shaft: string; plates: string; glass: string; grid: string } {
  const sw = h * 0.11
  const shaft = rect(cx - sw / 2, y - h * 0.72, sw, h * 0.72) + rect(cx - sw * 0.8, y - h * 0.05, sw * 1.6, h * 0.05)
  let plates = ''
  let glass = ''
  for (let k = 0; k < 5; k++) {
    const pw = h * (0.26 - k * 0.02)
    const off = (k % 2 ? 1 : -1) * h * 0.035
    const py = y - h * 0.72 - k * h * 0.055
    plates += rect(cx - pw / 2 + off, py - h * 0.012, pw, h * 0.012)
    glass += rect(cx - pw / 2 + off + h * 0.008, py - h * 0.05, pw - h * 0.016, h * 0.038)
  }
  plates += rect(cx - 0.8, y - h * 1.07, 1.6, h * 0.1)
  // Rautengitter der Fassade am Schaft
  let grid = ''
  for (let gy = y - h * 0.08; gy > y - h * 0.7; gy -= sw) grid += `M${f(cx - sw / 2)} ${f(gy)} L${f(cx + sw / 2)} ${f(gy - sw)} M${f(cx + sw / 2)} ${f(gy)} L${f(cx - sw / 2)} ${f(gy - sw)}`
  return { shaft, plates, glass, grid }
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

/** Vogelnest (Nationalstadion): breite, oben gerundete Schale mit schrägem Stahlgeflecht, das innerhalb bleibt; Boden bei y */
function birdsNest(cx: number, y: number, w: number, h: number): { shell: string; lattice: string } {
  const x0 = cx - w / 2
  const x1 = cx + w / 2
  const shell = `M${f(x0)} ${f(y)} V${f(y - h * 0.62)} Q${f(x0)} ${f(y - h)} ${f(x0 + w * 0.16)} ${f(y - h)} H${f(x1 - w * 0.16)} Q${f(x1)} ${f(y - h)} ${f(x1)} ${f(y - h * 0.62)} V${f(y)} Z`
  const lo = x0 + w * 0.06
  const hi = x1 - w * 0.06
  const cl = (v: number) => Math.min(hi, Math.max(lo, v))
  let lattice = ''
  for (let k = -16; k <= 16; k++) {
    const bx = cx + (k * w) / 30
    for (const d of [-1, 1]) {
      const a = cl(bx)
      const b = cl(bx + (d * w) / 7)
      if (Math.abs(a - b) > w * 0.02) lattice += `M${f(a)} ${f(y - h * 0.04)} L${f(b)} ${f(y - h * 0.9)}`
    }
  }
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

/** Wasserwürfel (Schwimmhalle): flacher Kasten, Fassade aus Blasen verschiedener Größe; Boden bei y */
function waterCube(x: number, y: number, w: number, h: number, r: () => number): { box: string; bubbles: string } {
  const box = rect(x, y - h, w, h)
  let bubbles = ''
  for (let k = 0; k < (w * h) / 60; k++) {
    const rr = h * (0.04 + r() * 0.07)
    bubbles += circle(x + rr + r() * (w - 2 * rr), y - h + rr + r() * (h - 2 * rr), rr)
  }
  return { box, bubbles }
}

/**
 * HSK 5, Rolle 13, Das E-Bike auf der Messe: Mai im Olympiapark. In der Mitte der Linglong-Turm mit dem gestaffelten
 * Kopf und das Kongresszentrum mit Wellendach, in dem die Messe ist, davor Zelte, Fahnen und Reihen bunter Leihräder;
 * links das Vogelnest und der Wasserwürfel, rechts der Olympische Waldpark mit Hügeln, Bäumen und dem See. Unten ein
 * Roboter führt Besucher, jemand fährt Probe auf dem E-Bike zwischen Hütchen
 */
function olympiapark(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.85 + r() * 80, 0.09)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.3, 2.0], gap: [-0.3, 0.2], shoulders: 2 })
  const y0 = H * 0.48
  farBlocks(c, y0 - H * 0.04, 0.05, 0.1)
  const tx = between(c, W * 0.46)
  const cw = H * 0.95
  const cx = tx + H * 0.14 + cw / 2
  const nx = Math.max(H * 0.45, tx - H * 1.05)
  const wx = tx - H * 0.5
  // Vogelnest: Schale mit dichtem, schrägem Stahlgeflecht, oben die Öffnung
  const bn = birdsNest(nx, y0 - H * 0.005, H * 0.78, H * 0.15)
  add(out, 'arch-far', bn.shell)
  add(out, 'farline', bn.lattice)
  add(out, 'wall', `M${f(nx - H * 0.26)} ${f(y0 - H * 0.15)} Q${f(nx)} ${f(y0 - H * 0.13)} ${f(nx + H * 0.26)} ${f(y0 - H * 0.15)} Q${f(nx)} ${f(y0 - H * 0.17)} ${f(nx - H * 0.26)} ${f(y0 - H * 0.15)} Z`)
  // Wasserwürfel
  const wc = waterCube(wx - H * 0.18, y0, H * 0.36, H * 0.1, r)
  add(out, 'arch-far', wc.box)
  add(out, 'wall', wc.bubbles)
  // Linglong-Turm und Kongresszentrum
  const ll = linglong(tx, y0, H * 0.46)
  add(out, 'arch-far', ll.shaft)
  add(out, 'roof', ll.plates)
  add(out, 'wall', ll.glass)
  add(out, 'farline', ll.grid)
  const cg = congress(cx - cw / 2, y0, cw, H * 0.13)
  add(out, 'arch-far', cg.body)
  add(out, 'wall', cg.glass)
  add(out, 'roof', cg.ribs + cg.wave)
  add(out, 'accent', rect(cx - H * 0.16, y0 - H * 0.128, H * 0.32, H * 0.016))
  // Olympischer Waldpark rechts: Hügel mit Bäumen, ein See mit Brücke; ganz links Wohnblöcke am Rand
  const trees = newTrees()
  const px = cx + cw / 2 + H * 0.12
  if (px < W) {
    let hl = ''
    for (let x = px; x < W + 40; x += H * (0.5 + r() * 0.4)) {
      const hw = H * (0.3 + r() * 0.2)
      hl += `M${f(x)} ${f(y0)} Q${f(x + hw / 2)} ${f(y0 - H * (0.08 + r() * 0.05))} ${f(x + hw)} ${f(y0)} Z`
    }
    add(out, 'mid', hl)
    let tk = Math.floor(r() * 3)
    for (let x = px + H * 0.05; x < W - 10; x += H * (0.07 + r() * 0.07)) {
      const kind: TreeKind = (['weide', 'pappel', 'jung', 'kiefer'] as const)[tk++ % 4]
      plant(trees, kind, x, y0 - H * 0.01 * r(), H * (kind === 'pappel' ? 0.2 : 0.13) * (0.8 + r() * 0.4), r)
    }
  }
  const t = newTown()
  const lx = nx - H * 0.45
  // Hotels und Bürobauten am Parkrand, verschieden in Form und Fenstern
  const sides: Bau[] = ['hoch', 'labor', 'wohnheim', 'laden']
  let si = Math.floor(r() * sides.length)
  for (let x = lx; x > -H * 0.3; ) {
    const k = sides[si++ % sides.length]
    const w = H * (k === 'hoch' ? 0.14 + r() * 0.04 : k === 'laden' ? 0.26 : 0.22 + r() * 0.06)
    bau(t, k, x - w, y0, w, H, r)
    plant(trees, si % 2 ? 'weide' : 'jung', x - w - H * 0.04, y0, H * 0.13, r)
    x -= w + H * 0.08
  }
  drawTown(c, t)
  // Messe: Zelte, Fahnen an Masten, Reihen bunter Leihräder
  let canopy = ''
  let posts = ''
  for (let k = 0; k < 4; k++) {
    const ft = fairTent(cx - cw * 0.44 + k * cw * 0.24, y0, H * 0.09)
    canopy += ft.canopy
    posts += ft.posts
  }
  let flags = ''
  for (let k = 0; k < 5; k++) {
    const fx = tx + H * 0.1 + k * H * 0.08
    posts += `M${f(fx)} ${f(y0)} V${f(y0 - H * 0.12)}`
    flags += rect(fx, y0 - H * 0.12, H * 0.018, H * 0.04)
  }
  add(out, 'ink', posts)
  add(out, 'wall', canopy)
  add(out, 'accent', flags)
  let bikes = ''
  const cols = ['accent', 'glow', 'leaf'] as const
  const fend: Record<(typeof cols)[number], string> = { accent: '', glow: '', leaf: '' }
  for (const [bx0, n, ci] of [[wx + H * 0.22, 7, 0], [cx + cw * 0.18, 8, 1], [nx - H * 0.36, 5, 2]] as const) {
    for (let k = 0; k < n; k++) {
      const s = H * 0.026
      const bx = bx0 + k * s * 1.5
      bikes += bicycle(bx, y0, s)
      fend[cols[(ci + (k % 4 === 3 ? 1 : 0)) % 3]] += rect(bx + s * 0.7, y0 - s * 1.08, s * 0.9, s * 0.18) + rect(bx + s * 1.6, y0 - s * 1.32, s * 0.32, s * 0.22)
    }
  }
  add(out, 'ink', bikes)
  for (const k of cols) add(out, k, fend[k])
  drawTrees(c, trees)
  base(c)
  lowSpots(c, 130 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [1, 2, 3])
    const y = H * 0.975
    if (k === 0) {
      // ein Roboter führt Besucher
      robot(c, x - H * 0.08, H * 0.2)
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
function fireWall(x: number, y: number, w: number, h: number, H: number, steps = [0, 1, 2, 1, 0]): { wall: string; caps: string } {
  const st = H * 0.022
  let d = `M${f(x)} ${f(y)} V${f(y - h)}`
  let caps = ''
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
  const lw = H * 0.7
  const lh = hall(ax - lw / 2, y0, lw, H * 0.13, H, r)
  a.body += lh.body
  a.cols += lh.cols
  a.roofs += roof(ax, y0 - H * 0.13 + H * 0.008, lw * 1.2, H * 0.1)
  a.gold += rect(ax - H * 0.06, y0 - H * 0.122, H * 0.12, H * 0.02)
  a.win += rect(ax - H * 0.02, y0 - H * 0.05, H * 0.04, H * 0.05)
  // Bibliothek (御书楼): dreistöckig mit gestuften Dächern
  const lib = ax + lw / 2 + H * 0.36
  const zones: [number, number][] = [[gx, gw / 2 + H * 0.06], [ax, lw / 2 + H * 0.04], [lib, H * 0.2]]
  a.body += rect(lib - H * 0.11, y0 - H * 0.24, H * 0.22, H * 0.24)
  a.roofs += roof(lib, y0 - H * 0.24 + H * 0.006, H * 0.24, H * 0.06) + roof(lib, y0 - H * 0.16 + H * 0.005, H * 0.3, H * 0.045) + roof(lib, y0 - H * 0.08 + H * 0.005, H * 0.32, H * 0.04)
  for (const fy of [0.21, 0.13]) for (let q = 0; q < 4; q++) a.win += rect(lib - H * 0.085 + q * H * 0.047, y0 - H * fy, H * 0.028, H * 0.035)
  a.cols += rect(lib - H * 0.022, y0 - H * 0.065, H * 0.044, H * 0.065)
  a.gold += rect(lib - H * 0.035, y0 - H * 0.235, H * 0.07, H * 0.016)
  const trees = newTrees()
  const tk: TreeKind[] = ['kampfer', 'bambus', 'kiefer', 'jung', 'kampfer', 'pappel']
  let k = Math.floor(r() * tk.length)
  // Nebengebäude im Wechsel: Höfe hinter Brandmauern, Wandelgang, zweistöckiger Pavillon, Lehrhaus mit Walmdach
  let kind = Math.floor(r() * 7)
  let last = -1
  let pav = -W
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    if (inZone(x, zones) || inZone(x + H * 0.12, zones)) {
      x += H * 0.04
      continue
    }
    if (kind === last) kind = (kind + 1) % 7
    if (kind === 2 && x - pav < W * 0.4) kind = 4
    if (kind === 2) pav = x
    last = kind
    if (kind === 4 && !inZone(x + H * 0.22, zones)) {
      // steinerner Ehrenbogen (牌坊): vier Pfeiler, drei Dächer, die Mitte höher, goldene Tafel
      const w = H * 0.22
      for (const q of [0, 0.3, 0.7, 1]) a.body += rect(x + q * w - H * 0.006, y0 - H * (q === 0 || q === 1 ? 0.09 : 0.12), H * 0.012, H * (q === 0 || q === 1 ? 0.09 : 0.12))
      a.body += rect(x, y0 - H * 0.085, w, H * 0.012) + rect(x + w * 0.3, y0 - H * 0.115, w * 0.4, H * 0.014)
      a.gold += rect(x + w * 0.36, y0 - H * 0.112, w * 0.28, H * 0.009)
      a.roofs += roof(x + w / 2, y0 - H * 0.12, w * 0.5, H * 0.03) + roof(x + w * 0.15, y0 - H * 0.09, w * 0.4, H * 0.022) + roof(x + w * 0.85, y0 - H * 0.09, w * 0.4, H * 0.022)
      a.caps += rect(x - H * 0.01, y0 - H * 0.008, H * 0.02, H * 0.008) + rect(x + w - H * 0.01, y0 - H * 0.008, H * 0.02, H * 0.008)
      x += w
    } else if (kind === 5) {
      // Stelenpavillon: vier Säulen, Dach, darin eine Stele auf dem Schildkrötensockel
      const w = H * 0.1
      a.body += rect(x - H * 0.006, y0 - H * 0.01, w + H * 0.012, H * 0.01)
      for (const q of [0.04, 0.86]) a.cols += rect(x + q * w, y0 - H * 0.08, H * 0.008, H * 0.07)
      a.win += rect(x + w * 0.36, y0 - H * 0.062, w * 0.28, H * 0.046)
      a.caps += `M${f(x + w * 0.28)} ${f(y0 - H * 0.01)} q${f(w * 0.22)} ${f(-H * 0.014)} ${f(w * 0.44)} 0 Z` + rect(x + w * 0.42, y0 - H * 0.055, w * 0.16, H * 0.002) + rect(x + w * 0.42, y0 - H * 0.048, w * 0.16, H * 0.002)
      a.roofs += roof(x + w / 2, y0 - H * 0.078, w * 1.5, H * 0.04)
      x += w
    } else if (kind === 6 && !inZone(x + H * 0.3, zones)) {
      // Teich mit Buckelbrücke aus Stein und Lotosblättern
      const w = H * 0.3
      add(out, 'water', `M${f(x)} ${f(y0)} Q${f(x + w / 2)} ${f(y0 - H * 0.03)} ${f(x + w)} ${f(y0)} Z`)
      a.body += `M${f(x + w * 0.2)} ${f(y0)} Q${f(x + w / 2)} ${f(y0 - H * 0.07)} ${f(x + w * 0.8)} ${f(y0)} H${f(x + w * 0.64)} A${f(w * 0.14)} ${f(w * 0.12)} 0 0 0 ${f(x + w * 0.36)} ${f(y0)} Z`
      for (let q = 0.24; q < 0.78; q += 0.04) {
        const tt = (q - 0.2) / 0.6
        a.caps += rect(x + w * q, y0 - H * 0.07 * 2 * tt * (1 - tt) * 2 - H * 0.008, 0.7, H * 0.008)
      }
      let lotus = ''
      for (const q of [0.06, 0.12, 0.86, 0.92]) lotus += `M${f(x + w * q - H * 0.01)} ${f(y0 - H * 0.004)} a${f(H * 0.01)} ${f(H * 0.004)} 0 1 0 ${f(H * 0.02)} 0 Z`
      add(out, 'leaf', lotus)
      x += w
    } else if (kind === 0) {
      // ein bis zwei Höfe hinter weißen Brandmauern, verschieden gestuft
      const n = 1 + Math.floor(r() * 2)
      for (let q = 0; q < n && !inZone(x + H * 0.22, zones); q++) {
        const w = H * (0.18 + r() * 0.08)
        const h = H * (0.1 + r() * 0.04)
        const fw = fireWall(x, y0, w, h, H, q % 2 ? [0, 1, 0] : [0, 1, 2, 1, 0])
        a.wall += fw.wall
        a.caps += fw.caps
        a.roofs += roof(x + w / 2, y0 - h - H * 0.03, w * 0.7, H * 0.04)
        // Mauerfuß aus Stein, Tor mit eigenem Dach und Tafel, daneben ein Mondtor oder ein Gitterfenster
        a.caps += rect(x, y0 - H * 0.012, w, H * 0.003)
        const gx = x + w * (q % 2 ? 0.62 : 0.2)
        a.caps += rect(gx, y0 - h * 0.62, w * 0.18, h * 0.62)
        a.roofs += roof(gx + w * 0.09, y0 - h * 0.62 + H * 0.003, w * 0.3, H * 0.016)
        a.gold += rect(gx + w * 0.03, y0 - h * 0.58, w * 0.12, H * 0.008)
        a.cols += rect(gx + w * 0.02, y0 - h * 0.48, w * 0.14, h * 0.48)
        a.caps += rect(gx + w * 0.09 - 0.4, y0 - h * 0.48, 0.8, h * 0.48)
        if (q % 2 === 0) {
          a.win += circle(x + w * 0.68, y0 - h * 0.45, h * 0.2)
          a.caps += `M${f(x + w * 0.68 - h * 0.2)} ${f(y0 - h * 0.45)} h${f(h * 0.4)} M${f(x + w * 0.68)} ${f(y0 - h * 0.65)} v${f(h * 0.4)}`
        } else {
          a.win += rect(x + w * 0.12, y0 - h * 0.7, w * 0.3, h * 0.24)
          for (let k = 1; k < 4; k++) a.caps += rect(x + w * (0.12 + k * 0.075) - 0.4, y0 - h * 0.7, 0.8, h * 0.24)
          a.caps += rect(x + w * 0.12, y0 - h * 0.58 - 0.4, w * 0.3, 0.8)
        }
        x += w + H * 0.008
      }
    } else if (kind === 1) {
      // Wandelgang mit roten Säulen und langem Dach
      const w = H * (0.3 + r() * 0.1)
      if (inZone(x + w, zones)) {
        x += H * 0.04
        continue
      }
      const h = H * 0.065
      for (let q = 0; q <= 6; q++) a.cols += rect(x + (q * (w - H * 0.01)) / 6, y0 - h, H * 0.01, h)
      a.body += rect(x, y0 - H * 0.016, w, H * 0.016)
      // Sitzbank mit geschwungener Lehne (美人靠), Gitterfries unter der Traufe, Laternen
      for (let q = x + H * 0.004; q < x + w; q += H * 0.007) a.caps += rect(q, y0 - H * 0.03, 0.7, H * 0.014)
      a.caps += `M${f(x)} ${f(y0 - H * 0.03)} Q${f(x + w / 2)} ${f(y0 - H * 0.036)} ${f(x + w)} ${f(y0 - H * 0.03)}`
      for (let q = 0; q < 6; q++) {
        const fx = x + (q * (w - H * 0.01)) / 6 + H * 0.01
        a.caps += rect(fx, y0 - h + H * 0.002, (w - H * 0.01) / 6 - H * 0.01, H * 0.004)
        if (q % 2) a.red += circle(fx + (w - H * 0.01) / 12 - H * 0.005, y0 - h + H * 0.016, H * 0.006)
      }
      a.roofs += roof(x + w / 2, y0 - h + H * 0.004, w * 1.06, H * 0.035)
      x += w
    } else if (kind === 2) {
      // zweistöckiger Pavillon auf Sockel (文昌阁)
      const w = H * 0.14
      a.body += rect(x, y0 - H * 0.03, w * 1.2, H * 0.03) + rect(x + w * 0.1, y0 - H * 0.17, w, H * 0.14)
      a.cols += rect(x + w * 0.5, y0 - H * 0.08, w * 0.2, H * 0.05)
      for (let q = 0; q < 3; q++) {
        a.win += rect(x + w * (0.26 + q * 0.22), y0 - H * 0.155, w * 0.16, H * 0.04)
        a.caps += rect(x + w * (0.34 + q * 0.22) - 0.4, y0 - H * 0.155, 0.8, H * 0.04) + rect(x + w * (0.26 + q * 0.22), y0 - H * 0.135 - 0.4, w * 0.16, 0.8)
      }
      for (let q = x + w * 0.1; q < x + w * 1.1; q += H * 0.007) a.caps += rect(q, y0 - H * 0.108, 0.7, H * 0.012)
      a.caps += rect(x + w * 0.06, y0 - H * 0.108, w * 1.08, H * 0.003)
      a.gold += rect(x + w * 0.45, y0 - H * 0.168, w * 0.3, H * 0.008)
      a.roofs += roof(x + w * 0.6, y0 - H * 0.17 + H * 0.004, w * 1.4, H * 0.06) + roof(x + w * 0.6, y0 - H * 0.095 + H * 0.004, w * 1.5, H * 0.035)
      x += w * 1.2
    } else if (kind === 3) {
      // Lehrhaus: graue Wand, Walmdach, Gitterfenster
      const w = H * (0.22 + r() * 0.06)
      const h = H * 0.09
      a.body += rect(x, y0 - h, w, h)
      a.roofs += roof(x + w / 2, y0 - h + H * 0.006, w * 1.15, H * 0.05)
      // Säulengang vorn, Gitterfenster, Tür mit Tafel darüber, Steinsockel
      a.caps += rect(x, y0 - H * 0.01, w, H * 0.003)
      for (let q = 0; q <= 5; q++) a.cols += rect(x + w * 0.02 + (q * w * 0.94) / 5, y0 - h, H * 0.006, h)
      for (const q of [0, 1, 3, 4]) {
        const lx = x + w * (0.06 + q * 0.188)
        a.win += rect(lx, y0 - h * 0.74, w * 0.13, h * 0.4)
        for (let k = 1; k < 3; k++) a.caps += rect(lx + (k * w * 0.13) / 3 - 0.4, y0 - h * 0.74, 0.8, h * 0.4)
        a.caps += rect(lx, y0 - h * 0.54 - 0.4, w * 0.13, 0.8)
      }
      a.caps += rect(x + w * 0.44, y0 - h * 0.7, w * 0.12, h * 0.7)
      a.gold += rect(x + w * 0.42, y0 - h * 0.88, w * 0.16, H * 0.01)
      x += w
    }
    kind = (kind + 1 + Math.floor(r() * 3)) % 7
    const tkind = tk[k++ % tk.length]
    plant(trees, tkind, x + H * 0.07, y0 + H * 0.004, H * (tkind === 'kampfer' ? 0.14 : tkind === 'bambus' ? 0.17 : 0.15) * (0.85 + r() * 0.3), r)
    x += H * 0.14
  }
  plant(trees, 'kampfer', ax - lw / 2 - H * 0.1, y0 + H * 0.004, H * 0.17, r)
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
  base(c, 0.52, 'ufer')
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
  // Ufergasse: Holzläden, Wohnhäuser, Teehaus, kleiner Tempel des Drachenkönigs, Speicher, Torhaus, nie zweimal dasselbe nebeneinander
  const kinds: Alt[] = ['holzladen', 'wohn', 'teehaus', 'speicher', 'torhaus', 'hof']
  let temple = W * (0.1 + r() * 0.3)
  const door: Partial<Record<Alt, [number, number]>> = { holzladen: [0.35, 0.65], wohn: [0.44, 0.58], tempel: [0.4, 0.6], speicher: [0.42, 0.58] }
  let ki = Math.floor(r() * kinds.length)
  let last: Alt | '' = ''
  const tks: TreeKind[] = ['weide', 'kampfer', 'bambus', 'weide', 'jung']
  let ti = Math.floor(r() * tks.length)
  for (let x = -H * 0.04 + r() * 30; x < W + 20; ) {
    if (inZone(x, zones) || inZone(x + H * 0.1, zones)) {
      x += H * 0.04
      continue
    }
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n && !inZone(x + H * 0.22, zones); k++) {
      let kind = kinds[ki % kinds.length]
      ki += 1 + Math.floor(r() * 2)
      if (kind === last) kind = kinds[ki++ % kinds.length]
      if (x > temple) {
        kind = 'tempel'
        temple += W * 0.6
      }
      last = kind
      const w = H * (kind === 'hof' ? 0.26 : kind === 'tempel' ? 0.15 : kind === 'teehaus' ? 0.2 : kind === 'speicher' ? 0.13 : 0.15 + r() * 0.07)
      altBau(t, kind, x, yb, w, H, r)
      // Beifuß in Bündeln neben der Tür
      const d = door[kind]
      if (d) for (const dx of [x + w * d[0] - H * 0.004, x + w * d[1] + H * 0.004]) ai += `M${f(dx)} ${f(yb - H * 0.034)} l${f(-H * 0.004)} ${f(H * 0.022)} l${f(H * 0.008)} 0 Z`
      x += w + H * (0.004 + r() * 0.01)
    }
    const tk = tks[ti++ % tks.length]
    plant(trees, tk, x + H * 0.05, yb + H * 0.002, H * (tk === 'weide' ? 0.16 : tk === 'bambus' ? 0.15 : 0.13) * (0.85 + r() * 0.3), r)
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
    [yb + H * 0.06, H * 0.09, H * 0.7],
    [y0 + H * 0.01, H * 0.12, H * 0.92],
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

/** Ware auf einer Decke: Rad, Ventilator, Bücherstapel, Lampe, Koffer, Gitarre; Grundlinie y, Größe s */
function ware(kind: number, x: number, y: number, s: number): { ink: string; wall: string; roof: string } {
  const o = { ink: '', wall: '', roof: '' }
  if (kind === 0) o.ink += bicycle(x, y, s * 0.5)
  else if (kind === 1) o.ink += `M${f(x + s * 0.3)} ${f(y)} v${f(-s * 0.5)} M${f(x + s * 0.15)} ${f(y)} h${f(s * 0.3)}` + circle(x + s * 0.3, y - s * 0.78, s * 0.28)
  else if (kind === 2) for (let q = 0; q < 4; q++) o.wall += rect(x + (q % 2) * s * 0.06, y - s * (0.16 + q * 0.16), s * 0.6, s * 0.16)
  else if (kind === 3) o.ink += `M${f(x)} ${f(y)} h${f(s * 0.3)} M${f(x + s * 0.15)} ${f(y)} l${f(s * 0.2)} ${f(-s * 0.6)} l${f(s * 0.25)} ${f(s * 0.12)}`
  else if (kind === 4) {
    o.roof += rect(x, y - s * 0.6, s * 0.8, s * 0.6)
    o.ink += `M${f(x + s * 0.3)} ${f(y - s * 0.6)} v${f(-s * 0.1)} h${f(s * 0.2)} v${f(s * 0.1)}`
  } else {
    o.roof += circle(x + s * 0.2, y - s * 0.2, s * 0.2) + circle(x + s * 0.45, y - s * 0.22, s * 0.15)
    o.ink += `M${f(x + s * 0.55)} ${f(y - s * 0.24)} L${f(x + s * 1.0)} ${f(y - s * 0.5)}`
  }
  return o
}

/**
 * HSK 5, Rolle 16, Bewerbung für Hamburg: Juni auf dem Campus. In der Mitte das große Wohnheim, an den Balkonen hängen
 * rote Spruchbänder der Absolventen; davor zwischen zwei Laternenmasten das Spruchband des Flohmarkts, darunter in zwei
 * Reihen Decken mit Rädern, Ventilatoren, Büchern, Koffern, Verkäufer und Käufer, zwei Sonnenschirme. Links und rechts
 * Kantine, Bibliothek mit Säulen und Treppe, ein Lehrhaus, Gardenienhecken, Platanen und Schnurbäume. Unten wird
 * gehandelt, jemand schiebt ein Rad weg, Kartons mit Büchern
 */
function flohmarkt(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.45 + r() * 120, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.26, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const yb = y0 - H * 0.1
  farBlocks(c, yb, 0.06, 0.12)
  const cx = between(c, W * 0.5)
  const t = newTown()
  const trees = newTrees()
  const hedge = newTrees()
  // das Wohnheim: langer Riegel mit Balkonen, drei rote Spruchbänder auf verschiedenen Stockwerken, Wassertank oben
  const dw = H * 1.0
  const dh = H * 0.24
  house(t, cx - dw / 2, yb, dw, dh, H, r, 'balkon', 'haus', false, 0.08)
  for (const [fx, fy, fwid] of [[0.06, 0.84, 0.3], [0.58, 0.68, 0.34]] as const) t.red += rect(cx - dw / 2 + dw * fx, yb - dh * fy, dw * fwid, H * 0.018)
  // links und rechts: Kantine, Bibliothek, Lehrhaus, Bäume und Gardenienhecken im Wechsel
  const kinds = ['bibliothek', 'labor', 'laden', 'wohnheim', 'altbau', 'hoch', 'kantine'] as const
  let ki = Math.floor(r() * kinds.length)
  let tk = Math.floor(r() * 4)
  const lib = new Set<number>()
  const place = (x: number, dir: 1 | -1): number => {
    let k = kinds[ki % kinds.length]
    ki += 1 + (r() < 0.3 ? 1 : 0)
    // die Bibliothek nur einmal je Seite
    if (k === 'bibliothek' && lib.has(dir)) k = kinds[ki++ % kinds.length]
    if (k === 'bibliothek') lib.add(dir)
    const w = H * (k === 'bibliothek' ? 0.42 : k === 'hoch' ? 0.16 : k === 'laden' ? 0.3 : k === 'wohnheim' ? 0.24 : 0.26 + r() * 0.08)
    const x0 = dir > 0 ? x : x - w
    if (k === 'bibliothek') {
      // breite Treppe, Säulenreihe, Attika mit Inschrift, flache Kuppel auf dem Mittelteil, Fahrräder davor
      t.body += rect(x0 + w * 0.06, yb - H * 0.15, w * 0.88, H * 0.13) + rect(x0, yb - H * 0.02, w, H * 0.02)
      for (let q = 0; q < 3; q++) t.trim += rect(x0 + w * 0.02 * q, yb - H * 0.02 + q * H * 0.007, w - w * 0.04 * q, H * 0.002)
      t.trim += rect(x0 + w * 0.04, yb - H * 0.16, w * 0.92, H * 0.012)
      t.lit += rect(x0 + w * 0.36, yb - H * 0.157, w * 0.28, H * 0.006)
      for (let q = 1; q < 10; q++) {
        t.win += rect(x0 + w * 0.06 + ((q - 0.5) * w * 0.88) / 10 - w * 0.02, yb - H * 0.13, w * 0.04, H * 0.05)
        t.trim += rect(x0 + w * 0.06 + (q * w * 0.88) / 10 - 1, yb - H * 0.14, 2, H * 0.12)
      }
      t.body += `M${f(x0 + w * 0.36)} ${f(yb - H * 0.16)} Q${f(x0 + w / 2)} ${f(yb - H * 0.22)} ${f(x0 + w * 0.64)} ${f(yb - H * 0.16)} Z`
      t.trim += rect(x0 + w / 2 - 0.6, yb - H * 0.23, 1.2, H * 0.02)
      t.lit += rect(x0 + w * 0.44, yb - H * 0.08, w * 0.12, H * 0.06)
      t.trim += rect(x0 + w / 2 - 0.5, yb - H * 0.08, 1, H * 0.06)
    } else bau(t, k, x0, yb, w, H, r)
    const gap = H * (0.12 + r() * 0.06)
    const tx = dir > 0 ? x0 + w + gap / 2 : x0 - gap / 2
    const tkind = (['schnur', 'weide', 'ginkgo', 'jung'] as const)[tk++ % 4]
    plant(trees, tkind, tx, yb + H * 0.002, H * (tkind === 'ginkgo' ? 0.18 : 0.15 + r() * 0.05), r)
    if (tk % 2) {
      gardenia(hedge, tx - H * 0.05, yb + H * 0.004, H * 0.08, r)
      gardenia(hedge, tx + H * 0.05, yb + H * 0.004, H * 0.07, r)
    }
    return dir > 0 ? x0 + w + gap : x0 - gap
  }
  for (let x = cx + dw / 2 + H * 0.1; x < W + 20; ) x = place(x, 1)
  for (let x = cx - dw / 2 - H * 0.1; x > -20; ) x = place(x, -1)
  drawTown(c, t)
  drawTrees(c, trees)
  drawTrees(c, hedge)
  // der Platz vor dem Wohnheim
  const mx0 = cx - H * 0.78
  const mx1 = cx + H * 0.78
  add(out, 'ground', rect(mx0 - H * 0.1, yb, mx1 - mx0 + H * 0.2, y0 - yb))
  // Laternenmasten mit Spruchband dazwischen (毕业跳蚤市场)
  const by = yb - H * 0.075
  add(out, 'ink', `M${f(mx0)} ${f(y0 - H * 0.01)} V${f(by - H * 0.02)} M${f(mx1)} ${f(y0 - H * 0.01)} V${f(by - H * 0.02)} M${f(mx0)} ${f(by)} Q${f(cx)} ${f(by + H * 0.03)} ${f(mx1)} ${f(by)}`)
  add(out, 'glow', rect(mx0 - H * 0.012, by - H * 0.032, H * 0.024, H * 0.016) + rect(mx1 - H * 0.012, by - H * 0.032, H * 0.024, H * 0.016))
  const bw = H * 0.6
  add(out, 'accent', `M${f(cx - bw / 2)} ${f(by + H * 0.022)} Q${f(cx)} ${f(by + H * 0.036)} ${f(cx + bw / 2)} ${f(by + H * 0.022)} V${f(by + H * 0.052)} Q${f(cx)} ${f(by + H * 0.066)} ${f(cx - bw / 2)} ${f(by + H * 0.052)} Z`)
  let marks = ''
  for (let q = 0; q < 6; q++) marks += rect(cx - bw * 0.36 + q * bw * 0.13, by + H * 0.034, bw * 0.06, H * 0.018)
  add(out, 'snow', marks)
  // Sonnenschirme an Stangen
  for (const [ux, cls] of [[cx - H * 0.42, 'glow'], [cx + H * 0.5, 'accent']] as const) {
    add(out, 'ink', `M${f(ux)} ${f(y0 - H * 0.04)} V${f(y0 - H * 0.17)}`)
    add(out, cls, `M${f(ux - H * 0.09)} ${f(y0 - H * 0.14)} L${f(ux)} ${f(y0 - H * 0.18)} L${f(ux + H * 0.09)} ${f(y0 - H * 0.14)} Z`)
  }
  // zwei Reihen Decken mit Ware, Verkäufer sitzen dahinter, Käufer stehen davor
  const mats = { accent: '', glow: '', leaf: '', roof: '' }
  const w2 = { ink: '', wall: '', roof: '' }
  let body = ''
  let heads = ''
  let wi = Math.floor(r() * 6)
  let mi = 0
  for (const [my, s] of [[yb + H * 0.045, H * 0.065], [y0 - H * 0.008, H * 0.085]] as const) {
    for (let x = mx0 + (s > H * 0.07 ? H * 0.06 : 0); x < mx1 - H * 0.1; ) {
      const mw = s * (2 + r() * 0.8)
      const col = (['accent', 'glow', 'leaf', 'roof'] as const)[mi++ % 4]
      const d = s * 0.22
      mats[col] += `M${f(x)} ${f(my)} L${f(x + d)} ${f(my - d)} H${f(x + mw + d)} L${f(x + mw)} ${f(my)} Z`
      for (let q = 0; q < 2; q++) {
        const o = ware(wi++ % 6, x + mw * (0.12 + q * 0.4), my - d * 0.4, s * 0.6)
        w2.ink += o.ink
        w2.wall += o.wall
        w2.roof += o.roof
      }
      const p = figure(x + mw * 0.92, my - d, s * 0.8, -1, 'sitz')
      body += p.body
      heads += p.head
      if (r() < 0.55) {
        const q = figure(x + mw * 0.5, my + H * 0.004, s, r() < 0.5 ? 1 : -1, 'schau')
        body += q.body
        heads += q.head
      }
      x += mw + s * (0.5 + r() * 0.8)
    }
  }
  for (const k of ['accent', 'glow', 'leaf', 'roof'] as const) add(out, k, mats[k])
  add(out, 'roof', w2.roof)
  add(out, 'wall', w2.wall)
  add(out, 'ink', w2.ink + body)
  add(out, 'inkfill', heads)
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

/** Bäume im kleinen Bild: Kronen und Blätter auf Klassen, die es dort gibt */
function miniTrees(out: InkShape[], t: Trees) {
  add(out, 'arch', t.under + t.crown)
  add(out, 'ink', t.trunk)
  add(out, 'inkfill', t.pads)
  add(out, 'snow', t.white)
  add(out, 'blossom', t.pink)
}

/** Häuserreihe im kleinen Bild: Dächer dunkel, Fenster hell */
function miniTown(out: InkShape[], t: Town) {
  add(out, 'arch', t.body)
  add(out, 'snow', t.win)
  add(out, 'glow', t.lit)
  add(out, 'inkfill', t.roof + t.trim)
  add(out, 'accent', t.red)
  add(out, 'arch', t.leaf)
}

/** Fensterraster für kleine Bilder */
function miniWindows(x0: number, x1: number, y0: number, y1: number, dx: number, dy: number, w = 1.5, h = 1.5): string {
  let d = ''
  for (let y = y0; y <= y1; y += dy) for (let x = x0; x <= x1; x += dx) d += rect(x, y, w, h)
  return d
}

/** Kleines Bild der Rollen 9–16 für „Alle Rollen“: das Hauptmotiv links und in der Mitte, rechts sitzt das Siegel */
export function miniHsk5_2(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  const one = () => 0.5
  switch (kind as Scene) {
    case 'morgengymnastik': {
      hills2(0.6, 'sanft', 0.3, [50, 70], [-8, 6])
      const yb = H * 0.6
      ground(0.6)
      // Lehrgebäude: zwei Flügel, Mittelbau mit Uhr, oben rote Schriftzeichen auf Stützen
      add(out, 'arch', rect(3, yb - 11, 21, 11) + rect(44, yb - 11, 21, 11) + rect(24, yb - 16, 20, 16))
      add(out, 'snow', miniWindows(5, 21, yb - 9, yb - 3, 3.2, 3.2) + miniWindows(46, 62, yb - 9, yb - 3, 3.2, 3.2) + rect(26, yb - 8, 16, 1.4) + rect(26, yb - 4.5, 16, 1.4) + circle(34, yb - 12.4, 2))
      add(out, 'inkfill', rect(2.5, yb - 11.7, 22, 0.8) + rect(43.5, yb - 11.7, 22, 0.8) + rect(23.5, yb - 16.7, 21, 0.8))
      add(out, 'ink', `M34 ${f(yb - 12.4)} v-1.4 M34 ${f(yb - 12.4)} h1.1 M27 ${f(yb - 16.5)} v-1.4 M41 ${f(yb - 16.5)} v-1.4`)
      let chars = ''
      for (let q = 0; q < 5; q++) chars += rect(26 + q * 3.3, yb - 20.6, 2.5, 2.5)
      add(out, 'accent', chars)
      // Fahnenmast mit roter Fahne, Tribüne vor dem Mittelbau
      add(out, 'ink', `M70 ${f(yb + 2)} V5`)
      add(out, 'accent', `M70 5 q4 -1 8 0 v4.5 q-4 -1 -8 0 Z`)
      add(out, 'inkfill', roof(34, yb - 3.6, 15, 2.6))
      add(out, 'ink', `M28.5 ${f(yb)} v-3.4 M39.5 ${f(yb)} v-3.4`)
      // Sportplatz: rote Bahn, Schüler in zwei Reihen mit weißen Hemden
      add(out, 'accent', rect(-2, yb + 1, k.W + 4, 1.2) + rect(-2, H - 3, k.W + 4, 1.8))
      // Schüler: Kopf, weißes Hemd mit Rand, Arme hoch, Beine
      let limbs = ''
      let shirt = ''
      let head = ''
      for (const [y, s, x0, dx] of [[yb + 9.5, 8, 7, 9], [yb + 16.5, 9.5, 3, 10.5]] as const)
        for (let x = x0; x < 82; x += dx) {
          const n = y - s * 0.8
          head += circle(x, n - s * 0.13, s * 0.13)
          shirt += `M${f(x - s * 0.13)} ${f(n)} H${f(x + s * 0.13)} L${f(x + s * 0.11)} ${f(y - s * 0.42)} H${f(x - s * 0.11)} Z`
          limbs += `M${f(x - s * 0.12)} ${f(n + s * 0.04)} L${f(x - s * 0.3)} ${f(n - s * 0.26)} M${f(x + s * 0.12)} ${f(n + s * 0.04)} L${f(x + s * 0.3)} ${f(n - s * 0.26)} M${f(x - s * 0.06)} ${f(y - s * 0.42)} L${f(x - s * 0.12)} ${f(y)} M${f(x + s * 0.06)} ${f(y - s * 0.42)} L${f(x + s * 0.12)} ${f(y)}`
        }
      add(out, 'ink', limbs)
      add(out, 'snow', shirt)
      add(out, 'ink', shirt)
      add(out, 'inkfill', head)
      return true
    }
    case 'birnbluete': {
      hills2(0.66, 'sanft', 0.34, [50, 70], [-8, 6])
      const y = H * 0.78
      ground(0.78)
      // Opas Hof: Mauer mit Kappe, Haupthaus mit Ziegeldach, Gitterfenstern und roter Tür, Tor mit Dach links
      const t = newTown()
      t.body += rect(16, y - 4, 56, 4) + rect(30, y - 12, 30, 8)
      t.trim += rect(15.5, y - 4.7, 57, 0.7)
      t.roof += roof(45, y - 11.6, 36, 5.5)
      for (const x of [32.5, 37.5, 50, 55]) {
        t.win += rect(x, y - 10.2, 3.2, 3.2)
        t.trim += rect(x + 1.4, y - 10.2, 0.4, 3.2) + rect(x, y - 8.8, 3.2, 0.4)
      }
      t.red += rect(43.4, y - 10.4, 3.2, 6.4) + rect(42.2, y - 10.4, 0.7, 5.6) + rect(47.1, y - 10.4, 0.7, 5.6)
      t.body += rect(18, y - 9, 7, 9)
      t.roof += roof(21.5, y - 8.6, 10, 2.8)
      t.red += rect(19.6, y - 6.6, 3.8, 6.6)
      t.body += rect(66, y - 8, 9, 4)
      t.roof += roof(70.5, y - 7.7, 11, 2.4)
      miniTown(out, t)
      // zwei große blühende Birnbäume im Hof, Pappel, Folientunnel
      const tr = newTrees()
      pearTree(tr, 33, y - 1, 20, one)
      pearTree(tr, 59, y - 1, 17, one)
      miniTrees(out, tr)
      add(out, 'arch', `M80 ${f(y - 3)} Q78 ${f(y - 14)} 80 ${f(y - 22)} Q82 ${f(y - 14)} 80 ${f(y - 3)} Z`)
      add(out, 'ink', `M80 ${f(y)} V${f(y - 20)}`)
      const tn = tunnel(86, y, 24, 6)
      add(out, 'wall', tn.skin)
      add(out, 'ink', tn.ribs)
      // vorn der Esel am Pflug
      const d = donkey(6, H - 1, 9)
      add(out, 'inkfill', d.body)
      add(out, 'snow', d.light)
      add(out, 'accent', d.collar)
      add(out, 'ink', d.line + `M11.6 ${f(H - 6.6)} L2 ${f(H - 3)}`)
      return true
    }
    case 'heilkunde': {
      hills2(0.66, 'sanft', 0.36, [50, 70], [-8, 6])
      const y = H * 0.82
      ground(0.82)
      // Turm der Klinik für Chinesische Medizin: Doppeldach, rote Tafel, Flügel mit Dächern, Säulen am Eingang
      add(out, 'arch', rect(33, y - 25, 18, 25) + rect(36.5, y - 30, 11, 5) + rect(15, y - 13, 18, 13) + rect(51, y - 13, 18, 13))
      add(out, 'snow', miniWindows(35, 47, y - 20, y - 7, 3.1, 3.4, 1.5, 2) + miniWindows(17, 29, y - 10, y - 4, 3.2, 3.2) + miniWindows(53, 65, y - 10, y - 4, 3.2, 3.2))
      add(out, 'inkfill', roof(42, y - 24.6, 26, 4.4) + roof(42, y - 29.6, 17, 3.6) + roof(24, y - 12.6, 22, 3.4) + roof(60, y - 12.6, 22, 3.4))
      add(out, 'accent', rect(37.5, y - 23.2, 9, 2.4) + rect(36, y - 3.6, 0.9, 3.6) + rect(40, y - 3.6, 0.9, 3.6) + rect(43.1, y - 3.6, 0.9, 3.6) + rect(47.1, y - 3.6, 0.9, 3.6))
      add(out, 'glow', rect(38.6, y - 22.5, 1.2, 1) + rect(41.4, y - 22.5, 1.2, 1) + rect(44.2, y - 22.5, 1.2, 1) + rect(40.6, y - 3.4, 2.8, 3.4))
      // Krankenwagen mit rotem Kreuz und Blaulicht
      const v = van(70, y + 1, 13, true)
      add(out, 'wall', v.body)
      add(out, 'arch', v.win)
      add(out, 'accent', v.stripe + rect(74.4, y - 7, 1.2, 4) + rect(73, y - 5.6, 4, 1.2))
      add(out, 'glow', v.light)
      add(out, 'inkfill', v.wheels)
      // Ginkgos links, Regen
      add(out, 'ink', `M8 ${f(y)} V${f(y - 15)} M8 ${f(y - 9)} l-3 -3 M8 ${f(y - 11)} l3 -3`)
      add(out, 'arch', `M8 ${f(y - 21)} C2 ${f(y - 16)} 1 ${f(y - 7)} 8 ${f(y - 6)} C15 ${f(y - 7)} 14 ${f(y - 16)} 8 ${f(y - 21)} Z`)
      add(out, 'ink', 'M8 3 l-1.5 5 M24 2 l-1.5 5 M58 4 l-1.5 5 M70 2 l-1.5 5 M90 5 l-1.5 5')
      return true
    }
    case 'yamen': {
      hills2(0.64, 'sanft', 0.36, [50, 70], [-8, 6])
      const y = H * 0.82
      ground(0.82)
      // Gerichtshalle auf der Terrasse: rote Säulen, großes geschwungenes Dach, goldene Tafel
      add(out, 'arch', rect(18, y - 4, 52, 4) + rect(24, y - 14, 40, 10))
      add(out, 'inkfill', rect(17.5, y - 4.7, 53, 0.7) + roof(44, y - 13.6, 50, 7.4))
      let cols = ''
      for (let q = 0; q < 8; q++) cols += rect(25.4 + q * 5.2, y - 13.4, 1, 9.4)
      add(out, 'accent', cols)
      add(out, 'snow', rect(41.5, y - 11, 5, 7))
      add(out, 'glow', rect(40, y - 19.6, 8, 2) + circle(42.5, y - 8, 0.4) + circle(45.5, y - 8, 0.4))
      // Fahnenmasten mit roten Fahnen, Steinlöwen, Klagetrommel im Gestell
      add(out, 'ink', `M11 ${f(y)} V3 M78 ${f(y)} V3`)
      add(out, 'accent', `M11 3 q4 -1 8 0 v4.5 q-4 -1 -8 0 Z M78 3 q-4 -1 -8 0 v4.5 q4 -1 8 0 Z`)
      add(out, 'inkfill', stoneLion(19, y - 4, 4.5, 1) + stoneLion(69, y - 4, 4.5, -1))
      const dr = standDrum(5, y, 9)
      add(out, 'ink', dr.frame)
      add(out, 'accent', dr.drum)
      add(out, 'inkfill', dr.rim)
      return true
    }
    case 'olympiapark': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      const y = H * 0.84
      ground(0.84)
      // Linglong-Turm, daneben Vogelnest mit Stahlgeflecht und Wasserwürfel, Fahnen
      const ll = linglong(12, y, 36)
      add(out, 'arch', ll.shaft + ll.glass)
      add(out, 'inkfill', ll.plates)
      const bn = birdsNest(37, y, 30, 15)
      add(out, 'far', bn.shell)
      add(out, 'arch', bn.shell)
      let lat = ''
      for (let bx = 24; bx < 52; bx += 3.6) lat += `M${f(bx)} ${f(y - 1)} L${f(Math.min(50, bx + 5))} ${f(y - 13.5)} M${f(bx + 5)} ${f(y - 1)} L${f(Math.max(24, bx))} ${f(y - 13.5)}`
      add(out, 'ink', lat)
      add(out, 'snow', `M28 ${f(y - 15)} Q37 ${f(y - 12.6)} 46 ${f(y - 15)} Z`)
      const wc = waterCube(55, y, 18, 10, one)
      add(out, 'wall', wc.box)
      let bub = ''
      for (const [bx, by, rr] of [[58, 3, 1.4], [62, 6, 1.1], [66, 3.4, 1.6], [70, 6.6, 1.2], [59.6, 7.4, 0.9], [64, 8.4, 1], [68.4, 8.6, 0.8]] as const) bub += circle(bx, y - by, rr)
      add(out, 'water', bub)
      add(out, 'arch', bub)
      let fl = ''
      for (const x of [74, 78, 82]) fl += `M${x} ${f(y)} V${f(y - 12)}`
      add(out, 'ink', fl)
      add(out, 'accent', `M74 ${f(y - 12)} h3 v2 h-3 Z M82 ${f(y - 12)} h3 v2 h-3 Z`)
      add(out, 'glow', `M78 ${f(y - 12)} h3 v2 h-3 Z`)
      return true
    }
    case 'akademie': {
      hills2(0.72, 'sanft', 0.24, [40, 60], [-8, 6])
      add(out, 'accent', pavilion(64, H * 0.4, 9))
      const y = H * 0.74
      add(out, 'water', `M-2 ${f(y)} H${f(k.W + 2)} V${f(H + 2)} H-2 Z`)
      // Vortragshalle mit roten Säulen und großem Dach, Tor links, weiße Brandmauer rechts, Kampferbaum
      add(out, 'arch', rect(28, y - 10, 32, 10) + rect(6, y - 8, 14, 8))
      let cols = ''
      for (let q = 0; q < 6; q++) cols += rect(29.4 + q * 5.8, y - 9.6, 1, 9.6)
      add(out, 'accent', cols + rect(10.6, y - 6, 4.8, 6))
      add(out, 'snow', rect(42, y - 6, 4, 6))
      add(out, 'inkfill', roof(44, y - 9.6, 42, 6.4) + roof(13, y - 7.6, 18, 3.6))
      add(out, 'glow', rect(40.5, y - 14.2, 7, 1.6) + rect(10.2, y - 7.4, 5.6, 1))
      const fw = fireWall(63, y, 17, 8, 22)
      add(out, 'inkfill', roof(71.5, y - 9.4, 12, 3))
      add(out, 'wall', fw.wall)
      add(out, 'inkfill', fw.caps)
      add(out, 'ink', `M${f(71.5)} ${f(y - 4)} m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0`)
      const tr = newTrees()
      const cp = camphor(23.5, y, 14, one)
      tr.trunk += cp.trunk
      tr.under += cp.crown
      miniTrees(out, tr)
      // die Orangeninsel im Fluss
      add(out, 'arch', `M12 ${f(H * 0.92)} Q44 ${f(H * 0.84)} 78 ${f(H * 0.92)} Z`)
      return true
    }
    case 'drachenboot': {
      hills2(0.48, 'sanft', 0.28, [50, 70], [-8, 6])
      const yb = H * 0.5
      ground(0.5, true)
      // am anderen Ufer: Häuser mit Ziegeldächern und Fenstern, ein Teehaus, eine Weide
      const t = newTown()
      for (const [x, w, h] of [[1, 13, 7], [15, 12, 10], [35, 14, 7], [50, 11, 8], [62, 13, 10]] as const) {
        t.body += rect(x, yb - h, w, h)
        t.roof += roof(x + w / 2, yb - h + 0.4, w + 3, 3)
        if (h > 9) t.trim += rect(x - 0.6, yb - h * 0.5, w + 1.2, 0.7)
        t.win += rect(x + 2, yb - h + 2, 2.2, 1.8) + rect(x + w - 4.2, yb - h + 2, 2.2, 1.8)
        t.red += rect(x + w / 2 - 1, yb - 3.6, 2, 3.6)
      }
      miniTown(out, t)
      add(out, 'ink', `M30 ${f(yb)} V${f(yb - 13)} M30 ${f(yb - 12)} q-3 3 -4 9 M30 ${f(yb - 12)} q3 3 4 9 M30 ${f(yb - 10)} q-1.5 3 -2 8 M30 ${f(yb - 10)} q1.5 3 2 8`)
      add(out, 'ink', `M-2 ${f(yb + 0.6)} H${f(k.W + 2)}`)
      // zwei Boote: hinten klein, vorn groß mit Trommler, Drachenkopf und Ruderern
      for (const [x, y, len, s, cls] of [[30, H * 0.68, 46, 8, 'arch'], [4, H * 0.95, 66, 12, 'glow']] as const) {
        const b = dragonBoat(x, y, len, s, 1, one)
        add(out, cls, b.hull)
        add(out, 'accent', b.red + b.drum)
        add(out, 'ink', b.crew)
        add(out, 'arch', b.heads)
      }
      let buoys = ''
      for (let x = 2; x < 110; x += 5) buoys += circle(x, H * 0.76, 0.6)
      add(out, 'accent', buoys)
      return true
    }
    case 'flohmarkt': {
      hills2(0.6, 'sanft', 0.4, [50, 70], [-8, 6])
      const yb = H * 0.6
      ground(0.6)
      // Wohnheim mit Balkonen und roten Spruchbändern, links die Bibliothek mit Säulen und Kuppel
      add(out, 'arch', rect(28, yb - 23, 34, 23) + rect(3, yb - 12, 22, 12) + `M10 ${f(yb - 12)} Q14 ${f(yb - 17)} 18 ${f(yb - 12)} Z`)
      add(out, 'snow', miniWindows(30, 59, yb - 21, yb - 3, 3, 3.6, 1.5, 1.8))
      let rails = ''
      for (let q = 0; q < 5; q++) rails += rect(29, yb - 18.6 + q * 3.6, 32, 0.5)
      add(out, 'inkfill', rails + rect(27.5, yb - 23.7, 35, 0.8) + rect(2.5, yb - 12.7, 23, 0.8))
      let cols = ''
      for (let q = 0; q < 6; q++) cols += rect(4.6 + q * 3.6, yb - 10.4, 1.2, 9)
      add(out, 'snow', cols)
      add(out, 'accent', rect(30, yb - 17.8, 14, 2.6) + rect(46, yb - 10.6, 13, 2.6))
      // Laternenmasten mit Spruchband, Sonnenschirme, Decken mit Waren, Händler und Käufer
      add(out, 'ink', `M20 ${f(H - 4)} V${f(yb - 2)} M70 ${f(H - 4)} V${f(yb - 2)} M20 ${f(yb)} Q45 ${f(yb + 4)} 70 ${f(yb)}`)
      add(out, 'accent', rect(36, yb + 2.2, 18, 2.6))
      add(out, 'glow', rect(18.8, yb - 3, 2.4, 1.6) + rect(68.8, yb - 3, 2.4, 1.6))
      const u1 = umbrella(30, H * 0.8, 11)
      const u2 = umbrella(62, H * 0.82, 10)
      add(out, 'ink', u1.stick + u2.stick)
      add(out, 'accent', u1.canopy)
      add(out, 'glow', u2.canopy)
      add(out, 'accent', `M6 ${f(H - 2)} l3 -3.4 h16 l-3 3.4 Z`)
      add(out, 'glow', `M40 ${f(H - 2)} l3 -3.4 h16 l-3 3.4 Z`)
      add(out, 'arch', `M74 ${f(H - 2)} l3 -3.4 h14 l-3 3.4 Z`)
      const w1 = ware(2, 13, H - 4, 6)
      const w2 = ware(4, 47, H - 4, 6)
      add(out, 'wall', w1.wall)
      add(out, 'arch', w2.roof)
      add(out, 'ink', bicycle(20, H - 4.4, 2.6) + w2.ink)
      let ppl = ''
      for (const [x, pose, dir] of [[35, 'sitz', 1], [57, 'steh', -1], [66, 'geh', 1], [84, 'steh', -1]] as const) {
        const p = figure(x, H - 3, 9, dir, pose)
        ppl += p.body
        add(out, 'inkfill', p.head)
      }
      add(out, 'ink', ppl)
      return true
    }
  }
  return false
}
