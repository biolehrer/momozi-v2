// Grober Lautvergleich für den Versuch „Sprechen“: Klingt die Aufnahme ungefähr nach der verlangten Silbe – oder
// eindeutig nach einer ganz anderen? Ohne KI und ohne Netz.
//
// Verfahren (klassische Einzelworterkennung mit Vorlagen): Klangbild als MFCC je 20 ms, zeitliche Angleichung mit
// DTW, Abstand zur verlangten Silbe und zu den Vorlagen aller anderen Silben (KI-Stimme der Audiodatenbank).
// Abgelehnt wird nur, wenn eine grob andere Silbe (syllable.ts) deutlich näher liegt als die verlangte. Feine
// Unterschiede (zh/j, an/ang, i/ü) zählen nicht, weil sie sich so nicht verlässlich trennen lassen.
//
// Zweite Stufe für den Anlaut: Bei gleichem Vokal überdeckt der Rest der Silbe einen falschen Anfang (bai statt ai
// oder mai). Für Silben ohne Anlaut oder mit m, n, l, r vergleicht die App deshalb zusätzlich mit stärker
// gewichtetem Anfang gegen Silben mit gleichem Auslaut und Verschlusslaut (b, d, g, p, t, k). Nur gegen diese:
// Atemgeräusch vor dem Wort klingt wie ein Reibelaut (f, s, h) und würde sonst richtige Aussprache ablehnen.
//
// Andere Stimmen als die Vorlage: Die Frequenzachse der Aufnahme wird in mehreren Stufen gestaucht und gedehnt
// (VTLN, gegen andere Längen des Sprechtrakts: Männer-, Kinderstimme); jede Vorlage zählt mit ihrer besten Stufe, die
// verlangte Silbe hat also keinen Vorteil. Keine Mittelwert-Normierung der MFCC: Bei kurzen Silben mit verschieden
// langen Lauten (gedehnte Vokale der Vorlage) verschiebt sie mehr, als sie ausgleicht.
//
// Schwellen gemessen mit scripts/speech/eval-sounds.ts. Reine Rechenlogik (Tests: sound.test.ts).
import { decimate } from './pitch.ts'
import { parseSyllable, soundTier } from './syllable.ts'

/** Merkmale je Messpunkt (MFCC c1…c12, ein Messpunkt je 20 ms) */
export const DIM = 12
const HOP_S = 0.01
const WIN_S = 0.025
const MEL_BANDS = 26
const F_LO = 100
const F_HI = 6000
/** Verzerrungsfaktoren der Frequenzachse: < 1 für höhere Stimmen als die Vorlage, > 1 für tiefere */
export const WARPS = [0.76, 0.82, 0.88, 0.94, 1, 1.06, 1.12, 1.18, 1.24, 1.3]

export interface Features {
  /** n Messpunkte × DIM, hintereinander */
  data: Float32Array
  n: number
}

const mel = (f: number) => 2595 * Math.log10(1 + f / 700)

/** stückweise lineare Verzerrung der Frequenz (wie HTK): unten f·α, oben so, dass F_HI fest bleibt */
function warpFreq(f: number, alpha: number): number {
  const knee = (0.85 * F_HI) / Math.max(1, alpha)
  if (f <= knee) return f * alpha
  return alpha * knee + ((F_HI - alpha * knee) / (F_HI - knee)) * (f - knee)
}

const fbCache = new Map<string, { start: number; w: Float64Array }[]>()
/** Mel-Filterbank für eine FFT-Größe, Abtastrate und Verzerrung (je Band nur der Bereich ungleich 0) */
function filterbank(nfft: number, rate: number, alpha: number) {
  const key = `${nfft}|${rate}|${alpha}`
  let fb = fbCache.get(key)
  if (fb) return fb
  const lo = mel(F_LO)
  const hi = mel(F_HI)
  const edges = Array.from({ length: MEL_BANDS + 2 }, (_, i) => lo + ((hi - lo) * i) / (MEL_BANDS + 1))
  const bins = nfft / 2 + 1
  fb = []
  for (let b = 0; b < MEL_BANDS; b++) {
    const w = new Float64Array(bins)
    const [l, c, r] = [edges[b], edges[b + 1], edges[b + 2]]
    let first = -1
    let last = -1
    for (let k = 0; k < bins; k++) {
      const f = (k * rate) / nfft
      if (f > F_HI * 1.05) break
      const m = mel(warpFreq(f, alpha))
      if (m > l && m < r) {
        w[k] = m <= c ? (m - l) / (c - l) : (r - m) / (r - c)
        if (first < 0) first = k
        last = k
      }
    }
    fb.push(first < 0 ? { start: 0, w: new Float64Array(0) } : { start: first, w: w.slice(first, last + 1) })
  }
  fbCache.set(key, fb)
  return fb
}

