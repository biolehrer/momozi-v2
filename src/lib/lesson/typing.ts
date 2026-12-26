// Übung „Zeichen tippen“ (Anzeige: components/lesson/TypeWord.svelte, Eingabe: ime.ts): Nach der Planung ersetzt eine
// Runde (Lektionsteil, Wiederholung, Training) bis zu TYPE_PER_ROUND Abfragen durch Tippen, eine je Abschnitt der
// Runde, wie bei den Sprechübungen. Wann es losgeht (typingStage): in HSK 1 erst gegen Ende von Einheit 1 und in
// Einheit 2 nur Wörter, ab Einheit 3 dazu höchstens ein kurzer Satz je Runde (3 bis 5 Wörter, statt ihn aus Bausteinen
// zu bauen). Nur Wörter, die schon sitzen (Fach TYPE_MIN_BOX in der Lernkartei), und Sätze, die man schon einmal
// richtig hatte: Wer tippt, muss Pinyin und Zeichen kennen, für Neues wäre das zu schwer. Aus „Zeichen zum Gehörten“
// wird Tippen nach dem Gehörten (stille Fassung für „Gerade nicht hören“: nach der Bedeutung), aus den übrigen
// Wortabfragen Tippen nach der Bedeutung.
// Dazu, was beim Tippen nach der Bedeutung auch richtig ist und was deshalb nicht als Falle in die Leiste darf.
// Reine Rechenlogik ohne Svelte-Zustand.
import type { Rng } from '../rng.ts'
import type { Word } from '../types.ts'
import { sameMeaning } from './distractors.ts'
import type { Exercise } from './exercises.ts'
import { buildImeIndex, canType, type ImeIndex } from './ime.ts'

/** höchstens so viele Tipp-Übungen je Runde, davon höchstens ein Satz */
export const TYPE_PER_ROUND = 3
/** Sätze zum Tippen: so viele Wörter (Bausteine) */
export const TYPE_SENTENCE_WORDS = { min: 3, max: 5 } as const

/** Was in einer Runde getippt wird: nichts, nur Wörter oder Wörter und ein Satz */
export type TypingStage = 'none' | 'words' | 'sentences'
/** In Einheit 1 von HSK 1 beginnt das Tippen ab diesem Anteil ihrer Lektionen (gegen Ende, wenn man etwas drin ist) */
export const FIRST_UNIT_FROM = 0.6

/**
 * Was eine Runde an Stelle `index` des Pfads tippen lässt (bei Wiederholungen: die nächste offene Lektion, bei
 * Trainings: die letzte geübte): in HSK 1 in Einheit 1 erst ab FIRST_UNIT_FROM ihrer Lektionen, dort und in Einheit 2
 * nur Wörter, ab Einheit 3 und in höheren Stufen auch Sätze
 */
export function typingStage(path: readonly { level: number; unitId: string; unitNumber: number }[], index: number): TypingStage {
  const l = path[Math.min(Math.max(0, index), path.length - 1)]
  if (!l) return 'none'
  if (l.level > 1 || l.unitNumber >= 3) return 'sentences'
  if (l.unitNumber === 2) return 'words'
  const unit = path.filter((x) => x.unitId === l.unitId)
  return unit.indexOf(l) / unit.length >= FIRST_UNIT_FROM ? 'words' : 'none'
}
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
 * Abfragen durch Tippen ersetzen. Mit `canTypeSentence` wird zuerst ein Satzbau nach der deutschen Übersetzung, dessen
 * Satz es erlaubt (siehe sentenceTypeable), zum Tippen des Satzes (ein zufälliger). Dann wird die Runde in die übrigen
 * Plätze (bis `max`) gleich lange Abschnitte geteilt, in jedem wird höchstens eine Wortabfrage zum Tippen, deren Wort
 * `canType` erlaubt (siehe typeable). Jedes Wort höchstens einmal. `need`: wie schwer das Tippen eines Worts zuletzt
 * fiel (Lernkartei); im Abschnitt kommt das Wort mit dem größten Wert dran, ohne bekannte Schwäche ein zufälliges. Ohne
 * passende Abfrage bleibt die Runde, wie sie ist.
 */
