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
 * `cloud`, `bird`, `rain`) und wenig Farbe (`accent`, `blossom`). Für Winter und Abend: Schnee (`snow`, Flocken
 * `flake`), warmes Licht (`glow`, Lichtschein `halo`), feine Ranken (`twig`) und Funken eines Feuerwerks (`spark`, `spark-red`)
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
  | 'snow'
  | 'flake'
  | 'glow'
  | 'spark'
  | 'spark-red'
  | 'halo'
  | 'twig'

export interface InkShape {
  c: InkClass
  d: string
}

/**
 * Thema einer Rolle: HSK 1 erzählt Lenas erste Wochen (Frühling bis Herbst), HSK 2 ihren Winter und Frühling in Peking
 * (je acht Rollen), HSK 3 ihr zweites Jahr von Mai bis Dezember (zwölf Rollen). Keine Stufe wiederholt ein Motiv einer
 * früheren. Stufen ohne eigene Bilder nehmen die von HSK 1 mit anderem Startwert
 */
export const SCENES_BY_LEVEL = {
  1: ['ankunft', 'zuhause', 'peking', 'reisfelder', 'tageslauf', 'wasserstadt', 'park', 'mauer'],
  2: ['stadt-schnee', 'einkaufsstrasse', 'eissee', 'kraeuter', 'campus', 'fruehlingsfest', 'flug', 'pfirsich'],
  3: [
    'wohnanlage',
    'neue-wege',
    'geschaeftsviertel',
    'krankenhausgarten',
    'sommer',
    'kueste',
    'hochzeit',
    'schuljahr',
    'mondfest',
    'sportfest',
    'herbstberge',
    'jahresende',
  ],
} as const
export type SceneKind = (typeof SCENES_BY_LEVEL)[keyof typeof SCENES_BY_LEVEL][number]
/** die Themen von HSK 1 */
export const SCENES = SCENES_BY_LEVEL[1]

function scenesOf(level: number): readonly SceneKind[] {
  return level in SCENES_BY_LEVEL ? SCENES_BY_LEVEL[level as keyof typeof SCENES_BY_LEVEL] : SCENES
}

/** Thema der Einheit `unit` (Nummer innerhalb der Stufe) auf Stufe `level`; ab Einheit 9 wieder von vorn */
export function sceneOf(unit: number, level = 1): SceneKind {
  const list = scenesOf(level)
  return list[(((unit - 1) % list.length) + list.length) % list.length]
}

/** Startwert des Zufalls: HSK 1 wie bisher, jede weitere Stufe mit eigenen Werten */
function seedOf(unit: number, level: number, a: number, b: number): number {
  return (level <= 1 ? unit : level * 100 + unit) * a + b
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

/* ------------------------------------------------------------- Formen für HSK 2 ------------------------------------------------------------- */

/** Kahler Winterbaum: Stamm, zwei Ebenen Äste, feine Zweige (Strich) */
function bareTree(x: number, y: number, h: number, r: () => number, lean = 1): string {
  const top = { x: x + lean * h * 0.08, y: y - h }
  let d = `M${f(x)} ${f(y)} C${f(x + lean * h * 0.06)} ${f(y - h * 0.4)} ${f(x - lean * h * 0.05)} ${f(y - h * 0.7)} ${f(top.x)} ${f(top.y)}`
  for (let i = 0; i < 5; i++) {
    const t = 0.35 + i * 0.13
    const bx = x + lean * h * 0.02 * (i % 2 ? 1 : -1)
    const by = y - h * t
    const side = i % 2 ? 1 : -1
    const len = h * (0.34 - i * 0.04) * (0.8 + r() * 0.4)
    const ex = bx + side * len
    const ey = by - len * (0.55 + r() * 0.3)
    d += ` M${f(bx)} ${f(by)} Q${f(bx + side * len * 0.4)} ${f(by - len * 0.1)} ${f(ex)} ${f(ey)}`
    // Zweige vom Ast
    for (const k of [0.45, 0.75]) {
      const zx = bx + (ex - bx) * k
      const zy = by + (ey - by) * k - len * 0.05
      d += ` M${f(zx)} ${f(zy)} l${f(side * len * 0.18)} ${f(-len * 0.28)} M${f(zx)} ${f(zy)} l${f(-side * len * 0.06)} ${f(-len * 0.3)}`
    }
  }
  return d
}

/** Schneekappen auf den Hauptgipfeln: oberes Stück jedes Gipfels, unten mit gezacktem Rand */
function snowCaps(main: Peak[], all: Peak[], base: number, style: PeakStyle, depth: number): string {
  let d = ''
  for (const p of main) {
    const limit = p.y + (base - p.y) * depth
    const xs: number[] = []
    for (let x = p.x - p.w; x <= p.x + p.w; x += 3) if (crestAt(all, base, x, style) < limit) xs.push(x)
    if (xs.length < 3) continue
    d += `M${f(xs[0])} ${f(crestAt(all, base, xs[0], style))}`
    for (const x of xs.slice(1)) d += ` L${f(x)} ${f(crestAt(all, base, x, style))}`
    const a = xs[0]
    const b = xs[xs.length - 1]
    const n = Math.max(2, Math.round((b - a) / 14))
    for (let i = n; i >= 0; i--) d += ` L${f(a + ((b - a) * i) / n)} ${f(limit + (i % 2 ? 4 : -1))}`
    d += ' Z'
  }
  return d
}

/** Hochhäuser einer fernen Stadt zwischen x0 und x1 auf dem Boden y, dazu ein Fernsehturm */
function highrises(
  r: () => number,
  x0: number,
  x1: number,
  y: number,
  H: number,
  tower: boolean,
): { body: string; lines: string; snow: string } {
  let body = ''
  let lines = ''
  let snow = ''
  let x = x0
  while (x < x1) {
    const w = H * (0.04 + r() * 0.05)
    const h = H * (0.08 + r() * 0.16)
    const kind = r()
    body += rect(x, y - h, w, h)
    if (kind < 0.25) {
      // abgestuftes Dach
      body += rect(x + w * 0.2, y - h - H * 0.025, w * 0.6, H * 0.026)
      snow += rect(x + w * 0.2, y - h - H * 0.025 - 1, w * 0.6, 1.8) + rect(x, y - h - 1, w * 0.2, 1.8) + rect(x + w * 0.8, y - h - 1, w * 0.2, 1.8)
    } else if (kind < 0.42) {
      // schräges Dach
      body += `M${f(x)} ${f(y - h)} L${f(x + w)} ${f(y - h - H * 0.035)} V${f(y - h)} Z`
    } else if (kind < 0.58) {
      // Antenne
      body += rect(x + w * 0.45, y - h - H * 0.05, 1.3, H * 0.05)
      snow += rect(x, y - h - 1, w, 1.8)
    } else snow += rect(x, y - h - 1, w, 1.8)
    // Stockwerke als feine Linien
    for (let fy = y - h + H * 0.022; fy < y - H * 0.012; fy += H * 0.022) lines += `M${f(x + w * 0.14)} ${f(fy)} H${f(x + w * 0.86)}`
    x += w + H * (0.01 + r() * (r() < 0.2 ? 0.2 : 0.04))
  }
  if (tower) {
    // Fernsehturm: Schaft, Kugel, Nadel
    const tx = x0 + (x1 - x0) * (0.3 + r() * 0.4)
    const th = H * 0.36
    body += `M${f(tx - 3)} ${f(y)} L${f(tx - 1.2)} ${f(y - th)} H${f(tx + 1.2)} L${f(tx + 3)} ${f(y)} Z`
    body += `M${f(tx - 6)} ${f(y - th * 0.78)} a6 7 0 1 0 12 0 a6 7 0 1 0 -12 0 Z`
    body += rect(tx - 0.6, y - th - H * 0.06, 1.2, H * 0.06)
  }
  return { body, lines, snow }
}

/** Hochbahn: Fahrbahn auf Pfeilern von x0 bis x1 in Höhe y, Pfeiler bis y + drop */
function viaduct(x0: number, x1: number, y: number, drop: number): string {
  let d = rect(x0, y, x1 - x0, 4.5)
  for (let x = x0 + 20; x < x1 - 10; x += 64) d += `M${f(x - 3)} ${f(y + 4)} h6 l2 ${f(drop)} h-10 Z`
  return d
}

/** Zug aus `n` Wagen auf der Fahrbahn y (Unterkante), beginnend bei x: Wagen und Fenster getrennt */
function train(x: number, y: number, car: number, n: number): { cars: string; windows: string } {
  const h = car * 0.24
  let cars = ''
  let windows = ''
  for (let i = 0; i < n; i++) {
    const cx = x + i * (car + 2)
    const front = i === n - 1
    cars += front
      ? `M${f(cx)} ${f(y)} V${f(y - h)} H${f(cx + car * 0.82)} Q${f(cx + car)} ${f(y - h)} ${f(cx + car)} ${f(y - h * 0.3)} V${f(y)} Z`
      : rect(cx, y - h, car, h)
    for (let k = 0; k < 4; k++) windows += rect(cx + car * (0.08 + k * 0.2), y - h * 0.78, car * 0.12, h * 0.36)
  }
  return { cars, windows }
}

/** Hutong-Haus: flaches Ziegeldach, graue Wand, dunkle Tür; Schnee auf dem Dach */
function hutongHouse(x: number, y: number, w: number, h: number): { wall: string; roof: string; snow: string; door: string } {
  const wall = rect(x, y - h, w, h)
  const roofD = `M${f(x - 3)} ${f(y - h)} L${f(x + w * 0.12)} ${f(y - h * 1.45)} H${f(x + w * 0.88)} L${f(x + w + 3)} ${f(y - h)} Z`
  const snow = `M${f(x + w * 0.1)} ${f(y - h * 1.42)} H${f(x + w * 0.9)} l${f(w * 0.04)} ${f(h * 0.1)} q${f(-w * 0.2)} ${f(h * 0.12)} ${f(-w * 0.4)} 0 q${f(-w * 0.22)} ${f(h * 0.14)} ${f(-w * 0.44)} 0 Z`
  const door = rect(x + w * 0.4, y - h * 0.75, w * 0.18, h * 0.75)
  return { wall, roof: roofD, snow, door }
}

/** Fahrrad von der Seite, Boden y, Raddurchmesser s */
function bicycle(x: number, y: number, s: number): string {
  const r = s / 2
  const a = { x: x + r, y: y - r }
  const b = { x: x + s * 1.75, y: y - r }
  return (
    `M${f(a.x - r)} ${f(a.y)} a${f(r)} ${f(r)} 0 1 0 ${f(s)} 0 a${f(r)} ${f(r)} 0 1 0 ${f(-s)} 0` +
    ` M${f(b.x - r)} ${f(b.y)} a${f(r)} ${f(r)} 0 1 0 ${f(s)} 0 a${f(r)} ${f(r)} 0 1 0 ${f(-s)} 0` +
    ` M${f(a.x)} ${f(a.y)} L${f(x + s * 0.8)} ${f(y - s * 1.05)} L${f(x + s * 1.55)} ${f(y - s * 1.05)} L${f(b.x)} ${f(b.y)}` +
    ` M${f(a.x)} ${f(a.y)} L${f(x + s * 1.1)} ${f(a.y)} L${f(x + s * 1.55)} ${f(y - s * 1.05)}` +
    ` M${f(x + s * 1.1)} ${f(a.y)} L${f(x + s * 0.72)} ${f(y - s * 1.2)} M${f(x + s * 0.6)} ${f(y - s * 1.2)} h${f(s * 0.3)}` +
    ` M${f(x + s * 1.55)} ${f(y - s * 1.05)} l${f(s * 0.05)} ${f(-s * 0.3)} h${f(s * 0.2)}`
  )
}

/** U-Bahn-Eingang: Pfosten mit quadratischem Schild und kleines Dach über der Treppe */
function metroEntrance(x: number, y: number, h: number): { post: string; sign: string; roof: string } {
  const post = `M${f(x)} ${f(y)} V${f(y - h)}`
  const s = h * 0.32
  const sign = rect(x - s / 2, y - h - s, s, s)
  const roofD = `M${f(x + h * 0.25)} ${f(y)} V${f(y - h * 0.55)} L${f(x + h * 0.2)} ${f(y - h * 0.62)} H${f(x + h * 1.1)} L${f(x + h * 1.05)} ${f(y - h * 0.55)} V${f(y)} H${f(x + h * 0.98)} V${f(y - h * 0.5)} H${f(x + h * 0.32)} V${f(y)} Z`
  return { post, sign, roof: roofD }
}

/** Straßenlaterne: Mast, Arm, Lampe mit Schein */
function streetLamp(x: number, y: number, h: number, dir = 1): { pole: string; head: string; light: string; halo: string } {
  const pole = `M${f(x)} ${f(y)} V${f(y - h)} q0 ${f(-h * 0.1)} ${f(dir * h * 0.2)} ${f(-h * 0.1)}`
  const lx = x + dir * h * 0.22
  const ly = y - h * 1.04
  const head = `M${f(lx - h * 0.09)} ${f(ly)} L${f(lx)} ${f(ly - h * 0.07)} L${f(lx + h * 0.09)} ${f(ly)} Z`
  const light = circle(lx, ly + h * 0.04, Math.max(2.4, h * 0.05))
  const halo = circle(lx, ly + h * 0.05, h * 0.2)
  return { pole, head, light, halo }
}

/** Straßenlaterne in eine Rolle setzen */
function lampAt(c: Ctx, x: number, h: number, dir: number) {
  const l = streetLamp(x, c.H * 0.975, h, dir)
  add(c.out, 'halo', l.halo)
  add(c.out, 'ink', l.pole)
  add(c.out, 'inkfill', l.head)
  add(c.out, 'glow', l.light)
}

/** Schneeflocken als kleine Punkte im Himmel zwischen y0 und y1 */
function flakes(r: () => number, x0: number, x1: number, y0: number, y1: number, density: number): string {
  let d = ''
  const n = Math.round(((x1 - x0) * (y1 - y0) * density) / 10000)
  for (let i = 0; i < n; i++) d += circle(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 0.9 + r() * 1.3)
  return d
}

/** Ladenhaus mit zwei Stockwerken: Wand, Dächer, helle Fenster, senkrechtes Ladenschild */
function shophouse(
  x: number,
  y: number,
  w: number,
  h: number,
  r: () => number,
  kind = 0,
): { wall: string; roof: string; glow: string; sign: string; rail: string } {
  let wall = ''
  let roofD = ''
  let glow = ''
  let sign = ''
  let rail = ''
  const panes = (x0: number, x1: number, y0: number, hh: number, p: number) => {
    const n = Math.max(2, Math.round((x1 - x0) / (h * 0.22)))
    for (let i = 0; i < n; i++) {
      const wx = x0 + (i * (x1 - x0)) / n
      if (r() < p) glow += rect(wx + 1.5, y0, (x1 - x0) / n - 3, hh)
    }
  }
  if (kind === 1) {
    // ein hoher Laden mit breitem Schaufenster und Tafel über der Tür
    const h1 = h * 0.62
    wall = rect(x, y - h1, w, h1)
    roofD = roof(x + w / 2, y - h1 + 1, w * 1.18, h * 0.2)
    glow = rect(x + w * 0.1, y - h1 * 0.62, w * 0.5, h1 * 0.5) + rect(x + w * 0.68, y - h1 * 0.62, w * 0.2, h1 * 0.62)
    sign = rect(x + w * 0.22, y - h1 * 0.92, w * 0.56, h1 * 0.18)
  } else if (kind === 2) {
    // schmales Haus mit drei Stockwerken und Galerie im ersten Stock
    const fl = h * 0.32
    wall = rect(x + w * 0.04, y - fl * 3, w * 0.92, fl * 3)
    roofD = roof(x + w / 2, y - fl * 3 + 1, w * 1.08, h * 0.13) + rect(x - w * 0.02, y - fl - 2, w * 1.04, 2.5)
    panes(x + w * 0.1, x + w * 0.9, y - fl * 0.8, fl * 0.55, 0.85)
    panes(x + w * 0.12, x + w * 0.88, y - fl * 1.75, fl * 0.4, 0.6)
    panes(x + w * 0.12, x + w * 0.88, y - fl * 2.75, fl * 0.4, 0.35)
    rail = `M${f(x - w * 0.02)} ${f(y - fl - fl * 0.28)} H${f(x + w * 1.02)}`
    for (let k = x; k <= x + w; k += w / 8) rail += ` M${f(k)} ${f(y - fl - fl * 0.28)} V${f(y - fl - 2)}`
    sign = rect(x + (r() < 0.5 ? w * 0.06 : w * 0.84), y - fl * 2.7, w * 0.1, fl * 1.4)
  } else {
    const h1 = h * 0.52
    const h2 = h * 0.4
    wall = rect(x, y - h1, w, h1) + rect(x + w * 0.06, y - h1 - h2, w * 0.88, h2)
    roofD = roof(x + w / 2, y - h1 + 1, w * 1.12, h * 0.12) + roof(x + w / 2, y - h1 - h2 + 1, w * 1.05, h * 0.16)
    panes(x + w * 0.1, x + w * 0.9, y - h1 * 0.78, h1 * 0.42, 0.75)
    panes(x + w * 0.14, x + w * 0.86, y - h1 - h2 * 0.72, h2 * 0.36, 0.4)
    const sx = x + (r() < 0.5 ? w * 0.04 : w * 0.88)
    sign = rect(sx, y - h1 - h2 * 0.9, w * 0.08, h * 0.42)
  }
  return { wall, roof: roofD, glow, sign, rail }
}

/** Figur mit Einkaufstüte (oder Schultasche); klein = Kind */
function shopper(x: number, y: number, s: number, dir = 1): { body: string; head: string; bag: string } {
  const d = dir
  const body =
    `M${f(x)} ${f(y - s * 0.5)} L${f(x + d * s * 0.03)} ${f(y - s * 0.92)}` +
    ` M${f(x)} ${f(y - s * 0.5)} L${f(x - d * s * 0.13)} ${f(y)} M${f(x)} ${f(y - s * 0.5)} L${f(x + d * s * 0.15)} ${f(y)}` +
    ` M${f(x + d * s * 0.02)} ${f(y - s * 0.84)} L${f(x - d * s * 0.16)} ${f(y - s * 0.5)}` +
    ` M${f(x + d * s * 0.02)} ${f(y - s * 0.84)} L${f(x + d * s * 0.2)} ${f(y - s * 0.52)}`
  const head = circle(x + d * s * 0.04, y - s * 1.04, s * 0.11)
  const bx = x + d * s * 0.2
  const bag = rect(bx - s * 0.1, y - s * 0.52, s * 0.2, s * 0.22) + `M${f(bx - s * 0.05)} ${f(y - s * 0.52)} l${f(s * 0.05)} ${f(-s * 0.06)} l${f(s * 0.05)} ${f(s * 0.06)}`
  return { body, head, bag }
}

/** Lichterkette zwischen zwei Punkten, durchhängend, mit kleinen Lichtern */
function lightString(x0: number, y0: number, x1: number, y1: number, sag: number, n: number): { line: string; lights: string } {
  const mx = (x0 + x1) / 2
  const my = (y0 + y1) / 2 + sag
  const line = `M${f(x0)} ${f(y0)} Q${f(mx)} ${f(my + sag)} ${f(x1)} ${f(y1)}`
  let lights = ''
  for (let i = 1; i < n; i++) {
    const t = i / n
    const px = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1
    const py = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (my + sag) + t * t * y1
    lights += circle(px, py + 2, 1.8)
  }
  return { line, lights }
}

/** Kleine Figur auf Schlittschuhen, vorgebeugt, Arme ausgebreitet; Schal in Farbe */
function skater(x: number, y: number, s: number, dir = 1): { body: string; head: string; scarf: string } {
  const hip = { x, y: y - s * 0.5 }
  const neck = { x: x + dir * s * 0.28, y: y - s * 0.95 }
  const body =
    `M${f(hip.x)} ${f(hip.y)} L${f(neck.x)} ${f(neck.y)}` +
    ` M${f(hip.x)} ${f(hip.y)} L${f(x - dir * s * 0.05)} ${f(y)} l${f(dir * s * 0.18)} 0` +
    ` M${f(hip.x)} ${f(hip.y)} L${f(x - dir * s * 0.55)} ${f(y - s * 0.2)}` +
    ` M${f(x + dir * s * 0.2)} ${f(y - s * 0.82)} l${f(dir * s * 0.35)} ${f(s * 0.12)} M${f(x + dir * s * 0.2)} ${f(y - s * 0.82)} l${f(-dir * s * 0.4)} ${f(-s * 0.05)}`
  const head = circle(neck.x + dir * s * 0.06, neck.y - s * 0.12, s * 0.11)
  const scarf = `M${f(neck.x - s * 0.08)} ${f(neck.y)} h${f(s * 0.16)} v${f(s * 0.05)} h${f(-s * 0.16)} Z M${f(neck.x - dir * s * 0.06)} ${f(neck.y)} l${f(-dir * s * 0.22)} ${f(s * 0.06)} l0 ${f(s * 0.05)} Z`
  return { body, head, scarf }
}

/** Kahle Trauerweide im Winter: kurzer Stamm, lange dünne Ruten hängen herab */
function bareWillow(x: number, y: number, h: number, r: () => number): string {
  const top = { x: x + (r() - 0.5) * h * 0.1, y: y - h * 0.62 }
  let d = `M${f(x)} ${f(y)} C${f(x + 1)} ${f(y - h * 0.3)} ${f(top.x - 1)} ${f(y - h * 0.45)} ${f(top.x)} ${f(top.y)}`
  const n = 9 + Math.floor(r() * 5)
  for (let i = 0; i < n; i++) {
    const side = (i / (n - 1)) * 2 - 1
    const sx = top.x + side * h * 0.08
    const sy = top.y - h * (0.05 + r() * 0.12) * (1 - Math.abs(side) * 0.6)
    const ex = top.x + side * h * (0.3 + r() * 0.12)
    const ey = y - h * (0.12 + r() * 0.35)
    d += ` M${f(top.x)} ${f(top.y)} Q${f(sx)} ${f(sy - h * 0.12)} ${f(sx + side * h * 0.14)} ${f(sy)} T${f(ex)} ${f(ey)}`
  }
  return d
}

/** Kind auf einem Eisstuhl (冰车), stößt sich mit zwei Stöcken ab */
function iceSled(x: number, y: number, s: number, dir = 1): { body: string; head: string; seat: string } {
  const d = dir
  const seat = rect(x - s * 0.3, y - s * 0.28, s * 0.6, s * 0.08) + rect(x - s * 0.3, y - s * 0.6, s * 0.08, s * 0.32)
  const body =
    `M${f(x - s * 0.35)} ${f(y)} H${f(x + s * 0.4)} q${f(s * 0.1)} 0 ${f(s * 0.1)} ${f(-s * 0.06)}` +
    ` M${f(x - s * 0.25)} ${f(y)} v${f(-s * 0.2)} M${f(x + s * 0.25)} ${f(y)} v${f(-s * 0.2)}` +
    ` M${f(x - s * 0.12)} ${f(y - s * 0.3)} L${f(x - s * 0.08)} ${f(y - s * 0.7)} M${f(x - s * 0.12)} ${f(y - s * 0.3)} L${f(x + s * 0.25)} ${f(y - s * 0.34)} L${f(x + s * 0.3)} ${f(y - s * 0.24)}` +
    ` M${f(x - s * 0.08)} ${f(y - s * 0.6)} L${f(x + d * s * 0.32)} ${f(y - s * 0.42)} L${f(x - d * s * 0.2)} ${f(y + s * 0.02)}` +
    ` M${f(x - s * 0.08)} ${f(y - s * 0.6)} L${f(x + d * s * 0.22)} ${f(y - s * 0.36)} L${f(x - d * s * 0.32)} ${f(y + s * 0.02)}`
  const head = circle(x - s * 0.06, y - s * 0.82, s * 0.12)
  return { body, head, seat }
}

/** Tanzende Figur mit Fächer (Tanz auf dem Platz) */
function dancer(x: number, y: number, s: number, up: boolean): { body: string; head: string; fan: string } {
  const neck = { x, y: y - s * 0.9 }
  const hand = up ? { x: x + s * 0.35, y: y - s * 1.2 } : { x: x + s * 0.45, y: y - s * 0.75 }
  const body =
    `M${f(x)} ${f(y - s * 0.45)} L${f(neck.x)} ${f(neck.y)}` +
    ` M${f(x)} ${f(y - s * 0.45)} L${f(x - s * 0.15)} ${f(y)} M${f(x)} ${f(y - s * 0.45)} L${f(x + s * 0.18)} ${f(y)}` +
    ` M${f(x)} ${f(y - s * 0.8)} L${f(hand.x)} ${f(hand.y)} M${f(x)} ${f(y - s * 0.8)} L${f(x - s * 0.35)} ${f(y - s * (up ? 0.55 : 1.0))}`
  const head = circle(x, neck.y - s * 0.12, s * 0.11)
  const R = s * 0.3
  const fan = `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + R * 0.9)} ${f(hand.y - R * 0.6)} A${f(R)} ${f(R)} 0 0 1 ${f(hand.x + R * 0.3)} ${f(hand.y - R * 1.05)} Z`
  return { body, head, fan }
}

/** Kalebasse (葫芦), altes Zeichen der Apotheken, an einem Ausleger */
function gourd(x: number, y: number, s: number): { arm: string; body: string } {
  const arm = `M${f(x - s * 2.2)} ${f(y - s * 1.4)} H${f(x)} V${f(y - s * 0.9)}`
  const body =
    circle(x, y - s * 0.45, s * 0.42) +
    circle(x, y + s * 0.38, s * 0.6) +
    rect(x - s * 0.08, y - s * 0.98, s * 0.16, s * 0.16)
  return { arm, body }
}

/** Trockengestell für Kräuter: Pfosten, zwei Querstangen, flache Körbe */
function herbRack(x: number, y: number, w: number): { frame: string; baskets: string } {
  const h = w * 0.7
  const frame =
    `M${f(x)} ${f(y)} V${f(y - h)} M${f(x + w)} ${f(y)} V${f(y - h)}` +
    ` M${f(x - 2)} ${f(y - h * 0.4)} H${f(x + w + 2)} M${f(x - 2)} ${f(y - h * 0.85)} H${f(x + w + 2)}`
  const bw = w * 0.45
  const basket = (cx: number, cy: number) =>
    `M${f(cx - bw / 2)} ${f(cy - 1)} a${f(bw / 2)} ${f(bw * 0.14)} 0 1 0 ${f(bw)} 0 a${f(bw / 2)} ${f(bw * 0.14)} 0 1 0 ${f(-bw)} 0 Z`
  const baskets =
    basket(x + w * 0.27, y - h * 0.4) +
    basket(x + w * 0.73, y - h * 0.4) +
    basket(x + w * 0.5, y - h * 0.85)
  return { frame, baskets }
}

/** Teepflückerin mit Korb auf dem Rücken, leicht gebeugt */
function teaPicker(x: number, y: number, s: number, dir = 1): { body: string; head: string; basket: string } {
  const d = dir
  const hip = { x, y: y - s * 0.48 }
  const neck = { x: x + d * s * 0.16, y: y - s * 0.9 }
  const body =
    `M${f(hip.x)} ${f(hip.y)} L${f(neck.x)} ${f(neck.y)} M${f(hip.x)} ${f(hip.y)} L${f(x - d * s * 0.1)} ${f(y)} M${f(hip.x)} ${f(hip.y)} L${f(x + d * s * 0.14)} ${f(y)}` +
    ` M${f(x + d * s * 0.12)} ${f(y - s * 0.8)} L${f(x + d * s * 0.42)} ${f(y - s * 0.55)}`
  const head = circle(neck.x + d * s * 0.05, neck.y - s * 0.1, s * 0.1) + `M${f(neck.x - s * 0.12)} ${f(neck.y - s * 0.14)} h${f(s * 0.34)} l${f(-s * 0.17)} ${f(-s * 0.1)} Z`
  const bx = x - d * s * 0.12
  const basket = `M${f(bx - s * 0.14)} ${f(y - s * 0.92)} H${f(bx + s * 0.14)} L${f(bx + s * 0.09)} ${f(y - s * 0.5)} H${f(bx - s * 0.09)} Z`
  return { body, head, basket }
}

/** Teehaus am Hang: zwei Stockwerke mit Galerie, Dächer */
function teahouse(cx: number, y: number, w: number): { body: string; rail: string } {
  const h1 = w * 0.3
  const h2 = w * 0.22
  let body = rect(cx - w * 0.4, y - h1, w * 0.8, h1)
  body += roof(cx, y - h1 + 1, w * 1.05, w * 0.12)
  body += rect(cx - w * 0.3, y - h1 - h2 - w * 0.06, w * 0.6, h2)
  body += roof(cx, y - h1 - h2 - w * 0.05, w * 0.8, w * 0.15)
  let rail = `M${f(cx - w * 0.46)} ${f(y - h1 - w * 0.07)} H${f(cx + w * 0.46)}`
  for (let x = cx - w * 0.44; x <= cx + w * 0.44; x += w * 0.08) rail += ` M${f(x)} ${f(y - h1 - w * 0.07)} v${f(w * 0.05)}`
  return { body, rail }
}

/** Dampf, der sich nach oben kringelt */
function steam(x: number, y: number, h: number): string {
  return `M${f(x)} ${f(y)} q${f(-h * 0.18)} ${f(-h * 0.25)} 0 ${f(-h * 0.5)} t0 ${f(-h * 0.5)} M${f(x + h * 0.15)} ${f(y - h * 0.1)} q${f(h * 0.15)} ${f(-h * 0.2)} 0 ${f(-h * 0.4)} t${f(h * 0.04)} ${f(-h * 0.35)}`
}

/** Großes Gebäude (Bibliothek): Block, flaches Dach, Säulen am Eingang, Fenster (einige hell) */
function library(
  cx: number,
  y: number,
  w: number,
  h: number,
  r: () => number,
): { body: string; dark: string; lit: string; snow: string } {
  const x = cx - w / 2
  const body = rect(x, y - h, w, h) + rect(x - w * 0.03, y - h - h * 0.07, w * 1.06, h * 0.07) + rect(cx - w * 0.1, y - h * 1.32, w * 0.2, h * 0.27)
  let dark = ''
  let lit = ''
  const cols = Math.max(5, Math.round(w / (h * 0.16)))
  const rows = 3
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const wx = x + w * 0.06 + (i * w * 0.88) / cols
      const wy = y - h + h * 0.12 + j * h * 0.22
      const cell = rect(wx, wy, (w * 0.88) / cols - 2.5, h * 0.13)
      if (r() < 0.55) lit += cell
      else dark += cell
    }
  }
  const snow = `M${f(x - w * 0.03)} ${f(y - h * 1.07)} H${f(x + w * 1.03)} l-2 -2.5 H${f(x - w * 0.03 + 2)} Z` + rect(cx - w * 0.1, y - h * 1.34, w * 0.2, 2.5)
  return { body, dark, lit, snow }
}

/** Schneemann: zwei Kugeln, Hut, Nase, Schal */
function snowman(x: number, y: number, s: number): { body: string; hat: string; color: string } {
  const body = circle(x, y - s * 0.38, s * 0.38) + circle(x, y - s * 0.98, s * 0.26)
  const hat = rect(x - s * 0.17, y - s * 1.42, s * 0.34, s * 0.2) + rect(x - s * 0.26, y - s * 1.23, s * 0.52, s * 0.05)
  const color =
    `M${f(x + s * 0.04)} ${f(y - s * 0.98)} l${f(s * 0.22)} ${f(s * 0.04)} l${f(-s * 0.22)} ${f(s * 0.04)} Z` +
    rect(x - s * 0.25, y - s * 0.78, s * 0.5, s * 0.07) +
    rect(x + s * 0.1, y - s * 0.78, s * 0.07, s * 0.24)
  return { body, hat, color }
}

/** Feuerwerk: Strahlen von einem Punkt aus, außen kleine Funken */
function firework(x: number, y: number, R: number, n: number, r: () => number): { rays: string; sparks: string } {
  let rays = ''
  let sparks = ''
  const off = r() * Math.PI
  for (let i = 0; i < n; i++) {
    const a = off + (i * 2 * Math.PI) / n
    const r0 = R * 0.3
    const r1 = R * (0.8 + r() * 0.2)
    rays += `M${f(x + Math.cos(a) * r0)} ${f(y + Math.sin(a) * r0)} L${f(x + Math.cos(a) * r1)} ${f(y + Math.sin(a) * r1)}`
    sparks += circle(x + Math.cos(a) * (r1 + 3), y + Math.sin(a) * (r1 + 3), 1.2)
  }
  return { rays, sparks }
}

/** Kette kleiner Laternen an einer durchhängenden Schnur */
function lanternString(
  x0: number,
  x1: number,
  y: number,
  sag: number,
  n: number,
  s = 3,
): { line: string; bodies: string } {
  const mx = (x0 + x1) / 2
  const line = `M${f(x0)} ${f(y)} Q${f(mx)} ${f(y + sag * 2)} ${f(x1)} ${f(y)}`
  let bodies = ''
  for (let i = 1; i < n; i++) {
    const t = i / n
    const px = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1
    const py = y + 2 * t * (1 - t) * sag * 2
    bodies += `M${f(px - s)} ${f(py + s * 1.6)} a${f(s)} ${f(s * 1.3)} 0 1 0 ${f(2 * s)} 0 a${f(s)} ${f(s * 1.3)} 0 1 0 ${f(-2 * s)} 0 Z`
  }
  return { line, bodies }
}

/** Kette Knallfrösche, senkrecht hängend */
function firecrackers(x: number, y: number, len: number): { cord: string; reds: string } {
  const cord = `M${f(x)} ${f(y)} V${f(y + len)}`
  let reds = ''
  for (let yy = y + 4; yy < y + len - 2; yy += 5) reds += rect(x - 3.5, yy, 3, 4) + rect(x + 0.5, yy + 2, 3, 4)
  return { cord, reds }
}

/** Tor mit Spruchbändern (春联) links und rechts, oben Querband, auf der Tür das Zeichen 福 als Raute */
function festiveDoor(cx: number, y: number, w: number, h: number): { wall: string; door: string; red: string; roof: string } {
  const wall = rect(cx - w * 0.5, y - h, w, h)
  const door = rect(cx - w * 0.22, y - h * 0.78, w * 0.44, h * 0.78)
  const s = w * 0.1
  const red =
    rect(cx - w * 0.36, y - h * 0.76, w * 0.08, h * 0.66) +
    rect(cx + w * 0.28, y - h * 0.76, w * 0.08, h * 0.66) +
    rect(cx - w * 0.24, y - h * 0.94, w * 0.48, h * 0.1) +
    `M${f(cx)} ${f(y - h * 0.55 - s)} l${f(s)} ${f(s)} l${f(-s)} ${f(s)} l${f(-s)} ${f(-s)} Z`
  const roofD = roof(cx, y - h + 1, w * 1.2, h * 0.3)
  return { wall, door, red, roof: roofD }
}

/** Marktstand mit gestreiftem Sonnendach */
function stall(x: number, y: number, w: number): { frame: string; stripes: string; plain: string } {
  const h = w * 0.7
  const frame = `M${f(x + 2)} ${f(y)} V${f(y - h)} M${f(x + w - 2)} ${f(y)} V${f(y - h)} M${f(x)} ${f(y - h * 0.4)} H${f(x + w)}`
  let stripes = ''
  let plain = ''
  const n = 6
  for (let i = 0; i < n; i++) {
    const sx = x - 3 + (i * (w + 6)) / n
    const seg = `M${f(sx)} ${f(y - h)} L${f(sx + (w + 6) / n)} ${f(y - h)} L${f(sx + (w + 6) / n)} ${f(y - h + 7)} Q${f(sx + (w + 6) / (2 * n))} ${f(y - h + 10)} ${f(sx)} ${f(y - h + 7)} Z`
    if (i % 2) plain += seg
    else stripes += seg
  }
  stripes += `M${f(x - 3)} ${f(y - h)} L${f(x + w / 2)} ${f(y - h - w * 0.22)} L${f(x + w + 3)} ${f(y - h)} Z`
  return { frame, stripes, plain }
}

/** Kontrollturm am Flughafen */
function controlTower(x: number, y: number, h: number): string {
  return (
    `M${f(x - h * 0.06)} ${f(y)} L${f(x - h * 0.04)} ${f(y - h * 0.8)} H${f(x + h * 0.04)} L${f(x + h * 0.06)} ${f(y)} Z` +
    `M${f(x - h * 0.13)} ${f(y - h * 0.8)} L${f(x - h * 0.16)} ${f(y - h * 0.93)} H${f(x + h * 0.16)} L${f(x + h * 0.13)} ${f(y - h * 0.8)} Z` +
    rect(x - h * 0.1, y - h * 0.98, h * 0.2, h * 0.05) +
    rect(x - 0.6, y - h * 1.12, 1.2, h * 0.14)
  )
}