/** FFT (Radix 2, in place auf re/im) */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let cr = 1
      let ci = 0
      for (let j = 0; j < len / 2; j++) {
        const a = i + j
        const b = a + len / 2
        const tr = re[b] * cr - im[b] * ci
        const ti = re[b] * ci + im[b] * cr
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
        const ncr = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = ncr
      }
    }
  }
}

export interface Spectra {
  /** Leistungsspektren je Messpunkt */
  power: Float64Array[]
  /** Pegel je Messpunkt in dB (für das Zuschneiden) */
  db: Float32Array
  nfft: number
  rate: number
}

/** Leistungsspektren je 10 ms (einmal rechnen, dann für alle Verzerrungen nutzen) */
export function spectra(samples: Float32Array, sampleRate: number): Spectra {
  const { data, rate } = decimate(samples, sampleRate, 16000)
  const win = Math.round(WIN_S * rate)
  const hop = Math.round(HOP_S * rate)
  let nfft = 256
  while (nfft < win) nfft <<= 1
  const hamming = Float64Array.from({ length: win }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (win - 1)))
  const frames = Math.max(0, Math.floor((data.length - win) / hop) + 1)
  const power: Float64Array[] = []
  const db = new Float32Array(frames)
  const re = new Float64Array(nfft)
  const im = new Float64Array(nfft)
  for (let f = 0; f < frames; f++) {
    re.fill(0)
    im.fill(0)
    const o = f * hop
    let e = 0
    for (let i = 0; i < win; i++) {
      // Höhen anheben (Vorverzerrung) und Fenster
      const v = (data[o + i] - 0.97 * (o + i > 0 ? data[o + i - 1] : 0)) * hamming[i]
      re[i] = v
      e += v * v
    }
    db[f] = 10 * Math.log10(e / win + 1e-12)
    fft(re, im)
    const p = new Float64Array(nfft / 2 + 1)
    for (let k = 0; k < p.length; k++) p[k] = re[k] * re[k] + im[k] * im[k]
    power.push(p)
  }
  return { power, db, nfft, rate }
}

/** Pegel reiner Nullen (spectra setzt leere Messpunkte auf −120 dB); darunter zählt ein Messpunkt nicht als Rauschen */
const DIGITAL_ZERO = -115

/**
 * Grundrauschen (leisestes Zehntel) und lautester Punkt in dB. Digitale Stille zählt nicht mit: Manche Geräte liefern
 * beim Anlauf des Mikrofons erst einige Blöcke reiner Nullen. Das Rauschen läge sonst bei −120 dB, das Raumgeräusch
 * gälte als Sprache, und die ganze Aufnahme samt Stille würde mit den kurzen Vorlagen verglichen (dann klang jede
 * Silbe falsch, gemessen an Aufnahmen vom Handy mit 0,2 s Nullen vorn).
 */
export function levelRange(db: Float32Array): { floor: number; peak: number } | null {
  const sorted = Float32Array.from(db.filter((v) => v > DIGITAL_ZERO)).sort()
  if (!sorted.length) return null
  return { floor: sorted[Math.floor(sorted.length * 0.1)], peak: sorted[sorted.length - 1] }
}

/**
 * Sprechbereich (Messpunkte von–bis) über den Pegel: alles bis 35 dB unter dem lautesten Punkt und über dem
 * Grundrauschen – leise Anlaute wie s, f, h bleiben drin. Genommen wird der Abschnitt mit der meisten Energie samt
 * Nachbarn in kurzem Abstand; ein Klick oder Atmer weit davor oder danach fällt weg.
 */
