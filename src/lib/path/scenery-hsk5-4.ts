// Landschaften der HSK-5-Rollen 25–32 (Lenas viertes Jahr), gezeichnet mit dem Werkzeugkasten aus ink.ts; Liste,
// Zusammenführung und Regeln in scenery-hsk5.ts. Noch Vorzeichnungen: Himmel, Berge, Nebel und Boden ohne Hauptmotiv.

import type { Pt } from './roll'
import {
  add,
  archBridge,
  archMirror,
  archRail,
  between,
  circle,
  cloudStroke,
  coatPerson,
  columnCypress,
  type Ctx,
  f,
  bankHall,
  bareTree,
  bench,
  bicycle,
  figure,
  flagpole,
  pine,
  hangLantern,
  hiker,
  hills,
  type InkClass,
  lanternString,
  lowOrder,
  lowSpots,
  mist,
  mountains,
  paifang,
  pavilion,
  pennants,
  person,
  rect,
  roof,
  shoulderPole,
  sky,
  willow,
} from './ink'
import { type Q, smooth, tube } from './scenery-hsk5-1'
import { drawTown, edgeTrees, facade, type FacadeStyle, house, type MiniKit, newTown, pick, type TopKind, type Town } from './scenery-hsk4'

export const SCENES_HSK5_4 = ['theaterbuehne', 'leitern', 'raureif', 'westsee', 'taishan', 'wunschbaum', 'himmelsaltar', 'glocke'] as const
type Scene = (typeof SCENES_HSK5_4)[number]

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

/** Ahorn im Herbst (枫): Stamm mit zwei Ästen, runde Krone aus Ballen, teils rot, teils golden, teils noch grün; Boden bei y */
function maple(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; red: string; gold: string } {
  const w = h * (0.36 + r() * 0.1)
  const cy = y - h * 0.64
  const trunk =
    `M${f(x - h * 0.028)} ${f(y)} Q${f(x - h * 0.012)} ${f(y - h * 0.3)} ${f(x - h * 0.01)} ${f(y - h * 0.48)} H${f(x + h * 0.01)} Q${f(x + h * 0.016)} ${f(y - h * 0.3)} ${f(x + h * 0.028)} ${f(y)} Z` +
    `M${f(x - h * 0.005)} ${f(y - h * 0.36)} Q${f(x - w * 0.3)} ${f(y - h * 0.44)} ${f(x - w * 0.45)} ${f(y - h * 0.58)} l2 0 Q${f(x - w * 0.26)} ${f(y - h * 0.46)} ${f(x + h * 0.005)} ${f(y - h * 0.4)} Z` +
    `M${f(x + h * 0.005)} ${f(y - h * 0.4)} Q${f(x + w * 0.25)} ${f(y - h * 0.48)} ${f(x + w * 0.4)} ${f(y - h * 0.62)} l2 0 Q${f(x + w * 0.24)} ${f(y - h * 0.5)} ${f(x + h * 0.008)} ${f(y - h * 0.44)} Z`
  const parts = { crown: '', red: '', gold: '' }
  const keys: ('crown' | 'red' | 'gold')[] = ['red', 'crown', 'red', 'gold', 'red', 'crown', 'red']
  const off = Math.floor(r() * keys.length)
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * (0.05 + (k / 6) * 0.9)
    const rr = k % 2 ? 0.55 : 0.8
    const bx = x + Math.cos(a) * w * rr
    const by = cy - Math.sin(a) * h * 0.22 * rr + h * 0.06
    const s = h * (0.12 + r() * 0.05)
    parts[keys[(k + off) % keys.length]] += circle(bx, by, s)
  }
  parts.red += circle(x, cy - h * 0.06, h * 0.15)
  return { trunk, ...parts }
}

/** Ginkgo im Herbst (银杏): gerader Stamm, schmale, nach oben spitze Krone aus goldenen Lagen; Boden bei y */
function ginkgo(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; twigs: string } {
  const trunk = `M${f(x - h * 0.025)} ${f(y)} L${f(x - h * 0.008)} ${f(y - h * 0.85)} H${f(x + h * 0.008)} L${f(x + h * 0.025)} ${f(y)} Z`
  let crown = ''
  let twigs = ''
  const layers = 4
  for (let k = 0; k < layers; k++) {
    const ly = y - h * (0.32 + k * 0.17)
    const lw = h * (0.3 - k * 0.055) * (0.9 + r() * 0.2)
    const lh = h * 0.16
    crown += `M${f(x - lw)} ${f(ly)} Q${f(x - lw * 0.8)} ${f(ly - lh)} ${f(x)} ${f(ly - lh * 1.1)} Q${f(x + lw * 0.8)} ${f(ly - lh)} ${f(x + lw)} ${f(ly)} Q${f(x)} ${f(ly + lh * 0.3)} ${f(x - lw)} ${f(ly)} Z`
    twigs += `M${f(x)} ${f(ly + lh * 0.1)} L${f(x - lw * 0.7)} ${f(ly - lh * 0.2)} M${f(x)} ${f(ly + lh * 0.1)} L${f(x + lw * 0.7)} ${f(ly - lh * 0.25)}`
  }
  return { trunk, crown, twigs }
}

/**
 * Campusbauten im Wechsel: Lehrgebäude mit großem chinesischem Dach (大屋顶) und roten Säulen am Eingang, Bibliothek mit
 * höherem Mittelbau, ein Ziegelbau mit Rundbögen, ein neuer Hörsaal mit Fensterbändern; gibt die Breite zurück
 */
function campusHall(t: Town, kind: 'dach' | 'tor' | 'ziegel' | 'neu', x: number, y: number, H: number, r: () => number): number {
  if (kind === 'dach') {
    const w = H * (0.26 + r() * 0.06)
    const h = H * (0.11 + r() * 0.02)
    t.body += rect(x, y - h, w, h)
    facade(t, x, y - h, w, h - H * 0.01, H, r, 'hoch', 0.06)
    t.roof += roof(x + w / 2, y - h + H * 0.004, w * 1.12, H * 0.05)
    for (let k = -1; k <= 1; k += 2) t.red += rect(x + w / 2 + k * w * 0.08 - H * 0.004, y - h * 0.7, H * 0.008, h * 0.7)
    t.lit += rect(x + w / 2 - w * 0.06, y - h * 0.5, w * 0.12, h * 0.5)
    return w
  }
  if (kind === 'tor') {
    const ww = H * 0.12
    const cw = H * 0.1
    const wh = H * 0.1
    const ch = H * 0.17
    for (const wx of [x, x + ww + cw]) {
      t.body += rect(wx, y - wh, ww, wh)
      facade(t, wx, y - wh, ww, wh - H * 0.01, H, r, 'bogen', 0.08)
      t.roof += roof(wx + ww / 2, y - wh + H * 0.003, ww * 1.1, H * 0.035)
    }
    t.body += rect(x + ww, y - ch, cw, ch)
    facade(t, x + ww, y - ch, cw, ch - H * 0.05, H, r, 'hoch', 0.1)
    t.roof += roof(x + ww + cw / 2, y - ch + H * 0.004, cw * 1.3, H * 0.05)
    t.trim += rect(x + ww + cw * 0.3, y - H * 0.05, cw * 0.4, H * 0.05)
    return ww * 2 + cw
  }
  if (kind === 'ziegel') {
    const w = H * (0.16 + r() * 0.05)
    richHouse(t, x, y, w, H * (0.12 + r() * 0.03), H, r, 'bogen', 'giebel', false, 0.06)
    return w
  }
  const w = H * (0.2 + r() * 0.06)
  richHouse(t, x, y, w, H * (0.14 + r() * 0.04), H, r, 'band', 'staffel', false, 0.1)
  return w
}

/** Offener Faltfächer in der Hand, nach `dir` gedreht */
function openFan(hx: number, hy: number, s: number, dir: number): { paper: string; ribs: string } {
  const R = s * 0.22
  const a0 = dir > 0 ? -Math.PI * 0.95 : -Math.PI * 0.55
  const a1 = a0 + Math.PI * 0.5
  const p = (a: number, rr: number) => `${f(hx + Math.cos(a) * rr)} ${f(hy + Math.sin(a) * rr)}`
  const paper = `M${p(a0, R * 0.35)} L${p(a0, R)} A${f(R)} ${f(R)} 0 0 1 ${p(a1, R)} L${p(a1, R * 0.35)} A${f(R * 0.35)} ${f(R * 0.35)} 0 0 0 ${p(a0, R * 0.35)} Z`
  let ribs = ''
  for (let k = 0; k <= 4; k++) ribs += `M${f(hx)} ${f(hy)} L${p(a0 + ((a1 - a0) * k) / 4, R)}`
  return { paper, ribs }
}

/** Figur in langem Gewand (Oper, Taiji): Kopf, Gewand als Trapez in `robe`, Arme als Striche; Füße auf y */
function robed(c: Ctx, x: number, y: number, s: number, dir: number, robe: InkClass, arms: 'auf' | 'seit' | 'vor' = 'seit'): Pt {
  const { out } = c
  const neckY = y - s * 0.86
  add(out, robe, `M${f(x - s * 0.07)} ${f(neckY + s * 0.04)} H${f(x + s * 0.07)} L${f(x + s * 0.17)} ${f(y)} H${f(x - s * 0.17)} Z`)
  add(out, 'inkfill', circle(x + dir * s * 0.02, neckY - s * 0.07, s * 0.09))
  const sh = { x, y: neckY + s * 0.1 }
  const hand =
    arms === 'auf'
      ? { x: x + dir * s * 0.24, y: neckY - s * 0.18 }
      : arms === 'vor'
        ? { x: x + dir * s * 0.3, y: neckY + s * 0.12 }
        : { x: x + dir * s * 0.28, y: neckY + s * 0.28 }
  add(out, 'ink', `M${f(sh.x)} ${f(sh.y)} L${f(hand.x)} ${f(hand.y)} M${f(sh.x)} ${f(sh.y)} L${f(x - dir * s * 0.26)} ${f(neckY + (arms === 'auf' ? -s * 0.05 : s * 0.3))}`)
  return hand
}

/**
 * Haus der Reihe mit mehr Einzelheiten als `house`: Gesims unter dem Dach, Sockel, Fallrohr an einer Kante, Klimageräte
 * neben einzelnen Fenstern, unten eine Tür mit Vordach oder beim Laden ein Schild mit Schriftzeichen
 */
function richHouse(t: Town, x: number, y: number, w: number, h: number, H: number, r: () => number, style: FacadeStyle, top: TopKind, shop = false, light = 0.08) {
  house(t, x, y, w, h, H, r, style, top, shop, light)
  const e = H * 0.006
  t.trim += rect(x - e * 0.6, y - h, w + e * 1.2, e * 0.9) + rect(x - e * 0.3, y - e * 1.2, w + e * 0.6, e * 1.2)
  t.trim += rect(r() < 0.5 ? x + w * 0.03 : x + w * 0.95, y - h, H * 0.003, h)
  for (let fy = y - h + H * 0.05; fy < y - H * 0.06; fy += H * 0.06) if (r() < 0.45) t.win += rect(x + w * (0.1 + r() * 0.75), fy, H * 0.014, H * 0.01)
  if (shop) {
    const sw = Math.min(w * 0.7, H * 0.12)
    const sx = x + (w - sw) / 2
    t.red += rect(sx, y - H * 0.062, sw, H * 0.018)
    for (let k = 0; k < 3; k++) t.lit += rect(sx + sw * (0.12 + k * 0.28), y - H * 0.058, sw * 0.16, H * 0.01)
  } else {
    const dx = x + w * (0.3 + r() * 0.4)
    t.trim += rect(dx - H * 0.012, y - H * 0.035, H * 0.024, H * 0.035)
    t.roof += rect(dx - H * 0.02, y - H * 0.04, H * 0.04, H * 0.005)
  }
}

/**
 * Einzelheiten einer Halle mit chinesischem Dach: Gittertüren (Sprossen quer und längs), Schwelle, eine Tafel mit Schrift
 * unter der Traufe und zwei Säulen; Halle von x bis x+w, Traufe bei top, Boden bei y
 */
function hallDetail(x: number, top: number, w: number, y: number, H: number): { lattice: string; plaque: string; script: string; cols: string; sill: string } {
  const h = y - top
  const n = Math.max(3, Math.round(w / (H * 0.05)))
  const dw = (w * 0.8) / n
  let lattice = ''
  for (let k = 0; k < n; k++) {
    const dx = x + w * 0.1 + k * dw
    lattice += `M${f(dx + dw / 2)} ${f(top + h * 0.3)} V${f(y - h * 0.05)}`
    for (let q = 1; q < 4; q++) lattice += `M${f(dx + dw * 0.1)} ${f(top + h * (0.3 + q * 0.14))} H${f(dx + dw * 0.9)}`
  }
  const pw = Math.min(w * 0.36, H * 0.08)
  const plaque = rect(x + (w - pw) / 2, top + h * 0.04, pw, h * 0.18)
  let script = ''
  for (let k = 0; k < 3; k++) script += rect(x + (w - pw) / 2 + pw * (0.14 + k * 0.27), top + h * 0.08, pw * 0.18, h * 0.1)
  const cols = rect(x + w * 0.04, top + h * 0.05, H * 0.008, h * 0.95) + rect(x + w * 0.96 - H * 0.008, top + h * 0.05, H * 0.008, h * 0.95)
  const sill = rect(x - w * 0.02, y - h * 0.05, w * 1.04, h * 0.05)
  return { lattice, plaque, script, cols, sill }
}

/* ------------------------------------------------------------------ Rollen ------------------------------------------------------------------ */

/**
 * Alte Theaterbühne (古戏台) auf hohem Steinsockel: vorn offen zwischen roten Säulen mit Spruchbändern, großes Dach mit
 * hochgezogenen Ecken und kleinem Aufsatz, Tafel unter der Traufe, hinten die bemalte Wand mit zwei Türen (出将/入相),
 * seitlich niedrige Flügel für die Musiker; Boden bei y, Breite w
 */
function operaStage(cx: number, y: number, w: number, h: number) {
  const base = h * 0.26
  const top = y - base
  const ph = h * 0.36
  const a = w * 0.32
  const stone = rect(cx - a - w * 0.02, top, (a + w * 0.02) * 2, base)
  let joints = ''
  for (let k = 1; k < 3; k++) joints += `M${f(cx - a - w * 0.02)} ${f(top + (k * base) / 3)} H${f(cx + a + w * 0.02)}`
  for (let k = -3; k <= 3; k++) joints += `M${f(cx + (k * a) / 3.4)} ${f(top + (Math.abs(k) % 2 ? 0 : base / 3))} v${f(base / 3)}`
  const back = rect(cx - a, top - ph, a * 2, ph)
  const doors = rect(cx - a * 0.72, top - ph * 0.62, a * 0.24, ph * 0.62) + rect(cx + a * 0.48, top - ph * 0.62, a * 0.24, ph * 0.62)
  // bemalte Wand: Wolkenranken zwischen den Türen
  let paint = ''
  for (let k = 0; k < 3; k++) paint += cloudStroke(cx - a * 0.32 + k * a * 0.22, top - ph * (0.4 + (k % 2) * 0.18), a * 0.2)
  let cols = ''
  let couplets = ''
  for (const k of [-1, -0.36, 0.36, 1]) {
    const px = cx + k * a - (k > 0 ? w * 0.025 : 0)
    cols += rect(px, top - ph, w * 0.025, ph)
    if (Math.abs(k) === 1) couplets += rect(px + (k < 0 ? w * 0.03 : -w * 0.03), top - ph * 0.92, w * 0.018, ph * 0.7)
  }
  const beam = rect(cx - a - w * 0.02, top - ph - h * 0.05, (a + w * 0.02) * 2, h * 0.05)
  const plaque = rect(cx - w * 0.1, top - ph - h * 0.04, w * 0.2, h * 0.032)
  const roofs = roof(cx, top - ph - h * 0.04, w * 1.02, h * 0.2) + roof(cx, top - ph - h * 0.21, w * 0.5, h * 0.1)
  // Flügel für die Musiker
  const wings = rect(cx - a - w * 0.22, top - ph * 0.55, w * 0.2, ph * 0.55 + base) + rect(cx + a + w * 0.02, top - ph * 0.55, w * 0.2, ph * 0.55 + base)
  const wingRoofs = roof(cx - a - w * 0.12, top - ph * 0.55, w * 0.26, h * 0.08) + roof(cx + a + w * 0.12, top - ph * 0.55, w * 0.26, h * 0.08)
  let wingWin = ''
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) wingWin += rect(cx + sx * (a + w * 0.12) - w * 0.07 + k * w * 0.05, top - ph * 0.42, w * 0.03, ph * 0.2)
  const eaves = [cx - a * 0.7, cx + a * 0.7]
  return { stone, joints, back, doors, paint, cols, couplets, beam, plaque, roofs, wings, wingRoofs, wingWin, top, eaves, eaveY: top - ph - h * 0.005 }
}

/**
 * Stand der Kulturwoche aus Holz: zwei Pfosten, kleines geschwungenes Ziegeldach mit Schild darunter, Rückwand und
 * Theke mit rotem Tuch. Was ausgestellt ist, wechselt mit `kind`: Rollbilder mit Schrift, Scherenschnitte, Fächer,
 * Laternen oder Teekannen; Boden bei y
 */
function cultureStall(x: number, y: number, w: number, h: number, kind: 'schrift' | 'schnitt' | 'faecher' | 'laternen' | 'tee') {
  const t = { posts: '', roofs: '', back: '', cloth: '', sign: '', signText: '', paper: '', ink: '', red: '', gold: '' }
  const cx = x + w / 2
  const top = y - h
  t.posts += rect(x, top, h * 0.035, h) + rect(x + w - h * 0.035, top, h * 0.035, h)
  t.roofs += roof(cx, top + h * 0.02, w * 1.25, h * 0.26) + rect(x - w * 0.04, top, w * 1.08, h * 0.04)
  t.sign += rect(cx - w * 0.28, top + h * 0.06, w * 0.56, h * 0.11)
  for (let k = 0; k < 3; k++) t.signText += rect(cx - w * 0.2 + k * w * 0.15, top + h * 0.09, w * 0.1, h * 0.05)
  t.back += rect(x + h * 0.035, top + h * 0.04, w - h * 0.07, h * 0.6)
  t.cloth += rect(x - w * 0.02, y - h * 0.33, w * 1.04, h * 0.33)
  t.gold += rect(x - w * 0.02, y - h * 0.33, w * 1.04, h * 0.025)
  const bx = x + w * 0.12
  const bw = w * 0.76
  const by = top + h * 0.22
  if (kind === 'schrift') {
    for (let k = 0; k < 3; k++) {
      const sx = bx + k * bw * 0.34 + bw * 0.04
      t.paper += rect(sx, by, bw * 0.24, h * 0.38)
      t.ink += `M${f(sx + bw * 0.12)} ${f(by + h * 0.05)} v${f(h * 0.08)} m${f(-bw * 0.05)} ${f(h * 0.04)} h${f(bw * 0.1)} m${f(-bw * 0.05)} ${f(h * 0.04)} v${f(h * 0.1)}`
      t.red += rect(sx + bw * 0.08, by + h * 0.3, bw * 0.07, h * 0.04)
    }
  } else if (kind === 'schnitt') {
    for (let k = 0; k < 3; k++) {
      const sx = bx + bw * (0.17 + k * 0.33)
      const sy = by + h * (k % 2 ? 0.2 : 0.14)
      const s = h * 0.1
      t.red += `M${f(sx)} ${f(sy - s)} L${f(sx + s)} ${f(sy)} L${f(sx)} ${f(sy + s)} L${f(sx - s)} ${f(sy)} Z`
      t.paper += circle(sx, sy, s * 0.35)
    }
  } else if (kind === 'faecher') {
    for (let k = 0; k < 3; k++) {
      const fa = openFan(bx + bw * (0.18 + k * 0.32), by + h * 0.32, h * 1.1, 1)
      t.paper += fa.paper
      t.ink += fa.ribs
    }
  } else if (kind === 'laternen') {
    for (let k = 0; k < 3; k++) {
      const l = hangLantern(bx + bw * (0.17 + k * 0.33), top + h * 0.04, h * 0.2)
      t.red += l.red
      t.gold += l.gold
    }
  } else {
    for (let k = 0; k < 3; k++) {
      const px = bx + bw * (0.17 + k * 0.33)
      const py = y - h * 0.37
      t.red += `M${f(px - h * 0.06)} ${f(py)} Q${f(px - h * 0.07)} ${f(py - h * 0.1)} ${f(px)} ${f(py - h * 0.1)} Q${f(px + h * 0.07)} ${f(py - h * 0.1)} ${f(px + h * 0.06)} ${f(py)} Z` + rect(px - h * 0.015, py - h * 0.13, h * 0.03, h * 0.03)
      t.ink += `M${f(px + h * 0.06)} ${f(py - h * 0.06)} l${f(h * 0.05)} ${f(-h * 0.03)} M${f(px - h * 0.06)} ${f(py - h * 0.08)} q${f(-h * 0.05)} ${f(h * 0.02)} 0 ${f(h * 0.06)}`
    }
    t.paper += rect(bx, by, bw, h * 0.1)
  }
  return t
}

/**
 * HSK 5, Kulturwoche: ein Oktobertag auf dem Campus. Die alte Theaterbühne mit geschwungenem Dach, darauf ein General mit
 * Rückenfahnen und eine Tänzerin mit Wasserärmeln, davor Zuschauer; daneben Ausstellungszelte unter Wimpeln, dahinter
 * Hörsäle zwischen Ahorn; unten Wushu mit Speer, Schwert und Fahne, Taiji mit Fächern
 */
