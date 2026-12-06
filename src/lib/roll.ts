// Lernpfad als Handrolle (views/Path.svelte): Jede Einheit ist eine quer liegende Rolle mit einer Tuschlandschaft. Man
// sieht immer nur eine Rolle und wischt sie zur Seite; die Stationen (Lektionen und Knoten) liegen auf einem Weg, der
// sanft auf und ab läuft, am Ende der Rolle wartet das Siegel der Einheit. Geschafft wird sie eingerollt und die
// nächste aufgerollt. Hier steht die reine Rechenlogik dazu: Lage der Stationen, Landschaft (fest je Einheit, gleicher
// Startwert ergibt dieselbe Rolle), Weg als weiche Kurve, Bewegung beim Auf- und Einrollen und der Anteil, den eine
// Rolle in der Übersicht „Alle Rollen“ offen liegt. Ohne Svelte-Zustand, damit sie sich testen lässt.

export interface Pt {
  x: number
  y: number
}

/** Abstand zweier Stationen auf der Rolle (px) */
export const ROLL_GAP = 124
/** erste Station: so weit vom linken Rand */
export const ROLL_START = 104
/** Siegel: so weit hinter der letzten Station; dahinter noch so viel Papier bis zum Ende */
export const SEAL_AFTER = 124
export const ROLL_TAIL = 112
/** Platz über einer Station (Momo sitzt darauf) und darunter (zweizeilige Beschriftung) */
export const ROOM_ABOVE = 64
export const ROOM_BELOW = 62

export interface RollLayout {
  /** Mitte jeder Station */
  pts: Pt[]
  /** Mitte des Siegelfelds am Ende */
  seal: Pt
  /** Breite des Papiers */
  width: number
  /** Höhe des Papiers */
  height: number
}

/**
 * Lage der Stationen einer Rolle mit `count` Stationen auf Papier der Höhe `height`: in gleichem Abstand nach rechts,
 * dabei sanft auf und ab (je Einheit etwas anders), immer mit Platz für Momo darüber und die Beschriftung darunter
 */
export function rollLayout(count: number, height: number, unit: number): RollLayout {
  const lo = Math.min(ROOM_ABOVE, height / 2)
  const hi = Math.max(lo, height - ROOM_BELOW)
  const clamp = (y: number) => Math.round(Math.min(hi, Math.max(lo, y)))
  const pts = Array.from({ length: count }, (_, i) => ({
    x: ROLL_START + i * ROLL_GAP,
    y: clamp(height * (0.55 + 0.1 * Math.sin(i * 1.3 + unit * 0.9))),
  }))
  const lastX = count ? pts[count - 1].x : ROLL_START - SEAL_AFTER
  const seal = { x: lastX + SEAL_AFTER, y: clamp(height * 0.47) }
  return { pts, seal, width: seal.x + ROLL_TAIL, height }
}

/** Punkte des Wegs: vom linken Rand durch alle Stationen bis kurz vor das Siegel */
export function wayPoints(l: RollLayout): Pt[] {
  if (!l.pts.length) return []
  return [{ x: 22, y: l.pts[0].y + 26 }, ...l.pts, { x: l.seal.x - 36, y: l.seal.y + 38 }]
}

/** weiche Kurve durch alle Punkte (Catmull-Rom als kubische Bézier-Stücke), als SVG-Pfad */
export function inkPath(q: readonly Pt[]): string {
  if (!q.length) return ''
  const f = (n: number) => String(Math.round(n * 10) / 10)
  let d = `M${f(q[0].x)} ${f(q[0].y)}`
  for (let i = 0; i < q.length - 1; i++) {
    const p0 = q[i - 1] ?? q[i]
    const p1 = q[i]
    const p2 = q[i + 1]
    const p3 = q[i + 2] ?? p2
    d += ` C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`
  }
  return d
}

/** Zufall mit Startwert (Park-Miller), damit jede Einheit immer dieselbe Landschaft hat */
export function rollRng(seed: number): () => number {
  let s = Math.abs(Math.round(seed)) % 2147483647
  if (s === 0) s = 2147483646
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

/** Hügelkette als geschlossene Fläche bis zum unteren Rand: Höhe `base` ± `amp`, ein Hügel etwa alle `step` px */
export function ridge(r: () => number, width: number, base: number, amp: number, step: number, height: number): string {
  const p: [number, number][] = []
  for (let x = -step; x <= width + step * 2; x += step) p.push([x, base + (r() - 0.5) * 2 * amp])
  const n = (v: number) => String(Math.round(v))
  let d = `M${n(p[0][0])} ${n(height)} L${n(p[0][0])} ${n(p[0][1])}`
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1]
    const [x1, y1] = p[i]
    d += ` Q${n(x0)} ${n(y0)} ${n((x0 + x1) / 2)} ${n((y0 + y1) / 2)}`
  }
  return `${d} L${n(p[p.length - 1][0])} ${n(height)} Z`
}

/** kleines Bild im Hintergrund, je nach Einheit: Häuser, Pagode oder Brücke (die erste Einheit hat keins) */
export type RollMotif = 'haeuser' | 'pagode' | 'bruecke'

