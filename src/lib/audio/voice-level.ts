/**
 * Pegel einer Aufnahme für die Anzeige „wer spricht“ (Podcast): Jede Aufnahme wird einmal in kurze Fenster zerlegt, und
 * jedes Fenster bekommt seine Lautstärke als Zahl von 0 (still) bis 1 (so laut wie die lauten Stellen dieser
 * Aufnahme). Beim Abspielen liest die Anzeige nur noch den Wert zur laufenden Zeit ab und glättet ihn, damit der Ring
 * um den Kopf mit der Stimme atmet statt zu flackern. Reine Rechnung ohne Svelte-Zustand, damit sie sich testen lässt.
 */

/** Fenster je Sekunde */
export const LEVEL_RATE = 50

/** Fenster unter diesem Anteil der lauten Stellen zählen als still (Atmen, Rauschen) */
const FLOOR = 0.08
/** Stärke der Kurve: Werte unter 1 heben leise Silben an, damit auch sie sichtbar sind */
const CURVE = 0.7

/**
 * Lautstärke je Fenster (RMS), bezogen auf die lauten Stellen der Aufnahme (95. Perzentil der Fenster), mit leiser
 * Untergrenze und Kurve. Eine stille Aufnahme ergibt nur Nullen.
 */
export function envelope(data: Float32Array, sampleRate: number, rate = LEVEL_RATE): Float32Array {
  const size = Math.max(1, Math.round(sampleRate / rate))
  const n = Math.ceil(data.length / size)
  const rms = new Float32Array(n)
  for (let w = 0; w < n; w++) {
    const from = w * size
    const to = Math.min(data.length, from + size)
    let sum = 0
    for (let i = from; i < to; i++) sum += data[i] * data[i]
    rms[w] = Math.sqrt(sum / Math.max(1, to - from))
  }
  const sorted = Array.from(rms).sort((a, b) => a - b)
  const loud = sorted[Math.min(n - 1, Math.floor(n * 0.95))] ?? 0
  const out = new Float32Array(n)
  if (!loud) return out
  for (let w = 0; w < n; w++) {
    const v = Math.min(1, rms[w] / loud)
    out[w] = v < FLOOR ? 0 : ((v - FLOOR) / (1 - FLOOR)) ** CURVE
  }
  return out
}

/** Eine geplante Zeile: ab wann sie auf der Uhr läuft und ihr Pegel */
export interface LevelTrack {
  start: number
  env: Float32Array
}

/** Pegel zur Zeit `now` (gleiche Uhr wie `start`): in der Pause zwischen zwei Zeilen und davor oder danach 0 */
export function levelAt(tracks: readonly LevelTrack[], now: number, rate = LEVEL_RATE): number {
  for (const t of tracks) {
    const i = Math.floor((now - t.start) * rate)
    if (i >= 0 && i < t.env.length) return t.env[i]
  }
  return 0
}

/**
 * Glätten wie ein Pegelmesser: steigt schnell (Zeitkonstante `up`), fällt langsamer (`down`), unabhängig von der
 * Bildrate (`dt` in Sekunden seit dem letzten Bild).
 */
export function follow(prev: number, target: number, dt: number, up = 0.04, down = 0.16): number {
  const tau = target > prev ? up : down
  const k = 1 - Math.exp(-Math.max(0, dt) / tau)
  return prev + (target - prev) * k
}
