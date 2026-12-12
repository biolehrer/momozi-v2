// Übung „Bausteine üben“ auf der Seite „Bausteine“ (views/zeichen/BausteinQuiz.svelte): eine Runde mit drei Aufgabenarten
//   - meaning: Baustein gezeichnet, seine Bedeutung wählen
//   - char:    Baustein gezeichnet, das Zeichen wählen, in dem er steckt
//   - part:    Zeichen gegeben, den Baustein wählen, der darin steckt
//   - complete: Zeichen ohne den Baustein, den fehlenden wählen (Zeichen ergänzen, lib/zeichen/complete.ts); falsche
//              Antworten nur Bausteine, die an derselben Stelle eines Zeichens stehen können
// Nur mit erreichten Bausteinen (lib/zeichen/state.svelte.ts reachedBausteine) und ihren Zeichen. Falsche Antworten sind
// nie mehrdeutig: Ein Baustein ist keine falsche Antwort bei einem Zeichen, in dem er (oder etwas, das man dafür halten
// kann) steckt, also weder unter seinen Zeichen noch unter alsoIn (content/bausteine.json); Bedeutungen aus einer Gruppe
// von closeMeanings (BausteinCard.near) stehen nicht neben der richtigen. Zeichen, die selbst der Baustein oder seine
// Grundform sind (日, 女, 足 zu ⻊), sind keine Aufgabe: Die Antwort stünde schon da. Schwache Bausteine kommen öfter dran.
// Reine Rechenlogik ohne Svelte-Zustand; Zufall mit Startwert (lib/rng.ts).
import { shuffle, type Rng } from '../rng.ts'
import type { BausteinCard } from './bausteine.ts'
import { partsByPlace, type CompleteIndex } from './complete.ts'

export type BausteinTask =
  /** Bedeutung zum Baustein: options sind Bausteine, gezeigt wird ihre Bedeutung */
  | { kind: 'meaning'; part: string; options: string[] }
  /** Zeichen zum Baustein: options sind Zeichen, answer das richtige */
  | { kind: 'char'; part: string; answer: string; options: string[] }
  /** Baustein zum Zeichen: options sind Bausteine */
  | { kind: 'part'; part: string; char: string; options: string[] }
  /** fehlenden Baustein wählen: dem Zeichen fehlen die Striche `hide`; options sind Bausteine */
  | { kind: 'complete'; part: string; char: string; hide: number[]; options: string[] }

export type BausteinTaskKind = BausteinTask['kind']
export const TASK_KINDS: readonly BausteinTaskKind[] = ['meaning', 'char', 'part', 'complete']

/** Aufgaben je Runde (falsch beantwortete kommen am Ende noch einmal dazu) */
export const ROUND_TASKS = 10
/** Antworten je Aufgabe, wenn es genug gibt */
export const OPTIONS = 4
/** so viele Antworten braucht eine Aufgabe mindestens (zwei wären ein Münzwurf) */
export const MIN_OPTIONS = 3
/** ab so vielen erreichten Bausteinen gibt es die Übung */
export const MIN_CARDS = MIN_OPTIONS

/** Schwäche je Baustein: falsch +2, richtig −1, zwischen 0 und WEAK_MAX; 0 steht nicht in der Liste */
export type BausteinWeak = Readonly<Record<string, number>>
export const WEAK_MAX = 5

/** richtige Antwort einer Aufgabe */
export function answerOf(t: BausteinTask): string {
  return t.kind === 'char' ? t.answer : t.part
}

/** Zeichen eines Bausteins, nach denen sich fragen lässt: ohne den Baustein selbst (日 zu 日) und seine Grundform (足 zu ⻊) */
export function askable(card: BausteinCard): string[] {
  return card.chars.filter((c) => c !== card.part && c !== card.info?.full)
}

/** Zeichen, in denen man den Baustein sieht: seine Zeichen und alsoIn */
export function seenIn(card: BausteinCard): Set<string> {
  return new Set([...card.chars, ...(card.info?.alsoIn ?? [])])
}

/** eine Antwort einrechnen (beim ersten Versuch einer Aufgabe) */
export function noteAnswer(weak: BausteinWeak, part: string, correct: boolean): Record<string, number> {
  const out = { ...weak }
  const v = Math.max(0, Math.min(WEAK_MAX, (out[part] ?? 0) + (correct ? -1 : 2)))
  if (v) out[part] = v
  else delete out[part]
  return out
}

/** bis zu `n` Elemente zufällig, ohne Wiederholung */
function some<T>(items: readonly T[], n: number, rng: Rng): T[] {
  return shuffle(items, rng).slice(0, n)
}

const pick = <T>(items: readonly T[], rng: Rng): T => items[Math.floor(rng() * items.length)]

export function meaningTask(card: BausteinCard, cards: readonly BausteinCard[], rng: Rng): BausteinTask | undefined {
  const others = cards.filter((c) => c.part !== card.part && c.de !== card.de && !card.near.includes(c.part))
  // keine zwei gleichen Bedeutungen unter den Antworten
  const byDe = new Map(shuffle(others, rng).map((c) => [c.de, c.part]))
  const wrong = some([...byDe.values()], OPTIONS - 1, rng)
  if (wrong.length + 1 < MIN_OPTIONS) return undefined
  return { kind: 'meaning', part: card.part, options: shuffle([card.part, ...wrong], rng) }
}