export interface RollScenery {
  sun: Pt & { r: number }
  clouds: string[]
  birds: string[]
  /** ferne Berge, Nebel (Höhe von oben und Stärke), nahe Hügel, Boden */
  far: string
  mist: { y: number; h: number }
  mid: string
  ground: string
  trees: string[]
  motif: { kind: RollMotif; x: number; y: number } | null
}

/**
 * Tuschlandschaft einer Rolle: Sonne, ein paar Wolkenstriche und Vögel, ferne Berge im Nebel, nahe Hügel, Boden mit
 * kleinen Kiefern. Bäume stehen nie direkt unter einer Station oder dem Siegel, damit die Beschriftung lesbar bleibt.
 */
export function rollScenery(unit: number, l: RollLayout): RollScenery {
  const { width: W, height: H, pts, seal } = l
  const r = rollRng(unit * 7919 + 17)
  const n = (v: number) => Math.round(v)
  const sun = { x: n(70 + r() * 200), y: n(H * 0.14), r: 15 }
  const clouds: string[] = []
  for (let x = 260 + r() * 200; x < W - 120; x += 380 + r() * 260) {
    const y = H * (0.1 + r() * 0.12)
    const w = 50 + r() * 50
    clouds.push(`M${n(x)} ${n(y)} q${n(w / 2)} -9 ${n(w)} 0 q${n(w * 0.3)} -6 ${n(w * 0.6)} 0`)
  }
  const birds: string[] = []
  for (let k = 0, x = 380 + r() * 300; k < 2 && x < W - 80; k++, x += 520 + r() * 300) {
    const y = H * (0.12 + r() * 0.1)
    birds.push(`M${n(x)} ${n(y)} q5 -5 9 0 q4 -5 9 0 M${n(x + 18)} ${n(y + 10)} q4 -4 7 0 q3 -4 7 0`)
  }
  const far = ridge(r, W, H * 0.34, H * 0.12, 100, H)
  const mid = ridge(r, W, H * 0.66, H * 0.07, 140, H)
  const ground = ridge(r, W, H * 0.9, H * 0.025, 180, H)
  const trees: string[] = []
  for (let x = 60 + r() * 60; x < W - 40; x += 110 + r() * 150) {
    const y = H * 0.9 + r() * 6
    const h = 10 + r() * 8
    if (pts.some((p) => Math.abs(p.x - x) < 58) || Math.abs(seal.x - x) < 70) continue
    trees.push(`M${n(x)} ${n(y)} v${n(-h)} M${n(x - 6)} ${n(y - h + 5)} l6 -4 6 4 M${n(x - 8)} ${n(y - h + 11)} l8 -5 8 5`)
  }
  const kinds: (RollMotif | null)[] = [null, 'haeuser', 'pagode', 'bruecke']
  const kind = kinds[unit % 4] ?? null
  const k = 2 + (unit % 3)
  const a = pts[Math.min(k, pts.length - 1)]
  const b = pts[Math.min(k + 1, pts.length - 1)]
  const motif = kind && a && b ? { kind, x: n((a.x + b.x) / 2), y: n(H * 0.36) } : null
  return { sun, clouds, birds, far, mist: { y: n(H * 0.36), h: n(H * 0.2) }, mid, ground, trees, motif }
}

/** zwei kleine Hügelketten für eine Zeile in „Alle Rollen“ (Breite `width`, Höhe `height`) */
export function miniScenery(unit: number, width: number, height: number): { far: string; near: string } {
  return {
    far: ridge(rollRng(unit * 31 + 7), width, height * 0.52, height * 0.18, 60, height),
    near: ridge(rollRng(unit * 31 + 12), width, height * 0.8, height * 0.08, 90, height),
  }
}

/** Anteil einer Rolle, der in „Alle Rollen“ offen liegt: wie weit man darin ist, aber nie so wenig, dass der Titel fehlt */
export function shelfShare(done: number, total: number): number {
  if (total <= 0) return 1
  return Math.min(1, Math.max(0.22, done / total))
}

/** weich anfahren und abbremsen (0 bis 1) */
export function easeInOut(t: number): number {
  const c = Math.min(1, Math.max(0, t))
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2
}

export interface RollFrame {
  /** so viel vom Papier ist rechts noch eingerollt (clip-path) */
  hidden: number
  /** linke Kante des Stabs */
  rod: number
  /** Scrollstand, damit der Stab im Bild bleibt */
  scroll: number
}

/** Breite des Stabs am Ende des Papiers */
export const ROD_W = 16

/**
 * Ein Bild beim Auf- oder Einrollen: `p` von 0 (ganz eingerollt) bis 1 (ganz offen). Der Stab fährt mit der Kante des
 * Papiers, das Bild läuft mit, sodass der Stab etwa bei `follow` der sichtbaren Breite steht. `offset`: Abstand des
 * Papiers vom Anfang der Scrollfläche.
 */
export function rollFrame(p: number, width: number, view: number, offset: number, follow = 0.8): RollFrame {
  const edge = ROD_W + Math.min(1, Math.max(0, p)) * (width - ROD_W)
  return {
    hidden: Math.round(width - edge),
    rod: Math.round(edge - ROD_W),
    scroll: Math.max(0, Math.round(offset + edge - view * follow)),
  }
}

/** Scrollstand, der den Punkt `x` des Papiers in die Mitte der sichtbaren Breite holt */
export function centerOn(x: number, view: number, offset: number): number {
  return Math.max(0, Math.round(offset + x - view / 2))
}
