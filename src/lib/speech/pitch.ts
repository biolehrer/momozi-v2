// Tonhöhe (Grundfrequenz F0) einer Aufnahme messen – direkt auf dem Gerät, ohne KI und ohne Netz.
//
// Verfahren: Signal auf rund 12 kHz heruntertakten, dann je 10 ms ein Fenster mit YIN auswerten (de Cheveigné &
// Kawahara 2002: normierte Differenzfunktion, Minima = Periodenkandidaten). Aus den Kandidaten aller Fenster wählt
// ein Viterbi-Durchlauf den glattesten Verlauf (wie Praats Pfadsuche): Oktavsprünge und kurze Aussetzer kosten,
// darum verschwinden die typischen Fehler einzelner Fenster (halbe oder doppelte Frequenz). Ein Energietor trennt
// Sprache von Stille und Rauschen.
//
// Reine Rechenlogik ohne Browser-Zustand, damit sie sich mit künstlichen Signalen testen lässt (pitch.test.ts) und
// gleich in der App und im Auswerteskript (scripts/speech/eval-tones.ts) läuft.

/** tiefste und höchste gemessene Tonhöhe: tiefe Männerstimme (knarrender 3. Ton) bis hohe Frauen-/Kinderstimme */
export const F0_MIN = 60
export const F0_MAX = 560
/** Abstand der Messpunkte in Sekunden */
export const HOP = 0.01
/** Ziel-Abtastrate der Analyse (Hz) – reicht für F0 bis 560 Hz und hält die Rechenzeit klein */
const ANALYSIS_RATE = 11025
/** Integrationsfenster von YIN in Sekunden */
const WINDOW = 0.025

export interface PitchOptions {
  // Kosten der Pfadsuche (Größenordnung wie die Voreinstellungen von Praat)
  /** je Oktave Sprung zwischen zwei Messpunkten */
  octaveJumpCost: number
  /** Wechsel zwischen stimmhaft und stimmlos */
  voicingCost: number
  /** Grundkosten für „stimmlos“, wenn das Fenster laut genug ist – ein Kandidat mit kleinerem YIN-Wert gilt als stimmhaft */
  unvoicedCost: number
  /** leichte Bevorzugung höherer Kandidaten (gegen Unteroktaven), je Oktave über F0_MIN */
  octaveCost: number
  /** YIN-Minima über diesem Wert gelten nicht als Kandidat */
  candidateMax: number
  /** Tiefpass vor YIN (Hz, 0 = aus): Rauschen oberhalb der unteren Obertöne stört die Periodensuche */
  lowpass: number
  /** Energietor = so viel mal das Grundrauschen */
  gateFactor: number
  /** Stimmlage (zweiter Durchgang): Kosten je Oktave, die ein Kandidat weiter als `registerMargin` von der Stimmlage liegt; 0 = aus */
  registerCost: number
  /** so weit (Oktaven) darf ein Kandidat ohne Kosten über der Stimmlage liegen */
  registerUp: number
  /** … und so weit darunter (der 3. Ton und das Ende des 4. sinken tief, oft ins Knarren) */
  registerDown: number
}

/** Werte gemessen mit scripts/speech/eval-tones.ts (sauber, Rauschen, Hall, tiefere Stimme) */
export const PITCH_DEFAULTS: PitchOptions = {
  octaveJumpCost: 0.35,
  voicingCost: 0.14,
  unvoicedCost: 0.45,
  octaveCost: 0.02,
  candidateMax: 0.7,
  lowpass: 1000,
  gateFactor: 1.8,
  registerCost: 1,
  registerUp: 0.6,
  registerDown: 1.2,
}
const MAX_CANDIDATES = 4
/** YIN-Schwelle: erstes Minimum darunter ist die wahrscheinlichste Periode */
const YIN_THRESHOLD = 0.15

export interface PitchTrack {
  /** Zeit jedes Messpunkts in Sekunden (Fenstermitte) */
  times: Float32Array
  /** Grundfrequenz in Hz, 0 = stimmlos oder Stille */
  f0: Float32Array
  /** Lautstärke (RMS) je Messpunkt im Analyseband (nach dem Tiefpass) */
  rms: Float32Array
  /** Energietor für `rms`: darunter gilt ein Messpunkt als Stille */
  gate: number
  /** Lautstärke im vollen Band – auch Zischlaute (s, sh, x), für den Sprechbereich */
  level: Float32Array
  levelGate: number
  /** Dauer der Aufnahme in Sekunden */
  duration: number
}

