// Ton-Check für den Versuch „Sprechen“: Aus dem Tonhöhenverlauf (pitch.ts) einer Silbe schätzen, welcher der vier
// Töne gesprochen wurde – ohne KI, mit festen Regeln zur Form der Kurve.
//
// Die Form zählt, nicht die absolute Höhe: Jede Stimme ist anders hoch, darum wird die Kurve in Halbtönen relativ zu
// ihrem eigenen Median betrachtet und auf 20 Punkte gebracht. Merkmale (Chao-Tonbuchstaben 55, 35, 214, 51):
//   1. Ton: kaum Bewegung (Spannweite klein)
//   2. Ton: steigt deutlich, fällt vorher höchstens kurz, Tiefpunkt in der ersten Hälfte
//   3. Ton: fällt und steigt wieder (Tiefpunkt in der Mitte); fällt die Stimme dabei ins Knarren, überbrückt die
//      Kurve die Lücke
//   4. Ton: fällt deutlich und steigt nicht wieder; endet oft im Knarren (Stimme bricht nach dem Fall weg)
// Die Schwellen stammen aus Messungen an echten Aufnahmen (Yue Tan, 1.024 Einsilber) und sind gegen tiefere
// Stimmen, Rauschen, Hall und Telefonklang geprüft (scripts/speech/eval-tones.ts). Laute (zh, x, ü …) prüft das
// Verfahren nicht.
import { HOP, type PitchTrack, semitones } from './pitch.ts'

export type Tone = 1 | 2 | 3 | 4
export const TONES: Tone[] = [1, 2, 3, 4]

/** Punkte der vereinheitlichten Kurve */
export const CONTOUR_POINTS = 20
/** Lücken in der Stimme bis zu dieser Länge (Messpunkte) gehören noch zur selben Silbe (Knarren im 3. Ton) */
const SYLLABLE_GAP = 15
/** größter plausibler Sprung zwischen zwei Messpunkten (Halbtöne); mehr ist ein Oktavfehler */
const JUMP = 7
/** größter plausibler Sprung über eine Lücke hinweg (Halbtöne) */
const GAP_JUMP = 9.5
/** kürzeste auswertbare Silbe (Messpunkte stimmhaft) */
const MIN_VOICED = 8
/** so viele laute, aber stimmlose Messpunkte direkt nach der Stimme gelten als Knarren am Ende */
const CREAK_TAIL = 8

/** Abschnitte [von, bis) mit Stimme; ein Sprung über `jump` Halbtöne beginnt einen neuen Abschnitt */
function pieces(f0: ArrayLike<number>, from: number, to: number, jump: number): [number, number][] {
  const out: [number, number][] = []
  let i = from
  while (i < to) {
    if (!f0[i]) {
      i++
      continue
    }
    let j = i + 1
    while (j < to && f0[j] && Math.abs(semitones(f0[j], f0[j - 1])) <= jump) j++
    out.push([i, j])
    i = j
  }
  return out
}

/** Bereich [von, bis) der Silbe: stimmhafte Abschnitte mit kurzen Lücken zusammengefasst, der stimmreichste gewinnt */
export function mainRegion(f0: ArrayLike<number>, from = 0, to = f0.length, maxGap = SYLLABLE_GAP): [number, number] | null {
  const merged: [number, number, number][] = []
  for (const [a, b] of pieces(f0, from, to, Infinity)) {
    const last = merged[merged.length - 1]
    if (last && a - last[1] <= maxGap) {
      last[1] = b
      last[2] += b - a
    } else merged.push([a, b, b - a])
  }
  if (!merged.length) return null
  const best = merged.reduce((p, q) => (q[2] > p[2] ? q : p))
  return [best[0], best[1]]
}

/**
 * Bereinigte Tonhöhe einer Silbe in Hz: Abschnitte, die nach einem Oktavfehler aussehen (Sprung gegenüber dem
 * längsten Abschnitt), fallen weg, Lücken werden linear überbrückt. null, wenn zu wenig Stimme übrig bleibt.
 */
