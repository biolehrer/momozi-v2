// Versuch „Sprechen“ (#/sprechen): Übungsliste und Auswertung einer Aufnahme. Reine Rechenlogik ohne Svelte-Zustand.
// Die Wörter stammen aus der geprüften HSK-1-Liste, die Sätze aus den geprüften Lernsätzen – der Versuch bringt
// keine neuen Inhalte mit.
import { HOP, medianF0, semitones, speechRange, trackPitch, type PitchTrack } from './pitch.ts'
import { acceptTone, checkSyllable, checkTwoSyllables, clearTone, movement, spokenTones, type Movement, type Tone } from './tone-check.ts'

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
const SENTENCES = ['h1-l01-s01', 'h1-l03-s01', 'h1-l03-s02', 'h1-l03-s03', 'h1-l02-s05', 'h1-l02-s03']

/** Schlüssel "好|hao3" bzw. "你好|ni3 hao3" aus der Liste oben (Leerzeichen trennen Wörter, nicht Silben) */
function keys(list: string): string[] {
  const out: string[] = []
  const re = /([^\s|]+)\|([a-z]+[1-5](?: [a-z]+[1-5])*)/g
  for (const m of list.matchAll(re)) out.push(`${m[1]}|${m[2]}`)
  return out
}

export const TRIAL_ITEMS: Record<TrialKind, TrialItem[]> = {
  one: keys(ONE).map((id) => ({ kind: 'one', id })),
  two: keys(TWO).map((id) => ({ kind: 'two', id })),
  sentence: SENTENCES.map((id) => ({ kind: 'sentence', id })),
}

/** gesprochene Töne eines Wortschlüssels */
export function tonesOfKey(key: string): (Tone | 5)[] {
  return spokenTones(key.split('|')[1] ?? '')
}

export interface SyllableVerdict {
  /** Zielton (5 = neutral, wird nicht bewertet) */
  target: Tone | 5
  /** gemessen am ehesten */
  heard?: Tone
  /** `heard` ist eindeutig (nur dann nennt die App den Ton) */
  clear?: boolean
  /** was die Stimme gemacht hat */
  movement?: Movement
  /** Ton passt (undefined: nicht bewertet) */
  ok?: boolean
  /** Messpunkte der Silbe */
  region: [number, number]
  /** Kurve in Halbtönen (Einsilber: relativ zur Silbe, Zweisilber: relativ zum Wort) */
  contour: number[]
}

export interface TakeAnalysis {
  track: PitchTrack
  /** 'ok' | 'silent' (keine Stimme) | 'short' (zu kurz für den Ton) */
  status: 'ok' | 'silent' | 'short'
  /** je Silbe (nur Wörter) */
  syllables: SyllableVerdict[]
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

/** Aufnahme auswerten: Tonhöhe messen und – bei Wörtern – jede Silbe gegen ihren Zielton prüfen */
export function analyseTake(samples: Float32Array, sampleRate: number, item: TrialItem): TakeAnalysis {
  const track = trackPitch(samples, sampleRate)
  const { clip, gain } = clipAndGain(samples, sampleRate, track)
  const base = { track, clip, gain }
  if (item.kind === 'sentence') return { ...base, status: medianF0(track) ? 'ok' : 'silent', syllables: [] }
  const tones = tonesOfKey(item.id)
  if (item.kind === 'one') {
    const r = checkSyllable(track)
    if (r.status !== 'ok') return { ...base, status: r.status, syllables: [] }
    const target = tones[0]
    const ok = target === 5 ? undefined : acceptTone(r.scores!, target)
    const syllable = { target, heard: r.best, clear: clearTone(r.scores!), movement: movement(r.contour!), ok }
    return { ...base, status: 'ok', syllables: [{ ...syllable, region: r.region!, contour: r.contour! }] }
  }
  const r = checkTwoSyllables(track)
  if (r.status !== 'ok') return { ...base, status: r.status, syllables: [] }
  return {
    ...base,
    status: 'ok',
    syllables: r.syllables!.map((s, i) => {
      const target = tones[i] ?? 5
      return {
        target,
        heard: target === 5 ? undefined : s.best,
        clear: target === 5 ? undefined : clearTone(s.scores),
        movement: movement(s.contour),
        ok: target === 5 ? undefined : acceptTone(s.scores, target),
        region: s.region,
        contour: s.contour,
      }
    }),
  }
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
