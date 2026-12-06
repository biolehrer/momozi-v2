// Landschaften der Handrolle (views/Path.svelte): Jede Einheit hat ihr eigenes Bild im Stil chinesischer Rollenmalerei,
// das man beim Wischen von links nach rechts durchwandert. Aufbau wie in der Tuschmalerei: oben Gipfel, Bauten und
// Himmel (dort ist Platz), in der Mitte Nebel und blasse Hügel (dort liegen Stationen und Beschriftungen), unten ein
// schmaler Streifen mit Wasser, Ufer und Kleinigkeiten. Alles sind schlichte Flächen und Striche in wenigen Tönen; die
// Farben setzt das CSS über die Klasse jeder Form (hell und dunkel). Rein rechnend und mit Startwert je Einheit, damit
// jede Rolle immer gleich aussieht und sich testen lässt.

import { rollRng, type Pt, type RollLayout } from './roll'

/**
 * Klasse einer Form, von hinten nach vorn: ferne Gipfel (`far2` noch blasser, `far`), Linien darin (`farline`), Bauten
 * in der Ferne (`arch-far`), Nebel (`mist`), Hügel (`mid`), Wasser (`water`, `ripple`), nähere Bauten (`arch`, Wände
 * `wall`, Dächer `roof`), Boden (`ground`), Tusche (`ink` Striche, `inkfill` Flächen), dazu Himmel (`sun`, `moon`,
 * `cloud`, `bird`, `rain`) und wenig Farbe (`accent`, `blossom`)
 */
export type InkClass =
  | 'far2'
  | 'far'
  | 'farline'
  | 'arch-far'
  | 'mist'
  | 'mid'
  | 'midline'
  | 'water'
  | 'ripple'
  | 'arch'
  | 'wall'
  | 'roof'
  | 'ground'
  | 'ink'
  | 'inkfill'
  | 'sun'
  | 'moon'
  | 'cloud'
  | 'bird'
  | 'rain'
  | 'accent'
  | 'blossom'
  | 'dusk'
  | 'star'
  | 'leaf'

export interface InkShape {
  c: InkClass
  d: string
}

/** Thema einer Rolle; HSK 1 hat acht Einheiten, danach wiederholen sich die Themen mit anderem Startwert */
export const SCENES = [
  'ankunft',
  'zuhause',
  'peking',
  'reisfelder',
  'tageslauf',
  'wasserstadt',
  'park',
  'mauer',
] as const
export type SceneKind = (typeof SCENES)[number]

export function sceneOf(unit: number): SceneKind {
  return SCENES[(((unit - 1) % SCENES.length) + SCENES.length) % SCENES.length]
}

const f = (v: number) => String(Math.round(v * 10) / 10)

/* ---------------------------------------------------------------- Grundformen ---------------------------------------------------------------- */

interface Peak {
  x: number
  /** Gipfelhöhe (y von oben) */
  y: number
  /** halbe Breite am Fuß */
  w: number
}

export type PeakStyle = 'sanft' | 'steil' | 'karst'

/** Höhe eines Bergs als Anteil seiner Höhe, `t` = Abstand von der Spitze durch halbe Breite */
function profile(style: PeakStyle, t: number): number {
  if (t >= 1) return 0
  if (style === 'sanft') return 0.5 * (1 + Math.cos(Math.PI * t))
  if (style === 'steil') {
    const s = Math.min(1, Math.sqrt(t * t + 0.003))
    return (1 - s) ** 2.1 * (1 + 0.9 * s)
  }
  return (1 - t ** 2.4) ** 0.75
}

/** Höhe der Bergkette an der Stelle x (für Mauer und Bäume auf dem Kamm) */
function crestAt(peaks: Peak[], base: number, x: number, style: PeakStyle): number {
  let rise = 0
  for (const p of peaks) rise = Math.max(rise, (base - p.y) * profile(style, Math.abs(x - p.x) / p.w))
  return base - rise
}

/**
 * Bergkette als Fläche bis zum unteren Rand: die Umrisslinie aller Gipfel, alle 5 px abgetastet. `style`: sanft (runde
 * Hügel), steil (Tuschgipfel mit schmaler Spitze) oder Karst (hohe runde Kegel wie am Li-Fluss)
 */
function skyline(peaks: Peak[], base: number, H: number, style: PeakStyle, step = 5): string {
  if (!peaks.length) return ''
  const from = Math.min(...peaks.map((p) => p.x - p.w))
  const to = Math.max(...peaks.map((p) => p.x + p.w))
  // auf der großen Rolle reichen ganze Pixel, im kleinen Bild der Übersicht braucht es Zehntel
  const g = step >= 5 ? (v: number) => String(Math.round(v)) : f
  let d = `M${f(from)} ${f(H)}`
  for (let x = from; x <= to + step; x += step) d += ` L${g(x)} ${g(crestAt(peaks, base, x, style))}`
  return `${d} L${f(to + step)} ${f(H)} Z`
}

/** Faltenlinien (皴) an den Hauptgipfeln: zwei kurze Striche vom Gipfel abwärts, der Form folgend */
function folds(main: Peak[], base: number, style: PeakStyle): string {
  let d = ''
  for (const p of main) {
    const rise = base - p.y
    for (const s of [-1, 1]) {
      const x0 = p.x + s * p.w * 0.04
      const x1 = p.x + s * p.w * (style === 'karst' ? 0.3 : 0.38)
      const y1 = p.y + rise * (s < 0 ? 0.62 : 0.45)
      d += `M${f(x0)} ${f(p.y + rise * 0.06)} Q${f(p.x + s * p.w * 0.1)} ${f(p.y + rise * 0.4)} ${f(x1)} ${f(y1)}`
    }
  }
  return d
}

/**
 * Bergmassive mit Lücken dazwischen (die Leere gehört zur Tuschmalerei): je Massiv ein Hauptgipfel und ein bis drei
 * niedrigere Schultern. Größen relativ zur Papierhöhe, damit es auf Handy und Tablet gleich wirkt.
 */
function massifs(
  r: () => number,
  W: number,
  o: {
    base: number
    top: number
    vary: number
    wide: [number, number]
    gap: [number, number]
    shoulders: number
  },
): { peaks: Peak[]; main: Peak[] } {
  const peaks: Peak[] = []
  const main: Peak[] = []
  let x = -o.wide[0] * 0.4 + r() * o.wide[0] * 0.3
  while (x < W + o.wide[1] * 0.3) {
    const mw = o.wide[0] + r() * (o.wide[1] - o.wide[0])
    const cx = x + mw / 2
    const top = o.top + r() * o.vary
    const rise = o.base - top
    const m = { x: cx, y: top, w: mw * 0.5 }
    peaks.push(m)
    main.push(m)
    const k = 1 + Math.floor(r() * o.shoulders)
    for (let i = 0; i < k; i++) {
      const side = (i + Math.floor(r() * 2)) % 2 ? 1 : -1
      peaks.push({
        x: cx + side * mw * (0.2 + r() * 0.22),
        y: o.base - rise * (0.4 + r() * 0.35),
        w: mw * (0.24 + r() * 0.16),
      })
    }
    x += mw + o.gap[0] + r() * (o.gap[1] - o.gap[0])
  }
  return { peaks, main }
}

/** Hügelkette als weiche Fläche bis zum unteren Rand (wie ridge in roll.ts) */
function hills(r: () => number, W: number, base: number, amp: number, step: number, H: number): string {
  const p: [number, number][] = []
  for (let x = -step; x <= W + step * 2; x += step) p.push([x, base + (r() - 0.5) * 2 * amp])
  let d = `M${f(p[0][0])} ${f(H)} L${f(p[0][0])} ${f(p[0][1])}`
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1]
    const [x1, y1] = p[i]
    d += ` Q${f(x0)} ${f(y0)} ${f((x0 + x1) / 2)} ${f((y0 + y1) / 2)}`
  }
  return `${d} L${f(p[p.length - 1][0])} ${f(H)} Z`
}

