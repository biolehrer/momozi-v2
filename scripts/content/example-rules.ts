// Prüfregeln für die Beispielsätze von Hand zu jedem Wort (content/hskN/word-examples.json; Typen und Anzeige-Logik:
// src/lib/word-examples.ts, Anzeige: components/lesson/WordIntro.svelte auf der Karte „Neues Wort“).
//
// - Form: bekannte Felder, Prüfvermerk, je Wort ein bis drei Sätze: höchstens einer ohne `sense` (die oberste
//   Bedeutung, steht vorn), die übrigen mit einer kurzen Bedeutung auf Deutsch. Kurze Sätze mit chinesischen
//   Satzzeichen, deutsche Übersetzung als ganzer Satz.
// - Ein Wort steht in der Datei der Stufe, deren Lernpfad es einführt; Namen bekommen keine Beispielsätze.
// - Wortzerlegung wie bei den Lernsätzen: Die Wörter ergeben genau die Zeichen des Satzes, das Wort selbst ist darunter
//   (auch als Verdopplung oder getrennt gebraucht), und alle übrigen Wörter kennt man an der Karte schon: Der Lernpfad
//   führt sie vorher ein, auch in derselben Lektion. Wörter, deren Karten erst danach kommen, auch in derselben Lektion,
//   nicht: Den Satz soll man verstehen, sobald das Wort neu ist. Nur wo sich ein Wort ohne das der nächsten Karte gar
//   nicht zeigen lässt (哪 ohne 国, 几 ohne 岁), darf der Satz dieses eine Wort enthalten und nennt es in `ahead`.
//   Das Pinyin folgt aus den Wörtern und muss sich eindeutig zeigen lassen (src/lib/zh-text.ts, auch 一 vor 点).
// - Die Karte nimmt nichts vorweg: kein Satz gleicht einem Satz der Lektion, die das Wort einführt; und jeder Satz
//   steht nur einmal in der Datei.
// - Hat die erste Gebrauchszeile des Wortes (word-usage.json) schon einen übersetzten Beispielsatz, steht auf der Karte
//   keiner von Hand daneben; Sätze zu weiteren Bedeutungen gehen trotzdem.
// - Zeigt ein Satz eine der weiteren Bedeutungen, die die Karte aus der Wortliste nennt (die ersten LISTED_MEANINGS
//   aus `x`), heißt seine Bedeutung wie dort, ohne das Kurzbeispiel: Dann ersetzt er den Eintrag beim Aufklappen,
//   statt ihn zu wiederholen (listedMeanings). Erkannt wird das am Kurzbeispiel im Satz („frei haben (我今天休息 = …)“
//   bei 我今天休息。) und an Bedeutungen, die Wort für Wort mit der anderen anfangen („da sein“, „da sein, am Leben sein“).
// - Vollständigkeit: Jedes Wort, das der Pfad dieser Stufe einführt, hat einen Beispielsatz, hier oder in der ersten
//   Gebrauchszeile. Ausgenommen sind Namen und die allerersten Wörter des Pfads, mit denen sich noch kein eigener Satz
//   bauen lässt (weniger als EARLY bekannte Wörter); dort darf ein Satz auch einem Lernsatz gleichen.
import { partsOf, type Sentence } from '../../src/lib/content.ts'
import { plainHanzi } from '../../src/lib/sentence.ts'
import type { Word } from '../../src/lib/types.ts'
import { EXAMPLES_PER_WORD, LISTED_MEANINGS, inlineHanzi, meaningLabel, sameMeaning } from '../../src/lib/word-examples.ts'
import { WordsWithForms } from '../../src/lib/word-forms.ts'
import { introOrder, usageParts, usageView, type UsageIndex } from '../../src/lib/word-usage.ts'
import { zhReader, zhTextParts, type ZhReader } from '../../src/lib/zh-text.ts'
import { checkBreakdown, checkGermanText, checkOnlyKnownWords, checkReviewed, isHan, type Problems } from './rules.ts'

const FIELDS = new Set(['level', 'reviewed', 'examples'])
const ENTRY_FIELDS = new Set(['sense', 'zh', 'de', 'words', 'ahead'])
/** Zeichen eines Beispielsatzes (ohne Satzzeichen): ein Satz, der in eine Zeile unter der Bedeutung passt */
export const MAX_ZH = 24
/** deutsche Übersetzung: eine Zeile unter dem Satz, wie bei den Gebrauchszeilen (usage-rules.ts) */
export const MAX_DE = 90
/** Bedeutung über einem Satz zu einer weiteren Bedeutung */
export const MAX_SENSE = 40
/** so viele Wörter muss man kennen, damit ein eigener Satz möglich ist: davor ist ein Beispielsatz freiwillig */
export const EARLY = 10

