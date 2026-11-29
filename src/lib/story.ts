// Geschichte und Gespräch lesen (später auch hören): die Zeilen der Reihe nach, jede Frage direkt nach ihrer Zeile
// `at`, Fragen ohne `at` (oder mit einer Zeile, die es nicht gibt) am Ende; im Gespräch je Sprecher eine Seite für die
// Sprechblasen. Reine Rechenlogik für views/Story.svelte.
import type { ReadingText, TextLine, TextQuestion } from './content.ts'

export type StoryItem = { kind: 'line'; line: TextLine } | { kind: 'question'; question: TextQuestion; number: number }

export function storyItems(text: Pick<ReadingText, 'lines' | 'questions'>): StoryItem[] {
  const ids = new Set(text.lines.map((l) => l.id))
  const after = new Map<string, TextQuestion[]>()
  const end: TextQuestion[] = []
  for (const q of text.questions) {
    if (q.at && ids.has(q.at)) after.set(q.at, [...(after.get(q.at) ?? []), q])
    else end.push(q)
  }
  const items: StoryItem[] = []
  let number = 0
  const ask = (qs: readonly TextQuestion[]) => qs.forEach((question) => items.push({ kind: 'question', question, number: ++number }))
  for (const line of text.lines) {
    items.push({ kind: 'line', line })
    ask(after.get(line.id) ?? [])
  }
  ask(end)
  return items
}

/**
 * Wie viele Teile der Geschichte zu sehen sind, wenn `solved` Fragen gelöst sind: alle Zeilen bis einschließlich der
 * nächsten offenen Frage, ohne offene Frage alles. So liest man Abschnitt für Abschnitt, und eine Frage steht direkt
 * nach der Zeile, um die es geht.
 */
export function visibleCount(items: readonly StoryItem[], solved: number): number {
  let q = 0
  for (const [i, item] of items.entries()) if (item.kind === 'question' && q++ === solved) return i + 1
  return items.length
}

/**
 * Seite der Sprechblasen je Sprecher im Gespräch: die Rolle der Lernenden (`role`) rechts wie eigene Nachrichten, alle
 * anderen links. Ohne Rolle steht, wer zuerst spricht, links, der Nächste rechts, weitere abwechselnd.
 */
export function chatSides(text: Pick<ReadingText, 'lines' | 'role'>): Map<string, 'left' | 'right'> {
  const sides = new Map<string, 'left' | 'right'>()
  for (const { who } of text.lines) {
    if (!who || sides.has(who)) continue
    sides.set(who, text.role ? (who === text.role ? 'right' : 'left') : sides.size % 2 ? 'right' : 'left')
  }
  return sides
}
