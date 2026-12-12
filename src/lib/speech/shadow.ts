// Ganze Sätze nachsprechen (Versuch): Die eigene Aufnahme wird zeitlich auf die Vorlage gelegt, dann vergleicht die
// App je Wort die Satzmelodie und grob den Klang. Ohne KI, ohne Netz, reine Rechenlogik.
//
// Verfahren:
// 1. Klangmerkmale (MFCC wie beim Lautvergleich, sound.ts) beider Aufnahmen, je Sprecher auf Mittelwert 0 und
//    Streuung 1 gebracht; die eigene Aufnahme mit der Verzerrung der Frequenzachse, die am besten zur Vorlage passt
//    (tiefe und hohe Stimmen).
// 2. Dynamische Zeitverzerrung (DTW) mit Rückverfolgung: Für jeden Messpunkt der Vorlage ist bekannt, welche Stelle der
//    eigenen Aufnahme zu ihm passt.
// 3. Die Wortzeiten der Vorlage (aus der Vertonung, `t` im Audio-Index) werden so auf die eigene Aufnahme übertragen.
// 4. Je Wort: Tonhöhe in Halbtönen um die eigene Stimmlage, eigene Spannweite auf die der Vorlage gebracht, und mit der
//    Vorlage an denselben Stellen verglichen. Verglichen wird mit der gesprochenen Vorlage, nicht mit idealen Tönen:
//    Tonänderungen (你好 ní hǎo, 一, 不) und neutrale Töne stecken schon in ihr.
//
// Grenzen (bewusst): kein Urteil über den Ton einer einzelnen Silbe im Satzfluss und keine feinen Laute; ein Wort, das
// ganz anders klingt oder fehlt, fällt nur grob auf. Messwerte: scripts/speech/eval-shadow.ts.
import { F0_MIN, HOP, trackPitch, type PitchTrack } from './pitch.ts'
import { DIM, WARPS, levelRange, mfcc, spectra, type Features, type Spectra } from './sound.ts'

/** Länge eines Merkmals-Messpunkts in Sekunden (mfcc mittelt je zwei 10-ms-Fenster) */
const FRAME = 0.02
/** Mitte des ersten Spektral-Fensters (25 ms) und halber Abstand der gemittelten Paare */
const FRAME_OFFSET = 0.0125 + 0.005

/** so weit darf der Weg der Zeitverzerrung von der Diagonale abweichen (Anteil der längeren Aufnahme) */
export const BAND = 0.4

// Schwellen, gemessen mit scripts/speech/eval-shadow.ts (Vorlage Frauenstimme, gesprochen von der Männerstimme, 140
// HSK-1-Sätze). Sie sind bewusst grob: Im Satzfluss weicht schon eine richtige Aussprache je Wort um 1–3 Halbtöne von
// der Vorlage ab, so viel wie ein falscher Ton in einem kurzen Wort. Gewählt so, dass ein richtig gesprochenes Wort nur
// in rund 3 % der Fälle auffällt.

/** Melodie: Drittel des Worts weichen untereinander so weit (Halbtöne) ab – die Bewegung ist anders */
export const SHAPE_OFF = 3
/** … oder ein Drittel liegt so weit von der Höhe der Nachbarwörter weg */
export const LOCAL_OFF = 6
/** … oder das ganze Wort liegt gegenüber den Nachbarwörtern so viel höher oder tiefer als in der Vorlage */
export const LEVEL_OFF = 5
/** Klang eines Worts gilt als deutlich anders: Abstand über diesem Anteil des Zufallsabstands … */
export const SOUND_OFF = 0.9
/** … und so viel weiter als im Mittel des Satzes */
export const SOUND_REL = 1.2
/** Mittlerer Klangabstand des ganzen Satzes, ab dem es wie ein anderer Satz klingt (richtig bis 0,75, anders ab 0,79) */
export const OTHER_SENTENCE = 0.8
/** … und um so viel mehr als die übrigen Wörter im Mittel (Median) */
export const OUTLIER = 1.8
/** so wenig eigene Zeit (Anteil der Vorlage) bekommt ein Wort, das vermutlich fehlt */
export const SQUEEZED = 0.25
/** so viel des Worts muss bei beiden stimmhaft sein, damit die Melodie beurteilt wird */
const MIN_VOICED = 0.35
/** Rand jedes Worts, der für die Melodie nicht zählt (Übergänge zum Nachbarwort verschmieren in der Ausrichtung) */
const EDGE = 0.15
/**
 * Die eigene Spannweite (10.–90. Perzentil in Halbtönen) wird auf die der Vorlage gebracht, höchstens um diese Faktoren:
 * Stimmen bewegen sich verschieden weit (die KI-Frauenstimme etwa 6, die KI-Männerstimme etwa 11 Halbtöne im Satz).
 */
