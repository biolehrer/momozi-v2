// Landschaften der zwanzig Rollen von HSK 4 (Lenas drittes Jahr, Januar bis Dezember), gezeichnet mit dem Werkzeugkasten
// aus ink.ts. Aufbau wie in scenery.ts: oben Himmel und das Hauptmotiv, in der Mitte Nebel und Hügel für die Stationen,
// unten ein schmaler Streifen mit Menschen und Kleinigkeiten. Jede Rolle hat ein eigenes Motiv, das keine frühere Stufe
// zeigt; auch Hamburg bekommt mit dem chinesischen Teehaus im Park ein Stück China.

import {
  add,
  bareTree,
  bench,
  between,
  bicycle,
  circle,
  cloudStroke,
  coatPerson,
  type Ctx,
  cyclist,
  f,
  figure,
  flakes,
  gull,
  hangLantern,
  persimmonTree,
  ginkgo,
  bamboo,
  tileHouse,
  scholarTree,
  birdcage,
  boat,
  mandarinDuck,
  courtyard,
  taihuRock,
  barePoplar,
  glassTower,
  slabBlock,
  streetBuilding,
  shophouse,
  hills,
  type InkClass,
  type InkShape,
  lowOrder,
  lowSpots,
  magpie,
  mist,
  mountains,
  nest,
  pavilion,
  person,
  pine,
  plane,
  poplar,
  rect,
  roof,
  sky,
  steam,
  summerWillow,
  traveller,
  viaduct,
  willow,
  youngTree,
} from './ink'

export const SCENES_HSK4 = [
  'kaiserstadt',
  'wolkenmeer',
  'hamburg',
  'magnolien',
  'gaeste',
  'haitang',
  'altbau',
  'aufforstung',
  'kunstviertel',
  'lesesaal',
  'guozijian',
  'abschluss',
  'bergstrasse',
  'fackelfest',
  'abschied',
  'kreuzung',
  'weiming',
  'turnier',
  'novemberwind',
  'heimatdorf',
] as const
export type Hsk4Scene = (typeof SCENES_HSK4)[number]

/* --------------------------------------------------------------- Formen für HSK 4 --------------------------------------------------------------- */

/**
 * Bau der Kaiserstadt (故宫) von vorn, Boden bei y, Breite w: weiße Terrasse mit Stufen, rote Säulenwand, gelbes Walmdach
 * mit Schnee. `kind` 0 große Halle mit doppeltem Dach auf hoher Terrasse, 1 kleinere Halle mit einfachem Dach, 2 Tor mit
 * drei Durchgängen in der roten Mauer und einer Halle obendrauf
 */
function palaceHall(
  cx: number,
  y: number,
  w: number,
  h: number,
  kind = 0,
): { terrace: string; body: string; cols: string; roofs: string; snow: string; holes: string } {
  let terrace = ''
  let body = ''
  let cols = ''
  let roofs = ''
  let snow = ''
  let holes = ''
  const cap = (x0: number, x1: number, yy: number, hh: number) =>
    `M${f(x0)} ${f(yy)} Q${f((x0 + x1) / 2)} ${f(yy + hh * 0.2)} ${f(x1)} ${f(yy)} L${f(x1 - hh)} ${f(yy - hh)} H${f(x0 + hh)} Z`
  let top: number
  if (kind === 2) {
    // Tor: hohe rote Mauer mit drei Bögen, darauf eine Halle
    const gh = h * 0.42
    body += rect(cx - w * 0.55, y - gh, w * 1.1, gh)
    for (const k of [-1, 0, 1]) {
      const ax = cx + k * w * 0.3
      const aw = k ? w * 0.12 : w * 0.16
      holes += `M${f(ax - aw / 2)} ${f(y)} V${f(y - gh * 0.45)} A${f(aw / 2)} ${f(aw / 2)} 0 0 1 ${f(ax + aw / 2)} ${f(y - gh * 0.45)} V${f(y)} Z`
    }
    terrace += rect(cx - w * 0.57, y - gh - h * 0.03, w * 1.14, h * 0.03)
    top = y - gh - h * 0.03
  } else {
    const th = h * (kind ? 0.14 : 0.22)
    terrace += rect(cx - w * 0.6, y - th, w * 1.2, th)
    if (!kind) terrace += rect(cx - w * 0.52, y - th - h * 0.06, w * 1.04, h * 0.06)
    terrace += rect(cx - w * 0.08, y - th, w * 0.16, th)
    top = y - th - (kind ? 0 : h * 0.06)
  }
  const bw = kind === 1 ? w * 0.7 : kind === 2 ? w * 0.66 : w * 0.84
  const bh = h * (kind === 2 ? 0.22 : 0.32)
  body += rect(cx - bw / 2, top - bh, bw, bh)
  const nc = kind === 0 ? 8 : 5
  for (let k = 0; k <= nc; k++) cols += rect(cx - bw / 2 + w * 0.01 + (k * (bw - w * 0.04)) / nc, top - bh, w * 0.02, bh)
  const r1 = top - bh
  roofs += roof(cx, r1 + h * 0.02, bw * 1.24, h * 0.15)
  snow += cap(cx - bw * 0.56, cx + bw * 0.56, r1 - h * 0.02, h * 0.05)
  if (kind !== 1) {
    roofs += rect(cx - bw * 0.38, r1 - h * 0.19, bw * 0.76, h * 0.07) + roof(cx, r1 - h * 0.12, bw * 0.94, h * 0.19)
    snow += cap(cx - bw * 0.44, cx + bw * 0.44, r1 - h * 0.14, h * 0.12)
  } else snow += cap(cx - bw * 0.36, cx + bw * 0.36, r1 - h * 0.09, h * 0.05)
  return { terrace, body, cols, roofs, snow, holes }
}

/** Zweig der Winterblüte (蜡梅) im Januar: kahle Zweige mit kleinen gelben Blüten, Wurzel bei (x, y) */
function wintersweet(x: number, y: number, h: number, r: () => number): { twigs: string; flowers: string } {
  let twigs = ''
  let flowers = ''
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k - 2) * 0.32 + (r() - 0.5) * 0.2
    const len = h * (0.6 + r() * 0.4)
    const ex = x + Math.cos(a) * len
    const ey = y + Math.sin(a) * len
    const mx = x + Math.cos(a) * len * 0.5 + (r() - 0.5) * h * 0.1
    const my = y + Math.sin(a) * len * 0.5
    twigs += `M${f(x)} ${f(y)} Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`
    for (let q = 0.35; q < 1; q += 0.16 + r() * 0.1) {
      const px = (1 - q) * (1 - q) * x + 2 * q * (1 - q) * mx + q * q * ex
      const py = (1 - q) * (1 - q) * y + 2 * q * (1 - q) * my + q * q * ey
      flowers += circle(px + (r() - 0.5) * 3, py, h * 0.035)
    }
  }
  return { twigs, flowers }
}

/**
 * Terminal des Flughafens Daxing (大兴机场) von der Seite: ein flaches, weit geschwungenes Dach wie ein Seestern, darunter
 * Glas mit Streben, vorn eine Fluggastbrücke
 */
function terminal(cx: number, y: number, w: number, h: number): { roof: string; glass: string; ribs: string; bridge: string } {
  const a = w / 2
  const roofD =
    `M${f(cx - a)} ${f(y - h * 0.3)} C${f(cx - a * 0.7)} ${f(y - h * 0.62)} ${f(cx - a * 0.3)} ${f(y - h)} ${f(cx)} ${f(y - h)}` +
    ` C${f(cx + a * 0.3)} ${f(y - h)} ${f(cx + a * 0.7)} ${f(y - h * 0.62)} ${f(cx + a)} ${f(y - h * 0.3)}` +
    ` L${f(cx + a * 0.96)} ${f(y - h * 0.24)} C${f(cx + a * 0.6)} ${f(y - h * 0.52)} ${f(cx + a * 0.3)} ${f(y - h * 0.86)} ${f(cx)} ${f(y - h * 0.86)}` +
    ` C${f(cx - a * 0.3)} ${f(y - h * 0.86)} ${f(cx - a * 0.6)} ${f(y - h * 0.52)} ${f(cx - a * 0.96)} ${f(y - h * 0.24)} Z`
  const glass =
    `M${f(cx - a * 0.9)} ${f(y)} V${f(y - h * 0.3)} C${f(cx - a * 0.6)} ${f(y - h * 0.5)} ${f(cx - a * 0.3)} ${f(y - h * 0.82)} ${f(cx)} ${f(y - h * 0.82)}` +
    ` C${f(cx + a * 0.3)} ${f(y - h * 0.82)} ${f(cx + a * 0.6)} ${f(y - h * 0.5)} ${f(cx + a * 0.9)} ${f(y - h * 0.3)} V${f(y)} Z`
  let ribs = ''
  for (let k = -4; k <= 4; k++) {
    const x = cx + (k * a * 0.88) / 4.5
    const t = Math.abs(k) / 4.5
    ribs += `M${f(x)} ${f(y)} V${f(y - h * (0.82 - t * t * 0.5))}`
  }
  ribs += `M${f(cx - a * 0.9)} ${f(y - h * 0.15)} H${f(cx + a * 0.9)}`
  const bridge = rect(cx + a * 0.55, y - h * 0.22, a * 0.5, h * 0.08) + rect(cx + a * 1.02, y - h * 0.22, h * 0.03, h * 0.22)
  return { roof: roofD, glass, ribs, bridge }
}

/** Gepäckwagen mit zwei Koffern, Griff links, Räder bei y */
function luggageCart(x: number, y: number, s: number): { frame: string; bags: string } {
  const frame = `M${f(x)} ${f(y - s * 0.9)} L${f(x + s * 0.15)} ${f(y - s * 0.15)} H${f(x + s * 0.9)} M${f(x + s * 0.25)} ${f(y - s * 0.05)} m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M${f(x + s * 0.8)} ${f(y - s * 0.05)} m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0`
  const bags = rect(x + s * 0.2, y - s * 0.55, s * 0.55, s * 0.38) + rect(x + s * 0.3, y - s * 0.85, s * 0.38, s * 0.3)
  return { frame, bags }
}

/** Speicher der Hamburger Speicherstadt: Backstein mit Treppengiebel und schmalen Fenstern, Boden bei y */
function warehouse(x: number, y: number, w: number, h: number, r: () => number): { brick: string; win: string; gable: string } {
  const brick = rect(x, y - h, w, h)
  let gable = `M${f(x + w * 0.2)} ${f(y - h)}`
  const steps = 4
  for (let k = 0; k < steps; k++) {
    const sx = x + w * 0.2 + (k * w * 0.3) / steps
    const sy = y - h - (k + 1) * h * 0.07
    gable += ` V${f(sy)} H${f(sx + (w * 0.3) / steps)}`
  }
  for (let k = steps - 1; k >= 0; k--) {
    const sx = x + w * 0.8 - (k * w * 0.3) / steps
    const sy = y - h - k * h * 0.07
    gable += ` H${f(sx)} V${f(sy)}`
  }
  gable += ` V${f(y - h)} Z`
  let win = ''
  for (let fy = y - h + h * 0.12; fy < y - h * 0.15; fy += h * 0.18)
    for (let fx = x + w * 0.12; fx < x + w - w * 0.12; fx += w * 0.16) if (r() < 0.9) win += rect(fx, fy, w * 0.06, h * 0.1)
  return { brick, win, gable }
}

/** Elbphilharmonie: Backsteinsockel, darauf ein Glaskörper mit Wellendach */
function concertHall(x: number, y: number, w: number, h: number): { base: string; glass: string; roof: string; lines: string } {
  const bh = h * 0.42
  const base = rect(x, y - bh, w, bh)
  const top = y - bh
  const roofD =
    `M${f(x)} ${f(top - h * 0.36)} Q${f(x + w * 0.12)} ${f(top - h * 0.62)} ${f(x + w * 0.25)} ${f(top - h * 0.46)} Q${f(x + w * 0.4)} ${f(top - h * 0.3)} ${f(x + w * 0.55)} ${f(top - h * 0.58)}` +
    ` Q${f(x + w * 0.7)} ${f(top - h * 0.78)} ${f(x + w * 0.82)} ${f(top - h * 0.5)} Q${f(x + w * 0.92)} ${f(top - h * 0.34)} ${f(x + w)} ${f(top - h * 0.42)}`
  const glass = `${roofD} V${f(top)} H${f(x)} Z`
  let lines = ''
  for (let k = 1; k < 4; k++) lines += `M${f(x)} ${f(top - (k * h * 0.09))} H${f(x + w)}`
  for (let fy = y - bh + h * 0.06; fy < y - h * 0.05; fy += h * 0.08) lines += `M${f(x + w * 0.04)} ${f(fy)} H${f(x + w * 0.96)}`
  return { base, glass, roof: roofD, lines }
}

/** Containerkran am Hafen: Portal mit langem Ausleger über das Wasser, Fuß bei y */
function containerCrane(x: number, y: number, h: number, dir = 1): { frame: string; box: string } {
  const d = dir
  const legW = h * 0.28
  let frame = `M${f(x)} ${f(y)} V${f(y - h * 0.62)} M${f(x + d * legW)} ${f(y)} V${f(y - h * 0.62)} M${f(x)} ${f(y - h * 0.3)} H${f(x + d * legW)}`
  frame += ` M${f(x - d * h * 0.18)} ${f(y - h * 0.62)} H${f(x + d * h * 0.95)} M${f(x + d * legW * 0.5)} ${f(y - h * 0.62)} L${f(x + d * legW * 0.5)} ${f(y - h)}`
  frame += ` L${f(x + d * h * 0.8)} ${f(y - h * 0.62)} M${f(x + d * legW * 0.5)} ${f(y - h)} L${f(x - d * h * 0.15)} ${f(y - h * 0.62)}`
  frame += ` M${f(x + d * h * 0.7)} ${f(y - h * 0.62)} V${f(y - h * 0.4)}`
  const box = rect(x + d * legW * 0.5 - h * 0.06, y - h * 0.72, h * 0.12, h * 0.08) + rect(x + d * h * 0.7 - h * 0.08, y - h * 0.4, h * 0.16, h * 0.06)
  return { frame, box }
}

/** Containerschiff: Rumpf, gestapelte Container in zwei Farben, Brücke hinten; Wasserlinie bei y */
function containerShip(x: number, y: number, w: number, r: () => number): { hull: string; boxA: string; boxB: string; bridge: string } {
  const h = w * 0.09
  const hull = `M${f(x)} ${f(y - h)} H${f(x + w)} L${f(x + w * 0.94)} ${f(y)} H${f(x + w * 0.05)} Z`
  let boxA = ''
  let boxB = ''
  const bw = w * 0.07
  for (let bx = x + w * 0.08; bx < x + w * 0.78; bx += bw * 1.04) {
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const d = rect(bx, y - h - (k + 1) * h * 0.62, bw, h * 0.58)
      if (r() < 0.4) boxA += d
      else boxB += d
    }
  }
  const bridge = rect(x + w * 0.82, y - h - h * 2.2, w * 0.08, h * 2.2) + rect(x + w * 0.8, y - h - h * 2.4, w * 0.12, h * 0.3)
  return { hull, boxA, boxB, bridge }
}

/** Fähre im Hafen: flacher Rumpf, Aufbau mit Fensterband, Wasserlinie bei y */
function ferry(x: number, y: number, s: number): { hull: string; cabin: string; win: string } {
  const hull = `M${f(x)} ${f(y - s * 0.16)} H${f(x + s)} L${f(x + s * 0.92)} ${f(y)} H${f(x + s * 0.06)} Z`
  const cabin = rect(x + s * 0.18, y - s * 0.34, s * 0.6, s * 0.18) + rect(x + s * 0.3, y - s * 0.44, s * 0.2, s * 0.1)
  let win = ''
  for (let k = 0; k < 6; k++) win += rect(x + s * 0.21 + k * s * 0.095, y - s * 0.3, s * 0.06, s * 0.07)
  return { hull, cabin, win }
}

/** Schirm über einem Kopf (Griff bei hand): Kuppel und Stock */
function umbrella(hx: number, hy: number, s: number): { canopy: string; stick: string } {
  const top = hy - s * 0.5
  const canopy = `M${f(hx - s * 0.36)} ${f(top + s * 0.1)} Q${f(hx)} ${f(top - s * 0.3)} ${f(hx + s * 0.36)} ${f(top + s * 0.1)} Q${f(hx + s * 0.18)} ${f(top + s * 0.02)} ${f(hx)} ${f(top + s * 0.1)} Q${f(hx - s * 0.18)} ${f(top + s * 0.02)} ${f(hx - s * 0.36)} ${f(top + s * 0.1)} Z`
  const stick = `M${f(hx)} ${f(hy)} V${f(top - s * 0.08)}`
  return { canopy, stick }
}

/** Schräge Regenstriche über einem Bereich */
function rainStrokes(r: () => number, x0: number, x1: number, y0: number, y1: number, density: number): string {
  let d = ''
  const n = Math.round(((x1 - x0) * (y1 - y0) * density) / 4000)
  for (let k = 0; k < n; k++) {
    const x = x0 + r() * (x1 - x0)
    const y = y0 + r() * (y1 - y0)
    d += `M${f(x)} ${f(y)} l-2.5 9`
  }
  return d
}

/** Magnolienbaum (玉兰) im März: dunkle Äste ohne Blätter, darauf große tulpenförmige Blüten */
function magnolia(x: number, y: number, h: number, r: () => number): { wood: string; flowers: string; flowers2: string } {
  let wood = `M${f(x)} ${f(y)} Q${f(x + (r() - 0.5) * h * 0.1)} ${f(y - h * 0.3)} ${f(x)} ${f(y - h * 0.45)}`
  let flowers = ''
  let flowers2 = ''
  const tops: [number, number][] = []
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + (k - 2.5) * 0.36 + (r() - 0.5) * 0.2
    const len = h * (0.38 + r() * 0.2)
    const sx = x
    const sy = y - h * (0.35 + r() * 0.12)
    const ex = sx + Math.cos(a) * len
    const ey = sy + Math.sin(a) * len
    wood += `M${f(sx)} ${f(sy)} Q${f(sx + Math.cos(a) * len * 0.3)} ${f(sy + Math.sin(a) * len * 0.7)} ${f(ex)} ${f(ey)}`
    tops.push([ex, ey], [(sx + ex) / 2 + Math.cos(a) * 4, (sy + ey) / 2 - 3])
  }
  for (const [tx, ty] of tops) {
    const s = h * (0.05 + r() * 0.02)
    const tulip = `M${f(tx - s * 0.5)} ${f(ty - s * 1.1)} Q${f(tx - s * 0.6)} ${f(ty)} ${f(tx)} ${f(ty)} Q${f(tx + s * 0.6)} ${f(ty)} ${f(tx + s * 0.5)} ${f(ty - s * 1.1)} Q${f(tx + s * 0.2)} ${f(ty - s * 0.7)} ${f(tx)} ${f(ty - s * 1.3)} Q${f(tx - s * 0.2)} ${f(ty - s * 0.7)} ${f(tx - s * 0.5)} ${f(ty - s * 1.1)} Z`
    if (r() < 0.3) flowers2 += tulip
    else flowers += tulip
  }
  return { wood, flowers, flowers2 }
}

/** Bürohaus mit Rasterfassade und Schild auf dem Dach; in einigen Fenstern Menschen am Schreibtisch */
function officeBlock(
  x: number,
  y: number,
  w: number,
  h: number,
  r: () => number,
): { body: string; win: string; lit: string; people: string; sign: string; cap: string } {
  const body = rect(x, y - h, w, h)
  const cap = rect(x - w * 0.02, y - h - h * 0.03, w * 1.04, h * 0.03)
  const sign = rect(x + w * 0.2, y - h - h * 0.11, w * 0.6, h * 0.07)
  let win = ''
  let lit = ''
  let people = ''
  const fw = Math.max(5, w * 0.12)
  const fh = Math.max(4, h * 0.06)
  for (let fy = y - h + h * 0.06; fy < y - fh * 1.6; fy += fh * 1.7)
    for (let fx = x + w * 0.06; fx < x + w - fw; fx += fw * 1.3) {
      const k = r()
      if (k < 0.08) {
        lit += rect(fx, fy, fw, fh)
        people += circle(fx + fw * 0.4, fy + fh * 0.4, fh * 0.2) + rect(fx + fw * 0.2, fy + fh * 0.62, fw * 0.4, fh * 0.38)
      } else win += rect(fx, fy, fw, fh)
    }
  return { body, win, lit, people, sign, cap }
}

/** Anschlagbrett mit Zetteln (Stellenanzeigen), Pfosten bei x, Boden y */
function noticeBoard(x: number, y: number, s: number, r: () => number): { frame: string; notes: string } {
  const frame = `M${f(x)} ${f(y)} V${f(y - s)} M${f(x + s * 1.2)} ${f(y)} V${f(y - s)}` + rect(x - s * 0.05, y - s * 1.05, s * 1.3, s * 0.06)
  let notes = ''
  for (let k = 0; k < 5; k++) notes += rect(x + s * 0.08 + k * s * 0.22, y - s * 0.9 + (r() - 0.5) * s * 0.1, s * 0.16, s * (0.2 + r() * 0.12))
  return { frame, notes: notes + rect(x + s * 0.2, y - s * 0.5, s * 0.2, s * 0.16) + rect(x + s * 0.7, y - s * 0.52, s * 0.22, s * 0.2) }
}

/** Lieferroller mit Kasten hinten (外卖), Räder bei y */
function deliveryScooter(x: number, y: number, s: number, dir = 1): { body: string; box: string; rider: string; head: string } {
  const d = dir
  const body =
    `M${f(x - d * s * 0.35)} ${f(y - s * 0.12)} m-${f(s * 0.12)} 0 a${f(s * 0.12)} ${f(s * 0.12)} 0 1 0 ${f(s * 0.24)} 0 a${f(s * 0.12)} ${f(s * 0.12)} 0 1 0 -${f(s * 0.24)} 0` +
    `M${f(x + d * s * 0.38)} ${f(y - s * 0.12)} m-${f(s * 0.12)} 0 a${f(s * 0.12)} ${f(s * 0.12)} 0 1 0 ${f(s * 0.24)} 0 a${f(s * 0.12)} ${f(s * 0.12)} 0 1 0 -${f(s * 0.24)} 0` +
    `M${f(x - d * s * 0.35)} ${f(y - s * 0.12)} L${f(x - d * s * 0.1)} ${f(y - s * 0.3)} H${f(x + d * s * 0.2)} L${f(x + d * s * 0.38)} ${f(y - s * 0.12)} M${f(x + d * s * 0.28)} ${f(y - s * 0.22)} L${f(x + d * s * 0.22)} ${f(y - s * 0.62)} l${f(-d * s * 0.08)} 0`
  const box = rect(x - d * s * 0.42 - (d < 0 ? s * 0.3 : 0), y - s * 0.62, s * 0.3, s * 0.3)
  const rider = `M${f(x - d * s * 0.02)} ${f(y - s * 0.32)} L${f(x + d * s * 0.04)} ${f(y - s * 0.72)} L${f(x + d * s * 0.2)} ${f(y - s * 0.6)} M${f(x - d * s * 0.02)} ${f(y - s * 0.32)} L${f(x + d * s * 0.14)} ${f(y - s * 0.3)} L${f(x + d * s * 0.14)} ${f(y - s * 0.16)}`
  const head = circle(x + d * s * 0.06, y - s * 0.82, s * 0.1)
  return { body, box, rider, head }
}

/** Fabrikhalle am Stadtrand: lang und flach mit Fensterband und Oberlichtern auf dem Dach */
function factoryHall(
  x: number,
  y: number,
  w: number,
  h: number,
  kind = 0,
  r: () => number = () => 0.5,
): { body: string; band: string; lights: string; doors: string } {
  // Dachform nach `kind`: 0 flaches Satteldach, 1 Tonnendach, 2 Sheddach, 3 Flachdach mit Oberlichtaufsatz, 4 mehrere
  // kleine Giebel nebeneinander; die Fenster mal als durchgehendes Band, mal einzeln, mal hoch oben unter dem Dach
  const top = y - h
  let body = rect(x, top, w, h)
  let lights = ''
  const k5 = kind % 5
  if (k5 === 0) body += `M${f(x - 2)} ${f(top)} L${f(x + w / 2)} ${f(top - h * 0.3)} L${f(x + w + 2)} ${f(top)} Z`
  else if (k5 === 1) body += `M${f(x - 2)} ${f(top)} Q${f(x + w / 2)} ${f(top - h * 0.55)} ${f(x + w + 2)} ${f(top)} Z`
  else if (k5 === 2) {
    const n = Math.max(3, Math.round(w / (h * 0.45)))
    const sw = w / n
    for (let k = 0; k < n; k++) {
      body += `M${f(x + k * sw)} ${f(top)} L${f(x + (k + 0.8) * sw)} ${f(top - h * 0.28)} V${f(top)} Z`
      lights += `M${f(x + (k + 0.8) * sw)} ${f(top - h * 0.26)} L${f(x + (k + 1) * sw)} ${f(top)} H${f(x + (k + 0.8) * sw)} Z`
    }
  } else if (k5 === 3) {
    body += rect(x + w * 0.25, top - h * 0.22, w * 0.5, h * 0.22)
    for (let lx = x + w * 0.28; lx < x + w * 0.7; lx += w * 0.07) lights += rect(lx, top - h * 0.17, w * 0.045, h * 0.12)
  } else {
    const n = 2 + Math.floor(r() * 2)
    const sw = w / n
    for (let k = 0; k < n; k++) body += `M${f(x + k * sw)} ${f(top)} L${f(x + (k + 0.5) * sw)} ${f(top - h * 0.35)} L${f(x + (k + 1) * sw)} ${f(top)} Z`
  }
  let band = ''
  const look = Math.floor(r() * 3)
  const n = Math.max(3, Math.round(w / (h * (0.18 + r() * 0.12))))
  for (let k = 0; k < n; k++) {
    const bx = x + w * 0.04 + (k * w * 0.92) / n + 1
    const bw = (w * 0.92) / n - 2
    if (look === 0) band += rect(bx, top + h * 0.16, bw, h * 0.18)
    else if (look === 1) band += rect(bx + bw * 0.25, top + h * 0.12, bw * 0.5, h * 0.3)
    else band += rect(bx + bw * 0.1, top + h * 0.06, bw * 0.8, h * 0.1)
  }
  let doors = ''
  const nd = 1 + Math.floor(r() * (w > h * 4 ? 3 : 2))
  for (let k = 0; k < nd; k++) {
    const dw = w * (0.1 + r() * 0.06)
    const dx = x + w * (0.08 + ((k + 0.5) / nd) * 0.84) - dw / 2
    const dh = h * (0.4 + r() * 0.15)
    band += rect(dx, y - dh, dw, dh)
    for (let ly = y - dh + h * 0.05; ly < y - 1; ly += h * 0.08) doors += `M${f(dx + 1)} ${f(ly)} H${f(dx + dw - 1)}`
  }
  if (k5 === 0) for (let lx = x + w * 0.1; lx < x + w * 0.9; lx += w * 0.16) lights += rect(lx, top - h * 0.3 * (1 - Math.abs(lx + w * 0.03 - x - w / 2) / (w / 2)) - 1, w * 0.06, h * 0.06)
  return { body, band, lights, doors }
}

/** Werkstor mit Pfeilern und einem roten Spruchband (横幅) über der Einfahrt */
function factoryGate(cx: number, y: number, w: number, h: number): { posts: string; banner: string } {
  const posts = rect(cx - w / 2, y - h, w * 0.1, h) + rect(cx + w / 2 - w * 0.1, y - h, w * 0.1, h)
  const banner = `M${f(cx - w * 0.4)} ${f(y - h * 0.92)} H${f(cx + w * 0.4)} L${f(cx + w * 0.38)} ${f(y - h * 0.72)} H${f(cx - w * 0.38)} Z`
  return { posts, banner }
}

/** Lastwagen mit Container von der Seite, Räder bei y */
function containerTruck(x: number, y: number, s: number): { box: string; cab: string; win: string; wheels: string } {
  const box = rect(x, y - s * 0.52, s * 1.1, s * 0.4)
  const cab = `M${f(x + s * 1.14)} ${f(y - s * 0.12)} V${f(y - s * 0.44)} H${f(x + s * 1.36)} L${f(x + s * 1.44)} ${f(y - s * 0.28)} V${f(y - s * 0.12)} Z`
  const win = `M${f(x + s * 1.3)} ${f(y - s * 0.42)} H${f(x + s * 1.36)} L${f(x + s * 1.41)} ${f(y - s * 0.3)} H${f(x + s * 1.3)} Z`
  let wheels = ''
  for (const wx of [0.2, 0.36, 0.9, 1.3]) wheels += circle(x + s * wx, y - s * 0.07, s * 0.07)
  return { box, cab, win, wheels }
}

/** Gabelstapler mit einer Palette Kisten, Räder bei y */
function forklift(x: number, y: number, s: number, dir = 1): { body: string; mast: string; load: string; wheels: string } {
  const d = dir
  const body = rect(x - s * 0.3, y - s * 0.4, s * 0.6, s * 0.3) + `M${f(x - d * s * 0.2)} ${f(y - s * 0.4)} V${f(y - s * 0.75)} H${f(x + d * s * 0.15)} V${f(y - s * 0.4)}`
  const mx = x + d * s * 0.36
  const mast = `M${f(mx)} ${f(y - s * 0.05)} V${f(y - s * 0.85)} M${f(mx)} ${f(y - s * 0.3)} H${f(mx + d * s * 0.4)}`
  const load = rect(Math.min(mx, mx + d * s * 0.4), y - s * 0.62, s * 0.4, s * 0.3)
  const wheels = circle(x - d * s * 0.18, y - s * 0.08, s * 0.08) + circle(x + d * s * 0.2, y - s * 0.08, s * 0.08)
  return { body, mast, load, wheels }
}

/**
 * Restaurant (酒楼) für das Festessen: zwei Stockwerke mit geschwungenen Dächern, oben eine Reihe heller Fenster mit
 * Gästen am runden Tisch, unter den Traufen rote Laternen
 */
function restaurant(cx: number, y: number, w: number, h: number): { body: string; roofs: string; lit: string; guests: string; eaves: number[] } {
  const h1 = h * 0.4
  const h2 = h * 0.32
  const body = rect(cx - w / 2, y - h1, w, h1) + rect(cx - w * 0.4, y - h1 - h * 0.08 - h2, w * 0.8, h2)
  const e1 = y - h1
  const e2 = y - h1 - h * 0.08 - h2
  const roofs = roof(cx, e1 + h * 0.01, w * 1.12, h * 0.12) + roof(cx, e2 + h * 0.01, w * 0.96, h * 0.2)
  let lit = ''
  let guests = ''
  for (let k = 0; k < 4; k++) {
    const wx = cx - w * 0.34 + k * w * 0.18
    lit += rect(wx, e2 + h2 * 0.25, w * 0.13, h2 * 0.55)
    guests += circle(wx + w * 0.035, e2 + h2 * 0.45, h * 0.025) + circle(wx + w * 0.095, e2 + h2 * 0.45, h * 0.025) + rect(wx + w * 0.02, e2 + h2 * 0.6, w * 0.09, h * 0.02)
  }
  lit += rect(cx - w * 0.08, y - h1 * 0.75, w * 0.16, h1 * 0.75)
  for (const k of [-1, 1]) lit += rect(cx + k * w * 0.3 - w * 0.07, y - h1 * 0.7, w * 0.14, h1 * 0.4)
  return { body, roofs, lit, guests, eaves: [e1, e2] }
}

/* ------------------------------------------------------------------ Rollen ------------------------------------------------------------------ */

/** Bäume am Rand einer Rolle: links und rechts je einer, verschieden hoch */
/** Fensterreihen in einem Kasten (Sockel, Lager, Halle): kleine Fenster im Raster, Größe nach der Bildhöhe H */
export function windowRows(x: number, top: number, w: number, h: number, H: number): string {
  let win = ''
  const fh = H * 0.03
  const cw = H * 0.036
  const cols = Math.max(1, Math.floor((w - H * 0.012) / cw))
  const pad = (w - cols * cw) / 2
  for (let fy = top + fh * 0.5; fy < top + h - fh * 0.7; fy += fh) for (let k = 0; k < cols; k++) win += rect(x + pad + k * cw + cw * 0.25, fy, cw * 0.5, fh * 0.5)
  return win
}

/** Sammeltopf für eine Häuserreihe: alles in wenigen Pfaden, gezeichnet mit `drawTown` */
export type Town = { body: string; win: string; lit: string; trim: string; roof: string; red: string; leaf: string }
export const newTown = (): Town => ({ body: '', win: '', lit: '', trim: '', roof: '', red: '', leaf: '' })

export function drawTown(c: Ctx, t: Town, cls: InkClass = 'arch-far') {
  add(c.out, cls, t.body)
  add(c.out, 'wall', t.win)
  add(c.out, 'glow', t.lit)
  add(c.out, 'roof', t.trim + t.roof)
  add(c.out, 'accent', t.red)
  add(c.out, 'leaf', t.leaf)
}

/** Fensterbilder: kleines Raster, hohe schmale Fenster, Paare, Bänder, Rundbögen, Balkonplatten, Treppenhaus, Ladeluken */
export type FacadeStyle = 'raster' | 'hoch' | 'paar' | 'band' | 'bogen' | 'balkon' | 'treppe' | 'luke'

/**
 * Fenster einer Fassade, damit Nachbarhäuser sich nicht gleichen: Stockwerkhöhe und Achsabstand schwanken je Haus, das
 * Fensterbild wechselt mit `style`, und manchmal ist ein ganzes Stockwerk erleuchtet statt einzelner Fenster
 */
export function facade(t: Town, x: number, top: number, w: number, h: number, H: number, r: () => number, style: FacadeStyle, light = 0.08) {
  const fh = H * (0.028 + r() * 0.012)
  const cw = H * (style === 'paar' ? 0.06 + r() * 0.02 : 0.03 + r() * 0.02)
  const cols = Math.max(1, Math.floor((w - H * 0.01) / cw))
  const pad = (w - cols * cw) / 2
  const floors = Math.max(1, Math.floor((h - fh * 0.4) / fh))
  const litFloor = r() < 0.35 ? Math.floor(r() * floors) : -1
  const put = (d: string, i: number) => {
    if (i === litFloor || r() < light) t.lit += d
    else t.win += d
  }
  for (let i = 0; i < floors; i++) {
    const fy = top + fh * 0.45 + i * fh
    if (fy > top + h - fh * 0.6) break
    if (style === 'band') {
      put(rect(x + w * 0.06, fy, w * 0.88, fh * 0.46), i)
      for (let k = 1; k < cols; k++) t.trim += rect(x + pad + k * cw - 0.5, fy, 1, fh * 0.46)
      continue
    }
    if (style === 'balkon') t.trim += rect(x + w * 0.02, fy + fh * 0.56, w * 0.96, fh * 0.14)
    if (style === 'treppe') {
      if (i < floors - 1) t.win += rect(x + w * 0.46, fy, H * 0.012, fh)
    }
    for (let k = 0; k < cols; k++) {
      const cx = x + pad + k * cw
      if (style === 'raster' || style === 'balkon') put(rect(cx + cw * 0.22, fy, cw * 0.56, fh * (style === 'balkon' ? 0.46 : 0.5)), i)
      else if (style === 'hoch') put(rect(cx + cw * 0.34, fy - fh * 0.05, cw * 0.32, fh * 0.66), i)
      else if (style === 'paar') put(rect(cx + cw * 0.14, fy, cw * 0.3, fh * 0.52) + rect(cx + cw * 0.56, fy, cw * 0.3, fh * 0.52), i)
      else if (style === 'bogen') {
        const ww = cw * 0.4
        const wx = cx + cw * 0.3
        put(`M${f(wx)} ${f(fy + fh * 0.64)} V${f(fy + ww / 2)} A${f(ww / 2)} ${f(ww / 2)} 0 0 1 ${f(wx + ww)} ${f(fy + ww / 2)} V${f(fy + fh * 0.64)} Z`, i)
      } else if (style === 'treppe') {
        if (Math.abs(cx + cw / 2 - x - w * 0.47) > cw * 0.7 && r() < 0.7) put(rect(cx + cw * 0.3, fy + fh * 0.05, cw * 0.4, fh * 0.4), i)
      } else if (style === 'luke') {
        // Speicher: in der Mitte die Ladeluken übereinander, außen schmale Bogenfenster
        const mid = Math.abs(cx + cw / 2 - x - w / 2) < cw * 0.6
        if (mid) t.trim += rect(cx + cw * 0.2, fy - fh * 0.08, cw * 0.6, fh * 0.74)
        else put(rect(cx + cw * 0.34, fy, cw * 0.32, fh * 0.58), i)
      }
    }
  }
  if (style === 'luke') {
    // Windenbalken über der obersten Luke
    t.trim += rect(x + w / 2 - H * 0.002, top - H * 0.012, H * 0.004, H * 0.016) + rect(x + w / 2 - H * 0.002, top - H * 0.012, H * 0.016, H * 0.004)
  }
}

/** Dachabschlüsse: flach mit Brüstung, Aufzugshaus und Tank, flaches Ziegeldach, großes geschwungenes Dach, Staffelgeschoss, Schild, Pultdach, Stufengiebel, Spitzgiebel, Türmchen */
export type TopKind = 'flach' | 'haus' | 'ziegel' | 'schwung' | 'staffel' | 'schild' | 'pult' | 'stufen' | 'giebel' | 'turm'

