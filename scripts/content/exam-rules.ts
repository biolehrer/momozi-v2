// Prüfregeln für den Abschlusstest im HSK-Format (content/hskN/exam.json, Typen ExamFile in src/lib/content.ts, Ablauf
// in src/lib/exam.ts). Ohne Dateizugriff; checkCourse (course-rules.ts) ruft sie beim Abschlusstest der Stufe auf und
// gibt die Form einer Zeile (Wortzerlegung, gesprochenes Pinyin, deutsche Texte) als `checkLine` hinein, dazu, welche
// Wörter erlaubt sind.
//
// Geprüft wird:
//   - Aufbau: genau die Formen der Stufe (EXAM_LAYOUTS in src/lib/exam.ts), jede mit mindestens einem Satz je Block
//     (Teile mit zehn Aufgaben: zwei); ein Satz hat eine id „h<N>-pt-…“, ein Beispiel und genau EXAM_ITEMS Aufgaben;
//     Prüfvermerk (fehlt er, ein Hinweis: der Satz erscheint nicht)
//   - Zwischentest (ab HSK 5, Stufe in zwei Teilen): Sätze mit `teil: 1` sind ein eigener Test im selben Aufbau, geprüft
//     mit den Wörtern bis zum Ende von Teil 1 (`ctx.teil`); der Abschlusstest nimmt die Sätze ohne `teil`
//   - Zeilen: Form wie ein Satz; nur erlaubte Wörter (`allowed`: bis zum Test gelernt, dazu Namen, Orte und Sprachen);
//     IDs eindeutig, auch gegenüber Sätzen und Texten
//   - Hören: jede Zeile zum Hören hat eine Stimme (voice f oder m), sonst keine; in Teil 4 beginnt die Frage mit „问：“
//     und spricht die andere Stimme als die Aussage; in Teil 3 ist ein Gespräch zwei Zeilen in zwei Stimmen; in HSK 2
//     Teil 3 (hearTalk) folgt auf ein solches Gespräch die Frage mit „问：“
//   - drei Antworten (A–C) mit verschiedenen Zeichen, answer zeigt auf eine davon (Hören 1, 2 und 4, Lesen 4)
//   - Hören 3, Lesen 1, 2 und 3: sechs Wörter bzw. Antworten (A–F) je Satz, jede passt zu genau einer Aufgabe (eine
//     davon das Beispiel); in Lesen 3 steht das Lückenwort im Satz nur einmal
//   - Lesen Teil 4: ein Text aus ein bis EXAM_TEXT_LINES Zeilen
//   - Schreiben 1 (writePart): sechs verschiedene Bausteine (je ein Zeichen) A–F, jeder fehlt in genau einer Aufgabe;
//     das Wort ist erlaubt, `char` zeigt auf eines seiner Zeichen, `shown` ist ein Baustein, `place` links, rechts,
//     oben oder unten; laut Zerlegungsdaten (`split`) teilt sich das Zeichen genau in gezeigten und fehlenden Baustein,
//     der fehlende an der Stelle `place`; die Bausteine sind die des Kurses bis zur Stufe (`bausteine`), in ihrer Form
//     im Zeichen (⻊, nicht 足), damit der Test nichts abfragt, was der Kurs anders oder gar nicht zeigt
//   - Schreiben 2 (writeChar): die Lücke zeigt auf ein Zeichen eines Worts im Satz; das Zeichen hat man bis zum Test
//     im Lernpfad geschrieben (`written`)
//   - Teile mit eigenen Sätzen je Block (HSK 3, ExamPart.byBlock): Jeder Satz nennt seinen Block (`block`, ab 1), jeder
//     Block hat einen Satz mit so vielen Aufgaben, wie der Block hat (Lesen 3: sechs und vier). Im zweiten Block
//     von Hören 2 ist ein Gespräch vier Zeilen lang (die Stimmen wechseln sich ab), in Lesen 2 steht vor dem Satz mit
//     Lücke die Zeile, auf die er antwortet (`before`), in Lesen 3 kommen zu jedem Text zwei Fragen (die zweite ohne
//     eigenen `text`)
//   - Satz schreiben (writeSentence, HSK 3 Schreiben 2): der Satz hat drei bis EXAM_SENTENCE_WORDS Wörter, `word` zeigt
//     auf eines davon; jedes Wort lässt sich mit der Pinyin-Tastatur tippen (`typeable`: ihre Leiste kennt nur Zeichen
//     aus den HSK-Listen, also keine Namen); weitere richtige Fassungen (`alt`) sind Listen erlaubter, tippbarer
//     Wortschlüssel ohne Satzzeichen, verschieden vom Satz und voneinander
//   - HSK 4: vier Antworten (A–D) statt drei, wo der Teil es sagt (ExamPart.choices). Hören 1: Gespräche aus zwei bis
//     vier Zeilen. Hören 2 und Lesen 2, zweiter Block: zu jedem Text genau zwei Fragen, die zweite ohne eigenen Text (say
//     bzw. text fehlt). Lesen 2: Texte bis EXAM_TEXT_LINES_LONG Zeilen
//   - Satzteile in den Text (readFill, HSK 4 Lesen 3, ohne Beispiel): der Text in Stücken (`text`), je Lücke eine Aufgabe
//     mit ihrer Stelle (`at`, aufsteigend, zwei Lücken nie direkt hintereinander) und dem passenden Satzteil (`answer`);
//     so viele Satzteile wie Lücken, jeder passt in genau eine, und die Lösungen stehen nicht der Reihe nach (A, B, C)
//   - Text schreiben (writeText, HSK 4 Schreiben 2, ohne Beispiel): eine Aufgabe mit Thema und EXAM_TEXT_SENTENCES
//     Sätzen, jeder geprüft wie beim Satz schreiben (bis EXAM_TEXT_SENTENCE_WORDS Wörter), zusammen mindestens
//     EXAM_TEXT_HAN Zeichen wie der Aufsatz der Prüfung; wo der Teil eigene Grenzen je Block hat (ExamPart.texts, HSK 5:
//     Geschichte und Aufsatz), gelten diese
//   - Fragen in Gruppen (ExamPart.groups: HSK 4 und 5 Hören, Lesen 3 in HSK 5): Die erste Frage einer Gruppe hat den Text
//     (say, text, lines), die weiteren nicht, und jede Gruppe hat so viele Fragen, wie der Block erlaubt
//   - HSK 5 Hören 1: Gespräche im ersten Block drei oder vier Zeilen, im zweiten EXAM_LONG_TALK_LINES; Lesen 3: Texte bis
//     EXAM_TEXT_LINES_HSK5 Zeilen
//   - Lückentext (readCloze, HSK 5 Lesen 1, ohne Beispiel): wie readFill, aber jede Lücke hat ihre eigenen vier Wahlen
//     (options) mit verschiedenen Zeichen und ihre Lösung (`answer`); die Lösungen der Lücken sind nicht alle derselbe
//     Buchstabe
//   - Absätze ordnen (readOrder, HSK 5 Lesen 2, ohne Beispiel): fünf Absätze (`paras`, je eine bis
//     EXAM_ORDER_PARA_LINES Zeilen); die fünf Aufgaben nennen der Reihe nach den Absatz an Stelle 1 bis 5, jeder kommt
//     genau einmal vor, und die Absätze stehen nicht schon in der richtigen Reihenfolge da
//   - HSK 6: Hören 1 ohne Frage (ExamPart.noAsk: kein `ask`, die Wahlen sind Aussagen), Hören 2 und 3 sowie Lesen 3 mit
//     vier Fragen je Text; Gespräche in Hören 3 EXAM_LONG_TALK_LINES_HSK6 Zeilen, Texte in Lesen 3 bis
//     EXAM_TEXT_LINES_HSK6; Lesen 2 (readFill mit ExamPart.spare) hat einen Satz mehr als Lücken, jeder passt höchstens
//     einmal
import type { Word } from '../../src/lib/types.ts'
import { VARIANTS } from './zerlegung.ts'
import { blockSize, EXAM_FORMS, examLayout, hasExample, partSize, type ExamForm, type ExamPart } from '../../src/lib/exam.ts'
import { checkReviewed, type Problems } from './rules.ts'

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)