const SCALE_MIN = 0.4
const SCALE_MAX = 2.5
/** Eigene Melodie gilt als flach, wenn sie sich weniger als so viel wie die Vorlage bewegt (nur ein Hinweis) */
export const FLAT = 0.55

export interface ShadowWord {
  /** Zeitraum in der Vorlage (s) */
  ref: [number, number]
  /** übertragener Zeitraum in der eigenen Aufnahme (s) */
  own: [number, number]
}

export type WordVerdict = 'ok' | 'melody' | 'sound' | 'missing' | 'unclear'

export interface WordResult {
  verdict: WordVerdict
  /** größte Abweichung eines Drittels von der Bewegung der Vorlage in Halbtönen (undefined: zu wenig Stimme) */
  shape?: number
  /** größte Abweichung eines Drittels von der Höhe der Nachbarwörter */
  local?: number
  /** Höhe gegenüber den Nachbarwörtern, verglichen mit der Vorlage (Halbtöne, + = höher) */
  level?: number
  /** Klangabstand im Verhältnis zu zufälligen Paaren (0 = gleich, 1 = wie Zufall) */
  sound: number
  /** Anteil eigener Zeit an der Zeit der Vorlage */
  stretch: number
  /** Bewegung der Vorlage und der eigenen Stimme (nur bei 'melody') */
  refMove?: Move
  ownMove?: Move
}

/** grobe Bewegung der Stimme in einem Wort */
export type Move = 'rise' | 'fall' | 'dip' | 'peak' | 'high' | 'low' | 'level'

export interface ShadowResult {
  /** 'other': klang insgesamt nach einem anderen Satz (dann keine Urteile je Wort) */
  status: 'ok' | 'silent' | 'short' | 'other'
  words: WordResult[]
  /** übertragene Wortzeiten */
  spans: ShadowWord[]
  /** eigene Sprechdauer im Verhältnis zur Vorlage */
  tempo: number
  /** gewählte Verzerrung der Frequenzachse */
  warp: number
  /** Kurven auf der Zeitachse der Vorlage (Halbtöne um die Stimmlage, null = keine Stimme), je 10 ms */
  refCurve: (number | null)[]
  ownCurve: (number | null)[]
  /** Startzeit der Kurven in der Vorlage (s) */
  curveStart: number
  /** mittlerer Klangabstand des Satzes (Anteil des Zufallsabstands) */
  sound: number
  /** eigene Melodie deutlich flacher als die Vorlage */
  flat: boolean
}

export interface Recording {
  samples: Float32Array
  sampleRate: number
  /** schon gemessene Tonhöhe */
  track?: PitchTrack
}

interface Prepared {
  track: PitchTrack
  spec: Spectra
  range: [number, number]
}

/**
 * Sprechbereich eines Satzes (Messpunkte von–bis): vom ersten bis zum letzten Abschnitt über dem Pegeltor, auch über
 * Pausen hinweg (anders als speechFrames in sound.ts, das für einzelne Wörter nur den Hauptabschnitt nimmt). Kurze
 * Knackser (unter 40 ms) am Rand zählen nicht.
 */