export function roofTop(t: Town, x: number, top: number, w: number, H: number, r: () => number, kind: TopKind) {
  const e = H * 0.006
  if (kind === 'flach') t.roof += rect(x - e * 0.5, top - e, w + e, e)
  else if (kind === 'haus') {
    t.body += rect(x + w * (0.15 + r() * 0.4), top - H * 0.024, w * 0.22, H * 0.024)
    const tx = x + w * (0.66 + r() * 0.15)
    t.body += rect(tx, top - H * 0.04, H * 0.022, H * 0.016) + rect(tx + 1, top - H * 0.025, 1.2, H * 0.025) + rect(tx + H * 0.02 - 2, top - H * 0.025, 1.2, H * 0.025)
  } else if (kind === 'ziegel') t.roof += `M${f(x - e)} ${f(top)} L${f(x + w * 0.08)} ${f(top - H * (0.026 + r() * 0.012))} H${f(x + w * 0.92)} L${f(x + w + e)} ${f(top)} Z`
  else if (kind === 'schwung') t.roof += roof(x + w / 2, top + H * 0.004, w * 1.1, H * (0.04 + r() * 0.02))
  else if (kind === 'staffel') {
    const sw = w * (0.5 + r() * 0.25)
    const sx = x + (r() < 0.5 ? w * 0.06 : w - sw - w * 0.06)
    t.body += rect(sx, top - H * 0.03, sw, H * 0.03)
    t.roof += rect(sx - e * 0.5, top - H * 0.03 - e, sw + e, e)
  } else if (kind === 'schild') {
    const sw = w * (0.45 + r() * 0.3)
    const sx = x + (w - sw) / 2
    t.trim += rect(sx + sw * 0.2 - 0.6, top - H * 0.014, 1.2, H * 0.014) + rect(sx + sw * 0.8 - 0.6, top - H * 0.014, 1.2, H * 0.014)
    t.red += rect(sx, top - H * 0.036, sw, H * 0.022)
  } else if (kind === 'pult') t.body += `M${f(x)} ${f(top)} V${f(top - H * 0.035)} L${f(x + w)} ${f(top - H * 0.008)} V${f(top)} Z`
  else if (kind === 'stufen') {
    const steps = 3 + Math.floor(r() * 2)
    const sh = H * (0.014 + r() * 0.006)
    let d = `M${f(x + w * 0.12)} ${f(top)}`
    for (let k = 0; k < steps; k++) {
      const sx = x + w * 0.12 + (k * w * 0.32) / steps
      d += ` V${f(top - (k + 1) * sh)} H${f(sx + (w * 0.32) / steps)}`
    }
    for (let k = steps - 1; k >= 0; k--) d += ` H${f(x + w * 0.88 - (k * w * 0.32) / steps)} V${f(top - k * sh)}`
    t.body += d + ' Z'
  } else if (kind === 'giebel') {
    const gh = H * (0.04 + r() * 0.03)
    t.body += `M${f(x)} ${f(top)} L${f(x + w / 2)} ${f(top - gh)} L${f(x + w)} ${f(top)} Z`
    t.win += circle(x + w / 2, top - gh * 0.42, H * 0.006)
  } else {
    // grünes Kupfertürmchen auf einem Sockel
    const tw = w * 0.2
    const tx = x + w * (0.3 + r() * 0.3)
    t.body += rect(tx, top - H * 0.035, tw, H * 0.035)
    t.leaf += `M${f(tx - tw * 0.15)} ${f(top - H * 0.035)} L${f(tx + tw / 2)} ${f(top - H * 0.075)} L${f(tx + tw * 1.15)} ${f(top - H * 0.035)} Z`
  }
}

/** Ein Haus der Reihe: Körper, Fenster nach `style`, Dach nach `top`, unten auf Wunsch ein Ladengeschoss mit Markisen */
export function house(t: Town, x: number, y: number, w: number, h: number, H: number, r: () => number, style: FacadeStyle, top: TopKind, shop = false, light = 0.08) {
  t.body += rect(x, y - h, w, h)
  const sh = shop ? H * 0.04 : 0
  facade(t, x, y - h, w, h - sh, H, r, style, light)
  if (shop) {
    t.lit += rect(x + w * 0.06, y - sh * 0.8, w * 0.88, sh * 0.6)
    const n = Math.max(1, Math.round(w / (H * 0.06)))
    for (let k = 0; k < n; k++) if (r() < 0.6) t.red += rect(x + w * 0.06 + (k * w * 0.88) / n, y - sh, (w * 0.88) / n - 1, sh * 0.22)
  }
  roofTop(t, x, y - h, w, H, r, top)
}

/** zufällig aus einer Liste wählen */
export const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length]

export function edgeTrees(c: Ctx, kind: (x: number, h: number, d: number) => void) {
  kind(10, c.H * 0.55, 1)
  kind(c.W - 22, c.H * 0.5, -1)
}

/**
 * HSK 4, Pläne fürs neue Jahr: Neujahrsmorgen über der Kaiserstadt im Schnee, die Sonne geht auf. Vom Kohlehügel
 * (景山) mit seinen Pavillons sieht man über die gelben Dächer; Winterblüte und Elstern; unten Spaziergänger mit Plänen
 */
function kaiserstadt(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.45)} H-20 Z`)
  add(out, 'sun', circle(W * 0.08 + r() * 60, H * 0.24, H * 0.055))
  for (let x = 260 + r() * 200; x < W - 120; x += 480 + r() * 300) add(out, 'cloud', cloudStroke(x, H * (0.08 + r() * 0.06), 50 + r() * 50))
  add(out, 'flake', flakes(r, 0, W, H * 0.02, H * 0.4, 0.5))
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.24, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // der Kohlehügel: ein Bergrücken mit fünf Pavillons, der mittlere am höchsten
  const jx = between(c, W * 0.22)
  const jw = H * 1.6
  add(out, 'far', `M${f(jx - jw / 2)} ${f(y0)} C${f(jx - jw * 0.3)} ${f(y0 - H * 0.1)} ${f(jx - jw * 0.12)} ${f(y0 - H * 0.2)} ${f(jx)} ${f(y0 - H * 0.2)} C${f(jx + jw * 0.12)} ${f(y0 - H * 0.2)} ${f(jx + jw * 0.3)} ${f(y0 - H * 0.1)} ${f(jx + jw / 2)} ${f(y0)} Z`)
  let pv = ''
  for (const [dx, s] of [
    [-0.3, 0.1],
    [0, 0.17],
    [0.3, 0.1],
  ]) {
    const px = jx + dx * jw
    const t = Math.abs(dx) / 0.5
    const py = y0 - H * 0.2 * (1 - t * t * 0.9) + H * 0.01
    pv += pavilion(px, py, H * s)
  }
  add(out, 'arch', pv)
  let pines = ''
  let pads = ''
  for (let k = 0; k < 14; k++) {
    const px = jx - jw * 0.44 + k * jw * 0.068 + (r() - 0.5) * 8
    const t = Math.abs(px - jx) / (jw / 2)
    if (Math.abs(px - jx) < jw * 0.08) continue
    const p = pine(px, y0 - H * 0.2 * (1 - t * t) * 0.8 + H * 0.03, H * (0.08 + r() * 0.04), r, px < jx ? -1 : 1)
    pines += p.trunk
    pads += p.pads
  }
  // der Hügel ist dicht mit immergrünen Kiefern und Zypressen bewachsen: Kronenballen am Hang unter den Pavillons
  let woods = ''
  for (let k = 0; k < 46; k++) {
    const u = (r() - 0.5) * 0.9
    const wx = jx + u * jw
    const t = Math.abs(u) / 0.5
    const top = y0 - H * 0.2 * (1 - t * t) * 0.85
    const wy = top + H * (0.03 + r() * 0.1)
    if (wy > y0 - H * 0.01) continue
    woods += circle(wx, wy, H * (0.018 + r() * 0.014))
  }
  add(out, 'arch-far', woods)
  add(out, 'ink', pines)
  add(out, 'arch-far', pads)
  // die Kaiserstadt: Hallen auf Terrassen, rote Mauer mit Dach, dazwischen kahle Bäume
  // dahinter ein Meer gelber Dächer der Nebenhöfe, blass
  let farRoofs = ''
  let farWalls = ''
  for (let x = jx + jw * 0.5; x < W + 20; x += H * (0.1 + r() * 0.12)) {
    const w = H * (0.12 + r() * 0.12)
    const fy = y0 - H * (0.06 + r() * 0.05)
    farWalls += rect(x - w * 0.38, fy, w * 0.76, y0 - fy)
    farRoofs += roof(x, fy + H * 0.004, w, H * 0.04)
  }
  add(out, 'far', farWalls)
  add(out, 'halo', farRoofs)
  const halls = { terrace: '', body: '', cols: '', roofs: '', snow: '', holes: '' }
  let walls = ''
  let caps = ''
  // feste Folge mit Tor, großer und kleiner Halle, damit nie zwei gleiche Bauten nebeneinander stehen; große Hallen
  // abwechselnd breit und schmal
  const order = [2, 0, 1, 0, 2, 1, 1, 0, 2, 1]
  let n = Math.floor(r() * 3)
  let big = 0
  for (let x = jx + jw * 0.55; x < W + H * 0.2; n++) {
    const kind = order[n % order.length]
    const wide = kind === 0 && big++ % 2 === 0
    const w = H * (kind === 0 ? (wide ? 0.5 : 0.36) + r() * 0.06 : kind === 1 ? 0.2 + r() * 0.1 : 0.3 + r() * 0.06)
    const h = H * (kind === 0 ? (wide ? 0.29 : 0.24) + r() * 0.02 : kind === 1 ? 0.13 + r() * 0.04 : 0.24 + r() * 0.04)
    const hl = palaceHall(x + w * 0.6, y0 - (kind === 1 ? H * 0.015 : 0), w, h, kind)
    for (const k of Object.keys(halls) as (keyof typeof halls)[]) halls[k] += hl[k]
    const gap = H * (0.15 + r() * 0.35)
    const wh = H * (0.04 + r() * 0.03)
    walls += rect(x + w * 1.2, y0 - wh, gap + w * 0.1, wh)
    caps += rect(x + w * 1.18, y0 - wh - H * 0.008, gap + w * 0.14, H * 0.012)
    x += w * 1.25 + gap
  }
  add(out, 'wall', halls.terrace)
  add(out, 'accent', halls.body)
  add(out, 'arch-far', walls)
  add(out, 'arch', halls.holes)
  add(out, 'roof', halls.cols + caps)
  add(out, 'glow', halls.roofs)
  add(out, 'snow', halls.snow)
  // Bäume in kleinen Gruppen mit Lücken: kahle Pappeln mit Elsternnest, ausladende kahle Bäume und alte Kiefern gemischt
  let twigs = ''
  let nests = ''
  let pineT = ''
  let pineP = ''
  let g = 0
  for (let x = 40 + r() * 80; x < W - 40; x += H * (0.7 + r() * 0.9), g++) {
    if (Math.abs(x - jx) < jw * 0.45) continue
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.06 + r() * 0.05)
      const ty = y0 + H * (0.01 + r() * 0.02)
      const kind = (g + k) % 3
      if (kind === 0) {
        const p = barePoplar(tx, ty, H * (0.2 + r() * 0.08), r)
        twigs += p.wood
        if (r() < 0.5) nests += nest(p.nest.x, p.nest.y, H * 0.014).ball
      } else if (kind === 1) twigs += bareTree(tx, ty, H * (0.11 + r() * 0.07), r, r() < 0.5 ? 1 : -1)
      else {
        const p = pine(tx, ty, H * (0.1 + r() * 0.04), r, r() < 0.5 ? 1 : -1)
        pineT += p.trunk
        pineP += p.pads
      }
    }
  }
  add(out, 'ink', twigs + pineT)
  add(out, 'inkfill', nests + pineP)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 5, 3, 4, 6], [4, 0])
    if (k === 0) {
      // Winterblüte am Weg
      const w = wintersweet(x, H * 0.975, H * 0.16, r)
      add(out, 'ink', w.twigs)
      add(out, 'glow', w.flowers)
    } else if (k === 1) {
      // zwei Freundinnen mit Mütze auf dem Weg, eine zeigt nach vorn
      coatPerson(c, x - H * 0.04, H * 0.13, 1)
      coatPerson(c, x + H * 0.05, H * 0.12, -1, 'schau')
    } else if (k === 2) {
      // jemand schreibt auf der Bank Vorsätze ins Heft
      add(out, 'ink', `M${f(x - H * 0.09)} ${f(H * 0.975)} v${f(-H * 0.05)} M${f(x + H * 0.09)} ${f(H * 0.975)} v${f(-H * 0.05)} M${f(x - H * 0.11)} ${f(H * 0.925)} h${f(H * 0.22)}`)
      const hand = person(c, x, H * 0.11, 1, 'sitz', H * 0.925 + H * 0.005)
      add(out, 'wall', rect(hand.x - H * 0.005, hand.y - H * 0.02, H * 0.03, H * 0.022))
    } else if (k === 3) {
      // zwei Elstern auf einem Stück roter Palastmauer mit gelber Kappe und Schnee
      const ww = H * 0.2
      const wy = H * 0.975 - H * 0.045
      add(out, 'accent', rect(x - ww / 2, wy, ww, H * 0.045))
      add(out, 'glow', rect(x - ww / 2 - H * 0.01, wy - H * 0.014, ww + H * 0.02, H * 0.016))
      add(out, 'snow', `M${f(x - ww / 2 - H * 0.01)} ${f(wy - H * 0.014)} Q${f(x)} ${f(wy - H * 0.026)} ${f(x + ww / 2 + H * 0.01)} ${f(wy - H * 0.014)} Z`)
      const m = magpie(x - H * 0.04, wy - H * 0.016, H * 0.08, -1)
      const m2 = magpie(x + H * 0.05, wy - H * 0.016, H * 0.07, 1)
      add(out, 'inkfill', m.body + m2.body)
      add(out, 'snow', m.belly + m2.belly)
    } else if (k === 5) {
      // am Tisch schreibt jemand Neujahrssprüche mit dem Pinsel auf rotes Papier, ein Blatt hängt zum Trocknen
      add(out, 'ink', `M${f(x - H * 0.1)} ${f(H * 0.975)} v${f(-H * 0.05)} M${f(x + H * 0.06)} ${f(H * 0.975)} v${f(-H * 0.05)} M${f(x - H * 0.12)} ${f(H * 0.925)} h${f(H * 0.2)}`)
      add(out, 'accent', rect(x - H * 0.08, H * 0.915, H * 0.1, H * 0.01) + rect(x + H * 0.03, H * 0.93, H * 0.025, H * 0.045))
      const hand = person(c, x + H * 0.12, H * 0.12, -1, 'steh')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.02)} ${f(H * 0.02)}`)
    } else if (k === 6) {
      // jemand fegt Schnee vom Weg, daneben ein kleiner Schneehaufen
      const fg = figure(x, H * 0.975, H * 0.12, -1, 'schieb')
      add(out, 'ink', fg.body + `M${f(fg.hand.x)} ${f(fg.hand.y)} L${f(fg.hand.x - H * 0.06)} ${f(H * 0.975)} M${f(fg.hand.x - H * 0.07)} ${f(H * 0.975)} l${f(H * 0.03)} ${f(-H * 0.02)}`)
      add(out, 'inkfill', fg.head)
      add(out, 'snow', `M${f(x - H * 0.2)} ${f(H * 0.978)} Q${f(x - H * 0.15)} ${f(H * 0.94)} ${f(x - H * 0.09)} ${f(H * 0.978)} Z`)
    } else {
      coatPerson(c, x, H * 0.12, -1)
    }
  })
  edgeTrees(c, (x, h, d) => {
    const w = wintersweet(x + d * 6, H * 0.975, h * 0.5, r)
    add(out, 'ink', bareTree(x, H * 0.975, h, r, d) + w.twigs)
    add(out, 'glow', w.flowers)
  })
}

/**
 * HSK 4, Nach Hamburg: oben das Wolkenmeer, aus dem Gipfel mit Kiefern ragen, darüber ein Flugzeug;
 * links das Terminal von Daxing; unten das Vorfeld mit Reisenden und Gepäckwagen
 */
function wolkenmeer(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'sun', circle(W * 0.62 + r() * 120, H * 0.14, H * 0.045))
  // Flugzeug klein über dem Wolkenmeer
  const px = W * 0.78
  const py = H * 0.12
  add(out, 'arch', plane(px, py, H * 0.1, 6))
  // hinten eine blasse Kette, davor Gipfel mit Kiefern, die aus den Wolken ragen (wie am Huangshan)
  mountains(c, 'far2', 'steil', { base: 0.42, top: 0.22, vary: 0.06, wide: [0.5, 0.9], gap: [-0.2, 0.2], shoulders: 2 })
  const peaks = mountains(c, 'far', 'steil', { base: 0.44, top: 0.1, vary: 0.12, wide: [0.3, 0.6], gap: [0.2, 1.1], shoulders: 2, folds: true })
  let pt = ''
  let pp = ''
  for (const pk of peaks) {
    if (r() < 0.1 || pk.y > H * 0.32) continue
    // Kiefern an der Felskante wie am Huangshan, manchmal zwei, eine davon weit überhängend
    for (let q = 0; q < (r() < 0.4 ? 2 : 1); q++) {
      const side = (q ? -1 : 1) * (r() < 0.5 ? 1 : -1)
      const p = pine(pk.x + side * H * (0.02 + q * 0.03), pk.y + H * (0.04 + q * 0.04), H * (0.065 + r() * 0.03), r, side)
      pt += p.trunk
      pp += p.pads
    }
  }
  add(out, 'ink', pt)
  add(out, 'inkfill', pp)
  // Wolkenmeer: helle Ballen, die großen mit einem feinen Rand oben
  // Wolken in Bänken: hinten flach und klein, vorn große Ballen; jede Bank eine Gruppe verschieden großer Ballen, die
  // nach außen kleiner werden, dazwischen Lücken, in denen die Berge bis tiefer zu sehen sind
  let billows = ''
  let rims = ''
  for (const [y, s, gap] of [
    [0.33, 0.035, 0.5],
    [0.37, 0.055, 0.35],
    [0.41, 0.08, 0.15],
  ]) {
    for (let x = -40 + r() * 120; x < W + 40; ) {
      const n = 3 + Math.floor(r() * 4)
      let bx = x
      for (let k = 0; k < n; k++) {
        const mid = 1 - Math.abs(k - (n - 1) / 2) / n
        const rr = H * s * (0.55 + mid * 0.8 + r() * 0.3)
        const cy = H * y + rr * 0.3 - mid * H * s * 0.3
        const ry = rr * (0.5 + r() * 0.2)
        billows += `M${f(bx - rr)} ${f(cy)} a${f(rr)} ${f(ry)} 0 0 1 ${f(rr * 2)} 0 Z`
        if (s > 0.05) rims += `M${f(bx - rr * 0.92)} ${f(cy - ry * 0.35)} a${f(rr)} ${f(ry)} 0 0 1 ${f(rr * 1.7)} ${f(-ry * 0.25)}`
        bx += rr * (1.1 + r() * 0.5)
      }
      x = bx + H * (gap + r() * gap * 1.6)
    }
  }
  add(out, 'snow', billows + `M-20 ${f(H * 0.42)} H${f(W + 20)} V${f(H * 0.5)} H-20 Z`)
  add(out, 'farline', rims)
  const y0 = H * 0.5
  // links das Terminal, an der Brücke ein Flugzeug
  const tx = between(c, W * 0.06) + H * 0.2
  const t = terminal(tx, y0, H * 0.9, H * 0.16)
  add(out, 'arch-far', t.glass)
  add(out, 'farline', t.ribs)
  add(out, 'roof', t.roof)
  add(out, 'arch', t.bridge)
  add(out, 'arch', plane(tx + H * 0.75, y0 - H * 0.03, H * 0.2, 0))
  mist(c, 0.47, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.006, 260, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.003, 260, H))
  // Leitlinien des Vorfelds
  let marks = ''
  for (let x = 0; x < W; x += H * 0.18) marks += rect(x, H * 0.955, H * 0.08, H * 0.006)
  add(out, 'roof', marks)
  lowSpots(c, 170 + r() * 60, 185, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 4, 3, 5], [6, 1])
    if (k === 0) {
      const g = luggageCart(x - H * 0.1, H * 0.975, H * 0.12)
      add(out, 'ink', g.frame)
      add(out, 'roof', g.bags)
      person(c, x - H * 0.13, H * 0.12, 1, 'schieb')
    } else if (k === 1) {
      // zwei Reisende mit Rollkoffern, eine mit großem Rucksack
      for (const [dx, s] of [
        [-0.05, 0.13],
        [0.05, 0.12],
      ]) {
        const tr = traveller(x + H * dx, H * 0.975, H * s, 1)
        add(out, 'ink', tr.body)
        add(out, 'inkfill', tr.head)
        add(out, 'accent', tr.case)
      }
    } else if (k === 2) {
      // Einweiser mit Leuchtstäben
      const hand = person(c, x, H * 0.12, -1, 'jubel')
      add(out, 'accent', rect(hand.x - 1, hand.y - H * 0.03, 2.2, H * 0.03))
      add(out, 'accent', rect(x + H * 0.03, H * 0.975 - H * 0.115, 2.2, H * 0.03))
    } else if (k === 4) {
      // Familie: das Kind sitzt auf dem Koffer, den die Mutter zieht
      const tr = traveller(x + H * 0.04, H * 0.975, H * 0.13, -1)
      add(out, 'ink', tr.body)
      add(out, 'inkfill', tr.head)
      add(out, 'accent', tr.case)
      add(out, 'roof', rect(x - H * 0.1, H * 0.975 - H * 0.05, H * 0.07, H * 0.045))
      person(c, x - H * 0.065, H * 0.07, 1, 'sitz', H * 0.975 - H * 0.05)
    } else if (k === 5) {
      // Tankwagen am Flugzeug: Wagen mit Schlauch
      add(out, 'arch', rect(x - H * 0.12, H * 0.975 - H * 0.07, H * 0.16, H * 0.055))
      add(out, 'roof', rect(x + H * 0.04, H * 0.975 - H * 0.065, H * 0.05, H * 0.05))
      add(out, 'inkfill', circle(x - H * 0.08, H * 0.966, H * 0.012) + circle(x + H * 0.05, H * 0.966, H * 0.012))
      add(out, 'ink', `M${f(x - H * 0.12)} ${f(H * 0.975 - H * 0.04)} q${f(-H * 0.05)} ${f(H * 0.03)} ${f(-H * 0.09)} ${f(-H * 0.04)}`)
    } else if (k === 6) {
      // jemand steht am Rand und fotografiert die Flugzeuge
      const hand = person(c, x, H * 0.12, 1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.008, hand.y - H * 0.012, H * 0.02, H * 0.014))
    } else {
      // Gepäckschlepper mit Anhängern
      add(out, 'roof', rect(x - H * 0.16, H * 0.975 - H * 0.06, H * 0.07, H * 0.045) + rect(x - H * 0.08, H * 0.975 - H * 0.05, H * 0.08, H * 0.035) + rect(x + H * 0.01, H * 0.975 - H * 0.05, H * 0.08, H * 0.035))
      add(out, 'accent', rect(x - H * 0.065, H * 0.975 - H * 0.075, H * 0.05, H * 0.025))
      add(out, 'inkfill', circle(x - H * 0.14, H * 0.968, H * 0.01) + circle(x - H * 0.04, H * 0.968, H * 0.01) + circle(x + H * 0.05, H * 0.968, H * 0.01))
    }
  })
}

/**
 * HSK 4, Winter in Hamburg: Hafen im Februarregen mit Speichern, Konzerthaus, Kränen und Containerschiff; mitten im Bild
 * das chinesische Teehaus im Park (der „Yu-Garten“), unten an der Elbe Fähren und Möwen, Xinyi mit rotem Schirm
 */
function hamburg(c: Ctx) {
  const { W, H, r, out } = c
  for (let x = 160 + r() * 200; x < W - 120; x += 380 + r() * 260) add(out, 'cloud', cloudStroke(x, H * (0.06 + r() * 0.1), 80 + r() * 60))
  add(out, 'rain', rainStrokes(r, 0, W, H * 0.02, H * 0.5, 1.4))
  const y0 = H * 0.48
  // ganz hinten blass die Dächer der Stadt in verschiedenen Höhen, nur ein einziger Kirchturm (der Michel)
  let far = ''
  for (let x = -20 + r() * 40; x < W + 20; ) {
    const w = H * (0.1 + r() * 0.22)
    const h = H * (0.05 + r() * 0.07)
    far += r() < 0.5 ? rect(x, y0 - h, w, h) : `M${f(x)} ${f(y0)} V${f(y0 - h)} L${f(x + w / 2)} ${f(y0 - h - H * 0.04)} L${f(x + w)} ${f(y0 - h)} V${f(y0)} Z`
    x += w + (r() < 0.3 ? H * (0.1 + r() * 0.3) : 0)
  }
  const mx = between(c, W * 0.36)
  far += rect(mx, y0 - H * 0.22, H * 0.045, H * 0.22) + `M${f(mx - H * 0.005)} ${f(y0 - H * 0.22)} L${f(mx + H * 0.0225)} ${f(y0 - H * 0.34)} L${f(mx + H * 0.05)} ${f(y0 - H * 0.22)} Z`
  add(out, 'far', far)
  const teaX = between(c, W * 0.5)
  const hallX = between(c, W * 0.22)
  // Speicher in Reihen, Konzerthaus, Kräne; Lücke für das Teehaus. Jeder Speicher anders: Stufengiebel, Spitzgiebel,
  // Kupfertürmchen oder flach, mit Ladeluken, hohen Fenstern, Bögen oder Fensterpaaren, verschieden breit und hoch
  const ws = newTown()
  const tops = ['stufen', 'giebel', 'turm', 'flach', 'stufen', 'giebel', 'staffel'] as const
  const looks = ['luke', 'hoch', 'bogen', 'paar', 'luke', 'raster'] as const
  for (let x = -20 + r() * 30; x < W + 20; ) {
    if (Math.abs(x - hallX) < H * 0.4) {
      x = hallX + H * 0.41
      continue
    }
    if (x > teaX - H * 0.55 && x < teaX + H * 0.55) {
      x = teaX + H * 0.55
      continue
    }
    const n = 2 + Math.floor(r() * 4)
    const bh = H * (0.11 + r() * 0.05)
    let last = ''
    for (let k = 0; k < n; k++) {
      const w = H * (0.07 + r() * 0.1)
      const h = bh + H * (r() - 0.5) * 0.05
      let top: (typeof tops)[number] = pick(r, tops)
      if (top === last) top = top === 'flach' ? 'giebel' : 'flach'
      last = top
      house(ws, x, y0, w, h, H, r, pick(r, looks), top, false, 0.04)
      x += w + (r() < 0.3 ? H * 0.012 : 1)
    }
    x += H * (0.2 + r() * 0.35)
  }
  drawTown(c, ws)
  const ch = concertHall(hallX - H * 0.25, y0, H * 0.5, H * 0.32)
  add(out, 'arch-far', ch.base)
  add(out, 'wall', windowRows(hallX - H * 0.25, y0 - H * 0.32 * 0.42, H * 0.5, H * 0.32 * 0.42, H))
  add(out, 'arch-far', ch.glass)
  add(out, 'farline', ch.lines)
  add(out, 'ink', ch.roof)
  // Kräne als Gruppe am Terminal: verschieden hoch, einer mit hochgeklapptem Ausleger
  const kx = W * (0.72 + r() * 0.06)
  for (const [dx, hh, d] of [
    [0, 0.3, -1],
    [0.4, 0.26, -1],
    [0.66, 0.33, 1],
  ]) {
    const k = containerCrane(kx + H * dx, y0, H * hh, d)
    add(out, 'midline', k.frame)
    add(out, 'accent', k.box)
  }
  // das chinesische Teehaus mit Teich, rote Säulen, geschwungenes Dach; davor eine kleine Brücke
  const tw = H * 0.5
  add(out, 'water', `M${f(teaX - tw * 0.9)} ${f(y0)} Q${f(teaX)} ${f(y0 + H * 0.03)} ${f(teaX + tw * 0.9)} ${f(y0)} Z`)
  add(out, 'wall', rect(teaX - tw * 0.42, y0 - H * 0.09, tw * 0.84, H * 0.09))
  let cols = ''
  for (let k = 0; k <= 5; k++) cols += rect(teaX - tw * 0.4 + (k * tw * 0.8) / 5 - 1, y0 - H * 0.09, 2.4, H * 0.09)
  add(out, 'accent', cols)
  add(out, 'roof', roof(teaX, y0 - H * 0.085, tw * 1.05, H * 0.08) + roof(teaX, y0 - H * 0.16, tw * 0.6, H * 0.07))
  add(out, 'roof', rect(teaX - tw * 0.18, y0 - H * 0.17, tw * 0.36, H * 0.02))
  // zum Frühlingsfest: Laternen an der Traufe, daneben die weiße Gartenmauer mit Mondtor und ein Taihu-Stein
  for (const lx of [teaX - tw * 0.36, teaX - tw * 0.12, teaX + tw * 0.12, teaX + tw * 0.36]) {
    const l = hangLantern(lx, y0 - H * 0.085, H * 0.035)
    add(out, 'accent', l.red)
    add(out, 'glow', l.gold)
  }
  const gx = teaX + tw * 0.62
  const gw = tw * 0.7
  add(out, 'wall', rect(gx, y0 - H * 0.07, gw, H * 0.07))
  add(out, 'roof', roof(gx + gw / 2, y0 - H * 0.07, gw * 1.08, H * 0.025))
  add(out, 'arch-far', `M${f(gx + gw * 0.5 - H * 0.03)} ${f(y0)} A${f(H * 0.032)} ${f(H * 0.032)} 0 1 1 ${f(gx + gw * 0.5 + H * 0.03)} ${f(y0)} Z`)
  const tr = taihuRock(teaX - tw * 0.55, y0 + H * 0.005, H * 0.08, r)
  add(out, 'arch', tr.rock)
  add(out, 'wall', tr.holes)
  const w1 = willow(teaX - tw * 0.75, y0 + H * 0.01, H * 0.2, r)
  const w2 = willow(teaX + tw * 1.45, y0 + H * 0.01, H * 0.17, r)
  add(out, 'twig', w1.trunk + w1.twigs + w2.trunk + w2.twigs)
  mist(c, 0.45, 0.17)
  // unten die Elbe mit Fähren und einem Containerschiff
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.006, 240, H))
  add(out, 'water', `M-20 ${f(H * 0.88)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  let rip = ''
  for (let x = r() * 60; x < W; x += 50 + r() * 70) rip += `M${f(x)} ${f(H * (0.91 + r() * 0.06))} h${f(10 + r() * 14)}`
  add(out, 'ripple', rip)
  const sx = between(c, W * 0.64, true)
  const ship = containerShip(sx - H * 0.4, H * 0.95, H * 0.62, r)
  add(out, 'arch', ship.hull + ship.bridge)
  add(out, 'accent', ship.boxA)
  add(out, 'roof', ship.boxB)
  lowSpots(c, 160 + r() * 60, 180, 34).forEach((x, i) => {
    if (Math.abs(x - sx) < H * 0.6) return
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 4])
    if (k === 3) {
      // Schlepper mit hohem Steuerhaus
      add(out, 'arch', `M${f(x - H * 0.12)} ${f(H * 0.93)} H${f(x + H * 0.12)} L${f(x + H * 0.1)} ${f(H * 0.955)} H${f(x - H * 0.1)} Z`)
      add(out, 'wall', rect(x - H * 0.03, H * 0.93 - H * 0.06, H * 0.06, H * 0.06))
      add(out, 'roof', rect(x - H * 0.06, H * 0.93 - H * 0.025, H * 0.03, H * 0.025) + rect(x - H * 0.01, H * 0.93 - H * 0.1, H * 0.015, H * 0.04))
      add(out, 'accent', rect(x - H * 0.12, H * 0.93, H * 0.24, H * 0.006))
    } else if (k === 4) {
      // Dalben im Wasser, auf einem sitzt eine Möwe
      add(out, 'arch', rect(x - H * 0.02, H * 0.86, H * 0.016, H * 0.1) + rect(x + H * 0.005, H * 0.875, H * 0.016, H * 0.085))
      add(out, 'bird', gull(x + H * 0.08, H * 0.82, H * 0.025))
      add(out, 'inkfill', circle(x - H * 0.012, H * 0.852, H * 0.008))
    } else if (k === 0) {
      const fe = ferry(x - H * 0.15, H * 0.955, H * 0.3)
      add(out, 'arch', fe.hull)
      add(out, 'wall', fe.cabin)
      add(out, 'roof', fe.win)
    } else if (k === 1) {
      add(out, 'bird', gull(x - H * 0.06, H * 0.84, H * 0.03) + gull(x + H * 0.05, H * 0.8, H * 0.025))
      add(out, 'arch', rect(x - H * 0.1, H * 0.9, H * 0.2, H * 0.02))
    } else {
      // Xinyi mit rotem Schirm und Lena am Ufer
      add(out, 'ground', rect(x - H * 0.14, H * 0.88, H * 0.28, H * 0.1))
      const hand = person(c, x - H * 0.03, H * 0.12, 1, 'steh', H * 0.88)
      const u = umbrella(hand.x, hand.y - H * 0.02, H * 0.13)
      add(out, 'accent', u.canopy)
      add(out, 'ink', u.stick)
      coatPerson(c, x + H * 0.06, H * 0.12, -1, 'schau', H * 0.88)
    }
  })
}

/**
 * HSK 4, Ein Nebenjob: März im Büroviertel, Magnolien blühen weiß und lila vor Bürohäusern; in manchen Fenstern sitzt
 * jemand am Schreibtisch. Unten Pendler mit Kaffee, Lieferroller, ein Brett mit Stellenanzeigen
 */
function magnolien(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.3 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // hinten blass das Geschäftsviertel: schmale Türme mit Absätzen und Antennen, kleiner als die vordere Reihe
  let back = ''
  for (let x = -20 + r() * 60; x < W + 20; x += H * (0.2 + r() * 0.3)) {
    const w = H * (0.06 + r() * 0.04)
    const h = H * (0.19 + r() * 0.08)
    back += rect(x, y0 - h, w, h) + rect(x + w * 0.2, y0 - h - H * 0.02, w * 0.6, H * 0.02)
    if (r() < 0.4) back += rect(x + w * 0.47, y0 - h - H * 0.06, w * 0.06, H * 0.04)
  }
  add(out, 'far', back)
  // vorn Gruppen aus zwei, drei Bürohäusern dicht beieinander: Glasturm neben Rasterhaus, dazwischen ein alter Hof;
  // in den Lücken zwischen den Gruppen stehen die Magnolien
  const tw = { body: '', lines: '', shine: '', lit: '' }
  const ob = newTown()
  const gaps: number[] = []
  let gi = Math.floor(r() * 3)
  for (let x = -H * 0.1 + r() * H * 0.2; x < W + H * 0.1; gi++) {
    if (gi % 3 === 1) {
      const ct = courtyard(x, y0, H * 0.3, H * 0.085)
      add(out, 'wall', ct.wall)
      add(out, 'roof', ct.roofs)
      add(out, 'accent', ct.door)
      x += H * 0.3
    } else {
      const n = 2 + Math.floor(r() * 2)
      for (let i = 0; i < n; i++) {
        if ((i + gi) % 2 === 0) {
          const w = H * (0.11 + r() * 0.04)
          const t = glassTower(x, y0, w, H * (0.22 + r() * 0.06), (gi + i) % 3, r)
          for (const k of Object.keys(tw) as (keyof typeof tw)[]) tw[k] += t[k]
          x += w
        } else {
          // Bürohaus, jedes mit eigenem Fensterbild und Dach: Bänder, Raster, Balkone, Fensterpaare, Treppenhaus
          const w = H * (0.12 + r() * 0.14)
          const h = H * (0.1 + r() * 0.09)
          house(ob, x, y0, w, h, H, r, pick(r, ['band', 'raster', 'balkon', 'paar', 'treppe'] as const), pick(r, ['flach', 'haus', 'staffel', 'schild', 'ziegel', 'pult'] as const), r() < 0.4, 0.06)
          x += w
        }
        x += H * (0.012 + r() * 0.02)
      }
    }
    const gap = H * (0.28 + r() * 0.3)
    gaps.push(x + gap / 2)
    x += gap
  }
  add(out, 'arch-far', tw.body)
  add(out, 'farline', tw.lines)
  add(out, 'glow', tw.lit)
  drawTown(c, ob)
  // Magnolien in den Lücken, je Lücke eine Gruppe; jede dritte Lücke Weiden im ersten Grün oder junge Straßenbäume
  let wood = ''
  let white = ''
  let purple = ''
  let twig = ''
  let crowns = ''
  gaps.forEach((gx, g) => {
    if (gx < 30 || gx > W - 30) return
    if (g % 3 === 2) {
      if (r() < 0.5) {
        const w = willow(gx, y0 + H * 0.03, H * (0.2 + r() * 0.06), r)
        twig += w.trunk + w.twigs
      } else
        for (let k = 0; k < 2; k++) {
          const t = youngTree(gx + (k - 0.5) * H * 0.1, y0 + H * 0.03, H * (0.15 + r() * 0.04), r)
          wood += t.trunk + t.stakes
          crowns += t.crown
        }
      return
    }
    const n = 2 + Math.floor(r() * 2)
    for (let k = 0; k < n; k++) {
      const big = k === Math.floor(n / 2)
      const m = magnolia(gx + (k - (n - 1) / 2) * H * (0.1 + r() * 0.03), y0 + H * (0.025 + r() * 0.02), H * (big ? 0.26 + r() * 0.05 : 0.17 + r() * 0.05), r)
      wood += m.wood
      white += m.flowers
      purple += m.flowers2
    }
  })
  add(out, 'twig', twig)
  add(out, 'leaf', crowns)
  add(out, 'ink', wood)
  add(out, 'wall', white)
  add(out, 'blossom', purple)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 4, 2, 5, 3], [1, 4, 2])
    if (k === 4) {
      // zwei Kollegen mit Mappen im Gespräch
      const a = person(c, x - H * 0.04, H * 0.12, 1, 'steh')
      const b = person(c, x + H * 0.04, H * 0.125, -1, 'steh')
      add(out, 'roof', rect(a.x - 1, a.y - H * 0.02, H * 0.03, H * 0.035) + rect(b.x - H * 0.02, b.y - H * 0.02, H * 0.03, H * 0.035))
    } else if (k === 5) {
      // jemand fotografiert die Magnolie mit dem Handy, darunter liegen Blütenblätter
      const m = magnolia(x - H * 0.06, H * 0.975, H * 0.17, r)
      add(out, 'ink', m.wood)
      add(out, 'wall', m.flowers)
      add(out, 'blossom', m.flowers2)
      const hand = person(c, x + H * 0.09, H * 0.12, -1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.01, hand.y - H * 0.02, H * 0.012, H * 0.02))
      let petals = ''
      for (let k = 0; k < 6; k++) petals += circle(x - H * 0.14 + r() * H * 0.16, H * (0.97 + r() * 0.01), H * 0.006)
      add(out, 'wall', petals)
    } else if (k === 0) {
      const nb = noticeBoard(x - H * 0.08, H * 0.975, H * 0.14, r)
      add(out, 'ink', nb.frame)
      add(out, 'wall', nb.notes)
      person(c, x + H * 0.12, H * 0.12, -1, 'schau')
    } else if (k === 1) {
      // Pendlerin mit Kaffeebecher und Tasche
      const hand = person(c, x, H * 0.12, 1, 'geh')
      add(out, 'wall', rect(hand.x - 1.5, hand.y - H * 0.025, H * 0.018, H * 0.025))
      person(c, x + H * 0.08, H * 0.13, 1, 'geh')
    } else if (k === 2) {
      const d = deliveryScooter(x, H * 0.975, H * 0.13, i % 2 ? 1 : -1)
      add(out, 'ink', d.body + d.rider)
      add(out, 'glow', d.box)
      add(out, 'inkfill', d.head)
    } else {
      // Leihräder in einer Reihe, verschieden schräg abgestellt
      add(out, 'ink', bicycle(x - H * 0.09, H * 0.975, H * 0.065) + bicycle(x - H * 0.02, H * 0.975, H * 0.06) + bicycle(x + H * 0.06, H * 0.975, H * 0.065))
    }
  })
  edgeTrees(c, (x, h, d) => {
    const m = magnolia(x + d * 4, H * 0.975, h * 0.8, r)
    add(out, 'ink', m.wood)
    add(out, 'wall', m.flowers)
    add(out, 'blossom', m.flowers2)
  })
}

/**
 * HSK 4, Besuch aus Deutschland: Werksgelände am Stadtrand mit flachen Hallen, Tor mit rotem Spruchband und Fahnen,
 * Lastwagen; am Ende des Tages das Restaurant mit Laternen, oben feiern die Gäste. Weiden im ersten Grün
 */
function gaeste(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M${f(W * 0.5)} 0 H${f(W + 20)} V${f(H * 0.55)} H${f(W * 0.5)} Z`)
  sky(c, W * 0.86, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.26, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const restX = between(c, W * 0.8)
  const gateX = between(c, W * 0.12)
  // Hallen in zwei Reihen, die hintere blass
  const hall = { body: '', band: '', lights: '', doors: '' }
  let farHalls = ''
  // vorn abwechselnd eine Halle (verschieden lang und hoch), das Verwaltungshaus mit Schild, zwei Tanks;
  // dahinter blasse Hallen und Schornsteine in anderem Takt
  let tanks = ''
  let tankBands = ''
  let admin = ''
  let pipes = ''
  const adm = newTown()
  let n = Math.floor(r() * 3)
  let hk = Math.floor(r() * 5)
  for (let x = -20 + r() * 30; x < restX - H * 0.6; n++) {
    const kind = [0, 1, 0, 2, 0, 3, 0][n % 7]
    if (r() < 0.6) {
      const bw = H * (0.3 + r() * 0.5)
      const bh = H * (0.12 + r() * 0.08)
      farHalls += rect(x + H * (r() * 0.3), y0 - bh, bw, bh)
      if (r() < 0.3) farHalls += rect(x + bw * 0.7, y0 - bh - H * 0.12, H * 0.025, H * 0.12)
    }
    let w = H * 0.3
    if (Math.abs(x + H * 0.2 - gateX) < H * 0.5) {
      x = gateX + H * 0.45
      continue
    }
    if (kind === 0) {
      w = H * (0.35 + r() * 0.3)
      const fh = factoryHall(x, y0, w, H * (0.09 + r() * 0.06), hk++, r)
      hall.body += fh.body
      hall.band += fh.band
      hall.lights += fh.lights
      hall.doors += fh.doors
    } else if (kind === 1) {
      w = H * (0.16 + r() * 0.06)
      const h = H * (0.2 + r() * 0.05)
      house(adm, x, y0, w, h, H, r, pick(r, ['band', 'raster', 'treppe', 'paar'] as const), pick(r, ['schild', 'haus', 'staffel'] as const))
    } else if (kind === 3) {
      // Kesselhaus mit hohem Schornstein und Rohrbrücke
      w = H * (0.12 + r() * 0.05)
      const h = H * (0.1 + r() * 0.03)
      house(adm, x, y0, w, h, H, r, 'hoch', 'flach', false, 0.02)
      const chx = x + w * (0.6 + r() * 0.2)
      admin += `M${f(chx)} ${f(y0 - h)} L${f(chx + H * 0.008)} ${f(y0 - h - H * 0.2)} H${f(chx + H * 0.026)} L${f(chx + H * 0.034)} ${f(y0 - h)} Z`
      tankBands += rect(chx + H * 0.004, y0 - h - H * 0.15, H * 0.026, H * 0.008) + rect(chx + H * 0.007, y0 - h - H * 0.185, H * 0.02, H * 0.008)
      pipes += `M${f(x + w)} ${f(y0 - h * 0.7)} H${f(x + w + H * 0.06)}`
    } else {
      w = H * 0.18
      for (const [dx, tr] of [
        [0.04, 0.055],
        [0.13, 0.045],
      ])
      {
        tanks += `M${f(x + H * dx - H * tr)} ${f(y0)} V${f(y0 - H * tr * 2.2)} A${f(H * tr)} ${f(H * tr * 0.5)} 0 0 1 ${f(x + H * dx + H * tr)} ${f(y0 - H * tr * 2.2)} V${f(y0)} Z`
        tankBands += rect(x + H * dx - H * tr, y0 - H * tr * 1.5, H * tr * 2, H * 0.008) + rect(x + H * dx - H * tr, y0 - H * tr * 0.8, H * tr * 2, H * 0.008)
      }
    }
    x += w + H * (0.04 + r() * 0.14)
  }
  add(out, 'far', farHalls)
  add(out, 'arch-far', hall.body + admin + tanks)
  add(out, 'roof', hall.lights + tankBands)
  add(out, 'wall', hall.band)
  add(out, 'farline', hall.doors)
  drawTown(c, adm)
  add(out, 'midline', pipes)
  // Wasserturm des Werks als Wahrzeichen
  const wt = gateX + H * 0.55
  add(out, 'ink', `M${f(wt - H * 0.03)} ${f(y0)} L${f(wt - H * 0.015)} ${f(y0 - H * 0.2)} M${f(wt + H * 0.03)} ${f(y0)} L${f(wt + H * 0.015)} ${f(y0 - H * 0.2)}`)
  add(out, 'arch', `M${f(wt - H * 0.05)} ${f(y0 - H * 0.2)} H${f(wt + H * 0.05)} L${f(wt + H * 0.035)} ${f(y0 - H * 0.27)} H${f(wt - H * 0.035)} Z`)
  const g = factoryGate(gateX, y0, H * 0.4, H * 0.14)
  add(out, 'arch', g.posts)
  add(out, 'accent', g.banner)
  add(out, 'glow', rect(gateX - H * 0.12, y0 - H * 0.125, H * 0.24, H * 0.012))
  let poles = ''
  let flags = ''
  for (let k = 0; k < 3; k++) {
    const fx = gateX + H * 0.24 + k * H * 0.05
    poles += `M${f(fx)} ${f(y0)} V${f(y0 - H * 0.24)}`
    flags += `M${f(fx)} ${f(y0 - H * 0.24)} q${f(H * 0.03)} ${f(-H * 0.01)} ${f(H * 0.06)} ${f(H * 0.005)} v${f(H * 0.04)} q${f(-H * 0.03)} ${f(-H * 0.015)} ${f(-H * 0.06)} ${f(-H * 0.005)} Z`
  }
  add(out, 'ink', poles)
  add(out, 'accent', flags)
  // das Restaurant
  const rs = restaurant(restX, y0, H * 0.7, H * 0.36)
  add(out, 'arch', rs.body)
  add(out, 'roof', rs.roofs)
  add(out, 'glow', rs.lit)
  add(out, 'inkfill', rs.guests)
  for (const e of rs.eaves)
    for (let k = 0; k < 4; k++) {
      const l = hangLantern(restX - H * 0.27 + k * H * 0.18, e + H * 0.005, H * 0.045)
      add(out, 'accent', l.red)
      add(out, 'glow', l.gold)
    }
  // Weiden im ersten Grün entlang eines Kanals
  let wt2 = ''
  let wl = ''
  let pc = ''
  let gi = 0
  for (let x = 60 + r() * 80; x < W - 40; x += H * (0.5 + r() * 0.9), gi++) {
    if (Math.abs(x - restX) < H * 0.45 || Math.abs(x - gateX) < H * 0.25) continue
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.07 + r() * 0.05)
      if ((gi + k) % 3 === 1) {
        // Pappeln im ersten Grün
        const p = poplar(tx, y0 + H * 0.03, H * (0.2 + r() * 0.08), r)
        wt2 += p.trunk
        pc += p.crown
      } else {
        const w = willow(tx, y0 + H * 0.03, H * (0.12 + r() * 0.08), r)
        wt2 += w.trunk
        wl += w.twigs
      }
    }
  }
  add(out, 'ink', wt2)
  add(out, 'leaf', pc)
  add(out, 'twig', wl)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [2, 0, 4, 1, 3, 5], [6, 2])
    if (k === 4) {
      // die Gäste überreichen ein Geschenk in roter Schachtel
      person(c, x - H * 0.04, H * 0.13, 1, 'steh')
      const h2 = person(c, x + H * 0.04, H * 0.12, -1, 'steh')
      add(out, 'accent', rect(h2.x - H * 0.04, h2.y - H * 0.02, H * 0.035, H * 0.03))
      add(out, 'glow', rect(h2.x - H * 0.04, h2.y - H * 0.008, H * 0.035, H * 0.005))
    } else if (k === 5) {
      // Kleinbus, der die Gäste bringt
      add(out, 'arch', `M${f(x - H * 0.14)} ${f(H * 0.96)} V${f(H * 0.89)} Q${f(x - H * 0.14)} ${f(H * 0.875)} ${f(x - H * 0.11)} ${f(H * 0.875)} H${f(x + H * 0.12)} L${f(x + H * 0.15)} ${f(H * 0.91)} V${f(H * 0.96)} Z`)
      add(out, 'wall', rect(x - H * 0.12, H * 0.885, H * 0.2, H * 0.025))
      add(out, 'inkfill', circle(x - H * 0.08, H * 0.962, H * 0.013) + circle(x + H * 0.09, H * 0.962, H * 0.013))
    } else if (k === 6) {
      // Arbeiter mit Helm auf dem Weg
      const px = x
      person(c, px, H * 0.12, i % 2 ? -1 : 1, 'geh')
      add(out, 'glow', `M${f(px - H * 0.015)} ${f(H * 0.975 - H * 0.135)} a${f(H * 0.017)} ${f(H * 0.015)} 0 0 1 ${f(H * 0.034)} 0 Z`)
    } else if (k === 0) {
      const t = containerTruck(x - H * 0.15, H * 0.975, H * 0.17)
      add(out, 'roof', t.box)
      add(out, 'arch', t.cab)
      add(out, 'wall', t.win)
      add(out, 'inkfill', t.wheels)
    } else if (k === 1) {
      const fl = forklift(x, H * 0.975, H * 0.14, i % 2 ? -1 : 1)
      add(out, 'glow', fl.body)
      add(out, 'ink', fl.mast)
      add(out, 'roof', fl.load)
      add(out, 'inkfill', fl.wheels)
    } else if (k === 2) {
      // Gäste mit Helmen bei der Führung, die Übersetzerin vorn
      for (let q = 0; q < 3; q++) {
        const px = x - H * 0.08 + q * H * 0.07
        person(c, px, H * 0.12, q ? -1 : 1, q ? 'geh' : 'schau')
        add(out, 'glow', `M${f(px - H * 0.015)} ${f(H * 0.975 - H * 0.135)} a${f(H * 0.017)} ${f(H * 0.015)} 0 0 1 ${f(H * 0.034)} 0 Z`)
      }
    } else {
      // Handschlag
      person(c, x - H * 0.03, H * 0.12, 1, 'steh')
      person(c, x + H * 0.03, H * 0.12, -1, 'steh')
    }
  })
}