export function cleanSyllable(f0: ArrayLike<number>, from: number, to: number, minVoiced = MIN_VOICED): Float64Array | null {
  const s = Float64Array.from({ length: to - from }, (_, i) => f0[from + i])
  const parts = pieces(s, 0, s.length, JUMP)
  if (!parts.length) return null
  let k = 0
  parts.forEach((p, i) => {
    if (p[1] - p[0] > parts[k][1] - parts[k][0]) k = i
  })
  let edge = s[parts[k][1] - 1]
  for (let i = k + 1; i < parts.length; i++) {
    const [a, b] = parts[i]
    if (Math.abs(semitones(s[a], edge)) > GAP_JUMP) s.fill(0, a, b)
    else edge = s[b - 1]
  }
  edge = s[parts[k][0]]
  for (let i = k - 1; i >= 0; i--) {
    const [a, b] = parts[i]
    if (Math.abs(semitones(s[b - 1], edge)) > GAP_JUMP) s.fill(0, a, b)
    else edge = s[a]
  }
  let first = 0
  while (first < s.length && !s[first]) first++
  let last = s.length - 1
  while (last >= 0 && !s[last]) last--
  if (last < first) return null
  const out = s.slice(first, last + 1)
  let voiced = 0
  for (const v of out) if (v) voiced++
  if (voiced < minVoiced) return null
  // Lücken linear füllen
  let prev = -1
  for (let i = 0; i < out.length; i++) {
    if (!out[i]) continue
    if (prev >= 0 && i - prev > 1) {
      for (let j = prev + 1; j < i; j++) out[j] = out[prev] + ((out[i] - out[prev]) * (j - prev)) / (i - prev)
    }
    prev = i
  }
  return out
}

/** Median einer Zahlenfolge */
function median(v: ArrayLike<number>): number {
  const s = Array.from(v).sort((a, b) => a - b)
  return s.length ? s[s.length >> 1] : 0
}

/** Kurve in Halbtönen relativ zu `ref` Hz (Standard: Median der Silbe), auf `n` gleichmäßige Punkte gebracht */
export function toContour(hz: Float64Array, ref = median(hz), n = CONTOUR_POINTS): number[] {
  const st = Array.from(hz, (v) => semitones(v, ref))
  if (st.length === 1) return Array(n).fill(st[0])
  return Array.from({ length: n }, (_, i) => {
    const x = (i * (st.length - 1)) / (n - 1)
    const a = Math.floor(x)
    const b = Math.min(st.length - 1, a + 1)
    return st[a] + (st[b] - st[a]) * (x - a)
  })
}

/** Zahl lauter, aber stimmloser Messpunkte direkt nach `end` (Knarren am Silbenende) */
export function creakAfter(track: Pick<PitchTrack, 'f0' | 'rms' | 'gate'>, end: number): number {
  let k = 0
  while (end + k < track.f0.length && !track.f0[end + k] && track.rms[end + k] >= track.gate) k++
  return k
}

export interface ToneFeatures {
  /** Lage des Tiefpunkts, 0 = Anfang, 1 = Ende */
  minPos: number
  /** Fall vom höchsten Punkt davor bis zum Tiefpunkt (Halbtöne) */
  fall: number
  /** Anstieg vom Tiefpunkt bis zum Ende (Halbtöne) */
  rise: number
  /** Spannweite (Halbtöne) */
  range: number
  /** Ende minus Anfang (Halbtöne) */
  change: number
}

export function toneFeatures(c: readonly number[]): ToneFeatures {
  const n = c.length
  let i = 1
  for (let j = 2; j < n - 1; j++) if (c[j] < c[i]) i = j
  const mn = c[i]
  const head = Math.max(...c.slice(0, i + 1))
  const avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
  const start = avg(c.slice(0, 3))
  const end = avg(c.slice(n - 3))
  return {
    minPos: i / (n - 1),
    fall: head - mn,
    rise: end - mn,
    range: Math.max(...c) - Math.min(...c),
    change: end - start,
  }
}

const sig = (x: number) => 1 / (1 + Math.exp(-x))

/**
 * Wie gut passt die Kurve zu jedem Ton (je 0–1, unabhängig voneinander). `creak`: Die Stimme endet im Knarren –
 * spricht für einen Fall am Ende (4. Ton), gegen den 1. Ton. `scale`: Faktor für alle Schwellen in Halbtönen (im
 * Wort kleiner, siehe WORD_SCALE).
 */
