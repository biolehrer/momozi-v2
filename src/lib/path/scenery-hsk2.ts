// Landschaften der acht HSK-2-Rollen (Lenas erster Winter und Frühling in Peking), in derselben Pinselsprache wie
// HSK 1 (scenery-hsk1.ts): Gipfel mit Pinselspuren, Bauten und Bäume in den Lücken zwischen den Stationen, Nebel in der
// Mitte, unten eine Wiese, ein Ufer, eine Gasse oder ein Graben mit kleinen Leuten. Im Winter tragen Dächer, Kiefern und
// kahle Bäume Schnee; kahle Bäume haben Krebsscheren-Äste (蟹爪枝), wie sie die Tuschmalerei für Winterbäume nimmt

import {
  add,
  archBridge,
  archMirror,
  between,
  bicycle,
  circle,
  cloudStroke,
  controlTower,
  cornerTower,
  crestAt,
  type Ctx,
  type InkClass,
  f,
  firecrackers,
  firework,
  flakes,
  foreBank,
  free,
  geese,
  gourd,
  herbRack,
  highrises,
  jasmine,
  kite,
  lampAt,
  lantern,
  lanternString,
  library,
  lightString,
  lowSpots,
  massifs,
  metroEntrance,
  mist,
  mountains,
  multiArchBridge,
  person as personAt,
  plane,
  rect,
  roof,
  shophouse,
  skyline,
  sky,
  smooth,
  snowCaps,
  snowman,
  stall,
  steam,
  swallow,
  teahouse,
  teaPicker,
  train,
  viaduct,
  waterBand,
  clusterSpots,
} from './ink'
import type { Pt } from './roll'
import {
  type Bag,
  bambooGrove,
  bellTower,
  bikeRider as bikeRiderAt,
  dotTree,
  blossomTree,
  emit,
  greatWallFine,
  house,
  midHills,
  pagodaFine,
  paifangFine,
  pavilionFine,
  pine,
  put,
  trunk,
  village,
  willowTree,
  wisp,
} from './scenery-hsk1'

export const SCENES_HSK2 = ['stadt-schnee', 'einkaufsstrasse', 'eissee', 'kraeuter', 'campus', 'fruehlingsfest', 'flug', 'pfirsich'] as const
type Scene = (typeof SCENES_HSK2)[number]

/* --------------------------------------------------------------- Werkzeug --------------------------------------------------------------- */

/** Schnee auf einem Dach aus `roof(cx, y, w, h)`: der obere Teil bis zum First, unten leicht gewellt */
export function snowRoof(cx: number, y: number, w: number, h: number): string {
  const a = w / 2
  return (
    `M${f(cx - a * 0.8)} ${f(y - h * 0.46)} Q${f(cx - a * 0.64)} ${f(y - h * 0.62)} ${f(cx - a * 0.5)} ${f(y - h - 1)} H${f(cx + a * 0.5)}` +
    ` Q${f(cx + a * 0.64)} ${f(y - h * 0.62)} ${f(cx + a * 0.8)} ${f(y - h * 0.46)} Q${f(cx + a * 0.5)} ${f(y - h * 0.62)} ${f(cx + a * 0.3)} ${f(y - h * 0.7)}` +
    ` Q${f(cx)} ${f(y - h * 0.62)} ${f(cx - a * 0.3)} ${f(y - h * 0.72)} Q${f(cx - a * 0.55)} ${f(y - h * 0.6)} ${f(cx - a * 0.8)} ${f(y - h * 0.46)} Z`
  )
}

/**
 * Winterbaum ohne Laub: Stamm als Schlauch, Äste in Absätzen, die sich zu feinen Krebsscheren-Zweigen gabeln. Mit
 * `snow` liegen kleine Schneepolster oben auf den Astgabeln. `far` zeichnet ihn blass für die Ferne
 */
export function winterTree(b: Bag, x: number, y: number, h: number, r: () => number, lean = 1, snow = false, far = false) {
  const t = trunk(x, y, h * 0.42, Math.max(far ? 1.2 : 1.8, h * 0.055), lean * 0.4, r, 0.3)
  put(b, far ? 'arch' : 'inkfill', t.d)
  let main = ''
  let fine = ''
  let caps = ''
  const grow = (x0: number, y0: number, a: number, len: number, depth: number) => {
    let px = x0
    let py = y0
    let d = `M${f(px)} ${f(py)}`
    const seg = 2 + Math.floor(r() * 2)
    for (let i = 0; i < seg; i++) {
      // geknickt statt gebogen: jeder Abschnitt dreht ein Stück, nach oben gezogen
      a += (r() - 0.5) * 0.8
      a += (-Math.PI / 2 - a) * 0.15
      const l = len / seg
      px += Math.cos(a) * l
      py += Math.sin(a) * l
      d += ` L${f(px)} ${f(py)}`
      if (depth > 0 && r() < 0.75) grow(px, py, a + (r() < 0.5 ? -0.8 : 0.8), len * 0.55, depth - 1)
      if (snow && depth > 0 && r() < 0.5) caps += `M${f(px - l * 0.35)} ${f(py + 0.6)} q${f(l * 0.35)} ${f(-2.6)} ${f(l * 0.7)} 0 Z`
    }
    if (depth >= 2) main += d
    else fine += d
  }
  const top = t.top
  const n = 3 + Math.floor(r() * 2)
  for (let k = 0; k < n; k++) {
    const p = k === n - 1 ? top : t.at(0.55 + k * 0.15)
    grow(p.x, p.y, -Math.PI / 2 + (k % 2 ? 0.75 : -0.75) * (0.5 + r() * 0.6) + lean * 0.1, h * (0.32 + r() * 0.16), 2)
  }
  put(b, far ? 'farline' : 'ink', main)
  put(b, 'twig', fine)
  if (snow) put(b, 'snow', caps)
}

/** Blühender oder fruchtender Laubbaum: Tupfenbaum (点叶) wie in HSK 1, dazu Blüten in der Krone in der Klasse `flower` */
export function flowerTree(b: Bag, x: number, y: number, h: number, r: () => number, flower: InkClass, far = false, tint: InkClass = 'leaf') {
  dotTree(b, x, y, h, r, far, tint)
  const cx = x
  const cy = y - h * 0.68
  const R = h * 0.34
  let d = ''
  for (let k = 0; k < 14 + h * 0.2; k++) {
    const a = r() * Math.PI * 2
    const rr = Math.sqrt(r()) * R
    d += circle(cx + Math.cos(a) * rr * 1.05, cy - R * 0.1 + Math.sin(a) * rr * 0.7, Math.max(0.9, h * (0.012 + r() * 0.01)))
  }
  put(b, flower, d)
}

/** Unten steht niemand genau unter einer Station: zu nahe Figuren rücken ein Stück zur Seite */
export function nudge(c: Ctx, x: number, m = 22): number {
  for (const p of c.pts) if (Math.abs(p.x - x) < m) return p.x + (x < p.x ? -m : m)
  return x
}

/** keine Station über der Strecke x0..x1 (für breite Dinge unten wie Stände oder ein Picknicktuch) */
export function clear(c: Ctx, x0: number, x1: number): boolean {
  return c.pts.every((p) => p.x < x0 - 18 || p.x > x1 + 18)
}

export function person(c: Ctx, x: number, s: number, dir: number, pose: Parameters<typeof personAt>[4], y = c.H * 0.975) {
  return personAt(c, y > c.H * 0.85 ? nudge(c, x, 27) : x, s, dir, pose, y)
}

export function bikeRider(c: Ctx, x: number, s: number, dir: number) {
  bikeRiderAt(c, nudge(c, x, 44), s, dir)
}

/** Kiefer in der Ferne: Stamm und drei, vier flache Nadelpolster übereinander, oben kleiner; mit Schnee auf jedem Polster */
export function farPine(b: Bag, x: number, y: number, h: number, r: () => number, snow: boolean) {
  const n = 3 + Math.floor(r() * 2)
  let pads = ''
  let caps = ''
  const lean = r() < 0.5 ? 1 : -1
  for (let k = 0; k < n; k++) {
    const t = 0.38 + (k / n) * 0.58
    const w = h * (0.3 - (k / n) * 0.12) * (0.8 + r() * 0.4)
    // Polster wechselnd links und rechts vom Stamm, das oberste zur Seite der Neigung
    const side = k === n - 1 ? lean : k % 2 ? 1 : -1
    const cx = x + side * w * 0.55
    const cy = y - h * t
    const ph = h * 0.09
    pads += smooth([[cx - w, cy + ph * 0.3], [cx - w * 0.5, cy - ph * 0.6], [cx, cy - ph], [cx + w * 0.55, cy - ph * 0.55], [cx + w, cy + ph * 0.3], [cx, cy + ph * 0.45]])
    if (snow) caps += smooth([[cx - w * 0.9, cy + ph * 0.05], [cx - w * 0.45, cy - ph * 0.7], [cx, cy - ph * 1.05], [cx + w * 0.5, cy - ph * 0.65], [cx + w * 0.9, cy + ph * 0.05], [cx, cy - ph * 0.3]])
  }
  put(b, 'farline', `M${f(x)} ${f(y)} q${f(-h * 0.06)} ${f(-h * 0.5)} ${f(h * 0.04)} ${f(-h * 0.95)}`)
  put(b, 'arch', pads)
  if (snow) put(b, 'snow', caps)
}