/** Zierapfelbaum (海棠) im April: dunkler Stamm, runde Krone aus Blütenbüscheln in Rosa und Weiß */
function crabapple(x: number, y: number, h: number, r: () => number): { wood: string; pink: string; white: string } {
  let wood = `M${f(x)} ${f(y)} Q${f(x - h * 0.03)} ${f(y - h * 0.3)} ${f(x)} ${f(y - h * 0.5)}`
  let pink = ''
  let white = ''
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k - 2) * 0.45
    wood += `M${f(x)} ${f(y - h * 0.45)} l${f(Math.cos(a) * h * 0.25)} ${f(Math.sin(a) * h * 0.25)}`
  }
  for (let k = 0; k < 26; k++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r())
    const cx = x + Math.cos(a) * h * 0.34 * d
    const cy = y - h * 0.68 + Math.sin(a) * h * 0.26 * d
    const blob = circle(cx, cy, h * (0.035 + r() * 0.03))
    if (r() < 0.7) pink += blob
    else white += blob
  }
  return { wood, pink, white }
}

/** Langer Wandelgang (长廊) am Ufer: Dach auf vielen Säulen, Geländer unten, bei y auf dem Boden */
function corridor(x0: number, x1: number, y: number, h: number): { posts: string; roofD: string; rail: string; beam: string } {
  // Wandelgang (长廊): rote Säulen, darüber ein bemalter Balken, ein dickes graues Ziegeldach mit hochgezogenen Enden,
  // unten zwischen den Säulen eine Sitzbank
  let posts = ''
  for (let x = x0; x <= x1 + 0.1; x += h * 0.5) posts += rect(x - h * 0.035, y - h, h * 0.07, h)
  const t = y - h
  const roofD =
    `M${f(x0 - h * 0.35)} ${f(t - h * 0.1)} Q${f(x0 - h * 0.05)} ${f(t + h * 0.04)} ${f(x0 + h * 0.2)} ${f(t - h * 0.02)} L${f(x0 + h * 0.3)} ${f(t - h * 0.28)}` +
    ` H${f(x1 - h * 0.3)} L${f(x1 - h * 0.2)} ${f(t - h * 0.02)} Q${f(x1 + h * 0.05)} ${f(t + h * 0.04)} ${f(x1 + h * 0.35)} ${f(t - h * 0.1)} L${f(x1 + h * 0.1)} ${f(t - h * 0.14)} H${f(x0 - h * 0.1)} Z`
  const beam = rect(x0 - h * 0.04, t, x1 - x0 + h * 0.08, h * 0.12)
  const rail = rect(x0, y - h * 0.3, x1 - x0, h * 0.06)
  return { posts, roofD, rail, beam }
}

/** Tretboot in Schwanenform auf dem Wasser, Wasserlinie bei y */
function swanBoat(x: number, y: number, s: number, dir = 1): { body: string; neck: string; beak: string } {
  const d = dir
  const body = `M${f(x - d * s * 0.5)} ${f(y - s * 0.3)} Q${f(x - d * s * 0.5)} ${f(y)} ${f(x)} ${f(y)} Q${f(x + d * s * 0.45)} ${f(y)} ${f(x + d * s * 0.4)} ${f(y - s * 0.22)} Z` + rect(x - s * 0.25, y - s * 0.5, s * 0.5, s * 0.06)
  const neck = `M${f(x + d * s * 0.35)} ${f(y - s * 0.2)} Q${f(x + d * s * 0.55)} ${f(y - s * 0.5)} ${f(x + d * s * 0.4)} ${f(y - s * 0.7)} Q${f(x + d * s * 0.3)} ${f(y - s * 0.8)} ${f(x + d * s * 0.42)} ${f(y - s * 0.82)}`
  const beak = `M${f(x + d * s * 0.42)} ${f(y - s * 0.84)} l${f(d * s * 0.12)} ${f(s * 0.04)} l${f(-d * s * 0.12)} ${f(s * 0.03)} Z`
  return { body, neck: neck + `M${f(x - s * 0.22)} ${f(y - s * 0.44)} V${f(y - s * 0.18)} M${f(x + s * 0.22)} ${f(y - s * 0.44)} V${f(y - s * 0.18)}`, beak }
}

/** Zickzackbrücke (九曲桥) flach über dem Wasser, von x0 bis x1, Geländer rot */
function zigzagBridge(x0: number, x1: number, y: number, s: number): { deck: string; rail: string } {
  const n = 4
  const step = (x1 - x0) / n
  let deck = ''
  let rail = ''
  for (let k = 0; k < n; k++) {
    const yy = y + (k % 2 ? s * 0.12 : 0)
    deck += rect(x0 + k * step, yy, step + 1, s * 0.06)
    rail += `M${f(x0 + k * step)} ${f(yy - s * 0.18)} h${f(step)}`
    for (let q = 0; q <= 4; q++) rail += `M${f(x0 + k * step + (q * step) / 4)} ${f(yy)} v${f(-s * 0.18)}`
  }
  return { deck, rail }
}

/**
 * HSK 4, Haoran ist verliebt: April im Park, Zierapfelbäume blühen rosa, ein langer bemalter Wandelgang am See; unten
 * Schwanenboote, eine Zickzackbrücke und ein Paar auf der Bank
 */
function haitang(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.75 + r() * 100, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.22, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.32, vary: 0.04, wide: [0.8, 1.4], gap: [0.2, 0.9], shoulders: 1 })
  const y0 = H * 0.48
  // Wandelgänge in Stücken, dazwischen Gruppen von Zierapfelbäumen und Weiden im ersten Grün
  let posts = ''
  let roofs = ''
  let rails = ''
  let wood = ''
  let pink = ''
  let white = ''
  let twigs = ''
  // Bauten am Ufer in wechselnder Folge: Wandelgang mit Pavillon, weiße Mauer mit Mondtor und Gitterfenstern,
  // zweistöckiger Turm, kurzer Gang ohne Pavillon
  let walls = ''
  let beams = ''
  let holes = ''
  let rocks = ''
  // sechs Bauarten im Wechsel, jede mit eigener Form: langer Gang mit Pavillon (quadratisch oder sechseckig), weiße
  // Mauer mit Mondtor oder Vasentür und verschieden geformten Zierfenstern, zweistöckiger Turm mit Gitterfenstern,
  // Kletter-Gang in Stufen, Felsberg mit kleinem Pavillon obendrauf, Halle mit Gittertüren unter breitem Dach
  const order = [0, 1, 2, 3, 4, 5]
  for (let k = order.length - 1; k > 0; k--) {
    const j = Math.floor(r() * (k + 1))
    ;[order[k], order[j]] = [order[j], order[k]]
  }
  let gi = 0
  const holeShape = (hx: number, hy: number, s0: number, q: number) => {
    if (q === 0) return circle(hx, hy, s0)
    if (q === 1) return `M${f(hx - s0)} ${f(hy)} L${f(hx - s0 / 2)} ${f(hy - s0 * 0.87)} H${f(hx + s0 / 2)} L${f(hx + s0)} ${f(hy)} L${f(hx + s0 / 2)} ${f(hy + s0 * 0.87)} H${f(hx - s0 / 2)} Z`
    if (q === 2) return `M${f(hx - s0 * 1.2)} ${f(hy - s0 * 0.3)} A${f(s0 * 1.3)} ${f(s0 * 1.3)} 0 0 1 ${f(hx + s0 * 1.2)} ${f(hy - s0 * 0.3)} L${f(hx + s0 * 0.4)} ${f(hy + s0 * 0.7)} H${f(hx - s0 * 0.4)} Z`
    return `M${f(hx)} ${f(hy - s0)} L${f(hx + s0)} ${f(hy)} L${f(hx)} ${f(hy + s0)} L${f(hx - s0)} ${f(hy)} Z`
  }
  for (let x = -20 + r() * 60; x < W + 20; gi++) {
    const kind = order[gi % order.length]
    if (kind === 0) {
      const len = H * (0.5 + r() * 0.5)
      const ph = H * (0.1 + r() * 0.025)
      const co = corridor(x, x + len, y0, ph)
      posts += co.posts
      roofs += co.roofD
      rails += co.rail
      beams += co.beam
      const px = x + len + H * 0.02
      if (r() < 0.5) {
        roofs += roof(px, y0 - H * 0.13, H * 0.17, H * 0.06)
        posts += rect(px - H * 0.05, y0 - H * 0.13, H * 0.008, H * 0.13) + rect(px + H * 0.05, y0 - H * 0.13, H * 0.008, H * 0.13)
      } else {
        // sechseckiger Pavillon: spitzes Zeltdach mit Knauf
        posts += rect(px - H * 0.045, y0 - H * 0.12, H * 0.008, H * 0.12) + rect(px - H * 0.004, y0 - H * 0.12, H * 0.008, H * 0.12) + rect(px + H * 0.037, y0 - H * 0.12, H * 0.008, H * 0.12)
        roofs += `M${f(px - H * 0.09)} ${f(y0 - H * 0.115)} Q${f(px - H * 0.05)} ${f(y0 - H * 0.125)} ${f(px)} ${f(y0 - H * 0.21)} Q${f(px + H * 0.05)} ${f(y0 - H * 0.125)} ${f(px + H * 0.09)} ${f(y0 - H * 0.115)} Q${f(px)} ${f(y0 - H * 0.13)} ${f(px - H * 0.09)} ${f(y0 - H * 0.115)} Z`
        roofs += rect(px - 1.5, y0 - H * 0.235, 3, H * 0.03)
      }
      x += len + H * 0.14
    } else if (kind === 1) {
      const len = H * (0.35 + r() * 0.25)
      const wh = H * (0.07 + r() * 0.025)
      walls += rect(x, y0 - wh, len, wh)
      roofs += rect(x - H * 0.01, y0 - wh - H * 0.012, len + H * 0.02, H * 0.014)
      roofs += rect(x - H * 0.02, y0 - wh - H * 0.02, H * 0.012, H * 0.01) + rect(x + len + H * 0.008, y0 - wh - H * 0.02, H * 0.012, H * 0.01)
      const mgx = x + len * (0.35 + r() * 0.3)
      if (r() < 0.5) holes += `M${f(mgx - H * 0.032)} ${f(y0)} A${f(H * 0.034)} ${f(H * 0.034)} 0 1 1 ${f(mgx + H * 0.032)} ${f(y0)} Z`
      else
        // Vasentür
        holes += `M${f(mgx - H * 0.016)} ${f(y0)} C${f(mgx - H * 0.04)} ${f(y0 - H * 0.03)} ${f(mgx - H * 0.012)} ${f(y0 - H * 0.04)} ${f(mgx - H * 0.012)} ${f(y0 - H * 0.055)} H${f(mgx + H * 0.012)} C${f(mgx + H * 0.012)} ${f(y0 - H * 0.04)} ${f(mgx + H * 0.04)} ${f(y0 - H * 0.03)} ${f(mgx + H * 0.016)} ${f(y0)} Z`
      const q0 = Math.floor(r() * 4)
      for (let fx = x + len * 0.1; fx < x + len * 0.95; fx += len * 0.2)
        if (Math.abs(fx - mgx) > H * 0.06) holes += holeShape(fx, y0 - wh * 0.55, H * 0.012, (q0 + Math.round((fx - x) / (len * 0.2))) % 4)
      x += len + H * 0.1
    } else if (kind === 2) {
      const tw = H * (0.1 + r() * 0.04)
      const th = H * (0.15 + r() * 0.03)
      posts += rect(x, y0 - th, H * 0.008, th) + rect(x + tw - H * 0.008, y0 - th, H * 0.008, th)
      walls += rect(x + tw * 0.12, y0 - th * 0.95, tw * 0.76, th * 0.32) + rect(x + tw * 0.12, y0 - th * 0.45, tw * 0.76, th * 0.4)
      for (let lx = x + tw * 0.18; lx < x + tw * 0.86; lx += tw * 0.12) holes += rect(lx, y0 - th * 0.9, 1, th * 0.24) + rect(lx, y0 - th * 0.4, 1, th * 0.3)
      roofs += roof(x + tw / 2, y0 - th * 0.5, tw * 1.5, H * 0.035) + roof(x + tw / 2, y0 - th, tw * 1.35, H * 0.06)
      rails += rect(x - tw * 0.1, y0 - th * 0.5, tw * 1.2, H * 0.006)
      x += tw + H * 0.12
    } else if (kind === 3) {
      // Kletter-Gang (爬山廊): drei Stücke, jedes etwas höher
      const seg = H * (0.16 + r() * 0.06)
      for (let k = 0; k < 3; k++) {
        const co = corridor(x + k * seg, x + (k + 1) * seg - H * 0.02, y0 - k * H * 0.02, H * 0.09)
        posts += co.posts
        if (k) rails += rect(x + k * seg - H * 0.01, y0 - k * H * 0.02, seg, k * H * 0.02 + 1)
        roofs += co.roofD
        beams += co.beam
      }
      x += seg * 3 + H * 0.12
    } else if (kind === 4) {
      // Felsberg mit kleinem Pavillon obendrauf
      const rw = H * (0.22 + r() * 0.08)
      const rh = H * (0.07 + r() * 0.03)
      rocks += `M${f(x)} ${f(y0)} Q${f(x + rw * 0.1)} ${f(y0 - rh * 0.8)} ${f(x + rw * 0.3)} ${f(y0 - rh)} Q${f(x + rw * 0.5)} ${f(y0 - rh * 1.2)} ${f(x + rw * 0.7)} ${f(y0 - rh * 0.9)} Q${f(x + rw * 0.95)} ${f(y0 - rh * 0.6)} ${f(x + rw)} ${f(y0)} Z`
      const tr = taihuRock(x + rw * 0.15, y0 - rh * 0.3, H * 0.09, r)
      rocks += tr.rock
      holes += tr.holes
      roofs += pavilion(x + rw * 0.55, y0 - rh * 1.02, H * 0.12)
      x += rw + H * 0.12
    } else {
      // Halle (轩) mit Gittertüren unter breitem Walmdach auf niedriger Terrasse
      const hw = H * (0.22 + r() * 0.08)
      const hh = H * 0.085
      rails += rect(x - H * 0.01, y0 - H * 0.015, hw + H * 0.02, H * 0.015)
      walls += rect(x + hw * 0.08, y0 - H * 0.015 - hh, hw * 0.84, hh)
      for (let lx = x + hw * 0.1; lx < x + hw * 0.9; lx += hw * 0.05) holes += rect(lx, y0 - H * 0.015 - hh * 0.9, 1, hh * 0.75)
      for (let k = 0; k <= 4; k++) posts += rect(x + hw * 0.06 + (k * hw * 0.84) / 4, y0 - H * 0.015 - hh, H * 0.008, hh)
      roofs += roof(x + hw / 2, y0 - H * 0.015 - hh + 1, hw * 1.25, H * 0.07)
      x += hw + H * 0.12
    }
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.1 + r() * 0.06)
      if (r() < 0.75) {
        const t = crabapple(tx, y0 + H * 0.02, H * (0.17 + r() * 0.1), r)
        wood += t.wood
        pink += t.pink
        white += t.white
      } else {
        const w = willow(tx, y0 + H * 0.02, H * (0.18 + r() * 0.06), r)
        twigs += w.trunk + w.twigs
      }
    }
    x += n * H * 0.12 + H * (0.1 + r() * 0.3)
  }
  add(out, 'arch-far', rocks)
  add(out, 'wall', walls)
  add(out, 'arch-far', holes)
  add(out, 'accent', posts)
  add(out, 'arch-far', rails)
  add(out, 'leaf', beams)
  add(out, 'roof', roofs)
  add(out, 'twig', twigs)
  add(out, 'ink', wood)
  add(out, 'blossom', pink)
  add(out, 'wall', white)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'water', `M-20 ${f(H * 0.86)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  let rip = ''
  for (let x = r() * 60; x < W; x += 50 + r() * 70) rip += `M${f(x)} ${f(H * (0.9 + r() * 0.07))} h${f(10 + r() * 14)}`
  add(out, 'ripple', rip)
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 4, 3, 5], [3, 4])
    if (k === 4) {
      // Ruderboot mit zwei Freunden
      const b = boat(x, H * 0.95, H * 0.2, i % 2 ? -1 : 1)
      add(out, 'inkfill', b.hull)
      add(out, 'ink', b.man)
    } else if (k === 5) {
      // Enten im Wasser
      for (const [dx, sz] of [
        [-0.06, 0.05],
        [0.02, 0.04],
        [0.08, 0.035],
      ]) {
        const d = mandarinDuck(x + H * dx, H * 0.94, H * sz, -1)
        add(out, 'inkfill', d.body)
        add(out, 'accent', d.color)
        add(out, 'glow', d.gold)
      }
    } else if (k === 0) {
      for (const [dx, s, d] of [
        [-0.07, 0.12, 1],
        [0.08, 0.1, -1],
      ]) {
        const b = swanBoat(x + H * dx, H * 0.96, H * s, d)
        add(out, 'wall', b.body)
        add(out, 'ink', b.neck)
        add(out, 'accent', b.beak)
      }
    } else if (k === 1) {
      const zb = zigzagBridge(x - H * 0.18, x + H * 0.18, H * 0.9, H * 0.2)
      add(out, 'arch', zb.deck)
      add(out, 'ink', zb.rail)
      person(c, x - H * 0.02, H * 0.11, 1, 'geh', H * 0.9)
    } else if (k === 2) {
      // das Paar auf der Bank am Ufer
      add(out, 'ground', `M${f(x - H * 0.16)} ${f(H * 0.88)} Q${f(x)} ${f(H * 0.84)} ${f(x + H * 0.16)} ${f(H * 0.88)} V${f(H * 0.9)} H${f(x - H * 0.16)} Z`)
      add(out, 'ink', bench(x - H * 0.09, H * 0.88, H * 0.18, H * 0.07))
      person(c, x - H * 0.03, H * 0.1, 1, 'sitz', H * 0.875)
      person(c, x + H * 0.04, H * 0.1, -1, 'sitz', H * 0.875)
      add(out, 'accent', `M${f(x + H * 0.005)} ${f(H * 0.78)} c-3 -4 -8 0 0 6 c8 -6 3 -10 0 -6 Z`)
    } else {
      const lt = crabapple(x, H * 0.88, H * 0.14, r)
      add(out, 'ink', lt.wood)
      add(out, 'blossom', lt.pink)
    }
  })
  edgeTrees(c, (x, h, d) => {
    const t = crabapple(x + d * 10, H * 0.975, h * 0.8, r)
    add(out, 'ink', t.wood)
    add(out, 'blossom', t.pink)
    add(out, 'wall', t.white)
  })
}

/**
 * Alter Wohnblock aus Backstein (老小区, 1980er): vier bis sechs Stockwerke, Fenster mit Gittern, Klimageräte, im
 * Treppenhaus schmale Fenster übereinander, Wäsche auf Stangen
 */
function oldBlock(
  x: number,
  y: number,
  w: number,
  floors: number,
  fh: number,
  r: () => number,
): { body: string; win: string; cage: string; ac: string; cloth: string; poles: string; roofD: string } {
  const h = floors * fh
  const body = rect(x, y - h, w, h)
  const roofD = rect(x - 2, y - h - 2.5, w + 4, 2.5)
  let win = ''
  let cage = ''
  let ac = ''
  let cloth = ''
  let poles = ''
  const units = Math.max(2, Math.round(w / (fh * 2.2)))
  const uw = w / units
  for (let fl = 0; fl < floors; fl++) {
    const fy = y - h + fl * fh + fh * 0.25
    for (let u = 0; u < units; u++) {
      const ux = x + u * uw
      if (u === Math.floor(units / 2)) {
        win += rect(ux + uw * 0.42, fy + fh * 0.1, uw * 0.16, fh * 0.4)
        continue
      }
      win += rect(ux + uw * 0.18, fy, uw * 0.3, fh * 0.5)
      if (r() < 0.45) cage += rect(ux + uw * 0.14, fy - 1, uw * 0.38, fh * 0.58) + `M${f(ux + uw * 0.26)} ${f(fy - 1)} v${f(fh * 0.58)} M${f(ux + uw * 0.38)} ${f(fy - 1)} v${f(fh * 0.58)}`
      if (r() < 0.4) ac += rect(ux + uw * 0.6, fy + fh * 0.2, uw * 0.22, fh * 0.28)
      if (r() < 0.12) {
        poles += `M${f(ux + uw * 0.5)} ${f(fy + fh * 0.05)} h${f(uw * 0.6)}`
        cloth += rect(ux + uw * 0.6, fy + fh * 0.05, uw * 0.12, fh * 0.3) + rect(ux + uw * 0.85, fy + fh * 0.05, uw * 0.1, fh * 0.24)
      }
    }
  }
  return { body, win, cage, ac, cloth, poles, roofD }
}

/** Dreirad mit Ladefläche, darauf ein Kühlschrank, Fahrer vorn; Räder bei y */
function fridgeTricycle(c: Ctx, x: number, s: number, dir: number) {
  const y = c.H * 0.975
  const d = dir
  add(c.out, 'ink', `M${f(x - d * s * 0.45)} ${f(y - s * 0.1)} m-${f(s * 0.1)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(s * 0.2)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 -${f(s * 0.2)} 0 M${f(x + d * s * 0.35)} ${f(y - s * 0.1)} m-${f(s * 0.1)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(s * 0.2)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 -${f(s * 0.2)} 0 M${f(x - d * s * 0.6)} ${f(y - s * 0.22)} H${f(x + d * s * 0.05)} L${f(x + d * s * 0.35)} ${f(y - s * 0.1)}`)
  add(c.out, 'wall', rect(x - d * s * 0.45 - s * 0.14, y - s * 0.75, s * 0.28, s * 0.53) + `M${f(x - d * s * 0.45 - s * 0.14)} ${f(y - s * 0.52)} h${f(s * 0.28)}`)
  person(c, x + d * s * 0.1, s * 0.75, d, 'sitz', y - s * 0.22)
}

/** Schlüsseldienst am Straßenrand: Schirm, kleiner Tisch, Schild mit Schlüssel */
function keyStall(x: number, y: number, s: number): { frame: string; red: string; sign: string } {
  const frame = `M${f(x)} ${f(y)} V${f(y - s * 0.9)} M${f(x - s * 0.3)} ${f(y)} v${f(-s * 0.35)} h${f(s * 0.5)} v${f(s * 0.35)}`
  const red = `M${f(x - s * 0.45)} ${f(y - s * 0.85)} Q${f(x)} ${f(y - s * 1.15)} ${f(x + s * 0.45)} ${f(y - s * 0.85)} Z`
  const sign =
    rect(x + s * 0.2, y - s * 0.6, s * 0.3, s * 0.25) +
    `M${f(x + s * 0.28)} ${f(y - s * 0.48)} m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M${f(x + s * 0.3)} ${f(y - s * 0.48)} h${f(s * 0.14)} v${f(s * 0.04)}`
  return { frame, red, sign }
}

/**
 * HSK 4, Ärger mit der Wohnung: alte Backsteinblöcke im April mit Fenstergittern und Klimageräten, Pappelflaum fliegt;
 * ein Handwerker auf der Leiter, unten Schlüsseldienst, Dreirad mit Kühlschrank, Nachbarn im Hof
 */
function altbau(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.4 + r() * 140, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.26, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const b = { body: '', win: '', cage: '', ac: '', cloth: '', poles: '', roofD: '' }
  let trees = ''
  let crowns = ''
  let leaves = ''
  let ladder = ''
  let first = true
  // dahinter blass die neuen Wohntürme, die um das alte Viertel gewachsen sind
  let back = ''
  for (let x = r() * 80; x < W + 20; x += H * (0.25 + r() * 0.35)) {
    const w = H * (0.07 + r() * 0.04)
    const h = H * (0.2 + r() * 0.07)
    back += rect(x, y0 - h, w, h) + rect(x + w * 0.3, y0 - h - H * 0.02, w * 0.4, H * 0.02)
  }
  add(out, 'far', back)
  // jeder Block etwas anders: graues Satteldach, verglaste Balkone, unten ein kleiner Laden
  let tiles = ''
  let solarTank = ''
  let solarTubes = ''
  let glassB = ''
  let shop = ''
  let shopSign = ''
  let style = Math.floor(r() * 4)
  for (let x = -20 + r() * 40; x < W + 20; ) {
    const n = 1 + Math.floor(r() * 2)
    for (let k = 0; k < n; k++, style++) {
      const w = H * (0.24 + r() * 0.24)
      const floors = 3 + Math.floor(r() * 3)
      const fh = H * 0.05
      const ob = oldBlock(x, y0, w, floors, fh, r)
      for (const q of Object.keys(b) as (keyof typeof b)[]) b[q] += ob[q]
      const top = y0 - floors * fh
      const st = style % 4
      // auf fast jedem Dach Solar-Warmwasserbereiter (太阳能热水器): Tank auf einem Gestell, darunter schräge Röhren
      if (st !== 1)
        for (let q = 0, m = 1 + Math.floor(r() * 3); q < m; q++) {
          const sx = x + w * (0.12 + q * 0.26 + r() * 0.05)
          const sw = H * 0.05
          solarTank += rect(sx, top - H * 0.032, sw, H * 0.011)
          for (let t = 0; t < 6; t++) solarTubes += `M${f(sx + (t * sw) / 6)} ${f(top - H * 0.022)} L${f(sx + (t * sw) / 6 + H * 0.02)} ${f(top - 1)}`
          solarTubes += `M${f(sx)} ${f(top - H * 0.022)} V${f(top)} M${f(sx + sw)} ${f(top - H * 0.022)} V${f(top)}`
        }
      if (st === 1) {
        tiles += `M${f(x - 3)} ${f(top)} L${f(x + w * 0.12)} ${f(top - H * 0.05)} H${f(x + w * 0.88)} L${f(x + w + 3)} ${f(top)} Z`
      } else if (st === 2) {
        for (let fl = 1; fl < floors; fl++) glassB += rect(x + w * 0.08, top + fl * fh + fh * 0.1, w * 0.3, fh * 0.65) + rect(x + w * 0.62, top + fl * fh + fh * 0.1, w * 0.3, fh * 0.65)
      } else {
        shop += rect(x + w * 0.05, y0 - fh * 0.9, w * 0.4, fh * 0.9)
        shopSign += rect(x + w * 0.05, y0 - fh * 1.1, w * 0.4, fh * 0.25)
      }
      if (first && x > 160) {
        // Handwerker auf der Leiter an einem Fenster im ersten Stock
        const lx = x + w * 0.2
        ladder += `M${f(lx - H * 0.02)} ${f(y0)} L${f(lx + H * 0.01)} ${f(y0 - fh * 2.2)} M${f(lx + H * 0.015)} ${f(y0)} L${f(lx + H * 0.04)} ${f(y0 - fh * 2.2)}`
        for (let q = 1; q < 7; q++) ladder += `M${f(lx - H * 0.02 + q * H * 0.0045)} ${f(y0 - (q * fh * 2.2) / 7)} h${f(H * 0.034)}`
        const p = figure(lx + H * 0.03, y0 - fh * 1.3, H * 0.09, -1, 'schau')
        ladder += p.body
        crowns += p.head
        first = false
      }
      x += w + H * 0.02
    }
    // in der Lücke Pappeln oder ein breiter alter Schnurbaum, mal gar nichts
    const pn = r() < 0.2 ? 0 : 1 + Math.floor(r() * 3)
    if (pn && r() < 0.4) {
      const t = scholarTree(x + H * 0.08, y0 + H * 0.01, H * (0.16 + r() * 0.05), r)
      trees += t.trunk
      leaves += t.crown
      x += H * 0.18
    } else
      for (let k = 0; k < pn; k++) {
        const p = poplar(x + H * 0.04 + k * H * (0.05 + r() * 0.03), y0 + H * 0.01, H * (0.16 + r() * 0.14), r)
        trees += p.trunk
        crowns += p.crown
      }
    x += pn * H * 0.06 + H * (0.08 + r() * 0.2)
  }
  add(out, 'arch-far', b.body)
  add(out, 'roof', b.roofD + b.ac + tiles + glassB)
  add(out, 'wall', b.win + shop)
  add(out, 'farline', solarTubes)
  add(out, 'wall', solarTank)
  add(out, 'accent', shopSign)
  add(out, 'leaf', leaves)
  add(out, 'farline', b.cage)
  add(out, 'twig', b.poles)
  add(out, 'accent', b.cloth)
  add(out, 'ink', trees + ladder)
  add(out, 'inkfill', crowns)
  // Pappelflaum (杨絮) treibt durch die Luft
  let fluff = ''
  for (let k = 0; k < W / 30; k++) fluff += circle(r() * W, H * (0.05 + r() * 0.8), 1 + r() * 1.2)
  add(out, 'snow', fluff)
  add(out, 'flake', fluff)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 4, 2, 3, 5], [4, 2])
    if (k === 4) {
      // alter Herr führt seinen Vogel im Käfig aus, der Nachbar schaut
      const hand = person(c, x - H * 0.03, H * 0.12, 1, 'geh')
      const bc = birdcage(hand.x, hand.y, H * 0.05)
      add(out, 'ink', bc.cage)
      add(out, 'inkfill', bc.bird)
      person(c, x + H * 0.08, H * 0.11, -1, 'steh')
    } else if (k === 5) {
      // Kinder spielen Federball mit dem Fuß (毽子)
      person(c, x - H * 0.06, H * 0.09, 1, 'lauf')
      person(c, x + H * 0.06, H * 0.085, -1, 'jubel')
      add(out, 'accent', circle(x, H * 0.84, H * 0.008))
      add(out, 'ink', `M${f(x)} ${f(H * 0.84)} l-2 -5 M${f(x)} ${f(H * 0.84)} l2 -5`)
    } else if (k === 0) {
      const ks = keyStall(x - H * 0.04, H * 0.975, H * 0.18)
      add(out, 'ink', ks.frame)
      add(out, 'accent', ks.red)
      add(out, 'wall', ks.sign)
      person(c, x + H * 0.1, H * 0.12, -1, 'steh')
    } else if (k === 1) fridgeTricycle(c, x, H * 0.16, i % 2 ? -1 : 1)
    else if (k === 2) {
      // Nachbarn plaudern im Hof, einer mit Vogelkäfig
      person(c, x - H * 0.04, H * 0.12, 1, 'steh')
      person(c, x + H * 0.04, H * 0.11, -1, 'steh')
    } else {
      // Putzen: Eimer und Wischmopp
      const hand = person(c, x, H * 0.12, 1, 'schieb')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + H * 0.05)} ${f(H * 0.97)} m-${f(H * 0.025)} 0 h${f(H * 0.05)}`)
      add(out, 'roof', `M${f(x - H * 0.09)} ${f(H * 0.975)} l-2 ${f(-H * 0.04)} h${f(H * 0.04)} l-2 ${f(H * 0.04)} Z`)
    }
  })
}

