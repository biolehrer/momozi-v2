// Beispielsätze zu einem Wort zum Nachschlagen: im Fenster auf der Karte „Neues Wort“ unter „Zeichen üben“
// (components/zeichen/LearnCard.svelte) und auf der Wortseite (views/zeichen/WordPage.svelte). Neue Sätze gibt es dafür
// nicht: Die Beispiele sind Lernsätze des Kurses (sentences.json), also schon geprüft und übersetzt.
//   - Gewöhnliche Wörter: ein paar Sätze, in denen das Wort mit möglichst verschiedenen Partnern steht (去医院,
//     在医院工作, 从医院来), statt dreimal derselbe Satz mit anderem Subjekt.
//   - Wörter mit mehreren Funktionen (在, 了, 吧 …): je Bedeutung ein eigener Block mit kurzer Überschrift und Sätzen.
//     Welche Bedeutungen ein Wort hat, steht von Hand in word-usage.json (`senses`, Prüfung:
//     scripts/content/sense-rules.ts), meist mit der Grammatikregel, die sie erklärt; ihre Sätze kommen aus den
//     Beispielen und weiteren Übungssätzen der Regel (grammar.json, grammar-practice.json), die das Wort enthalten.
// Bevorzugt werden Sätze, die man im Lernpfad schon hatte (dann sind alle Wörter darin bekannt), danach die frühesten
// des Pfads. Bedeutungen, deren Regel man noch nicht hatte, bleiben weg, solange man schon eine andere hatte.
// Dazu kommen Beispielsätze von Hand für die Karte „Neues Wort“ im Lernpfad (content/hskN/word-examples.json, Prüfung:
// scripts/content/example-rules.ts): je Wort ein kurzer Satz zur obersten Bedeutung, bei Wörtern mit deutlich
// verschiedenen Bedeutungen bis zu zwei weitere. Sie nutzen nur Wörter, die man am Ende der Lektion des Wortes kennt, und
// gleichen keinem Satz dieser Lektion, damit die Karte nichts vorwegnimmt.
// Reine Rechenlogik ohne Svelte-Zustand, nur abstreifbares TypeScript (die Inhaltsprüfung nutzt dieselbe Logik).
import { partsOf, type GrammarPoint, type PathLesson, type Sentence } from './content.ts'
import { learnedContent, ruleHad, ruleSources, type PartsDone } from './grammar.ts'

/** Eine Bedeutung eines Wortes mit mehreren Funktionen (word-usage.json, `senses`) */
export interface WordSense {
  /** kurze Überschrift auf Deutsch („gerade dabei sein“) */
  de: string
  /** die Grammatikregel, die diese Bedeutung erklärt: ihre Sätze mit dem Wort sind die Beispiele */
  grammar?: string
  /**
   * Sätze von Hand, wo die Sätze der Regel mehr zeigen als diese Bedeutung (对: „richtig“ und „zu jemandem“ in einer
   * Regel); dann nur diese
   */
  sentences?: string[]
}

/** Ein Block auf der Seite: eine Bedeutung mit ihren Sätzen, oder ohne Überschrift die Sätze eines gewöhnlichen Wortes */
export interface ExampleBlock {
  de?: string
  grammar?: string
  sentences: Sentence[]
}

/** Was man vom Kurs zum Aussuchen braucht */
export interface ExampleSource {
  sentences: ReadonlyMap<string, Sentence>
  /** Bedeutungen je Wort (usageIndex) */
  senses: ReadonlyMap<string, readonly WordSense[]>
  /** Sätze einer Grammatikregel: Beispiele und weitere Übungssätze */
  ruleSentences: (id: string) => readonly string[]
  /** Reihenfolge, in der der Pfad die Sätze einführt (sentenceOrder) */
  order: ReadonlyMap<string, number>
  /** Sätze, die man im Lernpfad schon hatte */
  learned: (id: string) => boolean
  /** Regeln, die man im Lernpfad schon hatte */
  ruleHad: (id: string) => boolean
  /** Personennamen: zählen nicht als Partner eines Wortes */
  names?: ReadonlySet<string>
}