/** Flugzeug von der Seite, steigend (Winkel `a` in Grad), Rumpflänge s */
function plane(x: number, y: number, s: number, a: number): string {
  const rad = (-a * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const P = (px: number, py: number) => `${f(x + px * cos - py * sin)} ${f(y + px * sin + py * cos)}`
  const k = s / 100
  const pts = (list: [number, number][]) => `M${list.map(([px, py]) => P(px * k, py * k)).join(' L')} Z`
  return (
    pts([
      [-50, -2],
      [38, -4],
      [48, -1],
      [50, 2],
      [44, 5],
      [-46, 5],
    ]) +
    pts([
      [-44, -2],
      [-50, -20],
      [-42, -20],
      [-30, -2],
    ]) +
    pts([
      [0, 2],
      [-14, 16],
      [-6, 16],
      [14, 2],
    ])
  )
}

/** Eckturm (角楼) der Verbotenen Stadt auf der Mauer: Halle, darüber gestaffelte Dächer mit Giebeln */
function cornerTower(cx: number, y: number, w: number): { hall: string; roofs: string } {
  const h = w * 0.22
  const hall = rect(cx - w * 0.3, y - h, w * 0.6, h) + rect(cx - w * 0.42, y - h * 0.55, w * 0.84, h * 0.55)
  let roofs = roof(cx, y - h * 0.5, w * 1.0, w * 0.1)
  roofs += roof(cx, y - h + 1, w * 0.82, w * 0.16)
  // Giebeldreiecke nach vorn
  for (const k of [-0.22, 0.22]) {
    const gx = cx + k * w
    roofs += `M${f(gx - w * 0.1)} ${f(y - h - w * 0.06)} L${f(gx)} ${f(y - h - w * 0.2)} L${f(gx + w * 0.1)} ${f(y - h - w * 0.06)} Z`
  }
  roofs += roof(cx, y - h - w * 0.14, w * 0.52, w * 0.16)
  roofs += `M${f(cx - w * 0.07)} ${f(y - h - w * 0.2)} L${f(cx)} ${f(y - h - w * 0.36)} L${f(cx + w * 0.07)} ${f(y - h - w * 0.2)} Z`
  roofs += circle(cx, y - h - w * 0.38, w * 0.022)
  return { hall, roofs }
}

/**
 * Winterjasmin (迎春花), der oben auf der Mauer wächst und wie ein Vorhang über die Kante fällt: viele dünne Ranken
 * aus einem flachen Busch über der Mauerkrone, in der Mitte am längsten, zu den Seiten kürzer, unten ausgefranst;
 * gelbe Blüten dicht und unregelmäßig daran
 */
function jasmine(x: number, y: number, len: number, r: () => number): { twigs: string; flowers: string } {
  // Winterjasmin wächst in langen Bögen: jeder Zweig wölbt sich unterschiedlich hoch
  // über die Mauerkante, neigt sich zur Seite und hängt verschieden tief herab.
  let twigs = ''
  let flowers = ''
  const width = len * (0.9 + r() * 0.7)
  const n = 12 + Math.floor(r() * 7)
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n
    const sx = x - width / 2 + width * k + (r() - 0.5) * len * 0.12
    const dir = r() < 0.5 + (k - 0.5) * 0.8 ? 1 : -1
    const rise = len * (0.06 + r() * 0.24)
    const reach = len * (0.25 + r() * 0.45)
    const drop = len * (0.3 + r() * 0.8)
    const p0 = { x: sx, y: y + 1 }
    const c1 = { x: sx + dir * reach * 0.25, y: y - rise * 1.5 }
    const c2 = { x: sx + dir * reach * 0.95, y: y - rise * 0.9 }
    const e = { x: sx + dir * reach * (1 + r() * 0.2), y: y + drop }
    twigs += `M${f(p0.x)} ${f(p0.y)} C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(e.x)} ${f(e.y)}`
    let t = 0.1 + r() * 0.15
    while (t < 1.02) {
      const u = Math.min(1, t)
      const v = 1 - u
      const px = v * v * v * p0.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * e.x
      const py = v * v * v * p0.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * e.y
      flowers += circle(px + (r() - 0.5) * 2.6, py + (r() - 0.5) * 1.8, 1 + r() * 0.9)
      t += 0.035 + r() * 0.07
    }
  }
  return { twigs, flowers }
}

/** Pfirsichbaum in voller Blüte: Stamm, Äste, Blütenwolken */
function peachTree(x: number, y: number, h: number, r: () => number): { branches: string; blossoms: string } {
  let branches = `M${f(x)} ${f(y)} C${f(x + 2)} ${f(y - h * 0.3)} ${f(x - 3)} ${f(y - h * 0.45)} ${f(x)} ${f(y - h * 0.55)}`
  let blossoms = ''
  const ends: Pt[] = []
  const n = 5 + Math.floor(r() * 3)
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1)
    const side = k < 0.5 ? -1 : 1
    const spread = (k - 0.5) * 2
    const ex = x + spread * h * (0.32 + r() * 0.18)
    const ey = y - h * (0.72 + (1 - Math.abs(spread)) * 0.28 + r() * 0.08)
    const sy = y - h * (0.42 + r() * 0.14)
    branches += ` M${f(x)} ${f(sy)} Q${f(x + side * h * 0.06)} ${f(ey + (sy - ey) * 0.5)} ${f(ex)} ${f(ey)}`
    // Seitenzweig
    const mx = x + (ex - x) * 0.6
    const my = sy + (ey - sy) * 0.6
    const tx = mx + side * h * 0.12
    const ty = my - h * 0.1
    branches += ` M${f(mx)} ${f(my)} L${f(tx)} ${f(ty)}`
    ends.push({ x: ex, y: ey }, { x: tx, y: ty })
  }
  for (const e of ends) {
    const m = 7 + Math.floor(r() * 5)
    for (let k = 0; k < m; k++) {
      const a = r() * Math.PI * 2
      const d = r() * h * 0.13
      blossoms += circle(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * 0.75, h * (0.018 + r() * 0.018))
    }
  }
  return { branches, blossoms }
}

/**
 * Lange flache Brücke mit vielen Bögen (wie die Siebzehn-Bogen-Brücke): oben ein sanfter Buckel, unten `n` runde
 * Bögen, der mittlere am größten. Wasserlinie y, Länge w
 */
function multiArchBridge(cx: number, y: number, w: number, n: number): { body: string; mirror: string } {
  const x0 = cx - w / 2
  const x1 = cx + w / 2
  const top = y - w * 0.045
  let body = `M${f(x0)} ${f(y)} L${f(x0)} ${f(y - w * 0.014)} Q${f(cx)} ${f(top - w * 0.02)} ${f(x1)} ${f(y - w * 0.014)} L${f(x1)} ${f(y)}`
  let mirror = ''
  const span = w / n
  for (let i = n - 1; i >= 0; i--) {
    const mid = x0 + span * (i + 0.5)
    const k = 1 - Math.abs(i - (n - 1) / 2) / n
    const a = span * 0.3 * (0.6 + k * 0.5)
    body += ` L${f(mid + a)} ${f(y)} A${f(a)} ${f(a * 0.9)} 0 0 0 ${f(mid - a)} ${f(y)}`
    mirror += `M${f(mid - a * 0.7)} ${f(y + 3)} h${f(a * 1.4)}`
  }
  body += ` L${f(x0)} ${f(y)} Z`
  return { body, mirror }
}

/** Reisende Figur mit Rollkoffer (Besuch kommt an) */
function traveller(x: number, y: number, s: number, dir = 1): { body: string; head: string; case: string } {
  const d = dir
  const body =
    `M${f(x)} ${f(y - s * 0.5)} L${f(x + d * s * 0.04)} ${f(y - s * 0.92)}` +
    ` M${f(x)} ${f(y - s * 0.5)} L${f(x - d * s * 0.14)} ${f(y)} M${f(x)} ${f(y - s * 0.5)} L${f(x + d * s * 0.16)} ${f(y)}` +
    ` M${f(x + d * s * 0.03)} ${f(y - s * 0.82)} L${f(x - d * s * 0.22)} ${f(y - s * 0.52)}` +
    ` M${f(x + d * s * 0.03)} ${f(y - s * 0.82)} L${f(x + d * s * 0.2)} ${f(y - s * 0.6)}`
  const head = circle(x + d * s * 0.05, y - s * 1.04, s * 0.11)
  const cx = x - d * s * 0.42
  const kase =
    rect(cx - s * 0.14, y - s * 0.42, s * 0.28, s * 0.38) +
    `M${f(cx + d * s * 0.1)} ${f(y - s * 0.42)} L${f(x - d * s * 0.22)} ${f(y - s * 0.52)} L${f(x - d * s * 0.2)} ${f(y - s * 0.55)} L${f(cx + d * s * 0.13)} ${f(y - s * 0.43)} Z`
  return { body, head, case: kase }
}

/** Schwalbe im Flug: geschwungene Flügel, gegabelter Schwanz */
function swallow(x: number, y: number, s: number, dir = 1): string {
  const d = dir
  return (
    `M${f(x - d * s)} ${f(y - s * 0.4)} Q${f(x - d * s * 0.4)} ${f(y - s * 0.1)} ${f(x)} ${f(y)} Q${f(x + d * s * 0.3)} ${f(y - s * 0.5)} ${f(x + d * s * 0.9)} ${f(y - s * 0.7)}` +
    ` M${f(x)} ${f(y)} l${f(-d * s * 0.5)} ${f(s * 0.35)} M${f(x)} ${f(y)} l${f(-d * s * 0.3)} ${f(s * 0.5)}`
  )
}

/* ------------------------------------------------------------- Formen für HSK 3 ------------------------------------------------------------- */

/** Haltung einer kleinen Figur (Strichmännchen wie bei HSK 2, Kopf als Kreis) */
type Pose = 'geh' | 'steh' | 'sitz' | 'taiji' | 'trag' | 'schieb' | 'schau' | 'lauf' | 'jubel'

/** Kleine Figur, Füße auf y, Größe s, Blick nach `dir`. Gibt Striche, Kopf und die Hand (für Dinge in der Hand) zurück */
function figure(x: number, y: number, s: number, dir = 1, pose: Pose = 'steh'): { body: string; head: string; hand: Pt } {
  const d = dir
  const hipY = pose === 'sitz' ? y - s * 0.36 : y - s * 0.5
  const neck = { x: x + d * s * (pose === 'lauf' ? 0.12 : 0.03), y: hipY - s * 0.42 }
  let body = `M${f(x)} ${f(hipY)} L${f(neck.x)} ${f(neck.y)}`
  const shoulder = { x: neck.x, y: neck.y + s * 0.06 }
  let hand: Pt
  // Beine
  if (pose === 'sitz') body += ` M${f(x)} ${f(hipY)} l${f(d * s * 0.24)} 0 l0 ${f(s * 0.36)} M${f(x)} ${f(hipY)} l${f(d * s * 0.2)} ${f(s * 0.02)} l${f(-d * s * 0.02)} ${f(s * 0.34)}`
  else if (pose === 'lauf')
    body += ` M${f(x)} ${f(hipY)} l${f(d * s * 0.2)} ${f(s * 0.24)} l${f(-d * s * 0.04)} ${f(s * 0.26)} M${f(x)} ${f(hipY)} l${f(-d * s * 0.12)} ${f(s * 0.22)} l${f(-d * s * 0.18)} ${f(s * 0.12)}`
  else if (pose === 'geh' || pose === 'trag' || pose === 'schieb')
    body += ` M${f(x)} ${f(hipY)} L${f(x - d * s * 0.14)} ${f(y)} M${f(x)} ${f(hipY)} L${f(x + d * s * 0.16)} ${f(y)}`
  else if (pose === 'taiji')
    body += ` M${f(x)} ${f(hipY)} L${f(x - d * s * 0.2)} ${f(y)} M${f(x)} ${f(hipY)} l${f(d * s * 0.16)} ${f(s * 0.22)} L${f(x + d * s * 0.2)} ${f(y)}`
  else body += ` M${f(x)} ${f(hipY)} L${f(x - s * 0.06)} ${f(y)} M${f(x)} ${f(hipY)} L${f(x + s * 0.07)} ${f(y)}`
  // Arme
  if (pose === 'taiji') {
    hand = { x: neck.x + d * s * 0.42, y: neck.y + s * 0.02 }
    body += ` M${f(shoulder.x)} ${f(shoulder.y)} Q${f(shoulder.x + d * s * 0.2)} ${f(shoulder.y + s * 0.1)} ${f(hand.x)} ${f(hand.y)}`
    body += ` M${f(shoulder.x)} ${f(shoulder.y)} Q${f(shoulder.x - d * s * 0.15)} ${f(shoulder.y + s * 0.2)} ${f(shoulder.x - d * s * 0.3)} ${f(shoulder.y + s * 0.14)}`
  } else if (pose === 'trag') {
    hand = { x: neck.x + d * s * 0.26, y: hipY - s * 0.04 }
    body += ` M${f(shoulder.x)} ${f(shoulder.y)} L${f(hand.x)} ${f(hand.y)} M${f(shoulder.x)} ${f(shoulder.y)} L${f(hand.x - d * s * 0.04)} ${f(hand.y + s * 0.04)}`
  } else if (pose === 'schieb') {
    hand = { x: neck.x + d * s * 0.32, y: hipY - s * 0.02 }
    body += ` M${f(shoulder.x)} ${f(shoulder.y)} L${f(hand.x)} ${f(hand.y)} M${f(shoulder.x)} ${f(shoulder.y)} L${f(hand.x - d * s * 0.03)} ${f(hand.y + s * 0.03)}`
  } else if (pose === 'lauf') {
    hand = { x: neck.x + d * s * 0.2, y: neck.y + s * 0.08 }
    body += ` M${f(shoulder.x)} ${f(shoulder.y)} l${f(d * s * 0.12)} ${f(s * 0.14)} L${f(hand.x)} ${f(hand.y)} M${f(shoulder.x)} ${f(shoulder.y)} l${f(-d * s * 0.12)} ${f(s * 0.12)} l${f(-d * s * 0.06)} ${f(-s * 0.1)}`
  } else if (pose === 'jubel') {
    hand = { x: neck.x + d * s * 0.16, y: neck.y - s * 0.26 }
    body += ` M${f(shoulder.x)} ${f(shoulder.y)} L${f(hand.x)} ${f(hand.y)} M${f(shoulder.x)} ${f(shoulder.y)} L${f(neck.x - d * s * 0.16)} ${f(neck.y - s * 0.24)}`
  } else if (pose === 'schau') {
    hand = { x: neck.x + d * s * 0.16, y: neck.y - s * 0.1 }
    body += ` M${f(shoulder.x)} ${f(shoulder.y)} L${f(hand.x)} ${f(hand.y)} M${f(shoulder.x)} ${f(shoulder.y)} L${f(x - d * s * 0.12)} ${f(hipY + s * 0.02)}`
  } else if (pose === 'sitz') {
    hand = { x: neck.x + d * s * 0.26, y: hipY - s * 0.06 }
    body += ` M${f(shoulder.x)} ${f(shoulder.y)} L${f(hand.x)} ${f(hand.y)}`
  } else {
    hand = { x: neck.x + d * s * 0.18, y: hipY + s * 0.02 }
    body += ` M${f(shoulder.x)} ${f(shoulder.y)} L${f(hand.x)} ${f(hand.y)} M${f(shoulder.x)} ${f(shoulder.y)} L${f(neck.x - d * s * 0.16)} ${f(hipY + s * 0.02)}`
  }
  const tilt = pose === 'schau' ? -s * 0.02 : 0
  const head = circle(neck.x + d * s * (pose === 'schau' ? 0.05 : 0.02), neck.y - s * 0.12 + tilt, s * 0.11)
  return { body, head, hand }
}

/** Figur in eine Rolle setzen: Striche, Kopf, auf Wunsch ein Kleidungsstück in Farbe (Rock, Jacke) */
function person(c: Ctx, x: number, s: number, dir: number, pose: Pose, y = c.H * 0.975) {
  const p = figure(x, y, s, dir, pose)
  add(c.out, 'ink', p.body)
  add(c.out, 'inkfill', p.head)
  return p.hand
}

/**
 * Wohnblock (板楼) einer Wohnanlage: flacher Riegel mit Balkonreihen, Klimageräte neben manchen Balkonen, aus einigen
 * ragt eine Wäschestange mit Wäsche, auf dem Dach Wassertank und Aufzugshaus
 */
function slabBlock(
  x: number,
  y: number,
  w: number,
  h: number,
  H: number,
  r: () => number,
  pitched = false,
): { body: string; lines: string; balconies: string; ac: string; poles: string; cloth: string; cloth2: string; cap: string } {
  let body = rect(x, y - h, w, h)
  // manche Blöcke tragen ein flaches Ziegeldach (坡屋顶), wie viele Wohnanlagen der 2000er
  const cap = pitched
    ? `M${f(x - H * 0.008)} ${f(y - h)} L${f(x + w * 0.06)} ${f(y - h - H * 0.035)} H${f(x + w * 0.94)} L${f(x + w + H * 0.008)} ${f(y - h)} Z`
    : ''
  let lines = ''
  let balconies = ''
  let ac = ''
  let poles = ''
  let cloth = ''
  let cloth2 = ''
  const fh = H * 0.034
  const cw = H * 0.062
  const cols = Math.max(2, Math.floor((w - cw * 0.4) / cw))
  const pad = (w - cols * cw) / 2
  // Aufzugshaus und Wassertank auf dem Dach
  if (!pitched) body += rect(x + w * (0.2 + r() * 0.5), y - h - fh * 0.8, cw * 0.9, fh * 0.8)
  const tx = x + w * (0.1 + r() * 0.15)
  if (!pitched) body += rect(tx, y - h - fh * 1.1, cw * 0.5, fh * 0.6) + rect(tx + 1, y - h - fh * 0.5, 1.2, fh * 0.5) + rect(tx + cw * 0.5 - 2.2, y - h - fh * 0.5, 1.2, fh * 0.5)
  lines += `M${f(x)} ${f(y - h + 1)} H${f(x + w)}`
  for (let fy = y - h + fh; fy < y - fh * 0.3; fy += fh) {
    for (let k = 0; k < cols; k++) {
      const bx = x + pad + k * cw + cw * 0.18
      // Balkon: Brüstung als helles Feld, darüber das Fenster als Linie
      balconies += rect(bx, fy - fh * 0.42, cw * 0.64, fh * 0.42)
      lines += `M${f(bx + cw * 0.08)} ${f(fy - fh * 0.82)} h${f(cw * 0.48)}`
      const q = r()
      if (q < 0.18) ac += rect(bx + cw * 0.66, fy - fh * 0.55, cw * 0.16, fh * 0.3)
      else if (q < 0.27 && k < cols - 1) {
        // Wäschestange vor dem Balkon, daran zwei, drei Stücke Wäsche
        const py = fy - fh * 0.62
        const px = bx + cw * 0.64
        poles += `M${f(px - cw * 0.1)} ${f(py)} h${f(cw * 0.46)}`
        const n = 2 + Math.floor(r() * 2)
        for (let i = 0; i < n; i++) {
          const cx = px + cw * (0.02 + i * 0.12)
          const piece = rect(cx, py, cw * 0.1, fh * (0.45 + r() * 0.25))
          if ((i + k) % 2) cloth += piece
          else cloth2 += piece
        }
      }
    }
  }
  return { body, lines, balconies, ac, poles, cloth, cloth2, cap }
}

/** Pappel: gerader Stamm, schmale hohe Krone wie ein Tropfen, leicht schief (Pekings Straßenbaum) */
function poplar(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
  const w = h * (0.11 + r() * 0.04)
  const top = { x: x + (r() - 0.5) * w * 0.4, y: y - h }
  const by = y - h * 0.16
  const lean = (r() - 0.5) * w * 0.3
  const trunk = `M${f(x)} ${f(y)} L${f(top.x)} ${f(top.y + h * 0.15)}`
  const crown =
    `M${f(top.x)} ${f(top.y)} C${f(top.x + w * 0.7)} ${f(top.y + h * 0.18)} ${f(x + w * 1.05 + lean)} ${f(y - h * 0.45)} ${f(x + w * 0.55)} ${f(by - h * 0.04)}` +
    ` Q${f(x + w * 0.2)} ${f(by + h * 0.03)} ${f(x)} ${f(by)} Q${f(x - w * 0.25)} ${f(by + h * 0.02)} ${f(x - w * 0.6)} ${f(by - h * 0.06)}` +
    ` C${f(x - w * 1.05 + lean)} ${f(y - h * 0.5)} ${f(top.x - w * 0.6)} ${f(top.y + h * 0.2)} ${f(top.x)} ${f(top.y)} Z`
  return { trunk, crown }
}

/** Gartenpavillon (凉亭): vier Säulen, geschwungenes Dach mit Knauf, Bank darunter */
function gardenPavilion(x: number, y: number, s: number): { posts: string; tiles: string; bench: string } {
  const w = s * 0.8
  const posts = `M${f(x - w * 0.4)} ${f(y)} V${f(y - s * 0.62)} M${f(x - w * 0.14)} ${f(y)} V${f(y - s * 0.62)} M${f(x + w * 0.14)} ${f(y)} V${f(y - s * 0.62)} M${f(x + w * 0.4)} ${f(y)} V${f(y - s * 0.62)}`
  const tiles = roof(x, y - s * 0.6, w * 1.35, s * 0.36) + rect(x - s * 0.015, y - s * 1.04, s * 0.03, s * 0.08)
  const bench = rect(x - w * 0.38, y - s * 0.2, w * 0.76, s * 0.04)
  return { posts, tiles, bench }
}

/** Große rote Trommel auf einem Gestell, mit goldenen Nagelreihen; für Feste und Wettkämpfe */
function bigDrum(x: number, y: number, s: number): { drum: string; gold: string; stand: string } {
  const top = y - s * 0.95
  const drum = `M${f(x - s * 0.3)} ${f(top)} Q${f(x - s * 0.38)} ${f(top + s * 0.25)} ${f(x - s * 0.3)} ${f(top + s * 0.5)} H${f(x + s * 0.3)} Q${f(x + s * 0.38)} ${f(top + s * 0.25)} ${f(x + s * 0.3)} ${f(top)} Z`
  let gold = ''
  for (let k = 0; k < 6; k++) gold += circle(x - s * 0.25 + k * s * 0.1, top + s * 0.05, s * 0.018) + circle(x - s * 0.25 + k * s * 0.1, top + s * 0.45, s * 0.018)
  const stand = `M${f(x - s * 0.26)} ${f(top + s * 0.5)} L${f(x - s * 0.36)} ${f(y)} M${f(x + s * 0.26)} ${f(top + s * 0.5)} L${f(x + s * 0.36)} ${f(y)} M${f(x - s * 0.3)} ${f(top + s * 0.75)} H${f(x + s * 0.3)}`
  return { drum, gold, stand }
}

/** Tor der Wohnanlage: zwei Pfeiler, Pförtnerhäuschen mit Fenster, Schranke mit roten Streifen */
function estateGate(x: number, y: number, h: number): { wall: string; win: string; arm: string; stripes: string } {
  const pw = h * 0.16
  let wall = rect(x, y - h, pw, h) + rect(x - pw * 0.15, y - h - h * 0.06, pw * 1.3, h * 0.06)
  // Häuschen rechts vom Pfeiler, mit flachem Dach
  const hx = x + pw + h * 0.08
  wall += rect(hx, y - h * 0.62, h * 0.5, h * 0.62) + rect(hx - h * 0.05, y - h * 0.68, h * 0.6, h * 0.06)
  const win = rect(hx + h * 0.08, y - h * 0.5, h * 0.34, h * 0.2)
  // Schranke: Pfosten mit Kasten, Arm nach rechts
  const bx = hx + h * 0.62
  wall += rect(bx, y - h * 0.34, h * 0.12, h * 0.34)
  const ay = y - h * 0.28
  const len = h * 1.2
  const arm = rect(bx + h * 0.12, ay, len, h * 0.05)
  let stripes = ''
  for (let k = 0; k < 4; k++) stripes += rect(bx + h * 0.12 + len * (0.12 + k * 0.24), ay, len * 0.1, h * 0.05)
  wall += rect(bx + h * 0.12 + len - h * 0.03, ay, h * 0.03, y - ay)
  return { wall, win, arm, stripes }
}

/** Umzugswagen von der Seite (Führerhaus links), Ladetür hinten offen, davor gestapelte Kartons */
function movingTruck(x: number, y: number, s: number): { box: string; cab: string; win: string; wheels: string; cartons: string; tape: string } {
  const wr = s * 0.1
  const box = rect(x + s * 0.32, y - s * 0.58 - wr, s * 0.9, s * 0.58)
  const cab = `M${f(x)} ${f(y - wr)} V${f(y - s * 0.3 - wr)} L${f(x + s * 0.08)} ${f(y - s * 0.44 - wr)} H${f(x + s * 0.3)} V${f(y - wr)} Z` + rect(x + s * 0.3, y - wr * 2.2, s * 0.92, wr * 1.2)
  const win = `M${f(x + s * 0.05)} ${f(y - s * 0.3 - wr)} L${f(x + s * 0.1)} ${f(y - s * 0.4 - wr)} H${f(x + s * 0.24)} V${f(y - s * 0.3 - wr)} Z`
  const wheels = circle(x + s * 0.16, y - wr, wr) + circle(x + s * 0.9, y - wr, wr) + circle(x + s * 1.08, y - wr, wr)
  // offene Ladetür hinten, Kartons daneben auf dem Boden
  const door = rect(x + s * 1.22, y - s * 0.58 - wr, s * 0.04, s * 0.56)
  let cartons = ''
  let tape = ''
  const cx = x + s * 1.34
  const cw = s * 0.2
  for (const [dx, dy, k] of [
    [0, 0, 1],
    [cw * 1.05, 0, 0.9],
    [cw * 0.45, cw * 0.95, 0.85],
  ] as const) {
    const ww = cw * k
    cartons += rect(cx + dx, y - dy - ww * 0.95, ww, ww * 0.95)
    tape += `M${f(cx + dx + ww * 0.5)} ${f(y - dy - ww * 0.95)} v${f(ww * 0.4)}`
  }
  return { box: box + door, cab, win, wheels, cartons, tape }
}

/** Zwei Figuren tragen ein Sofa zwischen sich */
function sofaCarry(c: Ctx, x: number, s: number) {
  const a = figure(x, c.H * 0.975, s, 1, 'trag')
  const b = figure(x + s * 1.05, c.H * 0.975, s, -1, 'trag')
  add(c.out, 'ink', a.body + b.body)
  add(c.out, 'inkfill', a.head + b.head)
  const y = a.hand.y - s * 0.06
  const x0 = a.hand.x - s * 0.02
  const x1 = b.hand.x + s * 0.02
  // Sitz, Lehne und Armlehnen
  const sofa = rect(x0, y, x1 - x0, s * 0.12) + rect(x0 + s * 0.04, y - s * 0.16, x1 - x0 - s * 0.08, s * 0.16) + rect(x0 - s * 0.02, y - s * 0.08, s * 0.06, s * 0.2) + rect(x1 - s * 0.04, y - s * 0.08, s * 0.06, s * 0.2)
  add(c.out, 'roof', sofa)
}

/** Niedriger Zaun mit Rosen (月季, blüht in Peking im Mai) */
function roseFence(x: number, y: number, w: number, h: number, r: () => number): { fence: string; leaves: string; roses: string } {
  let fence = `M${f(x)} ${f(y - h * 0.7)} H${f(x + w)} M${f(x)} ${f(y - h * 0.3)} H${f(x + w)}`
  for (let px = x; px <= x + w + 0.1; px += w / 4) fence += `M${f(px)} ${f(y)} V${f(y - h)}`
  let leaves = ''
  let roses = ''
  for (let px = x + 4; px < x + w - 2; px += h * 0.35) {
    const ly = y - h * (0.5 + r() * 0.5)
    leaves += `M${f(px)} ${f(y)} Q${f(px - h * 0.2)} ${f(ly)} ${f(px + h * 0.05)} ${f(ly - h * 0.1)} Q${f(px + h * 0.3)} ${f(ly + h * 0.2)} ${f(px + h * 0.1)} ${f(y)} Z`
    if (r() < 0.75) roses += circle(px + (r() - 0.5) * h * 0.2, ly + h * 0.05, h * 0.09)
    if (r() < 0.4) roses += circle(px + h * 0.12, ly + h * 0.3, h * 0.07)
  }
  return { fence, leaves, roses }
}

/** Gläserner Büroturm: `kind` 0 gerade mit Absatz, 1 verjüngt mit Krone, 2 schräges Dach. Pfosten, Spiegelung, Lichter */
function glassTower(
  x: number,
  y: number,
  w: number,
  h: number,
  kind: number,
  r: () => number,
): { body: string; lines: string; shine: string; lit: string } {
  let body = ''
  let lines = ''
  const top = y - h
  let tl = x
  let tr = x + w
  if (kind === 1) {
    tl = x + w * 0.12
    tr = x + w * 0.88
    body += `M${f(x)} ${f(y)} L${f(tl)} ${f(top)} H${f(tr)} L${f(x + w)} ${f(y)} Z`
    // Krone aus schmalen Rippen
    body += `M${f(tl + w * 0.05)} ${f(top)} L${f(tl + w * 0.12)} ${f(top - h * 0.07)} H${f(tr - w * 0.12)} L${f(tr - w * 0.05)} ${f(top)} Z`
  } else if (kind === 2) {
    body += `M${f(x)} ${f(y)} V${f(top + h * 0.06)} L${f(x + w)} ${f(top - h * 0.04)} V${f(y)} Z`
  } else {
    body += rect(x, top, w, h) + rect(x + w * 0.15, top - h * 0.05, w * 0.7, h * 0.05)
  }
  // senkrechte Pfosten
  const n = Math.max(3, Math.round(w / 7))
  for (let i = 1; i < n; i++) {
    const t = i / n
    const xb = x + w * t
    const xt = tl + (tr - tl) * t
    lines += `M${f(xb)} ${f(y)} L${f(xt)} ${f(top + h * 0.04)}`
  }
  // Abendsonne spiegelt sich als schräges Band
  const sy = top + h * (0.2 + r() * 0.3)
  const sh = h * 0.16
  const shine = `M${f(x + w * 0.04)} ${f(sy + sh)} L${f(x + w * 0.96)} ${f(sy)} V${f(sy + sh * 0.45)} L${f(x + w * 0.04)} ${f(sy + sh * 1.45)} Z`
  // erste Lichter in den Büros
  let lit = ''
  for (let fy = top + h * 0.12; fy < y - h * 0.08; fy += h * 0.06)
    for (let i = 0; i < n; i++) if (r() < 0.05) lit += rect(x + (w / n) * i + 1, fy, w / n - 2, h * 0.025)
  return { body, lines, shine, lit }
}

/**
 * Turm mit Schleife wie der CCTV-Sitz im Pekinger Geschäftsviertel: zwei geneigte Türme, unten durch einen Sockel, oben
 * durch einen auskragenden Winkel verbunden; dazu die unregelmäßigen Schrägen der Fassade
 */
function loopTower(x: number, y: number, w: number, h: number): { body: string; lines: string } {
  const lw = w * 0.24
  const base = h * 0.2
  const capH = h * 0.18
  const body =
    rect(x, y - base, w * 0.86, base) +
    // linker Turm neigt nach rechts, rechter nach links
    `M${f(x)} ${f(y - base)} L${f(x + w * 0.1)} ${f(y - h)} H${f(x + w * 0.1 + lw)} L${f(x + lw)} ${f(y - base)} Z` +
    `M${f(x + w * 0.62)} ${f(y - base)} L${f(x + w * 0.72)} ${f(y - h + capH)} H${f(x + w * 0.72 + lw)} L${f(x + w * 0.62 + lw)} ${f(y)} V${f(y - base)} Z` +
    // oberer Winkel ragt über den rechten Turm hinaus
    rect(x + w * 0.1, y - h, w * 0.9, capH)
  let lines = ''
  for (const [a, b] of [
    [0.05, 0.55],
    [0.3, 0.9],
    [0.15, 0.7],
  ])
    lines += `M${f(x + w * a)} ${f(y - h + capH * 0.2)} L${f(x + w * b)} ${f(y - h + capH * 0.85)}`
  lines += `M${f(x + w * 0.04)} ${f(y - base * 0.3)} L${f(x + w * 0.3)} ${f(y - base * 0.9)} M${f(x + w * 0.4)} ${f(y - base * 0.2)} L${f(x + w * 0.8)} ${f(y - base * 0.8)}`
  return { body, lines }
}

/** Turmdrehkran auf einer Baustelle: Gittermast, Ausleger mit Laufkatze, Gegenausleger mit Gewicht, Last am Seil */
function towerCrane(x: number, y: number, h: number, dir = 1): { frame: string; heavy: string; load: string } {
  const mw = h * 0.035
  const top = y - h
  let frame = `M${f(x)} ${f(y)} V${f(top)} M${f(x + mw)} ${f(y)} V${f(top)}`
  for (let yy = y; yy > top + mw; yy -= mw * 1.6) frame += `M${f(x)} ${f(yy)} L${f(x + mw)} ${f(yy - mw * 0.8)} L${f(x)} ${f(yy - mw * 1.6)}`
  const jl = h * 0.75
  const cj = h * 0.25
  const jy = top - mw * 0.2
  const tipX = x + mw / 2 + dir * jl
  frame += `M${f(x + mw / 2 - dir * cj)} ${f(jy)} H${f(tipX)} M${f(x + mw / 2)} ${f(jy - h * 0.12)} L${f(tipX - dir * jl * 0.05)} ${f(jy)} M${f(x + mw / 2)} ${f(jy - h * 0.12)} L${f(x + mw / 2 - dir * cj)} ${f(jy)}`
  for (let k = 1; k < 10; k++) {
    const xx = x + mw / 2 + dir * jl * (k / 10)
    frame += `M${f(xx)} ${f(jy)} l${f(dir * jl * 0.05)} ${f(mw * 0.8)}`
  }
  frame += `M${f(x + mw / 2 - dir * cj * 0.2)} ${f(jy + mw * 0.8)} H${f(tipX)}`
  const heavy = rect(x + mw / 2 - dir * cj - (dir > 0 ? 0 : mw * 2.4), jy, mw * 2.4, mw * 1.6) + rect(x - mw * 0.3, jy, mw * 1.6, mw * 1.6)
  const tx = x + mw / 2 + dir * jl * 0.62
  const ly = jy + h * 0.42
  frame += `M${f(tx)} ${f(jy + mw * 0.8)} V${f(ly)}`
  const load = rect(tx - h * 0.09, ly, h * 0.18, h * 0.025) + `M${f(tx)} ${f(ly)} l${f(-h * 0.06)} ${f(0)}`
  return { frame, heavy, load }
}

/** Figur mit Aktentasche */
function commuter(c: Ctx, x: number, s: number, dir: number) {
  const hand = person(c, x, s, dir, 'geh')
  add(c.out, 'roof', rect(hand.x - s * 0.1, hand.y, s * 0.22, s * 0.16) + `M${f(hand.x - s * 0.04)} ${f(hand.y)} v${f(-s * 0.04)} h${f(s * 0.1)} v${f(s * 0.04)}`)
}

/** Pflanzkasten mit drei rund geschnittenen Büschen */
function planter(x: number, y: number, w: number, h: number): { box: string; bush: string } {
  const box = rect(x, y - h, w, h)
  let bush = ''
  for (let k = 0; k < 3; k++) bush += circle(x + w * (0.2 + k * 0.3), y - h - h * 0.35, h * 0.5)
  return { box, bush }
}

/** Bushaltestelle: Dach auf zwei Stützen, Rückwand mit Werbetafel, Schild */
function busStop(x: number, y: number, h: number): { frame: string; panel: string; sign: string } {
  const w = h * 1.5
  const frame = `M${f(x)} ${f(y)} V${f(y - h)} M${f(x + w)} ${f(y)} V${f(y - h)} M${f(x - h * 0.1)} ${f(y - h)} H${f(x + w + h * 0.1)} M${f(x + w + h * 0.5)} ${f(y)} V${f(y - h * 1.15)}`
  const panel = rect(x + h * 0.1, y - h * 0.85, w * 0.55, h * 0.55)
  const sign = rect(x + w + h * 0.36, y - h * 1.38, h * 0.28, h * 0.24)
  return { frame, panel, sign }
}

/**
 * Krankenhaus: breiter Bau mit Fensterbändern und Dachgarten, höherer Bettenturm mit Treppenhaus, Brücke dazwischen,
 * ein zweiter Flügel, Vordach am Eingang
 */
function hospital(x: number, y: number, w: number, H: number): { body: string; lines: string; glass: string; garden: string } {
  const lowH = H * 0.14
  const towerW = w * 0.24
  const towerH = H * 0.3
  const tx = x + w * 0.5
  let body = rect(x, y - lowH, w * 0.42, lowH) + rect(tx, y - towerH, towerW, towerH)
  // Treppenhaus am Turm, Technik auf dem Dach
  body += rect(tx - towerW * 0.12, y - towerH * 0.92, towerW * 0.12, towerH * 0.92) + rect(tx + towerW * 0.3, y - towerH - H * 0.022, towerW * 0.3, H * 0.022)
  // Brücke zwischen den Bauten
  body += rect(x + w * 0.42, y - lowH * 0.7, tx - towerW * 0.12 - x - w * 0.42, lowH * 0.16)
  // zweiter, niedriger Flügel rechts
  const wx = tx + towerW + w * 0.02
  body += rect(wx, y - H * 0.18, w - (wx - x), H * 0.18)
  // Vordach am Eingang auf schlanken Stützen
  const ex = x + w * 0.14
  body += rect(ex, y - lowH * 0.32, w * 0.16, lowH * 0.06)
  const lines = `M${f(ex + 2)} ${f(y)} V${f(y - lowH * 0.26)} M${f(ex + w * 0.16 - 2)} ${f(y)} V${f(y - lowH * 0.26)}`
  let glass = ''
  for (let fy = y - lowH + H * 0.025; fy < y - lowH * 0.4; fy += H * 0.03) glass += rect(x + w * 0.02, fy, w * 0.38, H * 0.011)
  for (let fy = y - towerH + H * 0.025; fy < y - H * 0.02; fy += H * 0.026) glass += rect(tx + towerW * 0.08, fy, towerW * 0.84, H * 0.01)
  for (let fy = y - H * 0.18 + H * 0.025; fy < y - H * 0.04; fy += H * 0.032) glass += rect(wx + w * 0.015, fy, w - (wx - x) - w * 0.03, H * 0.011)
  // Dachgarten auf dem niedrigen Bau: kleine runde Bäume und Geländer
  let garden = ''
  for (let gx = x + w * 0.04; gx < x + w * 0.4; gx += w * 0.06) garden += circle(gx, y - lowH - H * 0.014, H * 0.014)
  return { body, lines: lines + `M${f(x)} ${f(y - lowH - H * 0.006)} H${f(x + w * 0.42)}`, glass, garden }
}