export function addTyping(
  plan: readonly Exercise[],
  canType: (key: string) => boolean,
  rng: Rng,
  max = TYPE_PER_ROUND,
  need: (key: string) => number = () => 0,
  canTypeSentence?: (id: string) => boolean,
): Exercise[] {
  const out = [...plan]
  let words = max
  if (canTypeSentence && max > 0) {
    const builds = plan.flatMap((e, at) => (e.kind === 'build' && e.prompt === 'de' && canTypeSentence(e.id) ? [at] : []))
    if (builds.length) {
      const at = builds[Math.floor(rng() * builds.length)]
      const b = plan[at] as Extract<Exercise, { kind: 'build' }>
      out[at] = {
        kind: 'type-sentence',
        id: b.id,
        seed: Math.floor(rng() * 2 ** 31),
        ...(b.of ? { of: b.of } : {}),
        ...(b.free ? { free: b.free } : {}),
        ...(b.due ? { due: b.due } : {}),
      }
      words--
    }
  }
  const candidates: { at: number; key: string }[] = []
  plan.forEach((e, at) => {
    if (e.kind === 'word-choice' && canType(e.key)) candidates.push({ at, key: e.key })
  })
  const max2 = words
  const chosen = new Set<string>()
  for (let k = 0; k < max2; k++) {
    const from = Math.floor((plan.length * k) / max2)
    const to = Math.floor((plan.length * (k + 1)) / max2)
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

/**
 * Kommt der Satz zum Tippen in Frage? TYPE_SENTENCE_WORDS Wörter, jedes tippbar (`wordOk`: HSK-Wort, kein Name, passende
 * Silben), und man hatte ihn in der Lernkartei schon einmal richtig (Fach ≥ 1): So stecken nur gelernte Wörter darin
 */
export function sentenceTypeable(words: readonly string[], wordOk: (key: string) => boolean, box: number | undefined): boolean {
  return words.length >= TYPE_SENTENCE_WORDS.min && words.length <= TYPE_SENTENCE_WORDS.max && words.every(wordOk) && (box ?? 0) >= 1
}

/**
 * Getippten Satz in die Wörter des Satzes zerlegen (in irgendeiner Reihenfolge), etwa für die Markierung bei „Auch
 * richtig“; undefined, wenn er sich nicht aus genau diesen Wörtern zusammensetzen lässt
 */
export function splitIntoWords<W extends { s: string }>(answer: string, words: readonly W[]): W[] | undefined {
  const go = (rest: string, left: readonly W[]): W[] | undefined => {
    if (!left.length) return rest ? undefined : []
    for (let i = 0; i < left.length; i++) {
      const w = left[i]
      if (!rest.startsWith(w.s)) continue
      const tail = go(rest.slice(w.s.length), [...left.slice(0, i), ...left.slice(i + 1)])
      if (tail) return [w, ...tail]
    }
    return undefined
  }
  return go(answer, words)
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
 * Wahl (imeCandidates mit `audio`), und ein Wort mit derselben Bedeutung klänge anders. `apart`: Wörter, deren
 * Unterschied der Kurs eigens lehrt (Wortgruppen, lib/word-usage.ts: 对不起 und 不好意思), zählen nicht füreinander.
 */
export function meaningRules(
  target: Word,
  words: Iterable<Word>,
  learned: (w: Word) => boolean,
  apart: (a: Word, b: Word) => boolean = () => false,
): MeaningRules {
  const alternatives = new Set<string>()
  const unknown = new Set<string>()
  for (const w of words) {
    if (w.s === target.s || !sameMeaning(target, w) || apart(target, w)) continue
    if (learned(w)) alternatives.add(w.s)
    else unknown.add(w.s)
  }
  for (const s of alternatives) unknown.delete(s)
  return { alternatives: [...alternatives], exclude: (text) => unknown.has(text) }
}
