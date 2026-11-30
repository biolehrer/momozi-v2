// Form des Lernpfads: wo die Knoten einer Einheit seitlich stehen und wie der Weg sie verbindet. Statt einer geraden
// Linie oder einer gleichmäßigen Welle schwingt der Weg in Bögen verschiedener Weite, Länge und Gangart hin und her
// (mal schnell hinaus und lange draußen, mal erst spät), mal mit einem Schlenker auf derselben Seite, mal mit einem
// Bogen nach innen und wieder hinaus. Auf derselben Seite bleibt er erst, wenn er schon auf beiden Seiten war, und nie
// zwei Bögen nacheinander, damit keine Einheit an einem Rand klebt. Jede Einheit bekommt so ihre eigene Form, immer dieselbe (Startwert aus der Nummer
// der Einheit); benachbarte Einheiten schwingen zuerst zu verschiedenen Seiten. Trainings, Geschichten, Gespräche und
// Podcasts liegen als Stationen weit draußen am Scheitel eines Bogens, Lektionen und Zeichen-Knoten näher an der Mitte; der Test am Ende
// einer Einheit steht wie ihr erster Knoten in der Mitte. Reine Rechenlogik ohne Svelte-Zustand (views/Path.svelte
// misst die Knoten und zeichnet den Weg).
import type { LessonKind, StepNodeKind } from './content.ts'
import { makeRng, seedFrom } from './rng.ts'

/** Art eines Knotens im Pfad: Lektionen heißen „neu“, Tests „wiederholung“ (Einheit) und „test“ (Stufe) */
export type StepKind = LessonKind | StepNodeKind
const isFinale = (kind: StepKind) => kind === 'wiederholung' || kind === 'test'
/** Zeichen-Knoten sind kleine Übungen wie eine Lektion und stehen auch so, sonst gäbe es mit Training und Gespräch Zickzack */
const isStation = (kind: StepKind) => kind !== 'neu' && kind !== 'zeichen' && !isFinale(kind)

/** Stationen liegen mindestens so weit draußen (Anteil des Spielraums) */
export const STATION_OUT = 0.85

/** Lektionen am Ende eines Bogens: so weit draußen (von, bis) */
const LESSON_AMP = [0.35, 0.8] as const

/** so viele Schritte hat ein Bogen ohne Station am Ende (von, bis) */
const SWING_STEPS = [2, 4] as const

/** Gangart eines Bogens als Hochzahl, zufällig zwischen 2^-0,7 (schnell hinaus) und 2^0,7 (erst spät) */
const PACE = [-0.7, 0.7] as const

/**
 * Bogen vom Knoten `at` (Lage `from`) über `steps` Schritte nach `to`: sanft an- und auslaufend, mit der Gangart `pace`
 * (1: gleichmäßig); `bulge` biegt ihn unterwegs zur Seite (für einen Bogen nach innen und wieder hinaus)
 */
function swing(out: number[], at: number, from: number, to: number, steps: number, pace: number, bulge = 0) {
  for (let j = 1; j <= steps; j++) {
    const t = (j / steps) ** pace
    const x = from + ((to - from) * (1 - Math.cos(Math.PI * t))) / 2 + bulge * Math.sin(Math.PI * t)
    out[at + j] = Math.max(-1, Math.min(1, x))
  }
}

/**
 * Seitliche Lage der Knoten einer Einheit, je Knoten eine Zahl von -1 (ganz links) über 0 (Mitte) bis 1 (ganz rechts).
 * Der erste Knoten steht in der Mitte unter dem Kopf der Einheit. `kinds`: Art je Knoten in Pfad-Reihenfolge.
 */