export function speechFrames(db: Float32Array): [number, number] | null {
  const levels = levelRange(db)
  if (!levels) return null
  const { floor, peak } = levels
  if (peak - floor < 6) return null
  const gate = Math.max(peak - 35, floor + Math.min(8, (peak - floor) / 2))
  const segs: [number, number][] = []
  for (let i = 0; i < db.length; ) {
    if (!(db[i] >= gate)) {
      i++
      continue
    }
    let j = i
    while (j < db.length && db[j] >= gate) j++
    segs.push([i, j])
    i = j
  }
  // Hauptabschnitt = meiste Energie (ein kurzer, lauter Klick gewinnt nicht gegen eine Silbe)
  const energy = segs.map(([a, b]) => {
    let e = 0
    for (let i = a; i < b; i++) e += 10 ** ((db[i] - peak) / 10)
    return e
  })
  const top = energy.indexOf(Math.max(...energy))
  let [a, b] = segs[top]
  const GAP = 12
  for (let k = top - 1; k >= 0 && a - segs[k][1] <= GAP && segs[k][1] - segs[k][0] >= 3; k--) a = segs[k][0]
  for (let k = top + 1; k < segs.length && segs[k][0] - b <= GAP && segs[k][1] - segs[k][0] >= 3; k++) b = segs[k][1]
  return b - a >= 5 ? [a, b] : null
}

const dct = Array.from({ length: DIM }, (_, c) =>
  Float64Array.from({ length: MEL_BANDS }, (_, b) => Math.cos((Math.PI * (c + 1) * (b + 0.5)) / MEL_BANDS)),
)

/** MFCC c1…c12 im Bereich [from, to), je 20 ms (ohne c0: unabhängig von der Lautstärke) */
export function mfcc(s: Spectra, range: [number, number], alpha = 1): Features {
  const fb = filterbank(s.nfft, s.rate, alpha)
  const [from, to] = range
  const n = to - from
  const data = new Float32Array(n * DIM)
  const logmel = new Float64Array(MEL_BANDS)
  for (let f = 0; f < n; f++) {
    const p = s.power[from + f]
    for (let b = 0; b < MEL_BANDS; b++) {
      const { start, w } = fb[b]
      let sum = 0
      for (let k = 0; k < w.length; k++) sum += w[k] * p[start + k]
      logmel[b] = Math.log(sum + 1e-9)
    }
    for (let c = 0; c < DIM; c++) {
      let v = 0
      for (let b = 0; b < MEL_BANDS; b++) v += dct[c][b] * logmel[b]
      data[f * DIM + c] = v
    }
  }
  // je zwei Messpunkte mitteln (20 ms): gleich treffsicher, Vergleich viermal schneller, Vorlagen halb so groß
  const m = Math.floor(n / 2)
  const pooled = new Float32Array(m * DIM)
  for (let f = 0; f < m; f++) for (let c = 0; c < DIM; c++) pooled[f * DIM + c] = (data[2 * f * DIM + c] + data[(2 * f + 1) * DIM + c]) / 2
  return { data: pooled, n: m }
}

/** Merkmale einer ganzen Aufnahme (zugeschnitten auf den Sprechbereich); null = nichts zu hören */
export function soundFeatures(samples: Float32Array, sampleRate: number, alpha = 1): Features | null {
  const s = spectra(samples, sampleRate)
  const range = speechFrames(s.db)
  return range ? mfcc(s, range, alpha) : null
}

/**
 * DTW-Abstand zweier Merkmalsfolgen (symmetrisch, je Schritt normiert). Ein Band begrenzt, wie stark die Zeit
 * verzerrt werden darf. `cutoff`: Abbruch, sobald der Abstand sicher darüber liegt (spart Rechenzeit).
 * `onset`/`weight`: Paare, bei denen einer der beiden Messpunkte unter den ersten `onset` liegt, zählen `weight`-fach.
 */