function theaterbuehne(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.75 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.06, wide: [1.2, 2], gap: [-0.3, 0.2], shoulders: 2 })
  const y0 = H * 0.48
  const sx = between(c, W * (0.3 + r() * 0.08))
  const tx = between(c, W * (0.68 + r() * 0.06))
  const stageW = H * 0.72
  const tentsW = H * 0.9
  // kleine blasse Reihe ferner Hörsäle
  let far = ''
  let farWin = ''
  for (let x = -10 + r() * 40; x < W; x += H * (0.22 + r() * 0.16)) {
    const w = H * (0.12 + r() * 0.08)
    const h = H * (0.07 + r() * 0.04)
    far += rect(x, y0 - H * 0.02 - h, w, h + H * 0.03) + roof(x + w / 2, y0 - H * 0.02 - h + 1, w * 1.08, H * 0.03)
    for (let fy = y0 - H * 0.01 - h; fy < y0 - H * 0.03; fy += H * 0.024) farWin += `M${f(x + w * 0.1)} ${f(fy)} H${f(x + w * 0.9)}`
  }
  add(out, 'far', far)
  add(out, 'farline', farWin)
  // Hauptreihe: Campusbauten in Gruppen zu zweit, in den Lücken Ahorn, Ginkgo und Kiefern im Wechsel
  const t = newTown()
  let trunks = ''
  let crowns = ''
  let reds = ''
  let golds = ''
  let gTwigs = ''
  let pTrunks = ''
  let pPads = ''
  const halls = ['dach', 'neu', 'tor', 'ziegel', 'dach', 'ziegel', 'neu'] as const
  let hi = Math.floor(r() * halls.length)
  let gi = Math.floor(r() * 3)
  for (let x = -H * 0.05 + r() * 40; x < W + 10; ) {
    if (x + H * 0.45 > sx - stageW * 0.62 && x < sx + stageW * 0.62) {
      x = sx + stageW * 0.62 + H * 0.06
      continue
    }
    if (x + H * 0.45 > tx - tentsW * 0.55 && x < tx + tentsW * 0.55) {
      x = tx + tentsW * 0.55 + H * 0.06
      continue
    }
    const n = 1 + (hi % 2)
    for (let k = 0; k < n; k++) x += campusHall(t, halls[hi++ % halls.length], x, y0, H, r) + H * 0.015
    // Lücke mit Bäumen: abwechselnd ein Ahornpaar, ein Ginkgo zwischen zwei Ahorn, eine Kiefer mit Ahorn
    const group = gi++ % 3
    x += H * 0.03
    const kinds = group === 0 ? ['m', 'm'] : group === 1 ? ['m', 'g', 'm'] : ['p', 'm']
    for (const kd of kinds) {
      if (kd === 'm') {
        const mp = maple(x + H * 0.05, y0 + H * 0.01, H * (0.14 + r() * 0.08), r)
        trunks += mp.trunk
        crowns += mp.crown
        reds += mp.red
        golds += mp.gold
        x += H * (0.09 + r() * 0.04)
      } else if (kd === 'g') {
        const gk = ginkgo(x + H * 0.05, y0 + H * 0.01, H * (0.24 + r() * 0.05), r)
        trunks += gk.trunk
        golds += gk.crown
        gTwigs += gk.twigs
        x += H * 0.1
      } else {
        const pn = pine(x + H * 0.05, y0 + H * 0.01, H * (0.22 + r() * 0.04), r, r() < 0.5 ? 1 : -1)
        pTrunks += pn.trunk
        pPads += pn.pads
        x += H * 0.12
      }
    }
    x += H * (0.05 + r() * 0.08)
  }
  drawTown(c, t)
  add(out, 'ink', pTrunks)
  add(out, 'inkfill', trunks + pPads)
  add(out, 'leaf', crowns)
  add(out, 'accent', reds)
  add(out, 'glow', golds)
  add(out, 'twig', gTwigs)
  // die Bühne
  const st = operaStage(sx, y0, stageW, H * 0.48)
  add(out, 'wall', st.stone + st.back)
  add(out, 'midline', st.joints)
  add(out, 'arch', st.wings + st.doors)
  add(out, 'wall', st.wingWin)
  add(out, 'cloud', st.paint)
  add(out, 'accent', st.cols + st.beam)
  add(out, 'glow', st.couplets + st.plaque)
  add(out, 'roof', st.roofs + st.wingRoofs)
  for (const ex of st.eaves) {
    const l = hangLantern(ex, st.eaveY, H * 0.05)
    add(out, 'accent', l.red)
    add(out, 'glow', l.gold)
  }
  // auf der Bühne: General mit vier Rückenfahnen (靠旗), Tänzerin mit langen Wasserärmeln
  {
    const fy = st.top
    const s = H * 0.11
    const gx = sx - stageW * 0.08
    robed(c, gx, fy, s, 1, 'accent', 'auf')
    let poles = ''
    let flags = ''
    for (const k of [-2, -1, 1, 2]) {
      const px = gx + k * s * 0.05
      poles += `M${f(gx)} ${f(fy - s * 0.78)} L${f(px + k * s * 0.08)} ${f(fy - s * 1.25)}`
      flags += `M${f(px + k * s * 0.08)} ${f(fy - s * 1.25)} l${f(k * s * 0.06)} ${f(s * 0.06)} l${f(-k * s * 0.04)} ${f(s * 0.2)} Z`
    }
    add(out, 'ink', poles)
    add(out, 'glow', flags)
    const dx = sx + stageW * 0.12
    const hand = robed(c, dx, fy, s * 0.95, -1, 'wall', 'auf')
    add(out, 'twig', `M${f(hand.x)} ${f(hand.y)} q${f(-s * 0.2)} ${f(s * 0.1)} ${f(-s * 0.1)} ${f(s * 0.4)} q${f(s * 0.08)} ${f(s * 0.2)} ${f(-s * 0.05)} ${f(s * 0.35)}`)
    // Zuschauer vor der Bühne, nur Köpfe und Schultern
    let heads = ''
    let backs = ''
    for (let k = 0; k < 9; k++) {
      const px = sx - stageW * 0.4 + k * stageW * 0.1 + (r() - 0.5) * H * 0.01
      const py = y0 + H * (0.02 + (k % 2) * 0.008)
      heads += circle(px, py - H * 0.035, H * 0.01)
      backs += `M${f(px - H * 0.016)} ${f(py)} Q${f(px)} ${f(py - H * 0.04)} ${f(px + H * 0.016)} ${f(py)} Z`
    }
    add(out, 'inkfill', heads + backs)
  }
  // Stände der Kulturwoche unter Wimpeln, jeder mit anderem Handwerk
  {
    const kinds = ['schrift', 'laternen', 'schnitt', 'faecher', 'tee'] as const
    const n = 4
    const tw = tentsW / n - H * 0.04
    const st = { posts: '', roofs: '', back: '', cloth: '', sign: '', signText: '', paper: '', ink: '', red: '', gold: '' }
    const off = Math.floor(r() * kinds.length)
    for (let k = 0; k < n; k++) {
      const x = tx - tentsW / 2 + k * (tw + H * 0.04) + H * 0.02
      const s = cultureStall(x, y0 + H * 0.01, tw, H * (0.17 + (k % 2) * 0.025), kinds[(k + off) % kinds.length])
      for (const key of Object.keys(st) as (keyof typeof st)[]) st[key] += s[key]
    }
    add(out, 'arch-far', st.back)
    add(out, 'wall', st.paper)
    add(out, 'ink', st.ink)
    add(out, 'roof', st.posts + st.roofs)
    add(out, 'accent', st.cloth + st.red)
    add(out, 'glow', st.sign + st.gold)
    add(out, 'roof', st.signText)
    const pa = pennants(tx - tentsW / 2 - H * 0.02, y0 - H * 0.24, tx + tentsW / 2 + H * 0.02, y0 - H * 0.24, 14)
    const fp = flagpole(tx - tentsW / 2 - H * 0.02, y0 + H * 0.01, H * 0.25)
    const fq = flagpole(tx + tentsW / 2 + H * 0.02, y0 + H * 0.01, H * 0.25, -1)
    add(out, 'ink', pa.line + fp.pole + fq.pole)
    add(out, 'accent', pa.flags[0])
    add(out, 'glow', pa.flags[1])
  }
  mist(c, 0.46, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 2, 3])
    if (k === 0) {
      // Speer mit rotem Busch, im Ausfallschritt
      const hand = person(c, x, H * 0.12, 1, 'lauf')
      add(out, 'ink', `M${f(hand.x - H * 0.1)} ${f(hand.y + H * 0.05)} L${f(hand.x + H * 0.12)} ${f(hand.y - H * 0.05)}`)
      add(out, 'accent', circle(hand.x + H * 0.1, hand.y - H * 0.04, H * 0.012))
      person(c, x + H * 0.14, H * 0.11, -1, 'schau')
    } else if (k === 1) {
      // Taiji mit Fächern, zwei nebeneinander
      for (const dx of [-0.05, 0.06]) {
        const hand = person(c, x + H * dx, H * 0.11, 1, 'taiji')
        const fa = openFan(hand.x, hand.y, H * 0.11, 1)
        add(out, 'accent', fa.paper)
        add(out, 'ink', fa.ribs)
      }
    } else if (k === 2) {
      // großes Fahnenschwingen
      const hand = person(c, x, H * 0.12, -1, 'jubel')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y + H * 0.06)} L${f(hand.x - H * 0.03)} ${f(hand.y - H * 0.1)}`)
      add(out, 'accent', `M${f(hand.x - H * 0.03)} ${f(hand.y - H * 0.1)} q${f(H * 0.06)} ${f(-H * 0.03)} ${f(H * 0.12)} ${f(H * 0.01)} q${f(-H * 0.02)} ${f(H * 0.03)} ${f(-H * 0.02)} ${f(H * 0.06)} q${f(-H * 0.05)} ${f(-H * 0.03)} ${f(-H * 0.1)} ${f(-H * 0.02)} Z`)
    } else if (k === 3) {
      // Schwert mit Quaste
      const hand = person(c, x, H * 0.12, 1, 'schau')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(H * 0.08)} ${f(-H * 0.05)}`)
      add(out, 'accent', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.01)} ${f(H * 0.03)} l${f(-H * 0.006)} -1 Z`)
      person(c, x + H * 0.12, H * 0.1, -1, 'steh')
    } else {
      // Studentin mit Plakat für den Abend, ein Junge mit Kamera
      const hand = person(c, x, H * 0.115, 1, 'steh')
      add(out, 'wall', rect(hand.x, hand.y - H * 0.08, H * 0.05, H * 0.07))
      add(out, 'accent', rect(hand.x + H * 0.01, hand.y - H * 0.07, H * 0.03, H * 0.012))
      const cam = person(c, x + H * 0.12, H * 0.11, -1, 'schau')
      add(out, 'inkfill', rect(cam.x - H * 0.012, cam.y - H * 0.008, H * 0.022, H * 0.016))
    }
  })
  edgeTrees(c, (x, h) => {
    const mp = maple(x + 8, H * 0.975, h * 0.8, r)
    add(out, 'inkfill', mp.trunk)
    add(out, 'leaf', mp.crown)
    add(out, 'accent', mp.red)
    add(out, 'glow', mp.gold)
  })
}

/**
 * Felswand mit Hochfläche (悬崖村): vom Schuttfuß steil hinauf zu einer welligen Kante bei `top`, rechts mit Überhang;
 * die Wand gegliedert durch lange senkrechte Falten und kurze schräge Pinselstriche (皴), dazu zwei Simse mit Büschen.
 * Gibt Umriss, Falten, Striche, Büsche, Grasnarbe und die Kante zurück; Hangfuß bei y, Breite der Hochfläche w
 */
function cliff(cx: number, y: number, top: number, w: number, r: () => number, variant = 0): { body: string; folds: string; cun: string; tufts: string; rim: string; edge: [number, number] } {
  const a = w / 2
  const h = y - top
  const L = cx - a
  const R = cx + a
  let body =
    `M${f(L - h * 0.7)} ${f(y + h * 0.06)} Q${f(L - h * 0.35)} ${f(y - h * 0.02)} ${f(L - h * 0.15)} ${f(y - h * 0.2)}` +
    ` L${f(L - h * 0.12)} ${f(y - h * (variant ? 0.55 : 0.42))} L${f(L - h * 0.03)} ${f(y - h * (variant ? 0.57 : 0.45))} L${f(L - h * 0.06)} ${f(y - h * 0.74)} L${f(L)} ${f(top + h * 0.08)}` +
    ` Q${f(L)} ${f(top)} ${f(L + h * 0.08)} ${f(top)}`
  // Kante mit sanften Buckeln
  const bumps = 4
  for (let k = 1; k <= bumps; k++) {
    const x1 = L + h * 0.08 + ((R - h * 0.06 - L - h * 0.08) * k) / bumps
    body += ` Q${f(x1 - (R - L) / bumps / 2)} ${f(top - h * (0.02 + r() * 0.04))} ${f(x1)} ${f(top + h * (k === bumps ? 0.02 : (r() - 0.5) * 0.02))}`
  }
  body +=
    ` Q${f(R + h * 0.05)} ${f(top + h * 0.02)} ${f(R + h * 0.06)} ${f(top + h * 0.13)} L${f(R + h * 0.02)} ${f(y - h * 0.58)}` +
    ` L${f(R + h * 0.1)} ${f(y - h * 0.52)} L${f(R + h * 0.14)} ${f(y - h * 0.2)} Q${f(R + h * 0.4)} ${f(y - h * 0.03)} ${f(R + h * 0.75)} ${f(y + h * 0.06)} Z`
  // lange Falten von der Kante zum Fuß, schräge kurze Striche dazwischen, dichter zur rechten Schattenseite
  let folds = ''
  const nf = 7
  for (let k = 0; k < nf; k++) {
    const xx = L + w * ((k + 0.3 + r() * 0.4) / nf)
    const y1 = top + h * (0.04 + r() * 0.08)
    const y2 = y - h * (0.05 + r() * 0.25)
    folds += `M${f(xx)} ${f(y1)} C${f(xx + (r() - 0.5) * h * 0.12)} ${f(y1 + (y2 - y1) * 0.35)} ${f(xx + (r() - 0.5) * h * 0.12)} ${f(y1 + (y2 - y1) * 0.7)} ${f(xx + (r() - 0.5) * h * 0.08)} ${f(y2)}`
  }
  let cun = ''
  for (let k = 0; k < 46; k++) {
    const u = Math.sqrt(r())
    const xx = L + w * (k % 3 ? u : r())
    const yy = top + h * (0.12 + r() * 0.72)
    const len = h * (0.05 + r() * 0.06)
    cun += `M${f(xx)} ${f(yy)} l${f(-len * 0.35)} ${f(len)}`
  }
  // zwei Simse mit Büschen
  let tufts = ''
  for (const [fx, fy] of [
    [0.18 + variant * 0.4, 0.42],
    [0.62 - variant * 0.3, 0.66],
  ]) {
    const sx = L + w * fx
    const sy = top + h * fy
    folds += `M${f(sx - w * 0.06)} ${f(sy)} q${f(w * 0.06)} ${f(h * 0.02)} ${f(w * 0.13)} ${f(-h * 0.01)}`
    for (let q = 0; q < 3; q++) tufts += `M${f(sx - w * 0.04 + q * w * 0.035)} ${f(sy + h * 0.005)} q${f(h * 0.025)} ${f(-h * 0.07)} ${f(h * 0.05)} 0 Z`
  }
  const rim = `M${f(L + h * 0.04)} ${f(top + h * 0.01)} Q${f(cx)} ${f(top - h * 0.05)} ${f(R - h * 0.04)} ${f(top + h * 0.03)} l0 ${f(h * 0.035)} Q${f(cx)} ${f(top)} ${f(L + h * 0.04)} ${f(top + h * 0.045)} Z`
  return { body, folds, cun, tufts, rim, edge: [L, R] }
}

/**
 * Stahlleitern die Wand hinauf: steile, fast senkrechte Abschnitte mit deutlichen Sprossen, an jeder Wende ein Absatz mit
 * Geländer, der nächste Abschnitt seitlich versetzt; gibt Holme, Sprossen, Absätze und die Mitten der Abschnitte (für Kinder)
 */
function ladders(x: number, y0: number, y1: number, H: number, r: () => number): { rails: string; rungs: string; ledges: string; guard: string; spots: Pt[] } {
  let rails = ''
  let rungs = ''
  let ledges = ''
  let guard = ''
  const spots: Pt[] = []
  const seg = H * 0.075
  const g = H * 0.008
  const th = H * 0.003
  let px = x
  let py = y0
  let dir = r() < 0.5 ? 1 : -1
  while (py > y1 + seg * 0.3) {
    const ny = Math.max(y1, py - seg)
    const nx = px + dir * H * 0.012
    for (const s of [-1, 1]) rails += `M${f(px + s * g - th)} ${f(py)} L${f(nx + s * g - th)} ${f(ny)} L${f(nx + s * g + th)} ${f(ny)} L${f(px + s * g + th)} ${f(py)} Z`
    const n = Math.max(3, Math.round((py - ny) / (H * 0.012)))
    for (let k = 1; k < n; k++) {
      const t = k / n
      rungs += rect(px + (nx - px) * t - g, py + (ny - py) * t - th * 0.5, g * 2, th)
    }
    // Absatz mit Geländer, dann seitlich weiter
    const lx = nx + dir * H * 0.022
    ledges += rect(Math.min(nx, lx) - g * 1.5, ny - th, Math.abs(lx - nx) + g * 3, th * 2.2)
    guard += `M${f(Math.min(nx, lx) - g * 1.5)} ${f(ny - H * 0.016)} H${f(Math.max(nx, lx) + g * 1.5)} M${f(Math.min(nx, lx) - g * 1.5)} ${f(ny)} v${f(-H * 0.016)} M${f(Math.max(nx, lx) + g * 1.5)} ${f(ny)} v${f(-H * 0.016)}`
    spots.push({ x: (px + nx) / 2, y: (py + ny) / 2 })
    px = lx
    py = ny
    dir = -dir
  }
  return { rails, rungs, ledges, guard, spots }
}

/** Bergbauernhaus der Yi: Lehmwände, flaches Satteldach aus Brettern, mit Steinen beschwert; Boden bei y */
function plankHouse(t: Town, x: number, y: number, w: number, h: number, H: number, r: () => number) {
  t.body += rect(x, y - h, w, h)
  const rh = H * (0.022 + r() * 0.01)
  t.roof += `M${f(x - w * 0.08)} ${f(y - h + 1)} L${f(x + w * 0.5)} ${f(y - h - rh)} L${f(x + w * 1.08)} ${f(y - h + 1)} Z`
  for (let k = 0; k < 3; k++) t.win += circle(x + w * (0.25 + k * 0.25), y - h - rh * (k === 1 ? 0.75 : 0.4), H * 0.0035)
  t.win += rect(x + w * (0.15 + r() * 0.5), y - h * 0.62, w * 0.16, h * 0.62)
  if (r() < 0.35) t.lit += rect(x + w * 0.72, y - h * 0.7, w * 0.12, h * 0.2)
}

/** Ziege, Kopf nach `dir`; Füße auf y */
function goat(x: number, y: number, s: number, dir = 1): string {
  const X = (v: number) => f(x + dir * s * v)
  const Y = (v: number) => f(y - s * v)
  return (
    `M${X(-0.3)} ${Y(0.5)} Q${X(0)} ${Y(0.62)} ${X(0.3)} ${Y(0.52)} L${X(0.3)} ${Y(0.32)} Q${X(0)} ${Y(0.26)} ${X(-0.3)} ${Y(0.32)} Z` +
    `M${X(0.26)} ${Y(0.5)} L${X(0.38)} ${Y(0.68)} L${X(0.48)} ${Y(0.6)} L${X(0.42)} ${Y(0.48)} Z` +
    `M${X(-0.3)} ${Y(0.48)} L${X(-0.36)} ${Y(0.56)} L${X(-0.32)} ${Y(0.44)} Z` +
    `M${X(0.39)} ${Y(0.66)} L${X(0.3)} ${Y(0.78)} L${X(0.34)} ${Y(0.66)} Z` +
    [-0.24, -0.15, 0.16, 0.25].map((v) => `M${X(v - 0.025)} ${Y(0.34)} H${X(v + 0.025)} V${f(y)} H${X(v - 0.025)} Z`).join('')
  )
}

/**
 * HSK 5, Freiwillig an der Bergschule: November im Liangshan. Dörfer auf Hochflächen über senkrechten Wänden, Kinder steigen
 * mit Schulranzen die Stahlleitern hinauf, oben die Schule mit der Fahne und abgeerntete Buchweizenfelder; dahinter hohe
 * Berge; unten Ziegen, eine Frau mit Rückenkorb, Lena unterrichtet draußen
 */
function leitern(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.15 + r() * 100, 0.08)
  mountains(c, 'far2', 'steil', { base: 0.42, top: 0.14, vary: 0.06, wide: [0.8, 1.3], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.5
  const n = Math.max(1, Math.min(3, Math.round(W / 750)))
  const spots = Array.from({ length: n }, (_, i) => between(c, W * ((i + 0.5) / n) + (r() - 0.5) * 80))
  // Talboden zwischen den Wänden: Hänge mit Terrassen, Häuser am Fuß
  add(out, 'far', `M-20 ${f(y0 + H * 0.02)} C${f(W * 0.25)} ${f(y0 - H * 0.08)} ${f(W * 0.5)} ${f(y0 - H * 0.02)} ${f(W * 0.75)} ${f(y0 - H * 0.09)} S${f(W)} ${f(y0 - H * 0.03)} ${f(W + 20)} ${f(y0 - H * 0.05)} V${f(y0 + H * 0.04)} H-20 Z`)
  const t = newTown()
  let rails = ''
  let rungs = ''
  let ledges = ''
  let lines = ''
  let fields = ''
  let stubble = ''
  let trees = ''
  let crowns = ''
  let kidsBody = ''
  let kidsHead = ''
  let bags = ''
  let school = ''
  let schoolWin = ''
  let flag = ''
  let pole = ''
  let tufts = ''
  let folds = ''
  let rims = ''
  let guard = ''
  let fall = ''
  let fallLines = ''
  let clouds = ''
  let cloudLines = ''
  let smoke = ''
  let hoop = ''
  spots.forEach((sx, i) => {
    const w = H * (0.75 + r() * 0.25)
    const top = H * (0.13 + r() * 0.05)
    const cl = cliff(sx, y0, top, w, r, i % 2)
    add(out, 'far', cl.body)
    lines += cl.cun
    folds += cl.folds
    tufts += cl.tufts
    rims += cl.rim
    // zwei Leitern, die eine endet oben bei der Schule
    for (const lx of [sx - w * (0.22 + r() * 0.1), sx + w * (0.15 + r() * 0.1)]) {
      const ld = ladders(lx, y0 - H * 0.01, top + H * 0.02, H, r)
      rails += ld.rails
      rungs += ld.rungs
      ledges += ld.ledges
      guard += ld.guard
      ld.spots.forEach((p, k) => {
        if ((k + i) % 2 || r() < 0.25) return
        const s = H * 0.06
        const kid = figure(p.x, p.y + s * 0.5, s, 1, 'trag')
        kidsBody += kid.body
        kidsHead += kid.head
        bags += rect(p.x - s * 0.3, p.y - s * 0.32, s * 0.22, s * 0.28)
      })
    }
    // oben: Schule mit Fahne, Häuser, Buchweizenfelder, ein paar Bäume
    const [e0, e1] = cl.edge
    const sw = H * 0.24
    const sh = H * 0.075
    const schoolX = i % 2 ? e1 - sw - H * 0.05 : e0 + H * 0.05
    const sy = top + H * 0.012
    school += rect(schoolX, sy - sh, sw, sh)
    for (let fy = 0; fy < 2; fy++) for (let k = 0; k < 6; k++) schoolWin += rect(schoolX + sw * 0.05 + k * sw * 0.16, sy - sh * 0.84 + fy * sh * 0.44, sw * 0.09, sh * 0.22)
    t.roof += rect(schoolX - 2, sy - sh - H * 0.007, sw + 4, H * 0.007)
    t.red += rect(schoolX + sw * 0.3, sy - sh - H * 0.024, sw * 0.4, H * 0.017)
    t.trim += rect(schoolX + sw * 0.32 - 0.6, sy - sh - H * 0.008, 1.2, H * 0.008) + rect(schoolX + sw * 0.68 - 0.6, sy - sh - H * 0.008, 1.2, H * 0.008)
    const fp = flagpole(schoolX + (i % 2 ? -H * 0.035 : sw + H * 0.035), sy, H * 0.15, i % 2 ? 1 : -1)
    pole += fp.pole
    flag += fp.flag
    // Basketballkorb auf dem Hof
    const hx = schoolX + (i % 2 ? -H * 0.1 : sw + H * 0.1)
    hoop += `M${f(hx)} ${f(sy)} V${f(sy - H * 0.06)} h${f(-H * 0.012 * (i % 2 ? -1 : 1))}` + rect(hx - H * 0.015, sy - H * 0.075, H * 0.03, H * 0.02)
    for (let x = i % 2 ? e0 + H * 0.02 : schoolX + sw + H * 0.07; x < (i % 2 ? schoolX - H * 0.07 : e1 - H * 0.04); ) {
      if (r() < 0.45) {
        const fw = H * (0.08 + r() * 0.06)
        fields += `M${f(x)} ${f(sy + 1)} L${f(x + fw * 0.1)} ${f(sy - H * 0.018)} H${f(x + fw)} L${f(x + fw * 1.06)} ${f(sy + 1)} Z`
        for (let q = 0; q < 6; q++) stubble += `M${f(x + fw * (0.1 + q * 0.16))} ${f(sy - H * 0.016)} v${f(-H * 0.01)}`
        x += fw + H * 0.02
      } else {
        const hw = H * (0.05 + r() * 0.03)
        plankHouse(t, x, sy, hw, H * (0.03 + r() * 0.012), H, r)
        x += hw + H * (0.015 + r() * 0.02)
        if (r() < 0.5) {
          const bt = bareTree(x + H * 0.01, sy, H * 0.07, r)
          trees += bt
          x += H * 0.035
        }
      }
    }
    // Wasserfall über die Kante, Gischt unten
    {
      const wx = i % 2 ? e0 + w * 0.12 : e1 - w * 0.1
      const wt = top + H * 0.01
      fall += `M${f(wx - H * 0.008)} ${f(wt)} Q${f(wx - H * 0.012)} ${f((wt + y0) / 2)} ${f(wx - H * 0.02)} ${f(y0 - H * 0.02)} H${f(wx + H * 0.02)} Q${f(wx + H * 0.012)} ${f((wt + y0) / 2)} ${f(wx + H * 0.008)} ${f(wt)} Z`
      for (let q = 0; q < 4; q++) fallLines += `M${f(wx + (q - 1.5) * H * 0.005)} ${f(wt + H * 0.02 + q * H * 0.03)} v${f(H * 0.08)}`
      clouds += `M${f(wx - H * 0.06)} ${f(y0 - H * 0.01)} q${f(H * 0.03)} ${f(-H * 0.04)} ${f(H * 0.06)} ${f(-H * 0.01)} q${f(H * 0.03)} ${f(-H * 0.04)} ${f(H * 0.06)} ${f(H * 0.01)} Z`
    }
    // Wolke, die an der Wand hängt
    {
      const cy = top + (y0 - top) * (0.55 + r() * 0.1)
      const cx0 = sx + (r() - 0.5) * w * 0.3
      let d = `M${f(cx0 - H * 0.2)} ${f(cy)}`
      for (let q = 0; q < 5; q++) d += ` q${f(H * 0.04)} ${f(-H * (0.03 + r() * 0.02))} ${f(H * 0.08)} 0`
      clouds += d + ` Q${f(cx0)} ${f(cy + H * 0.02)} ${f(cx0 - H * 0.2)} ${f(cy)} Z`
      cloudLines += `M${f(cx0 - H * 0.17)} ${f(cy + H * 0.004)} Q${f(cx0)} ${f(cy + H * 0.018)} ${f(cx0 + H * 0.17)} ${f(cy + H * 0.002)}`
    }
    // Weiler am Fuß der Wand: Häuser in Stufen mit Rauch, ein Walnussbaum
    for (const fx of [e0 - H * 0.5, e1 + H * 0.26]) {
      for (let k = 0; k < 3; k++) {
        const hw = H * (0.07 + r() * 0.03)
        const hy = y0 + H * 0.01 - k * H * 0.015
        plankHouse(t, fx + k * H * 0.085, hy, hw, H * (0.045 + r() * 0.01), H, r)
        if (k !== 1) smoke += `M${f(fx + k * H * 0.085 + hw * 0.5)} ${f(hy - H * 0.08)} q${f(H * 0.015)} ${f(-H * 0.02)} 0 ${f(-H * 0.04)} t${f(H * 0.01)} ${f(-H * 0.03)}`
      }
      trees += bareTree(fx - H * 0.04, y0 + H * 0.01, H * 0.12, r)
    }
  })
  add(out, 'farline', lines)
  add(out, 'twig', folds)
  add(out, 'wall', fall)
  add(out, 'ripple', fallLines)
  add(out, 'leaf', tufts)
  add(out, 'arch', rims)
  add(out, 'ink', hoop)
  add(out, 'wall', school)
  add(out, 'arch', schoolWin)
  drawTown(c, t)
  add(out, 'blossom', fields)
  add(out, 'ink', stubble + trees + pole)
  add(out, 'inkfill', crowns)
  add(out, 'accent', flag)
  add(out, 'roof', rails + rungs + ledges)
  add(out, 'ink', guard)
  add(out, 'ink', kidsBody)
  add(out, 'inkfill', kidsHead)
  add(out, 'accent', bags)
  add(out, 'twig', smoke)
  add(out, 'snow', clouds)
  add(out, 'farline', cloudLines)
  mist(c, 0.47, 0.15)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  const Y = H * 0.975
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [0, 1, 2])
    if (k === 0) {
      // Kinder mit Schulranzen auf dem Weg
      for (const [dx, s] of [
        [-0.04, 0.075],
        [0.04, 0.085],
      ]) {
        person(c, x + H * dx, H * s, 1, 'geh')
        add(out, 'accent', rect(x + H * dx - H * s * 0.22, Y - H * s * 0.82, H * s * 0.18, H * s * 0.26))
      }
    } else if (k === 1) {
      // Ziegen mit Hirt
      add(out, 'inkfill', goat(x - H * 0.06, Y, H * 0.07, 1) + goat(x + H * 0.03, Y, H * 0.06, -1))
      const hand = person(c, x + H * 0.12, H * 0.11, -1, 'steh')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y - H * 0.03)} L${f(hand.x - H * 0.01)} ${f(Y)}`)
    } else if (k === 2) {
      // Frau mit Rückenkorb (背篓) voll Buchweizen
      person(c, x, H * 0.115, 1, 'geh')
      add(out, 'roof', `M${f(x - H * 0.05)} ${f(Y - H * 0.11)} L${f(x - H * 0.04)} ${f(Y - H * 0.055)} H${f(x - H * 0.012)} L${f(x - H * 0.006)} ${f(Y - H * 0.11)} Z`)
      add(out, 'blossom', `M${f(x - H * 0.052)} ${f(Y - H * 0.11)} q${f(H * 0.024)} ${f(-H * 0.035)} ${f(H * 0.048)} 0 Z`)
    } else if (k === 3) {
      // Lena unterrichtet draußen: Tafel auf dem Gestell, zwei Kinder auf Hockern
      add(out, 'ink', `M${f(x - H * 0.03)} ${f(Y)} L${f(x - H * 0.015)} ${f(Y - H * 0.11)} M${f(x + H * 0.05)} ${f(Y)} L${f(x + H * 0.035)} ${f(Y - H * 0.11)}`)
      add(out, 'arch', rect(x - H * 0.035, Y - H * 0.12, H * 0.09, H * 0.06))
      add(out, 'wall', `M${f(x - H * 0.025)} ${f(Y - H * 0.1)} h${f(H * 0.03)} M${f(x - H * 0.025)} ${f(Y - H * 0.085)} h${f(H * 0.05)}`)
      person(c, x - H * 0.08, H * 0.12, 1, 'schau')
      person(c, x + H * 0.13, H * 0.07, -1, 'sitz')
      person(c, x + H * 0.2, H * 0.075, -1, 'sitz')
    } else {
      // Kinder spielen mit dem Ball
      person(c, x, H * 0.08, 1, 'lauf')
      add(out, 'wall', circle(x + H * 0.06, Y - H * 0.012, H * 0.012))
      person(c, x + H * 0.13, H * 0.085, -1, 'jubel')
    }
  })
  // Walnussbäume am Rand, kahl
  edgeTrees(c, (x, h, d) => add(out, 'ink', bareTree(x + 6, H * 0.975, h * 0.75, r, d)))
}

