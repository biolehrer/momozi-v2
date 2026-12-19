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

/**
 * Scrollstand beim Aufrollen, wenn am Ende `target` stehen soll: Das Bild folgt dem Stab (`follow`, rollFrame), bis es
 * `target` erreicht, und kommt dort weich zum Stehen (weiches Minimum über `k` px); der Stab läuft dann allein weiter.
 * So ist Aufrollen eine einzige Bewegung, ohne nachträgliches Zurückscrollen.
 */
export function unrollScroll(follow: number, target: number, k = 48): number {
  const m = Math.min(follow, target)
  return Math.max(0, Math.round(m - k * Math.log(Math.exp((m - follow) / k) + Math.exp((m - target) / k))))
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

/**
 * so weit (px) über das Ende der Rolle hinaus ziehen, um zur nächsten zu kommen (am Anfang: zur vorigen); die ersten
 * PULL_SLOP px zählen nicht, ein Wisch, der nur ans Ende wollte, bleibt so folgenlos
 */
export const PULL_NEED = 150
export const PULL_SLOP = 40

/**
 * Am Rand der Rolle weiterziehen: `dx` Weg des Fingers seit dem Aufsetzen (nach links negativ), `atStart`/`atEnd`: stand
 * die Rolle dabei schon ganz am Anfang oder Ende. `dir` 1 zur nächsten Rolle, -1 zur vorigen, 0 nichts; `share` wie weit
 * (1: genug, beim Loslassen geht es weiter).
 */
export function rollPull(dx: number, atStart: boolean, atEnd: boolean): { dir: -1 | 0 | 1; share: number } {
  const share = (d: number) => Math.min(1, Math.max(0, d - PULL_SLOP) / PULL_NEED)
  if (atEnd && dx < 0) return { dir: 1, share: share(-dx) }
  if (atStart && dx > 0) return { dir: -1, share: share(dx) }
  return { dir: 0, share: 0 }
}

/**
 * Gegen versehentliches Weiterblättern beim schnellen Wischen: Die Rolle muss vor dem Aufsetzen schon kurz am Ende
 * gestanden haben (`rest`, ms; wer sie gerade erst dorthin gewischt hat, blättert nicht), „Loslassen“ gilt nur, solange
 * der Finger langsamer als `flick` px/ms ist, nach `hold` ms, und wer im vollen Schwung loslässt, blättert nicht. Ein
 * gewöhnlicher Zug (zügig ziehen und loslassen) muss gehen; nur ein echter Schnellwisch ist zu schnell.
 */
export const PULL_GUARD = { rest: 250, hold: 0, flick: 1.2 }

/** Stand die Rolle beim Aufsetzen schon lange genug am Rand? `lastScroll`: Zeit des letzten Scroll-Ereignisses */
export function pullRested(lastScroll: number, now: number): boolean {
  return now - lastScroll >= PULL_GUARD.rest
}

/**
 * Seit wann der Zug ruhig weit genug ist (ms) oder null: setzt neu an, sobald der Anteil unter 1 fällt oder der Finger
 * schneller als `flick` wird
 */
export function pullCalm(since: number | null, share: number, speed: number, now: number): number | null {
  if (share < 1 || Math.abs(speed) >= PULL_GUARD.flick) return null
  return since ?? now
}

/** „Loslassen“ gilt: ruhig weit genug seit mindestens `hold` ms */
export function pullReady(since: number | null, now: number): boolean {
  return since !== null && now - since >= PULL_GUARD.hold
}

/**
 * Tempo des Fingers (px/ms) aus den Punkten der letzten `span` ms; `pts` mit Zeit `t` und Lage `x`, ältester zuerst.
 * Liegt der letzte Punkt mehr als `span` ms vor `now`, steht der Finger: 0.
 */
export function fingerSpeed(pts: { t: number; x: number }[], now = Infinity, span = 80): number {
  const last = pts[pts.length - 1]
  if (!last || (now !== Infinity && now - last.t > span)) return 0
  const first = pts.find((p) => last.t - p.t <= span) ?? last
  return last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0
}