export function toneScores(c: readonly number[], creak = false, scale = 1): Record<Tone, number> {
  const { minPos, fall, rise, range, change } = toneFeatures(c)
  // Knarren am Ende: Die Stimme fällt weiter, als die Kurve zeigt
  const drop = -change + (creak ? 2.5 : 0)
  const k = scale
  return {
    1: sig((2.5 * k - range) * 2) * (creak ? 0.5 : 1),
    2: sig((rise - 3 * k) * 1.5) * sig(rise - 1.5 * fall) * sig((0.7 - minPos) * 10),
    3: sig((Math.min(fall, rise) - 2 * k) * 2) * sig((minPos - 0.2) * 12) * sig((0.9 - minPos) * 12) * sig(rise - 0.4 * fall),
    4: sig((drop - 3 * k) * 1.5) * sig((1.5 * k - rise) * 2),
  }
}

/** bester Ton */
export function bestTone(scores: Record<Tone, number>): Tone {
  return TONES.reduce((a, b) => (scores[b] > scores[a] ? b : a))
}

export type SyllableStatus = 'ok' | 'silent' | 'short'

export interface SyllableCheck {
  status: SyllableStatus
  /** Bereich der Silbe in Messpunkten */
  region?: [number, number]
  /** Kurve in Halbtönen relativ zum Median der Silbe */
  contour?: number[]
  /** Dauer der Silbe in Sekunden */
  duration?: number
  creak?: boolean
  scores?: Record<Tone, number>
  best?: Tone
}

/**
 * Kurzen, leisen Nachlauf nach einer Lücke abschneiden: Chinesische Silben enden stimmhaft; was nach dem Knarren am
 * Ende noch kurz aufklingt, trägt keinen Ton (oft mit halber Frequenz gemessen).
 */
export function dropWeakTail(track: Pick<PitchTrack, 'f0' | 'rms'>, [a, b]: [number, number]): [number, number] {
  let peak = 0
  for (let i = a; i < b; i++) peak = Math.max(peak, track.rms[i])
  let end = b
  for (;;) {
    let j = end
    while (j > a && !track.f0[j - 1]) j--
    let k = j
    while (k > a && track.f0[k - 1]) k--
    // [k, j) ist das letzte stimmhafte Stück, davor eine Lücke bis k
    let g = k
    while (g > a && !track.f0[g - 1]) g--
    if (g <= a || k - g < 4 || j - k >= 12) return [a, j]
    let e = 0
    for (let i = k; i < j; i++) e = Math.max(e, track.rms[i])
    if (e >= peak * 0.3) return [a, j]
    end = g
  }
}

/** Einsilber prüfen: Silbe finden, Kurve bilden, Töne bewerten */
export function checkSyllable(track: PitchTrack): SyllableCheck {
  const found = mainRegion(track.f0)
  if (!found) return { status: 'silent' }
  const region = dropWeakTail(track, found)
  const hz = cleanSyllable(track.f0, region[0], region[1])
  if (!hz) return { status: 'short', region }
  const contour = toContour(hz)
  const creak = creakAfter(track, region[1]) >= CREAK_TAIL
  const scores = toneScores(contour, creak)
  return { status: 'ok', region, contour, duration: hz.length * HOP, creak, scores, best: bestTone(scores) }
}

/**
 * Urteil für den Zielton: richtig, wenn er am besten passt oder fast so gut wie der beste (`margin`) – lieber einmal
 * zu großzügig als ein richtig gesprochenes Wort als falsch zu melden.
 */
export function acceptTone(scores: Record<Tone, number>, target: Tone, margin = ACCEPT_MARGIN): boolean {
  const best = Math.max(...TONES.map((t) => scores[t]))
  return scores[target] >= best - margin
}

/** Spielraum für acceptTone (Werte 0–1) */
export const ACCEPT_MARGIN = 0.15

/**
 * Ist der gemessene Ton eindeutig? Nur dann nennt die App ihn („klang wie der 2. Ton“); sonst beschreibt sie nur
 * die Bewegung der Stimme. Im Test lag die Benennung vor allem beim 3. Ton oft daneben.
 */
