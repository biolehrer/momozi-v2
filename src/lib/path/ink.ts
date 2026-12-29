// Werkzeugkasten der Landschaften (scenery.ts, scenery-hsk4.ts): Grundformen im Stil der Tuschmalerei und die Helfer, die
// eine Rolle aufbauen (Himmel, Berge, Nebel, Stellen zwischen den Stationen). Jede Form ist ein SVG-Pfad mit einer Klasse;
// die Farben setzt das CSS. Rein rechnend.

import { rollRng, type Pt } from './roll'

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


export const f = (v: number) => String(Math.round(v * 10) / 10)

/* ---------------------------------------------------------------- Grundformen ---------------------------------------------------------------- */

export interface Peak {
  x: number
  /** Gipfelhöhe (y von oben) */
  y: number
  /** halbe Breite am Fuß */
  w: number
}

export type PeakStyle = 'sanft' | 'steil' | 'karst'

/** Höhe eines Bergs als Anteil seiner Höhe, `t` = Abstand von der Spitze durch halbe Breite */
export function profile(style: PeakStyle, t: number): number {
  if (t >= 1) return 0
  if (style === 'sanft') return 0.5 * (1 + Math.cos(Math.PI * t))
  if (style === 'steil') {
    const s = Math.min(1, Math.sqrt(t * t + 0.003))
    return (1 - s) ** 2.1 * (1 + 0.9 * s)
  }
  return (1 - t ** 2.4) ** 0.75
}

/** Höhe der Bergkette an der Stelle x (für Mauer und Bäume auf dem Kamm) */
export function crestAt(peaks: Peak[], base: number, x: number, style: PeakStyle): number {
  let rise = 0
  for (const p of peaks) rise = Math.max(rise, (base - p.y) * profile(style, Math.abs(x - p.x) / p.w))
  return base - rise
}

/**
 * Bergkette als Fläche bis zum unteren Rand: die Umrisslinie aller Gipfel, alle 5 px abgetastet. `style`: sanft (runde
 * Hügel), steil (Tuschgipfel mit schmaler Spitze) oder Karst (hohe runde Kegel wie am Li-Fluss)
 */
