// Landschaften der HSK-5-Rollen 17–24 (Lenas viertes Jahr, Juli bis Oktober), gezeichnet mit dem Werkzeugkasten aus
// ink.ts und den Häuserreihen aus scenery-hsk4.ts; Liste, Zusammenführung und Regeln in scenery-hsk5.ts. Aufbau wie in
// HSK 4: oben Himmel und Hauptmotiv, Hauptreihe auf der Grundlinie y0 in Gruppen mit Lücken, Mitte Nebel und Hügel für
// die Stationen, unten ein schmaler Streifen mit Menschen zwischen den Stationen.

import {
  add,
  foreBank,
  type ForeKind,
  between,
  bicycle,
  circle,
  columnCypress,
  crescent,
  type Ctx,
  cumulus,
  cyclist,
  f,
  fan,
  figure,
  geese,
  ginkgo,
  hangLantern,
  hills,
  type InkClass,
  lightString,
  lowOrder,
  lowSpots,
  mist,
  mountains,
  person,
  persimmonTree,
  pine,
  planeTree,
  poplar,
  rect,
  reeds,
  roof,
  scholarTree,
  sky,
  stall,
  steam,
  summerWillow,
} from './ink'
import { drawTown, edgeTrees, type FacadeStyle, house, type MiniKit, newTown, pick, type TopKind, windowRows } from './scenery-hsk4'

export const SCENES_HSK5_3 = ['nachtmarkt', 'tonkrieger', 'dunhuang', 'dampfkoerbe', 'liulichang', 'tauben', 'marathon', 'sternwarte'] as const
type Scene = (typeof SCENES_HSK5_3)[number]

/* ------------------------------------------------------------------ Helfer ------------------------------------------------------------------ */

/** Sammeltopf je Klasse, damit eine Rolle mit wenigen Pfaden auskommt; `flush` zeichnet in der angegebenen Reihenfolge */
type Bag = { [k in InkClass]?: string }
const put = (b: Bag, k: InkClass, d: string) => {
  b[k] = (b[k] ?? '') + d
}
const flush = (c: Ctx, b: Bag, order: InkClass[]) => {
  for (const k of order) add(c.out, k, b[k] ?? '')
}

/** Nachthimmel: zweimal Dämmerung, Sterne, Mond */
function nightSky(c: Ctx, moonX: number, stars: number) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.6)} H-20 Z`)
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.4)} H-20 Z`)
  let d = ''
  for (let k = 0; k < (W / 22) * stars; k++) d += circle(r() * W, H * (0.02 + r() * 0.26), 0.6 + r() * 0.7)
  add(out, 'star', d)
  add(out, 'moon', circle(moonX, H * 0.11, H * 0.035))
}

/** Nebel, Hügel für die Stationen und Boden; mit `fore` ein eigener Vordergrund */
function lowLand(c: Ctx, mistY = 0.45, fore?: ForeKind) {
  const { W, H, r, out } = c
  mist(c, mistY, 0.17)
  if (fore) return foreBank(c, fore)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
}

/** Hocker oder Klappstuhl unter einer sitzenden Figur */
const stool = (x: number, y: number, s: number) => `M${f(x - s * 0.1)} ${f(y)} L${f(x + s * 0.1)} ${f(y - s * 0.36)} M${f(x + s * 0.1)} ${f(y)} L${f(x - s * 0.1)} ${f(y - s * 0.36)} M${f(x - s * 0.12)} ${f(y - s * 0.36)} h${f(s * 0.24)}`

/** Tisch mit zwei Beinen, Platte bei Höhe h */
const table = (x: number, y: number, w: number, h: number) => `M${f(x - w * 0.42)} ${f(y)} v${f(-h)} M${f(x + w * 0.42)} ${f(y)} v${f(-h)}`

/** Gruppe von Bäumen in einer Lücke der Hauptreihe, Art nach `kind` */
function gapTrees(b: Bag, x: number, y: number, n: number, H: number, r: () => number, kind: (k: number) => 'platane' | 'weide' | 'pappel' | 'sophora' | 'kiefer' | 'zypresse') {
  for (let k = 0; k < n; k++) {
    const tx = x + k * H * (0.06 + r() * 0.04)
    const ty = y + H * (0.005 + r() * 0.015)
    const t = kind(k)
    if (t === 'platane') {
      const p = planeTree(tx, ty, H * (0.14 + r() * 0.05), r)
      put(b, 'ink', p.trunk)
      put(b, 'leaf', p.crown)
    } else if (t === 'weide') {
      const w = summerWillow(tx, ty, H * (0.14 + r() * 0.05), r)
      put(b, 'ink', w.trunk)
      put(b, 'leaf', w.crown)
    } else if (t === 'pappel') {
      const p = poplar(tx, ty, H * (0.17 + r() * 0.08), r)
      put(b, 'ink', p.trunk)
      put(b, 'leaf', p.crown)
    } else if (t === 'sophora') {
      const s = scholarTree(tx, ty, H * (0.13 + r() * 0.05), r)
      put(b, 'ink', s.trunk)
      put(b, 'leaf', s.crown)
    } else if (t === 'kiefer') {
      const p = pine(tx, ty, H * (0.11 + r() * 0.04), r, r() < 0.5 ? 1 : -1)
      put(b, 'ink', p.trunk)
      put(b, 'inkfill', p.pads)
    } else put(b, 'leaf', columnCypress(tx, ty, H * (0.13 + r() * 0.05), r))
  }
}

/* ------------------------------------------------------------- Rolle 17: Nachtmarkt ------------------------------------------------------------- */

/** Eingangstor einer Marktstraße: zwei rote Pfosten auf Sockeln, Querbalken, Schild, geschwungenes Dach */
function marketGate(cx: number, y: number, w: number, h: number): { red: string; sign: string; roofD: string; base: string } {
  const p = w * 0.07
  const red = rect(cx - w / 2, y - h, p, h) + rect(cx + w / 2 - p, y - h, p, h) + rect(cx - w / 2 - p * 0.4, y - h * 0.84, w + p * 0.8, h * 0.07)
  const sign = rect(cx - w * 0.26, y - h * 0.8, w * 0.52, h * 0.15)
  const roofD = roof(cx, y - h + h * 0.03, w * 1.3, h * 0.24)
  const base = rect(cx - w / 2 - p * 0.4, y - h * 0.12, p * 1.8, h * 0.12) + rect(cx + w / 2 - p * 1.4, y - h * 0.12, p * 1.8, h * 0.12)
  return { red, sign, roofD, base }
}

/**
 * Lokal an der Nachtmarktstraße, nachts beleuchtet. `kind` 0 zweistöckiges Gasthaus mit Vordach, Laternenreihe, Gitterfenstern
 * und senkrechtem Leuchtschild; 1 dreistöckiges Haus mit breitem Leuchtschild, Markise und Klimakästen, auf dem Dach ein
 * Schild auf Stelzen; 2 niedrige Garküche mit offener Front, Laternentrauben und Menütafeln; 3 schmaler Turm mit Galerien
 * auf jedem Stock und einer Laternenkette an der Ecke
 */
function nightShop(b: Bag, x: number, y: number, w: number, h: number, kind: number, H: number, r: () => number) {
  const lanterns = (x0: number, x1: number, yy: number, s: number) => {
    for (let lx = x0; lx <= x1 + 0.1; lx += Math.max(s * 1.3, (x1 - x0) / Math.max(1, Math.round((x1 - x0) / (s * 1.6))))) {
      const l = hangLantern(lx, yy, s)
      put(b, 'accent', l.red)
      put(b, 'glow', l.gold)
    }
  }
  const lattice = (wx: number, wy: number, ww: number, wh: number, lit: boolean) => {
    put(b, lit ? 'glow' : 'arch', rect(wx, wy, ww, wh))
    let d = ''
    for (let q = 1; q < 4; q++) d += `M${f(wx + (q * ww) / 4)} ${f(wy)} v${f(wh)}`
    d += `M${f(wx)} ${f(wy + wh / 2)} h${f(ww)}`
    put(b, 'twig', d)
  }
  if (kind === 0) {
    const g = h * 0.46
    put(b, 'arch-far', rect(x, y - h, w, h))
    put(b, 'glow', rect(x + w * 0.06, y - g * 0.86, w * 0.88, g * 0.86))
    let d = ''
    for (let q = 1; q < 6; q++) d += `M${f(x + w * 0.06 + (q * w * 0.88) / 6)} ${f(y - g * 0.86)} v${f(g * 0.5)}`
    put(b, 'twig', d + `M${f(x + w * 0.06)} ${f(y - g * 0.36)} h${f(w * 0.88)}`)
    put(b, 'roof', `M${f(x - H * 0.012)} ${f(y - g + H * 0.004)} L${f(x + w * 0.04)} ${f(y - g - H * 0.02)} H${f(x + w * 0.96)} L${f(x + w + H * 0.012)} ${f(y - g + H * 0.004)} Z`)
    lanterns(x + w * 0.12, x + w * 0.88, y - g + H * 0.01, H * 0.022)
    const n = Math.max(2, Math.round(w / (H * 0.06)))
    for (let q = 0; q < n; q++) lattice(x + (w * (q + 0.2)) / n, y - h + (h - g) * 0.32, (w / n) * 0.6, (h - g) * 0.42, (q + Math.floor(x)) % 3 !== 1)
    put(b, 'roof', roof(x + w / 2, y - h + 1, w * 1.18, H * 0.05))
    put(b, 'inkfill', rect(x + w * 0.1, y - h - H * 0.052, w * 0.8, H * 0.007))
    put(b, 'accent', rect(x + w * 0.83, y - h * 0.92, w * 0.12, h * 0.4))
    put(b, 'glow', [0.2, 0.45, 0.7].map((u) => rect(x + w * 0.855, y - h * 0.92 + h * 0.4 * u - H * 0.007, w * 0.07, H * 0.012)).join(''))
  } else if (kind === 1) {
    put(b, 'arch-far', rect(x, y - h, w, h))
    const fl = (h - H * 0.06) / 3
    for (let k = 0; k < 2; k++) {
      const fy = y - H * 0.06 - (k + 1) * fl
      const n = Math.max(2, Math.round(w / (H * 0.035)))
      for (let q = 0; q < n; q++) put(b, r() < 0.55 ? 'glow' : 'arch', rect(x + (w * (q + 0.22)) / n, fy + fl * 0.25, (w / n) * 0.56, fl * 0.5))
      put(b, 'wall', rect(x + w * (k ? 0.08 : 0.78), fy + fl * 0.7, H * 0.018, H * 0.012))
    }
    put(b, 'accent', rect(x + w * 0.02, y - H * 0.06 - fl * 0.2, w * 0.96, H * 0.034))
    const m = Math.max(2, Math.round(w / (H * 0.03)))
    for (let q = 0; q < m; q++) put(b, 'glow', rect(x + w * 0.06 + (q * w * 0.88) / m, y - H * 0.06 - fl * 0.2 + H * 0.008, (w * 0.88) / m - H * 0.008, H * 0.018))
    put(b, 'glow', rect(x + w * 0.05, y - H * 0.042, w * 0.9, H * 0.042))
    let aw = ''
    for (let q = 0; q < 6; q += 2) aw += rect(x + (q * w) / 6, y - H * 0.06, w / 6, H * 0.014)
    put(b, 'accent', aw)
    put(b, 'wall', rect(x, y - H * 0.06, w, H * 0.014))
    put(b, 'roof', rect(x - H * 0.004, y - h - H * 0.006, w + H * 0.008, H * 0.008))
    put(b, 'ink', `M${f(x + w * 0.25)} ${f(y - h)} v${f(-H * 0.018)} M${f(x + w * 0.75)} ${f(y - h)} v${f(-H * 0.018)}`)
    put(b, 'halo', rect(x + w * 0.12, y - h - H * 0.06, w * 0.76, H * 0.05))
    put(b, 'glow', rect(x + w * 0.18, y - h - H * 0.045, w * 0.64, H * 0.026))
  } else if (kind === 2) {
    const hh = h * 0.6
    put(b, 'arch-far', rect(x, y - hh, w, hh))
    put(b, 'roof', roof(x + w / 2, y - hh + 1, w * 1.2, H * 0.045))
    put(b, 'glow', rect(x + w * 0.08, y - hh * 0.78, w * 0.84, hh * 0.78))
    put(b, 'arch', rect(x + w * 0.08, y - hh * 0.3, w * 0.84, hh * 0.3))
    put(b, 'wall', rect(x + w * 0.14, y - hh * 0.7, w * 0.2, hh * 0.28) + rect(x + w * 0.4, y - hh * 0.7, w * 0.2, hh * 0.28))
    put(b, 'twig', `M${f(x + w * 0.17)} ${f(y - hh * 0.62)} h${f(w * 0.14)} M${f(x + w * 0.17)} ${f(y - hh * 0.54)} h${f(w * 0.12)} M${f(x + w * 0.43)} ${f(y - hh * 0.62)} h${f(w * 0.14)} M${f(x + w * 0.43)} ${f(y - hh * 0.54)} h${f(w * 0.1)}`)
    const fg = figure(x + w * 0.75, y - hh * 0.3, H * 0.06, -1, 'steh')
    put(b, 'ink', fg.body)
    put(b, 'inkfill', fg.head)
    put(b, 'twig', steam(x + w * 0.7, y - hh - H * 0.03, H * 0.08))
    for (const sx of [x + w * 0.02, x + w * 0.98]) for (let q = 0; q < 3; q++) {
      const l = hangLantern(sx + (q - 1) * H * 0.014, y - hh * 0.92 + q * H * 0.026, H * 0.022)
      put(b, 'accent', l.red)
      put(b, 'glow', l.gold)
    }
  } else {
    put(b, 'arch-far', rect(x, y - h, w, h))
    const fl = h / 3
    for (let k = 0; k < 3; k++) {
      const fy = y - (k + 1) * fl
      lattice(x + w * 0.12, fy + fl * 0.22, w * 0.76, fl * 0.5, k !== 1 || r() < 0.5)
      if (k > 0) {
        let rail = `M${f(x - H * 0.008)} ${f(fy + fl - H * 0.004)} h${f(w + H * 0.016)} M${f(x - H * 0.008)} ${f(fy + fl - H * 0.02)} h${f(w + H * 0.016)}`
        for (let q = 0; q <= 8; q++) rail += `M${f(x - H * 0.008 + (q * (w + H * 0.016)) / 8)} ${f(fy + fl - H * 0.02)} v${f(H * 0.016)}`
        put(b, 'twig', rail)
        put(b, 'roof', `M${f(x - H * 0.014)} ${f(fy + fl - H * 0.02)} L${f(x + w * 0.1)} ${f(fy + fl - H * 0.034)} H${f(x + w * 0.9)} L${f(x + w + H * 0.014)} ${f(fy + fl - H * 0.02)} Z`)
      }
    }
    put(b, 'roof', roof(x + w / 2, y - h + 1, w * 1.25, H * 0.06))
    put(b, 'ink', `M${f(x + w * 0.5)} ${f(y - h - H * 0.06)} v${f(-H * 0.02)}`)
    for (let q = 0; q < 5; q++) {
      const l = hangLantern(x + w + H * 0.006, y - h * 0.92 + q * h * 0.18, H * 0.02)
      put(b, 'accent', l.red)
      put(b, 'glow', l.gold)
    }
  }
}

/**
 * HSK 5, Rolle 17, Lenas Schwester in Peking: Sommernacht auf dem Nachtmarkt. Hinter dem Tor eine Gasse mit
 * Ladenhäusern, roten Laternen an den Traufen und Ständen unter gestreiften Dächern; Lichterketten an Stangen, Rauch vom
 * Grill; dahinter blass die Hochhäuser. Unten Zuckerbilder am Strohpfosten, Spieße, Fächer und Gedränge
 */
function nachtmarkt(c: Ctx) {
  const { W, H, r, out } = c
  nightSky(c, W * 0.6 + r() * 120, 0.5)
  const y0 = H * 0.48
  // blasse Hochhäuser der Stadt mit einzelnen hellen Fenstern
  const far = newTown()
  for (let x = -20 + r() * 30; x < W + 20; x += H * (0.1 + r() * 0.12)) {
    const w = H * (0.06 + r() * 0.05)
    const h = H * (0.12 + r() * 0.12)
    far.body += rect(x, y0 - H * 0.04 - h, w, h)
    for (let k = 0; k < 5; k++) if (r() < 0.55) far.lit += rect(x + w * (0.15 + r() * 0.6), y0 - H * 0.04 - h + h * (0.1 + r() * 0.7), H * 0.008, H * 0.006)
  }
  add(out, 'far', far.body)
  add(out, 'halo', far.lit)
  const gx = between(c, W * 0.5)
  const b: Bag = {}
  const sb: Bag = {}
  let g = 0
  // eine Gruppe Ladenhäuser: zwei, drei Stockwerke, unten helle Läden, rote Laternen an der Traufe des Ladens
  // eine Gruppe Lokale, nie dieselbe Art nebeneinander; vor manchen stehen Stände (sie werden später gezeichnet)
  const order = [0, 1, 3, 2, 1, 0, 2, 3, 1, 2]
  let oi = Math.floor(r() * order.length)
  const shops = (x0: number, n: number) => {
    let x = x0
    for (let k = 0; k < n; k++) {
      const kind = order[oi++ % order.length]
      const w = H * (kind === 3 ? 0.09 + r() * 0.02 : kind === 2 ? 0.12 + r() * 0.03 : 0.13 + r() * 0.05)
      const h = H * (kind === 3 ? 0.27 + r() * 0.04 : kind === 1 ? 0.2 + r() * 0.05 : 0.17 + r() * 0.04)
      nightShop(sb, x, y0, w, h, kind, H, r)
      x += w + H * (kind === 3 ? 0.02 : 0.006)
    }
    return x
  }
  // Stände unter gestreiften Dächern, über ihnen Lichterketten zwischen Stangen, Rauch vom Grill
  const stalls = (x0: number, n: number) => {
    let x = x0
    const pole0 = x0 - H * 0.01
    for (let k = 0; k < n; k++) {
      const w = H * (0.07 + r() * 0.025)
      const kind = (g + k) % 3
      if (kind === 2) {
        // Wagen unter einem Schirm, leuchtende Kiste mit Getränken, Becher auf dem Brett
        put(b, 'ink', `M${f(x + w * 0.5)} ${f(y0 - H * 0.035)} V${f(y0 - H * 0.1)}` + `M${f(x + w * 0.15)} ${f(y0)} a${f(H * 0.008)} ${f(H * 0.008)} 0 1 0 ${f(H * 0.016)} 0 M${f(x + w * 0.7)} ${f(y0)} a${f(H * 0.008)} ${f(H * 0.008)} 0 1 0 ${f(H * 0.016)} 0`)
        put(b, 'accent', `M${f(x - w * 0.1)} ${f(y0 - H * 0.095)} Q${f(x + w * 0.5)} ${f(y0 - H * 0.135)} ${f(x + w * 1.1)} ${f(y0 - H * 0.095)} Z`)
        put(b, 'wall', rect(x, y0 - H * 0.038, w, H * 0.03))
        put(b, 'glow', rect(x + w * 0.1, y0 - H * 0.033, w * 0.8, H * 0.018))
        let cups = ''
        for (let q = 0; q < 4; q++) cups += rect(x + w * (0.12 + q * 0.2), y0 - H * 0.05, H * 0.008, H * 0.012)
        put(b, 'wall', cups)
      } else if (kind === 1) {
        // offener Grill ohne Dach: Glut, Spieße, Rauch
        put(b, 'inkfill', rect(x, y0 - H * 0.035, w, H * 0.012))
        put(b, 'ink', table(x + w / 2, y0, w, H * 0.025))
        put(b, 'glow', rect(x + w * 0.08, y0 - H * 0.042, w * 0.84, H * 0.007))
        put(b, 'twig', steam(x + w * 0.3, y0 - H * 0.05, H * 0.11) + steam(x + w * 0.7, y0 - H * 0.05, H * 0.08))
        const fg = figure(x + w + H * 0.012, y0, H * 0.06, -1, 'steh')
        put(b, 'ink', fg.body)
        put(b, 'inkfill', fg.head)
      } else {
        const s = stall(x, y0, w)
        put(b, 'ink', s.frame)
        put(b, (g + k) % 2 ? 'accent' : 'leaf', s.stripes)
        put(b, 'wall', s.plain)
        put(b, 'glow', rect(x + 2, y0 - w * 0.7 * 0.4 - H * 0.006, w - 4, H * 0.006))
        for (let q = 0; q < 4; q++) put(b, 'inkfill', circle(x + w * (0.2 + q * 0.2), y0 - w * 0.28 - H * 0.012, H * 0.005))
      }
      x += w + H * (0.012 + r() * 0.01)
    }
    const pole1 = x
    put(b, 'ink', `M${f(pole0)} ${f(y0)} V${f(y0 - H * 0.12)} M${f(pole1)} ${f(y0)} V${f(y0 - H * 0.12)}`)
    const ls = lightString(pole0, y0 - H * 0.115, pole1, y0 - H * 0.115, H * 0.012, Math.max(4, Math.round((pole1 - pole0) / (H * 0.03))))
    put(b, 'ink', ls.line)
    put(b, 'glow', ls.lights)
    return x + H * 0.02
  }
  for (let x = -H * 0.05 + r() * 30; x < W + 20; g++) {
    if (x > gx - H * 0.62 && x < gx + H * 0.34) {
      x = gx + H * 0.34 + 2
      continue
    }
    // Lokale, vor jedem zweiten Abschnitt eine Reihe Stände unter Lichterketten
    const x0 = x
    x = shops(x, 2 + (g % 2))
    if (g % 2 === 0 && x - x0 > H * 0.25) stalls(x0 + H * 0.03, Math.max(2, Math.floor((x - x0 - H * 0.06) / (H * 0.095))))
    // ab und zu ein Baum in der Lücke, nachts nur als Schatten
    if (g % 3 === 2) {
      gapTrees(b, x + H * 0.03, y0, 1 + Math.floor(r() * 2), H, r, (k) => (k % 2 ? 'sophora' : 'platane'))
      x += H * 0.16
    } else x += H * (0.03 + r() * 0.05)
  }
  // Gedränge in der Gasse: kleine Figuren vor Läden und Ständen, manche mit Fächer
  for (let x = 20 + r() * 30; x < W - 10; x += H * (0.03 + r() * 0.06)) {
    if (r() < 0.25) {
      x += H * 0.15
      continue
    }
    if (Math.abs(x - gx) < H * 0.5) continue
    const fg = figure(x, y0 + H * 0.004, H * (0.05 + r() * 0.015), r() < 0.5 ? 1 : -1, pick(r, ['geh', 'steh', 'schau'] as const))
    put(b, 'ink', fg.body)
    put(b, 'inkfill', fg.head)
  }
  // das Tor der Marktstraße, das Hauptmotiv: unter dem Balken eine Reihe Laternen, durch das Tor sieht man in die
  // leuchtende Gasse mit Ständen und Gedränge; links davor der Stand mit den Spießen
  const gw = H * 0.54
  const gh = H * 0.31
  const gt = marketGate(gx, y0, gw, gh)
  const inner: Bag = {}
  put(inner, 'halo', `M${f(gx - gw * 0.43)} ${f(y0)} V${f(y0 - gh * 0.4)} Q${f(gx - gw * 0.43)} ${f(y0 - gh * 0.78)} ${f(gx)} ${f(y0 - gh * 0.78)} Q${f(gx + gw * 0.43)} ${f(y0 - gh * 0.78)} ${f(gx + gw * 0.43)} ${f(y0 - gh * 0.4)} V${f(y0)} Z`)
  for (let q = 0; q < 3; q++) {
    const sx = gx - gw * 0.36 + q * gw * 0.25
    const s = stall(sx, y0 - H * 0.008, H * 0.075)
    put(inner, 'ink', s.frame)
    put(inner, q % 2 ? 'leaf' : 'accent', s.stripes)
    put(inner, 'wall', s.plain)
    put(inner, 'glow', rect(sx + 2, y0 - H * 0.034, H * 0.075 - 4, H * 0.006))
  }
  for (let q = 0; q < 9; q++) {
    const fg = figure(gx - gw * 0.38 + q * gw * 0.095 + (r() - 0.5) * H * 0.01, y0 + H * 0.006, H * (0.06 + r() * 0.02), q % 3 ? 1 : -1, pick(r, ['geh', 'steh', 'schau'] as const))
    put(inner, 'ink', fg.body)
    put(inner, 'inkfill', fg.head)
  }
  let lanR = ''
  let lanG = ''
  for (let q = 0; q < 5; q++) {
    const l = hangLantern(gx - gw * 0.32 + q * gw * 0.16, y0 - gh * 0.77, H * 0.032)
    lanR += l.red
    lanG += l.gold
  }
  // Spießstand links vor dem Tor: Wagen, Schild mit Licht, Spieße im Fächer
  const kx = gx - gw * 0.5 - H * 0.12
  put(inner, 'wall', rect(kx - H * 0.05, y0 - H * 0.05, H * 0.1, H * 0.04))
  put(inner, 'glow', rect(kx - H * 0.045, y0 - H * 0.062, H * 0.09, H * 0.012))
  put(inner, 'ink', `M${f(kx - H * 0.045)} ${f(y0)} V${f(y0 - H * 0.01)} M${f(kx + H * 0.045)} ${f(y0)} V${f(y0 - H * 0.01)} M${f(kx + H * 0.04)} ${f(y0 - H * 0.05)} V${f(y0 - H * 0.17)}`)
  put(inner, 'accent', rect(kx + H * 0.02, y0 - H * 0.2, H * 0.04, H * 0.035))
  put(inner, 'glow', rect(kx + H * 0.028, y0 - H * 0.192, H * 0.024, H * 0.018))
  let sk = ''
  let meat = ''
  for (let q = 0; q < 9; q++) {
    const a = -Math.PI * (0.3 + q * 0.05)
    const sx0 = kx - H * 0.02
    const sy0 = y0 - H * 0.062
    sk += `M${f(sx0)} ${f(sy0)} l${f(Math.cos(a) * H * 0.08)} ${f(Math.sin(a) * H * 0.08)}`
    for (let m = 0; m < 3; m++) meat += circle(sx0 + Math.cos(a) * H * (0.045 + m * 0.012), sy0 + Math.sin(a) * H * (0.045 + m * 0.012), H * 0.005)
  }
  put(inner, 'ink', sk)
  put(inner, 'accent', meat)
  const ven = figure(kx + H * 0.08, y0 + H * 0.004, H * 0.07, -1, 'steh')
  put(inner, 'ink', ven.body)
  put(inner, 'inkfill', ven.head)
  flush(c, sb, ['halo', 'arch-far', 'arch', 'glow', 'wall', 'twig', 'roof', 'inkfill', 'ink', 'accent'])
  flush(c, b, ['ink', 'leaf', 'twig', 'inkfill', 'wall', 'accent', 'glow'])
  flush(c, inner, ['halo', 'ink', 'leaf', 'accent', 'wall', 'glow', 'inkfill'])
  add(out, 'accent', gt.red + lanR)
  add(out, 'roof', gt.roofD + gt.base)
  add(out, 'glow', gt.sign + lanG)
  lowLand(c)
  const Y = H * 0.975
  lowSpots(c, 140 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 3, 2, 4, 5], [3, 5, 1])
    if (k === 0) {
      // Zuckerbilder (糖画): ein Alter gießt am Tisch, die fertigen Figuren stecken am Strohpfosten, ein Kind schaut
      add(out, 'ink', table(x, Y, H * 0.12, H * 0.05) + `M${f(x - H * 0.09)} ${f(Y)} V${f(Y - H * 0.16)}`)
      add(out, 'wall', rect(x - H * 0.06, Y - H * 0.056, H * 0.12, H * 0.008))
      add(out, 'glow', `M${f(x - H * 0.02)} ${f(Y - H * 0.058)} q${f(H * 0.015)} ${f(-H * 0.01)} ${f(H * 0.03)} 0 q${f(-H * 0.01)} ${f(-H * 0.008)} 0 ${f(-H * 0.012)}`)
      add(out, 'inkfill', `M${f(x - H * 0.105)} ${f(Y - H * 0.11)} q${f(H * 0.015)} ${f(-H * 0.03)} ${f(H * 0.03)} 0 v${f(H * 0.035)} q${f(-H * 0.015)} ${f(H * 0.01)} ${f(-H * 0.03)} 0 Z`)
      let sticks = ''
      let sugar = ''
      for (const [dx, dy] of [
        [-0.03, -0.17],
        [0.0, -0.19],
        [0.025, -0.165],
      ]) {
        sticks += `M${f(x - H * 0.09)} ${f(Y - H * 0.12)} L${f(x - H * 0.09 + H * dx)} ${f(Y + H * dy)}`
        sugar += circle(x - H * 0.09 + H * dx, Y + H * dy - H * 0.012, H * 0.012) + `M${f(x - H * 0.09 + H * dx - H * 0.018)} ${f(Y + H * dy - H * 0.012)} l${f(H * 0.036)} 0 l${f(-H * 0.018)} ${f(-H * 0.012)} Z`
      }
      add(out, 'ink', sticks)
      add(out, 'glow', sugar)
      add(out, 'ink', stool(x + H * 0.1, Y, H * 0.12))
      person(c, x + H * 0.1, H * 0.12, -1, 'sitz', Y - H * 0.043 + H * 0.043)
      person(c, x - H * 0.18, H * 0.08, 1, 'schau')
    } else if (k === 1) {
      // Grillstand: Glut im Kasten, Spieße, Rauch, der Verkäufer wedelt mit dem Fächer
      add(out, 'ink', table(x, Y, H * 0.16, H * 0.05))
      add(out, 'inkfill', rect(x - H * 0.08, Y - H * 0.065, H * 0.16, H * 0.015))
      add(out, 'glow', rect(x - H * 0.075, Y - H * 0.072, H * 0.15, H * 0.008))
      let sk = ''
      for (let q = 0; q < 6; q++) sk += `M${f(x - H * 0.065 + q * H * 0.026)} ${f(Y - H * 0.06)} l${f(H * 0.008)} ${f(-H * 0.03)}`
      add(out, 'ink', sk)
      add(out, 'twig', steam(x - H * 0.03, Y - H * 0.09, H * 0.12) + steam(x + H * 0.04, Y - H * 0.09, H * 0.1))
      const hand = person(c, x + H * 0.14, H * 0.12, -1, 'steh')
      add(out, 'roof', fan(hand.x, hand.y, H * 0.1))
    } else if (k === 2) {
      // Spieße und Bier am niedrigen Tisch, drei sitzen auf Hockern
      add(out, 'ink', table(x, Y, H * 0.14, H * 0.035) + stool(x - H * 0.11, Y, H * 0.08) + stool(x + H * 0.11, Y, H * 0.08))
      add(out, 'wall', rect(x - H * 0.075, Y - H * 0.04, H * 0.15, H * 0.006))
      add(out, 'leaf', rect(x - H * 0.03, Y - H * 0.065, H * 0.009, H * 0.025) + rect(x + H * 0.02, Y - H * 0.06, H * 0.009, H * 0.02))
      add(out, 'accent', rect(x - H * 0.005, Y - H * 0.046, H * 0.02, H * 0.006))
      person(c, x - H * 0.11, H * 0.1, 1, 'sitz', Y - H * 0.028)
      person(c, x + H * 0.11, H * 0.1, -1, 'sitz', Y - H * 0.028)
    } else if (k === 3) {
      // zwei Schwestern im Gedränge: eine mit Spieß, eine mit Fächer
      const h1 = person(c, x - H * 0.04, H * 0.13, 1, 'geh')
      add(out, 'ink', `M${f(h1.x)} ${f(h1.y)} l${f(H * 0.01)} ${f(-H * 0.05)}`)
      add(out, 'accent', circle(h1.x + H * 0.008, h1.y - H * 0.035, H * 0.006) + circle(h1.x + H * 0.009, h1.y - H * 0.047, H * 0.006))
      const h2 = person(c, x + H * 0.04, H * 0.12, 1, 'schau')
      add(out, 'roof', fan(h2.x, h2.y, H * 0.09))
      person(c, x + H * 0.15, H * 0.12, -1, 'geh')
    } else if (k === 4) {
      // Kind mit leuchtendem Ballon an der Schnur, an der Hand der Mutter
      const hk = person(c, x, H * 0.08, 1, 'jubel')
      add(out, 'ink', `M${f(hk.x)} ${f(hk.y)} L${f(hk.x + H * 0.015)} ${f(Y - H * 0.2)}`)
      add(out, 'halo', circle(hk.x + H * 0.015, Y - H * 0.22, H * 0.04))
      add(out, 'glow', circle(hk.x + H * 0.015, Y - H * 0.22, H * 0.018))
      person(c, x - H * 0.06, H * 0.13, 1, 'geh')
    } else {
      // ein Alter fächelt sich auf dem Klappstuhl
      add(out, 'ink', stool(x, Y, H * 0.1))
      const hand = person(c, x, H * 0.11, 1, 'sitz', Y - H * 0.036 + H * 0.036)
      add(out, 'roof', fan(hand.x, hand.y - H * 0.02, H * 0.1))
    }
  })
  edgeTrees(c, (x, h) => {
    const p = planeTree(x, H * 0.975, h * 0.7, r)
    add(out, 'ink', p.trunk)
    add(out, 'inkfill', p.crown)
  })
}