/** Zeilen je Text in Lesen Teil 4 (HSK 4 Lesen 2: EXAM_TEXT_LINES_LONG) */
export const EXAM_TEXT_LINES = 2
export const EXAM_TEXT_LINES_LONG = 4
/** Felder einer Zeile (wie TextLine, ohne Sprecher) und einer Zeile zum Hören */
export const EXAM_LINE_FIELDS = ['id', 'zh', 'words', 'spoken', 'de', 'lit', 'note']
export const EXAM_HEARD_FIELDS = [...EXAM_LINE_FIELDS, 'voice']

export interface ExamRulesContext {
  /** Form einer Zeile mit diesen erlaubten Feldern (checkSentenceForm in course-rules.ts) */
  checkLine: (o: Obj, fields: readonly string[]) => Problems
  words: ReadonlyMap<string, Word>
  /** Wort darf im Abschlusstest der Stufe vorkommen */
  allowed: (key: string) => boolean
  /** Zeichen hat man bis zum Abschlusstest geschrieben (Feld `write` der Lektionen) */
  written: (char: string) => boolean
  /** oberste Ebene der Zerlegung eines Zeichens (zerlegung.ts); ohne: Schreiben 1 nur ohne Zerlegungsprüfung */
  split?: (char: string) => { op: string; parts: string[] } | undefined
  /** Bausteine des Kurses bis zur Stufe (content/hskN/bausteine.json); ohne: Schreiben 1 ohne diesen Abgleich */
  bausteine?: ReadonlySet<string>
  /** Wort lässt sich mit der Pinyin-Tastatur tippen (Satz schreiben); ohne: keine Prüfung darauf */
  typeable?: (key: string) => boolean
  /** Datei, in der eine Zeilen- oder Satz-ID schon vergeben ist */
  takenBy: (id: string) => string | undefined
  today: string
  /**
   * 1: die Sätze des Zwischentests am Ende von Teil 1 (ab HSK 5, Feld `teil`) prüfen, mit den Wörtern bis dorthin; ohne:
   * die Sätze des Abschlusstests (alle ohne `teil`) und die Datei selbst
   */
  teil?: 1
  /** nur die Datei prüfen (Formen, Stufe), keine Sätze: eine Stufe in zwei Teilen, die erst Teil 1 hat */
  fileOnly?: boolean
}

export interface ExamReport {
  problems: Problems
  notes: string[]
  /** IDs aller Zeilen (für die Eindeutigkeit über die Dateien hinweg) */
  lineIds: string[]
  /** alle Wörter der Zeilen und Wortwahlen (etwa für den Prüfvermerk der Zusatzwörter) */
  words: string[]
  sets: number
}

/** Wahlen je Satz in Hören 3 und Lesen 1 bis 3 (A–F) */
export const EXAM_SET_CHOICES = 6
/** Zeilen eines Gesprächs in Hören 3 (HSK 3 Hören 2, zweiter Block: EXAM_LONG_DIALOG_LINES) */
export const EXAM_DIALOG_LINES = 2
export const EXAM_LONG_DIALOG_LINES = 4
/** Wörter eines Satzes zum Schreiben (Satz schreiben) */
export const EXAM_SENTENCE_WORDS = { min: 3, max: 12 } as const
/** Text schreiben (HSK 4): Sätze, Wörter je Satz, Zeichen zusammen (die Prüfung verlangt mindestens 80) */
export const EXAM_TEXT_SENTENCES = { min: 4, max: 5 } as const
export const EXAM_TEXT_SENTENCE_WORDS = { min: 3, max: 16 } as const
export const EXAM_TEXT_HAN = 80
/** Gespräch in HSK 4 Hören 1: zwei bis vier Zeilen */
export const EXAM_DIALOG_LINES_HSK4 = { min: 2, max: 4 } as const
/** HSK 5 Hören 1: kurze Gespräche (erster Block) drei oder vier Zeilen, die längeren (zweiter Block) fünf bis zehn */
export const EXAM_DIALOG_LINES_HSK5 = { min: 3, max: 4 } as const
export const EXAM_LONG_TALK_LINES = { min: 5, max: 10 } as const
/** Zeilen je Text in HSK 5 Lesen 3 (lange Texte in Absätzen) */
export const EXAM_TEXT_LINES_HSK5 = 12
/** HSK 6: lange Gespräche in Hören 3 und Texte in Lesen 3 (je vier Fragen) */
export const EXAM_LONG_TALK_LINES_HSK6 = { min: 8, max: 16 } as const
export const EXAM_TEXT_LINES_HSK6 = 16
/** HSK 5 Lesen 2: Absätze je Satz und Zeilen je Absatz */
export const EXAM_ORDER_PARAS = 5
export const EXAM_ORDER_PARA_LINES = 4