export function dtw(a: Features, b: Features, cutoff = Infinity, band = 0.35, onset = 0, weight = 1): number {
  const n = a.n
  const m = b.n
  if (!n || !m) return Infinity
  const INF = 1e30
  const limit = cutoff * (n + m)
  let prev = new Float64Array(m + 1).fill(INF)
  let cur = new Float64Array(m + 1).fill(INF)
  prev[0] = 0
  const A = a.data
  const B = b.data
  for (let i = 1; i <= n; i++) {
    cur.fill(INF)
    const center = (i / n) * m
    const lo = Math.max(1, Math.floor(center - band * m - 1))
    const hi = Math.min(m, Math.ceil(center + band * m + 1))
    const ai = (i - 1) * DIM
    let rowMin = INF
    for (let j = lo; j <= hi; j++) {
      const bj = (j - 1) * DIM
      let d = 0
      for (let c = 0; c < DIM; c++) {
        const x = A[ai + c] - B[bj + c]
        d += x * x
      }
      d = Math.sqrt(d)
      if (i <= onset || j <= onset) d *= weight
      const v = Math.min(prev[j - 1] + 2 * d, prev[j] + d, cur[j - 1] + d)
      cur[j] = v
      if (v < rowMin) rowMin = v
    }
    if (rowMin > limit) return Infinity
    ;[prev, cur] = [cur, prev]
  }
  return prev[m] / (n + m)
}

// ---------------------------------------------------------------------------------------------------------------
// Vorlagen und Urteil

export interface Template {
  /** Wortschlüssel der Aufnahme, z. B. 喝|he1 */
  key: string
  /** Silbe ohne Ton, z. B. he */
  syllable: string
  features: Features
}

/** Vorlagen als Datei (public/data/speech/silben.json): MFCC als Int8 mit Faktor je Koeffizient, Base64 */
export interface TemplateFile {
  /** Fassung der Audiodatenbank, aus der die Vorlagen stammen */
  source: string
  dim: number
  scale: number[]
  /** [Wortschlüssel, Messpunkte] in der Reihenfolge der Daten */
  items: [string, number][]
  data: string
}

/** Silbe ohne Ton aus einem Wortschlüssel (喝|he1 → he) */
export const syllableOfKey = (key: string) => (key.split('|')[1] ?? '').replace(/[0-5]$/, '')

export function encodeTemplates(items: { key: string; features: Features }[], source: string): TemplateFile {
  const scale = Array.from({ length: DIM }, (_, c) => {
    let max = 0
    for (const { features: f } of items) for (let i = 0; i < f.n; i++) max = Math.max(max, Math.abs(f.data[i * DIM + c]))
    return (max || 1) / 127
  })
  const total = items.reduce((s, x) => s + x.features.n * DIM, 0)
  const bytes = new Int8Array(total)
  let p = 0
  for (const { features: f } of items) {
    for (let i = 0; i < f.n * DIM; i++) bytes[p++] = Math.max(-127, Math.min(127, Math.round(f.data[i] / scale[i % DIM])))
  }
  let bin = ''
  const u8 = new Uint8Array(bytes.buffer)
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  return { source, dim: DIM, scale: scale.map((s) => +s.toPrecision(6)), items: items.map((x) => [x.key, x.features.n]), data: btoa(bin) }
}

export function decodeTemplates(file: TemplateFile): Template[] {
  if (file.dim !== DIM) throw new Error('Vorlagen passen nicht zum Verfahren')
  const bin = atob(file.data)
  const bytes = new Int8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = (bin.charCodeAt(i) << 24) >> 24
  let p = 0
  return file.items.map(([key, n]) => {
    const data = new Float32Array(n * DIM)
    for (let i = 0; i < n * DIM; i++) data[i] = bytes[p++] * file.scale[i % DIM]
    return { key, syllable: syllableOfKey(key), features: { data, n } }
  })
}

/**
 * Ab diesem Vorsprung der nächsten grob anderen Silbe (DTW-Abstand verlangte Silbe minus nächste andere) gilt die
 * Aufnahme als falsch. Gemessen an echten Einsilbern (Momozì, Sprecherin Yue Tan), auch mit Handy-Klang, tieferer
 * und höherer Stimme: Richtiges wird in 0–1,2 % der Fälle abgelehnt, grob Falsches zu 78–85 % erkannt
 * (scripts/speech/eval-sounds.ts). Lieber durchlassen als frustrieren.
 */