/* ------------------------------------------------------------ Rolle 18: Tonkrieger ------------------------------------------------------------ */

/** Sonnenhut über dem Kopf einer Figur aus `figure` (gleiche Maße): Krempe und Kopfteil */
function sunHat(x: number, y: number, s: number, dir: number): string {
  const cx = x + dir * s * 0.05
  const cy = y - s * 1.04 - s * 0.07
  return `M${f(cx - s * 0.2)} ${f(cy + s * 0.02)} Q${f(cx)} ${f(cy - s * 0.04)} ${f(cx + s * 0.2)} ${f(cy + s * 0.02)} Q${f(cx)} ${f(cy + s * 0.02)} ${f(cx - s * 0.2)} ${f(cy + s * 0.02)} Z` + `M${f(cx - s * 0.09)} ${f(cy)} Q${f(cx)} ${f(cy - s * 0.14)} ${f(cx + s * 0.09)} ${f(cy)} Z`
}

/** Tonkrieger von vorn, Füße auf y, Größe s: Gewand, Arme, Kopf mit Haarknoten */
function warrior(x: number, y: number, s: number): { body: string; head: string } {
  const body =
    `M${f(x - s * 0.13)} ${f(y - s * 0.28)} L${f(x - s * 0.1)} ${f(y - s * 0.66)} H${f(x + s * 0.1)} L${f(x + s * 0.13)} ${f(y - s * 0.28)} Z` +
    rect(x - s * 0.08, y - s * 0.28, s * 0.06, s * 0.28) +
    rect(x + s * 0.02, y - s * 0.28, s * 0.06, s * 0.28) +
    rect(x - s * 0.17, y - s * 0.62, s * 0.05, s * 0.26) +
    rect(x + s * 0.12, y - s * 0.62, s * 0.05, s * 0.26)
  const head = circle(x, y - s * 0.75, s * 0.085) + circle(x + s * 0.05, y - s * 0.84, s * 0.04)
  return { body, head }
}

/** Tonpferd von der Seite, Hufe auf y */
function clayHorse(x: number, y: number, s: number, dir = 1): string {
  const d = dir
  return (
    `M${f(x - d * s * 0.4)} ${f(y - s * 0.62)} Q${f(x)} ${f(y - s * 0.72)} ${f(x + d * s * 0.32)} ${f(y - s * 0.64)} L${f(x + d * s * 0.46)} ${f(y - s * 0.92)}` +
    ` L${f(x + d * s * 0.58)} ${f(y - s * 0.86)} L${f(x + d * s * 0.5)} ${f(y - s * 0.78)} L${f(x + d * s * 0.42)} ${f(y - s * 0.5)} Q${f(x)} ${f(y - s * 0.4)} ${f(x - d * s * 0.42)} ${f(y - s * 0.46)} Z` +
    rect(x - d * s * 0.36 - s * 0.03, y - s * 0.48, s * 0.06, s * 0.48) +
    rect(x - d * s * 0.24 - s * 0.03, y - s * 0.46, s * 0.06, s * 0.46) +
    rect(x + d * s * 0.22 - s * 0.03, y - s * 0.46, s * 0.06, s * 0.46) +
    rect(x + d * s * 0.34 - s * 0.03, y - s * 0.5, s * 0.06, s * 0.5)
  )
}

/** Höhlenwohnung (窑洞) in einer Lösswand: Bogen mit Gitterfenster und Tür, oben ein Ziegelstreifen */
function cave(x: number, y: number, w: number, h: number): { hole: string; lattice: string; cap: string } {
  const hole = `M${f(x)} ${f(y)} V${f(y - h * 0.55)} A${f(w / 2)} ${f(h * 0.45)} 0 0 1 ${f(x + w)} ${f(y - h * 0.55)} V${f(y)} Z`
  let lattice = rect(x + w * 0.38, y - h * 0.5, w * 0.24, h * 0.5)
  for (let k = 1; k < 4; k++) lattice += `M${f(x + w * 0.08)} ${f(y - h * 0.55 - k * h * 0.1)} H${f(x + w * 0.92)}`
  lattice += `M${f(x + w / 2)} ${f(y - h * 0.5)} V${f(y - h * 0.95)}`
  const cap = rect(x - w * 0.15, y - h * 1.1, w * 1.3, h * 0.06)
  return { hole, lattice, cap }
}

/** Granatapfelbaum im Juli: mehrere Stämme, runde Krone aus Laubballen, rote Früchte */
function pomTree(b: Bag, x: number, y: number, h: number, r: () => number) {
  let wood = ''
  for (const k of [-1, 0, 1]) wood += `M${f(x + k * h * 0.03)} ${f(y)} Q${f(x + k * h * 0.1)} ${f(y - h * 0.35)} ${f(x + k * h * 0.2)} ${f(y - h * 0.55)}`
  let leaves = ''
  let fruit = ''
  for (let q = 0; q < 9; q++) {
    const a = Math.PI * (q / 8)
    const lx = x - Math.cos(a) * h * 0.28 + (r() - 0.5) * h * 0.06
    const ly = y - h * 0.58 - Math.sin(a) * h * 0.3 + (r() - 0.5) * h * 0.06
    leaves += circle(lx, ly, h * (0.11 + r() * 0.04))
    if (q % 2 === 0) fruit += circle(lx + (r() - 0.5) * h * 0.1, ly + h * 0.06, h * 0.035)
  }
  leaves += circle(x, y - h * 0.62, h * 0.18)
  put(b, 'ink', wood)
  put(b, 'leaf', leaves)
  put(b, 'accent', fruit)
}

/**
 * Haus in Guanzhong mit halbem Dach (房子半边盖): hohe Lehmwand nach außen, das Pultdach fällt zum Hof; Holztür mit
 * Spruchbändern und 福-Raute, Gitterfenster mit Papier, Firstziegel, Chilischnüre und Maiskolben an der Wand
 */
function guanzhongHouse(b: Bag, x: number, y: number, w: number, h: number, left: boolean, k: number, H: number) {
  put(b, 'arch-far', rect(x, y - h, w, h))
  put(b, 'roof', rect(x, y - h * 0.14, w, h * 0.14))
  const hi = y - h - H * 0.045
  const lo = y - h + H * 0.006
  put(b, 'roof', left ? `M${f(x - H * 0.008)} ${f(hi)} L${f(x + w + H * 0.012)} ${f(lo)} V${f(y - h)} H${f(x - H * 0.008)} Z` : `M${f(x + w + H * 0.008)} ${f(hi)} L${f(x - H * 0.012)} ${f(lo)} V${f(y - h)} H${f(x + w + H * 0.008)} Z`)
  let tiles = ''
  for (let q = 1; q < 9; q++) {
    const tx = x + (w * q) / 9
    const u = left ? (tx - x) / w : (x + w - tx) / w
    tiles += `M${f(tx)} ${f(hi + u * (lo - hi) + H * 0.002)} V${f(y - h)}`
  }
  put(b, 'twig', tiles)
  put(b, 'inkfill', left ? rect(x - H * 0.01, hi - H * 0.006, H * 0.016, H * 0.012) : rect(x + w - H * 0.006, hi - H * 0.006, H * 0.016, H * 0.012))
  if (k % 2 === 0) {
    // Tür mit Spruchbändern, Querband und 福-Raute
    const dx = x + w * 0.38
    const dw = w * 0.24
    put(b, 'roof', rect(dx, y - h * 0.72, dw, h * 0.72))
    put(b, 'twig', `M${f(dx + dw / 2)} ${f(y - h * 0.72)} V${f(y)}`)
    put(b, 'accent', rect(dx - w * 0.07, y - h * 0.72, w * 0.05, h * 0.62) + rect(dx + dw + w * 0.02, y - h * 0.72, w * 0.05, h * 0.62) + rect(dx - w * 0.04, y - h * 0.82, dw + w * 0.08, h * 0.07))
    put(b, 'accent', `M${f(dx + dw / 2)} ${f(y - h * 0.6)} l${f(h * 0.07)} ${f(h * 0.07)} l${f(-h * 0.07)} ${f(h * 0.07)} l${f(-h * 0.07)} ${f(-h * 0.07)} Z`)
    put(b, 'wall', rect(x + w * 0.08, y - h * 0.68, w * 0.2, h * 0.3) + rect(x + w * 0.72, y - h * 0.68, w * 0.2, h * 0.3))
    put(b, 'twig', [x + w * 0.08, x + w * 0.72].map((wx) => `M${f(wx + w * 0.1)} ${f(y - h * 0.68)} v${f(h * 0.3)} M${f(wx)} ${f(y - h * 0.53)} h${f(w * 0.2)}`).join(''))
  } else {
    // Hofmauerseite: kleines hohes Fenster, Chilischnur und Mais an der Wand
    put(b, 'wall', rect(x + w * 0.6, y - h * 0.78, w * 0.18, h * 0.2))
    let chili = ''
    for (let q = 0; q < 7; q++) chili += circle(x + w * 0.2, y - h * 0.82 + q * h * 0.08, h * 0.035)
    put(b, 'accent', chili)
    put(b, 'ink', `M${f(x + w * 0.2)} ${f(y - h * 0.88)} v${f(h * 0.06)}`)
    let corn = ''
    for (let q = 0; q < 5; q++) corn += `M${f(x + w * (0.32 + q * 0.05))} ${f(y - h * 0.86)} l${f(H * 0.005)} ${f(H * 0.03)} l${f(H * 0.005)} ${f(-H * 0.03)} Z`
    put(b, 'glow', corn)
  }
}

/** neues Dorfhaus mit zwei Stockwerken: weiße Fliesen, Balkon mit Geländer, rotes Eisentor, flaches Dach mit Brüstung */
function villageVilla(b: Bag, x: number, y: number, w: number, h: number, H: number) {
  put(b, 'wall', rect(x, y - h, w, h))
  put(b, 'roof', rect(x - H * 0.006, y - h - H * 0.01, w + H * 0.012, H * 0.012) + rect(x, y - h * 0.5, w, H * 0.008))
  const n = Math.max(2, Math.round(w / (H * 0.045)))
  for (let q = 0; q < n; q++) {
    const wx = x + (w * (q + 0.25)) / n
    put(b, 'arch', rect(wx, y - h * 0.86, (w / n) * 0.5, h * 0.22))
    put(b, 'twig', `M${f(wx + (w / n) * 0.25)} ${f(y - h * 0.86)} v${f(h * 0.22)}`)
  }
  let rail = `M${f(x)} ${f(y - h * 0.58)} H${f(x + w)}`
  for (let q = 0; q <= 10; q++) rail += `M${f(x + (q * w) / 10)} ${f(y - h * 0.58)} V${f(y - h * 0.5)}`
  put(b, 'twig', rail)
  put(b, 'accent', rect(x + w * 0.3, y - h * 0.42, w * 0.4, h * 0.42))
  put(b, 'twig', `M${f(x + w * 0.5)} ${f(y - h * 0.42)} V${f(y)}`)
  put(b, 'glow', rect(x + w * 0.42, y - h * 0.46, w * 0.16, h * 0.03))
  put(b, 'arch', rect(x + w * 0.06, y - h * 0.38, w * 0.18, h * 0.2) + rect(x + w * 0.76, y - h * 0.38, w * 0.18, h * 0.2))
}

/** Granatapfelstand am Straßenrand (临潼石榴): Schirm, Tisch mit roten Haufen, Körbe, die Verkäuferin auf dem Hocker */
function pomStand(b: Bag, x: number, y: number, H: number) {
  put(b, 'ink', `M${f(x)} ${f(y)} V${f(y - H * 0.11)}` + table(x, y, H * 0.12, H * 0.04))
  put(b, 'accent', `M${f(x - H * 0.09)} ${f(y - H * 0.1)} Q${f(x)} ${f(y - H * 0.15)} ${f(x + H * 0.09)} ${f(y - H * 0.1)} Z`)
  put(b, 'snow', `M${f(x - H * 0.09)} ${f(y - H * 0.1)} Q${f(x - H * 0.045)} ${f(y - H * 0.13)} ${f(x)} ${f(y - H * 0.132)} V${f(y - H * 0.1)} Z`)
  put(b, 'arch', rect(x - H * 0.06, y - H * 0.044, H * 0.12, H * 0.006))
  let fruit = ''
  for (let q = 0; q < 9; q++) fruit += circle(x - H * 0.045 + (q % 5) * H * 0.022 + (q > 4 ? H * 0.011 : 0), y - H * 0.052 - (q > 4 ? H * 0.014 : 0), H * 0.01)
  for (const bx of [x + H * 0.08, x + H * 0.11]) fruit += circle(bx, y - H * 0.022, H * 0.009) + circle(bx + H * 0.012, y - H * 0.024, H * 0.009)
  put(b, 'accent', fruit)
  put(b, 'arch', rect(x + H * 0.07, y - H * 0.02, H * 0.06, H * 0.02))
  const fg = figure(x - H * 0.1, y, H * 0.08, 1, 'sitz')
  put(b, 'ink', fg.body + stool(x - H * 0.1, y, H * 0.07))
  put(b, 'inkfill', fg.head)
}

/**
 * HSK 5, Rolle 18, Die Tonkrieger in Xi’an: die große Bogenhalle über Grube 1, aufgeschnitten, darin Reihen von Kriegern
 * zwischen Erdwällen und vorn ein Gespann; dahinter der Li-Berg, Lössterrassen mit Höhlenwohnungen und Granatäpfeln.
 * Unten eine Reisegruppe mit Fähnchen, ein Granatapfelverkäufer, eine Werkstatt für kleine Krieger
 */
