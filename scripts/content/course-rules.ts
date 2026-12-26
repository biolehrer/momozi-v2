// Prüfregeln für die Lerninhalte des Lernpfads (Datenmodell: src/lib/content.ts): Lektionen, Sätze, Grammatik und
// Zusatzwörter. Wie in rules.ts ohne Dateizugriff, damit course-rules.test.ts zeigen kann, dass sie Fehler finden.
//
// Geprüft wird u. a.:
//   - Form aller Dateien (Pflichtfelder, keine unbekannten Felder, deutsche Texte sauber); das Symbol einer Einheit
//     gibt es in src/lib/icons.ts
//   - Sätze: Wortzerlegung ergibt den Satz (Verdopplungen und Stücke getrennter Wörter als Formen ihres Grundworts,
//     src/lib/word-forms.ts), gesprochenes Pinyin passt Silbe für Silbe zur Grundform der Wörter
//     (erlaubt sind nur neutraler Ton, 3.-Ton-Sandhi vor einem 3. Ton und der Tonwechsel von 一/不; Ketten aus 3. Tönen
//     flüssig: jeder außer dem letzten 2. Ton),
//     Satzzeichen stimmen überein, weitere Wortstellungen (alt) bestehen aus denselben Wörtern
//   - Pfad: jeder Satz und jeder Grammatikpunkt wird genau einmal eingeführt, Sätze nutzen nur bis dahin gelernte
//     Wörter, Wiederholungen verweisen nur auf früher Eingeführtes, jedes Wort wird nur einmal neu eingeführt
//   - Teile einer Lektion: zerlegen ihre Listen der Reihe nach; jeder Teil nutzt nur, was bis zu ihm gelernt ist,
//     und kein Satz kommt vor dem Teil, der seine Grammatik erklärt; jeder Teil bringt nur eine Handvoll Neues
//     (Grenzen in part-rules.ts)
//   - Prüfvermerke: Form und Datum; geprüfte Lektionen nutzen nur geprüfte Grammatik und Zusatzwörter
//   - Zusatzwortschatz: jedes Zusatzwort hat eine Art (k); vorgezogene HSK-Wörter und Zusatzwörter der Art „wort“
//     bleiben je Lektion und je Stufe unter einer festen Grenze, Länder, Städte und Sprachen unter einer eigenen
//   - weitere Knoten (Training, Geschichte, Podcast): ohne eigene Listen; Training nur nach neuem Stoff; Geschichten
//     und Podcasts stehen genau einmal im Pfad, ihre Zeilen sind geformt wie Sätze und nutzen nur bis dahin gelernte
//     Wörter, Fragen haben 2 bis 4 Antworten
//   - Abschlusstest im HSK-Format (content/hskN/exam.json): Regeln in exam-rules.ts; nur Wörter, die bis zum Test
//     gelernt sind, dazu Namen, Orte und Sprachen aus dem Zusatzwortschatz; nur mit Abschlusstest (Lektion „test“)
//   - Kultur-Karten zum Lesen (Kultur-Einschub ohne Beispielsätze, isReadingCard in src/lib/content.ts): brauchen keine
//     Lernsätze, zählen nicht als neue Regel eines Teils und bleiben kurz (höchstens READING_EXPLAIN_MAX Absätze)
//   - Gegenüberstellungen (Titel „Gegenüberstellung: …“ mit Feld contrast, isContrastCard): Form der Seiten und
//     Übungen; jeder Satz darin ist ein Lern- oder Übungssatz, eingeführt spätestens im Teil der Karte; bei „Welcher
//     Satz passt?“ verschiedene Sätze, beim Umformen ein Zielsatz zum Bauen; brauchen keine eigenen Lernsätze und
//     zählen nicht als neue Regel eines Teils
//   - Pinyin über den chinesischen Stellen der Grammatiktexte (src/lib/zh-text.ts): Pinyin in Klammern passt zu den
//     Zeichen; jede Stelle hat eindeutiges Pinyin, außer 儿 allein (gemeint ist das Zeichen als Endung)
//   - Verweise auf Lektionen in Grammatiktexten nur als {lektion:<Grammatik-ID>}, keine festen Nummern
import {
  BUILD_WORDS_MIN,
  EXTRA_KINDS,
  GRAMMAR_OWN_SENTENCES_MIN,
  insertKind,
  introducedSentencesOf,
  isContrastCard,
  isReadingCard,
  LESSON_REF,
  newWordsOf,
  NODE_KINDS,
  PART_LISTS,
  partsOf,
  sentencesByGrammar,
  type Drill,
  type ExtraKind,
  type GrammarPoint,
  type Lesson,
  type NodeKind,
  type PathNode,
  type ReadingText,
  type Sentence,
  TEXT_FORMS,
  TEXT_LOOKS,
} from '../../src/lib/content.ts'
import { isIconName } from '../../src/lib/icons.ts'
import { INTERCHANGEABLE, sameMeaning, shortMeaning } from '../../src/lib/lesson/distractors.ts'
import { buildImeIndex, typeableWith, type ImeIndex } from '../../src/lib/lesson/ime.ts'
import { splitNumeric } from '../../src/lib/pinyin/pinyin.ts'
import { parseSpoken, plainHanzi, zhPunctuation } from '../../src/lib/sentence.ts'
import { wordKey, type Word } from '../../src/lib/types.ts'
import { zhReader, zhTextParts, type ZhReader } from '../../src/lib/zh-text.ts'
import { checkBreakdown, checkGermanText, checkOnlyKnownWords, checkPinyin, checkReviewed, checkWord, isHan, type Problems, type Readings } from './rules.ts'
import { checkLessonSize, checkParts } from './part-rules.ts'
import { checkFresh, checkVariantKeepsWord } from './fresh-rules.ts'
import { checkExamFile, EXAM_SET_CHOICES } from './exam-rules.ts'
import { checkTextSize, checkZhQuestions } from './text-shape-rules.ts'
import type { TextKind } from '../../src/lib/text-shape.ts'
import { checkBausteine } from './baustein-rules.ts'
import type { Zerlegung } from './zerlegung.ts'
import { SYLLABLES } from '../../src/lib/pinyin/syllables.ts'
import { WordsWithForms } from '../../src/lib/word-forms.ts'

export interface ContentFile {
  file: string
  data: unknown
}

export interface LevelFiles {
  /** Stufe laut Ordnername (content/hsk1 → 1) */
  level: number
  lessons?: ContentFile
  sentences?: ContentFile
  grammar?: ContentFile
  /** Geschichten (optional) */
  stories?: ContentFile
  /** Gespräche (optional) */
  conversations?: ContentFile
  /** Podcasts (optional) */
  podcasts?: ContentFile
  /** Aufgabensätze für den Abschlusstest der Stufe im HSK-Format (optional, exam-rules.ts) */
  exam?: ContentFile
  /** Bausteine der Zeichen, die die Stufe schreiben lässt (optional, baustein-rules.ts) */
  bausteine?: ContentFile
}

export interface CourseInput {
  levels: LevelFiles[]
  extra?: ContentFile
  /** Ausnahmen von der Grenze je Lektion (scripts/content/extra-exceptions.json) */
  extraExceptions?: ContentFile
  /** HSK-Wörter: Schlüssel → Wort und Stufe */
  hsk: ReadonlyMap<string, { word: Word; level: number }>
  readings: Readings
  exceptions?: ReadonlySet<string>
  /** heutiges Datum JJJJ-MM-TT (für Prüfvermerke) */
  today: string
  /** Zerlegungsdaten der Zeichen (scripts/content/data/zerlegung.json): für Bausteine und Schreiben im Abschlusstest */
  zerlegung?: Zerlegung
  /**
   * Grenzen der Übungsteile (part-rules.ts) nicht prüfen. Nur für die Mini-Kurse in course-rules.test.ts, die für diese
   * Grenzen zu klein sind; die Grenzen selbst testet part-rules.test.ts. Die Inhaltsprüfung prüft sie immer.
   */
  skipPartRules?: boolean
  /**
   * Umfang der Texte je Stufe (text-shape-rules.ts) nicht prüfen. Wie skipPartRules nur für die Mini-Kurse in
   * course-rules.test.ts; die Grenzen testet text-shape-rules.test.ts.
   */
  skipTextShapes?: boolean
}

export interface CourseReport {
  problems: Problems
  /** Hinweise, die die Prüfung nicht scheitern lassen (z. B. Lektionen ohne Prüfvermerk, Abdeckung) */
  notes: string[]
  summary: string
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
/** Kultur-Karte zum Lesen (isReadingCard), auch bei unvollständigen Daten */
const readingCard = (g: GrammarPoint): boolean => typeof g.title === 'string' && Array.isArray(g.examples) && isReadingCard(g)
/** Gegenüberstellung mit Feld contrast in der richtigen Form (checkContrastForm) */
const contrastCard = (g: GrammarPoint): boolean => isObj(g.contrast) && isContrastCard(g)

/** Satzzeichen, die in Sätzen vorkommen dürfen (gelesen werden nur die in PUNCT_SPOKEN, sentence.ts) */
const ZH_PUNCT = new Set([...'，、。？！：；“”‘’…'])
/** Satzzeichen im gesprochenen Pinyin */
const SPOKEN_PUNCT = new Set([',', '.', '?', '!', ':', ';'])
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Zusatzwortschatz (docs/lerninhalte.md, „Zusatzwortschatz“). Die Grenzen anzuheben lockert die Prüfung und braucht
// die Freigabe des Nutzers (CLAUDE.md).
/** vorgezogene HSK-Wörter und Zusatzwörter der Art „wort“: höchstens dieser Anteil der Wortliste je Stufe */
export const EXTRA_SHARE = 0.1
/** Länder, Städte und Sprachen (Art „ort“ und „sprache“): höchstens so viele je Stufe */
export const PLACES_PER_LEVEL = 20
/** vorgezogene HSK-Wörter und Zusatzwörter der Art „wort“: höchstens so viele je Lektion … */
export const EXTRA_PER_LESSON = 3
/** … und mit Eintrag in extra-exceptions.json höchstens so viele */
export const EXTRA_PER_LESSON_MAX = 5

class Collector {
  problems: Problems = []
  add(where: string, list: Problems) {
    for (const p of list) this.problems.push(`${where}: ${p}`)
  }
  one(where: string, p: string) {
    this.problems.push(`${where}: ${p}`)
  }
}

function unknownFields(o: Obj, allowed: readonly string[]): Problems {
  return Object.keys(o)
    .filter((k) => !allowed.includes(k))
    .map((k) => `unbekanntes Feld „${k}“`)
}

function stringList(o: Obj, key: string, required: boolean): { list: string[]; problems: Problems } {
  const v = o[key]
  if (v === undefined) return { list: [], problems: required ? [`${key} fehlt`] : [] }
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || !x.trim())) return { list: [], problems: [`${key} ist keine Liste von Texten`] }
  const dup = v.filter((x, i) => v.indexOf(x) !== i)
  return { list: v as string[], problems: dup.length ? [`${key}: doppelt: ${[...new Set(dup)].join(', ')}`] : [] }
}

/**
 * Feste Zeichen-Knoten einer Einheit (Unit.zeichen): je { id, after }, after ist ein Eintrag der Einheit vor ihrem Test,
 * ids eindeutig im ganzen Kurs (wie Lektionen und Knoten), höchstens einer hinter jedem Eintrag
 */
export function zeichenSpotProblems(spots: unknown, entries: readonly unknown[], ids: Set<string>): Problems {
  if (spots === undefined) return []
  if (!Array.isArray(spots) || !spots.length) return ['zeichen: erwartet eine Liste [{ id, after }]']
  const p: Problems = []
  const order = entries.map((e) => (isObj(e) && typeof e.id === 'string' ? e.id : ''))
  const end = entries.findIndex((e) => isObj(e) && (e.kind === 'wiederholung' || e.kind === 'test'))
  let last = -1
  const afters = new Set<string>()
  spots.forEach((z: unknown, i) => {
    const w = `zeichen[${i}]`
    if (!isObj(z)) return p.push(`${w}: erwartet { id, after }`)
    p.push(...unknownFields(z, ['id', 'after']).map((x) => `${w}: ${x}`), ...idProblems(z.id).map((x) => `${w}: ${x}`))
    if (typeof z.id === 'string') {
      if (ids.has(z.id)) p.push(`${w}: id „${z.id}“ doppelt`)
      ids.add(z.id)
    }
    const at = typeof z.after === 'string' ? order.indexOf(z.after) : -1
    if (at < 0) return p.push(`${w}: after „${String(z.after)}“ ist kein Eintrag dieser Einheit`)
    if (end >= 0 && at >= end) p.push(`${w}: steht hinter dem Test der Einheit`)
    if (afters.has(String(z.after))) p.push(`${w}: hinter „${String(z.after)}“ steht schon ein Zeichen-Knoten`)
    afters.add(String(z.after))
    if (at < last) p.push(`${w}: nicht in Pfad-Reihenfolge`)
    last = at
  })
  return p
}

function idProblems(id: unknown): Problems {
  if (typeof id !== 'string' || !id) return ['id fehlt']
  return ID.test(id) ? [] : [`id „${id}“: nur Kleinbuchstaben, Ziffern und Bindestriche`]
}

/** Symbol einer Einheit (darf fehlen, dann zeigt der Pfad Lektionsnummern) */
function unitIconProblems(icon: unknown): Problems {
  if (icon === undefined || isIconName(icon)) return []
  return [`icon: Symbol „${String(icon)}“ gibt es nicht (Namen in src/lib/icons.ts)`]
}

