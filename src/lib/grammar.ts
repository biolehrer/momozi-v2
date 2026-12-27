// Grammatik nachschlagen und gezielt üben: unter „Üben“ → Grammatik (views/GrammarList.svelte) und im Lehrplan
// (views/Syllabus.svelte), beide mit der Grammatikkarte im Fenster (components/GrammarPopup.svelte).
// Eine Regel „hatte“ man, sobald der Teil ihrer Lektion geschafft ist, in dem sie erklärt wird (ruleHad). Erst dann
// steht sie unter „Üben“ und lässt sich üben; nachlesen lässt sich jede Regel auch im Lehrplan. Geübt wird mit den
// Sätzen, die die Regel zeigen (ihre Beispiele, `examples` in grammar.json, und weitere Übungssätze aus späteren Teilen
// und Lektionen in grammar-practice.json), soweit man sie im Lernpfad schon hatte (learnedContent); die Runde selbst
// stellt lib/lesson/setup.ts zusammen (planForGrammar).
// Kultur-Einschübe und Gegenüberstellungen haben dieselbe Form wie Grammatikpunkte und laufen hier mit (insertKind in
// content.ts); Gegenüberstellungen stehen unter „Üben“ in einer eigenen Liste (splitContrasts).
// Reine Rechenlogik ohne Svelte-Zustand.
import {
  insertKind,
  introducedSentencesOf,
  newWordsOf,
  partsOf,
  sentencesByGrammar,
  type GrammarPoint,
  type PathLesson,
} from './content.ts'
import { searchKey } from './pinyin/pinyin.ts'
import type { TextPart } from './zh-text.ts'

/** Wo eine Regel im Lernpfad erklärt wird: Lektion und Teil (ab 0) */
export interface RuleSource {
  lesson: PathLesson
  part: number
}

/** geschaffte Teile einer Lektion (partsDone in progress.ts) */
export type PartsDone = (lesson: PathLesson) => number

const sources = new WeakMap<readonly PathLesson[], ReadonlyMap<string, RuleSource>>()

/** Wo jede Regel des Pfads erklärt wird; Regeln, die keine Lektion einführt, fehlen. Je Pfad einmal berechnet. */
export function ruleSources(path: readonly PathLesson[]): ReadonlyMap<string, RuleSource> {
  const known = sources.get(path)
  if (known) return known
  const out = new Map<string, RuleSource>()
  for (const lesson of path) {
    partsOf(lesson).forEach((p, part) => {
      for (const id of p.grammar) if (!out.has(id)) out.set(id, { lesson, part })
    })
  }
  sources.set(path, out)
  return out
}

/** Hatte man die Regel im Lernpfad? Der Teil, in dem sie erklärt wird, ist geschafft. */
export function ruleHad(src: RuleSource, done: PartsDone): boolean {
  return done(src.lesson) > src.part
}

/** Wörter und Sätze, die man im Lernpfad schon hatte */
export interface Learned {
  words: ReadonlySet<string>
  /** eingeführte Lern- und Übungssätze */
  sentences: ReadonlySet<string>
}

/** Alles aus den geschafften Teilen der Lektionen: ihre neuen Wörter und die Sätze, die sie einführen */
export function learnedContent(path: readonly PathLesson[], done: PartsDone): Learned {
  const words = new Set<string>()
  const sentences = new Set<string>()
  for (const lesson of path) {
    for (const p of partsOf(lesson).slice(0, done(lesson))) {
      newWordsOf(p).forEach((k) => words.add(k))
      introducedSentencesOf(p).forEach((id) => sentences.add(id))
    }
  }
  return { words, sentences }
}

/**
 * Testmodus (alle Lektionen freigeschaltet): dazu alles bis einschließlich der Lektion an Stelle `index`, damit sich
 * jede Regel üben lässt, auch ohne ihre Lektion
 */