/** Polizeiwache: weißes Haus mit dunklem Band, Wappen über der Tür, Fahnenmast, davor ein Streifenwagen; Boden bei y */
function policeStation(x: number, y: number, w: number, h: number, H: number): { white: string; band: string; win: string; badge: string; red: string; pole: string; flag: string; car: string; carWin: string } {
  const white = rect(x, y - h, w, h)
  const band = rect(x, y - h, w, H * 0.018) + rect(x, y - H * 0.05, w, H * 0.01)
  let win = ''
  for (let fy = y - h + H * 0.03; fy < y - H * 0.07; fy += H * 0.032) for (let k = 0; k < 5; k++) win += rect(x + w * (0.08 + k * 0.18), fy, w * 0.1, H * 0.016)
  win += rect(x + w * 0.42, y - H * 0.04, w * 0.16, H * 0.04)
  const badge = circle(x + w / 2, y - H * 0.06 - H * 0.012, H * 0.012)
  const fp = flagpole(x - H * 0.03, y, h + H * 0.04)
  const cx = x + w + H * 0.02
  const s = H * 0.12
  const c = car(cx, y + H * 0.005, s)
  const red = rect(cx + s * 0.44, y + H * 0.005 - s * 0.53, s * 0.1, s * 0.05) + rect(cx + s * 0.1, y + H * 0.005 - s * 0.22, s * 0.8, s * 0.04)
  return { white, band, win, badge, red, pole: fp.pole, flag: fp.flag, car: c.body, carWin: c.win }
}

/** kleines Auto von der Seite */
function car(x: number, y: number, s: number): { body: string; win: string } {
  const body = `M${f(x)} ${f(y - s * 0.1)} V${f(y - s * 0.28)} L${f(x + s * 0.2)} ${f(y - s * 0.3)} L${f(x + s * 0.32)} ${f(y - s * 0.48)} H${f(x + s * 0.7)} L${f(x + s * 0.82)} ${f(y - s * 0.3)} L${f(x + s)} ${f(y - s * 0.26)} V${f(y - s * 0.1)} Z` + circle(x + s * 0.22, y - s * 0.08, s * 0.09) + circle(x + s * 0.8, y - s * 0.08, s * 0.09)
  const win = `M${f(x + s * 0.36)} ${f(y - s * 0.44)} H${f(x + s * 0.66)} L${f(x + s * 0.74)} ${f(y - s * 0.31)} H${f(x + s * 0.3)} Z`
  return { body, win }
}

/** Bogen eines Kreises von Winkel a0 bis a1 (Bogenmaß, im Uhrzeigersinn) */
function arc(cx: number, cy: number, rad: number, a0: number, a1: number): string {
  return `M${f(cx + Math.cos(a0) * rad)} ${f(cy + Math.sin(a0) * rad)} A${f(rad)} ${f(rad)} 0 0 1 ${f(cx + Math.cos(a1) * rad)} ${f(cy + Math.sin(a1) * rad)}`
}

type RimeKind = 'weide' | 'ulme' | 'pappel'

/**
 * Baum im Raureif (雾凇): dunkler Stamm, die Krone aus weißen Reifballen mit Kanten an der Außenseite, darüber das dunkle
 * Astwerk, das durch den Reif scheint. Weide mit hängenden Reifsträhnen, Ulme rund und breit, Pappel schmal und hoch.
 * Boden bei y, Höhe h
 */
function rimeTree(x: number, y: number, h: number, r: () => number, kind: RimeKind): { trunk: string; frost: string; edge: string; branches: string } {
  const cy = y - h * (kind === 'pappel' ? 0.58 : kind === 'ulme' ? 0.62 : 0.66)
  const rx = h * (kind === 'pappel' ? 0.13 : kind === 'ulme' ? 0.36 : 0.3)
  const ry = h * (kind === 'pappel' ? 0.38 : kind === 'ulme' ? 0.3 : 0.24)
  const fork = y - h * (kind === 'pappel' ? 0.24 : 0.34)
  const tw = h * (kind === 'pappel' ? 0.03 : 0.045)
  const lean = (r() - 0.5) * h * 0.06
  const trunk = `M${f(x - tw)} ${f(y)} Q${f(x - tw * 0.6)} ${f((y + fork) / 2)} ${f(x + lean - tw * 0.4)} ${f(fork)} L${f(x + lean + tw * 0.4)} ${f(fork)} Q${f(x + tw * 0.6)} ${f((y + fork) / 2)} ${f(x + tw)} ${f(y)} Z`
  let frost = ''
  let edge = ''
  const n = kind === 'pappel' ? 9 : 12
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + r() * 0.4
    const d = 0.55 + r() * 0.3
    const lx = x + lean + Math.cos(a) * rx * d
    const ly = cy + Math.sin(a) * ry * d
    const lr = h * (kind === 'pappel' ? 0.07 + r() * 0.03 : 0.1 + r() * 0.05)
    frost += circle(lx, ly, lr)
    edge += arc(lx, ly, lr, a - 0.9, a + 0.9)
  }
  frost += `M${f(x + lean - rx * 0.7)} ${f(cy)} a${f(rx * 0.7)} ${f(ry * 0.7)} 0 1 0 ${f(rx * 1.4)} 0 a${f(rx * 0.7)} ${f(ry * 0.7)} 0 1 0 ${f(-rx * 1.4)} 0 Z`
  // Astwerk: vom Gabelpunkt nach außen, je Ast ein Seitenzweig
  let branches = ''
  const nb = kind === 'pappel' ? 5 : 7
  for (let k = 0; k < nb; k++) {
    const side = (k / (nb - 1)) * 2 - 1
    const ex = x + lean + side * rx * (0.75 + r() * 0.2)
    const ey = cy - ry * (0.75 - Math.abs(side) * 0.55) + (r() - 0.5) * ry * 0.2
    const mx = x + lean + side * rx * 0.3
    const my = (fork + ey) / 2
    branches += `M${f(x + lean)} ${f(fork)} Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`
    branches += `M${f((x + lean + ex) / 2 + side * rx * 0.1)} ${f((fork + ey) / 2)} l${f(side * rx * 0.3)} ${f(-ry * 0.25)}`
  }
  if (kind === 'weide') {
    // hängende Reifsträhnen am Saum
    for (let k = 0; k < 9; k++) {
      const sx = x + lean + ((k / 8) * 2 - 1) * rx * 1.05
      const top = cy + ry * (0.35 - Math.abs((k / 8) * 2 - 1) * 0.5)
      const len = h * (0.14 + r() * 0.14) * (1 - Math.abs((k / 8) * 2 - 1) * 0.3)
      const sw = h * 0.028
      frost += `M${f(sx - sw)} ${f(top)} Q${f(sx - sw * 0.6)} ${f(top + len * 0.6)} ${f(sx + sw * 0.2)} ${f(top + len)} Q${f(sx + sw * 0.6)} ${f(top + len * 0.5)} ${f(sx + sw)} ${f(top)} Z`
      branches += `M${f(sx)} ${f(top - h * 0.02)} Q${f(sx - sw * 0.3)} ${f(top + len * 0.5)} ${f(sx + sw * 0.15)} ${f(top + len * 0.9)}`
      edge += `M${f(sx + sw)} ${f(top + len * 0.2)} Q${f(sx + sw * 0.6)} ${f(top + len * 0.6)} ${f(sx + sw * 0.2)} ${f(top + len)}`
    }
  }
  return { trunk, frost, edge, branches }
}

/** Flaches Ziegelhaus des Nordostens (平房): rote Ziegelwand, Satteldach mit Schnee, Fensterpaar und Tür, Schornstein mit Rauch */
function bungalow(t: Town, x: number, y: number, w: number, h: number, H: number, r: () => number): { snow: string; smoke: string } {
  t.body += rect(x, y - h, w, h)
  const n = Math.max(2, Math.round(w / (H * 0.05)))
  const door = Math.floor(r() * n)
  for (let k = 0; k < n; k++) {
    const wx = x + w * 0.06 + (k * w * 0.88) / n
    const cw = (w * 0.88) / n
    if (k === door) t.trim += rect(wx + cw * 0.3, y - h * 0.7, cw * 0.4, h * 0.7)
    else if (r() < 0.25) t.lit += rect(wx + cw * 0.18, y - h * 0.68, cw * 0.64, h * 0.36)
    else t.win += rect(wx + cw * 0.18, y - h * 0.68, cw * 0.64, h * 0.36)
  }
  const rh = H * (0.035 + r() * 0.01)
  t.roof += `M${f(x - H * 0.008)} ${f(y - h)} L${f(x + w * 0.12)} ${f(y - h - rh)} H${f(x + w * 0.88)} L${f(x + w + H * 0.008)} ${f(y - h)} Z`
  const snow = `M${f(x + w * 0.1)} ${f(y - h - rh * 0.92)} L${f(x + w * 0.12)} ${f(y - h - rh - H * 0.006)} H${f(x + w * 0.88)} L${f(x + w * 0.9)} ${f(y - h - rh * 0.92)} Z`
  const chx = x + w * (r() < 0.5 ? 0.2 : 0.72)
  t.body += rect(chx, y - h - rh - H * 0.03, H * 0.016, H * 0.03)
  let smoke = ''
  let sx = chx + H * 0.008
  let sy = y - h - rh - H * 0.036
  smoke += `M${f(sx)} ${f(sy)}`
  for (let k = 0; k < 4; k++) {
    sx += H * 0.012
    sy -= H * 0.02
    smoke += ` q${f(-H * 0.014)} ${f(-H * 0.008)} ${f(H * 0.004)} ${f(-H * 0.02)}`
  }
  return { snow, smoke }
}

/**
 * Post- und Fernmeldeamt der Kreisstadt (邮电大楼): zwei Flügel, ein höherer Mittelbau mit Rundbogenfenstern und darauf
 * der Uhrturm mit Fahne; grünes Band und Schild der Post über dem Eingang, davor Briefkasten und zwei Telefonhauben.
 * Boden bei y, Mitte cx
 */
function telecomHall(t: Town, cx: number, y: number, H: number, r: () => number) {
  const ww = H * 0.23
  const wh = H * 0.15
  const cw = H * 0.22
  const ch = H * 0.23
  const top = y - H * 0.37
  const tw = H * 0.09
  for (const x of [cx - cw / 2 - ww, cx + cw / 2]) {
    t.body += rect(x, y - wh, ww, wh)
    facade(t, x, y - wh, ww, wh - H * 0.02, H, r, 'hoch', 0.12)
    t.roof += rect(x - H * 0.004, y - wh - H * 0.008, ww + H * 0.008, H * 0.008)
  }
  t.body += rect(cx - cw / 2, y - ch, cw, ch)
  facade(t, cx - cw / 2, y - ch + H * 0.01, cw, ch - H * 0.07, H, r, 'bogen', 0.15)
  t.roof += rect(cx - cw / 2 - H * 0.006, y - ch - H * 0.01, cw + H * 0.012, H * 0.01)
  // Uhrturm mit Schallfenstern, Zeltdach, Fahne
  t.body += rect(cx - tw / 2, top, tw, H * 0.37 - ch)
  t.win += rect(cx - tw * 0.3, top + H * 0.09, tw * 0.16, H * 0.03) + rect(cx + tw * 0.14, top + H * 0.09, tw * 0.16, H * 0.03)
  t.roof += `M${f(cx - tw * 0.62)} ${f(top)} L${f(cx)} ${f(top - H * 0.045)} L${f(cx + tw * 0.62)} ${f(top)} Z`
  const fp = flagpole(cx, top - H * 0.04, H * 0.06)
  const clock = circle(cx, top + H * 0.045, H * 0.028)
  const hands = `M${f(cx)} ${f(top + H * 0.045)} V${f(top + H * 0.027)} M${f(cx)} ${f(top + H * 0.045)} L${f(cx + H * 0.013)} ${f(top + H * 0.052)}`
  // Eingang mit grünem Band, Schild, Stufen
  const green = rect(cx - cw * 0.42, y - H * 0.085, cw * 0.84, H * 0.022) + rect(cx - cw / 2 - ww, y - H * 0.03, ww * 2 + cw, H * 0.008)
  t.lit += rect(cx - cw * 0.16, y - H * 0.055, cw * 0.32, H * 0.055)
  t.win += rect(cx - cw * 0.3, y - H * 0.08, cw * 0.6, H * 0.004)
  const steps = rect(cx - cw * 0.3, y - H * 0.008, cw * 0.6, H * 0.008)
  const snow = rect(cx - cw / 2 - ww, y - wh - H * 0.012, ww, H * 0.005) + rect(cx + cw / 2, y - wh - H * 0.012, ww, H * 0.005) + rect(cx - cw / 2, y - ch - H * 0.014, cw, H * 0.005)
  // Briefkasten rechts, Telefonhauben links
  const bx = cx + cw / 2 + ww * 0.55
  const box = `M${f(bx)} ${f(y)} V${f(y - H * 0.045)} Q${f(bx + H * 0.012)} ${f(y - H * 0.06)} ${f(bx + H * 0.024)} ${f(y - H * 0.045)} V${f(y)} Z`
  let hood = ''
  let poles = ''
  for (const hx of [cx - cw / 2 - ww * 0.75, cx - cw / 2 - ww * 0.48]) {
    poles += `M${f(hx)} ${f(y)} V${f(y - H * 0.05)}`
    hood += `M${f(hx - H * 0.016)} ${f(y - H * 0.032)} Q${f(hx - H * 0.018)} ${f(y - H * 0.062)} ${f(hx)} ${f(y - H * 0.064)} Q${f(hx + H * 0.018)} ${f(y - H * 0.062)} ${f(hx + H * 0.016)} ${f(y - H * 0.032)} Z`
  }
  return { green, box, clock, hands, steps, snow, pole: fp.pole + poles, flag: fp.flag, hood }
}

/**
 * HSK 5, Betrug am Telefon: Ende November in der Kreisstadt von Xinyis Opa im Nordosten. Über der Straße steht das alte
 * Post- und Fernmeldeamt mit dem Uhrturm, links die Bank mit Warnplakaten gegen Betrug, rechts die Polizeiwache; dazwischen
 * Ziegelhäuser mit rauchenden Schornsteinen, Läden und Wohnblöcke. Vorn dampft der Fluss, die Bäume am Ufer tragen
 * Raureif. Unten sitzt Opa auf der Bank und telefoniert, eine Polizistin verteilt Zettel, der Briefträger schiebt sein Rad
 */
function raureif(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'sun', circle(W * 0.08 + r() * 80, H * 0.2, Math.max(12, H * 0.04)))
  for (let x = 260 + r() * 200; x < W - 120; x += 460 + r() * 300) add(out, 'cloud', cloudStroke(x, H * (0.09 + r() * 0.06), 40 + r() * 40))
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.28, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.47
  const mx = between(c, W * 0.5)
  const bx = between(c, W * 0.2)
  const qx = between(c, W * 0.82)
  const mw = H * 0.72
  const bw = H * 0.38
  const qw = H * 0.28
  const busy = (x: number, w: number) =>
    (x + w > mx - mw / 2 - H * 0.03 && x < mx + mw / 2 + H * 0.05) || (x + w > bx - bw / 2 - H * 0.08 && x < bx + bw / 2 + H * 0.08) || (x + w > qx - qw / 2 - H * 0.06 && x < qx + qw / 2 + H * 0.2)
  // ferne Stadt: blasse Häuser und der Schlot des Heizwerks mit Rauchfahne
  let far = ''
  let farWin = ''
  for (let x = -10 + r() * 30; x < W; x += H * (0.14 + r() * 0.14)) {
    const fh = H * (0.08 + r() * 0.08)
    const fw = H * (0.08 + r() * 0.06)
    far += rect(x, y0 - fh - H * 0.02, fw, fh + H * 0.02)
    for (let fy = y0 - fh; fy < y0 - H * 0.03; fy += H * 0.03) farWin += `M${f(x + fw * 0.15)} ${f(fy)} h${f(fw * 0.7)}`
  }
  const chx = between(c, W * 0.66) + H * 0.1
  far += `M${f(chx - H * 0.016)} ${f(y0)} L${f(chx - H * 0.01)} ${f(y0 - H * 0.3)} H${f(chx + H * 0.01)} L${f(chx + H * 0.016)} ${f(y0)} Z`
  add(out, 'far', far)
  add(out, 'farline', farWin)
  add(out, 'farline', `M${f(chx)} ${f(y0 - H * 0.31)} q${f(H * 0.02)} ${f(-H * 0.04)} ${f(H * 0.08)} ${f(-H * 0.05)} t${f(H * 0.1)} ${f(-H * 0.03)} M${f(chx + H * 0.006)} ${f(y0 - H * 0.31)} q${f(H * 0.03)} ${f(-H * 0.02)} ${f(H * 0.09)} ${f(-H * 0.03)}`)
  // Hauptreihe: Ziegelhäuser, Läden, Wohnblöcke und ein Eckhaus mit Kupfertürmchen im Wechsel
  const t = newTown()
  let snow = ''
  let smoke = ''
  const kinds = ['laden', 'ziegel', 'block', 'ziegel', 'turm', 'laden', 'ziegel', 'speicher'] as const
  let ki = Math.floor(r() * kinds.length)
  for (let x = -H * 0.05 + r() * 30; x < W + 10; ) {
    const kind = kinds[ki % kinds.length]
    const w = H * (kind === 'ziegel' ? 0.16 + r() * 0.08 : kind === 'block' ? 0.2 + r() * 0.06 : 0.12 + r() * 0.06)
    if (busy(x, w)) {
      x += H * 0.05
      continue
    }
    ki++
    if (kind === 'ziegel') {
      const b = bungalow(t, x, y0, w, H * (0.055 + r() * 0.015), H, r)
      snow += b.snow
      smoke += b.smoke
    } else if (kind === 'laden') richHouse(t, x, y0, w, H * (0.1 + r() * 0.03), H, r, pick(r, ['paar', 'raster'] as const), 'schild', true, 0.12)
    else if (kind === 'block') richHouse(t, x, y0, w, H * (0.16 + r() * 0.04), H, r, 'balkon', 'haus', false, 0.08)
    else if (kind === 'turm') richHouse(t, x, y0, w, H * (0.13 + r() * 0.03), H, r, 'bogen', 'turm', true, 0.1)
    else richHouse(t, x, y0, w, H * (0.1 + r() * 0.02), H, r, 'luke', 'giebel', false, 0.05)
    x += w + H * (0.03 + r() * 0.05)
  }
  // das Post- und Fernmeldeamt, die Bank, die Polizeiwache
  const tc = telecomHall(t, mx, y0, H, r)
  const bk = bankHall(bx, y0, bw, H * 0.19)
  drawTown(c, t)
  add(out, 'snow', snow + tc.snow)
  add(out, 'farline', smoke)
  add(out, 'leaf', tc.green + tc.box)
  add(out, 'wall', tc.clock + tc.steps)
  add(out, 'ink', tc.hands + tc.pole)
  add(out, 'accent', tc.flag + tc.hood)
  add(out, 'wall', bk.body)
  add(out, 'arch', bk.cols)
  add(out, 'wall', bk.steps)
  add(out, 'roof', bk.lions)
  add(out, 'accent', bk.sign)
  // rotes Spruchband zwischen zwei Stangen und Plakate gegen Betrug (防诈骗) an der Bank
  let posters = ''
  let lines = ''
  for (const k of [-1, 1]) {
    const x = bx + k * bw * 0.6 - H * 0.025
    posters += rect(x, y0 - H * 0.085, H * 0.05, H * 0.075)
    lines += rect(x + H * 0.008, y0 - H * 0.075, H * 0.034, H * 0.01) + rect(x + H * 0.008, y0 - H * 0.058, H * 0.034, H * 0.004) + rect(x + H * 0.008, y0 - H * 0.048, H * 0.024, H * 0.004)
  }
  add(out, 'wall', posters)
  add(out, 'accent', lines)
  add(out, 'glow', rect(bx - bw * 0.3, y0 - H * 0.19 * 0.85, bw * 0.6, H * 0.008))
  const ps = policeStation(qx - qw / 2, y0, qw, H * 0.15, H)
  add(out, 'wall', ps.white)
  add(out, 'roof', ps.band)
  add(out, 'arch', ps.win)
  add(out, 'glow', ps.badge)
  add(out, 'ink', ps.pole)
  add(out, 'accent', ps.flag + ps.red)
  add(out, 'wall', ps.car)
  add(out, 'arch', ps.carWin)
  // Ufermauer und der Fluss, der im Frost dampft; Wildenten auf dem Wasser
  const wy = y0 + H * 0.03
  add(out, 'wall', rect(-20, y0 + H * 0.012, W + 40, H * 0.014))
  add(out, 'water', `M-20 ${f(wy)} H${f(W + 20)} V${f(wy + H * 0.08)} H-20 Z`)
  let rip = ''
  for (let x = r() * 60; x < W; x += 60 + r() * 90) rip += `M${f(x)} ${f(wy + H * (0.02 + r() * 0.05))} h${f(12 + r() * 22)}`
  add(out, 'ripple', rip)
  let steam = ''
  for (let x = r() * 80; x < W; x += 50 + r() * 70) {
    const sy = wy + H * (0.03 + r() * 0.03)
    steam += `M${f(x)} ${f(sy)} q${f(H * 0.02)} ${f(-H * 0.02)} 0 ${f(-H * 0.04)} t${f(H * 0.01)} ${f(-H * 0.04)}`
  }
  add(out, 'farline', steam)
  let ducks = ''
  for (const dx of [W * 0.36, W * 0.38, W * 0.62]) {
    const x = dx + r() * 30
    const y = wy + H * 0.055
    ducks += `M${f(x)} ${f(y)} q${f(H * 0.012)} ${f(H * 0.008)} ${f(H * 0.026)} 0 l${f(H * 0.004)} ${f(-H * 0.012)} l${f(-H * 0.008)} 0 l0 ${f(H * 0.006)} Q${f(x + H * 0.01)} ${f(y - H * 0.008)} ${f(x)} ${f(y)} Z`
  }
  add(out, 'inkfill', ducks)
  // Raureifbäume am Ufer: Weide, Ulme, Pappel im Wechsel, nicht vor dem Uhrturm, der Banktür und der Wache
  let trunks = ''
  let frost = ''
  let edge = ''
  let branches = ''
  const seq: RimeKind[] = ['weide', 'pappel', 'ulme', 'weide', 'ulme', 'pappel', 'ulme']
  let ti = Math.floor(r() * 7)
  let gi = 0
  for (let x = 20 + r() * 40; x < W - 10; ) {
    // Gruppen aus ein bis drei Bäumen, dazwischen freie Sicht auf die Straße
    const n = [2, 1, 3, 2, 1][gi++ % 5]
    let gx = x
    for (let k = 0; k < n; k++) {
      if (Math.abs(gx - mx) < H * 0.16 || Math.abs(gx - bx) < bw * 0.32 || Math.abs(gx - qx) < qw * 0.4) break
      const kind = seq[ti++ % seq.length]
      const h = H * (kind === 'pappel' ? 0.28 + r() * 0.08 : kind === 'ulme' ? 0.2 + r() * 0.07 : 0.23 + r() * 0.06) * (k === 1 ? 0.85 : 1)
      const tr = rimeTree(gx, y0 + H * 0.024 + (k === 1 ? H * 0.008 : 0), h, r, kind)
      trunks += tr.trunk
      frost += tr.frost
      edge += tr.edge
      branches += tr.branches
      gx += H * (kind === 'pappel' ? 0.08 : 0.13) + r() * H * 0.03
    }
    x = gx + H * (0.3 + r() * 0.3)
  }
  add(out, 'snow', frost)
  add(out, 'twig', edge + branches)
  add(out, 'inkfill', trunks)
  mist(c, 0.53, 0.12)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  const Y = H * 0.975
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [2, 3, 4])
    if (k === 0) {
      // Opa auf der Bank am Telefon, er hält den Hörer ans Ohr
      add(out, 'ink', bench(x - H * 0.08, Y, H * 0.16, H * 0.06))
      person(c, x - H * 0.02, H * 0.11, 1, 'sitz', Y - H * 0.005)
      const hx = x - H * 0.02 + H * 0.06
      add(out, 'ink', `M${f(x - H * 0.015)} ${f(Y - H * 0.085)} L${f(hx - H * 0.02)} ${f(Y - H * 0.1)} L${f(hx - H * 0.035)} ${f(Y - H * 0.115)}`)
      add(out, 'inkfill', rect(hx - H * 0.042, Y - H * 0.13, H * 0.01, H * 0.02))
      add(out, 'ink', `M${f(hx - H * 0.02)} ${f(Y - H * 0.15)} q${f(H * 0.01)} ${f(-H * 0.008)} ${f(H * 0.02)} 0 M${f(hx - H * 0.016)} ${f(Y - H * 0.165)} q${f(H * 0.015)} ${f(-H * 0.012)} ${f(H * 0.03)} 0`)
    } else if (k === 1) {
      // Polizistin mit Aufsteller gegen Betrug, eine Frau liest den Zettel
      add(out, 'ink', `M${f(x - H * 0.1)} ${f(Y)} L${f(x - H * 0.085)} ${f(Y - H * 0.08)} L${f(x - H * 0.07)} ${f(Y)}`)
      add(out, 'wall', rect(x - H * 0.115, Y - H * 0.12, H * 0.06, H * 0.05))
      add(out, 'accent', rect(x - H * 0.108, Y - H * 0.112, H * 0.046, H * 0.01))
      const hand = person(c, x, H * 0.12, 1, 'trag')
      add(out, 'wall', rect(hand.x, hand.y - H * 0.012, H * 0.016, H * 0.02))
      add(out, 'roof', rect(x - H * 0.012, Y - H * 0.135, H * 0.028, H * 0.008))
      person(c, x + H * 0.08, H * 0.11, -1, 'schau')
    } else if (k === 2) {
      // Briefträger schiebt sein Rad mit grüner Tasche
      person(c, x - H * 0.04, H * 0.115, 1, 'schieb')
      add(out, 'ink', bicycle(x, Y, H * 0.055))
      add(out, 'leaf', rect(x + H * 0.06, Y - H * 0.07, H * 0.035, H * 0.025))
    } else if (k === 3) {
      // zwei Alte gehen im Mantel spazieren
      coatPerson(c, x - H * 0.03, H * 0.11, 1)
      coatPerson(c, x + H * 0.04, H * 0.105, 1)
    } else {
      // Mädchen fotografiert die Weiden mit dem Handy
      const hand = person(c, x, H * 0.1, -1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.01, hand.y - H * 0.012, H * 0.012, H * 0.018))
    }
  })
  edgeTrees(c, (x, h, d) => {
    const tr = rimeTree(x + 6, H * 0.975, h * 0.85, r, d > 0 ? 'ulme' : 'weide')
    add(out, 'snow', tr.frost)
    add(out, 'twig', tr.edge + tr.branches)
    add(out, 'inkfill', tr.trunk)
  })
}