/** Dach mit geschwungenen Traufen: Traufe bei y, Breite w, Höhe h */
function roof(cx: number, y: number, w: number, h: number): string {
  const a = w / 2
  const t = h * 0.4
  return (
    `M${f(cx - a)} ${f(y - t)} Q${f(cx - a * 0.82)} ${f(y)} ${f(cx - a * 0.62)} ${f(y)} H${f(cx + a * 0.62)}` +
    ` Q${f(cx + a * 0.82)} ${f(y)} ${f(cx + a)} ${f(y - t)} Q${f(cx + a * 0.66)} ${f(y - h * 0.5)} ${f(cx + a * 0.5)} ${f(y - h)}` +
    ` H${f(cx - a * 0.5)} Q${f(cx - a * 0.66)} ${f(y - h * 0.5)} ${f(cx - a)} ${f(y - t)} Z`
  )
}

const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)} h${f(w)} v${f(h)} h${f(-w)} Z`

/** Pagode mit `n` Stockwerken auf dem Boden y, unterste Breite w */
function pagoda(cx: number, y: number, w: number, n: number): string {
  let d = ''
  let top = y
  for (let i = 0; i < n; i++) {
    const k = 1 - i * (0.5 / n)
    const fh = w * 0.42 * k
    d += rect(cx - w * 0.28 * k, top - fh, w * 0.56 * k, fh)
    top -= fh
    d += roof(cx, top + 2, w * k, w * 0.22 * k)
    top -= w * 0.14 * k
  }
  d += rect(cx - 1.2, top - w * 0.4, 2.4, w * 0.4)
  return d
}

/** Pavillon (亭): Säulen, doppeltes Dach mit Spitze */
function pavilion(cx: number, y: number, w: number): string {
  const h = w * 0.5
  let d =
    rect(cx - w * 0.36, y - h, w * 0.06, h) +
    rect(cx + w * 0.3, y - h, w * 0.06, h) +
    rect(cx - w * 0.03, y - h, w * 0.06, h)
  d += rect(cx - w * 0.42, y - 2, w * 0.84, 2.5)
  d += roof(cx, y - h + 1, w * 1.05, w * 0.22)
  d += roof(cx, y - h - w * 0.2, w * 0.62, w * 0.2)
  d += `M${f(cx - 1.5)} ${f(y - h - w * 0.4)} L${f(cx)} ${f(y - h - w * 0.52)} L${f(cx + 1.5)} ${f(y - h - w * 0.4)} Z`
  return d
}

/** Ehrentor (牌坊): vier Pfosten, Balken, drei Dächer */
function paifang(cx: number, y: number, w: number): string {
  const h = w * 0.62
  let d = ''
  for (const k of [-0.46, -0.18, 0.18, 0.46]) d += rect(cx + k * w - 1.6, y - h, 3.2, h)
  d += rect(cx - w * 0.5, y - h * 0.8, w, 2.6)
  d += rect(cx - w * 0.5, y - h * 0.98, w, 4)
  d += roof(cx, y - h - 2, w * 0.42, w * 0.14)
  d += roof(cx - w * 0.33, y - h + 3, w * 0.3, w * 0.11)
  d += roof(cx + w * 0.33, y - h + 3, w * 0.3, w * 0.11)
  return d
}

/** Stadttor (城楼): Mauerblock mit Torbogen, darauf ein zweistöckiger Turm */
function cityGate(cx: number, y: number, w: number): { wall: string; tower: string } {
  const wh = w * 0.3
  const a = w * 0.09
  const wall =
    `M${f(cx - w * 0.6)} ${f(y)} L${f(cx - w * 0.55)} ${f(y - wh)} H${f(cx + w * 0.55)} L${f(cx + w * 0.6)} ${f(y)}` +
    ` H${f(cx + a)} V${f(y - wh * 0.45)} A${f(a)} ${f(a)} 0 0 0 ${f(cx - a)} ${f(y - wh * 0.45)} V${f(y)} Z`
  const t = y - wh
  const tower =
    rect(cx - w * 0.36, t - w * 0.16, w * 0.72, w * 0.16) +
    roof(cx, t - w * 0.15, w * 0.95, w * 0.12) +
    rect(cx - w * 0.28, t - w * 0.38, w * 0.56, w * 0.13) +
    roof(cx, t - w * 0.36, w * 0.78, w * 0.14)
  return { wall, tower }
}

/** Weiße Pagode (Dagoba im Beihai-Park): Sockel, Bauch, Spitze, Schirm */
function dagoba(cx: number, y: number, w: number): string {
  const b = w * 0.42
  return (
    rect(cx - w * 0.5, y - w * 0.18, w, w * 0.18) +
    rect(cx - w * 0.38, y - w * 0.3, w * 0.76, w * 0.12) +
    `M${f(cx - b)} ${f(y - w * 0.3)} C${f(cx - b)} ${f(y - w * 0.95)} ${f(cx + b)} ${f(y - w * 0.95)} ${f(cx + b)} ${f(y - w * 0.3)} Z` +
    `M${f(cx - w * 0.12)} ${f(y - w * 0.74)} L${f(cx - w * 0.04)} ${f(y - w * 1.3)} H${f(cx + w * 0.04)} L${f(cx + w * 0.12)} ${f(y - w * 0.74)} Z` +
    roof(cx, y - w * 1.28, w * 0.36, w * 0.1) +
    rect(cx - 1, y - w * 1.46, 2, w * 0.1)
  )
}

/** Glocken- oder Trommelturm: hoher Sockel mit Bogen, Halle mit Doppeldach */
function tower(cx: number, y: number, w: number): { base: string; hall: string } {
  const bh = w * 0.55
  const a = w * 0.1
  const base =
    `M${f(cx - w * 0.5)} ${f(y)} L${f(cx - w * 0.45)} ${f(y - bh)} H${f(cx + w * 0.45)} L${f(cx + w * 0.5)} ${f(y)}` +
    ` H${f(cx + a)} V${f(y - bh * 0.35)} A${f(a)} ${f(a)} 0 0 0 ${f(cx - a)} ${f(y - bh * 0.35)} V${f(y)} Z`
  const t = y - bh
  const hall =
    rect(cx - w * 0.34, t - w * 0.2, w * 0.68, w * 0.2) +
    roof(cx, t - w * 0.19, w * 0.9, w * 0.13) +
    rect(cx - w * 0.26, t - w * 0.4, w * 0.52, w * 0.12) +
    roof(cx, t - w * 0.38, w * 0.72, w * 0.17)
  return { base, hall }
}

/**
 * Hofhaus (四合院) von vorn: lange graue Mauer mit Abdeckung, in der Mitte das Tor mit eigenem Dach und dunkler Tür,
 * dahinter die flachen Dächer der Hallen. Boden bei y, Breite w, Mauerhöhe h
 */
function courtyard(x: number, y: number, w: number, h: number): { wall: string; roofs: string; door: string } {
  const gx = x + w * 0.5
  const wall = rect(x, y - h, w, h) + rect(gx - w * 0.07, y - h * 1.3, w * 0.14, h * 1.3)
  let roofs = rect(x - 2, y - h - 2.5, w + 4, 3)
  roofs += roof(x + w * 0.22, y - h - 1, w * 0.4, h * 0.55) + roof(x + w * 0.8, y - h - 1, w * 0.36, h * 0.5)
  roofs += roof(gx, y - h * 1.3, w * 0.2, h * 0.5)
  const door = rect(gx - w * 0.025, y - h * 0.95, w * 0.05, h * 0.95)
  return { wall, roofs, door }
}

/** Haus mit Pferdekopfgiebeln (马头墙), wie in den Wasserstädten: weiße Wand, schwarz gedeckte Stufengiebel */
function gableHouse(x: number, y: number, w: number, h: number): { wall: string; caps: string } {
  const s = h * 0.18
  const wall =
    `M${f(x)} ${f(y)} V${f(y - h)} H${f(x + w * 0.2)} V${f(y - h - s)} H${f(x + w * 0.38)} V${f(y - h - s * 2)}` +
    ` H${f(x + w * 0.62)} V${f(y - h - s)} H${f(x + w * 0.8)} V${f(y - h)} H${f(x + w)} V${f(y)} Z`
  const cap = (a: number, b: number, yy: number) =>
    `M${f(a - 3)} ${f(yy)} L${f(a)} ${f(yy - 3)} H${f(b)} L${f(b + 3)} ${f(yy)} Z`
  let caps =
    cap(x, x + w * 0.2, y - h) +
    cap(x + w * 0.2, x + w * 0.38, y - h - s) +
    cap(x + w * 0.38, x + w * 0.62, y - h - s * 2)
  caps += cap(x + w * 0.62, x + w * 0.8, y - h - s) + cap(x + w * 0.8, x + w, y - h)
  caps += rect(x + w * 0.42, y - h * 0.5, w * 0.12, h * 0.5) + rect(x + w * 0.14, y - h * 0.72, w * 0.1, h * 0.14)
  caps += rect(x + w * 0.72, y - h * 0.72, w * 0.1, h * 0.14)
  return { wall, caps }
}

/** Steinerne Bogenbrücke über Wasser auf Höhe y, Spannweite w: Buckel mit rundem Bogen, Geländer */
function archBridge(cx: number, y: number, w: number): string {
  const a = w * 0.17
  const top = y - w * 0.27
  return (
    `M${f(cx - w / 2)} ${f(y)} C${f(cx - w * 0.3)} ${f(y - 2)} ${f(cx - w * 0.22)} ${f(top)} ${f(cx)} ${f(top)}` +
    ` C${f(cx + w * 0.22)} ${f(top)} ${f(cx + w * 0.3)} ${f(y - 2)} ${f(cx + w / 2)} ${f(y)} H${f(cx + a)}` +
    ` A${f(a)} ${f(a * 1.05)} 0 0 0 ${f(cx - a)} ${f(y)} Z`
  )
}

/** Geländer auf der Brücke */
function archRail(cx: number, y: number, w: number): string {
  const top = y - w * 0.27
  let d = `M${f(cx - w * 0.4)} ${f(y - w * 0.04)} C${f(cx - w * 0.22)} ${f(top - 7)} ${f(cx + w * 0.22)} ${f(top - 7)} ${f(cx + w * 0.4)} ${f(y - w * 0.04)}`
  for (const k of [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3]) {
    const x = cx + k * w
    const t = Math.abs(k) / 0.5
    const yy = top + (y - top) * t * t * 0.9
    d += ` M${f(x)} ${f(yy)} v-6`
  }
  return d
}

/** Spiegelbild des Bogens im Wasser (als Linie) */
function archMirror(cx: number, y: number, w: number): string {
  const a = w * 0.17
  return `M${f(cx - a)} ${f(y + 1)} A${f(a)} ${f(a * 0.8)} 0 0 0 ${f(cx + a)} ${f(y + 1)}`
}

/** Boot mit Verdeck (乌篷船) und Ruderer; y ist die Wasserlinie */
function boat(cx: number, y: number, w: number, dir = 1): { hull: string; man: string } {
  const a = w / 2
  const hull =
    `M${f(cx - a)} ${f(y - w * 0.12)} Q${f(cx)} ${f(y + w * 0.16)} ${f(cx + a)} ${f(y - w * 0.12)} Q${f(cx)} ${f(y - w * 0.01)} ${f(cx - a)} ${f(y - w * 0.12)} Z` +
    `M${f(cx - w * 0.2)} ${f(y - w * 0.04)} Q${f(cx - w * 0.05)} ${f(y - w * 0.32)} ${f(cx + w * 0.12)} ${f(y - w * 0.04)} Z`
  const mx = cx + dir * w * 0.3
  const man =
    `M${f(mx)} ${f(y - w * 0.06)} v${f(-w * 0.2)} M${f(mx - dir * w * 0.25)} ${f(y + w * 0.08)} L${f(mx + dir * w * 0.06)} ${f(y - w * 0.32)}` +
    `M${f(mx - w * 0.07)} ${f(y - w * 0.3)} l${f(w * 0.07)} ${f(-w * 0.05)} l${f(w * 0.07)} ${f(w * 0.05)} Z`
  return { hull, man }
}

/** Kiefer: krummer Stamm, flache Nadelpolster */
function pine(x: number, y: number, h: number, r: () => number, lean = 1): { trunk: string; pads: string } {
  const top = { x: x + lean * h * 0.18, y: y - h }
  const trunk = `M${f(x)} ${f(y)} C${f(x + lean * h * 0.15)} ${f(y - h * 0.35)} ${f(x - lean * h * 0.08)} ${f(y - h * 0.6)} ${f(top.x)} ${f(top.y)}`
  let pads = ''
  const n = 3 + Math.floor(r() * 2)
  for (let i = 0; i < n; i++) {
    const t = 0.45 + (i / n) * 0.55
    const px = x + lean * h * (0.05 + (i % 2 ? 0.3 : -0.12)) * (1 - t * 0.3)
    const py = y - h * t
    const pw = h * (0.32 - i * 0.04) * (0.85 + r() * 0.3)
    const ph = pw * 0.28
    pads += `M${f(px - pw)} ${f(py)} Q${f(px - pw * 0.6)} ${f(py - ph * 1.6)} ${f(px)} ${f(py - ph)} Q${f(px + pw * 0.6)} ${f(py - ph * 1.7)} ${f(px + pw)} ${f(py)} Q${f(px)} ${f(py + ph * 0.5)} ${f(px - pw)} ${f(py)} Z`
    if (i % 2) pads += `M${f(px)} ${f(py)} L${f(x + (px - x) * 0.3)} ${f(py + ph * 2)}`
  }
  return { trunk, pads }
}

/** Weide: Stamm und hängende Zweige */
function willow(x: number, y: number, h: number, r: () => number): { trunk: string; twigs: string } {
  const trunk = `M${f(x)} ${f(y)} C${f(x + 3)} ${f(y - h * 0.4)} ${f(x - 4)} ${f(y - h * 0.7)} ${f(x + 2)} ${f(y - h)}`
  let twigs = ''
  for (let i = 0; i < 9; i++) {
    const sx = x + 2 + (i - 4) * h * 0.06
    const sy = y - h + Math.abs(i - 4) * h * 0.04
    const dx = (i - 4) * h * 0.06 + (r() - 0.5) * 4
    const len = h * (0.5 + r() * 0.3)
    twigs += `M${f(sx)} ${f(sy)} q${f(dx)} ${f(-h * 0.08)} ${f(dx * 1.6)} ${f(len * 0.4)} t${f(dx * 0.2)} ${f(len * 0.6)}`
  }
  return { trunk, twigs }
}

/** Bambus: dünne Halme mit Knoten und schmalen Blättern */
function bamboo(x: number, y: number, h: number, r: () => number): { stems: string; leaves: string } {
  let stems = ''
  let leaves = ''
  for (let k = 0; k < 3; k++) {
    const sx = x + k * 7 + r() * 3
    const sh = h * (0.7 + r() * 0.3)
    stems += `M${f(sx)} ${f(y)} q${f(2)} ${f(-sh / 2)} ${f(k - 1)} ${f(-sh)}`
    for (let j = 1; j < 4; j++) {
      const ly = y - sh * (0.35 + j * 0.18)
      const dir = (j + k) % 2 ? 1 : -1
      const lx = sx + (k - 1) * 0.3
      leaves += `M${f(lx)} ${f(ly)} q${f(dir * 6)} ${f(-4)} ${f(dir * 13)} ${f(1)} q${f(-dir * 6)} ${f(1)} ${f(-dir * 13)} ${f(-1)} Z`
    }
  }
  return { stems, leaves }
}

/** Pflaumenzweig von oben links ins Bild, mit Blüten */
function plumBranch(x: number, y: number, len: number): { branch: string; blossoms: string } {
  const branch =
    `M${f(x)} ${f(y)} L${f(x + len * 0.3)} ${f(y + len * 0.12)} L${f(x + len * 0.55)} ${f(y + len * 0.1)} L${f(x + len * 0.8)} ${f(y + len * 0.22)}` +
    ` M${f(x + len * 0.3)} ${f(y + len * 0.12)} L${f(x + len * 0.38)} ${f(y + len * 0.3)} L${f(x + len * 0.5)} ${f(y + len * 0.36)}` +
    ` M${f(x + len * 0.55)} ${f(y + len * 0.1)} L${f(x + len * 0.66)} ${f(y + len * 0.02)}`
  const at: [number, number][] = [
    [0.22, 0.09],
    [0.34, 0.2],
    [0.47, 0.35],
    [0.6, 0.12],
    [0.67, 0.02],
    [0.76, 0.2],
    [0.83, 0.24],
    [0.42, 0.1],
  ]
  let blossoms = ''
  for (const [a, b] of at) {
    const bx = x + len * a
    const by = y + len * b
    const s = 3.2
    blossoms += `M${f(bx - s)} ${f(by)} a${f(s)} ${f(s)} 0 1 0 ${f(2 * s)} 0 a${f(s)} ${f(s)} 0 1 0 ${f(-2 * s)} 0 Z`
  }
  return { branch, blossoms }
}

/** Wasserfläche von y bis zum unteren Rand mit kurzen Wellenstrichen */
function water(r: () => number, W: number, y: number, H: number): { area: string; ripples: string } {
  const area = `M-20 ${f(y)} H${f(W + 20)} V${f(H + 2)} H-20 Z`
  let ripples = ''
  const rows = Math.max(2, Math.floor((H - y) / 9))
  for (let k = 0; k < rows; k++) {
    const yy = y + 6 + k * ((H - y - 8) / rows)
    for (let x = r() * 60; x < W; x += 50 + r() * 90) ripples += `M${f(x)} ${f(yy)} h${f(10 + r() * 22)}`
  }
  return { area, ripples }
}

/** Schwarm Wildgänse in Keilform */
function geese(x: number, y: number, n: number): string {
  let d = ''
  for (let i = 0; i < n; i++) {
    const gx = x + i * 11
    const gy = y + Math.abs(i - Math.floor(n / 2)) * 5
    d += `M${f(gx)} ${f(gy)} q3 -3 6 0 q3 -3 6 0`
  }
  return d
}

/** Drachen am Himmel: Raute mit Schwanz */
function kite(x: number, y: number, s: number): { body: string; tail: string } {
  const body = `M${f(x)} ${f(y - s)} L${f(x + s * 0.7)} ${f(y)} L${f(x)} ${f(y + s * 1.2)} L${f(x - s * 0.7)} ${f(y)} Z`
  const tail = `M${f(x)} ${f(y + s * 1.2)} q${f(-6)} ${f(8)} 0 ${f(14)} t0 ${f(14)} t0 ${f(12)}`
  return { body, tail }
}

/** Laterne an kurzer Schnur */
function lantern(x: number, y: number, s: number): { body: string; cord: string } {
  const body = `M${f(x - s * 0.6)} ${f(y)} a${f(s * 0.6)} ${f(s * 0.75)} 0 1 0 ${f(s * 1.2)} 0 a${f(s * 0.6)} ${f(s * 0.75)} 0 1 0 ${f(-s * 1.2)} 0 Z`
  const cord = `M${f(x)} ${f(y - s * 1.6)} V${f(y - s * 0.75)} M${f(x)} ${f(y + s * 0.75)} v${f(s * 0.6)}`
  return { body, cord }
}

/** Lotus von der Seite: Blatt wie ein flacher Schirm auf dem Stiel, dazu manchmal eine Knospe */
function lotus(x: number, y: number, s: number, h: number): { stem: string; leaf: string; bud: string } {
  const top = y - h
  const stem = `M${f(x)} ${f(y)} q${f(-2)} ${f(-h * 0.5)} 0 ${f(-h)} M${f(x + s * 0.7)} ${f(y)} q2 ${f(-h * 0.6)} ${f(1)} ${f(-h * 1.25)}`
  const leaf = `M${f(x - s)} ${f(top - s * 0.15)} Q${f(x)} ${f(top + s * 0.35)} ${f(x + s)} ${f(top - s * 0.2)} Q${f(x)} ${f(top - s * 0.05)} ${f(x - s)} ${f(top - s * 0.15)} Z`
  const by = y - h * 1.25
  const bud = `M${f(x + s * 0.7 + 1)} ${f(by)} q${f(-s * 0.35)} ${f(-s * 0.3)} 0 ${f(-s * 0.75)} q${f(s * 0.35)} ${f(s * 0.45)} 0 ${f(s * 0.75)} Z`
  return { stem, leaf, bud }
}

/** Mondsichel */
function crescent(x: number, y: number, r: number): string {
  return `M${f(x)} ${f(y - r)} A${f(r)} ${f(r)} 0 1 0 ${f(x)} ${f(y + r)} A${f(r * 0.75)} ${f(r)} 0 1 1 ${f(x)} ${f(y - r)} Z`
}

const circle = (x: number, y: number, r: number) =>
  `M${f(x - r)} ${f(y)} a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0 a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0 Z`

/** Wolke als zwei, drei weiche Tuschstriche */
function cloudStroke(x: number, y: number, w: number): string {
  return `M${f(x)} ${f(y)} q${f(w / 2)} -9 ${f(w)} 0 q${f(w * 0.3)} -6 ${f(w * 0.6)} 0 M${f(x + w * 0.3)} ${f(y + 7)} q${f(w * 0.35)} -5 ${f(w * 0.7)} 0`
}

/** Gras- und Schilfbüschel am Ufer */
function reeds(x: number, y: number, h: number): string {
  return `M${f(x)} ${f(y)} q-2 ${f(-h * 0.6)} -5 ${f(-h)} M${f(x + 2)} ${f(y)} q0 ${f(-h * 0.7)} 2 ${f(-h * 1.1)} M${f(x + 4)} ${f(y)} q3 ${f(-h * 0.5)} 7 ${f(-h * 0.8)}`
}

/** kleiner Uferstein */
function rock(x: number, y: number, w: number): string {
  return `M${f(x - w / 2)} ${f(y)} Q${f(x - w * 0.45)} ${f(y - w * 0.55)} ${f(x - w * 0.05)} ${f(y - w * 0.5)} Q${f(x + w * 0.45)} ${f(y - w * 0.45)} ${f(x + w / 2)} ${f(y)} Z`
}

/** Reisterrassen: Höhenlinien auf einem Hügel um (cx, y), Breite w */
function terraces(cx: number, y: number, w: number, n: number): string {
  let d = ''
  for (let i = 0; i < n; i++) {
    const t = i / n
    const ww = w * (1 - t * 0.75)
    const yy = y - i * 5
    d += `M${f(cx - ww / 2)} ${f(yy)} Q${f(cx)} ${f(yy - 5 - t * 3)} ${f(cx + ww / 2)} ${f(yy)}`
  }
  return d
}

/** Große Mauer auf einem Kamm: Mauerband mit Zinnen und Wachtürmen */
function greatWall(
  peaks: Peak[],
  base: number,
  style: PeakStyle,
  from: number,
  to: number,
  drop: number,
  towersEvery: number,
  size = 1,
): { wall: string; towers: string } {
  const pts: Pt[] = []
  for (let x = from; x <= to; x += 6) pts.push({ x, y: crestAt(peaks, base, x, style) + drop })
  let wall = `M${f(pts[0].x)} ${f(pts[0].y)}`
  for (const p of pts.slice(1)) wall += ` L${f(p.x)} ${f(p.y)}`
  for (const p of [...pts].reverse()) wall += ` L${f(p.x)} ${f(p.y + 4 * size)}`
  wall += ' Z'
  for (let i = 0; i < pts.length; i += 2)
    wall += rect(pts[i].x - 1.2 * size, pts[i].y - 2.4 * size, 2.4 * size, 2.6 * size)
  let towers = ''
  for (let x = from + towersEvery * 0.4; x < to - 8; x += towersEvery) {
    const y = crestAt(peaks, base, x, style) + drop
    towers += rect(x - 5 * size, y - 9 * size, 10 * size, 11 * size) + roof(x, y - 8.5 * size, 14 * size, 4 * size)
  }
  return { wall, towers }
}

/* ---------------------------------------------------------------- Rollen ---------------------------------------------------------------- */

interface Ctx {
  W: number
  H: number
  r: () => number
  pts: Pt[]
  seal: Pt
  out: InkShape[]
}

const add = (o: InkShape[], c: InkClass, d: string) => {
  if (d) o.push({ c, d })
}

/**
 * Stelle in der Nähe von `x`, die genau zwischen zwei Stationen liegt (dort ist am meisten Luft). Mit `low` für Dinge
 * im unteren Streifen: unter den Lücken in der Nähe die, deren Nachbarn am höchsten liegen, damit die Beschriftungen
 * darüber bleiben
 */
function between(c: Ctx, x: number, low = false): number {
  const ps = [...c.pts, c.seal]
  let best = x
  let score = Infinity
  for (let i = 0; i < ps.length - 1; i++) {
    const m = (ps[i].x + ps[i + 1].x) / 2
    const near = Math.abs(m - x)
    if (low && near > Math.max(200, c.W * 0.12)) continue
    const s = low ? Math.max(ps[i].y, ps[i + 1].y) * 4 + near * 0.3 : near
    if (s < score) {
      score = s
      best = m
    }
  }
  return best
}

/** frei von Stationen und Siegel um mindestens `m` px */
function free(c: Ctx, x: number, m: number): boolean {
  return !c.pts.some((p) => Math.abs(p.x - x) < m) && Math.abs(c.seal.x - x) > m + 10
}

/** Sonne als rotes Siegel am Himmel und ein paar Wolkenstriche */
function sky(c: Ctx, sunX: number | null, cloudY = 0.1) {
  const { W, H, r, out } = c
  if (sunX !== null) add(out, 'sun', circle(sunX, H * 0.13, Math.max(13, H * 0.045)))
  for (let x = 240 + r() * 200; x < W - 120; x += 420 + r() * 300)
    add(out, 'cloud', cloudStroke(x, H * (cloudY + r() * 0.08), 50 + r() * 50))
}

function mist(c: Ctx, y: number, h: number) {
  add(c.out, 'mist', `M-20 ${f(c.H * y)} H${f(c.W + 20)} v${f(c.H * h)} H-20 Z`)
}

/** eine Bergkette als Ebene; gibt die Gipfel zurück (für Dinge auf dem Kamm) */
function mountains(
  c: Ctx,
  layer: 'far' | 'far2',
  style: PeakStyle,
  o: {
    base: number
    top: number
    vary: number
    wide: [number, number]
    gap: [number, number]
    shoulders: number
    folds?: boolean
  },
): Peak[] {
  const { W, H, r, out } = c
  const m = massifs(r, W, {
    ...o,
    base: H * o.base,
    top: H * o.top,
    vary: H * o.vary,
    wide: [H * o.wide[0], H * o.wide[1]],
    gap: [H * o.gap[0], H * o.gap[1]],
  })
  add(out, layer, skyline(m.peaks, H * o.base, H, style))
  if (o.folds) add(out, 'farline', folds(m.main, H * o.base, style))
  return m.peaks
}

function waterBand(c: Ctx, y: number) {
  const wt = water(c.r, c.W, c.H * y, c.H)
  add(c.out, 'water', wt.area)
  add(c.out, 'ripple', wt.ripples)
}

function tree(c: Ctx, kind: 'kiefer' | 'weide' | 'bambus', x: number, y: number, h: number, lean = 1, far = false) {
  const { r, out } = c
  if (kind === 'kiefer') {
    const p = pine(x, y, h, r, lean)
    add(out, far ? 'farline' : 'ink', p.trunk)
    add(out, far ? 'arch' : 'inkfill', p.pads)
  } else if (kind === 'weide') {
    const w = willow(x, y, h, r)
    add(out, 'ink', w.trunk)
    add(out, 'ink', w.twigs)
  } else {
    const b = bamboo(x, y, h, r)
    add(out, 'ink', b.stems)
    add(out, 'inkfill', b.leaves)
  }
}

function boats(c: Ctx, at: number[], y: number) {
  at.forEach((fx, i) => {
    const b = boat(between(c, c.W * fx, true), c.H * y, c.H * 0.2, i % 2 ? -1 : 1)
    add(c.out, 'inkfill', b.hull)
    add(c.out, 'ink', b.man)
  })
}

/** Einheit 1, Ankunft: Frühling, Pflaumenzweig, sanfte Berge, Ehrentor zum Empfang, Weiden am See */
function ankunft(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.12 + 150)
  mountains(c, 'far2', 'sanft', {
    base: 0.44,
    top: 0.14,
    vary: 0.08,
    wide: [1.1, 1.8],
    gap: [-0.3, 0.2],
    shoulders: 2,
  })
  mountains(c, 'far', 'sanft', {
    base: 0.48,
    top: 0.22,
    vary: 0.1,
    wide: [0.7, 1.2],
    gap: [0.1, 0.9],
    shoulders: 2,
  })
  add(out, 'arch-far', paifang(between(c, W * 0.4), H * 0.46, H * 0.34))
  add(out, 'arch-far', pagoda(between(c, W * 0.76), H * 0.44, H * 0.11, 5))
  mist(c, 0.38, 0.2)
  add(out, 'mid', hills(r, W, H * 0.7, H * 0.04, 170, H))
  waterBand(c, 0.88)
  for (let x = 30 + r() * 40; x < W - 40; x += 120 + r() * 120)
    if (free(c, x, 40)) add(out, 'ink', reeds(x, H * 0.9, H * 0.05))
  boats(c, [0.58], 0.95)
  tree(c, 'weide', 14, H * 0.9, H * 0.46)
  tree(c, 'weide', W - 40, H * 0.9, H * 0.5)
  const pb = plumBranch(-6, H * 0.01, Math.min(240, H * 0.75))
  add(out, 'ink', pb.branch)
  add(out, 'blossom', pb.blossoms)
  add(out, 'bird', geese(W * 0.55, H * 0.1, 3))
}

/** Hof mit Tor und zwei roten Laternen (Einheit 2) */
function gateHome(c: Ctx, cx: number, w: number) {
  const { H, out } = c
  const x = cx - w / 2
  const ch = courtyard(x, H * 0.97, w, H * 0.075)
  add(out, 'arch-far', ch.wall)
  add(out, 'roof', ch.roofs)
  add(out, 'accent', ch.door)
  for (const k of [-1, 1]) {
    const l = lantern(cx + k * w * 0.1, H * 0.86, H * 0.022)
    add(out, 'ink', l.cord)
    add(out, 'accent', l.body)
  }
}

/** Hof mit runder Maueröffnung (月亮门), dahinter ein Kakibaum mit Früchten und ein Hallendach (Einheit 2) */
function moonGateHome(c: Ctx, cx: number, w: number) {
  const { H, r, out } = c
  const y = H * 0.97
  const h = H * 0.1
  const x = cx - w / 2
  // Baum hinter der Mauer, links vom Tor
  const tx = cx - w * 0.24
  const tr = H * 0.07
  add(
    out,
    'ink',
    `M${f(tx)} ${f(y - h)} q-2 ${f(-tr * 0.8)} 2 ${f(-tr * 1.3)} M${f(tx)} ${f(y - h - tr * 0.7)} l${f(tr * 0.5)} ${f(-tr * 0.4)}`,
  )
  add(
    out,
    'leaf',
    circle(tx - tr * 0.3, y - h - tr * 1.35, tr * 0.75) + circle(tx + tr * 0.45, y - h - tr * 1.2, tr * 0.6),
  )
  let fruit = ''
  for (let k = 0; k < 5; k++) fruit += circle(tx - tr * 0.8 + r() * tr * 1.6, y - h - tr * (0.9 + r() * 0.9), 1.8)
  add(out, 'accent', fruit)
  add(out, 'roof', roof(cx + w * 0.18, y - h - 1, w * 0.5, h * 0.55) + rect(x - 2, y - h - 2.5, w + 4, 3))
  add(out, 'arch-far', rect(x, y - h, w, h))
  const gr = h * 0.44
  add(out, 'wall', circle(cx + w * 0.08, y - gr - 1, gr))
  add(out, 'roof', rect(cx + w * 0.08 - gr, y - 2, gr * 2, 2))
}

/** kleines Bauernhaus: zwei Häuser, Bambuszaun, Rauch aus dem Schornstein (Einheit 2) */
function farmHome(c: Ctx, cx: number, w: number) {
  const { H, out } = c
  const y = H * 0.97
  const a = { x: cx - w * 0.38, w: w * 0.38, h: H * 0.06 }
  const b = { x: cx + w * 0.06, w: w * 0.28, h: H * 0.05 }
  add(out, 'arch-far', rect(a.x, y - a.h, a.w, a.h) + rect(b.x, y - b.h, b.w, b.h))
  add(
    out,
    'roof',
    roof(a.x + a.w / 2, y - a.h + 1, a.w * 1.18, H * 0.045) + roof(b.x + b.w / 2, y - b.h + 1, b.w * 1.2, H * 0.04),
  )
  add(
    out,
    'roof',
    rect(a.x + a.w * 0.42, y - a.h * 0.75, a.w * 0.16, a.h * 0.75) +
      rect(b.x + b.w * 0.2, y - b.h * 0.6, b.w * 0.22, b.h * 0.3),
  )
  // Schornstein und Rauch
  const sx = a.x + a.w * 0.78
  const sy = y - a.h - H * 0.03
  add(out, 'roof', rect(sx - 2, sy, 4, H * 0.035))
  add(out, 'ink', `M${f(sx)} ${f(sy - 2)} q-6 -6 0 -12 t0 -12 t-2 -10`)
  // Zaun aus Bambus rechts
  let fence = `M${f(b.x + b.w + 4)} ${f(y - H * 0.03)} h${f(w * 0.3)}`
  for (let x = b.x + b.w + 6; x < b.x + b.w + 4 + w * 0.3; x += 6) fence += ` M${f(x)} ${f(y)} v${f(-H * 0.045)}`
  add(out, 'ink', fence)
}

/** Einheit 2, Zuhause: drei verschiedene Höfe, alte Kiefer auf dem Hügel, Bambus, runde Hügel */
function zuhause(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 80)
  mountains(c, 'far2', 'sanft', {
    base: 0.46,
    top: 0.2,
    vary: 0.06,
    wide: [1.2, 2],
    gap: [-0.4, 0.1],
    shoulders: 1,
  })
  const hill = mountains(c, 'far', 'sanft', {
    base: 0.5,
    top: 0.26,
    vary: 0.08,
    wide: [0.8, 1.3],
    gap: [0.2, 0.8],
    shoulders: 2,
  })
  // alte Kiefer auf dem höchsten Hügel in der Mitte
  const mid = hill.filter((p) => p.x > W * 0.3 && p.x < W * 0.7).sort((a, b) => a.y - b.y)[0]
  if (mid) tree(c, 'kiefer', mid.x, crestAt(hill, H * 0.5, mid.x, 'sanft') + 3, H * 0.22, -1, true)
  mist(c, 0.4, 0.2)
  add(out, 'mid', hills(r, W, H * 0.68, H * 0.035, 180, H))
  add(out, 'ground', hills(r, W, H * 0.93, H * 0.01, 220, H))
  // drei verschiedene Höfe: Tor mit Laternen, Mauer mit Mondtor und Kakibaum, kleines Bauernhaus mit Zaun und Rauch
  const kinds = [gateHome, moonGateHome, farmHome]
  const start = Math.floor(r() * 3)
  ;[0.2, 0.5, 0.8].forEach((fx, i) => kinds[(start + i) % 3](c, between(c, W * fx, true), H * (0.7 + r() * 0.35)))
  tree(c, 'bambus', 6, H * 0.98, H * 0.55)
  tree(c, 'bambus', W - 46, H * 0.98, H * 0.52)
  add(out, 'bird', geese(W * 0.66, H * 0.12, 2))
}

/** Einheit 3, Peking: Westberge, Stadtmauer mit Torturm, Weiße Pagode im Park, Dächer der Hutongs */
function peking(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 60)
  mountains(c, 'far2', 'sanft', {
    base: 0.42,
    top: 0.17,
    vary: 0.06,
    wide: [1.0, 1.6],
    gap: [-0.2, 0.3],
    shoulders: 2,
  })
  // Stadtmauer mit Zinnen über die ganze Breite, ein Torturm
  let crenel = ''
  for (let x = 0; x < W; x += 9) crenel += rect(x, H * 0.43, 4, 3)
  add(out, 'arch-far', `M-20 ${f(H * 0.44)} H${f(W + 20)} V${f(H * 0.5)} H-20 Z` + crenel)
  const g = cityGate(between(c, W * 0.3), H * 0.47, H * 0.42)
  add(out, 'arch-far', g.wall)
  add(out, 'arch-far', g.tower)
  // Hügel mit der Weißen Pagode
  const dx = between(c, W * 0.7)
  add(out, 'far', `M${f(dx - H * 0.45)} ${f(H * 0.45)} Q${f(dx)} ${f(H * 0.3)} ${f(dx + H * 0.45)} ${f(H * 0.45)} Z`)
  add(out, 'arch-far', dagoba(dx, H * 0.385, H * 0.12))
  mist(c, 0.44, 0.16)
  let roofs = ''
  for (let x = -10 + r() * 20; x < W; x += H * 0.2 + r() * H * 0.08)
    roofs += roof(x, H * 0.7 + r() * 3, H * 0.16, H * 0.04)
  add(out, 'mid', roofs + `M-20 ${f(H * 0.7)} H${f(W + 20)} V${f(H)} H-20 Z`)
  add(out, 'ground', hills(r, W, H * 0.92, H * 0.01, 220, H))
  for (let x = 24 + r() * 30; x < W - 30; x += 46 + r() * 40) {
    if (!free(c, x, 40)) continue
    const s = H * (0.035 + r() * 0.015)
    add(out, 'inkfill', circle(x, H * 0.93 - s, s))
    add(out, 'ink', `M${f(x)} ${f(H * 0.93 - s * 0.5)} V${f(H * 0.96)}`)
  }
  add(out, 'bird', geese(W * 0.5, H * 0.1, 4))
}

/** Einheit 4, Reisfelder: Karstkegel am Fluss, Reisterrassen, Fischer im Boot */
function reisfelder(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 80 + r() * 80, 0.07)
  mountains(c, 'far2', 'karst', {
    base: 0.46,
    top: 0.1,
    vary: 0.12,
    wide: [0.4, 0.6],
    gap: [-0.25, 0.05],
    shoulders: 2,
  })
  mountains(c, 'far', 'karst', {
    base: 0.52,
    top: 0.2,
    vary: 0.12,
    wide: [0.42, 0.66],
    gap: [0, 0.8],
    shoulders: 2,
    folds: true,
  })
  const hx = between(c, W * 0.6)
  add(out, 'arch-far', rect(hx - 14, H * 0.47, 28, 10) + roof(hx, H * 0.475, 40, 9))
  mist(c, 0.38, 0.22)
  add(out, 'mid', hills(r, W, H * 0.72, H * 0.045, 200, H))
  let tl = ''
  for (let x = 140 + r() * 100; x < W - 100; x += 280 + r() * 140) tl += terraces(x, H * 0.84, H * 0.75, 5)
  add(out, 'midline', tl)
  waterBand(c, 0.88)
  boats(c, [0.34, 0.78], 0.95)
  tree(c, 'kiefer', 16, H * 0.92, H * 0.34)
  tree(c, 'bambus', W - 44, H * 0.98, H * 0.46)
}

/** Einheit 5, Tageslauf: links Morgensonne, rechts Mond und Sterne in der Dämmerung, Glocken- und Trommelturm */
function tageslauf(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M${f(W * 0.5)} 0 H${f(W + 20)} V${f(H * 0.55)} H${f(W * 0.5)} Z`)
  add(out, 'sun', circle(80, H * 0.24, Math.max(15, H * 0.05)))
  add(out, 'moon', crescent(W - 80, H * 0.14, Math.max(14, H * 0.05)))
  let stars = ''
  for (let x = W * 0.7; x < W - 20; x += 36 + r() * 50) stars += circle(x, H * (0.05 + r() * 0.22), 1.4)
  add(out, 'star', stars)
  for (let x = 220 + r() * 200; x < W * 0.6; x += 420 + r() * 300)
    add(out, 'cloud', cloudStroke(x, H * (0.1 + r() * 0.08), 60 + r() * 40))
  mountains(c, 'far2', 'sanft', {
    base: 0.44,
    top: 0.17,
    vary: 0.08,
    wide: [1.0, 1.7],
    gap: [-0.3, 0.2],
    shoulders: 2,
  })
  mountains(c, 'far', 'sanft', {
    base: 0.5,
    top: 0.25,
    vary: 0.1,
    wide: [0.7, 1.1],
    gap: [0.2, 1.0],
    shoulders: 2,
  })
  const bell = tower(between(c, W * 0.38), H * 0.47, H * 0.28)
  add(out, 'arch-far', bell.base + bell.hall)
  const drum = tower(between(c, W * 0.6), H * 0.47, H * 0.32)
  add(out, 'arch-far', drum.base + drum.hall)
  mist(c, 0.42, 0.18)
  add(out, 'mid', hills(r, W, H * 0.7, H * 0.045, 150, H))
  add(out, 'ground', hills(r, W, H * 0.91, H * 0.015, 200, H))
  for (let x = 40 + r() * 40; x < W - 40; x += 110 + r() * 110)
    if (free(c, x, 40)) add(out, 'ink', reeds(x, H * 0.93, H * 0.045))
  tree(c, 'weide', 14, H * 0.92, H * 0.44)
  add(out, 'bird', geese(W * 0.26, H * 0.1, 3))
}