export function sentenceFrames(db: Float32Array): [number, number] | null {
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
    if (j - i >= 4) segs.push([i, j])
    i = j
  }
  if (!segs.length) return null
  const [a, b] = [segs[0][0], segs[segs.length - 1][1]]
  return b - a >= 10 ? [a, b] : null
}

function prepare(r: Recording): Prepared | null {
  const spec = spectra(r.samples, r.sampleRate)
  const range = sentenceFrames(spec.db)
  if (!range) return null
  return { track: r.track ?? trackPitch(r.samples, r.sampleRate), spec, range }
}

/** Merkmale je Koeffizient auf Mittelwert 0 und Streuung 1 (gleicht Sprecher und Mikrofon grob an) */
export function normalise(f: Features): Features {
  const out = new Float32Array(f.data.length)
  for (let c = 0; c < DIM; c++) {
    let s = 0
    let q = 0
    for (let i = 0; i < f.n; i++) s += f.data[i * DIM + c]
    const m = s / Math.max(1, f.n)
    for (let i = 0; i < f.n; i++) q += (f.data[i * DIM + c] - m) ** 2
    const sd = Math.sqrt(q / Math.max(1, f.n)) || 1
    for (let i = 0; i < f.n; i++) out[i * DIM + c] = (f.data[i * DIM + c] - m) / sd
  }
  return { data: out, n: f.n }
}

const dist = (a: Features, i: number, b: Features, j: number) => {
  let d = 0
  for (let c = 0; c < DIM; c++) {
    const x = a.data[i * DIM + c] - b.data[j * DIM + c]
    d += x * x
  }
  return Math.sqrt(d)
}

export interface Alignment {
  /** je Messpunkt von a: mittlerer passender Messpunkt von b */
  map: Float64Array
  /** je Messpunkt von a: Abstand zum passenden Messpunkt von b */
  local: Float64Array
  /** mittlerer Abstand je Schritt */
  cost: number
}

/** DTW mit Rückverfolgung (Schritte diagonal ×2, waagrecht und senkrecht ×1), im Band um die Diagonale */
export function align(a: Features, b: Features, band = BAND): Alignment | null {
  const n = a.n
  const m = b.n
  if (n < 2 || m < 2) return null
  const w = Math.ceil(band * Math.max(n, m)) + 1
  const INF = 1e30
  const D = new Float64Array(n * m).fill(INF)
  for (let i = 0; i < n; i++) {
    const c = (i * (m - 1)) / (n - 1)
    const lo = Math.max(0, Math.floor(c - w))
    const hi = Math.min(m - 1, Math.ceil(c + w))
    for (let j = lo; j <= hi; j++) {
      const d = dist(a, i, b, j)
      if (!i && !j) {
        D[0] = d
        continue
      }
      let best = INF
      if (i && j) best = D[(i - 1) * m + j - 1] + 2 * d
      if (i) best = Math.min(best, D[(i - 1) * m + j] + d)
      if (j) best = Math.min(best, D[i * m + j - 1] + d)
      D[i * m + j] = best
    }
  }
  if (D[n * m - 1] >= INF) return null
  // Rückverfolgung
  const sum = new Float64Array(n)
  const cnt = new Float64Array(n)
  const local = new Float64Array(n)
  let i = n - 1
  let j = m - 1
  for (;;) {
    sum[i] += j
    cnt[i]++
    const d = dist(a, i, b, j)
    local[i] = cnt[i] === 1 ? d : Math.min(local[i], d)
    if (!i && !j) break
    const diag = i && j ? D[(i - 1) * m + j - 1] : INF
    const up = i ? D[(i - 1) * m + j] : INF
    const left = j ? D[i * m + j - 1] : INF
    if (diag <= up && diag <= left) {
      i--
      j--
    } else if (up <= left) i--
    else j--
  }
  const map = new Float64Array(n)
  for (let k = 0; k < n; k++) map[k] = sum[k] / cnt[k]
  return { map, local, cost: D[n * m - 1] / (n + m) }
}

