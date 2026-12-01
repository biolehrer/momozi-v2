// Prüfregeln für den Abschlusstest im HSK-Format (content/hskN/exam.json, Typen ExamFile in src/lib/content.ts, Ablauf
// in src/lib/exam.ts). Ohne Dateizugriff; checkCourse (course-rules.ts) ruft sie beim Abschlusstest der Stufe auf und
// gibt die Form einer Zeile (Wortzerlegung, gesprochenes Pinyin, deutsche Texte) als `checkLine` hinein, dazu, welche
// Wörter erlaubt sind.
//
// Geprüft wird:
//   - Aufbau: die acht Formen, jede mit mindestens einem Satz; ein Satz hat eine id „h<N>-pt-…“, ein Beispiel und genau
//     EXAM_ITEMS Aufgaben; Prüfvermerk (fehlt er, ein Hinweis: der Satz erscheint nicht)
//   - Zeilen: Form wie ein Satz; nur erlaubte Wörter (`allowed`: bis zum Test gelernt, dazu Namen, Orte und Sprachen);
//     IDs eindeutig, auch gegenüber Sätzen und Texten
//   - Hören: jede Zeile zum Hören hat eine Stimme (voice f oder m), sonst keine; in Teil 4 beginnt die Frage mit „问：“
//     und spricht die andere Stimme als die Aussage; in Teil 3 ist ein Gespräch zwei Zeilen in zwei Stimmen
//   - Bilder (Hören 1 und 3, Lesen 1): nur Bild-IDs aus content/pictures.json (geprüft, `pictures`), in einer Aufgabe
//     bzw. einem Satz jedes Bild nur einmal; Hören 1 hat drei je Aufgabe, Hören 3 und Lesen 1 sechs je Satz (A–F), und
//     jedes passt zu genau einer Aufgabe (eine davon das Beispiel)
//   - drei Antworten (A–C) mit verschiedenen Zeichen, answer zeigt auf eine davon
//   - Lesen Teil 2 und 3: sechs Antworten bzw. Wörter (A–F), jede passt zu genau einer Aufgabe (eine davon das
//     Beispiel); in Teil 3 steht das Lückenwort im Satz nur einmal
//   - Lesen Teil 4: ein Text aus ein bis EXAM_TEXT_LINES Zeilen
import type { Word } from '../../src/lib/types.ts'
import { EXAM_ITEMS, EXAM_PARTS, type ExamForm } from '../../src/lib/exam.ts'
import { checkReviewed, type Problems } from './rules.ts'

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)

/** Zeilen je Text in Lesen Teil 4 */
export const EXAM_TEXT_LINES = 2
/** Felder einer Zeile (wie TextLine, ohne Sprecher) und einer Zeile zum Hören */
export const EXAM_LINE_FIELDS = ['id', 'zh', 'words', 'spoken', 'de', 'lit', 'note']
export const EXAM_HEARD_FIELDS = [...EXAM_LINE_FIELDS, 'voice']

export interface ExamRulesContext {
  /** Form einer Zeile mit diesen erlaubten Feldern (checkSentenceForm in course-rules.ts) */
  checkLine: (o: Obj, fields: readonly string[]) => Problems
  words: ReadonlyMap<string, Word>
  /** Wort darf im Abschlusstest der Stufe vorkommen */
  allowed: (key: string) => boolean
  /** Datei, in der eine Zeilen- oder Satz-ID schon vergeben ist */
  takenBy: (id: string) => string | undefined
  /** Bild-IDs aus content/pictures.json (nur mit gültigem Prüfvermerk) */
  pictures: ReadonlySet<string>
  today: string
}

export interface ExamReport {
  problems: Problems
  notes: string[]
  /** IDs aller Zeilen (für die Eindeutigkeit über die Dateien hinweg) */
  lineIds: string[]
  /** alle Wörter der Zeilen und Wortwahlen (etwa für den Prüfvermerk der Zusatzwörter) */
  words: string[]
  /** alle genannten Bild-IDs */
  pictures: string[]
  sets: number
}

/** Bilder je Aufgabe in Hören 1 und je Satz in Hören 3 und Lesen 1 */
export const EXAM_PICTURES_PER_ITEM = 3
export const EXAM_PICTURES_PER_SET = 6
/** Zeilen eines Gesprächs in Hören 3 */
export const EXAM_DIALOG_LINES = 2

