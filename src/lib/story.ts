// Geschichte und Gespräch lesen (später auch hören): erst der Text für sich, dann jede Aufgabe einzeln, in der
// Reihenfolge der Daten (Verständnisfragen, Lücke, Reihenfolge, Wortpaare, im Gespräch und im Podcast auch „Was hörst du?“
// und „Wer sagt das?“); im Gespräch je Sprecher eine Seite für die
// Sprechblasen. Beim Lesen deckt Antippen eines Wortes erst sein fehlendes Pinyin auf, dann seine Bedeutung: nur
// wenige Worthilfen je Text (wordHelps), kein Fehler, ihr Wort kommt in die Wiederholung. Ganze Sätze übersetzt gibt
// es erst nach den Aufgaben zum Nachlesen (Antippen einer Zeile). Im Rollenspiel wählen die Lernenden an Zeilen ihrer
// Rolle aus drei Antworten, was sie sagen (choiceDeck, shownLine, otherFitting). Reine Rechenlogik für views/Story.svelte.
import type { ReadingText, TextForm, TextGap, TextLine, TextLook } from './content.ts'
import type { IconName } from './icons.ts'
import { wordItem, type ItemId } from './memory.ts'
import { shuffle, type Rng } from './rng.ts'
import { wordHelps } from './text-shape.ts'

/**
 * Name und Symbol eines Texts im Pfad und beim Lesen: Alltagstexte (ab HSK 3) heißen nach ihrer Textsorte, damit die
 * neue Art zu lesen schon vorher sichtbar ist; sonst Geschichte
 */
export function storyKind(form: TextForm | undefined): { name: string; icon: IconName } {
  if (form === 'nachricht') return { name: 'Nachricht', icon: 'phone' }
  if (form === 'aushang') return { name: 'Aushang', icon: 'notice' }
  if (form === 'artikel') return { name: 'Zeitungsartikel', icon: 'newspaper' }
  return { name: 'Geschichte', icon: 'book' }
}

/** Lücke: das richtige Wort (`words[gap]` der Zeile) und die drei Antworten gemischt */
export function gapChoices(task: Pick<TextGap, 'gap' | 'wrong'>, line: Pick<TextLine, 'words'>, rng: Rng): { right: string; options: string[] } {
  const right = line.words[task.gap]
  return { right, options: shuffle([right, ...task.wrong], rng) }
}

/** so viele Übersetzungen stehen bei „Was hörst du?“ zur Wahl */
export const HEAR_OPTIONS = 3

/**
 * Was hörst du?: aus den Zeilen der Aufgabe eine, die gespielt wird (bei jedem Durchgang zufällig), dazu die Zeilen, deren
 * Übersetzungen zur Wahl stehen: die gespielte und zwei andere aus der Aufgabe, gemischt
 */
export function hearChoices(lines: readonly string[], rng: Rng): { line: string; options: string[] } {
  const [line, ...rest] = shuffle(lines, rng)
  return { line, options: shuffle([line, ...rest.slice(0, HEAR_OPTIONS - 1)], rng) }
}

/**
 * Abschnitt, nach dem eine Frage fragt (`from` bis `at`): die IDs seiner Zeilen in Textreihenfolge. Steht eine der beiden
 * nicht im Text oder `from` hinter `at`, nur `at`
 */
export function spanOf(lines: readonly Pick<TextLine, 'id'>[], from: string, at: string): string[] {
  const a = lines.findIndex((l) => l.id === from)
  const b = lines.findIndex((l) => l.id === at)
  return a < 0 || b < a ? [at] : lines.slice(a, b + 1).map((l) => l.id)
}

/** Block der Leseansicht: ein Absatz im Fließtext oder eine Überschrift oder Unterschrift eines Alltagstexts */
export interface TextBlock<L> {
  look: 'para' | TextLook
  lines: L[]
}

/**
 * Teilt die Zeilen in Blöcke: Ein neuer Absatz beginnt an jeder Zeile mit `para`; eine Zeile mit `look` (Überschrift,
 * Unterschrift) steht für sich, aufeinanderfolgende mit demselben `look` zusammen.
 */