/** Satzzeichen, die ein Beispielsatz enthalten darf; am Ende steht 。, ？ oder ！ */
const PUNCT = /[，。？！、：；“”…]/u

type PathLesson = Parameters<typeof partsOf>[0] & { id: string; level: number }

export interface ExampleContext {
  /** Wörter der HSK-Listen und Zusatzwörter, mit Verdopplungen und Stücken getrennter Wörter */
  words: WordsWithForms
  /** Namen (Zusatzwörter der Art name) */
  names: ReadonlySet<string>
  /** Lektionen aller Stufen in Pfad-Reihenfolge */
  path: readonly PathLesson[]
  /** Lernsätze aller Stufen nach id */
  sentences: ReadonlyMap<string, Sentence>
  /** Gebrauchszeilen aller Stufen (word-usage.json) */
  usage: UsageIndex
  /** Nachschlagen für das Pinyin wie in der App für diese Stufe, ohne die Beispielsätze (die prüft die Regel selbst dazu) */
  readerFor: (sentences: readonly { zh: string; words: readonly string[] }[]) => ZhReader
  today: string
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Hat die erste Gebrauchszeile des Wortes auf seiner Karte einen übersetzten Beispielsatz? */
export function usageHasExample(key: string, usage: UsageIndex, order: ReadonlyMap<string, number>): boolean {
  const first = usageView(key, usage, order).own[0]
  return !!first && usageParts(first, usage).some((p) => p.de)
}

export function checkWordExamples(file: string, data: unknown, ctx: ExampleContext): { summary: string; problems: Problems } {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`] }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  const level = Number(file.match(/hsk(\d+)\//)?.[1])
  if (data.level !== level) p(`level muss ${level} sein (wie der Ordner)`)
  for (const m of checkReviewed(data.reviewed, ctx.today)) p(m)
  if (!isObject(data.examples)) {
    p('examples: Objekt erwartet (Wortschlüssel → Beispielsätze)')
    return { summary: '', problems }
  }

  const order = introOrder(ctx.path)
  /** Lektion, die ein Wort einführt */
  const lessonOf = new Map<string, PathLesson>()
  for (const lesson of ctx.path) for (const part of partsOf(lesson)) for (const k of [...part.words, ...part.extra]) if (!lessonOf.has(k)) lessonOf.set(k, lesson)
  /** Sätze einer Lektion (Lern-, Übungssätze, Abwandlungen, bunte Sätze) ohne Satzzeichen */
  const lessonSentences = (lesson: PathLesson) =>
    new Set(
      partsOf(lesson)
        .flatMap((x) => [...x.sentences, ...x.practice, ...x.variants, ...x.fresh])
        .map((id) => ctx.sentences.get(id)?.zh)
        .filter((zh): zh is string => !!zh)
        .map(plainHanzi),
    )
  const byPosition = [...order.entries()].sort((a, b) => a[1] - b[1]).map(([k]) => k)
  /** Wörter, die man an der Karte an Stelle `at` kennt: alle Karten davor und das Wort selbst */
  const knownAt = (at: number) => new Set(byPosition.slice(0, at + 1))
  /** die allerersten Wörter des Pfads: bis zur eigenen Karte noch keine EARLY Wörter */
  const isEarly = (at: number) => at + 1 < EARLY
  const label = (k: string) => ctx.words.get(k)?.s ?? k
  /** weitere Bedeutungen der Wortliste, die die Karte beim Aufklappen nennt */
  const listedOf = (k: string) => (ctx.words.get(k)?.x ?? '').split(' / ').filter(Boolean).slice(0, LISTED_MEANINGS)
  /** fängt eine Bedeutung Wort für Wort mit der anderen an („da sein“ und „da sein, am Leben sein“)? */
  const nested = (a: string, b: string) => {
    const words = (s: string) => s.toLowerCase().split(/[\s,;:()„“”"'’.]+/u).filter(Boolean)
    const [x, y] = [words(a), words(b)]
    const [short, long] = x.length <= y.length ? [x, y] : [y, x]
    return short.length > 0 && short.every((w, i) => w === long[i])
  }

  const seen = new Map<string, string>()
  const checked: { key: string; zh: string; words: string[] }[] = []
  let top = 0
  let more = 0
  for (const [key, list] of Object.entries(data.examples)) {
    const where = `${label(key)} (${key})`
    if (!ctx.words.has(key) || ctx.words.form(key)) {
      p(`${where}: kein Wort aus den HSK-Listen oder Zusatzwörtern`)
      continue
    }
    if (ctx.names.has(key)) {
      p(`${where}: Namen bekommen keine Beispielsätze`)
      continue
    }
    const lesson = lessonOf.get(key)
    const at = order.get(key)
    if (!lesson || at === undefined) {
      p(`${where}: wird im Lernpfad nicht eingeführt`)
      continue
    }
    if (lesson.level !== level) {
      p(`${where}: gehört in die Datei von HSK ${lesson.level} (dort führt der Lernpfad es ein, ${lesson.id})`)
      continue
    }
    if (!Array.isArray(list) || !list.length || list.length > EXAMPLES_PER_WORD) {
      p(`${where}: Liste mit 1 bis ${EXAMPLES_PER_WORD} Beispielsätzen erwartet`)
      continue
    }
    const known = knownAt(at)
    const early = isEarly(at)
    const own = early ? new Set<string>() : lessonSentences(lesson)
    const senses = new Set<string>()
    for (const [i, e] of list.entries()) {
      const at2 = `${where} ${i + 1}`
      if (!isObject(e)) {
        p(`${at2}: Objekt erwartet`)
        continue
      }
      for (const f of Object.keys(e)) if (!ENTRY_FIELDS.has(f)) p(`${at2}: unbekanntes Feld „${f}“`)
      // Bedeutung: der erste Satz ohne (oberste Bedeutung), die weiteren mit, jede nur einmal
      if (e.sense === undefined) {
        if (i > 0) p(`${at2}: nur der erste Satz zeigt die oberste Bedeutung; weitere Sätze brauchen sense`)
        else if (usageHasExample(key, ctx.usage, order)) p(`${at2}: die erste Gebrauchszeile hat schon einen Beispielsatz; hier nur Sätze zu weiteren Bedeutungen (mit sense)`)
        else top++
      } else {
        const errors = checkGermanText(`${at2}: sense`, e.sense)
        errors.forEach(p)
        if (!errors.length) {
          const sense = e.sense as string
          if (sense.length > MAX_SENSE) p(`${at2}: sense hat ${sense.length} Zeichen, höchstens ${MAX_SENSE}`)
          if ([...sense].some(isHan)) p(`${at2}: sense ohne chinesische Zeichen`)
          if (senses.has(sense)) p(`${at2}: sense „${sense}“ steht schon bei einem anderen Satz des Wortes`)
          senses.add(sense)
          // eine Bedeutung aus der Wortliste heißt wie dort: Dann ersetzt der Satz beim Aufklappen ihr Kurzbeispiel
          for (const m of listedOf(key)) {
            if (sameMeaning(sense, m)) continue
            const inline = inlineHanzi(m)
            if ((inline && typeof e.zh === 'string' && plainHanzi(e.zh).includes(inline)) || nested(sense, meaningLabel(m)))
              p(`${at2}: zeigt die weitere Bedeutung „${m}“ aus der Wortliste: sense genau „${meaningLabel(m)}“ nennen, dann ersetzt der Satz sie beim Aufklappen`)
          }
        }
        more++
      }
      // Übersetzung
      const deErrors = checkGermanText(`${at2}: de`, e.de)
      deErrors.forEach(p)
      if (!deErrors.length) {
        const de = e.de as string
        if (de.length > MAX_DE) p(`${at2}: de hat ${de.length} Zeichen, höchstens ${MAX_DE}`)
        if ([...de].some(isHan)) p(`${at2}: de ohne chinesische Zeichen`)
        if (!/[.?!…]["“”’]?$/u.test(de)) p(`${at2}: de endet mit . ? oder !`)
      }
      // Satz
      if (typeof e.zh !== 'string' || !e.zh) {
        p(`${at2}: zh fehlt`)
        continue
      }
      const zh = e.zh
      const bad = [...zh].filter((ch) => !isHan(ch) && !PUNCT.test(ch))
      if (bad.length) p(`${at2}: „${zh}“ enthält Zeichen außer Schriftzeichen und chinesischen Satzzeichen („${bad.join('')}“)`)
      if (!/[。？！]["”]?$/u.test(zh)) p(`${at2}: „${zh}“ endet mit 。, ？ oder ！`)
      const plain = plainHanzi(zh)
      if ([...plain].length > MAX_ZH) p(`${at2}: „${zh}“ hat ${[...plain].length} Zeichen, höchstens ${MAX_ZH}`)
      const first = seen.get(plain)
      if (first) p(`${at2}: „${zh}“ steht schon bei ${first}`)
      seen.set(plain, where)
      if (own.has(plain)) p(`${at2}: „${zh}“ ist ein Satz der Lektion ${lesson.id}; die Karte soll die Übungen nicht vorwegnehmen`)
      // Wörter
      if (!Array.isArray(e.words) || !e.words.length || e.words.some((k) => typeof k !== 'string')) {
        p(`${at2}: words: Liste von Wortschlüsseln erwartet`)
        continue
      }
      const words = e.words as string[]
      const breakdown = checkBreakdown(zh, words, ctx.words)
      breakdown.forEach((m) => p(`${at2}: ${m}`))
      if (!words.some((k) => ctx.words.baseOf(k) === key)) p(`${at2}: das Wort ${label(key)} steht nicht in der Zerlegung von „${zh}“`)
      // Vorgriff: nur das Wort der Karte direkt danach, in derselben Lektion, und nur, wenn es im Satz steht
      let allowed = known
      if (e.ahead !== undefined) {
        const next = byPosition[at + 1]
        const nextHere = next !== undefined && lessonOf.get(next) === lesson ? next : undefined
        const a = Array.isArray(e.ahead) && e.ahead.length === 1 && typeof e.ahead[0] === 'string' ? (e.ahead[0] as string) : undefined
        if (a === undefined) p(`${at2}: ahead: Liste mit genau einem Wortschlüssel erwartet`)
        else if (a !== nextHere) p(`${at2}: ahead „${a}“: nur das Wort der Karte direkt nach ${label(key)} in derselben Lektion (${nextHere ? label(nextHere) : 'keine'})`)
        else if (!words.some((k) => ctx.words.baseOf(k) === a)) p(`${at2}: ahead „${a}“ steht nicht in der Zerlegung von „${zh}“`)
        else allowed = new Set([...known, a])
      }
      for (const m of checkOnlyKnownWords(words.filter((k) => ctx.words.has(k)), allowed, (k) => ctx.words.baseOf(k)))
        p(`${at2}: „${zh}“: ${m} (Karte ${label(key)} in ${lesson.id})`)
      if (!breakdown.length) checked.push({ key, zh, words })
    }
  }

  // Pinyin: so, wie die App es aus den Wörtern zeigt (Töne von 一, 不, 个 und 3.-Ton-Sandhi), ohne offene Stelle
  const reader = ctx.readerFor(checked)
  for (const c of checked)
    for (const part of zhTextParts(c.zh, reader))
      if (part.kind === 'zh' && part.problem) p(`${label(c.key)}: kein eindeutiges Pinyin für „${c.zh}“ (${part.problem})`)

  // Vollständigkeit: jedes Wort dieser Stufe mit einem Satz zur obersten Bedeutung, hier oder in der Gebrauchszeile
  const examples = data.examples
  let fromUsage = 0
  let missing = 0
  for (const lesson of ctx.path.filter((l) => l.level === level))
    for (const part of partsOf(lesson))
      for (const k of [...part.words, ...part.extra]) {
        if (lessonOf.get(k) !== lesson || ctx.names.has(k)) continue
        const list = examples[k]
        if (Array.isArray(list) && isObject(list[0]) && list[0].sense === undefined) continue
        if (usageHasExample(k, ctx.usage, order)) {
          fromUsage++
          continue
        }
        if (isEarly(order.get(k)!)) continue
        missing++
        p(`${label(k)} (${k}, ${lesson.id}): kein Beispielsatz zur obersten Bedeutung`)
      }

  return {
    summary: `${top} Wörter mit Beispielsatz, ${fromUsage} mit Satz in der Gebrauchszeile, ${more} Sätze zu weiteren Bedeutungen${missing ? `, ${missing} ohne` : ''}`,
    problems,
  }
}

/** Nachschlagen wie in der App (lib/course.svelte.ts, zhReaderFor), mit weiteren Sätzen mit fester Zerlegung */
export function examplesReader(
  words: Iterable<readonly [string, Word]>,
  inCourse: (key: string) => boolean,
  sentences: readonly Sentence[],
  secondary: (key: string) => boolean,
): (extra: readonly { zh: string; words: readonly string[] }[]) => ZhReader {
  return (extra) => zhReader(words, inCourse, [...sentences, ...extra], secondary)
}