/** Windrad auf einem Grat: Mast und drei Flügel, Nabe bei (x, y - h) */
function windTurbine(x: number, y: number, h: number, a: number): string {
  let d = `M${f(x)} ${f(y)} L${f(x)} ${f(y - h)}`
  for (let k = 0; k < 3; k++) {
    const t = a + (k * Math.PI * 2) / 3
    d += `M${f(x)} ${f(y - h)} l${f(Math.cos(t) * h * 0.45)} ${f(Math.sin(t) * h * 0.45)}`
  }
  return d
}

/** Mülltonnen zum Trennen: vier Tonnen nebeneinander, Boden bei y */
function sortingBins(x: number, y: number, s: number): string[] {
  const out: string[] = []
  for (let k = 0; k < 4; k++) out.push(rect(x + k * s * 0.3, y - s * 0.4, s * 0.26, s * 0.4) + rect(x + k * s * 0.3 - 1, y - s * 0.44, s * 0.26 + 2, s * 0.05))
  return out
}

/** Helfer beim Pflanzen: Figur mit Spaten in der Erde */
function planter(c: Ctx, x: number, s: number, dir: number) {
  const hand = person(c, x, s, dir, 'schieb')
  add(c.out, 'ink', `M${f(hand.x - dir * s * 0.1)} ${f(hand.y - s * 0.1)} L${f(hand.x + dir * s * 0.12)} ${f(c.H * 0.975)} m${f(-s * 0.04)} 0 h${f(s * 0.08)}`)
}

/**
 * HSK 4, Weniger Müll: Mai am Stadtrand, links liegt noch Dunst über der Stadt, nach rechts wird die Luft klar. Freiwillige
 * pflanzen Bäume am Hang, rote Fahnen, Windräder auf dem Grat; unten Tonnen zum Mülltrennen
 */
function aufforstung(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.7 + r() * 120, 0.1)
  const ridge = mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.2, vary: 0.05, wide: [1.2, 2.0], gap: [-0.3, 0.1], shoulders: 2 })
  // Windräder auf dem fernen Grat, nur in der rechten Hälfte
  let wt = ''
  for (const pk of ridge) if (pk.x > W * 0.45 && r() < 0.8) wt += windTurbine(pk.x, pk.y + H * 0.01, H * 0.1, r() * 6)
  add(out, 'ink', wt)
  const y0 = H * 0.48
  // links ein Weiler mit grauen Ziegeldächern in zwei Gruppen, ein rotes Schild „植树造林“ am Weg
  const hamlet = { wall: '', tiles: '', win: '' }
  let hk = Math.floor(r() * 3)
  for (const gx of [between(c, W * 0.06), between(c, W * 0.2)])
    for (let k = 0, x = gx - H * 0.25; k < 3; k++, hk++) {
      const w = H * (0.12 + r() * 0.08)
      const th = tileHouse(x, y0 - (k % 2 ? H * 0.02 : 0), w, H * (0.06 + r() * 0.03), hk % 3)
      hamlet.wall += th.wall
      hamlet.tiles += th.tiles
      hamlet.win += th.win
      x += w + H * (0.01 + r() * 0.05)
    }
  add(out, 'wall', hamlet.wall)
  add(out, 'roof', hamlet.tiles)
  add(out, 'arch-far', hamlet.win)
  const sgx = between(c, W * 0.28)
  add(out, 'ink', `M${f(sgx - H * 0.06)} ${f(y0)} v${f(-H * 0.09)} M${f(sgx + H * 0.06)} ${f(y0)} v${f(-H * 0.09)}`)
  add(out, 'accent', rect(sgx - H * 0.08, y0 - H * 0.12, H * 0.16, H * 0.045))
  // der Hang: Reihen frisch gepflanzter Bäume mit Stützen, rechts schon dichter Wald
  add(out, 'far', `M${f(W * 0.25)} ${f(y0)} C${f(W * 0.4)} ${f(y0 - H * 0.12)} ${f(W * 0.6)} ${f(y0 - H * 0.16)} ${f(W * 0.8)} ${f(y0 - H * 0.14)} C${f(W * 0.9)} ${f(y0 - H * 0.12)} ${f(W)} ${f(y0 - H * 0.1)} ${f(W + 20)} ${f(y0 - H * 0.08)} V${f(y0)} Z`)
  let trunks = ''
  let crowns = ''
  let stakes = ''
  let forest = ''
  const slope = (x: number) => (x < W * 0.8 ? y0 - H * 0.16 * Math.min(1, (x - W * 0.25) / (W * 0.45)) : y0 - H * 0.14)
  // zwei Hügel sind in Terrassen gelegt (梯田式), der hintere kleiner: jede Stufe folgt der Höhenlinie und biegt sich
  // vorn zum Betrachter, vorn eine dunkle Stützmauer aus Bruchstein mit heller Kante, die zu den Enden hin ausläuft.
  // Auf jeder Stufe eine Reihe Setzlinge mit Stützen, die Reihen brechen ab und setzen versetzt wieder an
  for (const [hx, hw, hh] of [
    [between(c, W * 0.56), H * 1.5, H * 0.17],
    [between(c, W * 0.4), H * 2.1, H * 0.25],
  ]) {
    const height = (x: number) => {
      const t = (x - hx) / (hw / 2)
      return Math.abs(t) >= 1 ? 0 : hh * Math.pow(Math.cos((t * Math.PI) / 2), 1.4)
    }
    let mound = ''
    for (let x = hx - hw / 2; x <= hx + hw / 2 + 0.1; x += hw / 40) mound += `${mound ? 'L' : 'M'}${f(x)} ${f(y0 - height(x))}`
    add(out, 'mid', mound + 'Z')
    let risers = ''
    let lips = ''
    let stones = ''
    const n = Math.round(hh / (H * 0.035))
    const rows: [number, number, number][] = []
    for (let i = n - 1; i >= 0; i--) {
      const L = (hh * (i + 0.45)) / n
      // Ausdehnung der Stufe: wo der Hügel mindestens so hoch ist
      const half = (hw / 2) * (Math.acos(Math.pow(L / hh, 1 / 1.4)) / (Math.PI / 2))
      const xs = hx - half + H * 0.02
      const xe = hx + half - H * 0.02
      if (xe - xs < H * 0.12) continue
      const ey = (x: number) => y0 - L + H * 0.012 * (1 - Math.pow((2 * (x - hx)) / (xe - xs), 2))
      const rh = (x: number) => H * 0.014 * Math.pow(Math.max(0, Math.sin((Math.PI * (x - xs)) / (xe - xs))), 0.35)
      rows.push([xs, xe, L])
      let top = ''
      let bot = ''
      let lip = ''
      let lipB = ''
      const step = (xe - xs) / 16
      for (let x = xs; x <= xe + 0.1; x += step) {
        top += `${top ? 'L' : 'M'}${f(x)} ${f(ey(x))}`
        bot = `L${f(x)} ${f(ey(x) + rh(x))}` + bot
        lip += `${lip ? 'L' : 'M'}${f(x)} ${f(ey(x) - 1)}`
        lipB = `L${f(x)} ${f(ey(x) + 0.6)}` + lipB
      }
      risers += top + bot + 'Z'
      lips += lip + lipB + 'Z'
      for (let x = xs + 5; x < xe - 5; x += 6 + r() * 7) if (rh(x) > 3) stones += `M${f(x)} ${f(ey(x) + rh(x) * 0.2)} v${f(rh(x) * 0.6)}`
      const sc = hh / (H * 0.25)
      for (let x = xs + H * 0.03 + r() * H * 0.04; x < xe - H * 0.03; ) {
        const m = 3 + Math.floor(r() * 5)
        for (let k = 0; k < m && x < xe - H * 0.03; k++, x += H * (0.06 + r() * 0.015) * sc) {
          const yt = youngTree(x, ey(x) - H * 0.003, H * (0.055 + r() * 0.02) * sc, r)
          trunks += yt.trunk
          crowns += yt.crown
          stakes += yt.stakes
        }
        x += H * (0.1 + r() * 0.16)
      }
    }
    add(out, 'arch', risers)
    add(out, 'farline', stones)
    add(out, 'wall', lips)
  }
  let pads = ''
  for (const [dy, sc] of [
    [0.0, 0.85],
    [0.035, 1],
  ])
    for (let x = W * 0.62 + r() * 20; x < W + 10; x += H * (0.05 + r() * 0.04)) {
      const yy = slope(x) + H * dy + r() * H * 0.015
      const k = r()
      if (k < 0.2) {
        const p = pine(x, yy, H * (0.12 + r() * 0.05) * sc, r, r() < 0.5 ? 1 : -1)
        trunks += p.trunk
        pads += p.pads
      } else {
        const p = k < 0.6 ? poplar(x, yy, H * (0.14 + r() * 0.08) * sc, r) : summerTree(x, yy, H * (0.11 + r() * 0.06) * sc, r)
        trunks += p.trunk
        forest += p.crown
      }
    }
  add(out, 'ink', trunks)
  add(out, 'twig', stakes)
  add(out, 'leaf', forest)
  add(out, 'inkfill', crowns + pads)
  // Helfer mit roten Fahnen am Hang
  let flags = ''
  let poles = ''
  for (let x = W * 0.38 + r() * 40, q = 0; x < W * 0.6 && q < 2; x += H * (1.2 + r() * 0.8), q++) {
    const yy = slope(x)
    poles += `M${f(x)} ${f(yy)} V${f(yy - H * 0.1)}`
    flags += `M${f(x)} ${f(yy - H * 0.1)} l${f(H * 0.05)} ${f(H * 0.015)} l${f(-H * 0.05)} ${f(H * 0.015)} Z`
    const p = figure(x + H * 0.03, yy + H * 0.015, H * 0.08, -1, 'schieb')
    poles += p.body
  }
  add(out, 'ink', poles)
  add(out, 'accent', flags)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [2, 4])
    if (k === 4) {
      // Kinder sammeln Müll mit Zange und Sack
      const hand = person(c, x - H * 0.04, H * 0.09, 1, 'schieb')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + H * 0.05)} ${f(H * 0.972)}`)
      const h2 = person(c, x + H * 0.06, H * 0.1, -1, 'trag')
      add(out, 'arch', `M${f(h2.x - H * 0.02)} ${f(h2.y)} q${f(-H * 0.02)} ${f(H * 0.05)} ${f(H * 0.01)} ${f(H * 0.05)} q${f(H * 0.03)} 0 ${f(H * 0.01)} ${f(-H * 0.05)} Z`)
    } else if (k === 0) {
      const bins = sortingBins(x - H * 0.1, H * 0.975, H * 0.18)
      add(out, 'leaf', bins[0])
      add(out, 'accent', bins[1])
      add(out, 'roof', bins[2])
      add(out, 'glow', bins[3])
      const hand = person(c, x + H * 0.12, H * 0.12, -1, 'trag')
      add(out, 'roof', rect(hand.x - H * 0.03, hand.y - H * 0.01, H * 0.03, H * 0.03))
    } else if (k === 1) {
      planter(c, x - H * 0.05, H * 0.12, 1)
      const yt = youngTree(x + H * 0.04, H * 0.975, H * 0.12, r)
      add(out, 'ink', yt.trunk + yt.stakes)
      add(out, 'leaf', yt.crown)
    } else if (k === 2) {
      // eigene Einkaufstasche statt Plastiktüte
      const hand = person(c, x, H * 0.12, 1, 'geh')
      add(out, 'leaf', `M${f(hand.x - H * 0.02)} ${f(hand.y)} h${f(H * 0.04)} l-2 ${f(H * 0.04)} h${f(-H * 0.04 + 4)} Z`)
      add(out, 'ink', `M${f(hand.x - H * 0.012)} ${f(hand.y)} q${f(H * 0.012)} ${f(-H * 0.02)} ${f(H * 0.024)} 0`)
    } else {
      // Gießkanne
      const hand = person(c, x, H * 0.12, -1, 'trag')
      add(out, 'roof', rect(hand.x - H * 0.04, hand.y, H * 0.035, H * 0.03) + `M${f(hand.x - H * 0.04)} ${f(hand.y + H * 0.01)} l${f(-H * 0.03)} ${f(-H * 0.02)}`)
    }
  })
  edgeTrees(c, (x, h, d) => {
    const p = poplar(x, H * 0.975, h, r)
    add(out, 'ink', p.trunk)
    add(out, 'leaf', p.crown)
  })
}

/**
 * Alte Fabrikhalle mit Sägezahndach (wie im Kunstviertel 798): Backsteinwand mit hohen Fenstern und Lagen, die
 * steilen Seiten der Zähne sind verglaste Oberlichter; Boden bei y
 */
function sawtoothHall(
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  kind = 0,
  look = 0,
): { body: string; glass: string; win: string; brick: string } {
  // `kind` 0 gerade Sägezähne, 1 Bauhaus-Bögen wie im Werk 798; `look` wechselt das Fensterbild der Wand: Paare, ein
  // breites Fenster, drei schmale, Rundfenster über einer Tür
  let body = `M${f(x)} ${f(y)} V${f(y - h)}`
  let glass = ''
  let win = ''
  let brick = ''
  const tw = w / n
  for (let k = 0; k < n; k++) {
    const tx = x + k * tw
    const px = tx + tw * 0.78
    const py = y - h - tw * 0.6
    if (kind === 1) {
      body += ` Q${f(tx + tw * 0.25)} ${f(py - tw * 0.05)} ${f(px)} ${f(py)} V${f(y - h)}`
      glass += `M${f(px - tw * 0.02)} ${f(py + tw * 0.06)} Q${f(px - tw * 0.18)} ${f(py + tw * 0.08)} ${f(px - tw * 0.3)} ${f(py + tw * 0.3)} V${f(y - h - 1)} H${f(px - tw * 0.02)} Z`
    } else {
      body += ` L${f(px)} ${f(py)} V${f(y - h)}`
      glass += `M${f(px - tw * 0.03)} ${f(py + tw * 0.08)} L${f(px - tw * 0.24)} ${f(py + tw * 0.27)} V${f(y - h - 1)} H${f(px - tw * 0.03)} Z`
    }
    if (look === 0) win += rect(tx + tw * 0.2, y - h * 0.78, tw * 0.22, h * 0.56) + rect(tx + tw * 0.58, y - h * 0.78, tw * 0.22, h * 0.56)
    else if (look === 1) win += rect(tx + tw * 0.12, y - h * 0.72, tw * 0.76, h * 0.34)
    else if (look === 2) for (const q of [0.18, 0.43, 0.68]) win += rect(tx + tw * q, y - h * 0.84, tw * 0.14, h * 0.5)
    else win += k % 2 ? circle(tx + tw / 2, y - h * 0.62, tw * 0.16) : rect(tx + tw * 0.3, y - h * 0.62, tw * 0.4, h * 0.62)
  }
  body += ` H${f(x + w)} V${f(y)} Z`
  for (let ly = y - h * 0.12; ly > y - h; ly -= h * 0.16) brick += `M${f(x + 2)} ${f(ly)} H${f(x + w - 2)}`
  return { body, glass, win, brick }
}

/** Café-Sonnenschirm mit Tischchen und zwei Hockern, Boden bei y */
function cafeTable(x: number, y: number, s: number): { pole: string; shade: string; table: string } {
  const pole = `M${f(x)} ${f(y)} V${f(y - s)}`
  const shade = `M${f(x - s * 0.45)} ${f(y - s * 0.82)} L${f(x)} ${f(y - s * 1.02)} L${f(x + s * 0.45)} ${f(y - s * 0.82)} Z`
  const table = rect(x - s * 0.2, y - s * 0.38, s * 0.4, s * 0.04) + rect(x - s * 0.38, y - s * 0.22, s * 0.1, s * 0.22) + rect(x + s * 0.28, y - s * 0.22, s * 0.1, s * 0.22)
  return { pole, shade, table }
}

/**
 * HSK 4, Unser Podcast: Kunstviertel im Mai in alten Fabriken mit Sägezahndächern, hohem Schornstein und Rohren über der
 * Straße, bunte Wandbilder, Cafés; unten wird gefilmt, fotografiert, aufgenommen
 */
function kunstviertel(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.55 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // hinten blass weitere Fabrikdächer und der hohe Schornstein des alten Elektronikwerks, das einzige hohe Ding im Bild
  let back = ''
  for (let x = -20 + r() * 40; x < W + 20; x += H * (0.3 + r() * 0.4)) {
    const n = 2 + Math.floor(r() * 3)
    const tw = H * 0.05
    const hb = H * (0.05 + r() * 0.03)
    back += `M${f(x)} ${f(y0)} V${f(y0 - hb)}`
    for (let k = 0; k < n; k++) back += ` L${f(x + k * tw + tw * 0.75)} ${f(y0 - hb - tw * 0.5)} V${f(y0 - hb)}`
    back += ` H${f(x + n * tw)} V${f(y0)} Z`
  }
  const cx = between(c, W * 0.62)
  back += `M${f(cx - H * 0.026)} ${f(y0)} L${f(cx - H * 0.013)} ${f(y0 - H * 0.38)} H${f(cx + H * 0.013)} L${f(cx + H * 0.026)} ${f(y0)} Z`
  add(out, 'far', back)
  add(out, 'wall', rect(cx - H * 0.016, y0 - H * 0.33, H * 0.032, H * 0.012) + rect(cx - H * 0.018, y0 - H * 0.29, H * 0.036, H * 0.012))
  // vorn Gruppen dicht stehender Fabrikbauten: Sägezahnhallen, hohes Backsteinhaus mit Bogenfenstern und roter Losung
  // aus der Fabrikzeit, Galerie im Glaswürfel; Rohre auf Stützen verbinden die Hallen einer Gruppe
  const hall = { body: '', glass: '', win: '', brick: '' }
  let murals = ''
  let murals2 = ''
  let murals3 = ''
  let slogans = ''
  let pipes = ''
  let cube = ''
  let mull = ''
  let visitors = ''
  let trees = ''
  let crowns = ''
  const gaps: number[] = []
  let gi = Math.floor(r() * 3)
  let hk = Math.floor(r() * 8)
  let boxes = ''
  let boxes2 = ''
  let boxes3 = ''
  let ribs = ''
  // Gruppen aus zwei bis vier Bauten, die Arten gemischt: Sägezahnhalle (gerade oder Bauhaus-Bögen, Fenster je anders),
  // Backsteinhaus (Giebel oder flach, mal mit langer, mal mit kurzer Losung), Galerie im Glaswürfel, Café aus gestapelten
  // Containern, alter Wasserturm
  for (let x = -H * 0.1 + r() * H * 0.15; x < W + H * 0.1; gi++) {
    const n = 2 + Math.floor(r() * 3)
    const pool = [0, 1, 0, 2, 3, 1, 4, 0]
    let prev = -1
    for (let i = 0; i < n; i++) {
      let kind = pool[Math.floor(r() * pool.length)]
      if (kind === prev) kind = kind === 0 ? 1 : 0
      prev = kind
      let w: number
      let h: number
      if (kind === 0) {
        const t = 2 + Math.floor(r() * 4)
        w = H * (0.06 + r() * 0.03) * t
        h = H * (0.08 + r() * 0.05)
        const sh = sawtoothHall(x, y0, w, h, t, hk % 2, (hk >> 1) % 4)
        hk++
        hall.body += sh.body
        hall.glass += sh.glass
        hall.win += sh.win
        hall.brick += sh.brick
        // Wandbild auf der Hallenwand, jedes anders: Gesicht im Kreis, Farbstreifen, Berge
        const mt = (gi + i) % 3
        const mx = x + w * (0.2 + r() * 0.3)
        const mh = h * 0.7
        if (r() < 0.6) {
          if (mt === 0) {
            murals += circle(mx + mh * 0.4, y0 - mh * 0.6, mh * 0.36)
            murals2 += circle(mx + mh * 0.4, y0 - mh * 0.6, mh * 0.2)
            murals3 += rect(mx + mh * 0.26, y0 - mh * 0.68, mh * 0.08, mh * 0.08) + rect(mx + mh * 0.46, y0 - mh * 0.68, mh * 0.08, mh * 0.08)
          } else if (mt === 1) {
            murals += rect(mx, y0 - mh, mh * 0.22, mh * 0.85)
            murals2 += rect(mx + mh * 0.22, y0 - mh, mh * 0.22, mh * 0.85)
            murals3 += rect(mx + mh * 0.44, y0 - mh, mh * 0.22, mh * 0.85)
          } else {
            murals2 += `M${f(mx)} ${f(y0 - mh * 0.15)} l${f(mh * 0.4)} ${f(-mh * 0.7)} l${f(mh * 0.4)} ${f(mh * 0.7)} Z`
            murals += `M${f(mx + mh * 0.5)} ${f(y0 - mh * 0.15)} l${f(mh * 0.3)} ${f(-mh * 0.5)} l${f(mh * 0.3)} ${f(mh * 0.5)} Z`
            murals3 += circle(mx + mh * 0.9, y0 - mh * 0.8, mh * 0.1)
          }
        }
      } else if (kind === 1) {
        w = H * (0.12 + r() * 0.12)
        h = H * (0.14 + r() * 0.09)
        const gable = r() < 0.55
        hall.body += rect(x, y0 - h, w, h)
        if (gable) hall.body += `M${f(x - 2)} ${f(y0 - h)} L${f(x + w / 2)} ${f(y0 - h - H * (0.03 + r() * 0.03))} L${f(x + w + 2)} ${f(y0 - h)} Z`
        else hall.body += rect(x - 2, y0 - h - H * 0.01, w + 4, H * 0.01)
        const rows = Math.max(1, Math.round(h / (H * 0.075)))
        const cols = Math.max(2, Math.round(w / (H * 0.045)))
        const arched = r() < 0.6
        for (let row = 0; row < rows; row++)
          for (let q = 0; q < cols; q++) {
            const fw = (w / cols) * (arched ? 0.5 : 0.36)
            const fx = x + (w / cols) * (q + 0.5) - fw / 2
            const fb = y0 - h * 0.1 - (row * h * 0.82) / rows
            const fh2 = (h * 0.82) / rows - h * 0.12
            if (arched) hall.win += `M${f(fx)} ${f(fb)} V${f(fb - fh2 + fw / 2)} a${f(fw / 2)} ${f(fw / 2)} 0 0 1 ${f(fw)} 0 V${f(fb)} Z`
            else hall.win += rect(fx, fb - fh2, fw, fh2)
          }
        for (let ly = y0 - h * 0.1; ly > y0 - h; ly -= h * 0.1) hall.brick += `M${f(x + 2)} ${f(ly)} H${f(x + w - 2)}`
        // rote Losung aus der Fabrikzeit: mal lang unter dem Dach, mal als senkrechtes Schild an der Ecke, mal keine
        const sl = r()
        if (sl < 0.4) {
          const nq = 3 + Math.floor(r() * 4)
          for (let q = 0; q < nq; q++) slogans += rect(x + w * 0.08 + (q * w * 0.84) / nq, y0 - h * 0.97, (w * 0.84) / nq - 1.5, H * 0.016)
        } else if (sl < 0.7) for (let q = 0; q < 4; q++) slogans += rect(x + w + 1, y0 - h * 0.9 + q * H * 0.02, H * 0.016, H * 0.017)
      } else if (kind === 2) {
        // Galerie im Glaswürfel mit Sprossen, drinnen Besucher vor Bildern
        w = H * (0.13 + r() * 0.06)
        h = H * (0.1 + r() * 0.04)
        cube += rect(x, y0 - h, w, h)
        hall.body += rect(x - 2, y0 - h - H * 0.012, w + 4, H * 0.012)
        const nm = 3 + Math.floor(r() * 3)
        for (let mx = x + w / nm; mx < x + w - 1; mx += w / nm) mull += `M${f(mx)} ${f(y0 - h)} V${f(y0)}`
        mull += `M${f(x)} ${f(y0 - h * 0.55)} H${f(x + w)}`
        murals += rect(x + w * 0.08, y0 - h * 0.48, w * 0.12, h * 0.16)
        murals3 += rect(x + w * 0.58, y0 - h * 0.48, w * 0.14, h * 0.18)
        for (const px of [0.35, 0.48, 0.82]) visitors += circle(x + w * px, y0 - h * 0.36, H * 0.007) + rect(x + w * px - H * 0.005, y0 - h * 0.31, H * 0.01, h * 0.31)
      } else if (kind === 3) {
        // Café aus Containern, versetzt gestapelt, mit Wellblech-Rippen und einer Außentreppe
        const cw = H * (0.1 + r() * 0.03)
        const ch = H * 0.04
        w = cw * 1.4
        h = ch * 2
        const tones = [r() < 0.5 ? 0 : 1, 2]
        const put = (bx: number, by: number, q: number) => {
          const d = rect(bx, by - ch, cw, ch)
          if (q === 0) boxes += d
          else if (q === 1) boxes2 += d
          else boxes3 += d
          for (let rx = bx + cw * 0.06; rx < bx + cw * 0.95; rx += cw * 0.06) ribs += `M${f(rx)} ${f(by - ch + 1)} V${f(by - 1)}`
        }
        put(x, y0, tones[0])
        put(x + cw * 0.4, y0 - ch, tones[1])
        visitors += `M${f(x + cw)} ${f(y0)} L${f(x + cw * 1.35)} ${f(y0 - ch)} h${f(H * 0.004)} L${f(x + cw + H * 0.004)} ${f(y0)} Z`
      } else {
        // alter Wasserturm: Kessel auf vier Stützen
        w = H * 0.08
        h = H * (0.2 + r() * 0.04)
        hall.body += rect(x + w * 0.1, y0 - h, w * 0.8, h * 0.28) + `M${f(x + w * 0.05)} ${f(y0 - h)} L${f(x + w / 2)} ${f(y0 - h - H * 0.03)} L${f(x + w * 0.95)} ${f(y0 - h)} Z`
        pipes += `M${f(x + w * 0.2)} ${f(y0)} L${f(x + w * 0.25)} ${f(y0 - h * 0.72)} H${f(x + w * 0.75)} L${f(x + w * 0.8)} ${f(y0)} h${f(-H * 0.005)} L${f(x + w * 0.745)} ${f(y0 - h * 0.7)} H${f(x + w * 0.255)} L${f(x + w * 0.2 + H * 0.005)} ${f(y0)} Z`
        hall.brick += `M${f(x + w * 0.22)} ${f(y0 - h * 0.2)} L${f(x + w * 0.78)} ${f(y0 - h * 0.5)} M${f(x + w * 0.78)} ${f(y0 - h * 0.2)} L${f(x + w * 0.22)} ${f(y0 - h * 0.5)}`
        hall.win += rect(x + w * 0.2, y0 - h * 0.9, w * 0.6, h * 0.03)
      }
      // Rohr auf zwei Stützen zur nächsten Halle der Gruppe
      if (i < n - 1 && r() < 0.45) {
        const py = y0 - H * (0.07 + r() * 0.04)
        const gx = x + w
        const gw = H * 0.05
        pipes += rect(gx - H * 0.02, py, gw + H * 0.04, H * 0.01) + rect(gx - H * 0.02, py + H * 0.016, gw + H * 0.04, H * 0.007)
        pipes += rect(gx + gw * 0.15, py, H * 0.006, y0 - py) + rect(gx + gw * 0.75, py, H * 0.006, y0 - py)
        x += w + gw
      } else x += w + (i < n - 1 ? H * (0.004 + r() * 0.02) : 0)
    }
    const gap = H * (0.22 + r() * 0.26)
    gaps.push(x + gap / 2)
    x += gap
  }
  add(out, 'arch-far', hall.body + pipes)
  add(out, 'farline', hall.brick)
  add(out, 'wall', hall.win + hall.glass)
  add(out, 'glow', cube)
  add(out, 'farline', mull)
  add(out, 'inkfill', visitors)
  add(out, 'accent', murals + slogans + boxes)
  add(out, 'roof', boxes2)
  add(out, 'glow', boxes3)
  add(out, 'farline', ribs)
  add(out, 'blossom', murals2)
  add(out, 'leaf', murals3)
  // in den Lücken Pappeln oder ein Sommerbaum mit Café darunter
  gaps.forEach((gx, g) => {
    if (gx < 30 || gx > W - 30) return
    if (g % 2) {
      const p = summerTree(gx, y0 + H * 0.02, H * (0.16 + r() * 0.06), r)
      trees += p.trunk
      crowns += p.crown
    } else
      for (let q = 0; q < 2 + (g % 3 === 0 ? 1 : 0); q++) {
        const p = poplar(gx + (q - 0.5) * H * 0.06, y0 + H * 0.02, H * (0.18 + r() * 0.08), r)
        trees += p.trunk
        crowns += p.crown
      }
  })
  add(out, 'ink', trees)
  add(out, 'leaf', crowns)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const q = lowOrder(i, [0, 1, 4, 2, 3, 5], [3, 4])
    if (q === 4) {
      // Malerin an der Staffelei
      const hand = person(c, x + H * 0.05, H * 0.12, -1, 'steh')
      add(out, 'ink', `M${f(x - H * 0.06)} ${f(H * 0.975)} L${f(x - H * 0.03)} ${f(H * 0.85)} L${f(x)} ${f(H * 0.975)} M${f(x - H * 0.03)} ${f(H * 0.85)} V${f(H * 0.975)}`)
      add(out, 'wall', rect(x - H * 0.065, H * 0.84, H * 0.07, H * 0.06))
      add(out, 'blossom', circle(x - H * 0.04, H * 0.87, H * 0.012))
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.02)} ${f(-H * 0.015)}`)
    } else if (q === 5) {
      // roter Stahlring als Skulptur auf einem Sockel, Besucher davor
      add(out, 'accent', `M${f(x - H * 0.055)} ${f(H * 0.895)} a${f(H * 0.055)} ${f(H * 0.055)} 0 1 0 ${f(H * 0.11)} 0 a${f(H * 0.055)} ${f(H * 0.055)} 0 1 0 ${f(-H * 0.11)} 0 Z M${f(x - H * 0.035)} ${f(H * 0.895)} a${f(H * 0.035)} ${f(H * 0.035)} 0 1 1 ${f(H * 0.07)} 0 a${f(H * 0.035)} ${f(H * 0.035)} 0 1 1 ${f(-H * 0.07)} 0 Z`)
      add(out, 'roof', rect(x - H * 0.04, H * 0.95, H * 0.08, H * 0.025))
      person(c, x + H * 0.1, H * 0.11, -1, 'schau')
    } else if (q === 0) {
      const ct = cafeTable(x, H * 0.975, H * 0.2)
      add(out, 'ink', ct.pole)
      add(out, 'accent', ct.shade)
      add(out, 'roof', ct.table)
      person(c, x - H * 0.06, H * 0.1, 1, 'sitz')
    } else if (q === 1) {
      // Aufnahme: Mikrofon auf dem Ständer, zwei Sprecher
      add(out, 'ink', `M${f(x)} ${f(H * 0.975)} V${f(H * 0.88)} l${f(-H * 0.01)} ${f(-H * 0.02)}`)
      add(out, 'inkfill', `M${f(x - H * 0.018)} ${f(H * 0.85)} a${f(H * 0.009)} ${f(H * 0.014)} 0 0 1 ${f(H * 0.018)} 0 v${f(H * 0.012)} a${f(H * 0.009)} ${f(H * 0.009)} 0 0 1 ${f(-H * 0.018)} 0 Z`)
      person(c, x - H * 0.07, H * 0.12, 1, 'steh')
      person(c, x + H * 0.07, H * 0.12, -1, 'steh')
    } else if (q === 2) {
      // Fotos fürs Netz
      const hand = person(c, x, H * 0.12, 1, 'schau')
      add(out, 'roof', rect(hand.x - 1, hand.y - H * 0.02, H * 0.015, H * 0.025))
      person(c, x + H * 0.1, H * 0.12, -1, 'jubel')
    } else {
      cyclist(c, x, H * 0.12, i % 2 ? 1 : -1)
    }
  })
}

/** Laubbaum im Mai: Stamm und eine Krone aus drei runden Ballen */
function summerTree(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
  const trunk = `M${f(x)} ${f(y)} V${f(y - h * 0.55)}`
  let crown = ''
  for (let k = 0; k < 3; k++) crown += circle(x + (k - 1) * h * 0.18, y - h * (0.62 + (k === 1 ? 0.18 : 0)) + (r() - 0.5) * 3, h * (0.2 + r() * 0.06))
  return { trunk, crown }
}

/** Glyzinie (紫藤) an einer Pergola: Balken auf Pfosten, lange lila Trauben hängen herab; Boden bei y */
function wisteria(x0: number, x1: number, y: number, h: number, r: () => number): { frame: string; racemes: string } {
  let frame = `M${f(x0)} ${f(y - h)} H${f(x1)}`
  for (let x = x0 + h * 0.1; x < x1; x += h * 0.8) frame += `M${f(x)} ${f(y)} V${f(y - h)}`
  frame += `M${f(x1 - h * 0.1)} ${f(y)} V${f(y - h)}`
  let racemes = ''
  for (let x = x0; x < x1; x += h * (0.07 + r() * 0.06)) {
    const len = h * (0.18 + r() * 0.25)
    const w = h * 0.045
    racemes += `M${f(x - w)} ${f(y - h)} Q${f(x - w * 0.8)} ${f(y - h + len * 0.6)} ${f(x)} ${f(y - h + len)} Q${f(x + w * 0.8)} ${f(y - h + len * 0.6)} ${f(x + w)} ${f(y - h)} Z`
  }
  return { frame, racemes }
}

/** Pfingstrosenstrauch (牡丹): Blätterbusch mit großen runden Blüten, Boden bei y */
function peony(x: number, y: number, s: number, r: () => number): { leaves: string; flowers: string; flowers2: string } {
  const leaves = `M${f(x - s * 0.6)} ${f(y)} Q${f(x - s * 0.6)} ${f(y - s * 0.6)} ${f(x)} ${f(y - s * 0.6)} Q${f(x + s * 0.6)} ${f(y - s * 0.6)} ${f(x + s * 0.6)} ${f(y)} Z`
  let flowers = ''
  let flowers2 = ''
  for (let k = 0; k < 4; k++) {
    const fx = x + (k - 1.5) * s * 0.32 + (r() - 0.5) * s * 0.1
    const fy = y - s * (0.5 + r() * 0.2)
    const rr = s * (0.14 + r() * 0.05)
    const d = circle(fx, fy, rr) + circle(fx - rr * 0.6, fy + rr * 0.2, rr * 0.6) + circle(fx + rr * 0.6, fy + rr * 0.2, rr * 0.6)
    if (k % 2) flowers2 += d
    else flowers += d
  }
  return { leaves, flowers, flowers2 }
}

