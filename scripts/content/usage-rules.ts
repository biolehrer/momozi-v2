// Prüfregeln für den Gebrauch von Wörtern (content/hskN/word-usage.json; Typen und Anzeige-Logik: src/lib/word-usage.ts,
// Anzeige: components/lesson/WordIntro.svelte auf der Karte „Neues Wort“).
//
// - Form: bekannte Felder, Prüfvermerk, Gebrauchszeilen und Gruppen mit Wörtern aus den Listen, die der Lernpfad
//   einführt; kurze deutsche Texte. Ein Wort hat seine Gebrauchszeile entweder einzeln (`usage`) oder in Gruppen.
// - Fragen „Was passt besser?“ (quiz): Lage auf Deutsch, Antwort und falsche Wörter aus der Gruppe; jede kommt in
//   mindestens einem Einschub „Unterschied“ dran.
// - Chinesisch in den Texten: eindeutiges Pinyin wie in den Grammatiktexten (src/lib/zh-text.ts), und nur Wörter,
//   die man an der Stelle kennt, an der der Text erscheint (auf der Karte des Wortes selbst, im Einschub nach einem
//   späteren Wort seiner Gruppe). Der Zusatz `later` einer Zeile erscheint erst mit ihrem letzten Wort und wird dort
//   geprüft (usageView und compareView zeigen ihn erst dann).
// - Beispielsätze: Jeder ganze Satz einer Gebrauchszeile hat eine deutsche Übersetzung (`examples`), außer einem
//   einzelnen Wort mit Satzzeichen (好！).
// - Erste Bedeutung: Wörter verschiedener Zeilen einer Gruppe unterscheiden sich schon in der ersten Bedeutung (nach
//   den Schärfungen aus word-meanings.json, src/lib/word-meanings.ts).
// - Vollständigkeit: Zwei Wörter des Pfads dieser Stufe, die sich eine deutsche Bedeutung teilen (sameMeaning, wie
//   bei den Ablenkern), stehen in derselben Gruppe oder zusammen unter `distinct` mit Begründung. So rutscht beim Bau
//   einer neuen Stufe kein Paar wie 对不起/不好意思 ohne Hinweis durch.
// - Über alle Stufen (checkUsageAcrossLevels): Die App legt die Dateien aller Stufen zusammen (usageIndex); eine
//   Gruppen-ID, eine Gebrauchszeile oder ein Beispielsatz mit anderer Übersetzung in zwei Stufen würde dort still den
//   Eintrag der früheren Stufe ersetzen.
import { sameMeaning, shortMeaning } from '../../src/lib/lesson/distractors.ts'
import type { Word } from '../../src/lib/types.ts'
import { compareGroups, compareView, exampleSentences, introOrder, usageIndex, usageView, type UsageQuiz, type WordUsageFile } from '../../src/lib/word-usage.ts'
import { zhTextParts, type ZhReader } from '../../src/lib/zh-text.ts'
import { partsOf } from '../../src/lib/content.ts'
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

/** `senses` prüft sense-rules.ts */
const FIELDS = new Set(['level', 'reviewed', 'usage', 'groups', 'distinct', 'examples', 'senses'])
const GROUP_FIELDS = new Set(['id', 'de', 'lines', 'tip', 'quiz'])
const QUIZ_FIELDS = new Set(['text', 'answer', 'wrong'])
const LINE_FIELDS = new Set(['words', 'text', 'later', 'cue'])
const DISTINCT_FIELDS = new Set(['words', 'why'])
/** eine Gebrauchszeile: höchstens drei Zeilen am schmalen Handy */
export const MAX_LINE = 150
/** Kurzhinweis einer Zeile: eine Zeile unter der Bedeutung auf den Übungskarten */
export const MAX_CUE = 40
/** gemeinsame deutsche Bedeutung einer Gruppe, steht in der Kopfzeile des Kastens */
export const MAX_DE = 28
/** Zeilen einer Gruppe: mehr passt nicht unter die Karte */
export const MAX_LINES = 4
/** Übersetzung eines Beispielsatzes: eine Zeile unter der Gebrauchszeile */
export const MAX_EXAMPLE = 90
/** eine Lage im Einschub „Unterschied“ */
export const MAX_QUIZ_TEXT = 120

type PathLesson = Parameters<typeof partsOf>[0] & { level: number }

