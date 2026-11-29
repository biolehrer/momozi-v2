// Geschichte und Gespräch lesen (später auch hören): erst der Text für sich, dann jede Aufgabe einzeln, in der
// Reihenfolge der Daten (Verständnisfragen, Lücke, Reihenfolge, Wortpaare); im Gespräch je Sprecher eine Seite für die
// Sprechblasen. Beim Lesen deckt Antippen eines Wortes erst sein fehlendes Pinyin auf, dann seine Bedeutung: höchstens
// WORD_HELPS Worthilfen je Text, jede zählt als Fehler. Ganze Sätze übersetzt gibt es erst nach den Aufgaben zum
// Nachlesen (Antippen einer Zeile). Reine Rechenlogik für views/Story.svelte.
import type { ReadingText, TextGap, TextLine } from './content.ts'
import { wordItem, type ItemId } from './memory.ts'
import { shuffle, type Rng } from './rng.ts'

/** Lücke: das richtige Wort (`words[gap]` der Zeile) und die drei Antworten gemischt */
export function gapChoices(task: Pick<TextGap, 'gap' | 'wrong'>, line: Pick<TextLine, 'words'>, rng: Rng): { right: string; options: string[] } {
  const right = line.words[task.gap]
  return { right, options: shuffle([right, ...task.wrong], rng) }
}

/** Reihenfolge: die Zeilen gemischt, aber nie schon in der richtigen Reihenfolge (sonst um eins verschoben) */
export function orderDeck(lines: readonly string[], rng: Rng): string[] {
  const deck = shuffle(lines, rng)
  if (deck.length > 1 && deck.every((id, i) => id === lines[i])) deck.push(deck.shift()!)
  return deck
}

/**
 * Antippen einer Zeile in der Reihenfolge-Aufgabe: Sie bekommt die nächste Nummer. Eine schon nummerierte Zeile gibt
 * ihre Nummer zurück und alle späteren mit, so lässt sich ab dort neu ordnen.
 */
export function orderPick(picked: readonly string[], id: string): string[] {
  const at = picked.indexOf(id)
  return at < 0 ? [...picked, id] : picked.slice(0, at)
}

/** so viele Wörter darf man beim Lesen eines Texts aufdecken (ihre Bedeutung); jedes zählt als Fehler */
export const WORD_HELPS = 3

/**
 * Was Antippen eines Wortes beim Lesen bewirkt: pinyin – sein fehlendes Pinyin aufdecken (kostet nichts);
 * bedeutung – seine Bedeutung zeigen, das kostet eine Worthilfe; wieder – die Bedeutung ist schon aufgedeckt (kostet
 * nichts mehr); aus – keine Worthilfe mehr übrig
 */
export type WordTap = 'pinyin' | 'bedeutung' | 'wieder' | 'aus'

/**
 * Antippen des Wortes `key` beim Lesen: Steht kein Pinyin darüber (`pinyinShown`), wird erst das aufgedeckt, sonst die
 * Bedeutung, solange von `limit` Worthilfen noch welche übrig sind. `helped`: Wörter, deren Bedeutung schon aufgedeckt ist.
 */
export function wordTap(key: string, pinyinShown: boolean, helped: readonly string[], limit = WORD_HELPS): WordTap {
  if (helped.includes(key)) return 'wieder'
  if (!pinyinShown) return 'pinyin'
  return helped.length < limit ? 'bedeutung' : 'aus'
}

/**
 * Ergebnis eines Texts für den Lernstand: richtig sind die Aufgaben, die beim ersten Versuch stimmten; jede Worthilfe
 * zählt als Fehler und bringt ihr Wort als nicht gewusst in die Lernkartei, ebenso `missed` (Wörter einer verfehlten
 * Lücke oder falsch zugeordneter Paare)
 */
export function readingResult(
  firstTry: number,
  tasks: number,
  helped: readonly string[],
  missed: readonly ItemId[] = [],
): { first: Record<ItemId, boolean>; correct: number; answered: number } {
  const first = Object.fromEntries([...helped.map(wordItem), ...missed].map((id) => [id, false]))
  return { first, correct: firstTry, answered: tasks + helped.length }
}

/** Hilfe zu einer Zeile beim Nachlesen: keine, fehlendes Pinyin aufgedeckt, dazu die Übersetzung */
export type LineHelp = 'keine' | 'pinyin' | 'übersetzung'

/**
 * Nachlesen nach den Fragen: Antippen einer Zeile deckt Schritt für Schritt auf, erst das Pinyin, das über einigen
 * Wörtern fehlt (Pinyin-Stufe „Automatisch“ oder „Aus“), dann die Übersetzung, beim nächsten Antippen ist beides wieder
 * zu. Fehlt kein Pinyin, kommt gleich die Übersetzung.
 */
export function nextLineHelp(help: LineHelp, pinyinMissing: boolean): LineHelp {
  if (help === 'keine') return pinyinMissing ? 'pinyin' : 'übersetzung'
  return help === 'pinyin' ? 'übersetzung' : 'keine'
}

/** Fortschrittsbalken: der Text zählt als ein Schritt (gelesen, sobald man zu den Aufgaben geht), jede gelöste als einer */
export function readingShare(read: boolean, solved: number, tasks: number): number {
  return Math.min(1, ((read ? 1 : 0) + solved) / (1 + tasks))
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
