// Versuch „Sprechen“ (#/sprechen): Übungsliste und Auswertung einer Aufnahme. Reine Rechenlogik ohne Svelte-Zustand.
// Die Wörter stammen aus der geprüften HSK-1-Liste, die Sätze aus den Lernsätzen der Lektionen – der Versuch bringt
// keine neuen Inhalte mit.
import type { PathLesson } from '../content.ts'
import { HOP, medianF0, semitones, speechRange, trackPitch, type PitchTrack } from './pitch.ts'
import { checkWord, type WordCheck, type WordCheckOptions } from './word-check.ts'

export { tonesOfKey, type SyllableVerdict } from './word-check.ts'

export type TrialKind = 'one' | 'two' | 'sentence'

export interface TrialItem {
  kind: TrialKind
  /** Wortschlüssel (Wörter) oder Satz-ID */
  id: string
}

/** Einsilber: je Ton fünf, zuletzt das Paar 买/卖 (nur der Ton unterscheidet sie) */
const ONE = '书|shu1 来|lai2 好|hao3 是|shi4 喝|he1 茶|cha2 我|wo3 去|qu4 三|san1 人|ren2 水|shui3 大|da4 猫|mao1 钱|qian2 五|wu3 六|liu4 天|tian1 年|nian2 冷|leng3 爱|ai4 买|mai3 卖|mai4'
/** Zweisilber: verschiedene Tonpaare, zwei mit neutralem Ton */
const TWO =
  '你好|ni3 hao3 老师|lao3 shi1 明天|ming2 tian1 今天|jin1 tian1 米饭|mi3 fan4 电视|dian4 shi4 苹果|ping2 guo3 工作|gong1 zuo4 学校|xue2 xiao4 手机|shou3 ji1 时间|shi2 jian1 下午|xia4 wu3 谢谢|xie4 xie5 妈妈|ma1 ma5'

/** Schlüssel "好|hao3" bzw. "你好|ni3 hao3" aus der Liste oben (Leerzeichen trennen Wörter, nicht Silben) */
function keys(list: string): string[] {
  const out: string[] = []
  const re = /([^\s|]+)\|([a-z]+[1-5](?: [a-z]+[1-5])*)/g
  for (const m of list.matchAll(re)) out.push(`${m[1]}|${m[2]}`)
  return out
}

/** Wörter des Versuchs; Sätze kommen aus der gewählten Lektion (sentenceLessons) */
export const TRIAL_ITEMS: Record<Exclude<TrialKind, 'sentence'>, TrialItem[]> = {
  one: keys(ONE).map((id) => ({ kind: 'one', id })),
  two: keys(TWO).map((id) => ({ kind: 'two', id })),
}

export interface SentenceLesson {
  id: string
  /** „HSK 1 · 6. Freut mich!“ */
  label: string
  /** Lernsätze der Lektion */
  sentences: string[]
}

/** Lektionen mit Lernsätzen, in Pfad-Reihenfolge (Auswahl für „Sätze“) */
export function sentenceLessons(path: readonly Pick<PathLesson, 'id' | 'kind' | 'level' | 'number' | 'title' | 'sentences'>[]): SentenceLesson[] {
  return path
    .filter((l) => l.kind === 'neu' && l.sentences.length)
    .map((l) => ({ id: l.id, label: `HSK ${l.level} · ${l.number}. ${l.title}`, sentences: [...l.sentences] }))
}

export interface TakeAnalysis extends Omit<WordCheck, 'ok'> {
  track: PitchTrack
  /** Gesamturteil bei Wörtern (bei Sätzen kein Urteil) */
  ok?: boolean
  /** Ausschnitt zum Abspielen in Sekunden (Sprechbereich mit etwas Rand) */
  clip: [number, number]
  /** Lautstärke-Faktor für gleich laute Wiedergabe */
  gain: number
}

/** Lautstärke angleichen wie im übrigen App-Audio (audio.svelte.ts) */
const TARGET_RMS = 0.09
const PEAK_LIMIT = 0.95

/** Sprechbereich (Sekunden, mit Rand) und Lautstärke-Faktor einer Aufnahme */
export function clipAndGain(samples: Float32Array, sampleRate: number, track: PitchTrack): { clip: [number, number]; gain: number } {
  const range = speechRange(track)
  const dur = samples.length / sampleRate
  const clip: [number, number] = range
    ? [Math.max(0, track.times[range[0]] - 0.15), Math.min(dur, track.times[range[1]] + 0.25)]
    : [0, dur]
  let sum = 0
  let peak = 0
  const from = Math.floor(clip[0] * sampleRate)
  const to = Math.min(samples.length, Math.ceil(clip[1] * sampleRate))
  for (let i = from; i < to; i++) {
    sum += samples[i] * samples[i]
    peak = Math.max(peak, Math.abs(samples[i]))
  }
  const rms = Math.sqrt(sum / Math.max(1, to - from)) || 1
  return { clip, gain: Math.min(TARGET_RMS / rms, PEAK_LIMIT / (peak || 1), 30) }
}

/**
 * Aufnahme auswerten: Tonhöhe messen und – bei Wörtern – Ton, groben Laut und Behauchung prüfen (word-check.ts).
 * `options.templates`: Vorlagen für den Lautvergleich; ohne sie bleibt der Laut ungeprüft.
 */
export function analyseTake(
  samples: Float32Array,
  sampleRate: number,
  item: TrialItem,
  options: Omit<WordCheckOptions, 'track'> = {},
): TakeAnalysis {
  const track = trackPitch(samples, sampleRate)
  const { clip, gain } = clipAndGain(samples, sampleRate, track)
  if (item.kind === 'sentence') return { track, clip, gain, status: medianF0(track) ? 'ok' : 'silent', syllables: [] }
  return { track, clip, gain, ...checkWord(samples, sampleRate, item.id, { ...options, track }) }
}

/**
 * Tonhöhenverlauf über den ganzen Sprechbereich (für Sätze): Halbtöne relativ zum Median, Zeit 0–1; Lücken als
 * null. `points` gleichmäßig verteilte Werte.
 */
export function utteranceCurve(track: PitchTrack, points = 120): (number | null)[] {
  const range = speechRange(track)
  const ref = medianF0(track)
  if (!range || !ref) return []
  const [a, b] = range
  const out: (number | null)[] = []
  for (let i = 0; i < points; i++) {
    const k = Math.round(a + ((b - a) * i) / (points - 1))
    const f = track.f0[k]
    out.push(f ? semitones(f, ref) : null)
  }
  return out
}

/** Dauer des Sprechbereichs in Sekunden (für die Höchstdauer der Aufnahme bei Sätzen) */
export function speechDuration(track: PitchTrack): number {
  const r = speechRange(track)
  return r ? (r[1] - r[0] + 1) * HOP : 0
}