export function clearTone(scores: Record<Tone, number>): boolean {
  const sorted = TONES.map((t) => scores[t]).sort((a, b) => b - a)
  return sorted[0] >= 0.6 && sorted[0] - sorted[1] >= 0.35
}

export type Movement = 'flat' | 'rise' | 'fall' | 'dip'

/** Was die Stimme in der Silbe gemacht hat – direkt gemessen, darum verlässlicher als die Benennung eines Tons */
export function movement(c: readonly number[]): Movement {
  const { minPos, fall, rise, range, change } = toneFeatures(c)
  if (range < 2.5) return 'flat'
  if (fall >= 2 && rise >= 2 && minPos > 0.2 && minPos < 0.85) return 'dip'
  return change >= 0 ? 'rise' : 'fall'
}

// ---------------------------------------------------------------------------------------------------------------
// Zweisilbige Wörter (Versuch): Wort in zwei Silben teilen und jede Silbe im Zusammenhang bewerten.
//
// Teilung: Beginnt die zweite Silbe mit einem stimmlosen Laut (sh, x, t, k, f …), hat die Stimme dort eine Lücke –
// dann an der Lücke. Sonst (m, n, l, r, Vokal) an der leisesten Stelle in der Wortmitte.
// Bewertung: Form wie beim Einsilber, dazu die Höhe der Silben zueinander: Der 3. Ton vor einer anderen Silbe ist
// nur „halb“ (tief, fällt leicht, steigt nicht), am Wortende tief oder mit Anstieg; der 1. Ton liegt hoch.

/** Lücken bis zu dieser Länge (Messpunkte) gehören noch zum Wort */
const WORD_GAP = 30
/** kürzeste auswertbare Silbe im Wort (Messpunkte stimmhaft) */
const MIN_VOICED_IN_WORD = 5
/** Anteil, der für die Form an jedem Silbenrand wegfällt */
const TRIM = 0.2
/**
 * Im Wort bewegt sich die Stimme weniger als bei einer einzeln gesprochenen Silbe, bei vielen Sprechern (vor allem
 * tiefen Männerstimmen) deutlich weniger als bei Yue Tan, deren Aufnahmen die Schwellen geprägt haben. Darum gelten
 * im Wort alle Schwellen in Halbtönen mal diesem Faktor. Gemessen mit scripts/speech/eval-tones.ts an echten
 * Zweisilbern: Bei Männerstimmen von Lingua Libre wird die erste Silbe in 86 % statt 81 % der Fälle angenommen, bei
 * Tan mit auf 60 % gestauchtem Tonumfang in 97 % statt 93 %; bei Tan selbst bleibt es bei 98 %, und ein falscher Ton
 * auf der ersten Silbe fällt so oft auf wie vorher (92 %).
 */
export const WORD_SCALE = 0.7
/** am Wortende darf der 4. Ton so viel tiefer beginnen als der höchste Punkt der ersten Silbe (Halbtöne, vor WORD_SCALE) */
const T4_END = 5
/**
 * ab diesem Fall (Halbtöne, vor WORD_SCALE) ist die erste Silbe eines Worts eher ein 4. Ton als ein halber 3. Nur eine
 * Sicherung für sehr große Fälle: Gemessen (eval-tones.ts, Tan, Lingua Libre, gestauchter Tonumfang) brachte die
 * Regel bei kleineren Werten nichts, ab 4,2 Halbtönen kostete sie richtig gesprochene halbe 3. Töne.
 */
const BIG_FALL = 9

export interface WordSyllable {
  region: [number, number]
  /** Kurve in Halbtönen relativ zum Median des ganzen Worts */
  contour: number[]
  /** mittlere Höhe relativ zum Median des Worts */
  level: number
  scores: Record<Tone, number>
  best: Tone
}

export interface WordCheck {
  status: SyllableStatus
  region?: [number, number]
  syllables?: WordSyllable[]
}