/** Großer runder Baum (国槐, Schnurbaum): kurzer Stamm, breite Wolkenkrone aus Bögen; mit weißen Blütenrispen im Juni */
function scholarTree(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; flowers: string; branch: Pt } {
  const w = h * (0.55 + r() * 0.15)
  const cy = y - h * 0.62
  const trunk = `M${f(x - h * 0.03)} ${f(y)} C${f(x - h * 0.02)} ${f(y - h * 0.25)} ${f(x + h * 0.03)} ${f(y - h * 0.35)} ${f(x)} ${f(cy)} M${f(x + h * 0.01)} ${f(y - h * 0.38)} Q${f(x + w * 0.3)} ${f(y - h * 0.42)} ${f(x + w * 0.52)} ${f(y - h * 0.44)}`
  let crown = `M${f(x - w)} ${f(cy + h * 0.12)}`
  const n = 7
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI * (1 - i / n)
    const a1 = Math.PI * (1 - (i + 1) / n)
    const x1 = x + Math.cos(a1) * w
    const y1 = cy + h * 0.12 - Math.sin(a1) * h * 0.42
    const am = (a0 + a1) / 2
    const bulge = 1.18 + r() * 0.1
    crown += ` Q${f(x + Math.cos(am) * w * bulge)} ${f(cy + h * 0.12 - Math.sin(am) * h * 0.42 * bulge)} ${f(x1)} ${f(y1)}`
  }
  crown += ` Q${f(x)} ${f(cy + h * 0.3)} ${f(x - w)} ${f(cy + h * 0.12)} Z`
  let flowers = ''
  for (let i = 0; i < 14; i++) {
    const a = Math.PI * (0.1 + r() * 0.8)
    const rr = 0.5 + r() * 0.45
    flowers += circle(x + Math.cos(a) * w * rr, cy + h * 0.1 - Math.sin(a) * h * 0.4 * rr, h * 0.018)
  }
  return { trunk, crown, flowers, branch: { x: x + w * 0.52, y: y - h * 0.44 } }
}

/** Granatapfelbaum (石榴, blüht im Juni rot): buschig aus mehreren Stämmen, kleine Blätter, rote Blüten */
function pomegranate(x: number, y: number, h: number, r: () => number): { stems: string; leaves: string; flowers: string } {
  let stems = ''
  let leaves = ''
  let flowers = ''
  for (const k of [-1, 0, 1]) {
    const tx = x + k * h * 0.22
    const ty = y - h * (0.75 + r() * 0.2)
    stems += `M${f(x + k * h * 0.03)} ${f(y)} Q${f(x + k * h * 0.1)} ${f(y - h * 0.4)} ${f(tx)} ${f(ty)}`
    for (let i = 0; i < 6; i++) {
      const lx = tx + (r() - 0.5) * h * 0.4
      const ly = ty + r() * h * 0.4
      leaves += `M${f(lx)} ${f(ly)} q${f(h * 0.05)} ${f(-h * 0.05)} ${f(h * 0.1)} 0 q${f(-h * 0.05)} ${f(h * 0.05)} ${f(-h * 0.1)} 0 Z`
      if (r() < 0.45) flowers += `M${f(lx + h * 0.02)} ${f(ly - h * 0.01)} l${f(h * 0.025)} ${f(-h * 0.06)} l${f(h * 0.025)} ${f(h * 0.06)} Z`
    }
  }
  return { stems, leaves, flowers }
}

/** Vogelkäfig an einem Haken (alte Pekinger hängen ihre Vögel morgens in die Bäume) */
function birdcage(x: number, y: number, s: number): { cage: string; bird: string } {
  const top = y + s * 0.3
  let cage = `M${f(x)} ${f(y)} V${f(top)} M${f(x - s * 0.3)} ${f(top + s * 0.25)} Q${f(x)} ${f(top - s * 0.15)} ${f(x + s * 0.3)} ${f(top + s * 0.25)}`
  for (const k of [-0.3, -0.12, 0.06, 0.24]) cage += `M${f(x + s * k)} ${f(top + s * 0.2)} V${f(top + s * 0.85)}`
  cage += `M${f(x - s * 0.32)} ${f(top + s * 0.85)} H${f(x + s * 0.32)}`
  const bird = `M${f(x - s * 0.08)} ${f(top + s * 0.55)} a${f(s * 0.08)} ${f(s * 0.06)} 0 1 0 ${f(s * 0.16)} 0 a${f(s * 0.08)} ${f(s * 0.06)} 0 1 0 ${f(-s * 0.16)} 0 Z`
  return { cage, bird }
}

/** Parkbank von der Seite */
function bench(x: number, y: number, w: number, h: number): string {
  return `M${f(x)} ${f(y)} V${f(y - h * 0.5)} H${f(x + w)} V${f(y)} M${f(x + w * 0.05)} ${f(y - h * 0.5)} V${f(y - h)} H${f(x + w * 0.95)} V${f(y - h * 0.5)}`
}

/** Rollstuhl, Räder als Kreise; Griffe hinten bei (x + dir·…) */
function wheelchair(x: number, y: number, s: number, dir = 1): { frame: string; wheels: string; grip: Pt } {
  const d = dir
  const R = s * 0.22
  const wheels = circle(x, y - R, R) + circle(x + d * s * 0.32, y - s * 0.05, s * 0.05)
  const seatY = y - s * 0.4
  const frame = `M${f(x - d * s * 0.12)} ${f(y - s * 0.72)} L${f(x - d * s * 0.08)} ${f(seatY)} H${f(x + d * s * 0.26)} L${f(x + d * s * 0.32)} ${f(y - s * 0.1)} M${f(x - d * s * 0.12)} ${f(y - s * 0.72)} l${f(-d * s * 0.1)} 0`
  return { frame, wheels, grip: { x: x - d * s * 0.22, y: y - s * 0.72 } }
}

/** Obststand: Tisch mit Körben, Bananen und Äpfeln, Schirm darüber */
function fruitStand(x: number, y: number, s: number): { frame: string; basket: string; bananas: string; apples: string; shade: string } {
  const ty = y - s * 0.4
  const frame = `M${f(x)} ${f(y)} V${f(ty)} H${f(x + s)} V${f(y)} M${f(x + s * 0.5)} ${f(ty)} V${f(y - s * 1.05)}`
  const basket = rect(x + s * 0.06, ty - s * 0.12, s * 0.38, s * 0.12) + rect(x + s * 0.56, ty - s * 0.12, s * 0.38, s * 0.12)
  let bananas = ''
  for (let k = 0; k < 3; k++) {
    const bx = x + s * (0.1 + k * 0.1)
    bananas += `M${f(bx)} ${f(ty - s * 0.12)} q${f(s * 0.06)} ${f(-s * 0.16)} ${f(s * 0.18)} ${f(-s * 0.16)} q${f(-s * 0.1)} ${f(s * 0.06)} ${f(-s * 0.14)} ${f(s * 0.16)} Z`
  }
  let apples = ''
  for (let k = 0; k < 4; k++) apples += circle(x + s * (0.62 + k * 0.08), ty - s * 0.16, s * 0.045)
  const shade = `M${f(x - s * 0.15)} ${f(y - s * 0.95)} Q${f(x + s * 0.5)} ${f(y - s * 1.25)} ${f(x + s * 1.15)} ${f(y - s * 0.95)} Z`
  return { frame, basket, bananas, apples, shade }
}

/** Haus mit Ziegeldach, etwa in den Dörfern an der Küste von Shandong: helle Mauer, graues Dach mit geschwungenen Traufen, manchmal zwei Stockwerke */
function tileHouse(x: number, y: number, w: number, h: number, kind: number): { wall: string; tiles: string; win: string } {
  let wall = rect(x, y - h, w, h)
  let tiles = ''
  if (kind > 0.72) {
    wall += rect(x + w * 0.16, y - h * 1.75, w * 0.68, h * 0.8)
    tiles += roof(x + w / 2, y - h + h * 0.04, w * 1.28, h * 0.34) + roof(x + w / 2, y - h * 1.75 + h * 0.04, w * 0.96, h * 0.42)
  } else tiles += roof(x + w / 2, y - h + h * 0.04, w * 1.3, h * 0.46)
  const win = rect(x + w * 0.18, y - h * 0.66, w * 0.2, h * 0.26) + rect(x + w * 0.6, y - h * 0.66, w * 0.2, h * 0.26)
  return { wall, tiles, win }
}

/** Kleiner Tempel am Fuß der Felsen: rote Halle mit grauem Dach, davor eine rote Mauer mit Ziegelkappe */
function shoreTemple(cx: number, y: number, w: number): { red: string; tiles: string } {
  const h = w * 0.5
  const red = rect(cx - w / 2, y - h, w, h) + rect(cx - w * 1.5, y - h * 0.34, w * 3, h * 0.34)
  const tiles =
    roof(cx, y - h + h * 0.05, w * 1.4, h * 0.62) +
    `M${f(cx - w * 1.56)} ${f(y - h * 0.34)} H${f(cx + w * 1.56)} L${f(cx + w * 1.5)} ${f(y - h * 0.44)} H${f(cx - w * 1.5)} Z`
  return { red, tiles }
}

/** Trockengestell am Strand: zwei Pfosten mit Leine, daran hängen Tintenfische und Fische zum Trocknen */
function dryingRack(x: number, y: number, w: number, h: number): { posts: string; hang: string } {
  const top = y - h
  let posts = `M${f(x)} ${f(y)} V${f(top - h * 0.08)} M${f(x + w)} ${f(y)} V${f(top - h * 0.08)} M${f(x - h * 0.03)} ${f(top)} H${f(x + w + h * 0.03)}`
  let hang = ''
  const n = Math.max(4, Math.round(w / (h * 0.17)))
  for (let i = 1; i < n; i++) {
    const cx = x + (w * i) / n
    if (i % 2) {
      // Tintenfisch: Mantel an der Leine, Arme nach unten
      hang += `M${f(cx - h * 0.04)} ${f(top)} Q${f(cx)} ${f(top + h * 0.34)} ${f(cx + h * 0.04)} ${f(top)} Z`
      for (const dx of [-0.025, 0, 0.025]) posts += `M${f(cx + dx * h)} ${f(top + h * 0.26)} q${f(dx * h * 0.6)} ${f(h * 0.08)} 0 ${f(h * 0.16)}`
    } else {
      // Fisch am Schwanz aufgehängt, Kopf unten
      hang += `M${f(cx)} ${f(top)} l${f(-h * 0.035)} ${f(h * 0.05)} Q${f(cx - h * 0.055)} ${f(top + h * 0.2)} ${f(cx)} ${f(top + h * 0.28)} Q${f(cx + h * 0.055)} ${f(top + h * 0.2)} ${f(cx + h * 0.035)} ${f(top + h * 0.05)} Z`
    }
  }
  return { posts, hang }
}

/** Langer Steg aufs Meer mit achteckigem Pavillon in zwei Stockwerken an der Spitze (Qingdaos Zhanqiao mit Huilan-Pavillon) */
function longPier(x0: number, x1: number, y: number, H: number): { deck: string; posts: string; hall: string; roofs: string } {
  const deck = rect(x0, y - H * 0.012, x1 - x0, H * 0.012)
  let posts = `M${f(x0)} ${f(y - H * 0.03)} H${f(x1 - H * 0.12)}`
  for (let x = x0 + 10; x < x1; x += 18) posts += `M${f(x)} ${f(y)} v${f(H * 0.025)} M${f(x)} ${f(y - H * 0.012)} v${f(-H * 0.018)}`
  const cx = x1 - H * 0.05
  const w = H * 0.12
  const hall = rect(cx - w * 0.5, y - H * 0.05, w, H * 0.038) + rect(cx - w * 0.28, y - H * 0.1, w * 0.56, H * 0.032) + rect(cx - w * 0.62, y - H * 0.014, w * 1.24, H * 0.004)
  const roofs = roof(cx, y - H * 0.048, w * 1.35, H * 0.028) + roof(cx, y - H * 0.098, w * 0.85, H * 0.034) + rect(cx - 0.6, y - H * 0.14, 1.2, H * 0.012)
  return { deck, posts, hall, roofs }
}

/** Dschunke der Fischer: Rumpf mit hohem Heck, Hauptsegel und Vorsegel mit Latten */
function junk(x: number, y: number, s: number, dir = 1): { hull: string; sail: string; battens: string; mast: string } {
  const P = (dx: number, dy: number) => `${f(x + dir * dx * s)} ${f(y + dy * s)}`
  const hull =
    `M${P(-0.6, -0.32)} L${P(-0.44, -0.14)} L${P(0.5, -0.14)} L${P(0.64, -0.26)}` +
    ` Q${P(0.52, 0)} ${P(0.3, 0)} L${P(-0.36, 0)} Q${P(-0.5, -0.06)} ${P(-0.6, -0.32)} Z`
  const mast = `M${P(0, -0.14)} L${P(0, -1.12)} M${P(0.4, -0.14)} L${P(0.4, -0.74)}`
  const sail =
    `M${P(0.08, -1.06)} L${P(-0.4, -0.94)} Q${P(-0.54, -0.58)} ${P(-0.44, -0.22)} L${P(0.1, -0.22)} Z` +
    `M${P(0.5, -0.7)} L${P(0.22, -0.64)} Q${P(0.15, -0.42)} ${P(0.22, -0.2)} L${P(0.52, -0.2)} Z`
  let battens = ''
  for (let k = 1; k < 6; k++) {
    const t = k / 6
    const back = -0.4 - 0.08 * Math.sin(Math.PI * t) - 0.04 * t
    battens += `M${P(0.09, -1.06 + t * 0.84)} L${P(back, -0.94 + t * 0.72)}`
  }
  for (let k = 1; k < 4; k++) {
    const t = k / 4
    battens += `M${P(0.51, -0.7 + t * 0.5)} L${P(0.22 - 0.05 * Math.sin(Math.PI * t), -0.64 + t * 0.44)}`
  }
  return { hull, sail, battens, mast }
}

/** Ausflugsboot: Rumpf, Deck mit Kajüte und Fenstern, Fähnchen */
function tourBoat(x: number, y: number, s: number): { hull: string; cabin: string; win: string; flag: string } {
  const hull = `M${f(x - s * 0.5)} ${f(y - s * 0.16)} H${f(x + s * 0.56)} L${f(x + s * 0.44)} ${f(y)} H${f(x - s * 0.44)} Z`
  const cabin = rect(x - s * 0.34, y - s * 0.34, s * 0.62, s * 0.18) + rect(x - s * 0.2, y - s * 0.44, s * 0.3, s * 0.1)
  let win = ''
  for (let k = 0; k < 5; k++) win += rect(x - s * 0.3 + k * s * 0.11, y - s * 0.3, s * 0.07, s * 0.07)
  const flag = `M${f(x - s * 0.06)} ${f(y - s * 0.44)} V${f(y - s * 0.62)}` + ` M${f(x - s * 0.06)} ${f(y - s * 0.62)} l${f(s * 0.12)} ${f(s * 0.04)} l${f(-s * 0.12)} ${f(s * 0.04)}`
  return { hull, cabin, win, flag }
}

/** Möwe im Flug */
function gull(x: number, y: number, s: number): string {
  return `M${f(x - s)} ${f(y)} Q${f(x - s * 0.5)} ${f(y - s * 0.5)} ${f(x)} ${f(y)} Q${f(x + s * 0.5)} ${f(y - s * 0.5)} ${f(x + s)} ${f(y)}`
}

/** Sonnenschirm am Strand: Stange im Sand, Schirm in Bahnen abwechselnd rot und weiß */
function beachUmbrella(x: number, y: number, h: number, tilt: number): { pole: string; red: string; white: string } {
  const top = { x: x + tilt * h * 0.2, y: y - h }
  const pole = `M${f(x)} ${f(y)} L${f(top.x)} ${f(top.y)}`
  const w = h * 0.7
  let red = ''
  let white = ''
  const n = 6
  for (let i = 0; i < n; i++) {
    const a = top.x - w / 2 + (w * i) / n
    const b = a + w / n
    const seg = `M${f(top.x)} ${f(top.y - h * 0.08)} L${f(a)} ${f(top.y + h * 0.12)} Q${f((a + b) / 2)} ${f(top.y + h * 0.06)} ${f(b)} ${f(top.y + h * 0.12)} Z`
    if (i % 2) white += seg
    else red += seg
  }
  return { pole, red, white }
}

/** Felsen an der Küste mit Gischt */
function coastRock(x: number, y: number, w: number, h: number): { rock: string; foam: string } {
  const rock = `M${f(x)} ${f(y)} L${f(x + w * 0.1)} ${f(y - h * 0.6)} L${f(x + w * 0.3)} ${f(y - h)} L${f(x + w * 0.55)} ${f(y - h * 0.8)} L${f(x + w * 0.7)} ${f(y - h * 0.9)} L${f(x + w)} ${f(y)} Z`
  const foam = `M${f(x + w * 0.9)} ${f(y - h * 0.15)} q${f(w * 0.1)} ${f(-h * 0.2)} ${f(w * 0.2)} ${f(-h * 0.05)} M${f(x + w)} ${f(y - h * 0.05)} q${f(w * 0.15)} ${f(-h * 0.1)} ${f(w * 0.3)} 0 M${f(x - w * 0.1)} ${f(y - h * 0.05)} q${f(w * 0.08)} ${f(-h * 0.15)} ${f(w * 0.16)} 0`
  return { rock, foam }
}

/**
 * Festsaal eines Hotels: zweistöckiger Bau mit hohen Fenstern, Gesims und Mittelteil; unter dem Gesims rote Stoffbögen,
 * je zwischen zwei Pfeilern befestigt, mit Schleife an jedem Pfeiler; Vordach über dem Eingang
 */
function banquetHall(x: number, y: number, w: number, h: number): { body: string; win: string; cornice: string; swags: string; bows: string } {
  const mid = { x: x + w * 0.36, w: w * 0.28 }
  let body = rect(x, y - h, w, h) + rect(mid.x, y - h * 1.22, mid.w, h * 0.22)
  body += rect(mid.x + mid.w * 0.15, y - h * 0.4, mid.w * 0.7, h * 0.06)
  let win = ''
  const n = Math.max(6, Math.round(w / (h * 0.32)))
  const bay = w / n
  for (let i = 0; i < n; i++) {
    const wx = x + bay * i + bay * 0.22
    const ww = bay * 0.56
    if (wx + ww > mid.x + mid.w * 0.15 && wx < mid.x + mid.w * 0.85) continue
    win += rect(wx, y - h * 0.82, ww, h * 0.28) + rect(wx, y - h * 0.42, ww, h * 0.34)
  }
  // Eingang im Mittelteil: Glastür
  win += rect(mid.x + mid.w * 0.3, y - h * 0.34, mid.w * 0.4, h * 0.34)
  const cornice = rect(x - w * 0.015, y - h - h * 0.05, w * 1.03, h * 0.05) + roof(mid.x + mid.w / 2, y - h * 1.2, mid.w * 1.3, h * 0.36)
  let swags = ''
  let bows = ''
  const sy = y - h * 0.94
  for (let i = 0; i < n; i++) {
    const a = x + bay * i
    const b = a + bay
    if (b > mid.x && a < mid.x + mid.w) continue
    swags += `M${f(a)} ${f(sy)} Q${f((a + b) / 2)} ${f(sy + h * 0.14)} ${f(b)} ${f(sy)} Q${f((a + b) / 2)} ${f(sy + h * 0.08)} ${f(a)} ${f(sy)} Z`
    bows += circle(a, sy, h * 0.025) + circle(b, sy, h * 0.025)
    if (i % 3 === 1) {
      const l = hangLantern(b, sy, h * 0.15)
      swags += l.red
      bows += l.gold
    }
  }
  // am Eingang zwei große Laternen unter dem Gesims, daneben rote Spruchbänder
  for (const lx of [mid.x + mid.w * 0.18, mid.x + mid.w * 0.82]) {
    const l = hangLantern(lx, y - h * 1.0, h * 0.26)
    swags += l.red
    bows += l.gold
  }
  swags += rect(mid.x + mid.w * 0.18, y - h * 0.42, mid.w * 0.07, h * 0.4) + rect(mid.x + mid.w * 0.75, y - h * 0.42, mid.w * 0.07, h * 0.4)
  return { body, win, cornice, swags, bows }
}

/**
 * Roter aufblasbarer Hochzeitsbogen (充气拱门), wie er in China vor jedem Festsaal steht: dicker roter Bogen auf goldenen
 * Sockeln, goldene Tafel am Scheitel, goldene Kugeln entlang des Bogens
 */
function redArch(cx: number, y: number, w: number, h: number): { red: string; gold: string; base: string } {
  const t = w * 0.11
  const a = w / 2
  const sh = h * 0.5
  const red =
    `M${f(cx - a)} ${f(y)} V${f(y - sh)} A${f(a)} ${f(h - sh)} 0 0 1 ${f(cx + a)} ${f(y - sh)} V${f(y)} H${f(cx + a - t)} V${f(y - sh)}` +
    ` A${f(a - t)} ${f(h - sh - t)} 0 0 0 ${f(cx - a + t)} ${f(y - sh)} V${f(y)} Z`
  let gold = rect(cx - w * 0.16, y - h - h * 0.05, w * 0.32, h * 0.13)
  for (let i = 1; i < 8; i++) {
    const ang = Math.PI * (1 - i / 8)
    gold += circle(cx + Math.cos(ang) * (a - t / 2), y - sh - Math.sin(ang) * (h - sh - t / 2), t * 0.2)
  }
  const base = rect(cx - a - t * 0.2, y - h * 0.16, t * 1.4, h * 0.16) + rect(cx + a - t * 1.2, y - h * 0.16, t * 1.4, h * 0.16)
  return { red, gold, base }
}

/** Rote Laterne an einer Schnur unter einer Traufe oder einem Gesims (oben bei y): Körper rot, Kappen und Quaste gold */
function hangLantern(cx: number, y: number, s: number): { red: string; gold: string } {
  const top = y + s * 0.35
  const red = rect(cx - s * 0.02, y, s * 0.04, s * 0.35) + `M${f(cx - s * 0.4)} ${f(top + s * 0.38)} a${f(s * 0.4)} ${f(s * 0.36)} 0 1 0 ${f(s * 0.8)} 0 a${f(s * 0.4)} ${f(s * 0.36)} 0 1 0 ${f(-s * 0.8)} 0 Z`
  const gold = rect(cx - s * 0.2, top, s * 0.4, s * 0.06) + rect(cx - s * 0.2, top + s * 0.7, s * 0.4, s * 0.06) + rect(cx - s * 0.03, top + s * 0.76, s * 0.06, s * 0.3)
  return { red, gold }
}

/**
 * Kreppmyrte (紫薇, blüht im August): mehrere glatte Stämme wie eine Vase, Krone als Kuppel aus Laub, darauf und darüber
 * rundliche rosa Blütenrispen
 */
function crapeMyrtle(x: number, y: number, h: number, r: () => number): { stems: string; leaves: string; panicles: string; perch: Pt } {
  let stems = ''
  const w = h * 0.42
  const cy = y - h * 0.68
  for (const k of [-0.7, -0.25, 0.2, 0.65]) {
    const tx = x + k * w * 0.8
    stems += `M${f(x + k * h * 0.03)} ${f(y)} C${f(x + k * h * 0.04)} ${f(y - h * 0.25)} ${f(tx - k * w * 0.3)} ${f(y - h * 0.4)} ${f(tx)} ${f(cy + h * 0.1)}`
  }
  // Laub in Ballen, unten nicht gerade abgeschnitten
  let leaves = ''
  for (const [dx, dy, k] of [
    [-0.55, 0.04, 0.5],
    [0.55, 0.06, 0.48],
    [0, -0.08, 0.62],
    [-0.25, 0.1, 0.45],
    [0.28, 0.12, 0.44],
  ] as const)
    leaves += `M${f(x + dx * w - w * k)} ${f(cy + dy * h)} a${f(w * k)} ${f(h * k * 0.32)} 0 1 0 ${f(w * k * 2)} 0 a${f(w * k)} ${f(h * k * 0.32)} 0 1 0 ${f(-w * k * 2)} 0 Z`
  let panicles = ''
  const n = 15 + Math.floor(r() * 5)
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.04 + (0.92 * i) / (n - 1)) + (r() - 0.5) * 0.2
    const rr = 0.45 + r() * 0.55
    const px = x - Math.cos(a) * w * rr
    const py = cy + h * 0.02 - Math.sin(a) * h * 0.26 * rr
    const ph = h * (0.065 + r() * 0.04)
    const pw = ph * 0.5
    panicles += `M${f(px - pw)} ${f(py + ph * 0.25)} Q${f(px - pw * 1.1)} ${f(py - ph * 0.4)} ${f(px)} ${f(py - ph * 0.75)} Q${f(px + pw * 1.1)} ${f(py - ph * 0.4)} ${f(px + pw)} ${f(py + ph * 0.25)} Q${f(px)} ${f(py + ph * 0.45)} ${f(px - pw)} ${f(py + ph * 0.25)} Z`
  }
  // ein waagrechter Ast unter der Krone, auf dem Elstern sitzen können
  const perch = { x: x + w * 1.25, y: y - h * 0.42 }
  stems += `M${f(x + h * 0.02)} ${f(y - h * 0.3)} Q${f(x + w * 0.6)} ${f(y - h * 0.4)} ${f(perch.x)} ${f(perch.y)}`
  return { stems, leaves, panicles, perch }
}

/** Elster (喜鹊, „Glücksvogel“) auf einem Ast sitzend, Füße bei (x, y): schwarzer Körper, weißer Bauch, langer Schwanz schräg nach unten */
function magpie(x: number, y: number, s: number, dir = 1): { body: string; belly: string } {
  const d = dir
  const P = (a: number, b: number) => `${f(x + d * s * a)} ${f(y + s * b)}`
  const body =
    `M${P(0.36, -0.62)} L${P(0.5, -0.58)} L${P(0.36, -0.52)}` +
    ` Q${P(0.34, -0.3)} ${P(0.14, -0.1)} Q${P(-0.02, 0)} ${P(-0.16, -0.06)}` +
    ` L${P(-0.78, 0.36)} L${P(-0.7, 0.42)} L${P(-0.1, 0.02)}` +
    ` Q${P(-0.32, -0.14)} ${P(-0.12, -0.4)} Q${P(0.02, -0.66)} ${P(0.2, -0.7)} Q${P(0.32, -0.72)} ${P(0.36, -0.62)} Z` +
    `M${P(0.02, -0.02)} L${P(0.04, 0.06)} M${P(0.1, -0.04)} L${P(0.12, 0.06)}`
  const belly =
    `M${P(0.3, -0.42)} Q${P(0.28, -0.2)} ${P(0.12, -0.1)} Q${P(0.08, -0.25)} ${P(0.3, -0.42)} Z` +
    `M${P(-0.14, -0.32)} Q${P(0.02, -0.34)} ${P(0.08, -0.26)} Q${P(-0.04, -0.22)} ${P(-0.14, -0.32)} Z`
  return { body, belly }
}

/** Mandarinente (鸳鸯, Sinnbild eines Paars) auf dem Wasser: Körper, Kopf mit Haube, orange Segelfeder */
function mandarinDuck(x: number, y: number, s: number, dir = 1): { body: string; color: string; gold: string } {
  const d = dir
  const body =
    `M${f(x - d * s * 0.5)} ${f(y - s * 0.12)} Q${f(x - d * s * 0.2)} ${f(y + s * 0.1)} ${f(x + d * s * 0.32)} ${f(y - s * 0.05)} Q${f(x + d * s * 0.4)} ${f(y - s * 0.3)} ${f(x + d * s * 0.32)} ${f(y - s * 0.48)}` +
    ` Q${f(x + d * s * 0.42)} ${f(y - s * 0.66)} ${f(x + d * s * 0.56)} ${f(y - s * 0.5)} L${f(x + d * s * 0.7)} ${f(y - s * 0.46)} L${f(x + d * s * 0.52)} ${f(y - s * 0.42)} Q${f(x + d * s * 0.3)} ${f(y - s * 0.25)} ${f(x - d * s * 0.2)} ${f(y - s * 0.22)} Z`
  const color = `M${f(x + d * s * 0.36)} ${f(y - s * 0.58)} Q${f(x + d * s * 0.2)} ${f(y - s * 0.62)} ${f(x + d * s * 0.12)} ${f(y - s * 0.48)} Q${f(x + d * s * 0.28)} ${f(y - s * 0.5)} ${f(x + d * s * 0.36)} ${f(y - s * 0.58)} Z`
  const gold = `M${f(x - d * s * 0.05)} ${f(y - s * 0.2)} Q${f(x)} ${f(y - s * 0.46)} ${f(x + d * s * 0.12)} ${f(y - s * 0.36)} Q${f(x + d * s * 0.08)} ${f(y - s * 0.22)} ${f(x - d * s * 0.05)} ${f(y - s * 0.2)} Z`
  return { body, color, gold }
}

/** Hochzeitsauto: Limousine mit Blumenherz auf der Haube und Bändern */
function weddingCar(x: number, y: number, s: number): { body: string; win: string; wheels: string; flowers: string; ribbons: string } {
  const wr = s * 0.09
  const body =
    `M${f(x)} ${f(y - wr)} V${f(y - s * 0.24)} Q${f(x + s * 0.02)} ${f(y - s * 0.3)} ${f(x + s * 0.12)} ${f(y - s * 0.3)} L${f(x + s * 0.3)} ${f(y - s * 0.32)}` +
    ` L${f(x + s * 0.42)} ${f(y - s * 0.46)} H${f(x + s * 0.72)} L${f(x + s * 0.84)} ${f(y - s * 0.32)} L${f(x + s * 1.0)} ${f(y - s * 0.28)} Q${f(x + s * 1.06)} ${f(y - s * 0.26)} ${f(x + s * 1.06)} ${f(y - s * 0.2)} V${f(y - wr)} Z`
  const win = `M${f(x + s * 0.34)} ${f(y - s * 0.33)} L${f(x + s * 0.44)} ${f(y - s * 0.43)} H${f(x + s * 0.56)} V${f(y - s * 0.33)} Z M${f(x + s * 0.6)} ${f(y - s * 0.33)} V${f(y - s * 0.43)} H${f(x + s * 0.7)} L${f(x + s * 0.79)} ${f(y - s * 0.33)} Z`
  const wheels = circle(x + s * 0.22, y - wr, wr) + circle(x + s * 0.86, y - wr, wr)
  // Herz aus Blumen auf der Motorhaube (vorn rechts)
  const hx = x + s * 0.94
  const hy = y - s * 0.36
  const hs = s * 0.08
  const flowers = `M${f(hx)} ${f(hy + hs)} C${f(hx - hs * 1.6)} ${f(hy)} ${f(hx - hs * 0.8)} ${f(hy - hs * 1.2)} ${f(hx)} ${f(hy - hs * 0.4)} C${f(hx + hs * 0.8)} ${f(hy - hs * 1.2)} ${f(hx + hs * 1.6)} ${f(hy)} ${f(hx)} ${f(hy + hs)} Z`
  const ribbons = `M${f(hx)} ${f(hy + hs * 0.6)} Q${f(x + s * 0.75)} ${f(y - s * 0.22)} ${f(x + s * 0.6)} ${f(y - s * 0.32)} M${f(hx)} ${f(hy + hs * 0.6)} Q${f(x + s * 1.0)} ${f(y - s * 0.2)} ${f(x + s * 1.06)} ${f(y - s * 0.22)}`
  return { body, win, wheels, flowers, ribbons }
}

/** Brautpaar: Braut im roten Qipao, Bräutigam im dunklen Anzug, Hand in Hand */
function couple(c: Ctx, x: number, s: number) {
  const y = c.H * 0.975
  const g = figure(x, y, s, 1, 'steh')
  add(c.out, 'ink', g.body)
  add(c.out, 'inkfill', g.head + `M${f(x - s * 0.1)} ${f(y - s * 0.5)} L${f(x - s * 0.06)} ${f(y - s * 0.9)} H${f(x + s * 0.12)} L${f(x + s * 0.12)} ${f(y - s * 0.5)} Z`)
  const bx = x + s * 0.34
  const b = figure(bx, y, s * 0.94, -1, 'steh')
  add(c.out, 'ink', b.body + `M${f(x + s * 0.18)} ${f(y - s * 0.48)} L${f(bx - s * 0.16)} ${f(y - s * 0.48)}`)
  add(c.out, 'inkfill', b.head)
  add(c.out, 'accent', `M${f(bx - s * 0.12)} ${f(y - s * 0.04)} L${f(bx - s * 0.06)} ${f(y - s * 0.86)} H${f(bx + s * 0.06)} L${f(bx + s * 0.12)} ${f(y - s * 0.04)} Z`)
}

/** Goldener Vollmond mit dem Jadehasen als blasser Schattenriss (er stampft mit dem Stößel im Mörser), dazu ein zweifacher Schein */
function fullMoon(x: number, y: number, R: number): { disc: string; rabbit: string; glow: string } {
  const disc = circle(x, y, R)
  const s = R * 0.62
  const bx = x - R * 0.12
  const by = y + R * 0.28
  // Körper sitzend, Kopf mit zwei langen Ohren, Pfoten am Stößel, Mörser rechts
  const rabbit =
    `M${f(bx - s * 0.4)} ${f(by)} Q${f(bx - s * 0.55)} ${f(by - s * 0.55)} ${f(bx - s * 0.1)} ${f(by - s * 0.62)} Q${f(bx + s * 0.25)} ${f(by - s * 0.55)} ${f(bx + s * 0.22)} ${f(by - s * 0.2)} Q${f(bx + s * 0.25)} ${f(by)} ${f(bx - s * 0.4)} ${f(by)} Z` +
    `M${f(bx + s * 0.02)} ${f(by - s * 0.66)} a${f(s * 0.16)} ${f(s * 0.13)} 0 1 0 ${f(s * 0.32)} 0 a${f(s * 0.16)} ${f(s * 0.13)} 0 1 0 ${f(-s * 0.32)} 0 Z` +
    `M${f(bx + s * 0.1)} ${f(by - s * 0.74)} Q${f(bx + s * 0.02)} ${f(by - s * 1.1)} ${f(bx - s * 0.12)} ${f(by - s * 1.2)} Q${f(bx + s * 0.04)} ${f(by - s * 1.05)} ${f(bx + s * 0.16)} ${f(by - s * 0.76)} Z` +
    `M${f(bx + s * 0.2)} ${f(by - s * 0.76)} Q${f(bx + s * 0.22)} ${f(by - s * 1.12)} ${f(bx + s * 0.1)} ${f(by - s * 1.26)} Q${f(bx + s * 0.3)} ${f(by - s * 1.1)} ${f(bx + s * 0.27)} ${f(by - s * 0.76)} Z` +
    rect(bx + s * 0.42, by - s * 0.9, s * 0.07, s * 0.62) +
    `M${f(bx + s * 0.25)} ${f(by - s * 0.28)} H${f(bx + s * 0.7)} L${f(bx + s * 0.62)} ${f(by)} H${f(bx + s * 0.33)} Z`
  const glow = circle(x, y, R * 1.55)
  return { disc, rabbit, glow }
}

/** Duftblüte (桂花, blüht zum Mondfest): dichte runde Krone, winzige goldene Blüten */
function osmanthus(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; flowers: string } {
  const w = h * 0.42
  const cy = y - h * 0.62
  const trunk = `M${f(x)} ${f(y)} Q${f(x + h * 0.03)} ${f(y - h * 0.2)} ${f(x)} ${f(y - h * 0.34)} M${f(x)} ${f(y - h * 0.22)} q${f(h * 0.06)} ${f(-h * 0.08)} ${f(h * 0.14)} ${f(-h * 0.12)}`
  let crown = ''
  for (const [dx, dy, k] of [
    [-0.45, 0.12, 0.7],
    [0.42, 0.1, 0.72],
    [0, -0.12, 0.85],
    [-0.15, 0.2, 0.75],
    [0.2, 0.18, 0.7],
  ] as const)
    crown += `M${f(x + dx * w - w * k * 0.6)} ${f(cy + dy * h)} a${f(w * k * 0.6)} ${f(h * k * 0.3)} 0 1 0 ${f(w * k * 1.2)} 0 a${f(w * k * 0.6)} ${f(h * k * 0.3)} 0 1 0 ${f(-w * k * 1.2)} 0 Z`
  let flowers = ''
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2
    const rr = Math.sqrt(r()) * 0.85
    flowers += circle(x + Math.cos(a) * w * rr, cy + Math.sin(a) * h * 0.3 * rr, Math.max(0.9, h * 0.012))
  }
  return { trunk, crown, flowers }
}

/** Taihu-Stein: aufrechter, durchlöcherter Zierfels, oben breiter als unten, auf einem kleinen Sockel */
function taihuRock(x: number, y: number, h: number, r: () => number): { rock: string; holes: string } {
  const w = h * (0.32 + r() * 0.1)
  const cy = y - h * 0.55
  const pts: Pt[] = []
  const n = 14
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    // unten schmal (Hals), oben breit und unruhig
    const neck = Math.sin(a) > 0.5 ? 0.55 : 1
    const rr = (0.78 + r() * 0.35) * neck
    pts.push({ x: x + Math.cos(a) * w * rr, y: cy + Math.sin(a) * h * 0.45 * (0.85 + r() * 0.2) })
  }
  let rock = `M${f((pts[0].x + pts[1].x) / 2)} ${f((pts[0].y + pts[1].y) / 2)}`
  for (let i = 1; i <= n; i++) {
    const p = pts[i % n]
    const q = pts[(i + 1) % n]
    rock += ` Q${f(p.x)} ${f(p.y)} ${f((p.x + q.x) / 2)} ${f((p.y + q.y) / 2)}`
  }
  rock += ' Z' + rect(x - w * 0.5, y - h * 0.06, w, h * 0.06)
  // Löcher verschieden groß, schräg und versetzt, damit kein Gesicht entsteht
  let holes = ''
  const hy = [-0.3 + r() * 0.08, -0.05 + r() * 0.08, 0.16 + r() * 0.06]
  const hx = [0.12 + r() * 0.1, -0.22 - r() * 0.08, 0.06 + r() * 0.08]
  hy.forEach((dy, i) => {
    const k = [0.11, 0.07, 0.05][i] * (0.8 + r() * 0.5)
    const cx = x + hx[i] * w
    const yy = cy + dy * h
    holes += `M${f(cx - w * k)} ${f(yy + h * k * 0.3)} Q${f(cx - w * k)} ${f(yy - h * k * 1.2)} ${f(cx + w * k * 0.6)} ${f(yy - h * k)} Q${f(cx + w * k * 1.2)} ${f(yy)} ${f(cx - w * k)} ${f(yy + h * k * 0.3)} Z`
  })
  return { rock, holes }
}

