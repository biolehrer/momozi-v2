// Zeichen schreiben in den Runden des Lernpfads (Teil einer Lektion, Training, Wiederholung; Anzeige:
// components/zeichen/WriteQuiz.svelte in views/Lesson.svelte). Schreiben kommt nicht nur in den eigenen Zeichen-Knoten
// vor, sondern auch gemischt in Trainings und normalen Übungen.
// Nur Wörter, die man schon einmal geschrieben hat (ein Zeichen-Knoten im Pfad oder „Zeichen üben“ hat ihre Karte
// „Schreiben“ angelegt): Aus dem Gedächtnis schreiben kann nur, wer die Striche einmal gelernt hat. Neue Wörter der Runde
// und Wörter, die in der Runde getippt werden, bleiben außen vor. Die Schreibübung kommt dazu, statt eine Abfrage zu
// ersetzen: Sie zählt nicht für die Lernkartei der Wörter (Wörter und Zeichen haben getrennte Lernkarteien), so geht
// keine fällige Wortabfrage verloren. Sie steht vor dem ersten Auftauchen des Worts in der Runde, damit man das Zeichen
// nicht kurz vorher gesehen hat. Bewertet wird wie im Zeichen-Knoten (Nochmal oder Gewusst, falsch geschrieben nur
// „Weiter“); das Ergebnis landet im Lernstand von „Zeichen üben“ (writeSchedules).
// Reine Rechenlogik ohne Svelte-Zustand.
import type { Exercise } from './exercises.ts'
import type { Rng } from '../rng.ts'

/** höchstens so viele Schreibübungen in einem Training oder einer Wiederholung */
export const WRITE_PER_ROUND = 2
/** höchstens so viele in einem Teil einer Lektion (der soll kurz bleiben, 5 bis 7 Minuten) */
export const WRITE_PER_PART = 1

/** Schlüssel der Wörter, die eine Übung zeigt (Sätze nicht: deren Wörter stehen nicht einzeln darin) */
function keysOf(e: Exercise): string[] {
  switch (e.kind) {
    case 'word-intro':
    case 'infer':
    case 'word-choice':
    case 'type':
    case 'speak':
    case 'write':
      return [e.key]
    case 'pairs':
      return e.keys
    default:
      return []
  }
}

/**
 * Schreibübungen einstreuen: Die Runde wird in `max` gleich lange Abschnitte geteilt, in jedem kommt höchstens eine
 * Schreibübung dazu, für ein Wort einer Wortabfrage, das `canWrite` erlaubt, und zwar direkt vor der ersten Übung der
 * Runde, die das Wort zeigt (nie ganz am Anfang der Runde). Wörter, die die Runde vorstellt oder tippen lässt, nicht.
 * `need`: wie dringend das Wort geschrieben werden sollte (Lernstand von „Zeichen üben“); im Abschnitt kommt das Wort
 * mit dem größten Wert dran, ohne Wert ein zufälliges. Jedes Wort höchstens einmal. Ohne passendes Wort bleibt die
 * Runde, wie sie ist.
 */
export function addWriting(
  plan: readonly Exercise[],
  canWrite: (key: string) => boolean,
  rng: Rng,
  max = WRITE_PER_ROUND,
  need: (key: string) => number = () => 0,
): Exercise[] {
  const firstAt = new Map<string, number>()
  const skip = new Set<string>()
  plan.forEach((e, at) => {
    for (const k of keysOf(e)) if (!firstAt.has(k)) firstAt.set(k, at)
    if (e.kind === 'word-intro' || e.kind === 'type') skip.add(e.key)
  })
  const candidates: { at: number; key: string }[] = []
  for (const e of plan) {
    if (e.kind !== 'word-choice' || skip.has(e.key) || candidates.some((c) => c.key === e.key) || !canWrite(e.key)) continue
    const at = firstAt.get(e.key) ?? 0
    if (at >= 1) candidates.push({ at, key: e.key })
  }
  const chosen: { at: number; key: string }[] = []
  for (let k = 0; k < max; k++) {
    const from = Math.floor((plan.length * k) / max)
    const to = Math.floor((plan.length * (k + 1)) / max)
    const here = candidates.filter((c) => c.at >= from && c.at < to && !chosen.some((x) => x.key === c.key))
    const most = Math.max(0, ...here.map((c) => need(c.key)))
    const pick = most > 0 ? here.filter((c) => need(c.key) === most) : here
    if (pick.length) chosen.push(pick[Math.floor(rng() * pick.length)])
  }
  const out = [...plan]
  for (const c of chosen.sort((a, b) => b.at - a.at)) out.splice(c.at, 0, { kind: 'write', key: c.key })
  return out
}