export function skyline(peaks: Peak[], base: number, H: number, style: PeakStyle, step = 5): string {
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
export function folds(main: Peak[], base: number, style: PeakStyle): string {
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

/** eigener Zufall für Pinselspuren aus festen Zahlen, damit Zierstriche den Zufall der Rolle nicht verschieben */
export function markRng(...ns: number[]): () => number {
  let h = 2166136261
  for (const n of ns) h = Math.imul(h ^ Math.round(n * 10), 16777619)
  return rollRng((h >>> 0) % 2147483646 + 1)
}

/**
 * Pinselspuren (皴) und Moospunkte (点苔) einer Bergkette, wie ein Maler sie über die Fläche legt: an runden Hügeln lange,
 * leicht gebogene Hanffaserstriche (披麻皴) die Flanke hinab, an steilen Gipfeln kantige Axthiebe (斧劈皴), an Karstkegeln
 * Adern wie auf einem Lotosblatt (荷叶皴). Mehr Striche auf der Schattenseite rechts, Moospunkte in Gruppen am Kamm
 */
export function cunMarks(peaks: Peak[], main: Peak[], base: number, H: number, style: PeakStyle): { cun: string; moss: string } {
  const r = markRng(base, peaks.length, ...main.slice(0, 4).map((p) => p.x + p.y))
  let cun = ''
  let moss = ''
  for (const p of peaks) {
    const rise = base - p.y
    if (rise < H * 0.05) continue
    const big = main.includes(p)
    // Gruppen aus zwei bis vier fast parallelen Strichen, oben dichter, nach unten auslaufend
    const groups = Math.round(((big ? 3 : 1) + r() * (big ? 3 : 2) + (p.w / H) * 1.5) * (style === 'karst' ? 0.6 : 1))
    for (let g = 0; g < groups; g++) {
      const side = r() < 0.66 ? 1 : -1
      const t0 = style === 'karst' ? 0.05 + r() * 0.45 : 0.08 + r() * 0.55
      const gx = p.x + side * p.w * t0
      const top = crestAt(peaks, base, gx, style)
      const room = base - top
      if (room < H * 0.04) continue
      const n = (style === 'karst' ? 1 : 2) + Math.floor(r() * (style === 'karst' ? 2 : 3))
      const len0 = room * (style === 'karst' ? 0.35 + r() * 0.3 : 0.2 + r() * 0.2)
      for (let k = 0; k < n; k++) {
        const x0 = gx + side * k * H * 0.012
        const y0 = crestAt(peaks, base, x0, style) + H * 0.008 + k * H * 0.006
        const len = len0 * (1 - k * 0.18)
        if (style === 'sanft') {
          const dx = side * len * 0.5
          cun += `M${f(x0)} ${f(y0)} q${f(dx * 0.2)} ${f(len * 0.5)} ${f(dx)} ${f(len)}`
        } else if (style === 'steil') {
          const a = len * 0.55
          cun += `M${f(x0)} ${f(y0)} l${f(side * a * 0.3)} ${f(a)} l${f(side * a * 0.5)} ${f(a * 0.3)}`
        } else {
          const dx = side * len * (0.12 + t0 * 0.4)
          cun += `M${f(x0)} ${f(y0)} q${f(dx * 0.9)} ${f(len * 0.35)} ${f(dx)} ${f(len)}`
        }
      }
    }
    // Moospunkte: kleine Gruppen auf dem Kamm und an den Schultern
    const mossGroups = big ? 2 + Math.floor(r() * 2) : r() < 0.5 ? 1 : 0
    for (let g = 0; g < mossGroups; g++) {
      const gx = p.x + (r() - 0.35) * p.w * 0.9
      const gy = crestAt(peaks, base, gx, style)
      if (base - gy < H * 0.04) continue
      for (let k = 0; k < 3 + Math.floor(r() * 4); k++) {
        const x = gx + (r() - 0.5) * H * 0.05
        const y = crestAt(peaks, base, x, style) + H * (0.006 + r() * 0.02)
        moss += `M${f(x)} ${f(y)} h${f(1 + r() * 1.5)}`
      }
    }
  }
  return { cun, moss }
}

/**
 * Bergmassive mit Lücken dazwischen (die Leere gehört zur Tuschmalerei): je Massiv ein Hauptgipfel und ein bis drei
 * niedrigere Schultern. Größen relativ zur Papierhöhe, damit es auf Handy und Tablet gleich wirkt.
 */
export function massifs(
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
export function hills(r: () => number, W: number, base: number, amp: number, step: number, H: number): string {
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
export function roof(cx: number, y: number, w: number, h: number): string {
  const a = w / 2
  const t = h * 0.4
  return (
    `M${f(cx - a)} ${f(y - t)} Q${f(cx - a * 0.82)} ${f(y)} ${f(cx - a * 0.62)} ${f(y)} H${f(cx + a * 0.62)}` +
    ` Q${f(cx + a * 0.82)} ${f(y)} ${f(cx + a)} ${f(y - t)} Q${f(cx + a * 0.66)} ${f(y - h * 0.5)} ${f(cx + a * 0.5)} ${f(y - h)}` +
    ` H${f(cx - a * 0.5)} Q${f(cx - a * 0.66)} ${f(y - h * 0.5)} ${f(cx - a)} ${f(y - t)} Z`
  )
}

export const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)} h${f(w)} v${f(h)} h${f(-w)} Z`

/** Pagode mit `n` Stockwerken auf dem Boden y, unterste Breite w */
export function pagoda(cx: number, y: number, w: number, n: number): string {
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
export function pavilion(cx: number, y: number, w: number): string {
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
export function paifang(cx: number, y: number, w: number): string {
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
export function cityGate(cx: number, y: number, w: number): { wall: string; tower: string } {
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
export function dagoba(cx: number, y: number, w: number): string {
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
export function tower(cx: number, y: number, w: number): { base: string; hall: string } {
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
export function courtyard(x: number, y: number, w: number, h: number): { wall: string; roofs: string; door: string } {
  const gx = x + w * 0.5
  const wall = rect(x, y - h, w, h) + rect(gx - w * 0.07, y - h * 1.3, w * 0.14, h * 1.3)
  let roofs = rect(x - 2, y - h - 2.5, w + 4, 3)
  roofs += roof(x + w * 0.22, y - h - 1, w * 0.4, h * 0.55) + roof(x + w * 0.8, y - h - 1, w * 0.36, h * 0.5)
  roofs += roof(gx, y - h * 1.3, w * 0.2, h * 0.5)
  const door = rect(gx - w * 0.025, y - h * 0.95, w * 0.05, h * 0.95)
  return { wall, roofs, door }
}

/** Haus mit Pferdekopfgiebeln (马头墙), wie in den Wasserstädten: weiße Wand, schwarz gedeckte Stufengiebel */
export function gableHouse(x: number, y: number, w: number, h: number): { wall: string; caps: string } {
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
export function archBridge(cx: number, y: number, w: number): string {
  const a = w * 0.17
  const top = y - w * 0.27
  return (
    `M${f(cx - w / 2)} ${f(y)} C${f(cx - w * 0.3)} ${f(y - 2)} ${f(cx - w * 0.22)} ${f(top)} ${f(cx)} ${f(top)}` +
    ` C${f(cx + w * 0.22)} ${f(top)} ${f(cx + w * 0.3)} ${f(y - 2)} ${f(cx + w / 2)} ${f(y)} H${f(cx + a)}` +
    ` A${f(a)} ${f(a * 1.05)} 0 0 0 ${f(cx - a)} ${f(y)} Z`
  )
}

/** Geländer auf der Brücke */
export function archRail(cx: number, y: number, w: number): string {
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
export function archMirror(cx: number, y: number, w: number): string {
  const a = w * 0.17
  return `M${f(cx - a)} ${f(y + 1)} A${f(a)} ${f(a * 0.8)} 0 0 0 ${f(cx + a)} ${f(y + 1)}`
}

/** Boot mit Verdeck (乌篷船) und Ruderer; y ist die Wasserlinie */
export function boat(cx: number, y: number, w: number, dir = 1): { hull: string; man: string } {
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
export function pine(x: number, y: number, h: number, r: () => number, lean = 1): { trunk: string; pads: string } {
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
export function willow(x: number, y: number, h: number, r: () => number): { trunk: string; twigs: string } {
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
export function bamboo(x: number, y: number, h: number, r: () => number): { stems: string; leaves: string } {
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
export function plumBranch(x: number, y: number, len: number): { branch: string; blossoms: string } {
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
export function water(r: () => number, W: number, y: number, H: number): { area: string; ripples: string } {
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
export function geese(x: number, y: number, n: number): string {
  let d = ''
  for (let i = 0; i < n; i++) {
    const gx = x + i * 11
    const gy = y + Math.abs(i - Math.floor(n / 2)) * 5
    d += `M${f(gx)} ${f(gy)} q3 -3 6 0 q3 -3 6 0`
  }
  return d
}

/** Drachen am Himmel: Raute mit Schwanz */
export function kite(x: number, y: number, s: number): { body: string; tail: string } {
  const body = `M${f(x)} ${f(y - s)} L${f(x + s * 0.7)} ${f(y)} L${f(x)} ${f(y + s * 1.2)} L${f(x - s * 0.7)} ${f(y)} Z`
  const tail = `M${f(x)} ${f(y + s * 1.2)} q${f(-6)} ${f(8)} 0 ${f(14)} t0 ${f(14)} t0 ${f(12)}`
  return { body, tail }
}

/** Laterne an kurzer Schnur */
export function lantern(x: number, y: number, s: number): { body: string; cord: string } {
  const body = `M${f(x - s * 0.6)} ${f(y)} a${f(s * 0.6)} ${f(s * 0.75)} 0 1 0 ${f(s * 1.2)} 0 a${f(s * 0.6)} ${f(s * 0.75)} 0 1 0 ${f(-s * 1.2)} 0 Z`
  const cord = `M${f(x)} ${f(y - s * 1.6)} V${f(y - s * 0.75)} M${f(x)} ${f(y + s * 0.75)} v${f(s * 0.6)}`
  return { body, cord }
}

/** Lotus von der Seite: Blatt wie ein flacher Schirm auf dem Stiel, dazu manchmal eine Knospe */
export function lotus(x: number, y: number, s: number, h: number): { stem: string; leaf: string; bud: string } {
  const top = y - h
  const stem = `M${f(x)} ${f(y)} q${f(-2)} ${f(-h * 0.5)} 0 ${f(-h)} M${f(x + s * 0.7)} ${f(y)} q2 ${f(-h * 0.6)} ${f(1)} ${f(-h * 1.25)}`
  const leaf = `M${f(x - s)} ${f(top - s * 0.15)} Q${f(x)} ${f(top + s * 0.35)} ${f(x + s)} ${f(top - s * 0.2)} Q${f(x)} ${f(top - s * 0.05)} ${f(x - s)} ${f(top - s * 0.15)} Z`
  const by = y - h * 1.25
  const bud = `M${f(x + s * 0.7 + 1)} ${f(by)} q${f(-s * 0.35)} ${f(-s * 0.3)} 0 ${f(-s * 0.75)} q${f(s * 0.35)} ${f(s * 0.45)} 0 ${f(s * 0.75)} Z`
  return { stem, leaf, bud }
}

/** Mondsichel */
export function crescent(x: number, y: number, r: number): string {
  return `M${f(x)} ${f(y - r)} A${f(r)} ${f(r)} 0 1 0 ${f(x)} ${f(y + r)} A${f(r * 0.75)} ${f(r)} 0 1 1 ${f(x)} ${f(y - r)} Z`
}

export const circle = (x: number, y: number, r: number) =>
  `M${f(x - r)} ${f(y)} a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0 a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0 Z`

/** Wolke als zwei, drei weiche Tuschstriche */
export function cloudStroke(x: number, y: number, w: number): string {
  return `M${f(x)} ${f(y)} q${f(w / 2)} -9 ${f(w)} 0 q${f(w * 0.3)} -6 ${f(w * 0.6)} 0 M${f(x + w * 0.3)} ${f(y + 7)} q${f(w * 0.35)} -5 ${f(w * 0.7)} 0`
}

/** Gras- und Schilfbüschel am Ufer */
export function reeds(x: number, y: number, h: number): string {
  return `M${f(x)} ${f(y)} q-2 ${f(-h * 0.6)} -5 ${f(-h)} M${f(x + 2)} ${f(y)} q0 ${f(-h * 0.7)} 2 ${f(-h * 1.1)} M${f(x + 4)} ${f(y)} q3 ${f(-h * 0.5)} 7 ${f(-h * 0.8)}`
}

/** Reisterrassen: Höhenlinien auf einem Hügel um (cx, y), Breite w */
export function terraces(cx: number, y: number, w: number, n: number): string {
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
export function greatWall(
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
export function bareTree(x: number, y: number, h: number, r: () => number, lean = 1): string {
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
export function snowCaps(main: Peak[], all: Peak[], base: number, style: PeakStyle, depth: number): string {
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
export function highrises(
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
export function viaduct(x0: number, x1: number, y: number, drop: number): string {
  let d = rect(x0, y, x1 - x0, 4.5)
  for (let x = x0 + 20; x < x1 - 10; x += 64) d += `M${f(x - 3)} ${f(y + 4)} h6 l2 ${f(drop)} h-10 Z`
  return d
}

/** Zug aus `n` Wagen auf der Fahrbahn y (Unterkante), beginnend bei x: Wagen und Fenster getrennt */
export function train(x: number, y: number, car: number, n: number): { cars: string; windows: string } {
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
export function hutongHouse(x: number, y: number, w: number, h: number): { wall: string; roof: string; snow: string; door: string } {
  const wall = rect(x, y - h, w, h)
  const roofD = `M${f(x - 3)} ${f(y - h)} L${f(x + w * 0.12)} ${f(y - h * 1.45)} H${f(x + w * 0.88)} L${f(x + w + 3)} ${f(y - h)} Z`
  const snow = `M${f(x + w * 0.1)} ${f(y - h * 1.42)} H${f(x + w * 0.9)} l${f(w * 0.04)} ${f(h * 0.1)} q${f(-w * 0.2)} ${f(h * 0.12)} ${f(-w * 0.4)} 0 q${f(-w * 0.22)} ${f(h * 0.14)} ${f(-w * 0.44)} 0 Z`
  const door = rect(x + w * 0.4, y - h * 0.75, w * 0.18, h * 0.75)
  return { wall, roof: roofD, snow, door }
}

/** Fahrrad von der Seite, Boden y, Raddurchmesser s */
export function bicycle(x: number, y: number, s: number): string {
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
export function metroEntrance(x: number, y: number, h: number): { post: string; sign: string; roof: string } {
  const post = `M${f(x)} ${f(y)} V${f(y - h)}`
  const s = h * 0.32
  const sign = rect(x - s / 2, y - h - s, s, s)
  const roofD = `M${f(x + h * 0.25)} ${f(y)} V${f(y - h * 0.55)} L${f(x + h * 0.2)} ${f(y - h * 0.62)} H${f(x + h * 1.1)} L${f(x + h * 1.05)} ${f(y - h * 0.55)} V${f(y)} H${f(x + h * 0.98)} V${f(y - h * 0.5)} H${f(x + h * 0.32)} V${f(y)} Z`
  return { post, sign, roof: roofD }
}

/** Straßenlaterne: Mast, Arm, Lampe mit Schein */
export function streetLamp(x: number, y: number, h: number, dir = 1): { pole: string; head: string; light: string; halo: string } {
  const pole = `M${f(x)} ${f(y)} V${f(y - h)} q0 ${f(-h * 0.1)} ${f(dir * h * 0.2)} ${f(-h * 0.1)}`
  const lx = x + dir * h * 0.22
  const ly = y - h * 1.04
  const head = `M${f(lx - h * 0.09)} ${f(ly)} L${f(lx)} ${f(ly - h * 0.07)} L${f(lx + h * 0.09)} ${f(ly)} Z`
  const light = circle(lx, ly + h * 0.04, Math.max(2.4, h * 0.05))
  const halo = circle(lx, ly + h * 0.05, h * 0.2)
  return { pole, head, light, halo }
}

/** Straßenlaterne in eine Rolle setzen */
export function lampAt(c: Ctx, x: number, h: number, dir: number) {
  const l = streetLamp(x, c.H * 0.975, h, dir)
  add(c.out, 'halo', l.halo)
  add(c.out, 'ink', l.pole)
  add(c.out, 'inkfill', l.head)
  add(c.out, 'glow', l.light)
}

/** Schneeflocken als kleine Punkte im Himmel zwischen y0 und y1 */
export function flakes(r: () => number, x0: number, x1: number, y0: number, y1: number, density: number): string {
  let d = ''
  const n = Math.round(((x1 - x0) * (y1 - y0) * density) / 10000)
  for (let i = 0; i < n; i++) d += circle(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 0.9 + r() * 1.3)
  return d
}

/** Ladenhaus mit zwei Stockwerken: Wand, Dächer, helle Fenster, senkrechtes Ladenschild */
export function shophouse(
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
export function shopper(x: number, y: number, s: number, dir = 1): { body: string; head: string; bag: string } {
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
export function lightString(x0: number, y0: number, x1: number, y1: number, sag: number, n: number): { line: string; lights: string } {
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
export function skater(x: number, y: number, s: number, dir = 1): { body: string; head: string; scarf: string } {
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
export function bareWillow(x: number, y: number, h: number, r: () => number): string {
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
export function iceSled(x: number, y: number, s: number, dir = 1): { body: string; head: string; seat: string } {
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
export function dancer(x: number, y: number, s: number, up: boolean): { body: string; head: string; fan: string } {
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
export function gourd(x: number, y: number, s: number): { arm: string; body: string } {
  const arm = `M${f(x - s * 2.2)} ${f(y - s * 1.4)} H${f(x)} V${f(y - s * 0.9)}`
  const body =
    circle(x, y - s * 0.45, s * 0.42) +
    circle(x, y + s * 0.38, s * 0.6) +
    rect(x - s * 0.08, y - s * 0.98, s * 0.16, s * 0.16)
  return { arm, body }
}

/** Trockengestell für Kräuter: Pfosten, zwei Querstangen, flache Körbe */
export function herbRack(x: number, y: number, w: number): { frame: string; baskets: string } {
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
export function teaPicker(x: number, y: number, s: number, dir = 1): { body: string; head: string; basket: string } {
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
export function teahouse(cx: number, y: number, w: number): { body: string; rail: string } {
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
export function steam(x: number, y: number, h: number): string {
  return `M${f(x)} ${f(y)} q${f(-h * 0.18)} ${f(-h * 0.25)} 0 ${f(-h * 0.5)} t0 ${f(-h * 0.5)} M${f(x + h * 0.15)} ${f(y - h * 0.1)} q${f(h * 0.15)} ${f(-h * 0.2)} 0 ${f(-h * 0.4)} t${f(h * 0.04)} ${f(-h * 0.35)}`
}

/** Großes Gebäude (Bibliothek): Block, flaches Dach, Säulen am Eingang, Fenster (einige hell) */
export function library(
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
export function snowman(x: number, y: number, s: number): { body: string; hat: string; color: string } {
  const body = circle(x, y - s * 0.38, s * 0.38) + circle(x, y - s * 0.98, s * 0.26)
  const hat = rect(x - s * 0.17, y - s * 1.42, s * 0.34, s * 0.2) + rect(x - s * 0.26, y - s * 1.23, s * 0.52, s * 0.05)
  const color =
    `M${f(x + s * 0.04)} ${f(y - s * 0.98)} l${f(s * 0.22)} ${f(s * 0.04)} l${f(-s * 0.22)} ${f(s * 0.04)} Z` +
    rect(x - s * 0.25, y - s * 0.78, s * 0.5, s * 0.07) +
    rect(x + s * 0.1, y - s * 0.78, s * 0.07, s * 0.24)
  return { body, hat, color }
}

/** Feuerwerk: Strahlen von einem Punkt aus, außen kleine Funken */
export function firework(x: number, y: number, R: number, n: number, r: () => number): { rays: string; sparks: string } {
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
export function lanternString(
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
export function firecrackers(x: number, y: number, len: number): { cord: string; reds: string } {
  const cord = `M${f(x)} ${f(y)} V${f(y + len)}`
  let reds = ''
  for (let yy = y + 4; yy < y + len - 2; yy += 5) reds += rect(x - 3.5, yy, 3, 4) + rect(x + 0.5, yy + 2, 3, 4)
  return { cord, reds }
}

/** Tor mit Spruchbändern (春联) links und rechts, oben Querband, auf der Tür das Zeichen 福 als Raute */
export function festiveDoor(cx: number, y: number, w: number, h: number): { wall: string; door: string; red: string; roof: string } {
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
export function stall(x: number, y: number, w: number): { frame: string; stripes: string; plain: string } {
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
export function controlTower(x: number, y: number, h: number): string {
  return (
    `M${f(x - h * 0.06)} ${f(y)} L${f(x - h * 0.04)} ${f(y - h * 0.8)} H${f(x + h * 0.04)} L${f(x + h * 0.06)} ${f(y)} Z` +
    `M${f(x - h * 0.13)} ${f(y - h * 0.8)} L${f(x - h * 0.16)} ${f(y - h * 0.93)} H${f(x + h * 0.16)} L${f(x + h * 0.13)} ${f(y - h * 0.8)} Z` +
    rect(x - h * 0.1, y - h * 0.98, h * 0.2, h * 0.05) +
    rect(x - 0.6, y - h * 1.12, 1.2, h * 0.14)
  )
}

/** Flugzeug von der Seite, steigend (Winkel `a` in Grad), Rumpflänge s */
export function plane(x: number, y: number, s: number, a: number): string {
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
export function cornerTower(cx: number, y: number, w: number): { hall: string; roofs: string } {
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
export function jasmine(x: number, y: number, len: number, r: () => number): { twigs: string; flowers: string } {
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
export function peachTree(x: number, y: number, h: number, r: () => number): { branches: string; blossoms: string } {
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
export function multiArchBridge(cx: number, y: number, w: number, n: number): { body: string; mirror: string } {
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
export function traveller(x: number, y: number, s: number, dir = 1): { body: string; head: string; case: string } {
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
export function swallow(x: number, y: number, s: number, dir = 1): string {
  const d = dir
  return (
    `M${f(x - d * s)} ${f(y - s * 0.4)} Q${f(x - d * s * 0.4)} ${f(y - s * 0.1)} ${f(x)} ${f(y)} Q${f(x + d * s * 0.3)} ${f(y - s * 0.5)} ${f(x + d * s * 0.9)} ${f(y - s * 0.7)}` +
    ` M${f(x)} ${f(y)} l${f(-d * s * 0.5)} ${f(s * 0.35)} M${f(x)} ${f(y)} l${f(-d * s * 0.3)} ${f(s * 0.5)}`
  )
}

/* ------------------------------------------------------------- Formen für HSK 3 ------------------------------------------------------------- */

/** Haltung einer kleinen Figur (Strichmännchen wie bei HSK 2, Kopf als Kreis) */
export type Pose = 'geh' | 'steh' | 'sitz' | 'taiji' | 'trag' | 'schieb' | 'schau' | 'lauf' | 'jubel'

/** Kleine Figur, Füße auf y, Größe s, Blick nach `dir`. Gibt Striche, Kopf und die Hand (für Dinge in der Hand) zurück */
export function figure(x: number, y: number, s: number, dir = 1, pose: Pose = 'steh'): { body: string; head: string; hand: Pt; torso: string } {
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
  // Jacke: Schultern bis knapp unter die Hüfte, unten etwas weiter, im Sitzen kürzer
  const hem = pose === 'sitz' ? hipY + s * 0.02 : hipY + s * 0.08
  const sw = s * 0.08
  const torso = smooth(
    [
      [neck.x - sw, neck.y + s * 0.05],
      [neck.x + sw, neck.y + s * 0.05],
      [x + sw * 1.25, hem, 1],
      [x - sw * 1.25, hem, 1],
    ].map(([a, b, k]) => [a, b, k] as Q),
  )
  return { body, head, hand, torso }
}

/** Figur in eine Rolle setzen: Striche, Kopf, auf Wunsch ein Kleidungsstück in Farbe (Rock, Jacke) */
export function person(c: Ctx, x: number, s: number, dir: number, pose: Pose, y = c.H * 0.975) {
  const p = figure(x, y, s, dir, pose)
  add(c.out, 'ink', p.body)
  add(c.out, 'inkfill', p.torso + p.head)
  return p.hand
}

/**
 * Wohnblock (板楼) einer Wohnanlage: flacher Riegel mit Balkonreihen, Klimageräte neben manchen Balkonen, aus einigen
 * ragt eine Wäschestange mit Wäsche, auf dem Dach Wassertank und Aufzugshaus
 */
export function slabBlock(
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
export function poplar(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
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
export function gardenPavilion(x: number, y: number, s: number): { posts: string; tiles: string; bench: string } {
  const w = s * 0.8
  const posts = `M${f(x - w * 0.4)} ${f(y)} V${f(y - s * 0.62)} M${f(x - w * 0.14)} ${f(y)} V${f(y - s * 0.62)} M${f(x + w * 0.14)} ${f(y)} V${f(y - s * 0.62)} M${f(x + w * 0.4)} ${f(y)} V${f(y - s * 0.62)}`
  const tiles = roof(x, y - s * 0.6, w * 1.35, s * 0.36) + rect(x - s * 0.015, y - s * 1.04, s * 0.03, s * 0.08)
  const bench = rect(x - w * 0.38, y - s * 0.2, w * 0.76, s * 0.04)
  return { posts, tiles, bench }
}

/** Große rote Trommel auf einem Gestell, mit goldenen Nagelreihen; für Feste und Wettkämpfe */
export function bigDrum(x: number, y: number, s: number): { drum: string; gold: string; stand: string } {
  const top = y - s * 0.95
  const drum = `M${f(x - s * 0.3)} ${f(top)} Q${f(x - s * 0.38)} ${f(top + s * 0.25)} ${f(x - s * 0.3)} ${f(top + s * 0.5)} H${f(x + s * 0.3)} Q${f(x + s * 0.38)} ${f(top + s * 0.25)} ${f(x + s * 0.3)} ${f(top)} Z`
  let gold = ''
  for (let k = 0; k < 6; k++) gold += circle(x - s * 0.25 + k * s * 0.1, top + s * 0.05, s * 0.018) + circle(x - s * 0.25 + k * s * 0.1, top + s * 0.45, s * 0.018)
  const stand = `M${f(x - s * 0.26)} ${f(top + s * 0.5)} L${f(x - s * 0.36)} ${f(y)} M${f(x + s * 0.26)} ${f(top + s * 0.5)} L${f(x + s * 0.36)} ${f(y)} M${f(x - s * 0.3)} ${f(top + s * 0.75)} H${f(x + s * 0.3)}`
  return { drum, gold, stand }
}

/** Tor der Wohnanlage: zwei Pfeiler, Pförtnerhäuschen mit Fenster, Schranke mit roten Streifen */
export function estateGate(x: number, y: number, h: number): { wall: string; win: string; arm: string; stripes: string } {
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
export function movingTruck(x: number, y: number, s: number): { box: string; cab: string; win: string; wheels: string; cartons: string; tape: string } {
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
export function sofaCarry(c: Ctx, x: number, s: number) {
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
export function roseFence(x: number, y: number, w: number, h: number, r: () => number): { fence: string; leaves: string; roses: string } {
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
export function glassTower(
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
export function loopTower(x: number, y: number, w: number, h: number): { body: string; lines: string } {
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
export function towerCrane(x: number, y: number, h: number, dir = 1): { frame: string; heavy: string; load: string } {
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
export function commuter(c: Ctx, x: number, s: number, dir: number) {
  const hand = person(c, x, s, dir, 'geh')
  add(c.out, 'roof', rect(hand.x - s * 0.1, hand.y, s * 0.22, s * 0.16) + `M${f(hand.x - s * 0.04)} ${f(hand.y)} v${f(-s * 0.04)} h${f(s * 0.1)} v${f(s * 0.04)}`)
}

/** Pflanzkasten mit drei rund geschnittenen Büschen */
export function planter(x: number, y: number, w: number, h: number): { box: string; bush: string } {
  const box = rect(x, y - h, w, h)
  let bush = ''
  for (let k = 0; k < 3; k++) bush += circle(x + w * (0.2 + k * 0.3), y - h - h * 0.35, h * 0.5)
  return { box, bush }
}

/** Bushaltestelle: Dach auf zwei Stützen, Rückwand mit Werbetafel, Schild */
export function busStop(x: number, y: number, h: number): { frame: string; panel: string; sign: string } {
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
export function hospital(x: number, y: number, w: number, H: number): { body: string; lines: string; glass: string; garden: string } {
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
export function scholarTree(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; flowers: string; branch: Pt } {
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
export function pomegranate(x: number, y: number, h: number, r: () => number): { stems: string; leaves: string; flowers: string } {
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
export function birdcage(x: number, y: number, s: number): { cage: string; bird: string } {
  const top = y + s * 0.3
  let cage = `M${f(x)} ${f(y)} V${f(top)} M${f(x - s * 0.3)} ${f(top + s * 0.25)} Q${f(x)} ${f(top - s * 0.15)} ${f(x + s * 0.3)} ${f(top + s * 0.25)}`
  for (const k of [-0.3, -0.12, 0.06, 0.24]) cage += `M${f(x + s * k)} ${f(top + s * 0.2)} V${f(top + s * 0.85)}`
  cage += `M${f(x - s * 0.32)} ${f(top + s * 0.85)} H${f(x + s * 0.32)}`
  const bird = `M${f(x - s * 0.08)} ${f(top + s * 0.55)} a${f(s * 0.08)} ${f(s * 0.06)} 0 1 0 ${f(s * 0.16)} 0 a${f(s * 0.08)} ${f(s * 0.06)} 0 1 0 ${f(-s * 0.16)} 0 Z`
  return { cage, bird }
}

/** Parkbank von der Seite */
export function bench(x: number, y: number, w: number, h: number): string {
  return `M${f(x)} ${f(y)} V${f(y - h * 0.5)} H${f(x + w)} V${f(y)} M${f(x + w * 0.05)} ${f(y - h * 0.5)} V${f(y - h)} H${f(x + w * 0.95)} V${f(y - h * 0.5)}`
}

/** Rollstuhl, Räder als Kreise; Griffe hinten bei (x + dir·…) */
export function wheelchair(x: number, y: number, s: number, dir = 1): { frame: string; wheels: string; grip: Pt } {
  const d = dir
  const R = s * 0.22
  const wheels = circle(x, y - R, R) + circle(x + d * s * 0.32, y - s * 0.05, s * 0.05)
  const seatY = y - s * 0.4
  const frame = `M${f(x - d * s * 0.12)} ${f(y - s * 0.72)} L${f(x - d * s * 0.08)} ${f(seatY)} H${f(x + d * s * 0.26)} L${f(x + d * s * 0.32)} ${f(y - s * 0.1)} M${f(x - d * s * 0.12)} ${f(y - s * 0.72)} l${f(-d * s * 0.1)} 0`
  return { frame, wheels, grip: { x: x - d * s * 0.22, y: y - s * 0.72 } }
}

/** Obststand: Tisch mit Körben, Bananen und Äpfeln, Schirm darüber */
export function fruitStand(x: number, y: number, s: number): { frame: string; basket: string; bananas: string; apples: string; shade: string } {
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
export function tileHouse(x: number, y: number, w: number, h: number, kind: number): { wall: string; tiles: string; win: string } {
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
export function shoreTemple(cx: number, y: number, w: number): { red: string; tiles: string } {
  const h = w * 0.5
  const red = rect(cx - w / 2, y - h, w, h) + rect(cx - w * 1.5, y - h * 0.34, w * 3, h * 0.34)
  const tiles =
    roof(cx, y - h + h * 0.05, w * 1.4, h * 0.62) +
    `M${f(cx - w * 1.56)} ${f(y - h * 0.34)} H${f(cx + w * 1.56)} L${f(cx + w * 1.5)} ${f(y - h * 0.44)} H${f(cx - w * 1.5)} Z`
  return { red, tiles }
}

/** Trockengestell am Strand: zwei Pfosten mit Leine, daran hängen Tintenfische und Fische zum Trocknen */
export function dryingRack(x: number, y: number, w: number, h: number): { posts: string; hang: string } {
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
export function longPier(x0: number, x1: number, y: number, H: number): { deck: string; posts: string; hall: string; roofs: string } {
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
export function junk(x: number, y: number, s: number, dir = 1): { hull: string; sail: string; battens: string; mast: string } {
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
export function tourBoat(x: number, y: number, s: number): { hull: string; cabin: string; win: string; flag: string } {
  const hull = `M${f(x - s * 0.5)} ${f(y - s * 0.16)} H${f(x + s * 0.56)} L${f(x + s * 0.44)} ${f(y)} H${f(x - s * 0.44)} Z`
  const cabin = rect(x - s * 0.34, y - s * 0.34, s * 0.62, s * 0.18) + rect(x - s * 0.2, y - s * 0.44, s * 0.3, s * 0.1)
  let win = ''
  for (let k = 0; k < 5; k++) win += rect(x - s * 0.3 + k * s * 0.11, y - s * 0.3, s * 0.07, s * 0.07)
  const flag = `M${f(x - s * 0.06)} ${f(y - s * 0.44)} V${f(y - s * 0.62)}` + ` M${f(x - s * 0.06)} ${f(y - s * 0.62)} l${f(s * 0.12)} ${f(s * 0.04)} l${f(-s * 0.12)} ${f(s * 0.04)}`
  return { hull, cabin, win, flag }
}

/** Möwe im Flug */
export function gull(x: number, y: number, s: number): string {
  return `M${f(x - s)} ${f(y)} Q${f(x - s * 0.5)} ${f(y - s * 0.5)} ${f(x)} ${f(y)} Q${f(x + s * 0.5)} ${f(y - s * 0.5)} ${f(x + s)} ${f(y)}`
}

/** Sonnenschirm am Strand: Stange im Sand, Schirm in Bahnen abwechselnd rot und weiß */
export function beachUmbrella(x: number, y: number, h: number, tilt: number): { pole: string; red: string; white: string } {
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
export function coastRock(x: number, y: number, w: number, h: number): { rock: string; foam: string } {
  const rock = `M${f(x)} ${f(y)} L${f(x + w * 0.1)} ${f(y - h * 0.6)} L${f(x + w * 0.3)} ${f(y - h)} L${f(x + w * 0.55)} ${f(y - h * 0.8)} L${f(x + w * 0.7)} ${f(y - h * 0.9)} L${f(x + w)} ${f(y)} Z`
  const foam = `M${f(x + w * 0.9)} ${f(y - h * 0.15)} q${f(w * 0.1)} ${f(-h * 0.2)} ${f(w * 0.2)} ${f(-h * 0.05)} M${f(x + w)} ${f(y - h * 0.05)} q${f(w * 0.15)} ${f(-h * 0.1)} ${f(w * 0.3)} 0 M${f(x - w * 0.1)} ${f(y - h * 0.05)} q${f(w * 0.08)} ${f(-h * 0.15)} ${f(w * 0.16)} 0`
  return { rock, foam }
}

/**
 * Festsaal eines Hotels: zweistöckiger Bau mit hohen Fenstern, Gesims und Mittelteil; unter dem Gesims rote Stoffbögen,
 * je zwischen zwei Pfeilern befestigt, mit Schleife an jedem Pfeiler; Vordach über dem Eingang
 */
export function banquetHall(x: number, y: number, w: number, h: number): { body: string; win: string; cornice: string; swags: string; bows: string } {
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
export function redArch(cx: number, y: number, w: number, h: number): { red: string; gold: string; base: string } {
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
export function hangLantern(cx: number, y: number, s: number): { red: string; gold: string } {
  const top = y + s * 0.35
  const red = rect(cx - s * 0.02, y, s * 0.04, s * 0.35) + `M${f(cx - s * 0.4)} ${f(top + s * 0.38)} a${f(s * 0.4)} ${f(s * 0.36)} 0 1 0 ${f(s * 0.8)} 0 a${f(s * 0.4)} ${f(s * 0.36)} 0 1 0 ${f(-s * 0.8)} 0 Z`
  const gold = rect(cx - s * 0.2, top, s * 0.4, s * 0.06) + rect(cx - s * 0.2, top + s * 0.7, s * 0.4, s * 0.06) + rect(cx - s * 0.03, top + s * 0.76, s * 0.06, s * 0.3)
  return { red, gold }
}

/**
 * Kreppmyrte (紫薇, blüht im August): mehrere glatte Stämme wie eine Vase, Krone als Kuppel aus Laub, darauf und darüber
 * rundliche rosa Blütenrispen
 */
export function crapeMyrtle(x: number, y: number, h: number, r: () => number): { stems: string; leaves: string; panicles: string; perch: Pt } {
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
export function magpie(x: number, y: number, s: number, dir = 1): { body: string; belly: string } {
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
export function mandarinDuck(x: number, y: number, s: number, dir = 1): { body: string; color: string; gold: string } {
  const d = dir
  const body =
    `M${f(x - d * s * 0.5)} ${f(y - s * 0.12)} Q${f(x - d * s * 0.2)} ${f(y + s * 0.1)} ${f(x + d * s * 0.32)} ${f(y - s * 0.05)} Q${f(x + d * s * 0.4)} ${f(y - s * 0.3)} ${f(x + d * s * 0.32)} ${f(y - s * 0.48)}` +
    ` Q${f(x + d * s * 0.42)} ${f(y - s * 0.66)} ${f(x + d * s * 0.56)} ${f(y - s * 0.5)} L${f(x + d * s * 0.7)} ${f(y - s * 0.46)} L${f(x + d * s * 0.52)} ${f(y - s * 0.42)} Q${f(x + d * s * 0.3)} ${f(y - s * 0.25)} ${f(x - d * s * 0.2)} ${f(y - s * 0.22)} Z`
  const color = `M${f(x + d * s * 0.36)} ${f(y - s * 0.58)} Q${f(x + d * s * 0.2)} ${f(y - s * 0.62)} ${f(x + d * s * 0.12)} ${f(y - s * 0.48)} Q${f(x + d * s * 0.28)} ${f(y - s * 0.5)} ${f(x + d * s * 0.36)} ${f(y - s * 0.58)} Z`
  const gold = `M${f(x - d * s * 0.05)} ${f(y - s * 0.2)} Q${f(x)} ${f(y - s * 0.46)} ${f(x + d * s * 0.12)} ${f(y - s * 0.36)} Q${f(x + d * s * 0.08)} ${f(y - s * 0.22)} ${f(x - d * s * 0.05)} ${f(y - s * 0.2)} Z`
  return { body, color, gold }
}

/** Hochzeitsauto: Limousine mit Blumenherz auf der Haube und Bändern */
export function weddingCar(x: number, y: number, s: number): { body: string; win: string; wheels: string; flowers: string; ribbons: string } {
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
export function couple(c: Ctx, x: number, s: number) {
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
export function fullMoon(x: number, y: number, R: number): { disc: string; rabbit: string; glow: string } {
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
export function osmanthus(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; flowers: string } {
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
export function taihuRock(x: number, y: number, h: number, r: () => number): { rock: string; holes: string } {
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
export function moonTable(x: number, y: number, s: number): { table: string; pot: string; cakes: string } {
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
export function streetBuilding(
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
export function planeTree(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; spots: string } {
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
export function bankHall(cx: number, y: number, w: number, h: number): { body: string; cols: string; steps: string; sign: string; lions: string } {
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
export function jianbingCart(x: number, y: number, s: number): { cart: string; glass: string; wheels: string; ink: string; shade: string } {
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
export function signGantry(x: number, y: number, w: number, h: number): { posts: string; boards: string; arrows: string } {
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
export function youngTree(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string; stakes: string } {
  const trunk = `M${f(x)} ${f(y)} V${f(y - h * 0.62)}`
  let crown = ''
  for (let k = 0; k < 4; k++) crown += circle(x + (k - 1.5) * h * 0.1 + (r() - 0.5) * h * 0.04, y - h * (0.7 + (k % 2) * 0.12), h * (0.13 + r() * 0.04))
  const stakes = `M${f(x - h * 0.16)} ${f(y)} L${f(x)} ${f(y - h * 0.34)} L${f(x + h * 0.16)} ${f(y)} M${f(x - h * 0.05)} ${f(y)} L${f(x)} ${f(y - h * 0.34)}`
  return { trunk, crown, stakes }
}

/** Ampel am Mast mit Ausleger über die Fahrbahn; leuchtet rot oder grün */
export function trafficLight(x: number, y: number, h: number, dir: number, green: boolean): { pole: string; box: string; red: string; green: string } {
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
export function zebra(x: number, y: number, w: number, h: number): string {
  let d = ''
  for (let i = 0; i < 6; i++) d += `M${f(x + i * w / 6)} ${f(y)} l${f(w / 12)} 0 l${f(h * 0.5)} ${f(-h)} l${f(-w / 12)} 0 Z`
  return d
}

/** Radfahrerin: Fahrrad, Figur auf dem Sattel, Hände am Lenker, Füße auf den Pedalen */
export function cyclist(c: Ctx, x: number, s: number, dir: number, y = c.H * 0.975) {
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
export function cumulus(x: number, y: number, w: number, h: number, r: () => number): string {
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
export function parasolTree(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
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
export function summerWillow(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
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
export function columnCypress(x: number, y: number, h: number, r: () => number): string {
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
export function barePoplar(x: number, y: number, h: number, r: () => number): { wood: string; nest: Pt } {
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
export function marketHall(x: number, y: number, w: number, h: number): { body: string; roof: string; open: string; sign: string; crates: string; fruit: string } {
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
export function melonCart(c: Ctx, x: number, s: number) {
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
export function fan(hx: number, hy: number, s: number): string {
  return `M${f(hx)} ${f(hy)} l${f(s * 0.1)} ${f(-s * 0.2)} a${f(s * 0.16)} ${f(s * 0.16)} 0 1 1 ${f(s * 0.14)} ${f(s * 0.08)} Z`
}

/** Xiangqi unter dem Baum: Klapptisch, zwei Spieler auf Hockern, einer schaut mit Fächer zu */
export function chessGroup(c: Ctx, x: number, s: number) {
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
export function iceCart(x: number, y: number, s: number): { box: string; quilt: string; wheels: string; sign: string; pop: string } {
  const box = rect(x, y - s * 0.6, s * 0.9, s * 0.45)
  const quilt = `M${f(x - s * 0.04)} ${f(y - s * 0.6)} h${f(s * 0.98)} v${f(s * 0.14)} q${f(-s * 0.24)} ${f(s * 0.06)} ${f(-s * 0.49)} 0 t${f(-s * 0.49)} 0 Z`
  const wheels = circle(x + s * 0.15, y - s * 0.08, s * 0.08) + circle(x + s * 0.75, y - s * 0.08, s * 0.08)
  const sign = `M${f(x + s * 0.8)} ${f(y - s * 0.6)} V${f(y - s * 1.05)}` 
  const pop = `M${f(x + s * 0.72)} ${f(y - s * 1.05)} h${f(s * 0.16)} v${f(-s * 0.24)} a${f(s * 0.08)} ${f(s * 0.08)} 0 0 0 ${f(-s * 0.16)} 0 Z`
  return { box, quilt, wheels, sign, pop }
}

/** Wasserspiel auf dem Platz (旱喷泉): Fontänen aus dem Boden, Bögen und Tropfen */
export function fountainJets(x: number, y: number, w: number, h: number): { jets: string; drops: string } {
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
export function mainBuilding(cx: number, y: number, w: number, h: number, H: number): { body: string; win: string; caps: string; spire: string; star: string } {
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
export function cedar(x: number, y: number, h: number, r: () => number): { trunk: string; tiers: string } {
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
export function welcomeTent(x: number, y: number, w: number, h: number): { poles: string; canopy: string; valance: string; table: string; papers: string; banner: string } {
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
export function inscriptionStone(x: number, y: number, w: number, h: number, r: () => number): { rock: string; base: string; script: string } {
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
export function grandstand(x: number, y: number, w: number, h: number, r: () => number): { body: string; posts: string; roofD: string; crowd: [string, string, string] } {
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
export function floodlight(x: number, y: number, h: number): { pole: string; panel: string; lamps: string } {
  const pole = `M${f(x)} ${f(y)} V${f(y - h)}`
  const pw = h * 0.22
  const panel = rect(x - pw / 2, y - h - h * 0.12, pw, h * 0.12)
  let lamps = ''
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) lamps += circle(x - pw * 0.33 + i * pw * 0.33, y - h - h * 0.09 + k * h * 0.06, h * 0.018)
  return { pole, panel, lamps }
}

/** Fahnenmast mit Fahne, die Fahne hängt fest am Mast */
export function flagpole(x: number, y: number, h: number, dir = 1): { pole: string; flag: string } {
  const top = y - h
  const fw = h * 0.3
  return {
    pole: `M${f(x)} ${f(y)} V${f(top - h * 0.02)}`,
    flag: `M${f(x)} ${f(top)} q${f(dir * fw * 0.5)} ${f(-h * 0.04)} ${f(dir * fw)} 0 v${f(h * 0.18)} q${f(-dir * fw * 0.5)} ${f(-h * 0.04)} ${f(-dir * fw)} 0 Z`,
  }
}

/** Wimpelkette zwischen zwei Masten */
export function pennants(x0: number, y0: number, x1: number, y1: number, n: number): { line: string; flags: [string, string] } {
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
export function sportsHall(cx: number, y: number, w: number, h: number): { body: string; roofD: string; glass: string } {
  const x = cx - w / 2
  const body = rect(x, y - h * 0.6, w, h * 0.6)
  const roofD = `M${f(x - w * 0.03)} ${f(y - h * 0.6)} Q${f(cx)} ${f(y - h * 1.35)} ${f(x + w * 1.03)} ${f(y - h * 0.6)} Z`
  let glass = ''
  for (let i = 0; i < 8; i++) glass += rect(x + w * (0.06 + i * 0.115), y - h * 0.5, w * 0.08, h * 0.22)
  return { body, roofD, glass }
}

/** Siegertreppchen mit drei Stufen */
export function podium(x: number, y: number, s: number): { steps: string; tops: [number, number, number][] } {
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
export function badmintonNet(x: number, y: number, w: number, h: number): { posts: string; net: string } {
  const posts = `M${f(x)} ${f(y)} V${f(y - h)} M${f(x + w)} ${f(y)} V${f(y - h)}`
  let net = rect(x, y - h, w, h * 0.3)
  for (let i = 1; i < 6; i++) net += `M${f(x + (i * w) / 6)} ${f(y - h)} v${f(h * 0.3)}`
  return { posts, net }
}

/** Ginkgo im Herbst: aufrechte, eiförmige Krone aus vielen kleinen goldenen Blattfächern */
export function ginkgo(x: number, y: number, h: number, r: () => number): { trunk: string; crown: string } {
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
export function farmyard(x: number, y: number, w: number, h: number): { wall: string; tiles: string; door: string; corn: string; chili: string } {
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
export function persimmonTree(x: number, y: number, h: number, r: () => number): { wood: string; fruit: string } {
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
export function donkeyCart(x: number, y: number, s: number, dir = 1): { body: string; ink: string; load: string } {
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
export function shoulderPole(c: Ctx, x: number, s: number, dir: number) {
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
export function slabBridge(x: number, y: number, w: number, h: number): { deck: string; piers: string } {
  const deck = rect(x, y - h, w, h * 0.25)
  let piers = ''
  const n = Math.max(3, Math.round(w / (h * 2.2)))
  for (let i = 0; i <= n; i++) piers += rect(x + (i * (w - h * 0.3)) / n, y - h * 0.75, h * 0.3, h * 0.75)
  return { deck, piers }
}

/** Wanderer mit Stock und Rucksack */
export function hiker(c: Ctx, x: number, s: number, dir: number, y = c.H * 0.975) {
  const hand = person(c, x, s, dir, 'geh', y)
  add(c.out, 'ink', `M${f(hand.x)} ${f(hand.y - s * 0.05)} L${f(hand.x + dir * s * 0.12)} ${f(y)}`)
  add(c.out, 'roof', rect(x - dir * s * 0.16 - s * 0.06, y - s * 0.86, s * 0.14, s * 0.22))
}

/** Aula mit großer Glasfront: man sieht die Bühne mit Vorhang, Scheinwerferkegeln und der Sängerin; Band über dem Eingang */
export function auditorium(cx: number, y: number, w: number, h: number): {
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
export function nest(x: number, y: number, s: number): { ball: string; twigs: string } {
  const ball = `M${f(x - s)} ${f(y)} Q${f(x - s)} ${f(y - s * 1.2)} ${f(x)} ${f(y - s * 1.1)} Q${f(x + s)} ${f(y - s * 1.2)} ${f(x + s)} ${f(y)} Q${f(x)} ${f(y + s * 0.5)} ${f(x - s)} ${f(y)} Z`
  const twigs = `M${f(x - s * 1.3)} ${f(y - s * 0.3)} l${f(s * 0.6)} ${f(s * 0.1)} M${f(x + s * 1.2)} ${f(y - s * 0.8)} l${f(-s * 0.5)} ${f(s * 0.2)} M${f(x - s * 0.4)} ${f(y - s * 1.3)} l${f(s * 0.2)} ${f(s * 0.4)}`
  return { ball, twigs }
}

/** Ofen für geröstete Süßkartoffeln (烤红薯): Fass auf einem Dreirad, Rohr mit Rauch, Kartoffeln auf dem Rost */
export function potatoStove(x: number, y: number, s: number): { drum: string; frame: string; pipe: string; smoke: string; potatoes: string } {
  const drum = rect(x, y - s * 0.78, s * 0.5, s * 0.55)
  const frame = `M${f(x - s * 0.1)} ${f(y - s * 0.23)} H${f(x + s * 0.8)} M${f(x + s * 0.8)} ${f(y - s * 0.23)} L${f(x + s * 0.95)} ${f(y - s * 0.6)} h${f(s * 0.12)} M${f(x)} ${f(y - s * 0.12)} m${f(-s * 0.1)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(s * 0.2)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(-s * 0.2)} 0 M${f(x + s * 0.7)} ${f(y - s * 0.12)} m${f(-s * 0.1)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(s * 0.2)} 0 a${f(s * 0.1)} ${f(s * 0.1)} 0 1 0 ${f(-s * 0.2)} 0`
  const pipe = `M${f(x + s * 0.4)} ${f(y - s * 0.78)} V${f(y - s * 1.05)}`
  const smoke = steam(x + s * 0.4, y - s * 1.08, s * 0.5)
  let potatoes = ''
  for (let i = 0; i < 4; i++) potatoes += `M${f(x + s * (0.05 + i * 0.11))} ${f(y - s * 0.82)} a${f(s * 0.06)} ${f(s * 0.035)} 0 1 0 ${f(s * 0.1)} 0 a${f(s * 0.06)} ${f(s * 0.035)} 0 1 0 ${f(-s * 0.1)} 0 Z`
  return { drum, frame, pipe, smoke, potatoes }
}

/** Händler mit kandierten Früchten (糖葫芦): ein Strohbündel auf der Stange, darin rote Spieße */
export function tanghulu(c: Ctx, x: number, s: number) {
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
export function coatPerson(c: Ctx, x: number, s: number, dir: number, pose: Pose = 'geh', y = c.H * 0.975) {
  const hand = person(c, x, s, dir, pose, y)
  const hipY = y - s * 0.5
  add(c.out, 'arch', `M${f(x + dir * s * 0.03 - s * 0.08)} ${f(hipY - s * 0.38)} H${f(x + dir * s * 0.03 + s * 0.08)} L${f(x + s * 0.14)} ${f(y - s * 0.16)} H${f(x - s * 0.14)} Z`)
  return hand
}

/* ---------------------------------------------------------------- Rollen ---------------------------------------------------------------- */

export interface Ctx {
  W: number
  H: number
  r: () => number
  pts: Pt[]
  seal: Pt
  out: InkShape[]
}

export const add = (o: InkShape[], c: InkClass, d: string) => {
  if (d) o.push({ c, d })
}

/**
 * Stelle in der Nähe von `x`, die genau zwischen zwei Stationen liegt (dort ist am meisten Luft). Mit `low` für Dinge
 * im unteren Streifen: unter den Lücken in der Nähe die, deren Nachbarn am höchsten liegen, damit die Beschriftungen
 * darüber bleiben
 */
export function between(c: Ctx, x: number, low = false): number {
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
export function free(c: Ctx, x: number, m: number): boolean {
  return !c.pts.some((p) => Math.abs(p.x - x) < m) && Math.abs(c.seal.x - x) > m + 10
}

/** Sonne als rotes Siegel am Himmel und ein paar Wolkenstriche */
export function sky(c: Ctx, sunX: number | null, cloudY = 0.1) {
  const { W, H, r, out } = c
  if (sunX !== null) add(out, 'sun', circle(sunX, H * 0.13, Math.max(13, H * 0.045)))
  for (let x = 240 + r() * 200; x < W - 120; x += 420 + r() * 300)
    add(out, 'cloud', cloudStroke(x, H * (cloudY + r() * 0.08), 50 + r() * 50))
}

export function mist(c: Ctx, y: number, h: number) {
  add(c.out, 'mist', `M-20 ${f(c.H * y)} H${f(c.W + 20)} v${f(c.H * h)} H-20 Z`)
}

/** eine Bergkette als Ebene; gibt die Gipfel zurück (für Dinge auf dem Kamm) */
export function mountains(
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
  if (layer === 'far') {
    const t = cunMarks(m.peaks, m.main, H * o.base, H, style)
    add(out, 'farline', t.cun)
    add(out, 'twig', t.moss)
  }
  return m.peaks
}

export function waterBand(c: Ctx, y: number) {
  const wt = water(c.r, c.W, c.H * y, c.H)
  add(c.out, 'water', wt.area)
  add(c.out, 'ripple', wt.ripples)
}

export function tree(c: Ctx, kind: 'kiefer' | 'weide' | 'bambus', x: number, y: number, h: number, lean = 1, far = false) {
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

export function boats(c: Ctx, at: number[], y: number) {
  at.forEach((fx, i) => {
    const b = boat(between(c, c.W * fx, true), c.H * y, c.H * 0.2, i % 2 ? -1 : 1)
    add(c.out, 'inkfill', b.hull)
    add(c.out, 'ink', b.man)
  })
}

/** Dinge im unteren Streifen: Stellen zwischen den Stationen, je etwa alle `every` px eine */
export function lowSpots(c: Ctx, from: number, every: number, margin = 40): number[] {
  const out: number[] = []
  for (let x = from; x < c.W - 60; x += every) {
    const bx = between(c, x, true)
    if (free(c, bx, margin) && !out.some((o) => Math.abs(o - bx) < every * 0.6)) out.push(bx)
  }
  return out
}

/** Reihenfolge der Dinge im unteren Streifen: erst jedes einmal, danach nur noch die, die sich wiederholen dürfen */
export function lowOrder<T>(i: number, once: T[], again: T[]): T {
  return i < once.length ? once[i] : again[(i - once.length) % again.length]
}

export type Q = [number, number, number?]

/** Glatter Umriss durch Bildpunkte (Catmull-Rom); ein Punkt mit drittem Wert 1 bleibt eine Ecke */
export function smooth(ps: Q[], closed = true): string {
  const n = ps.length
  const at = (i: number) => ps[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
  let d = `M${f(ps[0][0])} ${f(ps[0][1])}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const k1 = p1[2] ? 0 : 1 / 6
    const k2 = p2[2] ? 0 : 1 / 6
    d += ` C${f(p1[0] + (p2[0] - p0[0]) * k1)} ${f(p1[1] + (p2[1] - p0[1]) * k1)} ${f(p2[0] - (p3[0] - p1[0]) * k2)} ${f(p2[1] - (p3[1] - p1[1]) * k2)} ${f(p2[0])} ${f(p2[1])}`
  }
  return closed ? d + ' Z' : d
}