/** Runder Tisch mit Teekanne, Tassen und einem Teller Mondkuchen */
function moonTable(x: number, y: number, s: number): { table: string; pot: string; cakes: string } {
  const ty = y - s * 0.45
  const table = `M${f(x - s * 0.5)} ${f(ty)} H${f(x + s * 0.5)} M${f(x)} ${f(ty)} V${f(y)} M${f(x - s * 0.2)} ${f(y)} H${f(x + s * 0.2)} M${f(x - s * 0.12)} ${f(ty - 1.5)} H${f(x + s * 0.2)}`
  const pot = `M${f(x - s * 0.34)} ${f(ty)} a${f(s * 0.09)} ${f(s * 0.08)} 0 1 1 ${f(s * 0.18)} 0 Z M${f(x - s * 0.16)} ${f(ty - s * 0.06)} l${f(s * 0.07)} ${f(-s * 0.05)}` + rect(x + s * 0.32, ty - s * 0.06, s * 0.06, s * 0.06)
  let cakes = ''
  for (const [dx, dy] of [
    [-0.06, 0.04],
    [0.06, 0.04],
    [0.0, 0.1],
  ])
    cakes += `M${f(x + s * dx - s * 0.06)} ${f(ty - s * dy)} h${f(s * 0.12)} v${f(-s * 0.05)} h${f(-s * 0.12)} Z`
  return { table, pot, cakes }
}

/* ---------------------------------------------------- Formen für HSK 3, Rollen 2, 5, 8, 10, 11, 12 ---------------------------------------------------- */

/**
 * Wohn- und Geschäftshaus an einer Hauptstraße, unten Läden. Drei Fassaden: Fenster einzeln im Raster, Fensterbänder,
 * Raster mit flachem Ziegeldach. Manche tragen ein Schild auf einem Gestell
 */
function streetBuilding(
  x: number,
  y: number,
  w: number,
  h: number,
  H: number,
  r: () => number,
): { body: string; win: string; shop: string; frame: string; sign: string; cap: string } {
  const kind = Math.floor(r() * 3)
  const body = rect(x, y - h, w, h)
  let win = ''
  const fh = H * 0.032
  const shopH = fh * 1.3
  const cw = H * 0.045
  const cols = Math.max(2, Math.floor(w / cw))
  const pad = (w - cols * cw) / 2
  for (let fy = y - h + fh * 0.6; fy < y - shopH - fh * 0.5; fy += fh) {
    if (kind === 1) win += rect(x + w * 0.06, fy, w * 0.88, fh * 0.42)
    else for (let k = 0; k < cols; k++) win += rect(x + pad + k * cw + cw * 0.25, fy, cw * 0.5, fh * 0.5)
  }
  const shop = rect(x + w * 0.04, y - shopH, w * 0.92, shopH * 0.75)
  const cap =
    kind === 2 ? `M${f(x - H * 0.006)} ${f(y - h)} L${f(x + w * 0.08)} ${f(y - h - H * 0.03)} H${f(x + w * 0.92)} L${f(x + w + H * 0.006)} ${f(y - h)} Z` : ''
  let frame = ''
  let sign = ''
  if (kind !== 2 && r() < 0.35) {
    // Schild auf dem Dach: Gestell aus zwei Pfosten und Streben, die Tafel sitzt fest darauf
    const sw = w * (0.4 + r() * 0.25)
    const sx = x + w * (0.1 + r() * (0.8 - sw / w))
    const sh = H * 0.024
    const top = y - h - H * 0.018
    frame = `M${f(sx + sw * 0.15)} ${f(y - h)} V${f(top)} M${f(sx + sw * 0.85)} ${f(y - h)} V${f(top)} M${f(sx + sw * 0.15)} ${f(y - h)} L${f(sx + sw * 0.5)} ${f(top)} L${f(sx + sw * 0.85)} ${f(y - h)}`
    sign = rect(sx, top - sh, sw, sh)
  }
  return { body, win, shop, frame, sign, cap }
}

/** Platane an der Straße: gefleckter Stamm, Krone aus mehreren runden Ballen */
function planeTree(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; spots: string } {
  const trunk = `M${f(x - h * 0.025)} ${f(y)} L${f(x - h * 0.015)} ${f(y - h * 0.5)} L${f(x - h * 0.12)} ${f(y - h * 0.72)} M${f(x + h * 0.025)} ${f(y)} L${f(x + h * 0.015)} ${f(y - h * 0.5)} L${f(x + h * 0.14)} ${f(y - h * 0.7)} M${f(x)} ${f(y - h * 0.5)} L${f(x + h * 0.01)} ${f(y - h * 0.8)}`
  let crown = ''
  for (let k = 0; k < 6; k++) {
    const a = Math.PI * (0.1 + (k / 5) * 0.8)
    crown += circle(x + Math.cos(a) * h * 0.22, y - h * 0.72 - Math.sin(a) * h * 0.18, h * (0.12 + r() * 0.05))
  }
  crown += circle(x, y - h * 0.8, h * 0.16)
  let spots = ''
  for (let k = 0; k < 4; k++) spots += circle(x + (k % 2 ? 0.006 : -0.008) * h, y - h * (0.1 + k * 0.1), h * 0.012)
  return { trunk, crown, spots }
}

/**
 * Bank in China: flacher Bau mit Glasfront, breite rote Schildtafel über dem Eingang, Stufen und davor ein Paar Steinlöwen
 */
function bankHall(cx: number, y: number, w: number, h: number): { body: string; cols: string; steps: string; sign: string; lions: string } {
  const x = cx - w / 2
  const body = rect(x + w * 0.04, y - h, w * 0.92, h) + rect(x - w * 0.02, y - h - h * 0.08, w * 1.04, h * 0.08)
  const steps = rect(x - w * 0.04, y - h * 0.05, w * 1.08, h * 0.05) + rect(x, y - h * 0.1, w, h * 0.05)
  let cols = ''
  const n = 7
  for (let i = 0; i < n; i++) cols += rect(x + w * 0.1 + (i * w * 0.8) / n + w * 0.01, y - h * 0.62, (w * 0.8) / n - w * 0.02, h * 0.5)
  const sign = rect(x + w * 0.08, y - h * 0.92, w * 0.84, h * 0.22)
  let lions = ''
  for (const [lx, d] of [
    [x - w * 0.06, 1],
    [x + w * 1.06, -1],
  ] as const) {
    const s2 = h * 0.5
    // Sockel, sitzender Löwe mit Mähne
    lions += rect(lx - s2 * 0.3, y - s2 * 0.25, s2 * 0.6, s2 * 0.25)
    lions += `M${f(lx - d * s2 * 0.22)} ${f(y - s2 * 0.25)} V${f(y - s2 * 0.62)} Q${f(lx - d * s2 * 0.1)} ${f(y - s2 * 0.75)} ${f(lx + d * s2 * 0.02)} ${f(y - s2 * 0.62)} L${f(lx + d * s2 * 0.24)} ${f(y - s2 * 0.25)} Z`
    lions += circle(lx + d * s2 * 0.04, y - s2 * 0.8, s2 * 0.16)
  }
  return { body, cols, steps, sign, lions }
}

/** Jianbing-Stand auf einem Dreirad: Kasten mit Glasaufsatz und heißer Platte, Sonnenschirm an einer Stange, Dampf */
function jianbingCart(x: number, y: number, s: number): { cart: string; glass: string; wheels: string; ink: string; shade: string } {
  const cart = rect(x, y - s * 0.42, s * 0.62, s * 0.24)
  const glass = rect(x + s * 0.04, y - s * 0.6, s * 0.54, s * 0.18)
  const wy = y - s * 0.09
  const ring = (cx: number) => `M${f(cx + s * 0.09)} ${f(wy)} a${f(s * 0.09)} ${f(s * 0.09)} 0 1 0 ${f(-s * 0.18)} 0 a${f(s * 0.09)} ${f(s * 0.09)} 0 1 0 ${f(s * 0.18)} 0`
  const wheels = ring(x + s * 0.12) + ring(x + s * 0.5) + ring(x + s * 0.9)
  const ink =
    `M${f(x + s * 0.62)} ${f(y - s * 0.3)} L${f(x + s * 0.9)} ${f(wy)} M${f(x + s * 0.78)} ${f(y - s * 0.2)} L${f(x + s * 0.84)} ${f(y - s * 0.46)} h${f(s * 0.08)}` +
    `M${f(x + s * 0.06)} ${f(y - s * 0.6)} V${f(y - s * 1.1)}` +
    steam(x + s * 0.3, y - s * 0.66, s * 0.3)
  const shade = `M${f(x - s * 0.32)} ${f(y - s * 1.02)} Q${f(x + s * 0.06)} ${f(y - s * 1.28)} ${f(x + s * 0.44)} ${f(y - s * 1.02)} Z`
  return { cart, glass, wheels, ink, shade }
}

/** Wegweiser-Brücke über der Straße: zwei Pfosten, Querträger, Tafeln mit Pfeilen (geradeaus, links, rechts) */
function signGantry(x: number, y: number, w: number, h: number): { posts: string; boards: string; arrows: string } {
  const top = y - h
  const posts = `M${f(x)} ${f(y)} V${f(top)} M${f(x + w)} ${f(y)} V${f(top)} M${f(x)} ${f(top + h * 0.04)} H${f(x + w)}`
  const bh = h * 0.3
  const bw = (w - h * 0.12) / 2
  let boards = ''
  let arrows = ''
  for (let i = 0; i < 2; i++) {
    const bx = x + h * 0.04 + i * (bw + h * 0.04)
    boards += rect(bx, top + h * 0.06, bw, bh)
    const ax = bx + bw * 0.5
    const ay = top + h * 0.06 + bh * 0.82
    const s = bh * 0.55
    // Pfeil: Schaft nach oben, bei der zweiten Tafel nach rechts abbiegend
    if (i === 0) arrows += `M${f(ax - s * 0.1)} ${f(ay)} V${f(ay - s * 0.6)} H${f(ax - s * 0.3)} L${f(ax)} ${f(ay - s)} L${f(ax + s * 0.3)} ${f(ay - s * 0.6)} H${f(ax + s * 0.1)} V${f(ay)} Z`
    else arrows += `M${f(ax - s * 0.5)} ${f(ay)} V${f(ay - s * 0.55)} H${f(ax + s * 0.1)} V${f(ay - s * 0.8)} L${f(ax + s * 0.5)} ${f(ay - s * 0.45)} L${f(ax + s * 0.1)} ${f(ay - s * 0.1)} V${f(ay - s * 0.35)} H${f(ax - s * 0.3)} V${f(ay)} Z`
  }
  return { posts, boards, arrows }
}

/** Frisch gepflanzter Straßenbaum mit drei Stützpfählen */
function youngTree(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; stakes: string } {
  const trunk = `M${f(x)} ${f(y)} V${f(y - h * 0.62)}`
  let crown = ''
  for (let k = 0; k < 4; k++) crown += circle(x + (k - 1.5) * h * 0.1 + (r() - 0.5) * h * 0.04, y - h * (0.7 + (k % 2) * 0.12), h * (0.13 + r() * 0.04))
  const stakes = `M${f(x - h * 0.16)} ${f(y)} L${f(x)} ${f(y - h * 0.34)} L${f(x + h * 0.16)} ${f(y)} M${f(x - h * 0.05)} ${f(y)} L${f(x)} ${f(y - h * 0.34)}`
  return { trunk, crown, stakes }
}

/** Ampel am Mast mit Ausleger über die Fahrbahn; leuchtet rot oder grün */
function trafficLight(x: number, y: number, h: number, dir: number, green: boolean): { pole: string; box: string; red: string; green: string } {
  const top = y - h
  const ax = x + dir * h * 0.42
  const pole = `M${f(x)} ${f(y)} V${f(top)} L${f(ax)} ${f(top)} M${f(x)} ${f(top + h * 0.12)} L${f(x + dir * h * 0.14)} ${f(top)}`
  const bw = h * 0.09
  const box = rect(ax - bw / 2, top, bw, h * 0.26) + rect(x - bw / 2 - dir * bw * 0.6, y - h * 0.62, bw, h * 0.18)
  const rr = bw * 0.3
  const lamps = [top + h * 0.05, top + h * 0.13, top + h * 0.21]
  return {
    pole,
    box,
    red: green ? '' : circle(ax, lamps[0], rr) + circle(x - dir * bw * 0.6, y - h * 0.58, rr),
    green: green ? circle(ax, lamps[2], rr) + circle(x - dir * bw * 0.6, y - h * 0.49, rr) : '',
  }
}

/** Zebrastreifen auf dem Boden, schräg gesehen */
function zebra(x: number, y: number, w: number, h: number): string {
  let d = ''
  for (let i = 0; i < 6; i++) d += `M${f(x + i * w / 6)} ${f(y)} l${f(w / 12)} 0 l${f(h * 0.5)} ${f(-h)} l${f(-w / 12)} 0 Z`
  return d
}

/** Radfahrerin: Fahrrad, Figur auf dem Sattel, Hände am Lenker, Füße auf den Pedalen */
function cyclist(c: Ctx, x: number, s: number, dir: number, y = c.H * 0.975) {
  const d = dir
  const b = s * 0.42
  const wr = b / 2
  const R = { x, y: y - wr }
  const F = { x: x + d * b * 1.35, y: y - wr }
  const C = { x: x + d * b * 0.62, y: y - wr }
  const S = { x: x + d * b * 0.38, y: y - b * 1.2 }
  const T = { x: x + d * b * 1.15, y: y - b * 1.1 }
  const B = { x: x + d * b * 1.08, y: y - b * 1.38 }
  const wheel = (p: Pt) => `M${f(p.x - wr)} ${f(p.y)} a${f(wr)} ${f(wr)} 0 1 0 ${f(b)} 0 a${f(wr)} ${f(wr)} 0 1 0 ${f(-b)} 0`
  let bike = wheel(R) + wheel(F)
  bike += ` M${f(R.x)} ${f(R.y)} L${f(C.x)} ${f(C.y)} L${f(S.x)} ${f(S.y)} L${f(R.x)} ${f(R.y)} M${f(S.x)} ${f(S.y)} L${f(T.x)} ${f(T.y)} L${f(C.x)} ${f(C.y)} M${f(T.x)} ${f(T.y)} L${f(F.x)} ${f(F.y)} M${f(T.x)} ${f(T.y)} L${f(B.x)} ${f(B.y)} h${f(-d * b * 0.18)}`
  bike += ` M${f(S.x - b * 0.14)} ${f(S.y)} h${f(b * 0.28)}`
  const sh = { x: S.x + d * s * 0.16, y: S.y - s * 0.36 }
  const p1 = { x: C.x + d * b * 0.2, y: C.y - b * 0.12 }
  const p2 = { x: C.x - d * b * 0.18, y: C.y + b * 0.14 }
  let body = `M${f(S.x)} ${f(S.y)} L${f(sh.x)} ${f(sh.y)} L${f(B.x - d * b * 0.1)} ${f(B.y)}`
  body += ` M${f(S.x)} ${f(S.y)} L${f(S.x + d * b * 0.62)} ${f(S.y - b * 0.05)} L${f(p1.x)} ${f(p1.y)}`
  body += ` M${f(S.x)} ${f(S.y)} L${f(S.x + d * b * 0.4)} ${f(S.y + b * 0.3)} L${f(p2.x)} ${f(p2.y)}`
  add(c.out, 'ink', bike + body)
  add(c.out, 'inkfill', circle(sh.x + d * s * 0.04, sh.y - s * 0.12, s * 0.11))
}

/** Haufenwolke an einem heißen Tag: flacher Boden, darüber eine Kette runder Ballen, in der Mitte höher (eine Umrisslinie) */
function cumulus(x: number, y: number, w: number, h: number, r: () => number): string {
  const n = 5 + Math.floor(r() * 3)
  const pts: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const dome = Math.sin(Math.PI * (0.08 + t * 0.84))
    pts.push({ x: x + w * t, y: y - h * (0.15 + dome * 0.6) * (i === 0 || i === n ? 0.5 : 0.9 + r() * 0.2) })
  }
  let d = `M${f(x)} ${f(y)} L${f(pts[0].x)} ${f(pts[0].y)}`
  for (let i = 1; i <= n; i++) {
    const p = pts[i - 1]
    const q = pts[i]
    const rr = Math.hypot(q.x - p.x, q.y - p.y) * (0.52 + r() * 0.12)
    d += ` A${f(rr)} ${f(rr)} 0 0 1 ${f(q.x)} ${f(q.y)}`
  }
  return d + ` L${f(x + w)} ${f(y)} Z`
}

/**
 * Sonnenschirmbaum (梧桐) in wechselnder Gestalt: mal breit und flach, mal hoch und schmal, die Krone schief über dem Stamm,
 * manchmal mit einer zweiten, tieferen Laubschicht zur Seite
 */
function parasolTree(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
  const leaf = (lx: number, ly: number, s: number, tilt: number) => {
    const p = (dx: number, dy: number) => `${f(lx + dx * Math.cos(tilt) - dy * Math.sin(tilt))} ${f(ly + dx * Math.sin(tilt) + dy * Math.cos(tilt))}`
    return `M${p(0, s * 0.7)} C${p(-s * 1.1, s * 0.3)} ${p(-s * 1.1, -s * 0.5)} ${p(-s * 0.45, -s * 0.35)} L${p(0, -s)} L${p(s * 0.45, -s * 0.35)} C${p(s * 1.1, -s * 0.5)} ${p(s * 1.1, s * 0.3)} ${p(0, s * 0.7)} Z`
  }
  const dome = (cx: number, cy: number, rx: number, ry: number, n: number) => {
    let d = `M${f(cx - rx)} ${f(cy + ry * 0.35)} C${f(cx - rx * 1.1)} ${f(cy - ry * 1.2)} ${f(cx + rx * 1.1)} ${f(cy - ry * 1.2)} ${f(cx + rx)} ${f(cy + ry * 0.35)} Q${f(cx)} ${f(cy + ry * 0.75)} ${f(cx - rx)} ${f(cy + ry * 0.35)} Z`
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1)
      const a = Math.PI * (-0.06 + t * 1.12)
      d += leaf(cx - Math.cos(a) * rx * 0.9, cy - Math.sin(a) * ry * 0.9, h * (0.04 + r() * 0.025), (t - 0.5) * 2.4)
    }
    return d
  }
  const rx = h * (0.2 + r() * 0.18)
  const ry = rx * (0.5 + r() * 0.4)
  const cx = x + (r() - 0.5) * h * 0.2
  const cy = y - h * (0.64 + r() * 0.14)
  const fy = y - h * (0.4 + r() * 0.12)
  const fx = x + (cx - x) * 0.4
  let trunk = `M${f(x)} ${f(y)} Q${f(x + (r() - 0.5) * h * 0.06)} ${f((y + fy) / 2)} ${f(fx)} ${f(fy)} Q${f((fx + cx) / 2)} ${f(cy + ry * 0.6)} ${f(cx)} ${f(cy + ry * 0.2)}`
  trunk += ` M${f(fx)} ${f(fy)} Q${f(fx - rx * 0.3)} ${f(fy - h * 0.06)} ${f(cx - rx * 0.6)} ${f(cy + ry * 0.3)}`
  trunk += ` M${f(fx)} ${f(fy)} Q${f(fx + rx * 0.3)} ${f(fy - h * 0.08)} ${f(cx + rx * 0.62)} ${f(cy + ry * 0.3)}`
  let crown = dome(cx, cy, rx, ry, 9 + Math.floor(r() * 7))
  if (r() < 0.45) {
    // zweite Laubschicht tiefer zur Seite, an einem eigenen Ast
    const side = r() < 0.5 ? -1 : 1
    const sx = cx + side * rx * (0.75 + r() * 0.25)
    const sy = cy + ry * (0.7 + r() * 0.4)
    const srx = rx * (0.5 + r() * 0.15)
    trunk += ` M${f(fx)} ${f(fy)} Q${f((fx + sx) / 2)} ${f(sy + h * 0.06)} ${f(sx)} ${f(sy + srx * 0.25)}`
    crown += dome(sx, sy, srx, srx * 0.6, 7 + Math.floor(r() * 3))
  }
  return { trunk, crown }
}

/** Trauerweide im Sommer (垂柳): schräger Stamm, flache Kuppel, von der schmale Laubsträhnen in Bögen fast bis zum Boden fallen */
function summerWillow(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
  const lean = (r() - 0.5) * h * 0.16
  const top = { x: x + lean, y: y - h * 0.82 }
  const w = h * (0.24 + r() * 0.1)
  const trunk = `M${f(x)} ${f(y)} C${f(x + lean * 0.2)} ${f(y - h * 0.3)} ${f(top.x - lean * 0.3)} ${f(y - h * 0.5)} ${f(top.x)} ${f(top.y)}`
  let crown = `M${f(top.x - w)} ${f(top.y + h * 0.06)} Q${f(top.x)} ${f(top.y - h * 0.2)} ${f(top.x + w)} ${f(top.y + h * 0.06)} Q${f(top.x)} ${f(top.y + h * 0.1)} ${f(top.x - w)} ${f(top.y + h * 0.06)} Z`
  // Strähnen hängen fast senkrecht, nur oben leicht nach außen gebogen; die äußeren kürzer
  const n = 15 + Math.floor(r() * 6)
  for (let k = 0; k < n; k++) {
    const t = (k / (n - 1)) * 2 - 1
    const sx = top.x + t * w * 0.98
    const sy = top.y + h * 0.06 - (1 - t * t) * h * 0.08
    const ey = Math.min(sy + h * (0.36 + r() * 0.26) * (1 - Math.abs(t) * 0.3), y - h * 0.08)
    const bow = t * h * (0.05 + r() * 0.03)
    const ex = sx + bow * 0.6
    const sw = h * (0.012 + r() * 0.008)
    crown += ` M${f(sx - sw)} ${f(sy)} C${f(sx - sw + bow)} ${f(sy + h * 0.04)} ${f(ex - sw * 0.5)} ${f(sy + (ey - sy) * 0.4)} ${f(ex)} ${f(ey)}`
    crown += ` C${f(ex + sw * 0.5)} ${f(sy + (ey - sy) * 0.4)} ${f(sx + sw + bow)} ${f(sy + h * 0.04)} ${f(sx + sw)} ${f(sy)} Z`
  }
  return { trunk, crown }
}

/** Säulenzypresse (侧柏), wie sie in Parks und an Tempeln steht: schmale, dunkle Flamme mit gewelltem Rand */
function columnCypress(x: number, y: number, h: number, r: () => number): string {
  const w = h * (0.1 + r() * 0.05)
  const tip = { x: x + (r() - 0.5) * w * 0.5, y: y - h }
  const base = y - h * 0.06
  let d = `M${f(x - w * 0.5)} ${f(base)}`
  const n = 5
  for (let k = 1; k <= n; k++) {
    const t = k / n
    const px = x - w * (0.5 + Math.sin(t * Math.PI * 0.85) * 0.6) * (1 - t * 0.2) + (tip.x - x) * t
    d += ` Q${f(px - w * 0.25)} ${f(base - (base - tip.y) * (t - 0.1))} ${f(k === n ? tip.x : px)} ${f(base - (base - tip.y) * t)}`
  }
  for (let k = n - 1; k >= 0; k--) {
    const t = k / n
    const px = x + w * (0.5 + Math.sin(t * Math.PI * 0.85) * 0.6) * (1 - t * 0.2) + (tip.x - x) * t
    d += ` Q${f(px + w * 0.25)} ${f(base - (base - tip.y) * (t + 0.1))} ${f(px)} ${f(base - (base - tip.y) * t)}`
  }
  d += ` Z M${f(x - w * 0.06)} ${f(y)} h${f(w * 0.12)} v${f(-h * 0.08)} h${f(-w * 0.12)} Z`
  return d
}

/** Kahle Pappel (杨树) im Winter: gerader Stamm, steile Äste, eine schmale Säule aus Zweigen; trägt oft ein Elsternnest */
function barePoplar(x: number, y: number, h: number, r: () => number): { wood: string; nest: Pt } {
  const tx = x + (r() - 0.5) * h * 0.05
  let wood = `M${f(x)} ${f(y)} L${f(tx)} ${f(y - h)}`
  const n = 8 + Math.floor(r() * 4)
  for (let i = 0; i < n; i++) {
    const t = 0.28 + (i / n) * 0.64
    const bx = x + (tx - x) * t
    const by = y - h * t
    const side = i % 2 ? 1 : -1
    const len = h * (0.22 - t * 0.12) * (0.8 + r() * 0.4)
    const ex = bx + side * len * (0.25 + r() * 0.15)
    const ey = by - len
    wood += ` M${f(bx)} ${f(by)} Q${f(bx + side * len * 0.28)} ${f(by - len * 0.35)} ${f(ex)} ${f(ey)}`
    wood += ` M${f((bx + ex) / 2 + side * len * 0.05)} ${f((by + ey) / 2)} l${f(side * len * 0.12)} ${f(-len * 0.3)}`
  }
  return { wood, nest: { x: x + (tx - x) * 0.68, y: y - h * 0.68 } }
}

/** Markthalle (菜市场) mit Sägezahndach, offener Front, Schild und Kisten mit Obst und Gemüse */
function marketHall(x: number, y: number, w: number, h: number): { body: string; roof: string; open: string; sign: string; crates: string; fruit: string } {
  const n = Math.max(3, Math.round(w / (h * 0.7)))
  const tw = w / n
  let roofD = `M${f(x)} ${f(y - h)}`
  for (let i = 0; i < n; i++) roofD += ` L${f(x + i * tw)} ${f(y - h - h * 0.3)} L${f(x + (i + 1) * tw)} ${f(y - h)}`
  roofD += ' Z'
  const body = rect(x, y - h, w, h)
  const open = rect(x + w * 0.06, y - h * 0.62, w * 0.88, h * 0.62)
  const sign = rect(x + w * 0.3, y - h * 0.9, w * 0.4, h * 0.18)
  let crates = ''
  let fruit = ''
  for (let i = 0; i < 4; i++) {
    const cx = x + w * (0.12 + i * 0.2)
    crates += rect(cx, y - h * 0.2, w * 0.14, h * 0.2)
    for (let k = 0; k < 3; k++) fruit += circle(cx + w * (0.03 + k * 0.04), y - h * 0.23, h * 0.05)
  }
  return { body, roof: roofD, open, sign, crates, fruit }
}

/** Lastendreirad mit Wassermelonen, eine halbe obenauf; der Händler sitzt daneben und fächelt */
function melonCart(c: Ctx, x: number, s: number) {
  const { out } = c
  const y = c.H * 0.975
  const w = s * 1.4
  add(out, 'ink', `M${f(x)} ${f(y - s * 0.32)} H${f(x + w)} M${f(x + w)} ${f(y - s * 0.32)} L${f(x + w + s * 0.35)} ${f(y - s * 0.16)} M${f(x + w + s * 0.35)} ${f(y - s * 0.16)} L${f(x + w + s * 0.3)} ${f(y - s * 0.62)} h${f(s * 0.16)}`)
  add(out, 'ink', circle(x + s * 0.2, y - s * 0.12, s * 0.12) + circle(x + w - s * 0.2, y - s * 0.12, s * 0.12) + circle(x + w + s * 0.35, y - s * 0.12, s * 0.12))
  add(out, 'roof', rect(x, y - s * 0.42, w, s * 0.1))
  let melons = ''
  let stripes = ''
  const rr = s * 0.15
  for (let row = 0; row < 2; row++)
    for (let k = 0; k < 4 - row; k++) {
      const mx = x + rr * 1.1 + row * rr + k * rr * 2.05
      const my = y - s * 0.42 - rr - row * rr * 1.7
      melons += circle(mx, my, rr)
      stripes += `M${f(mx - rr * 0.4)} ${f(my - rr * 0.8)} q${f(rr * 0.2)} ${f(rr * 0.8)} 0 ${f(rr * 1.6)} M${f(mx + rr * 0.3)} ${f(my - rr * 0.85)} q${f(rr * 0.2)} ${f(rr * 0.85)} 0 ${f(rr * 1.7)}`
    }
  add(out, 'leaf', melons)
  add(out, 'ink', stripes)
  // halbe Melone: rotes Fruchtfleisch mit Kernen
  const hx = x + w * 0.5
  const hy = y - s * 0.42 - rr * 3.2
  add(out, 'leaf', `M${f(hx - rr)} ${f(hy)} a${f(rr)} ${f(rr)} 0 0 0 ${f(rr * 2)} 0 Z`)
  add(out, 'accent', `M${f(hx - rr * 0.85)} ${f(hy)} a${f(rr * 0.85)} ${f(rr * 0.85)} 0 0 0 ${f(rr * 1.7)} 0 Z`)
  person(c, x - s * 0.28, s * 0.75, 1, 'sitz', y)
  add(out, 'inkfill', rect(x - s * 0.5, y - s * 0.28, s * 0.22, s * 0.28))
}

/** Palmblattfächer (蒲扇) in der Hand */
function fan(hx: number, hy: number, s: number): string {
  return `M${f(hx)} ${f(hy)} l${f(s * 0.1)} ${f(-s * 0.2)} a${f(s * 0.16)} ${f(s * 0.16)} 0 1 1 ${f(s * 0.14)} ${f(s * 0.08)} Z`
}

/** Xiangqi unter dem Baum: Klapptisch, zwei Spieler auf Hockern, einer schaut mit Fächer zu */
function chessGroup(c: Ctx, x: number, s: number) {
  const { out } = c
  const y = c.H * 0.975
  add(out, 'ink', `M${f(x - s * 0.3)} ${f(y - s * 0.42)} H${f(x + s * 0.3)} M${f(x - s * 0.22)} ${f(y - s * 0.42)} L${f(x + s * 0.18)} ${f(y)} M${f(x + s * 0.22)} ${f(y - s * 0.42)} L${f(x - s * 0.18)} ${f(y)}`)
  add(out, 'wall', rect(x - s * 0.26, y - s * 0.47, s * 0.52, s * 0.05))
  add(out, 'accent', circle(x - s * 0.1, y - s * 0.5, s * 0.03) + circle(x + s * 0.06, y - s * 0.5, s * 0.03))
  person(c, x - s * 0.5, s, 1, 'sitz', y)
  person(c, x + s * 0.5, s, -1, 'sitz', y)
  const hand = person(c, x + s * 0.95, s * 1.05, -1, 'schau', y)
  add(out, 'roof', fan(hand.x, hand.y, s))
}

/** Eiswagen: Kühltruhe mit Decke auf einem kleinen Wagen, Schild mit Eis am Stiel */
function iceCart(x: number, y: number, s: number): { box: string; quilt: string; wheels: string; sign: string; pop: string } {
  const box = rect(x, y - s * 0.6, s * 0.9, s * 0.45)
  const quilt = `M${f(x - s * 0.04)} ${f(y - s * 0.6)} h${f(s * 0.98)} v${f(s * 0.14)} q${f(-s * 0.24)} ${f(s * 0.06)} ${f(-s * 0.49)} 0 t${f(-s * 0.49)} 0 Z`
  const wheels = circle(x + s * 0.15, y - s * 0.08, s * 0.08) + circle(x + s * 0.75, y - s * 0.08, s * 0.08)
  const sign = `M${f(x + s * 0.8)} ${f(y - s * 0.6)} V${f(y - s * 1.05)}` 
  const pop = `M${f(x + s * 0.72)} ${f(y - s * 1.05)} h${f(s * 0.16)} v${f(-s * 0.24)} a${f(s * 0.08)} ${f(s * 0.08)} 0 0 0 ${f(-s * 0.16)} 0 Z`
  return { box, quilt, wheels, sign, pop }
}

/** Wasserspiel auf dem Platz (旱喷泉): Fontänen aus dem Boden, Bögen und Tropfen */
function fountainJets(x: number, y: number, w: number, h: number): { jets: string; drops: string } {
  let jets = ''
  let drops = ''
  for (let i = 0; i < 5; i++) {
    const jx = x + (i * w) / 4
    const jh = h * (i % 2 ? 0.7 : 1)
    jets += `M${f(jx)} ${f(y)} q${f(w * 0.04)} ${f(-jh)} ${f(w * 0.1)} ${f(-jh * 0.55)} M${f(jx)} ${f(y)} q${f(-w * 0.04)} ${f(-jh)} ${f(-w * 0.1)} ${f(-jh * 0.55)}`
    drops += circle(jx + w * 0.11, y - jh * 0.45, 1.2) + circle(jx - w * 0.11, y - jh * 0.4, 1.2)
  }
  return { jets, drops }
}

/** Hauptgebäude einer Pekinger Uni im Stil der 1950er: Mittelturm mit Spitze und Stern, gestufte Flügel, Fensterraster */
function mainBuilding(cx: number, y: number, w: number, h: number, H: number): { body: string; win: string; caps: string; spire: string; star: string } {
  let body = ''
  let win = ''
  let caps = ''
  const parts: [number, number, number][] = [
    [0.5, 0.18, 1],
    [0.36, 0.14, 0.72],
    [0.64, 0.14, 0.72],
    [0.18, 0.22, 0.55],
    [0.82, 0.22, 0.55],
    [0.04, 0.08, 0.42],
    [0.96, 0.08, 0.42],
  ]
  for (const [px, pw, ph] of parts) {
    const bw = w * pw
    const bx = cx - w / 2 + w * px - bw / 2
    const bh = h * ph
    body += rect(bx, y - bh, bw, bh)
    caps += rect(bx - H * 0.004, y - bh - H * 0.008, bw + H * 0.008, H * 0.008)
    const cw = H * 0.03
    const cols = Math.max(1, Math.floor(bw / cw))
    const pad = (bw - cols * cw) / 2
    for (let fy = y - bh + H * 0.02; fy < y - H * 0.03; fy += H * 0.03)
      for (let k = 0; k < cols; k++) win += rect(bx + pad + k * cw + cw * 0.3, fy, cw * 0.4, H * 0.016)
  }
  // Turm: zwei Absätze, dann die Spitze
  const tw = w * 0.1
  body += rect(cx - tw / 2, y - h - h * 0.14, tw, h * 0.14) + rect(cx - tw * 0.3, y - h - h * 0.24, tw * 0.6, h * 0.1)
  const top = y - h - h * 0.24
  const spire = `M${f(cx - tw * 0.18)} ${f(top)} L${f(cx)} ${f(top - h * 0.28)} L${f(cx + tw * 0.18)} ${f(top)} Z`
  const sr = H * 0.012
  const sy = top - h * 0.28 - sr
  let star = `M${f(cx)} ${f(sy - sr)}`
  for (let i = 1; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? sr * 0.45 : sr
    star += ` L${f(cx + Math.cos(a) * rr)} ${f(sy + Math.sin(a) * rr)}`
  }
  return { body, win, caps, spire, star: star + ' Z' }
}

/** Himalaya-Zeder (雪松), wie sie auf vielen Campussen steht: breiter Kegel aus flachen Etagen mit hängenden Spitzen */
function cedar(x: number, y: number, h: number, r: () => number): { trunk: string; tiers: string } {
  const trunk = `M${f(x)} ${f(y)} V${f(y - h * 0.9)}`
  let tiers = ''
  const n = 5
  for (let i = 0; i < n; i++) {
    const t = i / n
    const ty = y - h * (0.18 + t * 0.72)
    const tw = h * 0.36 * (1 - t * 0.75) * (0.85 + r() * 0.3)
    const th = h * 0.07
    // flache Etage, die Enden hängen etwas nach unten
    tiers += `M${f(x - tw)} ${f(ty + th * 0.6)} Q${f(x - tw * 0.7)} ${f(ty - th)} ${f(x)} ${f(ty - th * 1.4)} Q${f(x + tw * 0.7)} ${f(ty - th)} ${f(x + tw)} ${f(ty + th * 0.6)} Q${f(x + tw * 0.5)} ${f(ty + th * 0.1)} ${f(x)} ${f(ty + th * 0.3)} Q${f(x - tw * 0.5)} ${f(ty + th * 0.1)} ${f(x - tw)} ${f(ty + th * 0.6)} Z`
  }
  tiers += `M${f(x - h * 0.03)} ${f(y - h * 0.86)} Q${f(x)} ${f(y - h * 0.9)} ${f(x + h * 0.01)} ${f(y - h)} Q${f(x + h * 0.02)} ${f(y - h * 0.9)} ${f(x + h * 0.04)} ${f(y - h * 0.86)} Z`
  return { trunk, tiers }
}

/** Zelt zur Begrüßung der Neuen (迎新): Dach auf vier Stangen, Tisch mit Papieren, ein Band zwischen den vorderen Stangen */
function welcomeTent(x: number, y: number, w: number, h: number): { poles: string; canopy: string; valance: string; table: string; papers: string; banner: string } {
  const top = y - h
  const poles = `M${f(x)} ${f(y)} V${f(top)} M${f(x + w)} ${f(y)} V${f(top)} M${f(x + w * 0.12)} ${f(y)} V${f(top)} M${f(x + w * 0.88)} ${f(y)} V${f(top)}`
  const canopy = `M${f(x - w * 0.04)} ${f(top)} L${f(x + w * 0.5)} ${f(top - h * 0.28)} L${f(x + w * 1.04)} ${f(top)} Z`
  let valance = ''
  for (let i = 0; i < 6; i++) valance += `M${f(x - w * 0.04 + (i * w * 1.08) / 6)} ${f(top)} h${f((w * 1.08) / 6)} l${f(-w * 0.09)} ${f(h * 0.08)} Z`
  const table = rect(x + w * 0.15, y - h * 0.42, w * 0.7, h * 0.06) + `M${f(x + w * 0.2)} ${f(y - h * 0.36)} V${f(y)} M${f(x + w * 0.8)} ${f(y - h * 0.36)} V${f(y)}`
  const papers = rect(x + w * 0.25, y - h * 0.45, w * 0.12, h * 0.03) + rect(x + w * 0.55, y - h * 0.46, w * 0.1, h * 0.04)
  const banner = rect(x, top + h * 0.1, w, h * 0.12)
  return { poles, canopy, valance, table, papers, banner }
}