export const SOUND_THRESHOLD = 7.5

/** Mindestabstand Sprache zu Grundrauschen (dB); darunter urteilt der Lautvergleich nicht */
export const MIN_SNR_DB = 20

/** Anlaut-Stufe: die ersten 4 Messpunkte (80 ms) zählen dreifach */
export const ONSET_FRAMES = 4
export const ONSET_WEIGHT = 3
/**
 * Ab diesem Vorsprung einer Silbe mit Verschlusslaut (Anlaut-Stufe) gilt die Aufnahme als falsch. Gemessen wie
 * SOUND_THRESHOLD: kostet 0,4–1,1 Prozentpunkte mehr abgelehnte richtige Aussprache; b statt m/n rutscht dann noch in
 * 3–12 % der Fälle durch statt in 22–53 %, b/d/g vor einem Vokal (bai statt ai) in gut der Hälfte statt in 75–85 %.
 */
export const ONSET_THRESHOLD = 10
/** Anlaute, deren Anfang die zweite Stufe prüft, und die Anlaute, gegen die sie prüft */
const ONSET_TARGETS = new Set(['', 'm', 'n', 'l', 'r'])
const STOPS = new Set(['b', 'd', 'g', 'p', 't', 'k'])

export interface SoundCheck {
  /** ok: passt ungefähr; wrong: klang deutlich nach einer anderen Silbe; silent: nichts zu hören; noisy: zu laut drumherum */
  verdict: 'ok' | 'wrong' | 'silent' | 'noisy'
  /** Abstand verlangte Silbe minus nächste grob andere (negativ = verlangte liegt näher) */
  margin: number
  /** dasselbe für die Anlaut-Stufe (nur bei Silben ohne Anlaut oder mit m, n, l, r) */
  onsetMargin?: number
  /** nächste grob andere Silbe (bei 'wrong' die, die näher lag) */
  closest?: string
  /** bei 'wrong': ganze Silbe oder nur der Anfang (Anlaut-Stufe) */
  stage?: 'whole' | 'onset'
}

/** Gegenspieler der Anlaut-Stufe: grob andere Silbe mit gleichem Auslaut und Verschlusslaut als Anlaut */
export function isOnsetRival(syllable: string, other: string): boolean {
  const a = parseSyllable(syllable)
  if (!ONSET_TARGETS.has(a.initial)) return false
  const b = parseSyllable(other)
  return b.final === a.final && STOPS.has(b.initial) && soundTier(syllable, other) === 'grob'
}

/** Urteil aus beiden Vorsprüngen */
export function soundVerdict(margin: number, onsetMargin: number | undefined, threshold = SOUND_THRESHOLD, onsetThreshold = ONSET_THRESHOLD): 'ok' | 'wrong' {
  return margin > threshold || (onsetMargin !== undefined && onsetMargin > onsetThreshold) ? 'wrong' : 'ok'
}

/**
 * Klingt die Aufnahme nach der verlangten Silbe? `reference`: Merkmale der Vorlage dieses Worts (zählt wie eine
 * Vorlage derselben Silbe). Jede Vorlage zählt mit ihrer besten Verzerrungsstufe.
 */