/** mittlerer Abstand zufälliger Paare (Maßstab für „klingt anders“), fester Zufall für gleiche Ergebnisse */
export function chanceDistance(a: Features, b: Features): number {
  let seed = 7
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
  let s = 0
  const N = 400
  for (let k = 0; k < N; k++) s += dist(a, Math.floor(rnd() * a.n), b, Math.floor(rnd() * b.n))
  return s / N
}

/** Halbtöne einer Tonhöhenkurve um die Stimmlage (Median), dazu die Spannweite (10.–90. Perzentil) */
function curveOf(track: PitchTrack, from: number, to: number): { st: (number | null)[]; spread: number } {
  const hz: number[] = []
  for (let i = from; i < to; i++) if (track.f0[i] >= F0_MIN) hz.push(track.f0[i])
  if (hz.length < 5) return { st: [], spread: 0 }
  const sorted = [...hz].sort((x, y) => x - y)
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]
  const ref = q(0.5)
  const st: (number | null)[] = []
  for (let i = from; i < to; i++) st.push(track.f0[i] >= F0_MIN ? 12 * Math.log2(track.f0[i] / ref) : null)
  return { st, spread: 12 * Math.log2(q(0.9) / q(0.1)) }
}

function median(v: number[]): number {
  const s = [...v].sort((x, y) => x - y)
  const n = s.length
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2
}

/** Tonhöhe einer ganzen Aufnahme in Halbtönen um die Stimmlage (für die Anzeige der Vorlage vor dem Nachsprechen) */
export function pitchCurve(track: PitchTrack): {
  values: (number | null)[]
  start: number
} {
  return {
    values: curveOf(track, 0, track.f0.length).st,
    start: track.times[0] ?? 0,
  }
}

/** Index des Tonhöhen-Messpunkts zu einer Zeit */
const pitchIndex = (track: PitchTrack, t: number) => Math.max(0, Math.min(track.f0.length - 1, Math.round((t - (track.times[0] ?? 0)) / HOP)))

/** Zeit eines Merkmals-Messpunkts */
const frameTime = (p: Prepared, k: number) => (p.range[0] + 2 * k) * 0.01 + FRAME_OFFSET

/** grobe Bewegung einer Kurve (Halbtöne um die Stimmlage des Satzes) */
export function moveOf(v: readonly number[]): Move {
  const n = v.length
  if (n < 3) return 'level'
  const third = Math.max(1, Math.floor(n / 3))
  const avg = (a: number, b: number) => v.slice(a, b).reduce((s, x) => s + x, 0) / Math.max(1, b - a)
  const [s, mid, e] = [avg(0, third), avg(third, n - third), avg(n - third, n)]
  const lo = Math.min(...v)
  const hi = Math.max(...v)
  if (mid < s - 1.5 && mid < e - 1.5) return 'dip'
  if (mid > s + 1.5 && mid > e + 1.5) return 'peak'
  if (e - s >= 2) return 'rise'
  if (s - e >= 2) return 'fall'
  const m = avg(0, n)
  if (hi - lo < 3 && m >= 2) return 'high'
  if (hi - lo < 3 && m <= -2) return 'low'
  return 'level'
}

/**
 * Eigene Aufnahme eines Satzes mit der Vorlage vergleichen. `words`: Wortzeiten der Vorlage in Sekunden (aus `t` im
 * Audio-Index, dort in ms).
 */