/** Übersetzung zum Vergleichen: Groß-/Kleinschreibung, Satzzeichen und Leerraum zählen nicht */
const germanKey = (de: string) =>
  de
    .toLowerCase()
    .replace(/[\p{P}\p{S}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()

const toneOf = (syl: string) => {
  const m = syl.match(/([1-5])$/)
  return m ? Number(m[1]) : 0
}
const baseOf = (syl: string) =>
  syl
    .toLowerCase()
    .replace(/u:/g, 'v')
    .replace(/ü/g, 'v')
    .replace(/[0-5]$/, '')

/**
 * Gesprochenes Pinyin eines Satzes gegen die Grundform seiner Wörter: gleiche Wörter, gleiche Silben, nur erlaubte
 * Tonänderungen, gleiche Satzzeichen wie in den Zeichen.
 */
export function checkSpoken(s: Pick<Sentence, 'zh' | 'words' | 'spoken'>, words: ReadonlyMap<string, Word>): Problems {
  const problems: Problems = []
  const tokens = parseSpoken(s.spoken)
  const punct = tokens.flatMap((t) => (t.kind === 'punct' ? [t.text] : []))
  for (const p of punct) if (!SPOKEN_PUNCT.has(p)) problems.push(`Satzzeichen „${p}“ im gesprochenen Pinyin ist nicht erlaubt (nur , . ? ! : ;)`)
  const zhP = zhPunctuation(s.zh)
  if (punct.join(' ') !== zhP.join(' ')) {
    problems.push(`Satzzeichen im gesprochenen Pinyin (${punct.join(' ') || '–'}) passen nicht zu den Zeichen (${zhP.join(' ') || '–'})`)
  }
  const spokenWords = tokens.flatMap((t) => (t.kind === 'word' ? [t.syllables] : []))
  if (spokenWords.some((w) => !w.length)) problems.push('gesprochenes Pinyin enthält ein leeres Wort (doppeltes „/“?)')
  if (spokenWords.length !== s.words.length) {
    problems.push(`gesprochenes Pinyin hat ${spokenWords.length} Wörter, der Satz ${s.words.length}`)
    return problems
  }

  // Silben des ganzen Satzes mit Abschnitt (Satzzeichen trennen: kein Sandhi über eine Pause hinweg)
  interface Syl {
    ch: string
    /** Ton der Grundform (oder der weiteren Lesung aus `a`, deren Laute gesprochen wurden) */
    cit: number
    said: number
    /** Töne weiterer Lesungen mit denselben Lauten */
    alt: Set<number>
    seg: number
    erhua: boolean
  }
  const syls: Syl[] = []
  let seg = 0
  let w = 0
  for (const t of tokens) {
    if (t.kind === 'punct') {
      seg++
      continue
    }
    const key = s.words[w++]
    const word = words.get(key)
    if (!word) continue // meldet checkBreakdown
    const cit = splitNumeric(word.n)
    const said = t.syllables
    if (said.length !== cit.length) {
      problems.push(`„${word.s}“: ${said.length} Silben gesprochen, Grundform hat ${cit.length} (${word.n})`)
      continue
    }
    const readings = [cit, ...(word.a ?? []).map(splitNumeric).filter((a) => a.length === cit.length)]
    const chars = [...word.s]
    said.forEach((x, i) => {
      const lower = x.toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v')
      const m = lower.match(/^([a-z]+)([1-5])$/)
      if (!m) {
        problems.push(`„${word.s}“: Silbe „${x}“ ohne Ton (1–5) oder mit unerlaubten Zeichen`)
        return
      }
      if (m[1] !== 'r' && !SYLLABLES.has(m[1])) problems.push(`„${word.s}“: Silbe „${x}“ gibt es im Pinyin nicht`)
      const same = readings.filter((r) => baseOf(r[i]) === m[1])
      if (!same.length) {
        problems.push(`„${chars[i]}“ in „${word.s}“: gesprochen „${x}“, Grundform „${cit[i]}“`)
        return
      }
      syls.push({
        ch: chars[i],
        cit: toneOf(same[0][i]),
        said: Number(m[2]),
        alt: new Set(same.slice(1).map((r) => toneOf(r[i]))),
        seg,
        erhua: m[1] === 'r',
      })
    })
  }

  // nächste Silbe derselben Atemgruppe; Erhua-r zählt nicht als eigene Silbe
  const nextOf = (i: number): Syl | undefined => {
    for (let j = i + 1; j < syls.length && syls[j].seg === syls[i].seg; j++) if (!syls[j].erhua) return syls[j]
    return undefined
  }
  syls.forEach((x, i) => {
    const next = nextOf(i)
    const t = x.said
    // Ordnungszahl und Bruch: 第一, 三分之一, 之一 – das 一 ist Zahlwort und bleibt yī, auch vor einem 4. Ton
    const prev = i > 0 && syls[i - 1].seg === x.seg ? syls[i - 1].ch : undefined
    if (x.ch === '一' && (prev === '第' || prev === '之') && t !== 1) {
      problems.push(`„一“ nach „${prev}“ ist Zahlwort (Ordnungszahl, Bruch) und bleibt im 1. Ton, gesprochen ist Ton ${t}`)
      return
    }
    if (t === x.cit || t === 5 || x.alt.has(t)) return
    if (x.ch === '一' && (t === 1 || (t === 2 && next?.cit === 4) || (t === 4 && !!next && [1, 2, 3].includes(next.cit)))) return
    if (x.ch === '不' && (t === 4 || (t === 2 && next?.cit === 4))) return
    if (x.cit === 3 && t === 2 && !!next && (next.cit === 3 || next.ch === x.ch)) return
    problems.push(
      `„${x.ch}“ gesprochen mit Ton ${t}, Grundform Ton ${x.cit}: erlaubt sind nur neutraler Ton, 3.-Ton-Sandhi vor einem 3. Ton und der Tonwechsel von 一/不`,
    )
  })
  problems.push(...chainProblems(syls))
  return problems
}

/**
 * Ketten aus 3. Tönen flüssig, wie die App sie ohne Satz anzeigt (thirdToneSandhi): jeder außer dem letzten wird zum
 * 2. Ton (我也想买 wó yé xiáng mǎi, nicht wó yě xiáng mǎi nach Sinngruppen). Ganz in der Grundform bleibt erlaubt.
 * Eine Kette sind aufeinanderfolgende 3. Töne derselben Atemgruppe, gesprochen als 2. oder 3.; ein leichter Ton beendet
 * sie, und ein 2. Ton am Ende steigt vor diesem leichten Ton (想想 xiángxiang) und gehört nicht mehr dazu.
 */
function chainProblems(syls: readonly { ch: string; cit: number; said: number; seg: number; erhua: boolean }[]): Problems {
  const problems: Problems = []
  const runs: (typeof syls)[number][][] = []
  let run: (typeof syls)[number][] = []
  for (const x of syls) {
    if (x.erhua) continue
    const inChain = x.cit === 3 && (x.said === 2 || x.said === 3)
    if (inChain && run.length && run[run.length - 1].seg === x.seg) run.push(x)
    else {
      runs.push(run)
      run = inChain ? [x] : []
    }
  }
  runs.push(run)
  for (const r0 of runs) {
    const r = r0.length && r0[r0.length - 1].said === 2 ? r0.slice(0, -1) : r0
    const head = r.slice(0, -1)
    if (r.length < 2 || r.every((x) => x.said === 3) || head.every((x) => x.said === 2)) continue
    const bad = head.find((x) => x.said !== 2) ?? r[r.length - 1]
    problems.push(`„${r.map((x) => x.ch).join('')}“: In einer Kette aus 3. Tönen wird jeder außer dem letzten zum 2. Ton („${bad.ch}“)`)
  }
  return problems
}

/** Lässt sich `plain` genau aus den Teilen zusammensetzen (jeder Teil einmal, Reihenfolge beliebig)? */
export function isPermutationOf(plain: string, pieces: readonly string[]): boolean {
  const left = new Map<string, number>()
  for (const p of pieces) left.set(p, (left.get(p) ?? 0) + 1)
  const total = pieces.reduce((n, p) => n + p.length, 0)
  if (total !== plain.length) return false
  const go = (pos: number): boolean => {
    if (pos === plain.length) return true
    for (const [p, n] of left) {
      if (!n || !plain.startsWith(p, pos)) continue
      left.set(p, n - 1)
      if (go(pos + p.length)) return true
      left.set(p, n)
    }
    return false
  }
  return go(0)
}

/** `of` nur bei Abwandlungen (variants einer Lektion): der Lern- oder Übungssatz, zu dem sie gehört */
const SENTENCE_FIELDS = ['id', 'zh', 'words', 'spoken', 'de', 'lit', 'note', 'alt', 'of']
/**
 * Höchstzahl der Absätze einer Kultur-Karte zum Lesen: Sie ist ein kurzer Einschub zwischen den Übungen, kein Text zum
 * Durcharbeiten (Kultur kurz und knapp)
 */
export const READING_EXPLAIN_MAX = 3
const GRAMMAR_FIELDS = ['id', 'level', 'ref', 'title', 'summary', 'explain', 'patterns', 'examples', 'pitfalls', 'contrast', 'reviewed']
/** Gegenüberstellung: so viele Seiten nebeneinander (Karte), Absätze Erklärung, Sätze bei „Welcher Satz passt?“ */
export const CONTRAST_SIDES = { min: 2, max: 4 } as const
export const CONTRAST_EXPLAIN_MAX = 2
export const CONTRAST_WRONG = { min: 1, max: 2 } as const

/** Alle Satz-IDs einer Gegenüberstellung (Seiten, Übungen), mit ihrer Stelle für Fehlermeldungen */
export function contrastSentences(c: unknown): [string, string][] {
  if (!isObj(c)) return []
  const list = (v: unknown) => (Array.isArray(v) ? v.filter(isObj) : [])
  const out: [string, string][] = []
  list(c.sides).forEach((s, i) => typeof s.sentence === 'string' && out.push([`contrast.sides[${i}]`, s.sentence]))
  list(c.choose).forEach((q, i) => {
    if (typeof q.answer === 'string') out.push([`contrast.choose[${i}].answer`, q.answer])
    if (Array.isArray(q.wrong)) q.wrong.forEach((w, j) => typeof w === 'string' && out.push([`contrast.choose[${i}].wrong[${j}]`, w]))
  })
  list(c.reshape).forEach((r, i) => {
    if (typeof r.from === 'string') out.push([`contrast.reshape[${i}].from`, r.from])
    if (typeof r.to === 'string') out.push([`contrast.reshape[${i}].to`, r.to])
  })
  return out
}

/**
 * Form einer Gegenüberstellung (content.ts, Contrast): zwei bis vier Seiten mit Schild, Text und Satz; mindestens eine
 * Aufgabe „Welcher Satz passt?“ mit Lage (auf Deutsch, ohne Chinesisch, sonst stünde die Antwort halb da), passendem
 * Satz, ein oder zwei anderen und Begründung; Umformen optional, mit Ausgangs- und Zielsatz und Auftrag. Ob die Sätze
 * passen und eingeführt sind, prüft checkCourse.
 */
export function checkContrastForm(c: unknown): Problems {
  if (!isObj(c)) return ['contrast ist kein Objekt']
  const p: Problems = [...unknownFields(c, ['sides', 'choose', 'reshape']).map((x) => `contrast: ${x}`)]
  const ids = (label: string, v: unknown) => (typeof v === 'string' && v.trim() ? [] : [`${label}: Satz-ID fehlt`])
  if (!Array.isArray(c.sides) || c.sides.length < CONTRAST_SIDES.min || c.sides.length > CONTRAST_SIDES.max)
    p.push(`contrast.sides: ${CONTRAST_SIDES.min} bis ${CONTRAST_SIDES.max} Seiten`)
  else
    c.sides.forEach((s, i) => {
      const at = `contrast.sides[${i}]`
      if (!isObj(s)) return p.push(`${at} ist kein Objekt`)
      p.push(...unknownFields(s, ['label', 'text', 'sentence']).map((x) => `${at}: ${x}`))
      p.push(...checkGermanText(`${at}.label`, s.label), ...checkGermanText(`${at}.text`, s.text), ...ids(at, s.sentence))
    })
  if (!Array.isArray(c.choose) || !c.choose.length) p.push('contrast.choose: mindestens eine Aufgabe „Welcher Satz passt?“')
  else
    c.choose.forEach((q, i) => {
      const at = `contrast.choose[${i}]`
      if (!isObj(q)) return p.push(`${at} ist kein Objekt`)
      p.push(...unknownFields(q, ['situation', 'answer', 'wrong', 'why']).map((x) => `${at}: ${x}`))
      p.push(...checkGermanText(`${at}.situation`, q.situation), ...checkGermanText(`${at}.why`, q.why), ...ids(`${at}.answer`, q.answer))
      if (typeof q.situation === 'string' && [...q.situation].some(isHan)) p.push(`${at}.situation: nur Deutsch, ohne chinesische Zeichen`)
      const wrong = stringList(q, 'wrong', true)
      p.push(...wrong.problems.map((x) => `${at}: ${x}`))
      if (!wrong.problems.length && (wrong.list.length < CONTRAST_WRONG.min || wrong.list.length > CONTRAST_WRONG.max))
        p.push(`${at}.wrong: ${CONTRAST_WRONG.min} oder ${CONTRAST_WRONG.max} Sätze zur Wahl neben dem passenden`)
      if (wrong.list.includes(q.answer as string) || new Set(wrong.list).size < wrong.list.length) p.push(`${at}: ein Satz steht doppelt zur Wahl`)
    })
  if (c.reshape !== undefined) {
    if (!Array.isArray(c.reshape)) p.push('contrast.reshape ist keine Liste')
    else
      c.reshape.forEach((r, i) => {
        const at = `contrast.reshape[${i}]`
        if (!isObj(r)) return p.push(`${at} ist kein Objekt`)
        p.push(...unknownFields(r, ['from', 'to', 'task']).map((x) => `${at}: ${x}`))
        p.push(...checkGermanText(`${at}.task`, r.task), ...ids(`${at}.from`, r.from), ...ids(`${at}.to`, r.to))
        if (r.from === r.to) p.push(`${at}: Ausgangs- und Zielsatz sind derselbe`)
      })
  }
  return p
}
/**
 * Höchstlänge der Szene einer Lektion: ein kurzer Satz, damit die Anzeige dezent bleibt. Ausführliche Beschreibungen
 * stehen in docs/figuren-und-szenen.md
 */
const SCENE_MAX = 100
/**
 * Höchstlänge des Lernziels einer Lektion („Du kannst …“): Es steht im kleinen Lektionsfenster des Pfads unter dem
 * Titel und soll dort in wenige Zeilen passen
 */
const GOAL_MAX = 130
/** Lernziel einer Einheit (Unit.goal): ein, zwei Sätze */
const UNIT_GOAL_MAX = 160
const LESSON_FIELDS = ['id', 'title', 'goal', 'scene', 'kind', 'words', 'extra', 'grammar', 'sentences', 'practice', 'review', 'variants', 'fresh', 'write', 'drills', 'parts', 'reviewed']
const KINDS = ['neu', 'wiederholung', 'test']
/** Training, Geschichte und Podcast haben keine eigenen Listen */
const NODE_FIELDS = ['id', 'title', 'goal', 'kind', 'reviewed']
const TEXT_FIELDS = ['id', 'title', 'scene', 'speakers', 'role', 'form', 'sender', 'lines', 'questions', 'reviewed']
const LINE_FIELDS = ['id', 'who', 'zh', 'words', 'spoken', 'de', 'lit', 'note', 'para', 'look', 'choice']
/** Rollenspiel im Gespräch (TextChoice in src/lib/content.ts): Antworten, die auch passen, und solche, die nicht passen */
const CHOICE_FIELDS = ['also', 'wrong']
const ALT_FIELDS = ['id', 'zh', 'words', 'spoken', 'de', 'lit', 'note']
const MISS_FIELDS = ['zh', 'words', 'spoken', 'de', 'why']
/** Antworten zur Wahl an einer Zeile mit `choice`: die Zeile selbst, `also` und `wrong` zusammen */
export const CHOICE_OPTIONS = 3
/** so viele Antworten neben der Zeile selbst dürfen auch passen; mindestens eine passt nicht */
export const CHOICE_ALSO_MAX = 1
const SPEAKER_FIELDS = ['name', 'de', 'voice']
const QUESTION_FIELDS = ['at', 'from', 'q', 'options', 'answer']
/** Zusatzwörter, die im Abschlusstest auch ungelernt vorkommen dürfen (wie in der Prüfung: Namen, Orte, Sprachen) */
const EXAM_EXTRA_KINDS: readonly ExtraKind[] = ['name', 'ort', 'sprache']
/** Antworten je Verständnisfrage einer Geschichte oder eines Podcasts */
export const OPTIONS_MIN = 2
export const OPTIONS_MAX = 4
/** Aufgabenformen neben der Verständnisfrage (TextTask in src/lib/content.ts) und ihre Felder */
const TASK_FIELDS = {
  gap: ['type', 'line', 'gap', 'wrong'],
  order: ['type', 'lines'],
  pairs: ['type', 'words'],
  hear: ['type', 'lines'],
  who: ['type', 'line'],
  zh: ['type', 'at', 'from', 'q', 'options', 'answer'],
} as const
/** Felder eines Satzes in der Frage auf Chinesisch (Frage und Antworten) */
const ZH_SENTENCE_FIELDS = ['id', 'zh', 'words', 'spoken', 'de']
type TaskType = keyof typeof TASK_FIELDS
const isTaskType = (t: unknown): t is TaskType => typeof t === 'string' && Object.hasOwn(TASK_FIELDS, t)
/** Ablenker je Lücke */
export const GAP_WRONG = 2
/** Zeilen je Reihenfolge-Aufgabe */
export const ORDER_MIN = 3
export const ORDER_MAX = 4
/** Zeilen je „Was hörst du?“: eine wird gespielt, drei Übersetzungen daraus stehen zur Wahl */
export const HEAR_MIN = 3
export const HEAR_MAX = 6
/** Wörter je Paare-Aufgabe */
export const PAIRS_MIN = 3
export const PAIRS_MAX = 5

function checkSentenceForm(o: Obj, words: ReadonlyMap<string, Word>, fields: readonly string[] = SENTENCE_FIELDS): Problems {
  const p: Problems = [...unknownFields(o, fields), ...idProblems(o.id)]
  const zh = o.zh
  if (typeof zh !== 'string' || !zh.trim()) return [...p, 'zh fehlt']
  if (zh !== zh.trim() || /\s/.test(zh)) p.push('zh: enthält Leerraum')
  for (const ch of new Set(zh)) if (!isHan(ch) && !ZH_PUNCT.has(ch)) p.push(`zh: „${ch}“ ist weder Schriftzeichen noch erlaubtes Satzzeichen (，、。？！：；“”‘’…)`)
  const wl = stringList(o, 'words', true)
  p.push(...wl.problems.filter((x) => !x.includes('doppelt')))
  if (typeof o.spoken !== 'string' || !o.spoken.trim()) p.push('spoken (gesprochenes Pinyin) fehlt')
  p.push(...checkGermanText('de', o.de))
  p.push(...checkGermanText('lit', o.lit, false))
  p.push(...checkGermanText('note', o.note, false))
  const alt = stringList(o, 'alt', false)
  p.push(...alt.problems)
  if (o.of !== undefined && (typeof o.of !== 'string' || !o.of.trim())) p.push('of ist keine Satz-ID')
  else if (o.of === o.id) p.push('of nennt den Satz selbst')
  if (!wl.list.length || p.some((x) => x.startsWith('zh') || x.startsWith('spoken'))) return p
  p.push(...checkBreakdown(zh, wl.list, words))
  if (typeof o.spoken === 'string') p.push(...checkSpoken({ zh, words: wl.list, spoken: o.spoken }, words))
  const pieces = wl.list.map((k) => words.get(k)?.s ?? k.split('|')[0])
  for (const a of alt.list) {
    for (const ch of new Set(a)) if (!isHan(ch) && !ZH_PUNCT.has(ch)) p.push(`alt „${a}“: unerlaubtes Zeichen „${ch}“`)
    if (plainHanzi(a) === plainHanzi(zh)) p.push(`alt „${a}“ ist derselbe Satz wie zh`)
    else if (!isPermutationOf(plainHanzi(a), pieces)) p.push(`alt „${a}“ besteht nicht aus denselben Wörtern wie der Satz`)
  }
  return p
}

function checkGrammarForm(o: Obj, level: number, today: string): Problems {
  const p: Problems = [...unknownFields(o, GRAMMAR_FIELDS), ...idProblems(o.id)]
  if (o.level !== level) p.push(`level ${String(o.level)} passt nicht zur Datei (HSK ${level})`)
  if (o.ref !== undefined && (typeof o.ref !== 'string' || !o.ref.trim())) p.push('ref ist kein Text')
  p.push(...checkGermanText('title', o.title))
  p.push(...checkGermanText('summary', o.summary))
  const explain = stringList(o, 'explain', true)
  p.push(...explain.problems)
  explain.list.forEach((t, i) => p.push(...checkGermanText(`explain[${i}]`, t)))
  // Gegenüberstellung: Titel „Gegenüberstellung: …“ und Feld contrast gehören zusammen; statt Mustern und Beispielen
  // zeigt sie ihre Seiten
  const contrast = typeof o.title === 'string' && insertKind(o.title).label === 'Gegenüberstellung'
  if (contrast !== (o.contrast !== undefined))
    p.push(contrast ? 'Gegenüberstellung ohne contrast' : 'contrast nur bei einer Gegenüberstellung (Titel „Gegenüberstellung: …“)')
  if (o.contrast !== undefined) p.push(...checkContrastForm(o.contrast))
  if (contrast && explain.list.length > CONTRAST_EXPLAIN_MAX)
    p.push(`explain: ${explain.list.length} Absätze, eine Gegenüberstellung hat höchstens ${CONTRAST_EXPLAIN_MAX} (das Wichtige steht auf den Seiten)`)
  if (contrast && Array.isArray(o.examples) && o.examples.length) p.push('examples: eine Gegenüberstellung hat keine eigenen Lernsätze, ihre Sätze stehen unter contrast')
  if (!Array.isArray(o.patterns) || (!o.patterns.length && !contrast)) p.push('patterns fehlt (mindestens ein Satzmuster)')
  else
    o.patterns.forEach((pt, i) => {
      if (!isObj(pt)) return p.push(`patterns[${i}] ist kein Objekt`)
      p.push(...unknownFields(pt, ['form', 'de']).map((x) => `patterns[${i}]: ${x}`))
      p.push(...checkGermanText(`patterns[${i}].form`, pt.form))
      p.push(...checkGermanText(`patterns[${i}].de`, pt.de))
    })
  const ex = stringList(o, 'examples', true)
  p.push(...ex.problems)
  // Ein Kultur-Einschub ohne Beispielsätze ist eine Karte zum Lesen (isReadingCard): kurz, danach wird nichts gebaut
  const culture = typeof o.title === 'string' && insertKind(o.title).label === 'Kultur'
  if (!ex.list.length && !ex.problems.length && !culture && !contrast) p.push('examples: mindestens ein Beispielsatz')
  if (culture && !ex.list.length && explain.list.length > READING_EXPLAIN_MAX)
    p.push(`explain: ${explain.list.length} Absätze, eine Kultur-Karte zum Lesen hat höchstens ${READING_EXPLAIN_MAX}`)
  const pit = stringList(o, 'pitfalls', false)
  p.push(...pit.problems)
  pit.list.forEach((t, i) => p.push(...checkGermanText(`pitfalls[${i}]`, t)))
  if (o.reviewed !== undefined) p.push(...checkReviewed(o.reviewed, today))
  return p
}

function checkLessonForm(o: Obj, today: string): Problems {
  const p: Problems = [...unknownFields(o, LESSON_FIELDS), ...idProblems(o.id)]
  p.push(...checkGermanText('title', o.title))
  p.push(...checkGermanText('goal', o.goal))
  if (typeof o.goal === 'string' && [...o.goal].length > GOAL_MAX) p.push(`goal ist länger als ${GOAL_MAX} Zeichen`)
  p.push(...checkGermanText('scene', o.scene, false))
  if (typeof o.scene === 'string' && [...o.scene].length > SCENE_MAX) p.push(`scene ist länger als ${SCENE_MAX} Zeichen`)
  if (!KINDS.includes(o.kind as string)) p.push(`kind muss neu, wiederholung, test, ${NODE_KINDS.join(', ')} sein`)
  for (const key of ['words', 'grammar', 'sentences', 'practice', 'review']) p.push(...stringList(o, key, true).problems)
  for (const key of ['extra', 'variants', 'fresh', 'write']) p.push(...stringList(o, key, false).problems)
  if (o.drills !== undefined) {
    if (!Array.isArray(o.drills)) p.push('drills ist keine Liste')
    else
      o.drills.forEach((d, i) => {
        if (!isObj(d)) return p.push(`drills[${i}] ist kein Objekt`)
        p.push(...unknownFields(d, ['s', 'gap', 'wrong']).map((x) => `drills[${i}]: ${x}`))
        if (typeof d.s !== 'string') p.push(`drills[${i}]: s (Satz-ID) fehlt`)
        if (!Number.isInteger(d.gap) || (d.gap as number) < 0) p.push(`drills[${i}]: gap muss eine Zahl ab 0 sein`)
        const wrong = stringList(d, 'wrong', true)
        p.push(...wrong.problems.map((x) => `drills[${i}]: ${x}`))
        if (!wrong.problems.length && !wrong.list.length) p.push(`drills[${i}]: wrong braucht mindestens einen Ablenker`)
      })
  }
  p.push(...checkPartsForm(o.parts))
  if (o.reviewed !== undefined) p.push(...checkReviewed(o.reviewed, today))
  return p
}

/** Form eines weiteren Knotens (Training, Geschichte, Podcast) in lessons.json: wie eine Lektion, aber ohne Listen */
function checkNodeForm(o: Obj, today: string): Problems {
  const p: Problems = [...unknownFields(o, NODE_FIELDS).map((x) => `${x} (${String(o.kind)} hat keine eigenen Listen)`), ...idProblems(o.id)]
  p.push(...checkGermanText('title', o.title))
  p.push(...checkGermanText('goal', o.goal))
  if (typeof o.goal === 'string' && [...o.goal].length > GOAL_MAX) p.push(`goal ist länger als ${GOAL_MAX} Zeichen`)
  if (o.reviewed !== undefined) p.push(...checkReviewed(o.reviewed, today))
  return p
}


/** Name einer Textart in Meldungen und ihre Datei */
const TEXT_KINDS: Readonly<Record<TextKind, { name: string; file: string }>> = {
  geschichte: { name: 'Geschichte', file: 'stories.json' },
  gespraech: { name: 'Gespräch', file: 'conversations.json' },
  podcast: { name: 'Podcast', file: 'podcasts.json' },
}

/**
 * Antworten zur Wahl an einer Zeile im Rollenspiel (`choice`): zusammen mit der Zeile genau CHOICE_OPTIONS, davon passen
 * die Zeile und höchstens CHOICE_ALSO_MAX aus `also` (Form wie eine Zeile ohne Sprecher, mit eigener ID für die
 * Aufnahme), mindestens eine aus `wrong` passt nicht (Satz wie eine Zeile ohne ID, dazu `why`: warum nicht). Alle drei
 * lauten verschieden. `ids`: die IDs der Zeilen dieses Texts; neue IDs kommen dazu. Ob die Wörter bis hierhin bekannt
 * sind, prüft checkCourse.
 */
function checkChoice(line: Obj, words: ReadonlyMap<string, Word>, ids: Set<string>): Problems {
  const c = line.choice
  if (!isObj(c)) return ['choice ist kein Objekt ({ also, wrong })']
  const p: Problems = unknownFields(c, CHOICE_FIELDS).map((x) => `choice: ${x}`)
  const also = c.also === undefined ? [] : Array.isArray(c.also) ? c.also : null
  const wrong = Array.isArray(c.wrong) ? c.wrong : null
  if (!also) p.push('choice.also ist keine Liste')
  if (!wrong || !wrong.length) p.push('choice.wrong fehlt (mindestens eine Antwort, die nicht passt)')
  if (!also || !wrong) return p
  if (also.length > CHOICE_ALSO_MAX) p.push(`choice.also: höchstens ${CHOICE_ALSO_MAX} Antwort, die auch passt`)
  if (1 + also.length + wrong.length !== CHOICE_OPTIONS)
    p.push(`choice: genau ${CHOICE_OPTIONS} Antworten zur Wahl (die Zeile, also und wrong), nicht ${1 + also.length + wrong.length}`)
  const said = new Set(typeof line.zh === 'string' ? [plainHanzi(line.zh)] : [])
  const same = (zh: unknown, w: string) => {
    if (typeof zh !== 'string') return
    if (said.has(plainHanzi(zh))) p.push(`${w}: „${zh}“ steht schon unter den Antworten`)
    said.add(plainHanzi(zh))
  }
  also.forEach((a: unknown, i: number) => {
    const w = `choice.also[${i}]`
    if (!isObj(a)) return p.push(`${w} ist keine Antwort`)
    p.push(...checkSentenceForm(a, words, ALT_FIELDS).map((x) => `${w}: ${x}`))
    if (typeof a.id === 'string') {
      if (ids.has(a.id)) p.push(`${w}: id „${a.id}“ doppelt im Text`)
      ids.add(a.id)
    }
    same(a.zh, w)
  })
  wrong.forEach((m: unknown, i: number) => {
    const w = `choice.wrong[${i}]`
    if (!isObj(m)) return p.push(`${w} ist keine Antwort`)
    p.push(...checkSentenceForm({ ...m, id: 'x' }, words, [...MISS_FIELDS, 'id']).map((x) => `${w}: ${x}`))
    p.push(...checkGermanText(`${w}.why`, m.why))
    same(m.zh, w)
  })
  return p
}

/**
 * Form eines Texts: Titel und Szene, Sprecher (chinesischer und deutscher Name, Stimme), Zeilen wie Sätze, Aufgaben
 * (checkTask), darunter mindestens eine Verständnisfrage mit 2 bis 4 verschiedenen Antworten; Fragen mit Bezug auf eine
 * Zeile (`at`) folgen dem Text; eine Frage nach einem Abschnitt beginnt dort mit `from`. Absätze (`para`) gibt es nur
 * in der Geschichte. Den Umfang je Stufe prüft text-shape-rules.ts. Im Gespräch und im Podcast spricht jede Zeile jemand aus `speakers`; das Gespräch hat
 * mindestens zwei Sprecher und optional die Rolle der Lernenden (`role`). Die Geschichte ist reiner Erzähltext: keine
 * Sprecher, keine Zeile mit `who` (Dialoge gehören ins Gespräch). Ob die Wörter bekannt sind, prüft checkCourse an der
 * Stelle des Knotens im Pfad.
 */
function checkTextForm(o: Obj, kind: TextKind, words: ReadonlyMap<string, Word>, today: string): Problems {
  const p: Problems = [...unknownFields(o, TEXT_FIELDS), ...idProblems(o.id)]
  p.push(...checkGermanText('title', o.title))
  p.push(...checkGermanText('scene', o.scene))
  if (typeof o.scene === 'string' && [...o.scene].length > SCENE_MAX) p.push(`scene ist länger als ${SCENE_MAX} Zeichen`)
  const speakers = isObj(o.speakers) ? o.speakers : undefined
  if (!speakers) p.push('speakers fehlt (Schlüssel → { name, de, voice })')
  else {
    for (const [key, sp] of Object.entries(speakers)) {
      const w = `speakers.${key}`
      if (!ID.test(key)) p.push(`${w}: Schlüssel nur aus Kleinbuchstaben, Ziffern und Bindestrichen`)
      if (!isObj(sp)) {
        p.push(`${w} ist kein Objekt`)
        continue
      }
      p.push(...unknownFields(sp, SPEAKER_FIELDS).map((x) => `${w}: ${x}`))
      if (typeof sp.name !== 'string' || !sp.name || ![...sp.name].every(isHan)) p.push(`${w}: name fehlt (chinesischer Name, nur Schriftzeichen)`)
      p.push(...checkGermanText(`${w}.de`, sp.de))
      if (sp.voice !== undefined && sp.voice !== 'f' && sp.voice !== 'm') p.push(`${w}: voice muss „f“ oder „m“ sein`)
    }
    const n = Object.keys(speakers).length
    if (kind === 'podcast' && !n) p.push('speakers: ein Podcast braucht Sprecher')
    if (kind === 'gespraech' && n < 2) p.push('speakers: ein Gespräch braucht mindestens zwei Sprecher')
    if (kind === 'geschichte' && n) p.push('speakers: eine Geschichte hat keine Sprecher (speakers: {}, Dialoge gehören ins Gespräch)')
  }
  const spoken = new Set<string>()
  /** Zeilen nach ID, in Textreihenfolge */
  const lines = new Map<string, Obj>()
  if (!Array.isArray(o.lines) || !o.lines.length) p.push('lines fehlt (mindestens eine Zeile)')
  else
    o.lines.forEach((line: unknown, i: number) => {
      if (!isObj(line)) return p.push(`lines[${i}] ist keine Zeile`)
      const w = `Zeile ${typeof line.id === 'string' ? line.id : i + 1}`
      p.push(...checkSentenceForm(line, words, LINE_FIELDS).map((x) => `${w}: ${x}`))
      if (typeof line.id === 'string') {
        if (lines.has(line.id)) p.push(`${w}: id doppelt`)
        else lines.set(line.id, line)
      }
      if (line.para !== undefined) {
        if (line.para !== true) p.push(`${w}: para ist true oder fehlt`)
        else if (kind !== 'geschichte') p.push(`${w}: para (neuer Absatz) gibt es nur in der Geschichte`)
        else if (i === 0) p.push(`${w}: para an der ersten Zeile (der erste Absatz beginnt von selbst)`)
      }
      if (kind === 'geschichte') {
        if (line.who !== undefined) p.push(`${w}: who gibt es in der Geschichte nicht (sie hat nur den Erzähler, Dialoge gehören ins Gespräch)`)
      } else if (line.who === undefined) {
        p.push(`${w}: who fehlt (im ${TEXT_KINDS[kind].name} spricht jede Zeile jemand aus speakers)`)
      } else if (typeof line.who !== 'string' || !speakers || !Object.hasOwn(speakers, line.who)) {
        p.push(`${w}: who „${String(line.who)}“ steht nicht in speakers`)
      } else spoken.add(line.who)
    })
  if (o.role !== undefined) {
    if (kind !== 'gespraech') p.push('role gibt es nur im Gespräch (die Rolle der Lernenden)')
    else if (typeof o.role !== 'string' || !speakers || !Object.hasOwn(speakers, o.role)) p.push(`role „${String(o.role)}“ steht nicht in speakers`)
    else if (!spoken.has(o.role)) p.push(`role „${o.role}“ spricht in keiner Zeile`)
  }
  // Alltagstext: Art, Absender der Nachricht, Überschrift oben und Unterschrift unten
  if (o.form !== undefined) {
    if (kind !== 'geschichte') p.push('form (Alltagstext) gibt es nur in der Geschichte')
    else if (!(TEXT_FORMS as readonly unknown[]).includes(o.form)) p.push(`form muss ${TEXT_FORMS.join(' oder ')} sein`)
  }
  if (o.form === 'nachricht') {
    const sd = o.sender
    if (!isObj(sd)) p.push('sender fehlt (wer die Nachricht schickt: { name, de })')
    else {
      p.push(...unknownFields(sd, ['name', 'de']).map((x) => `sender: ${x}`))
      if (typeof sd.name !== 'string' || !sd.name || ![...sd.name].every(isHan)) p.push('sender: name fehlt (chinesischer Name, nur Schriftzeichen)')
      p.push(...checkGermanText('sender.de', sd.de))
    }
  } else if (o.sender !== undefined) p.push('sender gibt es nur in der Nachricht (form: nachricht)')
  const looks = [...lines.values()].map((l) => l.look)
  looks.forEach((look, i) => {
    if (look === undefined) return
    const w = `Zeile ${String([...lines.keys()][i])}`
    if (o.form !== 'aushang' && o.form !== 'artikel')
      p.push(`${w}: look (Überschrift, Unterschrift) gibt es nur im Aushang und im Zeitungsartikel (form: aushang, artikel)`)
    else if (!(TEXT_LOOKS as readonly unknown[]).includes(look)) p.push(`${w}: look muss ${TEXT_LOOKS.join(' oder ')} sein`)
    else if (look === 'title' && looks.slice(0, i).some((x) => x !== 'title')) p.push(`${w}: Überschrift (look: title) nur am Anfang`)
    else if (look === 'sign' && looks.slice(i).some((x) => x !== 'sign')) p.push(`${w}: Unterschrift (look: sign) nur am Ende`)
    if ([...lines.values()][i].para !== undefined) p.push(`${w}: para und look zugleich (Überschrift und Unterschrift stehen ohnehin für sich)`)
  })
  // Rollenspiel: Antworten zur Wahl nur an Zeilen der eigenen Rolle im Gespräch
  const ids = new Set(lines.keys())
  for (const line of lines.values()) {
    if (line.choice === undefined) continue
    const w = `Zeile ${String(line.id)}`
    if (kind !== 'gespraech') p.push(`${w}: choice gibt es nur im Gespräch (Rollenspiel)`)
    else if (o.role === undefined || line.who !== o.role) p.push(`${w}: choice nur an Zeilen der eigenen Rolle (role)`)
    p.push(...checkChoice(line, words, ids).map((x) => `${w}: ${x}`))
  }
  const lineOrder = new Map([...lines.keys()].map((id, i) => [id, i]))
  if (!Array.isArray(o.questions) || !o.questions.length) p.push('questions fehlt (mindestens eine Verständnisfrage)')
  else {
    if (!o.questions.some((q) => isObj(q) && q.type === undefined)) p.push('questions: mindestens eine Verständnisfrage (Aufgabe ohne type)')
    /** Zeile der letzten Frage mit `at` (deutsche und chinesische Fragen) */
    let lastAt: string | undefined
    /** vergebene IDs: Zeilen, Antworten im Rollenspiel, dann die Sätze der Fragen auf Chinesisch */
    const taken = new Set(ids)
    for (const line of lines.values())
      if (isObj(line.choice) && Array.isArray(line.choice.also))
        for (const a of line.choice.also) if (isObj(a) && typeof a.id === 'string') taken.add(a.id)
    o.questions.forEach((q: unknown, i: number) => {
      const w = `questions[${i}]`
      if (!isObj(q)) return p.push(`${w} ist keine Aufgabe`)
      if ((q.type === undefined || q.type === 'zh') && q.at !== undefined) {
        if (typeof q.at !== 'string' || !lines.has(q.at)) p.push(`${w}: at „${String(q.at)}“ ist keine Zeile dieses Texts`)
        else if (lastAt !== undefined && lineOrder.get(q.at)! < lineOrder.get(lastAt)!)
          p.push(`${w}: at „${q.at}“ steht im Text vor „${lastAt}“, der Zeile einer früheren Frage: Fragen mit at folgen dem Text`)
        else lastAt = q.at
      }
      // Frage nach einem Abschnitt: from ist seine erste Zeile, at seine letzte
      if ((q.type === undefined || q.type === 'zh') && q.from !== undefined) {
        if (typeof q.from !== 'string' || !lines.has(q.from)) p.push(`${w}: from „${String(q.from)}“ ist keine Zeile dieses Texts`)
        else if (typeof q.at !== 'string' || !lines.has(q.at)) p.push(`${w}: from braucht at (die letzte Zeile des Abschnitts)`)
        else if (lineOrder.get(q.from)! >= lineOrder.get(q.at)!) p.push(`${w}: from „${q.from}“ steht nicht vor at „${q.at}“ (ein Abschnitt hat mindestens zwei Zeilen)`)
      }
      if (q.type !== undefined) {
        if (isTaskType(q.type)) p.push(...checkTask(q, q.type, lines, words, kind, taken).map((x) => `${w}: ${x}`))
        else p.push(`${w}: type „${String(q.type)}“ gibt es nicht (${Object.keys(TASK_FIELDS).join(', ')}; ohne type eine Verständnisfrage)`)
        return
      }
      p.push(...unknownFields(q, QUESTION_FIELDS).map((x) => `${w}: ${x}`))
      p.push(...checkGermanText(`${w}.q`, q.q))
      const options = stringList(q, 'options', true)
      p.push(...options.problems.map((x) => `${w}: ${x}`))
      options.list.forEach((t, j) => p.push(...checkGermanText(`${w}.options[${j}]`, t)))
      const n = options.list.length
      if (!options.problems.length && (n < OPTIONS_MIN || n > OPTIONS_MAX)) p.push(`${w}: ${OPTIONS_MIN} bis ${OPTIONS_MAX} Antworten (options), nicht ${n}`)
      if (!Number.isInteger(q.answer) || (q.answer as number) < 0 || (q.answer as number) >= n) p.push(`${w}: answer muss die Stelle der richtigen Antwort in options sein (ab 0)`)
    })
  }
  if (o.reviewed !== undefined) p.push(...checkReviewed(o.reviewed, today))
  return p
}

const hanziOf = (key: string) => key.split('|')[0]

/**
 * Form einer Aufgabe neben der Verständnisfrage (docs/lerninhalte.md, „Aufgaben zum Text“):
 * - Lücke (`gap`): eine Zeile dieses Texts, eine gültige Stelle darin, deren Wort in der Zeile nur einmal steht (sonst
 *   verrät sich die Lücke), und genau 2 Ablenker aus den Wortlisten mit verschiedenen Zeichen, die weder das richtige
 *   Wort sind noch seine Zeichen haben noch es oft ersetzen können (INTERCHANGEABLE, sonst könnte der Satz richtig
 *   bleiben). Eine gemeinsame Bedeutung allein schließt einen Ablenker nicht aus: Gerade 两/二, 在/是, 吗/呢 oder
 *   一点儿/有点儿 üben den Unterschied. Dass jeder Ablenker den Satz sicher falsch macht, bleibt Sache der Prüfung beim
 *   Prüfvermerk. Ob die Ablenker bis hierhin gelernt sind, prüft checkCourse an der Stelle des Knotens im Pfad.
 * - Reihenfolge (`order`): 3 bis 4 verschiedene Zeilen dieses Texts in Textreihenfolge (die App mischt sie), keine zwei
 *   gleich lautend.
 * - Paare (`pairs`): 3 bis 5 Wörter, die im Text vorkommen, mit verschiedenen Zeichen und ohne gemeinsame Bedeutung
 *   (sameMeaning; die App zeigt die erste Bedeutung, shortMeaning).
 * - Was hörst du? (`hear`, nur Gespräch und Podcast, deren Zeilen vertont sind): 3 bis 6 verschiedene Zeilen dieses
 *   Texts mit verschiedenen Zeichen und verschiedener Übersetzung (sie stehen als Antworten zur Wahl).
 * - Wer sagt das? (`who`, nur Gespräch und Podcast): eine Zeile dieses Texts.
 * Keine Aufgabe zeigt eine Zeile, an der im Rollenspiel noch eine andere Antwort passt (`choice.also`): Was dort im
 * Gespräch stand, hängt von der eigenen Wahl ab.
 */
function checkTask(
  q: Obj,
  type: TaskType,
  lines: ReadonlyMap<string, Obj>,
  words: ReadonlyMap<string, Word>,
  kind: TextKind,
  /** IDs, die im Text schon vergeben sind (Zeilen, Antworten im Rollenspiel, frühere Fragen auf Chinesisch) */
  taken: Set<string> = new Set(lines.keys()),
): Problems {
  const p = unknownFields(q, TASK_FIELDS[type])
  /** Zeile mit `choice.also`: Im Gespräch steht dort, was man gewählt hat */
  const byChoice = (id: string) => {
    const c = lines.get(id)?.choice
    return isObj(c) && Array.isArray(c.also) && c.also.length > 0
  }
  const varying = (id: string) =>
    byChoice(id) ? [`Zeile „${id}“ hat im Rollenspiel eine zweite passende Antwort (choice.also): Was dort stand, hängt von der Wahl ab`] : []
  if ((type === 'hear' || type === 'who') && kind === 'geschichte')
    p.push(`${type === 'hear' ? 'Was hörst du?' : 'Wer sagt das?'} gibt es nur im Gespräch und im Podcast`)
  if (type === 'who') {
    if (typeof q.line !== 'string' || !lines.has(q.line)) p.push(`line „${String(q.line)}“ ist keine Zeile dieses Texts`)
    else p.push(...varying(q.line))
  } else if (type === 'zh') {
    const ids = taken
    const said = new Set<string>()
    const sentence = (s: unknown, w: string) => {
      if (!isObj(s)) return p.push(`${w} ist kein Satz`)
      p.push(...checkSentenceForm(s, words, ZH_SENTENCE_FIELDS).map((x) => `${w}: ${x}`))
      if (typeof s.id === 'string') {
        if (ids.has(s.id)) p.push(`${w}: id „${s.id}“ doppelt im Text`)
        ids.add(s.id)
      }
    }
    sentence(q.q, 'q')
    const options = Array.isArray(q.options) ? q.options : null
    if (!options) return [...p, 'options ist keine Liste von Sätzen']
    options.forEach((o: unknown, i: number) => {
      sentence(o, `options[${i}]`)
      if (isObj(o) && typeof o.zh === 'string') {
        if (said.has(plainHanzi(o.zh))) p.push(`options[${i}]: „${o.zh}“ steht schon unter den Antworten`)
        said.add(plainHanzi(o.zh))
      }
    })
    if (options.length < OPTIONS_MIN || options.length > OPTIONS_MAX) p.push(`${OPTIONS_MIN} bis ${OPTIONS_MAX} Antworten (options), nicht ${options.length}`)
    if (!Number.isInteger(q.answer) || (q.answer as number) < 0 || (q.answer as number) >= options.length)
      p.push('answer muss die Stelle der richtigen Antwort in options sein (ab 0)')
  } else if (type === 'hear') {
    const ids = stringList(q, 'lines', true)
    p.push(...ids.problems)
    if (ids.problems.length) return p
    const n = ids.list.length
    if (n < HEAR_MIN || n > HEAR_MAX) p.push(`${HEAR_MIN} bis ${HEAR_MAX} Zeilen (lines), nicht ${n}`)
    const zh = new Map<string, string>()
    const de = new Map<string, string>()
    for (const id of ids.list) {
      const line = lines.get(id)
      if (!line) {
        p.push(`lines: „${id}“ ist keine Zeile dieses Texts`)
        continue
      }
      p.push(...varying(id))
      const same = (seen: Map<string, string>, text: unknown, what: string) => {
        if (typeof text !== 'string') return
        const twin = seen.get(text)
        if (twin !== undefined) p.push(`lines: „${twin}“ und „${id}“ ${what}`)
        else seen.set(text, id)
      }
      same(zh, typeof line.zh === 'string' ? plainHanzi(line.zh) : undefined, 'lauten gleich')
      same(de, typeof line.de === 'string' ? line.de.trim() : undefined, 'haben dieselbe Übersetzung, die Antworten wären nicht eindeutig')
    }
  } else if (type === 'gap') {
    const line = typeof q.line === 'string' ? lines.get(q.line) : undefined
    if (!line) p.push(`line „${String(q.line)}“ ist keine Zeile dieses Texts`)
    else p.push(...varying(q.line as string))
    const keys = line && Array.isArray(line.words) ? line.words.filter((k): k is string => typeof k === 'string') : []
    let right: string | undefined
    if (!Number.isInteger(q.gap) || (q.gap as number) < 0) p.push('gap muss eine Zahl ab 0 sein')
    else if (line && (q.gap as number) >= keys.length) p.push(`gap ${String(q.gap)} liegt außerhalb der Zeile`)
    else right = keys[q.gap as number]
    if (right && keys.filter((k) => hanziOf(k) === hanziOf(right)).length > 1)
      p.push(`„${hanziOf(right)}“ steht mehrmals in der Zeile: Die Lücke verrät sich`)
    const wrong = stringList(q, 'wrong', true)
    p.push(...wrong.problems)
    if (!wrong.problems.length && wrong.list.length !== GAP_WRONG) p.push(`wrong: genau ${GAP_WRONG} Ablenker, nicht ${wrong.list.length}`)
    const r = right === undefined ? undefined : words.get(right)
    const bySign = new Map<string, string>()
    for (const k of wrong.list) {
      const d = words.get(k)
      if (!d) {
        p.push(`Ablenker „${k}“ steht in keiner Wortliste`)
        continue
      }
      const twin = bySign.get(d.s)
      if (twin !== undefined && twin !== k) p.push(`Ablenker „${twin}“ und „${k}“ haben dieselben Zeichen`)
      bySign.set(d.s, k)
      if (k === right) p.push(`Ablenker „${k}“ ist das richtige Wort`)
      else if (r && d.s === r.s) p.push(`Ablenker „${k}“ hat dieselben Zeichen wie das richtige Wort`)
      else if (r && INTERCHANGEABLE.some((g) => g.includes(d.s) && g.includes(r.s)))
        p.push(`Ablenker „${k}“ kann „${right}“ oft ersetzen (INTERCHANGEABLE in distractors.ts): Der Satz könnte richtig bleiben`)
    }
  } else if (type === 'order') {
    const ids = stringList(q, 'lines', true)
    p.push(...ids.problems)
    if (ids.problems.length) return p
    const n = ids.list.length
    if (n < ORDER_MIN || n > ORDER_MAX) p.push(`${ORDER_MIN} bis ${ORDER_MAX} Zeilen (lines), nicht ${n}`)
    const own = ids.list.filter((id) => lines.has(id))
    for (const id of ids.list) p.push(...(lines.has(id) ? varying(id) : [`lines: „${id}“ ist keine Zeile dieses Texts`]))
    const order = [...lines.keys()]
    if (own.some((id, i) => i > 0 && order.indexOf(id) < order.indexOf(own[i - 1])))
      p.push('lines: in der Reihenfolge des Texts angeben (die App mischt sie)')
    const byText = new Map<string, string>()
    for (const id of own) {
      const zh = lines.get(id)!.zh
      const text = typeof zh === 'string' ? plainHanzi(zh) : ''
      const twin = byText.get(text)
      if (twin !== undefined) p.push(`lines: „${twin}“ und „${id}“ lauten gleich, die Reihenfolge wäre nicht eindeutig`)
      else byText.set(text, id)
    }
  } else {
    const keys = stringList(q, 'words', true)
    p.push(...keys.problems)
    if (keys.problems.length) return p
    const n = keys.list.length
    if (n < PAIRS_MIN || n > PAIRS_MAX) p.push(`${PAIRS_MIN} bis ${PAIRS_MAX} Wörter (words), nicht ${n}`)
    const inText = new Set([...lines.values()].flatMap((line) => (Array.isArray(line.words) ? line.words : [])))
    const found: [string, Word][] = []
    for (const k of keys.list) {
      const w = words.get(k)
      if (!w) p.push(`words: „${k}“ steht in keiner Wortliste`)
      else if (!inText.has(k)) p.push(`words: „${k}“ kommt im Text nicht vor`)
      else found.push([k, w])
    }
    found.forEach(([a, wa], i) => {
      for (const [b, wb] of found.slice(i + 1)) {
        if (wa.s === wb.s) p.push(`words: „${a}“ und „${b}“ haben dieselben Zeichen`)
        else if (sameMeaning(wa, wb) || shortMeaning(wa.m) === shortMeaning(wb.m))
          p.push(`words: „${a}“ und „${b}“ teilen eine Bedeutung, die Paare wären nicht eindeutig`)
      }
    })
  }
  return p
}

/** Form der Teile einer Lektion: Liste von Objekten mit den Listen aus PART_LISTS, kein Teil leer */
function checkPartsForm(parts: unknown): Problems {
  if (parts === undefined) return []
  if (!Array.isArray(parts)) return ['parts ist keine Liste']
  if (!parts.length) return ['parts ist leer: ohne Gliederung das Feld weglassen']
  const p: Problems = []
  parts.forEach((part: unknown, i) => {
    const where = `parts[${i}]`
    if (!isObj(part)) return p.push(`${where} ist kein Objekt`)
    p.push(...unknownFields(part, PART_LISTS).map((x) => `${where}: ${x}`))
    const lists = PART_LISTS.map((key) => stringList(part, key, false))
    for (const l of lists) p.push(...l.problems.map((x) => `${where}: ${x}`))
    if (lists.every((l) => !l.list.length && !l.problems.length)) p.push(`${where} ist leer`)
  })
  return p
}

/** Teile zerlegen die Listen der Lektion der Reihe nach: alle Teile hintereinander ergeben genau jede Liste */
function checkPartLists(L: Lesson): Problems {
  if (!L.parts) return []
  const p: Problems = []
  const parts = partsOf(L)
  for (const key of PART_LISTS) {
    const whole: readonly string[] = L[key] ?? []
    const joined = parts.flatMap((part) => part[key])
    if (joined.length === whole.length && joined.every((x, i) => x === whole[i])) continue
    const list = (xs: string[]) => [...new Set(xs)].map((x) => `„${x}“`).join(', ')
    const missing = whole.filter((x) => !joined.includes(x))
    const foreign = joined.filter((x) => !whole.includes(x))
    const twice = joined.filter((x, i) => joined.indexOf(x) !== i)
    if (missing.length) p.push(`parts: ${key} ${list(missing)} steht in keinem Teil`)
    if (foreign.length) p.push(`parts: ${key} ${list(foreign)} steht nicht in ${key} der Lektion`)
    if (twice.length) p.push(`parts: ${key} ${list(twice)} steht in mehreren Teilen`)
    if (!missing.length && !foreign.length && !twice.length) p.push(`parts: ${key} der Teile in anderer Reihenfolge als in der Lektion`)
  }
  return p
}

/** Alle Lerninhalte des Pfads prüfen */
/** alle Texte eines Grammatikpunkts mit ihrer Stelle (für Fehlermeldungen) */
function grammarTexts(g: GrammarPoint): [string, unknown][] {
  return [
    ['title', g.title],
    ['summary', g.summary],
    ...(Array.isArray(g.explain) ? g.explain : []).map((t, i): [string, unknown] => [`explain[${i}]`, t]),
    ...(Array.isArray(g.patterns) ? g.patterns : []).flatMap((pt, i): [string, unknown][] =>
      isObj(pt) ? [[`patterns[${i}].form`, pt.form], [`patterns[${i}].de`, pt.de]] : [],
    ),
    ...(Array.isArray(g.pitfalls) ? g.pitfalls : []).map((t, i): [string, unknown] => [`pitfalls[${i}]`, t]),
    // Gegenüberstellung: Schilder und Texte der Seiten stehen auf der Karte mit Pinyin wie die Erklärung
    ...(isObj(g.contrast) && Array.isArray(g.contrast.sides) ? g.contrast.sides : []).flatMap((s, i): [string, unknown][] =>
      isObj(s) ? [[`contrast.sides[${i}].label`, s.label], [`contrast.sides[${i}].text`, s.text]] : [],
    ),
  ]
}

const HAN_RUN = /[\u3400-\u9fff]+/g

/**
 * Passt ein Verweis zum Chinesischen, neben dem er steht? „虽然 …，但是 … (Lektion {lektion:x})“ muss auf eine Karte
 * zeigen, deren Titel oder Muster 虽然 oder 但是 nennt (oder deren Titel-Zeichen im Satz stehen). Betrachtet wird der Satz
 * um den Verweis: vom letzten Satzende oder Verweis davor bis zum nächsten. Ohne Chinesisch im Satz („Weitere Anreden
 * kommen in Lektion …“) lässt sich nichts abgleichen.
 */
export function refFitsTarget(text: string, start: number, end: number, target: { title: string; patterns?: { form: string }[] }): boolean {
  let before = text.slice(0, start)
  before = before.slice(Math.max(before.lastIndexOf('. '), before.lastIndexOf('; '), before.lastIndexOf('}')) + 1)
  let after = text.slice(end)
  const stops = [after.indexOf('. '), after.indexOf('; '), after.indexOf('{lektion:')].filter((i) => i >= 0)
  if (stops.length) after = after.slice(0, Math.min(...stops))
  const around = before + ' ' + after
  const runs = around.match(HAN_RUN) ?? []
  if (!runs.length) return true
  const card = `${target.title} ${(target.patterns ?? []).map((p) => p.form).join(' ')}`
  return runs.some((r) => card.includes(r)) || (target.title.match(HAN_RUN) ?? []).some((r) => around.includes(r))
}

/**
 * Verweise auf Lektionen: nur als {lektion:<Grammatik-ID>} mit einem Punkt, den eine Lektion einführt (`introduced`),
 * keine festen Nummern („Lektion 6“) und keine anderen Platzhalter. Mit `cardOf` muss die Karte außerdem zum Chinesischen
 * im Satz passen (`refFitsTarget`): ein Tippfehler in der ID zeigt sonst still auf eine fremde Karte.
 */
export function checkLessonRefs(
  texts: readonly [string, unknown][],
  introduced: (grammarId: string) => boolean,
  cardOf?: (grammarId: string) => { title: string; patterns?: { form: string }[] } | undefined,
): Problems {
  const problems: Problems = []
  for (const [label, text] of texts) {
    if (typeof text !== 'string') continue
    for (const m of text.matchAll(LESSON_REF)) {
      if (!introduced(m[1])) problems.push(`${label}: ${m[0]} nennt keinen Grammatikpunkt, den eine Lektion einführt`)
      const card = cardOf?.(m[1])
      if (card && !refFitsTarget(text, m.index, m.index + m[0].length, card))
        problems.push(`${label}: ${m[0]} zeigt auf „${card.title}“, das passt nicht zum Chinesischen davor oder danach`)
      // Der Platzhalter wird zur nackten Zahl: Davor steht „Lektion“ oder ein weiterer Platzhalter einer Aufzählung
      // („Lektion {lektion:a} und {lektion:b}“), sonst liest man „(6)“ statt „(Lektion 6)“.
      const before = text.slice(0, m.index)
      if (!/Lektion(?:en)?\s*$/.test(before) && !/\}\s*(?:,|und|oder|bis)\s*$/.test(before))
        problems.push(`${label}: vor ${m[0]} fehlt das Wort „Lektion“`)
    }
    const rest = text.replace(LESSON_REF, '')
    if (/[{}]/.test(rest)) problems.push(`${label}: geschweifte Klammer ohne gültigen Platzhalter (erlaubt: {lektion:<Grammatik-ID>})`)
    const fixed = rest.match(/Lektion(?:en)?\s+\d+/)
    if (fixed)
      problems.push(`${label}: feste Lektionsnummer „${fixed[0]}“; stattdessen {lektion:<Grammatik-ID>}, damit die Nummer stimmt, wenn Lektionen eingeschoben werden`)
  }
  return problems
}

export function checkCourse(input: CourseInput): CourseReport {
  const c = new Collector()
  const notes: string[] = []
  const { hsk, readings, exceptions, today } = input

  // --- Wörter: HSK-Listen und Zusatzwörter, dazu Verdopplungen und Stücke getrennter Wörter als Formen ihres
  // Grundworts (src/lib/word-forms.ts): bekannt, sobald das Grundwort gelernt ist
  const words = new WordsWithForms()
  const formBase = (k: string) => words.baseOf(k)
  const levelOf = new Map<string, number | 'extra'>()
  for (const [k, { word, level }] of hsk) {
    words.set(k, word)
    levelOf.set(k, level)
  }
  let extraReviewed = false
  let extraCount = 0
  const kindOf = new Map<string, ExtraKind>()
  if (input.extra) {
    const { file, data } = input.extra
    if (!isObj(data) || !Array.isArray(data.words)) c.one(file, 'erwartet { reviewed, words: [...] }')
    else {
      c.add(file, unknownFields(data, ['reviewed', 'words']))
      const rev = checkReviewed(data.reviewed, today)
      c.add(file, rev)
      extraReviewed = !rev.length
      data.words.forEach((w: unknown, i: number) => {
        const where = `${file} #${i + 1}`
        if (!isObj(w)) return c.one(where, 'kein Wort')
        const { k: kind, ...rest } = w
        const word = rest as unknown as Word
        c.add(`${where} ${String(word.s)}`, checkWord(word, readings, exceptions))
        const validKind = EXTRA_KINDS.includes(kind as ExtraKind)
        if (!validKind) c.one(`${where} ${String(word.s)}`, `Art (k) fehlt oder ist unbekannt – erlaubt: ${EXTRA_KINDS.join(', ')}`)
        if (typeof word.s !== 'string' || typeof word.n !== 'string') return
        const key = wordKey(word)
        const lvl = levelOf.get(key)
        if (lvl === 'extra') c.one(where, `${key} doppelt`)
        else if (lvl !== undefined) c.one(where, `${key} steht schon in der Wortliste HSK ${lvl} – dort verwenden`)
        else {
          words.set(key, word)
          levelOf.set(key, 'extra')
          if (validKind) kindOf.set(key, kind as ExtraKind)
          extraCount++
        }
      })
    }
  }

  // --- Ausnahmen von der Grenze je Lektion
  const lessonLimits = new Map<string, { limit: number; where: string }>()
  if (input.extraExceptions) {
    const { file, data } = input.extraExceptions
    if (!isObj(data) || !Array.isArray(data.lessons)) c.one(file, 'erwartet { lessons: [{ lesson, limit, reason }] }')
    else {
      c.add(file, unknownFields(data, ['_hinweis', 'lessons']))
      data.lessons.forEach((e: unknown, i: number) => {
        const where = `${file} #${i + 1}`
        if (!isObj(e)) return c.one(where, 'keine Ausnahme')
        c.add(where, [...unknownFields(e, ['lesson', 'limit', 'reason']), ...checkGermanText('reason', e.reason)])
        if (typeof e.lesson !== 'string' || !e.lesson) return c.one(where, 'lesson fehlt')
        const limit = e.limit
        if (typeof limit !== 'number' || !Number.isInteger(limit) || limit <= EXTRA_PER_LESSON || limit > EXTRA_PER_LESSON_MAX)
          return c.one(where, `limit muss eine ganze Zahl über ${EXTRA_PER_LESSON} und höchstens ${EXTRA_PER_LESSON_MAX} sein`)
        if (lessonLimits.has(e.lesson)) return c.one(where, `${e.lesson} doppelt`)
        lessonLimits.set(e.lesson, { limit, where })
      })
    }
  }

  // --- Sätze und Grammatik
  const sentences = new Map<string, { s: Sentence; file: string }>()
  const byPlain = new Map<string, string>()
  const byGerman = new Map<string, string>()
  const grammar = new Map<string, { g: GrammarPoint; file: string; reviewed: boolean }>()
  const levels = [...input.levels].sort((a, b) => a.level - b.level)
  for (const lv of levels) {
    if (lv.sentences) {
      const { file, data } = lv.sentences
      if (!isObj(data) || !Array.isArray(data.sentences)) c.one(file, 'erwartet { level, sentences: [...] }')
      else {
        c.add(file, unknownFields(data, ['level', 'sentences']))
        if (data.level !== lv.level) c.one(file, `level ${String(data.level)} passt nicht zum Ordner (HSK ${lv.level})`)
        data.sentences.forEach((o: unknown, i: number) => {
          if (!isObj(o)) return c.one(`${file} #${i + 1}`, 'kein Satz')
          const where = `${file} ${typeof o.id === 'string' ? o.id : `#${i + 1}`}`
          c.add(where, checkSentenceForm(o, words))
          if (typeof o.id !== 'string') return
          if (sentences.has(o.id)) return c.one(where, `id doppelt (auch in ${sentences.get(o.id)!.file})`)
          sentences.set(o.id, { s: o as unknown as Sentence, file })
          if (typeof o.zh === 'string') {
            const plain = plainHanzi(o.zh)
            const before = byPlain.get(plain)
            if (before) c.one(where, `gleicher Satz wie ${before}`)
            else byPlain.set(plain, o.id)
          }
          // Beim Satzbauen ist die Übersetzung die Aufgabe: Zwei Sätze mit derselben Übersetzung wären mehrdeutig
          if (typeof o.de === 'string') {
            const de = germanKey(o.de)
            const before = byGerman.get(de)
            if (before) c.one(where, `gleiche Übersetzung wie ${before} – beim Satzbauen wäre unklar, welcher Satz gemeint ist`)
            else byGerman.set(de, o.id)
          }
        })
      }
    }
    if (lv.grammar) {
      const { file, data } = lv.grammar
      if (!isObj(data) || !Array.isArray(data.grammar)) c.one(file, 'erwartet { level, grammar: [...] }')
      else {
        c.add(file, unknownFields(data, ['level', 'grammar']))
        if (data.level !== lv.level) c.one(file, `level ${String(data.level)} passt nicht zum Ordner (HSK ${lv.level})`)
        data.grammar.forEach((o: unknown, i: number) => {
          if (!isObj(o)) return c.one(`${file} #${i + 1}`, 'kein Grammatikpunkt')
          const where = `${file} ${typeof o.id === 'string' ? o.id : `#${i + 1}`}`
          const p = checkGrammarForm(o, lv.level, today)
          c.add(where, p)
          if (typeof o.id !== 'string') return
          if (grammar.has(o.id)) return c.one(where, `id doppelt (auch in ${grammar.get(o.id)!.file})`)
          const reviewed = o.reviewed !== undefined && !checkReviewed(o.reviewed, today).length
          grammar.set(o.id, { g: o as unknown as GrammarPoint, file, reviewed })
        })
      }
    }
  }

  // --- Pinyin über den chinesischen Stellen der Grammatiktexte (wie die App es zeigt, src/lib/zh-text.ts)
  const ERHUA = '儿'
  const readers = new Map<number, ZhReader>()
  const readerFor = (level: number) => {
    let r = readers.get(level)
    if (!r) {
      // zum Kurs gehören die HSK-Listen bis zu dieser Stufe und die Zusatzwörter
      r = zhReader(
        words,
        (k) => levelOf.get(k) === 'extra' || (levelOf.get(k) as number) <= level,
        [...sentences.values()].map((e) => e.s),
        (k) => levelOf.get(k) === 'extra',
      )
      readers.set(level, r)
    }
    return r
  }
  for (const [id, { g, file }] of grammar) {
    const texts = grammarTexts(g)
    const reader = readerFor(typeof g.level === 'number' ? g.level : 1)
    for (const [label, text] of texts) {
      if (typeof text !== 'string') continue
      const parts = zhTextParts(text, reader)
      parts.forEach((part, i) => {
        if (part.kind !== 'zh') return
        // 儿 allein meint das Zeichen als Endung (Erhua): bleibt ohne Pinyin
        if (part.problem && part.text !== ERHUA)
          c.one(`${file} ${id}`, `${label}: kein eindeutiges Pinyin für „${part.text}“ (${part.problem}); Abhilfe: Pinyin in Klammern dahinter`)
        // Pinyin in Klammern ist die Lesung, die über den Zeichen erscheint: muss zu den Zeichen passen
        if (part.words && parts[i + 1]?.kind === 'reading') {
          const read = part.words.flat().filter((ch) => ch.syl)
          const problems = checkPinyin(read.map((ch) => ch.ch).join(''), read.map((ch) => ch.base ?? ch.syl).join(' '), readings, exceptions)
          c.add(`${file} ${id}`, problems.map((x) => `${label}: Pinyin in Klammern hinter „${part.text}“: ${x}`))
        }
      })
    }
  }

  // --- Geschichten, Gespräche und Podcasts
  const TEXT_FILES = [
    { key: 'stories', kind: 'geschichte' },
    { key: 'conversations', kind: 'gespraech' },
    { key: 'podcasts', kind: 'podcast' },
  ] as const
  interface TextEntry {
    t: ReadingText
    file: string
    kind: TextKind
    level: number
    /** Knoten im Pfad, der den Text zeigt */
    usedBy?: string
  }
  const texts = new Map<string, TextEntry>()
  const lineFile = new Map<string, string>()
  for (const lv of levels) {
    for (const { key, kind } of TEXT_FILES) {
      if (!lv[key]) continue
      const { file, data } = lv[key]
      if (!isObj(data) || !Array.isArray(data[key])) {
        c.one(file, `erwartet { level, ${key}: [...] }`)
        continue
      }
      c.add(file, unknownFields(data, ['level', key]))
      if (data.level !== lv.level) c.one(file, `level ${String(data.level)} passt nicht zum Ordner (HSK ${lv.level})`)
      ;(data[key] as unknown[]).forEach((o, i) => {
        if (!isObj(o)) return c.one(`${file} #${i + 1}`, 'kein Text')
        const where = `${file} ${typeof o.id === 'string' ? o.id : `#${i + 1}`}`
        c.add(where, checkTextForm(o, kind, words, today))
        c.add(where, checkZhQuestions(o, kind, lv.level))
        if (!input.skipTextShapes) c.add(where, checkTextSize(o, kind, lv.level))
        if (typeof o.id !== 'string') return
        if (texts.has(o.id)) return c.one(where, `id doppelt (auch in ${texts.get(o.id)!.file})`)
        texts.set(o.id, { t: o as unknown as ReadingText, file, kind, level: lv.level })
        // Zeilen-IDs: eindeutig über alle Texte und Sätze (doppelte im selben Text meldet checkTextForm)
        const own = new Set<string>()
        // dazu die IDs der Antworten im Rollenspiel, die auch passen (sie bekommen eigene Aufnahmen)
        const alts = (Array.isArray(o.lines) ? o.lines : []).flatMap((line) =>
          isObj(line) && isObj(line.choice) && Array.isArray(line.choice.also) ? line.choice.also : [],
        )
        // und die Sätze der Fragen auf Chinesisch (auch sie bekommen Aufnahmen); wie viele je Stufe, prüft checkTextShape
        const zhTasks = (Array.isArray(o.questions) ? o.questions : []).filter((q) => isObj(q) && q.type === 'zh') as Obj[]
        const asked = zhTasks.flatMap((q) => [q.q, ...(Array.isArray(q.options) ? q.options : [])])
        for (const line of [...(Array.isArray(o.lines) ? o.lines : []), ...alts, ...asked]) {
          if (!isObj(line) || typeof line.id !== 'string' || own.has(line.id)) continue
          own.add(line.id)
          const before = sentences.has(line.id) ? sentences.get(line.id)!.file : lineFile.get(line.id)
          if (before) c.one(where, `Zeile ${line.id}: id schon vergeben (${before})`)
          else lineFile.set(line.id, file)
        }
      })
    }
  }

  /** Stufen, deren Abschlusstest schon geprüft ist (höchstens einer je Stufe) */
  const examLevels = new Set<number>()
  /** Stufen in zwei Teilen, deren Zwischentest am Ende von Teil 1 schon geprüft ist */
  const midLevels = new Set<number>()
  /** Aufgabensätze für den Abschlusstest (alle Stufen) */
  let examSets = 0

  // --- Lektionen in Pfad-Reihenfolge, dazu die weiteren Knoten mit ihrer Stelle
  interface Entry {
    lesson: Lesson
    level: number
    file: string
    /** id der Einheit (Schriftrolle) */
    unit: string
    /** Teil der Stufe (Unit.teil, ab HSK 5) */
    teil?: 1 | 2
  }
  const path: Entry[] = []
  interface NodeEntry {
    node: PathNode
    level: number
    file: string
    /** Zahl der Lektionen davor: Der Knoten steht vor path[at] */
    at: number
  }
  const nodes: NodeEntry[] = []
  const unitIds = new Set<string>()
  const lessonIds = new Set<string>()
  let unitCount = 0
  for (const lv of levels) {
    if (!lv.lessons) continue
    const { file, data } = lv.lessons
    if (!isObj(data) || !Array.isArray(data.units)) {
      c.one(file, 'erwartet { level, units: [...] }')
      continue
    }
    c.add(file, unknownFields(data, ['level', 'units']))
    if (data.level !== lv.level) c.one(file, `level ${String(data.level)} passt nicht zum Ordner (HSK ${lv.level})`)
    data.units.forEach((u: unknown, ui: number) => {
      if (!isObj(u)) return c.one(`${file} Einheit ${ui + 1}`, 'keine Einheit')
      const uWhere = `${file} ${typeof u.id === 'string' ? u.id : `Einheit ${ui + 1}`}`
      c.add(uWhere, [
        ...unknownFields(u, ['id', 'title', 'icon', 'goal', 'lessons', 'zeichen', 'teil']),
        ...(u.teil !== undefined && u.teil !== 1 && u.teil !== 2 ? ['teil ist 1 oder 2 (Teil der Stufe)'] : []),
        ...idProblems(u.id),
        ...checkGermanText('title', u.title),
        ...unitIconProblems(u.icon),
        ...checkGermanText('goal', u.goal, false),
        ...(typeof u.goal === 'string' && [...u.goal].length > UNIT_GOAL_MAX ? [`goal ist länger als ${UNIT_GOAL_MAX} Zeichen`] : []),
      ])
      if (typeof u.id === 'string') {
        if (unitIds.has(u.id)) c.one(uWhere, 'id doppelt')
        unitIds.add(u.id)
      }
      if (!Array.isArray(u.lessons) || !u.lessons.length) return c.one(uWhere, 'keine Lektionen')
      unitCount++
      u.lessons.forEach((o: unknown, li: number) => {
        if (!isObj(o)) return c.one(`${uWhere} Lektion ${li + 1}`, 'keine Lektion')
        const where = `${file} ${typeof o.id === 'string' ? o.id : `Lektion ${li + 1}`}`
        if (NODE_KINDS.includes(o.kind as NodeKind)) {
          c.add(where, checkNodeForm(o, today))
          if (typeof o.id !== 'string') return
          if (lessonIds.has(o.id)) return c.one(where, 'id doppelt')
          lessonIds.add(o.id)
          nodes.push({ node: o as unknown as PathNode, level: lv.level, file, at: path.length })
          return
        }
        const p = checkLessonForm(o, today)
        c.add(where, p)
        if (typeof o.id !== 'string') return
        if (lessonIds.has(o.id)) return c.one(where, 'id doppelt')
        lessonIds.add(o.id)
        if (p.some((x) => x.includes('keine Liste') || x.endsWith(' fehlt'))) return // Form kaputt: Inhalt nicht weiter prüfen
        path.push({
          lesson: o as unknown as Lesson,
          level: lv.level,
          file,
          unit: typeof u.id === 'string' ? u.id : `Einheit ${ui + 1}`,
          ...(u.teil === 1 || u.teil === 2 ? { teil: u.teil } : {}),
        })
      })
      c.add(uWhere, zeichenSpotProblems(u.zeichen, u.lessons, lessonIds))
    })
    // Stufe in zwei Teilen (ab HSK 5): alle Einheiten mit Teil oder keine, erst Teil 1, dann Teil 2
    const teile = data.units.map((u: unknown) => (isObj(u) ? u.teil : undefined))
    if (teile.some((t: unknown) => t !== undefined)) {
      if (teile.some((t: unknown) => t === undefined)) c.one(file, 'teil: entweder alle Einheiten der Stufe tragen ihren Teil (1 oder 2) oder keine')
      if (teile.findIndex((t: unknown) => t === 2) >= 0 && teile.slice(teile.findIndex((t: unknown) => t === 2)).some((t: unknown) => t === 1))
        c.one(file, 'teil: die Einheiten von Teil 1 kommen vor denen von Teil 2')
      if (!teile.includes(1)) c.one(file, 'teil: Teil 2 ohne Teil 1')
    }
  }

  const known = new Set<string>()
  const wordIntro = new Map<string, string>()
  const sentenceIntro = new Map<string, number>()
  /** Abwandlungen (variants): in welcher Lektion sie stehen */
  const variantIntro = new Map<string, number>()
  /** bunte Sätze (fresh): in welcher Lektion sie stehen */
  const freshIntro = new Map<string, number>()
  const grammarIntro = new Map<string, number>()
  let unreviewed = 0
  let firstUnreviewed = ''
  /** je Stufe: vorgezogene HSK-Wörter und „wort“-Zusatzwörter, Länder, Städte und Sprachen */
  const extraUse = new Map<number, { words: Set<string>; places: Set<string> }>()
  const exceptionUsed = new Set<string>()
  // Weitere Knoten an ihrer Stelle im Pfad: bekannt ist, was die Lektionen davor eingeführt haben
  let newSinceTraining = 0
  const unreviewedNodes: string[] = []
  const isReviewed = (r: unknown) => r !== undefined && !checkReviewed(r, today).length
  const checkNode = ({ node: n, level, file }: NodeEntry) => {
    const where = `${file} ${n.id}`
    if (n.kind === 'training') {
      if (!newSinceTraining) c.one(where, 'Training ohne neue Lektion seit dem letzten Training oder Test: Es gäbe nichts zu üben')
      newSinceTraining = 0
      if (n.reviewed === undefined) unreviewedNodes.push(n.id)
      return
    }
    // Jede Knoten-ID gibt es nur einmal (wie Lektions-IDs), also steht auch jeder Text höchstens einmal im Pfad
    const text = texts.get(n.id)
    if (!text) return c.one(where, `${TEXT_KINDS[n.kind].name} „${n.id}“ steht nicht in ${TEXT_KINDS[n.kind].file}`)
    if (text.kind !== n.kind) return c.one(where, `„${n.id}“ steht in ${text.file}, der Knoten ist aber „${n.kind}“`)
    if (text.level !== level) return c.one(where, `„${n.id}“ steht in ${text.file}, nicht bei HSK ${level}`)
    text.usedBy = n.id
    const tWhere = `${text.file} ${n.id}`
    const lines = Array.isArray(text.t.lines) ? text.t.lines.filter(isObj) : []
    for (const line of lines) if (Array.isArray(line.words)) c.add(`${tWhere} ${String(line.id)}`, checkOnlyKnownWords(line.words, known, formBase))
    // Rollenspiel: auch alle Antworten zur Wahl nur aus Wörtern, die bis hierhin gelernt sind
    for (const line of lines) {
      if (!isObj(line.choice)) continue
      const options = [...(Array.isArray(line.choice.also) ? line.choice.also : []), ...(Array.isArray(line.choice.wrong) ? line.choice.wrong : [])]
      options.forEach((a: unknown) => {
        if (isObj(a) && Array.isArray(a.words)) c.add(`${tWhere} ${String(line.id)} (Antwort „${String(a.zh)}“)`, checkOnlyKnownWords(a.words, known, formBase))
      })
    }
    // Lücken: Ablenker nur aus bis hierhin gelernten Wörtern; Fragen auf Chinesisch: Frage und Antworten ebenso (die
    // übrigen Aufgaben nehmen ihre Wörter aus dem Text)
    ;(Array.isArray(text.t.questions) ? text.t.questions : []).forEach((q: unknown, i) => {
      if (isObj(q) && q.type === 'zh')
        for (const s of [q.q, ...(Array.isArray(q.options) ? q.options : [])])
          if (isObj(s) && Array.isArray(s.words)) c.add(`${tWhere} questions[${i}] („${String(s.zh)}“)`, checkOnlyKnownWords(s.words, known, formBase))
      if (!isObj(q) || q.type !== 'gap' || !Array.isArray(q.wrong)) return
      for (const k of q.wrong)
        if (typeof k === 'string' && words.has(k) && !known.has(k)) c.one(tWhere, `questions[${i}]: Ablenker „${k}“ ist bis hierhin nicht gelernt`)
    })
    const chars = new Set([...known].flatMap((k) => [...k.split('|')[0]]))
    for (const [key, sp] of Object.entries(isObj(text.t.speakers) ? text.t.speakers : {})) {
      if (isObj(sp) && typeof sp.name === 'string' && ![...sp.name].every((ch) => chars.has(ch)))
        c.one(tWhere, `speakers.${key}: „${sp.name}“ enthält Zeichen, die bis hierhin nicht gelernt sind`)
    }
    const sender = text.t.sender as unknown
    if (isObj(sender) && typeof sender.name === 'string' && ![...sender.name].every((ch) => chars.has(ch)))
      c.one(tWhere, `sender: „${sender.name}“ enthält Zeichen, die bis hierhin nicht gelernt sind`)
    if (n.reviewed === undefined || text.t.reviewed === undefined) unreviewedNodes.push(n.id)
    if (isReviewed(n.reviewed) && text.t.reviewed === undefined) c.one(where, `geprüfter Knoten zeigt den ungeprüften Text aus ${text.file}`)
    const usesExtra = lines.some((line) => Array.isArray(line.words) && line.words.some((k) => levelOf.get(k) === 'extra'))
    if (isReviewed(text.t.reviewed) && usesExtra && !extraReviewed) c.one(tWhere, 'geprüfter Text nutzt Zusatzwörter, extra-words.json hat aber keinen gültigen Prüfvermerk')
  }
  /**
   * Aufgabensätze des Abschlusstests der Stufe (exam-rules.ts): nur Wörter, die bis zum Test gelernt sind (`knownNow`;
   * ohne Abschlusstest im Pfad alle Wörter bis zur Stufe), dazu Namen, Orte und Sprachen aus dem Zusatzwortschatz
   */
  /**
   * Bausteine, die der Kurs bis zur Stufe einführt (part in content/hskN/bausteine.json), für Schreiben 1 im
   * Abschlusstest. Sind es weniger als die sechs Wahlen des Tests (nur in der kleinen Teststufe), entfällt der Abgleich.
   */
  const bausteineUpTo = (level: number) => {
    const parts = new Set<string>()
    for (const l of levels) {
      const list = l.level <= level && l.bausteine && isObj(l.bausteine.data) ? l.bausteine.data.bausteine : undefined
      if (Array.isArray(list)) for (const b of list) if (isObj(b) && typeof b.part === 'string') parts.add(b.part)
    }
    return parts.size >= EXAM_SET_CHOICES ? parts : undefined
  }
  /** Leiste der Pinyin-Tastatur wie in der App (lesson/typing.ts typingIndex): alle Wörter der HSK-Listen */
  let ime: ImeIndex | undefined
  const imeIndex = () => (ime ??= buildImeIndex([...hsk].map(([, { word, level }]) => ({ s: word.s, n: word.n, a: word.a, level }))))
  const checkExam = (level: number, knownNow: (key: string) => boolean, written: (char: string) => boolean, teil?: 1, fileOnly = false) => {
    const lv = levels.find((x) => x.level === level)
    if (!lv?.exam) return
    const { file, data } = lv.exam
    const report = checkExamFile(data, level, {
      checkLine: (o, fields) => checkSentenceForm(o, words, fields),
      words,
      allowed: (k) => knownNow(k) || (levelOf.get(k) === 'extra' && EXAM_EXTRA_KINDS.includes(kindOf.get(k)!)),
      written,
      split: input.zerlegung ? (ch) => input.zerlegung!.split(ch) : undefined,
      bausteine: bausteineUpTo(level),
      typeable: (k) => {
        const w = words.get(k)
        return !!w && typeableWith(imeIndex(), w)
      },
      takenBy: (id) => (sentences.has(id) ? sentences.get(id)!.file : lineFile.get(id)),
      today,
      ...(teil ? { teil } : {}),
      fileOnly,
    })
    c.add(file, report.problems)
    for (const n of report.notes) notes.push(`${file} ${n}`)
    for (const id of report.lineIds) lineFile.set(id, file)
    examSets += report.sets
    if (report.sets && !extraReviewed && report.words.some((k) => levelOf.get(k) === 'extra'))
      c.one(file, 'nutzt Zusatzwörter, extra-words.json hat aber keinen gültigen Prüfvermerk')
  }
  /** Zeichen, die bis hierhin geschrieben werden (write der Lektionen, auch in den Zeichen-Knoten) */
  const writtenChars = new Set<string>()
  /** je Einheit: Zeichen, die sie schreiben lässt, und die schon vor ihr geschrieben wurden (für die Bausteine) */
  const unitWriting = new Map<string, { level: number; written: Set<string>; before: Set<string> }>()
  let nextNode = 0
  const nodesUpTo = (idx: number) => {
    while (nextNode < nodes.length && nodes[nextNode].at <= idx) checkNode(nodes[nextNode++])
  }
  /**
   * Gegenüberstellung `g` in Lektion `L` (an Stelle `idx`): Jeder ihrer Sätze ist ein Lern- oder Übungssatz oder eine
   * Abwandlung, eingeführt in einer Lektion davor oder in dieser bis zum Teil der Karte (sie kommt, wenn beide Seiten
   * bekannt sind). Zur Wahl stehen verschiedene Sätze mit verschiedener Übersetzung; beim Umformen ist der Zielsatz ein
   * Satz zum Bauen und ein anderer als der Ausgangssatz.
   */
  const checkContrastPath = (entry: { g: GrammarPoint; file: string }, g: string, L: Lesson, idx: number) => {
    const where = `${entry.file} ${g}`
    const parts = partsOf(L)
    const at = Math.max(0, parts.findIndex((p) => p.grammar.includes(g)))
    const here = new Set(parts.slice(0, at + 1).flatMap((p) => [...introducedSentencesOf(p), ...p.variants]))
    for (const [label, id] of contrastSentences(entry.g.contrast)) {
      if (!sentences.has(id)) {
        c.one(where, `${label}: Satz „${id}“ gibt es nicht`)
        continue
      }
      const before = sentenceIntro.get(id) ?? variantIntro.get(id)
      if (!here.has(id) && (before === undefined || before >= idx))
        c.one(where, `${label}: Satz „${id}“ ist bis zum Teil der Karte (${L.id}${L.parts ? ` Teil ${at + 1}` : ''}) nicht eingeführt`)
    }
    // Fehler in der Form meldet checkGrammarForm; dann nichts weiter
    if (checkContrastForm(entry.g.contrast).length) return
    const s = (id: unknown) => (typeof id === 'string' ? sentences.get(id)?.s : undefined)
    const contrast = entry.g.contrast!
    const sides = contrast.sides.map((x) => s(x.sentence)?.zh)
    if (new Set(sides).size < sides.length) c.one(where, 'contrast.sides: zwei Seiten zeigen denselben Satz')
    contrast.choose.forEach((q, i) => {
      const all = [q.answer, ...(Array.isArray(q.wrong) ? q.wrong : [])].map(s)
      if (all.some((x) => !x)) return
      if (new Set(all.map((x) => x!.zh)).size < all.length) c.one(where, `contrast.choose[${i}]: zwei Sätze zur Wahl sind gleich`)
      if (new Set(all.map((x) => x!.de)).size < all.length)
        c.one(where, `contrast.choose[${i}]: zwei Sätze zur Wahl haben dieselbe Übersetzung, dann passen beide zur Lage`)
    })
    ;(contrast.reshape ?? []).forEach((r, i) => {
      const from = s(r.from)
      const to = s(r.to)
      if (!from || !to) return
      if (from.zh === to.zh) c.one(where, `contrast.reshape[${i}]: Ausgangs- und Zielsatz sind gleich`)
      if (Array.isArray(to.words) && to.words.length < BUILD_WORDS_MIN)
        c.one(where, `contrast.reshape[${i}]: Zielsatz „${r.to}“ hat weniger als ${BUILD_WORDS_MIN} Wörter, es gäbe nichts zu bauen`)
    })
  }
  path.forEach(({ lesson: L, level, file, unit }, idx) => {
    nodesUpTo(idx)
    if (!unitWriting.has(unit)) unitWriting.set(unit, { level, written: new Set(), before: new Set(writtenChars) })
    if (L.kind === 'neu') newSinceTraining++
    else newSinceTraining = 0
    const where = `${file} ${L.id}`
    const extra = L.extra ?? []
    const knownBeforeLesson = new Set(known)
    // neue Wörter
    for (const k of L.words) {
      const lvl = levelOf.get(k)
      if (lvl === undefined) c.one(where, `Wort „${k}“ steht in keiner Wortliste`)
      else if (lvl === 'extra') c.one(where, `„${k}“ ist ein Zusatzwort – unter extra eintragen`)
      else if (lvl !== level) c.one(where, `„${k}“ ist HSK ${lvl} – in einer HSK-${level}-Lektion unter extra eintragen`)
    }
    for (const k of extra) {
      const lvl = levelOf.get(k)
      if (lvl === undefined) c.one(where, `Zusatzwort „${k}“ steht weder in einer Wortliste noch in extra-words.json`)
      else if (lvl === level) c.one(where, `„${k}“ ist HSK ${level} – unter words eintragen`)
    }
    for (const k of newWordsOf(L)) {
      const before = wordIntro.get(k)
      if (before) c.one(where, `„${k}“ wird schon in ${before} eingeführt`)
      else wordIntro.set(k, L.id)
      known.add(k)
    }
    // Zusatzwortschatz: Grenze je Lektion; Summen je Stufe stehen unten
    const use = extraUse.get(level) ?? { words: new Set<string>(), places: new Set<string>() }
    extraUse.set(level, use)
    const counted: string[] = []
    for (const k of extra) {
      const lvl = levelOf.get(k)
      const kind = kindOf.get(k)
      if ((typeof lvl === 'number' && lvl > level) || kind === 'wort') counted.push(k)
      else if (kind === 'ort' || kind === 'sprache') use.places.add(k)
    }
    for (const k of counted) use.words.add(k)
    const exception = lessonLimits.get(L.id)
    if (exception) {
      exceptionUsed.add(L.id)
      if (counted.length <= EXTRA_PER_LESSON) c.one(exception.where, `Ausnahme für ${L.id} ist nicht nötig (${counted.length} vorgezogene oder Zusatzwörter)`)
    }
    const limit = exception?.limit ?? EXTRA_PER_LESSON
    if (counted.length > limit)
      c.one(where, `${counted.length} vorgezogene oder Zusatzwörter, erlaubt sind ${limit} je Lektion: ${counted.join(', ')}`)
    // Art der Lektion
    const hasNew = newWordsOf(L).length + L.grammar.length + L.sentences.length + L.practice.length > 0
    if (L.kind === 'neu' && !newWordsOf(L).length && !L.sentences.length && !L.practice.length) c.one(where, 'neue Lektion ohne neue Wörter oder Sätze')
    if (L.kind !== 'neu' && hasNew) c.one(where, `${L.kind}: keine neuen Wörter, Grammatik oder Sätze – nur review`)
    if (L.kind === 'wiederholung' && !L.review.length) c.one(where, 'wiederholung: review nennt keine Sätze')
    // Abschlusstest: Aufgaben im HSK-Format aus content/hskN/exam.json (src/lib/exam.ts), am Ende der Stufe, einmal je
    // Stufe; die Aufgabensätze prüft checkExam mit allem bis hierhin Gelernten. In einer Stufe in zwei Teilen (ab HSK 5)
    // ist der Test in Teil 1 der Zwischentest: am Ende von Teil 1, mit den Sätzen `teil: 1` und den Wörtern bis dorthin
    const mid = L.kind === 'test' && path[idx].teil === 1
    if (mid) {
      if (L.review.length || L.parts || L.drills)
        c.one(where, 'test: der Zwischentest hat eigene Aufgaben (content/hskN/exam.json, teil 1) – review leer, ohne parts und drills')
      if (path.slice(idx + 1).some((e) => e.level === level && e.teil === 1))
        c.one(where, `test: der Zwischentest steht am Ende von Teil 1 von HSK ${level}, danach keine Lektion von Teil 1`)
      if (midLevels.has(level)) c.one(where, `test: HSK ${level} hat schon einen Zwischentest`)
      else {
        midLevels.add(level)
        const knownNow = new Set(known)
        const writtenNow = new Set(writtenChars)
        checkExam(
          level,
          (k) => knownNow.has(formBase(k)),
          (ch) => writtenNow.has(ch),
          1,
        )
      }
    } else if (L.kind === 'test') {
      if (L.review.length || L.parts || L.drills)
        c.one(where, 'test: der Abschlusstest hat eigene Aufgaben (content/hskN/exam.json) – review leer, ohne parts und drills')
      if (path.slice(idx + 1).some((e) => e.level === level)) c.one(where, `test: der Abschlusstest steht am Ende von HSK ${level}, danach keine Lektion der Stufe`)
      if (examLevels.has(level)) c.one(where, `test: HSK ${level} hat schon einen Abschlusstest`)
      else {
        examLevels.add(level)
        const knownNow = new Set(known)
        const writtenNow = new Set(writtenChars)
        checkExam(
          level,
          (k) => knownNow.has(formBase(k)),
          (ch) => writtenNow.has(ch),
        )
      }
    }
    // eingeführte Sätze: nur gelernte Wörter
    for (const id of introducedSentencesOf(L)) {
      const entry = sentences.get(id)
      if (!entry) {
        c.one(where, `Satz „${id}“ gibt es nicht`)
        continue
      }
      const before = sentenceIntro.get(id)
      if (before !== undefined) c.one(where, `Satz „${id}“ wird schon in ${path[before].lesson.id} eingeführt`)
      else sentenceIntro.set(id, idx)
      if (Array.isArray(entry.s.words)) c.add(`${where} ${id}`, checkOnlyKnownWords(entry.s.words, known, formBase))
      if (entry.s.of !== undefined) c.one(`${where} ${id}`, `Lern- und Übungssätze haben kein of („${String(entry.s.of)}“): of nur bei Abwandlungen (variants)`)
    }
    // Abwandlungen (variants): je eine an einem Lern- oder Übungssatz dieser Lektion (of), dessen Muster sie mit anderen
    // Wörtern oder anders gebaut wiederholt. Sie kommt in ihrem Teil einmal dran und danach im Wechsel mit ihrem Satz
    // (src/lib/lesson/setup.ts, variantRotation); in der Lernkartei zählt sie für ihn. Darum: nur gelernte Wörter, ein
    // echter Satz zum Bauen, eigene deutsche Übersetzung (gilt für alle Sätze, siehe oben)
    const own = new Set(introducedSentencesOf(L))
    for (const id of L.variants ?? []) {
      const entry = sentences.get(id)
      if (!entry) {
        c.one(where, `Abwandlung „${id}“ gibt es nicht`)
        continue
      }
      const vw = `${where} ${id}`
      if (own.has(id) || L.review.includes(id)) c.one(where, `„${id}“ steht unter variants und zugleich unter sentences, practice oder review`)
      const before = variantIntro.get(id)
      if (before !== undefined) c.one(where, `Abwandlung „${id}“ steht schon in ${path[before].lesson.id}`)
      else variantIntro.set(id, idx)
      const base = entry.s.of
      if (base === undefined) c.one(vw, 'Abwandlung ohne of: Zu welchem Lern- oder Übungssatz dieser Lektion gehört sie?')
      else if (typeof base === 'string' && !own.has(base)) c.one(vw, `of „${base}“ ist kein Lern- oder Übungssatz dieser Lektion (sentences oder practice)`)
      if (Array.isArray(entry.s.words)) {
        c.add(vw, checkOnlyKnownWords(entry.s.words, known, formBase))
        if (entry.s.words.length < BUILD_WORDS_MIN) c.one(vw, `Abwandlung hat weniger als ${BUILD_WORDS_MIN} Wörter – beim Satzbau gäbe es nichts zu bauen`)
        const baseWords = typeof base === 'string' ? sentences.get(base)?.s.words : undefined
        if (typeof base === 'string' && Array.isArray(baseWords))
          c.add(vw, checkVariantKeepsWord({ id, words: entry.s.words.map(formBase) }, { id: base, words: baseWords.map(formBase) }, new Set(newWordsOf(L).map(formBase))))
      }
    }
    // Bunte Sätze (fresh): frei gemischt aus allem, was man bis zu ihrem Teil gelernt hat. Sie kommen im Teil, wenn Zeit
    // bleibt, und später beim Wiederholen an Stelle anderer Sätze mit ihren Wörtern (kinIndex in src/lib/content.ts);
    // eine eigene Karte haben sie nicht. Darum: nur gelernte Wörter, kein of, nirgends sonst eingetragen; dass sie echte
    // neue Sätze sind, prüft checkFresh am Ende über den ganzen Kurs
    for (const id of L.fresh ?? []) {
      const entry = sentences.get(id)
      if (!entry) {
        c.one(where, `bunter Satz „${id}“ gibt es nicht`)
        continue
      }
      const fw = `${where} ${id}`
      if (own.has(id) || L.review.includes(id) || (L.variants ?? []).includes(id)) c.one(where, `„${id}“ steht unter fresh und zugleich unter sentences, practice, review oder variants`)
      const before = freshIntro.get(id) ?? variantIntro.get(id) ?? sentenceIntro.get(id)
      if (before !== undefined) c.one(where, `bunter Satz „${id}“ steht schon in ${path[before].lesson.id}`)
      else freshIntro.set(id, idx)
      if (entry.s.of !== undefined) c.one(fw, `bunte Sätze haben kein of („${String(entry.s.of)}“): sie zählen für keinen Satz`)
      if (Array.isArray(entry.s.words)) c.add(fw, checkOnlyKnownWords(entry.s.words, known, formBase))
      if (L.kind !== 'neu') c.one(where, `${L.kind}: bunte Sätze nur in neuen Lektionen`)
    }
    // Grammatik
    for (const g of L.grammar) {
      const entry = grammar.get(g)
      if (!entry) {
        c.one(where, `Grammatikpunkt „${g}“ gibt es nicht`)
        continue
      }
      const before = grammarIntro.get(g)
      if (before !== undefined) c.one(where, `Grammatikpunkt „${g}“ wird schon in ${path[before].lesson.id} eingeführt`)
      else grammarIntro.set(g, idx)
      for (const ex of Array.isArray(entry.g.examples) ? entry.g.examples : []) {
        const at = sentenceIntro.get(ex)
        if (!sentences.has(ex)) c.one(`${entry.file} ${g}`, `Beispielsatz „${ex}“ gibt es nicht`)
        else if (sentences.get(ex)!.s.of !== undefined) c.one(`${entry.file} ${g}`, `Beispielsatz „${ex}“ ist eine Abwandlung: Beispiele sind Lernsätze`)
        else if (at === undefined || at > idx) c.one(`${entry.file} ${g}`, `Beispielsatz „${ex}“ ist in ${L.id} noch nicht eingeführt`)
      }
      if (contrastCard(entry.g)) checkContrastPath(entry, g, L, idx)
    }
    // Nach jeder Grammatikerklärung baut man Sätze mit genau dieser Regel, je Teil der Lektion (Ablauf in
    // src/lib/lesson/plan.ts)
    const examplesOf = (g: string) => {
      const ex = grammar.get(g)?.g.examples
      return Array.isArray(ex) ? ex : undefined
    }
    if (L.kind === 'neu') {
      partsOf(L).forEach((part, i) => {
        const unit = L.parts ? 'dieses Teils' : 'dieser Lektion'
        for (const { grammar: g, sentences: own } of sentencesByGrammar(part, examplesOf).groups) {
          const entry = grammar.get(g)
          if (entry && !readingCard(entry.g) && !contrastCard(entry.g) && own.length < GRAMMAR_OWN_SENTENCES_MIN)
            c.one(
              where,
              `${L.parts ? `Teil ${i + 1}: ` : ''}Grammatikpunkt „${g}“ hat ${own.length} eigene Lernsätze, nötig sind ${GRAMMAR_OWN_SENTENCES_MIN}: Lernsätze ${unit} unter seinen examples eintragen (ein Satz zählt beim letzten Grammatikpunkt ${L.parts ? 'des Teils' : 'der Lektion'}, der ihn nennt)`,
            )
        }
      })
    }
    // Teile: zerlegen die Listen der Lektion; Sätze und Lücken nutzen nur Wörter bis zu ihrem Teil, und kein Satz kommt
    // vor dem Teil, der seine Grammatik erklärt
    const partLists = checkPartLists(L)
    c.add(where, partLists)
    // Wie viel Neues ein Teil bringt (auch ohne parts: dann ist die ganze Lektion ein Teil)
    if (!partLists.length && !input.skipPartRules) {
      const wordsOf = (id: string) => {
        const sw = sentences.get(id)?.s.words
        return Array.isArray(sw) ? sw : undefined
      }
      const isRule = (g: string) => {
        const entry = grammar.get(g)
        return !entry || (!readingCard(entry.g) && !contrastCard(entry.g))
      }
      c.add(where, checkParts(L, partsOf(L), wordsOf, examplesOf, isRule))
      c.add(where, checkLessonSize(L, partsOf(L).length, level))
    }
    if (L.parts && !partLists.length) {
      const parts = partsOf(L)
      const wordPart = new Map<string, number>()
      const grammarPart = new Map<string, number>()
      const sentencePart = new Map<string, number>()
      parts.forEach((part, i) => {
        for (const k of newWordsOf(part)) wordPart.set(k, i)
        for (const g of part.grammar) grammarPart.set(g, i)
        for (const id of introducedSentencesOf(part)) sentencePart.set(id, i)
      })
      const partKnown = new Set(knownBeforeLesson)
      parts.forEach((part, i) => {
        const pw = `${where} Teil ${i + 1}`
        for (const k of newWordsOf(part)) partKnown.add(k)
        const later = (k: string) => !partKnown.has(formBase(k)) && wordPart.has(formBase(k))
        for (const id of introducedSentencesOf(part)) {
          const sw = sentences.get(id)?.s.words
          for (const k of new Set(Array.isArray(sw) ? sw : []))
            if (later(k)) c.one(pw, `Satz „${id}“ nutzt „${k}“, das erst in Teil ${wordPart.get(formBase(k))! + 1} eingeführt wird`)
          for (const [g, at] of grammarPart)
            if (at > i && examplesOf(g)?.includes(id)) c.one(pw, `Satz „${id}“ ist Beispiel für „${g}“, der erst in Teil ${at + 1} erklärt wird`)
        }
        for (const d of part.drills)
          for (const k of d.wrong) if (later(k)) c.one(pw, `Lücke in „${d.s}“: Ablenker „${k}“ wird erst in Teil ${wordPart.get(formBase(k))! + 1} eingeführt`)
        // bunte Sätze: nur Wörter bis zu ihrem Teil
        for (const id of part.fresh) {
          const sw = sentences.get(id)?.s.words
          for (const k of new Set(Array.isArray(sw) ? sw : []))
            if (later(k)) c.one(pw, `bunter Satz „${id}“ nutzt „${k}“, das erst in Teil ${wordPart.get(formBase(k))! + 1} eingeführt wird`)
        }
        // Abwandlungen: nur Wörter bis zu ihrem Teil, und erst ab dem Teil ihres Satzes (sie wandeln ihn ab)
        for (const id of part.variants) {
          const s = sentences.get(id)?.s
          for (const k of new Set(Array.isArray(s?.words) ? s.words : []))
            if (later(k)) c.one(pw, `Abwandlung „${id}“ nutzt „${k}“, das erst in Teil ${wordPart.get(formBase(k))! + 1} eingeführt wird`)
          const at = typeof s?.of === 'string' ? sentencePart.get(s.of) : undefined
          if (at !== undefined && at > i) c.one(pw, `Abwandlung „${id}“ kommt vor ihrem Satz „${s!.of}“ (Teil ${at + 1})`)
        }
      })
    }
    // Wiederholung: nur früher Eingeführtes
    for (const id of L.review) {
      if (!sentences.has(id)) c.one(where, `review: Satz „${id}“ gibt es nicht`)
      else if (freshIntro.has(id)) c.one(where, `review: „${id}“ ist ein bunter Satz – er hat keine Karte und kommt beim Wiederholen von selbst`)
      else if (sentences.get(id)!.s.of !== undefined)
        c.one(where, `review: „${id}“ ist eine Abwandlung – sie kommt mit ihrem Satz „${String(sentences.get(id)!.s.of)}“ von selbst wieder, review nennt den Satz`)
      else {
        const at = sentenceIntro.get(id)
        if (at === undefined || at >= idx) c.one(where, `review: Satz „${id}“ wird erst später eingeführt`)
      }
    }
    for (const k of L.write ?? []) if (!known.has(k)) c.one(where, `write: „${k}“ ist bis hierhin nicht gelernt`)
    for (const k of L.write ?? [])
      for (const ch of k.split('|')[0]) {
        writtenChars.add(ch)
        unitWriting.get(unit)!.written.add(ch)
      }
    // Lücken
    const usable = new Set([...introducedSentencesOf(L), ...L.review])
    ;(L.drills ?? []).forEach((d: Drill, i) => {
      const dw = `${where} drills[${i}]`
      const s = sentences.get(d.s)?.s
      if (s?.of !== undefined) return c.one(dw, `„${d.s}“ ist eine Abwandlung: Lücken nur in Lern-, Übungs- und Wiederholungssätzen`)
      if (!usable.has(d.s) || !s) return c.one(dw, `Satz „${d.s}“ gehört nicht zu dieser Lektion (sentences, practice oder review)`)
      const right = Array.isArray(s.words) ? s.words[d.gap] : undefined
      if (!right) return c.one(dw, `gap ${d.gap} liegt außerhalb des Satzes`)
      for (const k of d.wrong) {
        if (!words.has(k)) c.one(dw, `Ablenker „${k}“ steht in keiner Wortliste`)
        else if (k === right || words.get(k)!.s === words.get(right)?.s) c.one(dw, `Ablenker „${k}“ ist das richtige Wort`)
        else if (!known.has(k)) c.one(dw, `Ablenker „${k}“ ist bis hierhin nicht gelernt`)
      }
    })
    // Prüfvermerk
    if (L.reviewed === undefined) {
      unreviewed++
      firstUnreviewed ||= L.id
    } else if (!checkReviewed(L.reviewed, today).length) {
      for (const g of L.grammar) if (grammar.get(g) && !grammar.get(g)!.reviewed) c.one(where, `geprüfte Lektion nutzt ungeprüften Grammatikpunkt „${g}“`)
      const usesExtra = [...extra, ...introducedSentencesOf(L).flatMap((id) => sentences.get(id)?.s.words ?? [])].some((k) => levelOf.get(k) === 'extra')
      if (usesExtra && !extraReviewed) c.one(where, 'geprüfte Lektion nutzt Zusatzwörter, extra-words.json hat aber keinen gültigen Prüfvermerk')
    }
  })

  nodesUpTo(Number.POSITIVE_INFINITY)
  for (const lv of levels) {
    if (!lv.exam || examLevels.has(lv.level)) continue
    // Stufe in zwei Teilen, die erst Teil 1 mit seinem Zwischentest hat: noch keine Sätze für den Abschlusstest nötig
    const data = lv.exam.data
    const finalSets = isObj(data) && Object.values(data).some((v) => Array.isArray(v) && v.some((x) => isObj(x) && x.teil === undefined))
    if (midLevels.has(lv.level) && !finalSets) {
      checkExam(lv.level, () => false, () => false, undefined, true)
      continue
    }
    // ohne Abschlusstest im Pfad: Form trotzdem prüfen, Wörter bis zur Stufe
    notes.push(`${lv.exam.file}: HSK ${lv.level} hat keinen Abschlusstest (Lektion mit kind „test“), die Aufgaben erscheinen nirgends`)
    checkExam(
      lv.level,
      (k) => {
        const l = levelOf.get(k)
        return typeof l === 'number' && l <= lv.level
      },
      (ch) => writtenChars.has(ch),
    )
  }
  for (const level of examLevels)
    if (!levels.find((x) => x.level === level)?.exam) notes.push(`HSK ${level}: Abschlusstest ohne Aufgaben (content/hsk${level}/exam.json fehlt)`)
  // Sätze für einen Zwischentest (teil 1), den der Pfad nicht hat: nur in einer Stufe in zwei Teilen, sonst erscheinen sie nie
  for (const lv of levels) {
    if (!lv.exam || midLevels.has(lv.level) || !isObj(lv.exam.data)) continue
    const data = lv.exam.data
    const midSets = Object.values(data).some((v) => Array.isArray(v) && v.some((x) => isObj(x) && x.teil === 1))
    if (!midSets) continue
    const split = path.some((e) => e.level === lv.level && e.teil)
    if (!split) c.one(lv.exam.file, `Sätze mit teil 1 (Zwischentest), HSK ${lv.level} ist aber nicht in Teile gegliedert (Unit.teil)`)
    else {
      notes.push(`${lv.exam.file}: HSK ${lv.level} hat keinen Zwischentest (Lektion mit kind „test“ in Teil 1), die Sätze mit teil 1 erscheinen nirgends`)
      const teil1 = new Set(path.filter((e) => e.level === lv.level && e.teil === 1).flatMap((e) => newWordsOf(e.lesson)))
      checkExam(
        lv.level,
        (k) => {
          const l = levelOf.get(k)
          return (typeof l === 'number' && l < lv.level) || teil1.has(k)
        },
        (ch) => writtenChars.has(ch),
        1,
      )
    }
  }
  for (const [id, text] of texts)
    if (!text.usedBy) c.one(`${text.file} ${id}`, `steht nicht im Pfad: in lessons.json einen Eintrag mit kind „${text.kind}“ und id „${id}“ anlegen`)
  if (unreviewedNodes.length) {
    const n = unreviewedNodes.length
    const ids = unreviewedNodes.slice(0, 5).join(', ') + (n > 5 ? ` und ${n - 5} weitere` : '')
    notes.push(`${n} ${n === 1 ? 'Training, Geschichte, Gespräch oder Podcast' : 'Trainings, Geschichten, Gespräche oder Podcasts'} ohne Prüfvermerk: ${ids}`)
  }

  // Bausteine: je Stufe, mit den Einheiten der Stufe und dem, was sie schreiben lassen
  let bausteinCount = 0
  for (const lv of levels) {
    if (!lv.bausteine) continue
    const { file, data } = lv.bausteine
    if (!input.zerlegung) {
      c.one(file, 'Bausteine brauchen die Zerlegungsdaten (scripts/content/data/zerlegung.json)')
      continue
    }
    const units = new Map([...unitWriting].filter(([, u]) => u.level === lv.level))
    const report = checkBausteine(file, data, lv.level, { units, zerlegung: input.zerlegung, today })
    c.problems.push(...report.problems) // tragen schon Datei und Baustein
    bausteinCount += report.count
  }

  // bunte Sätze: echte neue Sätze, kein bekannter Satz mit ein, zwei anderen Wörtern (fresh-rules.ts)
  const withWords = [...sentences.values()].flatMap(({ s }) => (typeof s.id === 'string' && Array.isArray(s.words) ? [{ id: s.id, words: s.words.map(String) }] : []))
  c.add(
    'bunte Sätze',
    checkFresh(
      withWords.filter((s) => freshIntro.has(s.id)),
      withWords,
    ),
  )
  for (const [id, { file, s }] of sentences) {
    if (sentenceIntro.has(id) || variantIntro.has(id) || freshIntro.has(id)) continue
    if (s.of !== undefined) c.one(`${file} ${id}`, `Abwandlung steht in keiner Lektion unter variants (in der Lektion von „${String(s.of)}“ eintragen)`)
    else c.one(`${file} ${id}`, 'Satz wird in keiner Lektion eingeführt (sentences oder practice)')
  }
  for (const [id, { file }] of grammar) if (!grammarIntro.has(id)) c.one(`${file} ${id}`, 'Grammatikpunkt wird in keiner Lektion eingeführt')
  // Verweise auf Lektionen in den Grammatiktexten nur als Platzhalter {lektion:<Grammatik-ID>} (LESSON_REF): Die Nummern
  // verschieben sich, sobald eine Lektion eingeschoben wird, und feste Zahlen würden still falsch
  for (const [id, { g, file }] of grammar) c.add(
      `${file} ${id}`,
      checkLessonRefs(
        grammarTexts(g),
        (x) => grammarIntro.has(x),
        (x) => {
          const t = grammar.get(x)?.g
          return t && typeof t.title === 'string' ? { title: t.title, patterns: Array.isArray(t.patterns) ? t.patterns : [] } : undefined
        },
      ),
    )

  if (unreviewed) notes.push(`${unreviewed} Lektion${unreviewed === 1 ? '' : 'en'} ohne Prüfvermerk, ab ${firstUnreviewed} erscheint nichts in der App`)
  for (const lv of levels) {
    if (!lv.lessons) continue
    const all = [...hsk.values()].filter((h) => h.level === lv.level).length
    const done = [...wordIntro.keys()].filter((k) => levelOf.get(k) === lv.level).length
    notes.push(`HSK ${lv.level}: ${done} von ${all} Wörtern in Lektionen eingeführt`)
    const use = extraUse.get(lv.level) ?? { words: new Set<string>(), places: new Set<string>() }
    const max = Math.floor(all * EXTRA_SHARE)
    if (use.words.size > max)
      c.one(lv.lessons.file, `HSK ${lv.level}: ${use.words.size} vorgezogene oder Zusatzwörter, erlaubt sind ${max} (${EXTRA_SHARE * 100} % der Wortliste)`)
    if (use.places.size > PLACES_PER_LEVEL)
      c.one(lv.lessons.file, `HSK ${lv.level}: ${use.places.size} Länder, Städte und Sprachen, erlaubt sind ${PLACES_PER_LEVEL}`)
    notes.push(
      `HSK ${lv.level}: Zusatzwortschatz ${use.words.size} von ${max}, Länder, Städte und Sprachen ${use.places.size} von ${PLACES_PER_LEVEL}`,
    )
  }
  for (const [id, { where }] of lessonLimits) if (!exceptionUsed.has(id)) c.one(where, `Lektion „${id}“ gibt es nicht`)

  const counted = (n: number, one: string, many: string) => (n ? `, ${n} ${n === 1 ? one : many}` : '')
  const textCount = (kind: TextKind) => [...texts.values()].filter((t) => t.kind === kind).length
  const summary =
    `${path.length} Lektionen in ${unitCount} Einheiten, ${sentences.size} Sätze, ${grammar.size} Grammatikpunkte` +
    (input.extra ? `, ${extraCount} Zusatzwörter` : '') +
    counted(nodes.filter((n) => n.node.kind === 'training').length, 'Training', 'Trainings') +
    counted(textCount('geschichte'), 'Geschichte', 'Geschichten') +
    counted(textCount('gespraech'), 'Gespräch', 'Gespräche') +
    counted(textCount('podcast'), 'Podcast', 'Podcasts') +
    counted(examSets, 'Aufgabensatz für den Abschlusstest', 'Aufgabensätze für den Abschlusstest') +
    counted(bausteinCount, 'Baustein', 'Bausteine')
  return { problems: c.problems, notes, summary }
}