export function textBlocks<L extends Pick<TextLine, 'para' | 'look'>>(lines: readonly L[]): TextBlock<L>[] {
  const blocks: TextBlock<L>[] = []
  for (const line of lines) {
    const look = line.look ?? 'para'
    const last = blocks[blocks.length - 1]
    if (last && last.look === look && !(look === 'para' && line.para)) last.lines.push(line)
    else blocks.push({ look, lines: [line] })
  }
  return blocks
}

/** Leseansicht im Fließtext: Geschichten mit Absätzen und Alltagstexte; sonst steht jede Zeile für sich */
export function readsAsFlow(text: Pick<ReadingText, 'form' | 'lines'>): boolean {
  return !!text.form || text.lines.some((l) => l.para)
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

/**
 * so viele Wörter darf man beim Lesen eines Texts aufdecken (ihre Bedeutung): der Grundwert;
 * je Stufe gilt wordHelps (lib/text-shape.ts), ab HSK 3 sind es mehr, weil die Texte länger sind
 */
export const WORD_HELPS = wordHelps(1)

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
 * Ergebnis eines Texts für den Lernstand: richtig sind die Aufgaben, die beim ersten Versuch stimmten. Eine Worthilfe ist
 * kein Fehler (Nachschlagen soll nicht abschrecken, sonst wird geraten), bringt ihr Wort aber als nicht gewusst in die
 * Lernkartei, ebenso `missed` (Wörter einer verfehlten Lücke oder falsch zugeordneter Paare)
 */
export function readingResult(
  firstTry: number,
  tasks: number,
  helped: readonly string[],
  missed: readonly ItemId[] = [],
): { first: Record<ItemId, boolean>; correct: number; answered: number } {
  const first = Object.fromEntries([...helped.map(wordItem), ...missed].map((id) => [id, false]))
  return { first, correct: firstTry, answered: tasks }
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

/**
 * Fortschrittsbalken: der Text zählt als ein Schritt (gelesen, sobald man zu den Aufgaben geht), jede gelöste Aufgabe
 * als einer, im Rollenspiel auch jede beantwortete Zeile der eigenen Rolle (`turns` von `turnsTotal`)
 */
export function readingShare(read: boolean, solved: number, tasks: number, turns = 0, turnsTotal = 0): number {
  return Math.min(1, ((read ? 1 : 0) + solved + turns) / (1 + tasks + turnsTotal))
}

/**
 * Antwort zur Wahl im Rollenspiel: `key` ist die ID der Zeile oder Antwort, die passt (`line`: so steht sie dann im
 * Gespräch), bei einer, die nicht passt, `<Zeilen-ID>:<Stelle>` mit `why`
 */
export interface ChoiceOption {
  key: string
  zh: string
  words: string[]
  spoken: string
  de: string
  fits: boolean
  why?: string
  line?: TextLine
}

/** Antworten passen, die eine Zeile der eigenen Rolle haben kann: die Zeile selbst und `choice.also` (mit ihrem Sprecher) */
export function fittingLines(line: TextLine): TextLine[] {
  const { choice, ...own } = line
  return [own, ...(choice?.also ?? []).map((alt) => ({ ...alt, who: line.who }))]
}

/** die drei Antworten einer Zeile mit `choice`, gemischt; ohne `choice` keine */
export function choiceDeck(line: TextLine, rng: Rng): ChoiceOption[] {
  if (!line.choice) return []
  const fitting = fittingLines(line).map((l): ChoiceOption => ({ key: l.id, zh: l.zh, words: l.words, spoken: l.spoken, de: l.de, fits: true, line: l }))
  const wrong = line.choice.wrong.map((w, i): ChoiceOption => ({ key: `${line.id}:${i}`, zh: w.zh, words: w.words, spoken: w.spoken, de: w.de, fits: false, why: w.why }))
  return shuffle([...fitting, ...wrong], rng)
}

/** so steht die Zeile im Gespräch: nach der Wahl die gewählte Antwort (`chosen`: ihre ID), sonst die Zeile selbst */
export function shownLine(line: TextLine, chosen?: string): TextLine {
  return fittingLines(line).find((l) => l.id === chosen) ?? fittingLines(line)[0]
}

/** was nach der Wahl außerdem gepasst hätte („Auch richtig“): die übrigen passenden Antworten */
export function otherFitting(line: TextLine, chosen: string): TextLine[] {
  return line.choice ? fittingLines(line).filter((l) => l.id !== chosen) : []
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