/**
 * Auf eine Abtastrate um 11–12 kHz heruntertakten (ganzzahliger Faktor, vorher Tiefpass gegen Aliasing).
 * 48 kHz → 12 kHz, 44,1 kHz → 11,025 kHz, 24 kHz → 12 kHz.
 */
export function decimate(x: Float32Array, rate: number, target = ANALYSIS_RATE): { data: Float32Array; rate: number } {
  const k = Math.max(1, Math.floor(rate / target + 0.1))
  if (k === 1) return { data: x, rate }
  // Fensterte Sinc-Funktion (Hann), Grenzfrequenz 80 % der neuen Nyquist-Frequenz
  const taps = 8 * k + 1
  const half = (taps - 1) / 2
  const fc = 0.4 / k
  const h = new Float32Array(taps)
  let sum = 0
  for (let i = 0; i < taps; i++) {
    const n = i - half
    const sinc = n === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * n) / (Math.PI * n)
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (taps - 1))
    h[i] = sinc * w
    sum += h[i]
  }
  for (let i = 0; i < taps; i++) h[i] /= sum
  const out = new Float32Array(Math.floor(x.length / k))
  for (let m = 0; m < out.length; m++) {
    const c = m * k - half
    let acc = 0
    const from = Math.max(0, -c)
    const to = Math.min(taps, x.length - c)
    for (let i = from; i < to; i++) acc += h[i] * x[c + i]
    out[m] = acc
  }
  return { data: out, rate: rate / k }
}

/** Gleichanteil und Rumpeln unter ~50 Hz entfernen (einfacher Hochpass erster Ordnung) */
function highpass(x: Float32Array, rate: number): Float32Array {
  const r = 1 - (2 * Math.PI * 50) / rate
  const y = new Float32Array(x.length)
  let px = 0
  let py = 0
  for (let i = 0; i < x.length; i++) {
    py = x[i] - px + r * py
    px = x[i]
    y[i] = py
  }
  return y
}

/** Tiefpass zweiter Ordnung (Butterworth, bilinear), zweimal hintereinander */
function lowpass(x: Float32Array, rate: number, cutoff: number): Float32Array {
  const w = Math.tan((Math.PI * cutoff) / rate)
  const q = Math.SQRT1_2
  const n = 1 / (1 + w / q + w * w)
  const b0 = w * w * n
  const b1 = 2 * b0
  const a1 = 2 * (w * w - 1) * n
  const a2 = (1 - w / q + w * w) * n
  let y: Float32Array = x
  for (let pass = 0; pass < 2; pass++) {
    const src = y
    const out = new Float32Array(src.length)
    let x1 = 0
    let x2 = 0
    let y1 = 0
    let y2 = 0
    for (let i = 0; i < src.length; i++) {
      const v = b0 * src[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2
      x2 = x1
      x1 = src[i]
      y2 = y1
      y1 = v
      out[i] = v
    }
    y = out
  }
  return y
}

/** Wert an der Stelle `p` des Quantils (0–1) einer Liste */
function quantile(values: ArrayLike<number>, p: number): number {
  const s = Array.from(values).sort((a, b) => a - b)
  if (!s.length) return 0
  return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]
}

interface Candidate {
  f: number
  /** normierter YIN-Wert am Minimum (0 = perfekt periodisch) */
  d: number
}

/**
 * Tonhöhenverlauf einer Aufnahme. `samples` mono, beliebige Abtastrate.
 */