export function trailOffsets(kinds: readonly StepKind[], seed: number): number[] {
  const n = kinds.length
  const out = Array.from({ length: n }, () => 0)
  const rng = makeRng(seedFrom(`weg-${seed}`))
  const between = (range: readonly [number, number]) => range[0] + (range[1] - range[0]) * rng()
  // Seite, zu der der nächste Bogen hinüberschwingt: ungerade Einheiten zuerst nach links, gerade nach rechts
  let side = seed % 2 ? -1 : 1
  // Seiten, auf denen der Weg schon war; ob der letzte Bogen auf seiner Seite blieb
  const seen = new Set<number>()
  let stayed = false
  for (let i = 0; i < n - 1; ) {
    const from = out[i]
    const out1 = Math.sign(from) || side
    const mayStay = seen.size === 2 && !stayed
    // Liegt eine Station höchstens vier Schritte voraus, endet der Bogen an ihr, sonst nach zwei bis vier Schritten
    const station = kinds.findIndex((k, j) => j > i && j <= i + SWING_STEPS[1] && (isStation(k) || isFinale(k)))
    const steps = station > 0 ? station - i : Math.min(Math.round(between(SWING_STEPS)), n - 1 - i)
    const end = i + steps
    let to = 0
    let bulge = 0
    if (isFinale(kinds[end])) {
      // Test: zurück in die Mitte
      side = -out1
    } else if (isStation(kinds[end]) && mayStay && steps >= 2 && Math.abs(from) > 0.5 && rng() < 0.35) {
      // Bogen nach innen und wieder hinaus zur nächsten Station auf derselben Seite
      to = out1 * between([STATION_OUT, 1])
      bulge = -out1 * between([0.7, 1])
      side = -out1
    } else if (isStation(kinds[end])) {
      to = side * between([STATION_OUT, 1])
      side = -side
    } else if (mayStay && Math.abs(from) > 0.3 && rng() < 0.3) {
      // Schlenker: auf derselben Seite bleiben, aber deutlich weiter hinein oder hinaus; danach geht es hinüber
      to = out1 * (Math.abs(from) > 0.6 ? between([0.15, 0.35]) : between([0.75, 0.95]))
      side = -out1
    } else {
      to = side * between(LESSON_AMP)
      side = -side
    }
    swing(out, i, from, to, steps, 2 ** between(PACE), bulge)
    stayed = to !== 0 && Math.sign(to) === Math.sign(from)
    if (to) seen.add(Math.sign(to))
    i = end
  }
  return out
}

/**
 * Auf welcher Seite die Beschriftung steht: gegenüber der Auslenkung, dort ist mehr Platz. Steht der Knoten fast in der
 * Mitte, auf der Seite, auf der der Weg nicht weiterführt (zum vorigen und zum nächsten Knoten).
 */
export function labelSides(offsets: readonly number[]): ('left' | 'right')[] {
  return offsets.map((x, i) => {
    if (Math.abs(x) >= 0.15) return x > 0 ? 'left' : 'right'
    const before = i > 0 ? offsets[i - 1] - x : 0
    const after = i + 1 < offsets.length ? offsets[i + 1] - x : 0
    const away = before + after || after || before
    return away > 0 ? 'left' : 'right'
  })
}

export interface Point {
  x: number
  y: number
}

/** Zahl für einen SVG-Pfad: auf eine Nachkommastelle */
const r = (v: number) => Math.round(v * 10) / 10

/**
 * Wegstücke von Knoten zu Knoten als SVG-Pfade (je Stück ein Pfad, damit jedes seine eigene Farbe haben kann): eine
 * glatte Kurve durch alle Knoten (Catmull-Rom als kubische Bézierkurven), ohne Knick an den Knoten.
 */
export function trailSegments(points: readonly Point[]): string[] {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]
  return points.slice(1).map((p2, k) => {
    const [p0, p1, p3] = [at(k - 1), at(k), at(k + 2)]
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }
    return `M${r(p1.x)} ${r(p1.y)}C${r(c1.x)} ${r(c1.y)} ${r(c2.x)} ${r(c2.y)} ${r(p2.x)} ${r(p2.y)}`
  })
}