/** Einheit 6, Wasserstadt: Kanal, weiße Häuser mit Stufengiebeln, Bogenbrücke, Boote, Laternen */
function wasserstadt(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 100 + r() * 100)
  mountains(c, 'far2', 'sanft', {
    base: 0.48,
    top: 0.26,
    vary: 0.06,
    wide: [1.4, 2.2],
    gap: [0, 0.6],
    shoulders: 2,
  })
  mist(c, 0.4, 0.2)
  // Häusergruppen am Kanal mit Lücken dazwischen
  const walls: string[] = []
  const caps: string[] = []
  for (let gx = r() * 60 - 30; gx < W; gx += H * (1.5 + r() * 0.9)) {
    let x = gx
    const n = 2 + Math.floor(r() * 3)
    for (let i = 0; i < n; i++) {
      const w = H * (0.17 + r() * 0.08)
      const h = H * (0.11 + r() * 0.07)
      const g = gableHouse(x, H * 0.86, w, h)
      walls.push(g.wall)
      caps.push(g.caps)
      x += w + H * 0.012
    }
  }
  add(out, 'mid', hills(r, W, H * 0.74, H * 0.03, 200, H))
  add(out, 'wall', walls.join(' '))
  add(out, 'roof', caps.join(' '))
  waterBand(c, 0.86)
  const bx = between(c, W * 0.5, true)
  add(out, 'arch-far', archBridge(bx, H * 0.87, H * 0.5))
  add(out, 'farline', archRail(bx, H * 0.87, H * 0.5))
  add(out, 'ripple', archMirror(bx, H * 0.87, H * 0.5))
  boats(c, [0.22, 0.76], 0.96)
  for (let lx = 70; lx < W - 40; lx += 150 + r() * 70) {
    if (!free(c, lx, 26)) continue
    const l = lantern(lx, H * 0.8, H * 0.02)
    add(out, 'ink', l.cord)
    add(out, 'accent', l.body)
  }
  tree(c, 'weide', 16, H * 0.88, H * 0.44)
}

