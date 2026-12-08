// Verwechslungen unter „Töne“: Welche zwei Töne hält jemand oft füreinander? Jede Hörübung (einzelne Töne, Tonpaare,
// Wortpaare) meldet ihre Antworten; ein falsch gewählter Ton zählt für das Paar aus richtigem und gewähltem Ton, ein
// richtig erkannter Ton lässt alle Paare mit ihm etwas abklingen. Wird ein Paar auffällig (`SHOW_AT`), bietet die App
// eine gezielte Runde nur mit diesen beiden Tönen an (#/toene-ueben?verwechslung=2-3). Nur Rechenlogik (Tests:
// tone-confusions.test.ts); gespeichert wird in tone-progress.svelte.ts.
import { shuffle, type Rng } from '../rng.ts'
import { singleTone, type ToneNumber } from './tones.ts'

/** Zählstand je Tonpaar, Schlüssel „2-3“ (kleinerer Ton zuerst) */
export type ConfusionStats = Record<string, number>

/** eine Antwort: gehörter (richtiger) Ton und gewählter */
export interface ToneAnswer {
  target: ToneNumber
  picked: ToneNumber
}

/** ab diesem Stand gilt ein Paar als Verwechslung (etwa drei Fehler ohne viele richtige dazwischen) */
export const SHOW_AT = 2.5
/** so stark klingt ein Paar ab, wenn einer seiner Töne richtig erkannt wurde */
export const DECAY = 0.85
/** darunter fällt ein Paar aus dem Stand */
const FORGET = 0.2

export type TonePair = readonly [ToneNumber, ToneNumber]

export const pairKey = (a: ToneNumber, b: ToneNumber): string => (a < b ? `${a}-${b}` : `${b}-${a}`)

/** „2-3“ → [2, 3]; null, wenn es kein Paar zweier verschiedener Töne 1–4 ist */
export function parsePair(s: string | null | undefined): TonePair | null {
  const m = s?.match(/^([1-4])-([1-4])$/)
  if (!m || m[1] === m[2]) return null
  const [a, b] = [Number(m[1]), Number(m[2])].sort() as [ToneNumber, ToneNumber]
  return [a, b]
}

/** Antworten einer Runde einrechnen; nur volle Töne (1–4) zählen, der leichte Ton bleibt außen vor */
export function noteAnswers(stats: ConfusionStats, answers: readonly ToneAnswer[]): ConfusionStats {
  const out = { ...stats }
  for (const { target, picked } of answers) {
    if (target === 5 || picked === 5) continue
    if (target !== picked) {
      const k = pairKey(target, picked)
      out[k] = (out[k] ?? 0) + 1
      continue
    }
    for (const k of Object.keys(out)) {
      if (!k.split('-').includes(String(target))) continue
      out[k] *= DECAY
      if (out[k] < FORGET) delete out[k]
    }
  }
  return out
}

/** das auffälligste Paar, oder null */
export function topConfusion(stats: ConfusionStats): TonePair | null {
  let best: [string, number] | null = null
  for (const [k, v] of Object.entries(stats)) if (v >= SHOW_AT && (!best || v > best[1])) best = [k, v]
  return best ? parsePair(best[0]) : null
}

/** Einsilber nur der beiden Töne, beide gleich oft, gemischt */
export function confusionRound(pool: readonly string[], pair: TonePair, n: number, rng: Rng, usable: (key: string) => boolean = () => true): string[] {
  const of = (t: ToneNumber) => shuffle([...new Set(pool)].filter((k) => singleTone(k) === t && usable(k)), rng)
  const [a, b] = [of(pair[0]), of(pair[1])]
  const out: string[] = []
  while (out.length < n && (a.length || b.length)) {
    for (const q of shuffle([a, b], rng)) {
      const k = q.shift()
      if (k && out.length < n) out.push(k)
    }
  }
  return shuffle(out, rng)
}
