// Zeichen schreiben in den Runden des Lernpfads (Teil einer Lektion, Training, Wiederholung; Anzeige:
// components/zeichen/WriteQuiz.svelte in views/Lesson.svelte). Wunsch des Nutzers vom 6.12.2026: Schreiben soll nicht nur
// in den eigenen Zeichen-Knoten vorkommen, sondern auch gemischt in Trainings und normalen Übungen.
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