export function checkSound(
  samples: Float32Array,
  sampleRate: number,
  syllable: string,
  templates: readonly Template[],
  reference?: Features | null,
  threshold = SOUND_THRESHOLD,
  onsetThreshold = ONSET_THRESHOLD,
): SoundCheck {
  const s = spectra(samples, sampleRate)
  if (!s.db.length) return { verdict: 'silent', margin: 0 }
  // Rauschen füllt die Täler des Spektrums: Bei lauter Umgebung lieber gar nicht urteilen
  const levels = levelRange(s.db)
  if (!levels) return { verdict: 'silent', margin: 0 }
  if (levels.peak - levels.floor < MIN_SNR_DB) return { verdict: levels.peak < -50 ? 'silent' : 'noisy', margin: 0 }
  const range = speechFrames(s.db)
  if (!range) return { verdict: 'silent', margin: 0 }
  const warped = WARPS.map((a) => mfcc(s, range, a))
  const own = templates.filter((t) => t.syllable === syllable).map((t) => t.features)
  if (reference) own.push(reference)
  const nearest = (list: readonly Features[], onset = 0, weight = 1) => {
    let d = Infinity
    for (const f of warped) for (const t of list) d = Math.min(d, dtw(f, t, d, 0.35, onset, weight))
    return d
  }
  const dT = nearest(own)
  if (!Number.isFinite(dT)) return { verdict: 'silent', margin: 0 }
  // andere Silben: nur prüfen, ob eine deutlich näher liegt; weiter entfernte früh abbrechen
  let dG = Infinity
  let closest: string | undefined
  const tiers = new Map<string, boolean>()
  for (const t of templates) {
    let gross = tiers.get(t.syllable)
    if (gross === undefined) tiers.set(t.syllable, (gross = soundTier(syllable, t.syllable) === 'grob'))
    if (!gross) continue
    for (const f of warped) {
      const d = dtw(f, t.features, dG)
      if (d < dG) {
        dG = d
        closest = t.syllable
      }
    }
  }
  const margin = dT - dG
  if (margin > threshold) return { verdict: 'wrong', margin, closest, stage: 'whole' }
  // Anlaut-Stufe
  const rivals = templates.filter((t) => isOnsetRival(syllable, t.syllable))
  if (!rivals.length) return { verdict: 'ok', margin, closest }
  const oT = nearest(own, ONSET_FRAMES, ONSET_WEIGHT)
  let oG = Infinity
  let rival: string | undefined
  for (const t of rivals) {
    for (const f of warped) {
      const d = dtw(f, t.features, oG, 0.35, ONSET_FRAMES, ONSET_WEIGHT)
      if (d < oG) {
        oG = d
        rival = t.syllable
      }
    }
  }
  const onsetMargin = oT - oG
  return onsetMargin > onsetThreshold ? { verdict: 'wrong', margin, onsetMargin, closest: rival, stage: 'onset' } : { verdict: 'ok', margin, onsetMargin, closest }
}

/** Abstand der Aufnahme zu jeder Vorlage (beste Verzerrungsstufe), ohne Abbruch – für die Auswertung */
export function templateDistances(
  samples: Float32Array,
  sampleRate: number,
  templates: readonly Template[],
): { plain: Float64Array; onset: Float64Array } | null {
  const s = spectra(samples, sampleRate)
  const range = speechFrames(s.db)
  if (!range) return null
  const warped = WARPS.map((a) => mfcc(s, range, a))
  const best = (t: Template, onset: number, weight: number) => Math.min(...warped.map((f) => dtw(f, t.features, Infinity, 0.35, onset, weight)))
  return {
    plain: Float64Array.from(templates, (t) => best(t, 0, 1)),
    onset: Float64Array.from(templates, (t) => best(t, ONSET_FRAMES, ONSET_WEIGHT)),
  }
}

/** Vorsprünge der nächsten grob anderen Silbe aus vorberechneten Abständen (wie in checkSound) */
export function marginsFor(
  syllable: string,
  distances: { plain: Float64Array; onset: Float64Array },
  templates: readonly Template[],
): { margin: number; onsetMargin?: number } {
  let dT = Infinity
  let dG = Infinity
  let oT = Infinity
  let oG = Infinity
  let rivals = 0
  templates.forEach((t, i) => {
    if (t.syllable === syllable) {
      dT = Math.min(dT, distances.plain[i])
      oT = Math.min(oT, distances.onset[i])
    } else if (soundTier(syllable, t.syllable) === 'grob') {
      dG = Math.min(dG, distances.plain[i])
      if (isOnsetRival(syllable, t.syllable)) {
        rivals++
        oG = Math.min(oG, distances.onset[i])
      }
    }
  })
  return { margin: dT - dG, onsetMargin: rivals ? oT - oG : undefined }
}
