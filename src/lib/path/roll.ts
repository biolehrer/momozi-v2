// Lernpfad als Handrolle (views/Path.svelte): Jede Einheit ist eine quer liegende Rolle mit einer Tuschlandschaft. Man
// sieht immer nur eine Rolle und wischt sie zur Seite; die Stationen (Lektionen und Knoten) liegen auf einem Weg, der
// sanft auf und ab läuft, am Ende der Rolle wartet das Siegel der Einheit. Geschafft wird sie eingerollt und die
// nächste aufgerollt. Hier steht die reine Rechenlogik dazu: Lage der Stationen, Zufall mit Startwert für die
// Landschaft (die zeichnet lib/path/scenery.ts), Weg als weiche Kurve, Bewegung beim Auf- und Einrollen und der Anteil, den
// eine Rolle in der Übersicht „Alle Rollen“ offen liegt. Ohne Svelte-Zustand, damit sie sich testen lässt.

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
/**
 * Kurze Rollen dürfen ihre Stationen bis zu so viel weiter auseinanderziehen, damit das Papier auf breiten Bildschirmen
 * (iPad quer, PC) bis an den Rand reicht, statt mitten in der Fläche zu enden. Mehr wirkt leer; auf sehr breiten
 * Fenstern endet eine kurze Rolle deshalb weiter vor dem Rand.
 */
export const MAX_SPREAD = 1.6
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
 * dabei sanft auf und ab (je Einheit etwas anders), immer mit Platz für Momo darüber und die Beschriftung darunter.
 * `fill`: Breite, die das Papier mindestens füllen soll (sichtbare Fläche); dafür wächst der Abstand der Stationen bis
 * höchstens MAX_SPREAD-fach.
 */