/**
 * Leifeng-Pagode (雷峰塔): achteckig, fünf Stockwerke mit weit ausladenden Traufen und Umgängen, oben ein Knauf; Boden bei y,
 * unterste Breite w
 */
function leifeng(cx: number, y: number, w: number, h: number): { body: string; eaves: string; rails: string; top: string } {
  let body = rect(cx - w * 0.56, y - h * 0.06, w * 1.12, h * 0.06)
  let eaves = ''
  let rails = ''
  let yy = y - h * 0.06
  const fl = 5
  for (let k = 0; k < fl; k++) {
    const s = 1 - k * 0.11
    const fh = h * (k ? 0.12 : 0.16)
    body += rect(cx - w * 0.36 * s, yy - fh, w * 0.72 * s, fh)
    rails += rect(cx - w * 0.06 * s, yy - fh * 0.75, w * 0.12 * s, fh * 0.6)
    yy -= fh
    eaves += roof(cx, yy + h * 0.01, w * 1.06 * s, h * 0.06)
    if (k < fl - 1) rails += rect(cx - w * 0.42 * s, yy - h * 0.018, w * 0.84 * s, h * 0.006)
    yy -= h * 0.02
  }
  const top = roof(cx, yy, w * 0.5, h * 0.1) + rect(cx - w * 0.015, yy - h * 0.2, w * 0.03, h * 0.12) + circle(cx, yy - h * 0.13, w * 0.04)
  return { body, eaves, rails, top }
}

/** Steinlaterne im See (三潭印月): runde Steinkugel mit fünf runden Löchern auf einem Sockel, darüber Dächlein und Kürbis */
function stoneLantern(cx: number, y: number, s: number): { stone: string; holes: string; mirror: string } {
  const stone =
    rect(cx - s * 0.08, y - s * 0.32, s * 0.16, s * 0.32) +
    `M${f(cx - s * 0.2)} ${f(y - s * 0.32)} H${f(cx + s * 0.2)} L${f(cx + s * 0.14)} ${f(y - s * 0.38)} H${f(cx - s * 0.14)} Z` +
    circle(cx, y - s * 0.56, s * 0.2) +
    `M${f(cx - s * 0.24)} ${f(y - s * 0.74)} Q${f(cx)} ${f(y - s * 0.9)} ${f(cx + s * 0.24)} ${f(y - s * 0.74)} Z` +
    circle(cx, y - s * 0.9, s * 0.06) +
    circle(cx, y - s * 1.0, s * 0.045)
  let holes = ''
  for (const k of [-2, -1, 0, 1, 2]) holes += circle(cx + k * s * 0.075, y - s * 0.56, s * 0.026)
  const mirror = `M${f(cx - s * 0.12)} ${f(y + s * 0.05)} h${f(s * 0.24)} M${f(cx - s * 0.08)} ${f(y + s * 0.13)} h${f(s * 0.16)} M${f(cx - s * 0.1)} ${f(y + s * 0.22)} h${f(s * 0.18)}`
  return { stone, holes, mirror }
}

/** Verwelkter Lotus im November (残荷): geknickte Stiele, hängende braune Blätter, leere Samenkapseln; Wasserlinie y */
function deadLotus(x: number, y: number, s: number, r: () => number): { stems: string; leaves: string; pods: string } {
  let stems = ''
  let leaves = ''
  let pods = ''
  const n = 4 + Math.floor(r() * 4)
  for (let k = 0; k < n; k++) {
    const sx = x + (k - n / 2) * s * 0.22 + (r() - 0.5) * s * 0.1
    const h = s * (0.4 + r() * 0.5)
    const bend = r()
    if (bend < 0.4) {
      // geknickt: der obere Teil hängt herab
      const kx = sx + (r() - 0.5) * s * 0.1
      const ky = y - h
      const ex = kx + (r() < 0.5 ? -1 : 1) * s * (0.15 + r() * 0.1)
      stems += `M${f(sx)} ${f(y)} L${f(kx)} ${f(ky)} L${f(ex)} ${f(ky + s * 0.25)}`
      leaves += `M${f(ex - s * 0.1)} ${f(ky + s * 0.25)} q${f(s * 0.1)} ${f(s * 0.14)} ${f(s * 0.2)} 0 q${f(-s * 0.1)} ${f(s * 0.04)} ${f(-s * 0.2)} 0 Z`
    } else if (bend < 0.75) {
      // eingerolltes Blatt wie eine Tüte
      stems += `M${f(sx)} ${f(y)} q${f(s * 0.03)} ${f(-h * 0.5)} 0 ${f(-h)}`
      leaves += `M${f(sx - s * 0.14)} ${f(y - h - s * 0.02)} Q${f(sx)} ${f(y - h + s * 0.12)} ${f(sx + s * 0.12)} ${f(y - h - s * 0.06)} Q${f(sx + s * 0.02)} ${f(y - h - s * 0.12)} ${f(sx - s * 0.14)} ${f(y - h - s * 0.02)} Z`
    } else {
      // Samenkapsel, nach unten geneigt
      stems += `M${f(sx)} ${f(y)} q${f(-s * 0.02)} ${f(-h * 0.6)} ${f(s * 0.06)} ${f(-h)}`
      pods += `M${f(sx + s * 0.02)} ${f(y - h - s * 0.02)} l${f(s * 0.12)} ${f(s * 0.02)} l${f(-s * 0.02)} ${f(s * 0.08)} Z`
    }
  }
  return { stems, leaves, pods }
}

/** Ruderboot mit Dach (手划船) auf dem Westsee: flacher Rumpf, gewölbtes Dach in der Mitte, Ruderer hinten */
function canopyBoat(x: number, y: number, s: number, dir = 1): { hull: string; canopy: string; man: string } {
  const hull = `M${f(x - s * 0.5)} ${f(y - s * 0.1)} Q${f(x)} ${f(y + s * 0.06)} ${f(x + s * 0.5)} ${f(y - s * 0.12)} L${f(x + s * 0.42)} ${f(y - s * 0.04)} Q${f(x)} ${f(y + s * 0.1)} ${f(x - s * 0.42)} ${f(y - s * 0.02)} Z`
  const canopy = `M${f(x - s * 0.2)} ${f(y - s * 0.08)} V${f(y - s * 0.26)} Q${f(x)} ${f(y - s * 0.36)} ${f(x + s * 0.2)} ${f(y - s * 0.26)} V${f(y - s * 0.08)} Z`
  const mx = x - dir * s * 0.36
  const man = `M${f(mx)} ${f(y - s * 0.08)} L${f(mx)} ${f(y - s * 0.38)} M${f(mx)} ${f(y - s * 0.3)} L${f(mx - dir * s * 0.2)} ${f(y + s * 0.06)}` + circle(mx, y - s * 0.44, s * 0.05)
  return { hull, canopy, man }
}

/**
 * HSK 5, Wofür wir Geld ausgeben: November am Westsee in Hangzhou, das Bild auf der Rückseite des Ein-Yuan-Scheins. Drei
 * Steinlaternen stehen im Wasser vor der kleinen Insel, ein langer Damm mit Bogenbrücken und Weiden zieht über den See,
 * dahinter auf dem Hügel die Leifeng-Pagode im Dunst; verwelkter Lotus, Ruderboote; unten am Ufer hält einer einen
 * Ein-Yuan-Schein vor die Laternen
 */