/** Stein mit Inschrift (校训石): aufrechter, unregelmäßiger Block, darauf zwei Spalten roter Schrift (nur angedeutet) */
function inscriptionStone(x: number, y: number, w: number, h: number, r: () => number): { rock: string; base: string; script: string } {
  const rock = `M${f(x + w * 0.04)} ${f(y)} L${f(x - w * 0.02)} ${f(y - h * 0.55)} Q${f(x + w * 0.02)} ${f(y - h * 0.95)} ${f(x + w * 0.35)} ${f(y - h)} L${f(x + w * 0.7)} ${f(y - h * 0.92)} Q${f(x + w * 1.02)} ${f(y - h * 0.8)} ${f(x + w * 0.98)} ${f(y - h * 0.4)} L${f(x + w)} ${f(y)} Z`
  const base = rect(x - w * 0.1, y - h * 0.05, w * 1.2, h * 0.05)
  let script = ''
  for (const col of [0.36, 0.62])
    for (let k = 0; k < 3; k++) {
      // ein „Zeichen“: zwei, drei kurze Striche in einem kleinen Quadrat
      const cx = x + w * col
      const cy = y - h * (0.78 - k * 0.2)
      const s = h * 0.075
      script += rect(cx - s, cy - s * 0.7, s * 2 * (0.6 + r() * 0.4), s * 0.28)
      script += rect(cx - s * 0.15, cy - s, s * 0.28, s * (1.6 + r() * 0.4))
      if (r() < 0.6) script += rect(cx - s * 0.9, cy + s * 0.35, s * 1.8, s * 0.26)
    }
  return { rock, base, script }
}

/** Tribüne mit Dach: ansteigende Sitzreihen voller Zuschauer, das Dach auf schlanken Stützen */
function grandstand(x: number, y: number, w: number, h: number, r: () => number): { body: string; posts: string; roofD: string; crowd: [string, string, string] } {
  const body = `M${f(x)} ${f(y)} V${f(y - h * 0.25)} L${f(x + w * 0.04)} ${f(y - h * 0.62)} H${f(x + w * 0.96)} L${f(x + w)} ${f(y - h * 0.25)} V${f(y)} Z`
  const posts = `M${f(x + w * 0.05)} ${f(y - h * 0.62)} V${f(y - h)} M${f(x + w * 0.35)} ${f(y - h * 0.62)} V${f(y - h)} M${f(x + w * 0.65)} ${f(y - h * 0.62)} V${f(y - h)} M${f(x + w * 0.95)} ${f(y - h * 0.62)} V${f(y - h)}`
  const roofD = `M${f(x - w * 0.02)} ${f(y - h)} L${f(x + w * 1.02)} ${f(y - h)} L${f(x + w * 1.02)} ${f(y - h * 1.06)} L${f(x - w * 0.02)} ${f(y - h * 1.12)} Z`
  const crowd: [string, string, string] = ['', '', '']
  for (let row = 0; row < 4; row++) {
    const ry = y - h * (0.3 + row * 0.09)
    for (let cx = x + w * 0.03 + row * 2; cx < x + w * 0.97; cx += h * 0.06) {
      const k = r()
      crowd[k < 0.18 ? 0 : k < 0.32 ? 1 : 2] += circle(cx, ry, h * 0.022)
    }
  }
  return { body, posts, roofD, crowd }
}

/** Flutlichtmast: Rohr mit Strahlerfeld oben */
function floodlight(x: number, y: number, h: number): { pole: string; panel: string; lamps: string } {
  const pole = `M${f(x)} ${f(y)} V${f(y - h)}`
  const pw = h * 0.22
  const panel = rect(x - pw / 2, y - h - h * 0.12, pw, h * 0.12)
  let lamps = ''
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) lamps += circle(x - pw * 0.33 + i * pw * 0.33, y - h - h * 0.09 + k * h * 0.06, h * 0.018)
  return { pole, panel, lamps }
}

/** Fahnenmast mit Fahne, die Fahne hängt fest am Mast */
function flagpole(x: number, y: number, h: number, dir = 1): { pole: string; flag: string } {
  const top = y - h
  const fw = h * 0.3
  return {
    pole: `M${f(x)} ${f(y)} V${f(top - h * 0.02)}`,
    flag: `M${f(x)} ${f(top)} q${f(dir * fw * 0.5)} ${f(-h * 0.04)} ${f(dir * fw)} 0 v${f(h * 0.18)} q${f(-dir * fw * 0.5)} ${f(-h * 0.04)} ${f(-dir * fw)} 0 Z`,
  }
}

/** Wimpelkette zwischen zwei Masten */
function pennants(x0: number, y0: number, x1: number, y1: number, n: number): { line: string; flags: [string, string] } {
  const mx = (x0 + x1) / 2
  const my = Math.max(y0, y1) + (x1 - x0) * 0.08
  const line = `M${f(x0)} ${f(y0)} Q${f(mx)} ${f(my)} ${f(x1)} ${f(y1)}`
  const flags: [string, string] = ['', '']
  for (let i = 1; i < n; i++) {
    const t = i / n
    const px = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1
    const py = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * y1
    const s = (x1 - x0) / n
    flags[i % 2] += `M${f(px - s * 0.3)} ${f(py)} L${f(px + s * 0.3)} ${f(py)} L${f(px)} ${f(py + s * 0.6)} Z`
  }
  return { line, flags }
}

/** Sporthalle mit gewölbtem Dach und Glasband */
function sportsHall(cx: number, y: number, w: number, h: number): { body: string; roofD: string; glass: string } {
  const x = cx - w / 2
  const body = rect(x, y - h * 0.6, w, h * 0.6)
  const roofD = `M${f(x - w * 0.03)} ${f(y - h * 0.6)} Q${f(cx)} ${f(y - h * 1.35)} ${f(x + w * 1.03)} ${f(y - h * 0.6)} Z`
  let glass = ''
  for (let i = 0; i < 8; i++) glass += rect(x + w * (0.06 + i * 0.115), y - h * 0.5, w * 0.08, h * 0.22)
  return { body, roofD, glass }
}

/** Siegertreppchen mit drei Stufen */
function podium(x: number, y: number, s: number): { steps: string; tops: [number, number, number][] } {
  const w = s * 0.5
  const hs = [s * 0.28, s * 0.4, s * 0.2]
  let steps = ''
  const tops: [number, number, number][] = []
  ;[0, 1, 2].forEach((i) => {
    const sx = x + i * w
    steps += rect(sx, y - hs[i], w, hs[i])
    tops.push([sx + w / 2, y - hs[i], i])
  })
  return { steps, tops }
}

/** Badmintonnetz zwischen zwei Pfosten */
function badmintonNet(x: number, y: number, w: number, h: number): { posts: string; net: string } {
  const posts = `M${f(x)} ${f(y)} V${f(y - h)} M${f(x + w)} ${f(y)} V${f(y - h)}`
  let net = rect(x, y - h, w, h * 0.3)
  for (let i = 1; i < 6; i++) net += `M${f(x + (i * w) / 6)} ${f(y - h)} v${f(h * 0.3)}`
  return { posts, net }
}

/** Ginkgo im Herbst: aufrechte, eiförmige Krone aus vielen kleinen goldenen Blattfächern */
function ginkgo(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
  let trunk = `M${f(x)} ${f(y)} L${f(x + h * 0.01)} ${f(y - h * 0.8)}`
  for (let i = 0; i < 4; i++) {
    const by = y - h * (0.38 + i * 0.1)
    const side = i % 2 ? 1 : -1
    trunk += ` M${f(x)} ${f(by)} l${f(side * h * 0.12)} ${f(-h * 0.1)}`
  }
  let crown = ''
  const cy = y - h * 0.62
  for (let k = 0; k < 60; k++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r())
    const fx = x + Math.cos(a) * d * h * 0.16
    const fy = cy + Math.sin(a) * d * h * 0.3
    const fs = h * (0.035 + r() * 0.02)
    crown += `M${f(fx)} ${f(fy + fs * 0.4)} L${f(fx - fs)} ${f(fy - fs * 0.4)} Q${f(fx)} ${f(fy - fs * 1.2)} ${f(fx + fs)} ${f(fy - fs * 0.4)} Z`
  }
  return { trunk, crown }
}

/**
 * Bauernhof im Norden: Haus mit grauem, geschwungenem Dach und heller Mauer, daneben eine niedrige Hofmauer mit Ziegelkappe;
 * an der Traufe hängen Maiskolben und eine Kette roter Chilis zum Trocknen
 */
function farmyard(x: number, y: number, w: number, h: number): { wall: string; tiles: string; door: string; corn: string; chili: string } {
  const wall = rect(x, y - h, w, h) + rect(x + w, y - h * 0.42, w * 0.7, h * 0.42)
  const tiles = roof(x + w / 2, y - h + h * 0.04, w * 1.25, h * 0.42) + `M${f(x + w)} ${f(y - h * 0.42)} H${f(x + w * 1.72)} V${f(y - h * 0.5)} H${f(x + w)} Z`
  const door = rect(x + w * 0.42, y - h * 0.55, w * 0.16, h * 0.55) + rect(x + w * 0.14, y - h * 0.62, w * 0.16, h * 0.2) + rect(x + w * 0.7, y - h * 0.62, w * 0.16, h * 0.2)
  let corn = ''
  const eave = y - h + h * 0.02
  for (const t of [0.08, 0.2, 0.32]) {
    const cx = x + w * t
    for (let k = 0; k < 4; k++) corn += `M${f(cx)} ${f(eave + k * h * 0.11)} q${f(h * 0.05)} ${f(h * 0.05)} 0 ${f(h * 0.11)} q${f(-h * 0.05)} ${f(-h * 0.05)} 0 ${f(-h * 0.11)} Z`
  }
  let chili = ''
  const cx = x + w * 0.92
  for (let k = 0; k < 4; k++) chili += `M${f(cx - h * 0.02)} ${f(eave + k * h * 0.09)} q${f(h * 0.02)} ${f(h * 0.1)} ${f(h * 0.04)} 0 Z`
  return { wall, tiles, door, corn, chili }
}

/** Kakibaum im Spätherbst: kahle, krumme Äste, an den Spitzen und Ästen orange Früchte */
function persimmonTree(x: number, y: number, h: number, r: () => number): { wood: string; fruit: string } {
  const top = { x: x + h * 0.04, y: y - h * 0.62 }
  let wood = `M${f(x)} ${f(y)} C${f(x + h * 0.05)} ${f(y - h * 0.25)} ${f(x - h * 0.04)} ${f(y - h * 0.45)} ${f(top.x)} ${f(top.y)}`
  let fruit = ''
  for (let i = 0; i < 7; i++) {
    const t = 0.38 + (i / 7) * 0.3
    const side = i % 2 ? 1 : -1
    const bx = x + side * h * 0.01
    const by = y - h * t
    const len = h * (0.42 - i * 0.03) * (0.8 + r() * 0.35)
    const ex = bx + side * len
    const ey = by - len * (0.45 + r() * 0.35)
    const mx = bx + side * len * 0.5
    const my = by - len * 0.12
    wood += ` M${f(bx)} ${f(by)} Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`
    // Zweig nach oben, Frucht an der Spitze und an der Gabel
    const zx = bx + (ex - bx) * 0.6
    const zy = by + (ey - by) * 0.6 - len * 0.04
    const tx = zx + side * len * 0.12
    const ty = zy - len * 0.28
    wood += ` M${f(zx)} ${f(zy)} L${f(tx)} ${f(ty)}`
    fruit += circle(ex, ey + h * 0.022, h * 0.022) + circle(tx, ty + h * 0.02, h * 0.019)
    if (r() < 0.6) fruit += circle(mx + side * len * 0.1, my + h * 0.02, h * 0.018)
  }
  return { wood, fruit }
}

/** Eselkarren: Esel mit langen Ohren vor einem zweirädrigen Wagen voller Maiskolben */
function donkeyCart(x: number, y: number, s: number, dir = 1): { body: string; ink: string; load: string } {
  const d = dir
  const L = (dx: number) => x + d * dx * s
  // Esel vorn
  const body =
    `M${f(L(0.18))} ${f(y - s * 0.32)} Q${f(L(0.16))} ${f(y - s * 0.52)} ${f(L(0.3))} ${f(y - s * 0.52)} H${f(L(0.52))} L${f(L(0.66))} ${f(y - s * 0.72)} L${f(L(0.78))} ${f(y - s * 0.6)} L${f(L(0.62))} ${f(y - s * 0.44)} Q${f(L(0.6))} ${f(y - s * 0.3)} ${f(L(0.5))} ${f(y - s * 0.32)} Z` +
    `M${f(L(0.64))} ${f(y - s * 0.7)} L${f(L(0.62))} ${f(y - s * 0.9)} L${f(L(0.68))} ${f(y - s * 0.72)} Z M${f(L(0.69))} ${f(y - s * 0.7)} L${f(L(0.72))} ${f(y - s * 0.88)} L${f(L(0.73))} ${f(y - s * 0.68)} Z` +
    // Wagenkasten hinten
    rect(Math.min(L(-0.55), L(0.1)), y - s * 0.46, s * 0.65, s * 0.14)
  const wheelX = L(-0.22)
  let ink =
    `M${f(L(0.22))} ${f(y - s * 0.33)} V${f(y)} M${f(L(0.3))} ${f(y - s * 0.33)} V${f(y)} M${f(L(0.46))} ${f(y - s * 0.33)} V${f(y)} M${f(L(0.52))} ${f(y - s * 0.34)} V${f(y)}` +
    `M${f(L(0.1))} ${f(y - s * 0.4)} L${f(L(0.36))} ${f(y - s * 0.44)} M${f(L(0.19))} ${f(y - s * 0.42)} q${f(-d * s * 0.06)} ${f(s * 0.04)} ${f(-d * s * 0.04)} ${f(s * 0.14)}` +
    `M${f(wheelX + s * 0.17)} ${f(y - s * 0.17)} a${f(s * 0.17)} ${f(s * 0.17)} 0 1 0 ${f(-s * 0.34)} 0 a${f(s * 0.17)} ${f(s * 0.17)} 0 1 0 ${f(s * 0.34)} 0`
  for (const a of [0, 1, 2]) {
    const ang = (a * Math.PI) / 3
    ink += `M${f(wheelX - Math.cos(ang) * s * 0.17)} ${f(y - s * 0.17 - Math.sin(ang) * s * 0.17)} L${f(wheelX + Math.cos(ang) * s * 0.17)} ${f(y - s * 0.17 + Math.sin(ang) * s * 0.17)}`
  }
  let load = ''
  for (let k = 0; k < 7; k++) {
    const cx = L(-0.5 + k * 0.08)
    const cy = y - s * (0.5 + (k % 2) * 0.06 + (k > 1 && k < 5 ? 0.06 : 0))
    load += `M${f(cx - s * 0.06)} ${f(cy)} q${f(s * 0.06)} ${f(-s * 0.06)} ${f(s * 0.12)} 0 q${f(-s * 0.06)} ${f(s * 0.06)} ${f(-s * 0.12)} 0 Z`
  }
  return { body, ink, load }
}

/** Bäuerin mit Tragestange (扁担): an beiden Enden ein Korb an Schnüren */
function shoulderPole(c: Ctx, x: number, s: number, dir: number) {
  const y = c.H * 0.975
  person(c, x, s, dir, 'geh')
  const py = y - s * 0.86
  const a = x - s * 0.42
  const b = x + s * 0.42
  add(c.out, 'ink', `M${f(a)} ${f(py + s * 0.02)} Q${f(x)} ${f(py - s * 0.03)} ${f(b)} ${f(py + s * 0.02)} M${f(a + s * 0.02)} ${f(py + s * 0.02)} l${f(-s * 0.06)} ${f(s * 0.42)} M${f(a + s * 0.02)} ${f(py + s * 0.02)} l${f(s * 0.06)} ${f(s * 0.42)} M${f(b - s * 0.02)} ${f(py + s * 0.02)} l${f(-s * 0.06)} ${f(s * 0.42)} M${f(b - s * 0.02)} ${f(py + s * 0.02)} l${f(s * 0.06)} ${f(s * 0.42)}`)
  add(c.out, 'arch', `M${f(a - s * 0.1)} ${f(py + s * 0.44)} h${f(s * 0.24)} l${f(-s * 0.03)} ${f(s * 0.14)} h${f(-s * 0.18)} Z M${f(b - s * 0.14)} ${f(py + s * 0.44)} h${f(s * 0.24)} l${f(-s * 0.03)} ${f(s * 0.14)} h${f(-s * 0.18)} Z`)
  add(c.out, 'glow', circle(a + s * 0.02, py + s * 0.42, s * 0.05) + circle(b - s * 0.02, py + s * 0.42, s * 0.05))
}

/** Flache Steinplattenbrücke auf Pfeilern (keine Bögen) */
function slabBridge(x: number, y: number, w: number, h: number): { deck: string; piers: string } {
  const deck = rect(x, y - h, w, h * 0.25)
  let piers = ''
  const n = Math.max(3, Math.round(w / (h * 2.2)))
  for (let i = 0; i <= n; i++) piers += rect(x + (i * (w - h * 0.3)) / n, y - h * 0.75, h * 0.3, h * 0.75)
  return { deck, piers }
}

/** Wanderer mit Stock und Rucksack */
function hiker(c: Ctx, x: number, s: number, dir: number, y = c.H * 0.975) {
  const hand = person(c, x, s, dir, 'geh', y)
  add(c.out, 'ink', `M${f(hand.x)} ${f(hand.y - s * 0.05)} L${f(hand.x + dir * s * 0.12)} ${f(y)}`)
  add(c.out, 'roof', rect(x - dir * s * 0.16 - s * 0.06, y - s * 0.86, s * 0.14, s * 0.22))
}

/** Aula mit großer Glasfront: man sieht die Bühne mit Vorhang, Scheinwerferkegeln und der Sängerin; Band über dem Eingang */
function auditorium(cx: number, y: number, w: number, h: number): {
  body: string
  glass: string
  stage: string
  curtain: string
  beams: string
  singer: string
  banner: string
  bannerPosts: string
  win: string
} {
  const x = cx - w / 2
  const body = rect(x, y - h, w, h) + rect(x - w * 0.03, y - h - h * 0.06, w * 1.06, h * 0.06)
  const gx = x + w * 0.22
  const gw = w * 0.56
  const glass = rect(gx, y - h * 0.82, gw, h * 0.82)
  const stage = rect(gx + gw * 0.08, y - h * 0.32, gw * 0.84, h * 0.08)
  const curtain = `M${f(gx + gw * 0.08)} ${f(y - h * 0.78)} H${f(gx + gw * 0.92)} V${f(y - h * 0.7)} Q${f(gx + gw * 0.5)} ${f(y - h * 0.62)} ${f(gx + gw * 0.08)} ${f(y - h * 0.7)} Z M${f(gx + gw * 0.08)} ${f(y - h * 0.78)} h${f(gw * 0.1)} V${f(y - h * 0.32)} h${f(-gw * 0.1)} Z M${f(gx + gw * 0.92)} ${f(y - h * 0.78)} h${f(-gw * 0.1)} V${f(y - h * 0.32)} h${f(gw * 0.1)} Z`
  const sx = gx + gw * 0.5
  const beams = `M${f(gx + gw * 0.25)} ${f(y - h * 0.78)} L${f(sx - gw * 0.12)} ${f(y - h * 0.32)} H${f(sx + gw * 0.02)} Z M${f(gx + gw * 0.75)} ${f(y - h * 0.78)} L${f(sx + gw * 0.12)} ${f(y - h * 0.32)} H${f(sx - gw * 0.02)} Z`
  const sy = y - h * 0.32
  const ss = h * 0.22
  const singer = `M${f(sx)} ${f(sy)} L${f(sx - ss * 0.15)} ${f(sy - ss * 0.05)} L${f(sx)} ${f(sy - ss * 0.6)} L${f(sx + ss * 0.15)} ${f(sy - ss * 0.05)} Z M${f(sx)} ${f(sy - ss * 0.72)} m${f(-ss * 0.1)} 0 a${f(ss * 0.1)} ${f(ss * 0.1)} 0 1 0 ${f(ss * 0.2)} 0 a${f(ss * 0.1)} ${f(ss * 0.1)} 0 1 0 ${f(-ss * 0.2)} 0 M${f(sx + ss * 0.25)} ${f(sy)} v${f(-ss * 0.55)} l${f(-ss * 0.12)} ${f(-ss * 0.06)}`
  const bannerPosts = `M${f(gx + gw * 0.05)} ${f(y - h * 0.82)} V${f(y - h * 0.97)} M${f(gx + gw * 0.95)} ${f(y - h * 0.82)} V${f(y - h * 0.97)}`
  const banner = rect(gx + gw * 0.02, y - h * 0.97, gw * 0.96, h * 0.1)
  let win = ''
  for (const wx of [x + w * 0.05, x + w * 0.82])
    for (let k = 0; k < 3; k++) win += rect(wx, y - h * (0.8 - k * 0.25), w * 0.13, h * 0.14)
  return { body, glass, stage, curtain, beams, singer, banner, bannerPosts, win }
}

/** Elsternnest in einer Astgabel: dichter Knäuel aus Zweigen */
function nest(x: number, y: number, s: number): { ball: string; twigs: string } {
  const ball = `M${f(x - s)} ${f(y)} Q${f(x - s)} ${f(y - s * 1.2)} ${f(x)} ${f(y - s * 1.1)} Q${f(x + s)} ${f(y - s * 1.2)} ${f(x + s)} ${f(y)} Q${f(x)} ${f(y + s * 0.5)} ${f(x - s)} ${f(y)} Z`
  const twigs = `M${f(x - s * 1.3)} ${f(y - s * 0.3)} l${f(s * 0.6)} ${f(s * 0.1)} M${f(x + s * 1.2)} ${f(y - s * 0.8)} l${f(-s * 0.5)} ${f(s * 0.2)} M${f(x - s * 0.4)} ${f(y - s * 1.3)} l${f(s * 0.2)} ${f(s * 0.4)}`
  return { ball, twigs }
}

/** Ofen für geröstete Süßkartoffeln (烤红薯): Fass auf einem Dreirad, Rohr mit Rauch, Kartoffeln auf dem Rost */
function potatoStove(x: number, y: number, s: number): { drum: string; frame: string; pipe: string; smoke: string; potatoes: string } {
  const drum = rect(x, y - s * 0.78, s * 0.5, s * 0.55)
  const frame = `M${f(x - s * 0.1)} ${f(y - s * 0.23)} H${f(x + s * 0.8)} M${f(x + s * 0.8)} ${f(y - s * 0.23)} L${f(x + s * 0.95)} ${f(y - s * 0.6)} h${f(s * 0.12)} M${f(x)} ${f(y - s * 0.12)} m${f(-s * 0.1)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(s * 0.2)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(-s * 0.2)} 0 M${f(x + s * 0.7)} ${f(y - s * 0.12)} m${f(-s * 0.1)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(s * 0.2)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(-s * 0.2)} 0`
  const pipe = `M${f(x + s * 0.4)} ${f(y - s * 0.78)} V${f(y - s * 1.05)}`
  const smoke = steam(x + s * 0.4, y - s * 1.08, s * 0.5)
  let potatoes = ''
  for (let i = 0; i < 4; i++) potatoes += `M${f(x + s * (0.05 + i * 0.11))} ${f(y - s * 0.82)} a${f(s * 0.06)} ${f(s * 0.035)} 0 1 0 ${f(s * 0.1)} 0 a${f(s * 0.06)} ${f(s * 0.035)} 0 1 0 ${f(-s * 0.1)} 0 Z`
  return { drum, frame, pipe, smoke, potatoes }
}

/** Händler mit kandierten Früchten (糖葫芦): ein Strohbündel auf der Stange, darin rote Spieße */
function tanghulu(c: Ctx, x: number, s: number) {
  const y = c.H * 0.975
  const hand = person(c, x, s, 1, 'steh', y)
  const px = hand.x + s * 0.02
  const top = y - s * 1.55
  add(c.out, 'ink', `M${f(px)} ${f(y)} V${f(top + s * 0.1)}`)
  const bx = px
  const by = top + s * 0.25
  add(c.out, 'roof', `M${f(bx - s * 0.1)} ${f(by + s * 0.2)} Q${f(bx - s * 0.14)} ${f(by - s * 0.15)} ${f(bx)} ${f(by - s * 0.22)} Q${f(bx + s * 0.14)} ${f(by - s * 0.15)} ${f(bx + s * 0.1)} ${f(by + s * 0.2)} Z`)
  let sticks = ''
  let balls = ''
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.1 + (i / 6) * 0.8)
    const ex = bx + Math.cos(a) * s * 0.32
    const ey = by + Math.sin(a) * s * 0.3
    sticks += `M${f(bx + Math.cos(a) * s * 0.08)} ${f(by + Math.sin(a) * s * 0.08)} L${f(ex)} ${f(ey)}`
    for (const k of [0.55, 0.78, 1]) balls += circle(bx + Math.cos(a) * s * 0.32 * k, by + Math.sin(a) * s * 0.3 * k, s * 0.035)
  }
  add(c.out, 'ink', sticks)
  add(c.out, 'accent', balls)
}

/** Figur im langen Wintermantel (Daunenmantel bis zum Knie), mit Mütze */
function coatPerson(c: Ctx, x: number, s: number, dir: number, pose: Pose = 'geh', y = c.H * 0.975) {
  const hand = person(c, x, s, dir, pose, y)
  const hipY = y - s * 0.5
  add(c.out, 'arch', `M${f(x + dir * s * 0.03 - s * 0.08)} ${f(hipY - s * 0.38)} H${f(x + dir * s * 0.03 + s * 0.08)} L${f(x + s * 0.14)} ${f(y - s * 0.16)} H${f(x - s * 0.14)} Z`)
  return hand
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

/* ------------------------------------------------------------- Rollen von HSK 2 ------------------------------------------------------------- */

/** Dinge im unteren Streifen: Stellen zwischen den Stationen, je etwa alle `every` px eine */
function lowSpots(c: Ctx, from: number, every: number, margin = 40): number[] {
  const out: number[] = []
  for (let x = from; x < c.W - 60; x += every) {
    const bx = between(c, x, true)
    if (free(c, bx, margin) && !out.some((o) => Math.abs(o - bx) < every * 0.6)) out.push(bx)
  }
  return out
}

/** HSK 2, Einheit 1, Unterwegs in der Stadt: Peking im ersten Schnee, Hochhäuser und Hochbahn, Hutongs mit Fahrrädern */
function stadtSchnee(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'flake', flakes(r, 0, W, H * 0.02, H * 0.42, 1.3))
  for (let x = 260 + r() * 200; x < W - 120; x += 520 + r() * 300)
    add(out, 'cloud', cloudStroke(x, H * (0.08 + r() * 0.06), 70 + r() * 40))
  const back = massifs(r, W, {
    base: H * 0.44,
    top: H * 0.16,
    vary: H * 0.06,
    wide: [H * 1.1, H * 1.8],
    gap: [-H * 0.3, H * 0.2],
    shoulders: 2,
  })
  add(out, 'far2', skyline(back.peaks, H * 0.44, H, 'sanft'))
  add(out, 'snow', snowCaps(back.main, back.peaks, H * 0.44, 'sanft', 0.22))
  // ferne Stadt in zwei Gruppen, dazwischen Luft; der Fernsehturm steht nur in der ersten
  for (const [a, b, tower] of [
    [0.08, 0.36, true],
    [0.6, 0.86, false],
  ] as const) {
    const hr = highrises(r, W * a, W * b, H * 0.47, H, tower)
    add(out, 'arch-far', hr.body)
    add(out, 'farline', hr.lines)
    add(out, 'snow', hr.snow)
  }
  // Hochbahn mit Zug: an beiden Enden führt eine Rampe hinunter in den Nebel, Pfeiler verschwinden darin
  const vx0 = W * 0.3
  const vx1 = Math.min(W - 40, vx0 + Math.max(600, W * 0.45))
  const ramp = H * 0.3
  const vy = H * 0.34
  add(out, 'arch', viaduct(vx0, vx1, vy, H * 0.12))
  add(
    out,
    'arch',
    `M${f(vx0)} ${f(vy)} L${f(vx0 - ramp)} ${f(vy + H * 0.13)} v4.5 L${f(vx0)} ${f(vy + 4.5)} Z` +
      `M${f(vx1)} ${f(vy)} L${f(vx1 + ramp)} ${f(vy + H * 0.13)} v4.5 L${f(vx1)} ${f(vy + 4.5)} Z` +
      `M${f(vx0 - ramp * 0.5 - 3)} ${f(vy + H * 0.07)} h6 l1 ${f(H * 0.06)} h-8 Z M${f(vx1 + ramp * 0.5 - 3)} ${f(vy + H * 0.07)} h6 l1 ${f(H * 0.06)} h-8 Z`,
  )
  const t = train(vx0 + (vx1 - vx0) * 0.35, H * 0.34, H * 0.2, 4)
  add(out, 'arch', t.cars)
  add(out, 'wall', t.windows)
  add(out, 'snow', rect(vx0, H * 0.34 - 1.5, vx1 - vx0, 1.6))
  mist(c, 0.4, 0.2)
  add(out, 'mid', hills(r, W, H * 0.74, H * 0.02, 220, H))
  add(out, 'ground', hills(r, W, H * 0.95, H * 0.008, 220, H))
  // Hutong-Häuser in kleinen Gruppen unten, dazwischen Fahrräder und ein U-Bahn-Eingang
  const spots = lowSpots(c, 140 + r() * 60, 230, 40)
  spots.forEach((hx, i) => {
    if (i % 3 === 1) {
      add(out, 'ink', bicycle(hx - 14, H * 0.975, H * 0.045))
      return
    }
    if (i === 2) {
      const m = metroEntrance(hx - H * 0.06, H * 0.97, H * 0.1)
      add(out, 'ink', m.post)
      add(out, 'accent', m.sign)
      add(out, 'roof', m.roof)
      return
    }
    let x = hx - H * 0.2
    for (let i = 0; i < 2; i++) {
      const w = H * (0.15 + r() * 0.05)
      const h = H * (0.07 + r() * 0.02)
      const hh = hutongHouse(x, H * 0.97, w, h)
      add(out, 'arch-far', hh.wall)
      add(out, 'roof', hh.roof)
      add(out, 'snow', hh.snow)
      add(out, 'roof', hh.door)
      x += w + 6
    }
  })
  add(out, 'ink', bareTree(14, H * 0.97, H * 0.42, r, 1))
  add(out, 'ink', bareTree(W - 30, H * 0.97, H * 0.4, r, -1))
}

/** HSK 2, Einheit 2, Ein Paket für Hamburg: Einkaufsstraße am Dezemberabend, alte Ladenhäuser mit Schildern und Lichtern */
function einkaufsstrasse(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.56)} H-20 Z`)
  let stars = ''
  for (let x = W * 0.5; x < W - 20; x += 50 + r() * 70) stars += circle(x, H * (0.04 + r() * 0.16), 1.2)
  add(out, 'star', stars)
  mountains(c, 'far2', 'sanft', {
    base: 0.42,
    top: 0.2,
    vary: 0.05,
    wide: [1.4, 2.2],
    gap: [-0.4, 0],
    shoulders: 1,
  })
  // Häuserzeile oben: Ladenhäuser in Gruppen, Lichterketten dazwischen
  // drei Hausformen im Wechsel, nie zweimal dieselbe nebeneinander
  const tops: Pt[] = []
  let kind = Math.floor(r() * 3)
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
  }
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i]
    const b = tops[i + 1]
    if (b.x - a.x > H * 0.5 || r() < 0.3) continue
    const l = lightString(a.x, a.y, b.x, b.y, H * 0.02, 6)
    add(out, 'farline', l.line)
    add(out, 'glow', l.lights)
  }
  mist(c, 0.46, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.02, 220, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.008, 220, H))
  // unten Straßenlaternen, ein Stand und Leute mit Geschenktüten (allein, zu zweit, mit Kind)
  lowSpots(c, 60 + r() * 60, 170, 30).forEach((lx, i) => {
    const k = i % 4
    if (k === 2) {
      const s = stall(lx - H * 0.08, H * 0.975, H * 0.16)
      add(out, 'ink', s.frame)
      add(out, 'accent', s.stripes)
      add(out, 'wall', s.plain)
    } else if (k === 1 || k === 3) {
      const dir = i % 3 ? 1 : -1
      const group = k === 1 ? [[0, 1]] : [[-0.09, 1], [0.08, 0.62]]
      for (const [dx, sc] of group) {
        const p = shopper(lx + dx * H, H * 0.975, H * 0.11 * sc, dir)
        add(out, 'ink', p.body)
        add(out, 'inkfill', p.head)
        add(out, 'accent', p.bag)
      }
    } else lampAt(c, lx, H * 0.17, i % 2 ? -1 : 1)
  })
}

/** HSK 2, Einheit 3, Laufen, Schwimmen, Tanzen: zugefrorener See mit Eisläufern, kahle Bäume, Frauen tanzen am Ufer */
function eissee(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 120 + r() * 80, 0.08)
  const back = massifs(r, W, {
    base: H * 0.44,
    top: H * 0.17,
    vary: H * 0.08,
    wide: [H * 1.0, H * 1.6],
    gap: [-H * 0.3, H * 0.2],
    shoulders: 2,
  })
  add(out, 'far2', skyline(back.peaks, H * 0.44, H, 'sanft'))
  add(out, 'snow', snowCaps(back.main, back.peaks, H * 0.44, 'sanft', 0.18))
  mountains(c, 'far', 'sanft', {
    base: 0.5,
    top: 0.3,
    vary: 0.06,
    wide: [0.6, 1.0],
    gap: [0.4, 1.2],
    shoulders: 1,
  })
  // Ufer mit Steingeländer, dahinter kahle Bäume
  let rail = `M-10 ${f(H * 0.47)} H${f(W + 10)}`
  for (let x = 8; x < W; x += 26) rail += ` M${f(x)} ${f(H * 0.47)} v${f(H * 0.025)}`
  add(out, 'midline', rail)
  // Bäume in Gruppen von ein bis drei, kahle Weiden und andere kahle Bäume, verschieden groß
  for (let x = 70 + r() * 60; x < W - 50; x += 170 + r() * 220) {
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * (16 + r() * 18)
      const th = H * (0.1 + r() * 0.14)
      add(out, 'ink', r() < 0.5 ? bareWillow(tx, H * 0.47, th, r) : bareTree(tx, H * 0.47, th, r, r() < 0.5 ? 1 : -1))
    }
  }
  // Eisfläche mit Rissen und Kufenspuren
  add(out, 'water', `M-20 ${f(H * 0.48)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  mist(c, 0.46, 0.14)
  let cracks = ''
  for (let x = 40 + r() * 80; x < W; x += 140 + r() * 160) {
    const y = H * (0.8 + r() * 0.12)
    cracks += `M${f(x)} ${f(y)} l${f(12 + r() * 10)} ${f(-3)} l${f(10)} ${f(4)} l${f(14)} ${f(-2)}`
  }
  add(out, 'ripple', cracks)
  // unten zwischen den Stationen: allein, zu zweit an der Hand, ein Kind auf dem Eisstuhl; Kufenspuren in Bögen
  lowSpots(c, 120 + r() * 60, 240, 30).forEach((sx, i) => {
    const dir = i % 2 ? -1 : 1
    const kind = i % 3
    if (kind === 2) {
      const k = iceSled(sx, H * 0.97, H * 0.1, dir)
      add(out, 'ink', k.body)
      add(out, 'inkfill', k.head)
      add(out, 'accent', k.seat)
      add(out, 'ripple', `M${f(sx - dir * H * 0.06)} ${f(H * 0.975)} h${f(-dir * H * 0.2)}`)
      return
    }
    const xs = kind === 1 ? [sx - H * 0.05, sx + H * 0.05] : [sx]
    xs.forEach((x, j) => {
      const s = skater(x, H * 0.97, H * (j ? 0.09 : 0.1), dir)
      add(out, 'ink', s.body)
      add(out, 'inkfill', s.head)
      add(out, 'accent', s.scarf)
    })
    if (kind === 1) add(out, 'ink', `M${f(xs[0] + dir * H * 0.055)} ${f(H * 0.97 - H * 0.08)} L${f(xs[1] - dir * H * 0.05)} ${f(H * 0.97 - H * 0.075)}`)
    add(out, 'ripple', `M${f(sx - dir * H * 0.06)} ${f(H * 0.975)} q${f(-dir * H * 0.12)} ${f(H * 0.012 * (1 + i % 2))} ${f(-dir * H * (0.2 + 0.06 * kind))} ${f(-H * 0.004)}`)
  })
  // Tanz am Ufer: kleine Gruppe ganz am Anfang der Rolle
  for (let i = 0; i < 4; i++) {
    const d = dancer(28 + i * H * 0.07, H * 0.47, H * 0.07, i % 2 === 0)
    add(out, 'ink', d.body)
    add(out, 'inkfill', d.head)
    add(out, 'accent', d.fan)
  }
  add(out, 'bird', geese(W * 0.6, H * 0.1, 3))
}