const SET_FIELDS: Readonly<Record<ExamForm, readonly string[]>> = {
  hearWord: ['id', 'example', 'items', 'reviewed'],
  hearReply: ['id', 'example', 'items', 'reviewed'],
  hearMatch: ['id', 'options', 'example', 'items', 'reviewed'],
  hearQuestion: ['id', 'example', 'items', 'reviewed'],
  hearTalk: ['id', 'example', 'items', 'reviewed'],
  readMatch: ['id', 'options', 'example', 'items', 'reviewed'],
  readReply: ['id', 'options', 'example', 'items', 'reviewed'],
  readGap: ['id', 'options', 'example', 'items', 'reviewed'],
  readText: ['id', 'example', 'items', 'reviewed'],
  writePart: ['id', 'options', 'example', 'items', 'reviewed'],
  writeChar: ['id', 'example', 'items', 'reviewed'],
  writeSentence: ['id', 'example', 'items', 'reviewed'],
  readFill: ['id', 'text', 'options', 'items', 'reviewed'],
  writeText: ['id', 'items', 'reviewed'],
  readCloze: ['id', 'text', 'items', 'reviewed'],
  readOrder: ['id', 'paras', 'items', 'reviewed'],
}
const ITEM_FIELDS: Readonly<Record<ExamForm, readonly string[]>> = {
  hearWord: ['ask', 'options', 'answer'],
  hearReply: ['ask', 'options', 'answer'],
  hearMatch: ['lines', 'answer'],
  hearQuestion: ['say', 'ask', 'options', 'answer'],
  hearTalk: ['lines', 'ask', 'options', 'answer'],
  readMatch: ['line', 'answer'],
  readReply: ['line', 'answer'],
  readGap: ['before', 'line', 'gap'],
  readText: ['text', 'ask', 'options', 'answer'],
  writePart: ['word', 'char', 'shown', 'place', 'answer'],
  writeChar: ['line', 'gap', 'char'],
  writeSentence: ['line', 'word', 'alt'],
  readFill: ['at', 'answer'],
  writeText: ['topic', 'lines'],
  readCloze: ['at', 'options', 'answer'],
  readOrder: ['answer'],
}