/** Grenze zwischen erster und zweiter Silbe: [Ende Silbe 1, Anfang Silbe 2] */
export function splitTwo(track: Pick<PitchTrack, 'f0' | 'rms'>, [a, b]: [number, number]): [number, number] {
  const len = b - a
  let best: [number, number] | null = null
  let bestWeight = 0
  let i = a + Math.floor(len * 0.2)
  const until = a + Math.ceil(len * 0.85)
  while (i < until) {
    if (track.f0[i]) {
      i++
      continue
    }
    let j = i
    while (j < b && !track.f0[j]) j++
    const pos = ((i + j) / 2 - a) / len
    // längere Lücken nahe der Wortmitte gewinnen (Knarren am Silbenende liegt eher am Rand)
    const weight = (j - i) * (1 - 1.5 * Math.abs(pos - 0.5))
    if (j - i >= 3 && pos >= 0.25 && pos <= 0.8 && weight > bestWeight) {
      best = [i, j]
      bestWeight = weight
    }
    i = j
  }
  if (best) return best
  // keine Lücke: leiseste Stelle (über 5 Messpunkte geglättet) zwischen 30 und 70 %
  let m = a + Math.floor(len / 2)
  let low = Infinity
  for (let k = a + Math.floor(len * 0.3); k <= a + Math.ceil(len * 0.7); k++) {
    let e = 0
    let c = 0
    for (let q = k - 2; q <= k + 2; q++) {
      if (q >= a && q < b) {
        e += track.rms[q]
        c++
      }
    }
    if (c && e / c < low) {
      low = e / c
      m = k
    }
  }
  return [m, m]
}

/**
 * Zweisilbiges Wort messen: je Silbe Kurve und Punkte je Ton. `at`: Silbengrenze als Anteil am Wort (0–1) vorgeben,
 * statt sie an der Lücke oder leisesten Stelle zu suchen (splitTwo). Geht ein Nasal oder l in die nächste Silbe über,
 * liegt die gefundene Grenze manchmal zu spät (word-check.ts versucht dann weitere Grenzen).
 */
export function checkTwoSyllables(track: PitchTrack, at?: number): WordCheck {
  const found = mainRegion(track.f0, 0, track.f0.length, WORD_GAP)
  if (!found) return { status: 'silent' }
  const region = dropWeakTail(track, found)
  const m = at === undefined ? 0 : region[0] + Math.round((region[1] - region[0]) * at)
  const [end1, start2] = at === undefined ? splitTwo(track, region) : [m, m]
  const parts: [number, number][] = [
    [region[0], end1],
    [start2, region[1]],
  ]
  const hz = parts.map(([x, y]) => cleanSyllable(track.f0, x, y, MIN_VOICED_IN_WORD))
  if (hz.some((h) => !h)) return { status: 'short', region }
  const all = Float64Array.from(hz.flatMap((h) => Array.from(h!)))
  const ref = median(all)
  // für die Form die Ränder weglassen: Dort zieht der Nachbarlaut die Tonhöhe mit (Koartikulation)
  const inner = hz.map((h) => {
    const cut = Math.floor(h!.length * TRIM)
    return h!.length - 2 * cut >= 4 ? h!.slice(cut, h!.length - cut) : h!
  })
  const shapes = inner.map((h) => toContour(h))
  const rel = inner.map((h) => toContour(h, ref))
  const contours = hz.map((h) => toContour(h!, ref))
  const mean = (c: number[]) => c.reduce((s, v) => s + v, 0) / c.length
  const levels = rel.map(mean)
  const tops = rel.map((c) => Math.max(...c))
  const bottoms = rel.map((c) => Math.min(...c))
  const starts = rel.map((c) => mean(c.slice(0, 4)))
  const creak = creakAfter(track, region[1]) >= CREAK_TAIL
  const syllables = parts.map((p, i): WordSyllable => {
    const k = WORD_SCALE
    const scores = toneScores(shapes[i], i === 1 && creak, k)
    const o = 1 - i
    const { rise, change } = toneFeatures(shapes[i])
    const fallSize = -change
    /** wie weit die Silbe unter dem höchsten Punkt der anderen bleibt */
    const below = tops[o] - tops[i]
    /** wie viel tiefer ihr Tiefpunkt liegt als der der anderen */
    const deeper = bottoms[o] - bottoms[i]
    // 3. Ton im Wort: bleibt tief unter der anderen Silbe und steigt kaum („halber“ 3. Ton) …
    // (ein großer Fall ist kein halber 3. Ton, sondern ein 4.)
    const half = i === 0 ? sig((below - 2 * k) * 1.5) * sig((2 * k - rise) * 2) * sig((BIG_FALL * k - fallSize) * 1.5) : 0
    // … oder steigt am Wortende aus einer Tiefe, die die andere Silbe nicht erreicht
    const dip = i === 1 ? sig((rise - 2 * k) * 1.5) * sig((deeper - 3.5 * k) * 1.5) : 0
    scores[3] = Math.max(scores[3], half, dip)
    if (dip > 0.5) scores[2] *= 1 - dip
    // 4. Ton am Wortanfang beginnt oben – ein Fall von tief unten ist eher der halbe 3. Ton
    // (am Wortende liegt alles etwas tiefer: Die Stimme sinkt über das Wort)
    // Fällt die erste Silbe groß, zählt sie trotzdem als 4. Ton (z. B. wenn die zweite Silbe stark betont ist)
    scores[4] *= Math.max(sig(((i === 0 ? 2.5 : T4_END) * k - (tops[o] - starts[i])) * 1.5), i === 0 ? sig((fallSize - BIG_FALL * k) * 1.5) : 0)
    // 1. Ton liegt oben – deutlich unter der anderen Silbe spricht dagegen
    scores[1] *= sig((3 * k - (tops[o] - levels[i])) * 1.5)
    return { region: p, contour: contours[i], level: levels[i], scores, best: bestTone(scores) }
  })
  return { status: 'ok', region, syllables }
}