function westsee(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.2 + r() * 100, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.22, vary: 0.05, wide: [1.2, 2], gap: [-0.4, 0.1], shoulders: 2 })
  const y0 = H * 0.44
  const lx = between(c, W * (0.28 + r() * 0.05))
  const px = between(c, W * (0.72 + r() * 0.05))
  // der See reicht vom Damm bis vor die Stationen
  add(out, 'water', `M-20 ${f(y0 - H * 0.01)} H${f(W + 20)} V${f(H * 0.62)} H-20 Z`)
  // Hügel mit der Pagode
  add(out, 'far', `M${f(px - H * 0.7)} ${f(y0)} Q${f(px - H * 0.3)} ${f(y0 - H * 0.13)} ${f(px)} ${f(y0 - H * 0.15)} Q${f(px + H * 0.35)} ${f(y0 - H * 0.14)} ${f(px + H * 0.75)} ${f(y0)} Z`)
  const lf = leifeng(px, y0 - H * 0.145, H * 0.13, H * 0.3)
  add(out, 'arch', lf.body)
  add(out, 'wall', lf.rails)
  add(out, 'roof', lf.eaves + lf.top)
  // Bäume am Pagodenhügel
  let hillTrees = ''
  for (let k = 0; k < 9; k++) {
    const tx = px + (k < 4 ? -1 : 1) * H * (0.12 + (k % 4) * 0.1 + r() * 0.04)
    const ty = y0 - H * 0.15 + Math.abs(tx - px) * 0.22
    hillTrees += circle(tx, ty - H * 0.015, H * (0.02 + r() * 0.012))
  }
  add(out, 'leaf', hillTrees)
  mist(c, 0.37, 0.07)
  // der Damm (苏堤): flacher Streifen über den See mit wenigen Bogenbrücken verschiedener Größe; auf dem Damm im Wechsel
  // ein Weidenpaar, ein runder Kampferbaum, kahle Pfirsichbäume, eine einzelne Weide
  let dam = ''
  let bridges = ''
  let railsD = ''
  let mirrors = ''
  let twigs = ''
  let trunks = ''
  let camph = ''
  let peach = ''
  const groups = ['weiden', 'kampfer', 'pfirsich', 'weide', 'kampfer', 'weiden', 'pfirsich'] as const
  let gi = Math.floor(r() * groups.length)
  let bi = 0
  for (let x = -20; x < W + 20; ) {
    const seg = H * (0.5 + r() * 0.4)
    const skip = Math.abs(x + seg / 2 - lx) < H * 0.45
    if (!skip) {
      dam += rect(x, y0 - H * 0.012, seg, H * 0.012)
      // zwei Baumgruppen je Abschnitt
      for (let q = 0; q < 2; q++) {
        const gx = x + seg * (0.22 + q * 0.5) + (r() - 0.5) * H * 0.04
        const g = groups[gi++ % groups.length]
        if (g === 'weiden' || g === 'weide')
          for (let k = 0; k < (g === 'weiden' ? 2 : 1); k++) {
            const wl = willow(gx + k * H * 0.09, y0 - H * 0.01, H * (0.1 + r() * 0.04), r)
            trunks += wl.trunk
            twigs += wl.twigs
          }
        else if (g === 'kampfer') {
          trunks += `M${f(gx)} ${f(y0 - H * 0.01)} V${f(y0 - H * 0.06)}`
          for (let k = 0; k < 5; k++) camph += circle(gx + (k - 2) * H * 0.022, y0 - H * (0.08 + (k % 2) * 0.025), H * (0.028 + r() * 0.008))
        } else {
          peach += bareTree(gx, y0 - H * 0.01, H * 0.08, r) + bareTree(gx + H * 0.07, y0 - H * 0.01, H * 0.065, r, -1)
        }
      }
    }
    x += seg
    if (x > W + 20) break
    const bw = H * [0.14, 0.24, 0.17][bi % 3]
    if (Math.abs(x + bw / 2 - lx) > H * 0.45 && Math.abs(x + bw / 2 - px) > H * 0.15) {
      bi++
      bridges += archBridge(x + bw / 2, y0, bw)
      railsD += archRail(x + bw / 2, y0, bw)
      mirrors += archMirror(x + bw / 2, y0, bw)
    }
    x += bw
  }
  add(out, 'leaf', camph)
  add(out, 'ink', peach)
  add(out, 'arch', dam)
  add(out, 'wall', bridges)
  add(out, 'ink', railsD + trunks)
  add(out, 'twig', twigs)
  add(out, 'ripple', mirrors)
  // Wasserhalle (水榭) am Ufer: Halle auf Pfählen über dem Wasser, Gittertüren, Geländer, geschwungenes Dach, daneben ein
  // Wandelgang mit Rundfenstern und eine Trauerweide
  {
    const sx = between(c, W * 0.1)
    if (Math.abs(sx - lx) > H * 0.8 && Math.abs(sx - px) > H * 0.8) {
      const w = H * 0.26
      const hy = y0 + H * 0.01
      const top = hy - H * 0.07
      let stilts = ''
      for (let k = 0; k <= 5; k++) stilts += rect(sx - w / 2 + (k * w) / 5 - H * 0.003, hy, H * 0.006, H * 0.03)
      add(out, 'roof', stilts + rect(sx - w * 0.55, hy - H * 0.006, w * 1.1, H * 0.008))
      add(out, 'arch-far', rect(sx - w / 2, top, w, hy - top))
      add(out, 'wall', rect(sx - w * 0.4, top + H * 0.015, w * 0.8, H * 0.045))
      const hd = hallDetail(sx - w / 2, top, w, hy, H)
      add(out, 'twig', hd.lattice)
      add(out, 'roof', hd.cols + hd.script)
      add(out, 'glow', hd.plaque)
      let rail = `M${f(sx - w * 0.55)} ${f(hy - H * 0.02)} H${f(sx + w * 0.55)}`
      for (let k = 0; k <= 10; k++) rail += `M${f(sx - w * 0.55 + (k * w * 1.1) / 10)} ${f(hy - H * 0.006)} v${f(-H * 0.014)}`
      add(out, 'ink', rail)
      add(out, 'roof', roof(sx, top + H * 0.004, w * 1.3, H * 0.06))
      add(out, 'ripple', `M${f(sx - w * 0.5)} ${f(hy + H * 0.04)} h${f(w * 0.4)} M${f(sx + w * 0.05)} ${f(hy + H * 0.05)} h${f(w * 0.35)}`)
      // Wandelgang nach rechts mit Rundfenstern
      const gx = sx + w * 0.55
      const gw = H * 0.3
      add(out, 'wall', rect(gx, hy - H * 0.04, gw, H * 0.04))
      let moons = ''
      for (let k = 0; k < 3; k++) moons += circle(gx + gw * (0.2 + k * 0.3), hy - H * 0.022, H * 0.011)
      add(out, 'arch', moons)
      add(out, 'roof', `M${f(gx - H * 0.006)} ${f(hy - H * 0.038)} L${f(gx + H * 0.01)} ${f(hy - H * 0.054)} H${f(gx + gw - H * 0.01)} L${f(gx + gw + H * 0.006)} ${f(hy - H * 0.038)} Z`)
      const wl = willow(sx - w * 0.75, hy, H * 0.16, r)
      add(out, 'ink', wl.trunk)
      add(out, 'twig', wl.twigs)
    }
  }
  // die kleine Insel mit Pavillon und Bäumen hinter den Laternen, die drei Laternen davor
  add(out, 'far', `M${f(lx - H * 0.36)} ${f(y0 + H * 0.005)} Q${f(lx - H * 0.2)} ${f(y0 - H * 0.04)} ${f(lx)} ${f(y0 - H * 0.045)} Q${f(lx + H * 0.22)} ${f(y0 - H * 0.04)} ${f(lx + H * 0.34)} ${f(y0 + H * 0.005)} Z`)
  add(out, 'arch', pavilion(lx - H * 0.08, y0 - H * 0.03, H * 0.13))
  let isle = ''
  for (let k = 0; k < 6; k++) isle += circle(lx + H * (0.02 + k * 0.045), y0 - H * (0.06 + (k % 2) * 0.02), H * (0.025 + r() * 0.01))
  add(out, 'leaf', isle)
  // Zickzackbrücke (九曲桥) vom Pavillon nach links übers Wasser
  let zig = ''
  for (const dy of [0, -H * 0.008]) {
    zig += `M${f(lx - H * 0.14)} ${f(y0 - H * 0.012 + dy)}`
    for (let k = 1; k <= 5; k++) zig += ` L${f(lx - H * 0.14 - k * H * 0.05)} ${f(y0 - H * 0.012 + dy + (k % 2 ? H * 0.012 : 0))}`
  }
  add(out, 'ink', zig)
  let stones = ''
  let holes = ''
  let lmir = ''
  for (const [dx, dy, s] of [
    [-0.28, 0.035, 0.18],
    [0.02, 0.06, 0.21],
    [0.3, 0.03, 0.17],
  ]) {
    const sl = stoneLantern(lx + H * dx, y0 + H * dy, H * s)
    stones += sl.stone
    holes += sl.holes
    lmir += sl.mirror
  }
  add(out, 'wall', stones)
  add(out, 'glow', holes)
  add(out, 'ripple', lmir)
  // verwelkter Lotus und Boote im See
  let stems = ''
  let leaves = ''
  let pods = ''
  for (let x = 40 + r() * 80; x < W - 30; x += H * (0.5 + r() * 0.6)) {
    if (Math.abs(x - lx) < H * 0.45 || Math.abs(x - between(c, W * 0.1)) < H * 0.4) continue
    const dl = deadLotus(x, y0 + H * (0.06 + r() * 0.03), H * 0.12, r)
    stems += dl.stems
    leaves += dl.leaves
    pods += dl.pods
  }
  add(out, 'ink', stems)
  add(out, 'inkfill', leaves + pods)
  for (const fx of [0.12, 0.5, 0.9]) {
    const x = between(c, W * fx + (r() - 0.5) * 60)
    if (Math.abs(x - lx) < H * 0.5 || Math.abs(x - px) < H * 0.2 || Math.abs(x - between(c, W * 0.1)) < H * 0.4) continue
    const cb = canopyBoat(x, y0 + H * 0.045, H * 0.11, fx < 0.5 ? 1 : -1)
    add(out, 'inkfill', cb.hull)
    add(out, 'roof', cb.canopy)
    add(out, 'ink', cb.man)
  }
  mist(c, 0.52, 0.12)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  const Y = H * 0.975
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 2, 4])
    if (k === 0) {
      // er hält den Ein-Yuan-Schein hoch und vergleicht, sie lacht
      const hand = person(c, x, H * 0.12, 1, 'schau')
      add(out, 'leaf', rect(hand.x - H * 0.005, hand.y - H * 0.03, H * 0.06, H * 0.03))
      add(out, 'wall', circle(hand.x + H * 0.04, hand.y - H * 0.015, H * 0.008))
      person(c, x + H * 0.13, H * 0.11, -1, 'jubel')
    } else if (k === 1) {
      // zwei unter einem Schirm, Novemberregen
      const hand = person(c, x - H * 0.02, H * 0.11, 1, 'geh')
      person(c, x + H * 0.04, H * 0.105, 1, 'geh')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} V${f(Y - H * 0.16)}`)
      add(out, 'roof', `M${f(hand.x - H * 0.08)} ${f(Y - H * 0.15)} Q${f(hand.x)} ${f(Y - H * 0.2)} ${f(hand.x + H * 0.08)} ${f(Y - H * 0.15)} Z`)
    } else if (k === 2) {
      // Fotograf mit Stativ
      add(out, 'ink', `M${f(x)} ${f(Y)} L${f(x + H * 0.02)} ${f(Y - H * 0.08)} L${f(x + H * 0.04)} ${f(Y)} M${f(x + H * 0.02)} ${f(Y - H * 0.08)} V${f(Y)}`)
      add(out, 'inkfill', rect(x + H * 0.008, Y - H * 0.095, H * 0.026, H * 0.016))
      person(c, x + H * 0.08, H * 0.115, -1, 'schau')
    } else if (k === 3) {
      // Teeverkäuferin mit Longjing in Körben
      person(c, x, H * 0.11, 1, 'sitz')
      add(out, 'roof', rect(x + H * 0.05, Y - H * 0.04, H * 0.06, H * 0.04) + rect(x + H * 0.12, Y - H * 0.03, H * 0.05, H * 0.03))
      add(out, 'leaf', `M${f(x + H * 0.05)} ${f(Y - H * 0.04)} q${f(H * 0.03)} ${f(-H * 0.02)} ${f(H * 0.06)} 0 Z`)
      person(c, x + H * 0.24, H * 0.11, -1, 'schau')
    } else {
      // Kind füttert die Karpfen über das Geländer
      add(out, 'wall', rect(x - H * 0.1, Y - H * 0.05, H * 0.2, H * 0.008) + rect(x - H * 0.1, Y - H * 0.05, H * 0.008, H * 0.05) + rect(x + H * 0.092, Y - H * 0.05, H * 0.008, H * 0.05))
      person(c, x, H * 0.08, 1, 'schau')
      add(out, 'accent', circle(x + H * 0.07, Y + H * 0.004, H * 0.008) + circle(x + H * 0.11, Y + H * 0.006, H * 0.007))
    }
  })
  edgeTrees(c, (x, h) => {
    const wl = willow(x + 6, H * 0.975, h * 0.8, r)
    add(out, 'ink', wl.trunk)
    add(out, 'twig', wl.twigs)
  })
}

/** Kiefer mit Schnee auf den Polstern: wie `pine`, auf jedem Polster eine weiße Kappe; Boden bei y */
function snowPine(x: number, y: number, h: number, r: () => number, lean = 1): { trunk: string; pads: string; snow: string } {
  const top = { x: x + lean * h * 0.18, y: y - h }
  const trunk = `M${f(x)} ${f(y)} C${f(x + lean * h * 0.15)} ${f(y - h * 0.35)} ${f(x - lean * h * 0.08)} ${f(y - h * 0.6)} ${f(top.x)} ${f(top.y)}`
  let pads = ''
  let snow = ''
  const n = 3 + Math.floor(r() * 2)
  for (let i = 0; i < n; i++) {
    const t = 0.45 + (i / n) * 0.55
    const px = x + lean * h * (0.05 + (i % 2 ? 0.3 : -0.12)) * (1 - t * 0.3)
    const py = y - h * t
    const pw = h * (0.3 - i * 0.04) * (0.85 + r() * 0.3)
    const ph = pw * 0.28
    pads += `M${f(px - pw)} ${f(py)} Q${f(px - pw * 0.6)} ${f(py - ph * 1.6)} ${f(px)} ${f(py - ph)} Q${f(px + pw * 0.6)} ${f(py - ph * 1.7)} ${f(px + pw)} ${f(py)} Q${f(px)} ${f(py + ph * 0.5)} ${f(px - pw)} ${f(py)} Z`
    snow += `M${f(px - pw * 0.7)} ${f(py - ph * 0.62)} Q${f(px - pw * 0.5)} ${f(py - ph * 1.5)} ${f(px)} ${f(py - ph * 0.98)} Q${f(px + pw * 0.5)} ${f(py - ph * 1.58)} ${f(px + pw * 0.72)} ${f(py - ph * 0.68)} Q${f(px)} ${f(py - ph * 1.0)} ${f(px - pw * 0.7)} ${f(py - ph * 0.62)} Z`
  }
  return { trunk, pads, snow }
}

/**
 * Südliches Himmelstor (南天门) im Sattel: roter Torbau mit rundem Durchgang, darauf eine Halle mit Ziegeldach, seitlich ein
 * Stück rote Mauer; Boden bei y, Breite w
 */
function heavenGate(cx: number, y: number, w: number): { red: string; hole: string; hall: string; roofs: string; plaque: string } {
  const bh = w * 0.42
  const red = rect(cx - w / 2, y - bh, w, bh) + rect(cx - w * 1.1, y - bh * 0.45, w * 0.6, bh * 0.45) + rect(cx + w * 0.5, y - bh * 0.4, w * 0.6, bh * 0.4)
  const aw = w * 0.22
  const hole = `M${f(cx - aw / 2)} ${f(y)} V${f(y - bh * 0.5)} A${f(aw / 2)} ${f(aw / 2)} 0 0 1 ${f(cx + aw / 2)} ${f(y - bh * 0.5)} V${f(y)} Z`
  const hh = w * 0.26
  const hall = rect(cx - w * 0.34, y - bh - hh, w * 0.68, hh)
  const roofs = roof(cx, y - bh - hh + 1, w * 0.95, w * 0.2) + rect(cx - w * 0.54, y - bh - w * 0.02, w * 1.08, w * 0.03) + roof(cx - w * 0.8, y - bh * 0.45, w * 0.64, w * 0.07) + roof(cx + w * 0.8, y - bh * 0.4, w * 0.64, w * 0.07)
  const plaque = rect(cx - w * 0.12, y - bh * 0.86, w * 0.24, bh * 0.16)
  return { red, hole, hall, roofs, plaque }
}

/**
 * HSK 5, Beamtenprüfung oder eigener Weg: Dezember am Taishan. Die lange, steile Treppe der achtzehn Kehren führt durch die
 * Schlucht hinauf zum Südlichen Himmelstor im Sattel, links und rechts Gipfel mit Schnee, oben der Tempel; Kiefern tragen
 * Schnee, an den Felsen rote Inschriften; unten Träger mit der Tragestange, Wanderer mit Stöcken, Schlösser am Geländer
 */
function taishan(c: Ctx) {
  const { W, H, r, out } = c
  const y0 = H * 0.48
  const gx = between(c, W * (0.42 + r() * 0.08))
  // Sonnenaufgang (泰山日出): rote Sonne mit weitem Hof über dem Wolkenmeer, Wolkenstreifen davor
  const sunX = gx + H * 1.5 < W - H * 0.25 ? gx + H * 1.5 : gx - H * 1.5
  const sunY = H * 0.17
  sky(c, null, 0.05)
  add(out, 'halo', circle(sunX, sunY, H * 0.24) + circle(sunX, sunY, H * 0.16) + circle(sunX, sunY, H * 0.1))
  add(out, 'sun', circle(sunX, sunY, H * 0.055))
  add(
    out,
    'cloud',
    `M${f(sunX - H * 0.36)} ${f(sunY + H * 0.04)} q${f(H * 0.22)} ${f(-H * 0.025)} ${f(H * 0.48)} ${f(-H * 0.006)} M${f(sunX - H * 0.12)} ${f(sunY + H * 0.07)} q${f(H * 0.2)} ${f(-H * 0.018)} ${f(H * 0.4)} 0`,
  )
  mountains(c, 'far2', 'steil', { base: 0.4, top: 0.16, vary: 0.06, wide: [0.8, 1.3], gap: [-0.3, 0.1], shoulders: 2 })
  // Wolkenmeer: Ballen mit Schwüngen, darunter ein geschlossenes Band, aus dem die fernen Gipfel ragen
  const cloudSea = (x0: number, x1: number, y: number, s: number, band: number) => {
    let body = ''
    let line = ''
    for (let x = x0; x < x1; ) {
      const w = s * (1.4 + r() * 1.4)
      const h = s * (0.35 + r() * 0.3)
      body += `M${f(x)} ${f(y)} Q${f(x + w * 0.04)} ${f(y - h * 0.9)} ${f(x + w * 0.3)} ${f(y - h * 0.8)} Q${f(x + w * 0.45)} ${f(y - h * 1.45)} ${f(x + w * 0.66)} ${f(y - h * 0.95)} Q${f(x + w * 0.92)} ${f(y - h * 1.0)} ${f(x + w)} ${f(y)}${band > 0 ? '' : ` Q${f(x + w * 0.75)} ${f(y + h * 0.35)} ${f(x + w * 0.5)} ${f(y + h * 0.2)} Q${f(x + w * 0.25)} ${f(y + h * 0.4)} ${f(x)} ${f(y)}`} Z`
      line += `M${f(x + w * 0.04)} ${f(y - h * 0.3)} Q${f(x + w * 0.06)} ${f(y - h * 0.85)} ${f(x + w * 0.3)} ${f(y - h * 0.8)} q${f(w * 0.05)} ${f(h * 0.3)} ${f(w * 0.16)} ${f(h * 0.15)}`
      line += `M${f(x + w * 0.3)} ${f(y - h * 0.8)} Q${f(x + w * 0.45)} ${f(y - h * 1.45)} ${f(x + w * 0.66)} ${f(y - h * 0.95)} q${f(-w * 0.04)} ${f(h * 0.3)} ${f(w * 0.1)} ${f(h * 0.3)}`
      x += w * (0.55 + r() * 0.2)
    }
    if (band > 0) body += rect(x0, y - 1, x1 - x0, band)
    add(out, 'snow', body)
    add(out, 'farline', line)
  }
  cloudSea(-40, W + 20, H * 0.37, H * 0.13, H * 0.1)
  // das Bergmassiv: links ein Gipfel, im Sattel das Südliche Himmelstor, rechts der höchste Gipfel (玉皇顶).
  // Umriss als Linienzug mit kleinen Felsstufen, damit alles auf dem Kamm genau auf dem Fels steht
  // Höhen über der Grundlinie gestaucht, damit Gipfeltempel und Tor unter dem Rand bleiben
  const Z = (y: number) => y0 - (y0 - y) * 0.84
  const sy = Z(H * 0.21)
  const pl = { x: gx - H * 0.34, y: Z(H * 0.1) }
  const pr = { x: gx + H * 0.44, y: Z(H * 0.065) }
  const L = gx - H * 1.25
  const R = gx + H * 1.35
  const key: [number, number][] = [
    [L, y0 + H * 0.02],
    [gx - H * 1.0, Z(H * 0.36)],
    [gx - H * 0.78, Z(H * 0.26)],
    [gx - H * 0.58, Z(H * 0.2)],
    [pl.x - H * 0.08, pl.y + H * 0.025],
    [pl.x, pl.y],
    [gx - H * 0.2, Z(H * 0.15)],
    [gx - H * 0.08, sy - H * 0.004],
    [gx, sy],
    [gx + H * 0.1, sy - H * 0.012],
    [gx + H * 0.24, Z(H * 0.13)],
    [pr.x - H * 0.07, pr.y + H * 0.02],
    [pr.x, pr.y],
    [gx + H * 0.62, Z(H * 0.1)],
    [gx + H * 0.84, Z(H * 0.19)],
    [gx + H * 1.04, Z(H * 0.3)],
    [gx + H * 1.18, Z(H * 0.38)],
    [R, y0 + H * 0.02],
  ]
  const pts: [number, number][] = []
  for (let k = 0; k < key.length - 1; k++) {
    const [ax, ay] = key[k]
    const [bx, by] = key[k + 1]
    const n = Math.max(1, Math.round((bx - ax) / (H * 0.035)))
    for (let q = 0; q < n; q++) {
      const t = q / n
      const j = q === 0 ? 0 : (r() - 0.5) * H * 0.014
      pts.push([ax + (bx - ax) * t, ay + (by - ay) * t + j])
    }
  }
  pts.push(key[key.length - 1])
  const ridge = (x: number) => {
    for (let k = 0; k < pts.length - 1; k++) {
      const [ax, ay] = pts[k]
      const [bx, by] = pts[k + 1]
      if (x >= ax && x <= bx) return ay + ((by - ay) * (x - ax)) / (bx - ax || 1)
    }
    return y0
  }
  add(out, 'far', 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L') + ` L${f(R)} ${f(y0 + H * 0.04)} L${f(L)} ${f(y0 + H * 0.04)} Z`)
  // Schattenwände: unter dem Kamm auf der abgewandten Seite jedes Gipfels eine dunklere Felsfläche
  const face = (x0: number, x1: number, depth: number) => {
    const seg = pts.filter(([x]) => x >= x0 && x <= x1)
    if (seg.length < 2) return ''
    const [ax, ay] = seg[0]
    const [bx, by] = seg[seg.length - 1]
    let d = 'M' + seg.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')
    d += ` L${f(bx - H * 0.01)} ${f(by + depth * 0.5)} Q${f((ax + bx) / 2 + H * 0.04)} ${f(Math.max(ay, by) + depth * 1.1)} ${f(ax + H * 0.015)} ${f(ay + depth)} Z`
    return d
  }
  add(out, 'arch-far', face(pl.x, gx - H * 0.1, H * 0.16) + face(pr.x, gx + H * 0.95, H * 0.2) + face(gx - H * 0.78, gx - H * 0.52, H * 0.1))
  // Felsfalten von den Gipfeln abwärts und kurze Pinselstriche (皴)
  let folds = ''
  let cun = ''
  for (let k = 0; k < 26; k++) {
    const x = L + H * 0.2 + r() * (R - L - H * 0.4)
    if (Math.abs(x - gx) < H * 0.12) continue
    const top = ridge(x) + H * 0.012
    const len = H * (0.06 + r() * 0.1)
    if (top + len > y0 - H * 0.04) continue
    const d = x < gx ? -1 : 1
    folds += `M${f(x)} ${f(top)} q${f(d * H * 0.01)} ${f(len * 0.5)} ${f(d * H * 0.004)} ${f(len)}`
  }
  for (let k = 0; k < 90; k++) {
    const x = L + H * 0.2 + r() * (R - L - H * 0.4)
    if (Math.abs(x - gx) < H * 0.1) continue
    const top = ridge(x) + H * 0.03
    if (top > y0 - H * 0.08) continue
    const y = top + r() * (y0 - H * 0.06 - top)
    const len = H * (0.02 + r() * 0.03)
    cun += `M${f(x)} ${f(y)} l${f((x < gx ? -1 : 1) * len * 0.45)} ${f(len)}`
  }
  add(out, 'farline', cun)
  add(out, 'twig', folds)
  // Schnee auf den Gipfeln, als gezackte Kappe dem Kamm entlang
  const cap = (x0: number, x1: number, depth: number) => {
    const seg = pts.filter(([x]) => x >= x0 && x <= x1)
    if (seg.length < 2) return ''
    let d = 'M' + seg.map(([x, y]) => `${f(x)} ${f(y - 0.5)}`).join(' L')
    for (let k = seg.length - 1; k >= 0; k--) {
      const [x, y] = seg[k]
      d += ` L${f(x)} ${f(y + depth * (k % 2 ? 1 : 0.45) * Math.sin(((k + 0.5) / seg.length) * Math.PI))}`
    }
    return d + ' Z'
  }
  add(out, 'snow', cap(pl.x - H * 0.16, pl.x + H * 0.12, H * 0.05) + cap(pr.x - H * 0.14, pr.x + H * 0.18, H * 0.06) + cap(gx - H * 0.8, gx - H * 0.62, H * 0.03))
  // Kiefern, die sich an den Kamm klammern: Fuß genau auf dem Umriss, nach außen geneigt
  {
    let trunks = ''
    let pads = ''
    let snow = ''
    for (const dx of [-0.9, -0.66, -0.48, -0.2, 0.26, 0.64, 0.78, 0.98]) {
      const x = gx + H * dx
      const p = snowPine(x, ridge(x) + H * 0.008, H * (0.06 + r() * 0.03), r, dx < 0 ? -1 : 1)
      trunks += p.trunk
      pads += p.pads
      snow += p.snow
    }
    add(out, 'ink', trunks)
    add(out, 'inkfill', pads)
    add(out, 'snow', snow)
  }
  // Wolkenfetzen an den Flanken, die Schlucht mit der Treppe bleibt frei
  cloudSea(gx - H * 1.15, gx - H * 0.42, H * 0.37, H * 0.09, 0)
  cloudSea(gx + H * 0.36, gx + H * 1.25, H * 0.36, H * 0.09, 0)
  // die achtzehn Kehren (十八盘): drei lange, steile Treppenläufe durch die Schlucht bis zum Tor, unten breit, oben
  // schmal, zwischen den Läufen Absätze; Stufen als feine Querstriche, Brüstung an beiden Seiten
  {
    const top = { x: gx, y: sy + H * 0.004 }
    const turns: Pt[] = [
      { x: gx - H * 0.05, y: y0 - H * 0.005 },
      { x: gx + H * 0.03, y: y0 - (y0 - top.y) * 0.42 },
      { x: gx - H * 0.025, y: y0 - (y0 - top.y) * 0.74 },
      top,
    ]
    let flights = ''
    let steps = ''
    let rails = ''
    let landings = ''
    let bodies = ''
    let heads = ''
    const hwAt = (y: number) => H * (0.012 + 0.02 * ((y - top.y) / (y0 - top.y)))
    for (let k = 0; k < 3; k++) {
      const a = turns[k]
      const b = turns[k + 1]
      const ha = hwAt(a.y)
      const hb = hwAt(b.y)
      flights += `M${f(a.x - ha)} ${f(a.y)} L${f(b.x - hb)} ${f(b.y)} L${f(b.x + hb)} ${f(b.y)} L${f(a.x + ha)} ${f(a.y)} Z`
      rails += `M${f(a.x - ha)} ${f(a.y)} L${f(b.x - hb)} ${f(b.y)} M${f(a.x + ha)} ${f(a.y)} L${f(b.x + hb)} ${f(b.y)}`
      const n = Math.max(4, Math.round((a.y - b.y) / (H * 0.007)))
      for (let q = 1; q < n; q++) {
        const u = q / n
        const sx = a.x + (b.x - a.x) * u
        const sy2 = a.y + (b.y - a.y) * u
        const w = ha + (hb - ha) * u
        steps += `M${f(sx - w)} ${f(sy2)} H${f(sx + w)}`
      }
      if (k > 0) landings += rect(a.x - ha * 1.6, a.y - H * 0.006, ha * 3.2, H * 0.01)
      for (const u of k === 2 ? [0.4] : [0.3, 0.7]) {
        const m = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }
        const fg = figure(m.x + (r() - 0.5) * ha, m.y, H * (0.02 + 0.026 * ((m.y - top.y) / (y0 - top.y))), 1, 'geh')
        bodies += fg.body
        heads += fg.head
      }
    }
    add(out, 'snow', flights + landings)
    add(out, 'midline', steps)
    add(out, 'twig', rails)
    add(out, 'ink', bodies)
    add(out, 'inkfill', heads)
    // Steintor am Fuß (中天门) und auf dem zweiten Absatz (升仙坊), ein Pavillon neben dem ersten Absatz
    add(out, 'arch', paifang(turns[0].x, turns[0].y + H * 0.002, H * 0.1) + paifang(turns[2].x, turns[2].y, H * 0.06))
    const pv = turns[1]
    const px = pv.x + H * 0.075
    add(out, 'arch-far', `M${f(px - H * 0.05)} ${f(pv.y + H * 0.014)} L${f(px - H * 0.035)} ${f(pv.y - H * 0.002)} H${f(px + H * 0.035)} L${f(px + H * 0.05)} ${f(pv.y + H * 0.014)} Z`)
    add(out, 'roof', pavilion(px, pv.y - H * 0.002, H * 0.075))
  }
  // Seilbahn (索道) vom Fuß links zur Bergstation unter dem linken Gipfel, drei rote Kabinen am Seil
  {
    const ax = gx - H * 1.32
    const ay = y0 - H * 0.03
    const bx = gx - H * 0.62
    const by = ridge(bx) + H * 0.01
    if (ax > H * 0.2) {
      add(out, 'arch', rect(ax - H * 0.04, ay - H * 0.035, H * 0.08, H * 0.04) + rect(bx - H * 0.035, by - H * 0.03, H * 0.07, H * 0.04))
      add(out, 'roof', `M${f(ax - H * 0.05)} ${f(ay - H * 0.035)} L${f(ax + H * 0.05)} ${f(ay - H * 0.045)} V${f(ay - H * 0.035)} Z M${f(bx - H * 0.045)} ${f(by - H * 0.03)} L${f(bx + H * 0.045)} ${f(by - H * 0.04)} V${f(by - H * 0.03)} Z`)
      const sag = (t: number) => ({ x: ax + (bx - ax) * t, y: ay - H * 0.03 + (by - ay) * t + Math.sin(t * Math.PI) * H * 0.03 })
      let cable = `M${f(ax)} ${f(ay - H * 0.03)}`
      for (let k = 1; k <= 12; k++) {
        const p = sag(k / 12)
        cable += ` L${f(p.x)} ${f(p.y)}`
      }
      // ein Stützmast auf halber Strecke, auf dem Fels
      const mx = ax + (bx - ax) * 0.5
      const my = Math.min(ridge(mx), y0 - H * 0.02)
      const mt = sag(0.5)
      cable += ` M${f(mx)} ${f(my)} L${f(mt.x)} ${f(mt.y - H * 0.004)}`
      let cars = ''
      for (const t of [0.22, 0.42, 0.72]) {
        const p = sag(t)
        cable += ` M${f(p.x)} ${f(p.y)} v${f(H * 0.012)}`
        cars += rect(p.x - H * 0.011, p.y + H * 0.012, H * 0.022, H * 0.018)
      }
      add(out, 'ink', cable)
      add(out, 'accent', cars)
    }
  }
  // rechts aus dem Wolkenmeer ein Felsturm mit Plattform (日观峰): Leute in Mänteln schauen in die Sonne, daneben ein Pavillon
  {
    const vx = between(c, gx + H * 1.75)
    if (vx < W - H * 0.3 && vx > gx + H * 1.45) {
      const top = H * 0.3
      const w = H * 0.26
      const rock = `M${f(vx - w * 0.75)} ${f(y0 + H * 0.02)} L${f(vx - w * 0.6)} ${f(top + H * 0.08)} L${f(vx - w * 0.5)} ${f(top + H * 0.012)} L${f(vx + w * 0.5)} ${f(top)} L${f(vx + w * 0.58)} ${f(top + H * 0.06)} L${f(vx + w * 0.7)} ${f(top + H * 0.1)} L${f(vx + w * 0.8)} ${f(y0 + H * 0.02)} Z`
      add(out, 'arch-far', rock)
      let lines = ''
      for (let k = 0; k < 7; k++) {
        const xx = vx - w * 0.45 + k * w * 0.16
        lines += `M${f(xx)} ${f(top + H * 0.02)} l${f(-H * 0.01)} ${f(H * (0.05 + r() * 0.06))}`
      }
      add(out, 'farline', lines)
      add(out, 'snow', `M${f(vx - w * 0.5)} ${f(top + H * 0.012)} L${f(vx + w * 0.5)} ${f(top)} L${f(vx + w * 0.52)} ${f(top + H * 0.012)} L${f(vx - w * 0.5)} ${f(top + H * 0.022)} Z`)
      add(out, 'ink', `M${f(vx - w * 0.48)} ${f(top - H * 0.022)} L${f(vx + w * 0.48)} ${f(top - H * 0.032)} M${f(vx - w * 0.48)} ${f(top + H * 0.012)} V${f(top - H * 0.024)} M${f(vx + w * 0.48)} ${f(top)} V${f(top - H * 0.034)}`)
      add(out, 'roof', pavilion(vx + w * 0.3, top + H * 0.003, H * 0.08))
      let bodies = ''
      let heads = ''
      for (const [dx, sc] of [
        [-0.32, 1],
        [-0.18, 0.9],
        [-0.04, 1.05],
      ] as const) {
        const fg = figure(vx + w * dx, top + H * 0.008 - dx * H * 0.012, H * 0.055 * sc, sunX > vx ? 1 : -1, 'steh')
        bodies += fg.body
        heads += fg.head
      }
      add(out, 'ink', bodies)
      add(out, 'inkfill', heads)
    }
  }
  // Südliches Himmelstor, groß im Sattel
  const hg = heavenGate(gx, sy + H * 0.006, H * 0.24)
  add(out, 'accent', hg.red + hg.hall)
  add(out, 'wall', hg.hole)
  add(out, 'roof', hg.roofs)
  add(out, 'glow', hg.plaque)
  // auf dem Kamm zum Gipfel: Hallen des Bixia-Tempels mit gelb glasierten Dächern, Sockel bis auf den Fels
  for (const dx of [0.17, 0.3]) {
    const x = gx + H * dx
    const by = ridge(x)
    const w = H * 0.08
    add(out, 'wall', rect(x - w * 0.6, by - H * 0.012, w * 1.2, H * 0.02))
    add(out, 'accent', rect(x - w / 2, by - H * 0.04, w, H * 0.028))
    add(out, 'glow', roof(x, by - H * 0.038, w * 1.35, H * 0.03))
  }
  // Tempel auf dem höchsten Gipfel (玉皇顶)
  {
    const tx = pr.x
    const ty = pr.y + H * 0.006
    add(out, 'wall', rect(tx - H * 0.11, ty - H * 0.01, H * 0.22, H * 0.02))
    add(out, 'accent', rect(tx - H * 0.1, ty - H * 0.035, H * 0.2, H * 0.028) + rect(tx - H * 0.05, ty - H * 0.07, H * 0.1, H * 0.04))
    const hd = hallDetail(tx - H * 0.05, ty - H * 0.07, H * 0.1, ty - H * 0.032, H)
    add(out, 'twig', hd.lattice)
    add(out, 'glow', hd.plaque)
    add(out, 'roof', roof(tx, ty - H * 0.068, H * 0.15, H * 0.04) + roof(tx - H * 0.075, ty - H * 0.033, H * 0.1, H * 0.028) + roof(tx + H * 0.075, ty - H * 0.033, H * 0.1, H * 0.028))
  }
  // vor dem Berg und daneben: Kiefern mit Schnee in Gruppen, Felsen mit roten Inschriften
  let trunks = ''
  let pads = ''
  let snow = ''
  let rocks = ''
  let cracks = ''
  let script = ''
  let temple = ''
  let templeN = 0
  let bareW = ''
  let gi = 0
  let rockN = 0
  for (let x = 20 + r() * 60; x < W - 10; gi++) {
    const nearStairs = x > gx - H * 0.24 && x < gx + H * 0.16
    if (nearStairs) {
      x = gx + H * 0.18
      continue
    }
    if (gi % 4 === 2 && rockN < 2) {
      // breiter Fels mit Inschrift (摩崖石刻): zwei Spalten großer roter Zeichen auf der glatten Seite
      rockN++
      const w = H * (0.15 + r() * 0.05)
      const h = H * (0.09 + r() * 0.03)
      // kantiger Block mit schräger Oberkante, Klüften und Moospolstern
      rocks += `M${f(x)} ${f(y0 + H * 0.01)} L${f(x + w * 0.04)} ${f(y0 - h * 0.55)} L${f(x + w * 0.16)} ${f(y0 - h * 0.9)} L${f(x + w * 0.42)} ${f(y0 - h * 1.05)} L${f(x + w * 0.7)} ${f(y0 - h * 0.98)} L${f(x + w * 0.9)} ${f(y0 - h * 0.7)} L${f(x + w * 0.98)} ${f(y0 - h * 0.35)} L${f(x + w * 1.1)} ${f(y0 + H * 0.01)} Z`
      cracks += `M${f(x + w * 0.16)} ${f(y0 - h * 0.9)} L${f(x + w * 0.24)} ${f(y0 - h * 0.3)} M${f(x + w * 0.9)} ${f(y0 - h * 0.7)} L${f(x + w * 0.84)} ${f(y0 - h * 0.15)} M${f(x + w * 0.42)} ${f(y0 - h * 1.05)} l${f(w * 0.05)} ${f(h * 0.12)}`
      for (let q = 0; q < 6; q++) cracks += `M${f(x + w * (0.05 + r() * 0.12))} ${f(y0 - h * (0.1 + q * 0.12))} l${f(-w * 0.03)} ${f(h * 0.08)}`
      snow += `M${f(x + w * 0.16)} ${f(y0 - h * 0.9)} L${f(x + w * 0.42)} ${f(y0 - h * 1.05)} L${f(x + w * 0.7)} ${f(y0 - h * 0.98)} L${f(x + w * 0.6)} ${f(y0 - h * 0.93)} L${f(x + w * 0.3)} ${f(y0 - h * 0.96)} Z`
      for (let k = 0; k < 2; k++)
        for (let q = 0; q < 2; q++) {
          const cx = x + w * (0.62 - k * 0.26)
          const cy = y0 - h * 0.78 + q * h * 0.36
          const z = w * 0.08
          script += rect(cx - z, cy, z * 2, z * 0.3) + rect(cx - z * 0.15, cy - z * 0.2, z * 0.3, z * 1.7) + rect(cx - z * 0.8, cy + z * 0.9, z * 1.6, z * 0.28) + rect(cx + z * 0.4, cy + z * 0.3, z * 0.25, z * 0.9)
        }
      x += w + H * 0.05
    } else if (gi % 4 === 0 && templeN++ < 2) {
      // kleiner Tempel auf einem Felsabsatz: Mauer, Halle, Schnee auf dem Dach
      const w = H * (0.14 + r() * 0.05)
      rocks += `M${f(x - H * 0.02)} ${f(y0 + H * 0.01)} L${f(x)} ${f(y0 - H * 0.04)} H${f(x + w)} L${f(x + w + H * 0.03)} ${f(y0 + H * 0.01)} Z`
      script += rect(x + w * 0.05, y0 - H * 0.06, w * 0.9, H * 0.02) + rect(x + w * 0.25, y0 - H * 0.1, w * 0.5, H * 0.045)
      temple += roof(x + w / 2, y0 - H * 0.098, w * 0.75, H * 0.04)
      snow += `M${f(x + w * 0.2)} ${f(y0 - H * 0.118)} Q${f(x + w / 2)} ${f(y0 - H * 0.13)} ${f(x + w * 0.8)} ${f(y0 - H * 0.118)} Z`
      x += w + H * (0.1 + r() * 0.1)
    } else if (gi % 4 === 3) {
      // kahle Eichen am Hang, zwei verschieden hoch
      bareW += bareTree(x, y0 + H * 0.01, H * (0.13 + r() * 0.05), r, 1) + bareTree(x + H * 0.08, y0 + H * 0.01, H * (0.09 + r() * 0.04), r, -1)
      x += H * (0.25 + r() * 0.15)
    } else if (gi % 8 === 5) {
      // Zypressen am Weg, eine hohe und eine niedrige, mit Schnee in den Spitzen
      for (const [dx, h] of [
        [0, 0.24],
        [0.06, 0.17],
      ]) {
        pads += columnCypress(x + H * dx, y0 + H * 0.01, H * h * (0.9 + r() * 0.2), r)
        snow += `M${f(x + H * dx - H * 0.012)} ${f(y0 - H * h * 0.55)} q${f(H * 0.012)} ${f(-H * 0.02)} ${f(H * 0.024)} 0 Z`
      }
      x += H * (0.28 + r() * 0.12)
    } else {
      // Schneekiefern: eine große, daneben eine kleine, verschieden geneigt
      const n = 1 + (gi % 3 === 1 ? 1 : 0)
      for (let k = 0; k < n; k++) {
        const p = snowPine(x + k * H * 0.12, y0 + H * 0.01, H * (k ? 0.13 + r() * 0.04 : 0.2 + r() * 0.08), r, (gi + k) % 2 ? -1 : 1)
        trunks += p.trunk
        pads += p.pads
        snow += p.snow
      }
      x += n * H * 0.12 + H * (0.15 + r() * 0.25)
    }
  }
  add(out, 'arch', rocks)
  add(out, 'twig', cracks)
  add(out, 'accent', script)
  add(out, 'roof', temple)
  add(out, 'ink', bareW)
  add(out, 'ink', trunks)
  add(out, 'inkfill', pads)
  add(out, 'snow', snow)
  mist(c, 0.46, 0.15)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  const Y = H * 0.975
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [0, 1, 4])
    if (k === 0) {
      // Träger (挑山工) mit Kisten an der Tragestange
      shoulderPole(c, x, H * 0.13, 1)
    } else if (k === 1) {
      // Wanderer mit Stock und Rucksack
      hiker(c, x - H * 0.04, H * 0.12, 1)
      hiker(c, x + H * 0.06, H * 0.11, 1)
    } else if (k === 2) {
      // Geländer mit roten Schlössern an der Kette (同心锁)
      add(out, 'ink', `M${f(x - H * 0.14)} ${f(Y)} V${f(Y - H * 0.06)} M${f(x + H * 0.14)} ${f(Y)} V${f(Y - H * 0.06)} M${f(x - H * 0.14)} ${f(Y - H * 0.055)} Q${f(x)} ${f(Y - H * 0.03)} ${f(x + H * 0.14)} ${f(Y - H * 0.055)}`)
      let locks = ''
      for (let q = 1; q < 10; q++) {
        const t = q / 10
        const lx2 = x - H * 0.14 + t * H * 0.28
        const ly = Y - H * 0.055 + 4 * t * (1 - t) * H * 0.025 * 0.5 + H * 0.004
        locks += rect(lx2 - H * 0.006, ly, H * 0.012, H * 0.012)
      }
      add(out, 'accent', locks)
      person(c, x + H * 0.2, H * 0.11, -1, 'schau')
    } else if (k === 3) {
      // Stand mit Wanderstöcken und heißem Tee
      add(out, 'roof', rect(x - H * 0.06, Y - H * 0.05, H * 0.12, H * 0.05))
      add(out, 'ink', `M${f(x - H * 0.09)} ${f(Y)} L${f(x - H * 0.07)} ${f(Y - H * 0.12)} M${f(x - H * 0.1)} ${f(Y)} L${f(x - H * 0.095)} ${f(Y - H * 0.12)} M${f(x - H * 0.11)} ${f(Y)} L${f(x - H * 0.12)} ${f(Y - H * 0.11)}`)
      add(out, 'cloud', `M${f(x + H * 0.02)} ${f(Y - H * 0.06)} q${f(H * 0.01)} ${f(-H * 0.02)} 0 ${f(-H * 0.04)}`)
      person(c, x + H * 0.1, H * 0.11, -1, 'trag')
    } else {
      // Pause auf der Stufe, einer zeigt nach oben
      person(c, x, H * 0.1, 1, 'sitz')
      person(c, x + H * 0.1, H * 0.11, -1, 'jubel')
    }
  })
  edgeTrees(c, (x, h, d) => {
    const p = snowPine(x + 6, H * 0.975, h * 0.85, r, d)
    add(out, 'ink', p.trunk)
    add(out, 'inkfill', p.pads)
    add(out, 'snow', p.snow)
  })
}

/**
 * Liebesbaum (连理树): zwei alte Stämme, die sich umeinander winden und zu einer gemeinsamen, weit ausladenden Krone
 * zusammenwachsen. Es ist ein alter Pflaumenbaum (梅), der mitten im Winter blüht: eine dichte, gewölbte Krone aus
 * Blütenballen mit hellen und roten Tupfen, ein paar Lichtern, darunter rote Laternen, Bänder und Glücksknoten (同心结).
 * Boden bei y, Höhe h
 */
function loveTree(x: number, y: number, h: number, r: () => number) {
  const J = (dx: number, dy: number, w: number) => ({ x: x + dx * h, y: y - dy * h, w: w * h })
  // ein mächtiger Doppelstamm: unten verwachsen, darüber in zwei Hauptäste und einen Mittelast geteilt
  const base = [J(0, 0.1, 0.22), J(0.01, 0.16, 0.17), J(-0.01, 0.24, 0.15), J(0, 0.34, 0.13)]
  const limbs = [
    [J(-0.02, 0.32, 0.085), J(-0.17, 0.45, 0.064), J(-0.48, 0.54, 0.042), J(-0.86, 0.58, 0.022)],
    [J(0.02, 0.32, 0.085), J(0.19, 0.46, 0.062), J(0.5, 0.54, 0.04), J(0.88, 0.58, 0.022)],
    [J(0, 0.34, 0.07), J(-0.03, 0.52, 0.05), J(0.01, 0.72, 0.03)],
    [J(-0.2, 0.5, 0.034), J(-0.34, 0.68, 0.02)],
    [J(0.22, 0.5, 0.032), J(0.36, 0.67, 0.02)],
  ]
  let wood = tube(base)
  for (const l of limbs) wood += tube(l)
  // Stamm wie mit dem Pinsel: Licht von links, rechts ein Schatten als Sichel vom Wurzelanlauf bis in die Gabel, an
  // den Rändern ein paar abgesetzte Striche, die dem Umriss folgen, und in der Gabel die Kerbe, wo die zwei verwachsenen
  // Stämme (连理) auseinandergehen
  const hwAt = (v: number) => {
    if (v < 0.13) return h * (0.11 + 0.25 * (1 - v / 0.13) ** 2)
    const ks: [number, number][] = [[0.13, 0.105], [0.18, 0.08], [0.26, 0.07], [0.36, 0.06]]
    for (let i = 1; i < ks.length; i++) {
      if (v <= ks[i][0]) return h * (ks[i - 1][1] + ((v - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])) * (ks[i][1] - ks[i - 1][1]))
    }
    return h * 0.06
  }
  // zwei Schattenbänder übereinander geben einen weichen Übergang; oben laufen sie zum Rand hin aus
  const shadeBand = (from: number) => {
    const M = 24
    const inner: Q[] = []
    const outer: Q[] = []
    for (let i = 0; i <= M; i++) {
      const v = 0.005 + (0.355 * i) / M
      const k = i / M
      const fade = k < 0.75 ? 0 : ((k - 0.75) / 0.25) ** 2
      inner.push([x + hwAt(v) * (from + (0.97 - from) * fade), y - h * v])
      outer.unshift([x + hwAt(v) * 0.98, y - h * v])
    }
    inner[0] = [inner[0][0], inner[0][1], 1]
    outer[outer.length - 1] = [outer[outer.length - 1][0], outer[outer.length - 1][1], 1]
    return smooth([...inner, ...outer.slice(1)])
  }
  const trunkShade = [shadeBand(0.28), shadeBand(0.66)]
  const along = (side: number, off: number, v0: number, v1: number) => {
    const ps: Q[] = []
    for (let i = 0; i <= 8; i++) {
      const v = v0 + ((v1 - v0) * i) / 8
      ps.push([x + side * hwAt(v) * off, y - h * v])
    }
    return smooth(ps, false)
  }
  let bark = along(-1, 0.86, 0.04, 0.12) + along(-1, 0.84, 0.17, 0.3) + along(1, 0.8, 0.07, 0.2) + along(1, 0.82, 0.25, 0.33)
  bark += along(-1, 0.6, 0.0, 0.05) + along(1, 0.55, 0.0, 0.04)
  const seam = `M${f(x - h * 0.004)} ${f(y - h * 0.37)} Q${f(x + h * 0.012)} ${f(y - h * 0.32)} ${f(x + h * 0.004)} ${f(y - h * 0.27)}`
  const roots = `M${f(x + h * 0.37)} ${f(y + 1)} Q${f(x + h * 0.2)} ${f(y - h * 0.03)} ${f(x + h * 0.11)} ${f(y - h * 0.13)} L${f(x - h * 0.11)} ${f(y - h * 0.13)} Q${f(x - h * 0.2)} ${f(y - h * 0.03)} ${f(x - h * 0.36)} ${f(y + 1)} Z`
  // die Krone wächst aus einem Astgerüst: Zwischenäste von den Hauptästen zu Knoten in der Krone, von dort feine Zweige
  // zu den Spitzen; an Spitzen und Zweigen sitzen kleine Blütenbüschel. So bleibt der Umriss unregelmäßig, und zwischen
  // den Blüten sieht man Holz
  const cy = y - h * 0.6
  const rx = h * 1.1
  const ryUp = h * 0.31
  const ryDown = h * 0.13
  // Umriss in Lappen: der Rand ist kein glattes Oval, sondern wölbt sich in mehreren Ballen
  const ph1 = r() * 6.28
  const ph2 = r() * 6.28
  const inside = (px: number, py: number) => {
    const dx = (px - x) / rx
    const dy = (py - cy) / (py < cy ? ryUp : ryDown)
    const a = Math.atan2(dy, dx)
    const lobe = 1 + 0.1 * Math.sin(a * 4 + ph1) + 0.06 * Math.sin(a * 7 + ph2)
    return (dx * dx + dy * dy) / (lobe * lobe)
  }
  const sample = (edge: boolean): Pt => {
    for (let k = 0; k < 40; k++) {
      const px = x + (r() * 2 - 1) * rx
      const py = cy - ryUp + r() * (ryUp + ryDown)
      const d = inside(px, py)
      if (d <= 1 && (!edge || d > 0.55)) return { x: px, y: py }
    }
    return { x, y: cy }
  }
  const anchors: Pt[] = []
  for (const l of limbs) for (let i = 1; i < l.length; i++) anchors.push({ x: l[i].x, y: l[i].y })
  const nearest = (p: Pt, list: Pt[]) => {
    let best = list[0]
    let bd = Infinity
    for (const q of list) {
      const d = Math.hypot(q.x - p.x, (q.y - p.y) * 1.6)
      if (d < bd) {
        bd = d
        best = q
      }
    }
    return best
  }
  // Knoten: halb am Rand, halb innen
  const nodes: Pt[] = []
  for (let k = 0; k < 26; k++) nodes.push(sample(k % 2 === 0))
  let branches = ''
  let twigs = ''
  for (const n of nodes) {
    const a0 = nearest(n, anchors)
    const mx = (a0.x + n.x) / 2 + (r() - 0.5) * h * 0.06
    const my = (a0.y + n.y) / 2 - h * 0.02
    branches += tube([
      { x: a0.x, y: a0.y, w: h * 0.022 },
      { x: mx, y: my, w: h * 0.014 },
      { x: n.x, y: n.y, w: h * 0.007 },
    ])
  }
  // Spitzen, dichter am Rand; von innen nach außen hängt jede an der nächsten schon gewachsenen Stelle, so verzweigt
  // sich das Holz wie bei einem echten Baum statt sternförmig aus den Knoten
  const tips: Pt[] = []
  for (let k = 0; k < 340; k++) tips.push(sample(k % 3 !== 0))
  tips.sort((p1, p2) => inside(p1.x, p1.y) - inside(p2.x, p2.y))
  const grown: Pt[] = [...nodes]
  const mids: Pt[] = []
  for (const t of tips) {
    const n = nearest(t, grown)
    const kx = (n.x + t.x) / 2 + (r() - 0.5) * h * 0.015
    const ky = (n.y + t.y) / 2 - h * 0.006
    twigs += `M${f(n.x)} ${f(n.y)} Q${f(kx)} ${f(ky)} ${f(t.x)} ${f(t.y)}`
    mids.push({ x: kx, y: ky })
    grown.push(t)
  }
  // Blütenbüschel: tiefrote Unterseite, rosa Hauptteil, weiße Lichter oben; dazu einzelne fünfblättrige Blüten am Rand
  let deep = ''
  let crown = ''
  let petals = ''
  let hearts = ''
  const clump = (cx0: number, cy0: number, sz: number) => {
    const n = 6 + Math.floor(r() * 4)
    for (let q = 0; q < n; q++) {
      const ox = cx0 + (r() - 0.5) * sz * 1.3
      const oy = cy0 + (r() - 0.5) * sz * 0.8
      const rr = sz * (0.22 + r() * 0.22)
      crown += circle(ox, oy, rr)
      if (q < 2) deep += circle(ox + sz * 0.08, oy + sz * 0.22, rr * 0.9)
    }
    if (r() < 0.8) petals += circle(cx0 - sz * 0.15, cy0 - sz * 0.25, sz * 0.12) + circle(cx0 + sz * 0.2, cy0 - sz * 0.1, sz * 0.08)
  }
  const flower = (fx: number, fy: number, fs: number, white: boolean) => {
    let d = ''
    for (let q = 0; q < 5; q++) {
      const t = (q / 5) * Math.PI * 2 - Math.PI / 2
      d += circle(fx + Math.cos(t) * fs * 0.55, fy + Math.sin(t) * fs * 0.55, fs * 0.45)
    }
    if (white) petals += d
    else crown += d
    hearts += circle(fx, fy, fs * 0.22)
  }
  for (const t of tips) {
    const d = inside(t.x, t.y)
    clump(t.x, t.y, h * (0.04 + r() * 0.025) * (d > 0.7 ? 0.85 : 1.1))
    if (d > 0.6 && r() < 0.7) {
      const ang = Math.atan2((t.y - cy) * 2.5, t.x - x)
      flower(t.x + Math.cos(ang) * h * 0.03, t.y + Math.sin(ang) * h * 0.02, h * (0.011 + r() * 0.005), r() < 0.4)
    }
  }
  // entlang der Zweige und Zwischenäste weitere Büschel, damit die Krone innen dicht ist
  for (const m of mids) if (r() < 0.6) clump(m.x, m.y, h * (0.026 + r() * 0.016))
  for (const n of nodes) {
    const a0 = nearest(n, anchors)
    for (const u of [0.45, 0.75]) clump(a0.x + (n.x - a0.x) * u, a0.y + (n.y - a0.y) * u - h * 0.01, h * (0.032 + r() * 0.018))
  }
  // an den Rand-Spitzen ragen kahle Zweigenden mit Knospen über die Blüten hinaus: der Umriss franst fein aus
  let ends = ''
  let buds = ''
  for (const t of tips) {
    if (inside(t.x, t.y) < 0.75 || r() > 0.45) continue
    const ang = Math.atan2((t.y - cy) * 2.2, t.x - x) + (r() - 0.5) * 0.7
    const len = h * (0.04 + r() * 0.05)
    const ex = t.x + Math.cos(ang) * len
    const ey = t.y + Math.sin(ang) * len * 0.8
    const bx = t.x + Math.cos(ang + 0.5) * len * 0.55
    const by = t.y + Math.sin(ang + 0.5) * len * 0.45
    ends += `M${f(t.x)} ${f(t.y)} Q${f((t.x + ex) / 2 + (r() - 0.5) * len * 0.3)} ${f((t.y + ey) / 2)} ${f(ex)} ${f(ey)}`
    ends += `M${f(t.x + (ex - t.x) * 0.45)} ${f(t.y + (ey - t.y) * 0.45)} L${f(bx)} ${f(by)}`
    buds += circle(ex, ey, h * 0.006) + circle(bx, by, h * 0.005)
    if (r() < 0.5) buds += circle(t.x + (ex - t.x) * 0.7, t.y + (ey - t.y) * 0.7, h * 0.005)
  }
  let lights = ''
  let halos = ''
  for (let k = 0; k < 30; k++) {
    const p = sample(false)
    lights += circle(p.x, p.y, h * 0.005)
    if (k % 3 === 0) halos += circle(p.x, p.y, h * 0.016)
  }
  // fallende Blütenblätter unter der Krone
  let fall = ''
  for (let k = 0; k < 18; k++) {
    const fx = x + (r() - 0.5) * rx * 2
    const fy = cy + h * (0.16 + r() * 0.34)
    fall += `M${f(fx)} ${f(fy)} q${f(h * 0.008)} ${f(-h * 0.006)} ${f(h * 0.014)} 0 q${f(-h * 0.006)} ${f(h * 0.006)} ${f(-h * 0.014)} 0 Z`
  }
  // unter dem Rand: rote Bänder, Glücksknoten und Laternen
  let ribbons = ''
  let knots = ''
  const lanternAt: Pt[] = []
  for (let k = 0; k < 13; k++) {
    const u = (k / 12) * 2 - 1
    const bx = x + u * rx * 0.8 + (r() - 0.5) * h * 0.02
    const by = cy + h * 0.15 - Math.abs(u) * h * 0.04
    if (k % 3 === 1) {
      lanternAt.push({ x: bx, y: by })
      continue
    }
    for (let q = 0; q < 2; q++) {
      const rx2 = bx + q * h * 0.016
      const len = h * (0.05 + r() * 0.06)
      ribbons += `M${f(rx2 - h * 0.003)} ${f(by)} h${f(h * 0.006)} l${f(h * 0.004)} ${f(len)} h${f(-h * 0.006)} Z`
      if (q === 0 && k % 2 === 0) {
        const ky = by + len * 0.5
        knots += `M${f(rx2)} ${f(ky - h * 0.011)} l${f(h * 0.01)} ${f(h * 0.011)} l${f(-h * 0.01)} ${f(h * 0.011)} l${f(-h * 0.01)} ${f(-h * 0.011)} Z`
      }
    }
  }
  return { wood, trunkShade, seam, bark, roots, branches, twigs, ends, buds, deep, crown, petals, hearts, fall, lights, halos, ribbons, knots, lanternAt }
}

/** Kniende Figur (Heiratsantrag), Blick nach `dir`, Knie auf y; gibt die vorgestreckte Hand zurück */
function kneel(c: Ctx, x: number, y: number, s: number, dir: number): Pt {
  const hip = { x, y: y - s * 0.3 }
  const neck = { x: x + dir * s * 0.04, y: hip.y - s * 0.42 }
  const hand = { x: neck.x + dir * s * 0.3, y: neck.y + s * 0.14 }
  add(
    c.out,
    'ink',
    `M${f(hip.x)} ${f(hip.y)} L${f(neck.x)} ${f(neck.y)} M${f(hip.x)} ${f(hip.y)} L${f(x + dir * s * 0.26)} ${f(hip.y)} L${f(x + dir * s * 0.26)} ${f(y)}` +
      ` M${f(hip.x)} ${f(hip.y)} L${f(x - dir * s * 0.06)} ${f(y)} L${f(x - dir * s * 0.28)} ${f(y)}` +
      ` M${f(neck.x)} ${f(neck.y + s * 0.06)} L${f(hand.x)} ${f(hand.y)} M${f(neck.x)} ${f(neck.y + s * 0.06)} L${f(hand.x - dir * s * 0.04)} ${f(hand.y + s * 0.06)}`,
  )
  add(c.out, 'inkfill', circle(neck.x + dir * s * 0.02, neck.y - s * 0.12, s * 0.11))
  return hand
}

/**
 * HSK 5, Haorans Heiratsantrag: ein Dezemberabend auf dem Tempelhügel. Der alte Wunschbaum trägt Hunderte roter Bänder,
 * am Geländer hängen Glöckchen, im kleinen Tempel brennt Licht; unten im Tal die Lichter der Stadt; unten kniet Haoran
 */
function wunschbaum(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.6)} H-20 Z`)
  let stars = ''
  for (let k = 0; k < W / 40; k++) stars += circle(r() * W, H * (0.03 + r() * 0.2), 0.5 + r() * 0.6)
  add(out, 'star', stars)
  const mx = W * (0.1 + r() * 0.08)
  add(out, 'halo', circle(mx, H * 0.13, H * 0.08))
  add(out, 'moon', circle(mx, H * 0.13, H * 0.04))
  const y0 = H * 0.48
  const tx = between(c, W * (0.32 + r() * 0.06))
  // die Stadt im Tal: Hochhäuser mit hellen Fenstern, davor ein Band aus Lichtern (die Ringstraße)
  let towers = ''
  let lit = ''
  const tvX = between(c, W * 0.8)
  towers += rect(tvX - H * 0.006, y0 - H * 0.3, H * 0.012, H * 0.3) + circle(tvX, y0 - H * 0.24, H * 0.018) + rect(tvX - H * 0.002, y0 - H * 0.36, H * 0.004, H * 0.06)
  lit += circle(tvX, y0 - H * 0.24, H * 0.006)
  // Hochhäuser in Gruppen, jedes mit eigenem Abschluss (Spitze, Krone, Stufen, Schräge, flach), dazwischen niedrige Viertel
  const tops = ['spitze', 'flach', 'stufe', 'krone', 'flach', 'schraeg'] as const
  let q = Math.floor(r() * tops.length)
  for (let x = -10 + r() * 30, g = 0; x < W + 10; g++) {
    const n = 2 + (g % 3)
    for (let k = 0; k < n; k++) {
      const top = tops[q++ % tops.length]
      const w = H * (0.04 + r() * 0.035)
      const h = H * (k === 1 ? 0.16 + r() * 0.06 : 0.07 + r() * 0.07)
      towers += rect(x, y0 - h, w, h + H * 0.02)
      if (top === 'spitze') towers += `M${f(x + w * 0.2)} ${f(y0 - h)} L${f(x + w / 2)} ${f(y0 - h - H * 0.05)} L${f(x + w * 0.8)} ${f(y0 - h)} Z`
      else if (top === 'stufe') towers += rect(x + w * 0.15, y0 - h - H * 0.02, w * 0.7, H * 0.02) + rect(x + w * 0.3, y0 - h - H * 0.035, w * 0.4, H * 0.015)
      else if (top === 'krone') towers += rect(x - w * 0.06, y0 - h - H * 0.008, w * 1.12, H * 0.008) + rect(x + w * 0.46, y0 - h - H * 0.04, w * 0.08, H * 0.032)
      else if (top === 'schraeg') towers += `M${f(x)} ${f(y0 - h)} L${f(x + w)} ${f(y0 - h - H * 0.03)} V${f(y0 - h)} Z`
      for (let fy = y0 - h + H * 0.012; fy < y0 - H * 0.01; fy += H * 0.016)
        for (let fx = x + w * 0.2; fx < x + w * 0.8; fx += H * 0.012) if (r() < (top === 'krone' ? 0.5 : 0.3)) lit += rect(fx, fy, H * 0.005, H * 0.006)
      x += w + H * 0.006
    }
    // niedriges Viertel bis zur nächsten Gruppe
    const lw = H * (0.12 + r() * 0.14)
    for (let lx = x + H * 0.01; lx < x + lw; lx += H * 0.035) {
      const lh = H * (0.025 + r() * 0.02)
      towers += rect(lx, y0 - lh, H * 0.03, lh + H * 0.02)
      if (r() < 0.5) lit += rect(lx + H * 0.01, y0 - lh + H * 0.008, H * 0.006, H * 0.006)
    }
    x += lw + H * 0.02
  }
  add(out, 'far', towers)
  add(out, 'glow', lit)
  let road = ''
  for (let x = r() * 10; x < W; x += H * 0.018 + r() * H * 0.01) road += circle(x, y0 + H * 0.012 + Math.sin(x / 90) * H * 0.004, H * 0.003)
  add(out, 'glow', road)
  // der Tempelhügel vorn links und um den Baum, rechts fällt er zur Stadt ab
  const hill = `M-20 ${f(y0 + H * 0.04)} V${f(y0 - H * 0.04)} Q${f(tx - H * 0.8)} ${f(y0 - H * 0.08)} ${f(tx - H * 0.4)} ${f(y0 - H * 0.07)} Q${f(tx + H * 0.3)} ${f(y0 - H * 0.07)} ${f(tx + H * 0.7)} ${f(y0 - H * 0.03)} Q${f(tx + H * 1.0)} ${f(y0 + H * 0.01)} ${f(tx + H * 1.3)} ${f(y0 + H * 0.04)} Z`
  add(out, 'mid', hill)
  // der kleine Tempel links vom Baum: Halle mit roten Wänden, Licht in den Gittertüren, Laternen an der Traufe
  const gy = y0 - H * 0.065
  {
    const hx = tx - H * 0.78
    const hw = H * 0.3
    add(out, 'accent', rect(hx - hw / 2, gy - H * 0.08, hw, H * 0.08) + rect(hx - hw * 1.2, gy - H * 0.035, hw * 0.55, H * 0.035))
    add(out, 'glow', rect(hx - hw * 0.4, gy - H * 0.056, hw * 0.8, H * 0.052))
    const hd = hallDetail(hx - hw / 2, gy - H * 0.08, hw, gy, H)
    add(out, 'twig', hd.lattice)
    add(out, 'roof', hd.cols + hd.sill + hd.script)
    add(out, 'glow', hd.plaque)
    add(out, 'roof', roof(hx, gy - H * 0.078, hw * 1.2, H * 0.06) + roof(hx - hw * 0.93, gy - H * 0.034, hw * 0.7, H * 0.03))
    for (const lxx of [hx - hw * 0.45, hx + hw * 0.45]) {
      const l = hangLantern(lxx, gy - H * 0.078, H * 0.04)
      add(out, 'accent', l.red)
      add(out, 'glow', l.gold)
      add(out, 'halo', circle(lxx, gy - H * 0.05, H * 0.03))
    }
  }
  // Steingeländer mit Glöckchen an der Hangkante
  {
    let posts = ''
    let chain = ''
    let bells = ''
    let tassels = ''
    const step = H * 0.07
    for (let x = tx + H * 0.12; x < tx + H * 0.95; x += step) {
      const py = y0 - H * 0.07 + Math.max(0, x - tx - H * 0.3) * 0.05
      posts += rect(x - H * 0.004, py - H * 0.03, H * 0.008, H * 0.032)
      const nx = x + step
      const ny = y0 - H * 0.07 + Math.max(0, nx - tx - H * 0.3) * 0.05
      chain += `M${f(x)} ${f(py - H * 0.024)} Q${f(x + step / 2)} ${f((py + ny) / 2 - H * 0.012)} ${f(nx)} ${f(ny - H * 0.024)}`
      for (const t of [0.3, 0.7]) {
        const bx = x + step * t
        const by = py - H * 0.024 + Math.sin(t * Math.PI) * H * 0.008 + (ny - py) * t
        bells += `M${f(bx - H * 0.005)} ${f(by + H * 0.012)} Q${f(bx - H * 0.005)} ${f(by + H * 0.002)} ${f(bx)} ${f(by + H * 0.002)} Q${f(bx + H * 0.005)} ${f(by + H * 0.002)} ${f(bx + H * 0.005)} ${f(by + H * 0.012)} Z`
        tassels += rect(bx - H * 0.0015, by + H * 0.012, H * 0.003, H * 0.012)
      }
    }
    add(out, 'wall', posts)
    add(out, 'ink', chain)
    add(out, 'glow', bells)
    add(out, 'accent', tassels)
  }
  // der Liebesbaum mit warmem Schein dahinter
  const th = H * 0.41
  const ty = y0 - H * 0.065
  const gcy = ty - th * 0.64
  add(out, 'halo', `M${f(tx - th * 1.42)} ${f(gcy)} a${f(th * 1.42)} ${f(th * 0.42)} 0 1 0 ${f(th * 2.84)} 0 a${f(th * 1.42)} ${f(th * 0.42)} 0 1 0 ${f(-th * 2.84)} 0 Z`)
  const lt = loveTree(tx, ty, th, r)
  // Wurzelanlauf und Stamm in einem Pfad mit gleichem Umlauf: keine dunklere Überlappung
  add(out, 'roof', lt.roots + lt.wood)
  for (const band of lt.trunkShade) add(out, 'inkfill', band)
  add(out, 'twig', lt.bark + lt.seam)
  add(out, 'roof', lt.branches)
  add(out, 'accent', lt.deep)
  add(out, 'blossom', lt.crown)
  add(out, 'twig', lt.twigs + lt.ends)
  add(out, 'blossom', lt.buds)
  add(out, 'snow', lt.petals)
  add(out, 'glow', lt.hearts)
  add(out, 'halo', lt.halos)
  add(out, 'glow', lt.lights)
  add(out, 'blossom', lt.fall)
  add(out, 'accent', lt.ribbons + lt.knots)
  for (const p of lt.lanternAt) {
    const l = hangLantern(p.x, p.y, H * 0.03)
    add(out, 'accent', l.red)
    add(out, 'glow', l.gold)
  }
  // kahle Bäume und Kiefern auf dem Hügel links, weiter rechts nur noch Stadt
  let bare = ''
  let pinePads = ''
  let cyp = ''
  let ti = Math.floor(r() * 3)
  for (let x = 20 + r() * 40; x < tx - H * 1.05; x += H * (0.14 + r() * 0.2)) {
    if (Math.abs(x - (tx - H * 0.78)) < H * 0.28) continue
    const kind = ti++ % 3
    if (kind === 0) cyp += columnCypress(x, y0 - H * 0.05, H * (0.15 + r() * 0.05), r)
    else if (kind === 1) {
      cyp += columnCypress(x, y0 - H * 0.05, H * (0.14 + r() * 0.06), r)
      if (r() < 0.6) cyp += columnCypress(x + H * 0.035, y0 - H * 0.05, H * (0.1 + r() * 0.04), r)
    } else {
      const p = pine(x, y0 - H * 0.05, H * (0.12 + r() * 0.06), r, r() < 0.5 ? 1 : -1)
      bare += p.trunk
      pinePads += p.pads
    }
  }
  add(out, 'ink', bare)
  add(out, 'inkfill', pinePads + cyp)
  // rechts ein niedriger Buckel mit Aussichtspavillon, Laternenkette zum Baum
  {
    const vx = between(c, W * 0.72)
    if (vx > tx + H * 0.9) {
      add(out, 'mid', `M${f(vx - H * 0.4)} ${f(y0 + H * 0.03)} Q${f(vx)} ${f(y0 - H * 0.07)} ${f(vx + H * 0.4)} ${f(y0 + H * 0.03)} Z`)
      add(out, 'roof', pavilion(vx, y0 - H * 0.04, H * 0.14))
      const ls = lanternString(vx - H * 0.3, vx + H * 0.3, y0 - H * 0.06, H * 0.01, 7, H * 0.009)
      add(out, 'ink', ls.line)
      add(out, 'accent', ls.bodies)
      const cp = columnCypress(vx - H * 0.18, y0 - H * 0.02, H * 0.12, r) + columnCypress(vx + H * 0.2, y0 - H * 0.015, H * 0.1, r)
      add(out, 'inkfill', cp)
      for (const dx of [-0.03, 0.03]) {
        const fg = figure(vx + H * dx, y0 - H * 0.04, H * 0.045, dx < 0 ? 1 : -1, 'steh')
        add(out, 'ink', fg.body)
        add(out, 'inkfill', fg.head)
      }
    }
  }
  mist(c, 0.5, 0.12)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  const Y = H * 0.975
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [1, 0, 2, 3, 4], [2, 3, 4])
    if (k === 0) {
      // Haoran kniet mit dem Ring, Xiaoyu hält die Hände vors Gesicht
      const hand = kneel(c, x - H * 0.04, Y, H * 0.12, 1)
      add(out, 'accent', rect(hand.x - H * 0.006, hand.y - H * 0.01, H * 0.014, H * 0.012))
      add(out, 'glow', circle(hand.x + H * 0.001, hand.y - H * 0.014, H * 0.004))
      add(out, 'halo', circle(hand.x, hand.y - H * 0.01, H * 0.02))
      const h2 = person(c, x + H * 0.07, H * 0.12, -1, 'schau')
      add(out, 'ink', `M${f(h2.x)} ${f(h2.y)} l${f(H * 0.01)} ${f(-H * 0.004)}`)
    } else if (k === 1) {
      // Freunde filmen heimlich mit dem Handy
      for (const dx of [-0.04, 0.05]) {
        const hand = person(c, x + H * dx, H * 0.11, 1, 'schau')
        add(out, 'glow', rect(hand.x - H * 0.004, hand.y - H * 0.014, H * 0.012, H * 0.018))
      }
    } else if (k === 2) {
      // Stand mit roten Bändern und Glöckchen, eine Alte verkauft
      add(out, 'roof', rect(x - H * 0.06, Y - H * 0.05, H * 0.12, H * 0.05))
      let rb = ''
      for (let q = 0; q < 6; q++) rb += rect(x - H * 0.05 + q * H * 0.018, Y - H * 0.11, H * 0.006, H * 0.05)
      add(out, 'ink', `M${f(x - H * 0.06)} ${f(Y - H * 0.11)} H${f(x + H * 0.06)}`)
      add(out, 'accent', rb)
      person(c, x + H * 0.11, H * 0.1, -1, 'sitz')
    } else if (k === 3) {
      // Paar bindet ein Band an ein Gestell
      add(out, 'ink', `M${f(x - H * 0.08)} ${f(Y)} V${f(Y - H * 0.12)} M${f(x + H * 0.08)} ${f(Y)} V${f(Y - H * 0.12)} M${f(x - H * 0.08)} ${f(Y - H * 0.11)} H${f(x + H * 0.08)}`)
      let rb = ''
      for (let q = 0; q < 8; q++) rb += rect(x - H * 0.07 + q * H * 0.019, Y - H * 0.11, H * 0.005, H * (0.03 + (q % 3) * 0.01))
      add(out, 'accent', rb)
      person(c, x - H * 0.13, H * 0.11, 1, 'schau')
      person(c, x + H * 0.13, H * 0.105, -1, 'schau')
    } else {
      // Spaziergänger mit Taschenlampe
      const hand = person(c, x, H * 0.11, 1, 'geh')
      add(out, 'halo', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + H * 0.1)} ${f(Y - H * 0.01)} L${f(hand.x + H * 0.04)} ${f(Y)} Z`)
    }
  })
  edgeTrees(c, (x, h, d) => {
    const p = pine(x + 6, H * 0.975, h * 0.75, r, d)
    add(out, 'ink', p.trunk)
    add(out, 'inkfill', p.pads)
  })
}

/**
 * Himmelsaltar (圜丘): drei runde Terrassen aus weißem Marmor übereinander, jede mit Brüstung; vorn die Treppe in der Mitte,
 * oben der runde Stein. In Schrägsicht als flache Ellipsen; Boden bei y, unterste Breite w
 */
function circularMound(cx: number, y: number, w: number, h: number): { levels: { face: string; top: string }[]; rails: string; stairs: string; stone: string } {
  const levels: { face: string; top: string }[] = []
  let rails = ''
  let stairs = ''
  let yy = y
  const th = h * 0.22
  for (let k = 0; k < 3; k++) {
    const a = (w / 2) * (1 - k * 0.24)
    const e = a * 0.16
    // Seitenwand: unten Halbellipse, oben Halbellipse, dazwischen senkrecht
    levels.push({
      face: `M${f(cx - a)} ${f(yy - th)} V${f(yy)} A${f(a)} ${f(e)} 0 0 0 ${f(cx + a)} ${f(yy)} V${f(yy - th)} A${f(a)} ${f(e)} 0 0 1 ${f(cx - a)} ${f(yy - th)} Z`,
      top: `M${f(cx - a)} ${f(yy - th)} A${f(a)} ${f(e)} 0 0 1 ${f(cx + a)} ${f(yy - th)} A${f(a)} ${f(e)} 0 0 1 ${f(cx - a)} ${f(yy - th)} Z`,
    })
    // Brüstung vorn: Linie und Pfosten
    const ry = yy - th
    rails += `M${f(cx - a)} ${f(ry - h * 0.05)} A${f(a)} ${f(e)} 0 0 0 ${f(cx + a)} ${f(ry - h * 0.05)}`
    const n = 14 - k * 3
    for (let q = 1; q < n; q++) {
      const ang = Math.PI * (q / n)
      const px = cx - Math.cos(ang) * a
      const py = ry + Math.sin(ang) * e
      rails += `M${f(px)} ${f(py)} v${f(-h * 0.06)}`
    }
    // Treppe vorn
    const sw = w * 0.07
    stairs += `M${f(cx - sw)} ${f(yy + e)} L${f(cx - sw * 0.8)} ${f(yy - th + e)} H${f(cx + sw * 0.8)} L${f(cx + sw)} ${f(yy + e)} Z`
    yy -= th
  }
  const stone = `M${f(cx - w * 0.05)} ${f(yy)} A${f(w * 0.05)} ${f(w * 0.008)} 0 0 0 ${f(cx + w * 0.05)} ${f(yy)} A${f(w * 0.05)} ${f(w * 0.008)} 0 0 0 ${f(cx - w * 0.05)} ${f(yy)} Z`
  return { levels, rails, stairs, stone }
}

/** Lingxing-Tor (棂星门) aus weißem Stein: zwei Pfosten mit Wolkenplatten, ein Balken, dazwischen ein Gitter; Boden bei y */
function lingxingGate(cx: number, y: number, w: number): { stone: string; lattice: string } {
  const h = w * 0.9
  const stone =
    rect(cx - w / 2, y - h, w * 0.1, h) +
    rect(cx + w * 0.4, y - h, w * 0.1, h) +
    rect(cx - w * 0.5, y - h * 0.82, w, w * 0.08) +
    `M${f(cx - w * 0.62)} ${f(y - h * 0.95)} q${f(w * 0.1)} ${f(-w * 0.08)} ${f(w * 0.2)} 0 Z M${f(cx + w * 0.42)} ${f(y - h * 0.95)} q${f(w * 0.1)} ${f(-w * 0.08)} ${f(w * 0.2)} 0 Z` +
    circle(cx - w * 0.45, y - h * 1.04, w * 0.06) +
    circle(cx + w * 0.45, y - h * 1.04, w * 0.06)
  let lattice = ''
  for (let k = 1; k < 5; k++) lattice += `M${f(cx - w * 0.4 + (k * w * 0.8) / 5)} ${f(y - h * 0.74)} V${f(y - h * 0.5)}`
  lattice += `M${f(cx - w * 0.4)} ${f(y - h * 0.62)} H${f(cx + w * 0.4)}`
  return { stone, lattice }
}

/** Halle des Himmelsgewölbes (皇穹宇): runder Bau auf weißem Sockel, ein spitzes rundes Dach, goldener Knauf; Boden bei y */
function vaultHall(cx: number, y: number, w: number): { base: string; body: string; cols: string; roofD: string; knob: string } {
  const base = `M${f(cx - w * 0.62)} ${f(y)} V${f(y - w * 0.1)} H${f(cx + w * 0.62)} V${f(y)} Z` + rect(cx - w * 0.08, y - w * 0.1, w * 0.16, w * 0.1)
  const body = rect(cx - w * 0.38, y - w * 0.42, w * 0.76, w * 0.32)
  let cols = ''
  for (let k = 0; k <= 6; k++) cols += rect(cx - w * 0.37 + (k * w * 0.72) / 6, y - w * 0.42, w * 0.02, w * 0.32)
  const roofD = `M${f(cx - w * 0.55)} ${f(y - w * 0.4)} Q${f(cx - w * 0.3)} ${f(y - w * 0.48)} ${f(cx - w * 0.12)} ${f(y - w * 0.72)} L${f(cx)} ${f(y - w * 0.82)} L${f(cx + w * 0.12)} ${f(y - w * 0.72)} Q${f(cx + w * 0.3)} ${f(y - w * 0.48)} ${f(cx + w * 0.55)} ${f(y - w * 0.4)} Q${f(cx)} ${f(y - w * 0.46)} ${f(cx - w * 0.55)} ${f(y - w * 0.4)} Z`
  const knob = circle(cx, y - w * 0.86, w * 0.045) + rect(cx - w * 0.012, y - w * 0.84, w * 0.024, w * 0.04)
  return { base, body, cols, roofD, knob }
}

/**
 * HSK 5, Alte Fotos zur Wintersonnenwende: am kürzesten Tag steht die Sonne tief über dem Himmelsaltar. Drei weiße runde
 * Terrassen hinter den weißen Steintoren, weiter rechts das runde Gewölbe mit spitzem Dach in der Echomauer, alte Zypressen
 * in Hainen; unten zeigt ein Alter Lena seine Fotos, es gibt Jiaozi zum Dongzhi
 */
function himmelsaltar(c: Ctx) {
  const { W, H, r, out } = c
  // tiefe Wintersonne, groß und blass, dazu lange Wolkenstriche
  const sunX = W * (0.12 + r() * 0.08)
  add(out, 'halo', circle(sunX, H * 0.3, H * 0.1))
  add(out, 'sun', circle(sunX, H * 0.3, H * 0.05))
  let clouds = ''
  for (let x = 160 + r() * 120; x < W - 120; x += 380 + r() * 300) clouds += cloudStroke(x, H * (0.1 + r() * 0.1), 60 + r() * 60)
  add(out, 'cloud', clouds)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.3, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 1 })
  const y0 = H * 0.48
  const mx = between(c, W * (0.34 + r() * 0.06))
  const vx = between(c, W * (0.74 + r() * 0.06))
  // in den Lücken im Wechsel: Haine alter Zypressen mit knorrigen Stämmen, schlanke Säulenzypressen, Kiefern, kahle Bäume
  let crowns = ''
  let trunks = ''
  let cols = ''
  let pinesT = ''
  let bare = ''
  const kinds = ['hain', 'saeule', 'hain', 'kiefer', 'hain', 'kahl'] as const
  let ki = Math.floor(r() * kinds.length)
  for (let x = 10 + r() * 40; x < W; ) {
    if (Math.abs(x - vx) < H * 0.45) {
      x += H * 0.06
      continue
    }
    const kind = kinds[ki++ % kinds.length]
    if (kind === 'hain') {
      const n = 2 + Math.floor(r() * 2)
      for (let k = 0; k < n; k++) {
        const h = H * (0.12 + r() * 0.1)
        const cx = x + k * H * 0.05
        trunks += `M${f(cx - h * 0.04)} ${f(y0)} Q${f(cx - h * 0.02)} ${f(y0 - h * 0.3)} ${f(cx + (r() - 0.5) * h * 0.1)} ${f(y0 - h * 0.55)} l${f(h * 0.03)} 0 Q${f(cx + h * 0.03)} ${f(y0 - h * 0.3)} ${f(cx + h * 0.05)} ${f(y0)} Z`
        for (let q = 0; q < 4; q++) {
          const bx = cx + (r() - 0.5) * h * 0.35
          const by = y0 - h * (0.55 + r() * 0.42)
          const bw = h * (0.13 + r() * 0.06)
          crowns += `M${f(bx - bw)} ${f(by)} q${f(bw)} ${f(-bw * 1.2)} ${f(bw * 2)} 0 q${f(-bw)} ${f(bw * 0.5)} ${f(-bw * 2)} 0 Z`
        }
      }
      x += n * H * 0.05 + H * (0.06 + r() * 0.08)
    } else if (kind === 'saeule') {
      for (let k = 0; k < 3; k++) cols += columnCypress(x + k * H * 0.04, y0, H * (0.16 + (k % 2) * 0.06 + r() * 0.03), r)
      x += H * (0.2 + r() * 0.08)
    } else if (kind === 'kiefer') {
      const p = pine(x, y0, H * (0.16 + r() * 0.05), r, r() < 0.5 ? 1 : -1)
      pinesT += p.trunk
      crowns += p.pads
      x += H * (0.18 + r() * 0.08)
    } else {
      bare += bareTree(x, y0, H * (0.14 + r() * 0.04), r) + bareTree(x + H * 0.07, y0, H * (0.1 + r() * 0.03), r, -1)
      x += H * (0.2 + r() * 0.08)
    }
  }
  add(out, 'inkfill', cols)
  add(out, 'ink', pinesT + bare)
  add(out, 'inkfill', trunks)
  add(out, 'leaf', crowns)
  // niedrige rote Mauer mit dunklen Ziegeln seitlich des Altars, der Altar davor und die Tore
  for (const k of [-1, 1]) {
    const x0 = k < 0 ? mx - H * 0.95 : mx + H * 0.5
    add(out, 'accent', rect(x0, y0 - H * 0.03, H * 0.45, H * 0.035))
    add(out, 'roof', rect(x0 - 2, y0 - H * 0.038, H * 0.45 + 4, H * 0.008))
  }
  const cm = circularMound(mx, y0 + H * 0.005, H * 1.12, H * 0.34)
  for (const l of cm.levels) {
    add(out, 'arch-far', l.face)
    add(out, 'snow', l.top)
  }
  add(out, 'wall', cm.stairs)
  add(out, 'ink', cm.rails)
  add(out, 'glow', cm.stone)
  // Besucher oben auf der Terrasse, einer fotografiert
  {
    const ty = y0 + H * 0.005 - H * 0.34 * 0.22 * 3 + H * 0.004
    let bodies = ''
    let heads = ''
    for (const [dx, d] of [
      [-0.16, 1],
      [-0.1, 1],
      [0.13, -1],
    ]) {
      const fg = figure(mx + H * dx, ty, H * 0.06, d, dx > 0 ? 'schau' : 'steh')
      bodies += fg.body
      heads += fg.head
    }
    add(out, 'ink', bodies)
    add(out, 'inkfill', heads)
  }
  let gs = ''
  let gl = ''
  for (const k of [-1, 1]) {
    for (const d of [0, 1]) {
      const g = lingxingGate(mx + k * H * (0.58 + d * 0.13), y0 + H * 0.02, H * 0.09)
      gs += g.stone
      gl += g.lattice
    }
  }
  add(out, 'wall', gs)
  add(out, 'midline', gl)
  // Gewölbe in der runden Echomauer, daneben zwei kleine Seitenhallen
  {
    const ew = H * 0.42
    add(out, 'accent', `M${f(vx - ew)} ${f(y0 + H * 0.01)} V${f(y0 - H * 0.05)} Q${f(vx)} ${f(y0 - H * 0.1)} ${f(vx + ew)} ${f(y0 - H * 0.05)} V${f(y0 + H * 0.01)} Z`)
    add(out, 'roof', `M${f(vx - ew - 2)} ${f(y0 - H * 0.05)} Q${f(vx)} ${f(y0 - H * 0.105)} ${f(vx + ew + 2)} ${f(y0 - H * 0.05)} L${f(vx + ew + 2)} ${f(y0 - H * 0.043)} Q${f(vx)} ${f(y0 - H * 0.093)} ${f(vx - ew - 2)} ${f(y0 - H * 0.043)} Z`)
    for (const k of [-1, 1]) {
      const sx = vx + k * H * 0.25
      add(out, 'accent', rect(sx - H * 0.06, y0 - H * 0.11, H * 0.12, H * 0.05))
      const hd = hallDetail(sx - H * 0.06, y0 - H * 0.11, H * 0.12, y0 - H * 0.06, H)
      add(out, 'twig', hd.lattice)
      add(out, 'roof', hd.cols + hd.sill)
      add(out, 'roof', roof(sx, y0 - H * 0.108, H * 0.17, H * 0.04))
    }
    const vh = vaultHall(vx, y0 - H * 0.07, H * 0.3)
    add(out, 'wall', vh.base)
    add(out, 'accent', vh.body)
    add(out, 'roof', vh.cols + vh.roofD)
    add(out, 'glow', vh.knob)
  }
  mist(c, 0.47, 0.15)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  const Y = H * 0.975
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 2, 3])
    if (k === 0) {
      // ein Alter zeigt Lena alte Fotos auf der Bank
      add(out, 'ink', bench(x - H * 0.1, Y, H * 0.2, H * 0.06))
      const hand = person(c, x - H * 0.04, H * 0.11, 1, 'sitz', Y - H * 0.005)
      person(c, x + H * 0.07, H * 0.105, -1, 'sitz', Y - H * 0.005)
      add(out, 'wall', rect(hand.x - H * 0.004, hand.y - H * 0.03, H * 0.026, H * 0.02) + rect(hand.x + H * 0.008, hand.y - H * 0.022, H * 0.026, H * 0.02))
    } else if (k === 1) {
      // Jiaozi zum Dongzhi: Topf mit Dampf, Schalen
      add(out, 'roof', `M${f(x - H * 0.04)} ${f(Y - H * 0.05)} H${f(x + H * 0.04)} L${f(x + H * 0.03)} ${f(Y - H * 0.01)} H${f(x - H * 0.03)} Z`)
      add(out, 'ink', `M${f(x - H * 0.035)} ${f(Y)} V${f(Y - H * 0.01)} M${f(x + H * 0.035)} ${f(Y)} V${f(Y - H * 0.01)}`)
      add(out, 'cloud', `M${f(x - H * 0.01)} ${f(Y - H * 0.06)} q${f(H * 0.012)} ${f(-H * 0.02)} 0 ${f(-H * 0.04)} M${f(x + H * 0.015)} ${f(Y - H * 0.06)} q${f(-H * 0.012)} ${f(-H * 0.02)} 0 ${f(-H * 0.04)}`)
      const hand = person(c, x + H * 0.1, H * 0.11, -1, 'trag')
      add(out, 'wall', `M${f(hand.x - H * 0.015)} ${f(hand.y - H * 0.008)} q${f(H * 0.015)} ${f(H * 0.012)} ${f(H * 0.03)} 0 Z`)
    } else if (k === 2) {
      // Federball treten (踢毽子)
      person(c, x, H * 0.11, 1, 'lauf')
      add(out, 'accent', `M${f(x + H * 0.05)} ${f(Y - H * 0.16)} l${f(-H * 0.006)} ${f(-H * 0.018)} M${f(x + H * 0.05)} ${f(Y - H * 0.16)} l${f(H * 0.006)} ${f(-H * 0.018)}`)
      add(out, 'roof', circle(x + H * 0.05, Y - H * 0.157, H * 0.005))
      person(c, x + H * 0.13, H * 0.11, -1, 'schau')
    } else if (k === 3) {
      // Fotograf mit Stativ vor der tiefen Sonne
      add(out, 'ink', `M${f(x)} ${f(Y)} L${f(x + H * 0.02)} ${f(Y - H * 0.08)} L${f(x + H * 0.04)} ${f(Y)} M${f(x + H * 0.02)} ${f(Y - H * 0.08)} V${f(Y)}`)
      add(out, 'inkfill', rect(x + H * 0.006, Y - H * 0.096, H * 0.03, H * 0.018))
      coatPerson(c, x + H * 0.09, H * 0.115, -1, 'schau')
    } else {
      // Rentner beim Schreiben mit Wasser auf dem Pflaster
      const hand = person(c, x, H * 0.115, 1, 'schieb')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + H * 0.05)} ${f(Y)}`)
      add(out, 'water', rect(hand.x + H * 0.05, Y - H * 0.004, H * 0.08, H * 0.006))
    }
  })
  edgeTrees(c, (x, h) => {
    let crown = ''
    for (let q = 0; q < 6; q++) {
      const bx = x + 8 + (r() - 0.5) * h * 0.3
      const by = H * 0.975 - h * (0.5 + r() * 0.4)
      const bw = h * (0.1 + r() * 0.05)
      crown += `M${f(bx - bw)} ${f(by)} q${f(bw)} ${f(-bw * 1.2)} ${f(bw * 2)} 0 q${f(-bw)} ${f(bw * 0.5)} ${f(-bw * 2)} 0 Z`
    }
    add(out, 'inkfill', `M${f(x + 4)} ${f(H * 0.975)} Q${f(x + 6)} ${f(H * 0.975 - h * 0.3)} ${f(x + 8)} ${f(H * 0.975 - h * 0.5)} l3 0 Q${f(x + 11)} ${f(H * 0.975 - h * 0.3)} ${f(x + 13)} ${f(H * 0.975)} Z`)
    add(out, 'leaf', crown)
  })
}