function tonkrieger(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.82 + r() * 80, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.15, vary: 0.05, wide: [1.5, 2.3], gap: [-0.4, 0], shoulders: 3, folds: true })
  const y0 = H * 0.48
  const hx = between(c, W * 0.5)
  const hw = H * 1.15
  const hh = H * 0.3
  // Lössterrassen: zwei flache Stufen über die ganze Breite, vorn Höhlenwohnungen, oben Granatapfelbäume
  const ty1 = y0 - H * 0.12
  const ty2 = y0 - H * 0.055
  let ter = `M-20 ${f(ty1)}`
  for (let x = -20; x <= W + 40; x += 60) ter += ` L${f(x)} ${f(ty1 + Math.sin(x * 0.011) * H * 0.01)}`
  ter += ` V${f(y0)} H-20 Z`
  add(out, 'far2', ter)
  let ter2 = `M-20 ${f(ty2)}`
  for (let x = -20; x <= W + 40; x += 50) ter2 += ` L${f(x)} ${f(ty2 + Math.sin(x * 0.017 + 1) * H * 0.006)}`
  ter2 += ` V${f(y0)} H-20 Z`
  add(out, 'far', ter2)
  let edge = ''
  for (let x = -20; x <= W + 20; x += H * (0.08 + r() * 0.06)) edge += `M${f(x)} ${f(ty2 + H * 0.01)} l${f(H * 0.01)} ${f(H * 0.03)}`
  add(out, 'farline', edge)
  const b: Bag = {}
  let g = 0
  const seq = [0, 3, 1, 2, 4, 0, 2, 1, 3, 4, 2]
  let si = Math.floor(r() * seq.length)
  for (let x = 20 + r() * 40; x < W; g++) {
    if (Math.abs(x - hx) < hw * 0.62) {
      x = hx + hw * 0.62 + 2
      continue
    }
    const kind = seq[si++ % seq.length]
    if (kind === 0) {
      // Dorf in Guanzhong: Häuser mit halbem Dach, abwechselnd Tür- und Wandseite, am Ende eine Pappel
      const n = 2 + (g % 2)
      for (let k = 0; k < n; k++) {
        const w = H * (0.12 + r() * 0.04)
        guanzhongHouse(b, x, y0, w, H * (0.09 + r() * 0.03), (k + g) % 2 === 0, k + g, H)
        x += w + H * 0.006
      }
      gapTrees(b, x + H * 0.03, y0, 1, H, r, () => 'pappel')
      x += H * 0.06
    } else if (kind === 1) {
      // Höhlenwohnungen in der Wand der oberen Stufe: Bögen mit Gitterfenstern und Scherenschnitten, Tür, davor die
      // Lehmmauer des Hofs mit Torhaus und ein Granatapfelbaum
      const n = 2 + (g % 2)
      const cw = H * 0.1
      for (let k = 0; k < n; k++) {
        const cx = x + k * cw * 1.3
        const cv = cave(cx, ty2 + H * 0.004, cw, H * 0.085)
        put(b, 'arch', cv.hole)
        put(b, 'snow', `M${f(cx + cw * 0.1)} ${f(ty2 - H * 0.03)} V${f(ty2 - H * 0.05)} A${f(cw * 0.4)} ${f(H * 0.032)} 0 0 1 ${f(cx + cw * 0.9)} ${f(ty2 - H * 0.05)} V${f(ty2 - H * 0.03)} Z`)
        put(b, 'roof', cv.lattice + cv.cap)
        put(b, 'accent', circle(cx + cw * 0.3, ty2 - H * 0.055, H * 0.006) + circle(cx + cw * 0.7, ty2 - H * 0.055, H * 0.006))
        put(b, 'accent', rect(cx + cw * 0.28, ty2 - H * 0.03, cw * 0.06, H * 0.026) + rect(cx + cw * 0.66, ty2 - H * 0.03, cw * 0.06, H * 0.026))
      }
      const ww = n * cw * 1.3 + H * 0.04
      put(b, 'arch-far', rect(x - H * 0.02, y0 - H * 0.04, ww, H * 0.04))
      put(b, 'roof', rect(x - H * 0.024, y0 - H * 0.046, ww + H * 0.008, H * 0.008))
      put(b, 'arch-far', rect(x + ww * 0.42, y0 - H * 0.06, H * 0.05, H * 0.06))
      put(b, 'roof', roof(x + ww * 0.42 + H * 0.025, y0 - H * 0.06 + 1, H * 0.08, H * 0.025) + rect(x + ww * 0.42 + H * 0.012, y0 - H * 0.045, H * 0.026, H * 0.045))
      put(b, 'accent', rect(x + ww * 0.42 + H * 0.004, y0 - H * 0.045, H * 0.006, H * 0.04) + rect(x + ww * 0.42 + H * 0.04, y0 - H * 0.045, H * 0.006, H * 0.04))
      pomTree(b, x + ww * 0.84, y0 - H * 0.004, H * 0.15, r)
      x += ww
    } else if (kind === 2) {
      // Granatapfelgarten (临潼石榴) hinter einer niedrigen Mauer, am Rand eine Zypresse
      const n = 2 + (g % 3)
      put(b, 'arch-far', rect(x - H * 0.03, y0 - H * 0.025, n * H * 0.1 + H * 0.02, H * 0.025))
      for (let k = 0; k < n; k++) pomTree(b, x + k * H * 0.1, y0 - H * 0.02 - (k % 2) * H * 0.008, H * (0.15 + r() * 0.04), r)
      gapTrees(b, x + n * H * 0.1, y0, 1, H, r, () => 'zypresse')
      x += n * H * 0.1 + H * 0.06
    } else if (kind === 3) {
      // neues Dorfhaus mit Balkon, daneben ein Guanzhong-Haus
      const w = H * (0.14 + r() * 0.03)
      villageVilla(b, x, y0, w, H * (0.14 + r() * 0.03), H)
      x += w + H * 0.008
      const w2 = H * 0.12
      guanzhongHouse(b, x, y0, w2, H * 0.1, false, 0, H)
      x += w2
    } else {
      // Granatäpfel am Straßenrand unter einem Schirm, dahinter Pappeln
      gapTrees(b, x, y0, 2, H, r, () => 'pappel')
      pomStand(b, x + H * 0.2, y0, H)
      x += H * 0.34
    }
    x += H * (0.06 + r() * 0.08)
  }
  flush(c, b, ['arch-far', 'wall', 'arch', 'snow', 'roof', 'twig', 'ink', 'leaf', 'accent', 'glow'])
  // die Halle über Grube 1 von innen: ein flaches Stahlgewölbe auf Seitenwänden, darunter die Grube mit Erdwällen und
  // Reihen von Kriegern, vorn ein Gespann und die Galerie mit Besuchern
  const x0 = hx - hw / 2
  const x1 = hx + hw / 2
  const wallH = H * 0.1
  const crown = y0 - H * 0.34
  const arcY = (x: number) => {
    const u = (x - hx) / (hw / 2)
    return y0 - wallH - (1 - u * u) * (y0 - wallH - crown)
  }
  let inside = `M${f(x0)} ${f(y0)}`
  let band = `M${f(x0 - H * 0.01)} ${f(arcY(x0) + H * 0.004)}`
  let back = ''
  for (let k = 0; k <= 40; k++) {
    const x = x0 + (k / 40) * hw
    inside += ` L${f(x)} ${f(arcY(x))}`
    band += ` L${f(x)} ${f(arcY(x) - H * 0.018)}`
  }
  inside += ` L${f(x1)} ${f(y0)} Z`
  band += ` L${f(x1 + H * 0.01)} ${f(arcY(x1) + H * 0.004)}`
  for (let k = 40; k >= 0; k--) {
    const x = x0 + (k / 40) * hw
    band += ` L${f(x)} ${f(arcY(x))}`
  }
  band += ' Z'
  // Binder unter dem Gewölbe als Zickzack, hängende Lampen an den Bindern
  let truss = ''
  let lamps = ''
  for (let k = 1; k < 14; k++) {
    const x = x0 + (k / 14) * hw
    const yt = arcY(x)
    truss += `M${f(x)} ${f(yt)} v${f(H * 0.025)}`
    if (k < 13) {
      const xn = x0 + ((k + 1) / 14) * hw
      truss += `M${f(x)} ${f(yt + H * 0.025)} L${f((x + xn) / 2)} ${f(arcY((x + xn) / 2) + H * 0.004)} L${f(xn)} ${f(arcY(xn) + H * 0.025)}`
    }
    if (k % 3 === 1) {
      lamps += `M${f(x)} ${f(yt + H * 0.025)} v${f(H * 0.04)}`
      back += circle(x, yt + H * 0.07, H * 0.007)
    }
  }
  add(out, 'far', inside)
  add(out, 'arch-far', band + rect(x0 - H * 0.012, y0 - wallH, H * 0.024, wallH) + rect(x1 - H * 0.012, y0 - wallH, H * 0.024, wallH))
  add(out, 'farline', truss + lamps)
  add(out, 'glow', back)
  // die Grube: drei Reihen Krieger, hinten kleiner, jede Reihe vor ihrem Erdwall
  const pit = y0 - H * 0.055
  let bodies = ''
  let heads = ''
  let ridges = ''
  for (const [row, s, step] of [
    [2, H * 0.08, 0.42],
    [1, H * 0.095, 0.4],
    [0, H * 0.115, 0.38],
  ] as [number, number, number][]) {
    const ry = pit - row * H * 0.048
    ridges += rect(x0 + H * 0.016, ry - s * 0.5, hw - H * 0.032, s * 0.5)
    for (let wx = x0 + H * 0.05 + (row % 2) * s * 0.2; wx < x1 - H * 0.05; wx += s * step) {
      if (row === 0 && Math.abs(wx - hx + H * 0.03) < H * 0.2) continue
      const w = warrior(wx + (r() - 0.5) * s * 0.06, ry, s)
      bodies += w.body
      heads += w.head
    }
  }
  add(out, 'mid', ridges)
  add(out, 'arch', bodies)
  add(out, 'roof', heads)
  // vorn in der Mitte ein Gespann: vier Pferde und die Reste des Wagens
  let horses = ''
  for (let k = 0; k < 4; k++) horses += clayHorse(hx - H * 0.12 + k * H * 0.05, pit - (k % 2) * H * 0.006, H * 0.13)
  add(out, 'arch', horses)
  add(out, 'roof', rect(hx - H * 0.24, pit - H * 0.07, H * 0.07, H * 0.045) + circle(hx - H * 0.21, pit - H * 0.028, H * 0.028))
  // die Galerie vorn: Geländer, ein paar Besucher schauen hinunter
  let gal = `M${f(x0)} ${f(y0 - H * 0.045)} H${f(x1)}`
  let galH = ''
  for (let k = 0; k < 6; k++) {
    const px = x0 + hw * (0.08 + k * 0.17) + (r() - 0.5) * H * 0.05
    const fg = figure(px, y0 - H * 0.005, H * 0.07, k % 2 ? 1 : -1, k % 3 === 0 ? 'schau' : 'steh')
    gal += fg.body
    galH += fg.head
  }
  add(out, 'ink', gal)
  add(out, 'inkfill', galH)
  lowLand(c, 0.45, 'feld')
  const Y = H * 0.975
  lowSpots(c, 150 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [0, 4, 3])
    if (k === 0) {
      // Reisegruppe hinter dem Fähnchen der Führerin
      const hand = person(c, x - H * 0.1, H * 0.12, -1, 'jubel')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y + H * 0.04)} V${f(hand.y - H * 0.05)}`)
      add(out, 'accent', `M${f(hand.x)} ${f(hand.y - H * 0.05)} l${f(-H * 0.04)} ${f(H * 0.012)} l${f(H * 0.04)} ${f(H * 0.012)} Z`)
      for (let q = 0; q < 3; q++) {
        const s = H * (0.11 + r() * 0.02)
        const fg = figure(x + q * H * 0.055, Y, s, -1, q === 1 ? 'schau' : 'geh')
        add(out, 'ink', fg.body)
        add(out, 'inkfill', fg.head)
        if (q !== 1) add(out, 'glow', sunHat(x + q * H * 0.055, Y, s, -1))
      }
    } else if (k === 1) {
      // Granatapfelverkäufer: Körbe voll roter Früchte unter dem Schirm
      add(out, 'ink', `M${f(x)} ${f(Y)} V${f(Y - H * 0.17)}`)
      add(out, 'roof', `M${f(x - H * 0.1)} ${f(Y - H * 0.15)} Q${f(x)} ${f(Y - H * 0.21)} ${f(x + H * 0.1)} ${f(Y - H * 0.15)} Z`)
      for (const dx of [-0.07, 0.05]) {
        add(out, 'inkfill', `M${f(x + H * dx - H * 0.035)} ${f(Y - H * 0.035)} h${f(H * 0.07)} l${f(-H * 0.008)} ${f(H * 0.035)} h${f(-H * 0.054)} Z`)
        add(out, 'accent', circle(x + H * dx - H * 0.018, Y - H * 0.04, H * 0.012) + circle(x + H * dx + H * 0.006, Y - H * 0.043, H * 0.013) + circle(x + H * dx + H * 0.025, Y - H * 0.039, H * 0.011))
      }
      add(out, 'ink', stool(x + H * 0.13, Y, H * 0.1))
      person(c, x + H * 0.13, H * 0.11, -1, 'sitz')
    } else if (k === 2) {
      // Werkstatt: kleine Krieger in Reihe, der Töpfer formt einen neuen
      let rb = ''
      let rh = ''
      for (let q = 0; q < 5; q++) {
        const w = warrior(x - H * 0.12 + q * H * 0.03, Y, H * 0.06)
        rb += w.body
        rh += w.head
      }
      add(out, 'arch', rb)
      add(out, 'roof', rh)
      add(out, 'ink', stool(x + H * 0.1, Y, H * 0.1))
      person(c, x + H * 0.1, H * 0.11, -1, 'sitz')
      const w = warrior(x + H * 0.05, Y - H * 0.03, H * 0.07)
      add(out, 'ink', rect(x + H * 0.03, Y - H * 0.03, H * 0.04, H * 0.03))
      add(out, 'arch', w.body)
      add(out, 'roof', w.head)
    } else if (k === 3) {
      // zwei mit Sonnenhut, eine macht ein Foto
      const h1 = person(c, x - H * 0.03, H * 0.12, 1, 'schau')
      add(out, 'inkfill', rect(h1.x - H * 0.004, h1.y - H * 0.015, H * 0.012, H * 0.018))
      person(c, x + H * 0.05, H * 0.11, -1, 'steh')
      add(out, 'accent', sunHat(x + H * 0.05, Y, H * 0.11, -1))
    } else {
      // Vater mit Kind auf den Schultern
      const fg = figure(x, Y, H * 0.13, 1, 'steh')
      add(out, 'ink', fg.body)
      add(out, 'inkfill', fg.head)
      const kid = figure(x + H * 0.005, Y - H * 0.105, H * 0.06, 1, 'jubel')
      add(out, 'ink', kid.body)
      add(out, 'inkfill', kid.head)
    }
  })
  edgeTrees(c, (x, h) => {
    const e: Bag = {}
    pomTree(e, x, H * 0.975, h * 0.5, r)
    flush(c, e, ['ink', 'leaf', 'accent'])
  })
}

/* ------------------------------------------------------------ Rolle 19: Dunhuang ------------------------------------------------------------ */

/** Kamel von der Seite mit zwei Höckern, Hufe auf y */
function camel(x: number, y: number, s: number, dir = 1): { body: string; legs: string } {
  const d = dir
  const body =
    `M${f(x - d * s * 0.4)} ${f(y - s * 0.52)} Q${f(x - d * s * 0.32)} ${f(y - s * 0.82)} ${f(x - d * s * 0.14)} ${f(y - s * 0.64)}` +
    ` Q${f(x + d * s * 0.02)} ${f(y - s * 0.86)} ${f(x + d * s * 0.18)} ${f(y - s * 0.62)} Q${f(x + d * s * 0.3)} ${f(y - s * 0.62)} ${f(x + d * s * 0.38)} ${f(y - s * 0.6)}` +
    ` Q${f(x + d * s * 0.5)} ${f(y - s * 0.66)} ${f(x + d * s * 0.52)} ${f(y - s * 0.84)} L${f(x + d * s * 0.66)} ${f(y - s * 0.84)} L${f(x + d * s * 0.66)} ${f(y - s * 0.78)}` +
    ` L${f(x + d * s * 0.58)} ${f(y - s * 0.76)} Q${f(x + d * s * 0.56)} ${f(y - s * 0.5)} ${f(x + d * s * 0.36)} ${f(y - s * 0.44)} Q${f(x)} ${f(y - s * 0.38)} ${f(x - d * s * 0.4)} ${f(y - s * 0.44)} Z`
  const legs =
    `M${f(x - d * s * 0.32)} ${f(y - s * 0.44)} l${f(-d * s * 0.03)} ${f(s * 0.44)} M${f(x - d * s * 0.2)} ${f(y - s * 0.42)} l${f(d * s * 0.03)} ${f(s * 0.42)}` +
    ` M${f(x + d * s * 0.22)} ${f(y - s * 0.42)} l${f(-d * s * 0.02)} ${f(s * 0.42)} M${f(x + d * s * 0.32)} ${f(y - s * 0.44)} l${f(d * s * 0.04)} ${f(s * 0.44)}`
  return { body, legs }
}

/** Reiter auf dem Kamel (Sattel zwischen den Höckern): Rumpf, Kopf und Kopftuch als Fläche, sitzt auf dem Körper auf */
function camelRider(x: number, y: number, s: number, dir: number): string {
  const sx = x - dir * s * 0.14
  const sy = y - s * 0.62
  const top = sy - s * 0.3
  const body = `M${f(sx - s * 0.07)} ${f(sy)} L${f(sx - s * 0.05)} ${f(top)} L${f(sx + s * 0.06)} ${f(top)} L${f(sx + s * 0.08)} ${f(sy)} Z`
  const leg = `M${f(sx - s * 0.02)} ${f(sy)} l${f(dir * s * 0.1)} ${f(s * 0.14)} l${f(dir * s * 0.03)} 0 l${f(-dir * s * 0.07)} ${f(-s * 0.16)} Z`
  return body + leg + circle(sx, top - s * 0.08, s * 0.085) + `M${f(sx - s * 0.1)} ${f(top - s * 0.1)} h${f(s * 0.2)} l${f(-s * 0.04)} ${f(-s * 0.05)} h${f(-s * 0.12)} Z`
}

/**
 * Wüstencamp am Fuß der Dünen: weiße Rundzelte und Spitzzelte mit erleuchteten Eingängen, ein offenes Teppichzelt mit
 * Kissen, Lichterketten zwischen Fahnenmasten, das Lagerfeuer mit Gästen; Kamele ruhen liegend daneben
 */
function desertCamp(b: Bag, x: number, y: number, H: number, r: () => number): number {
  let cx = x
  const kinds = [0, 1, 2, 0, 1]
  const poles: number[] = [cx - H * 0.02]
  for (let k = 0; k < kinds.length; k++) {
    const kind = kinds[k]
    if (kind === 0) {
      // Rundzelt: Wand, Kuppel, Zierband, Tür mit Licht
      const w = H * (0.1 + r() * 0.02)
      const h = H * 0.05
      put(b, 'wall', rect(cx, y - h, w, h) + `M${f(cx - H * 0.004)} ${f(y - h)} Q${f(cx + w / 2)} ${f(y - h - H * 0.06)} ${f(cx + w + H * 0.004)} ${f(y - h)} Z`)
      put(b, 'accent', rect(cx, y - h, w, H * 0.007) + rect(cx + w / 2 - H * 0.004, y - h - H * 0.052, H * 0.008, H * 0.01))
      put(b, 'glow', rect(cx + w * 0.38, y - h * 0.8, w * 0.24, h * 0.8))
      put(b, 'twig', `M${f(cx + w * 0.15)} ${f(y - h * 0.15)} v${f(-h * 0.5)} M${f(cx + w * 0.85)} ${f(y - h * 0.15)} v${f(-h * 0.5)}`)
      put(b, 'halo', circle(cx + w / 2, y - h * 0.3, H * 0.05))
      cx += w + H * 0.03
    } else if (kind === 1) {
      // Spitzzelt mit Abspannleinen
      const w = H * 0.08
      const h = H * 0.075
      put(b, 'wall', `M${f(cx)} ${f(y)} L${f(cx + w / 2)} ${f(y - h)} L${f(cx + w)} ${f(y)} Z`)
      put(b, 'glow', `M${f(cx + w * 0.36)} ${f(y)} L${f(cx + w / 2)} ${f(y - h * 0.5)} L${f(cx + w * 0.64)} ${f(y)} Z`)
      put(b, 'twig', `M${f(cx + w / 2)} ${f(y - h)} L${f(cx - w * 0.2)} ${f(y)} M${f(cx + w / 2)} ${f(y - h)} L${f(cx + w * 1.2)} ${f(y)} M${f(cx + w / 2)} ${f(y - h)} v${f(-H * 0.012)}`)
      cx += w + H * 0.04
    } else {
      // offenes Teppichzelt: Dach auf vier Stangen, Teppich, Kissen, Teetisch, zwei Gäste
      const w = H * 0.2
      const h = H * 0.07
      put(b, 'roof', `M${f(cx - H * 0.01)} ${f(y - h)} Q${f(cx + w / 2)} ${f(y - h - H * 0.03)} ${f(cx + w + H * 0.01)} ${f(y - h)} L${f(cx + w)} ${f(y - h + H * 0.012)} H${f(cx)} Z`)
      let scal = ''
      for (let q = 0; q < 8; q++) scal += `M${f(cx + (q * w) / 8)} ${f(y - h + H * 0.012)} q${f(w / 16)} ${f(H * 0.01)} ${f(w / 8)} 0`
      put(b, 'twig', scal + [0, 0.33, 0.66, 1].map((q) => `M${f(cx + q * w)} ${f(y - h + H * 0.012)} V${f(y)}`).join(''))
      put(b, 'accent', rect(cx + w * 0.04, y - H * 0.006, w * 0.92, H * 0.006) + rect(cx + w * 0.1, y - H * 0.016, H * 0.02, H * 0.01) + rect(cx + w * 0.78, y - H * 0.016, H * 0.02, H * 0.01))
      put(b, 'arch', rect(cx + w * 0.42, y - H * 0.02, w * 0.16, H * 0.006))
      put(b, 'glow', circle(cx + w * 0.5, y - h + H * 0.03, H * 0.008))
      put(b, 'halo', circle(cx + w * 0.5, y - h * 0.5, H * 0.07))
      for (const [dx, d] of [
        [0.28, 1],
        [0.72, -1],
      ]) {
        const fg = figure(cx + w * dx, y - H * 0.006, H * 0.06, d, 'sitz')
        put(b, 'ink', fg.body)
        put(b, 'inkfill', fg.head)
      }
      cx += w + H * 0.03
    }
    poles.push(cx - H * 0.015)
  }
  // Fahnenmasten mit Lichterketten dazwischen
  for (let k = 0; k < poles.length; k++) {
    const px = poles[k]
    put(b, 'ink', `M${f(px)} ${f(y)} V${f(y - H * 0.14)}`)
    if (k % 2 === 0) put(b, 'accent', `M${f(px)} ${f(y - H * 0.14)} l${f(H * 0.03)} ${f(H * 0.008)} l${f(-H * 0.03)} ${f(H * 0.01)} Z`)
    if (k > 0) {
      const ls = lightString(poles[k - 1], y - H * 0.12, px, y - H * 0.12, H * 0.025, 6)
      put(b, 'twig', ls.line)
      put(b, 'glow', ls.lights)
    }
  }
  // Lagerfeuer mit Gästen
  const fx = cx + H * 0.06
  put(b, 'halo', circle(fx, y - H * 0.02, H * 0.08))
  put(b, 'glow', `M${f(fx - H * 0.015)} ${f(y)} Q${f(fx - H * 0.012)} ${f(y - H * 0.03)} ${f(fx)} ${f(y - H * 0.045)} Q${f(fx + H * 0.012)} ${f(y - H * 0.03)} ${f(fx + H * 0.015)} ${f(y)} Z`)
  put(b, 'accent', `M${f(fx - H * 0.008)} ${f(y)} Q${f(fx)} ${f(y - H * 0.025)} ${f(fx + H * 0.008)} ${f(y)} Z`)
  put(b, 'ink', `M${f(fx - H * 0.025)} ${f(y)} l${f(H * 0.05)} ${f(-H * 0.008)} M${f(fx + H * 0.025)} ${f(y)} l${f(-H * 0.05)} ${f(-H * 0.008)}`)
  for (const [dx, d] of [
    [-0.06, 1],
    [0.06, -1],
  ]) {
    const fg = figure(fx + H * dx, y, H * 0.065, d, 'sitz')
    put(b, 'ink', fg.body)
    put(b, 'inkfill', fg.head)
  }
  // zwei liegende Kamele
  for (const dx of [0.14, 0.25]) {
    const kx = fx + H * dx
    put(b, 'inkfill', `M${f(kx - H * 0.04)} ${f(y)} Q${f(kx - H * 0.035)} ${f(y - H * 0.04)} ${f(kx - H * 0.015)} ${f(y - H * 0.03)} Q${f(kx)} ${f(y - H * 0.045)} ${f(kx + H * 0.018)} ${f(y - H * 0.028)} Q${f(kx + H * 0.03)} ${f(y - H * 0.03)} ${f(kx + H * 0.036)} ${f(y - H * 0.05)} l${f(H * 0.014)} 0 l0 ${f(H * 0.008)} l${f(-H * 0.008)} 0 Q${f(kx + H * 0.04)} ${f(y - H * 0.01)} ${f(kx + H * 0.03)} ${f(y)} Z`)
  }
  return fx + H * 0.3
}

/** Düne: flache Luvseite, steile Leeseite, scharfer Kamm; gibt auch einen Punkt auf der Luvseite (für die Karawane) */
function dune(x: number, y: number, w: number, h: number, dir: number): { body: string; crest: string; at: (t: number) => { x: number; y: number } } {
  const cx = x + dir * w * 0.12
  const lx = x - dir * w / 2
  const rx = x + dir * w / 2
  const c1 = { x: x - dir * w * 0.12, y: y - h * 0.95 }
  const body = `M${f(lx)} ${f(y)} Q${f(c1.x)} ${f(c1.y)} ${f(cx)} ${f(y - h)} Q${f(cx + dir * w * 0.06)} ${f(y - h * 0.55)} ${f(rx)} ${f(y)} Z`
  const crest = `M${f(cx)} ${f(y - h)} Q${f(cx + dir * w * 0.06)} ${f(y - h * 0.55)} ${f(rx)} ${f(y)}`
  const at = (t: number) => ({ x: (1 - t) * (1 - t) * lx + 2 * t * (1 - t) * c1.x + t * t * cx, y: (1 - t) * (1 - t) * y + 2 * t * (1 - t) * c1.y + t * t * (y - h) })
  return { body, crest, at }
}

/** Mehrstöckiger Pavillon (Mondsichelsee): Stockwerke mit eigenem Dach, oben spitz */
function pavilionTower(cx: number, y: number, w: number, n: number): { red: string; roofs: string } {
  let red = rect(cx - w * 0.55, y - w * 0.08, w * 1.1, w * 0.08)
  let roofs = ''
  let yy = y - w * 0.08
  for (let k = 0; k < n; k++) {
    const ww = w * (1 - k * 0.16)
    const fh = w * 0.34
    red += rect(cx - ww * 0.38, yy - fh, ww * 0.76, fh)
    roofs += roof(cx, yy - fh + w * 0.03, ww * 1.15, w * 0.2)
    yy -= fh + w * 0.1
  }
  roofs += `M${f(cx - w * 0.3)} ${f(yy + w * 0.14)} L${f(cx)} ${f(yy - w * 0.12)} L${f(cx + w * 0.3)} ${f(yy + w * 0.14)} Z` + rect(cx - 0.7, yy - w * 0.22, 1.4, w * 0.12)
  return { red, roofs }
}

/**
 * HSK 5, Rolle 19, Sterne über Dunhuang: Nacht in der Wüste unter der Milchstraße. Singende Sanddünen mit scharfen
 * Kämmen, auf einem Kamm die Kamelkarawane; der Mondsichelsee mit dem Pavillon; die Felswand der Mogao-Grotten mit dem
 * neunstöckigen Bau und Pappeln davor. Unten Kamelreiten, ein Sternfotograf, eine Gruppe ums Licht
 */
function dunhuang(c: Ctx) {
  const { W, H, r, out } = c
  nightSky(c, W * 0.12 + r() * 60, 0.9)
  // die Milchstraße: ein Band dichter kleiner Sterne, leicht gewellt, in der Mitte dichter
  let mw = ''
  const ph = r() * 6
  const band = (x: number) => H * (0.13 + 0.07 * Math.sin((x / Math.max(W, 900)) * Math.PI * 2.2 + ph))
  for (let k = 0; k < W / 1.6; k++) {
    const x = r() * W
    const off = (r() + r() + r() - 1.5) * H * 0.045
    mw += circle(x, band(x) + off, 0.3 + r() * 0.45 * (1 - Math.abs(off) / (H * 0.07)))
  }
  add(out, 'star', mw)
  const y0 = H * 0.48
  const lx = between(c, W * (0.2 + r() * 0.04))
  const mx = between(c, W * 0.5)
  // ferne Dünen, blass
  let far2 = ''
  for (let x = -H * 0.3; x < W + H * 0.4; x += H * (0.45 + r() * 0.35)) far2 += dune(x, y0 - H * 0.04, H * (0.7 + r() * 0.4), H * (0.12 + r() * 0.08), r() < 0.5 ? 1 : -1).body
  add(out, 'far2', far2)
  // nahe Dünen mit Kamm, nicht vor der Felswand; auf der höchsten die Karawane
  let near = ''
  let crests = ''
  const cand: { d: ReturnType<typeof dune>; score: number; x: number; h: number }[] = []
  for (let x = -H * 0.2 + r() * 40; x < W + H * 0.3; x += H * (0.55 + r() * 0.4)) {
    if (Math.abs(x - mx) < H * 0.95 || Math.abs(x - lx) < H * 0.25) continue
    const h = H * (0.15 + r() * 0.12)
    const d = dune(x, y0 - H * 0.005, H * (0.8 + r() * 0.35), h, r() < 0.5 ? 1 : -1)
    near += d.body
    crests += d.crest
    const score = h - Math.abs(x - W * 0.72) * 0.05
    cand.push({ d, score, x, h })
  }
  const ok = cand.filter((q) => Math.abs(q.x - lx) > H * 0.5 && q.x < W - H * 0.9 && q.x > H * 0.6).sort((a, b) => b.score - a.score)
  const best = ok[0]?.d ?? null
  const ladder = cand.filter((q) => (!ok[0] || Math.abs(q.x - ok[0].x) > H * 0.9) && Math.abs(q.x - lx) > H * 0.4 && q.x > H * 0.3 && q.x < W - H * 0.6).sort((a, b) => b.h - a.h)[0]?.d ?? null
  add(out, 'arch-far', near)
  add(out, 'farline', crests)
  if (best) {
    let cb = ''
    let cl = ''
    const dir = best.at(0.9).x > best.at(0.1).x ? 1 : -1
    for (let k = 0; k < 5; k++) {
      const p = best.at(0.3 + k * 0.11)
      const s = H * 0.09
      const cm = camel(p.x, p.y + H * 0.002, s, dir)
      cb += cm.body
      cl += cm.legs
      if (k % 2 === 0) cb += camelRider(p.x, p.y + H * 0.002, s, dir)
      if (k > 0) {
        const q = best.at(0.3 + (k - 1) * 0.11)
        cl += `M${f(q.x - dir * s * 0.4)} ${f(q.y - s * 0.5)} Q${f((p.x + q.x) / 2)} ${f((p.y + q.y) / 2 - s * 0.45)} ${f(p.x + dir * s * 0.62)} ${f(p.y - s * 0.8)}`
      }
    }
    // der Führer vorn
    const lead = best.at(0.3 + 5 * 0.11)
    const fg = figure(lead.x, lead.y + H * 0.002, H * 0.065, dir, 'geh')
    add(out, 'inkfill', cb + fg.head)
    add(out, 'ink', cl + fg.body)
  }
  // die Holzleiter auf eine zweite Düne, mit Lampen, kleine Gestalten steigen hinauf
  if (ladder) {
    let rails = ''
    let rungs = ''
    let lamps = ''
    let climbers = ''
    for (let k = 0; k <= 24; k++) {
      const p = ladder.at(0.12 + k * 0.035)
      const q = ladder.at(0.12 + (k + 1) * 0.035)
      if (k < 24) rails += `M${f(p.x)} ${f(p.y + H * 0.006)} L${f(q.x)} ${f(q.y + H * 0.006)}`
      rungs += `M${f(p.x - H * 0.006)} ${f(p.y + H * 0.008)} h${f(H * 0.012)}`
      if (k % 4 === 0) lamps += circle(p.x, p.y - H * 0.004, H * 0.006)
      if (k === 7 || k === 15) {
        const fg = figure(p.x, p.y + H * 0.004, H * 0.05, ladder.at(0.9).x > ladder.at(0.1).x ? 1 : -1, 'geh')
        climbers += fg.head
        rails += fg.body
      }
    }
    add(out, 'ink', rails)
    add(out, 'roof', rungs)
    add(out, 'glow', lamps)
    add(out, 'inkfill', climbers)
  }
  // der Mondsichelsee mit Schilf und dem Pavillon am Südufer
  const lw = H * 0.8
  const ly = y0 - H * 0.11
  const lake = `M${f(lx - lw / 2)} ${f(ly - H * 0.035)} Q${f(lx)} ${f(ly + H * 0.12)} ${f(lx + lw / 2)} ${f(ly - H * 0.035)} Q${f(lx)} ${f(ly + H * 0.035)} ${f(lx - lw / 2)} ${f(ly - H * 0.035)} Z`
  const shore = `M${f(lx - lw / 2)} ${f(ly - H * 0.035)} Q${f(lx)} ${f(ly + H * 0.12)} ${f(lx + lw / 2)} ${f(ly - H * 0.035)}`
  add(out, 'arch-far', `M${f(lx - lw * 0.7)} ${f(y0)} Q${f(lx - lw * 0.5)} ${f(ly - H * 0.05)} ${f(lx)} ${f(ly - H * 0.045)} Q${f(lx + lw * 0.5)} ${f(ly - H * 0.05)} ${f(lx + lw * 0.7)} ${f(y0)} Z`)
  add(out, 'water', lake)
  add(out, 'farline', shore)
  add(out, 'ripple', `M${f(lx - lw * 0.2)} ${f(ly + H * 0.02)} h${f(lw * 0.12)} M${f(lx + lw * 0.05)} ${f(ly + H * 0.026)} h${f(lw * 0.15)} M${f(lx - lw * 0.32)} ${f(ly + H * 0.006)} h${f(lw * 0.08)}`)
  let rd = ''
  for (let k = 0; k < 7; k++) rd += reeds(lx - lw * 0.4 + k * lw * 0.13 + (r() - 0.5) * 6, ly + H * 0.006, H * 0.02)
  add(out, 'ink', rd)
  const pt = pavilionTower(lx + lw * 0.1, ly - H * 0.012, H * 0.1, 3)
  const side = rect(lx - lw * 0.2, ly - H * 0.045, H * 0.12, H * 0.033) + rect(lx + lw * 0.26, ly - H * 0.04, H * 0.1, H * 0.028)
  add(out, 'arch-far', side + rect(lx - lw * 0.22, ly - H * 0.014, lw * 0.6, H * 0.006))
  add(out, 'accent', pt.red)
  add(out, 'roof', pt.roofs + roof(lx - lw * 0.2 + H * 0.06, ly - H * 0.044, H * 0.15, H * 0.03) + roof(lx + lw * 0.26 + H * 0.05, ly - H * 0.039, H * 0.13, H * 0.026))
  add(out, 'glow', rect(lx + lw * 0.1 - H * 0.012, ly - H * 0.06, H * 0.024, H * 0.014))
  const b: Bag = {}
  gapTrees(b, lx - lw * 0.5, y0, 2, H, r, () => 'pappel')
  // die Felswand von Mogao mit Grotten in Reihen, Stegen und dem neunstöckigen Bau
  const cw = H * 1.5
  const ctop = y0 - H * 0.24
  let cliff = `M${f(mx - cw / 2)} ${f(y0)} L${f(mx - cw / 2 + H * 0.04)} ${f(ctop + H * 0.02)}`
  for (let x = mx - cw / 2 + H * 0.08; x < mx + cw / 2 - H * 0.06; x += H * 0.08) cliff += ` L${f(x)} ${f(ctop + (r() - 0.5) * H * 0.016)}`
  cliff += ` L${f(mx + cw / 2 - H * 0.03)} ${f(ctop + H * 0.03)} L${f(mx + cw / 2)} ${f(y0)} Z`
  add(out, 'arch-far', cliff)
  let holes = ''
  let walks = ''
  let lit = ''
  for (let row = 0; row < 5; row++) {
    const yy = y0 - H * (0.03 + row * 0.04)
    walks += rect(mx - cw / 2 + H * 0.05 + row * H * 0.02, yy + H * 0.002, cw - H * 0.1 - row * H * 0.04, H * 0.004)
    for (let x = mx - cw / 2 + H * 0.07 + row * H * 0.02 + r() * H * 0.03; x < mx + cw / 2 - H * 0.08 - row * H * 0.02; x += H * (0.035 + r() * 0.03)) {
      if (Math.abs(x - mx) < H * 0.16) continue
      const hw2 = H * (0.01 + r() * 0.006)
      const hole = `M${f(x - hw2)} ${f(yy)} V${f(yy - H * 0.016)} A${f(hw2)} ${f(hw2)} 0 0 1 ${f(x + hw2)} ${f(yy - H * 0.016)} V${f(yy)} Z`
      if (r() < 0.08) lit += hole
      else holes += hole
    }
  }
  add(out, 'inkfill', holes)
  add(out, 'glow', lit)
  add(out, 'roof', walks)
  // 九层楼: neun Traufen übereinander vor der Wand, oben ein spitzes Dach über die Felskante hinaus
  let red = ''
  let roofs = ''
  let yy = y0
  let win = ''
  for (let k = 0; k < 9; k++) {
    const ww = H * (0.3 - k * 0.016)
    const fh = H * (k === 0 ? 0.045 : 0.028)
    red += rect(mx - ww * 0.4, yy - fh, ww * 0.8, fh)
    roofs += roof(mx, yy - fh + H * 0.007, ww, H * 0.02)
    for (let q = -1; q <= 1; q++) win += rect(mx + q * ww * 0.22 - H * 0.008, yy - fh * 0.62, H * 0.016, fh * 0.32)
    yy -= fh
  }
  roofs += `M${f(mx - H * 0.08)} ${f(yy + H * 0.004)} L${f(mx)} ${f(yy - H * 0.05)} L${f(mx + H * 0.08)} ${f(yy + H * 0.004)} Z` + rect(mx - 0.8, yy - H * 0.07, 1.6, H * 0.022)
  add(out, 'accent', red)
  add(out, 'glow', win)
  add(out, 'roof', roofs)
  // Pappeln vor der Wand, in kleinen Gruppen
  for (const dx of [-0.42, -0.25, 0.2, 0.38]) gapTrees(b, mx + dx * cw, y0, 2 + Math.floor(r() * 2), H, r, () => 'pappel')
  // das Wüstencamp: dort, wo weder Felswand noch See sind, möglichst weit rechts
  const camp: Bag = {}
  const campW = H * 1.15
  let cx0 = -1
  for (let x = H * 0.1; x + campW < W - H * 0.6; x += H * 0.05) {
    const free = x > mx + cw / 2 + H * 0.05 || x + campW < mx - cw / 2 - H * 0.05
    const lake = x > lx + lw * 0.75 || x + campW < lx - lw * 0.75
    if (free && lake) cx0 = x
  }
  if (cx0 >= 0) {
    // auf einer flachen Sandstufe, damit es über dem Bodennebel steht
    const py = y0 - H * 0.07
    add(out, 'arch-far', `M${f(cx0 - H * 0.12)} ${f(y0)} Q${f(cx0 - H * 0.06)} ${f(py)} ${f(cx0 + H * 0.05)} ${f(py)} H${f(cx0 + campW - H * 0.05)} Q${f(cx0 + campW + H * 0.06)} ${f(py)} ${f(cx0 + campW + H * 0.12)} ${f(y0)} Z`)
    add(out, 'farline', `M${f(cx0 - H * 0.06)} ${f(py + H * 0.012)} Q${f(cx0)} ${f(py)} ${f(cx0 + H * 0.05)} ${f(py)} H${f(cx0 + campW - H * 0.05)}`)
    desertCamp(camp, cx0, py, H, r)
  }
  flush(c, camp, ['halo', 'wall', 'roof', 'arch', 'twig', 'glow', 'accent', 'ink', 'inkfill'])
  flush(c, b, ['ink', 'leaf'])
  lowLand(c, 0.45, 'sand')
  const Y = H * 0.975
  lowSpots(c, 140 + r() * 60, 175, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [0, 3, 2])
    if (k === 0) {
      // Kamelreiten: der Führer zieht am Seil, oben eine Reiterin
      const cm = camel(x, Y, H * 0.16, -1)
      add(out, 'inkfill', cm.body)
      add(out, 'ink', cm.legs)
      const rider = figure(x - H * 0.01, Y - H * 0.11, H * 0.08, -1, 'sitz')
      add(out, 'ink', rider.body)
      add(out, 'inkfill', rider.head)
      const hand = person(c, x - H * 0.18, H * 0.12, -1, 'geh')
      add(out, 'ink', `M${f(hand.x + H * 0.02)} ${f(hand.y)} Q${f(x - H * 0.12)} ${f(Y - H * 0.06)} ${f(x - H * 0.095)} ${f(Y - H * 0.12)}`)
    } else if (k === 1) {
      // Sternfotograf: Kamera auf dem Stativ zum Himmel
      add(out, 'ink', `M${f(x)} ${f(Y - H * 0.08)} L${f(x - H * 0.03)} ${f(Y)} M${f(x)} ${f(Y - H * 0.08)} L${f(x + H * 0.03)} ${f(Y)} M${f(x)} ${f(Y - H * 0.08)} V${f(Y)}`)
      add(out, 'inkfill', `M${f(x - H * 0.015)} ${f(Y - H * 0.08)} l${f(H * 0.02)} ${f(-H * 0.025)} l${f(H * 0.015)} ${f(H * 0.008)} l${f(-H * 0.018)} ${f(H * 0.025)} Z`)
      person(c, x + H * 0.08, H * 0.12, -1, 'schau')
    } else if (k === 2) {
      // drei sitzen um eine kleine Lampe und zeigen nach oben
      add(out, 'halo', circle(x, Y - H * 0.02, H * 0.08))
      add(out, 'glow', rect(x - H * 0.008, Y - H * 0.03, H * 0.016, H * 0.03))
      person(c, x - H * 0.09, H * 0.1, 1, 'sitz')
      const h2 = person(c, x + H * 0.09, H * 0.1, -1, 'sitz')
      add(out, 'ink', `M${f(h2.x)} ${f(h2.y)} l${f(-H * 0.02)} ${f(-H * 0.05)}`)
      person(c, x + H * 0.02, H * 0.08, 1, 'jubel')
    } else if (k === 3) {
      // Wanderer mit orangen Sandschuhen über den Stiefeln
      for (const [dx, dir] of [
        [-0.04, 1],
        [0.05, 1],
      ]) {
        person(c, x + H * dx, H * 0.12, dir, 'geh')
        add(out, 'accent', rect(x + H * dx - H * 0.03, Y - H * 0.012, H * 0.024, H * 0.012) + rect(x + H * dx + H * 0.006, Y - H * 0.012, H * 0.024, H * 0.012))
      }
    } else {
      // Kameldorn und ein Sandschlitten an der Düne
      let sh = ''
      for (let q = 0; q < 7; q++) sh += `M${f(x - H * 0.05 + q * H * 0.015)} ${f(Y)} q${f((q - 3) * H * 0.004)} ${f(-H * 0.03)} ${f((q - 3) * H * 0.01)} ${f(-H * 0.05)}`
      add(out, 'ink', sh)
      add(out, 'accent', `M${f(x + H * 0.06)} ${f(Y - H * 0.01)} h${f(H * 0.08)} q${f(H * 0.02)} 0 ${f(H * 0.02)} ${f(-H * 0.02)} v${f(H * 0.03)} h${f(-H * 0.1)} Z`)
    }
  })
  edgeTrees(c, (x, h) => {
    const p = poplar(x, H * 0.975, h * 0.8, r)
    add(out, 'ink', p.trunk)
    add(out, 'inkfill', p.crown)
  })
}

/* ---------------------------------------------------------- Rolle 20: Dampfkörbe ---------------------------------------------------------- */

/** Stapel Dampfkörbe von der Seite, Boden bei y: n Körbe, oben der Deckel */
function steamers(x: number, y: number, w: number, n: number): { baskets: string; bands: string } {
  const bh = w * 0.28
  let baskets = ''
  let bands = ''
  for (let k = 0; k < n; k++) {
    const yy = y - (k + 1) * bh
    baskets += rect(x, yy, w, bh)
    bands += `M${f(x)} ${f(yy + bh * 0.5)} H${f(x + w)}`
  }
  const top = y - n * bh
  baskets += `M${f(x - w * 0.02)} ${f(top)} Q${f(x + w / 2)} ${f(top - bh * 0.8)} ${f(x + w * 1.02)} ${f(top)} Z`
  return { baskets, bands }
}

/** Waschbottich mit Wasser */
const tub = (x: number, y: number, w: number) => ({
  body: `M${f(x - w / 2)} ${f(y - w * 0.35)} L${f(x - w * 0.4)} ${f(y)} H${f(x + w * 0.4)} L${f(x + w / 2)} ${f(y - w * 0.35)} Z`,
  water: rect(x - w * 0.46, y - w * 0.33, w * 0.92, w * 0.06),
})

/** Dampfkorb auf der Kante, von vorn gesehen: Rand, geflochtener Boden als Ringe mit kurzen Speichen */
function basketFace(x: number, y: number, R: number): { rim: string; weave: string } {
  const cy = y - R
  let weave = circle(x, cy, R * 0.72) + circle(x, cy, R * 0.36)
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + 0.3
    weave += `M${f(x + Math.cos(a) * R * 0.36)} ${f(cy + Math.sin(a) * R * 0.36)} L${f(x + Math.cos(a) * R * 0.72)} ${f(cy + Math.sin(a) * R * 0.72)}`
  }
  return { rim: circle(x, cy, R), weave }
}

/** Trockengestell aus Bambus mit drei Böden; auf jedem Boden Dampfkörbe auf der Kante, dazwischen liegende Stapel */
function dryingFrame(b: Bag, x: number, y: number, w: number, h: number, seed: number) {
  const R = h * 0.135
  let frame = `M${f(x)} ${f(y)} V${f(y - h)} M${f(x + w)} ${f(y)} V${f(y - h)} M${f(x - R * 0.4)} ${f(y - h)} H${f(x + w + R * 0.4)}`
  frame += `M${f(x)} ${f(y - h * 0.34)} L${f(x - R * 0.9)} ${f(y)} M${f(x + w)} ${f(y - h * 0.34)} L${f(x + w + R * 0.9)} ${f(y)}`
  for (let k = 0; k < 3; k++) {
    const sy = y - h * (0.02 + k * 0.33)
    if (k > 0) frame += `M${f(x)} ${f(sy)} H${f(x + w)}`
    let bx = x + R * 1.12
    for (let i = 0; bx < x + w - R * 1.05; i++) {
      if ((i + k * 2 + seed) % 5 === 3 && bx < x + w - R * 2.3) {
        const st = steamers(bx - R * 0.95, sy, R * 2.1, 2)
        put(b, 'wall', st.baskets)
        put(b, 'twig', st.bands)
        bx += R * 2.35
      } else {
        const bf = basketFace(bx, sy, R)
        put(b, 'wall', bf.rim)
        put(b, 'twig', bf.weave)
        bx += R * 2.06
      }
    }
  }
  put(b, 'ink', frame)
}

/** Herd aus Ziegeln mit einem hohen Turm aus Dampfkörben, oben der Deckel, darüber der Dampf */
function steamerTower(b: Bag, x: number, y: number, w: number, n: number, H: number) {
  const sh = H * 0.05
  put(b, 'arch', rect(x - w * 0.7, y - sh, w * 1.4, sh))
  put(b, 'twig', `M${f(x - w * 0.7)} ${f(y - sh * 0.5)} H${f(x + w * 0.7)}`)
  put(b, 'glow', rect(x - w * 0.22, y - sh * 0.4, w * 0.44, sh * 0.3))
  put(b, 'inkfill', `M${f(x - w * 0.62)} ${f(y - sh)} Q${f(x)} ${f(y - sh * 0.55)} ${f(x + w * 0.62)} ${f(y - sh)} Z`)
  const st = steamers(x - w / 2, y - sh, w, n)
  put(b, 'wall', st.baskets)
  put(b, 'twig', st.bands)
  const top = y - sh - n * w * 0.28 - w * 0.2
  put(b, 'twig', steam(x - w * 0.18, top, H * 0.13) + steam(x + w * 0.2, top - H * 0.01, H * 0.1) + steam(x + w * 0.02, top - H * 0.04, H * 0.15))
}

/**
 * Haorans Baozi-Laden, das Hauptmotiv der Rolle: zweistöckiges Eckhaus mit weißen Fliesen, oben Wohnung mit Balkon,
 * Klimakästen und Wäsche, unten das rote Leuchtschild über der Glasfront, das Ausgabefenster und neben der Tür das
 * Hygiene-Schild mit dem lachenden Gesicht. Gibt die Stelle des Herdes vor der Tür zurück
 */
function baoziShop(b: Bag, cx: number, y: number, H: number): { door: number; left: number; right: number } {
  const w = H * 0.5
  const x = cx - w / 2
  const g = H * 0.13
  const u = H * 0.1
  // Körper: Erdgeschoss, Obergeschoss etwas zurück, Flachdach mit Brüstung und Wassertank
  put(b, 'wall', rect(x, y - g, w, g) + rect(x + w * 0.03, y - g - u, w * 0.94, u))
  put(b, 'roof', rect(x - H * 0.008, y - g - H * 0.006, w + H * 0.016, H * 0.008) + rect(x + w * 0.01, y - g - u - H * 0.008, w * 0.98, H * 0.01))
  put(b, 'arch', rect(x + w * 0.7, y - g - u - H * 0.04, H * 0.06, H * 0.032))
  put(b, 'ink', `M${f(x + w * 0.71)} ${f(y - g - u - H * 0.008)} v${f(-H * 0.012)} M${f(x + w * 0.7 + H * 0.058)} ${f(y - g - u - H * 0.008)} v${f(-H * 0.012)}`)
  // Obergeschoss: drei Fenster mit Gittern, ein Balkon mit Wäsche, Klimakästen
  for (let k = 0; k < 3; k++) {
    const wx = x + w * (0.08 + k * 0.2)
    put(b, 'arch-far', rect(wx, y - g - u * 0.78, w * 0.13, u * 0.5))
    put(b, 'twig', `M${f(wx + w * 0.065)} ${f(y - g - u * 0.78)} V${f(y - g - u * 0.28)} M${f(wx)} ${f(y - g - u * 0.53)} H${f(wx + w * 0.13)}`)
    if (k !== 1) put(b, 'arch', rect(wx + w * 0.02, y - g - u * 0.22, w * 0.09, u * 0.14))
  }
  const bx = x + w * 0.68
  put(b, 'arch-far', rect(bx, y - g - u * 0.82, w * 0.24, u * 0.6))
  let rail = `M${f(bx - w * 0.01)} ${f(y - g - u * 0.36)} H${f(bx + w * 0.25)}`
  for (let k = 0; k <= 8; k++) rail += `M${f(bx + (k * w * 0.24) / 8)} ${f(y - g - u * 0.36)} V${f(y - g - u * 0.08)}`
  put(b, 'twig', rail + `M${f(bx)} ${f(y - g - u * 0.08)} H${f(bx + w * 0.24)}`)
  put(b, 'twig', `M${f(bx + w * 0.02)} ${f(y - g - u * 0.66)} H${f(bx + w * 0.22)}`)
  put(b, 'snow', rect(bx + w * 0.04, y - g - u * 0.66, w * 0.04, u * 0.22) + rect(bx + w * 0.14, y - g - u * 0.66, w * 0.05, u * 0.18))
  put(b, 'accent', rect(bx + w * 0.095, y - g - u * 0.66, w * 0.03, u * 0.16))
  // Leuchtschild über die ganze Breite, mit hellen Zeichenfeldern
  const sy = y - g + H * 0.006
  put(b, 'accent', rect(x + w * 0.02, sy, w * 0.96, H * 0.034))
  for (let k = 0; k < 4; k++) put(b, 'glow', rect(x + w * (0.12 + k * 0.2), sy + H * 0.008, H * 0.024, H * 0.018))
  // Glasfront links, Tür in der Mitte, Ausgabefenster rechts
  const fy = y - g + H * 0.05
  put(b, 'glow', rect(x + w * 0.05, fy, w * 0.3, y - fy - H * 0.018))
  put(b, 'twig', `M${f(x + w * 0.15)} ${f(fy)} V${f(y - H * 0.018)} M${f(x + w * 0.25)} ${f(fy)} V${f(y - H * 0.018)}`)
  put(b, 'arch', rect(x + w * 0.05, y - H * 0.018, w * 0.3, H * 0.018))
  const door = x + w * 0.45
  put(b, 'inkfill', rect(door - w * 0.06, fy, w * 0.12, y - fy))
  put(b, 'roof', rect(door - w * 0.06, fy, w * 0.12, H * 0.012))
  put(b, 'glow', rect(x + w * 0.6, fy + H * 0.008, w * 0.33, H * 0.04))
  put(b, 'arch', rect(x + w * 0.58, fy + H * 0.048, w * 0.37, H * 0.01))
  // Hygiene-Schild neben der Tür: Tafel mit lachendem Gesicht
  const hx = door + w * 0.08
  put(b, 'wall', rect(hx, fy - H * 0.002, H * 0.036, H * 0.034))
  put(b, 'glow', circle(hx + H * 0.018, fy + H * 0.015, H * 0.011))
  put(b, 'twig', `M${f(hx + H * 0.011)} ${f(fy + H * 0.017)} q${f(H * 0.007)} ${f(H * 0.007)} ${f(H * 0.014)} 0`)
  // Markise über dem Ausgabefenster
  put(b, 'accent', `M${f(x + w * 0.56)} ${f(fy - H * 0.004)} H${f(x + w * 0.98)} l${f(H * 0.012)} ${f(H * 0.022)} H${f(x + w * 0.56 - H * 0.012)} Z`)
  return { door, left: x, right: x + w }
}

/** Fenster mit Gitter: Papierfläche, Kreuzsprosse */
function latticeWin(b: Bag, x: number, y: number, w: number, h: number) {
  put(b, 'wall', rect(x, y, w, h))
  put(b, 'twig', `M${f(x + w / 2)} ${f(y)} v${f(h)} M${f(x)} ${f(y + h / 2)} h${f(w)}`)
}
/** Laterne unter der Traufe: Schnur, rote Kugel, Quaste */
function eaveLantern(b: Bag, x: number, y: number, s: number) {
  put(b, 'twig', `M${f(x)} ${f(y)} v${f(s * 0.8)} M${f(x)} ${f(y + s * 2.2)} v${f(s * 0.7)}`)
  put(b, 'accent', `M${f(x - s * 0.7)} ${f(y + s * 1.5)} a${f(s * 0.7)} ${f(s * 0.7)} 0 1 0 ${f(s * 1.4)} 0 a${f(s * 0.7)} ${f(s * 0.7)} 0 1 0 ${f(-s * 1.4)} 0 Z`)
}

/**
 * Häuser der Gasse um den Baozi-Laden. `kind` 0 zweistöckiges Lokal mit Balkon, Wäsche und Markise, 1 dreistöckiges
 * Wohnhaus über einem Laden mit Rollgitter, Klimageräten, senkrechtem Schild und Wassertank, 2 niedrige Nudelküche mit
 * tiefer Traufe, Laternen und Türvorhang, 3 Obstladen mit Stufengiebel, Bogenfenstern und Kisten, 4 Torhaus mit Hofmauer
 */
function laneShop(b: Bag, x: number, y: number, w: number, h: number, kind: number, H: number) {
  put(b, 'arch-far', kind === 4 ? rect(x, y - h * 0.62, w, h * 0.62) : rect(x, y - h, w, h))
  if (kind === 0) {
    const h1 = h * 0.46
    put(b, 'glow', rect(x + w * 0.06, y - h1 * 0.82, w * 0.56, h1 * 0.82))
    let doors = ''
    for (let q = 1; q < 4; q++) doors += `M${f(x + w * 0.06 + (q * w * 0.56) / 4)} ${f(y - h1 * 0.82)} v${f(h1 * 0.82)}`
    put(b, 'twig', doors)
    put(b, 'arch', rect(x + w * 0.1, y - h1 * 0.34, w * 0.48, h1 * 0.34))
    latticeWin(b, x + w * 0.7, y - h1 * 0.78, w * 0.22, h1 * 0.42)
    put(b, 'accent', `M${f(x - w * 0.03)} ${f(y - h1)} H${f(x + w * 1.03)} L${f(x + w * 1.0)} ${f(y - h1 + H * 0.022)} H${f(x)} Z`)
    let st = ''
    for (let q = 0; q < 8; q += 2) st += rect(x - w * 0.03 + (q * w * 1.06) / 8, y - h1, (w * 1.06) / 8, H * 0.022)
    put(b, 'snow', st)
    put(b, 'roof', rect(x + w * 0.18, y - h1 - H * 0.032, w * 0.64, H * 0.026))
    let ch = ''
    for (let q = 0; q < 4; q++) ch += rect(x + w * (0.24 + q * 0.14), y - h1 - H * 0.027, w * 0.08, H * 0.016)
    put(b, 'glow', ch)
    // Balkon oben: Platte, Geländer, zwei Fenster, eine Wäschestange
    const by = y - h * 0.58
    put(b, 'roof', rect(x - H * 0.006, by, w + H * 0.012, H * 0.007))
    let rail = `M${f(x - H * 0.006)} ${f(by - H * 0.026)} H${f(x + w + H * 0.006)}`
    for (let q = 0; q <= 12; q++) rail += `M${f(x - H * 0.006 + (q * (w + H * 0.012)) / 12)} ${f(by - H * 0.026)} V${f(by)}`
    latticeWin(b, x + w * 0.12, y - h * 0.86, w * 0.26, h * 0.2)
    latticeWin(b, x + w * 0.6, y - h * 0.86, w * 0.26, h * 0.2)
    put(b, 'twig', rail)
    put(b, 'ink', `M${f(x + w * 0.05)} ${f(by - H * 0.05)} H${f(x + w * 0.95)}`)
    put(b, 'snow', rect(x + w * 0.12, by - H * 0.05, w * 0.1, H * 0.025) + rect(x + w * 0.5, by - H * 0.05, w * 0.08, H * 0.02))
    put(b, 'accent', rect(x + w * 0.3, by - H * 0.05, w * 0.12, H * 0.03) + rect(x + w * 0.68, by - H * 0.05, w * 0.1, H * 0.022))
    put(b, 'roof', roof(x + w / 2, y - h + 1, w * 1.14, H * 0.048))
  } else if (kind === 1) {
    const h1 = h * 0.3
    put(b, 'wall', rect(x + w * 0.06, y - h1 * 0.85, w * 0.88, h1 * 0.4))
    let sh = ''
    for (let q = 1; q < 5; q++) sh += `M${f(x + w * 0.06)} ${f(y - h1 * 0.85 + q * h1 * 0.08)} h${f(w * 0.88)}`
    put(b, 'twig', sh)
    put(b, 'glow', rect(x + w * 0.06, y - h1 * 0.45, w * 0.88, h1 * 0.45))
    put(b, 'roof', rect(x, y - h1, w, H * 0.01))
    for (let row = 0; row < 2; row++) {
      const wy = y - h1 - (row + 1) * h * 0.3 + h * 0.06
      for (let q = 0; q < 3; q++) {
        latticeWin(b, x + w * (0.08 + q * 0.3), wy, w * 0.22, h * 0.16)
        if ((q + row) % 2 === 0) {
          put(b, 'arch', rect(x + w * (0.1 + q * 0.3), wy + h * 0.18, w * 0.16, h * 0.06))
          put(b, 'twig', `M${f(x + w * (0.12 + q * 0.3))} ${f(wy + h * 0.21)} h${f(w * 0.12)}`)
        }
      }
      put(b, 'roof', rect(x, wy - h * 0.04, w, H * 0.005))
    }
    put(b, 'roof', rect(x + w - H * 0.022, y - h * 0.9, H * 0.02, h * 0.5))
    let sq = ''
    for (let q = 0; q < 4; q++) sq += rect(x + w - H * 0.018, y - h * 0.87 + q * h * 0.11, H * 0.012, h * 0.07)
    put(b, 'glow', sq)
    put(b, 'roof', rect(x - H * 0.004, y - h - H * 0.01, w + H * 0.008, H * 0.012))
    put(b, 'arch', rect(x + w * 0.62, y - h - H * 0.045, w * 0.24, H * 0.03))
    put(b, 'ink', `M${f(x + w * 0.65)} ${f(y - h - H * 0.015)} v${f(-H * 0.004)} M${f(x + w * 0.83)} ${f(y - h - H * 0.015)} v${f(-H * 0.004)}`)
  } else if (kind === 2) {
    put(b, 'glow', rect(x + w * 0.1, y - h * 0.82, w * 0.8, h * 0.82))
    put(b, 'accent', rect(x + w * 0.36, y - h * 0.82, w * 0.13, h * 0.38) + rect(x + w * 0.51, y - h * 0.82, w * 0.13, h * 0.38))
    put(b, 'wall', rect(x + w * 0.14, y - h * 0.7, w * 0.16, h * 0.3) + rect(x + w * 0.7, y - h * 0.7, w * 0.16, h * 0.3))
    let menu = ''
    for (let q = 1; q < 4; q++) menu += `M${f(x + w * 0.16)} ${f(y - h * 0.7 + q * h * 0.075)} h${f(w * 0.12)} M${f(x + w * 0.72)} ${f(y - h * 0.7 + q * h * 0.075)} h${f(w * 0.12)}`
    put(b, 'twig', menu)
    put(b, 'arch', rect(x + w * 0.1, y - h * 0.22, w * 0.8, h * 0.22))
    const sb = steamers(x + w * 0.16, y - h * 0.22, H * 0.04, 3)
    put(b, 'wall', sb.baskets)
    put(b, 'twig', sb.bands)
    put(b, 'roof', roof(x + w / 2, y - h + 1, w * 1.3, H * 0.06) + rect(x - w * 0.1, y - h, w * 1.2, H * 0.008))
    let raf = ''
    for (let q = 0; q <= 10; q++) raf += `M${f(x - w * 0.1 + (q * w * 1.2) / 10)} ${f(y - h + H * 0.008)} v${f(H * 0.006)}`
    put(b, 'twig', raf)
    eaveLantern(b, x + w * 0.05, y - h + H * 0.012, H * 0.011)
    eaveLantern(b, x + w * 0.95, y - h + H * 0.012, H * 0.011)
    put(b, 'twig', steam(x + w * 0.22, y - h * 0.4, H * 0.05))
  } else if (kind === 3) {
    const h1 = h * 0.45
    put(b, 'wall', rect(x + w * 0.06, y - h1 * 0.85, w * 0.6, h1 * 0.6))
    let shelf = ''
    for (let q = 1; q < 3; q++) shelf += rect(x + w * 0.06, y - h1 * 0.85 + (q * h1 * 0.6) / 3, w * 0.6, H * 0.003)
    put(b, 'arch', shelf)
    put(b, 'roof', rect(x + w * 0.74, y - h1 * 0.85, w * 0.18, h1 * 0.85))
    put(b, 'roof', `M${f(x - w * 0.02)} ${f(y - h1)} H${f(x + w * 1.02)} L${f(x + w * 0.98)} ${f(y - h1 + H * 0.02)} H${f(x + w * 0.02)} Z`)
    // Kisten mit Obst vor dem Laden
    for (let q = 0; q < 3; q++) {
      const kx = x + w * (0.04 + q * 0.2)
      put(b, 'arch', rect(kx, y - H * 0.022, w * 0.17, H * 0.022))
      put(b, 'accent', circle(kx + w * 0.04, y - H * 0.025, H * 0.007) + circle(kx + w * 0.09, y - H * 0.027, H * 0.007) + circle(kx + w * 0.135, y - H * 0.025, H * 0.007))
    }
    for (let q = 0; q < 3; q++) {
      const wx = x + w * (0.1 + q * 0.29)
      const ww = w * 0.2
      const wy = y - h * 0.62
      put(b, 'wall', `M${f(wx)} ${f(wy + h * 0.2)} V${f(wy)} A${f(ww / 2)} ${f(ww / 2)} 0 0 1 ${f(wx + ww)} ${f(wy)} V${f(wy + h * 0.2)} Z`)
      put(b, 'twig', `M${f(wx + ww / 2)} ${f(wy - ww / 2)} V${f(wy + h * 0.2)} M${f(wx)} ${f(wy + h * 0.06)} h${f(ww)}`)
    }
    put(b, 'roof', rect(x - H * 0.004, y - h - H * 0.006, w + H * 0.008, H * 0.01) + rect(x + w * 0.2, y - h - H * 0.04, w * 0.6, H * 0.036) + rect(x + w * 0.35, y - h - H * 0.055, w * 0.3, H * 0.02))
    put(b, 'accent', rect(x + w * 0.24, y - h - H * 0.034, w * 0.52, H * 0.022))
  } else {
    // Hofmauer mit Abdeckziegeln und Zierfenster, in der Mitte das Torhaus
    put(b, 'roof', rect(x - H * 0.004, y - h * 0.62 - H * 0.01, w + H * 0.008, H * 0.012))
    latticeWin(b, x + w * 0.08, y - h * 0.48, w * 0.14, w * 0.14)
    latticeWin(b, x + w * 0.78, y - h * 0.48, w * 0.14, w * 0.14)
    const gx = x + w * 0.32
    const gw = w * 0.36
    put(b, 'arch-far', rect(gx, y - h, gw, h))
    put(b, 'roof', roof(gx + gw / 2, y - h + 1, gw * 1.5, H * 0.05))
    put(b, 'accent', rect(gx + gw * 0.18, y - h * 0.72, gw * 0.64, h * 0.72))
    put(b, 'twig', `M${f(gx + gw / 2)} ${f(y - h * 0.72)} V${f(y)}`)
    put(b, 'ink', circle(gx + gw * 0.4, y - h * 0.36, H * 0.004) + circle(gx + gw * 0.6, y - h * 0.36, H * 0.004))
    put(b, 'roof', rect(gx + gw * 0.12, y - h * 0.84, gw * 0.76, h * 0.1))
    put(b, 'arch', rect(gx - gw * 0.1, y - H * 0.01, gw * 1.2, H * 0.01))
    eaveLantern(b, gx - gw * 0.05, y - h + H * 0.004, H * 0.012)
    eaveLantern(b, gx + gw * 1.05, y - h + H * 0.004, H * 0.012)
  }
}

/**
 * HSK 5, Rolle 20, Kontrolle im Baozi-Laden: Augustnachmittag vor dem Gewitter. In der Mitte Haorans Laden, vor der Tür
 * der Herd mit dem hohen Turm aus Dampfkörben, Haoran in weißer Schürze und die Prüferin mit Mappe; links im Hof
 * Bambusgestelle voller Körbe, die in der Sonne trocknen, rechts Stapel und Waschbottiche unter einer Weide. Die Gasse
 * zu beiden Seiten: alte Ladenhäuser verschiedener Bauart, Weiden, Platanen und Schnurbäume in den Lücken; hinten
 * blasse Dächer und die Gewittertürme
 */
function dampfkoerbe(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.12 + r() * 60, 0.06)
  // Gewittertürme rechts, unten flach
  let clouds = ''
  const cx0 = W * (0.55 + r() * 0.1)
  for (let x = cx0; x < W - 80; x += H * (1.1 + r() * 0.7)) clouds += cumulus(x, H * (0.34 + r() * 0.03), H * (0.7 + r() * 0.4), H * (0.26 + r() * 0.06), r)
  add(out, 'far2', clouds)
  const y0 = H * 0.48
  // blasse Dächer der Nachbarschaft dahinter: flache Ziegeldächer, ein paar ältere Wohnhäuser, Schornstein
  let farD = ''
  for (let x = -10 + r() * 20; x < W; ) {
    const w = H * (0.12 + r() * 0.12)
    const kind = Math.floor(r() * 3)
    if (kind === 0) farD += roof(x + w / 2, y0 - H * 0.08, w * 1.1, H * 0.04) + rect(x, y0 - H * 0.08, w, H * 0.06)
    else if (kind === 1) farD += rect(x, y0 - H * (0.14 + r() * 0.04), w, H * 0.16)
    else farD += rect(x, y0 - H * 0.1, w, H * 0.1) + roof(x + w * 0.3, y0 - H * 0.1, w * 0.5, H * 0.03)
    x += w + H * (0.01 + r() * 0.05)
  }
  add(out, 'far', farD)
  const mx = between(c, W * 0.5)
  const b: Bag = {}
  const fr: Bag = {}
  // Hof links: zwei große Gestelle voller Körbe, dazwischen ein Schnurbaum, der Schatten gibt
  const shop = baoziShop(b, mx + H * 0.02, y0, H)
  dryingFrame(fr, shop.left - H * 0.3, y0, H * 0.26, H * 0.2, 0)
  dryingFrame(fr, shop.left - H * 0.64, y0, H * 0.22, H * 0.17, 2)
  gapTrees(b, shop.left - H * 0.36, y0 + H * 0.002, 1, H, r, () => 'sophora')
  // vor der Tür der Herd mit dem Korbturm, daneben ein zweiter, niedrigerer
  steamerTower(fr, shop.door - H * 0.1, y0, H * 0.075, 9, H)
  steamerTower(fr, shop.door + H * 0.02, y0, H * 0.06, 5, H)
  // rechts: liegende Stapel, Bottiche, die Weide
  for (let k = 0; k < 3; k++) {
    const st = steamers(shop.right + H * (0.03 + k * 0.075), y0, H * 0.065, [4, 6, 3][k])
    put(fr, 'wall', st.baskets)
    put(fr, 'twig', st.bands)
  }
  for (const dx of [0.3, 0.42]) {
    const tb = tub(shop.right + H * dx, y0, H * 0.09)
    put(fr, 'arch', tb.body)
    put(fr, 'water', tb.water)
  }
  const wl = summerWillow(shop.right + H * 0.52, y0 + H * 0.004, H * 0.3, r)
  put(b, 'ink', wl.trunk)
  put(b, 'leaf', wl.crown)
  // Haoran in Schürze am Herd, die Prüferin mit Mappe davor
  const ha = figure(shop.door - H * 0.18, y0, H * 0.085, 1, 'steh')
  put(fr, 'ink', ha.body)
  put(fr, 'inkfill', ha.head)
  put(fr, 'snow', rect(shop.door - H * 0.188, y0 - H * 0.058, H * 0.018, H * 0.03))
  const pr = figure(shop.door + H * 0.1, y0, H * 0.088, -1, 'schau')
  put(fr, 'ink', pr.body)
  put(fr, 'inkfill', pr.head)
  put(fr, 'wall', rect(pr.hand.x - H * 0.014, pr.hand.y - H * 0.008, H * 0.024, H * 0.03))
  // die Gasse links und rechts: Ladenhäuser in Gruppen aus fünf Bauarten, nie zwei gleiche nebeneinander, Bäume in den Lücken
  const lane: Bag = {}
  const kinds = [0, 2, 1, 4, 3, 0, 1, 2, 3, 4, 1, 3]
  const hs = [0.19, 0.25, 0.12, 0.18, 0.12]
  const ws = [0.15, 0.13, 0.15, 0.14, 0.22]
  const trees: ('platane' | 'weide' | 'sophora' | 'pappel')[] = ['platane', 'weide', 'sophora', 'platane', 'pappel', 'weide']
  let ki = Math.floor(r() * kinds.length)
  let g = 0
  const keepL = shop.left - H * 0.9
  const keepR = shop.right + H * 0.75
  for (let x = -H * 0.04 + r() * 30; x < W + 20; g++) {
    if (x > keepL - H * 0.1 && x < keepR) {
      x = keepR + 1
      continue
    }
    const n = 2 + (g % 2)
    for (let k = 0; k < n && x < W + 20; k++) {
      const kind = kinds[ki++ % kinds.length]
      const w = H * (ws[kind] + r() * 0.03)
      if (x + w > keepL - H * 0.1 && x < keepR) break
      laneShop(lane, x, y0, w, H * (hs[kind] + r() * 0.03), kind, H)
      x += w + H * (kind === 2 || kind === 4 ? 0.02 : 0.006)
    }
    gapTrees(b, x + H * 0.05, y0, 1 + (g % 2), H, r, (k) => trees[(g + k) % trees.length])
    x += H * (0.2 + r() * 0.1)
  }
  flush(c, lane, ['arch-far', 'roof', 'glow', 'wall', 'arch', 'inkfill', 'twig', 'accent', 'snow', 'ink'])
  flush(c, b, ['arch-far', 'roof', 'wall', 'arch', 'inkfill', 'twig', 'accent', 'glow', 'snow', 'ink', 'leaf'])
  flush(c, fr, ['ink', 'arch', 'inkfill', 'glow', 'wall', 'water', 'twig', 'snow'])
  lowLand(c)
  const Y = H * 0.975
  lowSpots(c, 140 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4, 5], [3, 1, 5])
    if (k === 0) {
      // zwei Kunden mit Tüten voll Baozi auf dem Heimweg, der Wind zerrt
      const p1 = person(c, x - H * 0.05, H * 0.12, 1, 'geh')
      add(out, 'snow', rect(p1.x - H * 0.012, p1.y, H * 0.03, H * 0.035))
      const p2 = person(c, x + H * 0.06, H * 0.1, 1, 'geh')
      add(out, 'snow', rect(p2.x - H * 0.01, p2.y, H * 0.026, H * 0.03))
    } else if (k === 1) {
      // ein Koch schrubbt Körbe im Bottich
      const tb2 = tub(x, Y, H * 0.1)
      add(out, 'arch', tb2.body)
      add(out, 'water', tb2.water)
      add(out, 'ink', stool(x + H * 0.11, Y, H * 0.08))
      person(c, x + H * 0.11, H * 0.11, -1, 'sitz', Y - H * 0.03)
      const st = steamers(x - H * 0.2, Y, H * 0.06, 3)
      add(out, 'wall', st.baskets)
      add(out, 'twig', st.bands)
    } else if (k === 2) {
      // jemand trägt einen hohen Stapel Körbe
      const fg = figure(x, Y, H * 0.13, 1, 'trag')
      add(out, 'ink', fg.body)
      add(out, 'inkfill', fg.head)
      const st = steamers(fg.hand.x - H * 0.025, fg.hand.y + H * 0.01, H * 0.05, 5)
      add(out, 'wall', st.baskets)
      add(out, 'twig', st.bands)
    } else if (k === 3) {
      // Lieferfahrer auf dem Rad, das Gewitter im Rücken
      cyclist(c, x, H * 0.13, -1)
      add(out, 'glow', rect(x - H * 0.06, Y - H * 0.12, H * 0.04, H * 0.03))
    } else if (k === 4) {
      // ein Alter mit Schirm gegen den Wind, die ersten Tropfen
      const hand = person(c, x, H * 0.12, 1, 'geh')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x - H * 0.01)} ${f(Y - H * 0.19)}`)
      add(out, 'roof', `M${f(hand.x - H * 0.07)} ${f(Y - H * 0.17)} Q${f(hand.x - H * 0.01)} ${f(Y - H * 0.24)} ${f(hand.x + H * 0.06)} ${f(Y - H * 0.18)} Z`)
      let rain = ''
      for (let q = 0; q < 8; q++) rain += `M${f(x - H * 0.15 + q * H * 0.04)} ${f(Y - H * (0.24 + (q % 3) * 0.03))} l${f(-H * 0.008)} ${f(H * 0.03)}`
      add(out, 'rain', rain)
    } else {
      // Mehlsäcke auf dem Dreirad
      add(out, 'ink', bicycle(x - H * 0.06, Y, H * 0.05))
      add(out, 'inkfill', rect(x + H * 0.04, Y - H * 0.06, H * 0.12, H * 0.012))
      add(out, 'wall', rect(x + H * 0.045, Y - H * 0.09, H * 0.05, H * 0.03) + rect(x + H * 0.1, Y - H * 0.09, H * 0.05, H * 0.03) + rect(x + H * 0.07, Y - H * 0.115, H * 0.05, H * 0.026))
      add(out, 'ink', `M${f(x + H * 0.06)} ${f(Y)} a${f(H * 0.025)} ${f(H * 0.025)} 0 1 0 ${f(H * 0.05)} 0 M${f(x + H * 0.12)} ${f(Y)} a${f(H * 0.025)} ${f(H * 0.025)} 0 1 0 ${f(H * 0.05)} 0`)
    }
  })
  edgeTrees(c, (x, h) => {
    const w = summerWillow(x, H * 0.975, h * 0.75, r)
    add(out, 'ink', w.trunk)
    add(out, 'leaf', w.crown)
  })
}