/** Einheit 7, Park: See mit Pavillon, Lotus, Drachen am Himmel, am Ende Regen (Lektion „Das Wetter“) */
function park(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 60)
  for (const fx of [0.22, 0.48]) {
    const k = kite(W * fx + r() * 60, H * (0.1 + r() * 0.06), H * 0.032)
    add(out, 'accent', k.body)
    add(out, 'ink', k.tail)
  }
  mountains(c, 'far2', 'sanft', {
    base: 0.44,
    top: 0.2,
    vary: 0.08,
    wide: [1.0, 1.6],
    gap: [-0.2, 0.3],
    shoulders: 2,
  })
  mountains(c, 'far', 'sanft', {
    base: 0.5,
    top: 0.27,
    vary: 0.08,
    wide: [0.7, 1.0],
    gap: [0.3, 1.1],
    shoulders: 1,
  })
  add(out, 'arch-far', pavilion(between(c, W * 0.34), H * 0.49, H * 0.24))
  add(out, 'arch-far', pagoda(between(c, W * 0.64), H * 0.46, H * 0.1, 4))
  mist(c, 0.42, 0.18)
  add(out, 'mid', hills(r, W, H * 0.72, H * 0.03, 220, H))
  waterBand(c, 0.86)
  for (let x = 40 + r() * 30; x < W - 30; x += 56 + r() * 60) {
    if (!free(c, x, 34)) continue
    const l = lotus(x, H * 0.97, H * 0.045, H * (0.06 + r() * 0.04))
    const bud = r() < 0.45
    add(out, 'ink', bud ? l.stem : l.stem.replace(/ M.*$/, ''))
    add(out, 'leaf', l.leaf)
    if (bud) add(out, 'blossom', l.bud)
  }
  tree(c, 'weide', W - 34, H * 0.88, H * 0.48)
  tree(c, 'weide', 14, H * 0.88, H * 0.42)
  let rain = ''
  for (let x = W * 0.74; x < W; x += 9 + r() * 8) {
    for (let y = H * (0.03 + r() * 0.05); y < H * 0.36; y += 18 + r() * 14) rain += `M${f(x)} ${f(y)} l-3 9`
  }
  add(out, 'rain', rain)
  add(out, 'cloud', cloudStroke(W * 0.78, H * 0.06, 100) + cloudStroke(W * 0.9, H * 0.09, 80))
}

