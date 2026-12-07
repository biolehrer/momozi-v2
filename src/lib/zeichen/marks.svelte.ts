// Markierte (⚑) und ausgeblendete Wörter unter „Zeichen üben“ (aus Momozì): je Wort, unabhängig vom Deck, wie der
// Lernstand. Gespeichert in IndexedDB (meta „zeichen:marks“).
import { getMeta, setMeta } from '../db'
import { wordKey, type Word } from '../types'

export interface Mark {
  /** markiert, etwa als Problemwort: landet im automatischen Deck „Markiert“ */
  flag?: boolean
  /** ausgeblendet: kommt beim Üben und Zeichnen nicht mehr dran, bis es wieder eingeblendet wird */
  hidden?: boolean
  /** letzte Änderung (ms) */
  at: number
  /** das Wort selbst, damit „Markiert“ Wörter aus jedem Deck (auch aus dem Wörterbuch) zeigen kann */
  word: Word
}

export const MARKS_META = 'zeichen:marks'
const KEY = MARKS_META

export const marks = $state({ map: {} as Record<string, Mark> })

export async function loadMarks() {
  marks.map = (await getMeta<Record<string, Mark>>(KEY)) ?? {}
}

export function isFlagged(w: Word): boolean {
  return !!marks.map[wordKey(w)]?.flag
}

export function isHidden(w: Word): boolean {
  return !!marks.map[wordKey(w)]?.hidden
}

/** Markieren bzw. Ausblenden setzen oder aufheben */
export async function setMark(w: Word, change: { flag?: boolean; hidden?: boolean }) {
  const k = wordKey(w)
  const prev = marks.map[k]
  const word: Word = { s: w.s, n: w.n, m: w.m, ...(w.x ? { x: w.x } : {}), ...(w.h ? { h: w.h } : {}), ...(w.a?.length ? { a: [...w.a] } : {}) }
  marks.map[k] = { flag: prev?.flag, hidden: prev?.hidden, ...change, at: Date.now(), word }
  await setMeta(KEY, marks.map)
}

/** alle markierten Wörter, zuletzt markierte zuerst (auch ausgeblendete; geübt werden die nicht) */
export function flaggedWords(): Word[] {
  return Object.values(marks.map)
    .filter((m) => m.flag)
    .sort((a, b) => b.at - a.at)
    .map((m) => m.word)
}
