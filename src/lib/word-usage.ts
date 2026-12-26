// Gebrauch von Wörtern auf der Karte „Neues Wort“ (content/hskN/word-usage.json, Doku: docs/lerninhalte.md, Prüfung:
// scripts/content/usage-rules.ts). Zwei Arten von Hinweisen:
//   - Gebrauchszeile: wann und wie man das Wort sagt, nicht nur was es heißt (没事: „schon gut“ nach einer
//     Entschuldigung, „kein Problem“ nach einem Dank …). Steht immer auf der Karte des Wortes.
//   - Wortgruppe: Wörter mit gleicher oder fast gleicher deutscher Bedeutung, aber anderem Gebrauch (对不起 und
//     不好意思, beide „Entschuldigung“). Jede Zeile der Gruppe ist die Gebrauchszeile ihrer Wörter, dazu ein
//     Kurzhinweis (`cue`), der auf jeder Übungskarte unter der Bedeutung steht (usageCue): Dort ist die Bedeutung oft
//     die Frage, und ohne Hinweis ließe „Entschuldigung!“ offen, ob 对不起 oder 不好意思 gemeint ist. Kommt im Lernpfad
//     ein Wort der Gruppe, das man mit einem früheren verwechseln könnte, folgt nach dem Vorstellen der neuen Wörter
//     ein kurzer Einschub „Unterschied“ (compareView): die Zeilen der bekannten Wörter der Gruppe und bis zu drei
//     Fragen „Was passt besser?“ zu Alltagslagen (`quiz`). Unter „Zeichen üben“ steht die Gruppe als „Nicht
//     verwechseln“ beim Wort (referenceView). Kommt ein Wort erst später zu einem früheren in eine Zeile (要, später
//     需要), erscheint sein Teil der Zeile (`later`) erst mit ihm; Einschübe zeigen nur Wörter, die man schon kennt.
// Nur abstreifbares TypeScript und Importe mit Endung: die Inhaltsprüfung nutzt dieselbe Logik.
import { newWordsOf, partsOf } from './content.ts'
import type { WordSense } from './word-examples.ts'

/** Eine Zeile einer Wortgruppe: für welche Wörter sie gilt und wie man sie gebraucht */
export interface UsageLine {
  words: string[]
  text: string
  /**
   * Zusatz für ein Wort, das erst später zu einem früheren in die Zeile kommt (要 aus HSK 1, 需要 aus HSK 3): erscheint
   * erst, wenn alle Wörter der Zeile drankamen. `text` liest man schon beim ersten Wort der Zeile.
   */
  later?: string
  /** Kurzhinweis für die Übungskarten, ohne chinesische Zeichen („echter Fehler, es tut dir leid“) */
  cue?: string
}

/** Text einer Zeile für jemanden, der die Wörter kennt, für die `known` gilt: der Zusatz `later` erst mit allen Wörtern */
export function lineText(line: UsageLine, known: (key: string) => boolean = () => true): string {
  return line.later && line.words.every(known) ? `${line.text} ${line.later}` : line.text
}

/** Eine Zeile, wie man sie an einer Stelle des Pfads sieht: nur die bekannten Wörter, den Zusatz erst mit allen */
function shownLine(line: UsageLine, known: (key: string) => boolean): UsageLine {
  return { words: line.words.filter(known), text: lineText(line, known), ...(line.cue ? { cue: line.cue } : {}) }
}

/** Frage im Einschub „Unterschied“: Welches Wort passt besser zu dieser Lage? */
export interface UsageQuiz {
  /** die Lage, auf Deutsch */
  text: string
  answer: string
  /** Wörter der Gruppe, die hier nicht passen */
  wrong: string[]
}

/** Wörter mit gleicher oder fast gleicher deutscher Bedeutung, aber anderem Gebrauch */
export interface WordGroup {
  id: string
  /** die gemeinsame deutsche Bedeutung, kurz („Entschuldigung“, „können“) */
  de: string
  lines: UsageLine[]
  /** Faustregel, steht unter den Zeilen, sobald die Gruppe auf einer Karte erscheint */
  tip?: string
  quiz?: UsageQuiz[]
}

/** Wörter, die sich eine deutsche Bedeutung teilen, ohne dass man sie im Chinesischen verwechselt (nur für die Prüfung) */
export interface DistinctWords {
  words: string[]
  why: string
}

export interface WordUsageFile {
  level: number
  reviewed?: { by: string; date: string }
  /** Gebrauchszeilen einzelner Wörter ohne Gruppe (Wortschlüssel → Text) */
  usage?: Record<string, string>
  groups?: WordGroup[]
  distinct?: DistinctWords[]
  /** deutsche Übersetzung der Beispielsätze in den Gebrauchszeilen (Satz wie im Text → Deutsch) */
  examples?: Record<string, string>
  /** Bedeutungen von Wörtern mit mehreren Funktionen (在, 了, 吧 …) für ihre Beispielsätze (lib/word-examples.ts) */
  senses?: Record<string, WordSense[]>
}