export function learnedUpTo(path: readonly PathLesson[], index: number, base: Learned): Learned {
  const all = learnedContent(path.slice(0, index + 1), () => Infinity)
  return { words: new Set([...base.words, ...all.words]), sentences: new Set([...base.sentences, ...all.sentences]) }
}

/** Eintrag in der Liste der Regeln */
export interface RuleEntry {
  id: string
  /** wo sie erklärt wird */
  src: RuleSource
  /** Kultur-Einschub statt Grammatikpunkt */
  culture: boolean
  /** Gegenüberstellung (isContrastCard): steht unter „Üben“ → Grammatik in einer eigenen Liste (splitContrasts) */
  contrast: boolean
}

/** Regeln einer Einheit */
export interface RuleUnit {
  level: number
  id: string
  number: number
  title: string
  /** Symbol der Einheit wie im Lernpfad */
  icon?: string
  rules: RuleEntry[]
}

/** Regeln einer HSK-Stufe, nach Einheiten */
export interface RuleLevel {
  level: number
  units: RuleUnit[]
}

/**
 * Die Regeln des Pfads nach Einheiten, in der Reihenfolge, in der sie drankommen; nur geprüfte (in `grammar`) und nur
 * die, für die `shown` gilt. Einheiten ohne solche Regeln fehlen.
 */
export function rulesByUnit(
  path: readonly PathLesson[],
  grammar: ReadonlyMap<string, Pick<GrammarPoint, 'title'>>,
  shown: (id: string, src: RuleSource) => boolean = () => true,
): RuleUnit[] {
  const units: RuleUnit[] = []
  for (const [id, src] of ruleSources(path)) {
    const point = grammar.get(id)
    if (!point || !shown(id, src)) continue
    const l = src.lesson
    let unit = units.find((u) => u.level === l.level && u.id === l.unitId)
    if (!unit) {
      unit = { level: l.level, id: l.unitId, number: l.unitNumber, title: l.unitTitle, ...(l.unitIcon ? { icon: l.unitIcon } : {}), rules: [] }
      units.push(unit)
    }
    const label = insertKind(point.title).label
    unit.rules.push({ id, src, culture: label === 'Kultur', contrast: label === 'Gegenüberstellung' })
  }
  return units
}

/**
 * Gegenüberstellungen in eine eigene Liste (in Pfad-Reihenfolge), die übrigen Regeln bleiben nach Einheiten; Einheiten,
 * in denen dann nichts mehr steht, fallen weg
 */
export function splitContrasts(units: readonly RuleUnit[]): { contrasts: RuleEntry[]; units: RuleUnit[] } {
  return {
    contrasts: units.flatMap((u) => u.rules.filter((r) => r.contrast)),
    units: units.map((u) => ({ ...u, rules: u.rules.filter((r) => !r.contrast) })).filter((u) => u.rules.length),
  }
}

/** Die Einheiten (aus rulesByUnit) nach HSK-Stufen, Stufen in aufsteigender Reihenfolge; Stufen ohne Regeln fehlen */
export function rulesByLevel(units: readonly RuleUnit[]): RuleLevel[] {
  const levels: RuleLevel[] = []
  for (const u of units) {
    let lv = levels.find((l) => l.level === u.level)
    if (!lv) levels.push((lv = { level: u.level, units: [] }))
    lv.units.push(u)
  }
  return levels.sort((a, b) => a.level - b.level)
}

/** Schlüssel einer Einheit, eindeutig über alle Stufen */
export const unitKey = (u: Pick<RuleUnit, 'level' | 'id'>): string => `${u.level}:${u.id}`

/**
 * Was in der Liste anfangs aufgeklappt ist: die Stufe und die Einheit der zuletzt dazugekommenen Regel (die letzte
 * Einheit der höchsten Stufe), damit das Neueste gleich zu sehen ist und Früheres zugeklappt bleibt
 */