/** Karte „Schreiben“ eines Worts im Lernstand von „Zeichen üben“, soweit es hier darauf ankommt */
export interface WriteCardState {
  /** fällig ab (ms seit 1970) */
  due: number
  /** wie wahrscheinlich man das Wort jetzt noch schreiben kann (0–1) */
  retrievability: number
}

/**
 * Kommt das Wort zum Schreiben in Frage? Es hat schon eine Karte „Schreiben“ (einmal geschrieben) und ist kein Name
 * (die übt „Zeichen üben“ auch nicht aus den Lektionen)
 */
export function writeable(card: WriteCardState | undefined, isName: boolean): boolean {
  return !!card && !isName
}

/** Dringlichkeit beim Auswählen: fällige Karten vor allen anderen, sonst die, die man am ehesten vergessen hat */
export function writeNeed(card: WriteCardState | undefined, now: number): number {
  if (!card) return 0
  return (card.due <= now ? 1 : 0) + (1 - card.retrievability)
}

/**
 * Plant die Antwort die Karte im Lernstand von „Zeichen üben“ neu? Nur die erste Antwort der Runde, und nur wenn die
 * Karte fällig ist oder das Schreiben misslang (dann kommt sie dort bald wieder). Sonst wird sie nur als Übung
 * eingetragen, damit eine Schreibübung im Pfad den Plan von „Zeichen üben“ nicht vorzeitig weiterschiebt.
 */
export function writeSchedules(card: WriteCardState | undefined, grade: number, firstTry: boolean, now: number): boolean {
  return firstTry && (!card || card.due <= now || grade === 1)
}

/** Wiederholen mit Zeichen: höchstens so viele fällige Schreibkarten aus „Zeichen üben“ kommen in eine Runde */
export const REVIEW_WRITE_MAX = 10

/**
 * Fällige Schreibkarten aus „Zeichen üben“, die in der Wiederholung vorkommen können (`ok`: Wort im Kurs, kein Name),
 * die dringendsten zuerst (writeNeed)
 */
export function dueWriting(cards: ReadonlyMap<string, WriteCardState>, now: number, ok: (key: string) => boolean): string[] {
  return [...cards]
    .filter(([k, c]) => c.due <= now && ok(k))
    .sort(([, a], [, b]) => writeNeed(b, now) - writeNeed(a, now))
    .map(([k]) => k)
}

/**
 * Wiederholen mit Zeichen (Einstellung reviewZeichen): mischt fällige Schreibkarten als Schreibübungen in die Runde,
 * gleichmäßig verteilt, damit Wörter und Zeichen sich abwechseln. Wörter, die die Runde schon schreibt, kommen nicht
 * doppelt.
 */
export function mixDueWriting(plan: readonly Exercise[], due: readonly string[], max = REVIEW_WRITE_MAX): Exercise[] {
  const written = new Set(plan.flatMap((e) => (e.kind === 'write' ? [e.key] : [])))
  const keys = due.filter((k) => !written.has(k)).slice(0, max)
  // Stelle im Plan, vor der die i-te Schreibübung steht; grenzt sie an eine andere Schreibübung, rückt sie weiter
  const isWrite = (j: number) => plan[j]?.kind === 'write'
  const at: number[] = []
  for (let i = 0; i < keys.length; i++) {
    let j = Math.round(((i + 1) * plan.length) / (keys.length + 1))
    while (j < plan.length && (isWrite(j - 1) || isWrite(j) || (i > 0 && j <= at[i - 1]))) j++
    at.push(j)
  }
  const out: Exercise[] = []
  let k = 0
  for (let j = 0; j <= plan.length; j++) {
    while (k < keys.length && at[k] === j) out.push({ kind: 'write', key: keys[k++] })
    if (j < plan.length) out.push(plan[j])
  }
  return out
}
