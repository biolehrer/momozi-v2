// Übung „Zeichen tippen“ (Anzeige: components/lesson/TypeWord.svelte, Eingabe: ime.ts): Nach der Planung ersetzt eine
// Wiederholungsrunde (freie Wiederholung, Training, gemischte Runde einer geschafften Lektion, Wiederholungslektion)
// bis zu TYPE_PER_ROUND Wortabfragen durch Tippen, eine je Abschnitt der Runde, wie bei den Sprechübungen. Nur Wörter,
// die schon sitzen (Fach TYPE_MIN_BOX in der Lernkartei): Wer tippt, muss Pinyin und Zeichen kennen, für Neues wäre
// das zu schwer (Entscheidung des Nutzers vom 1.12.2026). Aus „Zeichen zum Gehörten“ wird Tippen nach dem Gehörten
// (stille Fassung für „Gerade nicht hören“: nach der Bedeutung), aus den übrigen Abfragen Tippen nach der Bedeutung.
// Dazu, was beim Tippen nach der Bedeutung auch richtig ist und was deshalb nicht als Falle in die Leiste darf.
// Reine Rechenlogik ohne Svelte-Zustand.
import type { Rng } from '../rng.ts'
import type { Word } from '../types.ts'
import { sameMeaning } from './distractors.ts'
import type { Exercise } from './exercises.ts'
import { buildImeIndex, canType, type ImeIndex } from './ime.ts'

/** höchstens so viele Tipp-Übungen je Runde */
export const TYPE_PER_ROUND = 2
/** ab diesem Fach der Lernkartei (zweimal hintereinander gewusst) kommt ein Wort zum Tippen in Frage */
export const TYPE_MIN_BOX = 2
/** Formen in der Lernkartei (MemoryItem.weak): nach der Bedeutung, nach dem Gehörten */
export const TYPE_FORMS = ['type-de', 'type-audio'] as const

type WordChoice = Extract<Exercise, { kind: 'word-choice' }>

/** Tipp-Übung an Stelle einer Wortabfrage; Fälliges bleibt gekennzeichnet */
function typingFor(e: WordChoice, seed: number): Exercise {
  const due = e.due ? { due: e.due } : {}
  const de: Exercise = { kind: 'type', key: e.key, prompt: 'de', seed, ...due }
  return e.mode === 'audio-zh' ? { kind: 'type', key: e.key, prompt: 'audio', seed, silent: de, ...due } : de
}

/**
 * Wortabfragen durch Tippen ersetzen: Die Runde wird in `max` gleich lange Abschnitte geteilt, in jedem wird höchstens
 * eine Wortabfrage zum Tippen, deren Wort `canType` erlaubt (siehe typeable). Jedes Wort höchstens einmal. `need`: wie
 * schwer das Tippen eines Worts zuletzt fiel (Lernkartei); im Abschnitt kommt das Wort mit dem größten Wert dran, ohne
 * bekannte Schwäche ein zufälliges. Ohne passende Wortabfrage bleibt die Runde, wie sie ist.
 */
export function addTyping(
  plan: readonly Exercise[],
  canType: (key: string) => boolean,
  rng: Rng,
  max = TYPE_PER_ROUND,
  need: (key: string) => number = () => 0,
): Exercise[] {
  const candidates: { at: number; key: string }[] = []
  plan.forEach((e, at) => {
    if (e.kind === 'word-choice' && canType(e.key)) candidates.push({ at, key: e.key })
  })
  const out = [...plan]
  const chosen = new Set<string>()
  for (let k = 0; k < max; k++) {
    const from = Math.floor((plan.length * k) / max)
    const to = Math.floor((plan.length * (k + 1)) / max)
    const here = candidates.filter((c) => c.at >= from && c.at < to && !chosen.has(c.key))
    const most = Math.max(0, ...here.map((c) => need(c.key)))
    const pick = most > 0 ? here.filter((c) => need(c.key) === most) : here
    if (!pick.length) continue
    const c = pick[Math.floor(rng() * pick.length)]
    chosen.add(c.key)
    out[c.at] = typingFor(plan[c.at] as WordChoice, Math.floor(rng() * 2 ** 31))
  }
  return out
}

/**
 * Kommt das Wort zum Tippen in Frage? Ein Wort der HSK-Listen (nur deren Zeichen kennt die Leiste), kein Name, mit
 * passenden Silben (keine Ausrufe wie 嗯), in der Lernkartei mindestens in Fach TYPE_MIN_BOX
 */
export function typeable(w: Pick<Word, 's' | 'n'> | undefined, hsk: boolean, isName: boolean, box: number | undefined): boolean {
  return !!w && hsk && !isName && canType(w) && (box ?? 0) >= TYPE_MIN_BOX
}

/** Index der Leiste aus den HSK-Listen (Wort → Stufe), je Kurs einmal gebaut; Zusatzwörter und Wörterbuch nie */
const indexes = new WeakMap<ReadonlyMap<string, number>, ImeIndex>()
export function typingIndex(words: ReadonlyMap<string, Word>, wordLevel: ReadonlyMap<string, number>): ImeIndex {
  let index = indexes.get(wordLevel)
  if (!index) {
    const list = [...wordLevel].flatMap(([k, level]) => {
      const w = words.get(k)
      return w ? [{ s: w.s, n: w.n, a: w.a, level }] : []
    })
    indexes.set(wordLevel, (index = buildImeIndex(list)))
  }
  return index
}

/** Was beim Tippen nach der Bedeutung außer dem Wort selbst gilt */
export interface MeaningRules {
  /** gelernte Wörter mit derselben Bedeutung: zählen als richtig („Auch richtig“) */
  alternatives: string[]
  /** nicht in die Leiste: ungelernte Wörter mit derselben Bedeutung (wären richtig, man kennt sie aber nicht) */
  exclude: (text: string) => boolean
}

/**
 * Regeln für ein Wort `target` nach der deutschen Bedeutung, aus den Wörtern der HSK-Listen (`words`) und dem, was man
 * gelernt hat (`learned`). Nach dem Gehörten gibt es keine Alternativen: Was genau so klingt, steht dort gar nicht zur
 * Wahl (imeCandidates mit `audio`), und ein Wort mit derselben Bedeutung klänge anders.
 */
export function meaningRules(target: Word, words: Iterable<Word>, learned: (w: Word) => boolean): MeaningRules {
  const alternatives = new Set<string>()
  const unknown = new Set<string>()
  for (const w of words) {
    if (w.s === target.s || !sameMeaning(target, w)) continue
    if (learned(w)) alternatives.add(w.s)
    else unknown.add(w.s)
  }
  for (const s of alternatives) unknown.delete(s)
  return { alternatives: [...alternatives], exclude: (text) => unknown.has(text) }
}