/** HSK 2, Einheit 4, Haoran ist krank: Berge im Winternebel, Teehaus am Hang, Apotheke mit Kalebasse, Kräuter zum Trocknen */
function kraeuter(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, null)
  mountains(c, 'far2', 'steil', {
    base: 0.38,
    top: 0.06,
    vary: 0.1,
    wide: [0.6, 1.0],
    gap: [-0.3, 0.1],
    shoulders: 2,
  })
  mist(c, 0.2, 0.18)
  const front = mountains(c, 'far', 'sanft', {
    base: 0.52,
    top: 0.2,
    vary: 0.1,
    wide: [0.8, 1.3],
    gap: [0.1, 0.7],
    shoulders: 2,
    folds: true,
  })
  // Teeterrassen: Reihen runder Teebüsche folgen dem Hang, auf einigen Abschnitten
  const terraceFrom = (x0: number, x1: number) => {
    let bushes = ''
    for (let k = 0; k < 6; k++) {
      const dy = H * (0.02 + k * 0.024)
      for (let x = x0 + (k % 2) * 3; x <= x1; x += 6.5) {
        const y = crestAt(front, H * 0.52, x, 'sanft') + dy
        if (y > H * 0.47) continue
        bushes += `M${f(x - 3.2)} ${f(y)} a3.2 2.2 0 0 1 6.4 0 Z`
      }
    }
    add(out, 'leaf', bushes)
  }
  // ein Teehaus am Hang, mit Dampf, und gegenüber Terrassen mit Pflückerinnen
  const tx = between(c, W * 0.3)
  const ty = Math.min(H * 0.47, crestAt(front, H * 0.52, tx, 'sanft') + H * 0.14)
  const t = teahouse(tx, ty, H * 0.2)
  add(out, 'arch-far', t.body)
  add(out, 'farline', t.rail)
  add(out, 'ink', steam(tx + H * 0.06, ty - H * 0.1, H * 0.12))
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
  mist(c, 0.42, 0.2)
  add(out, 'mid', hills(r, W, H * 0.74, H * 0.03, 200, H))
  add(out, 'ground', hills(r, W, H * 0.93, H * 0.01, 220, H))
  // Apotheke vorn links: Haus mit Kalebasse am Ausleger
  const ax = 30
  add(out, 'arch-far', rect(ax, H * 0.97 - H * 0.12, H * 0.26, H * 0.12))
  add(out, 'roof', roof(ax + H * 0.13, H * 0.97 - H * 0.12 + 1, H * 0.34, H * 0.06))
  add(out, 'roof', rect(ax + H * 0.1, H * 0.97 - H * 0.085, H * 0.06, H * 0.085))
  let lattice = rect(ax + H * 0.025, H * 0.97 - H * 0.09, H * 0.055, H * 0.045) + rect(ax + H * 0.18, H * 0.97 - H * 0.09, H * 0.055, H * 0.045)
  lattice += `M${f(ax + H * 0.0525)} ${f(H * 0.97 - H * 0.09)} v${f(H * 0.045)} M${f(ax + H * 0.2075)} ${f(H * 0.97 - H * 0.09)} v${f(H * 0.045)}`
  add(out, 'wall', lattice)
  const g = gourd(ax + H * 0.38, H * 0.97 - H * 0.09, H * 0.025)
  add(out, 'ink', g.arm + `M${f(ax + H * 0.29)} ${f(H * 0.97)} V${f(H * 0.97 - H * 0.125)}`)
  add(out, 'accent', g.body)
  // unten Kräutergestelle in verschiedener Größe und Leute, die Tee vom Hang tragen
  lowSpots(c, 300 + r() * 60, 260, 34).forEach((hx, i) => {
    if (i % 2) {
      const p = teaPicker(hx, H * 0.975, H * 0.11, i % 4 === 1 ? -1 : 1)
      add(out, 'ink', p.body)
      add(out, 'inkfill', p.head)
      add(out, 'leaf', p.basket)
      return
    }
    const w = H * (0.1 + r() * 0.05)
    const k = herbRack(hx - w / 2, H * 0.975, w)
    add(out, 'ink', k.frame)
    add(out, 'leaf', k.baskets)
  })
  add(out, 'ink', bareTree(W - 30, H * 0.97, H * 0.38, r, -1))
}

/** HSK 2, Einheit 5, Prüfungszeit: Campus in der Winternacht, Bibliothek mit hellen Fenstern, Laternen, Schneemann */
function campus(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.56)} H-20 Z`)
  let stars = ''
  for (let x = 30 + r() * 30; x < W - 20; x += 36 + r() * 60) stars += circle(x, H * (0.03 + r() * 0.2), 1 + r() * 0.6)
  add(out, 'star', stars)
  mountains(c, 'far2', 'sanft', {
    base: 0.44,
    top: 0.22,
    vary: 0.05,
    wide: [1.3, 2.0],
    gap: [-0.3, 0.1],
    shoulders: 1,
  })
  // Lehrgebäude und Bibliothek
  const lx = between(c, W * 0.45)
  const lib = library(lx, H * 0.47, H * 0.75, H * 0.2, r)
  add(out, 'arch-far', lib.body)
  add(out, 'roof', lib.dark)
  add(out, 'glow', lib.lit)
  add(out, 'snow', lib.snow)
  // links ein Wohnheim: hoch und schmal, viele kleine Fenster, spät noch einige hell
  {
    const bx = between(c, W * 0.15)
    const w = H * 0.3
    const h = H * 0.27
    const x = bx - w / 2
    let lit = ''
    let dark = ''
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 7; i++) {
        const cell = rect(x + w * 0.07 + (i * w * 0.86) / 7, H * 0.47 - h + h * 0.08 + j * h * 0.15, (w * 0.86) / 7 - 2.5, h * 0.08)
        if (r() < 0.35) lit += cell
        else dark += cell
      }
    add(out, 'arch-far', rect(x, H * 0.47 - h, w, h) + `M${f(x - 3)} ${f(H * 0.47 - h)} L${f(bx)} ${f(H * 0.47 - h - H * 0.05)} L${f(x + w + 3)} ${f(H * 0.47 - h)} Z`)
    add(out, 'roof', dark)
    add(out, 'glow', lit)
    add(out, 'snow', `M${f(x - 3)} ${f(H * 0.47 - h)} L${f(bx)} ${f(H * 0.47 - h - H * 0.05)} L${f(x + w + 3)} ${f(H * 0.47 - h)} l-3 -1 L${f(bx)} ${f(H * 0.47 - h - H * 0.05 + 2.5)} L${f(x)} ${f(H * 0.47 - h - 1)} Z`)
  }
  // rechts das Lehrgebäude: breit und niedrig, Säulen am Eingang, nur ein Flur noch hell
  {
    const bx = between(c, W * 0.8)
    const w = H * 0.6
    const h = H * 0.12
    const x = bx - w / 2
    let cols = ''
    for (let i = 0; i < 6; i++) cols += rect(bx - w * 0.14 + i * w * 0.056, H * 0.47 - h * 0.85, 2, h * 0.85)
    let lit = ''
    let dark = ''
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 14; i++) {
        if (i >= 5 && i <= 8) continue
        const cell = rect(x + w * 0.04 + (i * w * 0.92) / 14, H * 0.47 - h + h * 0.18 + j * h * 0.38, (w * 0.92) / 14 - 3, h * 0.22)
        if (j === 1 && r() < 0.5) lit += cell
        else dark += cell
      }
    add(out, 'arch-far', rect(x, H * 0.47 - h, w, h) + rect(bx - w * 0.17, H * 0.47 - h - h * 0.35, w * 0.34, h * 0.35))
    add(out, 'roof', dark + cols)
    add(out, 'glow', lit)
    add(out, 'snow', rect(x - 2, H * 0.47 - h - 1.5, w + 4, 2) + rect(bx - w * 0.17 - 2, H * 0.47 - h * 1.35 - 1.5, w * 0.34 + 4, 2))
  }
  // kahle Bäume mit Schnee zwischen den Gebäuden
  for (let x = 40 + r() * 60; x < W - 40; x += 120 + r() * 160) {
    if (!free(c, x, 10)) continue
    const th = H * (0.1 + r() * 0.1)
    add(out, 'farline', bareTree(x, H * 0.47, th, r, r() < 0.5 ? 1 : -1))
    add(out, 'snow', flakes(r, x - th * 0.3, x + th * 0.3, H * 0.47 - th, H * 0.47 - th * 0.3, 18))
  }
  // Uhr über dem Eingang der Bibliothek
  add(out, 'wall', circle(lx, H * 0.47 - H * 0.2 * 1.19, H * 0.025))
  add(out, 'ink', `M${f(lx)} ${f(H * 0.47 - H * 0.238)} v${f(-H * 0.015)} M${f(lx)} ${f(H * 0.47 - H * 0.238)} l${f(H * 0.01)} ${f(H * 0.006)}`)
  mist(c, 0.44, 0.18)
  add(out, 'mid', hills(r, W, H * 0.74, H * 0.02, 220, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 220, H))
  add(out, 'snow', hills(r, W, H * 0.95, H * 0.004, 240, H).replace(/Z$/, '') + ' Z')
  // unten: Laternen, ein Schneemann, Fahrräder unter Schnee, Studierende mit Tasche auf dem Weg zur Bibliothek
  lowSpots(c, 80 + r() * 60, 180, 30).forEach((x, i) => {
    if (i === 1) {
      const s = snowman(x, H * 0.975, H * 0.13)
      add(out, 'wall', s.body)
      add(out, 'inkfill', s.hat)
      add(out, 'accent', s.color)
      return
    }
    const k = i % 4
    if (k === 2) {
      for (let b = 0; b < 3; b++) {
        add(out, 'ink', bicycle(x - H * 0.09 + b * H * 0.05, H * 0.975, H * 0.04))
        add(out, 'snow', rect(x - H * 0.09 + b * H * 0.05 + H * 0.02, H * 0.975 - H * 0.045, H * 0.045, 1.6))
      }
      return
    }
    if (k === 3) {
      for (const [dx, sc] of [[-0.05, 1], [0.05, 0.95]]) {
        const p = shopper(x + dx * H, H * 0.975, H * 0.11 * sc, 1)
        add(out, 'ink', p.body)
        add(out, 'inkfill', p.head)
        add(out, 'accent', p.bag)
      }
      return
    }
    lampAt(c, x, H * 0.18, i % 2 ? -1 : 1)
  })
  add(out, 'ink', bareTree(12, H * 0.97, H * 0.44, r, 1))
  add(out, 'flake', flakes(r, W * 0.7, W, H * 0.25, H * 0.95, 0.6))
}

/** HSK 2, Einheit 6, Frühlingsfest bei Oma und Opa: Feuerwerk über den Dächern, Laternenketten, Markt am Tempel, Tor mit Spruchbändern */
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
  // Altstadtgasse: Häuser in Gruppen, manche mit zweitem Stock, ab und zu eine Opernbühne vom Tempelmarkt (戏台). Die
  // Laternen hängen unter den Traufen, Laternenketten nur zwischen zwei Traufen derselben Gruppe
  let roofs = ''
  let walls = ''
  let cords = ''
  let reds = ''
  let halos = ''
  const y0 = H * 0.47
  const ls = H * 0.017
  const hang = (x: number, y: number) => {
    const l = lantern(x, y + ls * 2.4, ls)
    cords += l.cord
    reds += l.body
    halos += circle(x, y + ls * 2.4, ls * 2)
  }
  // dahinter die Dächer der übrigen Stadt als blasse Reihe, damit die Gasse nicht im Leeren steht
  let town = ''
  for (let x = -20 + r() * 20; x < W + 20; x += H * (0.1 + r() * 0.06)) {
    const w = H * (0.1 + r() * 0.05)
    const h = H * (0.05 + r() * 0.05)
    town += rect(x - w * 0.4, y0 - h, w * 0.8, h) + roof(x, y0 - h + 1, w, H * 0.03)
  }
  add(out, 'far', town)
  for (let gx = -10 + r() * 30; gx < W; gx += H * (1.1 + r() * 0.8)) {
    let x = gx
    const n = 2 + Math.floor(r() * 3)
    let prev: Pt | null = null
    for (let i = 0; i < n; i++) {
      const kind = r()
      const w = H * (0.2 + r() * 0.05)
      const h = H * (0.075 + r() * 0.02)
      const rh = H * 0.045
      walls += rect(x - w * 0.42, y0 - h, w * 0.84, h)
      roofs += roof(x, y0 - h + 1, w, rh)
      // Traufkanten: dort setzen Ketten an
      const left = { x: x - w / 2, y: y0 - h + 1 - rh * 0.4 }
      const right = { x: x + w / 2, y: y0 - h + 1 - rh * 0.4 }
      if (kind < 0.3) {
        walls += rect(x - w * 0.22, y0 - h - H * 0.06, w * 0.44, H * 0.05)
        roofs += roof(x, y0 - h - H * 0.055, w * 0.72, rh * 1.1)
        hang(x, y0 - h - H * 0.055)
      } else if (kind < 0.42) {
        walls += rect(x - w * 0.5, y0 - H * 0.03, w, H * 0.03)
        walls += rect(x - w * 0.42, y0 - h - H * 0.03, w * 0.05, h) + rect(x + w * 0.37, y0 - h - H * 0.03, w * 0.05, h)
        roofs += roof(x, y0 - h - H * 0.025, w * 1.2, rh * 1.3)
      }
      for (const k of [-0.25, 0.25]) hang(x + k * w, y0 - h + 1)
      if (prev && left.x - prev.x > ls * 3 && left.x - prev.x < H * 0.12) {
        const s2 = lanternString(prev.x, left.x, prev.y, H * 0.012, Math.max(2, Math.round((left.x - prev.x) / (ls * 2.2))), ls * 0.6)
        cords += s2.line
        reds += s2.bodies
      }
      prev = right
      x += w * (1.02 + r() * 0.25)
    }
  }
  add(out, 'arch-far', walls)
  add(out, 'roof', roofs)
  add(out, 'halo', halos)
  add(out, 'twig', cords)
  add(out, 'accent', reds)
  mist(c, 0.46, 0.16)
  add(out, 'mid', hills(r, W, H * 0.75, H * 0.02, 220, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.008, 220, H))
  // Tor mit Spruchbändern am Anfang, dann Marktstände und Knallfrösche
  const d = festiveDoor(between(c, 60, true), H * 0.975, H * 0.24, H * 0.13)
  add(out, 'arch-far', d.wall)
  add(out, 'roof', d.door + d.roof)
  add(out, 'accent', d.red)
  lowSpots(c, 240 + r() * 60, 190, 34).forEach((x, i) => {
    if (i % 3 === 0) {
      const s = stall(x - H * 0.08, H * 0.975, H * 0.16)
      add(out, 'ink', s.frame)
      add(out, 'accent', s.stripes)
      add(out, 'wall', s.plain)
    } else if (i % 3 === 1) lampAt(c, x, H * 0.16, i % 2 ? -1 : 1)
    else {
      const fc = firecrackers(x, H * 0.82, H * 0.12)
      add(out, 'ink', fc.cord)
      add(out, 'accent', fc.reds)
    }
  })
}

/** HSK 2, Einheit 7, Besuch aus Hamburg: Flughafen mit startendem Flugzeug, dann der Eckturm am Palastgraben im Vorfrühling */
function flug(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.55 + r() * 100, 0.12)
  mountains(c, 'far2', 'sanft', {
    base: 0.44,
    top: 0.22,
    vary: 0.06,
    wide: [1.2, 2.0],
    gap: [-0.3, 0.2],
    shoulders: 2,
  })
  // links der Flughafen: flache Halle, Kontrollturm, Flugzeug steigt mit Kondensstreifen
  add(out, 'arch-far', `M-10 ${f(H * 0.47)} V${f(H * 0.43)} Q${f(W * 0.12)} ${f(H * 0.38)} ${f(W * 0.24)} ${f(H * 0.43)} V${f(H * 0.47)} Z`)
  add(out, 'arch-far', controlTower(between(c, W * 0.2), H * 0.47, H * 0.3))
  const px = between(c, W * 0.12)
  add(out, 'cloud', `M${f(px - H * 0.5)} ${f(H * 0.34)} Q${f(px - H * 0.25)} ${f(H * 0.28)} ${f(px - H * 0.06)} ${f(H * 0.2)}`)
  add(out, 'arch', plane(px, H * 0.18, H * 0.22, 14))
  // rechts der Palast: Mauer mit Abdeckung, Eckturm, Jasmin hängt über die Kante
  const wx0 = W * 0.42
  add(out, 'arch-far', rect(wx0, H * 0.4, W - wx0 + 20, H * 0.08))
  add(out, 'roof', rect(wx0 - 3, H * 0.4 - 3, W - wx0 + 26, 3.5))
  const ct = cornerTower(between(c, W * 0.66), H * 0.4, H * 0.42)
  add(out, 'arch', ct.hall)
  add(out, 'roof', ct.roofs)
  for (let x = wx0 + 30 + r() * 40; x < W - 40; x += 160 + r() * 120) {
    const j = jasmine(x, H * 0.4, H * 0.14, r)
    add(out, 'twig', j.twigs)
    add(out, 'glow', j.flowers)
  }
  mist(c, 0.46, 0.14)
  add(out, 'mid', hills(r, W, H * 0.74, H * 0.02, 220, H))
  // Graben unten mit Spiegelung des Turms
  waterBand(c, 0.88)
  // unten am Graben: Reisende mit Rollkoffern, wie Lenas Familie
  add(out, 'ground', `M-20 ${f(H * 0.955)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  lowSpots(c, 160 + r() * 60, 330, 34).forEach((x, i) => {
    const t = traveller(x, H * 0.985, H * 0.11, i % 2 ? -1 : 1)
    add(out, 'ink', t.body)
    add(out, 'inkfill', t.head)
    add(out, i % 3 ? 'roof' : 'accent', t.case)
  })
  add(out, 'bird', geese(W * 0.36, H * 0.08, 3))
}

/** HSK 2, Einheit 8, Lenas Geburtstag: blühende Pfirsichbäume, lange Brücke mit vielen Bögen, Schwalben */
function pfirsich(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 100 + r() * 80)
  mountains(c, 'far2', 'sanft', {
    base: 0.44,
    top: 0.18,
    vary: 0.08,
    wide: [1.0, 1.6],
    gap: [-0.2, 0.3],
    shoulders: 2,
  })
  const front = mountains(c, 'far', 'sanft', {
    base: 0.5,
    top: 0.28,
    vary: 0.08,
    wide: [0.7, 1.1],
    gap: [0.3, 1.0],
    shoulders: 1,
  })
  // blühende Haine auf dem Hügelkamm: mehrere Bäume dicht beieinander, verschieden groß
  for (let x = 60 + r() * 80; x < W - 60; x += 150 + r() * 200) {
    const n = 2 + Math.floor(r() * 4)
    for (let k = 0; k < n; k++) {
      const tx = x + k * (12 + r() * 16)
      const y = crestAt(front, H * 0.5, tx, 'sanft') + 3 + r() * 6
      if (y > H * 0.49) continue
      const t = peachTree(tx, y, H * (0.06 + r() * 0.06), r)
      add(out, 'farline', t.branches)
      add(out, 'blossom', t.blossoms)
    }
  }
  // See mit langer Brücke
  waterBand(c, 0.5)
  const bw = Math.min(W * 0.4, H * 2.6)
  const bx = between(c, W * 0.55)
  const br = multiArchBridge(bx, H * 0.5, bw, 13)
  add(out, 'arch', br.body)
  add(out, 'ripple', br.mirror)
  mist(c, 0.48, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.025, 200, H))
  add(out, 'ground', hills(r, W, H * 0.93, H * 0.01, 220, H))
  // große Pfirsichbäume vorn am Rand und kleine zwischen den Stationen
  const big = peachTree(20, H * 0.97, H * 0.5, r)
  add(out, 'ink', big.branches)
  add(out, 'blossom', big.blossoms)
  for (const x of lowSpots(c, 220 + r() * 80, 340, 36)) {
    const t = peachTree(x, H * 0.975, H * 0.19, r)
    add(out, 'ink', t.branches)
    add(out, 'blossom', t.blossoms)
  }
  // Blütenblätter treiben vom großen Baum über die Rolle
  let petals = ''
  for (let i = 0; i < 26; i++) {
    const px = H * 0.1 + r() * Math.min(W * 0.5, H * 3)
    const py = H * (0.15 + r() * 0.35) + px * 0.05
    petals += `M${f(px)} ${f(py)} q${f(1.6)} ${f(-1.4)} ${f(3.2)} 0 q${f(-1.6)} ${f(1.4)} ${f(-3.2)} 0 Z`
  }
  add(out, 'blossom', petals)
  let sw = ''
  for (let i = 0; i < 4; i++) sw += swallow(W * (0.3 + i * 0.17) + r() * 60, H * (0.08 + r() * 0.12), H * 0.035, i % 2 ? -1 : 1)
  add(out, 'bird', sw)
}

/* ------------------------------------------------------------- Rollen von HSK 3 ------------------------------------------------------------- */

/** Reihenfolge der Dinge im unteren Streifen: erst jedes einmal, danach nur noch die, die sich wiederholen dürfen */
function lowOrder<T>(i: number, once: T[], again: T[]): T {
  return i < once.length ? once[i] : again[(i - once.length) % again.length]
}

/** HSK 3, Wohnung für zwei: Wohnanlage im Mai, Wohnblöcke mit Balkonen und Wäsche, Pappeln, Tor mit Schranke, Umzug */
function wohnanlage(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.7 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.2, vary: 0.06, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  // dahinter blasse Hochhäuser (塔楼) als Silhouetten, davor Wohnblöcke in Gruppen, dazwischen Pappelreihen
  const y0 = H * 0.48
  let far = ''
  for (let x = -20 + r() * 40; x < W + 20; x += H * (0.3 + r() * 0.5)) {
    const w = H * (0.09 + r() * 0.04)
    const h = H * (0.24 + r() * 0.08)
    far += rect(x, y0 - H * 0.02 - h, w, h) + rect(x + w * 0.35, y0 - H * 0.02 - h - H * 0.02, w * 0.3, H * 0.02)
  }
  add(out, 'far', far)
  const blocks = { body: '', lines: '', balconies: '', ac: '', poles: '', cloth: '', cloth2: '', cap: '' }
  let trunks = ''
  let crowns = ''
  for (let gx = -H * 0.2 + r() * H * 0.2; gx < W + H * 0.1; ) {
    const n = 1 + Math.floor(r() * 3)
    const gh = H * (0.13 + r() * 0.1)
    const pitched = r() < 0.5
    for (let i = 0; i < n; i++) {
      const w = H * (0.3 + r() * 0.2)
      const h = gh + (i % 2) * H * 0.03 * (r() < 0.5 ? 1 : -1)
      const b = slabBlock(gx, y0, w, h, H, r, pitched)
      for (const k of Object.keys(blocks) as (keyof typeof blocks)[]) blocks[k] += b[k]
      gx += w + H * (0.025 + r() * 0.03)
    }
    // Pappelreihe in der Lücke, verschieden hoch
    const pn = 2 + Math.floor(r() * 4)
    for (let k = 0; k < pn; k++) {
      const p = poplar(gx + k * H * (0.045 + r() * 0.02), y0 + H * 0.01, H * (0.17 + r() * 0.1), r)
      trunks += p.trunk
      crowns += p.crown
    }
    gx += pn * H * 0.055 + H * (0.06 + r() * 0.22)
  }
  add(out, 'arch-far', blocks.body)
  add(out, 'roof', blocks.cap)
  add(out, 'farline', blocks.lines)
  add(out, 'wall', blocks.balconies)
  add(out, 'roof', blocks.ac)
  add(out, 'twig', blocks.poles)
  add(out, 'accent', blocks.cloth)
  add(out, 'blossom', blocks.cloth2)
  add(out, 'farline', trunks)
  add(out, 'arch', crowns)
  mist(c, 0.44, 0.18)
  add(out, 'mid', hills(r, W, H * 0.75, H * 0.02, 220, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.008, 220, H))
  // unten: Tor mit Schranke am Anfang, dann Umzugswagen, Sofaträger und Rosenzäune
  const gx = between(c, 50, true) - H * 0.12
  const g = estateGate(gx, H * 0.975, H * 0.17)
  add(out, 'arch-far', g.wall)
  add(out, 'wall', g.win + g.arm)
  add(out, 'accent', g.stripes)
  // zwei rote Laternen unter dem Dach des Pförtnerhäuschens
  const ghx = gx + H * 0.17 * 0.24
  for (const lx of [ghx + H * 0.012, ghx + H * 0.072]) {
    const l = hangLantern(lx, H * 0.975 - H * 0.17 * 0.62, H * 0.045)
    add(out, 'accent', l.red)
    add(out, 'glow', l.gold)
  }
  lowSpots(c, 300 + r() * 60, 190, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 3, 5, 2], [2, 4, 5])
    if (k === 5) {
      // Pavillon im Hof, zwei Nachbarn spielen darunter Karten
      const pv = gardenPavilion(x, H * 0.975, H * 0.24)
      add(out, 'ink', pv.posts + pv.bench)
      add(out, 'roof', pv.tiles)
      person(c, x - H * 0.05, H * 0.085, 1, 'sitz', H * 0.975)
      person(c, x + H * 0.05, H * 0.085, -1, 'sitz', H * 0.975)
    } else if (k === 4) {
      // zwei Nachbarinnen auf der Bank
      add(out, 'ink', bench(x - H * 0.1, H * 0.975, H * 0.2, H * 0.08))
      person(c, x - H * 0.05, H * 0.1, 1, 'sitz', H * 0.975 - H * 0.006)
      person(c, x + H * 0.05, H * 0.1, -1, 'sitz', H * 0.975 - H * 0.006)
    } else if (k === 0) {
      const t = movingTruck(x - H * 0.2, H * 0.975, H * 0.2)
      add(out, 'wall', t.box)
      add(out, 'roof', t.cab + t.cartons)
      add(out, 'arch-far', t.win)
      add(out, 'inkfill', t.wheels)
      add(out, 'ink', t.tape)
    } else if (k === 1) sofaCarry(c, x - H * 0.05, H * 0.1)
    else if (k === 3) {
      // die neuen Nachbarn: Eltern mit kleinem Kind an der Hand
      person(c, x - H * 0.05, H * 0.115, 1, 'geh')
      person(c, x + H * 0.01, H * 0.06, 1, 'geh')
      person(c, x + H * 0.06, H * 0.11, -1, 'steh')
    } else {
      const rf = roseFence(x - H * 0.13, H * 0.975, H * 0.26, H * 0.07, r)
      add(out, 'ink', rf.fence)
      add(out, 'inkfill', rf.leaves)
      add(out, 'blossom', rf.roses)
    }
  })
  // große Pappeln an beiden Rändern
  for (const [x, h] of [
    [16, 0.55],
    [W - 26, 0.5],
  ]) {
    const p = poplar(x, H * 0.975, H * h, r)
    add(out, 'ink', p.trunk)
    add(out, 'inkfill', p.crown)
  }
}

/** HSK 3, In Haorans Firma: Geschäftsviertel am Juniabend, Glastürme mit Abendsonne, Turm mit Schleife, Baukräne */
function geschaeftsviertel(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.5)} H-20 Z`)
  // tief stehende Sonne, halb hinter den Türmen
  add(out, 'sun', circle(W * 0.52 + r() * 80, H * 0.3, H * 0.07))
  for (let x = 200 + r() * 200; x < W - 120; x += 460 + r() * 260) add(out, 'cloud', cloudStroke(x, H * (0.08 + r() * 0.06), 60 + r() * 40))
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.26, vary: 0.05, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // Baukräne zwischen den Türmen
  let frames = ''
  let heavy = ''
  let loads = ''
  for (let x = W * 0.18 + r() * 80; x < W - 80; x += W * 0.42 + r() * 120) {
    const cr = towerCrane(x, y0, H * (0.36 + r() * 0.06), r() < 0.5 ? 1 : -1)
    frames += cr.frame
    heavy += cr.heavy
    loads += cr.load
  }
  add(out, 'midline', frames)
  add(out, 'arch', heavy)
  add(out, 'roof', loads)
  // Türme in Gruppen, der Turm mit Schleife nur einmal
  const t = { body: '', lines: '', shine: '', lit: '' }
  const loopAt = between(c, W * 0.62)
  let loop = false
  for (let x = -H * 0.1 + r() * H * 0.1; x < W + H * 0.1; ) {
    if (!loop && x > loopAt - H * 0.2) {
      const lt = loopTower(x, y0, H * 0.3, H * 0.34)
      add(out, 'arch-far', lt.body)
      add(out, 'farline', lt.lines)
      loop = true
      x += H * 0.42
      continue
    }
    // eine Gruppe aus drei bis sechs Türmen, die höchsten in der Mitte, danach Luft
    const n = 3 + Math.floor(r() * 4)
    for (let i = 0; i < n; i++) {
      const w = H * (0.07 + r() * 0.06)
      const peak = 1 - Math.abs(i - (n - 1) / 2) / n
      const h = H * (0.12 + peak * 0.16 + r() * 0.08)
      const g = glassTower(x, y0, w, h, Math.floor(r() * 3), r)
      t.body += g.body
      t.lines += g.lines
      t.shine += g.shine
      t.lit += g.lit
      x += w + H * (0.01 + r() * 0.025)
    }
    x += H * (0.25 + r() * 0.35)
  }
  add(out, 'arch-far', t.body)
  add(out, 'farline', t.lines)
  add(out, 'halo', t.shine)
  add(out, 'glow', t.lit)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.75, H * 0.02, 220, H))
  add(out, 'ground', `M-20 ${f(H * 0.955)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  // unten auf dem Platz: Leute mit Aktentasche, Pflanzkästen, eine Bushaltestelle
  lowSpots(c, 160 + r() * 60, 180, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 1, 2])
    if (k === 0 || k === 2) {
      commuter(c, x - H * 0.03, H * 0.11, i % 3 ? 1 : -1)
      if (k === 2) commuter(c, x + H * 0.05, H * 0.105, -1)
    } else if (k === 1) {
      const p = planter(x - H * 0.09, H * 0.975, H * 0.18, H * 0.04)
      add(out, 'arch', p.box)
      add(out, 'inkfill', p.bush)
    } else {
      const b = busStop(x - H * 0.08, H * 0.975, H * 0.11)
      add(out, 'ink', b.frame)
      add(out, 'glow', b.panel)
      add(out, 'accent', b.sign)
    }
  })
  // Glasfront am linken Rand, ganz nah
  const edge = glassTower(-H * 0.06, H * 0.975, H * 0.12, H * 0.72, 0, r)
  add(out, 'arch', edge.body)
  add(out, 'farline', edge.lines)
  add(out, 'halo', edge.shine)
}

/** HSK 3, Opa im Krankenhaus: Krankenhaus am Junimorgen, Garten mit Schnurbäumen und blühenden Granatäpfeln, Taiji, Bänke */
function krankenhausgarten(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 60, 0.12)
  mountains(c, 'far2', 'sanft', { base: 0.43, top: 0.22, vary: 0.06, wide: [1.2, 2.0], gap: [-0.3, 0.2], shoulders: 2 })
  const y0 = H * 0.48
  // das Krankenhaus einmal in der Mitte, rundherum Schnurbäume auf dem Gelände
  const hw = H * 1.7
  const hx = between(c, W * 0.42) - hw * 0.45
  const ho = hospital(hx, y0, hw, H)
  add(out, 'arch-far', ho.body)
  add(out, 'farline', ho.lines)
  add(out, 'wall', ho.glass)
  add(out, 'arch', ho.garden)
  let trunks = ''
  let crowns = ''
  let fl = ''
  // Bäume in Gruppen von ein bis drei, verschieden groß, dazwischen freie Wiese
  for (let x = 30 + r() * 60; x < W - 20; x += H * (0.5 + r() * 0.5)) {
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.16 + r() * 0.06)
      if (tx > hx - H * 0.08 && tx < hx + hw + H * 0.08) continue
      const t = scholarTree(tx, y0 + H * 0.01, H * (0.12 + r() * 0.12), r)
      trunks += t.trunk
      crowns += t.crown
      fl += t.flowers
    }
  }
  add(out, 'farline', trunks)
  add(out, 'arch', crowns)
  add(out, 'wall', fl)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.75, H * 0.02, 220, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.008, 220, H))
  // unten im Garten: Bank mit Opa und Besuch, Rollstuhl, Taiji, Obststand, blühende Granatäpfel
  lowSpots(c, 180 + r() * 60, 180, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 4, 1, 6, 5, 3, 2], [4, 2, 0, 6])
    if (k === 6) {
      // ein alter Herr spielt Erhu auf dem Hocker
      const s2 = H * 0.11
      person(c, x, s2, 1, 'sitz', H * 0.975)
      add(out, 'ink', rect(x - s2 * 0.1, H * 0.975 - s2 * 0.36, s2 * 0.3, s2 * 0.04) + `M${f(x + s2 * 0.22)} ${f(H * 0.975 - s2 * 0.3)} V${f(H * 0.975 - s2 * 1.1)} M${f(x + s2 * 0.02)} ${f(H * 0.975 - s2 * 0.52)} L${f(x + s2 * 0.5)} ${f(H * 0.975 - s2 * 0.46)}`)
      add(out, 'inkfill', rect(x + s2 * 0.17, H * 0.975 - s2 * 0.42, s2 * 0.1, s2 * 0.1))
    } else if (k === 5) {
      // alter Herr führt seinen Vogel aus: der Käfig hängt an seiner Hand
      const hand = person(c, x, H * 0.115, 1, 'schau')
      const cage = birdcage(hand.x, hand.y, H * 0.085)
      add(out, 'ink', cage.cage)
      add(out, 'accent', cage.bird)
    } else if (k === 0) {
      add(out, 'ink', bench(x - H * 0.1, H * 0.975, H * 0.2, H * 0.08))
      person(c, x - H * 0.06, H * 0.1, 1, 'sitz', H * 0.975 - H * 0.006)
      person(c, x + H * 0.05, H * 0.1, -1, 'sitz', H * 0.975 - H * 0.006)
    } else if (k === 1) {
      const wc = wheelchair(x + H * 0.03, H * 0.975, H * 0.13, 1)
      add(out, 'ink', wc.frame)
      add(out, 'ink', wc.wheels)
      person(c, x + H * 0.03, H * 0.09, 1, 'sitz', H * 0.975 - H * 0.025)
      person(c, wc.grip.x - H * 0.04, H * 0.11, 1, 'schieb')
    } else if (k === 2) {
      person(c, x - H * 0.04, H * 0.11, 1, 'taiji')
      person(c, x + H * 0.05, H * 0.105, 1, 'taiji')
    } else if (k === 3) {
      const fs = fruitStand(x - H * 0.06, H * 0.975, H * 0.13)
      add(out, 'ink', fs.frame)
      add(out, 'roof', fs.basket)
      add(out, 'glow', fs.bananas)
      add(out, 'accent', fs.apples)
      add(out, 'wall', fs.shade)
    } else {
      const p = pomegranate(x, H * 0.975, H * 0.17, r)
      add(out, 'ink', p.stems)
      add(out, 'inkfill', p.leaves)
      add(out, 'accent', p.flowers)
    }
  })
  // Schnurbaum am linken Rand, zum größten Teil außerhalb des Bilds
  const big = scholarTree(-6, H * 0.975, H * 0.5, r)
  add(out, 'ink', big.trunk)
  add(out, 'inkfill', big.crown)
  add(out, 'wall', big.flowers)
  const p = pomegranate(W - 16, H * 0.975, H * 0.22, r)
  add(out, 'ink', p.stems)
  add(out, 'inkfill', p.leaves)
  add(out, 'accent', p.flowers)
}

/**
 * HSK 3, Mit dem Zug nach Qingdao: Qingdao im Juli, Fischerdörfer mit grauen Dächern am grünen Hang, die Felsgipfel des Laoshan mit
 * Tempel, langer Steg mit Huilan-Pavillon, Dschunken mit Lattensegeln, Algenfelder in der Bucht, Strand mit Trockengestellen
 */