/** Figur mit etwas in der Hand: Tüte, Koffer, Rucksack, Schirm, Kandierte-Früchte-Spieß (糖葫芦) */
export function walker(c: Ctx, x: number, s: number, dir: number, item: 'tuete' | 'koffer' | 'rucksack' | 'schirm' | 'spiess' | '' = '', y = c.H * 0.975) {
  const { out } = c
  const pose = item === 'schirm' || item === 'spiess' ? 'steh' : 'geh'
  const hand = person(c, x, s, dir, pose, y)
  if (item === 'tuete') {
    add(out, 'accent', rect(hand.x - s * 0.08, hand.y, s * 0.17, s * 0.2))
    add(out, 'ink', `M${f(hand.x - s * 0.04)} ${f(hand.y)} l${f(s * 0.045)} ${f(-s * 0.05)} l${f(s * 0.045)} ${f(s * 0.05)}`)
  } else if (item === 'koffer') {
    const kx = hand.x + dir * s * 0.12
    add(out, 'roof', rect(kx - s * 0.12, y - s * 0.36, s * 0.24, s * 0.33))
    add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(kx)} ${f(y - s * 0.36)} M${f(kx - s * 0.08)} ${f(y)} h${f(s * 0.16)}`)
  } else if (item === 'rucksack') {
    const bx = x - dir * s * 0.12
    add(out, 'accent', smooth([[bx - s * 0.08, y - s * 0.86], [bx + s * 0.06, y - s * 0.88], [bx + s * 0.07, y - s * 0.56], [bx - s * 0.09, y - s * 0.58]]))
  } else if (item === 'schirm') {
    const top = { x: hand.x, y: y - s * 1.32 }
    add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(top.x)} ${f(top.y)}`)
    add(out, 'accent', `M${f(top.x - s * 0.36)} ${f(top.y + s * 0.12)} Q${f(top.x)} ${f(top.y - s * 0.24)} ${f(top.x + s * 0.36)} ${f(top.y + s * 0.12)} Q${f(top.x)} ${f(top.y + s * 0.04)} ${f(top.x - s * 0.36)} ${f(top.y + s * 0.12)} Z`)
  } else if (item === 'spiess') {
    // Strohbündel auf einer Stange, ringsum Spieße mit roten Früchten
    const sx = hand.x
    const sy = y - s * 1.3
    add(out, 'ink', `M${f(sx)} ${f(y)} L${f(sx)} ${f(sy - s * 0.1)}`)
    add(out, 'roof', smooth([[sx - s * 0.08, sy + s * 0.15], [sx - s * 0.1, sy - s * 0.08], [sx, sy - s * 0.18], [sx + s * 0.1, sy - s * 0.08], [sx + s * 0.08, sy + s * 0.15]]))
    let berries = ''
    let sticks = ''
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.42
      const ex = sx + Math.cos(a) * s * 0.3
      const ey = sy + Math.sin(a) * s * 0.3
      sticks += `M${f(sx)} ${f(sy)} L${f(ex)} ${f(ey)}`
      for (let j = 0; j < 3; j++) berries += circle(sx + Math.cos(a) * s * (0.16 + j * 0.06), sy + Math.sin(a) * s * (0.16 + j * 0.06), s * 0.028)
    }
    add(out, 'twig', sticks)
    add(out, 'accent', berries)
  }
  return hand
}

/** Stadtbus mit Fensterband, Tür, Rädern und rotem Streifen; Schnee auf dem Dach. y ist die Straße, s die Länge */
function cityBus(b: Bag, x: number, y: number, s: number, dir: number, snow: boolean) {
  const h = s * 0.3
  const bot = y - s * 0.05
  const top = bot - h
  const x0 = x - s / 2
  const x1 = x + s / 2
  const nose = dir > 0 ? x1 : x0
  const tail = dir > 0 ? x0 : x1
  put(b, 'wall', `M${f(tail)} ${f(bot)} V${f(top + h * 0.12)} Q${f(tail)} ${f(top)} ${f(tail + dir * h * 0.12)} ${f(top)} H${f(nose - dir * h * 0.3)} Q${f(nose)} ${f(top)} ${f(nose)} ${f(top + h * 0.35)} V${f(bot)} Z`)
  let win = ''
  for (let k = 0; k < 6; k++) win += rect(Math.min(tail, nose) + s * (0.04 + k * 0.125) + (dir > 0 ? 0 : s * 0.12), top + h * 0.14, s * 0.1, h * 0.34)
  put(b, 'inkfill', win + `M${f(nose - dir * s * 0.08)} ${f(top + h * 0.12)} L${f(nose - dir * 1)} ${f(top + h * 0.38)} V${f(top + h * 0.5)} H${f(nose - dir * s * 0.08)} Z`)
  put(b, 'accent', rect(x0 + 1, top + h * 0.62, s - 2, h * 0.08))
  put(b, 'farline', rect(nose - dir * s * 0.2 - s * 0.04, top + h * 0.14, s * 0.08, h * 0.8))
  const R = h * 0.17
  put(b, 'inkfill', circle(tail + dir * s * 0.18, bot, R) + circle(nose - dir * s * 0.2, bot, R))
  put(b, 'wall', circle(tail + dir * s * 0.18, bot, R * 0.4) + circle(nose - dir * s * 0.2, bot, R * 0.4))
  if (snow) put(b, 'snow', `M${f(tail + dir * 3)} ${f(top + 0.5)} Q${f(x)} ${f(top - 3.5)} ${f(nose - dir * h * 0.35)} ${f(top + 0.5)} Z`)
}

/** Haltestelle: Dach auf zwei Pfosten, Schild an einer Stange */
function busStop(b: Bag, x: number, y: number, s: number) {
  put(b, 'ink', `M${f(x)} ${f(y - s * 0.3)} m${f(-s * 0.4)} ${f(s * 0.3)} V${f(y - s * 0.8)} M${f(x + s * 0.4)} ${f(y)} V${f(y - s * 0.8)} M${f(x + s * 0.62)} ${f(y)} V${f(y - s * 1.05)}`)
  put(b, 'roof', `M${f(x - s * 0.55)} ${f(y - s * 0.8)} L${f(x - s * 0.5)} ${f(y - s * 0.9)} H${f(x + s * 0.5)} L${f(x + s * 0.55)} ${f(y - s * 0.8)} Z`)
  put(b, 'snow', rect(x - s * 0.5, y - s * 0.93, s, 2.2))
  put(b, 'accent', rect(x + s * 0.55, y - s * 1.12, s * 0.14, s * 0.12))
  put(b, 'farline', `M${f(x - s * 0.38)} ${f(y - s * 0.3)} H${f(x + s * 0.38)}`)
}

/** Ofen für geröstete Süßkartoffeln (烤红薯): Fass auf einem Dreirad, Dampf */
function yamStove(b: Bag, c: Ctx, x: number, y: number, s: number) {
  put(b, 'inkfill', smooth([[x - s * 0.18, y - s * 0.2], [x - s * 0.2, y - s * 0.62], [x, y - s * 0.68], [x + s * 0.2, y - s * 0.62], [x + s * 0.18, y - s * 0.2]]))
  put(b, 'glow', rect(x - s * 0.08, y - s * 0.46, s * 0.16, s * 0.12))
  put(b, 'ink', `M${f(x - s * 0.3)} ${f(y - s * 0.2)} H${f(x + s * 0.3)} M${f(x - s * 0.22)} ${f(y - s * 0.2)} L${f(x - s * 0.26)} ${f(y - s * 0.1)} M${f(x + s * 0.3)} ${f(y - s * 0.2)} l${f(s * 0.14)} ${f(-s * 0.22)}`)
  put(b, 'inkfill', circle(x - s * 0.24, y - s * 0.08, s * 0.08) + circle(x + s * 0.22, y - s * 0.08, s * 0.08))
  put(b, 'twig', steam(x, y - s * 0.72, s * 0.5))
  person(c, x + s * 0.5, s * 0.95, -1, 'steh', y)
}

/** Reihe Hofhäuser von hinten: graue Dächer mit First, auf Wunsch mit Schnee, dazwischen Winterbäume */
function roofRow(c: Ctx, y: number, snow: boolean) {
  const { W, H, r } = c
  const b: Bag = {}
  // Höfe in Gruppen, gestaffelt in der Tiefe, mit Bäumen dazwischen statt Dächern im gleichen Takt
  for (const p of clusterSpots(r, -10 + r() * 20, W, [H * 0.14, H * 0.2], [2, 5], [H * 0.25, H * 0.6])) {
    const x = p.x
    const yy = y + p.dy * H * 0.025
    if (p.first) winterTree(b, x - H * 0.12, yy + H * 0.03, H * (0.13 + r() * 0.05), r, 1, snow, true)
    const w = H * (0.1 + r() * 0.08)
    const h = H * (0.04 + r() * 0.012)
    // Giebelwand, Dach mit dunkler Traufe; im Winter liegt der Schnee auf der ganzen Dachfläche, nur Traufe und First bleiben grau
    put(b, 'arch-far', rect(x - w * 0.42, yy - 1, w * 0.84, H * 0.04))
    put(b, 'roof', roof(x, yy, w, h))
    if (snow) put(b, 'snow', `M${f(x - w * 0.44)} ${f(yy - h * 0.5)} Q${f(x - w * 0.32)} ${f(yy - h * 0.62)} ${f(x - w * 0.25)} ${f(yy - h + 1)} H${f(x + w * 0.25)} Q${f(x + w * 0.32)} ${f(yy - h * 0.62)} ${f(x + w * 0.44)} ${f(yy - h * 0.5)} Q${f(x)} ${f(yy - h * 0.32)} ${f(x - w * 0.44)} ${f(yy - h * 0.5)} Z`)
    put(b, 'farline', `M${f(x - w * 0.26)} ${f(yy - h)} H${f(x + w * 0.26)} M${f(x - w * 0.45)} ${f(yy - h * 0.42)} Q${f(x)} ${f(yy - h * 0.26)} ${f(x + w * 0.45)} ${f(yy - h * 0.42)}`)
    if (r() < 0.15) winterTree(b, x + w * 0.62, yy + H * 0.03, H * 0.15, r, 1, snow, true)
  }
  emit(c, b, ['arch', 'arch-far', 'roof', 'snow', 'farline', 'twig'])
}