export interface UsageContext {
  /** Wörter der HSK-Listen und Zusatzwörter */
  words: ReadonlyMap<string, Word>
  /** Namen (Zusatzwörter der Art name): fragt die App nie als Wort ab, gehören nicht zur Vollständigkeit */
  names: ReadonlySet<string>
  /** Lektionen aller Stufen in Pfad-Reihenfolge (nur Lektionen der Art „neu“ führen Wörter ein) */
  path: readonly PathLesson[]
  /** Pinyin über den chinesischen Stellen, wie die App es für diese Stufe zeigt */
  reader: ZhReader
  today: string
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const isHan = (ch: string) => /\p{Script=Han}/u.test(ch)

/** Lässt sich eine Zeichenfolge ganz in bekannte Wörter zerlegen? */
function splitsInto(run: string, known: ReadonlySet<string>, maxLen: number): boolean {
  const chars = [...run]
  const ok: boolean[] = [true]
  for (let i = 1; i <= chars.length; i++) {
    ok[i] = false
    for (let len = 1; len <= Math.min(maxLen, i) && !ok[i]; len++) if (ok[i - len] && known.has(chars.slice(i - len, i).join(''))) ok[i] = true
  }
  return ok[chars.length]
}

export function checkWordUsage(file: string, data: unknown, ctx: UsageContext): { summary: string; problems: Problems } {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`] }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  const level = Number(file.match(/hsk(\d+)\//)?.[1])
  if (data.level !== level) p(`level muss ${level} sein (wie der Ordner)`)
  for (const m of checkReviewed(data.reviewed, ctx.today)) p(m)

  const order = introOrder(ctx.path)
  const wordsUpTo = (filter: (l: PathLesson) => boolean) => new Set(ctx.path.filter(filter).flatMap((l) => partsOf(l).flatMap((x) => [...x.words, ...x.extra])))
  /** Wörter, die der Pfad dieser Stufe einführt, und alle bis dahin */
  const levelWords = wordsUpTo((l) => l.level === level)
  const introduced = wordsUpTo((l) => l.level <= level)
  const label = (k: string) => ctx.words.get(k)?.s ?? k
  /** Wort aus den Listen, das der Pfad dieser Stufe einführt */
  const checkKey = (where: string, k: unknown): k is string => {
    if (typeof k !== 'string' || !ctx.words.has(k)) {
      p(`${where}: „${String(k)}“ ist kein Wort aus den HSK-Listen oder Zusatzwörtern`)
      return false
    }
    if (!introduced.has(k)) {
      p(`${where}: ${label(k)} wird im Lernpfad bis HSK ${level} nicht eingeführt`)
      return false
    }
    return true
  }
  const checkText = (where: string, text: unknown, max: number, required = true): boolean => {
    const errors = checkGermanText(where, text, required)
    errors.forEach(p)
    if (errors.length || typeof text !== 'string') return false
    if (text.length > max) p(`${where}: ${text.length} Zeichen, höchstens ${max}`)
    return true
  }

  // --- einzelne Gebrauchszeilen
  const usage: Record<string, string> = {}
  if (data.usage !== undefined && !isObject(data.usage)) p('usage: Objekt erwartet (Wortschlüssel → Text)')
  else
    for (const [k, text] of Object.entries(data.usage ?? {})) {
      if (!checkKey(`usage ${k}`, k)) continue
      if (checkText(`usage ${label(k)}`, text, MAX_LINE)) usage[k] = text as string
    }

  // --- Gruppen
  const groups: NonNullable<WordUsageFile['groups']> = []
  const ids = new Set<string>()
  if (data.groups !== undefined && !Array.isArray(data.groups)) p('groups: Liste erwartet')
  for (const [i, g] of (Array.isArray(data.groups) ? data.groups : []).entries()) {
    if (!isObject(g)) {
      p(`groups[${i}]: Objekt erwartet`)
      continue
    }
    const id = typeof g.id === 'string' ? g.id : ''
    const where = `Gruppe ${id || i}`
    for (const k of Object.keys(g)) if (!GROUP_FIELDS.has(k)) p(`${where}: unbekanntes Feld „${k}“`)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) p(`${where}: id in Kleinbuchstaben mit Bindestrich`)
    if (ids.has(id)) p(`${where}: id doppelt`)
    ids.add(id)
    checkText(`${where}: de`, g.de, MAX_DE)
    if (typeof g.de === 'string' && [...g.de].some(isHan)) p(`${where}: de ohne chinesische Zeichen`)
    if (g.tip !== undefined) checkText(`${where}: tip`, g.tip, MAX_LINE)
    if (!Array.isArray(g.lines) || g.lines.length < 2 || g.lines.length > MAX_LINES) {
      p(`${where}: lines braucht 2 bis ${MAX_LINES} Zeilen`)
      continue
    }
    const seen = new Set<string>()
    const cues = new Set<string>()
    const lines: { words: string[]; text: string; cue: string }[] = []
    for (const [j, l] of g.lines.entries()) {
      const at = `${where} Zeile ${j + 1}`
      if (!isObject(l)) {
        p(`${at}: Objekt erwartet`)
        continue
      }
      for (const k of Object.keys(l)) if (!LINE_FIELDS.has(k)) p(`${at}: unbekanntes Feld „${k}“`)
      const words = Array.isArray(l.words) ? l.words : []
      if (!words.length) p(`${at}: words braucht mindestens ein Wort`)
      const good: string[] = []
      for (const k of words) {
        if (!checkKey(at, k)) continue
        if (seen.has(k)) p(`${at}: ${label(k)} steht in der Gruppe doppelt`)
        seen.add(k)
        if (k in usage) p(`${at}: ${label(k)} hat schon eine einzelne Gebrauchszeile (usage); ein Wort steht entweder dort oder in Gruppen`)
        good.push(k)
      }
      // Kurzhinweis für die Übungskarten: Pflicht, sonst stünde dort nur die gemeinsame Bedeutung
      const cueOk = checkText(`${at}: cue`, l.cue, MAX_CUE)
      if (cueOk) {
        const cue = l.cue as string
        if ([...cue].some(isHan)) p(`${at}: cue ohne chinesische Zeichen (steht auch dort, wo das Wort die Frage ist)`)
        if (/[.。]$/.test(cue)) p(`${at}: cue ohne Punkt am Ende`)
        if (cues.has(cue)) p(`${at}: cue gleicht einer anderen Zeile der Gruppe und unterscheidet nichts`)
        cues.add(cue)
      }
      // Zusatz für ein später hinzukommendes Wort: steht mit dem Text auf der Karte, zusammen nicht länger als eine Zeile
      let laterOk = true
      if (l.later !== undefined) {
        laterOk = checkText(`${at}: later`, l.later, MAX_LINE)
        if (words.length < 2) p(`${at}: later nur in Zeilen mit mehreren Wörtern (Zusatz für das Wort, das später dazukommt)`)
        else if (laterOk && typeof l.text === 'string' && l.text.length + 1 + (l.later as string).length > MAX_LINE)
          p(`${at}: text und later zusammen ${l.text.length + 1 + (l.later as string).length} Zeichen, höchstens ${MAX_LINE}`)
      }
      if (checkText(`${at}: text`, l.text, MAX_LINE) && cueOk && laterOk && good.length)
        lines.push({ words: good, text: l.text as string, ...(l.later !== undefined ? { later: l.later as string } : {}), cue: l.cue as string })
    }
    // Erste Bedeutungen (Antworten, Paare, Abfragen): Wörter verschiedener Zeilen müssen sich schon dort unterscheiden,
    // sonst zeigt die App 对不起 und 不好意思 beide als „Entschuldigung!“ (Schärfung: word-meanings.json)
    const firstOf = new Map<string, number>()
    for (const [j, l] of lines.entries())
      for (const k of l.words) {
        const first = shortMeaning(ctx.words.get(k)!.m)
        const other = firstOf.get(first)
        if (other !== undefined && other !== j)
          p(`${where}: ${label(k)} hat dieselbe erste Bedeutung „${first}“ wie ein Wort aus Zeile ${other + 1}; in word-meanings.json schärfen`)
        else firstOf.set(first, j)
      }
    // Fragen „Was passt besser?“: Lage auf Deutsch, eine Antwort und mindestens ein Wort, das nicht passt, alle aus der Gruppe
    const quiz: UsageQuiz[] = []
    if (g.quiz !== undefined && !Array.isArray(g.quiz)) p(`${where}: quiz: Liste erwartet`)
    for (const [j, q] of (Array.isArray(g.quiz) ? g.quiz : []).entries()) {
      const at = `${where} Frage ${j + 1}`
      if (!isObject(q)) {
        p(`${at}: Objekt erwartet`)
        continue
      }
      for (const k of Object.keys(q)) if (!QUIZ_FIELDS.has(k)) p(`${at}: unbekanntes Feld „${k}“`)
      const ok = checkText(`${at}: text`, q.text, MAX_QUIZ_TEXT)
      const answer = typeof q.answer === 'string' ? q.answer : ''
      const wrong = Array.isArray(q.wrong) ? q.wrong.filter((w): w is string => typeof w === 'string') : []
      if (!seen.has(answer)) p(`${at}: answer „${answer}“ ist kein Wort der Gruppe`)
      if (!wrong.length) p(`${at}: wrong braucht mindestens ein Wort, das nicht passt`)
      for (const w of wrong) if (!seen.has(w)) p(`${at}: wrong „${w}“ ist kein Wort der Gruppe`)
      if (wrong.includes(answer) || new Set(wrong).size !== wrong.length) p(`${at}: Antworten doppelt`)
      if (ok && seen.has(answer) && wrong.length && wrong.every((w) => seen.has(w))) quiz.push({ text: q.text as string, answer, wrong })
    }
    if (lines.length === g.lines.length)
      groups.push({ id, de: String(g.de), lines, ...(typeof g.tip === 'string' ? { tip: g.tip } : {}), ...(quiz.length ? { quiz } : {}) })
  }

  // --- Übersetzungen der Beispielsätze: Jeder ganze Satz in einer Gebrauchszeile hat eine, sonst steht auf der Karte
  // „Neues Wort“ Chinesisch, das man noch nicht lesen kann. Ein einzelnes Wort mit Ausrufezeichen (好！) erklärt die
  // Zeile selbst.
  const examples: Record<string, string> = {}
  if (data.examples !== undefined && !isObject(data.examples)) p('examples: Objekt erwartet (Satz → Deutsch)')
  else
    for (const [zh, de] of Object.entries(data.examples ?? {})) {
      if (!checkText(`examples ${zh}`, de, MAX_EXAMPLE)) continue
      if ([...(de as string)].some(isHan)) p(`examples ${zh}: Übersetzung ohne chinesische Zeichen`)
      if (!/[.?!]$/.test(de as string)) p(`examples ${zh}: Übersetzung endet mit . ? oder !`)
      examples[zh] = de as string
    }
  const spelled = new Set([...ctx.words.values()].map((w) => w.s))
  const lineTexts = [...Object.values(usage), ...groups.flatMap((g) => g.lines.flatMap((l) => [l.text, ...(l.later ? [l.later] : [])]))]
  const sentences = new Set(lineTexts.flatMap(exampleSentences))
  for (const zh of sentences)
    if (!(zh in examples) && !spelled.has(zh.replace(/[。？！]$/u, '')) && !(data.examples as Record<string, unknown> | undefined)?.[zh])
      p(`Beispielsatz „${zh}“ hat keine Übersetzung unter examples`)
  for (const zh of Object.keys(isObject(data.examples) ? data.examples : {}))
    if (!sentences.has(zh)) p(`examples ${zh}: steht in keiner Gebrauchszeile (überflüssig oder Satz geändert)`)

  // --- Chinesisch: eindeutiges Pinyin, nur Wörter, die man dort kennt, wo der Text erscheint
  const index = usageIndex([{ level, usage, groups }])
  const maxLen = Math.max(1, ...[...ctx.words.values()].map((w) => [...w.s].length))
  const keyed = [...new Set([...Object.keys(usage), ...groups.flatMap((g) => g.lines.flatMap((l) => l.words))])]
  const reported = new Set<string>()
  const asked = new Set<UsageQuiz>()
  for (const k of keyed) {
    const at = order.get(k)
    if (at === undefined) continue
    const known = new Set<string>()
    for (const [w, i] of order) if (i <= at) known.add(ctx.words.get(w)?.s ?? '')
    // auf der Karte des Wortes seine eigenen Zeilen, im Einschub danach die Zeilen, die Faustregel und die Fragen
    const views = compareGroups(k, index, order).map((id) => compareView(id, k, index, order)!)
    for (const v of views) for (const q of v.quiz) asked.add(q)
    const texts = [...usageView(k, index, order).own, ...views.flatMap((v) => [...v.lines.map((l) => l.text), ...(v.tip ? [v.tip] : []), ...v.quiz.map((q) => q.text)])]
    for (const text of texts) {
      for (const part of zhTextParts(text, ctx.reader)) {
        if (part.kind !== 'zh') continue
        const msg = part.problem ? `kein eindeutiges Pinyin für „${part.text}“ (${part.problem}); Abhilfe: Pinyin in Klammern dahinter` : ''
        if (msg && !reported.has(text + msg)) {
          reported.add(text + msg)
          p(`„${text.slice(0, 30)}…“: ${msg}`)
        }
        for (const run of part.text.split(/[，。？！、：；…]+/).filter(Boolean))
          if (!splitsInto(run, known, maxLen)) p(`Karte ${label(k)}: „${run}“ in „${text.slice(0, 30)}…“ nutzt Wörter, die dort noch nicht gelernt sind`)
      }
    }
  }

  for (const g of groups)
    for (const [j, q] of (g.quiz ?? []).entries())
      if (!asked.has(q)) p(`Gruppe ${g.id} Frage ${j + 1}: kommt in keinem Einschub dran (je Einschub höchstens drei, die mit dem neuen Wort zuerst)`)

  // --- Wörter, die sich eine deutsche Bedeutung teilen, ohne dass man sie verwechselt
  const distinct: string[][] = []
  if (data.distinct !== undefined && !Array.isArray(data.distinct)) p('distinct: Liste erwartet')
  for (const [i, e] of (Array.isArray(data.distinct) ? data.distinct : []).entries()) {
    const where = `distinct[${i}]`
    if (!isObject(e)) {
      p(`${where}: Objekt erwartet`)
      continue
    }
    for (const k of Object.keys(e)) if (!DISTINCT_FIELDS.has(k)) p(`${where}: unbekanntes Feld „${k}“`)
    checkText(`${where}: why`, e.why, 200)
    const words = (Array.isArray(e.words) ? e.words : []).filter((k) => checkKey(where, k)) as string[]
    if (words.length < 2) p(`${where}: words braucht mindestens zwei Wörter`)
    for (const k of words)
      if (!words.some((o) => o !== k && sameMeaning(ctx.words.get(k)!, ctx.words.get(o)!)))
        p(`${where}: ${label(k)} teilt mit keinem anderen Wort des Eintrags eine Bedeutung (überflüssig)`)
    distinct.push(words)
  }

  // --- Vollständigkeit
  const together = (a: string, b: string) =>
    groups.some((g) => g.lines.some((l) => l.words.includes(a)) && g.lines.some((l) => l.words.includes(b))) ||
    distinct.some((d) => d.includes(a) && d.includes(b))
  const pool = [...levelWords].filter((k) => ctx.words.has(k) && !ctx.names.has(k))
  const earlier = [...introduced].filter((k) => !levelWords.has(k) && ctx.words.has(k) && !ctx.names.has(k))
  let pairs = 0
  for (const [i, a] of pool.entries())
    for (const b of [...pool.slice(i + 1), ...earlier]) {
      if (!sameMeaning(ctx.words.get(a)!, ctx.words.get(b)!)) continue
      pairs++
      if (!together(a, b))
        p(`${label(a)} und ${label(b)} teilen sich eine deutsche Bedeutung: in eine Gruppe aufnehmen (mit Gebrauch) oder unter distinct begründen`)
    }

  const lines = groups.reduce((n, g) => n + g.lines.length, 0)
  const quizzes = groups.reduce((n, g) => n + (g.quiz?.length ?? 0), 0)
  return {
    summary: `${Object.keys(usage).length} Gebrauchszeilen, ${groups.length} Wortgruppen mit ${lines} Zeilen und ${quizzes} Fragen, ${pairs} Paare mit gleicher Bedeutung geprüft`,
    problems,
  }
}

/**
 * Prüft die word-usage.json aller Stufen gemeinsam: jede Gruppen-ID und jede Gebrauchszeile (`usage`) nur in einer
 * Stufe, ein Beispielsatz in mehreren Stufen nur mit derselben Übersetzung. usageIndex legt die Dateien zusammen, und
 * der spätere Eintrag würde den früheren sonst ohne Meldung ersetzen.
 */
export function checkUsageAcrossLevels(files: readonly { file: string; data: unknown }[]): { summary: string; problems: Problems } {
  const problems: Problems = []
  const groups = new Map<string, string>()
  const usage = new Map<string, string>()
  const examples = new Map<string, { file: string; de: string }>()
  for (const { file, data } of files) {
    if (!isObject(data)) continue
    for (const g of Array.isArray(data.groups) ? data.groups : []) {
      if (!isObject(g) || typeof g.id !== 'string') continue
      const first = groups.get(g.id)
      if (first && first !== file) problems.push(`${file}: Gruppe ${g.id} steht schon in ${first}`)
      else groups.set(g.id, file)
    }
    for (const k of isObject(data.usage) ? Object.keys(data.usage) : []) {
      const first = usage.get(k)
      if (first && first !== file) problems.push(`${file}: Gebrauchszeile für ${k} steht schon in ${first}`)
      else usage.set(k, file)
    }
    for (const [zh, de] of isObject(data.examples) ? Object.entries(data.examples) : []) {
      if (typeof de !== 'string') continue
      const first = examples.get(zh)
      if (first && first.file !== file && first.de !== de)
        problems.push(`${file}: Beispielsatz ${zh} ist in ${first.file} anders übersetzt („${first.de}“)`)
      else if (!first) examples.set(zh, { file, de })
    }
  }
  return { summary: `${files.length} Stufen, ${groups.size} Gruppen, ${usage.size} Gebrauchszeilen, ${examples.size} Beispielsätze`, problems }
}