/** Moderne Bibliothek: breiter Bau, vorn eine Glaswand mit Regalen und Lesern, ein Vordach; Boden bei y */
function libraryHall(cx: number, y: number, w: number, h: number): { body: string; glass: string; shelves: string; readers: string; canopy: string } {
  const body = rect(cx - w / 2, y - h, w, h) + rect(cx - w * 0.3, y - h - h * 0.15, w * 0.6, h * 0.15)
  const glass = rect(cx - w * 0.44, y - h * 0.82, w * 0.88, h * 0.72)
  let shelves = ''
  for (let k = 1; k < 5; k++) shelves += `M${f(cx - w * 0.42)} ${f(y - h * 0.82 + (k * h * 0.72) / 5)} H${f(cx + w * 0.42)}`
  for (let k = 1; k < 8; k++) shelves += `M${f(cx - w * 0.44 + (k * w * 0.88) / 8)} ${f(y - h * 0.82)} V${f(y - h * 0.1)}`
  let readers = ''
  for (let k = 0; k < 6; k++) readers += circle(cx - w * 0.38 + k * w * 0.15, y - h * 0.32, h * 0.04) + rect(cx - w * 0.41 + k * w * 0.15, y - h * 0.26, w * 0.06, h * 0.03)
  const canopy = rect(cx - w * 0.52, y - h - h * 0.04, w * 1.04, h * 0.05)
  return { body, glass, shelves, readers, canopy }
}

/**
 * HSK 4, Kurz vor der Prüfung: Maiabend an der Bibliothek, Glyzinien hängen an der Pergola, Pfingstrosen blühen; hinter
 * der Glaswand lernen alle. Unten Studierende mit Büchern, eine Bank unter Lampen
 */
function lesesaal(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.55)} H-20 Z`)
  add(out, 'moon', circle(W * 0.85, H * 0.14, H * 0.035))
  let stars = ''
  for (let k = 0; k < W / 60; k++) {
    const x = W * 0.45 + r() * W * 0.55
    stars += circle(x, H * (0.03 + r() * 0.22), 0.9)
  }
  add(out, 'star', stars)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const libs = [between(c, W * 0.2), between(c, W * 0.64)]
  // der Campus als Reihe in Gruppen: Lehrgebäude mit grauem Walmdach (大屋顶) und Wohnheime mit flachem Dach, abends
  // brennt in vielen Fenstern Licht; die Lücken gehören den Pergolen und Bäumen
  // jedes Haus mit eigenem Fensterbild: Lehrgebäude mit hohen Fenstern oder Fensterpaaren unter dem Walmdach, Wohnheime
  // mit Balkonplatten, Treppenhaus oder Raster, Labor mit Fensterbändern und Staffelgeschoss
  const campus = newTown()
  const gaps: number[] = []
  let gi0 = Math.floor(r() * 2)
  for (let x = -H * 0.1 + r() * 40; x < W + 20; gi0++) {
    const hit = libs.find((l) => x > l - H * 0.5 && x < l + H * 0.5)
    if (hit !== undefined) {
      x = hit + H * 0.52
      continue
    }
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n && !libs.some((l) => x + H * 0.3 > l - H * 0.5 && x < l + H * 0.5); k++) {
      const kind = (gi0 + k + Math.floor(r() * 2)) % 3
      if (kind === 0) {
        const w = H * (0.22 + r() * 0.14)
        const h = H * (0.08 + r() * 0.04)
        house(campus, x, y0, w, h, H, r, pick(r, ['hoch', 'paar', 'bogen'] as const), 'schwung', false, 0.35)
        x += w + H * 0.035
      } else if (kind === 1) {
        const w = H * (0.12 + r() * 0.1)
        const h = H * (0.12 + r() * 0.06)
        house(campus, x, y0, w, h, H, r, pick(r, ['balkon', 'treppe', 'raster'] as const), pick(r, ['flach', 'haus', 'ziegel'] as const), false, 0.45)
        x += w + H * 0.02
      } else {
        const w = H * (0.18 + r() * 0.08)
        const h = H * (0.09 + r() * 0.03)
        house(campus, x, y0, w, h, H, r, 'band', pick(r, ['staffel', 'pult', 'flach'] as const), false, 0.3)
        x += w + H * 0.02
      }
    }
    const gap = H * (0.25 + r() * 0.3)
    gaps.push(x + gap * 0.15)
    x += gap
  }
  drawTown(c, campus)
  // vorn die neue Bibliothek mit Glasfront, hinten das alte Bibliotheksgebäude mit grauem Walmdach und hellen Fenstern
  const lb = libraryHall(libs[0], y0, H * 0.7, H * 0.22)
  add(out, 'arch-far', lb.body)
  add(out, 'halo', lb.glass)
  add(out, 'inkfill', lb.readers)
  add(out, 'farline', lb.shelves)
  add(out, 'roof', lb.canopy)
  {
    const ox = libs[1]
    const ow = H * 0.7
    const oh = H * 0.13
    add(out, 'wall', rect(ox - ow * 0.55, y0 - H * 0.025, ow * 1.1, H * 0.025) + rect(ox - ow / 2, y0 - H * 0.025 - oh, ow, oh))
    add(out, 'roof', roof(ox, y0 - H * 0.025 - oh + H * 0.01, ow * 1.15, H * 0.08) + roof(ox, y0 - H * 0.025 - oh - H * 0.06, ow * 0.6, H * 0.06))
    let ow2 = ''
    for (let k = 0; k < 9; k++) ow2 += rect(ox - ow * 0.44 + k * ow * 0.1, y0 - H * 0.025 - oh * 0.8, ow * 0.06, oh * 0.5)
    add(out, 'glow', ow2)
    add(out, 'accent', rect(ox - ow * 0.06, y0 - H * 0.025 - oh * 0.8, ow * 0.12, oh * 0.8))
  }
  // in den Lücken abwechselnd Glyzinien-Pergolen (verschieden lang und hoch), Bambus und Schnurbäume, mal nichts
  let frames = ''
  let racemes = ''
  let stems = ''
  let bleaves = ''
  let st = ''
  let sc = ''
  let gi = Math.floor(r() * 3)
  for (const x of gaps) {
    gi++
    if (x < 30 || x > W - 60 || libs.some((l) => Math.abs(l - x) < H * 0.55)) continue
    const kind = gi % 3
    if (kind === 0) {
      const len = H * (0.25 + r() * 0.3)
      const wi = wisteria(x, x + len, y0 + H * 0.02, H * (0.09 + r() * 0.05), r)
      frames += wi.frame
      racemes += wi.racemes
    } else if (kind === 1) {
      const b = bamboo(x, y0 + H * 0.02, H * (0.16 + r() * 0.06), r)
      stems += b.stems
      bleaves += b.leaves
    } else {
      const n = 1 + Math.floor(r() * 2)
      for (let q = 0; q < n; q++) {
        const t = scholarTree(x + q * H * 0.14, y0 + H * 0.02, H * (0.14 + r() * 0.06), r)
        st += t.trunk
        sc += t.crown
      }
    }
  }
  add(out, 'ink', frames + st)
  add(out, 'leaf', sc)
  add(out, 'twig', stems)
  add(out, 'inkfill', bleaves)
  add(out, 'blossom', racemes)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [2, 4])
    if (k === 4) {
      // Fahrräder vor der Bibliothek, eins mit Korb voller Bücher
      add(out, 'ink', bicycle(x - H * 0.06, H * 0.975, H * 0.065) + bicycle(x + H * 0.04, H * 0.975, H * 0.07))
      add(out, 'roof', rect(x + H * 0.06, H * 0.975 - H * 0.05, H * 0.025, H * 0.016))
    } else if (k === 0) {
      const p = peony(x, H * 0.975, H * 0.14, r)
      add(out, 'leaf', p.leaves)
      add(out, 'blossom', p.flowers)
      add(out, 'accent', p.flowers2)
    } else if (k === 1) {
      // Lampe und Bank, jemand liest
      add(out, 'ink', bench(x - H * 0.08, H * 0.975, H * 0.16, H * 0.06))
      const hand = person(c, x - H * 0.02, H * 0.11, 1, 'sitz', H * 0.97)
      add(out, 'wall', rect(hand.x - 1, hand.y - H * 0.02, H * 0.03, H * 0.022))
      add(out, 'ink', `M${f(x + H * 0.1)} ${f(H * 0.975)} V${f(H * 0.8)}`)
      add(out, 'halo', circle(x + H * 0.1, H * 0.8, H * 0.05))
      add(out, 'glow', circle(x + H * 0.1, H * 0.8, H * 0.012))
    } else if (k === 2) {
      // mit Bücherstapel unterwegs
      const hand = person(c, x, H * 0.12, 1, 'trag')
      add(out, 'roof', rect(hand.x - H * 0.03, hand.y - H * 0.035, H * 0.035, H * 0.012) + rect(hand.x - H * 0.028, hand.y - H * 0.022, H * 0.032, H * 0.012))
      add(out, 'accent', rect(hand.x - H * 0.03, hand.y - H * 0.01, H * 0.035, H * 0.012))
    } else {
      // zwei lernen zusammen, eine macht der anderen Mut
      person(c, x - H * 0.04, H * 0.12, 1, 'steh')
      person(c, x + H * 0.04, H * 0.12, -1, 'jubel')
    }
  })
}

/**
 * Halle der Kaiserlichen Akademie (辟雍) im Guozijian: quadratische Halle mit doppeltem gelbem Dach und goldenem Knauf,
 * ringsum ein runder Graben mit weißer Brüstung; Boden bei y, Breite w
 */
function biyong(cx: number, y: number, w: number, h: number): { moat: string; rail: string; body: string; cols: string; roofs: string; knob: string } {
  const moat = `M${f(cx - w * 0.85)} ${f(y)} Q${f(cx)} ${f(y + h * 0.18)} ${f(cx + w * 0.85)} ${f(y)} Q${f(cx)} ${f(y - h * 0.08)} ${f(cx - w * 0.85)} ${f(y)} Z`
  let rail = `M${f(cx - w * 0.85)} ${f(y - h * 0.04)} Q${f(cx)} ${f(y - h * 0.12)} ${f(cx + w * 0.85)} ${f(y - h * 0.04)}`
  for (let k = -6; k <= 6; k++) rail += `M${f(cx + (k * w * 0.8) / 6)} ${f(y - h * 0.04 - h * 0.08 * (1 - (k * k) / 40))} v${f(h * 0.04)}`
  const bh = h * 0.36
  const top = y - h * 0.08
  const body = rect(cx - w * 0.36, top - bh, w * 0.72, bh)
  let cols = ''
  for (let k = 0; k <= 6; k++) cols += rect(cx - w * 0.35 + (k * w * 0.68) / 6, top - bh, w * 0.02, bh)
  const r1 = top - bh
  const roofs = roof(cx, r1 + h * 0.02, w * 1.0, h * 0.16) + rect(cx - w * 0.22, r1 - h * 0.2, w * 0.44, h * 0.07) + `M${f(cx - w * 0.38)} ${f(r1 - h * 0.12)} L${f(cx)} ${f(r1 - h * 0.5)} L${f(cx + w * 0.38)} ${f(r1 - h * 0.12)} Q${f(cx)} ${f(r1 - h * 0.08)} ${f(cx - w * 0.38)} ${f(r1 - h * 0.12)} Z`
  const knob = circle(cx, r1 - h * 0.52, h * 0.04)
  return { moat, rail, body, cols, roofs, knob }
}

/** Glasiertes Ehrentor (琉璃牌坊) mit drei Bögen: Wand in Rot, Bogenrahmen hell, gelbe Dächer; Boden bei y */
function glazedArch(cx: number, y: number, w: number, h: number): { wall: string; holes: string; roofs: string; trim: string } {
  const wall = rect(cx - w / 2, y - h * 0.7, w, h * 0.7)
  let holes = ''
  for (const k of [-1, 0, 1]) {
    const ax = cx + k * w * 0.32
    const aw = k ? w * 0.16 : w * 0.22
    holes += `M${f(ax - aw / 2)} ${f(y)} V${f(y - h * 0.32)} A${f(aw / 2)} ${f(aw / 2)} 0 0 1 ${f(ax + aw / 2)} ${f(y - h * 0.32)} V${f(y)} Z`
  }
  const roofs = roof(cx, y - h * 0.7, w * 1.08, h * 0.14) + roof(cx, y - h * 0.82, w * 0.5, h * 0.18) + roof(cx - w * 0.34, y - h * 0.78, w * 0.3, h * 0.12) + roof(cx + w * 0.34, y - h * 0.78, w * 0.3, h * 0.12)
  const trim = rect(cx - w / 2, y - h * 0.48, w, h * 0.04)
  return { wall, holes, roofs, trim }
}

/** Steintafel auf einer Schildkröte (碑): Sockel, hohe Tafel mit gerundetem Kopf; Boden bei y */
function stele(x: number, y: number, h: number): { stone: string; turtle: string } {
  const w = h * 0.3
  const stone = `M${f(x - w / 2)} ${f(y - h * 0.22)} V${f(y - h * 0.85)} Q${f(x)} ${f(y - h * 1.02)} ${f(x + w / 2)} ${f(y - h * 0.85)} V${f(y - h * 0.22)} Z`
  const turtle = `M${f(x - w * 0.9)} ${f(y)} Q${f(x - w * 0.8)} ${f(y - h * 0.26)} ${f(x)} ${f(y - h * 0.26)} Q${f(x + w * 0.8)} ${f(y - h * 0.26)} ${f(x + w * 0.9)} ${f(y)} Z` + circle(x + w * 1.0, y - h * 0.08, h * 0.05)
  return { stone, turtle }
}

/** Alte Zypresse (古柏): knorriger, gedrehter Stamm, Krone aus dunklen Ballen; Boden bei y */
function oldCypress(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
  const lean = (r() - 0.5) * h * 0.2
  const trunk =
    `M${f(x - h * 0.05)} ${f(y)} Q${f(x - h * 0.06 + lean)} ${f(y - h * 0.3)} ${f(x + lean * 0.6 - h * 0.02)} ${f(y - h * 0.55)} H${f(x + lean * 0.6 + h * 0.02)} Q${f(x + h * 0.03 + lean)} ${f(y - h * 0.3)} ${f(x + h * 0.05)} ${f(y)} Z`
  let crown = ''
  for (let k = 0; k < 6; k++) {
    const cx = x + lean * 0.6 + (r() - 0.5) * h * 0.4
    const cy = y - h * (0.55 + r() * 0.4)
    crown += `M${f(cx - h * 0.12)} ${f(cy)} q${f(h * 0.12)} ${f(-h * 0.16)} ${f(h * 0.24)} 0 q${f(-h * 0.12)} ${f(h * 0.07)} ${f(-h * 0.24)} 0 Z`
  }
  return { trunk, crown }
}

/**
 * HSK 4, Die Prüfung: Frühsommermorgen im Guozijian, der alten Kaiserlichen Akademie, wo früher geprüft wurde: Halle im
 * runden Graben, glasiertes Ehrentor, Reihen von Steintafeln mit den Namen der Bestandenen, uralte Zypressen; unten warten
 * Prüflinge mit Ausweis, Eltern mit Wasser
 */
function guozijian(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.12 + r() * 80, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.26, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const bx = between(c, W * 0.3)
  const ax = between(c, W * 0.7)
  // hinten graue Hofhäuser mit Dächern als Band
  let tiles = ''
  let walls = ''
  for (let x = -20 + r() * 30; x < W + 20; x += H * (0.22 + r() * 0.2)) {
    if (Math.abs(x - bx) < H * 0.5 || Math.abs(x - ax) < H * 0.35) continue
    const w = H * (0.18 + r() * 0.1)
    const h = H * 0.05
    walls += rect(x, y0 - h - H * 0.02, w, h)
    tiles += roof(x + w / 2, y0 - h - H * 0.016, w * 1.1, H * 0.045)
  }
  add(out, 'arch-far', walls)
  add(out, 'roof', tiles)
  const b = biyong(bx, y0, H * 0.48, H * 0.32)
  add(out, 'water', b.moat)
  add(out, 'ink', b.rail)
  add(out, 'accent', b.body)
  add(out, 'roof', b.cols)
  add(out, 'glow', b.roofs + b.knob)
  const ga = glazedArch(ax, y0, H * 0.5, H * 0.3)
  add(out, 'accent', ga.wall)
  add(out, 'wall', ga.holes + ga.trim)
  add(out, 'glow', ga.roofs)
  // Reihen von Steintafeln und Zypressen
  let stones = ''
  let turtles = ''
  let trunks = ''
  let crowns = ''
  let gallery = ''
  let galleryRoofs = ''
  let seg = Math.floor(r() * 2)
  for (let x = 30 + r() * 60; x < W - 20; ) {
    if (Math.abs(x - bx) < H * 0.5 || Math.abs(x - ax) < H * 0.35) {
      x += H * 0.2
      continue
    }
    if (seg++ % 2 === 0 && r() < 0.75) {
      // Tafeln unter einem langen Dach (碑廊), damit sie nicht wie Grabsteine wirken; jeder Gang verschieden lang,
      // mal mit einem Pavillon für eine große Tafel am Ende
      const n = 2 + Math.floor(r() * 5)
      const sp = H * (0.06 + r() * 0.02)
      for (let k = 0; k < n; k++) {
        const s = stele(x + k * sp, y0 + H * 0.02, H * (0.07 + r() * 0.03))
        stones += s.stone
        turtles += s.turtle
      }
      const co = corridor(x - H * 0.04, x + (n - 1) * sp + H * 0.04, y0 + H * 0.02, H * (0.11 + r() * 0.03))
      gallery += co.posts
      galleryRoofs += co.roofD
      x += (n - 1) * sp + H * 0.04
      if (r() < 0.5) {
        const px = x + H * 0.1
        const s = stele(px, y0 + H * 0.02, H * 0.13)
        stones += s.stone
        turtles += s.turtle
        gallery += rect(px - H * 0.07, y0 + H * 0.02 - H * 0.17, 2, H * 0.17) + rect(px + H * 0.068, y0 + H * 0.02 - H * 0.17, 2, H * 0.17)
        galleryRoofs += roof(px, y0 + H * 0.02 - H * 0.17, H * 0.22, H * 0.06) + roof(px, y0 + H * 0.02 - H * 0.22, H * 0.15, H * 0.05)
        x += H * 0.2
      }
      x += H * (0.1 + r() * 0.2)
    } else {
      // Gruppe alter Zypressen, eine große in der Mitte, dazu kleine; mal eine einzelne
      const n = 1 + Math.floor(r() * 4)
      for (let k = 0; k < n; k++) {
        const big = k === Math.floor(n / 2)
        const t = oldCypress(x + k * H * (0.07 + r() * 0.05), y0 + H * (0.015 + r() * 0.015), H * (big ? 0.24 + r() * 0.08 : 0.13 + r() * 0.06), r)
        trunks += t.trunk
        crowns += t.crown
      }
      x += n * H * 0.1 + H * (0.1 + r() * 0.3)
    }
  }
  add(out, 'accent', gallery)
  add(out, 'wall', stones)
  add(out, 'roof', turtles + galleryRoofs)
  add(out, 'inkfill', trunks)
  add(out, 'leaf', crowns)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 4, 2, 3, 5], [2, 3])
    if (k === 4) {
      // Statue des Konfuzius auf einem Sockel, eine Studentin verbeugt sich davor
      add(out, 'wall', rect(x - H * 0.04, H * 0.975 - H * 0.05, H * 0.08, H * 0.05))
      const st = figure(x, H * 0.975 - H * 0.05, H * 0.14, 1, 'steh')
      add(out, 'ink', st.body)
      add(out, 'roof', `M${f(x - H * 0.035)} ${f(H * 0.925)} L${f(x - H * 0.02)} ${f(H * 0.83)} H${f(x + H * 0.02)} L${f(x + H * 0.035)} ${f(H * 0.925)} Z`)
      add(out, 'roof', st.head)
      person(c, x + H * 0.11, H * 0.11, -1, 'schau')
    } else if (k === 5) {
      // Wunschtäfelchen an einem Gestell, rote Bänder
      add(out, 'ink', `M${f(x - H * 0.1)} ${f(H * 0.975)} V${f(H * 0.86)} M${f(x + H * 0.1)} ${f(H * 0.975)} V${f(H * 0.86)} M${f(x - H * 0.11)} ${f(H * 0.86)} H${f(x + H * 0.11)} M${f(x - H * 0.11)} ${f(H * 0.91)} H${f(x + H * 0.11)}`)
      let tabs = ''
      let ribbons = ''
      for (let q = 0; q < 7; q++) {
        const tx = x - H * 0.09 + q * H * 0.028
        tabs += rect(tx, H * 0.865 + (q % 2) * H * 0.05, H * 0.018, H * 0.03)
        ribbons += rect(tx + H * 0.006, H * 0.86 + (q % 2) * H * 0.05, H * 0.004, H * 0.006)
      }
      add(out, 'glow', tabs)
      add(out, 'accent', ribbons)
    } else if (k === 0) {
      // Schlange vor dem Prüfungsraum, die erste zeigt ihren Ausweis
      for (let q = 0; q < 3; q++) {
        const hand = person(c, x - H * 0.08 + q * H * 0.06, H * (0.12 - q * 0.005), 1, q ? 'steh' : 'schau')
        if (!q) add(out, 'wall', rect(hand.x - 1, hand.y - H * 0.018, H * 0.026, H * 0.018))
      }
    } else if (k === 1) {
      // Uhr am Pfahl: kurz vor acht
      add(out, 'ink', `M${f(x)} ${f(H * 0.975)} V${f(H * 0.84)}`)
      add(out, 'wall', circle(x, H * 0.82, H * 0.03))
      add(out, 'ink', `M${f(x)} ${f(H * 0.82)} v${f(-H * 0.02)} M${f(x)} ${f(H * 0.82)} l${f(-H * 0.015)} ${f(-H * 0.005)}`)
      person(c, x + H * 0.08, H * 0.12, -1, 'schau')
    } else if (k === 2) {
      // Mutter mit Wasserflasche wartet
      const hand = person(c, x, H * 0.12, 1, 'steh')
      add(out, 'roof', rect(hand.x - 1, hand.y - H * 0.03, H * 0.012, H * 0.03))
      person(c, x + H * 0.07, H * 0.11, -1, 'steh')
    } else {
      // Freude nach dem Ergebnis
      person(c, x, H * 0.12, 1, 'jubel')
    }
  })
  edgeTrees(c, (x, h) => {
    const t = oldCypress(x + 6, H * 0.975, h, r)
    add(out, 'inkfill', t.trunk)
    add(out, 'leaf', t.crown)
  })
}

/** Theater wie ein halbes Ei auf dem Wasser (国家大剧院): Kuppel mit Glasstreifen in der Mitte, Spiegelung darunter */
function eggTheatre(cx: number, y: number, w: number, h: number): { dome: string; glass: string; mirror: string; lines: string } {
  const a = w / 2
  const dome = `M${f(cx - a)} ${f(y)} C${f(cx - a)} ${f(y - h * 0.75)} ${f(cx - a * 0.55)} ${f(y - h)} ${f(cx)} ${f(y - h)} C${f(cx + a * 0.55)} ${f(y - h)} ${f(cx + a)} ${f(y - h * 0.75)} ${f(cx + a)} ${f(y)} Z`
  const glass = `M${f(cx - a * 0.16)} ${f(y)} C${f(cx - a * 0.2)} ${f(y - h * 0.6)} ${f(cx - a * 0.12)} ${f(y - h * 0.96)} ${f(cx)} ${f(y - h * 0.99)} C${f(cx + a * 0.12)} ${f(y - h * 0.96)} ${f(cx + a * 0.2)} ${f(y - h * 0.6)} ${f(cx + a * 0.16)} ${f(y)} Z`
  const mirror = `M${f(cx - a)} ${f(y)} C${f(cx - a)} ${f(y + h * 0.4)} ${f(cx - a * 0.55)} ${f(y + h * 0.5)} ${f(cx)} ${f(y + h * 0.5)} C${f(cx + a * 0.55)} ${f(y + h * 0.5)} ${f(cx + a)} ${f(y + h * 0.4)} ${f(cx + a)} ${f(y)} Z`
  let lines = ''
  for (let k = 1; k < 4; k++) lines += `M${f(cx - a * 0.16)} ${f(y - (k * h) / 4.4)} H${f(cx + a * 0.16)}`
  // Fugen der Titanhaut: Bögen vom Boden zum Scheitel, links und rechts vom Glas
  for (const t of [-0.85, -0.65, -0.45, -0.28, 0.28, 0.45, 0.65, 0.85]) lines += `M${f(cx + t * a)} ${f(y)} Q${f(cx + t * a * 1.02)} ${f(y - h * (0.62 + 0.3 * (1 - Math.abs(t))))} ${f(cx + t * a * 0.25)} ${f(y - h * 0.985)}`
  return { dome, glass, mirror, lines }
}

/** Absolvent im Talar mit Doktorhut, Hut als flaches Brett; gibt die Hand zurück */
function graduate(c: Ctx, x: number, s: number, dir: number, pose: 'steh' | 'jubel' = 'steh') {
  const y = c.H * 0.975
  const hand = person(c, x, s, dir, pose, y)
  add(c.out, 'inkfill', `M${f(x - s * 0.1)} ${f(y - s * 0.9)} H${f(x + s * 0.1)} L${f(x + s * 0.16)} ${f(y - s * 0.12)} H${f(x - s * 0.16)} Z`)
  add(c.out, 'inkfill', `M${f(x - s * 0.13)} ${f(y - s * 1.08)} L${f(x + s * 0.02)} ${f(y - s * 1.13)} L${f(x + s * 0.17)} ${f(y - s * 1.08)} L${f(x + s * 0.02)} ${f(y - s * 1.03)} Z`)
  return hand
}

/** fliegender Doktorhut, gedreht */
function flyingCap(x: number, y: number, s: number, a: number): string {
  const p = (dx: number, dy: number) => `${f(x + dx * Math.cos(a) - dy * Math.sin(a))} ${f(y + dx * Math.sin(a) + dy * Math.cos(a))}`
  return `M${p(-s, 0)} L${p(0, -s * 0.35)} L${p(s, 0)} L${p(0, s * 0.35)} Z`
}

/**
 * HSK 4, Abschlussfeier: Juni, links die Wiese vor dem Hörsaalgebäude, Hüte fliegen; rechts am Abend das Theater wie ein
 * Ei auf dem Wasser, wo alle in die Peking-Oper gehen; dazwischen ein Lotusteich
 */
function abschluss(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M${f(W * 0.45)} 0 H${f(W + 20)} V${f(H * 0.55)} H${f(W * 0.45)} Z`)
  sky(c, W * 0.2 + r() * 80, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.26, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const hx = between(c, W * 0.18)
  const ex = between(c, W * 0.72)
  // Hörsaalgebäude mit Säulen und breitem Dach, davor fliegende Hüte
  add(out, 'arch-far', rect(hx - H * 0.4, y0 - H * 0.14, H * 0.8, H * 0.14) + rect(hx - H * 0.16, y0 - H * 0.2, H * 0.32, H * 0.06))
  add(out, 'roof', roof(hx, y0 - H * 0.135, H * 0.9, H * 0.06) + roof(hx, y0 - H * 0.195, H * 0.4, H * 0.06))
  let cols = ''
  for (let k = 0; k < 8; k++) cols += rect(hx - H * 0.34 + k * H * 0.095, y0 - H * 0.12, H * 0.02, H * 0.12)
  add(out, 'wall', cols)
  add(out, 'accent', `M${f(hx - H * 0.3)} ${f(y0 - H * 0.12)} H${f(hx + H * 0.3)} L${f(hx + H * 0.28)} ${f(y0 - H * 0.09)} H${f(hx - H * 0.28)} Z`)
  let caps = ''
  for (let k = 0; k < 9; k++) caps += flyingCap(hx - H * 0.5 + r() * H, H * (0.06 + r() * 0.16), H * 0.025, (r() - 0.5) * 1.2)
  add(out, 'inkfill', caps)
  // das Theater auf dem Wasser, abends mit Licht im Glas
  const et = eggTheatre(ex, y0, H * 0.72, H * 0.22)
  add(out, 'water', `M${f(ex - H * 0.55)} ${f(y0 - H * 0.005)} H${f(ex + H * 0.55)} V${f(y0 + H * 0.12)} H${f(ex - H * 0.55)} Z`)
  add(out, 'arch-far', et.dome)
  add(out, 'farline', et.mirror + et.lines)
  add(out, 'glow', et.glass)
  // die Stadt rundherum als Häuserzeile in Gruppen zu zwei, drei Häusern, in den Lücken Baumgruppen aus Laubbäumen,
  // Weiden und Pappeln
  const sb = { body: '', win: '', shop: '', frame: '', sign: '', cap: '' }
  let trunks = ''
  let crowns = ''
  let gi = Math.floor(r() * 3)
  for (let x = -H * 0.1 + r() * 40; x < W + 20; gi++) {
    if (Math.abs(x - hx) < H * 0.5) {
      x = hx + H * 0.52
      continue
    }
    if (Math.abs(x - ex) < H * 0.6) {
      x = ex + H * 0.62
      continue
    }
    const n = 2 + (gi % 2)
    for (let k = 0; k < n && Math.abs(x - hx) > H * 0.48 && Math.abs(x - ex) > H * 0.58; k++) {
      const w = H * (0.13 + r() * 0.07)
      const b = streetBuilding(x, y0, w, H * (0.12 + r() * 0.07), H, r)
      for (const q of Object.keys(sb) as (keyof typeof sb)[]) sb[q] += b[q]
      x += w + 1
    }
    const gap = H * (0.2 + r() * 0.25)
    const m = 1 + Math.floor(r() * 3)
    for (let k = 0; k < m; k++) {
      const tx = x + gap * ((k + 0.5) / m)
      if (Math.abs(tx - hx) < H * 0.45 || Math.abs(tx - ex) < H * 0.4) continue
      const kind = (gi + k) % 3
      if (kind === 0) {
        const t = summerTree(tx, y0 + H * 0.02, H * (0.12 + r() * 0.06), r)
        trunks += t.trunk
        crowns += t.crown
      } else if (kind === 1) {
        const w = summerWillow(tx, y0 + H * 0.02, H * (0.14 + r() * 0.05), r)
        trunks += w.trunk
        crowns += w.crown
      } else {
        const p = poplar(tx, y0 + H * 0.02, H * (0.18 + r() * 0.07), r)
        trunks += p.trunk
        crowns += p.crown
      }
    }
    x += gap
  }
  add(out, 'arch-far', sb.body)
  add(out, 'roof', sb.cap + sb.shop)
  add(out, 'wall', sb.win)
  add(out, 'ink', sb.frame + trunks)
  add(out, 'accent', sb.sign)
  add(out, 'leaf', crowns)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 4])
    if (k === 4) {
      // drei Absolventen springen fürs Foto, einer fotografiert
      graduate(c, x - H * 0.06, H * 0.11, 1, 'jubel')
      graduate(c, x + H * 0.01, H * 0.12, -1, 'jubel')
      const hand = person(c, x + H * 0.12, H * 0.12, -1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.012, hand.y - H * 0.012, H * 0.02, H * 0.014))
    } else if (k === 0) {
      graduate(c, x - H * 0.05, H * 0.12, 1, 'jubel')
      graduate(c, x + H * 0.05, H * 0.12, -1)
    } else if (k === 1) {
      // Familienfoto: Eltern neben der Absolventin, Blumenstrauß
      person(c, x - H * 0.07, H * 0.13, 1, 'steh')
      const hand = graduate(c, x, H * 0.12, 1)
      add(out, 'blossom', circle(hand.x, hand.y - H * 0.01, H * 0.014) + circle(hand.x + H * 0.012, hand.y - H * 0.02, H * 0.012))
      person(c, x + H * 0.07, H * 0.13, -1, 'steh')
    } else if (k === 2) {
      // Lotus im Teich
      add(out, 'water', `M${f(x - H * 0.16)} ${f(H * 0.975)} Q${f(x)} ${f(H * 0.92)} ${f(x + H * 0.16)} ${f(H * 0.975)} Z`)
      let leaves = ''
      let buds = ''
      for (let q = 0; q < 3; q++) {
        const lx = x - H * 0.08 + q * H * 0.08
        leaves += `M${f(lx - H * 0.035)} ${f(H * 0.93 - q * 3)} Q${f(lx)} ${f(H * 0.9 - q * 3)} ${f(lx + H * 0.035)} ${f(H * 0.93 - q * 3)} Z`
        if (q !== 1) buds += `M${f(lx + H * 0.02)} ${f(H * 0.9)} q${f(-H * 0.012)} ${f(-H * 0.02)} 0 ${f(-H * 0.035)} q${f(H * 0.012)} ${f(H * 0.015)} 0 ${f(H * 0.035)} Z`
      }
      add(out, 'leaf', leaves)
      add(out, 'blossom', buds)
    } else {
      // Gesichtsmaske der Peking-Oper auf einem Plakat
      add(out, 'ink', `M${f(x - H * 0.05)} ${f(H * 0.975)} V${f(H * 0.82)} M${f(x + H * 0.05)} ${f(H * 0.975)} V${f(H * 0.82)}`)
      add(out, 'wall', rect(x - H * 0.06, H * 0.76, H * 0.12, H * 0.12))
      add(out, 'accent', `M${f(x - H * 0.035)} ${f(H * 0.79)} Q${f(x)} ${f(H * 0.77)} ${f(x + H * 0.035)} ${f(H * 0.79)} Q${f(x + H * 0.035)} ${f(H * 0.85)} ${f(x)} ${f(H * 0.865)} Q${f(x - H * 0.035)} ${f(H * 0.85)} ${f(x - H * 0.035)} ${f(H * 0.79)} Z`)
      add(out, 'inkfill', `M${f(x - H * 0.025)} ${f(H * 0.805)} l${f(H * 0.018)} ${f(H * 0.006)} l${f(-H * 0.018)} ${f(H * 0.006)} Z M${f(x + H * 0.025)} ${f(H * 0.805)} l${f(-H * 0.018)} ${f(H * 0.006)} l${f(H * 0.018)} ${f(H * 0.006)} Z`)
    }
  })
}

/** Schrägseilbrücke über eine Schlucht: Fahrbahn, zwei hohe Pylone, Seile fächerförmig; Fahrbahn bei y */
function cableBridge(x0: number, x1: number, y: number, h: number): { deck: string; towers: string; cables: string } {
  const deck = rect(x0, y, x1 - x0, h * 0.05)
  let towers = ''
  let cables = ''
  for (const t of [0.3, 0.7]) {
    const tx = x0 + (x1 - x0) * t
    towers += `M${f(tx - h * 0.04)} ${f(y + h * 0.6)} L${f(tx - h * 0.015)} ${f(y - h)} H${f(tx + h * 0.015)} L${f(tx + h * 0.04)} ${f(y + h * 0.6)} Z`
    for (let k = 1; k <= 6; k++) {
      const d = (k / 6) * (x1 - x0) * 0.2
      cables += `M${f(tx)} ${f(y - h * (0.5 + k * 0.08))} L${f(tx - d)} ${f(y)} M${f(tx)} ${f(y - h * (0.5 + k * 0.08))} L${f(tx + d)} ${f(y)}`
    }
  }
  return { deck, towers, cables }
}

/** Reisebus von der Seite, Räder bei y */
function coach(x: number, y: number, s: number): { body: string; win: string; wheels: string; stripe: string } {
  const body = `M${f(x)} ${f(y - s * 0.1)} V${f(y - s * 0.42)} Q${f(x)} ${f(y - s * 0.48)} ${f(x + s * 0.06)} ${f(y - s * 0.48)} H${f(x + s * 1.1)} Q${f(x + s * 1.18)} ${f(y - s * 0.46)} ${f(x + s * 1.18)} ${f(y - s * 0.36)} V${f(y - s * 0.1)} Z`
  let win = ''
  for (let k = 0; k < 6; k++) win += rect(x + s * (0.06 + k * 0.17), y - s * 0.42, s * 0.14, s * 0.14)
  const wheels = circle(x + s * 0.22, y - s * 0.08, s * 0.08) + circle(x + s * 0.95, y - s * 0.08, s * 0.08)
  const stripe = rect(x, y - s * 0.24, s * 1.18, s * 0.04)
  return { body, win, wheels, stripe }
}

/** Bananenstaude (芭蕉): wenige große, eingerissene Blätter aus einem Stamm; Boden bei y */
function banana(x: number, y: number, h: number, r: () => number): { trunk: string; leaves: string } {
  const trunk = `M${f(x - h * 0.03)} ${f(y)} L${f(x - h * 0.02)} ${f(y - h * 0.5)} H${f(x + h * 0.02)} L${f(x + h * 0.03)} ${f(y)} Z`
  let leaves = ''
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k - 2) * 0.55 + (r() - 0.5) * 0.2
    const len = h * (0.4 + r() * 0.15)
    const sx = x
    const sy = y - h * 0.5
    const ex = sx + Math.cos(a) * len
    const ey = sy + Math.sin(a) * len * 0.8 + len * 0.15
    const nx = -Math.sin(a) * h * 0.07
    const ny = Math.cos(a) * h * 0.07
    leaves += `M${f(sx)} ${f(sy)} Q${f((sx + ex) / 2 + nx)} ${f((sy + ey) / 2 + ny - len * 0.2)} ${f(ex)} ${f(ey)} Q${f((sx + ex) / 2 - nx)} ${f((sy + ey) / 2 - ny - len * 0.2)} ${f(sx)} ${f(sy)} Z`
  }
  return { trunk, leaves }
}

/** Bambusfloß mit einem Flößer, der stakt; Wasserlinie bei y */
function raft(c: Ctx, x: number, s: number, dir: number, y: number) {
  add(c.out, 'roof', rect(x - s * 0.6, y - s * 0.06, s * 1.2, s * 0.06))
  add(c.out, 'ink', `M${f(x - s * 0.6)} ${f(y - s * 0.03)} h${f(s * 1.2)}`)
  const hand = person(c, x - dir * s * 0.35, s * 0.8, dir, 'schieb', y - s * 0.06)
  add(c.out, 'ink', `M${f(hand.x - dir * s * 0.2)} ${f(hand.y - s * 0.3)} L${f(hand.x + dir * s * 0.3)} ${f(y + s * 0.05)}`)
  person(c, x + dir * s * 0.1, s * 0.6, -dir, 'sitz', y - s * 0.06)
  person(c, x + dir * s * 0.35, s * 0.6, -dir, 'sitz', y - s * 0.06)
}

/**
 * HSK 4, In den Süden: Juli im Südwesten, steile grüne Berge mit Serpentinen, eine hohe Brücke über die Schlucht mit dem
 * Reisebus; Bananenstauden, Haufenwolken; unten der große Fluss mit Bambusflößen und die Raststätte
 */
