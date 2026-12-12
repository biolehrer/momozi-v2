// Pfad unter „Töne“ (#/toene): kurze Etappen statt einer langen Seite. Jede Etappe zeigt einen kleinen Teil aus
// content/toene.json (Töne, Wortpaare, Tonänderungen, Tonzeichen) und übt ihn gleich danach in einer Runde. Hier nur
// Rechenlogik ohne Svelte-Zustand (Tests: tone-stages.test.ts): welche Wörter eine Etappe übt und auf welchen Vokal
// bei „Wo steht das Tonzeichen?“ das Zeichen gehört. Lernstand wie unter „Pinyin üben“ (markStage, nextStage … aus
// pinyin-course.ts), gespeichert in tone-progress.svelte.ts.
import { numSyllableToMarked } from '../pinyin/pinyin.ts'
import { shuffle, type Rng } from '../rng.ts'
import { pairTones } from './tone-pairs.ts'
import { singleTone, syllablesOfKey, type ToneNumber } from './tones.ts'

/**
 * Runde einer Etappe:
 *   tones     Einsilber hören, Ton wählen
 *   contrast  ein Wort aus einem Wortpaar hören (买/卖), das gehörte wählen
 *   pairs     Zweisilber hören, Tonfolge wählen (mit `pool` nur ein Teil der Wörter)
 *   marks     Wo steht das Tonzeichen? Silbe und Ton sind gegeben, das Zeichen auf den richtigen Vokal setzen (ohne Ton)
 */
export type ToneDrillKind = 'tones' | 'contrast' | 'pairs' | 'marks'
export const DRILL_KINDS: readonly ToneDrillKind[] = ['tones', 'contrast', 'pairs', 'marks']

/**
 * Teil der Tonpaare für eine Etappe:
 *   neutral  Wörter mit leichter zweiter Silbe, dazu ebenso viele mit vollem Ton auf der zweiten
 *   sandhi   geschrieben zwei 3. Töne (gesprochen 2 + 3), dazu ebenso viele andere mit 3. Ton vorn
 *   bu-yi    Wörter mit 不 oder 一 vorn (die Schlüssel tragen schon den gesprochenen Ton)
 */
export type PairPool = 'neutral' | 'sandhi' | 'bu-yi'
export const PAIR_POOLS: readonly PairPool[] = ['neutral', 'sandhi', 'bu-yi']

export interface ToneStage {
  id: string
  title: string
  /** kurz im Knoten des Pfads („ā á“, „不一“) */
  glyph: string
  /** worum es geht, ein Satz */
  goal: string
  /** kurze Erklärung, optional */
  intro?: string
  /** Wörter zum Anhören unter der Erklärung, optional */
  examples?: string[]
  /** Töne, die die Etappe vorstellt (Karten mit großer Tonkurve) */
  tones?: ToneNumber[]
  /** Wortpaare zeigen (contrasts) */
  contrasts?: boolean
  /** Tonänderungen, die die Etappe erklärt (id aus `rules`) */
  rules?: string[]
  /** Regeln zum Tonzeichen zeigen (marks) */
  marks?: boolean
  /** typische Fehler zeigen (pitfalls) */
  pitfalls?: boolean
  /** unter den Tonkarten selbst nachsprechen, mit eigener Tonkurve (nur Töne 1–4, nur Einsilber) */
  speak?: boolean
  drill: ToneDrillKind
  pool?: PairPool
}

export interface ToneUnit {
  id: string
  title: string
  text: string
  stages: ToneStage[]
}

/**
 * Wörter zum Nachsprechen in einer Etappe mit `speak`: aus `speak` in content/toene.json (Einsilber, deren Aufnahme der
 * Ton-Check sicher erkennt) die Töne 1–4 der Etappe, je Ton gemischt und dann abwechselnd (1, 2, 3, 4, 1, 2 …), damit
 * „Nächstes“ gleich einen anderen Ton bringt. Der leichte Ton hat keine eigene Kurve und fällt weg.
 */
export function speakWords(stageTones: readonly number[] | undefined, keys: readonly string[], rng: Rng): string[] {
  const lists = (stageTones ?? []).filter((t) => t >= 1 && t <= 4).map((t) => shuffle(keys.filter((k) => singleTone(k) === t), rng))
  const out: string[] = []
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i])
  return out
}

/** geschriebene Töne eines Wortschlüssels („水果|shui3 guo3“ → [3, 3]) */
function writtenTones(key: string): number[] {
  return syllablesOfKey(key).map((s) => Number(s.match(/([1-5])$/)?.[1] ?? 0))
}

/**
 * Wörter, aus denen eine Etappe mit Tonpaaren ihre Runde zieht. Füllwörter (gleiche erste Silbe, aber ohne die geübte
 * Besonderheit) kommen in derselben Zahl dazu, zufällig gewählt, damit man nicht einfach immer dieselbe Antwort gibt.
 */
export function pairStagePool(keys: readonly string[], pool: PairPool | undefined, rng: Rng): string[] {
  const usable = keys.filter((k) => pairTones(k))
  if (!pool) return [...usable]
  const fill = (core: string[], others: string[]) => [...core, ...shuffle(others, rng).slice(0, core.length)]
  if (pool === 'bu-yi') return usable.filter((k) => /^[不一]/.test(k))
  if (pool === 'neutral') {
    const core = usable.filter((k) => pairTones(k)![1] === 5)
    const firsts = new Set(core.map((k) => pairTones(k)![0]))
    return fill(
      core,
      usable.filter((k) => pairTones(k)![1] !== 5 && firsts.has(pairTones(k)![0])),
    )
  }
  const isSandhi = (k: string) => writtenTones(k).join() === '3,3'
  const core = usable.filter(isSandhi)
  return fill(
    core,
    usable.filter((k) => !isSandhi(k) && writtenTones(k)[0] === 3),
  )
}

