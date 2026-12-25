// Landschaften der HSK-5-Rollen 17–24 (Lenas viertes Jahr, Juli bis Oktober), gezeichnet mit dem Werkzeugkasten aus
// ink.ts und den Häuserreihen aus scenery-hsk4.ts; Liste, Zusammenführung und Regeln in scenery-hsk5.ts. Aufbau wie in
// HSK 4: oben Himmel und Hauptmotiv, Hauptreihe auf der Grundlinie y0 in Gruppen mit Lücken, Mitte Nebel und Hügel für
// die Stationen, unten ein schmaler Streifen mit Menschen zwischen den Stationen.

import {
  add,
  between,
  bicycle,
  circle,
  cloudStroke,
  columnCypress,
  type Ctx,
  cumulus,
  cyclist,
  f,
  fan,
  figure,
  geese,
  ginkgo,
  glassTower,
  hangLantern,
  hills,
  type InkClass,
  lightString,
  lowOrder,
  lowSpots,
  mist,
  mountains,
  person,
  pine,
  planeTree,
  pomegranate,
  poplar,
  rect,
  reeds,
  roof,
  scholarTree,
  sky,
  stall,
  steam,
  summerWillow,
  viaduct,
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

/** Nebel, Hügel für die Stationen und Boden */
function lowLand(c: Ctx, mistY = 0.45) {
  const { W, H, r, out } = c
  mist(c, mistY, 0.17)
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
  const gx = between(c, W * (0.26 + r() * 0.08))
  const t = newTown()
  const b: Bag = {}
  const styles: FacadeStyle[] = ['paar', 'raster', 'bogen', 'hoch', 'band']
  const tops: TopKind[] = ['ziegel', 'schwung', 'flach', 'schild', 'ziegel', 'pult']
  let si = Math.floor(r() * 5)
  let ti = Math.floor(r() * 6)
  let g = 0
  // eine Gruppe Ladenhäuser: zwei, drei Stockwerke, unten helle Läden, rote Laternen an der Traufe des Ladens
  const shops = (x0: number, n: number) => {
    let x = x0
    for (let k = 0; k < n; k++) {
      const w = H * (0.09 + r() * 0.06)
      const h = H * (0.1 + r() * 0.07)
      house(t, x, y0, w, h, H, r, styles[si++ % styles.length], tops[ti++ % tops.length], true, 0.35)
      const ey = y0 - H * 0.04
      for (let lx = x + w * 0.2; lx < x + w * 0.85; lx += w * 0.32) {
        const l = hangLantern(lx, ey - H * 0.012, H * 0.026)
        put(b, 'accent', l.red)
        put(b, 'glow', l.gold)
      }
      x += w + H * 0.004
    }
    return x
  }
  // Stände unter gestreiften Dächern, über ihnen Lichterketten zwischen Stangen, Rauch vom Grill
  const stalls = (x0: number, n: number) => {
    let x = x0
    const pole0 = x0 - H * 0.01
    for (let k = 0; k < n; k++) {
      const w = H * (0.07 + r() * 0.025)
      const grill = (g + k) % 3 === 1
      if (grill) {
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
    if (x > gx - H * 0.4 && x < gx + H * 0.3) {
      x = gx + H * 0.3 + 2
      continue
    }
    x = g % 2 ? stalls(x, 3 + Math.floor(r() * 3)) : shops(x, 2 + Math.floor(r() * 2))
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
    const fg = figure(x, y0 + H * 0.004, H * (0.045 + r() * 0.012), r() < 0.5 ? 1 : -1, pick(r, ['geh', 'steh', 'schau'] as const))
    put(b, 'ink', fg.body)
    put(b, 'inkfill', fg.head)
  }
  // das Tor der Marktstraße, dahinter die Gasse mit einer Kette Laternen
  const gw = H * 0.46
  const gh = H * 0.24
  const gt = marketGate(gx, y0, gw, gh)
  const lan = hangLantern(gx - gw * 0.22, y0 - gh * 0.77, H * 0.03)
  const lan2 = hangLantern(gx + gw * 0.22, y0 - gh * 0.77, H * 0.03)
  drawTown(c, t)
  flush(c, b, ['ink', 'leaf', 'twig', 'inkfill', 'wall', 'accent', 'glow'])
  add(out, 'halo', circle(gx, y0 - gh * 0.72, H * 0.06))
  add(out, 'accent', gt.red + lan.red + lan2.red)
  add(out, 'roof', gt.roofD + gt.base)
  add(out, 'glow', gt.sign + lan.gold + lan2.gold)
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
 * HSK 5, Rolle 18, Die Tonkrieger in Xi’an: die große Bogenhalle über Grube 1, aufgeschnitten, darin Reihen von Kriegern
 * zwischen Erdwällen und vorn ein Gespann; dahinter der Li-Berg, Lössterrassen mit Höhlenwohnungen und Granatäpfeln.
 * Unten eine Reisegruppe mit Fähnchen, ein Granatapfelverkäufer, eine Werkstatt für kleine Krieger
 */
function tonkrieger(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.82 + r() * 80, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.15, vary: 0.05, wide: [1.5, 2.3], gap: [-0.4, 0], shoulders: 3, folds: true })
  const y0 = H * 0.48
  const hx = between(c, W * (0.42 + r() * 0.08))
  const hw = H * 1.35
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
  for (let x = 20 + r() * 40; x < W; g++) {
    if (Math.abs(x - hx) < hw * 0.62) {
      x = hx + hw * 0.62 + 2
      continue
    }
    const kind = g % 3
    if (kind === 0) {
      // Dorf in Guanzhong: Häuser mit halbem Dach (房子半边盖), hohe Lehmwand nach außen, das Dach fällt zum Hof;
      // rote Spruchbänder an der Tür, ein Torhaus, dazwischen eine Pappel
      const n = 3 + Math.floor(r() * 2)
      for (let k = 0; k < n; k++) {
        const w = H * (0.08 + r() * 0.04)
        const h = H * (0.06 + r() * 0.03)
        const left = (k + g) % 2 === 0
        put(b, 'arch-far', rect(x, y0 - h, w, h))
        const hi = y0 - h - H * 0.035
        put(b, 'roof', left ? `M${f(x - H * 0.006)} ${f(hi)} L${f(x + w + H * 0.008)} ${f(y0 - h + H * 0.004)} V${f(y0 - h)} H${f(x - H * 0.006)} Z` : `M${f(x + w + H * 0.006)} ${f(hi)} L${f(x - H * 0.008)} ${f(y0 - h + H * 0.004)} V${f(y0 - h)} H${f(x + w + H * 0.006)} Z`)
        let tiles = ''
        for (let q = 1; q < 6; q++) {
          const tx = x + (w * q) / 6
          const ty = left ? hi + ((tx - x) / w) * (y0 - h - hi) : hi + ((x + w - tx) / w) * (y0 - h - hi)
          tiles += `M${f(tx)} ${f(ty)} V${f(y0 - h)}`
        }
        put(b, 'twig', tiles)
        if (k === 1) {
          put(b, 'roof', rect(x + w * 0.35, y0 - h * 0.7, w * 0.3, h * 0.7))
          put(b, 'accent', rect(x + w * 0.27, y0 - h * 0.7, w * 0.05, h * 0.6) + rect(x + w * 0.68, y0 - h * 0.7, w * 0.05, h * 0.6) + rect(x + w * 0.32, y0 - h * 0.8, w * 0.36, h * 0.07))
        } else put(b, 'wall', rect(x + w * 0.3, y0 - h * 0.7, w * 0.4, h * 0.3))
        if (k === n - 1 && r() < 0.6) {
          // Maiskolben zum Trocknen an der Wand
          let corn = ''
          for (let q = 0; q < 4; q++) corn += `M${f(x + w * (0.12 + q * 0.06))} ${f(y0 - h * 0.9)} l${f(H * 0.004)} ${f(H * 0.02)} l${f(H * 0.004)} ${f(-H * 0.02)} Z`
          put(b, 'glow', corn)
        }
        x += w + H * 0.004
      }
      gapTrees(b, x + H * 0.03, y0, 1, H, r, () => 'pappel')
      x += H * 0.06
    } else if (kind === 1) {
      // Höhlenwohnungen in der Wand der oberen Stufe, davor eine Lehmmauer mit Tor und ein Kaki-Baum
      const n = 2 + Math.floor(r() * 2)
      const cw = H * 0.075
      for (let k = 0; k < n; k++) {
        const cv = cave(x + k * cw * 1.35, ty2 + H * 0.004, cw, H * 0.065)
        put(b, 'arch', cv.hole)
        put(b, 'roof', cv.lattice + cv.cap)
        put(b, 'accent', rect(x + k * cw * 1.35 + cw * 0.28, ty2 - H * 0.026, cw * 0.06, H * 0.02) + rect(x + k * cw * 1.35 + cw * 0.66, ty2 - H * 0.026, cw * 0.06, H * 0.02))
      }
      const ww = n * cw * 1.35 + H * 0.04
      put(b, 'arch-far', rect(x - H * 0.02, y0 - H * 0.03, ww, H * 0.03))
      put(b, 'roof', rect(x - H * 0.024, y0 - H * 0.036, ww + H * 0.008, H * 0.008) + rect(x + ww * 0.45, y0 - H * 0.028, H * 0.02, H * 0.028))
      pomTree(b, x + ww * 0.8, y0 - H * 0.004, H * 0.11, r)
      x += ww
    } else {
      // Granatapfelgarten (临潼石榴): runde Kronen voller Früchte, am Rand eine Zypresse
      const n = 2 + Math.floor(r() * 3)
      for (let k = 0; k < n; k++) pomTree(b, x + k * H * 0.085, y0 + H * 0.004 - (k % 2) * H * 0.008, H * (0.11 + r() * 0.03), r)
      gapTrees(b, x + n * H * 0.085, y0, 1, H, r, () => 'zypresse')
      x += n * H * 0.085 + H * 0.06
    }
    x += H * (0.06 + r() * 0.1)
  }
  flush(c, b, ['arch-far', 'arch', 'roof', 'twig', 'wall', 'ink', 'leaf', 'accent', 'glow'])
  // die Halle über Grube 1 von innen: ein flaches Stahlgewölbe auf Seitenwänden, darunter die Grube mit Erdwällen und
  // Reihen von Kriegern, vorn ein Gespann und die Galerie mit Besuchern
  const x0 = hx - hw / 2
  const x1 = hx + hw / 2
  const wallH = H * 0.1
  const crown = y0 - H * 0.3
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
  const pit = y0 - H * 0.004
  let bodies = ''
  let heads = ''
  let ridges = ''
  for (const [row, s, step] of [
    [2, H * 0.07, 0.42],
    [1, H * 0.085, 0.4],
    [0, H * 0.1, 0.38],
  ] as [number, number, number][]) {
    const ry = pit - row * H * 0.05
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
  for (let k = 0; k < 4; k++) horses += clayHorse(hx - H * 0.1 + k * H * 0.045, pit - (k % 2) * H * 0.006, H * 0.11)
  add(out, 'arch', horses)
  add(out, 'roof', rect(hx - H * 0.2, pit - H * 0.06, H * 0.06, H * 0.04) + circle(hx - H * 0.18, pit - H * 0.024, H * 0.024))
  // die Galerie vorn: Geländer, ein paar Besucher schauen hinunter
  let gal = `M${f(x0)} ${f(y0 - H * 0.03)} H${f(x1)}`
  let galH = ''
  for (let k = 0; k < 6; k++) {
    const px = x0 + hw * (0.08 + k * 0.17) + (r() - 0.5) * H * 0.05
    const fg = figure(px, y0 + H * 0.01, H * 0.06, k % 2 ? 1 : -1, k % 3 === 0 ? 'schau' : 'steh')
    gal += fg.body
    galH += fg.head
  }
  add(out, 'ink', gal)
  add(out, 'inkfill', galH)
  lowLand(c)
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
  const lx = between(c, W * (0.22 + r() * 0.06))
  const mx = between(c, W * (0.7 + r() * 0.06))
  // ferne Dünen, blass
  let far2 = ''
  for (let x = -H * 0.3; x < W + H * 0.4; x += H * (0.45 + r() * 0.35)) far2 += dune(x, y0 - H * 0.04, H * (0.7 + r() * 0.4), H * (0.12 + r() * 0.08), r() < 0.5 ? 1 : -1).body
  add(out, 'far2', far2)
  // nahe Dünen mit Kamm, nicht vor der Felswand; auf der höchsten die Karawane
  let near = ''
  let crests = ''
  let best: ReturnType<typeof dune> | null = null
  let bestH = 0
  for (let x = -H * 0.2 + r() * 40; x < W + H * 0.3; x += H * (0.55 + r() * 0.4)) {
    if (Math.abs(x - mx) < H * 1.05 || Math.abs(x - lx) < H * 0.25) continue
    const h = H * (0.15 + r() * 0.12)
    const d = dune(x, y0 - H * 0.005, H * (0.8 + r() * 0.35), h, r() < 0.5 ? 1 : -1)
    near += d.body
    crests += d.crest
    if (h > bestH && Math.abs(x - lx) > H * 0.5) {
      bestH = h
      best = d
    }
  }
  add(out, 'arch-far', near)
  add(out, 'farline', crests)
  if (best) {
    let cb = ''
    let cl = ''
    let men = ''
    for (let k = 0; k < 5; k++) {
      const p = best.at(0.35 + k * 0.1)
      const dir = best.at(0.9).x > best.at(0.1).x ? 1 : -1
      const cm = camel(p.x, p.y + H * 0.002, H * 0.06, dir)
      cb += cm.body
      cl += cm.legs
      if (k % 2 === 0) men += circle(p.x - dir * H * 0.004, p.y - H * 0.063, H * 0.008) + `M${f(p.x - dir * H * 0.004)} ${f(p.y - H * 0.056)} v${f(H * 0.018)}`
    }
    add(out, 'inkfill', cb + men)
    add(out, 'ink', cl)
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
  const cw = H * 1.8
  const ctop = y0 - H * 0.17
  let cliff = `M${f(mx - cw / 2)} ${f(y0)} L${f(mx - cw / 2 + H * 0.04)} ${f(ctop + H * 0.02)}`
  for (let x = mx - cw / 2 + H * 0.08; x < mx + cw / 2 - H * 0.06; x += H * 0.08) cliff += ` L${f(x)} ${f(ctop + (r() - 0.5) * H * 0.016)}`
  cliff += ` L${f(mx + cw / 2 - H * 0.03)} ${f(ctop + H * 0.03)} L${f(mx + cw / 2)} ${f(y0)} Z`
  add(out, 'arch-far', cliff)
  let holes = ''
  let walks = ''
  for (let row = 0; row < 4; row++) {
    const yy = y0 - H * (0.022 + row * 0.037)
    walks += rect(mx - cw / 2 + H * 0.05 + row * H * 0.02, yy + H * 0.002, cw - H * 0.1 - row * H * 0.04, H * 0.004)
    for (let x = mx - cw / 2 + H * 0.07 + row * H * 0.02 + r() * H * 0.03; x < mx + cw / 2 - H * 0.08 - row * H * 0.02; x += H * (0.035 + r() * 0.03)) {
      if (Math.abs(x - mx) < H * 0.13) continue
      const hw2 = H * (0.009 + r() * 0.006)
      holes += `M${f(x - hw2)} ${f(yy)} V${f(yy - H * 0.014)} A${f(hw2)} ${f(hw2)} 0 0 1 ${f(x + hw2)} ${f(yy - H * 0.014)} V${f(yy)} Z`
    }
  }
  add(out, 'inkfill', holes)
  add(out, 'roof', walks)
  // 九层楼: neun Traufen übereinander vor der Wand, oben ein spitzes Dach über die Felskante hinaus
  let red = ''
  let roofs = ''
  let yy = y0
  for (let k = 0; k < 9; k++) {
    const ww = H * (0.24 - k * 0.012)
    const fh = H * (k === 0 ? 0.04 : 0.024)
    red += rect(mx - ww * 0.4, yy - fh, ww * 0.8, fh)
    roofs += roof(mx, yy - fh + H * 0.006, ww, H * 0.018)
    yy -= fh
  }
  roofs += `M${f(mx - H * 0.08)} ${f(yy + H * 0.004)} L${f(mx)} ${f(yy - H * 0.05)} L${f(mx + H * 0.08)} ${f(yy + H * 0.004)} Z` + rect(mx - 0.8, yy - H * 0.07, 1.6, H * 0.022)
  add(out, 'accent', red)
  add(out, 'roof', roofs)
  // Pappeln vor der Wand, in kleinen Gruppen
  for (const dx of [-0.75, -0.42, 0.3, 0.62]) gapTrees(b, mx + dx * cw, y0, 2 + Math.floor(r() * 2), H, r, () => 'pappel')
  flush(c, b, ['ink', 'leaf'])
  lowLand(c)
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

/** Gestell mit drei Böden, auf jedem Boden Dampfkörbe zum Trocknen in der Sonne */
function steamerRack(x: number, y: number, w: number, h: number, r: () => number): { frame: string; baskets: string; bands: string } {
  let frame = `M${f(x)} ${f(y)} V${f(y - h)} M${f(x + w)} ${f(y)} V${f(y - h)}`
  let baskets = ''
  let bands = ''
  for (let k = 0; k < 3; k++) {
    const sy = y - h * (0.08 + k * 0.33)
    frame += `M${f(x)} ${f(sy)} H${f(x + w)}`
    for (let bx = x + w * 0.04; bx < x + w * 0.9; bx += w * 0.24) {
      const st = steamers(bx, sy, w * 0.2, 1 + Math.floor(r() * 2))
      baskets += st.baskets
      bands += st.bands
    }
  }
  return { frame, baskets, bands }
}

/** Waschbottich mit Wasser */
const tub = (x: number, y: number, w: number) => ({
  body: `M${f(x - w / 2)} ${f(y - w * 0.35)} L${f(x - w * 0.4)} ${f(y)} H${f(x + w * 0.4)} L${f(x + w / 2)} ${f(y - w * 0.35)} Z`,
  water: rect(x - w * 0.46, y - w * 0.33, w * 0.92, w * 0.06),
})

/**
 * HSK 5, Rolle 20, Kontrolle im Baozi-Laden: Augustnachmittag vor dem Gewitter. In der Gasse alte Läden und Haorans
 * Baozi-Laden mit Dampf, davor Gestelle voller Dampfkörbe in der Sonne, Stapel und Waschbottiche, am Laden das Schild mit
 * der Hygiene-Note; Weiden biegen sich, hinten türmen sich Gewitterwolken. Unten Prüfer mit Mappe und Leute im Wind
 */
function dampfkoerbe(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.12 + r() * 60, 0.06)
  // Gewittertürme rechts, unten flach
  let clouds = ''
  const cx0 = W * (0.55 + r() * 0.1)
  for (let x = cx0; x < W - 80; x += H * (1.1 + r() * 0.7)) clouds += cumulus(x, H * (0.34 + r() * 0.03), H * (0.7 + r() * 0.4), H * (0.26 + r() * 0.06), r)
  add(out, 'far2', clouds)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.3, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // blasse Reihe alter Wohnblöcke dahinter
  let blocks = ''
  for (let x = -10 + r() * 30; x < W; x += H * (0.22 + r() * 0.12)) {
    const w = H * (0.16 + r() * 0.08)
    const h = H * (0.12 + r() * 0.06)
    blocks += rect(x, y0 - H * 0.03 - h, w, h)
  }
  add(out, 'far', blocks)
  const sx = between(c, W * (0.34 + r() * 0.08))
  const t = newTown()
  const b: Bag = {}
  const styles: FacadeStyle[] = ['raster', 'balkon', 'paar', 'hoch', 'treppe']
  const tops: TopKind[] = ['flach', 'ziegel', 'haus', 'pult', 'flach', 'schild']
  let si = Math.floor(r() * 5)
  let ti = Math.floor(r() * 6)
  // Haorans Laden: breiter, rotes Schild, offene Front mit Dampf, Hygiene-Schild mit lachendem Gesicht
  const shopW = H * 0.3
  const shopH = H * 0.14
  const shopX = sx - shopW / 2
  t.body += rect(shopX, y0 - shopH, shopW, shopH)
  t.roof += `M${f(shopX - H * 0.01)} ${f(y0 - shopH)} L${f(shopX + shopW * 0.06)} ${f(y0 - shopH - H * 0.035)} H${f(shopX + shopW * 0.94)} L${f(shopX + shopW + H * 0.01)} ${f(y0 - shopH)} Z`
  t.red += rect(shopX + shopW * 0.1, y0 - shopH + H * 0.012, shopW * 0.8, H * 0.03)
  t.lit += rect(shopX + shopW * 0.08, y0 - H * 0.075, shopW * 0.54, H * 0.075)
  t.win += rect(shopX + shopW * 0.7, y0 - H * 0.08, shopW * 0.2, H * 0.05)
  t.red += `M${f(shopX + shopW * 0.04)} ${f(y0 - H * 0.08)} H${f(shopX + shopW * 0.66)} l${f(-H * 0.008)} ${f(H * 0.016)} H${f(shopX + shopW * 0.04 + H * 0.008)} Z`
  for (let k = 0; k < 3; k++) {
    const st = steamers(shopX + shopW * (0.14 + k * 0.15), y0 - H * 0.01, H * 0.05, 3 + k)
    put(b, 'wall', st.baskets)
    put(b, 'roof', st.bands)
  }
  put(b, 'twig', steam(shopX + shopW * 0.2, y0 - H * 0.1, H * 0.1) + steam(shopX + shopW * 0.45, y0 - H * 0.1, H * 0.12))
  put(b, 'wall', rect(shopX + shopW * 0.74, y0 - H * 0.12, H * 0.04, H * 0.03))
  put(b, 'leaf', circle(shopX + shopW * 0.74 + H * 0.02, y0 - H * 0.105, H * 0.01))
  // die Gasse links und rechts: Ladenhäuser in Gruppen, Weiden und Platanen in den Lücken, vor den Läden Trockengestelle
  let g = 0
  for (let x = -H * 0.04 + r() * 30; x < W + 20; g++) {
    if (x > shopX - H * 0.6 && x < shopX + shopW + H * 0.5) {
      x = shopX + shopW + H * 0.5 + 1
      continue
    }
    const n = 2 + Math.floor(r() * 2)
    for (let k = 0; k < n; k++) {
      const w = H * (0.1 + r() * 0.06)
      const h = H * (0.1 + r() * 0.06)
      house(t, x, y0, w, h, H, r, styles[si++ % styles.length], tops[ti++ % tops.length], k % 2 === 0, 0.06)
      x += w + 1
    }
    if (g % 2 === 0) {
      const rk = steamerRack(x + H * 0.02, y0, H * 0.14, H * 0.09, r)
      put(b, 'ink', rk.frame)
      put(b, 'wall', rk.baskets)
      put(b, 'roof', rk.bands)
      x += H * 0.18
    }
    gapTrees(b, x + H * 0.04, y0, 1 + Math.floor(r() * 2), H, r, (k) => ((g + k) % 3 === 2 ? 'platane' : 'weide'))
    x += H * (0.2 + r() * 0.12)
  }
  // der Hof vor Haorans Laden: links zwei Gestelle voll Körbe, rechts Stapel und Bottiche
  for (const dx of [-0.52, -0.33]) {
    const rk = steamerRack(shopX + dx * H * 1.0, y0, H * 0.16, H * 0.1, r)
    put(b, 'ink', rk.frame)
    put(b, 'wall', rk.baskets)
    put(b, 'roof', rk.bands)
  }
  for (let k = 0; k < 4; k++) {
    const st = steamers(shopX + shopW + H * (0.03 + k * 0.06), y0, H * 0.05, 2 + ((k * 3) % 4))
    put(b, 'wall', st.baskets)
    put(b, 'roof', st.bands)
  }
  const tb = tub(shopX + shopW + H * 0.38, y0, H * 0.07)
  put(b, 'arch', tb.body)
  put(b, 'water', tb.water)
  drawTown(c, t)
  flush(c, b, ['ink', 'leaf', 'arch', 'water', 'wall', 'roof', 'twig'])
  lowLand(c)
  const Y = H * 0.975
  lowSpots(c, 140 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4, 5], [3, 1, 5])
    if (k === 0) {
      // die Prüferin mit Mappe, Haoran in weißer Schürze erklärt
      const h1 = person(c, x - H * 0.05, H * 0.13, 1, 'schau')
      add(out, 'wall', rect(h1.x - H * 0.01, h1.y + H * 0.005, H * 0.035, H * 0.045))
      const fg = figure(x + H * 0.06, Y, H * 0.13, -1, 'trag')
      add(out, 'ink', fg.body)
      add(out, 'inkfill', fg.head)
      add(out, 'snow', rect(x + H * 0.045, Y - H * 0.1, H * 0.03, H * 0.05))
      add(out, 'snow', rect(x + H * 0.055, Y - H * 0.135, H * 0.022, H * 0.01))
    } else if (k === 1) {
      // ein Koch schrubbt Körbe im Bottich
      const tb2 = tub(x, Y, H * 0.1)
      add(out, 'arch', tb2.body)
      add(out, 'water', tb2.water)
      add(out, 'ink', stool(x + H * 0.11, Y, H * 0.08))
      person(c, x + H * 0.11, H * 0.11, -1, 'sitz', Y - H * 0.03)
      const st = steamers(x - H * 0.2, Y, H * 0.06, 3)
      add(out, 'wall', st.baskets)
      add(out, 'roof', st.bands)
    } else if (k === 2) {
      // jemand trägt einen hohen Stapel Körbe
      const fg = figure(x, Y, H * 0.13, 1, 'trag')
      add(out, 'ink', fg.body)
      add(out, 'inkfill', fg.head)
      const st = steamers(fg.hand.x - H * 0.025, fg.hand.y + H * 0.01, H * 0.05, 5)
      add(out, 'wall', st.baskets)
      add(out, 'roof', st.bands)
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
  const bx = between(c, W * (0.46 + r() * 0.08))
  const b: Bag = {}
  const kinds = [0, 2, 1, 0, 1, 2, 0]
  let ki = Math.floor(r() * kinds.length)
  let g = 0
  for (let x = -H * 0.05 + r() * 20; x < W + 20; g++) {
    if (x > bx - H * 0.62 && x < bx + H * 0.5) {
      x = bx + H * 0.5 + 1
      continue
    }
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const kind = kinds[ki++ % kinds.length]
      const w = H * (kind === 1 ? 0.15 + r() * 0.04 : 0.12 + r() * 0.05)
      const h = H * (kind === 1 ? 0.12 + r() * 0.02 : 0.15 + r() * 0.03)
      oldShop(b, x, y0, w, h, kind)
      x += w + H * 0.008
    }
    gapTrees(b, x + H * 0.05, y0, 1 + (g % 2), H, r, () => 'sophora')
    x += H * (0.22 + r() * 0.1)
  }
  // der Steg: Treppen auf beiden Seiten, Deck mit Geländer, darunter die Straße mit Autos
  const sw = H * 0.62
  const dy = y0 - H * 0.12
  const sx0 = bx - sw / 2
  const sx1 = bx + sw / 2
  const deck = rect(sx0, dy, sw, H * 0.016)
  const stairs =
    `M${f(sx0 - H * 0.16)} ${f(y0)} L${f(sx0)} ${f(dy)} H${f(sx0 + H * 0.012)} L${f(sx0 - H * 0.14)} ${f(y0)} Z` +
    `M${f(sx1 + H * 0.16)} ${f(y0)} L${f(sx1)} ${f(dy)} H${f(sx1 - H * 0.012)} L${f(sx1 + H * 0.14)} ${f(y0)} Z`
  const piers = rect(sx0 + H * 0.02, dy, H * 0.014, y0 - dy) + rect(sx1 - H * 0.034, dy, H * 0.014, y0 - dy)
  let rail = `M${f(sx0 - H * 0.16)} ${f(y0 - H * 0.03)} L${f(sx0)} ${f(dy - H * 0.03)} H${f(sx1)} L${f(sx1 + H * 0.16)} ${f(y0 - H * 0.03)}`
  for (let x = sx0; x <= sx1; x += H * 0.03) rail += `M${f(x)} ${f(dy)} v${f(-H * 0.03)}`
  put(b, 'arch', deck + stairs + piers)
  put(b, 'ink', rail)
  // Bänder mit dem Straßennamen am Steg
  put(b, 'accent', rect(bx - H * 0.1, dy + H * 0.002, H * 0.2, H * 0.012))
  // Leute auf dem Steg, Autos darunter
  let walkers = ''
  let wh = ''
  for (let k = 0; k < 4; k++) {
    const fg = figure(sx0 + sw * (0.15 + k * 0.22 + r() * 0.06), dy, H * 0.05, k % 2 ? 1 : -1, 'geh')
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
const dove = (x: number, y: number, s: number, a: number) =>
  `M${f(x - s)} ${f(y - s * 0.3 * Math.cos(a))} Q${f(x - s * 0.4)} ${f(y - s * 0.6 * Math.cos(a))} ${f(x)} ${f(y)} Q${f(x + s * 0.4)} ${f(y - s * 0.6 * Math.cos(a))} ${f(x + s)} ${f(y - s * 0.3 * Math.cos(a))}`

/**
 * Hutong-Haus mit Satteldach aus Rinnenziegeln (筒瓦): Wand mit Ziegellagen, Dach mit Ziegelreihen, First mit
 * hochgezogenen Enden. `kind` 0 niedriges Haus mit Gitterfenstern, 1 kleines Haus mit zwei Stockwerken (小楼), 2 Haus mit
 * Vordach auf Säulen
 */
function tileRoofHouse(b: Bag, x: number, y: number, w: number, h: number, r: () => number, kind = 0) {
  const wh = kind === 1 ? h * 1.7 : h
  put(b, 'arch-far', rect(x, y - wh, w, wh))
  let courses = ''
  for (let yy = y - h * 0.16; yy > y - wh + h * 0.1; yy -= h * 0.16) courses += `M${f(x)} ${f(yy)} H${f(x + w)}`
  put(b, 'farline', courses)
  const rh = h * (0.36 + r() * 0.1)
  const top = y - wh
  put(b, 'roof', `M${f(x - h * 0.14)} ${f(top + h * 0.03)} Q${f(x + w * 0.02)} ${f(top - rh * 0.3)} ${f(x + w * 0.06)} ${f(top - rh)} H${f(x + w * 0.94)} Q${f(x + w * 0.98)} ${f(top - rh * 0.3)} ${f(x + w + h * 0.14)} ${f(top + h * 0.03)} Z`)
  let rows = ''
  for (let tx = x + w * 0.05; tx < x + w * 0.97; tx += h * 0.11) rows += `M${f(tx)} ${f(top - rh + 1)} L${f(tx + (tx - x - w / 2) * 0.06)} ${f(top - 1)}`
  put(b, 'twig', rows)
  const e = h * 0.07
  put(b, 'inkfill', rect(x + w * 0.03, top - rh - e, w * 0.94, e) + `M${f(x + w * 0.03)} ${f(top - rh - e)} l${f(-e * 0.7)} ${f(-e * 1.2)} l${f(e * 1.2)} ${f(e * 1.2)} Z` + `M${f(x + w * 0.97)} ${f(top - rh - e)} l${f(e * 0.7)} ${f(-e * 1.2)} l${f(-e * 1.2)} ${f(e * 1.2)} Z`)
  const n = Math.max(1, Math.floor(w / (h * 0.75)))
  let win = ''
  let grid = ''
  for (let fl = 0; fl < (kind === 1 ? 2 : kind === 3 ? 0 : 1); fl++) {
    const fy = y - h * 0.78 - fl * h * 0.8
    for (let k = 0; k < n; k++) {
      const wx = x + (w * (k + 0.5)) / n - h * 0.2
      put(b, 'accent', rect(wx - h * 0.04, fy - h * 0.04, h * 0.48, h * 0.44))
      win += rect(wx, fy, h * 0.4, h * 0.36)
      grid += `M${f(wx + h * 0.2)} ${f(fy)} v${f(h * 0.36)} M${f(wx)} ${f(fy + h * 0.18)} h${f(h * 0.4)}`
    }
  }
  put(b, 'wall', win)
  put(b, 'twig', grid)
  if (kind === 0 && w > h * 1.9) put(b, 'accent', rect(x + w / 2 - h * 0.13, y - h * 0.62, h * 0.26, h * 0.62))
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

/** Hoftor (如意门) mit roter Tür, Torsteinen und kleinem Dach */
function gateway(b: Bag, cx: number, y: number, h: number) {
  const w = h * 0.9
  put(b, 'arch-far', rect(cx - w / 2, y - h, w, h))
  put(b, 'accent', rect(cx - w * 0.22, y - h * 0.7, w * 0.44, h * 0.7))
  put(b, 'roof', roof(cx, y - h + 1, w * 1.35, h * 0.4) + `M${f(cx)} ${f(y - h * 0.7)} V${f(y)}`)
  put(b, 'wall', circle(cx - w * 0.3, y - h * 0.1, h * 0.1) + circle(cx + w * 0.3, y - h * 0.1, h * 0.1))
  put(b, 'glow', circle(cx - w * 0.06, y - h * 0.38, h * 0.025) + circle(cx + w * 0.06, y - h * 0.38, h * 0.025))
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

/**
 * HSK 5, Rolle 22, Das Hutong wird erneuert: September im Hutong der Eltern. Graue Häuser mit Ziegeldächern und
 * Hoftoren mit Torsteinen, Jujuben mit roten Früchten in den Höfen; an einer Stelle Gerüst und neue Ziegelmauer, auf
 * einem Dach der Taubenschlag mit der Fahnenstange, und über allem kreisen Tauben. Unten die Versammlung im Hof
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
  const wx = between(c, W * (0.5 + r() * 0.1))
  const cx = between(c, W * (0.22 + r() * 0.06))
  const b: Bag = {}
  const tr: Bag = {}
  let g = 0
  for (let x = -H * 0.05 + r() * 20; x < W + 20; g++) {
    if (x > wx - H * 0.35 && x < wx + H * 0.35) {
      x = wx + H * 0.35 + 1
      continue
    }
    // ein Hof: zwei, drei Häuser, dazwischen das Tor, im Hof ein Baum über den Dächern
    const n = 2 + Math.floor(r() * 2)
    const gateAt = 1 + Math.floor(r() * (n - 1))
    const x0 = x
    for (let k = 0; k < n; k++) {
      if (k === gateAt) {
        gateway(b, x + H * 0.05, y0, H * (g % 2 ? 0.1 : 0.085))
        x += H * 0.11
      }
      const w = H * (0.13 + r() * 0.08)
      const h = H * (0.07 + r() * 0.02)
      tileRoofHouse(b, x, y0, w, h, r, [0, 3, 0, 1, 2, 3, 0, 2][(g * 3 + k) % 8])
      x += w + H * 0.016
    }
    // Hofmauer mit Ziegelkappe zur nächsten Gruppe, darüber der Baum im Hof
    put(b, 'arch-far', rect(x - H * 0.01, y0 - H * 0.05, H * 0.08, H * 0.05))
    put(b, 'roof', rect(x - H * 0.014, y0 - H * 0.058, H * 0.088, H * 0.01))
    const tx = (x0 + x) / 2 + (r() - 0.5) * H * 0.1
    if (g % 2 === 0) jujube(tr, tx, y0 - H * 0.06, H * (0.17 + r() * 0.05), r)
    else gapTrees(tr, tx, y0 - H * 0.06, 1, H, r, () => 'sophora')
    x += H * 0.07
    // auf jedem dritten Dach ein Taubenschlag mit der Fahnenstange
    if (Math.abs(x - cx) < H * 0.6 || g % 3 === 1) {
      const lx = x - H * 0.2
      const ly = y0 - H * 0.1
      put(b, 'wall', rect(lx, ly - H * 0.04, H * 0.06, H * 0.04))
      let grid = ''
      for (let q = 1; q < 4; q++) grid += `M${f(lx + q * H * 0.015)} ${f(ly - H * 0.04)} v${f(H * 0.04)}`
      put(b, 'ink', grid + `M${f(lx + H * 0.07)} ${f(ly)} V${f(ly - H * 0.13)}`)
      put(b, 'accent', `M${f(lx + H * 0.07)} ${f(ly - H * 0.13)} l${f(H * 0.035)} ${f(H * 0.01)} l${f(-H * 0.035)} ${f(H * 0.015)} Z`)
    }
    x += H * (0.06 + r() * 0.1)
  }
  // die Baustelle: neue graue Ziegelmauer halb hoch, Gerüst aus Stangen, ein Maurer oben, Ziegelstapel
  const ww = H * 0.5
  const wy = y0 - H * 0.07
  put(b, 'arch', `M${f(wx - ww / 2)} ${f(y0)} V${f(wy)} H${f(wx)} V${f(wy + H * 0.02)} H${f(wx + ww * 0.25)} V${f(wy + H * 0.04)} H${f(wx + ww / 2)} V${f(y0)} Z`)
  let bricks = ''
  for (let yy = y0 - H * 0.012; yy > wy; yy -= H * 0.012) {
    const top = (x: number) => (x < wx ? wy : x < wx + ww * 0.25 ? wy + H * 0.02 : wy + H * 0.04)
    bricks += `M${f(wx - ww / 2)} ${f(yy)} H${f(wx + ww / 2)}`
    for (let x = wx - ww / 2 + ((Math.round((y0 - yy) / (H * 0.012)) % 2) * H * 0.015); x < wx + ww / 2; x += H * 0.03) if (yy > top(x)) bricks += `M${f(x)} ${f(yy)} v${f(H * 0.012)}`
  }
  put(b, 'farline', bricks)
  let sc = ''
  for (let k = 0; k <= 4; k++) sc += `M${f(wx - ww / 2 + (k * ww) / 4)} ${f(y0)} V${f(wy - H * 0.06)}`
  sc += `M${f(wx - ww / 2)} ${f(wy - H * 0.015)} H${f(wx + ww / 2)} M${f(wx - ww / 2)} ${f(wy - H * 0.055)} H${f(wx + ww / 2)}`
  put(b, 'ink', sc)
  const mason = figure(wx + ww * 0.1, wy - H * 0.015, H * 0.06, -1, 'schieb')
  put(b, 'ink', mason.body)
  put(b, 'inkfill', mason.head)
  put(b, 'glow', circle(wx + ww * 0.1 + H * 0.003, wy - H * 0.075, H * 0.01))
  put(b, 'arch', rect(wx + ww / 2 + H * 0.02, y0 - H * 0.03, H * 0.07, H * 0.03) + rect(wx + ww / 2 + H * 0.03, y0 - H * 0.045, H * 0.05, H * 0.015))
  flush(c, tr, ['ink', 'leaf', 'accent'])
  flush(c, b, ['arch-far', 'arch', 'farline', 'wall', 'twig', 'roof', 'inkfill', 'accent', 'glow', 'ink', 'leaf'])
  // Taubenschwärme kreisen über den Dächern: Bögen aus kleinen Vögeln
  let doves = ''
  for (let x = 200 + r() * 200; x < W - 120; x += H * (1.6 + r() * 1.2)) {
    const rx = H * (0.25 + r() * 0.15)
    const ry = H * (0.06 + r() * 0.03)
    const cy = H * (0.16 + r() * 0.06)
    const n = 10 + Math.floor(r() * 6)
    const a0 = r() * Math.PI
    for (let k = 0; k < n; k++) {
      const a = a0 + (k / n) * Math.PI * 1.3
      doves += dove(x + Math.cos(a) * rx + (r() - 0.5) * 6, cy + Math.sin(a) * ry + (r() - 0.5) * 4, H * (0.016 + r() * 0.008), a * 3)
    }
  }
  add(out, 'bird', doves)
  lowLand(c)
  const Y = H * 0.975
  lowSpots(c, 150 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [3, 4, 1])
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
}

/**
 * HSK 5, Rolle 23, Haorans erster Marathon: Oktober auf der breiten Straße. Ein Strom von Läufern zieht unter goldenen
 * Ginkgos an Amtsgebäuden und Wohnblöcken vorbei, an jedem Mast eine rote Fahne zum Nationalfeiertag, rechts das Ziel
 * mit Bogen und Uhr. Unten Wasserstellen mit Helfern, Zuschauer mit Fähnchen, ein Läufer jubelt
 */
function marathon(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.25 + r() * 100, 0.08)
  for (let x = 400 + r() * 300; x < W - 200; x += 800 + r() * 400) add(out, 'bird', geese(x, H * (0.1 + r() * 0.06), 4))
  const y0 = H * 0.48
  // blasse Hochhäuser hinten
  let farT = ''
  for (let x = -10 + r() * 30; x < W; x += H * (0.14 + r() * 0.14)) farT += rect(x, y0 - H * (0.22 + r() * 0.1), H * (0.06 + r() * 0.05), H * 0.4)
  add(out, 'far2', farT)
  const fx = between(c, W * (0.8 + r() * 0.06))
  const t = newTown()
  const b: Bag = {}
  let g = 0
  for (let x = -H * 0.05 + r() * 20; x < W + 20; g++) {
    if (x > fx - H * 0.3 && x < fx + H * 0.3) {
      x = fx + H * 0.3 + 1
      continue
    }
    if (g % 3 === 0) {
      const w = H * (0.42 + r() * 0.12)
      avenueHall(b, x, y0 - H * 0.02, w, H * (0.12 + r() * 0.03), H, r)
      x += w
    } else {
      const n = 2 + Math.floor(r() * 2)
      for (let k = 0; k < n; k++) {
        const w = H * (0.09 + r() * 0.05)
        house(t, x, y0 - H * 0.02, w, H * (0.13 + r() * 0.08), H, r, pick(r, ['raster', 'band', 'balkon', 'hoch'] as FacadeStyle[]), pick(r, ['flach', 'haus', 'staffel', 'schild'] as TopKind[]))
        x += w + 1
      }
    }
    x += H * (0.06 + r() * 0.06)
  }
  drawTown(c, t)
  // Ginkgos und Laternenmasten mit Fahnen entlang der Straße
  let trunks = ''
  let crowns = ''
  let poles = ''
  let flags = ''
  for (let x = 20 + r() * 20; x < W; x += H * (0.1 + r() * 0.03)) {
    if (Math.abs(x - fx) < H * 0.3) continue
    const gk = ginkgo(x, y0 + H * 0.005, H * (0.13 + r() * 0.04), r)
    trunks += gk.trunk
    crowns += gk.crown
    const px = x + H * 0.05
    poles += `M${f(px)} ${f(y0)} V${f(y0 - H * 0.15)}`
    flags += `M${f(px)} ${f(y0 - H * 0.15)} q${f(H * 0.015)} ${f(-H * 0.004)} ${f(H * 0.03)} 0 v${f(H * 0.022)} q${f(-H * 0.015)} ${f(-H * 0.004)} ${f(-H * 0.03)} 0 Z`
  }
  add(out, 'ink', trunks + poles)
  add(out, 'glow', crowns)
  add(out, 'accent', flags)
  // die Straße und der Strom der Läufer in zwei Spuren
  add(out, 'arch-far', rect(-20, y0 - H * 0.004, W + 40, H * 0.014))
  let rb = ''
  let rh = ''
  let shirts = ''
  let k = 0
  for (let x = -10 + r() * 10; x < fx; x += H * (0.012 + r() * 0.028)) {
    const lane = k % 2
    const s = H * (lane ? 0.045 : 0.05)
    const yy = y0 + H * (lane ? -0.002 : 0.009)
    const rn = runner(x, yy, s, k)
    rb += rn.body
    rh += rn.head
    if (r() < 0.25) shirts += rect(x - s * 0.02, yy - s * 0.88, s * 0.12, s * 0.3)
    k++
    if (r() < 0.06) x += H * 0.12
  }
  add(out, 'ink', rb)
  add(out, 'inkfill', rh)
  add(out, 'accent', shirts)
  // das Ziel: roter Luftbogen mit Uhr, ein paar Läufer schon dahinter
  const aw = H * 0.42
  const ah = H * 0.2
  add(out, 'accent', `M${f(fx - aw / 2)} ${f(y0)} V${f(y0 - ah * 0.6)} Q${f(fx - aw / 2)} ${f(y0 - ah)} ${f(fx)} ${f(y0 - ah)} Q${f(fx + aw / 2)} ${f(y0 - ah)} ${f(fx + aw / 2)} ${f(y0 - ah * 0.6)} V${f(y0)} H${f(fx + aw / 2 - H * 0.035)} V${f(y0 - ah * 0.6)} Q${f(fx + aw / 2 - H * 0.035)} ${f(y0 - ah + H * 0.035)} ${f(fx)} ${f(y0 - ah + H * 0.035)} Q${f(fx - aw / 2 + H * 0.035)} ${f(y0 - ah + H * 0.035)} ${f(fx - aw / 2 + H * 0.035)} ${f(y0 - ah * 0.6)} V${f(y0)} Z`)
  add(out, 'inkfill', rect(fx - H * 0.07, y0 - ah - H * 0.045, H * 0.14, H * 0.04))
  let dg = ''
  for (let q = 0; q < 4; q++) dg += rect(fx - H * 0.058 + q * H * 0.03 + (q > 1 ? H * 0.008 : 0), y0 - ah - H * 0.037, H * 0.018, H * 0.024)
  add(out, 'glow', dg)
  let fin = ''
  let finH = ''
  for (let q = 0; q < 3; q++) {
    const fg = figure(fx + H * (0.1 + q * 0.07), y0 + H * 0.005, H * 0.05, 1, q === 0 ? 'jubel' : 'geh')
    fin += fg.body
    finH += fg.head
  }
  add(out, 'ink', fin)
  add(out, 'inkfill', finH)
  flush(c, b, ['arch-far', 'wall', 'roof', 'ink', 'accent', 'glow'])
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

/** Armillarsphäre: Ringe um eine schräge Achse auf vier Drachenbeinen; Ringe als Striche, Sockel als Fläche */
function armillary(x: number, y: number, s: number): { rings: string; base: string } {
  const cy = y - s * 0.62
  const R = s * 0.34
  const rings =
    `M${f(x - R)} ${f(cy)} a${f(R)} ${f(R)} 0 1 0 ${f(2 * R)} 0 a${f(R)} ${f(R)} 0 1 0 ${f(-2 * R)} 0` +
    `M${f(x - R)} ${f(cy)} a${f(R)} ${f(R * 0.32)} 0 1 0 ${f(2 * R)} 0 a${f(R)} ${f(R * 0.32)} 0 1 0 ${f(-2 * R)} 0` +
    `M${f(x - R * 0.35)} ${f(cy - R * 0.94)} a${f(R * 0.35)} ${f(R)} 0 1 0 ${f(R * 0.7)} 0` +
    `M${f(x - R * 0.7)} ${f(cy + R * 0.75)} L${f(x + R * 0.7)} ${f(cy - R * 0.75)}` +
    `M${f(x - s * 0.3)} ${f(y)} Q${f(x - s * 0.32)} ${f(cy + R * 0.5)} ${f(x - R * 0.6)} ${f(cy + R * 0.8)} M${f(x + s * 0.3)} ${f(y)} Q${f(x + s * 0.32)} ${f(cy + R * 0.5)} ${f(x + R * 0.6)} ${f(cy + R * 0.8)}`
  const base = rect(x - s * 0.36, y - s * 0.05, s * 0.72, s * 0.05)
  return { rings, base }
}

/** Himmelsglobus auf dem Gestell */
function celestialGlobe(x: number, y: number, s: number): { globe: string; frame: string } {
  const cy = y - s * 0.6
  const globe = circle(x, cy, s * 0.26)
  const frame = `M${f(x - s * 0.34)} ${f(cy)} H${f(x + s * 0.34)} M${f(x - s * 0.26)} ${f(y)} L${f(x - s * 0.3)} ${f(cy)} M${f(x + s * 0.26)} ${f(y)} L${f(x + s * 0.3)} ${f(cy)} M${f(x)} ${f(cy - s * 0.32)} a${f(s * 0.32)} ${f(s * 0.32)} 0 0 1 ${f(s * 0.32)} ${f(s * 0.32)}`
  return { globe, frame }
}

/** Quadrant: Viertelkreis im Rahmen auf einer Säule */
function quadrant(x: number, y: number, s: number): string {
  return (
    `M${f(x)} ${f(y)} V${f(y - s * 0.3)} M${f(x - s * 0.28)} ${f(y - s * 0.3)} V${f(y - s)} A${f(s * 0.7)} ${f(s * 0.7)} 0 0 1 ${f(x + s * 0.42)} ${f(y - s * 0.3)} Z` +
    `M${f(x - s * 0.28)} ${f(y - s * 0.3)} L${f(x + s * 0.2)} ${f(y - s * 0.82)}`
  )
}

/** Azimut-Ring: großer senkrechter Ring auf einem Bogen aus zwei Drachen */
function azimuth(x: number, y: number, s: number): string {
  const R = s * 0.38
  const cy = y - s * 0.58
  return (
    `M${f(x - R)} ${f(cy)} a${f(R)} ${f(R)} 0 1 0 ${f(2 * R)} 0 a${f(R)} ${f(R)} 0 1 0 ${f(-2 * R)} 0` +
    `M${f(x)} ${f(cy - R)} V${f(cy + R)} M${f(x - s * 0.4)} ${f(y)} Q${f(x - s * 0.5)} ${f(cy - R * 1.3)} ${f(x)} ${f(cy - R * 1.2)} Q${f(x + s * 0.5)} ${f(cy - R * 1.3)} ${f(x + s * 0.4)} ${f(y)}`
  )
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
 * HSK 5, Rolle 24, Ein Experiment mit Pauls Kindern: Oktober an der Alten Sternwarte. Auf dem Turm der alten
 * Stadtmauer stehen die Bronze-Instrumente (Armillarsphäre, Himmelsglobus, Quadrant, Azimut-Ring), die Mauer läuft nach
 * beiden Seiten weiter; dahinter Hochhäuser und die Hochstraße, davor der Garten mit Kiefern und Zypressen. Unten startet
 * eine Wasserrakete, ein Kind hält den Kompass
 */
function sternwarte(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.75 + r() * 80, 0.08)
  for (let x = 300 + r() * 300; x < W - 200; x += 900 + r() * 400) add(out, 'bird', geese(x, H * (0.1 + r() * 0.06), 5))
  const y0 = H * 0.48
  const ox = between(c, W * (0.36 + r() * 0.08))
  // Hochhäuser der Stadt hinten, eine Gruppe Glastürme mit der Hochstraße davor
  const tb: Bag = {}
  for (let x = -10 + r() * 30; x < W; x += H * (0.16 + r() * 0.12)) {
    if (Math.abs(x - ox) < H * 0.5) continue
    const w = H * (0.07 + r() * 0.05)
    const h = H * (0.16 + r() * 0.12)
    const gt = glassTower(x, y0 - H * 0.03, w, h, r(), r)
    put(tb, 'far', gt.body)
    put(tb, 'farline', gt.lines)
  }
  flush(c, tb, ['far', 'farline'])
  add(out, 'arch-far', viaduct(-20, W + 20, y0 - H * 0.07, H * 0.04))
  // die alte Stadtmauer nach beiden Seiten, mit Zinnen, hier und da ein Baum davor
  const b: Bag = {}
  const mh = H * 0.07
  const wall = rect(-20, y0 - mh, W + 40, mh)
  let merl = ''
  for (let x = -20; x < W + 20; x += H * 0.03) merl += rect(x, y0 - mh - H * 0.012, H * 0.018, H * 0.012)
  put(b, 'arch-far', wall + merl)
  let courses = ''
  for (let yy = y0 - mh + H * 0.015; yy < y0; yy += H * 0.015) courses += `M-20 ${f(yy)} H${f(W + 20)}`
  put(b, 'farline', courses)
  // der Turm der Sternwarte: hoher Ziegelsockel mit Zinnen, Treppenhaus an der Seite, oben die Instrumente
  const tw = H * 0.6
  const th = H * 0.17
  const tx = ox - tw / 2
  const ttop = y0 - th
  put(b, 'arch', rect(tx, ttop, tw, th) + rect(tx + tw, y0 - th * 0.55, H * 0.1, th * 0.55))
  let tm = ''
  for (let x = tx; x < tx + tw; x += H * 0.03) tm += rect(x, ttop - H * 0.014, H * 0.018, H * 0.014)
  put(b, 'arch', tm)
  let tc = ''
  for (let yy = ttop + H * 0.016; yy < y0; yy += H * 0.016) tc += `M${f(tx)} ${f(yy)} H${f(tx + tw)}`
  put(b, 'farline', tc)
  put(b, 'roof', roof(tx + tw + H * 0.05, y0 - th * 0.55 + 1, H * 0.13, H * 0.04) + rect(tx + tw + H * 0.035, y0 - th * 0.35, H * 0.03, th * 0.35))
  // die Instrumente oben
  const s = H * 0.13
  const a1 = armillary(tx + tw * 0.14, ttop - H * 0.014, s)
  const g = celestialGlobe(tx + tw * 0.36, ttop - H * 0.014, s * 0.9)
  const q = quadrant(tx + tw * 0.56, ttop - H * 0.014, s * 0.95)
  const az = azimuth(tx + tw * 0.76, ttop - H * 0.014, s * 1.05)
  const a2 = armillary(tx + tw * 0.92, ttop - H * 0.014, s * 0.8)
  put(b, 'ink', a1.rings + a2.rings + g.frame + q + az)
  put(b, 'inkfill', a1.base + a2.base)
  put(b, 'leaf', g.globe)
  // kleine Besucher oben neben den Instrumenten
  for (const dx of [0.25, 0.66]) {
    const fg = figure(tx + tw * dx, ttop - H * 0.014, H * 0.045, dx < 0.5 ? 1 : -1, 'schau')
    put(b, 'ink', fg.body)
    put(b, 'inkfill', fg.head)
  }
  // der Garten vor der Mauer: Kiefern und Zypressen in Gruppen, ein paar Häuser der Altstadt dazwischen
  let gi = 0
  for (let x = 20 + r() * 40; x < W; gi++) {
    if (Math.abs(x - ox) < tw * 0.75) {
      x = ox + tw * 0.75 + 1
      continue
    }
    if (gi % 3 === 1) {
      // Bürotürme von Jianguomen hinter der Mauer, voll durchgezeichnet
      const t = newTown()
      const n = 2 + Math.floor(r() * 2)
      for (let k = 0; k < n; k++) {
        const w = H * (0.08 + r() * 0.05)
        house(t, x, y0 - mh, w, H * (0.12 + r() * 0.12), H, r, pick(r, ['band', 'raster', 'hoch'] as FacadeStyle[]), pick(r, ['flach', 'haus', 'staffel'] as TopKind[]), false, 0.04)
        x += w + H * 0.012
      }
      drawTown(c, t)
    } else {
      const n = 2 + Math.floor(r() * 3)
      gapTrees(b, x, y0, n, H, r, (k) => ((gi + k) % 3 === 0 ? 'zypresse' : (gi + k) % 3 === 1 ? 'kiefer' : 'sophora'))
      x += n * H * 0.08
    }
    x += H * (0.12 + r() * 0.12)
  }
  flush(c, b, ['arch-far', 'arch', 'farline', 'roof', 'leaf', 'ink', 'inkfill'])
  lowLand(c)
  const Y = H * 0.975
  lowSpots(c, 150 + r() * 60, 175, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [3, 4, 1])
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

/** Kleines Bild der Rollen 17–24 für „Alle Rollen“; false, wenn `kind` nicht hierher gehört */
export function miniHsk5_3(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  const one = () => 0.5
  switch (kind as Scene) {
    case 'nachtmarkt': {
      add(out, 'moon', circle(96, H * 0.22, 3.5))
      add(out, 'far', rect(54, H * 0.3, 8, H * 0.5) + rect(66, H * 0.4, 7, H * 0.4) + rect(100, H * 0.36, 8, H * 0.44))
      const g = marketGate(20, H * 0.84, 22, 24)
      add(out, 'accent', g.red)
      add(out, 'roof', g.roofD)
      add(out, 'glow', g.sign)
      const s = stall(40, H * 0.84, 12)
      const s2 = stall(76, H * 0.84, 12)
      add(out, 'ink', s.frame + s2.frame)
      add(out, 'accent', s.stripes + s2.stripes)
      const ls = lightString(36, H * 0.38, 92, H * 0.38, 2, 8)
      add(out, 'ink', ls.line)
      add(out, 'glow', ls.lights)
      ground(0.84)
      return true
    }
    case 'tonkrieger': {
      hills2(0.62, 'sanft', 0.3, [50, 70], [-8, 6])
      add(out, 'arch', `M4 ${f(H * 0.84)} V${f(H * 0.6)} Q34 ${f(H * 0.1)} 64 ${f(H * 0.6)} V${f(H * 0.84)} Z`)
      add(out, 'wall', `M8 ${f(H * 0.84)} V${f(H * 0.62)} Q34 ${f(H * 0.18)} 60 ${f(H * 0.62)} V${f(H * 0.84)} Z`)
      let wb = ''
      for (let x = 13; x < 58; x += 6) wb += warrior(x, H * 0.84, 12).body
      add(out, 'arch', wb)
      const p = pomegranate(90, H * 0.84, 18, one)
      add(out, 'ink', p.stems)
      add(out, 'accent', p.flowers)
      ground(0.84)
      return true
    }
    case 'dunhuang': {
      let st = ''
      for (let q = 0; q < 14; q++) st += circle(6 + q * 7.5, H * (0.12 + 0.1 * Math.sin(q * 0.8)), 0.7)
      add(out, 'star', st)
      const d = dune(28, H * 0.8, 50, 18, 1)
      add(out, 'far', d.body)
      const cm = camel(18, H * 0.8 - 5, 7, 1)
      add(out, 'inkfill', cm.body)
      add(out, 'arch', rect(60, H * 0.84 - 18, 50, 18))
      let holes = ''
      for (let q = 0; q < 8; q++) holes += rect(63 + q * 5.6 + (q > 3 ? 8 : 0), H * 0.84 - 13 + (q % 2) * 6, 2, 2.6)
      add(out, 'inkfill', holes)
      let red = ''
      for (let q = 0; q < 6; q++) red += rect(80 - 6 + q * 0.6, H * 0.84 - (q + 1) * 4, 12 - q * 1.2, 4)
      add(out, 'accent', red)
      add(out, 'roof', `M78 ${f(H * 0.84 - 24)} L86 ${f(H * 0.84 - 31)} L94 ${f(H * 0.84 - 24)} Z`)
      ground(0.84)
      return true
    }
    case 'dampfkoerbe': {
      add(out, 'far', cumulus(56, H * 0.6, 54, 22, one))
      const rk = steamerRack(6, H * 0.84, 26, 22, one)
      add(out, 'ink', rk.frame)
      add(out, 'wall', rk.baskets)
      add(out, 'arch', rect(40, H * 0.84 - 18, 30, 18))
      add(out, 'accent', rect(43, H * 0.84 - 16, 24, 4))
      add(out, 'glow', rect(43, H * 0.84 - 9, 14, 9))
      const w = summerWillow(92, H * 0.84, 26, one)
      add(out, 'ink', w.trunk)
      add(out, 'roof', w.crown)
      ground(0.84)
      return true
    }
    case 'liulichang': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      const b: Bag = {}
      oldShop(b, 4, H * 0.84, 22, 22, 0)
      oldShop(b, 28, H * 0.84, 22, 18, 1)
      add(out, 'arch', b['arch-far'] ?? '')
      add(out, 'roof', (b.roof ?? '') + (b.leaf ?? ''))
      add(out, 'inkfill', b.inkfill ?? '')
      add(out, 'arch', rect(60, H * 0.84 - 14, 44, 2.5) + `M54 ${f(H * 0.84)} L60 ${f(H * 0.84 - 14)} h2 L57 ${f(H * 0.84)} Z M110 ${f(H * 0.84)} L104 ${f(H * 0.84 - 14)} h-2 L107 ${f(H * 0.84)} Z`)
      ground(0.84)
      return true
    }
    case 'tauben': {
      const b: Bag = {}
      tileRoofHouse(b, 4, H * 0.84, 24, 10, one)
      tileRoofHouse(b, 40, H * 0.84, 22, 9, one)
      gateway(b, 34, H * 0.84, 10)
      add(out, 'arch', b['arch-far'] ?? '')
      add(out, 'roof', b.roof ?? '')
      add(out, 'accent', b.accent ?? '')
      let dv = ''
      for (let q = 0; q < 9; q++) {
        const a = (q / 9) * Math.PI * 1.4
        dv += dove(40 + Math.cos(a) * 26, H * 0.24 + Math.sin(a) * 5, 2.4, a)
      }
      add(out, 'ink', dv)
      add(out, 'wall', rect(72, H * 0.84 - 10, 26, 10))
      ground(0.84)
      return true
    }
    case 'marathon': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 6])
      let gk = ''
      let tr = ''
      for (const x of [8, 22, 36]) {
        gk += circle(x, H * 0.5, 6)
        tr += `M${x} ${f(H * 0.84)} V${f(H * 0.5)}`
      }
      add(out, 'ink', tr)
      add(out, 'glow', gk)
      let rn = ''
      for (let x = 4; x < 62; x += 5) rn += runner(x, H * 0.84, 9, Math.round(x)).body
      add(out, 'ink', rn)
      add(out, 'accent', `M70 ${f(H * 0.84)} V${f(H * 0.5)} Q70 ${f(H * 0.3)} 86 ${f(H * 0.3)} Q102 ${f(H * 0.3)} 102 ${f(H * 0.5)} V${f(H * 0.84)} H98 V${f(H * 0.5)} Q98 ${f(H * 0.38)} 86 ${f(H * 0.38)} Q74 ${f(H * 0.38)} 74 ${f(H * 0.5)} V${f(H * 0.84)} Z`)
      ground(0.84)
      return true
    }
    case 'sternwarte': {
      add(out, 'arch', rect(10, H * 0.84 - 16, 44, 16) + rect(-2, H * 0.84 - 8, 116, 8))
      const a = armillary(22, H * 0.84 - 16, 16)
      const g = celestialGlobe(40, H * 0.84 - 16, 13)
      add(out, 'ink', a.rings + g.frame)
      add(out, 'roof', g.globe)
      add(out, 'far', rect(70, H * 0.2, 9, H * 0.6) + rect(84, H * 0.3, 10, H * 0.5) + rect(98, H * 0.14, 8, H * 0.66))
      const rk = bottleRocket(66, H * 0.4, 9, -1.2)
      add(out, 'wall', rk.body)
      add(out, 'accent', rk.tip)
      ground(0.84)
      return true
    }
  }
  return false
}