/** Art des Vordergrunds unter den Stationen */
export type ForeKind = 'wiese' | 'ufer' | 'feld' | 'hang' | 'sand' | 'schnee'

/**
 * Vordergrund unten statt eines flachen Bandes mit gerader Kante: eine hintere Ebene mit unruhigem Rand in langen,
 * ungleichen Wellen und eine flachere vordere, auf der die Leute bei 0,975 H stehen. Je nach Art eine Wiese mit
 * Gras, Büschen und Steinen, ein Ufer mit Sandbänken, Schilf und Wellen, Felder mit Furchen, ein Hang mit Felsen
 * Dünen mit Licht- und Schattenseite oder eine verschneite Wiese. Oben bleibt Platz für die Beschriftungen der Stationen (ab etwa 0,77 H)
 */
export function foreBank(c: Ctx, kind: ForeKind) {
  const { W, H, r, out } = c
  const wave = (lo: number, hi: number, dip: number, step = [0.22, 0.5]) => {
    const ps: Q[] = []
    for (let x = -40; x < W + 40; x += H * (step[0] + r() * step[1])) ps.push([x, H * (lo + r() * (hi - lo) + (r() < 0.22 ? dip : 0))])
    ps.push([W + 40, H * (lo + r() * (hi - lo))])
    return ps
  }
  const fill = (ps: Q[]) => `${smooth(ps, false)} L${f(ps[ps.length - 1][0])} ${f(H + 2)} L${f(ps[0][0])} ${f(H + 2)} Z`
  const yAt = (ps: Q[], x: number) => {
    for (let i = 1; i < ps.length; i++) {
      if (x <= ps[i][0]) {
        const t = (x - ps[i - 1][0]) / (ps[i][0] - ps[i - 1][0])
        return ps[i - 1][1] + (ps[i][1] - ps[i - 1][1]) * (0.5 - Math.cos(t * Math.PI) / 2)
      }
    }
    return ps[ps.length - 1][1]
  }
  const tuft = (x: number, y: number, s: number, blades = 4) => {
    let d = ''
    for (let k = 0; k < blades + Math.floor(r() * 3); k++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 1.3
      const l = s * (0.6 + r() * 0.6)
      d += `M${f(x + (r() - 0.5) * s * 0.6)} ${f(y)} q${f(Math.cos(a) * l * 0.3)} ${f(Math.sin(a) * l * 0.6)} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}`
    }
    return d
  }
  const stone = (x: number, y: number, w: number) => {
    const h = w * (0.4 + r() * 0.25)
    return smooth([[x - w / 2, y, 1], [x - w * 0.42, y - h * 0.6], [x - w * 0.1, y - h], [x + w * 0.3, y - h * 0.85], [x + w / 2, y, 1]])
  }
  const reeds = (x: number, y: number, s: number) => {
    let d = ''
    for (let k = 0; k < 5 + Math.floor(r() * 4); k++) {
      const bx = x + (r() - 0.5) * s * 0.8
      const l = s * (0.7 + r() * 0.6)
      const lean = (r() - 0.4) * s * 0.25
      d += `M${f(bx)} ${f(y)} q${f(lean * 0.3)} ${f(-l * 0.5)} ${f(lean)} ${f(-l)}`
    }
    return d
  }
  // Pinselstriche am Hang, schräg der Böschung nach
  const cun = (ps: Q[], every: number, depth: number) => {
    let d = ''
    for (let x = r() * every; x < W; x += every * (0.5 + r())) {
      const y = yAt(ps, x) + H * (0.012 + r() * depth)
      const l = H * (0.025 + r() * 0.035)
      d += `M${f(x)} ${f(y)} q${f(l * 0.4)} ${f(l * 0.12)} ${f(l)} ${f(l * 0.3)}`
    }
    return d
  }
  let grass = ''
  let stones = ''
  if (kind === 'ufer') {
    // Wasser über die ganze Breite, hinten ein fernes Ufer mit Lücken, davor Sandbänke mit Schilf
    add(out, 'water', `M-40 ${f(H * 0.795)} H${f(W + 40)} V${f(H + 2)} H-40 Z`)
    let far = ''
    let banks = ''
    let mirror = ''
    // fernes Ufer mit kleinen Bäumen, darunter ihr Spiegelbild als waagrechte Striche
    let farTrees = ''
    for (let x = -40 + r() * 60; x < W + 40; ) {
      const w = H * (0.8 + r() * 1.6)
      const y = H * (0.805 + r() * 0.01)
      far += smooth([[x, y + H * 0.01, 1], [x + w * 0.12, y - H * 0.002], [x + w * 0.55, y - H * (0.008 + r() * 0.01)], [x + w * 0.9, y], [x + w, y + H * 0.01, 1]])
      for (let tx = x + w * 0.15; tx < x + w * 0.85; tx += H * (0.05 + r() * 0.12)) {
        const s = H * (0.008 + r() * 0.008)
        farTrees += circle(tx, y - s * 0.6, s) + circle(tx + s * 0.8, y - s * 0.3, s * 0.7)
        mirror += `M${f(tx - s)} ${f(y + H * 0.018)} h${f(s * 2.4)}`
      }
      mirror += `M${f(x + w * 0.1)} ${f(y + H * 0.016)} h${f(w * 0.8)} M${f(x + w * 0.25)} ${f(y + H * 0.024)} h${f(w * 0.45)}`
      x += w + H * (0.15 + r() * 0.5)
    }
    add(out, 'inkfill', farTrees)
    for (let x = r() * H * 0.8; x < W + 40; ) {
      const w = H * (0.35 + r() * 0.8)
      const y = H * (0.85 + r() * 0.03)
      const top = H * (0.012 + r() * 0.012)
      banks += smooth([[x, y, 1], [x + w * 0.2, y - top * 0.7], [x + w * 0.55, y - top], [x + w * 0.85, y - top * 0.5], [x + w, y, 1]])
      mirror += `M${f(x + w * 0.15)} ${f(y + H * 0.008)} h${f(w * 0.6)} M${f(x + w * 0.3)} ${f(y + H * 0.016)} h${f(w * 0.35)}`
      if (r() < 0.75) grass += reeds(x + w * (r() < 0.5 ? 0.1 : 0.85), y - top * 0.3, H * (0.04 + r() * 0.03))
      x += w + H * (0.4 + r() * 1.1)
    }
    add(out, 'far', far)
    add(out, 'mid', banks)
    add(out, 'farline', banks + mirror)
    let rip = ''
    let swell = ''
    for (let x = r() * 30; x < W; x += 22 + r() * 46) rip += `M${f(x)} ${f(H * (0.81 + r() * 0.1))} h${f(H * (0.02 + r() * 0.05))}`
    for (let x = r() * 80; x < W; x += 70 + r() * 120) {
      const y = H * (0.83 + r() * 0.08)
      const l = H * (0.08 + r() * 0.12)
      swell += `M${f(x)} ${f(y)} q${f(l * 0.25)} ${f(-H * 0.004)} ${f(l * 0.5)} 0 t${f(l * 0.5)} 0`
    }
    add(out, 'ripple', rip)
    add(out, 'farline', swell)
    const front = wave(0.915, 0.94, 0)
    add(out, 'ground', fill(front))
    add(out, 'farline', smooth(front, false))
    for (let x = r() * 80; x < W; x += 110 + r() * 200) grass += reeds(x, yAt(front, x) + 1, H * (0.035 + r() * 0.025))
    for (let k = 0; k < W / 400; k++) {
      const x = r() * W
      stones += stone(x, yAt(front, x) + H * 0.01, H * (0.025 + r() * 0.03))
    }
  } else if (kind === 'sand') {
    // Dünen: flache Luvseite, scharfer Kamm, steile Leeseite im Schatten; Rippeln auf der Lichtseite
    for (const [yb, hMin, hVar, cls] of [[0.83, 0.035, 0.035, 'mid'], [0.925, 0.025, 0.025, 'ground']] as const) {
      const ps: Q[] = [[-40, H * yb + 2]]
      let shade = ''
      let ripples = ''
      for (let x = -40 + r() * H * 0.2; x < W + 40; ) {
        const w = H * (0.35 + r() * 0.45)
        const hg = H * (hMin + r() * hVar)
        const y0 = H * yb
        const cx = x + w * (0.6 + r() * 0.12)
        const cy = y0 - hg
        const lee: Q = [cx + w * 0.12, y0 - hg * 0.45]
        ps.push([x + w * 0.3, y0 - hg * 0.4], [cx - w * 0.06, cy + hg * 0.06], [cx, cy, 1], lee, [x + w, y0 + 1])
        shade += smooth([[cx, cy, 1], lee, [x + w, y0 + 1, 1], [x + w * 0.88, y0 + hg * 0.15], [cx + w * 0.03, cy + hg * 0.55]])
        for (let k = 1; k <= 3; k++) {
          const t = k / 4
          const rx = cx - (cx - x) * t
          const ry = cy + hg * t * 0.8 + H * 0.006
          ripples += `M${f(rx - w * 0.08)} ${f(ry + H * 0.004)} q${f(w * 0.06)} ${f(-H * 0.006)} ${f(w * 0.14)} ${f(-H * 0.003)}`
        }
        x += w * (0.85 + r() * 0.3)
      }
      ps.push([W + 40, H * yb + 2])
      add(out, cls, fill(ps))
      add(out, 'inkfill', shade)
      add(out, 'farline', ripples)
    }
  } else {
    // Wiese, Feld oder Hang: hintere Böschung mit Senken
    const back = kind === 'hang' ? wave(0.78, 0.84, 0.02, [0.3, 0.6]) : wave(0.775, 0.83, kind === 'feld' ? 0.02 : 0.05)
    add(out, 'mid', fill(back))
    add(out, 'farline', smooth(back, false))
    // Schnee: ein heller Saum auf der hinteren Kante, die vordere Ebene ganz weiß
    const band = (ps: Q[], depth: number) => {
      const lo = ps.map(([x, y], i) => [x, y + H * depth * (0.6 + ((i * 7) % 5) * 0.12)] as Q).reverse()
      return `${smooth(ps, false)} L${f(lo[0][0])} ${f(lo[0][1])}${smooth(lo, false).replace(/^M[^C]*/, ' ')} Z`
    }
    if (kind === 'schnee') add(out, 'snow', band(back, 0.02))
    if (kind === 'feld') {
      // Felder nebeneinander, Grenzen schräg in die Tiefe, in jedem Furchen oder Reihen junger Pflanzen
      let furrows = ''
      let bounds = ''
      let crops = ''
      for (let x = -20 + r() * 40, k = 0; x < W + 20; k++) {
        const w = H * (0.5 + r() * 0.9)
        const lean = (r() - 0.5) * H * 0.2
        bounds += `M${f(x)} ${f(yAt(back, x) + 2)} Q${f(x + lean * 0.4)} ${f(H * 0.88)} ${f(x + lean)} ${f(H * 0.93)}`
        for (let y = 0.014; y < 0.15; y += 0.014) {
          const x0 = x + lean * (y / 0.15) + H * 0.01
          const x1 = x + w + lean * (y / 0.15) - H * 0.01
          const yy0 = yAt(back, x0) + H * y
          const yy1 = yAt(back, x1) + H * y
          if (Math.max(yy0, yy1) > H * 0.925) break
          if (k % 3 === 1) {
            for (let px = x0; px < x1; px += H * 0.03) crops += `M${f(px)} ${f(yy0 + (yy1 - yy0) * ((px - x0) / (x1 - x0)))} v${f(-H * 0.008)}`
          } else furrows += `M${f(x0)} ${f(yy0)} L${f(x1)} ${f(yy1)}`
        }
        x += w
      }
      add(out, 'farline', furrows + bounds)
      add(out, 'twig', crops)
    } else {
      add(out, 'farline', cun(back, kind === 'hang' ? 70 : 90, 0.02))
      // Büsche auf der Wiese, Felsbrocken am Hang
      let bush = ''
      let rock = ''
      let top = ''
      let dark = ''
      let rockCun = ''
      let caps = ''
      for (let x = r() * 200; x < W; x += (kind === 'hang' ? 160 : 260) + r() * 260) {
        const y = yAt(back, x) + H * 0.01
        if (kind === 'hang') {
          // kantiger Felsblock: Körper, helle Deckfläche, Schattenseite rechts, ein paar Risse
          const w = H * (0.14 + r() * 0.16)
          const h = H * (0.045 + r() * 0.035)
          const b = y + H * 0.012
          const p1: Q = [x - w * 0.5, b, 1]
          const p2: Q = [x - w * 0.42, b - h * 0.55, 1]
          const p3: Q = [x - w * 0.18, b - h, 1]
          const p4: Q = [x + w * 0.16, b - h * 0.92, 1]
          const p5: Q = [x + w * 0.36, b - h * 0.6, 1]
          const p6: Q = [x + w * 0.5, b, 1]
          rock += smooth([p1, p2, p3, p4, p5, p6])
          top += smooth([p2, p3, p4, [x + w * 0.1, b - h * 0.7, 1], [x - w * 0.3, b - h * 0.5, 1]])
          dark += smooth([p4, p5, p6, [x + w * 0.12, b, 1], [x + w * 0.08, b - h * 0.55, 1]])
          rockCun += `M${f(x - w * 0.22)} ${f(b - h * 0.45)} l${f(w * 0.05)} ${f(h * 0.4)} M${f(x - w * 0.02)} ${f(b - h * 0.62)} l${f(w * 0.03)} ${f(h * 0.3)} l${f(-w * 0.02)} ${f(h * 0.25)}`
          if (r() < 0.6) grass += tuft(x + w * (r() < 0.5 ? -0.48 : 0.48), b, H * 0.03)
        } else {
          const s = H * (0.025 + r() * 0.02)
          bush += circle(x, y - s * 0.5, s) + circle(x + s * 0.9, y - s * 0.3, s * 0.75) + circle(x - s * 0.8, y - s * 0.25, s * 0.65)
          if (kind === 'schnee') caps += `M${f(x - s * 1.4)} ${f(y - s * 0.45)} Q${f(x - s * 0.6)} ${f(y - s * 1.75)} ${f(x + s * 0.2)} ${f(y - s * 1.45)} Q${f(x + s * 1.2)} ${f(y - s * 1.3)} ${f(x + s * 1.6)} ${f(y - s * 0.55)} Q${f(x)} ${f(y - s * 0.9)} ${f(x - s * 1.4)} ${f(y - s * 0.45)} Z`
        }
      }
      add(out, 'arch', rock)
      add(out, 'ground', top)
      add(out, 'inkfill', dark)
      add(out, 'farline', rock + rockCun)
      add(out, 'inkfill', bush)
      add(out, 'snow', caps)
    }
    for (let x = r() * 50; x < W; x += (kind === 'feld' ? 160 : 60) + r() * 110) grass += tuft(x, yAt(back, x) + 1, H * (0.022 + r() * 0.02))
    const front = wave(0.9, 0.935, 0.015)
    add(out, 'ground', fill(front))
    if (kind === 'schnee') {
      add(out, 'snow', fill(front))
      // Schneewehen: lange flache Schattenbögen
      let drift = ''
      for (let x = r() * 120; x < W; x += 120 + r() * 220) {
        const y = yAt(front, x) + H * (0.02 + r() * 0.04)
        const l = H * (0.1 + r() * 0.15)
        drift += `M${f(x)} ${f(y)} q${f(l * 0.5)} ${f(-H * 0.008)} ${f(l)} ${f(H * 0.002)}`
      }
      add(out, 'farline', drift)
    }
    add(out, 'farline', smooth(front, false))
    for (let x = r() * 80; x < W; x += 90 + r() * 160) grass += tuft(x, yAt(front, x) + 1, H * (0.028 + r() * 0.02))
    const nStones = kind === 'hang' ? W / 160 : W / 360
    for (let k = 0; k < nStones; k++) {
      const x = r() * W
      const ps = r() < 0.5 ? back : front
      stones += stone(x, yAt(ps, x) + H * 0.012, H * (0.03 + r() * 0.05))
    }
  }
  add(out, 'arch', stones)
  add(out, 'twig', grass)
}

/**
 * Stellen für eine Reihe kleiner Dinge (Dächer, Häuser) in Gruppen statt im gleichen Takt: je Gruppe `n` Stück mit
 * Abstand `step`, zwischen den Gruppen eine Lücke `gap`; dazu je Stelle eine kleine Höhenstufe `dy` (Anteil von 1), damit
 * die Reihe nicht auf einer Linie steht. Wie ein Maler Dörfer setzt: verdichtet, dann Leere
 */
export function clusterSpots(
  r: () => number,
  from: number,
  to: number,
  step: [number, number],
  n: [number, number],
  gap: [number, number],
): { x: number; dy: number; first: boolean }[] {
  const out: { x: number; dy: number; first: boolean }[] = []
  let x = from
  while (x < to) {
    const k = Math.round(n[0] + r() * (n[1] - n[0]))
    const lift = r() * 2 - 1
    for (let i = 0; i < k && x < to; i++) {
      out.push({ x, dy: lift * 0.6 + (r() * 2 - 1) * 0.4, first: i === 0 })
      x += step[0] + r() * (step[1] - step[0])
    }
    x += gap[0] + r() * (gap[1] - gap[0])
  }
  return out
}