/** das Wortpaar, zu dem ein Wort gehört (für die Runde „Hör den Unterschied“) */
export function contrastOf(contrasts: readonly { words: string[] }[], key: string): string[] | undefined {
  return contrasts.find((c) => c.words.includes(key))?.words
}

/** Wörter der Runde „Hör den Unterschied“: alle Wörter der Wortpaare, gemischt, höchstens n */
export function contrastRound(contrasts: readonly { words: string[] }[], n: number, rng: Rng, usable: (key: string) => boolean = () => true): string[] {
  const all = contrasts.filter((c) => c.words.every(usable)).flatMap((c) => c.words)
  return shuffle([...new Set(all)], rng).slice(0, n)
}

const VOWELS = 'aeiouü'
const MARKED: Record<string, string[]> = {
  a: ['a', 'ā', 'á', 'ǎ', 'à'],
  e: ['e', 'ē', 'é', 'ě', 'è'],
  i: ['i', 'ī', 'í', 'ǐ', 'ì'],
  o: ['o', 'ō', 'ó', 'ǒ', 'ò'],
  u: ['u', 'ū', 'ú', 'ǔ', 'ù'],
  ü: ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ'],
}

/** Silbe ohne Ton mit ü („nv3“ → „nü“), wie sie in Pinyin geschrieben wird */
const plain = (syl: string) => syl.replace(/[1-5]$/, '').replace(/v/g, 'ü')

/**
 * Schreibweisen für „Wo steht das Tonzeichen?“: die richtige (numSyllableToMarked) und je eine mit dem Zeichen auf
 * einem anderen Vokal der Silbe. Leer bei Silben mit nur einem Vokal oder ohne Ton 1–4: Dort gibt es nichts zu wählen.
 */
export function markChoices(syl: string): { right: string; wrong: string[] } | null {
  const tone = Number(syl.match(/([1-4])$/)?.[1] ?? 0)
  if (!tone) return null
  const base = plain(syl)
  const right = numSyllableToMarked(syl)
  const spots = [...base].flatMap((ch, i) => (VOWELS.includes(ch) ? [i] : []))
  if (spots.length < 2) return null
  const wrong = spots
    .map((i) => base.slice(0, i) + MARKED[base[i]][tone] + base.slice(i + 1))
    .filter((w) => w !== right)
  return { right, wrong: [...new Set(wrong)] }
}

/** Vokal mit Tonzeichen („a“, 3 → „ǎ“); andere Buchstaben und Ton 5 bleiben, wie sie sind */
export function markedLetter(ch: string, tone: number): string {
  return MARKED[ch]?.[tone] ?? ch
}

/**
 * „Wo steht das Tonzeichen?“ zum Setzen: Man legt das Zeichen selbst auf einen Vokal, statt Schreibweisen zu vergleichen.
 * `letters` sind die Buchstaben der Silbe ohne Ton (ü mit Punkten, „nv3“ → n ü), `vowels` die Stellen, auf die das
 * Zeichen gelegt werden kann, `right` die richtige davon (aus numSyllableToMarked, also nach derselben Regel wie überall).
 * Leer, wo markChoices leer ist: nur ein Vokal oder kein Ton 1–4.
 */
export function markSpots(syl: string): { letters: string[]; vowels: number[]; right: number; tone: 1 | 2 | 3 | 4 } | null {
  const choices = markChoices(syl)
  if (!choices) return null
  const letters = [...plain(syl)]
  const marked = [...choices.right]
  const right = letters.findIndex((ch, i) => marked[i] !== ch)
  if (right < 0 || marked.length !== letters.length) return null
  const vowels = letters.flatMap((ch, i) => (VOWELS.includes(ch) ? [i] : []))
  return { letters, vowels, right, tone: Number(syl.match(/([1-4])$/)![1]) as 1 | 2 | 3 | 4 }
}

/** Einsilber der Runde „Wo steht das Tonzeichen?“: nur Silben mit mehreren Vokalen, je Schreibweise einer, höchstens n */
export function markRound(pool: readonly string[], n: number, rng: Rng): string[] {
  const seen = new Set<string>()
  const keys: string[] = []
  for (const k of shuffle([...new Set(pool)], rng)) {
    const t = singleTone(k)
    const syl = syllablesOfKey(k)[0]
    if (!t || t === 5 || !syl || !markChoices(syl) || seen.has(plain(syl))) continue
    seen.add(plain(syl))
    keys.push(k)
    if (keys.length >= n) break
  }
  return keys
}

/** Welche Regel das Tonzeichen setzt (Rückmeldung bei „Wo steht das Tonzeichen?“, Wortlaut wie in toene.json, marks) */
export function markRule(syl: string): string {
  const base = plain(syl)
  if (/[ae]/.test(base)) return `In ${base} steht ${base.includes('a') ? 'a' : 'e'}: Darauf kommt das Zeichen.`
  if (base.includes('ou')) return 'Bei ou steht das Zeichen auf dem o.'
  return 'Ohne a, e oder ou steht das Zeichen auf dem letzten Vokal.'
}

/** Töne, die 不 und 一 gesprochen haben können: Bei ihnen bietet die Etappe „不 und 一“ nur diese als Antwort an */
export function firstTonesFor(key: string): ToneNumber[] | undefined {
  if (key.startsWith('不')) return [2, 4]
  if (key.startsWith('一')) return [1, 2, 4]
  return undefined
}