/* ---------------------------------------------------------- Rolle 21: Liulichang ---------------------------------------------------------- */

/**
 * Laden der Liulichang: Holzfront mit Gittertüren, bemalter Balken (grün mit roten und goldenen Punkten), schwarzes
 * Schild mit goldener Schrift, Ziegeldach. `kind` 0 zwei Stockwerke mit Balkon, 1 hohe Halle mit Vorhalle, 2 zwei Stockwerke
 * mit doppeltem Dach
 */
function oldShop(b: Bag, x: number, y: number, w: number, h: number, kind: number) {
  if (kind >= 3) return oldShopMore(b, x, y, w, h, kind)
  const lower = kind === 1 ? h : h * 0.52
  put(b, 'arch-far', rect(x, y - h, w, h))
  // Gittertüren unten
  const n = Math.max(3, Math.round(w / (h * 0.16)))
  let lat = ''
  for (let k = 0; k < n; k++) {
    const dx = x + w * 0.05 + (k * w * 0.9) / n
    const dw = (w * 0.9) / n
    lat += rect(dx + 1, y - lower * 0.82, dw - 2, lower * 0.82)
    lat += `M${f(dx + dw / 2)} ${f(y - lower * 0.82)} V${f(y - lower * 0.3)} M${f(dx + 1)} ${f(y - lower * 0.56)} H${f(dx + dw - 1)}`
  }
  put(b, 'roof', lat)
  if (kind === 1) {
    // Vorhalle mit roten Säulen
    let cols = ''
    for (let k = 0; k <= 4; k++) cols += rect(x + (k * w) / 4 - 1.2 + (k === 0 ? 1.2 : k === 4 ? -1.2 : 0), y - h * 0.9, 2.4, h * 0.9)
    put(b, 'accent', cols)
  }
  // bemalter Balken mit Punkten
  const by = kind === 1 ? y - h * 0.92 : y - lower - h * 0.06
  put(b, 'leaf', rect(x - 1, by, w + 2, h * 0.06))
  let dots = ''
  let gold = ''
  for (let dx = x + w * 0.04, k = 0; dx < x + w; dx += h * 0.08, k++) {
    if (k % 2) gold += circle(dx, by + h * 0.03, h * 0.015)
    else dots += circle(dx, by + h * 0.03, h * 0.015)
  }
  put(b, 'accent', dots)
  put(b, 'glow', gold)
  if (kind !== 1) {
    // Obergeschoss: Balkon mit Geländer und Gitterfenster
    let up = ''
    const m = Math.max(2, Math.round(w / (h * 0.2)))
    for (let k = 0; k < m; k++) up += rect(x + w * 0.08 + (k * w * 0.84) / m + 1.5, y - h * 0.92, (w * 0.84) / m - 3, h * 0.26)
    put(b, 'wall', up)
    put(b, 'roof', rect(x - w * 0.03, y - lower - h * 0.1, w * 1.06, h * 0.02))
    let rail = ''
    for (let dx = x; dx <= x + w; dx += h * 0.05) rail += `M${f(dx)} ${f(y - lower - h * 0.1)} v${f(-h * 0.06)}`
    put(b, 'ink', rail + `M${f(x - w * 0.03)} ${f(y - lower - h * 0.16)} H${f(x + w * 1.03)}`)
  }
  // Schild: schwarz mit goldenen Zeichen, bei kind 1 groß über der Vorhalle
  const sw = w * (kind === 1 ? 0.46 : 0.36)
  const sy = kind === 1 ? y - h * 0.74 : y - lower * 0.98
  put(b, 'inkfill', rect(x + (w - sw) / 2, sy, sw, h * 0.1))
  let ch = ''
  for (let k = 0; k < 3; k++) ch += rect(x + (w - sw) / 2 + sw * (0.18 + k * 0.26), sy + h * 0.025, sw * 0.12, h * 0.05)
  put(b, 'glow', ch)
  // Dach
  put(b, 'roof', roof(x + w / 2, y - h + 1, w * 1.18, h * (kind === 1 ? 0.42 : 0.3)))
  if (kind === 2) {
    put(b, 'arch-far', rect(x + w * 0.2, y - h * 1.3, w * 0.6, h * 0.28))
    put(b, 'roof', roof(x + w / 2, y - h * 1.3 + 1, w * 0.82, h * 0.26))
    put(b, 'wall', rect(x + w * 0.3, y - h * 1.22, w * 0.4, h * 0.12))
  }
}

/** schwarzes Schild mit goldenen Zeichen */
function shopSign(b: Bag, cx: number, y: number, w: number, h: number, n = 3) {
  put(b, 'inkfill', rect(cx - w / 2, y, w, h))
  let ch = ''
  for (let k = 0; k < n; k++) ch += rect(cx - w / 2 + w * ((k + 0.5) / n) - w * 0.06, y + h * 0.25, w * 0.12, h * 0.5)
  put(b, 'glow', ch)
}
/** bemalter Balken: grünes Band mit roten und goldenen Punkten */
function paintedBeam(b: Bag, x: number, y: number, w: number, h: number) {
  put(b, 'leaf', rect(x, y, w, h))
  let dots = ''
  let gold = ''
  for (let dx = x + h, k = 0; dx < x + w - h * 0.5; dx += h * 1.4, k++) {
    if (k % 2) gold += circle(dx, y + h / 2, h * 0.26)
    else dots += circle(dx, y + h / 2, h * 0.26)
  }
  put(b, 'accent', dots)
  put(b, 'glow', gold)
}

/**
 * Weitere Läden der Liulichang: 3 Steinfront aus der Republikzeit mit Torbogen, Mondfenstern und Brüstung, 4 offene
 * Veranda mit roten Säulen, an der Rückwand hängen Rollbilder, 5 zweistöckiger Eckpavillon mit spitzem Zeltdach
 */