function bergstrasse(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.85, 0.08)
  for (let x = 120 + r() * 200; x < W - 100; x += 500 + r() * 300) add(out, 'halo', cumulusPuff(x, H * 0.16, H * 0.2, r))
  mountains(c, 'far2', 'steil', { base: 0.42, top: 0.12, vary: 0.06, wide: [0.6, 1.0], gap: [-0.3, 0.1], shoulders: 2 })
  const pk = mountains(c, 'far', 'steil', { base: 0.48, top: 0.18, vary: 0.08, wide: [0.5, 0.8], gap: [0.3, 0.8], shoulders: 2, folds: true })
  // Serpentinen am Hang einiger Berge: Kehren, die nach oben enger werden
  let road = ''
  for (const p of pk) {
    if (r() < 0.5 || p.y > H * 0.34) continue
    const foot = H * 0.46
    const n = 5
    let d = `M${f(p.x - H * 0.12)} ${f(foot)}`
    for (let k = 1; k <= n; k++) {
      const t = k / n
      const yy = foot - (foot - p.y - H * 0.04) * t
      const half = H * 0.12 * (1 - t * 0.75)
      d += ` L${f(p.x + (k % 2 ? half : -half))} ${f(yy)}`
    }
    road += d
  }
  add(out, 'farline', road)
  const y0 = H * 0.48
  // die Brücke über die Schlucht, darauf der Bus
  const bx = between(c, W * 0.5)
  const cb = cableBridge(bx - H * 0.7, bx + H * 0.7, y0 - H * 0.06, H * 0.2)
  add(out, 'arch', cb.towers + cb.deck)
  add(out, 'farline', cb.cables)
  const co = coach(bx - H * 0.2, y0 - H * 0.06, H * 0.1)
  add(out, 'wall', co.body)
  add(out, 'arch', co.win)
  add(out, 'accent', co.stripe)
  add(out, 'inkfill', co.wheels)
  // zwei Bergdörfer am Hang: braune Holzhäuser der Miao mit steilen, an den Enden hochgezogenen Dächern und
  // umlaufender Galerie, in zwei Reihen übereinander, die hintere kleiner
  const vxs = [between(c, W * 0.2), between(c, W * 0.84)]
  let vw = ''
  let vr = ''
  let vg = ''
  let vl = ''
  for (const vx of vxs)
    for (const back of [1, 0]) {
      const m = back ? 4 : 5
      let hx = vx - H * (back ? 0.2 : 0.28)
      for (let k = 0; k < m; k++) {
        const sc = back ? 0.75 : 1
        const w = H * (0.1 + r() * 0.04) * sc
        const hh = H * (0.065 + r() * 0.015) * sc
        const hy = y0 - H * (back ? 0.07 : 0.015) - r() * H * 0.01
        vw += rect(hx, hy - hh, w, hh)
        vr += `M${f(hx - w * 0.2)} ${f(hy - hh + H * 0.004)} Q${f(hx - w * 0.05)} ${f(hy - hh)} ${f(hx + w * 0.1)} ${f(hy - hh - H * 0.012)} L${f(hx + w / 2)} ${f(hy - hh - H * 0.045 * sc)} L${f(hx + w * 0.9)} ${f(hy - hh - H * 0.012)} Q${f(hx + w * 1.05)} ${f(hy - hh)} ${f(hx + w * 1.2)} ${f(hy - hh + H * 0.004)} Z`
        vg += rect(hx - w * 0.04, hy - hh * 0.48, w * 1.08, H * 0.005)
        for (let q = 0; q < 2; q++) if (r() < 0.6) vl += rect(hx + w * (0.2 + q * 0.4), hy - hh * 0.85, w * 0.18, hh * 0.28)
        hx += w + H * (0.015 + r() * 0.02)
      }
    }
  add(out, 'arch-far', vw)
  add(out, 'roof', vr + vg)
  add(out, 'glow', vl)
  // Bananenstauden, Bambus und hohe Laubbäume in gemischten Gruppen mit Lücken
  let trunks = ''
  let leaves = ''
  let stems = ''
  let bl = ''
  let gi = Math.floor(r() * 3)
  for (let x = 30 + r() * 60; x < W - 30; x += H * (0.35 + r() * 0.7), gi++) {
    if (Math.abs(x - bx) < H * 0.8 || vxs.some((v) => Math.abs(x - v) < H * 0.35)) continue
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.07 + r() * 0.05)
      const kind = (gi + k) % 3
      if (kind === 0) {
        const b = banana(tx, y0 + H * 0.02, H * (0.1 + r() * 0.1), r)
        trunks += b.trunk
        leaves += b.leaves
      } else if (kind === 1) {
        const b = bamboo(tx, y0 + H * 0.02, H * (0.14 + r() * 0.08), r)
        stems += b.stems
        bl += b.leaves
      } else {
        const t = summerTree(tx, y0 + H * 0.02, H * (0.16 + r() * 0.08), r)
        trunks += t.trunk
        leaves += t.crown
      }
    }
  }
  add(out, 'twig', stems)
  add(out, 'inkfill', trunks + bl)
  add(out, 'leaf', leaves)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'water', `M-20 ${f(H * 0.88)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  let rip = ''
  for (let x = r() * 60; x < W; x += 50 + r() * 70) rip += `M${f(x)} ${f(H * (0.92 + r() * 0.05))} h${f(10 + r() * 14)}`
  add(out, 'ripple', rip)
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 3, 2, 4], [3, 0])
    if (k === 3) {
      // Bauer mit Strohhut führt einen Wasserbüffel durchs flache Wasser
      add(out, 'inkfill', `M${f(x - H * 0.1)} ${f(H * 0.93)} Q${f(x - H * 0.1)} ${f(H * 0.88)} ${f(x - H * 0.04)} ${f(H * 0.875)} H${f(x + H * 0.04)} Q${f(x + H * 0.07)} ${f(H * 0.87)} ${f(x + H * 0.08)} ${f(H * 0.89)} L${f(x + H * 0.1)} ${f(H * 0.91)} L${f(x + H * 0.07)} ${f(H * 0.915)} V${f(H * 0.94)} H${f(x - H * 0.1)} Z`)
      add(out, 'ink', `M${f(x + H * 0.07)} ${f(H * 0.875)} q${f(-H * 0.02)} ${f(-H * 0.03)} ${f(-H * 0.045)} ${f(-H * 0.02)} M${f(x + H * 0.08)} ${f(H * 0.875)} q${f(H * 0.02)} ${f(-H * 0.03)} ${f(H * 0.04)} ${f(-H * 0.015)}`)
      const hand = person(c, x + H * 0.16, H * 0.11, -1, 'geh', H * 0.94)
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} Q${f(x + H * 0.12)} ${f(H * 0.92)} ${f(x + H * 0.09)} ${f(H * 0.9)}`)
      add(out, 'roof', `M${f(x + H * 0.13)} ${f(H * 0.94 - H * 0.11)} l${f(H * 0.03)} ${f(-H * 0.02)} l${f(H * 0.03)} ${f(H * 0.02)} Z`)
    } else if (k === 4) {
      // Frau mit Rückenkorb voller Teeblätter
      person(c, x, H * 0.11, 1, 'geh', H * 0.95)
      add(out, 'roof', `M${f(x - H * 0.045)} ${f(H * 0.95 - H * 0.095)} h${f(H * 0.035)} l${f(-H * 0.006)} ${f(H * 0.045)} h${f(-H * 0.024)} Z`)
      add(out, 'leaf', circle(x - H * 0.028, H * 0.95 - H * 0.1, H * 0.014))
    } else if (k === 0) raft(c, x, H * 0.14, i % 2 ? -1 : 1, H * 0.95)
    else if (k === 1) {
      // Raststätte am Ufer: Dach, Obststand, einer rennt zum Bus
      add(out, 'ground', rect(x - H * 0.18, H * 0.86, H * 0.36, H * 0.12))
      add(out, 'roof', `M${f(x - H * 0.16)} ${f(H * 0.76)} H${f(x + H * 0.06)} L${f(x + H * 0.08)} ${f(H * 0.79)} H${f(x - H * 0.18)} Z`)
      add(out, 'ink', `M${f(x - H * 0.15)} ${f(H * 0.86)} V${f(H * 0.79)} M${f(x + H * 0.05)} ${f(H * 0.86)} V${f(H * 0.79)}`)
      add(out, 'glow', circle(x - H * 0.1, H * 0.84, H * 0.012) + circle(x - H * 0.08, H * 0.845, H * 0.012) + circle(x - H * 0.06, H * 0.84, H * 0.012))
      add(out, 'accent', circle(x - H * 0.03, H * 0.84, H * 0.012) + circle(x - H * 0.01, H * 0.845, H * 0.012))
      person(c, x + H * 0.12, H * 0.11, 1, 'lauf', H * 0.86)
    } else {
      const b = banana(x, H * 0.88, H * 0.12, r)
      add(out, 'inkfill', b.trunk)
      add(out, 'leaf', b.leaves)
      add(out, 'bird', `M${f(x + H * 0.08)} ${f(H * 0.8)} q3 -3 6 0 q3 -3 6 0`)
    }
  })
}

/** Wolke an einem heißen Tag als weicher Haufen (Fläche) */
function cumulusPuff(x: number, y: number, w: number, r: () => number): string {
  let d = ''
  for (let k = 0; k < 5; k++) d += circle(x + (k - 2) * w * 0.18, y - (k === 2 ? w * 0.12 : k % 2 ? w * 0.06 : 0) + r() * 2, w * (k === 2 ? 0.2 : 0.14))
  return d
}

/** Pfahlhaus am Hang (吊脚楼): Holzhaus auf Stelzen, dunkles Dach, Galerie, warmes Licht; Boden bei y */
function stiltHouse(x: number, y: number, w: number, h: number, r: () => number): { posts: string; body: string; roofD: string; lit: string; rail: string } {
  let posts = ''
  for (let k = 0; k <= 3; k++) posts += `M${f(x + (k * w) / 3)} ${f(y)} V${f(y - h * 0.35)}`
  const body = rect(x, y - h * 0.8, w, h * 0.45)
  const roofD = `M${f(x - w * 0.15)} ${f(y - h * 0.78)} L${f(x + w * 0.2)} ${f(y - h)} H${f(x + w * 0.8)} L${f(x + w * 1.15)} ${f(y - h * 0.78)} Q${f(x + w / 2)} ${f(y - h * 0.82)} ${f(x - w * 0.15)} ${f(y - h * 0.78)} Z`
  let lit = ''
  for (let k = 0; k < 3; k++) if (r() < 0.7) lit += rect(x + w * (0.12 + k * 0.3), y - h * 0.7, w * 0.16, h * 0.18)
  const rail = rect(x - w * 0.05, y - h * 0.4, w * 1.1, h * 0.04)
  return { posts, body, roofD, lit, rail }
}

/** Feuer mit Flammen und Schein, Boden bei y */
function bonfire(x: number, y: number, s: number): { halo: string; flames: string; core: string; logs: string } {
  const halo = circle(x, y - s * 0.4, s * 1.1)
  const flames = `M${f(x - s * 0.4)} ${f(y)} Q${f(x - s * 0.45)} ${f(y - s * 0.5)} ${f(x - s * 0.15)} ${f(y - s * 0.9)} Q${f(x - s * 0.1)} ${f(y - s * 0.5)} ${f(x)} ${f(y - s * 1.2)} Q${f(x + s * 0.15)} ${f(y - s * 0.6)} ${f(x + s * 0.2)} ${f(y - s * 0.85)} Q${f(x + s * 0.45)} ${f(y - s * 0.4)} ${f(x + s * 0.4)} ${f(y)} Z`
  const core = `M${f(x - s * 0.2)} ${f(y)} Q${f(x - s * 0.15)} ${f(y - s * 0.4)} ${f(x)} ${f(y - s * 0.65)} Q${f(x + s * 0.15)} ${f(y - s * 0.4)} ${f(x + s * 0.2)} ${f(y)} Z`
  const logs = `M${f(x - s * 0.5)} ${f(y)} L${f(x + s * 0.45)} ${f(y - s * 0.12)} M${f(x + s * 0.5)} ${f(y)} L${f(x - s * 0.45)} ${f(y - s * 0.12)}`
  return { halo, flames, core, logs }
}

/**
 * HSK 4, Im Dorf: Fackelfest (火把节) in einem Dorf der Yi im Südwesten, Nacht mit Sternen. Lehmhäuser in Stufen am Hang,
 * Holzhäuser mit bemalter Traufe, Dorftore mit Büffelhörnern; auf dem Festplatz das große Feuer, die hohe Fackel und der
 * Kreistanz, von den Dörfern zieht der Fackelzug herunter; unten Ringer, Musiker und Kinder mit Fackeln
 */
function fackelfest(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.6)} H-20 Z`)
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.4)} H-20 Z`)
  let stars = ''
  for (let k = 0; k < W / 22; k++) stars += circle(r() * W, H * (0.02 + r() * 0.26), 0.6 + r() * 0.7)
  add(out, 'star', stars)
  add(out, 'moon', circle(W * 0.3 + r() * 100, H * 0.12, H * 0.04))
  mountains(c, 'far2', 'steil', { base: 0.42, top: 0.16, vary: 0.06, wide: [0.7, 1.1], gap: [-0.3, 0.1], shoulders: 2 })
  // tiefe Wolkenbänder vor den Bergen
  let clouds = ''
  for (let x = -40 + r() * 60; x < W; x += H * (0.8 + r() * 0.8)) clouds += cloudStroke(x, H * (0.3 + r() * 0.06), H * (0.4 + r() * 0.3))
  add(out, 'cloud', clouds)
  const y0 = H * 0.5
  // Hang, darauf die Dörfer der Yi: flache Lehmhäuser (土掌房) in Stufen übereinander, das Dach des einen ist der Hof
  // des nächsten; dazwischen Holzhäuser mit steilem Dach und der Traufe in Schwarz, Rot und Gelb, den Farben der Yi
  add(out, 'far', `M-20 ${f(y0)} C${f(W * 0.2)} ${f(y0 - H * 0.12)} ${f(W * 0.4)} ${f(y0 - H * 0.08)} ${f(W * 0.6)} ${f(y0 - H * 0.14)} C${f(W * 0.8)} ${f(y0 - H * 0.18)} ${f(W * 0.9)} ${f(y0 - H * 0.1)} ${f(W + 20)} ${f(y0 - H * 0.12)} V${f(y0)} Z`)
  const sqX = between(c, W * (0.45 + r() * 0.1))
  const vil = newTown()
  let doors = ''
  let eaveRed = ''
  let eaveGold = ''
  let eaveBlack = ''
  let pines = ''
  let path = ''
  let torches = ''
  let halo = ''
  let gate = ''
  // Fackelzug: kleine Flammen an Stangen auf einem Weg in Kehren, vom Dorf hinunter zum Festplatz
  const procession = (x0: number, x1: number) => {
    const n = Math.max(6, Math.round(Math.abs(x1 - x0) / (H * 0.05)))
    let d = ''
    for (let q = 0; q <= n; q++) {
      const t = q / n
      const px = x0 + (x1 - x0) * t
      const py = y0 - H * 0.012 - (1 - t) * H * 0.09 + Math.sin(t * Math.PI * 3) * H * 0.012
      d += `${q ? 'L' : 'M'}${f(px)} ${f(py)}`
      if (q % 2 === 0 || r() < 0.4) {
        torches += `M${f(px - H * 0.005)} ${f(py - H * 0.022)} Q${f(px)} ${f(py - H * 0.042)} ${f(px + H * 0.005)} ${f(py - H * 0.022)} Q${f(px)} ${f(py - H * 0.017)} ${f(px - H * 0.005)} ${f(py - H * 0.022)} Z`
        halo += circle(px, py - H * 0.026, H * 0.018)
        path += `M${f(px)} ${f(py)} V${f(py - H * 0.022)}`
      }
    }
    gate += d
  }
  let gi = Math.floor(r() * 2)
  for (let x = -H * 0.1 + r() * 60; x < W + 20; gi++) {
    if (x > sqX - H * 0.75 && x < sqX + H * 0.7) {
      x = sqX + H * 0.7
      continue
    }
    // ein Dorf: drei Stufen Lehmhäuser, hinten kleiner und höher am Hang, je Dorf ein, zwei Holzhäuser
    const len = H * (0.6 + r() * 0.5)
    const x0 = x
    for (const row of [2, 1, 0]) {
      const yy = y0 - H * (0.012 + row * 0.04)
      const sc = 1 - row * 0.15
      for (let bx = x0 + row * H * 0.05 + r() * H * 0.03; bx < x0 + len - row * H * 0.06; ) {
        const w = H * (0.07 + r() * 0.07) * sc
        const h = H * (0.045 + r() * 0.02) * sc
        if (row < 2 && r() < 0.22) {
          // Holzhaus mit steilem Dach, die Traufe bemalt
          const hh = h * 1.3
          vil.body += rect(bx, yy - hh, w, hh)
          vil.roof += `M${f(bx - w * 0.12)} ${f(yy - hh)} L${f(bx + w * 0.5)} ${f(yy - hh - H * 0.05 * sc)} L${f(bx + w * 1.12)} ${f(yy - hh)} Z`
          const eb = H * 0.009 * sc
          eaveRed += rect(bx - w * 0.06, yy - hh, w * 1.12, eb)
          for (let ex = bx - w * 0.04; ex < bx + w * 1.04; ex += eb * 1.6) {
            eaveGold += `M${f(ex)} ${f(yy - hh + eb)} l${f(eb * 0.4)} ${f(eb * 0.8)} l${f(eb * 0.4)} ${f(-eb * 0.8)} Z`
            eaveBlack += rect(ex + eb * 0.6, yy - hh + eb * 0.2, eb * 0.4, eb * 0.4)
          }
          doors += rect(bx + w * 0.4, yy - hh * 0.6, w * 0.2, hh * 0.6)
          vil.lit += rect(bx + w * 0.12, yy - hh * 0.7, w * 0.16, hh * 0.22) + rect(bx + w * 0.72, yy - hh * 0.7, w * 0.16, hh * 0.22)
        } else {
          vil.body += rect(bx, yy - h, w, h)
          vil.roof += rect(bx - H * 0.004, yy - h - H * 0.006, w + H * 0.008, H * 0.006)
          if (r() < 0.45) {
            // kleines Obergeschoss auf dem flachen Dach
            const uw = w * (0.35 + r() * 0.2)
            const ux = bx + (r() < 0.5 ? w * 0.05 : w - uw - w * 0.05)
            vil.body += rect(ux, yy - h - H * 0.03 * sc, uw, H * 0.03 * sc)
            vil.roof += rect(ux - 1, yy - h - H * 0.03 * sc - H * 0.005, uw + 2, H * 0.005)
            if (r() < 0.6) vil.lit += rect(ux + uw * 0.35, yy - h - H * 0.02 * sc, uw * 0.3, H * 0.01 * sc)
          }
          const q = r()
          if (q < 0.5) vil.lit += rect(bx + w * (0.15 + r() * 0.5), yy - h * 0.65, w * 0.14, h * 0.28)
          if (q > 0.3) doors += rect(bx + w * (0.1 + r() * 0.6), yy - h * 0.6, w * 0.13, h * 0.6)
        }
        bx += w + (r() < 0.3 ? H * 0.02 : 0)
      }
    }
    // Dorftor aus zwei Pfosten mit Querbalken und Büffelhörnern
    const gx = x0 + len * (gi % 2 ? 0.1 : 0.85)
    vil.trim += rect(gx - H * 0.03, y0 - H * 0.09, H * 0.006, H * 0.08) + rect(gx + H * 0.024, y0 - H * 0.09, H * 0.006, H * 0.08) + rect(gx - H * 0.04, y0 - H * 0.095, H * 0.08, H * 0.008)
    vil.red += rect(gx - H * 0.036, y0 - H * 0.085, H * 0.072, H * 0.006)
    gate += `M${f(gx - H * 0.012)} ${f(y0 - H * 0.096)} q${f(-H * 0.02)} ${f(-H * 0.004)} ${f(-H * 0.022)} ${f(-H * 0.026)} M${f(gx + H * 0.012)} ${f(y0 - H * 0.096)} q${f(H * 0.02)} ${f(-H * 0.004)} ${f(H * 0.022)} ${f(-H * 0.026)}`
    // Kiefern am Dorfrand
    for (let q = 0; q < 2; q++) {
      const p2 = pine(x0 + (q ? len + H * 0.06 : -H * 0.06), y0 - H * 0.005, H * (0.1 + r() * 0.05), r, q ? 1 : -1)
      pines += p2.trunk + p2.pads
    }
    x = x0 + len + H * (0.25 + r() * 0.3)
    // der Fackelzug kommt vom Dorf herunter zum Festplatz
    if (x0 + len < sqX && x > sqX - H * 0.9) procession(x0 + len * 0.6, sqX - H * 0.3)
    if (x0 > sqX && x0 < sqX + H * 1.4) procession(x0 + len * 0.4, sqX + H * 0.3)
  }
  drawTown(c, vil)
  add(out, 'inkfill', doors + pines)
  add(out, 'accent', eaveRed)
  add(out, 'glow', eaveGold)
  add(out, 'inkfill', eaveBlack)
  add(out, 'midline', gate)
  // der Festplatz: großes Feuer, daneben die hohe Fackel aus gebündeltem Kiefernholz, rundherum der Kreistanz
  {
    const fy = y0 - H * 0.01
    const bf = bonfire(sqX, fy, H * 0.11)
    add(out, 'halo', bf.halo + circle(sqX, fy - H * 0.04, H * 0.14))
    const tx = sqX + H * 0.27
    add(out, 'halo', circle(tx, fy - H * 0.27, H * 0.07))
    add(out, 'roof', `M${f(tx - H * 0.016)} ${f(fy)} L${f(tx - H * 0.022)} ${f(fy - H * 0.24)} H${f(tx + H * 0.022)} L${f(tx + H * 0.016)} ${f(fy)} Z`)
    let bands = ''
    for (let q = 1; q < 5; q++) bands += rect(tx - H * 0.021, fy - q * H * 0.05, H * 0.042, H * 0.008)
    add(out, 'accent', bands)
    const tf = bonfire(tx, fy - H * 0.24, H * 0.06)
    add(out, 'accent', bf.flames + tf.flames)
    add(out, 'glow', bf.core + tf.core)
    add(out, 'ink', bf.logs)
    // Kreistanz (达体舞): hinten kleinere Tänzer, vorn größere, alle mit erhobenen Händen
    let bodies = ''
    let heads = ''
    for (let q = 0; q < 14; q++) {
      const a = (q / 14) * Math.PI * 2
      const px = sqX + Math.cos(a) * H * 0.2
      const back = Math.sin(a) < 0
      if (Math.abs(Math.cos(a)) < 0.25 && !back) continue
      const fgy = fy + Math.sin(a) * H * 0.02
      const fg = figure(px, fgy, H * (back ? 0.045 : 0.055), Math.cos(a) < 0 ? 1 : -1, 'jubel')
      bodies += fg.body
      heads += fg.head
    }
    add(out, 'ink', bodies)
    add(out, 'inkfill', heads)
  }
  add(out, 'halo', halo)
  add(out, 'ink', path)
  add(out, 'glow', torches)
  mist(c, 0.47, 0.15)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 3, 2, 4], [1, 3])
    if (k === 3) {
      // Kinder rennen mit Fackeln
      for (const [dx, s] of [
        [-0.05, 0.09],
        [0.05, 0.08],
      ]) {
        const hand = person(c, x + H * dx, H * s, 1, 'lauf')
        add(out, 'ink', `M${f(hand.x)} ${f(hand.y + H * 0.015)} L${f(hand.x + H * 0.012)} ${f(hand.y - H * 0.025)}`)
        add(out, 'glow', `M${f(hand.x + H * 0.005)} ${f(hand.y - H * 0.025)} q${f(H * 0.007)} ${f(-H * 0.025)} ${f(H * 0.014)} 0 Z`)
      }
    } else if (k === 4) {
      // Musiker mit Mondgitarre (月琴) auf einem Hocker
      const hand = person(c, x, H * 0.11, 1, 'sitz')
      add(out, 'roof', circle(hand.x + H * 0.005, hand.y + H * 0.005, H * 0.018))
      add(out, 'ink', `M${f(hand.x + H * 0.005)} ${f(hand.y + H * 0.005)} l${f(H * 0.04)} ${f(-H * 0.04)}`)
      person(c, x + H * 0.1, H * 0.11, -1, 'jubel')
    } else if (k === 0) {
      // Ringkampf (摔跤) zum Fest: zwei Ringer mit roten Gürteln, die Arme verschränkt, daneben ein Zuschauer
      const a = person(c, x - H * 0.025, H * 0.12, 1, 'schieb')
      const b = person(c, x + H * 0.025, H * 0.12, -1, 'schieb')
      add(out, 'accent', rect(x - H * 0.045, H * 0.975 - H * 0.065, H * 0.035, H * 0.008) + rect(x + H * 0.012, H * 0.975 - H * 0.065, H * 0.035, H * 0.008))
      add(out, 'ink', `M${f(a.x)} ${f(a.y)} L${f(b.x)} ${f(b.y)}`)
      person(c, x + H * 0.14, H * 0.1, -1, 'jubel')
    } else if (k === 1) {
      // Fackelträger
      for (const dx of [-0.05, 0.05]) {
        const hand = person(c, x + H * dx, H * 0.12, 1, 'jubel')
        add(out, 'ink', `M${f(hand.x)} ${f(hand.y + H * 0.02)} L${f(hand.x + H * 0.01)} ${f(hand.y - H * 0.03)}`)
        add(out, 'glow', `M${f(hand.x + H * 0.003)} ${f(hand.y - H * 0.03)} q${f(H * 0.008)} ${f(-H * 0.03)} ${f(H * 0.016)} 0 Z`)
        add(out, 'halo', circle(hand.x + H * 0.01, hand.y - H * 0.04, H * 0.03))
      }
    } else {
      // gemeinsames Essen an niedrigem Tisch
      add(out, 'roof', rect(x - H * 0.1, H * 0.94, H * 0.2, H * 0.012))
      add(out, 'ink', `M${f(x - H * 0.08)} ${f(H * 0.975)} V${f(H * 0.95)} M${f(x + H * 0.08)} ${f(H * 0.975)} V${f(H * 0.95)}`)
      add(out, 'accent', circle(x - H * 0.03, H * 0.935, H * 0.012) + circle(x + H * 0.03, H * 0.935, H * 0.012))
      person(c, x - H * 0.13, H * 0.1, 1, 'sitz')
      person(c, x + H * 0.13, H * 0.1, -1, 'sitz')
    }
  })
}

/** Langer Rastpavillon am alten Weg (长亭): offene Halle mit vielen Säulen und geschwungenem Dach; Boden bei y */
function longPavilion(cx: number, y: number, w: number, h: number): { posts: string; roofD: string; bench: string } {
  let posts = ''
  for (let k = 0; k <= 4; k++) posts += rect(cx - w * 0.4 + (k * w * 0.8) / 4 - 1, y - h * 0.65, 2.2, h * 0.65)
  const roofD = roof(cx, y - h * 0.63, w * 1.1, h * 0.2) + roof(cx, y - h * 0.8, w * 0.6, h * 0.2)
  const bench = rect(cx - w * 0.4, y - h * 0.18, w * 0.8, h * 0.04)
  return { posts, roofD, bench }
}

/**
 * HSK 4, Abschied: Augustabend, ein langer Rastpavillon am Weg zwischen Weiden, wie seit alters beim Abschied (折柳送别);
 * die Sonne sinkt, Wildgänse ziehen, hoch oben fliegt ein Flugzeug nach Westen; unten winken Freunde
 */