export function initiallyOpen(levels: readonly RuleLevel[]): { level?: number; unit?: string } {
  const lv = levels.at(-1)
  const u = lv?.units.at(-1)
  return lv && u ? { level: lv.level, unit: unitKey(u) } : {}
}

/**
 * Das Beispiel auf der Karte, wie in der Lektion (planLesson in lesson/plan.ts): der erste Lernsatz der Regel in
 * ihrem Teil, sonst ihr erstes Beispiel, das es gibt (`has`)
 */
export function cardExample(
  id: string,
  src: RuleSource,
  examplesOf: (grammarId: string) => readonly string[] | undefined,
  has: (sentenceId: string) => boolean,
): string | undefined {
  const { groups } = sentencesByGrammar(partsOf(src.lesson)[src.part], examplesOf)
  return groups.find((g) => g.grammar === id)?.sentences.find(has) ?? examplesOf(id)?.find(has)
}

/**
 * Sätze, mit denen sich die Regel üben lässt: ihre Beispiele und weitere Übungssätze (`more`, aus grammar-practice.json),
 * soweit man sie im Lernpfad schon hatte und aus Bausteinen bauen kann (`buildable`), erst die Beispiele, dann die
 * übrigen in ihrer Reihenfolge. Übungssätze aus späteren Lektionen kommen so erst dazu, wenn man dort war, und
 * bringen keine unbekannten Wörter mit.
 */
export function ruleSentences(
  point: Pick<GrammarPoint, 'examples'>,
  learned: Learned,
  buildable: (sentenceId: string) => boolean,
  more: readonly string[] = [],
): string[] {
  return [...new Set([...point.examples, ...more])].filter((id) => learned.sentences.has(id) && buildable(id))
}

/** Suchwort aus lateinischen Buchstaben (mit oder ohne Tonzeichen): kann Pinyin sein */
const LATIN = /^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+$/i

/**
 * Regeln, deren Titel oder Kurzfassung die Suche enthält, ohne Groß- und Kleinschreibung; mehrere Wörter müssen alle
 * vorkommen („了 Satzende“). Ein Suchwort aus lateinischen Buchstaben passt auch auf das Pinyin der chinesischen
 * Wörter im Titel (`pinyin`: Wörter mit Leerzeichen, Silben ohne Töne zusammen, „ba xiangzi“), ohne Töne und vom
 * Wortanfang an: „ba“ findet 把, „bǐ“ findet 比 und 比较. Treffer im Titel zuerst: 了 steht in vielen Beispielsätzen,
 * gesucht ist meist die Regel zu 了. Sonst in der Reihenfolge von `rules`. Leere Suche: keine.
 */
export function searchRules<R extends { id: string }>(
  rules: readonly R[],
  query: string,
  text: (id: string) => { title: string; summary: string; pinyin?: string },
): R[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const inTitle: R[] = []
  const inText: R[] = []
  for (const r of rules) {
    const { title, summary, pinyin } = text(r.id)
    const t = title.toLowerCase()
    const py = pinyin ? ` ${pinyin}` : ''
    const all = `${t} ${summary.toLowerCase()}`
    const inPinyin = (q: string) => !!py && LATIN.test(q) && py.includes(` ${searchKey(q)}`)
    if (terms.every((q) => t.includes(q) || inPinyin(q))) inTitle.push(r)
    else if (terms.every((q) => all.includes(q) || inPinyin(q))) inText.push(r)
  }
  return [...inTitle, ...inText]
}

/** Pinyin der chinesischen Wörter eines Texts für searchRules: je Wort die Silben ohne Töne, Wörter mit Leerzeichen */
export function pinyinKeyOf(parts: readonly TextPart[]): string {
  return parts
    .flatMap((p) => (p.kind === 'zh' && p.words ? p.words : []))
    .map((w) => searchKey(w.map((c) => c.base ?? c.syl).join('')))
    .filter(Boolean)
    .join(' ')
}
