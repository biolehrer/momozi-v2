// Bereich „Töne“: die vier Töne und der neutrale Ton zum Anhören, Tonpaare, Tonänderungen und eine Hörübung.
// Inhalte in content/toene.json (Prüfung: scripts/content/tone-rules.ts). Reine Rechenlogik ohne Svelte-Zustand.
import type { Reviewed } from './content.ts'
import { splitNumeric } from './pinyin.ts'
import { shuffle, type Rng } from './rng.ts'

export type ToneNumber = 1 | 2 | 3 | 4 | 5

export interface ToneInfo {
  tone: ToneNumber
  title: string
  /** Tonzeichen am Beispiel a: ā á ǎ à a */
  mark: string
  text: string
  /** Beispielwörter (Wortschlüssel) zum Anhören */
  examples: string[]
}

/** Wörter, die sich nur im Ton unterscheiden (买 mǎi / 卖 mài) */
export interface ToneContrast {
  words: string[]
}

/** Tonänderung mit Erklärung und Beispielwörtern, deren Aufnahme die Änderung mitspricht */
export interface ToneRule {
  title: string
  text: string
  examples?: string[]
}

export interface ToneFile {
  reviewed?: Reviewed
  intro: string[]
  tones: ToneInfo[]
  /** wo das Tonzeichen steht */
  marks?: string[]
  pitfalls?: string[]
  contrasts: ToneContrast[]
  rules: ToneRule[]
  /** einsilbige Wörter im 1. bis 4. Ton für die Hörübung */
  practice: string[]
}

/** Silben eines Wortschlüssels: "你好|ni3 hao3" → ["ni3", "hao3"] */
export function syllablesOfKey(key: string): string[] {
  return splitNumeric(key.split('|')[1] ?? '')
}

/** Ton einer Zahlensilbe ("hao3" → 3, "men5" → 5), ohne Tonziffer null */
export function toneOfSyllable(syl: string): ToneNumber | null {
  const m = syl.match(/([1-5])$/)
  return m ? (Number(m[1]) as ToneNumber) : null
}

/** Silbe ohne Ton, ü statt v: "hao3" → "hao", "lv4" → "lü" */
export function toneless(syl: string): string {
  return syl.replace(/[1-5]$/, '').replace(/v/g, 'ü')
}

/** Ton eines einsilbigen Wortes, sonst null */
export function singleTone(key: string): ToneNumber | null {
  const s = syllablesOfKey(key)
  return s.length === 1 ? toneOfSyllable(s[0]) : null
}

/**
 * Eine Runde der Hörübung: bis zu n einsilbige Wörter im 1. bis 4. Ton, die Töne möglichst gleich oft (reihum je
 * Ton gezogen), dann gemischt. `usable` lässt z. B. nur Wörter mit Aufnahme zu.
 */
export function toneRound(pool: readonly string[], n: number, rng: Rng, usable: (key: string) => boolean = () => true): string[] {
  const byTone = new Map<number, string[]>()
  for (const k of new Set(pool)) {
    const t = singleTone(k)
    if (!t || t === 5 || !usable(k)) continue
    byTone.set(t, [...(byTone.get(t) ?? []), k])
  }
  const queues = [...byTone.keys()].sort().map((t) => shuffle(byTone.get(t)!, rng))
  const out: string[] = []
  while (out.length < n && queues.some((q) => q.length)) {
    for (const q of shuffle(queues, rng)) {
      const k = q.shift()
      if (k && out.length < n) out.push(k)
    }
  }
  return shuffle(out, rng)
}

/**
 * Tonverlauf als SVG-Pfad im Feld 48 × 32, Tonhöhe 5 oben und 1 unten (Tonziffern nach Chao: 55, 35, 214, 51).
 * Der neutrale Ton hat keinen Verlauf, nur einen kurzen Punkt (leer).
 */
export function contourPath(tone: ToneNumber): string {
  switch (tone) {
    case 1:
      return 'M6 6 L42 6'
    case 2:
      return 'M6 17 L42 6'
    case 3:
      return 'M6 22 Q20 37 42 11'
    case 4:
      return 'M6 6 L42 28'
    default:
      return ''
  }
}

/** so kurz läuft der Punkt mindestens über die Kurve (s), auch wenn die Stimme kürzer ist */
export const MOTION_MIN = 0.25

/**
 * Punkt auf der Tonkurve beim Abspielen (components/tones/ToneContour.svelte, SVG animateMotion): Er wartet am Anfang
 * der Kurve, bis die Stimme einsetzt (`delay`), und läuft dann gleichmäßig bis zum Ende, solange sie klingt (`dur`).
 */
export function contourMotion(delay: number, dur: number): { dur: number; keyTimes: string; keyPoints: string } {
  const wait = Math.max(0, delay)
  const run = Math.max(MOTION_MIN, dur)
  const total = wait + run
  const f = Math.round((wait / total) * 1000) / 1000
  return f > 0
    ? { dur: total, keyTimes: `0;${f};1`, keyPoints: '0;0;1' }
    : { dur: total, keyTimes: '0;1', keyPoints: '0;1' }
}

/** Ergebnis je Ton beim ersten Versuch */
export type ToneScore = Record<1 | 2 | 3 | 4, { right: number; total: number }>

/**
 * Ablauf einer Runde der Hörübung: Wer einen Ton falsch erkennt, bekommt das Wort am Ende der Runde noch einmal
 * (einmal). Der Balken zählt Wörter, die erledigt sind, und hat damit ein festes Ziel. Gewertet wird der erste Versuch.
 */
export interface ToneDrill {
  queue: string[]
  pos: number
  /** Wörter, die schon einmal falsch waren */
  missed: string[]
  total: number
  done: number
  firstRight: number
  score: ToneScore
}

export function startDrill(keys: readonly string[]): ToneDrill {
  const score = { 1: { right: 0, total: 0 }, 2: { right: 0, total: 0 }, 3: { right: 0, total: 0 }, 4: { right: 0, total: 0 } }
  return { queue: [...keys], pos: 0, missed: [], total: keys.length, done: 0, firstRight: 0, score }
}

export function drillKey(d: ToneDrill): string | undefined {
  return d.queue[d.pos]
}

export function drillFinished(d: ToneDrill): boolean {
  return d.pos >= d.queue.length
}

export function drillProgress(d: ToneDrill): number {
  return d.total ? d.done / d.total : 0
}

export function answerDrill(d: ToneDrill, correct: boolean): ToneDrill {
  const key = drillKey(d)
  if (!key) return d
  const retry = d.missed.includes(key)
  const next: ToneDrill = { ...d, pos: d.pos + 1, queue: d.queue, missed: d.missed, score: d.score }
  if (!retry) {
    const t = singleTone(key)
    if (t && t !== 5) {
      const s = d.score[t]
      next.score = { ...d.score, [t]: { right: s.right + (correct ? 1 : 0), total: s.total + 1 } }
    }
    if (correct) next.firstRight = d.firstRight + 1
  }
  if (correct || retry) next.done = d.done + 1
  else {
    next.queue = [...d.queue, key]
    next.missed = [...d.missed, key]
  }
  return next
}