function kueste(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.6 + r() * 100, 0.1)
  const y0 = H * 0.47
  // Hügel mit Dörfern links, die Felsgipfel des Laoshan rechts; dazwischen offenes Meer
  const hillsL: Peak[] = []
  for (let x = -H * 0.2; x < W * 0.4; x += H * (0.5 + r() * 0.3)) hillsL.push({ x, y: H * (0.2 + r() * 0.06), w: H * (0.6 + r() * 0.3) })
  hillsL.push({ x: W * 0.4, y: H * 0.32, w: H * 0.5 })
  const lao: Peak[] = []
  for (let x = W * 0.78; x < W + H * 0.4; x += H * (0.16 + r() * 0.14))
    lao.push({ x, y: H * (0.1 + r() * 0.16 + (x < W * 0.82 ? 0.1 : 0)), w: H * (0.22 + r() * 0.16) })
  add(out, 'water', `M-20 ${f(y0 - H * 0.04)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  add(out, 'far', skyline(hillsL, y0, H, 'sanft') + skyline(lao, y0, H, 'steil'))
  // Granit: Risse von den Gipfeln abwärts und runde Blöcke an den Hängen
  let cracks = ''
  for (const p of lao) {
    const rise = y0 - p.y
    cracks += `M${f(p.x - p.w * 0.04)} ${f(p.y + rise * 0.08)} q${f(-p.w * 0.06)} ${f(rise * 0.2)} ${f(-p.w * 0.16)} ${f(rise * 0.34)}`
    cracks += `M${f(p.x + p.w * 0.05)} ${f(p.y + rise * 0.14)} q${f(p.w * 0.02)} ${f(rise * 0.16)} ${f(p.w * 0.12)} ${f(rise * 0.26)}`
  }
  add(out, 'farline', cracks)
  // Dörfer am Hang: Häuser von hinten nach vorn, dazwischen Baumgruppen
  const onSlope = (peaks: Peak[], style: PeakStyle, x: number) => {
    const crest = crestAt(peaks, y0, x, style)
    return crest < y0 - H * 0.04 ? crest + (y0 - crest) * (0.15 + r() * 0.65) : null
  }
  const houses: { x: number; y: number; w: number; k: number }[] = []
  for (const pk of hillsL) {
    const n = 1 + Math.floor(r() * 2)
    for (let q = 0; q < n; q++) {
      const cx = pk.x + (r() - 0.5) * pk.w * 0.9
      const m = 3 + Math.floor(r() * 4)
      for (let i = 0; i < m; i++) {
        const x = cx + (r() - 0.5) * H * 0.4
        if (x < -10 || x > W + 10) continue
        const y = onSlope(hillsL, 'sanft', x)
        if (y === null) continue
        houses.push({ x, y, w: H * (0.03 + r() * 0.02), k: r() })
      }
    }
  }
  let trees = ''
  for (let x = -10 + r() * 30; x < W * 0.5; x += H * (0.06 + r() * 0.1)) {
    const y = onSlope(hillsL, 'sanft', x)
    if (y === null) continue
    for (let k = 0; k < 3; k++) trees += circle(x + (k - 1) * H * 0.012, y - H * (0.01 + (k % 2) * 0.008), H * (0.009 + r() * 0.006))
  }
  add(out, 'arch', trees)
  let blocks = ''
  for (let x = W * 0.76; x < W + 10; x += H * (0.04 + r() * 0.07)) {
    const y = onSlope(lao, 'steil', x)
    if (y === null) continue
    const b = H * (0.01 + r() * 0.012)
    blocks += `M${f(x - b)} ${f(y)} Q${f(x - b)} ${f(y - b * 1.1)} ${f(x)} ${f(y - b * 1.1)} Q${f(x + b * 1.2)} ${f(y - b)} ${f(x + b)} ${f(y)} Z`
  }
  add(out, 'arch-far', blocks)
  houses.sort((a, b) => a.y - b.y)
  for (const h of houses) {
    const fh = tileHouse(h.x, h.y, h.w, h.w * 0.62, h.k)
    add(out, 'wall', fh.wall)
    add(out, 'roof', fh.tiles)
    add(out, 'arch-far', fh.win)
  }
  // Tempel am Fuß der Felsen, nahe am Wasser
  const tx = between(c, W * 0.8)
  const tp = shoreTemple(tx, y0 - H * 0.025, H * 0.075)
  add(out, 'accent', tp.red)
  add(out, 'roof', tp.tiles)
  // Steg vom Fuß der Stadt hinaus mit Pavillon
  // der Pavillon an der Spitze steht zwischen zwei Stationen, nie hinter einer
  const px0 = W * 0.36
  const px1 = between(c, px0 + Math.min(W * 0.18, H * 1.4)) + H * 0.05
  const pier = longPier(px0, px1, y0 + H * 0.005, H)
  add(out, 'arch', pier.deck + pier.hall)
  add(out, 'ink', pier.posts)
  add(out, 'glow', pier.roofs)
  // Algenfelder: Reihen von Schwimmern an Leinen, nur wo keine Station davor steht
  let lines = ''
  let floats = ''
  for (let x = W * 0.5 + r() * 60; x < W * 0.76; x += 240 + r() * 180) {
    const len = H * (0.3 + r() * 0.15)
    for (let row = 0; row < 3; row++) {
      const yy = y0 + H * (0.006 + row * 0.012)
      const x0 = x + row * H * 0.05
      lines += `M${f(x0)} ${f(yy)} H${f(x0 + len)}`
      for (let fx = x0; fx <= x0 + len; fx += H * 0.03) floats += circle(fx, yy, 1.3)
    }
  }
  add(out, 'farline', lines)
  add(out, 'arch', floats)
  // Dschunken mit roten Lattensegeln am Horizont, eine größere nah vor dem Dorf; dazu das Ausflugsboot beim Steg
  let hulls = ''
  let sails = ''
  let battens = ''
  let masts = ''
  const ships = [] as { x: number; y: number; s: number; d: number }[]
  for (let x = W * 0.5 + r() * 60; x < W * 0.74; x += 110 + r() * 140)
    ships.push({ x, y: y0 - H * 0.004 + r() * H * 0.02, s: H * (0.045 + r() * 0.03), d: r() < 0.5 ? 1 : -1 })
  ships.push({ x: between(c, W * 0.2), y: y0 + H * 0.07, s: H * 0.12, d: 1 })
  for (const sh of ships) {
    const j = junk(sh.x, sh.y, sh.s, sh.d)
    hulls += j.hull
    sails += j.sail
    battens += j.battens
    masts += j.mast
  }
  add(out, 'arch', hulls)
  add(out, 'ink', masts)
  add(out, 'accent', sails)
  add(out, 'farline', battens)
  const tb = tourBoat(px1 + H * 0.25, y0 + H * 0.05, H * 0.16)
  add(out, 'arch', tb.hull)
  add(out, 'wall', tb.cabin)
  add(out, 'arch-far', tb.win)
  add(out, 'ink', tb.flag)
  let gulls = ''
  for (let i = 0; i < 5; i++) gulls += gull(W * (0.15 + i * 0.17) + r() * 60, H * (0.1 + r() * 0.14), H * 0.025)
  add(out, 'bird', gulls)
  mist(c, 0.46, 0.16)
  // Wellenlinien nur nahe am Strand, damit die Beschriftungen frei bleiben
  let waves = ''
  for (let x = r() * 40; x < W; x += 60 + r() * 70) waves += `M${f(x)} ${f(H * 0.86)} q${f(8)} -3 ${f(16)} 0 t${f(16)} 0`
  add(out, 'ripple', waves)
  // Strand: Sand, Schirme, Leute, Trockengestelle mit Fisch und Tintenfisch
  add(out, 'ground', `M-20 ${f(H * 0.905)} Q${f(W * 0.25)} ${f(H * 0.89)} ${f(W * 0.5)} ${f(H * 0.905)} T${f(W + 20)} ${f(H * 0.9)} V${f(H + 2)} H-20 Z`)
  lowSpots(c, 180 + r() * 60, 180, 34).forEach((x, i) => {
    const k = i % 5
    if (k === 0 || k === 3) {
      const u = beachUmbrella(x - H * 0.02, H * 0.98, H * 0.16, i % 2 ? 1 : -1)
      add(out, 'ink', u.pole)
      add(out, 'accent', u.red)
      add(out, 'wall', u.white)
      if (k === 3) person(c, x + H * 0.06, H * 0.09, -1, 'sitz', H * 0.975)
    } else if (k === 1) {
      // Haoran fotografiert
      const hand = person(c, x, H * 0.11, 1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.01, hand.y - H * 0.008, H * 0.03, H * 0.022))
    } else if (k === 2) {
      const d = dryingRack(x - H * 0.08, H * 0.975, H * 0.16, H * 0.12)
      add(out, 'ink', d.posts)
      add(out, 'inkfill', d.hang)
    } else {
      person(c, x - H * 0.03, H * 0.08, 1, 'steh')
      add(out, 'accent', `M${f(x - H * 0.06)} ${f(H * 0.975 - H * 0.04)} a${f(H * 0.032)} ${f(H * 0.012)} 0 1 0 ${f(H * 0.064)} 0 a${f(H * 0.032)} ${f(H * 0.012)} 0 1 0 ${f(-H * 0.064)} 0 Z`)
      person(c, x + H * 0.04, H * 0.06, -1, 'steh')
    }
  })
  const rk = coastRock(-6, H * 0.93, H * 0.2, H * 0.14)
  add(out, 'arch', rk.rock)
  add(out, 'ripple', rk.foam)
}

/** HSK 3, Eine Hochzeit: Festsaal im August mit Laternen und Spruchbändern, roter Hochzeitsbogen, Hochzeitsauto, Brautpaar, Kreppmyrten, Elstern, Mandarinenten */
function hochzeit(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.3 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.43, top: 0.2, vary: 0.06, wide: [1.2, 2.0], gap: [-0.3, 0.2], shoulders: 2 })
  const y0 = H * 0.48
  // der Festsaal einmal, rechts und links Kreppmyrten in Gruppen
  const bw = H * 1.1
  const bx = between(c, W * 0.5) - bw / 2
  const hh = H * 0.17
  const hall = banquetHall(bx, y0, bw, hh)
  add(out, 'arch-far', hall.body)
  add(out, 'wall', hall.win)
  add(out, 'roof', hall.cornice)
  add(out, 'accent', hall.swags)
  add(out, 'glow', hall.bows)
  // zwei Elstern auf dem Gesims des Mittelteils, einander zugewandt
  const ey = y0 - hh * 1.555
  const mp1 = magpie(bx + bw * 0.43, ey, H * 0.065, 1)
  const mp2 = magpie(bx + bw * 0.57, ey, H * 0.065, -1)
  add(out, 'inkfill', mp1.body + mp2.body)
  add(out, 'wall', mp1.belly + mp2.belly)
  let stems = ''
  let leaves = ''
  let pan = ''
  for (let x = 40 + r() * 60; x < W - 20; x += H * (0.3 + r() * 0.35)) {
    if (x > bx - H * 0.12 && x < bx + bw + H * 0.12) continue
    const t = crapeMyrtle(x, y0 + H * 0.01, H * (0.17 + r() * 0.08), r)
    stems += t.stems
    leaves += t.leaves
    pan += t.panicles
  }
  add(out, 'farline', stems)
  add(out, 'arch', leaves)
  add(out, 'blossom', pan)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.75, H * 0.02, 220, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.008, 220, H))
  // unten: roter Hochzeitsbogen mit rotem Teppich, Hochzeitsauto, Brautpaar, Teich mit Mandarinenten, Gäste
  lowSpots(c, 160 + r() * 60, 185, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4, 5], [4, 5])
    if (k === 4) {
      // Gäste stoßen an
      person(c, x - H * 0.04, H * 0.11, 1, 'schau')
      person(c, x + H * 0.04, H * 0.105, -1, 'schau')
    } else if (k === 5) {
      const t = crapeMyrtle(x, H * 0.975, H * 0.2, r)
      add(out, 'ink', t.stems)
      add(out, 'inkfill', t.leaves)
      add(out, 'blossom', t.panicles)
    } else if (k === 0) {
      const a = redArch(x, H * 0.975, H * 0.24, H * 0.2)
      add(out, 'accent', a.red + rect(x - H * 0.04, H * 0.97, H * 0.08, H * 0.008))
      add(out, 'glow', a.gold)
      add(out, 'roof', a.base)
    } else if (k === 1) {
      const car = weddingCar(x - H * 0.14, H * 0.975, H * 0.26)
      add(out, 'arch', car.body)
      add(out, 'wall', car.win)
      add(out, 'inkfill', car.wheels)
      add(out, 'blossom', car.flowers)
      add(out, 'ink', car.ribbons)
    } else if (k === 2) couple(c, x - H * 0.04, H * 0.12)
    else {
      add(out, 'water', `M${f(x - H * 0.2)} ${f(H * 0.975)} Q${f(x)} ${f(H * 0.92)} ${f(x + H * 0.2)} ${f(H * 0.975)} Q${f(x)} ${f(H * 1.0)} ${f(x - H * 0.2)} ${f(H * 0.975)} Z`)
      for (const [dx, dir] of [
        [-0.07, 1],
        [0.07, -1],
      ] as const) {
        const d = mandarinDuck(x + H * dx, H * 0.968, H * 0.075, dir)
        add(out, 'inkfill', d.body)
        add(out, 'accent', d.color)
        add(out, 'glow', d.gold)
      }
      add(out, 'ripple', `M${f(x - H * 0.1)} ${f(H * 0.978)} h${f(H * 0.05)} M${f(x + H * 0.05)} ${f(H * 0.98)} h${f(H * 0.05)}`)
    }
  })
  // große Kreppmyrte links, auf ihrem Ast zwei Elstern
  const big = crapeMyrtle(-4, H * 0.975, H * 0.42, r)
  add(out, 'ink', big.stems)
  add(out, 'inkfill', big.leaves)
  add(out, 'blossom', big.panicles)
  const m1 = magpie(big.perch.x - H * 0.05, big.perch.y + H * 0.004, H * 0.06, -1)
  add(out, 'inkfill', m1.body)
  add(out, 'wall', m1.belly)
}

/** HSK 3, Zu Gast am Mittherbstfest: Vollmond mit Jadehase über dem See, Spiegelung, Duftblüten und Taihu-Steine, Familie am Tisch */
function mondfest(c: Ctx) {
  const { W, H, r, out } = c
  const mx = between(c, W * 0.3)
  const moon = fullMoon(mx, H * 0.17, H * 0.095)
  add(out, 'halo', moon.glow)
  add(out, 'glow', moon.disc)
  add(out, 'arch-far', moon.rabbit)
  for (let x = 160 + r() * 200; x < W - 120; x += 420 + r() * 300) {
    if (Math.abs(x - mx) < H * 0.25) continue
    add(out, 'cloud', cloudStroke(x, H * (0.1 + r() * 0.1), 60 + r() * 50))
  }
  // fernes Ufer mit Hügeln, darunter der See mit dem Mondweg
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.06, wide: [1.2, 2.0], gap: [-0.3, 0.2], shoulders: 2 })
  add(out, 'water', `M-20 ${f(H * 0.42)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  let path = ''
  for (let k = 0; k < 9; k++) {
    const yy = H * (0.43 + k * 0.016)
    const ww = H * (0.02 + k * 0.012) * (0.7 + r() * 0.5)
    path += rect(mx - ww / 2 + (r() - 0.5) * 6, yy, ww, 1.6)
  }
  add(out, 'glow', path)
  // Uferstreifen mit Duftblütenbäumen und Zierfelsen, im Wasser gespiegelt angedeutet
  add(out, 'far', `M-20 ${f(H * 0.47)} Q${f(W * 0.3)} ${f(H * 0.455)} ${f(W * 0.6)} ${f(H * 0.47)} T${f(W + 20)} ${f(H * 0.465)} V${f(H * 0.49)} H-20 Z`)
  let crowns = ''
  let trunks = ''
  let flowers = ''
  let rocks = ''
  let holes = ''
  for (let x = 30 + r() * 60; x < W - 20; x += H * (0.14 + r() * 0.34)) {
    if (Math.abs(x - mx) < H * 0.12) continue
    if (r() < 0.22) {
      const t = taihuRock(x, H * 0.47, H * (0.08 + r() * 0.05), r)
      rocks += t.rock
      holes += t.holes
    } else {
      const t = osmanthus(x, H * 0.47, H * (0.14 + r() * 0.06), r)
      trunks += t.trunk
      crowns += t.crown
      flowers += t.flowers
    }
  }
  add(out, 'farline', trunks)
  add(out, 'arch', crowns + rocks)
  add(out, 'glow', flowers)
  add(out, 'wall', holes)
  mist(c, 0.48, 0.15)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.02, 220, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.008, 220, H))
  // unten: die Familie am runden Tisch mit Mondkuchen, Kinder schauen zum Mond, Zierfelsen
  lowSpots(c, 180 + r() * 60, 190, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [2, 4])
    if (k === 3) {
      // ein Paar schaut zum Mond, sie zeigt hinauf
      person(c, x - H * 0.03, H * 0.11, -1, 'schau')
      person(c, x + H * 0.03, H * 0.115, -1, 'steh')
    } else if (k === 4) {
      const t = osmanthus(x, H * 0.975, H * 0.2, r)
      add(out, 'ink', t.trunk)
      add(out, 'inkfill', t.crown)
      add(out, 'glow', t.flowers)
    } else if (k === 0) {
      const t = moonTable(x, H * 0.975, H * 0.16)
      add(out, 'ink', t.table)
      add(out, 'roof', t.pot)
      add(out, 'glow', t.cakes)
      person(c, x - H * 0.14, H * 0.1, 1, 'sitz')
      person(c, x + H * 0.14, H * 0.1, -1, 'sitz')
    } else if (k === 1) {
      // Oma erzählt, zwei Kinder hören zu und schauen zum Mond
      person(c, x - H * 0.08, H * 0.1, 1, 'sitz')
      person(c, x + H * 0.0, H * 0.065, -1, 'schau')
      person(c, x + H * 0.06, H * 0.06, -1, 'schau')
    } else {
      const t = taihuRock(x, H * 0.975, H * 0.13, r)
      add(out, 'arch', t.rock)
      add(out, 'wall', t.holes)
    }
  })
  const big = osmanthus(-2, H * 0.975, H * 0.42, r)
  add(out, 'ink', big.trunk)
  add(out, 'inkfill', big.crown)
  add(out, 'glow', big.flowers)
  const t2 = osmanthus(W - 26, H * 0.975, H * 0.42, r)
  add(out, 'ink', t2.trunk)
  add(out, 'inkfill', t2.crown)
  add(out, 'glow', t2.flowers)
}

/** HSK 3, Mit dem Rad durch die Stadt: Hauptstraße im Mai, Bank mit roter Tafel und Steinlöwen, senkrechte Ladenschilder, Jianbing-Dreirad, Wegweiser über der Straße, junge Bäume, Kreuzung mit Ampel, Radfahrer */
function neueWege(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.25 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.25, vary: 0.05, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const bankX = between(c, W * 0.32)
  const bankW = H * 0.62
  const st = { body: '', win: '', shop: '', frame: '', sign: '', cap: '' }
  let trunks = ''
  let crowns = ''
  let stakes = ''
  for (let x = -20 + r() * 30; x < W + 20; ) {
    if (x + H * 0.4 > bankX - bankW * 0.6 && x < bankX + bankW * 0.6) {
      x = bankX + bankW * 0.6
      continue
    }
    const w = H * (0.18 + r() * 0.22)
    const h = H * (0.12 + r() * 0.18)
    const b = streetBuilding(x, y0, w, h, H, r)
    for (const k of Object.keys(st) as (keyof typeof st)[]) st[k] += b[k]
    // senkrechte Ladenschilder an der Fassade, wie überall in China
    if (r() < 0.6) st.sign += rect(x + w * (0.06 + r() * 0.1), y0 - h * 0.78, H * 0.028, h * 0.46)
    x += w
    // in manchen Lücken eine Reihe frisch gepflanzter Bäume
    if (r() < 0.45) {
      for (let k = 0; k < 2; k++) {
        const t = youngTree(x + H * (0.05 + k * 0.08), y0 + H * 0.01, H * (0.13 + r() * 0.03), r)
        trunks += t.trunk
        crowns += t.crown
        stakes += t.stakes
      }
      x += H * 0.2
    } else x += H * (0.01 + r() * 0.04)
  }
  add(out, 'arch-far', st.body)
  add(out, 'wall', st.win)
  add(out, 'roof', st.shop + st.cap)
  add(out, 'twig', st.frame)
  add(out, 'accent', st.sign)
  const bank = bankHall(bankX, y0, bankW, H * 0.2)
  add(out, 'arch', bank.body)
  add(out, 'wall', bank.cols + bank.steps)
  add(out, 'accent', bank.sign)
  add(out, 'glow', rect(bankX - bankW * 0.3, y0 - H * 0.2 * 0.83, bankW * 0.6, H * 0.2 * 0.05))
  add(out, 'arch-far', bank.lions)
  add(out, 'farline', trunks + stakes)
  add(out, 'arch', crowns)
  // Wegweiser über der Straße vor den Häusern
  for (const fx of [0.55, 0.86]) {
    const gx = between(c, W * fx) - H * 0.16
    const g = signGantry(gx, y0 + H * 0.03, H * 0.32, H * 0.22)
    add(out, 'ink', g.posts)
    add(out, 'arch', g.boards)
    add(out, 'snow', g.arrows)
  }
  mist(c, 0.45, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 260, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.004, 260, H))
  lowSpots(c, 170 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 3, 2])
    if (k === 0) {
      // Kreuzung: Zebrastreifen, Ampel auf Rot, eine Verkehrshelferin mit Fähnchen
      add(out, 'wall', zebra(x - H * 0.16, H * 0.985, H * 0.32, H * 0.025))
      const t = trafficLight(x + H * 0.17, H * 0.975, H * 0.3, -1, false)
      add(out, 'ink', t.pole)
      add(out, 'inkfill', t.box)
      add(out, 'accent', t.red)
      const hand = person(c, x - H * 0.05, H * 0.11, 1, 'schau')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y + H * 0.01)} V${f(hand.y - H * 0.05)}`)
      add(out, 'accent', `M${f(hand.x)} ${f(hand.y - H * 0.05)} l${f(H * 0.04)} ${f(H * 0.012)} l${f(-H * 0.04)} ${f(H * 0.012)} Z`)
    } else if (k === 1) cyclist(c, x - H * 0.06, H * 0.16, i % 2 ? -1 : 1)
    else if (k === 2) {
      // Jianbing zum Frühstück vom Dreirad
      const j = jianbingCart(x - H * 0.1, H * 0.975, H * 0.16)
      add(out, 'arch', j.cart)
      add(out, 'wall', j.glass)
      add(out, 'ink', j.wheels + j.ink)
      add(out, 'accent', j.shade)
      person(c, x + H * 0.12, H * 0.11, -1, 'schau')
    } else if (k === 3) {
      // Lena sucht den Weg auf dem Handy
      const hand = person(c, x, H * 0.11, -1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.01, hand.y - H * 0.005, H * 0.016, H * 0.024))
    } else {
      const t = trafficLight(x - H * 0.1, H * 0.975, H * 0.28, 1, true)
      add(out, 'ink', t.pole)
      add(out, 'inkfill', t.box)
      add(out, 'leaf', t.green)
      add(out, 'wall', zebra(x - H * 0.02, H * 0.985, H * 0.28, H * 0.025))
      person(c, x + H * 0.08, H * 0.11, 1, 'geh')
    }
  })
  for (const [x, h] of [
    [-2, 0.5],
    [W - 20, 0.44],
  ]) {
    const t = planeTree(x, H * 0.975, H * h, r)
    add(out, 'ink', t.trunk)
    add(out, 'inkfill', t.crown)
    add(out, 'farline', t.spots)
  }
}

/** HSK 3, Einkaufen bei 35 Grad: Hitze im Juli, Haufenwolken, Sonnenschirmbäume, Markthalle, Melonenwagen, Xiangqi im Schatten, Wasserspiel */
function sommer(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.7 + r() * 100, 0.1)
  let clouds = ''
  for (let x = 160 + r() * 160; x < W - 160; x += H * (1.5 + r() * 1.2)) clouds += cumulus(x, H * (0.3 + r() * 0.04), H * (0.5 + r() * 0.4), H * (0.17 + r() * 0.08), r)
  add(out, 'halo', clouds)
  add(out, 'farline', clouds)
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.32, vary: 0.04, wide: [1.6, 2.4], gap: [-0.3, 0.1], shoulders: 1 })
  const y0 = H * 0.48
  const hallX = between(c, W * 0.42)
  const hallW = H * 0.7
  // niedrige Häuser in drei Formen (ein Stock, zwei Stöcke mit Balkon, Hofmauer mit rotem Tor), nie zweimal dieselbe nacheinander
  let houses = ''
  let win = ''
  let ac = ''
  let gates = ''
  let rails = ''
  let last = -1
  for (let x = -10 + r() * 30; x < W; ) {
    let kind = Math.floor(r() * 3)
    if (kind === last) kind = (kind + 1 + Math.floor(r() * 2)) % 3
    last = kind
    const w = kind === 2 ? H * (0.3 + r() * 0.16) : H * (0.2 + r() * 0.18)
    if (x + w > hallX - hallW * 0.55 && x < hallX + hallW * 0.55) {
      x = hallX + hallW * 0.55
      continue
    }
    if (kind === 0) {
      const h = H * (0.07 + r() * 0.04)
      houses += rect(x, y0 - h, w, h)
      ac += roof(x + w / 2, y0 - h + H * 0.004, w * 1.1, H * 0.045)
      for (let k = 0; k < Math.floor(w / (H * 0.06)); k++) {
        win += rect(x + H * 0.02 + k * H * 0.06, y0 - h + H * 0.025, H * 0.03, H * 0.022)
        if (r() < 0.4) ac += rect(x + H * 0.052 + k * H * 0.06, y0 - h + H * 0.03, H * 0.016, H * 0.012)
      }
    } else if (kind === 1) {
      const h = H * (0.15 + r() * 0.04)
      houses += rect(x, y0 - h, w, h)
      ac += roof(x + w / 2, y0 - h + H * 0.004, w * 1.08, H * 0.05)
      rails += `M${f(x)} ${f(y0 - h * 0.52)} H${f(x + w)}`
      for (const fy of [y0 - h * 0.85, y0 - h * 0.4])
        for (let k = 0; k < Math.floor(w / (H * 0.07)); k++) {
          win += rect(x + H * 0.025 + k * H * 0.07, fy, H * 0.028, H * 0.024)
          if (r() < 0.3) ac += rect(x + H * 0.056 + k * H * 0.07, fy + H * 0.006, H * 0.016, H * 0.012)
        }
    } else {
      // Hofmauer mit Ziegelkappe und rotem Tor, dahinter das Dach des Hauses im Hof
      const wh = H * 0.05
      houses += rect(x + w * 0.15, y0 - wh - H * 0.06, w * 0.7, H * 0.06)
      ac += roof(x + w / 2, y0 - wh - H * 0.056, w * 0.86, H * 0.05)
      houses += rect(x, y0 - wh, w, wh)
      ac += `M${f(x - H * 0.008)} ${f(y0 - wh)} H${f(x + w + H * 0.008)} L${f(x + w)} ${f(y0 - wh - H * 0.012)} H${f(x)} Z`
      const gx = x + w * (0.25 + r() * 0.4)
      gates += rect(gx, y0 - wh * 0.85, H * 0.034, wh * 0.85)
      ac += roof(gx + H * 0.017, y0 - wh - H * 0.004, H * 0.07, H * 0.028)
    }
    x += w + H * (0.06 + r() * 0.22)
  }
  add(out, 'arch-far', houses)
  add(out, 'wall', win)
  add(out, 'roof', ac)
  add(out, 'farline', rails)
  add(out, 'accent', gates)
  const m = marketHall(hallX - hallW / 2, y0, hallW, H * 0.12)
  add(out, 'arch', m.body)
  add(out, 'roof', m.roof)
  add(out, 'arch-far', m.open)
  add(out, 'accent', m.sign)
  add(out, 'roof', m.crates)
  add(out, 'glow', m.fruit)
  // Bäume in Gruppen von eins bis drei mit Lücken dazwischen: Sonnenschirmbäume, Trauerweiden, Säulenzypressen, jede verschieden groß
  let trunks = ''
  let crowns = ''
  let dark = ''
  for (let x = 40 + r() * 80; x < W - 30; x += H * (0.35 + r() * 0.85)) {
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.1 + r() * 0.12)
      if (Math.abs(tx - hallX) < hallW * 0.6) continue
      const kind = r()
      const ty = y0 + H * (0.01 + r() * 0.02)
      if (kind < 0.5) {
        const t = parasolTree(tx, ty, H * (0.2 + r() * 0.18), r)
        trunks += t.trunk
        crowns += t.crown
      } else if (kind < 0.8) {
        const t = summerWillow(tx, ty, H * (0.22 + r() * 0.12), r)
        trunks += t.trunk
        crowns += t.crown
      } else dark += columnCypress(tx, ty, H * (0.16 + r() * 0.12), r)
    }
  }
  add(out, 'farline', trunks)
  add(out, 'arch', crowns)
  add(out, 'leaf', dark)
  mist(c, 0.45, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.014, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 170 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 4, 3])
    if (k === 0) melonCart(c, x - H * 0.13, H * 0.19)
    else if (k === 1) chessGroup(c, x - H * 0.03, H * 0.115)
    else if (k === 2) {
      const ic = iceCart(x - H * 0.12, H * 0.975, H * 0.17)
      add(out, 'wall', ic.box)
      add(out, 'blossom', ic.quilt)
      add(out, 'inkfill', ic.wheels)
      add(out, 'ink', ic.sign)
      add(out, 'glow', ic.pop)
      const hand = person(c, x + H * 0.09, H * 0.085, -1, 'schau')
      add(out, 'glow', `M${f(hand.x - H * 0.006)} ${f(hand.y - H * 0.006)} l${f(H * 0.006)} ${f(H * 0.018)} l${f(H * 0.006)} ${f(-H * 0.018)} Z`)
      add(out, 'blossom', circle(hand.x, hand.y - H * 0.01, H * 0.008))
    } else if (k === 3) {
      const fj = fountainJets(x - H * 0.13, H * 0.975, H * 0.26, H * 0.14)
      add(out, 'ripple', fj.jets)
      add(out, 'ink', fj.drops)
      person(c, x - H * 0.06, H * 0.085, 1, 'geh')
      person(c, x + H * 0.08, H * 0.08, -1, 'geh')
    } else {
      // jemand fächelt sich im Gehen Luft zu
      const hand = person(c, x, H * 0.13, 1, 'schau')
      add(out, 'roof', fan(hand.x, hand.y, H * 0.12))
    }
  })
  const t = parasolTree(-4, H * 0.975, H * 0.5, r)
  add(out, 'ink', t.trunk)
  add(out, 'inkfill', t.crown)
}

/** HSK 3, Das neue Semester: Semesterbeginn im September, Hauptgebäude mit Turm, Zedern, Begrüßungszelte, Inschriftstein, Militärtraining */
function schuljahr(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.55 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // flache Lehrgebäude als ferne Reihe, in der Mitte das Hauptgebäude
  const mainX = between(c, W * 0.38)
  const mainW = H * 1.0
  let far = ''
  let farWin = ''
  for (let x = -20 + r() * 40; x < W + 20; ) {
    const w = H * (0.35 + r() * 0.3)
    if (x + w > mainX - mainW * 0.55 && x < mainX + mainW * 0.55) {
      x = mainX + mainW * 0.55 + H * 0.1
      continue
    }
    const h = H * (0.08 + r() * 0.07)
    far += rect(x, y0 - h, w, h)
    for (let fy = y0 - h + H * 0.02; fy < y0 - H * 0.02; fy += H * 0.03) farWin += rect(x + w * 0.05, fy, w * 0.9, H * 0.01)
    x += w + H * (0.2 + r() * 0.4)
  }
  add(out, 'arch-far', far)
  add(out, 'farline', farWin)
  const mb = mainBuilding(mainX, y0, mainW, H * 0.2, H)
  add(out, 'arch', mb.body)
  add(out, 'roof', mb.caps)
  add(out, 'wall', mb.win)
  add(out, 'ink', mb.spire)
  add(out, 'accent', mb.star)
  // Zedern in Gruppen, nicht vor dem Hauptgebäude
  let trunks = ''
  let tiers = ''
  for (let x = 30 + r() * 60; x < W - 30; x += H * (0.3 + r() * 0.5)) {
    if (Math.abs(x - mainX) < mainW * 0.55) continue
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const t = cedar(x + k * H * 0.07, y0 + H * 0.02, H * (0.18 + r() * 0.1), r)
      trunks += t.trunk
      tiers += t.tiers
    }
  }
  add(out, 'farline', trunks)
  add(out, 'arch', tiers)
  mist(c, 0.45, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.014, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 170 + r() * 60, 165, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [3, 2, 4])
    if (k === 0) {
      const t = welcomeTent(x - H * 0.13, H * 0.975, H * 0.26, H * 0.16)
      add(out, 'ink', t.poles + t.table)
      add(out, 'accent', t.canopy + t.banner)
      add(out, 'wall', t.valance + t.papers)
      person(c, x - H * 0.04, H * 0.1, 1, 'sitz', H * 0.975)
      person(c, x + H * 0.2, H * 0.12, -1, 'steh')
    } else if (k === 1) {
      const s = inscriptionStone(x - H * 0.1, H * 0.975, H * 0.2, H * 0.14, r)
      add(out, 'arch', s.rock)
      add(out, 'roof', s.base)
      add(out, 'spark-red', s.script)
    } else if (k === 2) {
      // Militärtraining der Neuen (军训): zwei Reihen, davor der Ausbilder
      for (let row = 0; row < 2; row++)
        for (let j = 0; j < 3; j++) person(c, x - H * 0.1 + j * H * 0.06 + row * H * 0.03, H * 0.09, 1, 'steh', H * 0.975 - row * H * 0.012)
      person(c, x + H * 0.15, H * 0.11, -1, 'schau')
    } else if (k === 3) {
      // Morgens Texte laut lesen
      const hand = person(c, x - H * 0.04, H * 0.12, 1, 'schau')
      add(out, 'wall', rect(hand.x - H * 0.005, hand.y - H * 0.01, H * 0.03, H * 0.022))
      const h2 = person(c, x + H * 0.06, H * 0.11, -1, 'schau')
      add(out, 'wall', rect(h2.x - H * 0.025, h2.y - H * 0.01, H * 0.03, H * 0.022))
    } else {
      const t = cedar(x, H * 0.975, H * 0.24, r)
      add(out, 'ink', t.trunk)
      add(out, 'inkfill', t.tiers)
    }
  })
  for (const [x, h] of [
    [6, 0.5],
    [W - 18, 0.44],
  ]) {
    const t = cedar(x, H * 0.975, H * h, r)
    add(out, 'ink', t.trunk)
    add(out, 'inkfill', t.tiers)
  }
}

/** HSK 3, Sportfest: Oktober, Tribüne mit Zuschauern, Flutlicht, Fahnen und Wimpel, Sporthalle; unten die Laufbahn */
function sportfest(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.8 + r() * 80, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.27, vary: 0.04, wide: [1.5, 2.3], gap: [-0.3, 0.1], shoulders: 1 })
  const y0 = H * 0.48
  const hallX = between(c, W * 0.7)
  const hallW = H * 0.75
  // Tribünen in Abschnitten, zwischen ihnen Flutlichtmasten und Fahnen
  let stands = ''
  let posts = ''
  let roofs = ''
  const crowd = ['', '', '']
  let poles = ''
  let panels = ''
  let lamps = ''
  let fpoles = ''
  let flagsA = ''
  let flagsB = ''
  let banners = ''
  for (let x = -10 + r() * 40; x < W; ) {
    const w = H * (0.7 + r() * 0.5)
    if (x + w > hallX - hallW * 0.6 && x < hallX + hallW * 0.6) {
      x = hallX + hallW * 0.6
      continue
    }
    const g = grandstand(x, y0, w, H * 0.16, r)
    stands += g.body
    posts += g.posts
    roofs += g.roofD
    // rotes Spruchband unter dem Tribünendach
    banners += rect(x + w * 0.07, y0 - H * 0.16 * 0.99, w * 0.86, H * 0.16 * 0.11)
    g.crowd.forEach((d, k) => (crowd[k] += d))
    x += w + H * 0.06
    const fl = floodlight(x, y0, H * 0.3)
    poles += fl.pole
    panels += fl.panel
    lamps += fl.lamps
    // drei Fahnen neben dem Mast
    for (let k = 0; k < 3; k++) {
      const fp = flagpole(x + H * (0.06 + k * 0.05), y0, H * (0.2 + (k % 2) * 0.03))
      fpoles += fp.pole
      if (k % 2) flagsB += fp.flag
      else flagsA += fp.flag
    }
    x += H * 0.25
  }
  add(out, 'arch', stands)
  add(out, 'ink', posts)
  add(out, 'roof', roofs)
  add(out, 'accent', banners)
  add(out, 'accent', crowd[0])
  add(out, 'glow', crowd[1])
  add(out, 'inkfill', crowd[2])
  add(out, 'ink', poles + fpoles)
  add(out, 'wall', panels)
  add(out, 'glow', lamps)
  add(out, 'accent', flagsA)
  add(out, 'glow', flagsB)
  const sh = sportsHall(hallX, y0, hallW, H * 0.2)
  add(out, 'arch', sh.body)
  add(out, 'roof', sh.roofD)
  add(out, 'wall', sh.glass)
  mist(c, 0.45, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.01, 260, H))
  // Laufbahn mit Bahnlinien
  add(out, 'ground', `M-20 ${f(H * 0.9)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  add(out, 'roof', `M-20 ${f(H * 0.915)} H${f(W + 20)} V${f(H * 0.99)} H-20 Z`)
  add(out, 'snow', rect(-20, H * 0.94, W + 40, 1.2) + rect(-20, H * 0.965, W + 40, 1.2))
  lowSpots(c, 170 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 5, 1, 2, 3, 4], [0, 4, 3, 5])
    if (k === 5) {
      // Trommler feuern an
      const dr = bigDrum(x, H * 0.975, H * 0.2)
      add(out, 'ink', dr.stand)
      add(out, 'accent', dr.drum)
      add(out, 'glow', dr.gold)
      const hand = person(c, x + H * 0.11, H * 0.12, -1, 'jubel')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.03)} ${f(H * 0.02)}`)
      return
    }
    if (k === 0) {
      person(c, x - H * 0.06, H * 0.13, 1, 'lauf')
      person(c, x + H * 0.04, H * 0.125, 1, 'lauf', H * 0.96)
    } else if (k === 1) {
      // Ziel: zwei Pfosten mit Band, die Siegerin reißt es
      add(out, 'ink', `M${f(x - H * 0.1)} ${f(H * 0.975)} V${f(H * 0.88)} M${f(x + H * 0.1)} ${f(H * 0.975)} V${f(H * 0.88)}`)
      add(out, 'spark-red', `M${f(x - H * 0.1)} ${f(H * 0.9)} Q${f(x - H * 0.04)} ${f(H * 0.905)} ${f(x - H * 0.01)} ${f(H * 0.93)} M${f(x + H * 0.1)} ${f(H * 0.9)} Q${f(x + H * 0.05)} ${f(H * 0.91)} ${f(x + H * 0.03)} ${f(H * 0.935)}`)
      person(c, x, H * 0.13, 1, 'jubel')
    } else if (k === 2) {
      const p = podium(x - H * 0.08, H * 0.975, H * 0.32)
      add(out, 'wall', p.steps)
      for (const [px, py, j] of p.tops) {
        person(c, px, H * 0.1, 1, j === 1 ? 'jubel' : 'steh', py)
        add(out, 'glow', circle(px + H * 0.005, py - H * 0.06, H * 0.008))
      }
    } else if (k === 3) {
      const n = badmintonNet(x - H * 0.04, H * 0.975, H * 0.08, H * 0.1)
      add(out, 'ink', n.posts)
      add(out, 'twig', n.net)
      const h1 = person(c, x - H * 0.13, H * 0.12, 1, 'jubel')
      add(out, 'ink', `M${f(h1.x)} ${f(h1.y)} l${f(H * 0.01)} ${f(-H * 0.03)}`)
      add(out, 'wall', circle(h1.x + H * 0.04, h1.y - H * 0.06, H * 0.006))
      person(c, x + H * 0.12, H * 0.115, -1, 'schau')
    } else {
      // Zuschauer mit Wimpel
      const hand = person(c, x - H * 0.03, H * 0.11, 1, 'jubel')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} v${f(-H * 0.04)}`)
      add(out, 'accent', `M${f(hand.x)} ${f(hand.y - H * 0.04)} l${f(H * 0.035)} ${f(H * 0.01)} l${f(-H * 0.035)} ${f(H * 0.01)} Z`)
      person(c, x + H * 0.05, H * 0.08, -1, 'jubel')
    }
  })
  // Wimpelketten an den Rändern, zwischen zwei Masten
  for (const x0 of [-4, W - H * 0.42]) {
    const p = pennants(x0 + H * 0.02, H * 0.8, x0 + H * 0.4, H * 0.81, 9)
    add(out, 'ink', `M${f(x0 + H * 0.02)} ${f(H * 0.975)} V${f(H * 0.79)} M${f(x0 + H * 0.4)} ${f(H * 0.975)} V${f(H * 0.8)}`)
    add(out, 'twig', p.line)
    add(out, 'accent', p.flags[0])
    add(out, 'glow', p.flags[1])
  }
}

