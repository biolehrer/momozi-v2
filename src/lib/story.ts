// Geschichte und Gespräch lesen (später auch hören): erst der Text für sich, dann jede Frage einzeln, in der
// Reihenfolge des Texts; im Gespräch je Sprecher eine Seite für die Sprechblasen; Antippen einer Zeile deckt Pinyin und
// Übersetzung auf. Reine Rechenlogik für views/Story.svelte.
import type { ReadingText, TextLine, TextQuestion } from './content.ts'

/**
 * Fragen in der Reihenfolge des Texts: nach der Stelle ihrer Zeile `at`, Fragen ohne `at` (oder mit einer Zeile, die es
 * nicht gibt) am Ende. Sonst bleibt die Reihenfolge der Daten.
 */
export function questionOrder(text: Pick<ReadingText, 'lines' | 'questions'>): TextQuestion[] {
  const pos = new Map(text.lines.map((l, i) => [l.id, i]))
  const end = text.lines.length
  const at = (q: TextQuestion) => (q.at !== undefined ? (pos.get(q.at) ?? end) : end)
  return [...text.questions].sort((a, b) => at(a) - at(b))
}

/** Hilfe zu einer Zeile: keine, fehlendes Pinyin aufgedeckt, dazu die Übersetzung */
export type LineHelp = 'keine' | 'pinyin' | 'übersetzung'

/**
 * Antippen einer Zeile deckt Schritt für Schritt auf: erst das Pinyin, das über einigen Wörtern fehlt (Pinyin-Stufe
 * „Automatisch“ oder „Aus“), dann die Übersetzung, beim nächsten Antippen ist beides wieder zu. Fehlt kein Pinyin,
 * kommt gleich die Übersetzung.
 */
export function nextLineHelp(help: LineHelp, pinyinMissing: boolean): LineHelp {
  if (help === 'keine') return pinyinMissing ? 'pinyin' : 'übersetzung'
  return help === 'pinyin' ? 'übersetzung' : 'keine'
}

/** Fortschrittsbalken: der Text zählt als ein Schritt (gelesen, sobald man zu den Fragen geht), jede gelöste Frage als einer */
export function readingShare(read: boolean, solved: number, questions: number): number {
  return Math.min(1, ((read ? 1 : 0) + solved) / (1 + questions))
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

/**
 * Zeilen im Gespräch, über denen der Name steht: wenn auf ihrer Seite jemand anderes spricht als zuletzt auf dieser
 * Seite. Im Gespräch zu zweit steht so jeder Name nur einmal, wie in einem Chat, und der Text braucht weniger Platz.
 */
export function namedLines(lines: readonly Pick<TextLine, 'id' | 'who'>[], sides: ReadonlyMap<string, 'left' | 'right'>): Set<string> {
  const last = new Map<'left' | 'right', string>()
  const named = new Set<string>()
  for (const { id, who } of lines) {
    if (!who) continue
    const side = sides.get(who) ?? 'left'
    if (last.get(side) !== who) named.add(id)
    last.set(side, who)
  }
  return named
}