function oldShopMore(b: Bag, x: number, y: number, w: number, h: number, kind: number) {
  put(b, 'arch-far', rect(x, y - h, w, h))
  if (kind === 3) {
    const aw = w * 0.34
    const ax = x + (w - aw) / 2
    const ah = h * 0.62
    put(b, 'roof', `M${f(ax)} ${f(y)} V${f(y - ah + aw / 2)} A${f(aw / 2)} ${f(aw / 2)} 0 0 1 ${f(ax + aw)} ${f(y - ah + aw / 2)} V${f(y)} Z`)
    put(b, 'glow', rect(ax + aw * 0.12, y - ah * 0.62, aw * 0.34, ah * 0.62) + rect(ax + aw * 0.54, y - ah * 0.62, aw * 0.34, ah * 0.62))
    put(b, 'arch', rect(ax - w * 0.04, y - h, w * 0.04, h) + rect(ax + aw, y - h, w * 0.04, h) + rect(x, y - h * 0.08, w, h * 0.08))
    for (const mx of [x + w * 0.16, x + w * 0.84]) {
      put(b, 'wall', circle(mx, y - h * 0.5, w * 0.09))
      put(b, 'arch', rect(mx - 0.6, y - h * 0.5 - w * 0.09, 1.2, w * 0.18) + rect(mx - w * 0.09, y - h * 0.5 - 0.6, w * 0.18, 1.2))
    }
    // Gesims mit Zahnschnitt, Brüstung, Schild über dem Bogen
    put(b, 'arch', rect(x - w * 0.03, y - h - h * 0.05, w * 1.06, h * 0.05))
    let dent = ''
    for (let dx = x; dx < x + w; dx += w / 14) dent += rect(dx, y - h, w / 28, h * 0.035)
    put(b, 'roof', dent + rect(x + w * 0.04, y - h - h * 0.17, w * 0.92, h * 0.12))
    put(b, 'arch', rect(x + w * 0.3, y - h - h * 0.26, w * 0.4, h * 0.1))
    shopSign(b, x + w / 2, y - h * 0.86, w * 0.56, h * 0.12, 4)
  } else if (kind === 4) {
    put(b, 'wall', rect(x + w * 0.04, y - h * 0.82, w * 0.92, h * 0.6))
    // Rollbilder an der Rückwand: Stäbe, Bildfläche, ein paar Pinselstriche
    let bars = ''
    let ink = ''
    const n = Math.max(3, Math.round(w / (h * 0.28)))
    for (let k = 0; k < n; k++) {
      const sx = x + w * 0.08 + (k * w * 0.84) / n
      const sw = (w * 0.84) / n - h * 0.06
      bars += rect(sx - 1, y - h * 0.78, sw + 2, h * 0.025) + rect(sx - 1, y - h * 0.32, sw + 2, h * 0.025)
      ink += k % 2 ? `M${f(sx + sw * 0.2)} ${f(y - h * 0.4)} q${f(sw * 0.3)} ${f(-h * 0.2)} ${f(sw * 0.6)} ${f(-h * 0.1)} l0 ${f(h * 0.1)} Z` : rect(sx + sw * 0.42, y - h * 0.7, sw * 0.16, h * 0.32)
    }
    put(b, 'roof', bars)
    put(b, 'inkfill', ink)
    put(b, 'roof', rect(x, y - h * 0.2, w, h * 0.06))
    let cols = ''
    for (let k = 0; k <= 4; k++) cols += rect(x + (k * w) / 4 - 1.3 + (k === 0 ? 1.3 : k === 4 ? -1.3 : 0), y - h * 0.9, 2.6, h * 0.9)
    put(b, 'accent', cols)
    paintedBeam(b, x - 1, y - h * 0.97, w + 2, h * 0.07)
    put(b, 'roof', roof(x + w / 2, y - h + 1, w * 1.22, h * 0.36))
    shopSign(b, x + w / 2, y - h * 1.22, w * 0.4, h * 0.11)
    put(b, 'ink', `M${f(x + w * 0.3)} ${f(y - h * 1.11)} V${f(y - h * 0.98)} M${f(x + w * 0.7)} ${f(y - h * 1.11)} V${f(y - h * 0.98)}`)
  } else {
    // unten Gittertüren, eine Traufe mit Balken, oben ein schmaleres Geschoss mit Fenstern, darauf das Zeltdach
    let lat = ''
    for (let k = 0; k < 3; k++) {
      const dx = x + w * 0.08 + (k * w * 0.84) / 3
      const dw = (w * 0.84) / 3
      lat += rect(dx + 1, y - h * 0.4, dw - 2, h * 0.4) + `M${f(dx + dw / 2)} ${f(y - h * 0.4)} V${f(y - h * 0.15)}`
    }
    put(b, 'roof', lat)
    paintedBeam(b, x - 1, y - h * 0.5, w + 2, h * 0.05)
    shopSign(b, x + w / 2, y - h * 0.47, w * 0.5, h * 0.07)
    put(b, 'roof', roof(x + w / 2, y - h * 0.5 + 1, w * 1.3, h * 0.14))
    put(b, 'arch-far', rect(x + w * 0.14, y - h * 1.02, w * 0.72, h * 0.42))
    put(b, 'wall', rect(x + w * 0.2, y - h * 0.94, w * 0.6, h * 0.26))
    put(b, 'arch', rect(x + w * 0.2, y - h * 0.81, w * 0.6, 1.2) + rect(x + w * 0.4 - 0.6, y - h * 0.94, 1.2, h * 0.26) + rect(x + w * 0.6 - 0.6, y - h * 0.94, 1.2, h * 0.26))
    put(b, 'roof', rect(x + w * 0.1, y - h * 0.64, w * 0.8, h * 0.03))
    let rail = ''
    for (let dx = x + w * 0.12; dx <= x + w * 0.88; dx += h * 0.04) rail += `M${f(dx)} ${f(y - h * 0.64)} v${f(-h * 0.06)}`
    put(b, 'ink', rail)
    const top = y - h * 1.02
    put(b, 'roof', `M${f(x - w * 0.12)} ${f(top + h * 0.04)} Q${f(x + w * 0.2)} ${f(top)} ${f(x + w / 2)} ${f(top - h * 0.3)} Q${f(x + w * 0.8)} ${f(top)} ${f(x + w * 1.12)} ${f(top + h * 0.04)} Q${f(x + w / 2)} ${f(top + h * 0.01)} ${f(x - w * 0.12)} ${f(top + h * 0.04)} Z`)
    put(b, 'glow', circle(x + w / 2, top - h * 0.33, h * 0.03))
  }
}

/**
 * HSK 5, Rolle 21, Praktikum im Verlag: September in der Liulichang. Alte Läden für Bücher, Papier, Pinsel und Bilder
 * mit bemalten Balken und schwarzen Schildern, in der Mitte der Steg über die Straße; Schnurbäume und Wildgänse.
 * Unten schreibt ein Alter mit dem Wasserpinsel aufs Pflaster, Rollbilder hängen am Gestell, Pinsel zum Verkauf
 */
function liulichang(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.7 + r() * 100, 0.08)
  for (let x = 300 + r() * 300; x < W - 200; x += 700 + r() * 500) add(out, 'bird', geese(x, H * (0.12 + r() * 0.08), 5))
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.28, vary: 0.04, wide: [1.5, 2.4], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // blasse Dächer der Altstadt dahinter
  let farR = ''
  for (let x = -10 + r() * 20; x < W + 20; x += H * (0.14 + r() * 0.1)) {
    const w = H * (0.12 + r() * 0.08)
    farR += rect(x, y0 - H * 0.1, w * 0.8, H * 0.1) + roof(x + w * 0.4, y0 - H * 0.1 + 1, w, H * 0.035)
  }
  add(out, 'far', farR)
  const bx = between(c, W * 0.5)
  const b: Bag = {}
  const kinds = [0, 3, 2, 4, 1, 5, 0, 4, 2, 3, 5, 1]
  let ki = Math.floor(r() * kinds.length)
  let g = 0
  for (let x = -H * 0.05 + r() * 20; x < W + 20; g++) {
    if (x > bx - H * 0.95 && x < bx + H * 0.82) {
      x = bx + H * 0.82 + 1
      continue
    }
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const kind = kinds[ki++ % kinds.length]
      const w = H * ([0.13, 0.15, 0.13, 0.15, 0.2, 0.1][kind] + r() * 0.04)
      const h = H * ([0.15, 0.12, 0.15, 0.16, 0.11, 0.2][kind] + r() * 0.03)
      oldShop(b, x, y0, w, h, kind)
      // vor manchen Läden ein Ständer mit senkrechten Fahnen (幌子)
      if ((g + k) % 3 === 1) {
        put(b, 'ink', `M${f(x + w * 0.9)} ${f(y0)} V${f(y0 - h * 0.85)} h${f(-w * 0.22)}`)
        put(b, k % 2 ? 'accent' : 'glow', rect(x + w * 0.7, y0 - h * 0.85, w * 0.09, h * 0.34))
      }
      x += w + H * 0.008
    }
    gapTrees(b, x + H * 0.05, y0, 1 + (g % 2), H, r, (k) => (['sophora', 'weide', 'sophora', 'kiefer'] as const)[(g + k) % 4])
    x += H * (0.22 + r() * 0.1)
  }
  // der Steg: Treppen auf beiden Seiten, Deck mit Geländer, darunter die Straße mit Autos
  const sw = H * 0.6
  const dy = y0 - H * 0.17
  // zwei große Läden rahmen den Steg ein: links das Haus mit doppeltem Dach, rechts das mit Balkon
  oldShop(b, bx - sw / 2 - H * 0.48, y0, H * 0.24, H * 0.25, 2)
  oldShop(b, bx + sw / 2 + H * 0.24, y0, H * 0.23, H * 0.24, 0)
  const sx0 = bx - sw / 2
  const sx1 = bx + sw / 2
  const deck = rect(sx0, dy, sw, H * 0.016)
  const stairs =
    `M${f(sx0 - H * 0.22)} ${f(y0)} L${f(sx0)} ${f(dy)} H${f(sx0 + H * 0.014)} L${f(sx0 - H * 0.2)} ${f(y0)} Z` +
    `M${f(sx1 + H * 0.22)} ${f(y0)} L${f(sx1)} ${f(dy)} H${f(sx1 - H * 0.014)} L${f(sx1 + H * 0.2)} ${f(y0)} Z`
  const piers = rect(sx0 + H * 0.02, dy, H * 0.014, y0 - dy) + rect(sx1 - H * 0.034, dy, H * 0.014, y0 - dy)
  let rail = `M${f(sx0 - H * 0.22)} ${f(y0 - H * 0.03)} L${f(sx0)} ${f(dy - H * 0.03)} H${f(sx1)} L${f(sx1 + H * 0.22)} ${f(y0 - H * 0.03)}`
  rail += `M${f(sx0)} ${f(dy - H * 0.012)} H${f(sx1)}`
  for (let x = sx0; x <= sx1; x += H * 0.024) rail += `M${f(x)} ${f(dy)} v${f(-H * 0.03)}`
  put(b, 'arch', deck + stairs + piers)
  put(b, 'ink', rail)
  // die Steinpfosten des Geländers mit Knäufen
  let knobs = ''
  for (let x = sx0; x <= sx1 + 1; x += sw / 6) knobs += rect(x - H * 0.005, dy - H * 0.036, H * 0.01, H * 0.036) + circle(x, dy - H * 0.04, H * 0.007)
  put(b, 'roof', knobs)
  // Band mit dem Straßennamen und Laternen unter dem Deck
  put(b, 'accent', rect(bx - H * 0.13, dy + H * 0.003, H * 0.26, H * 0.016))
  let nm = ''
  for (let q = 0; q < 3; q++) nm += rect(bx - H * 0.09 + q * H * 0.07, dy + H * 0.006, H * 0.03, H * 0.01)
  put(b, 'glow', nm)
  for (let q = 0; q < 6; q++) {
    if (q === 2 || q === 3) continue
    const l = hangLantern(sx0 + sw * (0.1 + q * 0.16), dy + H * 0.03, H * 0.026)
    put(b, 'accent', l.red)
    put(b, 'glow', l.gold)
  }
  // Leute auf dem Steg, Autos darunter
  let walkers = ''
  let wh = ''
  for (let k = 0; k < 4; k++) {
    const fg = figure(sx0 + sw * (0.15 + k * 0.22 + r() * 0.06), dy, H * 0.065, k % 2 ? 1 : -1, 'geh')
    walkers += fg.body
    wh += fg.head
  }
  put(b, 'ink', walkers)
  put(b, 'inkfill', wh)
  let cars = ''
  for (let k = 0; k < 3; k++) {
    const cx = sx0 + sw * (0.15 + k * 0.3)
    cars += `M${f(cx)} ${f(y0)} v${f(-H * 0.018)} l${f(H * 0.015)} ${f(-H * 0.014)} h${f(H * 0.04)} l${f(H * 0.012)} ${f(H * 0.014)} h${f(H * 0.008)} v${f(H * 0.018)} Z`
  }
  put(b, 'arch-far', cars)
  flush(c, b, ['arch-far', 'ink', 'leaf', 'wall', 'roof', 'arch', 'inkfill', 'accent', 'glow'])
  lowLand(c)
  const Y = H * 0.975
  lowSpots(c, 150 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [0, 3, 1])
    if (k === 0) {
      // Wasserpinsel: ein Alter schreibt mit dem langen Pinsel, die nassen Zeichen glänzen auf dem Pflaster, ein Eimer
      const fg = figure(x + H * 0.08, Y, H * 0.13, -1, 'schieb')
      add(out, 'ink', fg.body + `M${f(fg.hand.x)} ${f(fg.hand.y)} L${f(x - H * 0.01)} ${f(Y - H * 0.006)}`)
      add(out, 'inkfill', fg.head + circle(x - H * 0.012, Y - H * 0.006, H * 0.006))
      // das Zeichen 永 als nasse Striche, flach auf dem Boden
      const s = H * 0.035
      const cx = x - H * 0.09
      const cy = Y - H * 0.006
      add(
        out,
        'inkfill',
        `M${f(cx - s * 0.1)} ${f(cy - s * 0.32)} l${f(s * 0.16)} ${f(s * 0.03)} l${f(-s * 0.1)} ${f(s * 0.02)} Z` +
          `M${f(cx - s * 0.6)} ${f(cy - s * 0.16)} h${f(s * 0.62)} l${f(s * 0.02)} ${f(s * 0.05)} h${f(-s * 0.6)} Z` +
          `M${f(cx + s * 0.02)} ${f(cy - s * 0.2)} l${f(s * 0.05)} 0 l${f(s * 0.02)} ${f(s * 0.36)} l${f(-s * 0.1)} ${f(-s * 0.04)} Z` +
          `M${f(cx - s * 0.05)} ${f(cy - s * 0.06)} l${f(-s * 0.45)} ${f(s * 0.22)} l${f(s * 0.02)} ${f(-s * 0.05)} Z` +
          `M${f(cx + s * 0.1)} ${f(cy - s * 0.12)} l${f(s * 0.3)} ${f(-s * 0.06)} l${f(-s * 0.18)} ${f(s * 0.08)} l${f(s * 0.34)} ${f(s * 0.16)} l${f(-s * 0.06)} ${f(s * 0.03)} Z`,
      )
      const tb = tub(x + H * 0.16, Y, H * 0.04)
      add(out, 'arch', tb.body)
      person(c, x - H * 0.2, H * 0.11, 1, 'schau')
    } else if (k === 1) {
      // Rollbilder am Gestell, eine Kundin schaut
      add(out, 'ink', `M${f(x - H * 0.1)} ${f(Y)} V${f(Y - H * 0.16)} H${f(x + H * 0.1)} V${f(Y)}`)
      let sc = ''
      let lines = ''
      for (let q = 0; q < 3; q++) {
        const sx = x - H * 0.08 + q * H * 0.058
        sc += rect(sx, Y - H * 0.155, H * 0.04, H * 0.11)
        lines += `M${f(sx + H * 0.02)} ${f(Y - H * 0.13)} v${f(H * (0.04 + q * 0.012))} M${f(sx + H * 0.008)} ${f(Y - H * 0.1)} q${f(H * 0.012)} ${f(-H * 0.015)} ${f(H * 0.025)} 0`
      }
      add(out, 'wall', sc)
      add(out, 'ink', lines)
      add(out, 'accent', rect(x + H * 0.035, Y - H * 0.06, H * 0.008, H * 0.008))
      person(c, x + H * 0.16, H * 0.12, -1, 'schau')
    } else if (k === 2) {
      // Pinsel hängen am kleinen Gestell, der Händler sitzt daneben
      add(out, 'ink', `M${f(x - H * 0.07)} ${f(Y)} V${f(Y - H * 0.12)} M${f(x + H * 0.07)} ${f(Y)} V${f(Y - H * 0.12)} M${f(x - H * 0.08)} ${f(Y - H * 0.12)} H${f(x + H * 0.08)}`)
      let br = ''
      let tips = ''
      for (let q = 0; q < 8; q++) {
        const px = x - H * 0.06 + q * H * 0.017
        const len = H * (0.04 + (q % 3) * 0.012)
        br += `M${f(px)} ${f(Y - H * 0.12)} v${f(len)}`
        tips += `M${f(px - H * 0.004)} ${f(Y - H * 0.12 + len)} l${f(H * 0.004)} ${f(H * 0.014)} l${f(H * 0.004)} ${f(-H * 0.014)} Z`
      }
      add(out, 'roof', br)
      add(out, 'inkfill', tips)
      add(out, 'ink', stool(x + H * 0.14, Y, H * 0.09))
      person(c, x + H * 0.14, H * 0.11, -1, 'sitz')
    } else if (k === 3) {
      // Lena trägt einen Stapel Bücher, eine Kollegin eine Mappe
      const fg = figure(x, Y, H * 0.12, 1, 'trag')
      add(out, 'ink', fg.body)
      add(out, 'inkfill', fg.head)
      add(out, 'wall', rect(fg.hand.x - H * 0.01, fg.hand.y - H * 0.04, H * 0.04, H * 0.012) + rect(fg.hand.x - H * 0.008, fg.hand.y - H * 0.028, H * 0.036, H * 0.012) + rect(fg.hand.x - H * 0.012, fg.hand.y - H * 0.016, H * 0.04, H * 0.012))
      const h2 = person(c, x + H * 0.09, H * 0.12, 1, 'geh')
      add(out, 'accent', rect(h2.x - H * 0.01, h2.y - H * 0.01, H * 0.03, H * 0.022))
    } else {
      // Dreirad mit Bündeln Papier
      add(out, 'ink', bicycle(x - H * 0.1, Y, H * 0.05))
      add(out, 'inkfill', rect(x, Y - H * 0.055, H * 0.11, H * 0.01))
      add(out, 'wall', rect(x + H * 0.005, Y - H * 0.085, H * 0.1, H * 0.03))
      add(out, 'accent', rect(x + H * 0.02, Y - H * 0.105, H * 0.07, H * 0.02))
      add(out, 'ink', `M${f(x + H * 0.02)} ${f(Y)} a${f(H * 0.02)} ${f(H * 0.02)} 0 1 0 ${f(H * 0.04)} 0 M${f(x + H * 0.07)} ${f(Y)} a${f(H * 0.02)} ${f(H * 0.02)} 0 1 0 ${f(H * 0.04)} 0`)
      const fg = figure(x - H * 0.06, Y - H * 0.03, H * 0.1, 1, 'schieb')
      add(out, 'ink', fg.body)
      add(out, 'inkfill', fg.head)
    }
  })
  edgeTrees(c, (x, h) => {
    const s = scholarTree(x, H * 0.975, h * 0.55, r)
    add(out, 'ink', s.trunk)
    add(out, 'leaf', s.crown)
  })
}

/* ------------------------------------------------------------- Rolle 22: Tauben ------------------------------------------------------------- */

/** Taube im Flug, klein, als Strich */
const dove = (x: number, y: number, s: number, a: number) => {
  // Flügelschlag: nie ganz flach, damit jede Taube als Vogel lesbar bleibt
  const c = Math.cos(a) >= 0 ? 0.45 + 0.55 * Math.cos(a) : -0.45 + 0.55 * Math.cos(a)
  return `M${f(x - s)} ${f(y - s * 0.3 * c)} Q${f(x - s * 0.4)} ${f(y - s * 0.6 * c)} ${f(x)} ${f(y)} Q${f(x + s * 0.4)} ${f(y - s * 0.6 * c)} ${f(x + s)} ${f(y - s * 0.3 * c)}`
}

/**
 * Hutong-Haus mit Satteldach aus Rinnenziegeln (筒瓦): Wand mit Ziegellagen, Dach mit Ziegelreihen, First mit
 * hochgezogenen Enden. `kind` 0 niedriges Haus mit Gitterfenstern, 1 kleines Haus mit zwei Stockwerken (小楼), 2 Haus mit
 * Vordach auf Säulen
 */
function tileRoofHouse(b: Bag, x: number, y: number, w: number, h: number, r: () => number, kind = 0) {
  const wh = kind === 1 ? h * 1.7 : h
  put(b, 'arch-far', rect(x, y - wh, w, wh))
  put(b, 'roof', rect(x, y - h * 0.16, w, h * 0.16))
  const rh = h * (0.36 + r() * 0.1)
  const top = y - wh
  put(b, 'roof', `M${f(x - h * 0.14)} ${f(top + h * 0.03)} Q${f(x + w * 0.02)} ${f(top - rh * 0.3)} ${f(x + w * 0.06)} ${f(top - rh)} H${f(x + w * 0.94)} Q${f(x + w * 0.98)} ${f(top - rh * 0.3)} ${f(x + w + h * 0.14)} ${f(top + h * 0.03)} Z`)
  let rows = ''
  for (let tx = x + w * 0.05; tx < x + w * 0.97; tx += h * 0.11) rows += `M${f(tx)} ${f(top - rh + 1)} L${f(tx + (tx - x - w / 2) * 0.06)} ${f(top - 1)}`
  put(b, 'twig', rows)
  const e = h * 0.07
  put(b, 'inkfill', rect(x + w * 0.03, top - rh - e, w * 0.94, e) + `M${f(x + w * 0.03)} ${f(top - rh - e)} l${f(-e * 0.7)} ${f(-e * 1.2)} l${f(e * 1.2)} ${f(e * 1.2)} Z` + `M${f(x + w * 0.97)} ${f(top - rh - e)} l${f(e * 0.7)} ${f(-e * 1.2)} l${f(-e * 1.2)} ${f(e * 1.2)} Z`)
  // Sparrenköpfe unter der Traufe
  let raf = ''
  for (let tx = x + w * 0.04; tx < x + w * 0.97; tx += h * 0.08) raf += `M${f(tx)} ${f(top + h * 0.03)} v${f(h * 0.05)}`
  put(b, 'twig', raf)
  const n = Math.max(1, Math.floor(w / (h * 0.75)))
  const door = kind === 0 || kind === 2
  for (let fl = 0; fl < (kind === 1 ? 2 : kind === 3 ? 0 : 1); fl++) {
    const fy = y - h * 0.78 - fl * h * 0.8
    for (let k = 0; k < n; k++) {
      if (door && fl === 0 && n > 1 && k === Math.floor(n / 2)) continue
      const wx = x + (w * (k + 0.5)) / n - h * 0.2
      latticePane(b, wx, fy, h * 0.4, h * 0.36)
    }
  }
  if (door) {
    // Holztür mit Rahmen, Spruchbändern, Querband und Türklopfern
    const dx = n > 1 ? x + (w * (Math.floor(n / 2) + 0.5)) / n : x + w * 0.8
    put(b, 'roof', rect(dx - h * 0.2, y - h * 0.7, h * 0.4, h * 0.7))
    put(b, 'accent', rect(dx - h * 0.13, y - h * 0.62, h * 0.26, h * 0.62) + rect(dx - h * 0.19, y - h * 0.68, h * 0.05, h * 0.58) + rect(dx + h * 0.14, y - h * 0.68, h * 0.05, h * 0.58))
    put(b, 'glow', circle(dx - h * 0.04, y - h * 0.34, h * 0.022) + circle(dx + h * 0.04, y - h * 0.34, h * 0.022))
  }
  if (kind === 3) {
    // Rückwand zur Gasse: nur kleine hohe Fenster, ein Fallrohr, unten ein Sockel aus Stein
    put(b, 'wall', rect(x + w * 0.2, y - h * 0.82, h * 0.2, h * 0.16) + rect(x + w * 0.7, y - h * 0.82, h * 0.2, h * 0.16))
    put(b, 'roof', rect(x, y - h * 0.18, w, h * 0.18) + rect(x + w * 0.5, y - h, h * 0.04, h))
  }
  if (kind === 2) {
    // Vordach auf roten Säulen
    put(b, 'roof', rect(x - h * 0.05, y - h * 1.02, w + h * 0.1, h * 0.08))
    let cols = ''
    for (let k = 0; k <= 3; k++) cols += rect(x + (k * (w - h * 0.06)) / 3, y - h, h * 0.06, h)
    put(b, 'accent', cols)
  }
}

/** Fenster mit Holzrahmen, Papierfläche und feinem Gitter (Klassen arch, wall, twig) */
function latticePane(b: Bag, x: number, y: number, w: number, h: number) {
  const e = Math.min(w, h) * 0.1
  put(b, 'arch', rect(x - e, y - e, w + e * 2, h + e * 2))
  put(b, 'wall', rect(x, y, w, h))
  let l = `M${f(x)} ${f(y + h * 0.36)} h${f(w)} M${f(x)} ${f(y + h * 0.68)} h${f(w)}`
  for (let q = 1; q < 4; q++) l += `M${f(x + (q * w) / 4)} ${f(y)} v${f(h)}`
  put(b, 'twig', l)
}

/** älteres Backsteinwohnhaus (筒子楼) am Rand der Gasse: drei Geschosse, Laubengang mit Geländer, Wäsche, Wassertank */
function brickBlock(b: Bag, x: number, y: number, w: number, h: number, H: number) {
  put(b, 'arch-far', rect(x, y - h, w, h))
  const fh = h / 3
  for (let fl = 0; fl < 3; fl++) {
    const fy = y - (fl + 1) * fh
    put(b, 'roof', rect(x - H * 0.004, fy, w + H * 0.008, H * 0.006))
    const n = Math.max(2, Math.round(w / (H * 0.045)))
    for (let k = 0; k < n; k++) latticePane(b, x + (w * (k + 0.3)) / n, fy + fh * 0.25, (w / n) * 0.42, fh * 0.42)
    if (fl > 0) {
      let rail = `M${f(x)} ${f(fy + fh)} H${f(x + w)}`
      for (let q = 0; q <= 12; q++) rail += `M${f(x + (q * w) / 12)} ${f(fy + fh)} v${f(-fh * 0.22)}`
      rail += `M${f(x)} ${f(fy + fh * 0.78)} H${f(x + w)}`
      put(b, 'twig', rail)
    }
  }
  put(b, 'ink', `M${f(x + w * 0.1)} ${f(y - fh * 1.6)} H${f(x + w * 0.9)}`)
  put(b, 'wall', rect(x + w * 0.2, y - fh * 1.6, w * 0.1, fh * 0.22) + rect(x + w * 0.6, y - fh * 1.6, w * 0.08, fh * 0.18))
  put(b, 'accent', rect(x + w * 0.36, y - fh * 1.6, w * 0.1, fh * 0.26) + rect(x + w * 0.74, y - fh * 1.6, w * 0.08, fh * 0.2))
  put(b, 'roof', rect(x - H * 0.006, y - h - H * 0.01, w + H * 0.012, H * 0.012))
  put(b, 'arch', rect(x + w * 0.65, y - h - H * 0.04, w * 0.22, H * 0.03))
  put(b, 'accent', rect(x + w * 0.42, y - fh * 0.85, w * 0.16, fh * 0.85))
}

/** Hoftor (如意门) mit roter Tür, Torsteinen und kleinem Dach */
function gateway(b: Bag, cx: number, y: number, h: number) {
  const w = h * 0.9
  // Hofmauer links und rechts mit Ziegelkappe
  put(b, 'arch-far', rect(cx - w * 1.1, y - h * 0.6, w * 2.2, h * 0.6))
  put(b, 'inkfill', rect(cx - w * 1.12, y - h * 0.64, w * 2.24, h * 0.05))
  put(b, 'arch-far', rect(cx - w / 2, y - h, w, h))
  put(b, 'roof', rect(cx - w * 0.3, y - h * 0.76, w * 0.6, h * 0.76))
  put(b, 'accent', rect(cx - w * 0.22, y - h * 0.7, w * 0.44, h * 0.7) + rect(cx - w * 0.42, y - h * 0.72, w * 0.08, h * 0.6) + rect(cx + w * 0.34, y - h * 0.72, w * 0.08, h * 0.6) + rect(cx - w * 0.3, y - h * 0.86, w * 0.6, h * 0.08))
  put(b, 'roof', roof(cx, y - h + 1, w * 1.35, h * 0.4) + `M${f(cx)} ${f(y - h * 0.7)} V${f(y)}`)
  put(b, 'wall', circle(cx - w * 0.3, y - h * 0.1, h * 0.1) + circle(cx + w * 0.3, y - h * 0.1, h * 0.1))
  put(b, 'glow', circle(cx - w * 0.06, y - h * 0.38, h * 0.025) + circle(cx + w * 0.06, y - h * 0.38, h * 0.025))
  put(b, 'ink', `M${f(cx - w * 0.6)} ${f(y - h * 0.92)} v${f(h * 0.1)} M${f(cx + w * 0.6)} ${f(y - h * 0.92)} v${f(h * 0.1)}`)
  put(b, 'accent', circle(cx - w * 0.6, y - h * 0.74, h * 0.07) + circle(cx + w * 0.6, y - h * 0.74, h * 0.07))
}

/** Jujube (枣树) mit roten Früchten im September */
function jujube(b: Bag, x: number, y: number, h: number, r: () => number) {
  let wood = `M${f(x)} ${f(y)} Q${f(x + h * 0.06)} ${f(y - h * 0.4)} ${f(x - h * 0.02)} ${f(y - h * 0.62)}`
  let leaves = ''
  let fruit = ''
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI * (0.15 + k * 0.17)
    const ex = x + Math.cos(a) * h * 0.32
    const ey = y - h * 0.5 + Math.sin(a) * h * 0.36
    wood += `M${f(x + h * 0.01)} ${f(y - h * 0.45)} Q${f((x + ex) / 2)} ${f(ey + h * 0.05)} ${f(ex)} ${f(ey)}`
    for (let q = 0; q < 4; q++) leaves += circle(ex + (r() - 0.5) * h * 0.16, ey + (r() - 0.5) * h * 0.1, h * (0.05 + r() * 0.03))
    for (let q = 0; q < 3; q++) fruit += circle(ex + (r() - 0.5) * h * 0.18, ey + (r() - 0.3) * h * 0.12, h * 0.014)
  }
  put(b, 'ink', wood)
  put(b, 'leaf', leaves)
  put(b, 'accent', fruit)
}

/** Giebelseite eines Hauses zur Gasse (山墙): Wand bis in den Giebel, Ziegelkanten an den Schrägen, ein rundes Lüftungsloch */
function gableEnd(b: Bag, x: number, y: number, w: number, h: number) {
  const gh = w * 0.42
  put(b, 'arch-far', `M${f(x)} ${f(y)} V${f(y - h)} L${f(x + w / 2)} ${f(y - h - gh)} L${f(x + w)} ${f(y - h)} V${f(y)} Z`)
  const e = h * 0.09
  put(b, 'inkfill', `M${f(x - e)} ${f(y - h + e * 0.4)} L${f(x + w / 2)} ${f(y - h - gh - e)} L${f(x + w + e)} ${f(y - h + e * 0.4)} L${f(x + w + e * 0.4)} ${f(y - h + e * 1.2)} L${f(x + w / 2)} ${f(y - h - gh + e * 0.2)} L${f(x - e * 0.4)} ${f(y - h + e * 1.2)} Z`)
  put(b, 'roof', rect(x, y - h * 0.2, w, h * 0.2))
  put(b, 'wall', circle(x + w / 2, y - h - gh * 0.35, h * 0.06))
  latticePane(b, x + w * 0.3, y - h * 0.82, w * 0.4, h * 0.3)
}

/**
 * Der Hof der Eltern, das Hauptmotiv der Rolle: vorn die Hofmauer zur Gasse mit dem großen Tor (广亮大门) auf Stufen, mit
 * roten Flügeln, Torsteinen, goldenen Torzapfen und Spruchbändern; dahinter erhöht das Haupthaus mit breitem Dach aus
 * Rinnenziegeln und roten Säulen, links und rechts die Giebel der Seitenhäuser; im Hof Jujube und Kaki. Auf dem Dach des
 * Haupthauses der Taubenschlag, ein Mann schwenkt die Stange mit dem roten Tuch. Rechts schließt die Baustelle an: das
 * Seitenhaus wird mit neuen Ziegeln gemauert, Gerüst, ein Maurer, Ziegelstapel
 */