/** Wie viel man zeigt: im Fenster wenig, auf der Wortseite mehr */
export interface ExampleSize {
  /** Sätze eines gewöhnlichen Wortes */
  plain: number
  /** Sätze je Bedeutung */
  perSense: number
  /** höchstens so viele Bedeutungen */
  senses: number
}

export const WINDOW: ExampleSize = { plain: 3, perSense: 1, senses: 3 }
export const PAGE: ExampleSize = { plain: 3, perSense: 2, senses: 8 }
/** Wortseite nach „Mehr Beispiele“ */
export const PAGE_MORE: ExampleSize = { plain: 8, perSense: 2, senses: 8 }

/** Längere Sätze kommen nur, wenn es keine kürzeren gibt: Sie sollen den Gebrauch zeigen, nicht den Stoff */
export const LONG = 18

/** Fürwörter zählen nicht als neuer Partner: 我在医院工作 und 他在医院工作 zeigen dasselbe */
const PRONOUNS = new Set(['我', '你', '他', '她', '它', '您', '我们', '你们', '他们', '她们', '它们', '咱们'])

/** Reihenfolge, in der der Pfad die Sätze einführt: Lektion für Lektion, Teil für Teil (Lern-, Übungssätze, Abwandlungen, bunte Sätze) */
export function sentenceOrder(path: readonly PathLesson[]): Map<string, number> {
  const order = new Map<string, number>()
  for (const lesson of path)
    for (const p of partsOf(lesson)) for (const id of [...p.sentences, ...p.practice, ...p.variants, ...p.fresh]) if (!order.has(id)) order.set(id, order.size)
  return order
}

const byWord = new WeakMap<ReadonlyMap<string, Sentence>, Map<string, string[]>>()

/** Sätze, in denen ein Wort vorkommt (je Satzsammlung einmal gerechnet) */
export function sentencesWith(key: string, sentences: ReadonlyMap<string, Sentence>): readonly string[] {
  let index = byWord.get(sentences)
  if (!index) {
    index = new Map()
    for (const s of sentences.values()) for (const k of new Set(s.words)) index.set(k, [...(index.get(k) ?? []), s.id])
    byWord.set(sentences, index)
  }
  return index.get(key) ?? []
}

/**
 * Sätze aussuchen: erst die gelernten, dann die übrigen; darin kurze vor langen und frühe vor späten, und davon jeweils
 * der erste, der die meisten neuen Partner des Wortes bringt (bis zwei zählen gleich, sonst gewönne immer der längste
 * Satz). Ein Satz nur mit Partnern, die schon vorkamen, kommt erst, wenn kein anderer übrig ist.
 */
export function pickVaried(key: string, ids: readonly string[], n: number, src: ExampleSource): Sentence[] {
  const rank = (s: Sentence) => [src.learned(s.id) ? 0 : 1, [...s.zh].length > LONG ? 1 : 0, src.order.get(s.id) ?? Infinity]
  const before = (a: Sentence, b: Sentence) => {
    const ra = rank(a)
    const rb = rank(b)
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i]
    return 0
  }
  let pool = [...new Set(ids)]
    .map((id) => src.sentences.get(id))
    .filter((s): s is Sentence => !!s && s.words.includes(key))
    .sort(before)
  const partners = (s: Sentence) => s.words.filter((k) => k !== key && !src.names?.has(k) && !PRONOUNS.has(k.split('|')[0]))
  const seen = new Set<string>()
  const out: Sentence[] = []
  while (out.length < n && pool.length) {
    // gelernte zuerst: Solange es noch einen gibt, wählt man unter ihnen
    const tier = pool.filter((s) => src.learned(s.id) === src.learned(pool[0].id))
    const score = (s: Sentence) => Math.min(2, new Set(partners(s).filter((k) => !seen.has(k))).size)
    const best = tier.reduce((a, b) => (score(b) > score(a) ? b : a))
    out.push(best)
    partners(best).forEach((k) => seen.add(k))
    pool = pool.filter((s) => s !== best && s.zh !== best.zh)
  }
  return out
}

/**
 * Beispiele zu einem Wort. Hat es Bedeutungen (`senses`), je Bedeutung ein Block, in der Folge, in der der Pfad ihre
 * Sätze bringt; sonst ein Block ohne Überschrift. Bedeutungen ohne passenden Satz fallen weg; bleibt keine, gibt es die
 * gewöhnlichen Beispiele.
 */
