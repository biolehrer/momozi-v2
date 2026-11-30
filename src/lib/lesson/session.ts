// Ablauf einer laufenden Übungsrunde (Lektion oder Wiederholung): Übung für Übung. Falsch Beantwortetes kommt ein
// paar Übungen später noch einmal, höchstens MAX_RETRIES-mal, mit neu gemischten Antworten (remixed). Der
// Fortschrittsbalken hat ein festes Ziel: Er zählt die Übungen der ursprünglichen Folge, eine Wiederholung nach einem
// Fehler bewegt ihn nicht.
// Für die Lernkartei zählt je Wort oder Satz nur der erste Versuch der Runde.
// Reine Rechenlogik ohne Svelte-Zustand, damit sie sich testen lässt.
import type { ItemId } from '../memory.ts'
import type { Rng } from '../rng.ts'
import { isGraded, itemsOf, remixed, type Exercise } from './exercises.ts'

export const MAX_RETRIES = 2
/** so viele Übungen später kommt eine falsch beantwortete wieder */
export const RETRY_GAP = 3

export interface SessionEntry {
  ex: Exercise
  /** 0 beim ersten Mal, dann 1, 2 … nach Fehlern */
  tries: number
}

export interface Session {
  queue: SessionEntry[]
  /** Übungen der ursprünglichen Folge */
  total: number
  /** davon erledigt: gesehen, richtig beantwortet oder nach der letzten Wiederholung */
  done: number
  /** erster Versuch je Wort oder Satz (für die Lernkartei) */
  first: Record<ItemId, boolean>
  /** Abfragen beim ersten Versuch: richtig und insgesamt (Vorstellen und Erklären zählen nicht) */
  correct: number
  answered: number
  /** so oft kommt eine falsch beantwortete Übung wieder (fehlt: MAX_RETRIES; Einstufungstest: 0) */
  retries?: number
}

export function startSession(plan: readonly Exercise[], retries = MAX_RETRIES): Session {
  return { queue: plan.map((ex) => ({ ex, tries: 0 })), total: plan.length, done: 0, first: {}, correct: 0, answered: 0, retries }
}

export function currentEntry(s: Session): SessionEntry | undefined {
  return s.queue[0]
}

export function isFinished(s: Session): boolean {
  return s.queue.length === 0
}

/** Anteil erledigter Übungen (0–1) */
export function progressOf(s: Session): number {
  return s.total ? s.done / s.total : 1
}

/**
 * Antwort auf die aktuelle Übung eintragen. Vorstellungen, Erklärungen und Sprechübungen mit `correct = true`
 * weiterschalten; sie zählen nicht als Antwort.
 * `wrongItems`: bei Übungen mit mehreren Elementen (Paare) die, bei denen ein Fehler passiert ist.
 * Kommt eine Übung nach einem Fehler wieder, stehen ihre Antworten an anderen Stellen (`rng` mischt sie).
 */
export function answer(s: Session, correct: boolean, wrongItems: readonly ItemId[] = [], rng: Rng = Math.random): Session {
  const [head, ...rest] = s.queue
  if (!head) return s
  const first = { ...s.first }
  let { done, answered } = s
  let right = s.correct
  const quiz = isGraded(head.ex)
  if (quiz) {
    for (const id of itemsOf(head.ex)) {
      if (!(id in first)) first[id] = head.ex.kind === 'pairs' ? !wrongItems.includes(id) : correct
    }
    if (head.tries === 0) {
      answered++
      if (correct) right++
    }
  }
  // Paare werden ohnehin bis zum Ende gelöst; alles andere kommt nach einem Fehler noch einmal
  const retry = quiz && !correct && head.ex.kind !== 'pairs' && head.tries < (s.retries ?? MAX_RETRIES)
  const queue = [...rest]
  if (retry) queue.splice(Math.min(RETRY_GAP, queue.length), 0, { ex: remixed(head.ex, rng), tries: head.tries + 1 })
  else done++
  return { ...s, queue, first, done, answered, correct: right }
}

/**
 * Noch ausstehende Übungen entfernen, auf die `drop` zutrifft (z. B. Sprechübungen nach „Ich kann gerade nicht
 * sprechen“). Der Balken bleibt stimmig: Das Ziel schrumpft um die entfernten Übungen der ursprünglichen Folge.
 */
export function dropPending(s: Session, drop: (e: Exercise) => boolean): Session {
  const queue = s.queue.filter((q) => !drop(q.ex))
  if (queue.length === s.queue.length) return s
  // jeder Eintrag der Warteschlange steht für genau eine noch nicht erledigte Übung der ursprünglichen Folge
  return { ...s, queue, total: s.total - (s.queue.length - queue.length) }
}