export function trackPitch(samples: Float32Array, sampleRate: number, options: Partial<PitchOptions> = {}): PitchTrack {
  const o = { ...PITCH_DEFAULTS, ...options }
  const { data: raw, rate } = decimate(samples, sampleRate)
  const hp = highpass(raw, rate)
  const x = o.lowpass ? lowpass(hp, rate, o.lowpass) : hp
  const W = Math.round(WINDOW * rate)
  const tauMin = Math.max(2, Math.floor(rate / F0_MAX))
  const tauMax = Math.ceil(rate / F0_MIN)
  const hop = Math.round(HOP * rate)
  const span = W + tauMax + 1
  const n = x.length >= span ? Math.floor((x.length - span) / hop) + 1 : 0

  const times = new Float32Array(n)
  const rms = new Float32Array(n)
  const level = new Float32Array(n)
  const candidates: Candidate[][] = []
  const d = new Float64Array(tauMax + 2)
  const cm = new Float64Array(tauMax + 2)

  for (let fi = 0; fi < n; fi++) {
    const i0 = fi * hop
    times[fi] = (i0 + W / 2 + tauMax / 2) / rate
    // Lautstärke über das ganze ausgewertete Stück: im Analyseband (Energietor) und im vollen Band (Sprechbereich)
    let e = 0
    let eFull = 0
    for (let j = 0; j < W + tauMax; j++) {
      e += x[i0 + j] * x[i0 + j]
      eFull += hp[i0 + j] * hp[i0 + j]
    }
    rms[fi] = Math.sqrt(e / (W + tauMax))
    level[fi] = Math.sqrt(eFull / (W + tauMax))

    // Differenzfunktion d(τ) und kumulativ normiert d'(τ)
    let running = 0
    cm[0] = 1
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      let s = 0
      for (let j = 0; j < W; j++) {
        const diff = x[i0 + j] - x[i0 + j + tau]
        s += diff * diff
      }
      d[tau] = s
      running += s
      cm[tau] = running > 0 ? (s * tau) / running : 1
    }

    // lokale Minima als Kandidaten, Lage per Parabel verfeinert
    const list: Candidate[] = []
    for (let tau = tauMin; tau <= tauMax; tau++) {
      const v = cm[tau]
      if (v >= o.candidateMax || v > cm[tau - 1] || v > cm[tau + 1]) continue
      const a = cm[tau - 1]
      const b = cm[tau + 1]
      const den = a - 2 * v + b
      const shift = den > 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - b)) / den)) : 0
      const depth = den > 0 ? v - 0.25 * (a - b) * shift : v
      list.push({ f: rate / (tau + shift), d: Math.max(0, depth) })
    }
    // die tiefsten Minima – und immer das erste deutliche (YIN-Regel): Bei sehr regelmäßiger Stimme sind auch alle
    // Vielfachen der Periode fast perfekt, die kürzeste Periode ist die richtige
    const first = list.find((c) => c.d < YIN_THRESHOLD)
    list.sort((p, q) => p.d - q.d)
    const chosen = list.slice(0, MAX_CANDIDATES)
    if (first && !chosen.includes(first)) chosen[chosen.length - 1] = first
    candidates.push(chosen)
  }

  // Energietor: über dem Grundrauschen (leisestes Zehntel) und nicht mehr als ~26 dB unter dem Lautesten. Im
  // Analyseband (unter 1 kHz) liegt fast die ganze Energie der Stimme, aber nur ein Teil des Rauschens.
  const noise = quantile(rms, 0.1)
  const peak = quantile(rms, 0.99)
  const gate = Math.max(noise * o.gateFactor, peak * 0.05, 1e-4)
  const levelGate = Math.max(quantile(level, 0.1) * o.gateFactor, quantile(level, 0.99) * 0.05, 1e-4)

  let f0 = viterbi(candidates, rms, gate, o)
  // Zweiter Durchgang mit der Stimmlage: Bei tiefen Stimmen springt die Pfadsuche sonst gern auf einen Oberton (2-, 3-
  // oder 4-fache Frequenz), vor allem im Knarren und wenn ein Oberton nahe am ersten Formanten das gefilterte Signal
  // beherrscht. Die Stimmlage ist der nach Energie gewichtete Median des ersten Durchgangs: Die lauten Stellen der
  // Vokale treffen fast immer die richtige Frequenz.
  const ref = o.registerCost ? register(f0, rms) : 0
  if (ref) f0 = viterbi(candidates, rms, gate, o, ref)
  smooth(f0)
  dropShortRuns(f0, 4)
  return { times, f0, rms, gate, level, levelGate, duration: samples.length / sampleRate }
}

/** Stimmlage: Median der stimmhaften Messpunkte, gewichtet mit der Energie (0 ohne Stimme) */
export function register(f0: ArrayLike<number>, rms: ArrayLike<number>): number {
  const v: [number, number][] = []
  let total = 0
  for (let i = 0; i < f0.length; i++) {
    if (!f0[i]) continue
    const w = rms[i] * rms[i]
    v.push([f0[i], w])
    total += w
  }
  if (!v.length || !total) return 0
  v.sort((a, b) => a[0] - b[0])
  let acc = 0
  for (const [f, w] of v) {
    acc += w
    if (acc >= total / 2) return f
  }
  return v[v.length - 1][0]
}

/**
 * glattester Verlauf durch die Kandidaten (Zustand 0 = stimmlos, k > 0 = Kandidat k-1). `ref`: Stimmlage (Hz) –
 * Kandidaten weit davon kosten extra.
 */