const SET_FIELDS: Readonly<Record<ExamForm, readonly string[]>> = {
  hearPicture: ['id', 'example', 'items', 'reviewed'],
  hearReply: ['id', 'example', 'items', 'reviewed'],
  hearMatch: ['id', 'pictures', 'example', 'items', 'reviewed'],
  hearQuestion: ['id', 'example', 'items', 'reviewed'],
  readPicture: ['id', 'pictures', 'example', 'items', 'reviewed'],
  readReply: ['id', 'options', 'example', 'items', 'reviewed'],
  readGap: ['id', 'options', 'example', 'items', 'reviewed'],
  readText: ['id', 'example', 'items', 'reviewed'],
}
const ITEM_FIELDS: Readonly<Record<ExamForm, readonly string[]>> = {
  hearPicture: ['ask', 'pictures', 'answer'],
  hearReply: ['ask', 'options', 'answer'],
  hearMatch: ['lines', 'answer'],
  hearQuestion: ['say', 'ask', 'options', 'answer'],
  readPicture: ['line', 'answer'],
  readReply: ['line', 'answer'],
  readGap: ['line', 'gap'],
  readText: ['text', 'ask', 'options', 'answer'],
}

function unknownFields(o: Obj, allowed: readonly string[]): Problems {
  return Object.keys(o)
    .filter((k) => !allowed.includes(k))
    .map((k) => `unbekanntes Feld „${k}“`)
}