/** Hutong-Mauer unten: graue Ziegel, Kappe, Tore mit roten Flügeln; zu Neujahr mit Spruchbändern und 福. Gibt die Tore zurück */
function laneWall(c: Ctx, wy: number, gates: number[], festive: boolean, snow: boolean) {
  const { W, H, r } = c
  const b: Bag = {}
  put(b, 'arch', `M-20 ${f(wy - H * 0.085)} H${f(W + 20)} V${f(wy)} H-20 Z`)
  put(b, 'roof', `M-20 ${f(wy - H * 0.095)} H${f(W + 20)} v${f(H * 0.012)} H-20 Z`)
  if (snow) put(b, 'snow', `M-20 ${f(wy - H * 0.097)} H${f(W + 20)} v3 H-20 Z`)
  let brick = `M-20 ${f(wy - H * 0.082)} H${f(W + 20)} M-20 ${f(wy - H * 0.012)} H${f(W + 20)}`
  for (let x = r() * 30; x < W; x += 40 + r() * 90) {
    const yy = wy - H * (0.015 + r() * 0.035)
    brick += `M${f(x)} ${f(yy)} h${f(H * 0.03)} M${f(x + H * 0.015)} ${f(yy + H * 0.012)} h${f(H * 0.03)}`
  }
  put(b, 'farline', brick)
  for (const gx of gates) {
    const gw = H * 0.13
    const gh = H * 0.135
    put(b, 'arch', rect(gx - gw / 2, wy - gh, gw, gh))
    put(b, 'roof', roof(gx, wy - gh + 1, gw * 1.7, H * 0.05))
    if (snow) put(b, 'snow', snowRoof(gx, wy - gh + 1, gw * 1.7, H * 0.05))
    put(b, 'accent', rect(gx - gw * 0.33, wy - gh * 0.76, gw * 0.31, gh * 0.76) + rect(gx + gw * 0.02, wy - gh * 0.76, gw * 0.31, gh * 0.76))
    put(b, 'glow', circle(gx - gw * 0.08, wy - gh * 0.4, 1.3) + circle(gx + gw * 0.08, wy - gh * 0.4, 1.3))
    put(b, 'arch', circle(gx - gw * 0.62, wy - H * 0.014, H * 0.014) + circle(gx + gw * 0.62, wy - H * 0.014, H * 0.014))
    if (festive) {
      // Spruchbänder links und rechts, Querband, 福 als Raute auf jedem Flügel
      const s = gw * 0.09
      put(b, 'accent', rect(gx - gw * 0.5, wy - gh * 0.8, gw * 0.08, gh * 0.68) + rect(gx + gw * 0.42, wy - gh * 0.8, gw * 0.08, gh * 0.68) + rect(gx - gw * 0.3, wy - gh * 0.94, gw * 0.6, gh * 0.1))
      put(b, 'glow', `M${f(gx - gw * 0.17)} ${f(wy - gh * 0.55 - s)} l${f(s)} ${f(s)} l${f(-s)} ${f(s)} l${f(-s)} ${f(-s)} Z M${f(gx + gw * 0.17)} ${f(wy - gh * 0.55 - s)} l${f(s)} ${f(s)} l${f(-s)} ${f(s)} l${f(-s)} ${f(-s)} Z`)
    }
    for (const k of [-1, 1]) {
      const l = lantern(gx + k * gw * 0.72, wy - gh * 0.9, H * 0.019)
      put(b, 'ink', l.cord)
      put(b, 'accent', l.body)
    }
  }
  put(b, 'ground', `M-20 ${f(wy)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  if (snow) put(b, 'snow', `M-20 ${f(wy + 1)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  emit(c, b)
}

/**
 * Stellen für die Leute unten, im Abstand `gap` (Teile von H), nicht an Toren, Bäumen oder Ständen (`avoid`). Die Leute
 * sind so klein, dass sie unter den Beschriftungen stehen dürfen; nur das Siegel bleibt frei
 */
export function crowdSpots(c: Ctx, from: number, gap: [number, number], avoid: number[], m: number): number[] {
  const { W, H, r } = c
  const xs: number[] = []
  for (let x = from + r() * 60; x < W - 60; x += H * (gap[0] + r() * gap[1])) {
    const at = nudge(c, x, 34)
    if (avoid.every((a) => Math.abs(a - at) > m) && Math.abs(c.seal.x - at) > H * 0.25 && !xs.some((o) => Math.abs(o - at) < H * 0.2)) xs.push(at)
  }
  return xs
}

/* ----------------------------------------------------------------- Rollen ----------------------------------------------------------------- */

/** Einheit 1, Unterwegs in der Stadt: Peking im Schnee, Hochhäuser mit Fernsehturm, Hochbahn, Kohlehügel mit Pavillon, Gasse mit Bus */
function stadtSchnee(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'flake', flakes(r, 0, W, H * 0.02, H * 0.42, 1.3))
  for (let x = 260 + r() * 200; x < W - 120; x += 520 + r() * 300) add(out, 'cloud', cloudStroke(x, H * (0.08 + r() * 0.06), 70 + r() * 40))
  const back = massifs(r, W, { base: H * 0.44, top: H * 0.16, vary: H * 0.06, wide: [H * 1.1, H * 1.8], gap: [-H * 0.3, H * 0.2], shoulders: 2 })
  add(out, 'far2', skyline(back.peaks, H * 0.44, H, 'sanft'))
  add(out, 'snow', snowCaps(back.main, back.peaks, H * 0.44, 'sanft', 0.22))
  // ferne Stadt in zwei Gruppen, der Fernsehturm in der ersten
  for (const [a, b, tower] of [
    [0.04, 0.3, true],
    [0.8, 0.98, false],
  ] as const) {
    const hr = highrises(r, W * a, W * b, H * 0.47, H, tower)
    add(out, 'arch-far', hr.body)
    add(out, 'farline', hr.lines)
    add(out, 'snow', hr.snow)
  }
  // Kohlehügel (景山) mit dem Pavillon auf dem Gipfel, verschneite Kiefern am Hang
  const jx = between(c, W * 0.66)
  const jh: Bag = {}
  put(jh, 'far', smooth([[jx - H * 0.6, H * 0.47], [jx - H * 0.3, H * 0.38], [jx - H * 0.08, H * 0.29], [jx + H * 0.1, H * 0.3], [jx + H * 0.35, H * 0.39], [jx + H * 0.62, H * 0.47]], false) + ' Z')
  emit(c, jh, ['far'])
  const jp: Bag = {}
  for (const k of [-0.48, -0.4, -0.3, -0.2, 0.18, 0.27, 0.36, 0.5]) farPine(jp, jx + k * H, H * (0.34 + Math.abs(k) * 0.24), H * (0.08 + r() * 0.04), r, true)
  emit(c, jp, ['farline', 'arch', 'snow'])
  add(out, 'arch-far', pavilionFine(jx, H * 0.3, H * 0.13))
  add(out, 'snow', snowRoof(jx, H * 0.3 - H * 0.065 + 1, H * 0.143, H * 0.029) + snowRoof(jx, H * 0.3 - H * 0.065 - H * 0.026, H * 0.086, H * 0.026))
  // Hochbahn mit Zug: Rampen führen an beiden Enden hinunter in den Nebel
  const vx0 = W * 0.26
  const vx1 = Math.min(jx - H * 0.7, vx0 + Math.max(600, W * 0.3))
  const ramp = H * 0.3
  const vy = H * 0.34
  if (vx1 > vx0 + 200) {
    add(out, 'arch', viaduct(vx0, vx1, vy, H * 0.12))
    add(
      out,
      'arch',
      `M${f(vx0)} ${f(vy)} L${f(vx0 - ramp)} ${f(vy + H * 0.13)} v4.5 L${f(vx0)} ${f(vy + 4.5)} Z` +
        `M${f(vx1)} ${f(vy)} L${f(vx1 + ramp)} ${f(vy + H * 0.13)} v4.5 L${f(vx1)} ${f(vy + 4.5)} Z`,
    )
    const t = train(vx0 + (vx1 - vx0) * 0.3, vy, H * 0.2, 4)
    add(out, 'arch', t.cars)
    add(out, 'wall', t.windows)
    add(out, 'snow', rect(vx0, vy - 1.5, vx1 - vx0, 1.6))
  }
  mist(c, 0.4, 0.2)
  for (let x = r() * 300; x < W; x += 500 + r() * 400) wisp(c, x, H * (0.4 + r() * 0.05), H * (1 + r() * 0.6), H * 0.06)
  // Dächer der Hofhäuser im Schnee
  roofRow(c, H * 0.69, true)
  add(out, 'mid', `M-20 ${f(H * 0.72)} H${f(W + 20)} V${f(H)} H-20 Z`)
  foreBank(c, 'schnee')
  // unten: Haltestelle mit Bus, Radfahrer, ein Verkäufer mit kandierten Früchten, ein Süßkartoffelofen, U-Bahn-Eingang
  const low: Bag = {}
  winterTree(low, 18, H * 0.97, H * 0.5, r, 1, true)
  winterTree(low, W - 36, H * 0.97, H * 0.46, r, -1, true)
  emit(c, low)
  // große Dinge in den Lücken, dazwischen Leute: allein, zu zweit, mit Schirm, mit Tüten
  const big = lowSpots(c, 150 + r() * 60, 300, 34)
  big.forEach((x, i) => {
    const k = i % 3
    const y = H * 0.975
    if (k === 0) {
      const b: Bag = {}
      busStop(b, x - H * 0.06, y, H * 0.1)
      cityBus(b, x + H * 0.18, y, H * 0.3, -1, true)
      emit(c, b)
      walker(c, x - H * 0.09, H * 0.085, 1, 'schirm')
      person(c, x - H * 0.03, H * 0.09, 1, 'steh')
    } else if (k === 1) {
      const b: Bag = {}
      yamStove(b, c, x - H * 0.03, y, H * 0.09)
      emit(c, b)
    } else {
      const m = metroEntrance(x - H * 0.06, H * 0.97, H * 0.1)
      add(out, 'ink', m.post)
      add(out, 'accent', m.sign)
      add(out, 'roof', m.roof)
      add(out, 'snow', rect(x - H * 0.065, H * 0.97 - H * 0.1 - 1.5, H * 0.13, 2))
    }
  })
  crowdSpots(c, 90, [0.32, 0.3], big, H * 0.26).forEach((x, i) => {
    const dir = i % 3 ? 1 : -1
    const k = i % 6
    if (k === 0) walker(c, x, H * 0.09, dir, 'spiess')
    else if (k === 1) bikeRider(c, x, H * 0.1, dir)
    else if (k === 2) {
      walker(c, x, H * 0.09, dir, 'schirm')
      walker(c, x + dir * H * 0.05, H * 0.085, dir, '')
    } else if (k === 3) walker(c, x, H * 0.088, dir, 'tuete')
    else if (k === 4) {
      walker(c, x, H * 0.09, dir, 'rucksack')
      person(c, x + dir * H * 0.06, H * 0.055, dir, 'geh')
    } else bikeRider(c, x, H * 0.1, -dir)
  })
}

/** Einheit 2, Ein Paket für Hamburg: Einkaufsstraße am Dezemberabend, alte Ladenhäuser mit Schildern und Lichtern, Äpfel zu Heiligabend */
function einkaufsstrasse(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.56)} H-20 Z`)
  let stars = ''
  for (let x = W * 0.4; x < W - 20; x += 50 + r() * 70) stars += circle(x, H * (0.04 + r() * 0.16), 1.2)
  add(out, 'star', stars)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.2, vary: 0.05, wide: [1.4, 2.2], gap: [-0.4, 0], shoulders: 1 })
  // Glockenturm der Altstadt über den Dächern, links ein Stück Stadtmauer
  const tw: Bag = {}
  bellTower(tw, between(c, W * 0.52), H * 0.48, H * 0.3, false, true)
  emit(c, tw, ['arch-far', 'farline', 'roof', 'inkfill', 'accent', 'glow'])
  // Häuserzeile: Ladenhäuser in Gruppen, Lichterketten dazwischen, Laternen an den Traufen
  const tops: Pt[] = []
  let kind = Math.floor(r() * 3)
  const trees: Bag = {}
  for (let gx = r() * 40; gx < W; gx += H * (1.3 + r() * 0.6)) {
    let x = gx
    const n = 2 + Math.floor(r() * 2)
    for (let i = 0; i < n; i++) {
      kind = (kind + 1 + Math.floor(r() * 2)) % 3
      const w = H * (kind === 2 ? 0.15 + r() * 0.03 : 0.19 + r() * 0.07)
      const h = H * (kind === 1 ? 0.17 + r() * 0.03 : 0.2 + r() * 0.07)
      const s = shophouse(x, H * 0.48, w, h, r, kind)
      add(out, 'arch-far', s.wall)
      add(out, 'roof', s.roof)
      add(out, 'glow', s.glow)
      add(out, 'accent', s.sign)
      add(out, 'farline', s.rail)
      const top = kind === 1 ? h * 0.62 : kind === 2 ? h * 0.96 : h * 0.92
      tops.push({ x: x + w / 2, y: H * 0.48 - top })
      x += w + 3
    }
    // ein kahler Baum mit Lichtern am Ende der Gruppe
    if (r() < 0.7) winterTree(trees, x + H * 0.08, H * 0.48, H * (0.16 + r() * 0.06), r, 1, false, true)
  }
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i]
    const b = tops[i + 1]
    if (b.x - a.x > H * 0.5 || r() < 0.3) continue
    const l = lightString(a.x, a.y, b.x, b.y, H * 0.02, 6)
    add(out, 'farline', l.line)
    add(out, 'glow', l.lights)
  }
  emit(c, trees, ['arch', 'farline', 'twig'])
  let lights = ''
  for (let k = 0; k < W / 30; k++) lights += circle(r() * W, H * (0.3 + r() * 0.16), 1)
  add(out, 'glow', lights)
  mist(c, 0.46, 0.16)
  add(out, 'mid', smooth(midHills(c, 0.75, 0.02), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  // unten die Fußgängerstraße: Steinplatten, Ladenfronten in den Lücken, Stände, Leute mit Tüten und Päckchen
  const sy = H * 0.9
  add(out, 'ground', `M-20 ${f(sy)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  // Steinplatten nur angedeutet: eine Bordkante, hier und da eine Fuge, ausgetretene Stellen
  let slabs = `M-20 ${f(sy)} H${f(W + 20)}`
  for (let x = r() * 60; x < W; x += H * (0.12 + r() * 0.3)) {
    const y = H * (0.92 + r() * 0.06)
    const l = H * (0.04 + r() * 0.1)
    slabs += `M${f(x)} ${f(y)} h${f(l)}`
    if (r() < 0.5) slabs += ` M${f(x + l * 0.4)} ${f(y)} v${f(H * 0.02)}`
  }
  add(out, 'farline', slabs)
  const fronts: number[] = []
  lowSpots(c, 120 + r() * 60, 360, 40).forEach((x, i) => {
    fronts.push(x)
    const shops: Bag = {}
    let fx = x - H * 0.2
    for (let k = 0; k < 2; k++) {
      const w = H * (0.17 + r() * 0.04)
      const s = shophouse(fx, sy, w, H * 0.12, r, (i + k) % 2 ? 1 : 0)
      put(shops, 'wall', s.wall)
      put(shops, 'roof', s.roof)
      put(shops, 'glow', s.glow)
      put(shops, 'accent', s.sign)
      const l = lantern(fx + w * 0.92, sy - H * 0.055, H * 0.014)
      put(shops, 'ink', l.cord)
      put(shops, 'accent', l.body)
      fx += w + 4
    }
    emit(c, shops, ['wall', 'roof', 'glow', 'accent', 'ink'])
    if (i % 2 === 0 && clear(c, x + H * 0.2, x + H * 0.35)) {
      // Apfelstand: Kisten mit eingewickelten Äpfeln (平安果)
      const s = stall(x + H * 0.2, H * 0.975, H * 0.15)
      add(out, 'ink', s.frame)
      add(out, 'accent', s.stripes)
      add(out, 'wall', s.plain)
      let apples = ''
      for (let k = 0; k < 7; k++) apples += circle(x + H * (0.22 + (k % 4) * 0.028), H * 0.975 - H * (0.06 + Math.floor(k / 4) * 0.02), H * 0.011)
      add(out, 'accent', apples)
    }
  })
  const ppl = crowdSpots(c, 60, [0.3, 0.3], fronts.map((x, i) => (i % 2 ? -999 : x + H * 0.27)), H * 0.12)
  ppl.forEach((x, i) => {
    const dir = i % 2 ? -1 : 1
    if (i % 4 === 0) {
      walker(c, x, H * 0.095, dir, 'tuete')
      walker(c, x + dir * H * 0.07, H * 0.06, dir, '')
    } else if (i % 4 === 1) {
      // Päckchen nach Hamburg: in beiden Armen getragen
      const hand = person(c, x, H * 0.09, dir, 'trag')
      add(out, 'roof', rect(hand.x - H * 0.025, hand.y - H * 0.03, H * 0.05, H * 0.035))
      add(out, 'ink', `M${f(hand.x - H * 0.025)} ${f(hand.y - H * 0.012)} h${f(H * 0.05)}`)
    } else if (i % 4 === 2 && free(c, x, 40)) lampAt(c, x, H * 0.17, dir)
    else {
      walker(c, x, H * 0.09, dir, 'tuete')
      walker(c, x + H * 0.06, H * 0.088, dir, 'tuete')
    }
  })
  add(out, 'moon', circle(W * 0.8, H * 0.12, Math.max(10, H * 0.035)))
}

