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

/**
 * Silbe aus Formantsynthese (Pulsfolge durch Resonatoren): optional ein Reibelaut vorn (Rauschen, hochpassartig),
 * dann ein Vokal, dessen Formanten von `from` nach `to` gleiten. `scale` verschiebt alle Formanten (tiefere Stimme
 * < 1). Für Tests des Lautvergleichs.
 */
export function formantSyllable(opts: {
  rate?: number
  f0?: number
  from: [number, number, number]
  to?: [number, number, number]
  duration?: number
  fricative?: number
  scale?: number
  seed?: number
}): Float32Array {
  const { rate = 22050, f0 = 220, from, to = from, duration = 0.35, fricative = 0, scale = 1, seed = 3 } = opts
  const rng = makeRng(seed)
  const pad = Math.round(0.15 * rate)
  const nf = Math.round(fricative * rate)
  const nv = Math.round(duration * rate)
  const out = new Float32Array(2 * pad + nf + nv)
  // Reibelaut: Rauschen, Ableitung hebt die Höhen an
  let last = 0
  for (let i = 0; i < nf; i++) {
    const r = rng() * 2 - 1
    out[pad + i] = (r - last) * 0.15
    last = r
  }
  // Vokal: Pulse durch drei Resonatoren mit gleitenden Formanten
  const y1 = [0, 0, 0]
  const y2 = [0, 0, 0]
  let phase = 0
  for (let i = 0; i < nv; i++) {
    const t = i / nv
    phase += f0 / rate
    let x = 0
    if (phase >= 1) {
      phase -= 1
      x = 1
    }
    for (let k = 0; k < 3; k++) {
      const f = (from[k] + (to[k] - from[k]) * t) * scale
      const bw = 60 + 0.06 * f
      const r = Math.exp((-Math.PI * bw) / rate)
      const a1 = 2 * r * Math.cos((2 * Math.PI * f) / rate)
      const a2 = -r * r
      const y = x * (1 - r) + a1 * y1[k] + a2 * y2[k]
      y2[k] = y1[k]
      y1[k] = y
      x = y
    }
    const env = Math.min(1, i / (0.02 * rate), (nv - i) / (0.04 * rate))
    out[pad + nf + i] = x * env
  }
  let peak = 0
  for (const v of out) peak = Math.max(peak, Math.abs(v))
  for (let i = 0; i < out.length; i++) out[i] = (out[i] / peak) * 0.5 + (rng() - 0.5) * 2e-5
  return out
}