/** Einheit 8, Ausflug: steile Gipfel, Große Mauer auf dem Kamm, Kiefern am Fels, Wasserfall, Wildgänse */
function mauer(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 60, 0.07)
  mountains(c, 'far2', 'steil', {
    base: 0.42,
    top: 0.05,
    vary: 0.12,
    wide: [0.55, 0.9],
    gap: [-0.35, 0.05],
    shoulders: 2,
  })
  const base = 0.54
  const front = mountains(c, 'far', 'steil', {
    base,
    top: 0.16,
    vary: 0.1,
    wide: [0.7, 1.1],
    gap: [-0.25, 0.15],
    shoulders: 3,
    folds: true,
  })
  const wall = greatWall(front, H * base, 'steil', -10, W + 10, 5, H * 0.6)
  add(out, 'arch', wall.wall)
  add(out, 'arch', wall.towers)
  // Wasserfall in einer Schlucht
  const mainPeaks = front.filter((p) => p.x > W * 0.25 && p.x < W * 0.75).sort((a, b) => a.y - b.y)
  const wp = mainPeaks[0]
  if (wp) {
    const wx = wp.x + wp.w * 0.22
    const wy = crestAt(front, H * base, wx, 'steil') + 12
    add(out, 'mist', `M${f(wx)} ${f(wy)} q2 ${f(H * 0.1)} 0 ${f(H * 0.24)} h5 q-2 ${f(-H * 0.12)} 0 ${f(-H * 0.24)} Z`)
  }
  for (let k = 0; k < 4; k++) {
    const x = W * (0.14 + k * 0.23) + r() * 40
    tree(c, 'kiefer', x, crestAt(front, H * base, x, 'steil') + 8, H * 0.11, k % 2 ? -1 : 1, true)
  }
  mist(c, 0.44, 0.18)
  add(out, 'mid', hills(r, W, H * 0.74, H * 0.045, 160, H))
  add(out, 'ground', hills(r, W, H * 0.92, H * 0.015, 200, H))
  for (let x = 40 + r() * 40; x < W - 40; x += 110 + r() * 110)
    if (free(c, x, 40)) add(out, 'ink', reeds(x, H * 0.94, H * 0.04))
  tree(c, 'kiefer', 10, H * 0.95, H * 0.44, 1)
  add(out, 'bird', geese(W * 0.45, H * 0.05, 5) + geese(W * 0.82, H * 0.09, 3))
}