/** Aufgabensätze des Abschlusstests einer Stufe prüfen */
export function checkExamFile(data: unknown, level: number, ctx: ExamRulesContext): ExamReport {
  const problems: Problems = []
  const notes: string[] = []
  const lineIds: string[] = []
  const used = new Set<string>()
  const usedPictures = new Set<string>()
  const seen = new Map<string, string>()
  let sets = 0
  if (!isObj(data)) return { problems: [`erwartet { level, ${EXAM_PARTS.map((p) => p.form).join(', ')} }`], notes, lineIds, words: [], pictures: [], sets }
  problems.push(...unknownFields(data, ['level', ...EXAM_PARTS.map((p) => p.form)]))
  if (data.level !== level) problems.push(`level ${String(data.level)} passt nicht zum Ordner (HSK ${level})`)
  const prefix = `h${level}-pt-`

  /** eine Zeile: Form, erlaubte Wörter, Stimme, eindeutige ID */
  function line(o: unknown, where: string, heard: boolean): Obj | undefined {
    if (!isObj(o)) {
      problems.push(`${where}: keine Zeile`)
      return undefined
    }
    const w = `${where} ${typeof o.id === 'string' ? o.id : ''}`.trim()
    for (const p of ctx.checkLine(o, heard ? EXAM_HEARD_FIELDS : EXAM_LINE_FIELDS)) problems.push(`${w}: ${p}`)
    if (heard && o.voice !== 'f' && o.voice !== 'm') problems.push(`${w}: voice fehlt (f oder m: wer die Zeile spricht)`)
    if (typeof o.id === 'string') {
      if (!o.id.startsWith(prefix)) problems.push(`${w}: id beginnt nicht mit „${prefix}“`)
      const before = seen.get(o.id) ?? ctx.takenBy(o.id)
      if (before) problems.push(`${w}: id schon vergeben (${before})`)
      else {
        seen.set(o.id, where)
        lineIds.push(o.id)
      }
    }
    for (const k of Array.isArray(o.words) ? o.words : []) {
      if (typeof k === 'string') used.add(k)
      if (typeof k === 'string' && ctx.words.has(k) && !ctx.allowed(k))
        problems.push(`${w}: Wort „${k}“ ist bis zum Abschlusstest nicht gelernt (erlaubt sind dazu nur Namen, Orte und Sprachen)`)
    }
    return o
  }

  /** drei Antworten A–C mit verschiedenen Zeichen und die Stelle der richtigen */
  function threeOptions(it: Obj, where: string) {
    const opts = Array.isArray(it.options) ? it.options : []
    if (opts.length !== 3) problems.push(`${where}: genau 3 Antworten (options), nicht ${opts.length}`)
    const zh = opts.map((o, j) => line(o, `${where} options[${j}]`, false)?.zh)
    if (new Set(zh).size !== zh.length) problems.push(`${where}: zwei Antworten lauten gleich`)
    if (!Number.isInteger(it.answer) || (it.answer as number) < 0 || (it.answer as number) >= opts.length)
      problems.push(`${where}: answer muss die Stelle der richtigen Antwort in options sein (ab 0)`)
  }

  /** Bild-IDs: genau `n`, verschieden, jede in content/pictures.json */
  function pictureList(list: unknown, n: number, where: string): string[] {
    const ids = Array.isArray(list) ? list : []
    if (ids.length !== n || ids.some((x) => typeof x !== 'string')) problems.push(`${where}: genau ${n} Bilder (pictures) als Bild-IDs`)
    const strs = ids.filter((x): x is string => typeof x === 'string')
    if (new Set(strs).size !== strs.length) problems.push(`${where}: ein Bild steht zweimal in pictures`)
    for (const id of strs) {
      usedPictures.add(id)
      if (!ctx.pictures.has(id)) problems.push(`${where}: Bild „${id}“ steht nicht (geprüft) in content/pictures.json`)
    }
    return strs
  }

  /** Stelle der Lösung in einer Liste der Länge n (ab 0) */
  function answerIn(it: Obj, n: number, where: string, what: string) {
    if (!Number.isInteger(it.answer) || (it.answer as number) < 0 || (it.answer as number) >= n)
      problems.push(`${where}: answer muss die Stelle ${what} sein (0 bis ${n - 1})`)
  }

  /** Hören 3, Lesen 1, Lesen 2: Jede der sechs Wahlen (A–F) passt zu genau einer Aufgabe, eine davon das Beispiel */
  function eachOnce(picks: (number | undefined)[], n: number, where: string, what: string) {
    if (picks.some((a) => a === undefined || a < 0 || a >= n)) problems.push(`${where}: answer muss die Stelle ${what} sein (0 bis ${n - 1})`)
    else if (new Set(picks).size !== picks.length || picks.length !== n)
      problems.push(`${where}: Jede der ${n} Wahlen (A–F) passt zu genau einer Aufgabe (eine davon das Beispiel)`)
  }

  function item(form: ExamForm, it: unknown, where: string): number | undefined {
    if (!isObj(it)) {
      problems.push(`${where}: keine Aufgabe`)
      return undefined
    }
    problems.push(...unknownFields(it, ITEM_FIELDS[form]).map((x) => `${where}: ${x}`))
    switch (form) {
      case 'hearPicture':
        line(it.ask, `${where} ask`, true)
        pictureList(it.pictures, EXAM_PICTURES_PER_ITEM, where)
        answerIn(it, EXAM_PICTURES_PER_ITEM, where, 'des richtigen Bilds in pictures')
        return undefined
      case 'hearReply':
        line(it.ask, `${where} ask`, true)
        threeOptions(it, where)
        return undefined
      case 'hearMatch': {
        const lines = Array.isArray(it.lines) ? it.lines : []
        if (lines.length !== EXAM_DIALOG_LINES) problems.push(`${where}: ein Gespräch hat ${EXAM_DIALOG_LINES} Zeilen (lines), nicht ${lines.length}`)
        const heard = lines.map((l, j) => line(l, `${where} lines[${j}]`, true))
        const voices = heard.map((l) => l?.voice)
        if (voices.length === 2 && voices[0] && voices[0] === voices[1]) problems.push(`${where}: Die zwei Zeilen eines Gesprächs sprechen verschiedene Stimmen`)
        return Number.isInteger(it.answer) ? (it.answer as number) : -1
      }
      case 'readPicture':
        line(it.line, `${where} line`, false)
        return Number.isInteger(it.answer) ? (it.answer as number) : -1
      case 'hearQuestion': {
        const say = line(it.say, `${where} say`, true)
        const ask = line(it.ask, `${where} ask`, true)
        if (ask && typeof ask.zh === 'string' && !ask.zh.startsWith('问：')) problems.push(`${where}: Die Frage beginnt wie in der Prüfung mit „问：“`)
        if (say && ask && say.voice && say.voice === ask.voice) problems.push(`${where}: Aussage und Frage sprechen wie in der Prüfung verschiedene Stimmen`)
        threeOptions(it, where)
        return undefined
      }
      case 'readReply':
        line(it.line, `${where} line`, false)
        return Number.isInteger(it.answer) ? (it.answer as number) : -1
      case 'readGap': {
        const l = line(it.line, `${where} line`, false)
        const words = l && Array.isArray(l.words) ? (l.words as unknown[]) : []
        if (!Number.isInteger(it.gap) || (it.gap as number) < 0 || (it.gap as number) >= words.length) {
          problems.push(`${where}: gap muss eine Stelle in words sein (ab 0)`)
          return undefined
        }
        const key = words[it.gap as number]
        if (words.filter((k) => k === key).length > 1) problems.push(`${where}: Das Lückenwort steht mehrmals im Satz`)
        return undefined
      }
      case 'readText': {
        const text = Array.isArray(it.text) ? it.text : []
        if (text.length < 1 || text.length > EXAM_TEXT_LINES) problems.push(`${where}: text hat 1 bis ${EXAM_TEXT_LINES} Zeilen, nicht ${text.length}`)
        text.forEach((t, j) => line(t, `${where} text[${j}]`, false))
        line(it.ask, `${where} ask`, false)
        threeOptions(it, where)
        return undefined
      }
    }
  }

  for (const part of EXAM_PARTS) {
    const form = part.form
    const list = data[form]
    if (!Array.isArray(list) || !list.length) {
      problems.push(`${form}: mindestens ein Satz (Beispiel und ${EXAM_ITEMS} Aufgaben)`)
      continue
    }
    const ids = new Set<string>()
    list.forEach((s: unknown, i: number) => {
      const where = `${form} ${isObj(s) && typeof s.id === 'string' ? s.id : `#${i + 1}`}`
      if (!isObj(s)) return problems.push(`${where}: kein Satz`)
      sets++
      problems.push(...unknownFields(s, SET_FIELDS[form]).map((x) => `${where}: ${x}`))
      if (typeof s.id !== 'string' || !s.id.startsWith(prefix)) problems.push(`${where}: id fehlt oder beginnt nicht mit „${prefix}“`)
      else if (ids.has(s.id)) problems.push(`${where}: id doppelt`)
      else ids.add(s.id)
      if (s.reviewed === undefined) notes.push(`${where}: ohne Prüfvermerk, erscheint nicht in der App`)
      else problems.push(...checkReviewed(s.reviewed, ctx.today).map((x) => `${where}: ${x}`))
      const items = Array.isArray(s.items) ? s.items : []
      if (items.length !== EXAM_ITEMS) problems.push(`${where}: genau ${EXAM_ITEMS} Aufgaben (items), nicht ${items.length}`)
      const all = [s.example, ...items]
      const picks = all.map((it, j) => item(form, it, `${where} ${j ? `items[${j - 1}]` : 'example'}`))

      if (form === 'hearMatch' || form === 'readPicture') {
        pictureList(s.pictures, EXAM_PICTURES_PER_SET, where)
        eachOnce(picks, EXAM_PICTURES_PER_SET, where, 'des passenden Bilds in pictures')
      }
      if (form === 'readReply') {
        const opts = Array.isArray(s.options) ? s.options : []
        if (opts.length !== 6) problems.push(`${where}: genau 6 Antworten (options, A–F), nicht ${opts.length}`)
        const zh = opts.map((o, j) => line(o, `${where} options[${j}]`, false)?.zh)
        if (new Set(zh).size !== zh.length) problems.push(`${where}: zwei Antworten lauten gleich`)
        eachOnce(picks, 6, where, 'der passenden Antwort in options')
      }
      if (form === 'readGap') {
        const opts = Array.isArray(s.options) ? s.options : []
        if (opts.length !== 6 || opts.some((k) => typeof k !== 'string')) problems.push(`${where}: genau 6 Wörter (options, A–F) als Wortschlüssel`)
        for (const k of opts) {
          if (typeof k !== 'string') continue
          used.add(k)
          if (!ctx.words.has(k)) problems.push(`${where}: Wort „${k}“ steht in keiner Wortliste`)
          else if (!ctx.allowed(k)) problems.push(`${where}: Wort „${k}“ ist bis zum Abschlusstest nicht gelernt`)
        }
        if (new Set(opts.map((k) => (typeof k === 'string' ? k.split('|')[0] : k))).size !== opts.length) problems.push(`${where}: zwei Wörter lauten gleich`)
        // Lückenwörter der Aufgaben: genau die sechs Wörter, jedes einmal
        const gapWords = all.map((it) => {
          if (!isObj(it) || !isObj(it.line) || !Array.isArray(it.line.words) || !Number.isInteger(it.gap)) return undefined
          return it.line.words[it.gap as number] as unknown
        })
        if (gapWords.some((k) => typeof k !== 'string' || !opts.includes(k)))
          problems.push(`${where}: Das Lückenwort jeder Aufgabe muss eines der 6 Wörter in options sein`)
        else if (new Set(gapWords).size !== gapWords.length || gapWords.length !== opts.length)
          problems.push(`${where}: Jedes der 6 Wörter füllt genau eine Lücke (eine davon im Beispiel)`)
      }
    })
  }
  return { problems, notes, lineIds, words: [...used], pictures: [...usedPictures], sets }
}