/** Was die Karte „Neues Wort“ zum Gebrauch zeigt */
export interface UsageView {
  /** Gebrauchszeilen des Wortes selbst */
  own: string[]
  /** je Gruppe, in der man das Wort verwechseln könnte: die Zeilen der schon bekannten Wörter */
  confusable: { id: string; de: string; lines: UsageLine[]; tip?: string }[]
}

/** Trenner, wenn ein Wort in mehreren Gruppen steht (想 bei „möchten“ und „denken“) */
export const CUE_SEP = ' · '

/**
 * Kurzhinweis zum Gebrauch eines Wortes für die Übungskarten: die Hinweise seiner Zeilen in allen Gruppen, ohne
 * Wiederholung; '' für Wörter ohne Gruppe. Mit `known` nur aus Gruppen, in denen man ein Wort einer anderen Zeile schon
 * kennt: Erst dann gibt es etwas zu verwechseln, sonst wiederholt der Hinweis nur die Bedeutung (叫 in HSK 1, wo man
 * weder 让 noch 喊 kennt).
 */
export function usageCue(key: string, index: UsageIndex, known?: (k: string) => boolean): string {
  const cues: string[] = []
  for (const g of index.groupsOf.get(key) ?? []) {
    if (known && !g.lines.some((l) => !l.words.includes(key) && l.words.some((w) => w !== key && known(w)))) continue
    for (const l of g.lines) if (l.cue && l.words.includes(key) && !cues.includes(l.cue)) cues.push(l.cue)
  }
  return cues.join(CUE_SEP)
}

/** Stehen zwei Wörter in einer Gruppe auf verschiedenen Zeilen? Dann lehrt der Kurs ihren Unterschied. */
export function taughtApart(a: string, b: string, index: UsageIndex): boolean {
  return (index.groupsOf.get(a) ?? []).some((g) => {
    const la = g.lines.findIndex((l) => l.words.includes(a))
    const lb = g.lines.findIndex((l) => l.words.includes(b))
    return lb >= 0 && la !== lb
  })
}

/** Gebrauch und Gruppen aller geladenen Stufen, nach Wort nachschlagbar */
export interface UsageIndex {
  usage: ReadonlyMap<string, string>
  /** Gruppen, in denen ein Wort vorkommt */
  groupsOf: ReadonlyMap<string, readonly WordGroup[]>
  /** Gruppen nach id */
  groups: ReadonlyMap<string, WordGroup>
  /** Übersetzungen der Beispielsätze aller Stufen */
  examples: ReadonlyMap<string, string>
  /** Bedeutungen je Wort für die Beispielsätze (lib/word-examples.ts) */
  senses: ReadonlyMap<string, readonly WordSense[]>
}

export function usageIndex(files: readonly WordUsageFile[]): UsageIndex {
  const usage = new Map<string, string>()
  const groupsOf = new Map<string, WordGroup[]>()
  const groups = new Map<string, WordGroup>()
  const examples = new Map<string, string>()
  const senses = new Map<string, readonly WordSense[]>()
  for (const f of files) {
    for (const [k, list] of Object.entries(f.senses ?? {})) senses.set(k, list)
    for (const [k, text] of Object.entries(f.usage ?? {})) usage.set(k, text)
    for (const [zh, de] of Object.entries(f.examples ?? {})) examples.set(zh, de)
    for (const g of f.groups ?? []) {
      groups.set(g.id, g)
      for (const k of new Set(g.lines.flatMap((l) => l.words))) groupsOf.set(k, [...(groupsOf.get(k) ?? []), g])
    }
  }
  return { usage, groupsOf, groups, examples, senses }
}

/**
 * Beispielsätze in einem Text: chinesische Stellen, die mit 。？！ enden (我在家。, 我叫丽娜，你呢？). Einzelne
 * Wörter oder Wendungen ohne Satzzeichen (谢谢你) zählen nicht.
 */
export function exampleSentences(text: string): string[] {
  return text.match(SENTENCE) ?? []
}

const SENTENCE = /[\p{Script=Han}，、]+[。？！]/gu

export interface UsagePart {
  text: string
  /** Übersetzung, wenn `text` ein übersetzter Beispielsatz ist: Er steht dann in eigener Zeile, sie direkt darunter */
  de?: string
}

/**
 * Gebrauchszeile in Stücke geteilt, damit die Übersetzung unter ihrem Satz steht und nicht am Ende der Zeile, wo man sie
 * auf ein späteres Beispiel bezöge („Zählt Stockwerke: 这个楼有二十层。 Mit Zahl davor auch: 五层.“). Text um die
 * Sätze bleibt, wie er ist; Leerzeichen an den Schnittstellen fallen weg.
 */