const DRAW: Record<SceneKind, (c: Ctx) => void> = {
  ankunft,
  zuhause,
  peking,
  reisfelder,
  tageslauf,
  wasserstadt,
  park,
  mauer,
}

/** alle Formen der Landschaft einer Rolle, von hinten nach vorn */
export function rollLandscape(unit: number, l: RollLayout): InkShape[] {
  const c: Ctx = {
    W: l.width,
    H: l.height,
    r: rollRng(unit * 7919 + 17),
    pts: l.pts,
    seal: l.seal,
    out: [],
  }
  DRAW[sceneOf(unit)](c)
  return c.out
}

/**
 * Kleines Bild einer Rolle für die Übersicht „Alle Rollen“ (Breite `W`, Höhe `H`, etwa 112 × 44): dieselbe Bergform und
 * das Kennzeichen der großen Rolle, links und in der Mitte, weil rechts oben das Siegel sitzt
 */
export function miniLandscape(unit: number, W: number, H: number): InkShape[] {
  const out: InkShape[] = []
  const r = rollRng(unit * 31 + 7)
  const hills2 = (base: number, style: PeakStyle, top: number, wide: [number, number], gap: [number, number]) => {
    const m = massifs(r, W, {
      base: H * base,
      top: H * top,
      vary: H * 0.12,
      wide,
      gap,
      shoulders: 1,
    })
    add(out, 'far', skyline(m.peaks, H * base, H, style, 1.5))
    return m.peaks
  }
  const ground = (y: number, wet = false) =>
    add(out, wet ? 'water' : 'ground', `M-2 ${f(H * y)} H${f(W + 2)} V${f(H + 2)} H-2 Z`)
  switch (sceneOf(unit)) {
    case 'ankunft':
      hills2(0.8, 'sanft', 0.32, [40, 64], [-8, 10])
      add(out, 'arch', paifang(38, H * 0.8, 24))
      ground(0.8, true)
      add(out, 'blossom', circle(8, 6, 1.6) + circle(14, 9, 1.6) + circle(20, 5, 1.6))
      add(out, 'ink', 'M0 3 L10 7 L18 6 L24 9')
      break
    case 'zuhause':
      hills2(0.78, 'sanft', 0.3, [44, 70], [-10, 6])
      ground(0.86)
      add(out, 'arch', rect(22, H * 0.86 - 7, 40, 7))
      add(out, 'roof', roof(42, H * 0.86 - 9, 14, 5) + rect(20, H * 0.86 - 8.5, 44, 1.6))
      add(
        out,
        'accent',
        circle(36, H * 0.86 - 10, 1.6) + circle(48, H * 0.86 - 10, 1.6) + rect(41, H * 0.86 - 5, 2.4, 5),
      )
      break
    case 'peking': {
      hills2(0.6, 'sanft', 0.28, [40, 60], [-10, 8])
      add(out, 'arch', `M-2 ${f(H * 0.62)} H${f(W + 2)} V${f(H * 0.76)} H-2 Z`)
      const g = cityGate(36, H * 0.76, 28)
      add(out, 'arch', g.wall + g.tower)
      ground(0.76)
      break
    }
    case 'reisfelder':
      hills2(0.84, 'karst', 0.14, [14, 22], [-4, 6])
      ground(0.82, true)
      add(out, 'ink', 'M30 39 q6 3 12 0 M33 38 l5 -7')
      break
    case 'tageslauf': {
      hills2(0.8, 'sanft', 0.4, [40, 60], [-8, 8])
      add(out, 'sun', circle(12, H * 0.28, 4))
      add(out, 'moon', crescent(66, H * 0.22, 4))
      const t = tower(38, H * 0.8, 18)
      add(out, 'arch', t.base + t.hall)
      ground(0.8)
      break
    }
    case 'wasserstadt': {
      hills2(0.6, 'sanft', 0.36, [50, 80], [0, 10])
      const a = gableHouse(14, H * 0.78, 18, 11)
      const b = gableHouse(34, H * 0.78, 22, 13)
      add(out, 'wall', a.wall + b.wall)
      add(out, 'roof', a.caps + b.caps)
      ground(0.78, true)
      add(out, 'arch', archBridge(66, H * 0.8, 22))
      break
    }
    case 'park': {
      hills2(0.8, 'sanft', 0.38, [40, 60], [0, 12])
      add(out, 'arch', pavilion(38, H * 0.8, 20))
      const k = kite(66, H * 0.26, 3)
      add(out, 'accent', k.body)
      add(out, 'ink', k.tail)
      ground(0.8, true)
      break
    }
    case 'mauer': {
      const peaks = hills2(0.86, 'steil', 0.12, [26, 40], [-10, 2])
      const wall = greatWall(peaks, H * 0.86, 'steil', -4, W + 4, 1, 40, 0.4)
      add(out, 'arch', wall.wall + wall.towers)
      ground(0.88)
      break
    }
  }
  return out
}
