/**
 * Zeilen mit Sprecher (Podcasts, Gespräche) so abspielen, dass der Wechsel natürlich klingt. Jede Zeile ist eine eigene
 * Aufnahme mit gut 0,1 s Stille vorn und rund 0,8 s hinten; dazu kam früher eine feste Pause von 0,6 s, zusammen
 * anderthalb Sekunden zwischen Frage und Antwort. Deshalb:
 *
 * - speechSpan: wo in der Aufnahme gesprochen wird, mit kleinem Rand (die Stille hinten fällt weg),
 * - lineGap: Pause zwischen zwei Zeilen wie im Gespräch, beim Sprecherwechsel etwas länger als im selben Redebeitrag,
 * - loudness: Lautheit wie das Ohr sie hört (LUFS nach ITU-R BS.1770), damit die Frauen- und die Männerstimme gleich
 *   laut wirken. Der reine Mittelwert (RMS) lässt tiefe Stimmen leiser klingen: Bei den HSK-1-Zeilen lag die
 *   Männerstimme so gemessen rund 1 dB unter der Frauenstimme.
 *
 * Reine Rechnung ohne Svelte-Zustand, damit sie sich testen lässt.
 */

/** Rand um das Gesprochene (s): vorn knapp, hinten etwas mehr für das Ausklingen der letzten Silbe */
export const SPAN_LEAD = 0.03
export const SPAN_TAIL = 0.08
/** Was leiser ist als dieser Anteil der lautesten Stelle (-40 dB), zählt als Stille */
const SILENCE = 0.01

/** Pause (s) zwischen zwei Zeilen: Antwort des anderen, Fortsetzung desselben Sprechers */
export const TURN_GAP = 0.4
export const SAME_SPEAKER_GAP = 0.25

/** Bereich (s), in dem gesprochen wird, mit Rand; eine stille Aufnahme ganz */
export function speechSpan(data: Float32Array, sampleRate: number): [number, number] {
  const frame = Math.max(1, Math.round(sampleRate * 0.01))
  const n = Math.ceil(data.length / frame)
  const rms = new Float32Array(n)
  let max = 0
  for (let f = 0; f < n; f++) {
    const from = f * frame
    const to = Math.min(data.length, from + frame)
    let sum = 0
    for (let i = from; i < to; i++) sum += data[i] * data[i]
    rms[f] = Math.sqrt(sum / Math.max(1, to - from))
    if (rms[f] > max) max = rms[f]
  }
  const duration = data.length / sampleRate
  if (!max) return [0, duration]
  const threshold = max * SILENCE
  let first = 0
  while (first < n && rms[first] <= threshold) first++
  let last = n - 1
  while (last > first && rms[last] <= threshold) last--
  const start = (first * frame) / sampleRate
  const end = Math.min(duration, ((last + 1) * frame) / sampleRate)
  return [Math.max(0, start - SPAN_LEAD), Math.min(duration, end + SPAN_TAIL)]
}

/** Pause vor einer Zeile von `next`, wenn zuvor `prev` gesprochen hat */
export function lineGap(prev: string | undefined, next: string | undefined): number {
  return prev && prev === next ? SAME_SPEAKER_GAP : TURN_GAP
}

/** Biquad-Filter (Direktform I) über die Daten */
function biquad(x: Float32Array, b: [number, number, number], a: [number, number]): Float32Array {
  const y = new Float32Array(x.length)
  let x1 = 0
  let x2 = 0
  let y1 = 0
  let y2 = 0
  for (let i = 0; i < x.length; i++) {
    const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2
    x2 = x1
    x1 = x[i]
    y2 = y1
    y1 = v
    y[i] = v
  }
  return y
}

/**
 * K-Filter nach ITU-R BS.1770 für jede Abtastrate: Kuhschwanz-Anhebung der Höhen (+4 dB ab etwa 1,7 kHz, wie der Kopf
 * sie verstärkt) und Hochpass bei 38 Hz. Die Koeffizienten folgen aus den Kennwerten der Norm (wie in libebur128).
 */
function kWeight(x: Float32Array, fs: number): Float32Array {
  // Stufe 1: Höhenanhebung
  {
    const f0 = 1681.974450955533
    const gain = 3.999843853973347
    const q = 0.7071752369554196
    const k = Math.tan((Math.PI * f0) / fs)
    const vh = 10 ** (gain / 20)
    const vb = vh ** 0.4996667741545416
    const a0 = 1 + k / q + k * k
    x = biquad(
      x,
      [(vh + (vb * k) / q + k * k) / a0, (2 * (k * k - vh)) / a0, (vh - (vb * k) / q + k * k) / a0],
      [(2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0],
    )
  }
  // Stufe 2: Hochpass
  const f0 = 38.13547087602444
  const q = 0.5003270373238773
  const k = Math.tan((Math.PI * f0) / fs)
  const a0 = 1 + k / q + k * k
  return biquad(x, [1, -2, 1], [(2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0])
}

/**
 * Lautheit (LUFS) des Bereichs `from`–`to` (s): K-Filter, Blöcke von 0,4 s im Abstand von 0,1 s, absolute Schwelle
 * -70 LUFS und relative 10 LU unter dem Mittel (BS.1770-4). Kürzer als ein Block: der ganze Bereich als ein Block.
 */
export function loudness(data: Float32Array, sampleRate: number, from = 0, to = data.length / sampleRate): number {
  const seg = data.subarray(Math.max(0, Math.floor(from * sampleRate)), Math.min(data.length, Math.ceil(to * sampleRate)))
  if (!seg.length) return -Infinity
  const k = kWeight(seg, sampleRate)
  const sq = new Float64Array(k.length + 1)
  for (let i = 0; i < k.length; i++) sq[i + 1] = sq[i] + k[i] * k[i]
  const block = Math.round(sampleRate * 0.4)
  const step = Math.round(sampleRate * 0.1)
  const powers: number[] = []
  if (k.length <= block) powers.push(sq[k.length] / k.length)
  else for (let s = 0; s + block <= k.length; s += step) powers.push((sq[s + block] - sq[s]) / block)
  const lufs = (p: number) => -0.691 + 10 * Math.log10(p)
  const mean = (ps: number[]) => ps.reduce((a, b) => a + b, 0) / ps.length
  const audible = powers.filter((p) => p > 0 && lufs(p) > -70)
  if (!audible.length) return -Infinity
  const relative = lufs(mean(audible)) - 10
  const gated = audible.filter((p) => lufs(p) > relative)
  return lufs(mean(gated))
}