function parentsYard(b: Bag, tr: Bag, cx: number, y: number, H: number, r: () => number) {
  const w = H * 0.78
  const x = cx - w * 0.46
  // Bäume im Hof, hinter allem
  jujube(tr, cx - H * 0.26, y - H * 0.06, H * 0.3, r)
  const p = persimmonTree(cx + H * 0.34, y - H * 0.06, H * 0.3, r)
  put(tr, 'ink', p.wood)
  put(tr, 'accent', p.fruit)
  // Haupthaus, erhöht hinter der Mauer
  const hy = y - H * 0.12
  const hw = H * 0.46
  const hx = cx - hw / 2
  const hh = H * 0.07
  put(b, 'arch-far', rect(hx, hy - hh, hw, hh))
  let cols = ''
  for (let k = 0; k <= 5; k++) cols += rect(hx + (k * (hw - H * 0.008)) / 5, hy - hh, H * 0.008, hh)
  put(b, 'accent', cols)
  put(b, 'wall', rect(hx + hw * 0.1, hy - hh * 0.8, hw * 0.28, hh * 0.45) + rect(hx + hw * 0.62, hy - hh * 0.8, hw * 0.28, hh * 0.45))
  let lat = ''
  for (let k = 1; k < 6; k++) lat += `M${f(hx + hw * 0.1 + (k * hw * 0.28) / 6)} ${f(hy - hh * 0.8)} v${f(hh * 0.45)} M${f(hx + hw * 0.62 + (k * hw * 0.28) / 6)} ${f(hy - hh * 0.8)} v${f(hh * 0.45)}`
  put(b, 'twig', lat)
  const rh = H * 0.09
  const top = hy - hh
  put(b, 'roof', `M${f(hx - H * 0.03)} ${f(top + H * 0.006)} Q${f(hx + hw * 0.02)} ${f(top - rh * 0.3)} ${f(hx + hw * 0.07)} ${f(top - rh)} H${f(hx + hw * 0.93)} Q${f(hx + hw * 0.98)} ${f(top - rh * 0.3)} ${f(hx + hw + H * 0.03)} ${f(top + H * 0.006)} Z`)
  let rows = ''
  for (let tx = hx + hw * 0.08; tx < hx + hw * 0.93; tx += H * 0.012) rows += `M${f(tx)} ${f(top - rh + 1)} L${f(tx + (tx - cx) * 0.07)} ${f(top - 1)}`
  put(b, 'twig', rows)
  const e = H * 0.01
  const ridge = { x0: hx + hw * 0.06, x1: hx + hw * 0.94, y: top - rh - e }
  put(b, 'inkfill', rect(ridge.x0, ridge.y, ridge.x1 - ridge.x0, e) + `M${f(ridge.x0)} ${f(ridge.y)} l${f(-e)} ${f(-e * 1.6)} l${f(e * 1.6)} ${f(e * 1.6)} Z` + `M${f(ridge.x1)} ${f(ridge.y)} l${f(e)} ${f(-e * 1.6)} l${f(-e * 1.6)} ${f(e * 1.6)} Z`)
  // Seitenhäuser: Giebel links und rechts über der Mauer
  gableEnd(b, x + w * 0.02, y - H * 0.06, w * 0.16, H * 0.05)
  // Taubenschlag auf dem Dach: Holzkasten mit Gitter und Anflugbrett, der Mann mit der Stange
  const lx = hx + hw * 0.62
  const ly = ridge.y + H * 0.004
  put(b, 'wall', rect(lx, ly - H * 0.05, H * 0.09, H * 0.05))
  put(b, 'roof', `M${f(lx - H * 0.008)} ${f(ly - H * 0.05)} L${f(lx + H * 0.045)} ${f(ly - H * 0.068)} L${f(lx + H * 0.098)} ${f(ly - H * 0.05)} Z` + rect(lx - H * 0.012, ly - H * 0.012, H * 0.114, H * 0.006))
  let grid = ''
  for (let q = 1; q < 6; q++) grid += `M${f(lx + q * H * 0.015)} ${f(ly - H * 0.05)} v${f(H * 0.038)}`
  put(b, 'twig', grid + `M${f(lx)} ${f(ly - H * 0.031)} h${f(H * 0.09)}`)
  const man = figure(lx - H * 0.05, ly, H * 0.075, 1, 'jubel')
  put(b, 'ink', man.body)
  put(b, 'inkfill', man.head)
  const pole = { x: man.hand.x - H * 0.04, y: man.hand.y - H * 0.06 }
  put(b, 'ink', `M${f(man.hand.x + H * 0.01)} ${f(man.hand.y + H * 0.02)} L${f(pole.x)} ${f(pole.y)}`)
  put(b, 'accent', `M${f(pole.x)} ${f(pole.y)} q${f(-H * 0.03)} ${f(-H * 0.008)} ${f(-H * 0.055)} ${f(H * 0.012)} q${f(H * 0.02)} ${f(H * 0.01)} ${f(H * 0.04)} ${f(H * 0.034)} Z`)
  // Hofmauer zur Gasse mit Ziegelkappe
  const wh = H * 0.075
  put(b, 'arch-far', rect(x, y - wh, w, wh))
  let courses = ''
  for (let yy = y - wh * 0.2; yy > y - wh; yy -= wh * 0.2) courses += `M${f(x)} ${f(yy)} H${f(x + w)}`
  put(b, 'farline', courses)
  put(b, 'roof', rect(x - H * 0.006, y - wh - H * 0.012, w + H * 0.012, H * 0.012) + rect(x, y - wh * 0.2, w, wh * 0.2))
  // das große Tor, links der Mitte, auf drei Stufen
  const gx = cx
  const gw = H * 0.16
  const gh = H * 0.11
  put(b, 'arch', rect(gx - gw * 0.62, y - H * 0.02, gw * 1.24, H * 0.02))
  put(b, 'farline', `M${f(gx - gw * 0.62)} ${f(y - H * 0.007)} H${f(gx + gw * 0.62)} M${f(gx - gw * 0.62)} ${f(y - H * 0.014)} H${f(gx + gw * 0.62)}`)
  put(b, 'arch-far', rect(gx - gw / 2, y - H * 0.02 - gh, gw, gh))
  put(b, 'roof', roof(gx, y - H * 0.02 - gh + 1, gw * 1.45, H * 0.065))
  put(b, 'inkfill', rect(gx - gw * 0.45, y - H * 0.02 - gh - H * 0.07, gw * 0.9, H * 0.008))
  put(b, 'accent', rect(gx - gw * 0.3, y - H * 0.02 - gh * 0.72, gw * 0.6, gh * 0.72) + rect(gx - gw * 0.44, y - H * 0.02 - gh, gw * 0.07, gh) + rect(gx + gw * 0.37, y - H * 0.02 - gh, gw * 0.07, gh))
  put(b, 'ink', `M${f(gx)} ${f(y - H * 0.02 - gh * 0.72)} V${f(y - H * 0.02)}`)
  put(b, 'glow', circle(gx - gw * 0.06, y - H * 0.02 - gh * 0.36, H * 0.005) + circle(gx + gw * 0.06, y - H * 0.02 - gh * 0.36, H * 0.005))
  put(b, 'glow', [-0.2, -0.07, 0.07, 0.2].map((d) => circle(gx + gw * d, y - H * 0.02 - gh * 0.8, H * 0.006)).join(''))
  put(b, 'wall', rect(gx - gw * 0.26, y - H * 0.02 - gh * 0.98, gw * 0.52, gh * 0.12))
  put(b, 'wall', rect(gx - gw * 0.5, y - H * 0.02 - gh * 0.66, gw * 0.07, gh * 0.5) + rect(gx + gw * 0.43, y - H * 0.02 - gh * 0.66, gw * 0.07, gh * 0.5))
  // Torsteine (抱鼓石): Trommel auf Sockel
  for (const s of [-1, 1]) {
    const sx = gx + s * gw * 0.42
    put(b, 'wall', circle(sx, y - H * 0.045, H * 0.02) + rect(sx - H * 0.02, y - H * 0.03, H * 0.04, H * 0.012))
  }
  // die Baustelle rechts: halbe neue Mauer, Gerüst, Maurer, Ziegelstapel
  const bx = cx + H * 0.19
  const bw = H * 0.22
  const by = y - H * 0.11
  put(b, 'arch', `M${f(bx)} ${f(y)} V${f(by)} H${f(bx + bw * 0.45)} V${f(by + H * 0.025)} H${f(bx + bw * 0.75)} V${f(by + H * 0.05)} H${f(bx + bw)} V${f(y)} Z`)
  let bricks = ''
  const topAt = (xx: number) => (xx < bx + bw * 0.45 ? by : xx < bx + bw * 0.75 ? by + H * 0.025 : by + H * 0.05)
  for (let yy = y - H * 0.012, i = 0; yy > by; yy -= H * 0.012, i++) {
    bricks += `M${f(bx)} ${f(yy)} H${f(bx + bw)}`
    for (let xx = bx + (i % 2) * H * 0.014; xx < bx + bw; xx += H * 0.028) if (yy > topAt(xx) + H * 0.004) bricks += `M${f(xx)} ${f(yy)} v${f(H * 0.012)}`
  }
  put(b, 'farline', bricks)
  let sc = ''
  for (let k = 0; k <= 3; k++) sc += `M${f(bx + (k * bw) / 3)} ${f(y)} V${f(by - H * 0.07)}`
  sc += `M${f(bx - H * 0.01)} ${f(by - H * 0.012)} H${f(bx + bw + H * 0.01)} M${f(bx - H * 0.01)} ${f(by - H * 0.065)} H${f(bx + bw + H * 0.01)} M${f(bx)} ${f(y)} L${f(bx + bw / 3)} ${f(by - H * 0.012)}`
  put(b, 'ink', sc)
  const mason = figure(bx + bw * 0.6, by - H * 0.012, H * 0.07, -1, 'schieb')
  put(b, 'ink', mason.body)
  put(b, 'inkfill', mason.head)
  put(b, 'glow', `M${f(bx + bw * 0.6 - H * 0.016)} ${f(by - H * 0.074)} a${f(H * 0.016)} ${f(H * 0.014)} 0 0 1 ${f(H * 0.032)} 0 Z`)
  let pile = ''
  for (let q = 0; q < 3; q++) for (let p2 = 0; p2 < 3 - q; p2++) pile += rect(bx + bw + H * (0.02 + p2 * 0.03 + q * 0.015), y - (q + 1) * H * 0.014, H * 0.028, H * 0.013)
  put(b, 'arch', pile)
  return { left: x - H * 0.03, right: bx + bw + H * 0.13, flag: pole, ridge }
}

/**
 * HSK 5, Rolle 22, Das Hutong wird erneuert: September im Hutong der Eltern. In der Mitte ihr Hof mit dem großen Tor,
 * dem Taubenschlag auf dem Dach und der Baustelle daneben; über dem Hof kreist der große Schwarm. Zu beiden Seiten die
 * Gasse: Häuser mit Rinnenziegeln, Giebel, kleine Tore, ein Eckladen, Strommasten, Jujube, Kaki und Schnurbaum in den
 * Lücken. Unten die Versammlung im Hof, Ziegel auf dem Dreirad, Tauben am Boden
 */