/** Große Glocke (钟): Glockenkörper mit Krone und Rippen; Krone bei (cx, y), Höhe h */
function bigBell(cx: number, y: number, h: number): { body: string; bands: string } {
  const w = h * 0.7
  const body =
    rect(cx - h * 0.08, y, h * 0.16, h * 0.08) +
    `M${f(cx - w * 0.32)} ${f(y + h * 0.08)} Q${f(cx - w * 0.4)} ${f(y + h * 0.55)} ${f(cx - w * 0.55)} ${f(y + h)} H${f(cx + w * 0.55)} Q${f(cx + w * 0.4)} ${f(y + h * 0.55)} ${f(cx + w * 0.32)} ${f(y + h * 0.08)} Z`
  const bands = `M${f(cx - w * 0.36)} ${f(y + h * 0.35)} H${f(cx + w * 0.36)} M${f(cx - w * 0.42)} ${f(y + h * 0.62)} H${f(cx + w * 0.42)} M${f(cx - w * 0.52)} ${f(y + h * 0.9)} H${f(cx + w * 0.52)}`
  return { body, bands }
}

/**
 * Glockenhaus des Großen Glockentempels (大钟寺): unten ein quadratischer Bau, oben ein runder mit rundem Dach (Himmel rund,
 * Erde eckig). Vorn ist das Untergeschoss offen, man sieht die große Glocke und den Stoßbalken an Seilen; Boden bei y
 */