export function wordExamples(key: string, src: ExampleSource, size: ExampleSize): ExampleBlock[] {
  const senses = src.senses.get(key) ?? []
  if (senses.length) {
    const blocks = senses
      .map((sense) => {
        const ids = sense.sentences ?? (sense.grammar ? src.ruleSentences(sense.grammar) : [])
        const had = sense.grammar ? src.ruleHad(sense.grammar) : ids.some(src.learned)
        const first = Math.min(...ids.map((id) => src.order.get(id) ?? Infinity))
        const block: ExampleBlock = { de: sense.de, ...(sense.grammar ? { grammar: sense.grammar } : {}), sentences: pickVaried(key, ids, size.perSense, src) }
        return { block, had, first }
      })
      .filter((x) => x.block.sentences.length)
      .sort((a, b) => a.first - b.first)
    // noch nicht gelernte Bedeutungen erst, wenn man keine gelernte hat (etwa ein Wort aus einer HSK-Liste unter „Zeichen üben“)
    const shown = blocks.some((x) => x.had) ? blocks.filter((x) => x.had) : blocks
    if (shown.length) return shown.slice(0, size.senses).map((x) => x.block)
  }
  const sentences = pickVaried(key, sentencesWith(key, src.sentences), size.plain, src)
  return sentences.length ? [{ sentences }] : []
}

/** Gibt es zu dem Wort mehr Sätze, als die Wortseite zuerst zeigt? (dann „Mehr Beispiele“) */
export function hasMore(key: string, src: ExampleSource): boolean {
  if (src.senses.get(key)?.length && wordExamples(key, src, PAGE).some((b) => b.de)) return false
  return wordExamples(key, src, PAGE_MORE).flatMap((b) => b.sentences).length > PAGE.plain
}

/** Was der Kurs dafür bereithält (lib/course.svelte.ts) */
export interface ExampleCourse {
  path: readonly PathLesson[]
  sentences: ReadonlyMap<string, Sentence>
  grammar: ReadonlyMap<string, Pick<GrammarPoint, 'examples'>>
  practice?: ReadonlyMap<string, readonly string[]>
  senses: ReadonlyMap<string, readonly WordSense[]>
  sentenceOrder: ReadonlyMap<string, number>
  names?: ReadonlySet<string>
}

/**
 * Die Quelle für wordExamples mit dem Lernstand: `done` sind die geschafften Teile je Lektion (partsDoneOf); `all` gilt
 * im Testmodus „Alle Lektionen freischalten“, dann gilt alles als gelernt.
 */
export function exampleSource(c: ExampleCourse, done: PartsDone, all = false): ExampleSource {
  const learned = all ? undefined : learnedContent(c.path, done).sentences
  const sources = ruleSources(c.path)
  return {
    sentences: c.sentences,
    senses: c.senses,
    ruleSentences: (id) => [...(c.grammar.get(id)?.examples ?? []), ...(c.practice?.get(id) ?? [])],
    order: c.sentenceOrder,
    learned: (id) => !learned || learned.has(id),
    ruleHad: (id) => {
      const src = sources.get(id)
      return all || (!!src && ruleHad(src, done))
    },
    ...(c.names ? { names: c.names } : {}),
  }
}

/** Beispielsatz von Hand zu einem Wort (content/hskN/word-examples.json) */
export interface WordExample {
  /**
   * kurze Bedeutung auf Deutsch, wenn der Satz nicht die oberste zeigt („gern (etwas tun)“): Solche Sätze stehen beim
   * Aufklappen von „Weitere Bedeutungen“, der Satz ohne `sense` im Kasten unter der Bedeutung
   */
  sense?: string
  /** Zeichen mit chinesischen Satzzeichen */
  zh: string
  de: string
  /** Wortschlüssel in Satzfolge, ohne Satzzeichen, wie bei den Lernsätzen: Sie legen Zerlegung und Pinyin fest */
  words: string[]
  /**
   * nur für die Inhaltsprüfung: das Wort der nächsten Karte, ohne das sich dieses Wort nicht zeigen lässt (哪 ohne 国);
   * sonst nutzt ein Satz nur Wörter, die man an der Karte schon kennt
   */
  ahead?: string[]
}