function abschied(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.6)} H-20 Z`)
  add(out, 'sun', circle(W * 0.86, H * 0.3, H * 0.07))
  for (let x = 200 + r() * 200; x < W - 120; x += 460 + r() * 260) add(out, 'cloud', cloudStroke(x, H * (0.1 + r() * 0.08), 70 + r() * 40))
  add(out, 'cloud', `M${f(W * 0.6)} ${f(H * 0.08)} Q${f(W * 0.6 + H * 0.5)} ${f(H * 0.065)} ${f(W * 0.6 + H * 0.92)} ${f(H * 0.06)}`)
  add(out, 'arch', plane(W * 0.6 + H * 0.98, H * 0.058, H * 0.08, 3))
  add(out, 'bird', geeseV(W * 0.4, H * 0.12, 7, H * 0.03) + geeseV(W * 0.7, H * 0.2, 5, H * 0.025))
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.22, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  mountains(c, 'far', 'sanft', { base: 0.47, top: 0.34, vary: 0.04, wide: [0.8, 1.4], gap: [0.2, 0.9], shoulders: 1 })
  const y0 = H * 0.48
  const px = between(c, W * 0.42)
  // der alte Weg schlängelt sich durch
  add(out, 'wall', `M-20 ${f(y0 + H * 0.01)} C${f(W * 0.2)} ${f(y0 - H * 0.02)} ${f(W * 0.3)} ${f(y0 + H * 0.02)} ${f(px)} ${f(y0)} S${f(W * 0.8)} ${f(y0 - H * 0.03)} ${f(W + 20)} ${f(y0)} V${f(y0 + H * 0.015)} C${f(W * 0.8)} ${f(y0 - H * 0.015)} ${f(px + 40)} ${f(y0 + H * 0.02)} ${f(px)} ${f(y0 + H * 0.015)} C${f(W * 0.3)} ${f(y0 + H * 0.035)} ${f(W * 0.2)} ${f(y0 - H * 0.005)} -20 ${f(y0 + H * 0.025)} Z`)
  const lp = longPavilion(px, y0, H * 0.5, H * 0.22)
  add(out, 'accent', lp.posts)
  add(out, 'roof', lp.roofD)
  add(out, 'arch', lp.bench)
  // hinten der Bahnhof mit zwei Uhrtürmen und grün glasierten Dächern (wie der alte Pekinger Hauptbahnhof)
  const sx = between(c, W * 0.64)
  {
    const sw = H * 0.9
    const sh = H * 0.1
    add(out, 'arch-far', rect(sx - sw / 2, y0 - sh, sw, sh) + rect(sx - sw * 0.16, y0 - sh * 1.5, sw * 0.32, sh * 1.5))
    add(out, 'wall', windowRows(sx - sw / 2 + H * 0.02, y0 - sh, sw * 0.3, sh * 0.8, H) + windowRows(sx + sw * 0.18, y0 - sh, sw * 0.3, sh * 0.8, H))
    let tw = ''
    let tr = ''
    for (const d of [-1, 1]) {
      const tx = sx + d * sw * 0.3
      tw += rect(tx - H * 0.035, y0 - sh * 2.1, H * 0.07, sh * 2.1)
      tr += roof(tx, y0 - sh * 2.1, H * 0.1, H * 0.035) + roof(tx, y0 - sh * 2.1 - H * 0.035, H * 0.07, H * 0.03)
      add(out, 'wall', circle(tx, y0 - sh * 1.7, H * 0.016))
    }
    add(out, 'arch-far', tw)
    add(out, 'leaf', tr + roof(sx, y0 - sh * 1.5, sw * 0.4, H * 0.06))
    add(out, 'accent', rect(sx - sw * 0.08, y0 - sh * 1.2, sw * 0.16, H * 0.02))
  }
  // hinten zwischen Pavillon und Bahnhof alte Häuser mit grauen Ziegeldächern in Gruppen, wie um einen alten Bahnhof
  const th = { wall: '', tiles: '', win: '' }
  let hk = Math.floor(r() * 3)
  for (let x = -H * 0.1 + r() * 40; x < W + 20; ) {
    if (Math.abs(x - px) < H * 0.35) {
      x = px + H * 0.37
      continue
    }
    if (Math.abs(x - sx) < H * 0.55) {
      x = sx + H * 0.57
      continue
    }
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n && Math.abs(x - px) > H * 0.33 && Math.abs(x - sx) > H * 0.53; k++, hk++) {
      const w = H * (0.11 + r() * 0.06)
      const t = tileHouse(x, y0 - H * 0.008, w, H * (0.055 + r() * 0.025), (hk % 4) / 3.2)
      th.wall += t.wall
      th.tiles += t.tiles
      th.win += t.win
      x += w + H * 0.012
    }
    x += H * (0.3 + r() * 0.35)
  }
  add(out, 'arch-far', th.wall)
  add(out, 'roof', th.tiles)
  add(out, 'wall', th.win)
  // Weiden längs des Wegs in Gruppen: alte mit langen Ruten, junge, dazwischen Pappeln; mal eine Lücke
  let trunks = ''
  let crowns = ''
  let twigs = ''
  let gi = Math.floor(r() * 3)
  for (let x = 20 + r() * 60; x < W - 20; x += H * (0.3 + r() * 0.45), gi++) {
    if (Math.abs(x - px) < H * 0.4 || Math.abs(x - sx) < H * 0.5) continue
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.08 + r() * 0.05)
      const kind = (gi + k) % 3
      if (kind === 0) {
        const w = summerWillow(tx, y0 + H * 0.02, H * (0.16 + r() * 0.1), r)
        trunks += w.trunk
        crowns += w.crown
      } else if (kind === 1) {
        const w = willow(tx, y0 + H * 0.02, H * (0.14 + r() * 0.08), r)
        twigs += w.trunk + w.twigs
      } else {
        const p = poplar(tx, y0 + H * 0.02, H * (0.18 + r() * 0.08), r)
        trunks += p.trunk
        crowns += p.crown
      }
    }
  }
  add(out, 'ink', trunks)
  add(out, 'twig', twigs)
  add(out, 'leaf', crowns)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 4])
    if (k === 4) {
      // jemand sitzt auf dem Koffer und schreibt eine Karte
      add(out, 'roof', rect(x - H * 0.04, H * 0.975 - H * 0.05, H * 0.08, H * 0.05))
      const hand = person(c, x, H * 0.1, 1, 'sitz', H * 0.975 - H * 0.05)
      add(out, 'wall', rect(hand.x - 1, hand.y - H * 0.015, H * 0.025, H * 0.018))
    } else if (k === 0) {
      // Weidenzweig zum Abschied überreichen
      const hand = person(c, x - H * 0.04, H * 0.12, 1, 'steh')
      add(out, 'twig', `M${f(hand.x)} ${f(hand.y)} q${f(H * 0.02)} ${f(-H * 0.06)} ${f(H * 0.05)} ${f(-H * 0.04)} M${f(hand.x + H * 0.02)} ${f(hand.y - H * 0.04)} q${f(H * 0.005)} ${f(H * 0.03)} ${f(H * 0.002)} ${f(H * 0.05)}`)
      person(c, x + H * 0.05, H * 0.12, -1, 'steh')
    } else if (k === 1) {
      const tr = traveller(x, H * 0.975, H * 0.13, 1)
      add(out, 'ink', tr.body)
      add(out, 'inkfill', tr.head)
      add(out, 'accent', tr.case)
    } else if (k === 2) {
      person(c, x - H * 0.04, H * 0.12, -1, 'jubel')
      person(c, x + H * 0.04, H * 0.12, -1, 'jubel')
    } else {
      // Lotus im späten Sommer
      add(out, 'water', `M${f(x - H * 0.14)} ${f(H * 0.975)} Q${f(x)} ${f(H * 0.93)} ${f(x + H * 0.14)} ${f(H * 0.975)} Z`)
      add(out, 'leaf', `M${f(x - H * 0.07)} ${f(H * 0.94)} q${f(H * 0.035)} ${f(-H * 0.03)} ${f(H * 0.07)} 0 Z M${f(x + H * 0.01)} ${f(H * 0.93)} q${f(H * 0.035)} ${f(-H * 0.03)} ${f(H * 0.07)} 0 Z`)
      add(out, 'blossom', `M${f(x)} ${f(H * 0.92)} q${f(-H * 0.012)} ${f(-H * 0.02)} 0 ${f(-H * 0.035)} q${f(H * 0.012)} ${f(H * 0.015)} 0 ${f(H * 0.035)} Z`)
    }
  })
}

/** Wildgänse in V-Form, Spitze bei (x, y) nach links */
function geeseV(x: number, y: number, n: number, s: number): string {
  let d = ''
  for (let k = 0; k < n; k++) {
    const side = k % 2 ? 1 : -1
    const q = Math.ceil(k / 2)
    const bx = x + q * s * 1.3
    const by = y + side * q * s * 0.6
    d += `M${f(bx - s * 0.5)} ${f(by)} q${f(s * 0.25)} ${f(-s * 0.3)} ${f(s * 0.5)} 0 q${f(s * 0.25)} ${f(-s * 0.3)} ${f(s * 0.5)} 0`
  }
  return d
}

/** Stück einer Hochstraße, das in einem Bogen auf- oder abschwingt (立交桥): Fahrbahn als Band, Pfeiler darunter */
function ramp(x0: number, x1: number, y0: number, y1: number, ground: number, th: number): { deck: string; piers: string } {
  const mx = (x0 + x1) / 2
  const deck = `M${f(x0)} ${f(y0)} C${f(mx)} ${f(y0)} ${f(mx)} ${f(y1)} ${f(x1)} ${f(y1)} V${f(y1 + th)} C${f(mx)} ${f(y1 + th)} ${f(mx)} ${f(y0 + th)} ${f(x0)} ${f(y0 + th)} Z`
  let piers = ''
  for (let k = 1; k < 5; k++) {
    const t = k / 5
    const x = x0 + (x1 - x0) * t
    const s = t * t * (3 - 2 * t)
    const y = y0 + (y1 - y0) * s + th
    if (ground - y > 3) piers += rect(x - 1.5, y, 3, ground - y)
  }
  return { deck, piers }
}

/** Kleines Auto von der Seite, Räder bei y */
function car(x: number, y: number, s: number): { body: string; win: string } {
  const body = `M${f(x)} ${f(y - s * 0.1)} V${f(y - s * 0.28)} L${f(x + s * 0.2)} ${f(y - s * 0.3)} L${f(x + s * 0.32)} ${f(y - s * 0.48)} H${f(x + s * 0.7)} L${f(x + s * 0.82)} ${f(y - s * 0.3)} L${f(x + s)} ${f(y - s * 0.26)} V${f(y - s * 0.1)} Z` + circle(x + s * 0.22, y - s * 0.08, s * 0.09) + circle(x + s * 0.8, y - s * 0.08, s * 0.09)
  const win = `M${f(x + s * 0.36)} ${f(y - s * 0.44)} H${f(x + s * 0.66)} L${f(x + s * 0.74)} ${f(y - s * 0.31)} H${f(x + s * 0.3)} Z`
  return { body, win }
}

/** Fahrerin auf dem E-Roller mit Helm; gibt nichts zurück, zeichnet direkt */
function ebikeRider(c: Ctx, x: number, s: number, dir: number, helmet: InkClass = 'glow') {
  const y = c.H * 0.975
  const d = dir
  add(c.out, 'ink', `M${f(x - d * s * 0.32)} ${f(y - s * 0.1)} m-${f(s * 0.1)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(s * 0.2)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 -${f(s * 0.2)} 0 M${f(x + d * s * 0.32)} ${f(y - s * 0.1)} m-${f(s * 0.1)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(s * 0.2)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 -${f(s * 0.2)} 0`)
  add(c.out, 'roof', `M${f(x - d * s * 0.36)} ${f(y - s * 0.16)} L${f(x - d * s * 0.2)} ${f(y - s * 0.32)} H${f(x + d * s * 0.12)} L${f(x + d * s * 0.32)} ${f(y - s * 0.12)} L${f(x + d * s * 0.22)} ${f(y - s * 0.62)} L${f(x + d * s * 0.16)} ${f(y - s * 0.62)} L${f(x + d * s * 0.2)} ${f(y - s * 0.2)} H${f(x - d * s * 0.3)} Z`)
  const hip = { x: x - d * s * 0.08, y: y - s * 0.36 }
  add(c.out, 'ink', `M${f(hip.x)} ${f(hip.y)} L${f(x + d * s * 0.02)} ${f(y - s * 0.78)} L${f(x + d * s * 0.18)} ${f(y - s * 0.62)} M${f(hip.x)} ${f(hip.y)} L${f(x + d * s * 0.08)} ${f(y - s * 0.32)} V${f(y - s * 0.18)}`)
  add(c.out, 'inkfill', circle(x + d * s * 0.04, y - s * 0.88, s * 0.09))
  add(c.out, helmet, `M${f(x + d * s * 0.04 - s * 0.11)} ${f(y - s * 0.88)} a${f(s * 0.11)} ${f(s * 0.1)} 0 0 1 ${f(s * 0.22)} 0 Z`)
}

/** Verkehrspolizist auf seinem runden Podest unter dem Schirm, ein Arm gehoben */
function trafficPolice(c: Ctx, x: number, s: number) {
  const y = c.H * 0.975
  add(c.out, 'wall', rect(x - s * 0.22, y - s * 0.16, s * 0.44, s * 0.16))
  add(c.out, 'ink', `M${f(x + s * 0.2)} ${f(y - s * 0.16)} V${f(y - s * 1.25)}`)
  add(c.out, 'accent', `M${f(x - s * 0.1)} ${f(y - s * 1.15)} Q${f(x + s * 0.2)} ${f(y - s * 1.45)} ${f(x + s * 0.5)} ${f(y - s * 1.15)} Z`)
  person(c, x - s * 0.02, s * 0.85, 1, 'jubel', y - s * 0.16)
  add(c.out, 'roof', rect(x - s * 0.1, y - s * 1.08, s * 0.16, s * 0.04))
}

/**
 * HSK 4, Allein in Peking: klarer Septembertag, eine große Kreuzung mit Hochstraßen in Bögen übereinander, darauf Autos,
 * dahinter Hochhäuser; Schnurbäume am Rand. Unten E-Roller mit gelben Helmen, ein Verkehrspolizist, Leute an der Ampel
 */
function kreuzung(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.25 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.26, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // hinten blass die Türme der Stadt, vorn Gruppen aus Glastürmen und Wohnscheiben dicht beieinander, mit Lücken
  let back = ''
  for (let x = -20 + r() * 40; x < W + 20; x += H * (0.18 + r() * 0.25)) {
    const w = H * (0.06 + r() * 0.04)
    const h = H * (0.2 + r() * 0.08)
    back += rect(x, y0 - h, w, h) + (r() < 0.5 ? rect(x + w * 0.25, y0 - h - H * 0.025, w * 0.5, H * 0.025) : '')
  }
  add(out, 'far', back)
  const tw = { body: '', lines: '', shine: '', lit: '' }
  const sl = { body: '', lines: '', balconies: '', ac: '', poles: '', cloth: '', cloth2: '', cap: '' }
  // jede Gruppe gemischt: Glasturm, Wohnscheibe mit Wäsche, Wohnhaus mit eigenem Fensterbild und Dach, Kaufhaus mit
  // Schild und Läden unten; Breite und Höhe schwanken stark
  const mix = newTown()
  let gk = Math.floor(r() * 3)
  for (let x = -H * 0.1 + r() * 40; x < W + 20; ) {
    const n = 2 + Math.floor(r() * 3)
    let prev = -1
    for (let k = 0; k < n; k++) {
      let kind = [0, 1, 2, 2, 1, 0, 3, 2][Math.floor(r() * 8)]
      if (kind === prev) kind = (kind + 1) % 3
      prev = kind
      if (kind === 0) {
        const w = H * (0.08 + r() * 0.06)
        const t = glassTower(x, y0, w, H * (0.2 + r() * 0.1), gk++ % 3, r)
        for (const q of Object.keys(tw) as (keyof typeof tw)[]) tw[q] += t[q]
        x += w
      } else if (kind === 1) {
        const w = H * (0.16 + r() * 0.1)
        const b = slabBlock(x, y0, w, H * (0.14 + r() * 0.08), H, r, r() < 0.4)
        for (const q of Object.keys(sl) as (keyof typeof sl)[]) sl[q] += b[q]
        x += w
      } else if (kind === 2) {
        const w = H * (0.1 + r() * 0.1)
        house(mix, x, y0, w, H * (0.12 + r() * 0.1), H, r, pick(r, ['balkon', 'raster', 'paar', 'treppe'] as const), pick(r, ['haus', 'ziegel', 'staffel', 'flach'] as const), r() < 0.25, 0.06)
        x += w
      } else {
        const w = H * (0.2 + r() * 0.1)
        house(mix, x, y0, w, H * (0.08 + r() * 0.04), H, r, 'band', 'schild', true, 0.15)
        x += w
      }
      x += H * (0.008 + r() * 0.025)
    }
    x += H * (0.2 + r() * 0.3)
  }
  add(out, 'arch-far', tw.body + sl.body)
  add(out, 'roof', sl.cap + sl.ac)
  add(out, 'farline', tw.lines + sl.lines)
  add(out, 'wall', sl.balconies)
  add(out, 'twig', sl.poles)
  add(out, 'accent', sl.cloth)
  add(out, 'blossom', sl.cloth2)
  add(out, 'glow', tw.lit)
  drawTown(c, mix)
  // Hochstraßen: eine lange gerade Bahn, dazu Rampen in Bögen, die auf- und absteigen
  const deckY = y0 - H * 0.1
  const th = H * 0.018
  let decks = rect(-20, deckY, W + 40, th)
  let piers = ''
  for (let x = 20; x < W; x += H * 0.4) piers += rect(x - 2, deckY + th, 4, y0 - deckY - th)
  let cars = ''
  let wins = ''
  // obere Ebene in Stücken, an beiden Enden mit Rampen zur unteren; dazu Auffahrten vom Boden
  const upY = deckY - H * 0.07
  for (let x = 60 + r() * 80; x < W - 60; ) {
    const len = H * (0.5 + r() * 0.6)
    const rl = H * 0.35
    const a1 = ramp(x - rl, x, deckY, upY, deckY, th)
    const a2 = ramp(x + len, x + len + rl, upY, deckY, deckY, th)
    decks += a1.deck + a2.deck + rect(x, upY, len, th)
    piers += a1.piers + a2.piers
    for (let px = x + H * 0.1; px < x + len; px += H * 0.22) piers += rect(px - 1.5, upY + th, 3, deckY - upY - th)
    for (let cx = x + r() * H * 0.1; cx < x + len - H * 0.05; cx += H * (0.12 + r() * 0.15)) {
      const cr = car(cx, upY, H * 0.045)
      cars += cr.body
      wins += cr.win
    }
    if (r() < 0.6) {
      const g = ramp(x + len + rl + H * 0.1, x + len + rl + H * 0.6, y0, deckY, y0, th)
      decks += g.deck
      piers += g.piers
    }
    x += len + rl * 2 + H * (0.6 + r() * 0.6)
  }
  for (let x = r() * 60; x < W; x += H * (0.12 + r() * 0.2)) {
    const cr = car(x, deckY, H * 0.05)
    cars += cr.body
    wins += cr.win
  }
  add(out, 'arch-far', piers)
  add(out, 'roof', decks)
  add(out, 'roof', cars)
  add(out, 'wall', wins)
  // eine Fußgängerbrücke (天桥) mit Treppen und rotem Spruchband über die Straße
  const fx = between(c, W * 0.35)
  {
    const fw = H * 0.55
    const fy = y0 - H * 0.06
    add(out, 'arch', rect(fx - fw / 2, fy, fw, H * 0.012) + rect(fx - fw * 0.4, fy, 3, y0 - fy) + rect(fx + fw * 0.4, fy, 3, y0 - fy))
    add(out, 'ink', `M${f(fx - fw / 2)} ${f(fy)} L${f(fx - fw / 2 - H * 0.1)} ${f(y0)} M${f(fx + fw / 2)} ${f(fy)} L${f(fx + fw / 2 + H * 0.1)} ${f(y0)} M${f(fx - fw / 2)} ${f(fy - H * 0.015)} H${f(fx + fw / 2)}`)
    add(out, 'accent', rect(fx - fw * 0.3, fy + H * 0.012, fw * 0.6, H * 0.016))
    person(c, fx - fw * 0.15, H * 0.06, 1, 'geh', fy)
    person(c, fx + fw * 0.2, H * 0.055, -1, 'geh', fy)
  }
  // Schnurbäume, Ginkgos und Laubbäume am Straßenrand in Gruppen mit Lücken
  let trunks = ''
  let crowns = ''
  let gi = Math.floor(r() * 3)
  for (let x = 30 + r() * 60; x < W - 20; x += H * (0.3 + r() * 0.6), gi++) {
    if (Math.abs(x - fx) < H * 0.4 || r() < 0.15) continue
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.08 + r() * 0.04)
      const kind = (gi + k) % 3
      if (kind === 0) {
        const t = summerTree(tx, y0 + H * 0.03, H * (0.1 + r() * 0.06), r)
        trunks += t.trunk
        crowns += t.crown
      } else if (kind === 1) {
        const t = scholarTree(tx, y0 + H * 0.03, H * (0.12 + r() * 0.05), r)
        trunks += t.trunk
        crowns += t.crown
      } else {
        // Ginkgo im September noch grün
        const g = ginkgo(tx, y0 + H * 0.03, H * (0.15 + r() * 0.05), r)
        trunks += g.trunk
        crowns += g.crown
      }
    }
  }
  add(out, 'ink', trunks)
  add(out, 'leaf', crowns)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  // Fahrradstreifen
  let strip = ''
  for (let x = 0; x < W; x += H * 0.12) strip += rect(x, H * 0.985, H * 0.06, H * 0.006)
  add(out, 'wall', strip)
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [2, 4])
    if (k === 4) {
      // ein einzelner Radfahrer, eine Frau mit Einkaufstüten
      cyclist(c, x - H * 0.05, H * 0.12, -1)
      const hand = person(c, x + H * 0.08, H * 0.12, 1, 'geh')
      add(out, 'roof', rect(hand.x - H * 0.01, hand.y, H * 0.025, H * 0.03))
    } else if (k === 0) {
      ebikeRider(c, x - H * 0.06, H * 0.13, 1)
      ebikeRider(c, x + H * 0.08, H * 0.12, 1, 'accent')
    } else if (k === 1) trafficPolice(c, x, H * 0.13)
    else if (k === 2) {
      // Ampel und Wartende
      add(out, 'ink', `M${f(x + H * 0.09)} ${f(H * 0.975)} V${f(H * 0.8)}`)
      add(out, 'arch', rect(x + H * 0.075, H * 0.78, H * 0.03, H * 0.07))
      add(out, 'accent', circle(x + H * 0.09, H * 0.795, H * 0.009))
      person(c, x - H * 0.04, H * 0.12, 1, 'steh')
      person(c, x + H * 0.02, H * 0.11, 1, 'steh')
    } else {
      // Lena schiebt ihren neuen Roller
      const hand = person(c, x - H * 0.06, H * 0.12, 1, 'schieb')
      add(out, 'roof', `M${f(hand.x)} ${f(hand.y)} l${f(H * 0.02)} ${f(H * 0.07)} H${f(hand.x + H * 0.12)} M${f(hand.x + H * 0.03)} ${f(H * 0.965)} m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M${f(hand.x + H * 0.11)} ${f(H * 0.965)} m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0`)
    }
  })
}

/** Ziegelpagode wie am Weiming-See (博雅塔): schlank, viele schmale Dachgesimse übereinander; Boden bei y */
function brickPagoda(cx: number, y: number, w: number, h: number, n: number): { body: string; eaves: string; top: string } {
  const body = `M${f(cx - w / 2)} ${f(y)} L${f(cx - w * 0.36)} ${f(y - h)} H${f(cx + w * 0.36)} L${f(cx + w / 2)} ${f(y)} Z`
  let eaves = ''
  for (let k = 0; k < n; k++) {
    const t = (k + 1) / (n + 0.5)
    const ey = y - h * (0.18 + t * 0.82)
    const ew = w * (1 - t * 0.28) * 1.2
    eaves += rect(cx - ew / 2, ey, ew, h * 0.012)
  }
  const top = `M${f(cx - w * 0.2)} ${f(y - h)} L${f(cx)} ${f(y - h - w * 0.5)} L${f(cx + w * 0.2)} ${f(y - h)} Z`
  return { body, eaves, top }
}

/** Steinboot (石舫) am Ufer: flacher Rumpf, Halle darauf; Wasserlinie bei y */
function stoneBoat(x: number, y: number, s: number): { hull: string; hall: string } {
  const hull = `M${f(x)} ${f(y - s * 0.16)} H${f(x + s)} L${f(x + s * 0.9)} ${f(y)} H${f(x + s * 0.1)} Z`
  const hall = rect(x + s * 0.2, y - s * 0.36, s * 0.6, s * 0.2) + roof(x + s * 0.5, y - s * 0.36, s * 0.72, s * 0.12)
  return { hull, hall }
}

/** Schulgebäude mit Fahnenmast vor dem Sportplatz; Boden bei y */
function school(x: number, y: number, w: number, h: number): { body: string; win: string; pole: string; flag: string; track: string } {
  const body = rect(x, y - h, w, h) + rect(x + w * 0.42, y - h - h * 0.2, w * 0.16, h * 0.2)
  let win = ''
  for (let fy = y - h + h * 0.15; fy < y - h * 0.15; fy += h * 0.25) for (let fx = x + w * 0.05; fx < x + w * 0.95; fx += w * 0.1) win += rect(fx, fy, w * 0.06, h * 0.12)
  const px = x + w + h * 0.5
  const pole = `M${f(px)} ${f(y)} V${f(y - h * 1.5)}`
  const flag = `M${f(px)} ${f(y - h * 1.5)} q${f(h * 0.2)} ${f(-h * 0.06)} ${f(h * 0.4)} ${f(h * 0.02)} v${f(h * 0.24)} q${f(-h * 0.2)} ${f(-h * 0.08)} ${f(-h * 0.4)} ${f(-h * 0.02)} Z`
  const track = `M${f(px + h * 0.2)} ${f(y)} Q${f(px + h * 0.2)} ${f(y - h * 0.22)} ${f(px + h * 0.6)} ${f(y - h * 0.22)} H${f(px + h * 1.6)} Q${f(px + h * 2)} ${f(y - h * 0.22)} ${f(px + h * 2)} ${f(y)} Z`
  return { body, win, pole, flag, track }
}

/**
 * HSK 4, Im Masterstudium: Herbstanfang an der Uni, der Weiming-See mit der Ziegelpagode, dem Steinboot und Inseln mit
 * Weiden; weiter hinten die Mittelschule mit Fahne und Sportplatz, wo Lena Deutsch unterrichtet
 */
function weiming(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.6 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.46
  const px = between(c, W * 0.2)
  const sx = between(c, W * 0.7)
  // der See als Band, darin die Pagode, das Steinboot, Inseln
  add(out, 'water', `M-20 ${f(y0 - H * 0.005)} H${f(W + 20)} V${f(y0 + H * 0.06)} H-20 Z`)
  const pg = brickPagoda(px, y0, H * 0.07, H * 0.32, 12)
  add(out, 'arch-far', pg.body + pg.top)
  add(out, 'roof', pg.eaves)
  add(out, 'farline', `M${f(px)} ${f(y0 + H * 0.01)} V${f(y0 + H * 0.06)}`)
  const sb = stoneBoat(px + H * 0.4, y0 + H * 0.015, H * 0.2)
  add(out, 'wall', sb.hull)
  add(out, 'roof', sb.hall)
  let isles = ''
  let trunks = ''
  let crowns = ''
  let pav = ''
  let pt = ''
  let pp = ''
  let isle = Math.floor(r() * 4)
  for (let x = 60 + r() * 80; x < W - 40; x += H * (0.3 + r() * 0.35)) {
    if (Math.abs(x - px) < H * 0.25 || Math.abs(x - sx) < H * 0.9 || Math.abs(x - px - H * 0.5) < H * 0.2) continue
    const iw = H * (0.15 + r() * 0.2)
    isles += `M${f(x - iw / 2)} ${f(y0 + H * 0.01)} Q${f(x)} ${f(y0 - H * 0.04)} ${f(x + iw / 2)} ${f(y0 + H * 0.01)} Z`
    // jede Insel anders: Pavillon zwischen Kiefern, Weiden, eine einzelne alte Kiefer, Pappeln
    const kind = isle++ % 4
    if (kind === 0) {
      pav += pavilion(x, y0 - H * 0.01, H * 0.1)
      const p = pine(x + iw * 0.35, y0 - H * 0.005, H * 0.1, r, -1)
      pt += p.trunk
      pp += p.pads
    } else if (kind === 1) {
      const n = 1 + Math.floor(r() * 3)
      for (let k = 0; k < n; k++) {
        const w = summerWillow(x - iw * 0.25 + k * iw * 0.25, y0 - H * 0.005, H * (0.11 + r() * 0.08), r)
        trunks += w.trunk
        crowns += w.crown
      }
    } else if (kind === 2) {
      const p = pine(x, y0 - H * 0.005, H * (0.13 + r() * 0.04), r, r() < 0.5 ? 1 : -1)
      pt += p.trunk
      pp += p.pads
    } else
      for (let k = 0; k < 2; k++) {
        const p = poplar(x - iw * 0.15 + k * iw * 0.3, y0 - H * 0.005, H * (0.16 + r() * 0.06), r)
        trunks += p.trunk
        crowns += p.crown
      }
  }
  // am fernen Ufer die alten Gebäude des Yanyuan in Gruppen: Hallen mit grauem Walmdach, rote Säulen, manche
  // zweistöckig mit doppeltem Dach; zwischen den Gruppen Kiefern und Weiden am Ufer
  let campus = ''
  let campusRoofs = ''
  let campusCols = ''
  let campusWin = ''
  let campusWall = ''
  let gi0 = Math.floor(r() * 3)
  for (let x = -H * 0.1 + r() * 60; x < W + 20; gi0++) {
    if (Math.abs(x - px) < H * 0.22) {
      x = px + H * 0.24
      continue
    }
    if (x > sx - H * 0.95 && x < sx + H * 0.1) {
      x = sx + H * 0.1
      continue
    }
    const n = 2 + Math.floor(r() * 3)
    let prev = -1
    for (let k = 0; k < n && Math.abs(x - px) > H * 0.2 && !(x > sx - H * 0.95 && x < sx + H * 0.1); k++) {
      // Bauarten im Wechsel: Halle mit Walmdach und roten Säulen, zweistöckiger Bau mit Doppeldach und Galerie,
      // Torhaus in der weißen Mauer, langes Haus mit Satteldach und Gitterfenstern, Halle auf hoher Steinterrasse
      let kind = Math.floor(r() * 5)
      if (kind === prev) kind = (kind + 2) % 5
      prev = kind
      const bx = x
      let w: number
      if (kind === 0 || kind === 4) {
        w = H * (0.14 + r() * 0.12)
        const base = kind === 4 ? H * 0.025 : 0
        const h = H * (0.05 + r() * 0.02)
        if (base) {
          campus += rect(bx - H * 0.015, y0 - base, w + H * 0.03, base)
          campusWin += rect(bx + w * 0.4, y0 - base, w * 0.2, base)
          for (let q = 1; q < 4; q++) campusRoofs += rect(bx + w * 0.4, y0 - (q * base) / 4, w * 0.2, 0.8)
        }
        campus += rect(bx, y0 - base - h, w, h)
        campusRoofs += roof(bx + w / 2, y0 - base - h + H * 0.005, w * 1.18, H * (0.036 + r() * 0.014))
        const nc = 4 + Math.floor(r() * 4)
        for (let q = 1; q < nc; q++) campusCols += rect(bx + (q * w) / nc - 1, y0 - base - h * 0.85, 2, h * 0.85)
        if (r() < 0.5) campusWin += rect(bx + w * 0.42, y0 - base - h * 0.75, w * 0.16, h * 0.75)
      } else if (kind === 1) {
        w = H * (0.12 + r() * 0.06)
        const h = H * (0.09 + r() * 0.02)
        campus += rect(bx, y0 - h, w, h)
        campusRoofs += roof(bx + w / 2, y0 - h + H * 0.005, w * 1.18, H * 0.04) + roof(bx + w / 2, y0 - h * 0.5 + H * 0.004, w * 1.3, H * 0.028)
        campusRoofs += rect(bx - w * 0.05, y0 - h * 0.5 - H * 0.008, w * 1.1, 1.2)
        for (let lx = bx + w * 0.12; lx < bx + w * 0.88; lx += w * 0.08) campusWin += rect(lx, y0 - h * 0.88, w * 0.05, h * 0.24)
        for (let q = 1; q < 5; q++) campusCols += rect(bx + (q * w) / 5 - 1, y0 - h * 0.42, 2, h * 0.42)
      } else if (kind === 2) {
        // Torhaus mit roter Tür und Löwen davor, links und rechts die weiße Mauer mit grauer Ziegelkappe
        const ww = H * (0.12 + r() * 0.1)
        w = ww * 2 + H * 0.08
        const wh = H * 0.035
        campusWall += rect(bx, y0 - wh, w, wh)
        campusRoofs += rect(bx - 2, y0 - wh - H * 0.007, w + 4, H * 0.008)
        const gx = bx + ww
        campus += rect(gx, y0 - H * 0.06, H * 0.08, H * 0.06)
        campusRoofs += roof(gx + H * 0.04, y0 - H * 0.06 + H * 0.004, H * 0.11, H * 0.035)
        campusCols += rect(gx + H * 0.025, y0 - H * 0.045, H * 0.03, H * 0.045)
        campusWin += circle(gx + H * 0.037, y0 - H * 0.025, 0.9) + circle(gx + H * 0.043, y0 - H * 0.025, 0.9)
      } else {
        // langes Haus mit Satteldach, graue Ziegelwand, Gitterfenster
        w = H * (0.18 + r() * 0.12)
        const h = H * (0.045 + r() * 0.015)
        campus += rect(bx, y0 - h, w, h)
        campusRoofs += `M${f(bx - H * 0.008)} ${f(y0 - h)} L${f(bx + w * 0.06)} ${f(y0 - h - H * 0.03)} H${f(bx + w * 0.94)} L${f(bx + w + H * 0.008)} ${f(y0 - h)} Z`
        campusRoofs += rect(bx + w * 0.04, y0 - h - H * 0.036, H * 0.012, H * 0.01) + rect(bx + w * 0.96 - H * 0.012, y0 - h - H * 0.036, H * 0.012, H * 0.01)
        const nw = Math.max(2, Math.round(w / (H * 0.06)))
        for (let q = 0; q < nw; q++) {
          const wx = bx + (w * (q + 0.5)) / nw - H * 0.012
          campusWin += rect(wx, y0 - h * 0.75, H * 0.024, h * 0.4)
          campusRoofs += rect(wx + H * 0.0115, y0 - h * 0.75, 0.8, h * 0.4)
        }
      }
      x += w + H * (0.015 + r() * 0.03)
    }
    const gap = H * (0.15 + r() * 0.25)
    const tx = x + gap / 2
    if (Math.abs(tx - px) > H * 0.25 && tx < W - 20) {
      if (gi0 % 2) {
        const p = pine(tx, y0 + H * 0.002, H * (0.1 + r() * 0.04), r, r() < 0.5 ? 1 : -1)
        pt += p.trunk
        pp += p.pads
      } else {
        const w = summerWillow(tx, y0 + H * 0.002, H * (0.1 + r() * 0.04), r)
        trunks += w.trunk
        crowns += w.crown
      }
    }
    x += gap
  }
  add(out, 'wall', campusWall)
  add(out, 'arch-far', campus)
  add(out, 'accent', campusCols)
  add(out, 'wall', campusWin)
  add(out, 'roof', campusRoofs)
  add(out, 'mid', isles)
  add(out, 'arch', pav)
  add(out, 'ink', trunks + pt)
  add(out, 'inkfill', pp)
  add(out, 'leaf', crowns)
  const sc = school(sx - H * 0.5, y0, H * 0.5, H * 0.12)
  add(out, 'arch-far', sc.body)
  add(out, 'wall', sc.win)
  add(out, 'ink', sc.pole)
  add(out, 'accent', sc.flag + sc.track)
  mist(c, 0.47, 0.15)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [3, 2, 4])
    if (k === 4) {
      // Angler am Ufer
      const hand = person(c, x, H * 0.1, 1, 'sitz')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} Q${f(hand.x + H * 0.08)} ${f(hand.y - H * 0.1)} ${f(hand.x + H * 0.16)} ${f(hand.y - H * 0.06)} V${f(H * 0.97)}`)
      add(out, 'roof', rect(x - H * 0.06, H * 0.975 - H * 0.025, H * 0.03, H * 0.025))
    } else if (k === 0) {
      // Lesen auf der Bank am Ufer
      add(out, 'ink', bench(x - H * 0.08, H * 0.975, H * 0.16, H * 0.06))
      const hand = person(c, x - H * 0.02, H * 0.11, 1, 'sitz', H * 0.97)
      add(out, 'wall', rect(hand.x - 1, hand.y - H * 0.02, H * 0.03, H * 0.022))
      person(c, x + H * 0.04, H * 0.11, -1, 'sitz', H * 0.97)
    } else if (k === 1) {
      // Lena an der Tafel vor der Klasse
      add(out, 'leaf', rect(x - H * 0.14, H * 0.84, H * 0.16, H * 0.09))
      add(out, 'ink', `M${f(x - H * 0.12)} ${f(H * 0.86)} h${f(H * 0.06)} M${f(x - H * 0.12)} ${f(H * 0.88)} h${f(H * 0.1)}`)
      person(c, x + H * 0.04, H * 0.12, -1, 'schau')
      person(c, x + H * 0.11, H * 0.08, -1, 'sitz')
    } else if (k === 2) {
      // Umfrage: jemand mit Klemmbrett fragt eine Studentin
      const hand = person(c, x - H * 0.03, H * 0.12, 1, 'steh')
      add(out, 'wall', rect(hand.x - 1, hand.y - H * 0.03, H * 0.022, H * 0.03))
      person(c, x + H * 0.05, H * 0.12, -1, 'steh')
    } else cyclist(c, x, H * 0.12, i % 2 ? 1 : -1)
  })
  edgeTrees(c, (x, h) => {
    const w = summerWillow(x + 4, H * 0.975, h * 0.8, r)
    add(out, 'ink', w.trunk)
    add(out, 'leaf', w.crown)
  })
}

/** Turnhalle mit gewölbtem Dach und Glasfront, Spruchband über dem Eingang; Boden bei y */
function arenaHall(cx: number, y: number, w: number, h: number): { body: string; roofD: string; glass: string; banner: string; ribs: string } {
  const a = w / 2
  const body = rect(cx - a, y - h * 0.6, w, h * 0.6) + rect(cx - a * 0.3, y - h * 0.16, a * 0.6, h * 0.04)
  const roofD = `M${f(cx - a * 1.05)} ${f(y - h * 0.58)} Q${f(cx)} ${f(y - h * 1.25)} ${f(cx + a * 1.05)} ${f(y - h * 0.58)} Z`
  let glass = ''
  for (let k = 0; k < 9; k++) glass += rect(cx - a * 0.85 + k * a * 0.19, y - h * 0.5, a * 0.14, h * 0.3)
  const banner = rect(cx - a * 0.6, y - h * 0.58, w * 0.6, h * 0.08)
  // Rippen des Tonnendachs und Pfosten der Glasfront
  let ribs = ''
  for (let k = -3; k <= 3; k++) {
    const t = k / 4
    ribs += `M${f(cx + t * a * 1.05)} ${f(y - h * 0.58)} L${f(cx + t * a * 0.7)} ${f(y - h * (0.58 + 0.33 * (1 - t * t)))}`
  }
  ribs += `M${f(cx - a)} ${f(y - h * 0.15)} H${f(cx + a)}`
  return { body, roofD, glass, banner, ribs }
}

/** Chrysanthemenpyramide (菊花) im Oktober: gestufter Kegel aus Blütenpunkten in zwei Farben; Boden bei y */
function chrysanthemumTower(x: number, y: number, h: number, r: () => number): { base: string; gold: string; red: string } {
  const base = `M${f(x - h * 0.4)} ${f(y)} L${f(x)} ${f(y - h)} L${f(x + h * 0.4)} ${f(y)} Z`
  let gold = ''
  let red = ''
  for (let k = 0; k < 5; k++) {
    const yy = y - (k + 0.5) * (h / 5.4)
    const half = h * 0.38 * (1 - k / 5.4)
    for (let x0 = x - half; x0 <= x + half; x0 += h * 0.07) {
      const d = circle(x0, yy, h * 0.03)
      if ((k + Math.round(x0)) % 3 === 0 || r() < 0.2) red += d
      else gold += d
    }
  }
  return { base, gold, red }
}

/** Federball im Flug: Korb und Kopf */
function shuttle(x: number, y: number, s: number, a: number): string {
  const ca = Math.cos(a)
  const sa = Math.sin(a)
  const p = (dx: number, dy: number) => `${f(x + dx * ca - dy * sa)} ${f(y + dx * sa + dy * ca)}`
  return `M${p(0, -s * 0.12)} L${p(-s, -s * 0.45)} L${p(-s, s * 0.45)} L${p(0, s * 0.12)} Z` + circle(x + s * 0.12 * ca, y + s * 0.12 * sa, s * 0.16)
}

/**
 * HSK 4, Das Turnier: goldener Oktober vor der Sporthalle mit gewölbtem Dach, Chrysanthemenpyramiden und Fahnen, Bäume in
 * Rot und Gold; Federbälle fliegen. Unten Spielerinnen mit Schlägern, der Trainer, Lena mit verbundenem Arm, Fans
 */
function turnier(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.8 + r() * 80, 0.1)
  let sh = ''
  for (let k = 0; k < 6; k++) sh += shuttle(W * (0.1 + k * 0.16) + r() * 60, H * (0.06 + r() * 0.14), H * 0.025, (r() - 0.5) * 2)
  add(out, 'wall', sh)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const halls = [between(c, W * 0.25), between(c, W * 0.72)]
  // die neue Halle mit gewölbtem Dach; weiter hinten die alte Turnhalle der Universität mit Walmdach und Säulen
  // hinten blass weitere Bauten des Campus
  let back = ''
  for (let x = -20 + r() * 40; x < W + 20; x += H * (0.25 + r() * 0.3)) {
    const w = H * (0.12 + r() * 0.08)
    const h = H * (0.08 + r() * 0.06)
    back += rect(x, y0 - h, w, h) + (r() < 0.4 ? rect(x + w * 0.3, y0 - h - H * 0.05, w * 0.18, H * 0.05) : '')
  }
  add(out, 'far', back)
  const a = arenaHall(halls[0], y0, H * 0.8, H * 0.26)
  add(out, 'arch-far', a.body)
  add(out, 'roof', a.roofD)
  add(out, 'wall', a.glass)
  add(out, 'farline', a.ribs)
  add(out, 'accent', a.banner)
  {
    const ox = halls[1]
    const ow = H * 0.6
    const oh = H * 0.14
    add(out, 'arch-far', rect(ox - ow / 2, y0 - oh, ow, oh))
    add(out, 'roof', roof(ox, y0 - oh + H * 0.01, ow * 1.15, H * 0.08))
    let cols = ''
    for (let k = 0; k < 7; k++) cols += rect(ox - ow * 0.42 + k * ow * 0.14, y0 - oh * 0.85, ow * 0.05, oh * 0.85)
    add(out, 'wall', cols)
    add(out, 'accent', rect(ox - ow * 0.25, y0 - oh - H * 0.005, ow * 0.5, H * 0.025))
  }
  let base = ''
  let gold = ''
  let red = ''
  let poles = ''
  let flags = ''
  let trunks = ''
  let crowns = ''
  let crowns2 = ''
  let fruit = ''
  let pads = ''
  let flagGroups = 0
  let dorms = ''
  let dormCap = ''
  let dormWin = ''
  let gi = Math.floor(r() * 4)
  for (let x = 30 + r() * 60; x < W - 20; ) {
    if (Math.abs(halls[1] - x) < H * 0.45) {
      x += H * 0.8
      continue
    }
    if (Math.abs(halls[0] - x) < H * 0.5) {
      // vor der neuen Halle Chrysanthemen links und rechts
      for (const d of [-1, 1]) {
        const ct = chrysanthemumTower(x + d * H * 0.3, y0 + H * 0.02, H * 0.12, r)
        base += ct.base
        gold += ct.gold
        red += ct.red
      }
      x += H * 0.9
      continue
    }
    if (flagGroups < 2 && x > W * (0.1 + flagGroups * 0.45) && r() < 0.5) {
      // höchstens zwei Fahnenreihen, verschieden lang
      flagGroups++
      for (let k = 0; k < (flagGroups === 1 ? 4 : 3); k++) {
        const fx = x + k * H * 0.05
        poles += `M${f(fx)} ${f(y0 + H * 0.02)} V${f(y0 - H * 0.18)}`
        flags += `M${f(fx)} ${f(y0 - H * 0.18)} l${f(H * 0.022)} ${f(H * 0.01)} v${f(H * 0.07)} l${f(-H * 0.022)} ${f(-H * 0.01)} Z`
      }
      x += H * 0.3
    } else {
      // jede zweite Gruppe beginnt mit zwei Wohnheimen aus Backstein, dann Herbstbäume gemischt: rote Ahorne, goldene Ginkgos, Kakibäume mit Früchten, mal eine Kiefer
      if (gi % 2 === 0 && Math.abs(halls[0] - x) > H * 0.75 && Math.abs(halls[1] - x) > H * 0.75) {
        for (let q = 0; q < 2; q++) {
          const w = H * (0.2 + r() * 0.06)
          const h = H * (0.12 + r() * 0.04)
          dorms += rect(x, y0 - h, w, h)
          dormCap += rect(x - 2, y0 - h - H * 0.01, w + 4, H * 0.01)
          dormWin += windowRows(x, y0 - h, w, h, H)
          x += w + H * 0.015
        }
        x += H * 0.06
      }
      const n = 1 + Math.floor(r() * 3)
      for (let k = 0; k < n; k++) {
        const tx = x + k * H * (0.07 + r() * 0.05)
        const kind = (gi + k) % 4
        if (kind === 0) {
          const t = summerTree(tx, y0 + H * 0.02, H * (0.1 + r() * 0.07), r)
          trunks += t.trunk
          crowns += t.crown
        } else if (kind === 1) {
          const g = ginkgo(tx, y0 + H * 0.02, H * (0.14 + r() * 0.06), r)
          trunks += g.trunk
          crowns2 += g.crown
        } else if (kind === 2) {
          const p = persimmonTree(tx, y0 + H * 0.02, H * (0.12 + r() * 0.05), r)
          trunks += p.wood
          fruit += p.fruit
        } else {
          const p = pine(tx, y0 + H * 0.02, H * (0.11 + r() * 0.04), r, r() < 0.5 ? 1 : -1)
          trunks += p.trunk
          pads += p.pads
        }
      }
      gi++
      x += n * H * 0.09 + H * (0.08 + r() * 0.16)
    }
  }
  add(out, 'arch-far', dorms)
  add(out, 'roof', dormCap)
  add(out, 'wall', dormWin)
  add(out, 'ink', poles + trunks)
  add(out, 'inkfill', pads)
  add(out, 'accent', flags + crowns + fruit)
  add(out, 'glow', crowns2)
  add(out, 'leaf', base)
  add(out, 'glow', gold)
  add(out, 'accent', red)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [4, 1])
    if (k === 4) {
      // Mannschaft beim Aufwärmen in einer Reihe
      for (let q = 0; q < 3; q++) person(c, x - H * 0.08 + q * H * 0.08, H * (0.11 + (q % 2) * 0.01), 1, q % 2 ? 'lauf' : 'taiji')
    } else if (k === 0) {
      // Training: zwei Spielerinnen, Federball dazwischen
      for (const d of [1, -1]) {
        const hand = person(c, x - d * H * 0.09, H * 0.12, d, 'jubel')
        add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(d * H * 0.01)} ${f(-H * 0.035)}`)
        add(out, 'wall', `M${f(hand.x + d * H * 0.01)} ${f(hand.y - H * 0.05)} m-3 0 a3 4 0 1 0 6 0 a3 4 0 1 0 -6 0`)
      }
      add(out, 'wall', shuttle(x, H * 0.8, H * 0.02, 0.4))
    } else if (k === 1) {
      // Trainer mit Pfeife und Stoppuhr
      const hand = person(c, x, H * 0.13, -1, 'schau')
      add(out, 'roof', circle(hand.x, hand.y, H * 0.01))
      person(c, x - H * 0.08, H * 0.12, 1, 'lauf')
    } else if (k === 2) {
      // Lena mit Armschlinge schaut zu
      const hand = person(c, x, H * 0.12, 1, 'steh')
      add(out, 'wall', `M${f(x + H * 0.005)} ${f(H * 0.975 - H * 0.105)} L${f(hand.x + 2)} ${f(hand.y - 2)} L${f(x + H * 0.02)} ${f(H * 0.975 - H * 0.08)} Z`)
      person(c, x + H * 0.07, H * 0.12, -1, 'steh')
    } else {
      // Fans mit Spruchband
      add(out, 'ink', `M${f(x - H * 0.1)} ${f(H * 0.975)} V${f(H * 0.83)} M${f(x + H * 0.1)} ${f(H * 0.975)} V${f(H * 0.83)}`)
      add(out, 'accent', rect(x - H * 0.1, H * 0.83, H * 0.2, H * 0.05))
      person(c, x - H * 0.05, H * 0.11, 1, 'jubel')
      person(c, x + H * 0.05, H * 0.11, -1, 'jubel')
    }
  })
}

/** Paketstation: Regal mit gestapelten Kartons unter einem Vordach; Boden bei y */
function parcelStation(x: number, y: number, w: number, h: number, r: () => number): { shed: string; boxes: string; tape: string } {
  const shed = rect(x - w * 0.04, y - h, w * 1.08, h * 0.06) + `M${f(x)} ${f(y)} V${f(y - h)} M${f(x + w)} ${f(y)} V${f(y - h)}`
  let boxes = ''
  let tape = ''
  for (let fx = x + w * 0.04; fx < x + w * 0.94; ) {
    const bw = w * (0.08 + r() * 0.08)
    let fy = y
    const n = 1 + Math.floor(r() * 4)
    for (let k = 0; k < n; k++) {
      const bh = h * (0.12 + r() * 0.1)
      if (fy - bh < y - h * 0.9) break
      boxes += rect(fx, fy - bh, bw, bh)
      tape += `M${f(fx + bw / 2)} ${f(fy - bh)} v${f(bh * 0.4)}`
      fy -= bh + 0.5
    }
    fx += bw + 1
  }
  return { shed, boxes, tape }
}

/** Großer Bildschirm am Hochhaus mit der Zahl des Einkaufsfests 11.11 als Leuchtstriche */
function countdownScreen(x: number, y: number, w: number, h: number): { frame: string; digits: string } {
  const frame = rect(x, y, w, h)
  const s = h * 0.6
  let digits = ''
  const bar = (bx: number) => rect(bx, y + h * 0.2, w * 0.04, s)
  digits += bar(x + w * 0.16) + bar(x + w * 0.28) + circle(x + w * 0.46, y + h * 0.74, w * 0.025) + bar(x + w * 0.6) + bar(x + w * 0.72)
  return { frame, digits }
}

/** Stand mit Maroni aus dem großen Wok (糖炒栗子), Dampf; Boden bei y */
function chestnutStall(c: Ctx, x: number, s: number) {
  const y = c.H * 0.975
  add(c.out, 'arch', rect(x - s * 0.4, y - s * 0.4, s * 0.8, s * 0.4))
  add(c.out, 'inkfill', `M${f(x - s * 0.35)} ${f(y - s * 0.4)} Q${f(x)} ${f(y - s * 0.22)} ${f(x + s * 0.35)} ${f(y - s * 0.4)} Z`)
  let nuts = ''
  for (let k = 0; k < 5; k++) nuts += circle(x - s * 0.2 + k * s * 0.1, y - s * 0.43, s * 0.04)
  add(c.out, 'roof', nuts)
  add(c.out, 'ripple', steam(x - s * 0.1, y - s * 0.5, s * 0.5) + steam(x + s * 0.12, y - s * 0.5, s * 0.4))
  add(c.out, 'accent', rect(x - s * 0.4, y - s * 0.95, s * 0.8, s * 0.12))
  add(c.out, 'ink', `M${f(x - s * 0.38)} ${f(y - s * 0.4)} V${f(y - s * 0.83)} M${f(x + s * 0.38)} ${f(y - s * 0.4)} V${f(y - s * 0.83)}`)
  const hand = person(c, x + s * 0.55, s * 0.9, -1, 'schieb')
  add(c.out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(x + s * 0.05)} ${f(y - s * 0.4)}`)
}