export function compareSentence(reference: Recording, own: Recording, words: readonly [number, number][]): ShadowResult {
  const empty = (status: ShadowResult['status']): ShadowResult => ({
    status,
    words: [],
    spans: [],
    tempo: 0,
    warp: 1,
    refCurve: [],
    ownCurve: [],
    curveStart: 0,
    sound: 1,
    flat: false,
  })
  const R = prepare(reference)
  const O = prepare(own)
  if (!R) return empty('silent')
  if (!O) return empty('silent')
  const refDur = (R.range[1] - R.range[0]) * 0.01
  const ownDur = (O.range[1] - O.range[0]) * 0.01
  if (ownDur < Math.min(0.5, refDur * 0.3)) return empty('short')

  const a = normalise(mfcc(R.spec, R.range))
  // Verzerrung der Frequenzachse wählen: die mit dem kleinsten Abstand (grob, jede zweite)
  let best: { al: Alignment; b: Features; warp: number } | null = null
  for (const warp of WARPS) {
    const b = normalise(mfcc(O.spec, O.range, warp))
    const al = align(a, b)
    if (al && (!best || al.cost < best.al.cost)) best = { al, b, warp }
  }
  if (!best) return empty('short')
  const { al, b, warp } = best
  const chance = chanceDistance(a, b) || 1

  // eigene Zeit zu jeder Zeit der Vorlage (linear zwischen den Messpunkten)
  const ownAt = (t: number) => {
    const k = (t - FRAME_OFFSET) / FRAME - R.range[0] / 2
    const k0 = Math.max(0, Math.min(a.n - 1, Math.floor(k)))
    const k1 = Math.min(a.n - 1, k0 + 1)
    const f = Math.max(0, Math.min(1, k - k0))
    const j = al.map[k0] * (1 - f) + al.map[k1] * f
    return frameTime(O, j)
  }

  // Kurven: Vorlage im Sprechbereich, eigene Stimme auf die Zeit der Vorlage gelegt
  const r0 = pitchIndex(R.track, frameTime(R, 0))
  const r1 = pitchIndex(R.track, frameTime(R, a.n - 1)) + 1
  const refC = curveOf(R.track, r0, r1)
  const o0 = pitchIndex(O.track, frameTime(O, 0))
  const o1 = pitchIndex(O.track, frameTime(O, b.n - 1)) + 1
  const ownC = curveOf(O.track, o0, o1)
  const scale = refC.spread && ownC.spread ? Math.max(SCALE_MIN, Math.min(SCALE_MAX, refC.spread / ownC.spread)) : 1
  const refCurve = refC.st
  const ownCurve: (number | null)[] = refCurve.map((_, k) => {
    if (!ownC.st.length) return null
    const t = R.track.times[r0 + k]
    const v = ownC.st[pitchIndex(O.track, ownAt(t)) - o0]
    return v === null || v === undefined ? null : v * scale
  })

  const spans: ShadowWord[] = words.map(([s, e]) => ({
    ref: [s, e],
    own: [ownAt(s), ownAt(e)],
  }))
  /** Kurvenpaare (Vorlage, eigene) eines Worts ohne den Rand `edge` */
  const pairsOf = ([s, e]: readonly [number, number], edge: number) => {
    const p0 = pitchIndex(R.track, s) - r0
    const p1 = pitchIndex(R.track, e) - r0
    const cut = Math.floor((p1 - p0) * edge)
    const out: [number, number][] = []
    let voiced = 0
    for (let k = Math.max(0, p0 + cut); k < Math.min(refCurve.length, p1 - cut); k++) {
      const r = refCurve[k]
      const o = ownCurve[k]
      if (r !== null) voiced++
      if (r !== null && o !== null) out.push([r, o])
    }
    return { pairs: out, voiced }
  }
  /** Höhe der eigenen Stimme gegenüber der Vorlage in einem Wort (Median der Unterschiede), null ohne Stimme */
  const levelOf = (w: readonly [number, number]) => {
    const { pairs } = pairsOf(w, 0.1)
    return pairs.length >= 3 ? median(pairs.map(([r, o]) => o - r)) : null
  }
  const levels = words.map(levelOf)
  const sounds = words.map(([s, e]) => {
    // Klang: mittlerer Abstand der passenden Messpunkte
    const k0 = Math.max(0, Math.round((s - FRAME_OFFSET) / FRAME - R.range[0] / 2))
    const k1 = Math.min(a.n, Math.round((e - FRAME_OFFSET) / FRAME - R.range[0] / 2))
    let ds = 0
    let dn = 0
    for (let k = k0; k < k1; k++) {
      ds += al.local[k]
      dn++
    }
    return dn ? ds / dn / chance : 1
  })
  const sentenceSound = sounds.length ? sounds.reduce((x, y) => x + y, 0) / sounds.length : 1
  const results: WordResult[] = words.map(([s, e], w) => {
    const sound = sounds[w]
    const stretch = (spans[w].own[1] - spans[w].own[0]) / Math.max(0.01, e - s)
    const res: WordResult = { verdict: 'ok', sound, stretch }
    if (stretch < SQUEEZED && e - s > 0.12) res.verdict = 'missing'
    else if (sound > SOUND_OFF && sound > SOUND_REL * sentenceSound) res.verdict = 'sound'
    // Melodie in Dritteln, bezogen auf die Höhe der Nachbarwörter (gleicht das Absinken im Satz aus)
    const { pairs, voiced } = pairsOf(words[w], EDGE)
    if (voiced >= 4 && pairs.length >= Math.max(4, voiced * MIN_VOICED)) {
      const own = median(pairs.map(([r, o]) => o - r))
      const near = [levels[w - 1], levels[w + 1]].filter((v): v is number => v !== null && v !== undefined)
      const base = near.length ? near.reduce((x, y) => x + y, 0) / near.length : own
      const t = Math.max(1, Math.floor(pairs.length / 3))
      const third = (from: number, to: number, i: 0 | 1) => {
        const part = pairs.slice(from, to).length ? pairs.slice(from, to) : pairs
        return part.reduce((x, p) => x + p[i], 0) / part.length
      }
      const cuts: [number, number][] = [
        [0, t],
        [t, pairs.length - t],
        [pairs.length - t, pairs.length],
      ]
      const d = cuts.map(([x, y]) => third(x, y, 1) - third(x, y, 0))
      const m = (d[0] + d[1] + d[2]) / 3
      res.shape = Math.max(...d.map((v) => Math.abs(v - m)))
      res.local = Math.max(...d.map((v) => Math.abs(v - base)))
      res.level = own - base
      res.refMove = moveOf(pairs.map(([r]) => r))
      res.ownMove = moveOf(pairs.map(([, o]) => o - base))
    } else if (res.verdict === 'ok') res.verdict = 'unclear'
    return res
  })
  // Melodie: nur Wörter, die über den Schwellen liegen und deutlich mehr abweichen als die übrigen Wörter des Satzes.
  // Wie weit eine richtige Aussprache von der Vorlage abweicht, hängt stark von den beiden Stimmen ab (gemessen: die
  // KI-Frauenstimme gegen die Männerstimme als Vorlage weicht überall weit ab); so fällt nur auf, was heraussticht.
  const devs = results.map((r) =>
    r.shape === undefined ? null : Math.max(r.shape / SHAPE_OFF, r.local! / LOCAL_OFF, Math.abs(r.level!) / LEVEL_OFF),
  )
  results.forEach((r, i) => {
    const d = devs[i]
    const rest = devs.filter((v, j): v is number => j !== i && v !== null)
    if (r.verdict === 'ok' && d !== null && d > 1 && (!rest.length || d > OUTLIER * median(rest))) r.verdict = 'melody'
    if (r.verdict !== 'melody') {
      delete r.refMove
      delete r.ownMove
    }
  })
  return {
    status: sentenceSound > OTHER_SENTENCE ? 'other' : 'ok',
    words: results,
    spans,
    tempo: ownDur / Math.max(0.1, refDur),
    warp,
    refCurve,
    ownCurve,
    curveStart: R.track.times[r0] ?? 0,
    sound: sentenceSound,
    flat: !!refC.spread && ownC.spread < FLAT * refC.spread,
  }
}