function bellTower(cx: number, y: number, w: number): { red: string; open: string; upper: string; wins: string; roofs: string; knob: string; beam: string; rope: string; bellAt: Pt } {
  const lh = w * 0.62
  const red = rect(cx - w / 2, y - lh, w, lh) + rect(cx - w * 0.56, y - lh * 0.06, w * 1.12, lh * 0.06)
  const open = rect(cx - w * 0.36, y - lh * 0.9, w * 0.72, lh * 0.84)
  const uy = y - lh - w * 0.1
  // runder Oberbau: Trommel mit gewölbter Unter- und Oberkante, Fensterreihe
  const e = w * 0.05
  const upper = `M${f(cx - w * 0.3)} ${f(uy - w * 0.24)} V${f(uy)} A${f(w * 0.3)} ${f(e)} 0 0 0 ${f(cx + w * 0.3)} ${f(uy)} V${f(uy - w * 0.24)} A${f(w * 0.3)} ${f(e)} 0 0 0 ${f(cx - w * 0.3)} ${f(uy - w * 0.24)} Z`
  const roofs =
    roof(cx, y - lh + 1, w * 1.18, w * 0.16) +
    `M${f(cx - w * 0.42)} ${f(uy - w * 0.24)} Q${f(cx - w * 0.2)} ${f(uy - w * 0.3)} ${f(cx - w * 0.06)} ${f(uy - w * 0.48)} H${f(cx + w * 0.06)} Q${f(cx + w * 0.2)} ${f(uy - w * 0.3)} ${f(cx + w * 0.42)} ${f(uy - w * 0.24)} Q${f(cx)} ${f(uy - w * 0.2)} ${f(cx - w * 0.42)} ${f(uy - w * 0.24)} Z`
  const knob = circle(cx, uy - w * 0.52, w * 0.035)
  const by = y - lh * 0.86
  const beam = rect(cx + w * 0.12, y - lh * 0.46, w * 0.22, w * 0.035)
  const rope = `M${f(cx + w * 0.15)} ${f(by)} V${f(y - lh * 0.46)} M${f(cx + w * 0.31)} ${f(by)} V${f(y - lh * 0.46)}`
  let wins = ''
  for (const k of [-0.6, -0.2, 0.2, 0.6]) wins += rect(cx + k * w * 0.27 - w * 0.025, uy - w * 0.17, w * 0.05, w * 0.1)
  return { red, open, upper, wins, roofs, knob, beam, rope, bellAt: { x: cx - w * 0.04, y: by } }
}

/** Gestell mit Wunschtafeln (祈福牌): zwei Pfosten, drei Querstangen, daran kleine Holztafeln mit roten Bändern; Boden bei y */
function wishRack(x: number, y: number, w: number, h: number, r: () => number): { frame: string; tabs: string; ribbons: string } {
  let frame = `M${f(x)} ${f(y)} V${f(y - h)} M${f(x + w)} ${f(y)} V${f(y - h)} M${f(x - h * 0.05)} ${f(y - h)} H${f(x + w + h * 0.05)}`
  let tabs = ''
  let ribbons = ''
  for (let k = 0; k < 3; k++) {
    const yy = y - h + k * h * 0.3
    if (k) frame += `M${f(x)} ${f(yy)} H${f(x + w)}`
    for (let tx = x + h * 0.04; tx < x + w - h * 0.06; tx += h * (0.07 + r() * 0.03)) {
      tabs += rect(tx, yy + h * 0.03, h * 0.05, h * 0.12)
      ribbons += rect(tx + h * 0.02, yy + h * 0.15, h * 0.01, h * 0.08)
    }
  }
  return { frame, tabs, ribbons }
}

/**
 * HSK 5, Rückblick und Xinyis Zusage: Silvesternacht am Großen Glockentempel. In der Mitte das Glockenhaus, unten eckig, oben
 * rund, die große Glocke leuchtet im offenen Untergeschoss; links und rechts Hallen mit Licht in den Türen und roten
 * Laternen, Gestelle mit Wunschtafeln, alte Kiefern, in der Ferne die Stadt; unten wird die kleine Glocke geschlagen, Kinder
 * mit Wunderkerzen, Xinyi zeigt jubelnd ihre Zusage
 */