function viterbi(candidates: Candidate[][], rms: Float32Array, gate: number, o: PitchOptions, ref = 0): Float32Array {
  const n = candidates.length
  const out = new Float32Array(n)
  if (!n) return out
  const local = (fi: number, k: number): number => {
    if (k === 0) return rms[fi] < gate ? 0 : o.unvoicedCost
    if (rms[fi] < gate) return Infinity
    const c = candidates[fi][k - 1]
    const oct = ref ? Math.log2(c.f / ref) : 0
    const away = Math.max(0, oct - o.registerUp, -oct - o.registerDown)
    return c.d - o.octaveCost * Math.log2(c.f / F0_MIN) + o.registerCost * away
  }
  const states = (fi: number) => candidates[fi].length + 1
  let cost = new Float64Array(states(0))
  for (let k = 0; k < cost.length; k++) cost[k] = local(0, k)
  const back: Int8Array[] = [new Int8Array(cost.length)]
  for (let fi = 1; fi < n; fi++) {
    const m = states(fi)
    const next = new Float64Array(m)
    const from = new Int8Array(m)
    for (let k = 0; k < m; k++) {
      const lc = local(fi, k)
      let best = Infinity
      let arg = 0
      for (let j = 0; j < cost.length; j++) {
        let t: number
        if (j === 0 && k === 0) t = 0
        else if (j === 0 || k === 0) t = o.voicingCost
        else t = o.octaveJumpCost * Math.abs(Math.log2(candidates[fi][k - 1].f / candidates[fi - 1][j - 1].f))
        const c = cost[j] + t
        if (c < best) {
          best = c
          arg = j
        }
      }
      next[k] = best + lc
      from[k] = arg
    }
    cost = next
    back.push(from)
  }
  let k = 0
  for (let j = 1; j < cost.length; j++) if (cost[j] < cost[k]) k = j
  for (let fi = n - 1; fi >= 0; fi--) {
    out[fi] = k === 0 ? 0 : candidates[fi][k - 1].f
    k = back[fi][k]
  }
  return out
}

/** Median über 5 Punkte innerhalb stimmhafter Abschnitte (glättet einzelne Ausreißer, Kanten bleiben) */
function smooth(f0: Float32Array) {
  const src = f0.slice()
  for (let i = 0; i < f0.length; i++) {
    if (!src[i]) continue
    const win: number[] = []
    for (let j = i - 2; j <= i + 2; j++) if (j >= 0 && j < src.length && src[j]) win.push(src[j])
    win.sort((a, b) => a - b)
    f0[i] = win[win.length >> 1]
  }
}

/** stimmhafte Inseln kürzer als `min` Messpunkte verwerfen (Knackser, Atem) */
function dropShortRuns(f0: Float32Array, min: number) {
  let i = 0
  while (i < f0.length) {
    if (!f0[i]) {
      i++
      continue
    }
    let j = i
    while (j < f0.length && f0[j]) j++
    if (j - i < min) f0.fill(0, i, j)
    i = j
  }
}

/** Halbtöne relativ zu `ref` Hz */
export const semitones = (f: number, ref: number) => 12 * Math.log2(f / ref)

/** Median der stimmhaften Messpunkte (Hz), 0 ohne Stimme */
export function medianF0(track: Pick<PitchTrack, 'f0'>, from = 0, to = track.f0.length): number {
  const v: number[] = []
  for (let i = from; i < to; i++) if (track.f0[i]) v.push(track.f0[i])
  return v.length ? quantile(v, 0.5) : 0
}

/** Bereich [erster, letzter] Messpunkt über dem Energietor (volles Band); null bei Stille */
export function speechRange(track: PitchTrack): [number, number] | null {
  let first = -1
  let last = -1
  for (let i = 0; i < track.level.length; i++) {
    if (track.level[i] >= track.levelGate) {
      if (first < 0) first = i
      last = i
    }
  }
  return first < 0 ? null : [first, last]
}

/** zusammenhängende stimmhafte Abschnitte [von, bis) – Lücken bis `maxGap` Messpunkte werden überbrückt */
export function voicedRuns(f0: Float32Array, maxGap = 0): [number, number][] {
  const runs: [number, number][] = []
  let i = 0
  while (i < f0.length) {
    if (!f0[i]) {
      i++
      continue
    }
    let j = i
    while (j < f0.length && f0[j]) j++
    const prev = runs[runs.length - 1]
    if (prev && i - prev[1] <= maxGap) prev[1] = j
    else runs.push([i, j])
    i = j
  }
  return runs
}