export function rollLayout(count: number, height: number, unit: number, fill = 0): RollLayout {
  const lo = Math.min(ROOM_ABOVE, height / 2)
  const hi = Math.max(lo, height - ROOM_BELOW)
  const clamp = (y: number) => Math.round(Math.min(hi, Math.max(lo, y)))
  const span = ROLL_START + SEAL_AFTER + ROLL_TAIL
  const gap = count > 1 ? Math.min(ROLL_GAP * MAX_SPREAD, Math.max(ROLL_GAP, (fill - span) / (count - 1))) : ROLL_GAP
  const pts = Array.from({ length: count }, (_, i) => ({
    x: Math.round(ROLL_START + i * gap),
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

/** Anteil einer Rolle, der in „Alle Rollen“ offen liegt: wie weit man darin ist, aber immer ein Stück, das man sieht */
export function shelfShare(done: number, total: number): number {
  if (total <= 0) return 1
  return Math.min(1, Math.max(0.15, done / total))
}

/** weich anfahren und abbremsen (0 bis 1) */
export function easeInOut(t: number): number {
  const c = Math.min(1, Math.max(0, t))
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2
}

/** Breite des Stabs am Ende des Papiers */
export const ROD_W = 16
/** halbe Stabbreite: Um die Mitte des Stabs liegt das eingerollte Papier */
export const ROD_R = ROD_W / 2
/** so dick (px, über den Stab hinaus) liegt das Papier um den Stab, solange die Rolle ganz zu ist */
export const BUNDLE_T = 7
/** auf den letzten so vielen px Papier geht das Bündel in den blanken Stab über */
export const BUNDLE_FADE = 40
/** Beim Aufrollen beginnt der Stab so weit (px) im Bild, damit man die geschlossene Rolle sieht */
const ROLL_INSET = 10
/** so weit hinter dem Bildrand ist das Bündel samt Schatten ganz verschwunden */
const ROLL_OUT = ROD_R + BUNDLE_T + 18
/**
 * Läuft das Papier über den Bildrand hinaus, rollt der Stab so weit (Anteil der sichtbaren Breite) weiter, als ob er
 * dort ausliefe: Er verlässt das Bild also noch in Fahrt, statt am Rand abzubremsen
 */
const ROLL_RUN = 1.5
/** Dauer einer Rollbewegung über `d` px: wächst mit der Wurzel des Wegs (wie ein Wurf), damit kurze Wege nicht kriechen */
const ROLL_MS_K = 68

/**
 * Halbmesser des eingerollten Papiers um die Stabmitte, wenn die Kante des Papiers bei `edge` (px vom Anfang) steht:
 * ganz zu am dicksten, offen nur noch der Stab. Mit der Wurzel des Rests, wie bei einer echten Rolle (Fläche ∝ Länge).
 */
export function bundleRadius(edge: number, width: number): number {
  const rest = width > ROD_W ? Math.min(1, Math.max(0, (width - edge) / (width - ROD_W))) : 0
  return ROD_R + BUNDLE_T * Math.sqrt(rest)
}

/** Deckkraft des Bündels: auf den letzten BUNDLE_FADE px wickelt sich die letzte Lage ab und gibt den Stab frei */
export function bundleOpacity(edge: number, width: number): number {
  return Math.min(1, Math.max(0, (width - edge) / BUNDLE_FADE))
}

/**
 * Verlauf einer Rollbewegung (0 bis 1): Der Stab wird angeschoben, nimmt Fahrt auf und läuft lang und weich aus
 * (cubic-bezier(0.45, 0, 0.2, 1))
 */
export function rollEase(t: number): number {
  return cubicBezier(0.45, 0, 0.2, 1, t)
}

/** Wert einer CSS-Kurve cubic-bezier(x1, y1, x2, y2) bei `t` */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number, t: number): number {
  const c = Math.min(1, Math.max(0, t))
  if (c === 0 || c === 1) return c
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  // s zu x = c suchen (Halbierung, auf 1e-6 genau)
  let lo = 0
  let hi = 1
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (at(x1, x2, mid) < c) lo = mid
    else hi = mid
  }
  return at(y1, y2, (lo + hi) / 2)
}

/** eine Rollbewegung: Kante des Papiers von `from` nach `to` (px vom Anfang der Rolle) */
export interface RollPlan {
  from: number
  to: number
  /** Dauer des ganzen Wegs von `from` bis `to` (ms) */
  ms: number
  /**
   * Anteil der Dauer (0 bis 1), nach dem man nichts mehr sieht, weil das Bündel aus dem Bild gerollt ist: Dort endet
   * die Bewegung, und die Rolle liegt offen. 1, wenn das Ende des Papiers im Bild liegt.
   */
  stop: number
}

/**
 * Aufrollen nur dort, wo man es sieht: Das Bild steht schon an seinem Ziel (linker Rand bei `left` px auf dem Papier,
 * `view` px breit). Die geschlossene Rolle liegt am linken Bildrand (oder am Anfang des Papiers, wenn der im Bild ist)
 * und rollt nach rechts auf, bis das Papier endet oder das Bündel aus dem Bild ist. Was links und rechts außerhalb liegt,
 * gilt als schon offen. So dauert das Aufrollen auf jedem Bildschirm etwa gleich lange und nichts rast vorbei.
 */
export function unrollPlan(width: number, left: number, view: number): RollPlan {
  const from = Math.min(width, Math.max(ROD_W, left + ROD_W + ROLL_INSET))
  const out = left + view + ROLL_OUT
  const ends = width <= out
  const to = ends ? width : Math.min(width, Math.max(out, left + view * ROLL_RUN))
  const d = Math.max(0, to - from)
  const ms = Math.round(ROLL_MS_K * Math.sqrt(d))
  if (ends || d === 0) return { from, to, ms, stop: 1 }
  const need = (out - from) / d
  let lo = 0
  let hi = 1
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (rollEase(mid) < need) lo = mid
    else hi = mid
  }
  return { from, to, ms, stop: hi }
}

/**
 * Einrollen nur dort, wo man es sieht: Der Stab kommt vom rechten Bildrand (oder vom Ende des Papiers, wenn es im Bild
 * liegt) und rollt bis an den linken Bildrand (oder den Anfang des Papiers); Dauer wie beim Aufrollen über den Weg.
 */
export function rollUpPlan(width: number, left: number, view: number): RollPlan {
  const from = Math.min(width, left + view + ROLL_OUT)
  const to = Math.min(from, Math.max(ROD_W, left + ROD_W + ROLL_INSET))
  return { from, to, ms: Math.round(ROLL_MS_K * Math.sqrt(Math.max(0, from - to))), stop: 1 }
}

/** Scrollstand, der den Punkt `x` des Papiers in die Mitte der sichtbaren Breite holt */
export function centerOn(x: number, view: number, offset: number): number {
  return Math.max(0, Math.round(offset + x - view / 2))
}

/**
 * Anordnung von Rolle und Fenster nach der Fläche der Seite (Breite, Höhe in px): 'stack' Fenster unter der Rolle
 * (Handy, Tablet hochkant), 'wide' quer (iPad, PC, auch Handy quer mit wenig Höhe): Fenster unter der Rolle, zweispaltig.
 * Das Fenster steht immer unter der Rolle, nie daneben.
 */
export function pathMode(width: number, height: number): 'stack' | 'wide' {
  if (width < 480 || width < height * 1.15) return 'stack'
  return width >= 720 || height < 560 ? 'wide' : 'stack'
}

/** Punkt einer Station im Kopf der Rolle: geschafft, als Nächstes, offen oder gesperrt, und ob sie gerade im Bild ist */
export interface StationDot {
  state: 'done' | 'current' | 'open' | 'locked'
  inView: boolean
}

/**
 * Stationspunkte im Kopf der Rolle: je Station (`xs`: Mitte auf dem Papier, `states`: Zustand) ein Punkt; im Bild ist,
 * wessen Mitte im sichtbaren Ausschnitt [from, to] liegt
 */
export function stationDots(
  xs: readonly number[],
  states: readonly StationDot['state'][],
  from: number,
  to: number,
): StationDot[] {
  return xs.map((x, i) => ({ state: states[i] ?? 'locked', inView: x >= from && x <= to }))
}