/** Einheit 3, Laufen, Schwimmen, Tanzen: zugefrorener See mit Eisläufern, Trommelturm und Bogenbrücke am Ufer, Tanz mit Fächern */
function eissee(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 120 + r() * 80, 0.08)
  const back = massifs(r, W, { base: H * 0.44, top: H * 0.17, vary: H * 0.08, wide: [H * 1.0, H * 1.6], gap: [-H * 0.3, H * 0.2], shoulders: 2 })
  add(out, 'far2', skyline(back.peaks, H * 0.44, H, 'sanft'))
  add(out, 'snow', snowCaps(back.main, back.peaks, H * 0.44, 'sanft', 0.18))
  mountains(c, 'far', 'sanft', { base: 0.5, top: 0.3, vary: 0.06, wide: [0.6, 1.0], gap: [0.4, 1.2], shoulders: 1 })
  // Trommelturm über den Dächern am Nordufer, Häuser mit Schnee
  const ty = H * 0.46
  const tw: Bag = {}
  bellTower(tw, between(c, W * 0.72), ty, H * 0.32, true, false)
  emit(c, tw, ['arch-far', 'farline', 'roof', 'inkfill', 'accent', 'glow'])
  const vil: Bag = {}
  for (const fx of [0.16, 0.45, 0.92]) village(vil, between(c, W * fx), ty, H * 0.55, r, H, true, 'none')
  emit(c, vil, ['arch', 'farline', 'arch-far', 'roof'])
  // Ufer mit Steingeländer, kahle Weiden und Winterbäume, Silberbarren-Brücke (银锭桥)
  const shore = H * 0.48
  let rail = `M-10 ${f(shore - H * 0.012)} H${f(W + 10)}`
  for (let x = 8; x < W; x += 26) rail += ` M${f(x)} ${f(shore - H * 0.012)} v${f(H * 0.014)}`
  add(out, 'ground', `M-10 ${f(shore - H * 0.012)} H${f(W + 10)} V${f(shore + 2)} H-10 Z`)
  add(out, 'snow', `M-10 ${f(shore - H * 0.013)} H${f(W + 10)} v2 H-10 Z`)
  add(out, 'midline', rail)
  const bx = between(c, W * 0.32)
  add(out, 'arch-far', archBridge(bx, shore + 2, H * 0.32))
  const trees: Bag = {}
  for (let x = 60 + r() * 60; x < W - 50; x += 160 + r() * 200) {
    if (Math.abs(x - bx) < H * 0.25) continue
    const th = H * (0.18 + r() * 0.12)
    if (r() < 0.5) willowTree(trees, x, shore - 2, th, r, r() < 0.5 ? 1 : -1)
    else winterTree(trees, x, shore - 2, th, r, r() < 0.5 ? 1 : -1, true)
  }
  emit(c, trees, ['inkfill', 'ink', 'twig', 'snow'])
  // Eisfläche: Wasser mit hellen Streifen, feinen Rissen und Kufenspuren in Bögen
  add(out, 'water', `M-20 ${f(shore)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  add(out, 'ripple', archMirror(bx, shore + 2, H * 0.32))
  mist(c, 0.46, 0.12)
  let sheen = ''
  for (let x = r() * 60; x < W; x += 140 + r() * 220) {
    const y = H * (0.6 + r() * 0.34)
    const l = H * (0.15 + r() * 0.3)
    sheen += `M${f(x)} ${f(y)} q${f(l * 0.5)} -1.2 ${f(l)} 0 q${f(-l * 0.5)} 0.6 ${f(-l)} 0 Z`
  }
  add(out, 'snow', sheen)
  let cracks = ''
  for (let x = 40 + r() * 80; x < W; x += 160 + r() * 200) {
    let px = x
    let py = H * (0.82 + r() * 0.12)
    cracks += `M${f(px)} ${f(py)}`
    for (let k = 0; k < 4; k++) {
      px += H * (0.02 + r() * 0.03)
      py += (r() - 0.5) * H * 0.02
      cracks += ` L${f(px)} ${f(py)}`
      if (r() < 0.4) cracks += ` l${f(H * 0.015)} ${f(H * 0.012)} M${f(px)} ${f(py)}`
    }
  }
  add(out, 'farline', cracks)
  // unten: Eisstuhl (冰车) mit Kind, Eisangler am Loch, Bude mit Wimpeln für Schlittschuhe; dazwischen Eisläufer
  const y = H * 0.97
  const big = lowSpots(c, 120 + r() * 60, 330, 30)
  big.forEach((sx, i) => {
    const dir = i % 2 ? -1 : 1
    const k = i % 3
    if (k === 0) {
      // Kind auf dem Holzschlitten stößt sich mit zwei Stöcken ab, ein Erwachsener zieht am Seil
      add(out, 'roof', rect(sx - H * 0.04, y - H * 0.03, H * 0.08, H * 0.02))
      add(out, 'ink', `M${f(sx - H * 0.045)} ${f(y)} H${f(sx + H * 0.045)} M${f(sx - H * 0.03)} ${f(y)} v${f(-H * 0.012)} M${f(sx + H * 0.03)} ${f(y)} v${f(-H * 0.012)}`)
      const hand = person(c, sx, H * 0.06, dir, 'sitz', y - H * 0.03)
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(-dir * H * 0.01)} ${f(H * 0.05)}`)
      const px = sx + dir * H * 0.16
      const ph = person(c, px, H * 0.09, dir, 'trag')
      add(out, 'twig', `M${f(sx + dir * H * 0.045)} ${f(y - H * 0.02)} Q${f((sx + px) / 2)} ${f(y - H * 0.01)} ${f(ph.x)} ${f(ph.y)}`)
      add(out, 'ripple', `M${f(sx - dir * H * 0.06)} ${f(y + H * 0.005)} h${f(-dir * H * 0.2)}`)
    } else if (k === 1) {
      // Eisangler auf dem Hocker am Loch, Rute über dem Wasser
      add(out, 'inkfill', `M${f(sx + H * 0.03)} ${f(y + 1)} a${f(H * 0.025)} ${f(H * 0.008)} 0 1 0 ${f(H * 0.05)} 0 a${f(H * 0.025)} ${f(H * 0.008)} 0 1 0 ${f(-H * 0.05)} 0 Z`)
      const hand = person(c, sx, H * 0.075, 1, 'sitz', y - H * 0.012)
      add(out, 'ink', `M${f(sx - H * 0.02)} ${f(y)} l${f(H * 0.01)} ${f(-H * 0.014)} h${f(H * 0.025)} l${f(H * 0.01)} ${f(H * 0.014)} M${f(hand.x)} ${f(hand.y)} l${f(H * 0.05)} ${f(-H * 0.02)}`)
      add(out, 'twig', `M${f(hand.x + H * 0.05)} ${f(hand.y - H * 0.02)} V${f(y)}`)
      add(out, 'roof', rect(sx - H * 0.08, y - H * 0.025, H * 0.035, H * 0.025))
    } else {
      // Bude mit Wimpelschnur
      add(out, 'wall', rect(sx - H * 0.06, y - H * 0.08, H * 0.12, H * 0.08))
      add(out, 'roof', roof(sx, y - H * 0.08 + 1, H * 0.16, H * 0.035))
      add(out, 'snow', snowRoof(sx, y - H * 0.08 + 1, H * 0.16, H * 0.035))
      add(out, 'glow', rect(sx - H * 0.04, y - H * 0.06, H * 0.05, H * 0.03))
      add(out, 'inkfill', rect(sx + H * 0.02, y - H * 0.065, H * 0.025, H * 0.065))
      const l = lanternString(sx + H * 0.08, sx + H * 0.28, y - H * 0.1, H * 0.012, 6, 2)
      add(out, 'ink', `M${f(sx + H * 0.08)} ${f(y)} V${f(y - H * 0.1)} M${f(sx + H * 0.28)} ${f(y)} V${f(y - H * 0.1)}`)
      add(out, 'twig', l.line)
      add(out, 'accent', l.bodies)
    }
  })
  crowdSpots(c, 60, [0.3, 0.35], big, H * 0.3).forEach((sx, i) => {
    const dir = i % 3 ? 1 : -1
    const kind = i % 4
    const xs = kind === 1 ? [sx - H * 0.05, sx + H * 0.05] : kind === 3 ? [sx, sx + H * 0.08] : [sx]
    const hands = xs.map((x, j) => {
      const s = H * (kind === 3 && j ? 0.06 : j ? 0.085 : 0.095)
      const hand = person(c, x, s, dir, 'lauf', y)
      add(out, 'accent', `M${f(x + dir * s * 0.06)} ${f(y - s * 0.9)} l${f(-dir * s * 0.28)} ${f(s * 0.06)} l${f(dir * s * 0.04)} ${f(s * 0.06)} Z`)
      add(out, 'ink', `M${f(x + dir * s * 0.04)} ${f(y + 1)} h${f(dir * s * 0.24)} M${f(x - dir * s * 0.34)} ${f(y - s * 0.12)} h${f(-dir * s * 0.18)}`)
      return hand
    })
    if (kind === 1) add(out, 'ink', `M${f(hands[0].x)} ${f(hands[0].y)} L${f(xs[1] - dir * H * 0.02)} ${f(y - H * 0.065)}`)
    add(out, 'ripple', `M${f(sx - dir * H * 0.06)} ${f(y + H * 0.005)} q${f(-dir * H * 0.12)} ${f(H * 0.012 * (1 + (i % 2)))} ${f(-dir * H * (0.2 + 0.03 * kind))} ${f(-H * 0.004)}`)
  })
  // Tanz mit roten Fächern am Ufer ganz am Anfang der Rolle
  for (let i = 0; i < 4; i++) {
    const x = 34 + i * H * 0.075
    const hand = person(c, x, H * 0.065, i % 2 ? -1 : 1, i % 2 ? 'taiji' : 'jubel', shore - 2)
    add(out, 'accent', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.022)} ${f(-H * 0.012)} A${f(H * 0.025)} ${f(H * 0.025)} 0 0 1 ${f(hand.x + H * 0.022)} ${f(hand.y - H * 0.012)} Z`)
  }
  const edge: Bag = {}
  willowTree(edge, W - 30, H * 0.99, H * 0.55, r, -1)
  emit(c, edge)
  add(out, 'bird', geese(W * 0.6, H * 0.1, 3))
}

/** Einheit 4, Haoran ist krank: Berge im Winternebel, Teehaus und Teeterrassen am Hang, Dorf mit Bambus, Apotheke mit Kalebasse */
function kraeuter(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, null)
  mountains(c, 'far2', 'steil', { base: 0.38, top: 0.06, vary: 0.1, wide: [0.6, 1.0], gap: [-0.3, 0.1], shoulders: 2 })
  mist(c, 0.2, 0.18)
  for (let x = r() * 300; x < W; x += 420 + r() * 300) wisp(c, x, H * (0.26 + r() * 0.06), H * (0.9 + r() * 0.6), H * 0.06)
  const front = mountains(c, 'far', 'sanft', { base: 0.52, top: 0.2, vary: 0.1, wide: [0.8, 1.3], gap: [0.1, 0.7], shoulders: 2, folds: true })
  // Teeterrassen: Reihen runder Teebüsche folgen dem Hang
  const terraceFrom = (x0: number, x1: number) => {
    let bushes = ''
    let lines = ''
    for (let k = 0; k < 6; k++) {
      const dy = H * (0.02 + k * 0.024)
      let first = true
      for (let x = x0 + (k % 2) * 3; x <= x1; x += 6.5) {
        const y = crestAt(front, H * 0.52, x, 'sanft') + dy
        if (y > H * 0.47) {
          first = true
          continue
        }
        bushes += `M${f(x - 3.2)} ${f(y)} a3.2 2.2 0 0 1 6.4 0 Z`
        lines += `${first ? 'M' : 'L'}${f(x)} ${f(y + 1.2)} `
        first = false
      }
    }
    add(out, 'leaf', bushes)
    add(out, 'farline', lines)
  }
  const tx = between(c, W * 0.3)
  const ty = Math.min(H * 0.47, crestAt(front, H * 0.52, tx, 'sanft') + H * 0.14)
  const t = teahouse(tx, ty, H * 0.2)
  add(out, 'arch-far', t.body)
  add(out, 'farline', t.rail)
  add(out, 'ink', steam(tx + H * 0.06, ty - H * 0.1, H * 0.12))
  const flag: Bag = {}
  put(flag, 'ink', `M${f(tx - H * 0.13)} ${f(ty)} V${f(ty - H * 0.16)}`)
  put(flag, 'accent', `M${f(tx - H * 0.13)} ${f(ty - H * 0.16)} h${f(H * 0.035)} v${f(H * 0.07)} l${f(-H * 0.017)} ${f(-H * 0.012)} l${f(-H * 0.018)} ${f(H * 0.012)} Z`)
  farPine(flag, tx + H * 0.16, ty + 2, H * 0.17, r, false)
  farPine(flag, tx + H * 0.22, ty + 3, H * 0.12, r, false)
  emit(c, flag, ['farline', 'arch', 'ink', 'accent'])
  terraceFrom(tx - H * 0.9, tx - H * 0.2)
  const px = between(c, W * 0.7)
  terraceFrom(px - H * 0.6, px + H * 0.6)
  for (const dx of [-0.35, 0.05, 0.4]) {
    const x = px + dx * H
    const y = crestAt(front, H * 0.52, x, 'sanft') + H * 0.07
    if (y > H * 0.49) continue
    const p = teaPicker(x, y, H * 0.05, dx < 0 ? 1 : -1)
    add(out, 'farline', p.body)
    add(out, 'arch-far', p.head + p.basket)
  }
  const vb: Bag = {}
  for (const fx of [0.5, 0.92]) village(vb, between(c, W * fx), H * 0.46, H * 0.5, r, H, true, 'bambus')
  emit(c, vb, ['arch', 'farline', 'arch-far', 'roof'])
  mist(c, 0.42, 0.2)
  add(out, 'mid', smooth(midHills(c, 0.72, 0.03), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  foreBank(c, 'hang')
  // Apotheke vorn links: Haus mit Ladenschild, Kalebasse am Ausleger, Siebe mit Kräutern davor
  const ax = Math.max(40, between(c, 120, true) - H * 0.2)
  const ap: Bag = {}
  bambooGrove(ap, ax - H * 0.1, H * 0.97, H * 0.4, r, 4)
  const eave = house(ap, ax, H * 0.965, H * 0.3, H * 0.15, r, false, 2)
  put(ap, 'accent', rect(ax + H * 0.31, eave + 2, H * 0.03, H * 0.09))
  put(ap, 'glow', rect(ax + H * 0.315, eave + 5, H * 0.02, 1.4) + rect(ax + H * 0.315, eave + 10, H * 0.02, 1.4))
  emit(c, ap)
  const g = gourd(ax + H * 0.44, H * 0.97 - H * 0.12, H * 0.025)
  add(out, 'ink', g.arm + `M${f(ax + H * 0.35)} ${f(H * 0.97)} V${f(H * 0.97 - H * 0.155)}`)
  add(out, 'accent', g.body)
  // unten Kräutergestelle, Leute mit Kiepen, ein Ofen mit Kessel (heißes Wasser)
  const ks = lowSpots(c, ax + H * 0.95, 300, 34)
  ks.forEach((hx, i) => {
    const k = i % 3
    if (k === 0) {
      const w = H * (0.1 + r() * 0.05)
      const rack = herbRack(hx - w / 2, H * 0.975, w)
      add(out, 'ink', rack.frame)
      add(out, 'leaf', rack.baskets)
      person(c, hx + w * 0.75, H * 0.085, -1, 'schieb')
    } else if (k === 1) {
      const dir = i % 4 === 1 ? -1 : 1
      person(c, hx, H * 0.09, dir, 'geh')
      const bx = hx - dir * H * 0.03
      add(out, 'leaf', `M${f(bx - H * 0.022)} ${f(H * 0.975 - H * 0.085)} h${f(H * 0.044)} l${f(-H * 0.006)} ${f(H * 0.04)} h${f(-H * 0.032)} Z`)
      add(out, 'twig', `M${f(bx - H * 0.02)} ${f(H * 0.975 - H * 0.07)} h${f(H * 0.04)} M${f(bx - H * 0.018)} ${f(H * 0.975 - H * 0.058)} h${f(H * 0.036)}`)
    } else {
      // Ofen mit Kessel, daneben Großvater auf dem Hocker
      const y = H * 0.975
      add(out, 'arch', rect(hx - H * 0.03, y - H * 0.05, H * 0.06, H * 0.05))
      add(out, 'glow', rect(hx - H * 0.012, y - H * 0.025, H * 0.024, H * 0.014))
      add(out, 'inkfill', `M${f(hx - H * 0.025)} ${f(y - H * 0.05)} q0 ${f(-H * 0.03)} ${f(H * 0.025)} ${f(-H * 0.03)} q${f(H * 0.025)} 0 ${f(H * 0.025)} ${f(H * 0.03)} Z M${f(hx + H * 0.02)} ${f(y - H * 0.065)} l${f(H * 0.02)} ${f(-H * 0.012)}`)
      add(out, 'twig', steam(hx, y - H * 0.085, H * 0.08))
      person(c, hx + H * 0.08, H * 0.075, -1, 'sitz')
    }
  })
  crowdSpots(c, ax + H * 0.6, [0.45, 0.4], ks, H * 0.22).forEach((x, i) => {
    const dir = i % 2 ? -1 : 1
    if (i % 3 === 0) {
      // Mutter bringt das Kind zur Apotheke
      const hand = person(c, x, H * 0.09, dir, 'steh')
      person(c, hand.x + dir * H * 0.03, H * 0.055, dir, 'geh')
    } else if (i % 3 === 1) walker(c, x, H * 0.09, dir, 'schirm')
    else {
      person(c, x, H * 0.09, dir, 'trag')
      add(out, 'leaf', rect(x + dir * H * 0.02, H * 0.975 - H * 0.07, H * 0.035, H * 0.025))
    }
  })
  const edge: Bag = {}
  pine(edge, W - 34, H * 0.97, H * 0.44, r, -1)
  emit(c, edge)
}

/** Einheit 5, Prüfungszeit: Campus in der Winternacht, Bibliothek mit hellen Fenstern, Wohnheim, Turm am See, Schneemann */
function campus(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.56)} H-20 Z`)
  let stars = ''
  for (let x = 30 + r() * 30; x < W - 20; x += 36 + r() * 60) stars += circle(x, H * (0.03 + r() * 0.2), 1 + r() * 0.6)
  add(out, 'star', stars)
  add(out, 'moon', circle(W * 0.9, H * 0.1, Math.max(10, H * 0.035)))
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.22, vary: 0.05, wide: [1.3, 2.0], gap: [-0.3, 0.1], shoulders: 1 })
  const y0 = H * 0.47
  // Bibliothek mit Uhr
  const lx = between(c, W * 0.42)
  const lib = library(lx, y0, H * 0.75, H * 0.2, r)
  add(out, 'arch-far', lib.body)
  add(out, 'roof', lib.dark)
  add(out, 'glow', lib.lit)
  add(out, 'snow', lib.snow)
  add(out, 'wall', circle(lx, y0 - H * 0.2 * 1.19, H * 0.025))
  add(out, 'ink', `M${f(lx)} ${f(y0 - H * 0.238)} v${f(-H * 0.015)} M${f(lx)} ${f(y0 - H * 0.238)} l${f(H * 0.01)} ${f(H * 0.006)}`)
  // links ein Wohnheim: hoch und schmal, spät noch einige Fenster hell
  {
    const bx = between(c, W * 0.12)
    const w = H * 0.3
    const h = H * 0.27
    const x = bx - w / 2
    let lit = ''
    let dark = ''
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 7; i++) {
        const cell = rect(x + w * 0.07 + (i * w * 0.86) / 7, y0 - h + h * 0.08 + j * h * 0.15, (w * 0.86) / 7 - 2.5, h * 0.08)
        if (r() < 0.35) lit += cell
        else dark += cell
      }
    add(out, 'arch-far', rect(x, y0 - h, w, h) + roof(bx, y0 - h + 1, w * 1.12, H * 0.05))
    add(out, 'roof', dark)
    add(out, 'glow', lit)
    add(out, 'snow', snowRoof(bx, y0 - h + 1, w * 1.12, H * 0.05))
  }
  // rechts: zugefrorener See mit dem Wasserturm als Pagode (博雅塔) und einer kleinen Insel mit Pavillon
  const wx = between(c, W * 0.72)
  add(out, 'arch-far', pagodaFine(wx, y0 - 2, H * 0.1, 9))
  let tsnow = ''
  for (let i = 0; i < 9; i++) tsnow += rect(wx - H * 0.04 * (1 - i * 0.05), y0 - H * 0.05 - i * H * 0.032 - H * 0.012, H * 0.08 * (1 - i * 0.05), 1.4)
  add(out, 'snow', tsnow)
  const pv = wx + H * 0.45
  if (free(c, pv, 30)) {
    add(out, 'arch-far', pavilionFine(pv, y0 - 1, H * 0.09))
    add(out, 'snow', snowRoof(pv, y0 - 1 - H * 0.045 + 1, H * 0.1, H * 0.02))
  }
  // Lehrgebäude ganz rechts: breit und niedrig, Säulen am Eingang
  {
    const bx = between(c, W * 0.92)
    const w = H * 0.5
    const h = H * 0.11
    const x = bx - w / 2
    let cols = ''
    for (let i = 0; i < 6; i++) cols += rect(bx - w * 0.14 + i * w * 0.056, y0 - h * 0.85, 2, h * 0.85)
    let lit = ''
    let dark = ''
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 12; i++) {
        if (i >= 5 && i <= 6) continue
        const cell = rect(x + w * 0.04 + (i * w * 0.92) / 12, y0 - h + h * 0.18 + j * h * 0.38, (w * 0.92) / 12 - 3, h * 0.22)
        if (j === 1 && r() < 0.5) lit += cell
        else dark += cell
      }
    add(out, 'arch-far', rect(x, y0 - h, w, h) + roof(bx, y0 - h + 1, w * 1.06, H * 0.04))
    add(out, 'roof', dark + cols)
    add(out, 'glow', lit)
    add(out, 'snow', snowRoof(bx, y0 - h + 1, w * 1.06, H * 0.04))
  }
  // Bäume mit Schnee zwischen den Gebäuden, verschneite Kiefern am See
  const trees: Bag = {}
  for (let x = 40 + r() * 60; x < W - 40; x += 120 + r() * 160) {
    if (!free(c, x, 10)) continue
    if (Math.abs(x - wx) < H * 0.3) farPine(trees, x, y0, H * (0.12 + r() * 0.06), r, true)
    else winterTree(trees, x, y0, H * (0.12 + r() * 0.1), r, r() < 0.5 ? 1 : -1, true, true)
  }
  emit(c, trees, ['arch', 'farline', 'twig', 'snow'])
  mist(c, 0.44, 0.18)
  add(out, 'mid', smooth(midHills(c, 0.73, 0.02), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  foreBank(c, 'schnee')
  // unten: Laternen, Schneemann, Räder unter Schnee, Studierende mit Rucksack, eine Schneeballschlacht, Bank mit Leserin
  const low: Bag = {}
  winterTree(low, 14, H * 0.97, H * 0.46, r, 1, true)
  emit(c, low)
  lowSpots(c, 80 + r() * 60, 180, 30).forEach((x, i) => {
    const y = H * 0.975
    if (i === 1) {
      const s = snowman(x, y, H * 0.13)
      add(out, 'wall', s.body)
      add(out, 'inkfill', s.hat)
      add(out, 'accent', s.color)
      person(c, x + H * 0.09, H * 0.06, -1, 'jubel')
      return
    }
    const k = i % 5
    if (k === 2) {
      for (let b = 0; b < 3; b++) {
        add(out, 'ink', bicycle(x - H * 0.09 + b * H * 0.05, y, H * 0.04))
        add(out, 'snow', rect(x - H * 0.09 + b * H * 0.05 + H * 0.02, y - H * 0.045, H * 0.045, 1.6))
      }
    } else if (k === 3) {
      walker(c, x - H * 0.04, H * 0.09, 1, 'rucksack')
      walker(c, x + H * 0.05, H * 0.088, 1, 'rucksack')
    } else if (k === 4) {
      // Schneeballschlacht
      const h1 = person(c, x - H * 0.06, H * 0.08, 1, 'jubel')
      person(c, x + H * 0.08, H * 0.085, -1, 'lauf')
      add(out, 'snow', circle(h1.x + H * 0.05, h1.y + H * 0.01, 2.4) + circle(x + H * 0.03, y - H * 0.07, 2.2))
      add(out, 'farline', circle(h1.x + H * 0.05, h1.y + H * 0.01, 2.4) + circle(x + H * 0.03, y - H * 0.07, 2.2))
    } else if (k === 0 && i > 0) {
      add(out, 'ink', `M${f(x - H * 0.06)} ${f(y)} v${f(-H * 0.035)} h${f(H * 0.12)} v${f(H * 0.035)} M${f(x - H * 0.06)} ${f(y - H * 0.035)} v${f(-H * 0.03)}`)
      add(out, 'snow', rect(x - H * 0.062, y - H * 0.04, H * 0.124, 1.8))
      const hand = person(c, x - H * 0.02, H * 0.08, 1, 'sitz', y - H * 0.008)
      add(out, 'glow', rect(hand.x - H * 0.005, hand.y - H * 0.02, H * 0.025, H * 0.018))
      lampAt(c, x + H * 0.1, H * 0.18, -1)
    } else lampAt(c, x, H * 0.18, i % 2 ? -1 : 1)
  })
  crowdSpots(c, 120, [0.55, 0.4], lowSpots(c, 80, 180, 30), H * 0.16).forEach((x, i) => {
    const dir = i % 2 ? 1 : -1
    if (i % 3 === 0) walker(c, x, H * 0.09, dir, 'rucksack')
    else if (i % 3 === 1) walker(c, x, H * 0.088, dir, 'schirm')
    else {
      walker(c, x, H * 0.09, dir, 'rucksack')
      walker(c, x + dir * H * 0.055, H * 0.085, dir, 'tuete')
    }
  })
  add(out, 'flake', flakes(r, W * 0.6, W, H * 0.25, H * 0.95, 0.6))
}

/** Einheit 6, Frühlingsfest bei Oma und Opa: Feuerwerk über den Dächern, Laternenketten, Ehrentor zum Tempelmarkt, Gasse mit Spruchbändern */
function fruehlingsfest(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.56)} H-20 Z`)
  // Feuerwerk: verschieden groß, jedes mit der Spur, auf der es aufgestiegen ist
  let trails = ''
  for (let x = 90 + r() * 80; x < W - 60; x += 260 + r() * 220) {
    const R = H * (0.035 + r() * 0.04)
    const y = H * (0.09 + r() * 0.12)
    const fw = firework(x, y, R, 10 + Math.floor(r() * 5), r)
    add(out, r() < 0.5 ? 'spark' : 'spark-red', fw.rays)
    add(out, 'glow', fw.sparks)
    trails += `M${f(x + R * 0.15)} ${f(y + R * 2.6)} Q${f(x + R * 0.1)} ${f(y + R * 1.4)} ${f(x)} ${f(y + R * 0.45)}`
  }
  add(out, 'farline', trails)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.4, 2.2], gap: [-0.3, 0.2], shoulders: 1 })
  const y0 = H * 0.47
  // Altstadt: Häuser in Gruppen mit Laternen an den Traufen und Ketten dazwischen, dahinter die übrigen Dächer blass
  let town = ''
  for (let x = -20 + r() * 20; x < W + 20; x += H * (0.1 + r() * 0.06)) {
    const w = H * (0.1 + r() * 0.05)
    const h = H * (0.05 + r() * 0.05)
    town += rect(x - w * 0.4, y0 - h, w * 0.8, h) + roof(x, y0 - h + 1, w, H * 0.03)
  }
  add(out, 'far', town)
  const tx = between(c, W * 0.5)
  const hs: Bag = {}
  let cords = ''
  let reds = ''
  let halos = ''
  const ls = H * 0.016
  for (let gx = -10 + r() * 30; gx < W; gx += H * (1.1 + r() * 0.8)) {
    let x = gx
    const n = 2 + Math.floor(r() * 3)
    let prev: Pt | null = null
    for (let i = 0; i < n; i++) {
      const w = H * (0.17 + r() * 0.06)
      const h = H * (0.075 + r() * 0.025)
      if (Math.abs(x + w / 2 - tx) < H * 0.3) {
        x += w
        prev = null
        continue
      }
      const eave = house(hs, x, y0, w, h, r, false, i)
      for (const k of [0.15, 0.85]) {
        const l = lantern(x + w * k, eave + ls * 2, ls)
        cords += l.cord
        reds += l.body
        halos += circle(x + w * k, eave + ls * 2, ls * 2)
      }
      if (prev && x - prev.x > ls * 3 && x - prev.x < H * 0.14) {
        const s2 = lanternString(prev.x, x, prev.y, H * 0.012, Math.max(2, Math.round((x - prev.x) / (ls * 2.2))), ls * 0.6)
        cords += s2.line
        reds += s2.bodies
      }
      prev = { x: x + w, y: eave - 1 }
      x += w * (1.04 + r() * 0.25)
    }
  }
  emit(c, hs)
  add(out, 'halo', halos)
  add(out, 'twig', cords)
  add(out, 'accent', reds)
  // Ehrentor zum Tempelmarkt mit Laternen
  add(out, 'arch-far', paifangFine(tx, y0, H * 0.34))
  let tl = ''
  for (const k of [-0.32, 0, 0.32]) {
    const l = lantern(tx + k * H * 0.34, y0 - H * 0.16, H * 0.022)
    tl += l.body
    add(out, 'ink', l.cord)
  }
  add(out, 'accent', tl)
  mist(c, 0.46, 0.14)
  add(out, 'mid', smooth(midHills(c, 0.74, 0.02), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  // unten die Gasse von Oma und Opa: Tore mit Spruchbändern, rote Pflaumen, Knallfrösche, Familie mit Geschenken
  const wy = H * 0.935
  const gates = lowSpots(c, 160 + r() * 60, 440)
  const trees = lowSpots(c, 60, 320, 30).filter((x) => gates.every((g) => Math.abs(g - x) > H * 0.28))
  const tb: Bag = {}
  trees.forEach((x) => blossomTree(tb, x, wy - H * 0.08, H * 0.22, r))
  emit(c, tb, ['inkfill', 'ink', 'blossom', 'accent'])
  laneWall(c, wy, gates, true, false)
  gates.forEach((gx, i) => {
    if (i % 2 === 0) {
      const fc = firecrackers(gx + H * 0.14, wy - H * 0.09, H * 0.07)
      add(out, 'ink', fc.cord)
      add(out, 'accent', fc.reds)
    }
  })
  const ppl = crowdSpots(c, 80, [0.35, 0.35], gates, H * 0.15)
  ppl.forEach((x, i) => {
    const dir = i % 2 ? 1 : -1
    if (i % 4 === 0) {
      walker(c, x, H * 0.095, dir, 'tuete')
      walker(c, x + dir * H * 0.07, H * 0.09, dir, 'tuete')
      person(c, x + dir * H * 0.13, H * 0.055, dir, 'lauf')
    } else if (i % 4 === 1) {
      // Kind mit Wunderkerze
      const hand = person(c, x, H * 0.055, dir, 'jubel')
      add(out, 'spark', `M${f(hand.x)} ${f(hand.y)} l${f(dir * H * 0.02)} ${f(-H * 0.02)} M${f(hand.x + dir * H * 0.02)} ${f(hand.y - H * 0.02)} l3 -3 M${f(hand.x + dir * H * 0.02)} ${f(hand.y - H * 0.02)} l-3 -2 M${f(hand.x + dir * H * 0.02)} ${f(hand.y - H * 0.02)} l1 4`)
      person(c, x + H * 0.08, H * 0.09, -dir, 'steh')
    } else if (i % 4 === 2) {
      const s = stall(x - H * 0.07, H * 0.975, H * 0.14)
      add(out, 'ink', s.frame)
      add(out, 'accent', s.stripes)
      add(out, 'wall', s.plain)
      walker(c, x + H * 0.13, H * 0.06, -1, 'spiess')
    } else {
      person(c, x, H * 0.08, 1, 'sitz')
      add(out, 'ink', `M${f(x - H * 0.03)} ${f(H * 0.975)} v${f(-H * 0.035)} h${f(H * 0.06)} v${f(H * 0.035)}`)
      person(c, x + H * 0.09, H * 0.09, -1, 'trag')
    }
  })
}

/** Einheit 7, Besuch aus Hamburg: Flughafen mit startendem Flugzeug, Große Mauer auf den Bergen, Eckturm am Palastgraben im Vorfrühling */
function flug(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.55 + r() * 100, 0.12)
  const far2 = mountains(c, 'far2', 'steil', { base: 0.42, top: 0.16, vary: 0.08, wide: [0.7, 1.1], gap: [-0.3, 0.1], shoulders: 2 })
  const gw = greatWallFine(far2, H * 0.42, 'steil', W * 0.32, W + 10, 3, H * 0.8, 0.6)
  add(out, 'arch-far', gw.wall + gw.towers)
  for (let x = W * 0.3 + r() * 200; x < W; x += 420 + r() * 300) wisp(c, x, H * (0.34 + r() * 0.04), H * (0.8 + r() * 0.5), H * 0.06)
  // links der Flughafen: Halle mit geschwungenem Dach und Glasfront, Kontrollturm, Flugzeuge am Boden, eins steigt auf
  const y0 = H * 0.47
  const ax1 = W * 0.26
  add(out, 'arch-far', `M-10 ${f(y0)} V${f(H * 0.42)} Q${f(ax1 * 0.25)} ${f(H * 0.37)} ${f(ax1 * 0.5)} ${f(H * 0.4)} Q${f(ax1 * 0.75)} ${f(H * 0.37)} ${f(ax1)} ${f(H * 0.42)} V${f(y0)} Z`)
  let glass = ''
  for (let x = 10; x < ax1 - 4; x += 18 + (x % 3)) glass += `M${f(x)} ${f(H * 0.43)} V${f(H * 0.452)}`
  add(out, 'farline', glass + `M0 ${f(H * 0.445)} H${f(ax1)}`)
  add(out, 'arch-far', controlTower(between(c, W * 0.2), y0, H * 0.3))
  let parked = ''
  for (let k = 0; k < 3; k++) parked += plane(ax1 * (0.2 + k * 0.3), y0 + H * 0.005, H * 0.08, 0)
  add(out, 'arch', parked)
  let lights = ''
  for (let x = 0; x < ax1 + H * 0.4; x += 12) lights += circle(x, y0 + H * 0.012, 1)
  add(out, 'glow', lights)
  const px = between(c, W * 0.12)
  add(out, 'cloud', `M${f(px - H * 0.5)} ${f(H * 0.34)} Q${f(px - H * 0.25)} ${f(H * 0.28)} ${f(px - H * 0.06)} ${f(H * 0.2)}`)
  add(out, 'arch', plane(px, H * 0.18, H * 0.22, 14))
  // rechts der Palast: rote Mauer mit Ziegelkappe, Eckturm, Winterjasmin über der Kante, dahinter Hallendächer
  const wx0 = W * 0.44
  const wt = H * 0.4
  let halls = ''
  for (let x = wx0 + 40 + r() * 60; x < W; x += H * (0.4 + r() * 0.3)) halls += roof(x, wt - 2, H * (0.25 + r() * 0.1), H * 0.05)
  add(out, 'roof', halls)
  add(out, 'arch-far', rect(wx0, wt, W - wx0 + 20, H * 0.08))
  add(out, 'roof', rect(wx0 - 3, wt - 3, W - wx0 + 26, 3.5))
  let brick = ''
  for (let x = wx0 + r() * 30; x < W; x += 50 + r() * 80) brick += `M${f(x)} ${f(wt + H * (0.02 + r() * 0.04))} h${f(H * 0.03)}`
  add(out, 'farline', brick)
  const ctx = between(c, W * 0.66)
  const ct = cornerTower(ctx, wt, H * 0.42)
  add(out, 'arch', ct.hall)
  add(out, 'roof', ct.roofs)
  for (let x = wx0 + 30 + r() * 40; x < W - 40; x += 200 + r() * 160) {
    if (Math.abs(x - ctx) < H * 0.3) continue
    const j = jasmine(x, wt, H * 0.08, r)
    add(out, 'twig', j.twigs)
    add(out, 'glow', j.flowers)
  }
  mist(c, 0.46, 0.14)
  add(out, 'mid', smooth(midHills(c, 0.72, 0.02), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  // unten der Graben: Wasser mit dem Spiegelbild des Turms, Weiden mit jungem Grün, vorn der Uferweg mit Reisenden
  const wy = H * 0.8
  add(out, 'water', `M-20 ${f(wy)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  add(out, 'farline', `M-20 ${f(wy)} H${f(W + 20)}`)
  let rip = ''
  for (let x = r() * 40; x < W; x += 24 + r() * 50) rip += `M${f(x)} ${f(wy + H * (0.015 + r() * 0.09))} h${f(H * (0.03 + r() * 0.06))}`
  add(out, 'ripple', rip)
  const mx = between(c, W * 0.66, true)
  let mirror = ''
  for (let k = 0; k < 6; k++) mirror += `M${f(mx - H * (0.18 - k * 0.025))} ${f(wy + H * (0.015 + k * 0.014))} h${f(H * (0.36 - k * 0.05))}`
  add(out, 'farline', mirror)
  const bank = H * 0.935
  add(out, 'ground', `M-20 ${f(bank)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  let rail = `M-20 ${f(bank - H * 0.022)} H${f(W + 20)} M-20 ${f(bank)} H${f(W + 20)}`
  for (let x = 6; x < W; x += 22) rail += `M${f(x)} ${f(bank - H * 0.026)} V${f(bank)}`
  add(out, 'farline', rail)
  const low: Bag = {}
  willowTree(low, 18, bank, H * 0.6, r, 1)
  willowTree(low, W - 40, bank, H * 0.55, r, -1)
  const ws = lowSpots(c, 400, 800, 40)
  ws.forEach((x, i) => willowTree(low, x, bank, H * 0.26, r, i % 2 ? -1 : 1))
  emit(c, low)
  crowdSpots(c, 120, [0.38, 0.35], ws, H * 0.12).forEach((x, i) => {
    const dir = i % 2 ? -1 : 1
    if (i % 3 === 0) {
      walker(c, x, H * 0.09, dir, 'koffer')
      walker(c, x + dir * H * 0.08, H * 0.088, dir, 'koffer')
    } else if (i % 3 === 1) walker(c, x, H * 0.092, dir, 'koffer')
    else {
      const hand = person(c, x, H * 0.09, dir, 'schau')
      add(out, 'inkfill', rect(hand.x - 2, hand.y - 3, 5, 4))
      person(c, x + dir * H * 0.06, H * 0.085, -dir, 'steh')
    }
  })
  add(out, 'bird', geese(W * 0.36, H * 0.08, 3))
}

/** Einheit 8, Lenas Geburtstag: blühende Pfirsichbäume, lange Brücke mit vielen Bögen und Pavillon, Weiden, Picknick auf der Wiese */
function pfirsich(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 100 + r() * 80)
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.18, vary: 0.08, wide: [1.0, 1.6], gap: [-0.2, 0.3], shoulders: 2 })
  const front = mountains(c, 'far', 'sanft', { base: 0.5, top: 0.28, vary: 0.08, wide: [0.7, 1.1], gap: [0.3, 1.0], shoulders: 1 })
  // blühende Haine auf dem Hügelkamm, dazwischen ein Dorf
  const grove: Bag = {}
  for (let x = 60 + r() * 80; x < W - 60; x += 150 + r() * 200) {
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * (14 + r() * 16)
      const y = crestAt(front, H * 0.5, tx, 'sanft') + 4 + r() * 6
      if (y > H * 0.49) continue
      blossomTree(grove, tx, y, H * (0.07 + r() * 0.06), r)
    }
  }
  emit(c, grove, ['inkfill', 'ink', 'blossom', 'accent'])
  const vb: Bag = {}
  village(vb, between(c, W * 0.85), H * 0.48, H * 0.5, r, H, true, 'bluete')
  emit(c, vb, ['arch', 'farline', 'arch-far', 'roof', 'ink', 'blossom'])
  // See mit langer Brücke, Pavillon am Ende, Leute auf der Brücke, Boote
  waterBand(c, 0.5)
  const bw = Math.min(W * 0.4, H * 2.6)
  const bx = between(c, W * 0.5)
  const br = multiArchBridge(bx, H * 0.5, bw, 13)
  add(out, 'arch', br.body)
  add(out, 'ripple', br.mirror)
  let posts = ''
  for (let x = bx - bw / 2 + 6; x < bx + bw / 2 - 4; x += 10) {
    const t = (x - (bx - bw / 2)) / bw
    const y = H * 0.5 - bw * 0.014 - bw * 0.0255 * 4 * t * (1 - t)
    posts += `M${f(x)} ${f(y)} v${f(-4)}`
  }
  add(out, 'farline', posts)
  for (const [k, d] of [[0.38, 1], [0.6, -1]] as const) person(c, bx - bw / 2 + bw * k, H * 0.032, d, 'geh', H * 0.5 - bw * 0.014 - bw * 0.0255 * 4 * k * (1 - k))
  const pv = bx + bw / 2 + H * 0.12
  if (pv < W - 40) add(out, 'arch-far', pavilionFine(pv, H * 0.5, H * 0.13))
  const boats: Bag = {}
  for (const fx of [0.2, 0.75]) {
    const x = between(c, W * fx)
    if (Math.abs(x - bx) > bw * 0.6) put(boats, 'inkfill', `M${f(x - H * 0.05)} ${f(H * 0.535)} Q${f(x)} ${f(H * 0.55)} ${f(x + H * 0.05)} ${f(H * 0.533)} Z`)
  }
  emit(c, boats, ['inkfill'])
  mist(c, 0.48, 0.16)
  add(out, 'mid', smooth(midHills(c, 0.74, 0.025), false) + ` L${f(W + 40)} ${f(H)} L-40 ${f(H)} Z`)
  foreBank(c, 'wiese')
  // vorn: großer Pfirsichbaum am Rand, Weide, kleine Bäume, Picknick zum Geburtstag mit langen Nudeln, Kinder mit Drachen
  const low: Bag = {}
  blossomTree(low, 26, H * 0.97, H * 0.62, r)
  willowTree(low, W - 40, H * 0.97, H * 0.55, r, -1)
  const ts = lowSpots(c, 240 + r() * 80, 380, 36)
  ts.forEach((x) => blossomTree(low, x, H * 0.975, H * (0.24 + r() * 0.06), r))
  emit(c, low)
  crowdSpots(c, 140, [0.45, 0.4], ts, H * 0.16).forEach((x, i) => {
    const y = H * 0.975
    if (i % 3 === 0 && clear(c, x - H * 0.1, x + H * 0.1)) {
      // Picknick: Tuch, Schüssel mit Nudeln, drei Leute im Kreis
      add(out, 'accent', `M${f(x - H * 0.1)} ${f(y)} L${f(x - H * 0.08)} ${f(y - H * 0.012)} H${f(x + H * 0.08)} L${f(x + H * 0.1)} ${f(y)} Z`)
      add(out, 'wall', `M${f(x - H * 0.018)} ${f(y - H * 0.012)} q${f(H * 0.018)} ${f(H * 0.016)} ${f(H * 0.036)} 0 Z`)
      add(out, 'twig', `M${f(x - H * 0.012)} ${f(y - H * 0.014)} q${f(H * 0.01)} ${f(-H * 0.01)} ${f(H * 0.024)} 0`)
      person(c, x - H * 0.08, H * 0.07, 1, 'sitz', y - 1)
      person(c, x + H * 0.08, H * 0.07, -1, 'sitz', y - 1)
      person(c, x + H * 0.02, H * 0.08, -1, 'jubel', y - 1)
    } else if (i % 3 === 1) {
      const hand = person(c, x, H * 0.06, 1, 'lauf')
      const k = kite(x + H * 0.25, H * 0.8, H * 0.03)
      add(out, 'accent', k.body)
      add(out, 'twig', k.tail + `M${f(hand.x)} ${f(hand.y)} Q${f(x + H * 0.15)} ${f(H * 0.87)} ${f(x + H * 0.25)} ${f(H * 0.8 + H * 0.02)}`)
    } else {
      person(c, x, H * 0.09, 1, 'geh')
      person(c, x + H * 0.06, H * 0.088, 1, 'geh')
    }
  })
  // Blütenblätter treiben vom großen Baum über die Rolle
  let petals = ''
  for (let i = 0; i < 30; i++) {
    const px = H * 0.1 + r() * Math.min(W * 0.5, H * 3)
    const py = H * (0.15 + r() * 0.35) + px * 0.05
    petals += `M${f(px)} ${f(py)} q${f(1.6)} ${f(-1.4)} ${f(3.2)} 0 q${f(-1.6)} ${f(1.4)} ${f(-3.2)} 0 Z`
  }
  add(out, 'blossom', petals)
  let sw = ''
  for (let i = 0; i < 4; i++) sw += swallow(W * (0.3 + i * 0.17) + r() * 60, H * (0.08 + r() * 0.12), H * 0.035, i % 2 ? -1 : 1)
  add(out, 'bird', sw)
}

export const DRAW_HSK2: Record<Scene, (c: Ctx) => void> = {
  'stadt-schnee': stadtSchnee,
  einkaufsstrasse,
  eissee,
  kraeuter,
  campus,
  fruehlingsfest,
  flug,
  pfirsich,
}