function glocke(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.62)} H-20 Z`)
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.42)} H-20 Z`)
  let stars = ''
  for (let k = 0; k < W / 24; k++) stars += circle(r() * W, H * (0.02 + r() * 0.26), 0.6 + r() * 0.7)
  add(out, 'star', stars)
  const y0 = H * 0.48
  const tx = between(c, W * (0.45 + r() * 0.08))
  // ferne Stadt, wenige Fenster hell
  let city = ''
  let cityLit = ''
  for (let x = -10 + r() * 40; x < W; x += H * (0.07 + r() * 0.08)) {
    const w = H * (0.04 + r() * 0.04)
    const h = H * (0.1 + r() * 0.12)
    city += rect(x, y0 - h, w, h)
    for (let fy = y0 - h + H * 0.012; fy < y0 - H * 0.05; fy += H * 0.018) for (let fx = x + w * 0.2; fx < x + w * 0.8; fx += H * 0.012) if (r() < 0.18) cityLit += rect(fx, fy, H * 0.005, H * 0.006)
  }
  add(out, 'far', city)
  add(out, 'glow', cityLit)
  // Hallen links und rechts in Gruppen, dazwischen Kiefern und kahle Bäume
  let walls = ''
  let doors = ''
  let roofs = ''
  let red = ''
  let gold = ''
  let halos = ''
  let pineW = ''
  let pinePads = ''
  let bare = ''
  let rackF = ''
  let rackT = ''
  let rackR = ''
  let lattice = ''
  let plaques = ''
  let script = ''
  let cols = ''
  let gi = Math.floor(r() * 3)
  for (let x = -H * 0.05 + r() * 40; x < W + 10; gi++) {
    if (x + H * 0.35 > tx - H * 0.42 && x < tx + H * 0.42) {
      x = tx + H * 0.45
      continue
    }
    // Folge: Halle, Kiefern, Ehrentor, Wunschtafeln, Halle mit Obergeschoss, Räuchergefäß, offener Pavillon
    const kind = [0, 1, 6, 2, 3, 4, 5][gi % 7]
    if (kind === 6) {
      // steinernes Ehrentor (牌坊) mit zwei Laternen
      const w = H * 0.2
      const cx = x + w / 2
      roofs += paifang(cx, y0 + H * 0.005, w)
      for (const lx of [cx - w * 0.3, cx + w * 0.3]) {
        const l = hangLantern(lx, y0 - w * 0.5, H * 0.03)
        red += l.red
        gold += l.gold
        halos += circle(lx, y0 - w * 0.5 + H * 0.025, H * 0.025)
      }
      x += w + H * 0.08
    } else if (kind === 5) {
      // offener Pavillon auf einem Sockel, Leute darin im Licht
      const w = H * 0.16
      const cx = x + w / 2
      walls += rect(cx - w * 0.5, y0 - H * 0.015, w, H * 0.015)
      roofs += pavilion(cx, y0 - H * 0.015, w)
      halos += circle(cx, y0 - H * 0.05, H * 0.05)
      x += w + H * 0.08
    } else if (kind === 0 || kind === 3) {
      // Halle mit Gittertüren voll Licht, zwei Laternen an der Traufe; jede zweite mit Obergeschoss (楼)
      const w = H * (kind ? 0.2 + r() * 0.06 : 0.28 + r() * 0.1)
      const h = H * (0.07 + r() * 0.02)
      walls += rect(x, y0 - h, w, h)
      doors += rect(x + w * 0.1, y0 - h * 0.7, w * 0.8, h * 0.66)
      const hd = hallDetail(x, y0 - h, w, y0, H)
      lattice += hd.lattice
      plaques += hd.plaque
      script += hd.script
      cols += hd.cols + hd.sill
      if (kind === 3) {
        const uh = H * 0.05
        walls += rect(x + w * 0.15, y0 - h - uh - H * 0.02, w * 0.7, uh + H * 0.02)
        doors += rect(x + w * 0.25, y0 - h - uh - H * 0.005, w * 0.5, uh * 0.55)
        roofs += rect(x - w * 0.04, y0 - h - H * 0.012, w * 1.08, H * 0.014)
        roofs += roof(x + w / 2, y0 - h - uh - H * 0.02 + 1, w * 0.95, H * 0.06)
      } else roofs += roof(x + w / 2, y0 - h + 1, w * 1.15, H * (0.06 + r() * 0.02))
      for (const lx of [x + w * 0.2, x + w * 0.8]) {
        const l = hangLantern(lx, y0 - h, H * 0.035)
        red += l.red
        gold += l.gold
        halos += circle(lx, y0 - h + H * 0.03, H * 0.03)
      }
      x += w + H * 0.06
    } else if (kind === 1) {
      // alte Kiefern, eine oder zwei
      const n = 1 + Math.floor(r() * 2)
      for (let k = 0; k < n; k++) {
        const p = pine(x + k * H * 0.09, y0, H * (0.16 + r() * 0.08), r, k % 2 ? -1 : 1)
        pineW += p.trunk
        pinePads += p.pads
      }
      x += n * H * 0.09 + H * 0.06
    } else if (kind === 2) {
      // Gestell mit Wunschtafeln neben einem kahlen Baum
      const rk = wishRack(x, y0 + H * 0.005, H * (0.12 + r() * 0.06), H * 0.1, r)
      rackF += rk.frame
      rackT += rk.tabs
      rackR += rk.ribbons
      bare += bareTree(x + H * 0.24, y0 + H * 0.005, H * (0.14 + r() * 0.06), r)
      x += H * 0.36
    } else {
      // großes Räuchergefäß (香炉) mit Glut und Rauch, daneben Zypressen
      const cx = x + H * 0.06
      walls += rect(cx - H * 0.035, y0 - H * 0.05, H * 0.07, H * 0.035) + rect(cx - H * 0.045, y0 - H * 0.016, H * 0.012, H * 0.016) + rect(cx + H * 0.033, y0 - H * 0.016, H * 0.012, H * 0.016)
      roofs += roof(cx, y0 - H * 0.05, H * 0.1, H * 0.03) + rect(cx - H * 0.004, y0 - H * 0.1, H * 0.008, H * 0.03)
      gold += rect(cx - H * 0.025, y0 - H * 0.046, H * 0.05, H * 0.006)
      halos += circle(cx, y0 - H * 0.05, H * 0.05)
      bare += `M${f(cx)} ${f(y0 - H * 0.1)} q${f(H * 0.02)} ${f(-H * 0.03)} 0 ${f(-H * 0.06)} t0 ${f(-H * 0.05)}`
      pinePads += columnCypress(cx + H * 0.11, y0, H * 0.15, r) + columnCypress(cx + H * 0.16, y0, H * 0.11, r)
      x += H * 0.28
    }
  }
  add(out, 'accent', walls)
  add(out, 'glow', doors)
  add(out, 'twig', lattice)
  add(out, 'roof', cols)
  add(out, 'glow', plaques)
  add(out, 'roof', script)
  add(out, 'roof', roofs)
  add(out, 'halo', halos)
  add(out, 'accent', red)
  add(out, 'glow', gold)
  add(out, 'ink', pineW + bare)
  add(out, 'inkfill', pinePads)
  add(out, 'ink', rackF)
  add(out, 'glow', rackT)
  add(out, 'accent', rackR)
  // das Glockenhaus
  const bt = bellTower(tx, y0 + H * 0.01, H * 0.38)
  add(out, 'halo', circle(tx, y0 - H * 0.12, H * 0.2))
  add(out, 'accent', bt.red + bt.upper)
  add(out, 'glow', bt.wins)
  add(out, 'inkfill', bt.open)
  add(out, 'roof', bt.roofs)
  add(out, 'glow', bt.knob)
  const bb = bigBell(bt.bellAt.x, bt.bellAt.y, H * 0.17)
  add(out, 'glow', bb.body)
  add(out, 'roof', bb.bands)
  add(out, 'ink', bt.rope)
  add(out, 'roof', bt.beam)
  // Laternenketten vom Glockenhaus zu den Hallen
  for (const k of [-1, 1]) {
    const ls = lanternString(k < 0 ? tx - H * 0.62 : tx + H * 0.22, k < 0 ? tx - H * 0.22 : tx + H * 0.62, y0 - H * 0.2, H * 0.02, 6, H * 0.01)
    add(out, 'ink', ls.line)
    add(out, 'accent', ls.bodies)
  }
  mist(c, 0.48, 0.14)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  const Y = H * 0.975
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 3, 4])
    if (k === 0) {
      // kleine Glocke im Gestell, zwei ziehen den Stoßbalken am Seil
      add(out, 'roof', `M${f(x - H * 0.08)} ${f(Y)} V${f(Y - H * 0.16)} M${f(x + H * 0.08)} ${f(Y)} V${f(Y - H * 0.16)}`)
      add(out, 'roof', rect(x - H * 0.1, Y - H * 0.17, H * 0.2, H * 0.012))
      const sb = bigBell(x - H * 0.02, Y - H * 0.158, H * 0.08)
      add(out, 'glow', sb.body)
      add(out, 'ink', sb.bands + `M${f(x + H * 0.03)} ${f(Y - H * 0.158)} V${f(Y - H * 0.11)} M${f(x + H * 0.07)} ${f(Y - H * 0.158)} V${f(Y - H * 0.11)}`)
      add(out, 'roof', rect(x + H * 0.025, Y - H * 0.11, H * 0.1, H * 0.012))
      person(c, x + H * 0.15, H * 0.11, -1, 'schieb')
      person(c, x + H * 0.21, H * 0.105, -1, 'schieb')
    } else if (k === 1) {
      // Kinder mit Wunderkerzen
      for (const [dx, s] of [
        [-0.04, 0.08],
        [0.05, 0.085],
      ]) {
        const hand = person(c, x + H * dx, H * s, 1, 'jubel')
        let sp = ''
        for (let q = 0; q < 8; q++) {
          const a = (q / 8) * Math.PI * 2
          sp += `M${f(hand.x + Math.cos(a) * H * 0.008)} ${f(hand.y + Math.sin(a) * H * 0.008)} l${f(Math.cos(a) * H * 0.014)} ${f(Math.sin(a) * H * 0.014)}`
        }
        add(out, 'spark', sp)
        add(out, 'halo', circle(hand.x, hand.y, H * 0.025))
      }
    } else if (k === 2) {
      // Xinyi hält jubelnd das Handy mit der Zusage hoch, Lena umarmt sie fast
      const hand = person(c, x, H * 0.12, 1, 'jubel')
      add(out, 'glow', rect(hand.x - H * 0.004, hand.y - H * 0.022, H * 0.014, H * 0.022))
      add(out, 'halo', circle(hand.x + H * 0.003, hand.y - H * 0.012, H * 0.025))
      person(c, x + H * 0.08, H * 0.115, -1, 'jubel')
    } else if (k === 3) {
      // Paar schreibt einen Wunsch auf eine Tafel
      const hand = person(c, x, H * 0.11, 1, 'trag')
      add(out, 'glow', rect(hand.x, hand.y - H * 0.03, H * 0.025, H * 0.035))
      add(out, 'accent', rect(hand.x + H * 0.009, hand.y + H * 0.005, H * 0.006, H * 0.02))
      person(c, x + H * 0.09, H * 0.105, -1, 'schau')
    } else {
      // Mann mit Laterne an der Stange, der Weg ins neue Jahr
      const hand = person(c, x, H * 0.115, 1, 'geh')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + H * 0.04)} ${f(hand.y - H * 0.06)}`)
      const l = hangLantern(hand.x + H * 0.04, hand.y - H * 0.06, H * 0.035)
      add(out, 'accent', l.red)
      add(out, 'glow', l.gold)
      add(out, 'halo', circle(hand.x + H * 0.04, hand.y - H * 0.03, H * 0.03))
    }
  })
  edgeTrees(c, (x, h, d) => {
    const p = pine(x + 6, H * 0.975, h * 0.85, r, d)
    add(out, 'ink', p.trunk)
    add(out, 'inkfill', p.pads)
  })
}

export const DRAW_HSK5_4: Record<Scene, (c: Ctx) => void> = {
  theaterbuehne,
  leitern,
  raureif,
  westsee,
  taishan,
  wunschbaum,
  himmelsaltar,
  glocke,
}

/** Kleines Bild der Rollen 25–32 für „Alle Rollen“; false, wenn `kind` nicht hierher gehört */
export function miniHsk5_4(kind: string, k: MiniKit): boolean {
  const { out, W, H, hills2, ground } = k
  const half = () => 0.5
  switch (kind as Scene) {
    case 'theaterbuehne': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      // Bühne mit Säulen, Türen, Tafel, Laternen und einer Spielerin im roten Gewand
      const st = operaStage(30, H * 0.86, 44, 38)
      add(out, 'wall', st.stone + st.back)
      add(out, 'arch', st.wings + st.doors)
      add(out, 'accent', st.cols + st.beam)
      add(out, 'glow', st.couplets + st.plaque)
      add(out, 'roof', st.roofs + st.wingRoofs)
      for (const ex of st.eaves) {
        const l = hangLantern(ex, st.eaveY, 4)
        add(out, 'accent', l.red)
        add(out, 'glow', l.gold)
      }
      add(out, 'accent', `M${f(32)} ${f(st.top - 9)} h2 l1.6 9 h-5.2 Z`)
      add(out, 'inkfill', circle(33, st.top - 10.2, 1.3))
      // zwei Stände der Kulturwoche unter Wimpeln
      const kinds = ['laternen', 'schrift'] as const
      kinds.forEach((kd, i) => {
        const cs = cultureStall(56 + i * 13, H * 0.88, 11, 15, kd)
        add(out, 'arch', cs.back)
        add(out, 'wall', cs.paper)
        add(out, 'roof', cs.posts + cs.roofs + cs.signText)
        add(out, 'accent', cs.cloth + cs.red)
        add(out, 'glow', cs.sign + cs.gold)
      })
      const pa = pennants(54, H * 0.36, 82, H * 0.36, 6)
      add(out, 'ink', pa.line)
      add(out, 'accent', pa.flags[0])
      add(out, 'glow', pa.flags[1])
      ground(0.88)
      return true
    }
    case 'leitern': {
      hills2(0.62, 'steil', 0.2, [30, 46], [-6, 6])
      // Felswand mit Kante, Stahlleiter mit Absätzen, oben Schule mit Fahne, rechts der Wasserfall
      const cl = cliff(40, H * 0.88, H * 0.3, 36, half)
      add(out, 'far', cl.body)
      add(out, 'arch', cl.rim + cl.tufts)
      let rails = ''
      let rungs = ''
      let ledges = ''
      let px = 30
      for (let k = 0, y = H * 0.86; y > H * 0.36; k++) {
        const ny = Math.max(H * 0.34, y - 6)
        const nx = px + (k % 2 ? -1.2 : 1.2)
        rails += `M${f(px - 1.1)} ${f(y)} L${f(nx - 1.1)} ${f(ny)} L${f(nx - 0.4)} ${f(ny)} L${f(px - 0.4)} ${f(y)} Z M${f(px + 0.4)} ${f(y)} L${f(nx + 0.4)} ${f(ny)} L${f(nx + 1.1)} ${f(ny)} L${f(px + 1.1)} ${f(y)} Z`
        for (let q = 1; q < 4; q++) rungs += rect(px + ((nx - px) * q) / 4 - 1, y + ((ny - y) * q) / 4 - 0.25, 2, 0.5)
        ledges += rect(Math.min(nx, nx + (k % 2 ? -3 : 3)) - 1, ny - 0.3, 5, 0.8)
        px = nx + (k % 2 ? -3 : 3)
        y = ny
      }
      add(out, 'roof', rails + rungs + ledges)
      add(out, 'inkfill', circle(31.5, H * 0.62, 1.1) + `M30.8 ${f(H * 0.64)} h1.6 v2.6 h-1.6 Z`)
      add(out, 'accent', rect(29.6, H * 0.64, 1.1, 1.6))
      add(out, 'wall', rect(40, H * 0.3 - 6, 14, 6) + `M54 ${f(H * 0.3 + 1)} q1 8 0 ${f(H * 0.58 - 1)} h3 q-1 -8 0 ${f(-H * 0.58 + 1)} Z`)
      let wins = ''
      for (let k = 0; k < 4; k++) wins += rect(41.3 + k * 3.2, H * 0.3 - 4.6, 1.8, 1.6)
      add(out, 'inkfill', wins)
      add(out, 'roof', rect(39.4, H * 0.3 - 7, 15.2, 1))
      add(out, 'accent', rect(44, H * 0.3 - 8.6, 6, 1.6))
      add(out, 'ink', `M36 ${f(H * 0.3)} V${f(H * 0.3 - 12)}`)
      add(out, 'accent', `M36 ${f(H * 0.3 - 12)} h4.5 v2.6 h-4.5 Z`)
      // Weiler am Fuß
      for (const x of [66, 74]) {
        add(out, 'arch', rect(x, H * 0.88 - 5, 6, 5))
        add(out, 'roof', `M${f(x - 1)} ${f(H * 0.88 - 5)} L${f(x + 3)} ${f(H * 0.88 - 8)} L${f(x + 7)} ${f(H * 0.88 - 5)} Z`)
        add(out, 'inkfill', rect(x + 2.4, H * 0.88 - 3.4, 1.4, 3.4))
      }
      ground(0.88)
      return true
    }
    case 'raureif': {
      hills2(0.66, 'sanft', 0.42, [50, 70], [-8, 6])
      // blasse Stadt dahinter, das Postamt mit Uhrturm in der Mitte, vorn der Fluss und Bäume im Raureif
      let town = ''
      for (const [x, w, h] of [
        [4, 8, 9],
        [14, 7, 6],
        [64, 8, 8],
        [74, 6, 11],
        [82, 9, 7],
      ])
        town += rect(x, H * 0.8 - h, w, h)
      add(out, 'far', town)
      const t = newTown()
      const th = telecomHall(t, 44, H * 0.8, 50, half)
      add(out, 'arch', t.body)
      add(out, 'snow', t.win + th.snow)
      add(out, 'glow', t.lit)
      add(out, 'roof', t.roof + t.trim)
      add(out, 'wall', th.clock)
      add(out, 'ink', th.hands + th.pole)
      add(out, 'accent', th.flag + th.green + th.box)
      add(out, 'water', rect(-2, H * 0.8, W + 4, H * 0.12))
      add(out, 'snow', rect(-2, H * 0.8 - 0.6, W + 4, 1))
      for (const [x, h, kind] of [
        [12, 24, 'weide'],
        [24, 18, 'ulme'],
        [70, 22, 'pappel'],
        [80, 17, 'ulme'],
      ] as const) {
        // Schatten des Reifs leicht versetzt darunter, damit die weiße Krone auf hellem Grund steht
        add(out, 'arch', rimeTree(x + 0.7, H * 0.9 + 0.7, h, half, kind).frost)
        const tr = rimeTree(x, H * 0.9, h, half, kind)
        add(out, 'inkfill', tr.trunk)
        add(out, 'snow', tr.frost)
      }
      ground(0.92, true)
      return true
    }
    case 'westsee': {
      hills2(0.6, 'sanft', 0.36, [50, 70], [-8, 6])
      // Pagodenhügel, Damm mit Bogenbrücke, Insel mit Pavillon, die drei Steinlaternen im See
      add(out, 'far', `M46 ${f(H * 0.62)} Q60 ${f(H * 0.4)} 80 ${f(H * 0.46)} L90 ${f(H * 0.62)} Z`)
      const lf = leifeng(64, H * 0.5, 10, 20)
      add(out, 'arch', lf.body)
      add(out, 'wall', lf.rails)
      add(out, 'roof', lf.eaves + lf.top)
      add(out, 'water', rect(-2, H * 0.6, W + 4, H * 0.42))
      add(out, 'roof', rect(-2, H * 0.6, 30, 1.2) + rect(44, H * 0.6, 62, 1.2))
      add(out, 'wall', archBridge(36, H * 0.62, 16))
      add(out, 'ink', `M5 ${f(H * 0.6)} V${f(H * 0.5)} M12 ${f(H * 0.6)} V${f(H * 0.48)} M50 ${f(H * 0.6)} V${f(H * 0.52)}`)
      add(out, 'arch', circle(5, H * 0.48, 2.8) + circle(12, H * 0.45, 3.2) + circle(50, H * 0.5, 2.4))
      // Insel mit Pavillon
      add(out, 'far', `M14 ${f(H * 0.72)} Q24 ${f(H * 0.62)} 36 ${f(H * 0.72)} Z`)
      add(out, 'roof', pavilion(25, H * 0.68, 9))
      for (const [x, y, s] of [
        [10, 0.94, 13],
        [42, 0.98, 15],
        [62, 0.92, 12],
      ]) {
        const sl = stoneLantern(x, H * y, s)
        add(out, 'wall', sl.stone)
        add(out, 'glow', sl.holes)
      }
      add(out, 'inkfill', `M84 ${f(H * 0.84)} h10 l-1.6 1.6 h-6.8 Z`)
      add(out, 'roof', `M86 ${f(H * 0.84)} q3 -2.6 6 0 Z`)
      return true
    }
    case 'taishan': {
      // Sonnenaufgang über dem Wolkenmeer, das Massiv mit dem Südlichen Himmelstor, die Treppe durch die Schlucht
      add(out, 'halo', circle(96, H * 0.3, 11))
      add(out, 'sun', circle(96, H * 0.3, 4.5))
      add(out, 'far', `M-2 ${f(H * 0.62)} L8 ${f(H * 0.42)} L18 ${f(H * 0.5)} L26 ${f(H * 0.62)} Z M84 ${f(H * 0.62)} L100 ${f(H * 0.44)} L114 ${f(H * 0.62)} Z`)
      let puffs = ''
      for (let x = -4; x < W + 4; x += 9) puffs += `M${f(x)} ${f(H * 0.62)} q2 -4 5 -3 q2 -3 5 0 q2 0 2 3 Z`
      add(out, 'snow', puffs + rect(-2, H * 0.6, W + 4, 5))
      add(out, 'far', `M18 ${f(H * 0.9)} L26 ${f(H * 0.56)} L34 ${f(H * 0.4)} L40 ${f(H * 0.26)} L46 ${f(H * 0.34)} L52 ${f(H * 0.42)} L60 ${f(H * 0.3)} L68 ${f(H * 0.18)} L76 ${f(H * 0.34)} L84 ${f(H * 0.5)} L92 ${f(H * 0.9)} Z`)
      add(out, 'arch', `M40 ${f(H * 0.26)} L46 ${f(H * 0.34)} L44 ${f(H * 0.5)} L38 ${f(H * 0.42)} Z M68 ${f(H * 0.18)} L76 ${f(H * 0.34)} L84 ${f(H * 0.5)} L72 ${f(H * 0.44)} Z`)
      add(out, 'snow', `M37 ${f(H * 0.3)} L40 ${f(H * 0.26)} L44 ${f(H * 0.31)} L41 ${f(H * 0.32)} Z M64 ${f(H * 0.24)} L68 ${f(H * 0.18)} L73 ${f(H * 0.26)} L69 ${f(H * 0.27)} Z`)
      add(out, 'snow', `M47 ${f(H * 0.86)} L50.5 ${f(H * 0.44)} L53.5 ${f(H * 0.44)} L57 ${f(H * 0.86)} Z`)
      let st = ''
      for (let y = H * 0.48; y < H * 0.84; y += 1.6) st += rect(48 + (y - H * 0.44) * 0.12 - 0.6, y, 8 - (H * 0.86 - y) * 0.18, 0.5)
      add(out, 'roof', st)
      const hg = heavenGate(52, H * 0.44, 13)
      add(out, 'accent', hg.red + hg.hall)
      add(out, 'wall', hg.hole)
      add(out, 'roof', hg.roofs)
      add(out, 'accent', rect(65, H * 0.16, 7, 2.6))
      add(out, 'roof', roof(68.5, H * 0.16, 10, 2.4))
      ground(0.86)
      return true
    }
    case 'wunschbaum': {
      add(out, 'halo', circle(12, 9, 6))
      add(out, 'moon', circle(12, 9, 3.4))
      add(out, 'star', circle(30, 5, 0.9) + circle(84, 6, 0.9) + circle(102, 4, 0.9))
      hills2(0.7, 'sanft', 0.5, [50, 70], [-8, 6])
      add(out, 'glow', rect(80, H * 0.7, 1.2, 1.2) + rect(88, H * 0.66, 1.2, 1.2) + rect(95, H * 0.72, 1.2, 1.2) + rect(102, H * 0.68, 1.2, 1.2))
      add(out, 'halo', circle(44, H * 0.44, 17))
      // fester Zufall statt half: sonst fallen alle Zweige und Blüten der Krone auf einen Punkt
      let seed = 7
      const lt = loveTree(44, H * 0.86, 30, () => (seed = (seed * 9301 + 49297) % 233280) / 233280)
      add(out, 'roof', lt.roots + lt.wood)
      add(out, 'inkfill', lt.trunkShade[0])
      add(out, 'roof', lt.branches)
      add(out, 'accent', lt.deep)
      add(out, 'blossom', lt.crown)
      add(out, 'snow', lt.petals)
      add(out, 'accent', lt.ribbons)
      for (const p of lt.lanternAt.slice(0, 4)) add(out, 'accent', circle(p.x, p.y + 1.6, 1.4))
      ground(0.86)
      return true
    }
    case 'himmelsaltar': {
      add(out, 'halo', circle(10, H * 0.34, 8))
      add(out, 'sun', circle(10, H * 0.34, 4))
      hills2(0.7, 'sanft', 0.5, [50, 70], [-8, 6])
      // Zypressen, rote Mauer, Steintor, der Altar mit drei Terrassen, rechts das Gewölbe in der Echomauer
      add(out, 'inkfill', columnCypress(3, H * 0.86, 14, half) + columnCypress(58, H * 0.82, 12, half) + columnCypress(96, H * 0.86, 12, half))
      add(out, 'accent', rect(0, H * 0.82, 60, 2.4))
      add(out, 'roof', rect(0, H * 0.82 - 0.8, 60, 0.8))
      const cm = circularMound(32, H * 0.9, 46, 18)
      for (const l of cm.levels) {
        add(out, 'arch', l.face)
        add(out, 'snow', l.top)
      }
      add(out, 'wall', cm.stairs)
      add(out, 'glow', cm.stone)
      const g = lingxingGate(8, H * 0.92, 7)
      add(out, 'wall', g.stone)
      add(out, 'accent', `M60 ${f(H * 0.86)} V${f(H * 0.74)} Q73 ${f(H * 0.66)} 86 ${f(H * 0.74)} V${f(H * 0.86)} Z`)
      const vh = vaultHall(73, H * 0.8, 18)
      add(out, 'wall', vh.base)
      add(out, 'accent', vh.body)
      add(out, 'roof', vh.roofD + vh.cols)
      add(out, 'glow', vh.knob)
      ground(0.88)
      return true
    }
    case 'glocke': {
      add(out, 'star', circle(8, 6, 0.9) + circle(22, 12, 0.9) + circle(62, 4, 0.9) + circle(96, 10, 0.9) + circle(84, 3, 0.7) + circle(34, 3, 0.7))
      hills2(0.7, 'sanft', 0.46, [50, 70], [-8, 6])
      // Hallen links und rechts mit Licht in den Türen, Laternenketten zum Glockenhaus mit der leuchtenden Glocke
      for (const [x, w] of [
        [2, 18],
        [66, 18],
      ]) {
        add(out, 'accent', rect(x, H * 0.88 - 8, w, 8))
        add(out, 'glow', rect(x + w * 0.15, H * 0.88 - 6, w * 0.7, 5))
        let lat = ''
        for (let k = 1; k < 4; k++) lat += rect(x + w * 0.15 + (k * w * 0.7) / 4 - 0.25, H * 0.88 - 6, 0.5, 5)
        add(out, 'accent', lat)
        add(out, 'roof', roof(x + w / 2, H * 0.88 - 8, w * 1.2, 5))
      }
      add(out, 'halo', circle(42, H * 0.56, 17))
      const bt = bellTower(42, H * 0.9, 28)
      add(out, 'accent', bt.red + bt.upper)
      add(out, 'arch', bt.open)
      add(out, 'glow', bt.wins + bt.knob)
      add(out, 'roof', bt.roofs + bt.beam)
      const bb = bigBell(bt.bellAt.x, bt.bellAt.y, 12)
      add(out, 'glow', bb.body)
      add(out, 'roof', bb.bands)
      for (const [x0, x1] of [
        [10, 28],
        [56, 76],
      ]) {
        const ls = lanternString(x0, x1, H * 0.46, 1.2, 4, 1.6)
        add(out, 'ink', ls.line)
        add(out, 'accent', ls.bodies)
      }
      ground(0.9)
      return true
    }
  }
  return false
}