const PLACES = ['left', 'right', 'top', 'bottom']
/** ein einzelnes Zeichen (Han oder Baustein) */
const oneChar = (v: unknown): v is string => typeof v === 'string' && [...v].length === 1
const isHan = (ch: string) => /\p{Script=Han}/u.test(ch)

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
  // Zeichen aller Wörter, die bis zum Abschlusstest gelernt sind (für Schreiben 1: zweite Lösung mit einem anderen Baustein)
  let known: Set<string> | undefined
  const knownChars = () => (known ??= new Set([...ctx.words.keys()].filter((k) => ctx.allowed(k)).flatMap((k) => [...k.split('|')[0]])))
  const used = new Set<string>()
  const seen = new Map<string, string>()
  let sets = 0
  const layout = examLayout(level)
  if (!layout)
    return { problems: [`HSK ${level} hat noch keinen Aufbau für den Abschlusstest (EXAM_LAYOUTS in src/lib/exam.ts)`], notes, lineIds, words: [], sets }
  const forms = layout.parts.map((p) => p.form)
  if (!isObj(data)) return { problems: ctx.teil ? [] : [`erwartet { level, ${forms.join(', ')} }`], notes, lineIds, words: [], sets }
  const mid = ctx.teil === 1
  if (!mid) {
    for (const k of Object.keys(data))
      if (k !== 'level' && !forms.includes(k as ExamForm))
        problems.push(EXAM_FORMS.includes(k as ExamForm) ? `Form „${k}“ gehört nicht zum Abschlusstest von HSK ${level}` : `unbekanntes Feld „${k}“`)
    if (data.level !== level) problems.push(`level ${String(data.level)} passt nicht zum Ordner (HSK ${level})`)
  }
  if (ctx.fileOnly) return { problems, notes, lineIds, words: [], sets }
  /** die Sätze dieses Tests: mit `teil: 1` die des Zwischentests, sonst die des Abschlusstests */
  const ofTest = (list: unknown) => (Array.isArray(list) ? list.filter((s) => (isObj(s) && s.teil === 1) === mid) : list)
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
        problems.push(`${w}: Wort „${k}“ ist bis zum ${mid ? 'Zwischentest' : 'Abschlusstest'} nicht gelernt (erlaubt sind dazu nur Namen, Orte und Sprachen)`)
    }
    return o
  }

  /** drei Antworten A–C (HSK 4: vier, A–D) mit verschiedenen Zeichen und die Stelle der richtigen */
  function ownOptions(it: Obj, where: string, n: number) {
    const opts = Array.isArray(it.options) ? it.options : []
    if (opts.length !== n) problems.push(`${where}: genau ${n} Antworten (options), nicht ${opts.length}`)
    const zh = opts.map((o, j) => line(o, `${where} options[${j}]`, false)?.zh)
    if (new Set(zh).size !== zh.length) problems.push(`${where}: zwei Antworten lauten gleich`)
    if (!Number.isInteger(it.answer) || (it.answer as number) < 0 || (it.answer as number) >= opts.length)
      problems.push(`${where}: answer muss die Stelle der richtigen Antwort in options sein (ab 0)`)
  }

  /** sechs Zeilen A–F eines Satzes (Hören 3, Lesen 1 und 2) mit verschiedenen Zeichen */
  function sixOptions(s: Obj, where: string, what: string) {
    const opts = Array.isArray(s.options) ? s.options : []
    if (opts.length !== EXAM_SET_CHOICES) problems.push(`${where}: genau ${EXAM_SET_CHOICES} ${what} (options, A–F), nicht ${opts.length}`)
    const zh = opts.map((o, j) => line(o, `${where} options[${j}]`, false)?.zh)
    if (new Set(zh).size !== zh.length) problems.push(`${where}: zwei ${what} lauten gleich`)
  }

  /** Hören 3, Lesen 1, Lesen 2: Jede der sechs Wahlen (A–F) passt zu genau einer Aufgabe, eine davon das Beispiel */
  function eachOnce(picks: (number | undefined)[], n: number, where: string, what: string) {
    if (picks.some((a) => a === undefined || a < 0 || a >= n)) problems.push(`${where}: answer muss die Stelle ${what} sein (0 bis ${n - 1})`)
    else if (new Set(picks).size !== picks.length || picks.length !== n)
      problems.push(
        n === EXAM_SET_CHOICES
          ? `${where}: Jede der ${n} Wahlen (A–F) passt zu genau einer Aufgabe (eine davon das Beispiel)`
          : `${where}: Jede der ${n} Wahlen (A–${'ABCDEF'[n - 1] ?? '?'}) passt zu genau einer Aufgabe`,
      )
  }

  /** wie eachOnce, aber es bleiben Wahlen übrig (HSK 6 Lesen 2: sechs Sätze für fünf Lücken) */
  function atMostOnce(picks: (number | undefined)[], n: number, where: string, what: string) {
    if (picks.some((a) => a === undefined || a < 0 || a >= n)) problems.push(`${where}: answer muss die Stelle ${what} sein (0 bis ${n - 1})`)
    else if (new Set(picks).size !== picks.length) problems.push(`${where}: Jede Wahl passt höchstens zu einer Lücke`)
  }

  /**
   * Gespräch aus zwei (oder `n` bis `max`) Zeilen, die Stimmen wechseln sich ab (Hören 3; HSK 2 Hören 2 und 3; HSK 3
   * Hören 1 und 2; HSK 4 Hören 1)
   */
  function dialog(it: Obj, where: string, n = EXAM_DIALOG_LINES, max = n) {
    const lines = Array.isArray(it.lines) ? it.lines : []
    if (lines.length < n || lines.length > max)
      problems.push(`${where}: ein Gespräch hat ${n === max ? n : `${n} bis ${max}`} Zeilen (lines), nicht ${lines.length}`)
    const heard = lines.map((l, j) => line(l, `${where} lines[${j}]`, true))
    const voices = heard.map((l) => l?.voice)
    if (voices.some((v, j) => j > 0 && v && v === voices[j - 1]))
      problems.push(
        n === 2
          ? `${where}: Die zwei Zeilen eines Gesprächs sprechen verschiedene Stimmen`
          : `${where}: Im Gespräch wechseln sich zwei verschiedene Stimmen ab (zwei Zeilen hintereinander in derselben Stimme)`,
      )
  }

  /** Frage zum Hören, wie in der Prüfung mit „问：“ */
  function question(o: unknown, where: string): Obj | undefined {
    const ask = line(o, `${where} ask`, true)
    if (ask && typeof ask.zh === 'string' && !ask.zh.startsWith('问：')) problems.push(`${where}: Die Frage beginnt wie in der Prüfung mit „问：“`)
    return ask
  }

  /** Wortschlüssel, der im Abschlusstest vorkommen darf */
  function wordKey(k: unknown, where: string): k is string {
    if (typeof k !== 'string') {
      problems.push(`${where}: kein Wortschlüssel`)
      return false
    }
    used.add(k)
    if (!ctx.words.has(k)) problems.push(`${where}: Wort „${k}“ steht in keiner Wortliste`)
    else if (!ctx.allowed(k)) problems.push(`${where}: Wort „${k}“ ist bis zum Abschlusstest nicht gelernt`)
    return true
  }

  /**
   * Satz zum Tippen (Satz und Text schreiben): Wortzahl, jedes Wort tippbar, weitere richtige Fassungen (`alt`); gibt die
   * Wortschlüssel des Satzes zurück
   */
  function typedLine(l: Obj | undefined, alt: unknown, where: string, size: { min: number; max: number }): string[] {
    const words = l && Array.isArray(l.words) ? (l.words as unknown[]).filter((k): k is string => typeof k === 'string') : []
    const n = words.length
    if (n < size.min || n > size.max) problems.push(`${where}: ${size.min} bis ${size.max} Wörter, nicht ${n}`)
    const untypeable = (ks: readonly string[]) => (ctx.typeable ? ks.filter((k) => !ctx.typeable!(k)) : [])
    for (const k of untypeable(words)) problems.push(`${where}: „${k}“ lässt sich mit der Pinyin-Tastatur nicht tippen (nur Zeichen aus den HSK-Listen)`)
    const alts = alt === undefined ? [] : Array.isArray(alt) ? alt : [null]
    const seen = new Set([words.join(' ')])
    alts.forEach((a, j) => {
      const at = `${where} alt ${j + 1}`
      if (!Array.isArray(a) || !a.length || !a.every((k) => typeof k === 'string' && ctx.words.has(k)))
        return void problems.push(`${at}: eine Liste von Wortschlüsseln (ohne Satzzeichen)`)
      const ks = a as string[]
      for (const k of ks.filter((k) => !ctx.allowed(k))) problems.push(`${at}: „${k}“ ist bis zum Abschlusstest nicht gelernt`)
      for (const k of untypeable(ks)) problems.push(`${at}: „${k}“ lässt sich mit der Pinyin-Tastatur nicht tippen`)
      if (seen.has(ks.join(' '))) problems.push(`${at}: wiederholt den Satz oder eine andere Fassung`)
      seen.add(ks.join(' '))
    })
    return words
  }

  /**
   * Fragen in Gruppen (ExamPart.groups; HSK 4, zweiter Block von Hören 2 und Lesen 2: genau zwei je Text): Die erste
   * Frage hat den Text (Feld `own`: say, text oder lines), die weiteren nicht, und jede Gruppe hat `min` bis `max`
   * Fragen. Das Beispiel steht für sich und hat einen Text
   */
  function groups(items: unknown[], own: string, [min, max]: readonly [number, number], where: string) {
    const has = (j: number) => isObj(items[j]) && (items[j] as Obj)[own] !== undefined
    if (min === 2 && max === 2) {
      // genau zwei: Text an jeder geraden Stelle, keiner an den ungeraden
      items.forEach((_, j) => {
        if (j % 2 === 0 && !has(j)) problems.push(`${where} items[${j}]: ${own} fehlt (zu jedem Text genau zwei Fragen, die erste mit dem Text)`)
        if (j % 2 === 1 && has(j)) problems.push(`${where} items[${j}]: zweite Frage zum Text davor, ohne eigenen ${own}`)
      })
      if (items.length % 2) problems.push(`${where}: zu jedem Text genau zwei Fragen (gerade Zahl von Aufgaben)`)
      return
    }
    if (items.length && !has(0)) problems.push(`${where} items[0]: ${own} fehlt (die erste Frage hat den Text)`)
    let start = 0
    for (let j = 1; j <= items.length; j++) {
      if (j < items.length && !has(j)) continue
      const n = j - start
      if (n < min || n > max)
        problems.push(`${where} items[${start}]: zu diesem Text ${n} ${n === 1 ? 'Frage' : 'Fragen'}, erlaubt sind ${min} bis ${max} (weitere Fragen ohne eigenen ${own})`)
      start = j
    }
  }
  /** Fragen je Text im Block `block` (ab 1), wo der Teil Gruppen hat */
  const groupOf = (part: ExamPart, block: number) => part.groups?.[block - 1]

  function item(form: ExamForm, it: unknown, where: string, block: number, part: ExamPart, prev?: unknown): number | undefined {
    if (!isObj(it)) {
      problems.push(`${where}: keine Aufgabe`)
      return undefined
    }
    problems.push(...unknownFields(it, ITEM_FIELDS[form]).map((x) => `${where}: ${x}`))
    switch (form) {
      case 'hearWord':
      case 'hearReply':
        line(it.ask, `${where} ask`, true)
        ownOptions(it, where, part.choices)
        return undefined
      case 'hearMatch':
        dialog(it, where)
        return Number.isInteger(it.answer) ? (it.answer as number) : -1
      case 'hearQuestion': {
        // weitere Frage zum selben Text: nur in Blöcken mit Gruppen (die Abfolge prüft groups)
        const second = it.say === undefined && !!groupOf(part, block) && isObj(prev)
        const say = second ? (isObj(prev) && isObj(prev.say) ? prev.say : undefined) : line(it.say, `${where} say`, true)
        // HSK 6 Hören 1 (noAsk): keine Frage, die Wahlen sind Aussagen zum Gehörten
        if (part.noAsk?.[block - 1]) {
          if (it.ask !== undefined) problems.push(`${where}: In diesem Block kommt keine Frage (ask weglassen); die Wahlen sind Aussagen`)
          ownOptions(it, where, part.choices)
          return undefined
        }
        const ask = question(it.ask, where)
        if (say && ask && say.voice && say.voice === ask.voice) problems.push(`${where}: Aussage und Frage sprechen wie in der Prüfung verschiedene Stimmen`)
        ownOptions(it, where, part.choices)
        return undefined
      }
      case 'hearTalk':
        // weitere Frage zum selben Gespräch (HSK 5, zweiter Block; die Abfolge prüft groups)
        if (it.lines === undefined && groupOf(part, block) && isObj(prev)) {
          // nichts zu hören außer der Frage
        } else if (level >= 6) dialog(it, where, EXAM_LONG_TALK_LINES_HSK6.min, EXAM_LONG_TALK_LINES_HSK6.max)
        else if (level >= 5 && block === 2) dialog(it, where, EXAM_LONG_TALK_LINES.min, EXAM_LONG_TALK_LINES.max)
        else if (level >= 5) dialog(it, where, EXAM_DIALOG_LINES_HSK5.min, EXAM_DIALOG_LINES_HSK5.max)
        else if (level >= 4) dialog(it, where, EXAM_DIALOG_LINES_HSK4.min, EXAM_DIALOG_LINES_HSK4.max)
        else dialog(it, where, level >= 3 && block === 2 ? EXAM_LONG_DIALOG_LINES : EXAM_DIALOG_LINES)
        question(it.ask, where)
        ownOptions(it, where, part.choices)
        return undefined
      case 'writePart': {
        const ok = wordKey(it.word, `${where} word`)
        const chars = ok ? [...(it.word as string).split('|')[0]] : []
        if (!Number.isInteger(it.char) || (it.char as number) < 0 || (it.char as number) >= Math.max(1, chars.length))
          problems.push(`${where}: char muss die Stelle eines Zeichens im Wort sein (ab 0)`)
        else if (chars.length && !ctx.written(chars[it.char as number]))
          problems.push(`${where}: „${chars[it.char as number]}“ wird bis zum Abschlusstest nirgends geschrieben (write der Lektionen)`)
        if (!oneChar(it.shown)) problems.push(`${where}: shown ist genau ein Baustein (ein Zeichen)`)
        if (it.place !== undefined && !PLACES.includes(it.place as string)) problems.push(`${where}: place ist ${PLACES.join(', ')}`)
        return Number.isInteger(it.answer) ? (it.answer as number) : -1
      }
      case 'writeChar': {
        const l = line(it.line, `${where} line`, false)
        const words = l && Array.isArray(l.words) ? (l.words as unknown[]) : []
        if (!Number.isInteger(it.gap) || (it.gap as number) < 0 || (it.gap as number) >= words.length) {
          problems.push(`${where}: gap muss eine Stelle in words sein (ab 0)`)
          return undefined
        }
        const key = words[it.gap as number]
        const chars = typeof key === 'string' ? [...key.split('|')[0]] : []
        const at = it.char ?? 0
        if (!Number.isInteger(at) || (at as number) < 0 || (at as number) >= chars.length) {
          problems.push(`${where}: char muss die Stelle eines Zeichens im Lückenwort sein (ab 0)`)
          return undefined
        }
        const ch = chars[at as number]
        if (!isHan(ch)) problems.push(`${where}: „${ch}“ ist kein chinesisches Zeichen`)
        else if (!ctx.written(ch)) problems.push(`${where}: „${ch}“ wird bis zum Abschlusstest nirgends geschrieben (write der Lektionen)`)
        return undefined
      }
      case 'writeSentence': {
        const words = typedLine(line(it.line, `${where} line`, false), it.alt, where, EXAM_SENTENCE_WORDS)
        if (!Number.isInteger(it.word) || (it.word as number) < 0 || (it.word as number) >= words.length)
          problems.push(`${where}: word muss eine Stelle in words sein (ab 0)`)
        return undefined
      }
      case 'writeText': {
        if (typeof it.topic !== 'string' || !it.topic.trim()) problems.push(`${where}: topic fehlt (das Thema, deutsch)`)
        const lines = Array.isArray(it.lines) ? it.lines : []
        const own = part.texts?.[block - 1]
        const [smin, smax] = own?.sentences ?? [EXAM_TEXT_SENTENCES.min, EXAM_TEXT_SENTENCES.max]
        const minHan = own?.han ?? EXAM_TEXT_HAN
        if (lines.length < smin || lines.length > smax) problems.push(`${where}: ${smin} bis ${smax} Sätze (lines), nicht ${lines.length}`)
        let han = 0
        lines.forEach((x, j) => {
          const w = `${where} lines[${j}]`
          if (!isObj(x)) return void problems.push(`${w}: kein Satz ({ line, alt })`)
          problems.push(...unknownFields(x, ['line', 'alt']).map((u) => `${w}: ${u}`))
          const l = line(x.line, `${w} line`, false)
          typedLine(l, x.alt, w, EXAM_TEXT_SENTENCE_WORDS)
          if (l && typeof l.zh === 'string') han += [...l.zh].filter(isHan).length
        })
        if (han < minHan) problems.push(`${where}: zusammen ${han} Zeichen, mindestens ${minHan} wie der Aufsatz der Prüfung`)
        return undefined
      }
      case 'readFill':
      case 'readOrder':
        return Number.isInteger(it.answer) ? (it.answer as number) : -1
      case 'readCloze':
        ownOptions(it, where, part.choices)
        return Number.isInteger(it.answer) ? (it.answer as number) : -1
      case 'readMatch':
      case 'readReply':
        line(it.line, `${where} line`, false)
        return Number.isInteger(it.answer) ? (it.answer as number) : -1
      case 'readGap': {
        if (level >= 3 && block === 2) {
          if (it.before === undefined) problems.push(`${where}: Im zweiten Block steht vor dem Satz die Zeile, auf die er antwortet (before)`)
          else line(it.before, `${where} before`, false)
        } else if (it.before !== undefined) problems.push(`${where}: before (Zeile davor) nur im zweiten Block von HSK 3 Lesen 2`)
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
        // weitere Frage zum selben Text: nur direkt nach einer Aufgabe mit eigenem Text, und nur ab HSK 3 im zweiten Block
        // oder wo der Teil Gruppen hat (HSK 5)
        if (it.text === undefined) {
          if (!((level >= 3 && block === 2) || groupOf(part, block))) problems.push(`${where}: text fehlt`)
          else if (!groupOf(part, block) && (!isObj(prev) || prev.text === undefined)) problems.push(`${where}: Ohne text gilt der Text der Aufgabe davor; die muss einen haben (zwei Fragen je Text)`)
        } else {
          const text = Array.isArray(it.text) ? it.text : []
          const max = level >= 6 ? EXAM_TEXT_LINES_HSK6 : level >= 5 ? EXAM_TEXT_LINES_HSK5 : level >= 4 ? EXAM_TEXT_LINES_LONG : EXAM_TEXT_LINES
          if (text.length < 1 || text.length > max) problems.push(`${where}: text hat 1 bis ${max} Zeilen, nicht ${text.length}`)
          text.forEach((t, j) => line(t, `${where} text[${j}]`, false))
        }
        line(it.ask, `${where} ask`, false)
        ownOptions(it, where, part.choices)
        return undefined
      }
    }
  }

  /**
   * Lesen 3 in HSK 4: Text in Stücken, Lücken an aufsteigenden Stellen, je Lücke genau einer der Satzteile. HSK 6 Lesen 2
   * (ExamPart.spare): ein Satz mehr, als Lücken da sind, der übrig bleibt
   */
  function checkFill(s: Obj, items: unknown[], picks: (number | undefined)[], size: number, where: string, spare = 0) {
    const text = Array.isArray(s.text) ? s.text : []
    if (!text.length) problems.push(`${where}: text fehlt (die Stücke des Texts ohne die Lücken)`)
    text.forEach((t, j) => line(t, `${where} text[${j}]`, false))
    const opts = Array.isArray(s.options) ? s.options : []
    if (opts.length !== size + spare)
      problems.push(`${where}: genau ${size + spare} Satzteile (options), ${spare ? `${spare} mehr als Lücken` : 'so viele wie Lücken'}, nicht ${opts.length}`)
    const zh = opts.map((o, j) => line(o, `${where} options[${j}]`, false)?.zh)
    if (new Set(zh).size !== zh.length) problems.push(`${where}: zwei Satzteile lauten gleich`)
    gapsInOrder(text, items, where)
    if (spare) atMostOnce(picks, opts.length, where, 'des passenden Satzes in options')
    else eachOnce(picks, opts.length, where, 'des passenden Satzteils in options')
    if (picks.length > 1 && picks.every((a, j) => a === j)) problems.push(`${where}: Die Lösungen stehen der Reihe nach (A, B, C …); die Satzteile mischen`)
  }

  /** Lücken in Reihenfolge, mit Text dazwischen (readFill, readCloze) */
  function gapsInOrder(text: unknown[], items: unknown[], where: string) {
    let last = -1
    items.forEach((it, j) => {
      if (!isObj(it)) return
      const at = it.at
      if (!Number.isInteger(at) || (at as number) < 0 || (at as number) > text.length)
        return void problems.push(`${where} items[${j}]: at muss eine Stelle im Text sein (0 bis ${text.length}: nach so vielen Stücken)`)
      if ((at as number) <= last) problems.push(`${where} items[${j}]: Die Lücken stehen in Reihenfolge, mit Text dazwischen (at steigt)`)
      last = at as number
    })
  }

  /** Lesen 1 in HSK 5: Text in Stücken, Lücken an aufsteigenden Stellen, jede mit eigenen Wahlen */
  function checkCloze(s: Obj, items: unknown[], picks: (number | undefined)[], where: string) {
    const text = Array.isArray(s.text) ? s.text : []
    if (!text.length) problems.push(`${where}: text fehlt (die Stücke des Texts ohne die Lücken)`)
    text.forEach((t, j) => line(t, `${where} text[${j}]`, false))
    gapsInOrder(text, items, where)
    if (picks.length > 1 && new Set(picks).size === 1) problems.push(`${where}: Alle Lücken haben denselben Lösungsbuchstaben; die Wahlen mischen`)
  }

  /** Lesen 2 in HSK 5: fünf Absätze, die Aufgaben nennen sie in der richtigen Reihenfolge, jeden genau einmal */
  function checkOrder(s: Obj, picks: (number | undefined)[], size: number, where: string) {
    const paras = Array.isArray(s.paras) ? s.paras : []
    if (paras.length !== EXAM_ORDER_PARAS) problems.push(`${where}: genau ${EXAM_ORDER_PARAS} Absätze (paras, A–E), nicht ${paras.length}`)
    if (size !== paras.length) problems.push(`${where}: so viele Aufgaben wie Absätze`)
    paras.forEach((p, j) => {
      const lines = Array.isArray(p) ? p : []
      if (lines.length < 1 || lines.length > EXAM_ORDER_PARA_LINES) problems.push(`${where} paras[${j}]: 1 bis ${EXAM_ORDER_PARA_LINES} Zeilen, nicht ${lines.length}`)
      lines.forEach((l, k) => line(l, `${where} paras[${j}][${k}]`, false))
    })
    eachOnce(picks, paras.length, where, 'des Absatzes in paras')
    if (picks.length > 1 && picks.every((a, j) => a === j)) problems.push(`${where}: Die Absätze stehen schon in der richtigen Reihenfolge da; sie mischen`)
  }

  for (const part of layout.parts) {
    const form = part.form
    const list = ofTest(data[form])
    // Teile mit eigenen Sätzen je Block: Die Blöcke prüft die Schleife darunter
    if (!Array.isArray(list) || (!part.byBlock && list.length < part.blocks)) {
      const ex = hasExample(form) ? 'Beispiel und ' : ''
      problems.push(
        part.byBlock
          ? `${form}: je Block ein Satz (der Teil hat ${partSize(part)} Aufgaben)`
          : part.blocks > 1
            ? `${form}: mindestens ${part.blocks} Sätze (der Teil hat ${partSize(part)} Aufgaben, je Block ein Satz mit ${ex}${blockSize(part, 0)} Aufgaben)`
            : `${form}: mindestens ein Satz (${ex}${blockSize(part, 0)} Aufgaben)`,
      )
      if (!Array.isArray(list)) continue
    }
    if (part.byBlock) {
      for (let b = 1; b <= part.blocks; b++)
        if (!list.some((s: unknown) => isObj(s) && (s.block ?? 1) === b)) problems.push(`${form}: Block ${b} hat keinen Satz (Feld block)`)
    } else {
      // Blöcke verschiedener Größe ohne eigene Sätze: je Größe so viele Sätze, wie Blöcke sie haben (examReady)
      const sizes = Array.from({ length: part.blocks }, (_, b) => blockSize(part, b))
      if (new Set(sizes).size > 1)
        for (const n of new Set(sizes)) {
          const need = sizes.filter((x) => x === n).length
          const have = list.filter((s: unknown) => isObj(s) && Array.isArray(s.items) && s.items.length === n).length
          if (have < need) problems.push(`${form}: mindestens ${need} ${need === 1 ? 'Satz' : 'Sätze'} mit ${n} Aufgaben, nicht ${have}`)
        }
    }
    const ids = new Set<string>()
    list.forEach((s: unknown, i: number) => {
      const where = `${form} ${isObj(s) && typeof s.id === 'string' ? s.id : `#${i + 1}`}`
      if (!isObj(s)) return problems.push(`${where}: kein Satz`)
      sets++
      problems.push(...unknownFields(s, [...SET_FIELDS[form], ...(part.byBlock ? ['block'] : []), 'teil']).map((x) => `${where}: ${x}`))
      if (s.teil !== undefined && s.teil !== 1) problems.push(`${where}: teil ist 1 (Satz des Zwischentests nach Teil 1) oder fehlt (Abschlusstest)`)
      const items = Array.isArray(s.items) ? s.items : []
      // ohne eigene Sätze je Block passt ein Satz in jeden Block seiner Größe (HSK 5 Lesen 1: drei, drei und vier Lücken)
      const sizes = Array.from({ length: part.blocks }, (_, b) => blockSize(part, b))
      const block = part.byBlock ? (s.block ?? 1) : 1 + Math.max(0, sizes.indexOf(items.length))
      if (!Number.isInteger(block) || (block as number) < 1 || (block as number) > part.blocks) problems.push(`${where}: block ist 1 bis ${part.blocks}`)
      const size = blockSize(part, (block as number) - 1)
      if (typeof s.id !== 'string' || !s.id.startsWith(prefix)) problems.push(`${where}: id fehlt oder beginnt nicht mit „${prefix}“`)
      else if (ids.has(s.id)) problems.push(`${where}: id doppelt`)
      else ids.add(s.id)
      if (s.reviewed === undefined) notes.push(`${where}: ohne Prüfvermerk, erscheint nicht in der App`)
      else problems.push(...checkReviewed(s.reviewed, ctx.today).map((x) => `${where}: ${x}`))
      if (items.length !== size)
        problems.push(`${where}: genau ${part.byBlock ? size : [...new Set(sizes)].join(' oder ')} Aufgaben (items), nicht ${items.length}`)
      // ohne Beispiel (HSK 4 Lesen 3 und Schreiben 2) nur die Aufgaben
      const ex = hasExample(form) ? 1 : 0
      const all = ex ? [s.example, ...items] : items
      const label = (j: number) => (j < ex ? 'example' : `items[${j - ex}]`)
      // das Beispiel steht für sich: Eine Aufgabe ohne eigenen Text (zweite Frage) folgt nur auf eine Aufgabe
      const picks = all.map((it, j) => item(form, it, `${where} ${label(j)}`, block as number, part, j > ex ? all[j - 1] : undefined))
      const grouped = groupOf(part, block as number)
      if (grouped) groups(items, form === 'hearQuestion' ? 'say' : form === 'hearTalk' ? 'lines' : 'text', grouped, where)
      if (form === 'readFill') checkFill(s, items, picks, size, where, part.spare)
      if (form === 'readCloze') checkCloze(s, items, picks, where)
      if (form === 'readOrder') checkOrder(s, picks, size, where)

      if (form === 'hearMatch' || form === 'readMatch') {
        sixOptions(s, where, 'Wörter')
        eachOnce(picks, EXAM_SET_CHOICES, where, 'des passenden Worts in options')
      }
      // Lesen 1: Wo die Prüfung ein Foto zeigt, steht hier ein Wort. Stünde es wörtlich im Satz, ließe sich die Aufgabe
      // durch bloßes Abgleichen der Zeichen lösen; der Satz beschreibt es also, ohne es zu nennen. (Im Hören 3 darf das
      // Wort fallen: Dort hört man es und muss die Zeichen dazu erkennen.)
      if (form === 'readMatch') {
        const opts = Array.isArray(s.options) ? s.options : []
        all.forEach((it, j) => {
          const pick = picks[j]
          const opt = pick === undefined ? undefined : opts[pick]
          if (!isObj(it) || !isObj(it.line) || typeof it.line.zh !== 'string' || !isObj(opt) || typeof opt.zh !== 'string' || !opt.zh) return
          if (it.line.zh.includes(opt.zh))
            problems.push(`${where} ${j ? `items[${j - 1}]` : 'example'}: Das Lösungswort „${opt.zh}“ steht wörtlich im Satz; der Satz soll es beschreiben, nicht nennen`)
        })
      }
      if (form === 'writePart') {
        const opts = Array.isArray(s.options) ? s.options : []
        if (opts.length !== EXAM_SET_CHOICES || !opts.every(oneChar)) problems.push(`${where}: genau ${EXAM_SET_CHOICES} Bausteine (options, A–F), je ein Zeichen`)
        else if (new Set(opts).size !== opts.length) problems.push(`${where}: zwei Bausteine sind gleich`)
        if (ctx.bausteine)
          for (const o of opts)
            if (typeof o === 'string' && !ctx.bausteine.has(o))
              problems.push(`${where}: Baustein „${o}“ kommt im Kurs bis HSK ${level} nicht vor (content/hskN/bausteine.json, Form wie im Zeichen)`)
        eachOnce(picks, EXAM_SET_CHOICES, where, 'des fehlenden Bausteins in options')
        if (ctx.split)
          all.forEach((it, j) => {
            const missing = opts[picks[j] ?? -1]
            if (!isObj(it) || typeof it.word !== 'string' || typeof it.shown !== 'string' || typeof missing !== 'string') return
            const ch = [...it.word.split('|')[0]][it.char as number]
            if (!ch) return
            const place = (it.place as string | undefined) ?? 'right'
            const p = writePartSplit(ch, it.shown, missing, place, ctx.split!)
            if (p) problems.push(`${where} ${j ? `items[${j - 1}]` : 'example'}: ${p}`)
            for (const [o, c] of writePartAlternatives(ch, it.shown, place, opts.filter((o) => o !== missing), knownChars(), ctx.split!))
              problems.push(`${where} ${j ? `items[${j - 1}]` : 'example'}: Mit „${o}“ ergibt „${it.shown}“ das bekannte Zeichen „${c}“; die Aufgabe hätte zwei Lösungen`)
          })
      }
      if (form === 'readReply') {
        sixOptions(s, where, 'Antworten')
        eachOnce(picks, EXAM_SET_CHOICES, where, 'der passenden Antwort in options')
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
  // Befunde zu den Sätzen des Zwischentests als solche kenntlich (beide Tests stehen in derselben Datei)
  const tag = (x: string) => (mid ? `Zwischentest: ${x}` : x)
  return { problems: problems.map(tag), notes: notes.map(tag), lineIds, words: [...used], sets }
}

/**
 * Schreiben 1: Zeichen aus `chars` außer `ch`, die der gezeigte Baustein mit einem der anderen Bausteine an derselben
 * Stelle ergibt (dann hätte die Aufgabe zwei Lösungen, etwa 夬 mit 忄 oder 土: 快 und 块). Paare [Baustein, Zeichen]
 */
export function writePartAlternatives(
  ch: string,
  shown: string,
  place: string,
  others: readonly unknown[],
  chars: Iterable<string>,
  split: (char: string) => { op: string; parts: string[] } | undefined,
): [string, string][] {
  const out: [string, string][] = []
  for (const c of chars) {
    if (c === ch) continue
    for (const o of others) if (typeof o === 'string' && !writePartSplit(c, shown, o, place, split)) out.push([o, c])
  }
  return out
}

/**
 * Schreiben 1: Teilt sich `ch` laut Zerlegung genau in den gezeigten und den fehlenden Baustein, der fehlende an der Stelle
 * `place`? Gibt sonst die Meldung zurück
 */
export function writePartSplit(
  ch: string,
  shown: string,
  missing: string,
  place: string,
  split: (char: string) => { op: string; parts: string[] } | undefined,
): string | undefined {
  const sp = split(ch)
  const norm = (x: string) => VARIANTS[x] ?? x
  if (!sp) return `zu „${ch}“ gibt es keine Zerlegung`
  const op = place === 'left' || place === 'right' ? '⿰' : '⿱'
  const where = place === 'left' || place === 'top' ? 0 : 1
  const want = where === 0 ? [missing, shown] : [shown, missing]
  if (sp.op !== op || sp.parts.length !== 2 || sp.parts.some((x, i) => norm(x) !== norm(want[i])))
    return `„${ch}“ ist laut Zerlegung ${sp.op}${sp.parts.join('')}, nicht ${op}${want.join('')} (fehlender Baustein ${place === 'left' ? 'links' : place === 'right' ? 'rechts' : place === 'top' ? 'oben' : 'unten'})`
  return undefined
}