export function charTask(card: BausteinCard, cards: readonly BausteinCard[], rng: Rng, char?: string): BausteinTask | undefined {
  const own = askable(card)
  if (!own.length) return undefined
  const answer = char ?? pick(own, rng)
  const seen = seenIn(card)
  const pool = [...new Set(cards.filter((c) => c.part !== card.part).flatMap((c) => c.chars))].filter((ch) => !seen.has(ch))
  const wrong = some(pool, OPTIONS - 1, rng)
  if (wrong.length + 1 < MIN_OPTIONS) return undefined
  return { kind: 'char', part: card.part, answer, options: shuffle([answer, ...wrong], rng) }
}

export function partTask(card: BausteinCard, cards: readonly BausteinCard[], rng: Rng, char?: string): BausteinTask | undefined {
  const own = askable(card)
  if (!own.length) return undefined
  const ch = char ?? pick(own, rng)
  const wrong = some(
    cards.filter((c) => c.part !== card.part && !seenIn(c).has(ch)).map((c) => c.part),
    OPTIONS - 1,
    rng,
  )
  if (wrong.length + 1 < MIN_OPTIONS) return undefined
  return { kind: 'part', part: card.part, char: ch, options: shuffle([card.part, ...wrong], rng) }
}

/**
 * Zeichen ergänzen: ein Zeichen des Bausteins mit Aufgabe (lieber `char`, wenn es eine hat), falsche Antworten
 * andere erreichte Bausteine, die an derselben Stelle stehen können und nicht schon im Zeichen stecken
 */
export function completeTask(card: BausteinCard, cards: readonly BausteinCard[], rng: Rng, index: CompleteIndex, char?: string): BausteinTask | undefined {
  // nur Zeichen, die mit dem Baustein schon vorkamen (wie bei den anderen Arten): keine fremden Zeichen
  const own = new Set(askable(card))
  const items = [...index.values()].flat().filter((it) => it.part === card.part && own.has(it.char))
  if (!items.length) return undefined
  const it = items.find((x) => x.char === char) ?? pick(items, rng)
  const fits = partsByPlace(index).get(it.place) ?? new Set<string>()
  const wrong = some(
    cards.filter((c) => c.part !== card.part && fits.has(c.part) && !seenIn(c).has(it.char)).map((c) => c.part),
    OPTIONS - 1,
    rng,
  )
  if (wrong.length + 1 < MIN_OPTIONS) return undefined
  return { kind: 'complete', part: card.part, char: it.char, hide: [...it.hide], options: shuffle([card.part, ...wrong], rng) }
}

const MAKERS = { meaning: meaningTask, char: charTask, part: partTask } as const

/**
 * Bausteine für eine Runde: gewichtet nach Schwäche (Gewicht 1 + Schwäche), ohne Wiederholung, bis alle einmal dran
 * waren; bei wenigen Bausteinen beginnt die Auswahl dann von vorn (nie zweimal derselbe hintereinander).
 */
export function pickParts(parts: readonly string[], weak: BausteinWeak, n: number, rng: Rng): string[] {
  const out: string[] = []
  let pool: string[] = []
  while (out.length < n && parts.length) {
    if (!pool.length) pool = [...parts]
    const choices = pool.length > 1 ? pool.filter((p) => p !== out[out.length - 1]) : pool
    const weights = choices.map((p) => 1 + (weak[p] ?? 0))
    let r = rng() * weights.reduce((a, b) => a + b, 0)
    let i = 0
    while (i < choices.length - 1 && (r -= weights[i]) >= 0) i++
    out.push(choices[i])
    pool = pool.filter((p) => p !== choices[i])
  }
  return out
}

/**
 * Eine Runde: ROUND_TASKS Aufgaben, die Arten im Wechsel (gemischte Reihenfolge, keine Art zweimal hintereinander,
 * solange es geht). Geht eine Art für einen Baustein nicht (zu wenige passende Antworten), nimmt sie die nächste.
 * Leer, wenn es weniger als MIN_CARDS Bausteine gibt.
 */
export function bausteinRound(
  cards: readonly BausteinCard[],
  weak: BausteinWeak,
  rng: Rng,
  n = ROUND_TASKS,
  complete: CompleteIndex = new Map(),
): BausteinTask[] {
  if (cards.length < MIN_CARDS) return []
  const byPart = new Map(cards.map((c) => [c.part, c]))
  // Zeichen ergänzen nur, wenn es Aufgaben dazu gibt (sonst bliebe die Art stets leer und verschöbe nur die Reihenfolge)
  const order = shuffle(complete.size ? TASK_KINDS : TASK_KINDS.filter((k) => k !== 'complete'), rng)
  const out: BausteinTask[] = []
  /** Zeichen, die in der Runde schon dran waren, damit sich Zeichen-Aufgaben verteilen */
  const usedChars = new Set<string>()
  for (const [i, part] of pickParts([...byPart.keys()], weak, n, rng).entries()) {
    const card = byPart.get(part)!
    const own = askable(card)
    const fresh = own.filter((c) => !usedChars.has(c))
    const char = own.length ? pick(fresh.length ? fresh : own, rng) : undefined
    for (let k = 0; k < order.length; k++) {
      const kind = order[(i + k) % order.length]
      const task =
        kind === 'meaning'
          ? MAKERS.meaning(card, cards, rng)
          : kind === 'complete'
            ? completeTask(card, cards, rng, complete, char)
            : char
              ? MAKERS[kind](card, cards, rng, char)
              : undefined
      if (!task) continue
      if (task.kind === 'complete') usedChars.add(task.char)
      else if (char && task.kind !== 'meaning') usedChars.add(char)
      out.push(task)
      break
    }
  }
  return out
}

/** dieselbe Aufgabe noch einmal, mit neu gemischten Antworten (nach einer falschen Antwort, am Ende der Runde) */
export function again(t: BausteinTask, rng: Rng): BausteinTask {
  return { ...t, options: shuffle(t.options, rng) }
}