function tauben(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.9 + r() * 40, 0.07)
  const y0 = H * 0.48
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.3, vary: 0.04, wide: [1.6, 2.4], gap: [-0.3, 0.1], shoulders: 2 })
  // blasse Wohnblöcke weit hinten
  let farB = ''
  for (let x = -10 + r() * 40; x < W; x += H * (0.35 + r() * 0.35)) {
    const bh = H * (0.12 + r() * 0.06)
    farB += rect(x, y0 - H * 0.04 - bh, H * (0.12 + r() * 0.08), bh)
  }
  add(out, 'far2', farB)
  // dahinter das Meer der Dächer der hinteren Höfe, blass
  let backR = ''
  for (let x = -20 + r() * 20; x < W + 20; x += H * (0.1 + r() * 0.08)) {
    const w = H * (0.12 + r() * 0.08)
    const yy = y0 - H * (0.07 + r() * 0.025)
    backR += `M${f(x)} ${f(y0)} V${f(yy)} Q${f(x + w * 0.04)} ${f(yy - H * 0.008)} ${f(x + w * 0.08)} ${f(yy - H * 0.026)} H${f(x + w * 0.92)} Q${f(x + w * 0.96)} ${f(yy - H * 0.008)} ${f(x + w)} ${f(yy)} V${f(y0)} Z`
  }
  add(out, 'far', backR)
  const mx = between(c, W * 0.5)
  const b: Bag = {}
  const tr: Bag = {}
  // das Hauptmotiv: der Hof der Eltern mit Taubenschlag und Baustelle
  const yard = parentsYard(b, tr, mx, y0, H, r)
  // die Gasse zu beiden Seiten: Häuser in Gruppen aus verschiedenen Bauarten, nie zwei gleiche nebeneinander
  const kinds = [0, 4, 1, 7, 5, 3, 6, 2, 4, 0, 7, 6, 5, 1]
  let ki = Math.floor(r() * kinds.length)
  let g = 0
  for (let x = -H * 0.05 + r() * 20; x < W + 20; g++) {
    if (x > yard.left - H * 0.2 && x < yard.right + H * 0.1) {
      x = yard.right + H * 0.1 + 1
      continue
    }
    const x0 = x
    const n = 2 + (g % 2)
    for (let k = 0; k < n; k++) {
      const kind = kinds[ki++ % kinds.length]
      if (x > yard.left - H * 0.45 && x < yard.right) break
      if (kind <= 3) {
        const w = H * (0.16 + r() * 0.08)
        tileRoofHouse(b, x, y0, w, H * (kind === 1 ? 0.085 + r() * 0.015 : 0.1 + r() * 0.025), r, kind)
        x += w + H * 0.016
      } else if (kind === 4) {
        // Hofmauer mit kleinem Tor (随墙门) und Ziegelkappe
        const gh = H * (0.11 + r() * 0.02)
        gateway(b, x + gh, y0, gh)
        x += gh * 2 + H * 0.01
      } else if (kind === 5) {
        // Giebelseite eines Hauses zur Gasse
        const w = H * (0.12 + r() * 0.03)
        gableEnd(b, x, y0, w, H * (0.1 + r() * 0.02))
        x += w + H * 0.012
      } else if (kind === 6) {
        // kleiner Laden an der Ecke (小卖部): Ziegeldach, Schild mit Zeichen, Kühlschrank, Vordach, Getränkekisten
        const w = H * 0.15
        const h = H * 0.1
        put(b, 'arch-far', rect(x, y0 - h, w, h))
        put(b, 'roof', roof(x + w / 2, y0 - h + 1, w * 1.15, H * 0.035))
        put(b, 'accent', rect(x + w * 0.08, y0 - h * 0.92, w * 0.84, h * 0.2))
        let ch = ''
        for (let q = 0; q < 4; q++) ch += rect(x + w * (0.16 + q * 0.19), y0 - h * 0.87, w * 0.1, h * 0.1)
        put(b, 'glow', ch + rect(x + w * 0.08, y0 - h * 0.55, w * 0.42, h * 0.55))
        put(b, 'arch', rect(x + w * 0.56, y0 - h * 0.6, w * 0.22, h * 0.6))
        put(b, 'wall', rect(x + w * 0.58, y0 - h * 0.56, w * 0.18, h * 0.5))
        put(b, 'twig', `M${f(x + w * 0.58)} ${f(y0 - h * 0.4)} h${f(w * 0.18)} M${f(x + w * 0.58)} ${f(y0 - h * 0.24)} h${f(w * 0.18)}`)
        put(b, 'arch', `M${f(x + w * 0.02)} ${f(y0 - h * 0.66)} H${f(x + w * 1.04)} l${f(H * 0.01)} ${f(H * 0.014)} H${f(x + w * 0.02)} Z`)
        put(b, 'accent', rect(x + w * 0.82, y0 - H * 0.03, w * 0.16, H * 0.015) + rect(x + w * 0.82, y0 - H * 0.014, w * 0.16, H * 0.014))
        x += w + H * 0.016
      } else {
        const w = H * (0.17 + r() * 0.04)
        brickBlock(b, x, y0, w, H * (0.17 + r() * 0.03), H)
        x += w + H * 0.016
      }
    }
    // in der Lücke Bäume aus den Höfen: Jujube, Schnurbaum, Kaki, im Wechsel
    const tk = g % 3
    const tx = x + H * 0.05
    if (tk === 0) jujube(tr, tx, y0, H * (0.2 + r() * 0.05), r)
    else if (tk === 1) {
      const s = scholarTree(tx, y0, H * (0.22 + r() * 0.04), r)
      put(tr, 'ink', s.trunk)
      put(tr, 'leaf', s.crown)
    } else {
      const p = persimmonTree(tx, y0, H * (0.17 + r() * 0.04), r)
      put(tr, 'ink', p.wood)
      put(tr, 'accent', p.fruit)
    }
    // ab und zu ein Strommast mit Leitungen zum nächsten Haus
    if (g % 3 === 1) {
      const px = tx + H * 0.08
      put(b, 'ink', `M${f(px)} ${f(y0)} V${f(y0 - H * 0.2)} M${f(px - H * 0.025)} ${f(y0 - H * 0.185)} H${f(px + H * 0.025)}`)
      put(b, 'twig', `M${f(px - H * 0.025)} ${f(y0 - H * 0.185)} Q${f(px - H * 0.15)} ${f(y0 - H * 0.15)} ${f(x0 + H * 0.02)} ${f(y0 - H * 0.1)} M${f(px + H * 0.025)} ${f(y0 - H * 0.185)} Q${f(px + H * 0.12)} ${f(y0 - H * 0.16)} ${f(px + H * 0.2)} ${f(y0 - H * 0.1)}`)
    }
    x = x0 === x ? x + H * 0.2 : x + H * (0.14 + r() * 0.08)
  }
  flush(c, tr, ['ink', 'leaf', 'accent'])
  flush(c, b, ['arch-far', 'arch', 'farline', 'wall', 'twig', 'roof', 'inkfill', 'accent', 'glow', 'ink', 'leaf'])
  // der große Schwarm über dem Hof kreist um die Fahne, kleinere Schwärme über der Gasse
  let doves = ''
  const flock = (cx: number, cy: number, rx: number, ry: number, n: number, s: number, a0: number, turn: number) => {
    for (let k = 0; k < n; k++) {
      const a = a0 + (k / n) * Math.PI * turn
      const sc = s * (0.75 + 0.5 * (0.5 + 0.5 * Math.sin(a)))
      doves += dove(cx + Math.cos(a) * rx + (r() - 0.5) * rx * 0.12, cy + Math.sin(a) * ry + (r() - 0.5) * ry * 0.4, sc, a * 3 + r())
    }
  }
  flock(yard.flag.x - H * 0.02, H * 0.14, H * 0.4, H * 0.07, 30, H * 0.026, r() * Math.PI, 1.6)
  for (let x = 220 + r() * 160; x < W - 120; x += H * (1.7 + r() * 1.0)) {
    if (Math.abs(x - mx) < H * 1.1) continue
    flock(x, H * (0.17 + r() * 0.05), H * (0.2 + r() * 0.1), H * 0.05, 10 + Math.floor(r() * 5), H * 0.017, r() * Math.PI, 1.2)
  }
  add(out, 'bird', doves)
  // Tauben sitzen auf dem First des Haupthauses
  let sit = ''
  for (let k = 0; k < 6; k++) {
    const sx = yard.ridge.x0 + (yard.ridge.x1 - yard.ridge.x0) * (0.1 + k * 0.08 + (k > 2 ? 0.35 : 0))
    const s = H * 0.012
    const sy = yard.ridge.y
    sit += `M${f(sx - s)} ${f(sy)} q${f(s * 0.3)} ${f(-s * 1.6)} ${f(s * 1.4)} ${f(-s * 1.5)} l${f(s * 0.6)} ${f(-s * 0.4)} l${f(-s * 0.1)} ${f(s * 0.7)} q${f(-s * 0.2)} ${f(s * 1.1)} ${f(-s * 1.9)} ${f(s * 1.2)} Z`
  }
  add(out, 'inkfill', sit)
  lowLand(c)
  const Y = H * 0.975
  lowSpots(c, 150 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 2, 3, 4], [3, 4, 2])
    if (k === 0) {
      // Versammlung: ein Mann vom Amt zeigt am Plan auf der Staffelei, zwei hören auf Hockern zu
      add(out, 'ink', `M${f(x)} ${f(Y)} L${f(x + H * 0.02)} ${f(Y - H * 0.14)} M${f(x + H * 0.04)} ${f(Y)} L${f(x + H * 0.02)} ${f(Y - H * 0.14)}`)
      add(out, 'wall', rect(x - H * 0.03, Y - H * 0.15, H * 0.1, H * 0.07))
      add(out, 'farline', rect(x - H * 0.02, Y - H * 0.14, H * 0.035, H * 0.025) + rect(x + H * 0.025, Y - H * 0.135, H * 0.03, H * 0.04))
      const hand = person(c, x + H * 0.11, H * 0.13, -1, 'schau')
      add(out, 'wall', rect(hand.x - H * 0.03, Y - H * 0.07, H * 0.03, H * 0.04))
      add(out, 'ink', stool(x - H * 0.12, Y, H * 0.09) + stool(x - H * 0.22, Y, H * 0.09))
      person(c, x - H * 0.12, H * 0.11, 1, 'sitz', Y - H * 0.032)
      const h3 = person(c, x - H * 0.22, H * 0.11, 1, 'sitz', Y - H * 0.032)
      add(out, 'roof', fan(h3.x, h3.y - H * 0.02, H * 0.08))
    } else if (k === 1) {
      // ein Maurer mit Kelle an einem Stück neuer Mauer, daneben die Mörtelwanne
      let br = ''
      for (let q = 0; q < 5; q++) br += rect(x - H * 0.12 + (q % 2) * H * 0.02, Y - (q + 1) * H * 0.014, H * 0.12, H * 0.014)
      add(out, 'wall', br)
      const hand = person(c, x + H * 0.06, H * 0.12, -1, 'schieb')
      add(out, 'inkfill', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.025)} ${f(H * 0.005)} l${f(H * 0.01)} ${f(H * 0.01)} Z`)
      add(out, 'arch', rect(x + H * 0.12, Y - H * 0.02, H * 0.06, H * 0.02))
    } else if (k === 2) {
      // ein Dreirad mit neuen Ziegeln
      add(out, 'ink', bicycle(x - H * 0.1, Y, H * 0.05))
      add(out, 'inkfill', rect(x, Y - H * 0.055, H * 0.12, H * 0.01))
      let st = ''
      for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) st += rect(x + H * 0.005 + p * H * 0.038, Y - H * 0.07 - q * H * 0.014, H * 0.036, H * 0.013)
      add(out, 'arch', st)
      add(out, 'ink', `M${f(x + H * 0.02)} ${f(Y)} a${f(H * 0.02)} ${f(H * 0.02)} 0 1 0 ${f(H * 0.04)} 0 M${f(x + H * 0.08)} ${f(Y)} a${f(H * 0.02)} ${f(H * 0.02)} 0 1 0 ${f(H * 0.04)} 0`)
      const fg = figure(x - H * 0.06, Y - H * 0.03, H * 0.1, 1, 'schieb')
      add(out, 'ink', fg.body)
      add(out, 'inkfill', fg.head)
    } else if (k === 3) {
      // ein Kind füttert Tauben am Boden
      const hand = person(c, x, H * 0.08, 1, 'steh')
      let birds = ''
      for (let q = 0; q < 4; q++) {
        const bx = hand.x + H * (0.03 + q * 0.03)
        birds += `M${f(bx - H * 0.012)} ${f(Y)} q${f(H * 0.004)} ${f(-H * 0.022)} ${f(H * 0.018)} ${f(-H * 0.02)} l${f(H * 0.008)} ${f(-H * 0.006)} l${f(-H * 0.002)} ${f(H * 0.01)} q${f(-H * 0.004)} ${f(H * 0.014)} ${f(-H * 0.024)} ${f(H * 0.016)} Z`
      }
      add(out, 'inkfill', birds)
      person(c, x - H * 0.08, H * 0.12, 1, 'steh')
    } else {
      // die Großmutter mit Fächer auf dem Klappstuhl vor dem Tor
      add(out, 'ink', stool(x, Y, H * 0.09))
      const hand = person(c, x, H * 0.11, 1, 'sitz', Y - H * 0.032)
      add(out, 'roof', fan(hand.x, hand.y - H * 0.02, H * 0.09))
      cyclist(c, x + H * 0.2, H * 0.12, -1)
    }
  })
  edgeTrees(c, (x, h) => jujubeEdge(c, x, h))
}

function jujubeEdge(c: Ctx, x: number, h: number) {
  const b: Bag = {}
  jujube(b, x, c.H * 0.975, h * 0.55, c.r)
  flush(c, b, ['ink', 'leaf', 'accent'])
}

/* ------------------------------------------------------------ Rolle 23: Marathon ------------------------------------------------------------ */

/** Läufer, sehr klein, Schritt nach `k` gewechselt */
function runner(x: number, y: number, s: number, k: number): { body: string; head: string } {
  const fg = figure(x, y, s, 1, k % 2 ? 'lauf' : 'geh')
  return { body: fg.body, head: fg.head }
}

/**
 * Amtsgebäude an der breiten Straße: langer Block mit Säulenfront, Gesims und Fensterband, über dem Eingang die Fahne
 */
function avenueHall(b: Bag, x: number, y: number, w: number, h: number, H: number, r: () => number) {
  put(b, 'arch-far', rect(x, y - h, w, h) + rect(x + w * 0.35, y - h - H * 0.025, w * 0.3, H * 0.025))
  put(b, 'roof', rect(x - H * 0.006, y - h - H * 0.006, w + H * 0.012, H * 0.008))
  put(b, 'wall', windowRows(x + H * 0.01, y - h + H * 0.01, w * 0.3, h * 0.7, H) + windowRows(x + w * 0.68, y - h + H * 0.01, w * 0.3, h * 0.7, H))
  let cols = ''
  for (let k = 0; k < 8; k++) cols += rect(x + w * 0.36 + (k * w * 0.28) / 7 - 0.8, y - h * 0.85, 1.6, h * 0.85)
  put(b, 'roof', cols)
  const fp = x + w / 2
  put(b, 'ink', `M${f(fp)} ${f(y - h - H * 0.025)} V${f(y - h - H * 0.08)}`)
  put(b, 'accent', `M${f(fp)} ${f(y - h - H * 0.08)} q${f(H * 0.015)} ${f(-H * 0.004)} ${f(H * 0.03)} 0 v${f(H * 0.02)} q${f(-H * 0.015)} ${f(-H * 0.004)} ${f(-H * 0.03)} 0 Z`)
  if (r() < 0.5) put(b, 'glow', rect(x + w * 0.4, y - h * 0.95, w * 0.2, H * 0.01))
  // Freitreppe, Schild mit dem Hoheitszeichen über dem Säulengang, Gesims mit Zahnschnitt
  put(b, 'roof', rect(x + w * 0.33, y - H * 0.006, w * 0.34, H * 0.006) + rect(x + w * 0.31, y - H * 0.002, w * 0.38, H * 0.004))
  put(b, 'accent', rect(x + w * 0.42, y - h * 0.97, w * 0.16, H * 0.006))
  let dent = ''
  for (let dx = x; dx < x + w; dx += H * 0.012) dent += rect(dx, y - h + H * 0.003, H * 0.006, H * 0.004)
  put(b, 'roof', dent)
}

/**
 * Bau aus den Fünfzigern an der breiten Straße (大屋顶): langer Riegel mit Fensterreihen, in der Mitte ein höherer Turm
 * mit geschwungenem Walmdach aus grünen Ziegeln, an den Enden kleinere Dächer
 */
function bigRoofHall(b: Bag, x: number, y: number, w: number, h: number, H: number) {
  put(b, 'arch-far', rect(x, y - h, w, h))
  const tw = w * 0.26
  const tx = x + (w - tw) / 2
  const th = h * 0.55
  put(b, 'arch-far', rect(tx, y - h - th, tw, th))
  put(b, 'wall', windowRows(x + H * 0.008, y - h + H * 0.012, tx - x - H * 0.016, h - H * 0.04, H) + windowRows(tx + tw + H * 0.008, y - h + H * 0.012, x + w - tx - tw - H * 0.016, h - H * 0.04, H))
  put(b, 'wall', windowRows(tx + H * 0.006, y - h - th + H * 0.01, tw - H * 0.012, th + h * 0.5, H))
  put(b, 'roof', roof(tx + tw / 2, y - h - th + 1, tw * 1.3, H * 0.05) + roof(x + w * 0.08, y - h + 1, w * 0.2, H * 0.03) + roof(x + w * 0.92, y - h + 1, w * 0.2, H * 0.03))
  put(b, 'roof', rect(x - H * 0.004, y - h - H * 0.004, w + H * 0.008, H * 0.006))
  put(b, 'inkfill', rect(tx + tw * 0.3, y - H * 0.04, tw * 0.4, H * 0.04))
  let cols = ''
  for (let k = 0; k < 4; k++) cols += rect(tx + tw * (0.2 + k * 0.2) - 1, y - H * 0.055, 2, H * 0.055)
  put(b, 'roof', cols + rect(tx + tw * 0.12, y - H * 0.062, tw * 0.76, H * 0.008))
  put(b, 'accent', rect(tx + tw * 0.06, y - h - th + H * 0.002, tw * 0.88, H * 0.006))
  put(b, 'glow', circle(tx + tw / 2, y - h - th + H * 0.02, H * 0.008))
}

/**
 * Kaufhaus der Achtziger an der Allee (百货大楼): vier Geschosse mit Fensterbändern, oben das große rote Schild mit goldenen
 * Zeichen und Fahnen, an der Ecke ein Uhrturm, unten das Vordach über den Eingängen
 */
function departmentStore(b: Bag, x: number, y: number, w: number, h: number, H: number) {
  put(b, 'arch-far', rect(x, y - h, w, h))
  const fh = h / 4.4
  let mull = ''
  for (let fl = 1; fl < 4; fl++) {
    const fy = y - h * 0.2 - fl * fh
    put(b, 'wall', rect(x + w * 0.04, fy + fh * 0.2, w * 0.92, fh * 0.55))
    for (let dx = x + w * 0.04; dx < x + w * 0.96; dx += H * 0.03) mull += rect(dx, fy + fh * 0.2, 1, fh * 0.55)
    mull += rect(x, fy, w, H * 0.004)
  }
  put(b, 'roof', mull + rect(x - H * 0.01, y - h * 0.2, w + H * 0.02, H * 0.012) + rect(x - H * 0.004, y - h - H * 0.006, w + H * 0.008, H * 0.008))
  put(b, 'glow', rect(x + w * 0.1, y - h * 0.18, w * 0.3, h * 0.18) + rect(x + w * 0.6, y - h * 0.18, w * 0.3, h * 0.18))
  // Schild auf dem Dach
  put(b, 'accent', rect(x + w * 0.18, y - h - H * 0.04, w * 0.64, H * 0.034))
  let ch = ''
  for (let q = 0; q < 4; q++) ch += rect(x + w * (0.24 + q * 0.14), y - h - H * 0.034, w * 0.08, H * 0.022)
  put(b, 'glow', ch)
  // Uhrturm an der Ecke
  const tx = x + w * 0.86
  put(b, 'arch-far', rect(tx, y - h - H * 0.08, w * 0.12, H * 0.08))
  put(b, 'roof', roof(tx + w * 0.06, y - h - H * 0.08 + 1, w * 0.17, H * 0.025))
  put(b, 'wall', circle(tx + w * 0.06, y - h - H * 0.045, H * 0.016))
  put(b, 'ink', `M${f(tx + w * 0.06)} ${f(y - h - H * 0.045)} v${f(-H * 0.011)} M${f(tx + w * 0.06)} ${f(y - h - H * 0.045)} l${f(H * 0.008)} ${f(H * 0.004)}`)
  for (const fx of [x + w * 0.06, x + w * 0.12]) {
    put(b, 'ink', `M${f(fx)} ${f(y - h)} V${f(y - h - H * 0.05)}`)
    put(b, 'accent', `M${f(fx)} ${f(y - h - H * 0.05)} h${f(H * 0.024)} v${f(H * 0.014)} h${f(-H * 0.024)} Z`)
  }
}

/**
 * Hotel an der Allee: Sockel mit Glasband und beleuchtetem Eingang, darüber ein Turm in drei Stufen mit Fensterreihen und
 * einzelnen hellen Fenstern, oben ein Dachgarten mit Pavillon und Antenne
 */
function hotelTower(b: Bag, x: number, y: number, w: number, h: number, H: number, r: () => number) {
  const ph = H * 0.06
  put(b, 'arch-far', rect(x, y - ph, w, ph))
  put(b, 'wall', rect(x + w * 0.04, y - ph * 0.86, w * 0.92, ph * 0.36))
  put(b, 'glow', rect(x + w * 0.4, y - ph * 0.45, w * 0.2, ph * 0.45))
  put(b, 'roof', rect(x - H * 0.006, y - ph - H * 0.006, w + H * 0.012, H * 0.008) + rect(x + w * 0.34, y - ph * 0.5, w * 0.32, H * 0.008))
  let yy = y - ph
  let tw = w * 0.62
  const steps = [0.55, 0.3, 0.15]
  let lit = ''
  for (const s of steps) {
    const sh = (h - ph) * s
    const sx = x + (w - tw) / 2
    put(b, 'arch-far', rect(sx, yy - sh, tw, sh))
    put(b, 'wall', windowRows(sx + H * 0.008, yy - sh + H * 0.008, tw - H * 0.016, sh - H * 0.012, H))
    for (let q = 0; q < 3; q++) if (r() < 0.6) lit += rect(sx + H * 0.01 + r() * (tw - H * 0.03), yy - sh + H * 0.01 + r() * (sh - H * 0.03), H * 0.012, H * 0.008)
    put(b, 'roof', rect(sx - H * 0.004, yy - sh - H * 0.005, tw + H * 0.008, H * 0.007))
    yy -= sh
    tw *= 0.78
  }
  put(b, 'glow', lit)
  put(b, 'roof', roof(x + w / 2, yy + 1, tw * 0.9, H * 0.025))
  put(b, 'ink', `M${f(x + w / 2)} ${f(yy - H * 0.024)} V${f(yy - H * 0.06)}`)
}

/** Laternenmast mit roter Fahne zum Nationalfeiertag */
function flagLamp(b: Bag, x: number, y: number, h: number) {
  put(b, 'ink', `M${f(x)} ${f(y)} V${f(y - h)} q${f(h * 0.08)} 0 ${f(h * 0.12)} ${f(h * 0.04)}`)
  put(b, 'wall', rect(x + h * 0.09, y - h * 0.97, h * 0.06, h * 0.04))
  put(b, 'accent', `M${f(x)} ${f(y - h * 0.86)} q${f(h * 0.08)} ${f(-h * 0.03)} ${f(h * 0.16)} 0 v${f(h * 0.14)} q${f(-h * 0.08)} ${f(-h * 0.03)} ${f(-h * 0.16)} 0 Z`)
}

/**
 * HSK 5, Rolle 23, Haorans erster Marathon: Oktober auf der breiten Straße. In der Mitte das Ziel: der rote Luftbogen mit
 * der großen Uhr, links und rechts goldene Ginkgos, Wimpelketten, Helfer mit Medaillen, Läufer laufen mit erhobenen
 * Armen durch. Zu beiden Seiten zieht der Strom der Läufer in Gruppen an Ginkgos, Fahnenmasten und Bauten verschiedener
 * Art vorbei (Fünfzigerbau mit Ziegeldach, Amtsgebäude, Wohn- und Geschäftshäuser). Unten Wasserstellen mit Helfern,
 * Zuschauer mit Fähnchen, ein Läufer dehnt sich
 */
function marathon(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.25 + r() * 100, 0.08)
  for (let x = 400 + r() * 300; x < W - 200; x += 800 + r() * 400) add(out, 'bird', geese(x, H * (0.1 + r() * 0.06), 4))
  const y0 = H * 0.48
  // blasse Stadt dahinter: niedrige Häuser, ab und zu ein Turm, keine Wand aus Hochhäusern
  let farT = ''
  for (let x = -10 + r() * 30; x < W; ) {
    const w = H * (0.1 + r() * 0.12)
    const tall = r() < 0.25
    const fh = H * (tall ? 0.26 + r() * 0.06 : 0.12 + r() * 0.05)
    farT += rect(x, y0 - fh, w * (tall ? 0.5 : 1), fh)
    x += w * (tall ? 0.5 : 1) + H * (0.02 + r() * 0.06)
  }
  add(out, 'far', farT)
  const mx = between(c, W * 0.5)
  const t = newTown()
  const b: Bag = {}
  const tr: Bag = {}
  const keepL = mx - H * 0.55
  const keepR = mx + H * 0.55
  // die Bauten hinter der Allee, in Gruppen aus verschiedenen Arten
  const kinds = [0, 3, 1, 2, 4, 0, 3, 2, 1, 4]
  let ki = Math.floor(r() * kinds.length)
  for (let x = -H * 0.05 + r() * 20; x < W + 20; ) {
    if (x > keepL - H * 0.3 && x < keepR) {
      x = keepR + 1
      continue
    }
    const kind = kinds[ki++ % kinds.length]
    if (kind === 0) {
      const w = H * (0.5 + r() * 0.12)
      bigRoofHall(b, x, y0 - H * 0.02, w, H * (0.11 + r() * 0.02), H)
      x += w
    } else if (kind === 1) {
      const w = H * (0.4 + r() * 0.1)
      avenueHall(b, x, y0 - H * 0.02, w, H * (0.12 + r() * 0.03), H, r)
      x += w
    } else if (kind === 3) {
      const w = H * (0.34 + r() * 0.08)
      departmentStore(b, x, y0 - H * 0.02, w, H * (0.15 + r() * 0.03), H)
      x += w
    } else if (kind === 4) {
      const w = H * (0.22 + r() * 0.04)
      hotelTower(b, x, y0 - H * 0.02, w, H * (0.3 + r() * 0.04), H, r)
      x += w
    } else {
      const n = 2
      for (let k = 0; k < n; k++) {
        const w = H * (0.09 + r() * 0.05)
        house(t, x, y0 - H * 0.02, w, H * (0.13 + r() * 0.08), H, r, (['raster', 'band', 'balkon', 'hoch'] as FacadeStyle[])[(ki + k) % 4], (['flach', 'haus', 'staffel', 'schild'] as TopKind[])[(ki + k * 3) % 4], k === 1)
        x += w + 1
      }
    }
    x += H * (0.08 + r() * 0.08)
  }
  // Allee: Ginkgos in Gruppen zu zwei, einem und drei, verschieden hoch; zwischen den Gruppen Fahnenmasten
  const groups = [2, 1, 3, 2, 3, 1]
  for (let x = 16 + r() * 20, i = 0; x < W; i++) {
    if (Math.abs(x - mx) < H * 0.3) {
      x = mx + H * 0.3 + 1
      continue
    }
    const n = groups[i % groups.length]
    for (let q = 0; q < n; q++) {
      const near = Math.abs(x - mx) < H * 0.75
      const gk = ginkgo(x, y0 + H * 0.004, H * (near ? 0.32 + r() * 0.04 : [0.22, 0.28, 0.25][(i + q) % 3] + r() * 0.04), r)
      put(tr, 'ink', gk.trunk)
      put(tr, 'glow', gk.crown)
      x += H * (0.08 + r() * 0.03)
      if (Math.abs(x - mx) < H * 0.3) break
    }
    if (Math.abs(x + H * 0.04 - mx) > H * 0.32) flagLamp(tr, x + H * 0.04, y0, H * 0.2)
    x += H * (0.14 + r() * 0.1)
  }
  drawTown(c, t)
  flush(c, b, ['arch-far', 'wall', 'roof', 'inkfill', 'ink', 'accent', 'glow'])
  flush(c, tr, ['ink', 'glow', 'wall', 'accent'])
  // die Straße mit Mittelstreifen
  add(out, 'arch-far', rect(-20, y0 - H * 0.006, W + 40, H * 0.018))
  let dash = ''
  for (let x = -10; x < W; x += H * 0.08) dash += rect(x, y0 + H * 0.002, H * 0.04, H * 0.003)
  add(out, 'wall', dash)
  // der Strom der Läufer in Gruppen, zwei Spuren, ab und zu ein rotes oder gelbes Hemd
  const rb: Bag = {}
  let k = 0
  for (let x = -10 + r() * 10; x < W; ) {
    if (x > mx - H * 0.3 && x < mx + H * 0.32) {
      x = mx + H * 0.32 + 1
      continue
    }
    const n = 4 + Math.floor(r() * 7)
    for (let q = 0; q < n; q++, k++) {
      const lane = k % 2
      const s = H * (lane ? 0.056 : 0.064)
      const yy = y0 + H * (lane ? -0.003 : 0.01)
      const rn = runner(x, yy, s, k)
      put(rb, 'ink', rn.body)
      put(rb, 'inkfill', rn.head)
      const sh = r()
      if (sh < 0.22) put(rb, 'accent', rect(x - s * 0.02, yy - s * 0.86, s * 0.12, s * 0.3))
      else if (sh < 0.34) put(rb, 'glow', rect(x - s * 0.02, yy - s * 0.86, s * 0.12, s * 0.3))
      x += H * (0.018 + r() * 0.02)
    }
    x += H * (0.12 + r() * 0.16)
  }
  // das Ziel: roter Luftbogen mit Uhr, Wimpelketten zu den Ginkgos, Helfer mit Medaillen, Läufer laufen durch
  const aw = H * 0.5
  const ah = H * 0.3
  const th = H * 0.045
  const archD = (o: number) =>
    `M${f(mx - aw / 2 + o)} ${f(y0)} V${f(y0 - ah * 0.6)} Q${f(mx - aw / 2 + o)} ${f(y0 - ah + o)} ${f(mx)} ${f(y0 - ah + o)} Q${f(mx + aw / 2 - o)} ${f(y0 - ah + o)} ${f(mx + aw / 2 - o)} ${f(y0 - ah * 0.6)} V${f(y0)}`
  add(out, 'accent', `${archD(0)} H${f(mx + aw / 2 - th)} V${f(y0 - ah * 0.6)} Q${f(mx + aw / 2 - th)} ${f(y0 - ah + th)} ${f(mx)} ${f(y0 - ah + th)} Q${f(mx - aw / 2 + th)} ${f(y0 - ah + th)} ${f(mx - aw / 2 + th)} ${f(y0 - ah * 0.6)} V${f(y0)} Z`)
  add(out, 'twig', archD(th * 0.5))
  // Halteleinen und Sandsäcke
  add(out, 'twig', `M${f(mx - aw / 2 + th * 0.5)} ${f(y0 - ah * 0.5)} L${f(mx - aw / 2 - H * 0.06)} ${f(y0)} M${f(mx + aw / 2 - th * 0.5)} ${f(y0 - ah * 0.5)} L${f(mx + aw / 2 + H * 0.06)} ${f(y0)}`)
  add(out, 'arch', rect(mx - aw / 2 - H * 0.07, y0 - H * 0.012, H * 0.025, H * 0.012) + rect(mx + aw / 2 + H * 0.045, y0 - H * 0.012, H * 0.025, H * 0.012))
  // Uhr über dem Scheitel und Zielband
  const cw = H * 0.2
  add(out, 'inkfill', rect(mx - cw / 2, y0 - ah - H * 0.06, cw, H * 0.055))
  let dg = ''
  for (let q = 0; q < 5; q++) dg += rect(mx - cw * 0.42 + q * cw * 0.17 + (q > 1 ? cw * 0.02 : 0), y0 - ah - H * 0.05, cw * 0.12, H * 0.035)
  add(out, 'glow', dg)
  add(out, 'ink', `M${f(mx - cw * 0.3)} ${f(y0 - ah - H * 0.005)} V${f(y0 - ah + th * 0.3)} M${f(mx + cw * 0.3)} ${f(y0 - ah - H * 0.005)} V${f(y0 - ah + th * 0.3)}`)
  add(out, 'wall', rect(mx - aw * 0.3, y0 - ah * 0.82, aw * 0.6, H * 0.03))
  let letters = ''
  for (let q = 0; q < 4; q++) letters += rect(mx - aw * 0.22 + q * aw * 0.12, y0 - ah * 0.82 + H * 0.008, aw * 0.07, H * 0.014)
  add(out, 'accent', letters)
  // Wimpelketten vom Bogen zu den Masten links und rechts
  for (const s of [-1, 1]) {
    const x0 = mx + s * (aw / 2 - th * 0.5)
    const x1 = mx + s * H * 0.48
    let line = `M${f(x0)} ${f(y0 - ah * 0.55)} Q${f((x0 + x1) / 2)} ${f(y0 - ah * 0.4)} ${f(x1)} ${f(y0 - ah * 0.5)}`
    line += `M${f(x1)} ${f(y0)} V${f(y0 - ah * 0.52)}`
    add(out, 'ink', line)
    let pen = ''
    for (let q = 1; q < 7; q++) {
      const u = q / 7
      const px = x0 + (x1 - x0) * u
      const py = (1 - u) * (1 - u) * (y0 - ah * 0.55) + 2 * u * (1 - u) * (y0 - ah * 0.4) + u * u * (y0 - ah * 0.5)
      pen += `M${f(px - H * 0.01)} ${f(py)} h${f(H * 0.02)} l${f(-H * 0.01)} ${f(H * 0.025)} Z`
    }
    add(out, s < 0 ? 'accent' : 'glow', pen)
  }
  // Läufer im Ziel: einer reißt die Arme hoch, einer geht aus, Helfer mit Medaille und Decke
  const fin: Bag = {}
  const runAt = [-0.15, -0.04, 0.06]
  runAt.forEach((d, q) => {
    const fg = figure(mx + H * d, y0 + H * 0.008, H * 0.075, 1, q === 1 ? 'jubel' : q === 0 ? 'lauf' : 'geh')
    put(fin, 'ink', fg.body)
    put(fin, 'inkfill', fg.head)
    put(fin, q === 1 ? 'accent' : 'glow', rect(mx + H * d - H * 0.004, y0 - H * 0.058, H * 0.01, H * 0.022))
  })
  const vol = figure(mx + H * 0.15, y0 + H * 0.008, H * 0.072, -1, 'trag')
  put(fin, 'ink', vol.body)
  put(fin, 'inkfill', vol.head)
  put(fin, 'glow', rect(mx + H * 0.143, y0 - H * 0.058, H * 0.016, H * 0.026) + circle(vol.hand.x - H * 0.01, vol.hand.y + H * 0.012, H * 0.009))
  put(fin, 'ink', `M${f(vol.hand.x)} ${f(vol.hand.y)} L${f(vol.hand.x - H * 0.01)} ${f(vol.hand.y + H * 0.004)}`)
  flush(c, rb, ['ink', 'inkfill', 'accent', 'glow'])
  flush(c, fin, ['ink', 'inkfill', 'accent', 'glow'])
  // gelbe Blätter auf der Straße
  let fallen = ''
  for (let q = 0; q < W / 14; q++) fallen += circle(r() * W, y0 + H * (0.006 + r() * 0.01), H * 0.0035)
  add(out, 'glow', fallen)
  lowLand(c)
  const Y = H * 0.975
  lowSpots(c, 140 + r() * 60, 170, 34).forEach((x, i) => {
    const k2 = lowOrder(i, [0, 1, 2, 3, 4], [1, 0, 3])
    if (k2 === 0) {
      // Wasserstelle: Tisch voller Becher, zwei Helfer in gelben Westen reichen Wasser
      add(out, 'ink', table(x, Y, H * 0.2, H * 0.06))
      add(out, 'inkfill', rect(x - H * 0.1, Y - H * 0.066, H * 0.2, H * 0.008))
      let cups = ''
      for (let q = 0; q < 8; q++) cups += rect(x - H * 0.09 + q * H * 0.023, Y - H * 0.083, H * 0.014, H * 0.017)
      add(out, 'wall', cups)
      for (const [dx, dir] of [
        [-0.13, 1],
        [0.13, -1],
      ]) {
        const fg = figure(x + H * dx, Y, H * 0.12, dir, 'trag')
        add(out, 'ink', fg.body)
        add(out, 'inkfill', fg.head)
        add(out, 'glow', rect(x + H * dx - H * 0.012, Y - H * 0.105, H * 0.026, H * 0.045))
        add(out, 'wall', rect(fg.hand.x - H * 0.006, fg.hand.y - H * 0.016, H * 0.014, H * 0.016))
      }
    } else if (k2 === 1) {
      // Zuschauer mit roten Fähnchen jubeln
      for (let q = 0; q < 3; q++) {
        const hand = person(c, x - H * 0.06 + q * H * 0.06, H * (0.11 + (q % 2) * 0.02), 1, q === 1 ? 'jubel' : 'schau')
        add(out, 'ink', `M${f(hand.x)} ${f(hand.y + H * 0.02)} V${f(hand.y - H * 0.03)}`)
        add(out, 'accent', `M${f(hand.x)} ${f(hand.y - H * 0.03)} h${f(H * 0.025)} v${f(H * 0.016)} h${f(-H * 0.025)} Z`)
      }
    } else if (k2 === 2) {
      // ein Läufer mit Startnummer, die Becher am Boden
      const fg = figure(x, Y, H * 0.13, 1, 'lauf')
      add(out, 'ink', fg.body)
      add(out, 'inkfill', fg.head)
      add(out, 'wall', rect(x + H * 0.005, Y - H * 0.105, H * 0.024, H * 0.02))
      add(out, 'wall', rect(x - H * 0.12, Y - H * 0.01, H * 0.016, H * 0.01) + rect(x - H * 0.08, Y - H * 0.008, H * 0.01, H * 0.016) + rect(x + H * 0.1, Y - H * 0.01, H * 0.016, H * 0.01))
    } else if (k2 === 3) {
      // Sanitäterin mit Koffer, eine Läuferin dehnt sich
      const hand = person(c, x - H * 0.06, H * 0.12, 1, 'trag')
      add(out, 'wall', rect(hand.x - H * 0.01, hand.y - H * 0.005, H * 0.04, H * 0.028))
      add(out, 'accent', rect(hand.x + H * 0.006, hand.y + H * 0.002, H * 0.008, H * 0.014) + rect(hand.x + H * 0.003, hand.y + H * 0.005, H * 0.014, H * 0.008))
      person(c, x + H * 0.06, H * 0.12, -1, 'taiji')
    } else {
      // Fotograf auf der Leiter am Straßenrand
      add(out, 'ink', `M${f(x - H * 0.04)} ${f(Y)} L${f(x - H * 0.01)} ${f(Y - H * 0.1)} M${f(x + H * 0.04)} ${f(Y)} L${f(x + H * 0.01)} ${f(Y - H * 0.1)} M${f(x - H * 0.03)} ${f(Y - H * 0.035)} h${f(H * 0.06)} M${f(x - H * 0.02)} ${f(Y - H * 0.07)} h${f(H * 0.04)}`)
      const fg = figure(x, Y - H * 0.1, H * 0.11, 1, 'schau')
      add(out, 'ink', fg.body)
      add(out, 'inkfill', fg.head + rect(fg.hand.x - H * 0.005, fg.hand.y - H * 0.01, H * 0.02, H * 0.016))
    }
  })
  edgeTrees(c, (x, h) => {
    const gk = ginkgo(x, H * 0.975, h * 0.8, r)
    add(out, 'ink', gk.trunk)
    add(out, 'glow', gk.crown)
  })
}

/* ----------------------------------------------------------- Rolle 24: Sternwarte ----------------------------------------------------------- */

/** Ring als Fläche (Bronze): Ellipse mit Loch, außen und innen gegenläufig gezeichnet */
function ringD(x: number, y: number, rx: number, ry: number, t: number): string {
  const ix = Math.max(rx - t, 0.5)
  const iy = Math.max(ry - t, 0.5)
  return (
    `M${f(x - rx)} ${f(y)} a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0 a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0 Z` +
    `M${f(x - ix)} ${f(y)} a${f(ix)} ${f(iy)} 0 1 1 ${f(2 * ix)} 0 a${f(ix)} ${f(iy)} 0 1 1 ${f(-2 * ix)} 0 Z`
  )
}

/** geschwungenes Drachenbein als Fläche, von (x0, y0) am Boden nach (x1, y1), dick `t` */
function dragonLeg(x0: number, y0: number, x1: number, y1: number, t: number, bend: number): string {
  const mx = (x0 + x1) / 2 + bend
  const my = (y0 + y1) / 2
  return `M${f(x0 - t)} ${f(y0)} Q${f(mx - t)} ${f(my)} ${f(x1 - t * 0.4)} ${f(y1)} L${f(x1 + t * 0.4)} ${f(y1)} Q${f(mx + t)} ${f(my)} ${f(x0 + t)} ${f(y0)} Z`
}

/** Armillarsphäre (浑仪): Meridianring, Äquator, schräger Ring, Achse, von vier Drachen getragen, auf Steinsockel */
function armillary(x: number, y: number, s: number): { bronze: string; lines: string; base: string } {
  const R = s * 0.32
  const cy = y - s * 0.62
  const t = s * 0.035
  let bronze = ringD(x, cy, R, R, t) + ringD(x, cy, R, R * 0.28, t * 0.8) + ringD(x, cy, R * 0.3, R, t * 0.8)
  bronze += dragonLeg(x - s * 0.3, y - s * 0.06, x - R * 0.55, cy + R * 0.82, t * 1.2, -s * 0.08) + dragonLeg(x + s * 0.3, y - s * 0.06, x + R * 0.55, cy + R * 0.82, t * 1.2, s * 0.08)
  bronze += dragonLeg(x - s * 0.12, y - s * 0.06, x - R * 0.2, cy + R * 0.98, t, -s * 0.03) + dragonLeg(x + s * 0.12, y - s * 0.06, x + R * 0.2, cy + R * 0.98, t, s * 0.03)
  const lines = `M${f(x - R * 0.78)} ${f(cy + R * 0.78)} L${f(x + R * 0.78)} ${f(cy - R * 0.78)}` + circle(x, cy, R * 0.12)
  const base = rect(x - s * 0.38, y - s * 0.06, s * 0.76, s * 0.06)
  return { bronze, lines, base }
}

/** Himmelsglobus (天体仪): Kugel mit Sternbildpunkten im Horizontring, vier Beine */
function celestialGlobe(x: number, y: number, s: number, r: () => number): { bronze: string; globe: string; dots: string; base: string } {
  const R = s * 0.26
  const cy = y - s * 0.58
  const t = s * 0.03
  let bronze = ringD(x, cy, R * 1.25, R * 0.3, t) + ringD(x, cy, R * 1.12, R * 1.12, t * 0.8)
  for (const d of [-1, -0.4, 0.4, 1]) bronze += dragonLeg(x + d * s * 0.3, y - s * 0.06, x + d * R * 1.1, cy + R * 0.25, t, d * s * 0.04)
  let dots = ''
  for (let k = 0; k < 9; k++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * R * 0.8
    dots += circle(x + Math.cos(a) * d, cy + Math.sin(a) * d, s * 0.012)
  }
  return { bronze, globe: circle(x, cy, R), dots, base: rect(x - s * 0.36, y - s * 0.06, s * 0.72, s * 0.06) }
}

/** Quadrant (象限仪): Viertelkreis im Rahmen, auf einer Säule mit Querbalken, ein Visierstab */
function quadrant(x: number, y: number, s: number): { bronze: string; lines: string; base: string } {
  const R = s * 0.62
  const ox = x - s * 0.26
  const oy = y - s * 0.3
  const t = s * 0.035
  let bronze = `M${f(ox)} ${f(oy)} V${f(oy - R)} A${f(R)} ${f(R)} 0 0 1 ${f(ox + R)} ${f(oy)} Z`
  bronze += `M${f(ox + t)} ${f(oy - t)} H${f(ox + R - t * 1.4)} A${f(R - t * 1.4)} ${f(R - t * 1.4)} 0 0 0 ${f(ox + t)} ${f(oy - R + t * 1.4)} Z`
  bronze += rect(x - t * 0.8, oy, t * 1.6, y - s * 0.06 - oy) + dragonLeg(x - s * 0.2, y - s * 0.06, x - t, oy + s * 0.12, t * 0.8, -s * 0.04) + dragonLeg(x + s * 0.2, y - s * 0.06, x + t, oy + s * 0.12, t * 0.8, s * 0.04)
  const lines = `M${f(ox)} ${f(oy)} L${f(ox + R * 0.62)} ${f(oy - R * 0.78)}` + `M${f(ox)} ${f(oy)} L${f(ox + R * 0.9)} ${f(oy - R * 0.42)}`
  return { bronze, lines, base: rect(x - s * 0.26, y - s * 0.06, s * 0.52, s * 0.06) }
}

/** Azimut-Instrument (地平经仪): großer senkrechter Ring unter einem Bogen aus zwei Drachen, Horizontring am Boden */
function azimuth(x: number, y: number, s: number): { bronze: string; lines: string; base: string } {
  const R = s * 0.34
  const cy = y - s * 0.56
  const t = s * 0.035
  let bronze = ringD(x, cy, R, R, t) + ringD(x, y - s * 0.12, s * 0.42, s * 0.05, t * 0.8)
  bronze += `M${f(x - s * 0.42)} ${f(y - s * 0.1)} Q${f(x - s * 0.52)} ${f(cy - R * 1.5)} ${f(x)} ${f(cy - R * 1.3)} Q${f(x + s * 0.52)} ${f(cy - R * 1.5)} ${f(x + s * 0.42)} ${f(y - s * 0.1)} L${f(x + s * 0.42 - t)} ${f(y - s * 0.1)} Q${f(x + s * 0.48 - t)} ${f(cy - R * 1.36)} ${f(x)} ${f(cy - R * 1.3 + t)} Q${f(x - s * 0.48 + t)} ${f(cy - R * 1.36)} ${f(x - s * 0.42 + t)} ${f(y - s * 0.1)} Z`
  bronze += rect(x - t * 0.5, cy - R * 1.3, t, R * 0.3)
  const lines = `M${f(x)} ${f(cy - R)} V${f(cy + R)} M${f(x - R)} ${f(cy)} H${f(x + R)}`
  return { bronze, lines, base: rect(x - s * 0.44, y - s * 0.06, s * 0.88, s * 0.06) }
}

/** Sextant (纪限仪): Kreisausschnitt von sechzig Grad mit Speichen, auf einer gebogenen Säule */
function sextant(x: number, y: number, s: number): { bronze: string; lines: string; base: string } {
  const R = s * 0.6
  const ox = x
  const oy = y - s * 0.95
  const a0 = Math.PI * 0.5 - Math.PI / 6
  const a1 = Math.PI * 0.5 + Math.PI / 6
  const t = s * 0.035
  const P = (a: number, rr: number) => `${f(ox + Math.cos(a) * rr)} ${f(oy + Math.sin(a) * rr)}`
  let bronze = `M${P(a0, R)} A${f(R)} ${f(R)} 0 0 1 ${P(a1, R)} L${P(a1, R - t * 1.6)} A${f(R - t * 1.6)} ${f(R - t * 1.6)} 0 0 0 ${P(a0, R - t * 1.6)} Z`
  bronze += dragonLeg(x - s * 0.05, y - s * 0.06, x, oy + R * 0.86, t * 1.1, -s * 0.1)
  bronze += dragonLeg(x - s * 0.22, y - s * 0.06, x - s * 0.04, oy + R * 0.6, t * 0.8, -s * 0.06) + dragonLeg(x + s * 0.18, y - s * 0.06, x + s * 0.03, oy + R * 0.6, t * 0.8, s * 0.06)
  const lines = `M${f(ox)} ${f(oy)} L${P(a0, R)} M${f(ox)} ${f(oy)} L${P(a1, R)} M${f(ox)} ${f(oy)} L${P(Math.PI * 0.5, R)}` + circle(ox, oy, s * 0.02)
  return { bronze, lines, base: rect(x - s * 0.26, y - s * 0.06, s * 0.52, s * 0.06) }
}

/** Pfeilturm an der Südostecke der Stadtmauer (东南角楼): Ziegelkörper mit Reihen kleiner Schießscharten, doppeltes Dach */
function arrowTower(b: Bag, cx: number, y: number, w: number, H: number) {
  const h = w * 0.36
  const x = cx - w / 2
  put(b, 'arch-far', rect(x, y - h, w, h))
  let slits = ''
  for (let row = 0; row < 4; row++)
    for (let k = 0; k < 12; k++) slits += rect(x + w * (0.05 + k * 0.08), y - h + h * (0.12 + row * 0.22), w * 0.025, h * 0.1)
  put(b, 'wall', slits)
  put(b, 'roof', rect(x - w * 0.02, y - h - H * 0.006, w * 1.04, H * 0.008))
  put(b, 'roof', roof(cx, y - h + 1, w * 1.12, w * 0.12))
  put(b, 'arch-far', rect(cx - w * 0.36, y - h - w * 0.2, w * 0.72, w * 0.1))
  put(b, 'accent', rect(cx - w * 0.36, y - h - w * 0.2, w * 0.72, w * 0.012))
  put(b, 'roof', roof(cx, y - h - w * 0.2 + 1, w * 0.9, w * 0.13))
}

/** Planetarium: flacher Bau mit Säulengang, darüber die weiße Kuppel mit Rippen und kleiner Laterne */
function domeHall(b: Bag, cx: number, y: number, w: number, H: number) {
  const x = cx - w / 2
  const bh = H * 0.05
  put(b, 'arch-far', rect(x, y - bh, w, bh))
  let cols = ''
  for (let k = 0; k <= 8; k++) cols += rect(x + w * 0.05 + (k * w * 0.9) / 8 - 1, y - bh * 0.85, 2, bh * 0.85)
  put(b, 'roof', cols + rect(x - H * 0.004, y - bh - H * 0.006, w + H * 0.008, H * 0.008))
  put(b, 'glow', rect(cx - w * 0.08, y - bh * 0.7, w * 0.16, bh * 0.7))
  const R = w * 0.34
  const dy = y - bh - H * 0.006
  put(b, 'wall', `M${f(cx - R)} ${f(dy)} A${f(R)} ${f(R * 0.9)} 0 0 1 ${f(cx + R)} ${f(dy)} Z`)
  let ribs = ''
  for (const k of [-0.6, -0.25, 0.25, 0.6]) ribs += `M${f(cx + k * R)} ${f(dy)} Q${f(cx + k * R * 0.6)} ${f(dy - R * 0.85)} ${f(cx)} ${f(dy - R * 0.9)}`
  put(b, 'twig', ribs + `M${f(cx - R * 0.9)} ${f(dy - R * 0.4)} Q${f(cx)} ${f(dy - R * 0.55)} ${f(cx + R * 0.9)} ${f(dy - R * 0.4)}`)
  put(b, 'roof', rect(cx - R * 0.12, dy - R * 1.02, R * 0.24, R * 0.12) + roof(cx, dy - R * 1.02 + 1, R * 0.36, R * 0.12))
}

/** Institutsbau mit Fensterreihen, einzelnen hellen Fenstern, Schild am Dach und einer Radioantenne (Parabolschüssel) */
function instituteBlock(b: Bag, x: number, y: number, w: number, h: number, H: number, r: () => number) {
  put(b, 'arch-far', rect(x, y - h, w, h))
  put(b, 'wall', windowRows(x + H * 0.008, y - h + H * 0.01, w - H * 0.016, h - H * 0.04, H))
  let lit = ''
  for (let q = 0; q < 3; q++) if (r() < 0.7) lit += rect(x + H * 0.01 + r() * (w - H * 0.03), y - h + H * 0.012 + r() * (h - H * 0.06), H * 0.012, H * 0.008)
  put(b, 'glow', lit + rect(x + w * 0.38, y - H * 0.03, w * 0.24, H * 0.03))
  put(b, 'roof', rect(x - H * 0.004, y - h - H * 0.006, w + H * 0.008, H * 0.008) + rect(x + w * 0.34, y - H * 0.036, w * 0.32, H * 0.006))
  put(b, 'accent', rect(x + w * 0.15, y - h - H * 0.024, w * 0.4, H * 0.018))
  const dx = x + w * 0.78
  const dy2 = y - h - H * 0.03
  put(b, 'ink', `M${f(dx)} ${f(y - h)} V${f(dy2)} M${f(dx - H * 0.012)} ${f(y - h)} L${f(dx)} ${f(dy2 + H * 0.01)} L${f(dx + H * 0.012)} ${f(y - h)}`)
  put(b, 'wall', `M${f(dx - H * 0.028)} ${f(dy2 - H * 0.016)} Q${f(dx)} ${f(dy2 + H * 0.016)} ${f(dx + H * 0.03)} ${f(dy2 - H * 0.03)} Z`)
}

/**
 * Halle im Garten der Sternwarte: rote Säulen, Gitterfenster, Walmdach mit Rinnenziegeln, Stufen davor; mit `tiers` ein
 * zweites, kleineres Dach darüber (重檐), damit nebeneinander nie dieselbe Halle steht
 */
function gardenHall(b: Bag, cx: number, y: number, w: number, h: number, tiers = false) {
  const x = cx - w / 2
  put(b, 'arch', rect(x - h * 0.08, y - h * 0.12, w + h * 0.16, h * 0.12))
  put(b, 'arch-far', rect(x, y - h, w, h * 0.88))
  let cols = ''
  for (let k = 0; k <= 4; k++) cols += rect(x + (k * (w - h * 0.07)) / 4, y - h, h * 0.07, h * 0.88)
  put(b, 'accent', cols)
  let lat = ''
  for (let k = 0; k < 4; k++) {
    const wx = x + (k * (w - h * 0.07)) / 4 + h * 0.12
    const ww = (w - h * 0.07) / 4 - h * 0.17
    put(b, 'wall', rect(wx, y - h * 0.8, ww, h * 0.5))
    for (let q = 1; q < 4; q++) lat += `M${f(wx + (q * ww) / 4)} ${f(y - h * 0.8)} v${f(h * 0.5)}`
  }
  put(b, 'twig', lat)
  put(b, 'roof', roof(cx, y - h + 1, w * 1.3, h * 0.62))
  let rows = ''
  for (let tx = x - w * 0.05; tx < x + w * 1.05; tx += h * 0.09) rows += `M${f(tx)} ${f(y - h - h * 0.55)} L${f(tx + (tx - cx) * 0.12)} ${f(y - h - h * 0.08)}`
  put(b, 'twig', rows)
  if (tiers) {
    put(b, 'arch-far', rect(cx - w * 0.3, y - h * 1.95, w * 0.6, h * 0.5))
    put(b, 'accent', rect(cx - w * 0.3, y - h * 1.95, h * 0.06, h * 0.5) + rect(cx + w * 0.3 - h * 0.06, y - h * 1.95, h * 0.06, h * 0.5))
    put(b, 'roof', roof(cx, y - h * 1.95 + 1, w * 0.85, h * 0.5))
    put(b, 'inkfill', rect(cx - w * 0.22, y - h * 2.48, w * 0.44, h * 0.07))
  } else put(b, 'inkfill', rect(cx - w * 0.36, y - h - h * 0.66, w * 0.72, h * 0.08))
}

/**
 * Der Turm der Alten Sternwarte, das Hauptmotiv der Rolle: hoher Ziegelturm der Stadtmauer mit Zinnen, Treppenhaus an der
 * Seite, oben groß die Bronze-Instrumente auf Steinsockeln (Armillarsphäre, Himmelsglobus, Quadrant, Azimut-Instrument,
 * Sextant) und ein paar Besucher
 */
function observatory(b: Bag, cx: number, y: number, H: number, r: () => number): { left: number; right: number } {
  const tw = H * 0.62
  const th = H * 0.19
  const tx = cx - tw / 2
  const top = y - th
  put(b, 'arch', rect(tx, top, tw, th) + `M${f(tx - H * 0.012)} ${f(y)} L${f(tx)} ${f(top)} H${f(tx + tw)} L${f(tx + tw + H * 0.012)} ${f(y)} Z`)
  let tm = ''
  for (let x = tx; x < tx + tw - H * 0.01; x += H * 0.03) tm += rect(x, top - H * 0.016, H * 0.018, H * 0.016)
  put(b, 'arch', tm)
  let tc = ''
  for (let yy = top + H * 0.018; yy < y; yy += H * 0.018) tc += `M${f(tx - ((yy - top) / th) * H * 0.012)} ${f(yy)} H${f(tx + tw + ((yy - top) / th) * H * 0.012)}`
  put(b, 'farline', tc)
  // Treppenhaus mit kleinem Dach rechts am Turm
  const sx = tx + tw + H * 0.012
  put(b, 'arch-far', rect(sx, y - th * 0.6, H * 0.1, th * 0.6))
  put(b, 'roof', roof(sx + H * 0.05, y - th * 0.6 + 1, H * 0.14, H * 0.045))
  put(b, 'inkfill', rect(sx + H * 0.035, y - th * 0.36, H * 0.03, th * 0.36))
  // die Instrumente
  const s = H * 0.19
  const at = (u: number) => tx + tw * u
  const ins = [armillary(at(0.13), top, s), celestialGlobe(at(0.33), top, s * 0.85, r), quadrant(at(0.52), top, s * 0.9), azimuth(at(0.72), top, s), sextant(at(0.9), top, s * 0.9)]
  for (const i of ins) {
    put(b, 'roof', i.bronze)
    put(b, 'inkfill', i.base)
    if ('lines' in i) put(b, 'ink', i.lines)
    if ('globe' in i) {
      put(b, 'arch', i.globe)
      put(b, 'glow', i.dots)
    }
  }
  for (const [u, d] of [[0.23, 1], [0.62, -1], [0.81, 1]] as const) {
    const fg = figure(at(u), top, H * 0.06, d, 'schau')
    put(b, 'ink', fg.body)
    put(b, 'inkfill', fg.head)
  }
  return { left: tx - H * 0.03, right: sx + H * 0.12 }
}

/** Wasserrakete aus einer Flasche: Körper, Spitze, Flossen */
function bottleRocket(x: number, y: number, s: number, a: number): { body: string; tip: string } {
  const ca = Math.cos(a)
  const sa = Math.sin(a)
  const P = (u: number, v: number) => `${f(x + u * ca - v * sa)} ${f(y + u * sa + v * ca)}`
  const body = `M${P(0, -s * 0.09)} L${P(s * 0.75, -s * 0.09)} L${P(s * 0.75, s * 0.09)} L${P(0, s * 0.09)} Z`
  const tip = `M${P(s * 0.75, -s * 0.09)} L${P(s, 0)} L${P(s * 0.75, s * 0.09)} Z M${P(0, -s * 0.09)} L${P(-s * 0.1, -s * 0.2)} L${P(s * 0.15, -s * 0.09)} Z M${P(0, s * 0.09)} L${P(-s * 0.1, s * 0.2)} L${P(s * 0.15, s * 0.09)} Z`
  return { body, tip }
}

/**
 * HSK 5, Rolle 24, Ein Experiment mit Pauls Kindern: Oktober an der Alten Sternwarte. In der Mitte der Turm der alten
 * Stadtmauer mit den großen Bronze-Instrumenten. Die Mauer läuft nach beiden Seiten weiter; hinter ihr im Wechsel die
 * Hallen des Gartens, Bürohäuser von Jianguomen und Baumgruppen, vor ihr Kiefern, Zypressen und Schnurbäume. Unten
 * startet eine Wasserrakete, ein Kind hält den Kompass
 */
function sternwarte(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.75 + r() * 80, 0.08)
  for (let x = 300 + r() * 300; x < W - 200; x += 900 + r() * 400) add(out, 'bird', geese(x, H * (0.1 + r() * 0.06), 5))
  const y0 = H * 0.48
  const ox = between(c, W * 0.5)
  // blass dahinter die Stadt: niedrige Häuser, vereinzelt ein schmaler Turm
  let farD = ''
  for (let x = -10 + r() * 30; x < W; ) {
    const tall = r() < 0.2 && Math.abs(x - ox) > H * 0.5
    const w = H * (tall ? 0.06 : 0.1 + r() * 0.1)
    const h = H * (tall ? 0.24 + r() * 0.06 : 0.12 + r() * 0.04)
    farD += rect(x, y0 - h, w, h)
    x += w + H * (0.01 + r() * 0.05)
  }
  add(out, 'far', farD)
  const b: Bag = {}
  const bk: Bag = {}
  const obs = observatory(b, ox, y0, H, r)
  // der Pfeilturm auf der Mauer, auf der Seite mit mehr Platz
  const mh = H * 0.07
  const tw = H * 0.4
  let tx = between(c, ox > W / 2 ? W * 0.16 : W * 0.84)
  if (Math.abs(tx - ox) < H * 1.1 || tx < tw * 0.6 || tx > W - tw * 0.6) tx = -1e6
  // hinter der Mauer im Wechsel: Hallen des Gartens, Planetarium, Institute mit Antennen, Baumgruppen
  const kinds = [0, 1, 2, 3, 0, 2, 1, 3, 2]
  let gi = Math.floor(r() * kinds.length)
  let halls = 0
  let domes = 0
  for (let x = 10 + r() * 30; x < W; gi++) {
    if (x > obs.left - H * 0.3 && x < obs.right + H * 0.05) {
      x = obs.right + H * 0.05 + 1
      continue
    }
    if (x > tx - tw * 0.75 && x < tx + tw * 0.6) {
      x = tx + tw * 0.6 + 1
      continue
    }
    let kind = kinds[gi % kinds.length]
    // das Planetarium nur einmal
    if (kind === 1 && domes++ > 0) kind = kinds[(gi + 1) % kinds.length] === 3 ? 0 : 3
    if (kind === 0) {
      const tiers = halls++ % 2 === 1
      const w = H * (tiers ? 0.2 + r() * 0.04 : 0.26 + r() * 0.06)
      gardenHall(bk, x + w / 2, y0 - mh * 0.6, w, H * (tiers ? 0.075 : 0.085), tiers)
      x += w + H * 0.04
    } else if (kind === 1) {
      const w = H * (0.3 + r() * 0.04)
      domeHall(bk, x + w / 2, y0 - mh, w, H)
      x += w + H * 0.02
    } else if (kind === 3) {
      const w = H * (0.14 + r() * 0.04)
      instituteBlock(bk, x, y0 - mh, w, H * (0.16 + r() * 0.06), H, r)
      x += w + H * 0.02
    } else {
      gapTrees(bk, x + H * 0.03, y0 - mh, 2, H, r, (k) => (k === 0 ? 'sophora' : 'kiefer'))
      x += H * 0.16
    }
    x += H * (0.08 + r() * 0.08)
  }
  flush(c, bk, ['arch', 'arch-far', 'accent', 'wall', 'twig', 'roof', 'inkfill', 'glow', 'ink', 'leaf'])
  // die Stadtmauer nach beiden Seiten, mit Zinnen und Ziegellagen
  const wall: Bag = {}
  let merl = ''
  for (let x = -20; x < W + 20; x += H * 0.03) if (x < obs.left || x > obs.right) merl += rect(x, y0 - mh - H * 0.012, H * 0.018, H * 0.012)
  put(wall, 'arch-far', rect(-20, y0 - mh, W + 40, mh) + merl)
  let courses = ''
  for (let yy = y0 - mh + H * 0.015; yy < y0; yy += H * 0.015) courses += `M-20 ${f(yy)} H${f(W + 20)}`
  put(wall, 'farline', courses)
  flush(c, wall, ['arch-far', 'farline'])
  if (tx > -1e5) {
    const at: Bag = {}
    arrowTower(at, tx, y0 - mh - H * 0.012, tw, H)
    flush(c, at, ['arch-far', 'wall', 'accent', 'roof'])
  }
  // vor der Mauer Bäume in Gruppen, nie zweimal dieselbe Folge
  const seq: ('kiefer' | 'zypresse' | 'sophora' | 'platane')[] = ['kiefer', 'zypresse', 'sophora', 'kiefer', 'platane', 'zypresse']
  const fr: Bag = {}
  let ti = 0
  for (let x = 30 + r() * 40; x < W; ti++) {
    if (x > obs.left - H * 0.1 && x < obs.right) {
      x = obs.right + 1
      continue
    }
    if (x > tx - tw * 0.6 && x < tx + tw * 0.5) {
      x = tx + tw * 0.5 + 1
      continue
    }
    const n = 1 + (ti % 3)
    gapTrees(fr, x, y0 + H * 0.004, n, H, r, (k) => seq[(ti + k) % seq.length])
    x += n * H * 0.08 + H * (0.22 + r() * 0.16)
  }
  flush(c, fr, ['ink', 'inkfill', 'leaf'])
  flush(c, b, ['arch-far', 'arch', 'farline', 'roof', 'inkfill', 'ink', 'glow'])
  lowLand(c, 0.45, 'wiese')
  const Y = H * 0.975
  lowSpots(c, 150 + r() * 60, 175, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 2, 3, 4], [3, 4, 2])
    if (k === 0) {
      // Wasserrakete: Startrampe, die Rakete steigt mit einem Bogen aus Wasser, Kinder jubeln
      add(out, 'ink', `M${f(x - H * 0.03)} ${f(Y)} L${f(x)} ${f(Y - H * 0.04)} L${f(x + H * 0.03)} ${f(Y)} M${f(x)} ${f(Y - H * 0.04)} L${f(x + H * 0.08)} ${f(Y - H * 0.01)} L${f(x + H * 0.08)} ${f(Y)}`)
      const rk = bottleRocket(x + H * 0.06, Y - H * 0.2, H * 0.07, -1.25)
      add(out, 'wall', rk.body)
      add(out, 'accent', rk.tip)
      add(out, 'ripple', `M${f(x)} ${f(Y - H * 0.045)} Q${f(x + H * 0.02)} ${f(Y - H * 0.14)} ${f(x + H * 0.06)} ${f(Y - H * 0.195)} M${f(x - H * 0.01)} ${f(Y - H * 0.05)} q${f(-H * 0.02)} ${f(-H * 0.04)} ${f(-H * 0.01)} ${f(-H * 0.08)}`)
      person(c, x - H * 0.11, H * 0.08, 1, 'jubel')
      person(c, x + H * 0.16, H * 0.09, -1, 'jubel')
    } else if (k === 1) {
      // Paul pumpt, ein Kind hält die Flasche
      const fg = figure(x, Y, H * 0.13, 1, 'schieb')
      add(out, 'ink', fg.body + `M${f(fg.hand.x)} ${f(fg.hand.y)} V${f(Y)} M${f(fg.hand.x - H * 0.015)} ${f(fg.hand.y)} h${f(H * 0.03)}`)
      add(out, 'inkfill', fg.head)
      add(out, 'ink', `M${f(fg.hand.x)} ${f(Y - H * 0.005)} Q${f(fg.hand.x + H * 0.04)} ${f(Y)} ${f(fg.hand.x + H * 0.07)} ${f(Y - H * 0.03)}`)
      const kh = person(c, x + H * 0.13, H * 0.08, -1, 'trag')
      const rk = bottleRocket(kh.x - H * 0.02, kh.y, H * 0.06, -Math.PI / 2)
      add(out, 'wall', rk.body)
      add(out, 'accent', rk.tip)
    } else if (k === 2) {
      // ein Kind mit Kompass, ein anderes zeigt die Richtung
      const hand = person(c, x - H * 0.04, H * 0.09, 1, 'trag')
      add(out, 'wall', circle(hand.x + H * 0.008, hand.y - H * 0.004, H * 0.014))
      add(out, 'accent', `M${f(hand.x + H * 0.008)} ${f(hand.y - H * 0.016)} l${f(H * 0.004)} ${f(H * 0.012)} h${f(-H * 0.008)} Z`)
      person(c, x + H * 0.06, H * 0.085, 1, 'schau')
    } else if (k === 3) {
      // Sonnenuhr auf dem Sockel, eine Mutter mit Kind schaut
      add(out, 'arch', rect(x - H * 0.015, Y - H * 0.06, H * 0.03, H * 0.06))
      add(out, 'wall', `M${f(x - H * 0.05)} ${f(Y - H * 0.06)} L${f(x + H * 0.04)} ${f(Y - H * 0.11)} L${f(x + H * 0.05)} ${f(Y - H * 0.095)} L${f(x - H * 0.04)} ${f(Y - H * 0.045)} Z`)
      add(out, 'ink', `M${f(x)} ${f(Y - H * 0.078)} l${f(H * 0.012)} ${f(-H * 0.03)}`)
      person(c, x + H * 0.11, H * 0.12, -1, 'schau')
      person(c, x + H * 0.17, H * 0.08, -1, 'steh')
    } else {
      // Fernrohr auf dem Stativ, ein Kind schaut hinein
      add(out, 'ink', `M${f(x)} ${f(Y - H * 0.07)} L${f(x - H * 0.03)} ${f(Y)} M${f(x)} ${f(Y - H * 0.07)} L${f(x + H * 0.03)} ${f(Y)}`)
      add(out, 'inkfill', `M${f(x - H * 0.04)} ${f(Y - H * 0.06)} L${f(x + H * 0.04)} ${f(Y - H * 0.1)} l${f(H * 0.005)} ${f(H * 0.012)} L${f(x - H * 0.035)} ${f(Y - H * 0.05)} Z`)
      person(c, x - H * 0.07, H * 0.08, 1, 'schau')
    }
  })
  edgeTrees(c, (x, h) => {
    const p = pine(x, H * 0.975, h * 0.5, r, x < c.W / 2 ? 1 : -1)
    add(out, 'ink', p.trunk)
    add(out, 'inkfill', p.pads)
  })
}

export const DRAW_HSK5_3: Record<Scene, (c: Ctx) => void> = {
  nachtmarkt,
  tonkrieger,
  dunhuang,
  dampfkoerbe,
  liulichang,
  tauben,
  marathon,
  sternwarte,
}

/* -------------------------------------------------------------- kleine Bilder -------------------------------------------------------------- */

/** Klassen der großen Landschaft ohne Regel im kleinen Bild: umgesetzt, oder (leer) weggelassen, weil feine Linien dort zu dick werden */
const MINI_OF: Partial<Record<InkClass, InkClass | ''>> = {
  'arch-far': 'arch',
  far2: 'far',
  mid: 'far',
  leaf: 'far',
  cloud: 'mist',
  bird: 'ink',
  dusk: 'glow',
  flake: 'snow',
  farline: '',
  twig: '',
  ripple: '',
  rain: '',
}

/** fester Zufall fürs kleine Bild: immer dieselbe Folge, damit Kronen aus vielen Blättern nicht auf einen Punkt fallen */
function miniRng(seed: number): () => number {
  let s = seed
  return () => (s = (s * 9301 + 49297) % 233280) / 233280
}

/** zeichnet einen Sammeltopf der großen Helfer ins kleine Bild */
function toMini(k: MiniKit, b: Bag, order: InkClass[]) {
  for (const c of order) {
    const d = b[c]
    const m = MINI_OF[c] ?? c
    if (d && m) add(k.out, m, d)
  }
}

/** Kleines Bild der Rollen 17–24 für „Alle Rollen“: das Hauptmotiv der großen Landschaft mit seinen Nachbarn; false, wenn `kind` nicht hierher gehört */
export function miniHsk5_3(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  const one = () => 0.5
  const y = H * 0.84
  switch (kind as Scene) {
    case 'nachtmarkt': {
      // das Tor der Marktstraße mit Laternen, darin die leuchtende Gasse; links und rechts Läden mit Laternen
      add(out, 'moon', circle(105, 5.5, 2.6))
      add(out, 'star', circle(8, 4, 0.6) + circle(44, 3, 0.5) + circle(72, 4.5, 0.6) + circle(90, 2.5, 0.5))
      const b: Bag = {}
      nightShop(b, 1, y, 9, 26, 3, 72, one)
      nightShop(b, 11.5, y, 15, 17, 0, 72, one)
      nightShop(b, 84, y, 13, 22, 1, 72, one)
      nightShop(b, 98.5, y, 14, 14, 2, 72, one)
      toMini(k, b, ['halo', 'arch-far', 'arch', 'glow', 'wall', 'roof', 'inkfill', 'accent'])
      const gx = 55
      const gw = 36
      const gh = 27
      add(out, 'halo', `M${f(gx - gw * 0.43)} ${f(y)} V${f(y - gh * 0.4)} Q${f(gx - gw * 0.43)} ${f(y - gh * 0.78)} ${f(gx)} ${f(y - gh * 0.78)} Q${f(gx + gw * 0.43)} ${f(y - gh * 0.78)} ${f(gx + gw * 0.43)} ${f(y - gh * 0.4)} V${f(y)} Z`)
      const g: Bag = {}
      for (let q = 0; q < 3; q++) {
        const s = stall(gx - 14 + q * 10, y - 0.5, 8)
        put(g, 'ink', s.frame)
        put(g, q % 2 ? 'glow' : 'accent', s.stripes)
      }
      for (let q = 0; q < 6; q++) {
        const fg = figure(gx - 12 + q * 4.8, y + 0.4, 6.5, q % 3 ? 1 : -1, q % 2 ? 'geh' : 'steh')
        put(g, 'ink', fg.body)
        put(g, 'inkfill', fg.head)
      }
      const gt = marketGate(gx, y, gw, gh)
      put(g, 'accent', gt.red)
      put(g, 'roof', gt.roofD)
      put(g, 'inkfill', gt.base)
      put(g, 'glow', gt.sign)
      for (let q = 0; q < 5; q++) {
        const l = hangLantern(gx - gw * 0.32 + q * gw * 0.16, y - gh * 0.77, 1.8)
        put(g, 'accent', l.red)
        put(g, 'glow', l.gold)
      }
      toMini(k, g, ['ink', 'inkfill', 'roof', 'accent', 'glow'])
      ground(0.84)
      return true
    }
    case 'tonkrieger': {
      // die Halle über Grube 1: Stahlgewölbe, darunter drei Reihen Krieger; rechts ein Haus mit halbem Dach und ein Granatapfelbaum
      hills2(0.62, 'sanft', 0.3, [50, 70], [-8, 6])
      const x0 = 2
      const x1 = 66
      const hx = (x0 + x1) / 2
      const wallH = 9
      const crown = y - 31
      const arcY = (x: number) => {
        const u = (x - hx) / ((x1 - x0) / 2)
        return y - wallH - (1 - u * u) * (y - wallH - crown)
      }
      let inside = `M${f(x0)} ${f(y)}`
      let band = `M${f(x0 - 0.8)} ${f(arcY(x0))}`
      for (let q = 0; q <= 32; q++) {
        const x = x0 + (q / 32) * (x1 - x0)
        inside += ` L${f(x)} ${f(arcY(x))}`
        band += ` L${f(x)} ${f(arcY(x) - 2.2)}`
      }
      inside += ` L${f(x1)} ${f(y)} Z`
      band += ` L${f(x1 + 0.8)} ${f(arcY(x1))}`
      for (let q = 32; q >= 0; q--) {
        const x = x0 + (q / 32) * (x1 - x0)
        band += ` L${f(x)} ${f(arcY(x))}`
      }
      add(out, 'far', inside)
      add(out, 'arch', band + ' Z' + rect(x0 - 0.8, y - wallH, 2, wallH) + rect(x1 - 1.2, y - wallH, 2, wallH))
      let lamps = ''
      for (const u of [0.2, 0.4, 0.6, 0.8]) lamps += circle(x0 + u * (x1 - x0), arcY(x0 + u * (x1 - x0)) + 4.5, 0.8)
      add(out, 'glow', lamps)
      let bodies = ''
      let heads = ''
      let ridges = ''
      for (const [row, s] of [
        [2, 7.5],
        [1, 9],
        [0, 10.5],
      ] as [number, number][]) {
        const ry = y - 1 - row * 4.2
        ridges += rect(x0 + 2, ry - s * 0.45, x1 - x0 - 4, s * 0.45)
        for (let wx = x0 + 4.5 + (row % 2) * s * 0.2; wx < x1 - 3; wx += s * 0.42) {
          const w = warrior(wx, ry, s)
          bodies += w.body
          heads += w.head
        }
      }
      add(out, 'ground', ridges)
      add(out, 'arch', bodies)
      add(out, 'inkfill', heads)
      const b: Bag = {}
      guanzhongHouse(b, 70, y, 18, 12, true, 0, 64)
      pomTree(b, 100, y, 26, one)
      toMini(k, b, ['arch-far', 'wall', 'arch', 'roof', 'inkfill', 'ink', 'leaf', 'accent', 'glow'])
      ground(0.84)
      return true
    }
    case 'dunhuang': {
      // Milchstraße, links die Düne mit der Karawane und das Camp, rechts die Felswand von Mogao mit dem neunstöckigen Bau
      let st = ''
      for (let q = 0; q < 46; q++) {
        const x = (q * 37) % 112
        st += circle(x + (q % 3), 4 + 5 * Math.sin(x * 0.05) + ((q * 7) % 5) - 2, 0.35 + (q % 3) * 0.12)
      }
      add(out, 'star', st)
      add(out, 'moon', crescent(10, 6, 2.6))
      const d = dune(24, y, 50, 21, 1)
      add(out, 'arch', d.body)
      let cb = ''
      let cl = ''
      for (let q = 0; q < 3; q++) {
        const p = d.at(0.42 + q * 0.17)
        const cm = camel(p.x, p.y + 0.3, 8, 1)
        cb += cm.body + (q !== 1 ? camelRider(p.x, p.y + 0.3, 8, 1) : '')
        cl += cm.legs
      }
      add(out, 'inkfill', cb)
      add(out, 'ink', cl)
      // zwei leuchtende Zelte am Fuß der Düne
      add(out, 'wall', `M2 ${f(y)} V${f(y - 3.4)} Q6 ${f(y - 7.6)} 10 ${f(y - 3.4)} V${f(y)} Z M12 ${f(y)} L16 ${f(y - 6.5)} L20 ${f(y)} Z`)
      add(out, 'glow', rect(5, y - 2.6, 2, 2.6) + `M15 ${f(y)} L16 ${f(y - 3)} L17 ${f(y)} Z`)
      add(out, 'halo', circle(11, y - 2, 6))
      // die Felswand mit Grottenreihen und Stegen
      const mx = 80
      const cw = 60
      const top = y - 21
      add(out, 'arch', `M${f(mx - cw / 2)} ${f(y)} L${f(mx - cw / 2 + 2)} ${f(top + 1)} L${f(mx + cw / 2 - 2)} ${f(top)} L${f(mx + cw / 2)} ${f(y)} Z`)
      let holes = ''
      let lit = ''
      let walks = ''
      for (let row = 0; row < 4; row++) {
        const yy = y - 3 - row * 4.6
        walks += rect(mx - cw / 2 + 3 + row, yy + 0.2, cw - 6 - row * 2, 0.5)
        let q = 0
        for (let x = mx - cw / 2 + 4 + row + (row % 2) * 1.6; x < mx + cw / 2 - 4 - row; x += 3.4, q++) {
          if (Math.abs(x - mx) < 8) continue
          const hole = `M${f(x - 1)} ${f(yy)} V${f(yy - 1.6)} A1 1 0 0 1 ${f(x + 1)} ${f(yy - 1.6)} V${f(yy)} Z`
          if ((q * 3 + row) % 11 === 4) lit += hole
          else holes += hole
        }
      }
      add(out, 'inkfill', holes)
      add(out, 'glow', lit)
      add(out, 'roof', walks)
      let red = ''
      let roofs = ''
      let win = ''
      let yy = y
      for (let q = 0; q < 7; q++) {
        const ww = 15 - q * 1.2
        const fh = q === 0 ? 4 : 2.9
        red += rect(mx - ww * 0.38, yy - fh, ww * 0.76, fh)
        roofs += roof(mx, yy - fh + 0.6, ww, 1.6)
        win += rect(mx - 0.6, yy - fh * 0.66, 1.2, fh * 0.36)
        yy -= fh
      }
      roofs += `M${f(mx - 4)} ${f(yy + 0.3)} L${f(mx)} ${f(yy - 4)} L${f(mx + 4)} ${f(yy + 0.3)} Z`
      add(out, 'accent', red)
      add(out, 'glow', win)
      add(out, 'roof', roofs)
      ground(0.84)
      return true
    }
    case 'dampfkoerbe': {
      // der Baozi-Laden mit dem hohen Korbturm vor der Tür, links das Gestell voller Körbe, rechts eine Nudelküche und die Weide
      add(out, 'far', cumulus(98, H * 0.5, 40, 18, one))
      const b: Bag = {}
      const fr: Bag = {}
      const shop = baoziShop(b, 52, y, 84)
      dryingFrame(fr, 3, y, 22, 24, 0)
      steamerTower(fr, shop.door - 7, y, 6, 8, 84)
      toMini(k, b, ['arch-far', 'roof', 'wall', 'arch', 'inkfill', 'accent', 'glow', 'snow', 'ink'])
      toMini(k, fr, ['ink', 'arch', 'inkfill', 'glow', 'wall'])
      const ln: Bag = {}
      laneShop(ln, 82, y, 15, 11, 2, 70)
      toMini(k, ln, ['arch-far', 'roof', 'glow', 'wall', 'arch', 'inkfill', 'accent', 'snow'])
      const w = summerWillow(105, y, 24, one)
      add(out, 'ink', w.trunk)
      add(out, 'far', w.crown)
      ground(0.84)
      return true
    }
    case 'liulichang': {
      // der Steg über die Straße mit Laternen und Namensband, links und rechts alte Läden mit bemalten Balken
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      const b: Bag = {}
      oldShop(b, 1, y, 20, 16, 2)
      oldShop(b, 90, y, 21, 17, 0)
      toMini(k, b, ['arch-far', 'leaf', 'wall', 'roof', 'arch', 'inkfill', 'accent', 'glow'])
      const sx0 = 38
      const sx1 = 74
      const dy = y - 14
      add(out, 'arch', rect(sx0, dy, sx1 - sx0, 2) + `M${f(sx0 - 14)} ${f(y)} L${f(sx0)} ${f(dy)} H${f(sx0 + 1.6)} L${f(sx0 - 12.5)} ${f(y)} Z` + `M${f(sx1 + 14)} ${f(y)} L${f(sx1)} ${f(dy)} H${f(sx1 - 1.6)} L${f(sx1 + 12.5)} ${f(y)} Z` + rect(sx0 + 1.5, dy, 1.4, y - dy) + rect(sx1 - 2.9, dy, 1.4, y - dy))
      let knobs = ''
      for (let x = sx0; x <= sx1 + 0.1; x += (sx1 - sx0) / 6) knobs += rect(x - 0.5, dy - 3, 1, 3) + circle(x, dy - 3.3, 0.7)
      add(out, 'roof', knobs)
      add(out, 'ink', `M${f(sx0 - 14)} ${f(y - 3)} L${f(sx0)} ${f(dy - 3)} H${f(sx1)} L${f(sx1 + 14)} ${f(y - 3)}`)
      add(out, 'accent', rect(50, dy + 0.3, 12, 1.6))
      add(out, 'glow', rect(51.5, dy + 0.7, 2.2, 0.9) + rect(55, dy + 0.7, 2.2, 0.9) + rect(58.5, dy + 0.7, 2.2, 0.9))
      let lr = ''
      let lg = ''
      for (const u of [0.12, 0.3, 0.7, 0.88]) {
        const l = hangLantern(sx0 + (sx1 - sx0) * u, dy + 3.2, 1.8)
        lr += l.red
        lg += l.gold
      }
      add(out, 'accent', lr)
      add(out, 'glow', lg)
      let wk = ''
      let wh = ''
      for (const [u, d] of [
        [0.22, 1],
        [0.5, -1],
        [0.76, 1],
      ] as const) {
        const fg = figure(sx0 + (sx1 - sx0) * u, dy, 6, d, 'geh')
        wk += fg.body
        wh += fg.head
      }
      add(out, 'ink', wk)
      add(out, 'inkfill', wh)
      add(out, 'arch', `M44 ${f(y)} v-2 l1.6 -1.6 h4.6 l1.4 1.6 h1 v2 Z M62 ${f(y)} v-2 l1.6 -1.6 h4.6 l1.4 1.6 h1 v2 Z`)
      ground(0.84)
      return true
    }
    case 'tauben': {
      // der Hof der Eltern mit Tor, Haupthaus und Taubenschlag, der Schwarm kreist um die Fahne; links ein Hofhaus, rechts Tor und Backsteinhaus
      const b: Bag = {}
      const tr: Bag = {}
      const yard = parentsYard(b, tr, 50, y, 58, one)
      tileRoofHouse(b, 1, y, 20, 10, one, 0)
      brickBlock(b, 94, y, 17, 16, 58)
      // die Bäume im Hof als runde Kronen mit Früchten (Jujube, Kaki); die feinen Äste der großen Bäume wären hier nur Gekritzel
      const rt = miniRng(5)
      let crowns = ''
      let fruit = ''
      let trunks = ''
      for (const [x, h] of [
        [yard.left + 6, 22],
        [yard.right - 10, 19],
      ] as const) {
        trunks += `M${f(x)} ${f(y - 6)} V${f(y - h * 0.5)}`
        for (let q = 0; q < 7; q++) {
          const a = Math.PI * (q / 6)
          crowns += circle(x - Math.cos(a) * h * 0.24, y - h * 0.62 - Math.sin(a) * h * 0.18, h * (0.13 + rt() * 0.04))
          fruit += circle(x - Math.cos(a) * h * 0.24 + (rt() - 0.5) * 2, y - h * 0.56 - Math.sin(a) * h * 0.18, 0.7)
        }
        crowns += circle(x, y - h * 0.7, h * 0.2)
      }
      add(out, 'ink', trunks)
      add(out, 'far', crowns)
      add(out, 'accent', fruit)
      toMini(k, b, ['arch-far', 'arch', 'wall', 'roof', 'inkfill', 'accent', 'glow', 'ink'])
      let dv = ''
      for (let q = 0; q < 10; q++) {
        const a = (q / 10) * Math.PI * 1.6
        dv += dove(yard.flag.x + Math.cos(a) * 22, 7 + Math.sin(a) * 4, 2.2, a)
      }
      add(out, 'ink', dv)
      ground(0.84)
      return true
    }
    case 'marathon': {
      // der rote Zielbogen mit der Uhr, Läufer laufen durch; links das Kaufhaus mit Uhrturm, rechts der Bau mit dem großen Dach, Ginkgos
      hills2(0.72, 'sanft', 0.46, [50, 70], [-8, 6])
      const b: Bag = {}
      departmentStore(b, 1, y - 1, 30, 13, 60)
      bigRoofHall(b, 80, y - 1, 31, 9, 60)
      toMini(k, b, ['arch-far', 'wall', 'roof', 'inkfill', 'ink', 'accent', 'glow'])
      const tr: Bag = {}
      const rg = miniRng(11)
      for (const x of [8, 26, 84, 103]) {
        const gk = ginkgo(x, y, 21, rg)
        put(tr, 'ink', gk.trunk)
        put(tr, 'glow', gk.crown)
      }
      flagLamp(tr, 33, y, 16)
      flagLamp(tr, 78, y, 16)
      toMini(k, tr, ['ink', 'glow', 'wall', 'accent'])
      const mx = 56
      const aw = 30
      const ah = 27
      const th = 3.6
      add(out, 'accent', `M${f(mx - aw / 2)} ${f(y)} V${f(y - ah * 0.6)} Q${f(mx - aw / 2)} ${f(y - ah)} ${f(mx)} ${f(y - ah)} Q${f(mx + aw / 2)} ${f(y - ah)} ${f(mx + aw / 2)} ${f(y - ah * 0.6)} V${f(y)} H${f(mx + aw / 2 - th)} V${f(y - ah * 0.6)} Q${f(mx + aw / 2 - th)} ${f(y - ah + th)} ${f(mx)} ${f(y - ah + th)} Q${f(mx - aw / 2 + th)} ${f(y - ah + th)} ${f(mx - aw / 2 + th)} ${f(y - ah * 0.6)} V${f(y)} Z`)
      add(out, 'inkfill', rect(mx - 7, y - ah - 4.6, 14, 4.4))
      add(out, 'glow', rect(mx - 5.8, y - ah - 3.8, 2, 2.8) + rect(mx - 3.4, y - ah - 3.8, 2, 2.8) + rect(mx + 1.4, y - ah - 3.8, 2, 2.8) + rect(mx + 3.8, y - ah - 3.8, 2, 2.8))
      add(out, 'wall', rect(mx - 8, y - ah * 0.8, 16, 2.6))
      let rb = ''
      let rh = ''
      for (let x = 36, q = 0; x < 76; x += 4.2, q++) {
        const rn = runner(x, y + 0.5, q % 2 ? 7.5 : 8.5, q)
        rb += rn.body
        rh += rn.head
      }
      add(out, 'ink', rb)
      add(out, 'inkfill', rh)
      ground(0.84)
      return true
    }
    case 'sternwarte': {
      // die Plattform auf der Stadtmauer mit den Bronzeinstrumenten, rechts der Pfeilturm, links das Planetarium
      const mh = 4.4
      const b: Bag = {}
      domeHall(b, 10, y - mh, 19, 62)
      toMini(k, b, ['arch', 'arch-far', 'accent', 'wall', 'roof', 'inkfill', 'glow'])
      let merl = ''
      for (let x = -1; x < 113; x += 2) merl += rect(x, y - mh - 0.8, 1.2, 0.8)
      add(out, 'arch', rect(-2, y - mh, 116, mh) + merl)
      const at: Bag = {}
      arrowTower(at, 92, y - mh - 0.8, 34, 62)
      toMini(k, at, ['arch-far', 'wall', 'accent', 'roof'])
      const ob: Bag = {}
      observatory(ob, 44, y, 64, one)
      toMini(k, ob, ['arch-far', 'arch', 'roof', 'inkfill', 'ink', 'glow'])
      ground(0.84)
      return true
    }
  }
  return false
}