/** HSK 3, Herbstfotos für Hamburg: November auf dem Land, rote und gelbe Blätter an den Bergen, Fluss mit Steinbrücke, Dörfer mit Kakibäumen, Mais und Chili an der Traufe, Eselkarren, Tragestange */
function herbstberge(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.35 + r() * 120, 0.08)
  const far = mountains(c, 'far', 'sanft', { base: 0.47, top: 0.14, vary: 0.08, wide: [0.9, 1.5], gap: [-0.2, 0.15], shoulders: 2, folds: true })
  // rotes und gelbes Laub an den Hängen: Haine aus kleinen Kronen, dazwischen kahle Stellen
  let red = ''
  let gold = ''
  for (let x = 10 + r() * 30; x < W; x += H * (0.025 + r() * 0.05)) {
    const crest = crestAt(far, H * 0.47, x, 'sanft')
    if (crest > H * 0.43) continue
    const cy = crest + (H * 0.47 - crest) * (0.3 + r() * 0.6)
    const isRed = r() < 0.65
    const n = 4 + Math.floor(r() * 6)
    for (let k = 0; k < n; k++) {
      const px = x + (r() - 0.5) * H * 0.08
      const py = cy + (r() - 0.5) * H * 0.03
      if (py < crestAt(far, H * 0.47, px, 'sanft') + H * 0.012) continue
      const d = circle(px, py, H * (0.007 + r() * 0.006))
      if (isRed === r() < 0.85) red += d
      else gold += d
    }
  }
  add(out, 'accent', red)
  add(out, 'glow', gold)
  mist(c, 0.42, 0.12)
  // Fluss im Tal, eine flache Steinbrücke zwischen zwei Stationen
  add(out, 'water', `M-20 ${f(H * 0.53)} Q${f(W * 0.25)} ${f(H * 0.5)} ${f(W * 0.5)} ${f(H * 0.53)} T${f(W + 20)} ${f(H * 0.52)} V${f(H * 0.6)} Q${f(W * 0.75)} ${f(H * 0.62)} ${f(W * 0.5)} ${f(H * 0.6)} T-20 ${f(H * 0.61)} Z`)
  add(out, 'midline', `M-20 ${f(H * 0.53)} Q${f(W * 0.25)} ${f(H * 0.5)} ${f(W * 0.5)} ${f(H * 0.53)} T${f(W + 20)} ${f(H * 0.52)} M-20 ${f(H * 0.61)} Q${f(W * 0.25)} ${f(H * 0.62)} ${f(W * 0.5)} ${f(H * 0.6)} T${f(W + 20)} ${f(H * 0.6)}`)
  let rip = ''
  for (let x = r() * 40; x < W; x += 36 + r() * 50) rip += `M${f(x)} ${f(H * (0.555 + r() * 0.035))} h${f(12 + r() * 16)}`
  add(out, 'ripple', rip)
  // Dörfer am Ufer: graue Dächer zwischen den Stationen, hinter dem Fluss
  for (let x = 140 + r() * 120; x < W - 120; x += 360 + r() * 260) {
    const vx = between(c, x)
    const n = 3 + Math.floor(r() * 3)
    const hs: { x: number; y: number; w: number; k: number }[] = []
    for (let i = 0; i < n; i++) hs.push({ x: vx + (i - n / 2) * H * 0.09 + r() * H * 0.02, y: H * (0.515 - (i % 2) * 0.014), w: H * (0.06 + r() * 0.025), k: r() * 0.6 })
    hs.sort((a, b) => a.y - b.y)
    for (const h of hs) {
      const th = tileHouse(h.x, h.y, h.w, h.w * 0.6, h.k)
      add(out, 'wall', th.wall)
      add(out, 'roof', th.tiles)
      add(out, 'arch-far', th.win)
    }
    const p = persimmonTree(vx + (n / 2) * H * 0.09 + H * 0.04, H * 0.52, H * 0.18, r)
    add(out, 'ink', p.wood)
    add(out, 'accent', p.fruit)
  }
  const bx = between(c, W * 0.52) - H * 0.2
  const br = slabBridge(bx, H * 0.575, H * 0.4, H * 0.05)
  add(out, 'arch', br.piers)
  add(out, 'roof', br.deck)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.02, 220, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.008, 220, H))
  lowSpots(c, 170 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4, 5], [1, 4, 0, 2])
    if (k === 0) {
      const fy = farmyard(x - H * 0.12, H * 0.975, H * 0.15, H * 0.13)
      add(out, 'wall', fy.wall)
      add(out, 'roof', fy.tiles)
      add(out, 'arch-far', fy.door)
      add(out, 'glow', fy.corn)
      add(out, 'accent', fy.chili)
    } else if (k === 1) {
      const p = persimmonTree(x, H * 0.975, H * 0.3, r)
      add(out, 'ink', p.wood)
      add(out, 'accent', p.fruit)
    } else if (k === 2) {
      hiker(c, x - H * 0.06, H * 0.12, 1)
      hiker(c, x + H * 0.05, H * 0.11, 1)
    } else if (k === 3) {
      const dc = donkeyCart(x + H * 0.04, H * 0.975, H * 0.2, -1)
      add(out, 'inkfill', dc.body)
      add(out, 'ink', dc.ink)
      add(out, 'glow', dc.load)
      person(c, x - H * 0.14, H * 0.12, -1, 'geh')
    } else if (k === 4) {
      shoulderPole(c, x, H * 0.14, 1)
    } else {
      const g = ginkgo(x, H * 0.975, H * 0.3, r)
      add(out, 'ink', g.trunk)
      add(out, 'glow', g.crown)
    }
  })
  const g = ginkgo(24, H * 0.975, H * 0.55, r)
  add(out, 'ink', g.trunk)
  add(out, 'glow', g.crown)
  const g2 = ginkgo(W - 30, H * 0.975, H * 0.45, r)
  add(out, 'ink', g2.trunk)
  add(out, 'glow', g2.crown)
}

/** HSK 3, Der Neujahrsabend: Dezemberabend, Aula mit roten Laternen und Neujahrsabend auf der Bühne, kahle Bäume mit Elsternnestern, Süßkartoffelofen, Tanghulu */
function jahresende(c: Ctx) {
  const { W, H, r, out } = c
  // Der Himmel wird über die Rolle hin zum Abend, das Licht in den Fenstern ist warm
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.6)} H-20 Z`)
  sky(c, null, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.22, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const audX = between(c, W * 0.6)
  const audW = H * 0.85
  // Häuser in vier Formen, nie zweimal dieselbe nacheinander: schmale Wohntürme, alte Lehrgebäude mit großem grauem Dach,
  // eine Reihe Hofhäuser mit einer Laternenkette, lange Wohnblöcke mit Stufen; überall warmes Licht in einigen Fenstern
  let blocks = ''
  let near = ''
  let lit = ''
  let tiles = ''
  let lred = ''
  let lgold = ''
  let chains = ''
  const windows = (x: number, top: number, w: number, dx: number, dy: number, p: number) => {
    for (let fy = top + H * 0.02; fy < y0 - H * 0.025; fy += dy)
      for (let fx = x + H * 0.02; fx < x + w - H * 0.025; fx += dx) if (r() < p) lit += rect(fx, fy, H * 0.016, H * 0.013)
  }
  let last = -1
  for (let x = -20 + r() * 40; x < W + 20; ) {
    let kind = Math.floor(r() * 4)
    if (kind === last) kind = (kind + 1 + Math.floor(r() * 3)) % 4
    last = kind
    const w = [H * (0.12 + r() * 0.06), H * (0.36 + r() * 0.16), H * (0.42 + r() * 0.14), H * (0.3 + r() * 0.2)][kind]
    if (x + w > audX - audW * 0.6 && x < audX + audW * 0.6) {
      x = audX + audW * 0.6 + H * 0.05
      continue
    }
    if (kind === 0) {
      // Wohnturm, oben ein kleiner Aufbau
      const h = H * (0.19 + r() * 0.07)
      blocks += rect(x, y0 - h, w, h) + rect(x + w * 0.3, y0 - h - H * 0.02, w * 0.4, H * 0.02)
      windows(x, y0 - h, w, H * 0.032, H * 0.028, 0.4)
    } else if (kind === 1) {
      // altes Lehrgebäude der Uni: breit, niedrig, großes graues Walmdach, Mittelteil etwas höher
      const h = H * (0.08 + r() * 0.03)
      near += rect(x, y0 - h, w, h) + rect(x + w * 0.38, y0 - h - H * 0.03, w * 0.24, H * 0.03)
      tiles += roof(x + w / 2, y0 - h + H * 0.004, w * 1.12, H * 0.06) + roof(x + w / 2, y0 - h - H * 0.026, w * 0.34, H * 0.05)
      windows(x, y0 - h, w, H * 0.04, H * 0.03, 0.55)
    } else if (kind === 2) {
      // Hofhäuser (胡同) mit grauen Dächern und hellen Türen
      const n = 3 + Math.floor(r() * 2)
      const hw = w / n
      const eaves: number[] = []
      for (let k = 0; k < n; k++) {
        const hx = x + k * hw
        const h = H * (0.05 + r() * 0.025)
        near += rect(hx + hw * 0.06, y0 - h, hw * 0.88, h)
        tiles += roof(hx + hw / 2, y0 - h + H * 0.004, hw * 1.05, H * 0.04)
        lit += rect(hx + hw * 0.35, y0 - h * 0.7, hw * 0.3, h * 0.35)
        eaves.push(y0 - h + H * 0.004)
      }
      // eine Kette mit kleinen Laternen über die Gasse, von der ersten bis zur letzten Traufe gespannt
      const ax = x
      const bx = x + w
      const ay = eaves[0]
      const by = eaves[n - 1]
      const sag = Math.max(ay, by) + H * 0.02
      const cx = (ax + bx) / 2
      chains += `M${f(ax)} ${f(ay)} Q${f(cx)} ${f(2 * sag - (ay + by) / 2)} ${f(bx)} ${f(by)}`
      const m = Math.max(3, Math.round((bx - ax) / (H * 0.08)))
      for (let q = 1; q < m; q++) {
        const t = q / m
        const px = (1 - t) * (1 - t) * ax + 2 * t * (1 - t) * cx + t * t * bx
        const py = (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * (2 * sag - (ay + by) / 2) + t * t * by
        const l = hangLantern(px, py, H * 0.032)
        lred += l.red
        lgold += l.gold
      }
    } else {
      // langer Wohnblock, die rechte Hälfte zwei Stockwerke niedriger
      const h = H * (0.13 + r() * 0.05)
      const cut = w * (0.45 + r() * 0.2)
      blocks += rect(x, y0 - h, cut, h) + rect(x + cut, y0 - h * 0.7, w - cut, h * 0.7)
      windows(x, y0 - h, cut, H * 0.04, H * 0.03, 0.35)
      windows(x + cut, y0 - h * 0.7, w - cut, H * 0.04, H * 0.03, 0.35)
    }
    x += w + H * (0.08 + r() * 0.3)
  }
  add(out, 'arch-far', blocks)
  add(out, 'arch', near)
  add(out, 'roof', tiles)
  add(out, 'glow', lit)
  add(out, 'ink', chains)
  add(out, 'accent', lred)
  add(out, 'glow', lgold)
  const a = auditorium(audX, y0, audW, H * 0.24)
  add(out, 'arch', a.body)
  add(out, 'arch-far', a.glass)
  add(out, 'halo', a.beams)
  add(out, 'roof', a.stage)
  add(out, 'accent', a.curtain)
  add(out, 'ink', a.singer + a.bannerPosts)
  add(out, 'accent', a.banner)
  add(out, 'glow', a.win)
  // rote Laternen unter dem Gesims der Aula
  for (let k = 0; k < 5; k++) {
    const l = hangLantern(audX - audW * 0.44 + k * audW * 0.22, y0 - H * 0.24, H * 0.075)
    add(out, 'accent', l.red)
    add(out, 'glow', l.gold)
  }
  // Bäume im Winter, gemischt und verschieden hoch: hohe kahle Pappeln mit Elsternnestern, breite kahle Bäume,
  // hängende Weidenzweige und dunkle Zypressen, die grün bleiben; in Gruppen mit Lücken dazwischen
  let trees = ''
  let nests = ''
  let ntwigs = ''
  let evergreen = ''
  for (let x = 30 + r() * 60; x < W - 30; x += H * (0.3 + r() * 0.8)) {
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.08 + r() * 0.1)
      if (Math.abs(tx - audX) < audW * 0.6) continue
      const ty = y0 + H * (0.01 + r() * 0.02)
      const kind = r()
      if (kind < 0.35) {
        const pp = barePoplar(tx, ty, H * (0.3 + r() * 0.12), r)
        trees += pp.wood
        if (r() < 0.7) {
          const ns = nest(pp.nest.x, pp.nest.y, H * 0.02)
          nests += ns.ball
          ntwigs += ns.twigs
        }
      } else if (kind < 0.6) {
        const h = H * (0.16 + r() * 0.14)
        trees += bareTree(tx, ty, h, r, r() < 0.5 ? 1 : -1)
        if (r() < 0.3) {
          const ns = nest(tx + h * 0.06, ty - h * 0.72, H * 0.016)
          nests += ns.ball
          ntwigs += ns.twigs
        }
      } else if (kind < 0.78) trees += bareWillow(tx, ty, H * (0.2 + r() * 0.08), r)
      else {
        evergreen += columnCypress(tx, ty, H * (0.16 + r() * 0.1), r)
      }
    }
  }
  add(out, 'leaf', evergreen)
  add(out, 'twig', trees + ntwigs)
  add(out, 'inkfill', nests)
  mist(c, 0.45, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 170 + r() * 60, 165, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [2, 3, 1])
    if (k === 0) {
      const p = potatoStove(x - H * 0.1, H * 0.975, H * 0.2)
      add(out, 'arch', p.drum)
      add(out, 'ink', p.frame + p.pipe)
      add(out, 'ripple', p.smoke)
      add(out, 'glow', p.potatoes)
      coatPerson(c, x + H * 0.13, H * 0.12, -1, 'steh')
    } else if (k === 1) tanghulu(c, x - H * 0.03, H * 0.12)
    else if (k === 2) {
      // auf dem Weg zum Neujahrsabend
      coatPerson(c, x - H * 0.07, H * 0.13, 1)
      coatPerson(c, x + H * 0.02, H * 0.12, 1)
    } else {
      const hand = coatPerson(c, x, H * 0.13, -1, 'schau')
      add(out, 'roof', rect(hand.x - H * 0.01, hand.y - H * 0.005, H * 0.018, H * 0.026))
    }
  })
  for (const [x, h, d] of [
    [8, 0.55, 1],
    [W - 20, 0.48, -1],
  ]) {
    add(out, 'ink', bareTree(x, H * 0.975, H * h, r, d))
    const n = nest(x + d * H * h * 0.05, H * 0.975 - H * h * 0.7, H * 0.03)
    add(out, 'inkfill', n.ball)
    add(out, 'ink', n.twigs)
  }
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
  'stadt-schnee': stadtSchnee,
  einkaufsstrasse,
  eissee,
  kraeuter,
  campus,
  fruehlingsfest,
  flug,
  pfirsich,
  wohnanlage,
  'neue-wege': neueWege,
  geschaeftsviertel,
  krankenhausgarten,
  sommer,
  kueste,
  hochzeit,
  schuljahr,
  mondfest,
  sportfest,
  herbstberge,
  jahresende,
}

/** alle Formen der Landschaft einer Rolle, von hinten nach vorn */
export function rollLandscape(unit: number, l: RollLayout, level = 1): InkShape[] {
  const c: Ctx = {
    W: l.width,
    H: l.height,
    r: rollRng(seedOf(unit, level, 7919, 17)),
    pts: l.pts,
    seal: l.seal,
    out: [],
  }
  DRAW[sceneOf(unit, level)](c)
  return c.out
}

/**
 * Kleines Bild einer Rolle für die Übersicht „Alle Rollen“ (Breite `W`, Höhe `H`, etwa 112 × 44): dieselbe Bergform und
 * das Kennzeichen der großen Rolle, links und in der Mitte, weil rechts oben das Siegel sitzt
 */
export function miniLandscape(unit: number, W: number, H: number, level = 1): InkShape[] {
  const out: InkShape[] = []
  const r = rollRng(seedOf(unit, level, 31, 7))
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
  switch (sceneOf(unit, level)) {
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
    case 'stadt-schnee': {
      const m = massifs(r, W, { base: H * 0.7, top: H * 0.3, vary: H * 0.1, wide: [40, 64], gap: [-8, 8], shoulders: 1 })
      add(out, 'far', skyline(m.peaks, H * 0.7, H, 'sanft', 1.5))
      add(out, 'snow', snowCaps(m.main, m.peaks, H * 0.7, 'sanft', 0.3))
      add(out, 'arch', viaduct(4, 84, H * 0.56, H * 0.2).replace(/h6 l2/g, 'h3 l1') + train(30, H * 0.56, 12, 3).cars)
      ground(0.82)
      add(out, 'accent', rect(66, H * 0.82 - 10, 5, 5))
      add(out, 'ink', `M68.5 ${f(H * 0.82)} v-5`)
      break
    }
    case 'einkaufsstrasse': {
      hills2(0.6, 'sanft', 0.3, [50, 80], [-10, 4])
      for (const [x, w] of [
        [6, 20],
        [28, 22],
        [52, 18],
      ]) {
        add(out, 'arch', rect(x, H * 0.82 - 14, w, 14))
        add(out, 'roof', roof(x + w / 2, H * 0.82 - 13, w * 1.15, 4))
        add(out, 'glow', rect(x + 3, H * 0.82 - 9, w - 6, 4))
      }
      add(out, 'accent', rect(26, H * 0.82 - 22, 2.5, 9) + rect(50, H * 0.82 - 20, 2.5, 8))
      ground(0.82)
      break
    }
    case 'eissee': {
      const m = massifs(r, W, { base: H * 0.6, top: H * 0.26, vary: H * 0.1, wide: [40, 64], gap: [-8, 8], shoulders: 1 })
      add(out, 'far', skyline(m.peaks, H * 0.6, H, 'sanft', 1.5))
      add(out, 'snow', snowCaps(m.main, m.peaks, H * 0.6, 'sanft', 0.3))
      ground(0.6, true)
      const s = skater(40, H * 0.9, 14, 1)
      add(out, 'ink', s.body)
      add(out, 'inkfill', s.head)
      add(out, 'accent', s.scarf)
      add(out, 'ink', `M14 ${f(H * 0.6)} V${f(H * 0.3)} M14 ${f(H * 0.42)} l-5 -6 M14 ${f(H * 0.38)} l6 -7`)
      break
    }
    case 'kraeuter': {
      hills2(0.62, 'steil', 0.14, [30, 46], [-10, 4])
      ground(0.84)
      add(out, 'arch', rect(14, H * 0.84 - 10, 26, 10) + roof(27, H * 0.84 - 9, 34, 5))
      const g = gourd(50, H * 0.84 - 10, 3)
      add(out, 'ink', g.arm)
      add(out, 'accent', g.body)
      add(out, 'ink', steam(72, H * 0.8, 12))
      break
    }
    case 'campus': {
      add(out, 'star', circle(10, 6, 0.9) + circle(22, 12, 0.9) + circle(60, 5, 0.9) + circle(48, 14, 0.9))
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 4])
      add(out, 'arch', rect(14, H * 0.82 - 16, 52, 16))
      add(out, 'glow', rect(18, H * 0.82 - 13, 6, 4) + rect(30, H * 0.82 - 13, 6, 4) + rect(42, H * 0.82 - 7, 6, 4) + rect(54, H * 0.82 - 13, 6, 4))
      ground(0.82)
      add(out, 'snow', rect(12, H * 0.82 - 17.5, 56, 1.6))
      break
    }
    case 'fruehlingsfest': {
      const fw = firework(22, 12, 9, 10, r)
      add(out, 'spark-red', fw.rays)
      const fw2 = firework(56, 9, 6, 8, r)
      add(out, 'spark', fw2.rays)
      add(out, 'arch', rect(4, H * 0.82 - 9, 70, 9))
      add(out, 'roof', roof(20, H * 0.82 - 8, 32, 5) + roof(56, H * 0.82 - 8, 32, 5))
      let lanterns = ''
      for (let x = 12; x < 72; x += 10) lanterns += `M${f(x - 1.6)} ${f(H * 0.56)} a1.6 2 0 1 0 3.2 0 a1.6 2 0 1 0 -3.2 0 Z`
      add(out, 'ink', `M6 ${f(H * 0.5)} Q40 ${f(H * 0.62)} 76 ${f(H * 0.5)}`)
      add(out, 'accent', lanterns)
      ground(0.82)
      break
    }
    case 'flug': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 4])
      add(out, 'arch', plane(24, 12, 22, 14))
      add(out, 'arch', rect(34, H * 0.62, W, 8))
      const ct = cornerTower(56, H * 0.62, 26)
      add(out, 'arch', ct.hall)
      add(out, 'roof', ct.roofs)
      ground(0.8, true)
      break
    }
    case 'pfirsich': {
      hills2(0.62, 'sanft', 0.34, [44, 64], [-8, 8])
      ground(0.62, true)
      add(out, 'arch', multiArchBridge(46, H * 0.66, 56, 7).body)
      const t = peachTree(12, H, 34, r)
      add(out, 'ink', t.branches)
      add(out, 'blossom', t.blossoms)
      add(out, 'ink', swallow(70, 8, 4, -1))
      break
    }
    case 'wohnanlage': {
      hills2(0.66, 'sanft', 0.34, [50, 76], [-8, 6])
      for (const [x, w, h] of [
        [8, 30, 16],
        [44, 26, 20],
      ]) {
        add(out, 'arch', rect(x, H * 0.84 - h, w, h))
        let b = ''
        for (let y = H * 0.84 - h + 3; y < H * 0.84 - 2; y += 4) b += rect(x + 2, y, w - 4, 1.4)
        add(out, 'wall', b)
      }
      add(out, 'roof', `M42.5 ${f(H * 0.84 - 20)} L45 ${f(H * 0.84 - 23)} H68 L70.5 ${f(H * 0.84 - 20)} Z`)
      add(out, 'inkfill', `M78 ${f(H * 0.84 - 22)} C82 ${f(H * 0.84 - 16)} 82 ${f(H * 0.84 - 6)} 78 ${f(H * 0.84 - 4)} C74 ${f(H * 0.84 - 6)} 74 ${f(H * 0.84 - 16)} 78 ${f(H * 0.84 - 22)} Z`)
      ground(0.84)
      break
    }
    case 'geschaeftsviertel': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 4])
      add(out, 'sun', circle(40, H * 0.5, 5))
      add(out, 'arch', rect(6, H * 0.84 - 26, 9, 26) + rect(17, H * 0.84 - 18, 8, 18) + `M58 ${f(H * 0.84)} L60 ${f(H * 0.84 - 30)} H66 L64 ${f(H * 0.84 - 4)} Z` + rect(60, H * 0.84 - 30, 18, 6) + `M72 ${f(H * 0.84)} L74 ${f(H * 0.84 - 24)} H79 L78 ${f(H * 0.84)} Z` + rect(56, H * 0.84 - 4, 22, 4))
      add(out, 'ink', `M34 ${f(H * 0.84)} V${f(H * 0.84 - 30)} M26 ${f(H * 0.84 - 30)} H50 M46 ${f(H * 0.84 - 30)} V${f(H * 0.84 - 20)}`)
      ground(0.84)
      break
    }
    case 'krankenhausgarten': {
      hills2(0.72, 'sanft', 0.38, [44, 66], [-8, 6])
      add(out, 'sun', circle(10, H * 0.24, 4))
      add(out, 'arch', rect(22, H * 0.84 - 10, 22, 10) + rect(46, H * 0.84 - 22, 12, 22) + rect(60, H * 0.84 - 12, 14, 12))
      let g = ''
      for (let y = H * 0.84 - 19; y < H * 0.84 - 2; y += 3.2) g += rect(47.5, y, 9, 1.2)
      add(out, 'wall', g)
      add(out, 'inkfill', `M4 ${f(H * 0.84 - 8)} Q4 ${f(H * 0.84 - 20)} 14 ${f(H * 0.84 - 18)} Q22 ${f(H * 0.84 - 18)} 22 ${f(H * 0.84 - 9)} Z`)
      add(out, 'ink', `M13 ${f(H * 0.84)} V${f(H * 0.84 - 9)}`)
      add(out, 'accent', circle(80, H * 0.84 - 4, 1.4) + circle(84, H * 0.84 - 7, 1.4))
      ground(0.84)
      break
    }
    case 'kueste': {
      add(out, 'far', `M-2 ${f(H * 0.66)} Q14 ${f(H * 0.3)} 34 ${f(H * 0.5)} Q40 ${f(H * 0.58)} 46 ${f(H * 0.66)} Z`)
      add(out, 'far', `M86 ${f(H * 0.66)} L92 ${f(H * 0.38)} L96 ${f(H * 0.46)} L102 ${f(H * 0.18)} L107 ${f(H * 0.4)} L114 ${f(H * 0.3)} V${f(H * 0.66)} Z`)
      ground(0.66, true)
      add(out, 'wall', rect(6, H * 0.5, 5, 3.4) + rect(16, H * 0.44, 5, 3.4) + rect(26, H * 0.52, 5, 3.4))
      add(out, 'roof', roof(8.5, H * 0.5 + 0.3, 7, 2.6) + roof(18.5, H * 0.44 + 0.3, 7, 2.6) + roof(28.5, H * 0.52 + 0.3, 7, 2.6))
      add(out, 'arch', rect(40, H * 0.64, 24, 1.8))
      add(out, 'glow', roof(64, H * 0.62, 12, 4) + roof(64, H * 0.52, 8, 4))
      add(out, 'roof', rect(60, H * 0.56, 8, 2.6))
      const j = junk(78, H * 0.68, 13, -1)
      add(out, 'arch', j.hull)
      add(out, 'ink', j.mast)
      add(out, 'accent', j.sail)
      add(out, 'farline', j.battens)
      break
    }
    case 'hochzeit': {
      hills2(0.66, 'sanft', 0.34, [50, 70], [-8, 6])
      add(out, 'arch', rect(6, H * 0.84 - 14, 44, 14))
      add(out, 'roof', roof(28, H * 0.84 - 13.5, 24, 6))
      let w = ''
      for (let x = 9; x < 48; x += 5) w += rect(x, H * 0.84 - 11, 2.4, 7)
      add(out, 'wall', w)
      const ra = redArch(66, H * 0.84, 18, 17)
      add(out, 'accent', ra.red)
      add(out, 'glow', ra.gold + ra.base)
      ground(0.84)
      break
    }
    case 'mondfest': {
      hills2(0.62, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'halo', circle(30, H * 0.3, 10))
      add(out, 'glow', circle(30, H * 0.3, 7))
      ground(0.62, true)
      add(out, 'glow', rect(27, H * 0.7, 6, 1.2) + rect(25, H * 0.78, 10, 1.2) + rect(23, H * 0.86, 14, 1.2))
      add(out, 'inkfill', circle(64, H * 0.48, 6) + circle(70, H * 0.44, 6) + circle(76, H * 0.5, 5))
      add(out, 'glow', circle(64, H * 0.44, 0.9) + circle(71, H * 0.4, 0.9) + circle(75, H * 0.48, 0.9))
      break
    }
    case 'neue-wege': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'sun', circle(14, H * 0.24, 4))
      add(out, 'arch', rect(4, H * 0.84 - 16, 14, 16) + rect(64, H * 0.84 - 20, 12, 20) + rect(78, H * 0.84 - 13, 12, 13))
      let w = ''
      for (const [x, n, h] of [
        [4, 3, 16],
        [64, 3, 20],
        [78, 3, 13],
      ])
        for (let y = H * 0.84 - h + 3; y < H * 0.84 - 3; y += 3.5) for (let k = 0; k < n; k++) w += rect(x + 2 + k * 4, y, 2, 1.5)
      add(out, 'wall', w)
      // Bank mit Säulen
      add(out, 'arch', rect(22, H * 0.84 - 14, 22, 14) + rect(21, H * 0.84 - 16, 24, 2))
      add(out, 'wall', rect(24, H * 0.84 - 12, 2, 12) + rect(29, H * 0.84 - 12, 2, 12) + rect(34, H * 0.84 - 12, 2, 12) + rect(39, H * 0.84 - 12, 2, 12))
      add(out, 'glow', rect(28, H * 0.84 - 15.6, 10, 1.4))
      // Wegweiser über der Straße
      add(out, 'ink', `M48 ${f(H * 0.84)} V${f(H * 0.84 - 22)} M60 ${f(H * 0.84)} V${f(H * 0.84 - 22)} M48 ${f(H * 0.84 - 21)} H60`)
      add(out, 'arch', rect(49, H * 0.84 - 20, 10, 6))
      add(out, 'snow', `M53.5 ${f(H * 0.84 - 15)} V${f(H * 0.84 - 18)} H52.5 L54 ${f(H * 0.84 - 19.5)} L55.5 ${f(H * 0.84 - 18)} H54.5 V${f(H * 0.84 - 15)} Z`)
      ground(0.84)
      break
    }
    case 'sommer': {
      hills2(0.72, 'sanft', 0.44, [50, 70], [-8, 6])
      let cl = ''
      for (const [x, y, rr] of [
        [29, 0.4, 4.5],
        [35, 0.32, 6.5],
        [43, 0.33, 6],
        [49, 0.4, 4.5],
        [39, 0.42, 5],
      ])
        cl += circle(x, H * y, rr)
      add(out, 'halo', cl)
      add(out, 'sun', circle(70, H * 0.22, 4))
      add(out, 'ink', `M12 ${f(H * 0.84)} V${f(H * 0.84 - 14)}`)
      add(out, 'inkfill', `M2 ${f(H * 0.84 - 13)} Q2 ${f(H * 0.84 - 26)} 12 ${f(H * 0.84 - 26)} Q22 ${f(H * 0.84 - 26)} 22 ${f(H * 0.84 - 13)} Q12 ${f(H * 0.84 - 10)} 2 ${f(H * 0.84 - 13)} Z`)
      // Melonen auf dem Wagen
      add(out, 'ink', `M50 ${f(H * 0.84 - 4)} H72 M52 ${f(H * 0.84 - 1.5)} m-1.5 0 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 M70 ${f(H * 0.84 - 1.5)} m-1.5 0 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0`)
      add(out, 'inkfill', circle(54, H * 0.84 - 7, 3) + circle(60, H * 0.84 - 7, 3) + circle(66, H * 0.84 - 7, 3) + circle(57, H * 0.84 - 12, 3) + circle(63, H * 0.84 - 12, 3))
      add(out, 'accent', `M57 ${f(H * 0.84 - 15)} a3 3 0 0 0 6 0 Z`)
      ground(0.84)
      break
    }
    case 'schuljahr': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'arch', rect(24, H * 0.84 - 10, 40, 10) + rect(36, H * 0.84 - 16, 16, 16) + rect(41, H * 0.84 - 20, 6, 4))
      add(out, 'ink', `M44 ${f(H * 0.84 - 20)} V${f(H * 0.84 - 27)}`)
      add(out, 'accent', circle(44, H * 0.84 - 28, 1.3))
      let w = ''
      for (let y = H * 0.84 - 14; y < H * 0.84 - 2; y += 3) for (let x = 38; x < 50; x += 3) w += rect(x, y, 1.4, 1.5)
      for (let x = 26; x < 62; x += 3) if (x < 36 || x > 51) w += rect(x, H * 0.84 - 7, 1.4, 1.5)
      add(out, 'wall', w)
      // Zedern: schmale Kegel mit gezackten Etagen
      let t = ''
      for (const [x, h] of [
        [8, 24],
        [17, 17],
        [76, 20],
      ]) {
        const y = H * 0.84 - 1
        const left: string[] = []
        const right: string[] = []
        for (let i = 1; i <= 4; i++) {
          const ty = y - h + (h * i) / 4
          const tw = (h * 0.3 * i) / 4
          left.push(`L${f(x - tw)} ${f(ty)}`, `L${f(x - tw * 0.5)} ${f(ty - 0.8)}`)
          right.unshift(`L${f(x + tw * 0.5)} ${f(ty - 0.8)}`, `L${f(x + tw)} ${f(ty)}`)
        }
        left.pop()
        right.shift()
        t += `M${f(x)} ${f(y - h)} ${left.join(' ')} ${right.join(' ')} Z`
      }
      add(out, 'inkfill', t)
      ground(0.84)
      break
    }
    case 'sportfest': {
      hills2(0.7, 'sanft', 0.44, [50, 70], [-8, 6])
      add(out, 'arch', `M4 ${f(H * 0.84)} V${f(H * 0.84 - 4)} L8 ${f(H * 0.84 - 12)} H50 L54 ${f(H * 0.84 - 4)} V${f(H * 0.84)} Z`)
      add(out, 'roof', rect(3, H * 0.84 - 19, 52, 2))
      add(out, 'ink', `M6 ${f(H * 0.84 - 12)} V${f(H * 0.84 - 18)} M29 ${f(H * 0.84 - 12)} V${f(H * 0.84 - 18)} M52 ${f(H * 0.84 - 12)} V${f(H * 0.84 - 18)} M62 ${f(H * 0.84)} V${f(H * 0.84 - 22)} M68 ${f(H * 0.84)} V${f(H * 0.84 - 20)}`)
      let dots = ''
      let reds = ''
      for (let x = 9; x < 50; x += 3) {
        dots += circle(x, H * 0.84 - 9, 1)
        if (x % 2) reds += circle(x + 1, H * 0.84 - 6, 1)
        else dots += circle(x + 1, H * 0.84 - 6, 1)
      }
      add(out, 'inkfill', dots)
      add(out, 'accent', reds + `M62 ${f(H * 0.84 - 22)} h6 v4 h-6 Z`)
      add(out, 'glow', `M68 ${f(H * 0.84 - 20)} h6 v4 h-6 Z`)
      ground(0.84)
      add(out, 'roof', rect(0, H * 0.88, 92, H * 0.08))
      break
    }
    case 'herbstberge': {
      hills2(0.66, 'sanft', 0.24, [40, 62], [-8, 4])
      let red = ''
      let gold = ''
      for (const [x, y, k] of [
        [10, 0.52, 0],
        [14, 0.55, 1],
        [30, 0.44, 0],
        [34, 0.46, 0],
        [46, 0.5, 1],
        [52, 0.42, 0],
        [56, 0.45, 1],
        [70, 0.5, 0],
        [74, 0.52, 0],
      ]) {
        const d = circle(x, H * y, 2)
        if (k) gold += d
        else red += d
      }
      add(out, 'accent', red)
      ground(0.7, true)
      add(out, 'roof', rect(30, H * 0.68, 22, 1.5))
      add(out, 'ink', `M84 ${f(H * 0.84)} V${f(H * 0.84 - 10)}`)
      for (let k = 0; k < 14; k++) gold += circle(84 + Math.cos(k * 2.4) * 3.6 * Math.sqrt((k + 1) / 14), H * 0.84 - 15 + Math.sin(k * 2.4) * 6 * Math.sqrt((k + 1) / 14), 1.8)
      add(out, 'glow', gold)
      break
    }
    case 'jahresende': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'arch', rect(26, H * 0.84 - 18, 34, 18))
      add(out, 'arch', rect(33, H * 0.84 - 15, 20, 15))
      add(out, 'accent', rect(33, H * 0.84 - 15, 3, 13) + rect(50, H * 0.84 - 15, 3, 13) + rect(32, H * 0.84 - 19, 22, 2.4))
      add(out, 'halo', `M38 ${f(H * 0.84 - 15)} L41 ${f(H * 0.84 - 4)} H45 L48 ${f(H * 0.84 - 15)} Z`)
      add(out, 'glow', rect(28, H * 0.84 - 15, 3, 3) + rect(28, H * 0.84 - 9, 3, 3) + rect(55, H * 0.84 - 15, 3, 3) + rect(55, H * 0.84 - 9, 3, 3))
      add(out, 'ink', `M12 ${f(H * 0.84)} V${f(H * 0.84 - 24)} M12 ${f(H * 0.84 - 12)} L6 ${f(H * 0.84 - 20)} M12 ${f(H * 0.84 - 16)} L18 ${f(H * 0.84 - 24)} M76 ${f(H * 0.84)} V${f(H * 0.84 - 20)} M76 ${f(H * 0.84 - 10)} L82 ${f(H * 0.84 - 18)}`)
      add(out, 'inkfill', circle(16, H * 0.84 - 21, 2.2) + circle(80, H * 0.84 - 16, 2))
      ground(0.84)
      break
    }
  }
  return out
}