export interface WordExampleFile {
  level: number
  reviewed?: { by: string; date: string }
  /** Wortschlüssel → Beispielsätze; ein Wort steht in der Datei der Stufe, deren Lernpfad es einführt */
  examples: Record<string, WordExample[]>
}

/** höchstens so viele Beispielsätze je Wort: einer zur obersten Bedeutung, zwei zu weiteren */
export const EXAMPLES_PER_WORD = 3

/** Beispielsätze aller geladenen Stufen, nach Wort nachschlagbar */
export function exampleIndex(files: readonly Pick<WordExampleFile, 'examples'>[]): Map<string, readonly WordExample[]> {
  const out = new Map<string, readonly WordExample[]>()
  for (const f of files) for (const [k, list] of Object.entries(f.examples ?? {})) out.set(k, list)
  return out
}

/** Was die Karte „Neues Wort“ von den Beispielsätzen zeigt */
export interface CardExamples {
  /** Satz zur obersten Bedeutung, im Kasten unter der Bedeutung */
  top?: WordExample
  /** Sätze zu weiteren Bedeutungen, beim Aufklappen von „Weitere Bedeutungen“ */
  more: WordExample[]
}

export function cardExamples(key: string, index: ReadonlyMap<string, readonly WordExample[]>): CardExamples {
  const list = index.get(key) ?? []
  const top = list.find((e) => !e.sense)
  return { ...(top ? { top } : {}), more: list.filter((e) => e.sense) }
}

/** so viele weitere Bedeutungen aus der Wortliste (`x`, getrennt durch „ / “) stehen beim Aufklappen unter den Sätzen */
export const LISTED_MEANINGS = 2

/** Klammer am Ende einer weiteren Bedeutung, oft mit Kurzbeispiel: „frei haben (我今天休息 = ich habe heute frei)“ */
const TAIL = /\s*\(([^()]*)\)\s*$/u

/**
 * Eine weitere Bedeutung der Wortliste ohne ihr Kurzbeispiel: „frei haben (我今天休息 = ich habe heute frei)“ wird
 * „frei haben“, „gut (Film, Buch: 这本书很好看 = …)“ wird „gut (Film, Buch)“; Klammern ohne Zeichen bleiben
 * („abfahren (Zug, Bus)“).
 */
export function meaningLabel(meaning: string): string {
  return meaning
    .replace(TAIL, (all, inner: string) => {
      const cut = inner.search(/[\p{Script=Han}=]/u)
      if (cut < 0) return all
      const rest = inner.slice(0, cut).replace(/[\s:;,]+$/u, '')
      return rest ? ` (${rest})` : ''
    })
    .trim()
}

/** Zeichen im Kurzbeispiel einer weiteren Bedeutung („我今天休息“), ohne Kurzbeispiel leer */
export function inlineHanzi(meaning: string): string {
  const inner = meaning.match(TAIL)?.[1] ?? ''
  return [...inner.split('=')[0]].filter((ch) => /\p{Script=Han}/u.test(ch)).join('')
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/gu, ' ').trim()

/**
 * Nennt ein Satz zu einer weiteren Bedeutung (`sense`) eine Bedeutung der Wortliste? Gleich zählt der ganze Eintrag,
 * der Eintrag ohne Kurzbeispiel (meaningLabel) und der Eintrag ohne die Klammer am Ende.
 */
export function sameMeaning(sense: string, meaning: string): boolean {
  const s = norm(sense)
  return s === norm(meaning) || s === norm(meaningLabel(meaning)) || s === norm(meaning.replace(TAIL, ''))
}

/**
 * Weitere Bedeutungen der Wortliste, die beim Aufklappen unter den Sätzen stehen: die ersten LISTED_MEANINGS ohne die,
 * zu denen schon ein Satz dasteht. So steht jede Bedeutung nur einmal da, und der ganze Satz mit Pinyin und
 * Übersetzung ersetzt das Kurzbeispiel der Liste.
 */
export function listedMeanings(x: string | undefined, more: readonly WordExample[]): string[] {
  return (x ? x.split(' / ') : []).slice(0, LISTED_MEANINGS).filter((m) => !more.some((e) => e.sense && sameMeaning(e.sense, m)))
}
