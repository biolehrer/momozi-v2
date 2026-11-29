// Künstliche Stimme für die Tests: harmonischer Klang (wie Stimmbänder) mit vorgegebenem Tonhöhenverlauf.
import { makeRng } from '../rng.ts'

export interface Voice {
  rate?: number
  /** Tonhöhe in Hz zum Zeitpunkt t (0–1 über die Silbe) */
  f0: (t: number) => number
  /** Dauer der Silbe in Sekunden */
  duration?: number
  /** Stille davor und danach (Sekunden) */
  pad?: number
  /** Rauschabstand in dB (weißes Rauschen über die ganze Aufnahme), weglassen = kein Rauschen */
  snr?: number
  harmonics?: number
  amplitude?: number
}

/** Silbe als Samples: Obertöne 1/k, weich ein- und ausgeblendet */
export function syllable({ rate = 48000, f0, duration = 0.45, pad = 0.3, snr, harmonics = 12, amplitude = 0.3 }: Voice): Float32Array {
  const n = Math.round(duration * rate)
  const p = Math.round(pad * rate)
  const out = new Float32Array(n + 2 * p)
  let phase = 0
  const fade = Math.round(0.03 * rate)
  for (let i = 0; i < n; i++) {
    const f = f0(i / (n - 1))
    phase += (2 * Math.PI * f) / rate
    let v = 0
    for (let k = 1; k <= harmonics; k++) if (k * f < rate / 2) v += Math.sin(k * phase) / k
    const env = Math.min(1, i / fade, (n - 1 - i) / fade)
    out[p + i] = amplitude * 0.5 * v * env
  }
  if (snr !== undefined) addNoise(out, snr)
  return out
}

/** Aneinanderhängen (z. B. zwei Silben mit stimmloser Lücke dazwischen) */
export function concat(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((s, p) => s + p.length, 0))
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

/** weißes Rauschen mit festem Startwert; Pegel relativ zum lauteren Teil der Aufnahme */
export function addNoise(x: Float32Array, snr: number, seed = 7) {
  const rng = makeRng(seed)
  let sum = 0
  let count = 0
  for (const v of x) {
    if (Math.abs(v) > 1e-4) {
      sum += v * v
      count++
    }
  }
  const signal = Math.sqrt(sum / Math.max(1, count))
  const amp = (signal / 10 ** (snr / 20)) * Math.sqrt(3)
  for (let i = 0; i < x.length; i++) x[i] += amp * (rng() * 2 - 1)
}

/** Tonhöhenverläufe der vier Töne um eine mittlere Lage `mid` (Hz), in Halbtönen geformt */
export function toneF0(tone: 1 | 2 | 3 | 4, mid: number): (t: number) => number {
  const st = (s: number) => mid * 2 ** (s / 12)
  switch (tone) {
    case 1:
      return () => st(3)
    case 2:
      return (t) => st(t < 0.3 ? -1 - t : -1.3 + ((t - 0.3) / 0.7) * 7)
    case 3:
      return (t) => st(t < 0.55 ? 1 - (t / 0.55) * 5 : -4 + ((t - 0.55) / 0.45) * 5)
    case 4:
      return (t) => st(5 - t * 10)
  }
}