// ---------------------------------------------------------------------------------------------------------------
// Soll-Kurven für die Anzeige: idealisierte Tonverläufe nach Chao (1 = tief … 5 = hoch), nicht aus den
// Aufnahmen gemessen – die KI-Stimme spricht einzelne Silben mit sehr flachen Tönen, ihre Kurve wäre als Vorbild
// irreführend.
const CHAO_POINTS: Record<'alone' | 'first' | 'last', Record<Tone, number[]>> = {
  alone: { 1: [5, 5], 2: [3, 3, 5], 3: [2, 1, 1, 4], 4: [5, 1] },
  first: { 1: [5, 5], 2: [3, 5], 3: [2, 1, 1], 4: [5, 2] },
  last: { 1: [5, 5], 2: [3, 3, 5], 3: [2, 1, 1, 3], 4: [5, 1] },
}
/** Halbtöne je Chao-Stufe (Tonumfang einer Stimme etwa eine Oktave) */
const CHAO_STEP = 2.5

/**
 * Soll-Kurve einer Silbe in Halbtönen (Chao-Stufe 3 = 0), `n` Punkte. Lage: allein (Einsilber), erste oder letzte
 * Silbe eines Zweisilbers. Neutraler Ton (5): kurzer Punkt, Höhe nach dem Ton davor.
 */
export function targetCurve(tone: Tone | 5, place: 'alone' | 'first' | 'last', n = CONTOUR_POINTS, before?: Tone): number[] {
  const points = tone === 5 ? [neutralHeight(before), neutralHeight(before)] : CHAO_POINTS[place][tone]
  return Array.from({ length: n }, (_, i) => {
    const x = (i / (n - 1)) * (points.length - 1)
    const a = Math.floor(x)
    const b = Math.min(points.length - 1, a + 1)
    return (points[a] + (points[b] - points[a]) * (x - a) - 3) * CHAO_STEP
  })
}

/** Höhe des neutralen Tons nach dem Ton davor (nach 1.: 2, nach 2.: 3, nach 3.: 4, nach 4.: 1) */
function neutralHeight(before?: Tone): number {
  return before === 1 ? 2 : before === 2 ? 3 : before === 3 ? 4 : before === 4 ? 1 : 3
}

/** gesprochene Töne eines Wortschlüssels (Zahlen-Pinyin): 3. Ton vor 3. Ton wird zum 2. (你好 → 2, 3) */
export function spokenTones(numeric: string): (Tone | 5)[] {
  const tones = numeric
    .trim()
    .split(/\s+/)
    .map((s) => Number(s.match(/[1-5]$/)?.[0] ?? 5) as Tone | 5)
  for (let i = tones.length - 2; i >= 0; i--) if (tones[i] === 3 && tones[i + 1] === 3) tones[i] = 2
  return tones
}