/**
 * HSK 4, Ein kalter November: Wind treibt die letzten Blätter, kahle Bäume biegen sich; an den Hochhäusern leuchtet der
 * Bildschirm zum Einkaufsfest 11.11, darunter Paketstationen voller Kartons. Unten Lieferdreiräder, ein Maronistand und
 * Pauls kleine Praxis
 */
function novemberwind(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.5)} H-20 Z`)
  for (let x = 120 + r() * 200; x < W - 120; x += 360 + r() * 240) add(out, 'cloud', cloudStroke(x, H * (0.06 + r() * 0.12), 90 + r() * 60))
  // Windstriche und fliegende Blätter
  let wind = ''
  let leaves = ''
  for (let k = 0; k < W / 120; k++) {
    const x = r() * W
    const y = H * (0.05 + r() * 0.35)
    wind += `M${f(x)} ${f(y)} q${f(H * 0.08)} ${f(-H * 0.02)} ${f(H * 0.16)} 0 q${f(H * 0.04)} ${f(H * 0.01)} ${f(H * 0.02)} ${f(H * 0.03)}`
  }
  for (let k = 0; k < W / 40; k++) {
    const x = r() * W
    const y = H * (0.05 + r() * 0.8)
    leaves += `M${f(x)} ${f(y)} q${f(H * 0.012)} ${f(-H * 0.01)} ${f(H * 0.024)} 0 q${f(-H * 0.012)} ${f(H * 0.01)} ${f(-H * 0.024)} 0 Z`
  }
  add(out, 'farline', wind)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.26, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const scr = [between(c, W * 0.3), between(c, W * 0.78)]
  // eine Geschäftsstraße in Gruppen zu zwei, drei Häusern mit Läden unten, abends schon Licht in den Fenstern
  const sb = { body: '', win: '', shop: '', frame: '', sign: '', cap: '' }
  const street = newTown()
  let lit = ''
  const gaps: number[] = []
  let gi0 = Math.floor(r() * 2)
  for (let x = -H * 0.1 + r() * 40; x < W + 20; gi0++) {
    const hit = scr.find((s) => x > s - H * 0.42 && x < s + H * 0.42)
    if (hit !== undefined) {
      x = hit + H * 0.44
      continue
    }
    const n = 1 + Math.floor(r() * 4)
    for (let k = 0; k < n && !scr.some((s) => x + H * 0.2 > s - H * 0.42 && x < s + H * 0.42); k++) {
      // Häuser jedes anders: schmal und hoch oder breit und niedrig, eigenes Fensterbild und Dach, Läden unten
      const w = H * (0.08 + r() * 0.14)
      const h = H * (0.09 + r() * 0.13)
      if (r() < 0.3) {
        const b = streetBuilding(x, y0, w, h, H, r)
        for (const q of Object.keys(sb) as (keyof typeof sb)[]) sb[q] += b[q]
        for (let fy = y0 - h + H * 0.02; fy < y0 - H * 0.06; fy += H * 0.032) if (r() < 0.25) lit += rect(x + w * (0.15 + r() * 0.6), fy, H * 0.022, H * 0.016)
      } else
        house(street, x, y0, w, h, H, r, pick(r, ['raster', 'paar', 'balkon', 'hoch', 'treppe', 'band'] as const), pick(r, ['ziegel', 'haus', 'flach', 'staffel', 'schild', 'pult'] as const), true, 0.18)
      x += w + (r() < 0.3 ? H * 0.015 : 1)
    }
    const gap = H * (0.18 + r() * 0.24)
    gaps.push(x + gap / 2)
    x += gap
  }
  add(out, 'arch-far', sb.body)
  add(out, 'roof', sb.cap + sb.shop)
  add(out, 'wall', sb.win)
  add(out, 'glow', lit)
  add(out, 'ink', sb.frame)
  add(out, 'accent', sb.sign)
  drawTown(c, street)
  // links das Kaufhaus mit dem Countdown-Bildschirm und der Paketstation davor
  {
    const sx = scr[0]
    add(out, 'arch-far', rect(sx - H * 0.2, y0 - H * 0.32, H * 0.4, H * 0.32) + rect(sx - H * 0.22, y0 - H * 0.33, H * 0.44, H * 0.012))
    add(out, 'wall', windowRows(sx - H * 0.2, y0 - H * 0.15, H * 0.4, H * 0.11, H))
    const cs = countdownScreen(sx - H * 0.16, y0 - H * 0.3, H * 0.32, H * 0.14)
    add(out, 'accent', cs.frame)
    add(out, 'glow', cs.digits)
    const ps = parcelStation(sx - H * 0.18, y0, H * 0.36, H * 0.12, r)
    add(out, 'ink', ps.shed)
    add(out, 'roof', ps.boxes)
    add(out, 'wall', ps.tape)
  }
  // rechts eine alte Ladenstraße mit grauen Dächern, senkrechten roten Schildern und einer Laterne an der Traufe
  {
    const sx = scr[1]
    let walls = ''
    let tiles = ''
    let signs = ''
    for (let k = 0; k < 3; k++) {
      const hx = sx - H * 0.3 + k * H * 0.2
      const hh = H * (0.09 + (k % 2) * 0.03)
      walls += rect(hx, y0 - hh, H * 0.18, hh)
      tiles += roof(hx + H * 0.09, y0 - hh + H * 0.005, H * 0.22, H * 0.045)
      signs += rect(hx + H * 0.02, y0 - hh + H * 0.01, H * 0.025, hh * 0.6)
      if (k === 1) {
        const l = hangLantern(hx + H * 0.15, y0 - hh + H * 0.004, H * 0.035)
        add(out, 'accent', l.red)
        add(out, 'glow', l.gold)
      }
    }
    add(out, 'wall', walls)
    add(out, 'roof', tiles)
    add(out, 'accent', signs)
  }
  // kahle Bäume, im Wind geneigt, an manchen noch ein paar Blätter
  // dazu goldene Ginkgos, die noch Laub tragen, und kahle Pappeln, in Gruppen mit Lücken
  let wood = ''
  let gold = ''
  let gi = Math.floor(r() * 3)
  for (const x of gaps) {
    gi++
    if (x < 20 || x > W - 20 || scr.some((s) => Math.abs(s - x) < H * 0.38)) continue
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + (k - (n - 1) / 2) * H * (0.07 + r() * 0.04)
      const kind = (gi + k) % 3
      if (kind === 0) wood += bareTree(tx, y0 + H * 0.02, H * (0.12 + r() * 0.1), r, 1)
      else if (kind === 1) wood += barePoplar(tx, y0 + H * 0.02, H * (0.18 + r() * 0.1), r).wood
      else {
        const g = ginkgo(tx, y0 + H * 0.02, H * (0.14 + r() * 0.06), r)
        wood += g.trunk
        gold += g.crown
      }
    }
  }
  add(out, 'ink', wood)
  add(out, 'glow', gold)
  add(out, 'accent', leaves)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [3, 4])
    if (k === 4) {
      // Studentin trägt einen Stapel Kartons vom Paketberg nach Hause
      const hand = person(c, x + H * 0.04, H * 0.12, 1, 'trag')
      add(out, 'roof', rect(hand.x - H * 0.035, hand.y - H * 0.05, H * 0.04, H * 0.025) + rect(hand.x - H * 0.03, hand.y - H * 0.025, H * 0.035, H * 0.025))
      add(out, 'roof', rect(x - H * 0.12, H * 0.975 - H * 0.03, H * 0.05, H * 0.03) + rect(x - H * 0.07, H * 0.975 - H * 0.025, H * 0.04, H * 0.025) + rect(x - H * 0.105, H * 0.975 - H * 0.055, H * 0.04, H * 0.025))
      add(out, 'wall', rect(x - H * 0.1, H * 0.975 - H * 0.018, H * 0.02, H * 0.006))
    } else if (k === 0) {
      // Lieferdreirad mit Kasten voller Pakete
      const d = deliveryScooter(x, H * 0.975, H * 0.14, -1)
      add(out, 'ink', d.body + d.rider)
      add(out, 'roof', d.box)
      add(out, 'inkfill', d.head)
      add(out, 'roof', rect(x + H * 0.03, H * 0.975 - H * 0.12, H * 0.035, H * 0.03))
    } else if (k === 1) chestnutStall(c, x - H * 0.04, H * 0.14)
    else if (k === 2) {
      // Pauls Praxis: kleines Haus mit rotem Kreuz und warmem Fenster
      add(out, 'arch', rect(x - H * 0.1, H * 0.975 - H * 0.12, H * 0.2, H * 0.12))
      add(out, 'roof', rect(x - H * 0.11, H * 0.975 - H * 0.13, H * 0.22, H * 0.012))
      add(out, 'glow', rect(x - H * 0.07, H * 0.975 - H * 0.09, H * 0.05, H * 0.04))
      add(out, 'wall', rect(x + H * 0.02, H * 0.975 - H * 0.08, H * 0.04, H * 0.08))
      add(out, 'accent', rect(x - H * 0.012, H * 0.975 - H * 0.18, H * 0.024, H * 0.04) + rect(x - H * 0.025, H * 0.975 - H * 0.168, H * 0.05, H * 0.016))
    } else {
      // gegen den Wind, Schal und Mütze
      coatPerson(c, x - H * 0.03, H * 0.13, -1)
      coatPerson(c, x + H * 0.05, H * 0.12, -1)
    }
  })
}

/** Schnellzug mit spitzer Nase (动车), fährt nach links; Unterkante bei y */
function bulletTrain(x: number, y: number, car: number, n: number): { body: string; win: string; stripe: string } {
  const h = car * 0.2
  let body = `M${f(x)} ${f(y)} Q${f(x)} ${f(y - h * 0.8)} ${f(x + car * 0.5)} ${f(y - h)} H${f(x + car * n)} V${f(y)} Z`
  let win = ''
  for (let k = 0; k < n; k++) {
    if (k) body += `M${f(x + k * car)} ${f(y - h)} v${f(h)}`
    for (let q = 0; q < 6; q++) win += rect(x + k * car + car * (0.12 + q * 0.13) + (k ? 0 : car * 0.25), y - h * 0.72, car * 0.08, h * 0.28)
  }
  const stripe = rect(x + car * 0.1, y - h * 0.28, car * n - car * 0.1, h * 0.1)
  return { body, win, stripe }
}

/**
 * HSK 4, Opa wird achtzig: Dezember im Heimatdorf auf dem Land im Norden, Schnee auf den Feldern, der Schnellzug fährt auf
 * der Brücke vorbei; Hofhäuser mit Rauch und roten Laternen, ein Festzelt mit runden Tischen. Unten Kinder, Opa im
 * Stuhl, Langlebigkeitspfirsiche
 */
function heimatdorf(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.15 + r() * 100, 0.1)
  add(out, 'flake', flakes(r, 0, W, H * 0.02, H * 0.42, 0.6))
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.24, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  // Schnellzug auf der langen Brücke über die verschneiten Felder
  const by = H * 0.26
  add(out, 'far', viaduct(-20, W + 20, by, H * 0.2))
  const tx = W * 0.15 + r() * W * 0.2
  const bt = bulletTrain(tx, by, H * 0.3, 6)
  add(out, 'wall', bt.body)
  add(out, 'roof', bt.win)
  add(out, 'accent', bt.stripe)
  const y0 = H * 0.48
  // Dorf: Hofhäuser mit Satteldach und Schnee, Schornsteinrauch, Laternen an den Toren; dazwischen kahle Pappeln
  const tent = between(c, W * 0.62)
  let walls = ''
  let tiles = ''
  let snow = ''
  let smoke = ''
  let lred = ''
  let lgold = ''
  let wood = ''
  let doors = ''
  let nests = ''
  let fruit = ''
  let hk = Math.floor(r() * 7)
  let tk = Math.floor(r() * 3)
  for (let x = -20 + r() * 40; x < W + 20; ) {
    if (Math.abs(x - tent) < H * 0.55) {
      // etwas mehr als die Sperrbreite, sonst kann die Rundung die Schleife hier festhalten
      x = tent + H * 0.56
      continue
    }
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      // Folge statt Zufall, damit nie zwei gleiche Bauten nebeneinander stehen
      const kind = [1, 0, 2, 0, 1, 2, 0][hk++ % 7]
      if (kind === 2) {
        // Heuschober und Maisvorrat zwischen den Höfen
        const hw = H * (0.07 + r() * 0.04)
        tiles += `M${f(x)} ${f(y0)} Q${f(x)} ${f(y0 - hw * 0.9)} ${f(x + hw / 2)} ${f(y0 - hw)} Q${f(x + hw)} ${f(y0 - hw * 0.9)} ${f(x + hw)} ${f(y0)} Z`
        snow += `M${f(x + hw * 0.15)} ${f(y0 - hw * 0.7)} Q${f(x + hw / 2)} ${f(y0 - hw * 1.1)} ${f(x + hw * 0.85)} ${f(y0 - hw * 0.7)} Q${f(x + hw / 2)} ${f(y0 - hw * 0.8)} ${f(x + hw * 0.15)} ${f(y0 - hw * 0.7)} Z`
        x += hw + H * 0.03
        continue
      }
      const w = H * (kind ? 0.3 + r() * 0.1 : 0.16 + r() * 0.06)
      const h = H * (0.06 + r() * 0.02)
      if (kind === 1) {
        // Hof mit niedriger Mauer, Tor mit eigenem Dach in der Mitte, das Haus dahinter
        walls += rect(x + w * 0.15, y0 - h - H * 0.03, w * 0.7, h)
        tiles += roof(x + w / 2, y0 - h - H * 0.026, w * 0.78, H * 0.045)
        walls += rect(x, y0 - H * 0.035, w, H * 0.035)
        tiles += roof(x + w / 2, y0 - H * 0.05, H * 0.07, H * 0.03)
        doors += rect(x + w / 2 - H * 0.012, y0 - H * 0.05, H * 0.024, H * 0.05)
        snow += rect(x, y0 - H * 0.039, w, H * 0.006)
        if (r() < 0.7) smoke += steam(x + w * 0.7, y0 - h - H * 0.08, H * 0.08)
        for (const lx of [x + w / 2 - H * 0.03, x + w / 2 + H * 0.03]) {
          const l = hangLantern(lx, y0 - H * 0.045, H * 0.026)
          lred += l.red
          lgold += l.gold
        }
      } else {
        walls += rect(x, y0 - h, w, h)
        tiles += roof(x + w / 2, y0 - h + H * 0.004, w * 1.08, H * 0.05)
        snow += `M${f(x + w * 0.02)} ${f(y0 - h - H * 0.022)} Q${f(x + w / 2)} ${f(y0 - h - H * 0.016)} ${f(x + w * 0.98)} ${f(y0 - h - H * 0.022)} L${f(x + w * 0.76)} ${f(y0 - h - H * 0.044)} H${f(x + w * 0.24)} Z`
        if (r() < 0.5) doors += rect(x + w * 0.42, y0 - h * 0.75, w * 0.16, h * 0.75)
        else tiles += rect(x + w * 0.2, y0 - h * 0.7, w * 0.2, h * 0.35) + rect(x + w * 0.6, y0 - h * 0.7, w * 0.2, h * 0.35)
        if (r() < 0.6) smoke += steam(x + w * 0.8, y0 - h - H * 0.05, H * 0.08)
      }
      x += w + H * 0.02
    }
    // zwischen den Höfen kahle Pappeln mit Nest, ein Kakibaum mit den letzten Früchten oder ein krummer kahler Baum
    const pn = 1 + Math.floor(r() * 2)
    for (let k = 0; k < pn; k++, tk++) {
      const tx = x + H * 0.05 + k * H * (0.05 + r() * 0.04)
      if (tk % 3 === 0) {
        const p = barePoplar(tx, y0 + H * 0.01, H * (0.17 + r() * 0.1), r)
        wood += p.wood
        if (r() < 0.5) nests += nest(p.nest.x, p.nest.y, H * 0.013).ball
      } else if (tk % 3 === 1) {
        const p = persimmonTree(tx, y0 + H * 0.01, H * (0.11 + r() * 0.04), r)
        wood += p.wood
        fruit += p.fruit
      } else wood += bareTree(tx, y0 + H * 0.01, H * (0.1 + r() * 0.06), r, r() < 0.5 ? 1 : -1)
    }
    x += pn * H * 0.06 + H * (0.1 + r() * 0.3)
  }
  add(out, 'ink', wood)
  add(out, 'inkfill', nests)
  add(out, 'accent', fruit)
  add(out, 'arch-far', walls)
  add(out, 'roof', tiles)
  add(out, 'snow', snow)
  add(out, 'accent', doors)
  add(out, 'ripple', smoke)
  add(out, 'accent', lred)
  add(out, 'glow', lgold)
  // Festzelt mit runden Tischen (流水席)
  add(out, 'accent', `M${f(tent - H * 0.45)} ${f(y0 - H * 0.12)} L${f(tent - H * 0.38)} ${f(y0 - H * 0.2)} H${f(tent + H * 0.38)} L${f(tent + H * 0.45)} ${f(y0 - H * 0.12)} Z`)
  add(out, 'ink', `M${f(tent - H * 0.42)} ${f(y0)} V${f(y0 - H * 0.12)} M${f(tent)} ${f(y0)} V${f(y0 - H * 0.12)} M${f(tent + H * 0.42)} ${f(y0)} V${f(y0 - H * 0.12)}`)
  let tables = ''
  let guests = ''
  for (let k = 0; k < 4; k++) {
    const t = tent - H * 0.3 + k * H * 0.2
    tables += `M${f(t - H * 0.06)} ${f(y0 - H * 0.03)} a${f(H * 0.06)} ${f(H * 0.015)} 0 1 0 ${f(H * 0.12)} 0 a${f(H * 0.06)} ${f(H * 0.015)} 0 1 0 ${f(-H * 0.12)} 0 Z`
    guests += circle(t - H * 0.07, y0 - H * 0.055, H * 0.012) + circle(t + H * 0.07, y0 - H * 0.055, H * 0.012) + circle(t, y0 - H * 0.065, H * 0.012)
  }
  add(out, 'wall', tables)
  add(out, 'inkfill', guests)
  for (let k = 0; k < 5; k++) {
    const l = hangLantern(tent - H * 0.36 + k * H * 0.18, y0 - H * 0.12, H * 0.035)
    add(out, 'glow', l.gold)
    add(out, 'accent', l.red)
  }
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  add(out, 'snow', `M-20 ${f(H * 0.945)} Q${f(W * 0.25)} ${f(H * 0.935)} ${f(W * 0.5)} ${f(H * 0.945)} T${f(W + 20)} ${f(H * 0.945)} V${f(H * 0.955)} H-20 Z`)
  lowSpots(c, 160 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [2, 4])
    if (k === 4) {
      // Jiaozi machen am Tisch im Hof
      add(out, 'roof', rect(x - H * 0.08, H * 0.925, H * 0.16, H * 0.012))
      add(out, 'ink', `M${f(x - H * 0.07)} ${f(H * 0.975)} V${f(H * 0.937)} M${f(x + H * 0.07)} ${f(H * 0.975)} V${f(H * 0.937)}`)
      let dumplings = ''
      for (let q = 0; q < 5; q++) dumplings += `M${f(x - H * 0.06 + q * H * 0.025)} ${f(H * 0.925)} a${f(H * 0.01)} ${f(H * 0.009)} 0 0 1 ${f(H * 0.02)} 0 Z`
      add(out, 'wall', dumplings)
      coatPerson(c, x - H * 0.12, H * 0.11, 1, 'steh')
      coatPerson(c, x + H * 0.12, H * 0.1, -1, 'steh')
    } else if (k === 0) {
      // Opa im Stuhl, die Enkel gratulieren
      add(out, 'ink', `M${f(x - H * 0.06)} ${f(H * 0.975)} V${f(H * 0.89)} M${f(x + H * 0.02)} ${f(H * 0.975)} V${f(H * 0.93)} M${f(x - H * 0.06)} ${f(H * 0.93)} H${f(x + H * 0.02)}`)
      person(c, x - H * 0.03, H * 0.11, 1, 'sitz', H * 0.93)
      coatPerson(c, x + H * 0.07, H * 0.09, -1, 'jubel')
      coatPerson(c, x + H * 0.13, H * 0.07, -1, 'jubel')
    } else if (k === 1) {
      // Tisch mit Langlebigkeitspfirsichen (寿桃)
      add(out, 'roof', rect(x - H * 0.08, H * 0.92, H * 0.16, H * 0.012))
      add(out, 'ink', `M${f(x - H * 0.07)} ${f(H * 0.975)} V${f(H * 0.93)} M${f(x + H * 0.07)} ${f(H * 0.975)} V${f(H * 0.93)}`)
      let buns = ''
      let tips = ''
      for (const [dx, dy] of [
        [-0.04, 0],
        [0, 0],
        [0.04, 0],
        [-0.02, -0.03],
        [0.02, -0.03],
      ]) {
        const bx = x + H * dx
        const byy = H * (0.905 + dy)
        buns += `M${f(bx - H * 0.018)} ${f(byy)} Q${f(bx - H * 0.02)} ${f(byy - H * 0.03)} ${f(bx)} ${f(byy - H * 0.036)} Q${f(bx + H * 0.02)} ${f(byy - H * 0.03)} ${f(bx + H * 0.018)} ${f(byy)} Z`
        tips += circle(bx, byy - H * 0.028, H * 0.007)
      }
      add(out, 'wall', buns)
      add(out, 'blossom', tips)
    } else if (k === 2) {
      // Kinder mit roten Umschlägen
      for (const dx of [-0.04, 0.04]) {
        const hand = coatPerson(c, x + H * dx, H * 0.09, dx < 0 ? 1 : -1, 'steh')
        add(out, 'accent', rect(hand.x - 1, hand.y - H * 0.02, H * 0.016, H * 0.024))
      }
    } else {
      // Video-Anruf aus Hamburg: jemand hält das Handy hoch
      const hand = coatPerson(c, x, H * 0.13, 1, 'schau')
      add(out, 'glow', rect(hand.x - 1, hand.y - H * 0.03, H * 0.018, H * 0.03))
      coatPerson(c, x + H * 0.06, H * 0.12, -1, 'steh')
    }
  })
  edgeTrees(c, (x, h, d) => {
    add(out, 'ink', bareTree(x, H * 0.975, h, r, d))
  })
}

export const DRAW_HSK4: Record<Hsk4Scene, (c: Ctx) => void> = {
  kaiserstadt,
  wolkenmeer,
  hamburg,
  magnolien,
  gaeste,
  haitang,
  altbau,
  aufforstung,
  kunstviertel,
  lesesaal,
  guozijian,
  abschluss,
  bergstrasse,
  fackelfest,
  abschied,
  kreuzung,
  weiming,
  turnier,
  novemberwind,
  heimatdorf,
}

/** Werkzeug der kleinen Bilder (scenery.ts): Berge mit der Form der großen Rolle und Boden */
export interface MiniKit {
  out: InkShape[]
  W: number
  H: number
  hills2: (base: number, style: 'sanft' | 'steil' | 'karst', top: number, wide: [number, number], gap: [number, number]) => unknown
  ground: (y: number, wet?: boolean) => void
}

/** Kleines Bild einer HSK-4-Rolle für „Alle Rollen“, Kennzeichen links und in der Mitte */
export function miniHsk4(kind: Hsk4Scene, k: MiniKit) {
  const { out, H, hills2, ground } = k
  switch (kind) {
    case 'kaiserstadt': {
      add(out, 'sun', circle(10, H * 0.3, 4))
      add(out, 'far', `M2 ${f(H * 0.72)} Q20 ${f(H * 0.3)} 40 ${f(H * 0.72)} Z`)
      add(out, 'arch', pavilion(21, H * 0.42, 9))
      const p = palaceHall(64, H * 0.84, 30, 20, 0)
      add(out, 'wall', p.terrace)
      add(out, 'accent', p.body + rect(80, H * 0.84 - 4, 30, 4))
      add(out, 'glow', p.roofs)
      add(out, 'snow', p.snow)
      ground(0.84)
      break
    }
    case 'wolkenmeer': {
      hills2(0.6, 'steil', 0.18, [16, 26], [4, 14])
      add(out, 'snow', `M-2 ${f(H * 0.56)} H${f(k.W + 2)} V${f(H * 0.7)} H-2 Z`)
      add(out, 'ink', `M6 ${f(H * 0.4)} Q30 ${f(H * 0.3)} 52 ${f(H * 0.2)}`)
      add(out, 'arch', plane(58, H * 0.18, 16, 6))
      const t = terminal(36, H * 0.86, 52, 10)
      add(out, 'arch', t.glass)
      add(out, 'glow', t.roof)
      ground(0.86)
      break
    }
    case 'hamburg': {
      add(out, 'ink', 'M10 4 l-2 7 M24 2 l-2 7 M40 6 l-2 7 M62 3 l-2 7 M78 5 l-2 7')
      const w = warehouse(4, H * 0.74, 14, 14, () => 0.5)
      const w2 = warehouse(19, H * 0.74, 14, 16, () => 0.5)
      add(out, 'arch', w.brick + w.gable + w2.brick + w2.gable)
      const ch = concertHall(40, H * 0.74, 26, 22)
      add(out, 'arch', ch.base)
      add(out, 'roof', ch.glass)
      add(out, 'ink', ch.roof)
      ground(0.74, true)
      add(out, 'accent', `M74 ${f(H * 0.68)} q5 -6 10 0 Z`)
      add(out, 'ink', `M79 ${f(H * 0.68)} v7`)
      break
    }
    case 'magnolien': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 6])
      const o = officeBlock(34, H * 0.84, 20, 26, () => 0.5)
      add(out, 'arch', o.body)
      add(out, 'accent', o.sign)
      add(out, 'wall', rect(37, H * 0.84 - 22, 14, 2) + rect(37, H * 0.84 - 16, 14, 2) + rect(37, H * 0.84 - 10, 14, 2))
      const m = magnolia(14, H * 0.84, 30, () => 0.5)
      add(out, 'ink', m.wood)
      add(out, 'wall', m.flowers)
      add(out, 'blossom', m.flowers2)
      ground(0.84)
      break
    }
    case 'gaeste': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      const fh = factoryHall(2, H * 0.84, 32, 10)
      add(out, 'arch', fh.body + fh.lights)
      const rs = restaurant(58, H * 0.84, 30, 24)
      add(out, 'arch', rs.body)
      add(out, 'roof', rs.roofs)
      add(out, 'glow', rs.lit)
      add(out, 'accent', circle(48, H * 0.84 - 9, 1.6) + circle(68, H * 0.84 - 9, 1.6))
      ground(0.84)
      break
    }
    case 'haitang': {
      hills2(0.62, 'sanft', 0.34, [44, 64], [-8, 8])
      const co = corridor(30, 80, H * 0.66, 10)
      add(out, 'arch', co.posts)
      add(out, 'roof', co.roofD)
      add(out, 'accent', co.rail)
      ground(0.7, true)
      const t = crabapple(14, H, 36, () => 0.5)
      add(out, 'ink', t.wood)
      add(out, 'blossom', t.pink)
      add(out, 'wall', t.white)
      break
    }
    case 'altbau': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      const ob = oldBlock(8, H * 0.84, 34, 5, 5.4, () => 0.3)
      add(out, 'arch', ob.body)
      add(out, 'wall', ob.win)
      add(out, 'roof', ob.ac)
      const ob2 = oldBlock(46, H * 0.84, 28, 4, 5.4, () => 0.6)
      add(out, 'arch', ob2.body)
      add(out, 'wall', ob2.win)
      add(out, 'snow', circle(80, 8, 1.2) + circle(86, 16, 1) + circle(76, 22, 1.2))
      ground(0.84)
      break
    }
    case 'aufforstung': {
      hills2(0.66, 'sanft', 0.3, [50, 76], [-8, 6])
      add(out, 'ink', windTurbine(20, H * 0.5, 14, 0.5) + windTurbine(34, H * 0.52, 11, 1.4))
      ground(0.8)
      let t = ''
      for (let x = 44; x < 84; x += 7) t += circle(x, H * 0.8 - 5 - (x - 44) * 0.08, 2.6)
      add(out, 'inkfill', t)
      add(out, 'accent', `M50 ${f(H * 0.8 - 8)} v-10 l6 2 l-6 2`)
      break
    }
    case 'kunstviertel': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      const sh = sawtoothHall(4, H * 0.84, 46, 10, 4)
      add(out, 'arch', sh.body)
      add(out, 'wall', sh.glass)
      add(out, 'arch', `M56 ${f(H * 0.84)} L58 ${f(H * 0.84 - 30)} H62 L64 ${f(H * 0.84)} Z`)
      add(out, 'accent', circle(20, H * 0.84 - 5, 3))
      add(out, 'ink', `M50 ${f(H * 0.84 - 6)} V${f(H * 0.84 - 16)} H78 V${f(H * 0.84 - 6)}`)
      ground(0.84)
      break
    }
    case 'lesesaal': {
      add(out, 'moon', circle(74, H * 0.22, 3.4))
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      const lb = libraryHall(30, H * 0.84, 40, 16)
      add(out, 'arch', lb.body)
      add(out, 'halo', lb.glass)
      add(out, 'inkfill', lb.readers)
      const wi = wisteria(56, 84, H * 0.84, 12, () => 0.5)
      add(out, 'ink', wi.frame)
      add(out, 'blossom', wi.racemes)
      ground(0.84)
      break
    }
    case 'guozijian': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      const b = biyong(28, H * 0.8, 26, 26)
      add(out, 'water', b.moat)
      add(out, 'accent', b.body)
      add(out, 'glow', b.roofs + b.knob)
      const t = oldCypress(66, H * 0.84, 30, () => 0.5)
      add(out, 'inkfill', t.trunk + t.crown)
      add(out, 'wall', stele(82, H * 0.84, 12).stone)
      ground(0.84)
      break
    }
    case 'abschluss': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      add(out, 'inkfill', flyingCap(14, 8, 4, 0.3) + flyingCap(26, 14, 3.4, -0.4) + flyingCap(8, 18, 3, 0.1))
      ground(0.7, true)
      const et = eggTheatre(54, H * 0.7, 46, 18)
      add(out, 'arch', et.dome)
      add(out, 'glow', et.glass)
      break
    }
    case 'bergstrasse': {
      hills2(0.62, 'steil', 0.12, [24, 40], [-6, 4])
      const cb = cableBridge(10, 74, H * 0.56, 14)
      add(out, 'arch', cb.towers + cb.deck)
      add(out, 'ink', cb.cables)
      const co = coach(30, H * 0.56, 10)
      add(out, 'wall', co.body)
      add(out, 'accent', co.stripe)
      ground(0.84, true)
      break
    }
    case 'fackelfest': {
      add(out, 'star', circle(10, 5, 0.9) + circle(24, 10, 0.9) + circle(60, 4, 0.9) + circle(46, 12, 0.9))
      hills2(0.62, 'steil', 0.2, [30, 46], [-6, 6])
      const sh = stiltHouse(8, H * 0.8, 18, 18, () => 0.3)
      add(out, 'ink', sh.posts)
      add(out, 'arch', sh.body)
      add(out, 'roof', sh.roofD)
      add(out, 'glow', sh.lit)
      ground(0.8)
      const bf = bonfire(52, H * 0.8, 10)
      add(out, 'halo', bf.halo)
      add(out, 'accent', bf.flames)
      add(out, 'glow', bf.core)
      break
    }
    case 'abschied': {
      add(out, 'sun', circle(16, H * 0.4, 5))
      hills2(0.66, 'sanft', 0.4, [50, 70], [-8, 6])
      const lp = longPavilion(46, H * 0.84, 34, 22)
      add(out, 'accent', lp.posts)
      add(out, 'roof', lp.roofD)
      const w = summerWillow(80, H * 0.84, 26, () => 0.5)
      add(out, 'ink', w.trunk)
      add(out, 'inkfill', w.crown)
      ground(0.84)
      break
    }
    case 'kreuzung': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      add(out, 'arch', rect(40, H * 0.84 - 30, 9, 30) + rect(52, H * 0.84 - 22, 8, 22) + rect(64, H * 0.84 - 26, 9, 26))
      const rp = ramp(2, 48, H * 0.84, H * 0.84 - 16, H * 0.84, 3)
      add(out, 'arch', rp.deck + rp.piers + rect(30, H * 0.84 - 10, 60, 3))
      add(out, 'roof', car(56, H * 0.84 - 10, 8).body)
      ground(0.84)
      break
    }
    case 'weiming': {
      hills2(0.62, 'sanft', 0.36, [50, 70], [-8, 6])
      ground(0.74, true)
      const pg = brickPagoda(22, H * 0.74, 8, 26, 9)
      add(out, 'arch', pg.body + pg.top)
      add(out, 'roof', pg.eaves)
      const sb = stoneBoat(44, H * 0.78, 22)
      add(out, 'wall', sb.hull)
      add(out, 'roof', sb.hall)
      const w = summerWillow(80, H * 0.74, 22, () => 0.5)
      add(out, 'ink', w.trunk)
      add(out, 'inkfill', w.crown)
      break
    }
    case 'turnier': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      const a = arenaHall(34, H * 0.84, 46, 20)
      add(out, 'arch', a.body)
      add(out, 'roof', a.roofD)
      add(out, 'accent', a.banner)
      const ct = chrysanthemumTower(72, H * 0.84, 18, () => 0.5)
      add(out, 'glow', ct.gold)
      add(out, 'accent', ct.red)
      add(out, 'wall', shuttle(14, 10, 4, 0.4) + shuttle(64, 6, 3.4, -0.3))
      ground(0.84)
      break
    }
    case 'novemberwind': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      add(out, 'arch', rect(10, H * 0.84 - 28, 40, 28))
      const cs = countdownScreen(14, H * 0.84 - 25, 32, 12)
      add(out, 'accent', cs.frame)
      add(out, 'glow', cs.digits)
      add(out, 'roof', rect(54, H * 0.84 - 6, 8, 6) + rect(63, H * 0.84 - 9, 8, 9) + rect(57, H * 0.84 - 12, 8, 6))
      add(out, 'accent', 'M76 10 q2 -2 4 0 q-2 2 -4 0 Z M84 18 q2 -2 4 0 q-2 2 -4 0 Z M70 22 q2 -2 4 0 q-2 2 -4 0 Z')
      ground(0.84)
      break
    }
    case 'heimatdorf': {
      hills2(0.6, 'sanft', 0.36, [50, 70], [-8, 6])
      add(out, 'arch', viaduct(-2, 114, H * 0.5, 8))
      const bt = bulletTrain(16, H * 0.5, 14, 3)
      add(out, 'wall', bt.body)
      add(out, 'accent', bt.stripe)
      add(out, 'arch', rect(10, H * 0.86 - 8, 26, 8) + rect(46, H * 0.86 - 7, 22, 7))
      add(out, 'roof', roof(23, H * 0.86 - 7.5, 30, 5) + roof(57, H * 0.86 - 6.5, 26, 5))
      add(out, 'snow', rect(14, H * 0.86 - 12, 18, 1.4) + rect(48, H * 0.86 - 11, 18, 1.4))
      add(out, 'accent', circle(18, H * 0.86 - 4, 1.4) + circle(28, H * 0.86 - 4, 1.4))
      ground(0.86)
      break
    }
  }
}