export function usageParts(text: string, index: UsageIndex): UsagePart[] {
  const parts: UsagePart[] = []
  let at = 0
  for (const m of text.matchAll(SENTENCE)) {
    const de = index.examples.get(m[0])
    if (!de) continue
    const before = text.slice(at, m.index).trim()
    if (before) parts.push({ text: before })
    parts.push({ text: m[0], de })
    at = m.index + m[0].length
  }
  const rest = text.slice(at).trim()
  if (rest) parts.push({ text: rest })
  return parts
}

/**
 * Reihenfolge, in der der Pfad die Wörter vorstellt: Lektion für Lektion, darin Teil für Teil, je Teil erst die
 * HSK-Wörter, dann die Zusatzwörter (wie planLesson sie vorstellt).
 */
export function introOrder(path: readonly Parameters<typeof partsOf>[0][]): Map<string, number> {
  const order = new Map<string, number>()
  for (const lesson of path)
    for (const part of partsOf(lesson)) for (const k of newWordsOf(part)) if (!order.has(k)) order.set(k, order.size)
  return order
}

/**
 * Gebrauch eines Wortes auf seiner Karte „Neues Wort“. `order`: introOrder des Pfads. Verwechseln kann man ein Wort
 * nur mit Wörtern, die vor ihm drankamen; Wörter außerhalb des Pfads (order ohne Eintrag) haben nur ihre Zeilen.
 */
export function usageView(key: string, index: UsageIndex, order: ReadonlyMap<string, number>): UsageView {
  const own: string[] = []
  const single = index.usage.get(key)
  if (single) own.push(single)
  const confusable: UsageView['confusable'] = []
  const at = order.get(key)
  const known = (k: string) => at !== undefined && (order.get(k) ?? Infinity) <= at
  for (const g of index.groupsOf.get(key) ?? []) {
    for (const l of g.lines) if (l.words.includes(key)) own.push(lineText(l, known))
    if (at === undefined) continue
    const lines = g.lines
      .filter((l) => !l.words.includes(key) && l.words.some((w) => (order.get(w) ?? Infinity) < at))
      .map((l) => shownLine(l, known))
    if (lines.length) confusable.push({ id: g.id, de: g.de, lines, ...(g.tip ? { tip: g.tip } : {}) })
  }
  return { own, confusable }
}

/** höchstens so viele Fragen „Was passt besser?“ in einem Einschub */
export const COMPARE_QUIZ = 3

/** Einschub „Unterschied“ im Lernpfad */
export interface CompareView {
  id: string
  de: string
  /** Zeilen der Wörter, die man mit dem neuen kennt, das neue eingeschlossen, in der Folge der Gruppe (nur mit bekannten Wörtern) */
  lines: UsageLine[]
  tip?: string
  /** Fragen, deren Wörter alle schon drankamen, die mit dem neuen Wort zuerst */
  quiz: UsageQuiz[]
}

/** Gruppen, zu denen nach dem Wort ein Einschub „Unterschied“ kommt: ein früheres Wort der Gruppe ist schon bekannt */
export function compareGroups(key: string, index: UsageIndex, order: ReadonlyMap<string, number>): string[] {
  return usageView(key, index, order).confusable.map((c) => c.id)
}

/** Der Einschub zur Gruppe `id`, wie er nach dem Vorstellen von `key` kommt */
export function compareView(id: string, key: string, index: UsageIndex, order: ReadonlyMap<string, number>): CompareView | undefined {
  const g = index.groups.get(id)
  const at = order.get(key)
  if (!g || at === undefined) return undefined
  const known = (k: string) => (order.get(k) ?? Infinity) <= at
  const lines = g.lines.filter((l) => l.words.some(known)).map((l) => shownLine(l, known))
  const ready = (g.quiz ?? []).filter((q) => known(q.answer) && q.wrong.every(known))
  const mine = (q: UsageQuiz) => q.answer === key || q.wrong.includes(key)
  const quiz = [...ready.filter(mine), ...ready.filter((q) => !mine(q))].slice(0, COMPARE_QUIZ)
  return { id: g.id, de: g.de, lines, ...(g.tip ? { tip: g.tip } : {}), quiz }
}

/** Für „Zeichen üben“: die eigenen Zeilen und je Gruppe die Zeilen aller anderen Wörter (zum Nachschlagen) */
export function referenceView(key: string, index: UsageIndex): UsageView {
  const own: string[] = []
  const single = index.usage.get(key)
  if (single) own.push(single)
  const confusable: UsageView['confusable'] = []
  const all = () => true
  for (const g of index.groupsOf.get(key) ?? []) {
    for (const l of g.lines) if (l.words.includes(key)) own.push(lineText(l))
    const lines = g.lines.filter((l) => !l.words.includes(key)).map((l) => shownLine(l, all))
    if (lines.length) confusable.push({ id: g.id, de: g.de, lines, ...(g.tip ? { tip: g.tip } : {}) })
  }
  return { own, confusable }
}
