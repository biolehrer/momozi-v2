// Prüfregeln für die Lerninhalte. Jede Regel gibt eine Liste von Problemen zurück (leer = in Ordnung).
// Die Regeln sind bewusst einzeln und ohne Dateizugriff geschrieben: scripts/check-content.ts wendet sie auf die
// Dateien an, scripts/content/rules.test.ts prüft, dass sie Fehler wirklich finden.
//
// Heute angewendet: HSK-Wortlisten, Wörterbuch (nur Format), Herkunftsdatei.
// Schon vorbereitet für Lektionen, Grammatik und Sätze (Datenmodell noch offen): checkPinyin für Sätze,
// checkBreakdown, checkOnlyKnownWords, missingAudio, checkReviewed.

import { normalizeNumeric, splitNumeric } from '../../src/lib/pinyin/pinyin.ts'
import { wordKey, type DictEntry, type Word, type WordList, type WordListInfo } from '../../src/lib/types.ts'
import { SYLLABLES } from '../../src/lib/pinyin/syllables.ts'
import { WordsWithForms } from '../../src/lib/word-forms.ts'

export type Problems = string[]

/** Lesungen je Zeichen: Zeichen -> Silben in einheitlicher Zahlenschreibweise ("hao3", "lv4", "ma5") */
export type Readings = Map<string, Set<string>>

/**
 * Bekannte Lesungen je Zeichen aus dem Wörterbuch ableiten (nur Einträge, bei denen Zeichen und Silben 1:1
 * zusammenpassen). Das Wörterbuch ist selbst ungeprüft: Die Lesungen taugen als Plausibilitätsnetz gegen
 * Tippfehler und vertauschte Silben, nicht als Beweis, dass eine Lesung stimmt.
 */
export function buildReadings(dict: readonly DictEntry[]): Readings {
  const readings: Readings = new Map()
  for (const [s, n] of dict) {
    const chars = [...s]
    const syls = splitNumeric(normalizeNumeric(n))
    if (chars.length !== syls.length) continue
    chars.forEach((ch, i) => {
      let set = readings.get(ch)
      if (!set) readings.set(ch, (set = new Set()))
      set.add(syls[i])
    })
  }
  return readings
}

export const isHan = (ch: string) => /\p{Script=Han}/u.test(ch)

/** Satzzeichen, Symbole und Leerraum: werden nicht gelesen, haben also keine Silbe */
const SILENT = /[\s\p{P}\p{S}]/u

/** Erhua-„r“ als eigene Silbe (gehört zu 儿) */
const isErhua = (syl: string) => /^r[05]?$/i.test(syl)

/** Zeichen ohne eigenen Ton in der Lesung: Tonänderung nach Kontext (一, 不) */
const SANDHI = new Set(['一', '不'])

/**
 * Passt das Pinyin (Zahlenschreibweise) zu den Zeichen? Für Wörter und Sätze.
 * - jede Silbe ist eine echte Pinyin-Silbe mit Ton 1–5
 * - genau eine Silbe je Zeichen (Satzzeichen zählen nicht; Erhua-„r“ gehört zu 儿)
 * - die Lesung ist für dieses Zeichen belegt (`readings`), der Ton ebenso – außer neutraler Ton und 一/不
 * - `exceptions`: von Hand geprüfte Lesungen, die im Wörterbuch fehlen, Schlüssel "踏|ta1"
 */
export function checkPinyin(
  hanzi: string,
  numeric: string,
  readings: Readings,
  exceptions: ReadonlySet<string> = new Set(),
): Problems {
  const problems: Problems = []
  const chars = [...hanzi].filter((ch) => !SILENT.test(ch))
  // Tokens ohne Buchstaben (z. B. "，" oder "?") sind Satzzeichen
  const syls = splitNumeric(numeric).filter((t) => /\p{L}/u.test(t))

  for (const ch of chars) if (!isHan(ch)) problems.push(`„${ch}“ ist kein chinesisches Schriftzeichen`)

  const norm: string[] = []
  for (const raw of syls) {
    const syl = raw.toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v')
    if (isErhua(syl)) {
      norm.push('r5')
      continue
    }
    const m = syl.match(/^([a-z]+)([1-5])$/)
    if (!m) problems.push(`Silbe „${raw}“: kein Ton (1–5) oder unerlaubte Zeichen`)
    else if (!SYLLABLES.has(m[1])) problems.push(`Silbe „${raw}“ gibt es im Pinyin nicht`)
    norm.push(m ? syl : '')
  }

  if (chars.length !== norm.length) {
    problems.push(`${chars.length} Zeichen, aber ${norm.length} Silben`)
    return problems
  }

  chars.forEach((ch, i) => {
    const syl = norm[i]
    if (!syl || !isHan(ch)) return
    if (syl === 'r5') {
      if (ch !== '儿') problems.push(`Erhua-„r“ steht bei „${ch}“ statt bei 儿`)
      return
    }
    if (exceptions.has(`${ch}|${syl}`)) return
    const known = readings.get(ch)
    const base = syl.slice(0, -1)
    const knownList = known ? [...known].join(', ') : '–'
    if (!known || ![...known].some((k) => k.slice(0, -1) === base)) {
      problems.push(`„${ch}“ wird hier ${syl} gelesen, belegt sind nur: ${knownList}`)
    } else if (!syl.endsWith('5') && !SANDHI.has(ch) && !known.has(syl)) {
      problems.push(`„${ch}“ mit Ton ${syl.slice(-1)} (${syl}) ist nicht belegt, belegt sind: ${knownList}`)
    }
  })
  return problems
}

const BRACKETS: [string, string][] = [
  ['(', ')'],
  ['（', '）'],
  ['[', ']'],
  ['„', '“'],
]

/** Deutscher Text (Bedeutung, Übersetzung, Erklärung): nicht leer, sauberer Leerraum, Klammern geschlossen */
export function checkGermanText(label: string, text: unknown, required = true): Problems {
  if (text === undefined || text === '') return required ? [`${label} fehlt`] : []
  if (typeof text !== 'string') return [`${label} ist kein Text`]
  const problems: Problems = []
  if (!text.trim()) problems.push(`${label} ist leer`)
  if (text !== text.trim()) problems.push(`${label}: Leerzeichen am Anfang oder Ende`)
  if (/ {2}|\t|\n/.test(text)) problems.push(`${label}: doppelte Leerzeichen oder Zeilenumbruch`)
  for (const [open, close] of BRACKETS) {
    let depth = 0
    for (const ch of text) {
      if (ch === open) depth++
      else if (ch === close && --depth < 0) break
    }
    if (depth !== 0) problems.push(`${label}: Klammer ${open} … ${close} nicht geschlossen`)
  }
  return problems
}

const WORD_FIELDS = new Set(['s', 'n', 'm', 'x', 'h', 'a'])

/** Ein Wort der HSK-Listen (Form siehe src/lib/types.ts) */
export function checkWord(w: Word, readings: Readings, exceptions?: ReadonlySet<string>): Problems {
  const problems: Problems = []
  for (const k of Object.keys(w)) if (!WORD_FIELDS.has(k)) problems.push(`unbekanntes Feld „${k}“`)
  if (typeof w.s !== 'string' || !w.s) return [...problems, 'Zeichen (s) fehlen']
  if (typeof w.n !== 'string' || !w.n.trim()) return [...problems, 'Pinyin (n) fehlt']
  if (w.n !== w.n.trim() || / {2}/.test(w.n)) problems.push('Pinyin (n): überzählige Leerzeichen')
  if ([...w.s].some((ch) => SILENT.test(ch))) problems.push('Zeichen (s) enthalten Leer- oder Satzzeichen')
  problems.push(...checkPinyin(w.s, w.n, readings, exceptions))
  problems.push(...checkGermanText('Bedeutung (m)', w.m))
  problems.push(...checkGermanText('weitere Bedeutungen (x)', w.x, false))
  if (w.h !== undefined) {
    if (w.h !== 1) problems.push('h darf nur 1 sein')
    else if (!w.x) problems.push('h = 1 (von Hand sortiert), aber keine weiteren Bedeutungen (x)')
  }
  if (w.a !== undefined) {
    if (!Array.isArray(w.a) || !w.a.length) problems.push('a (weitere Lesungen) ist keine nicht-leere Liste')
    else {
      const seen = new Set([normalizeNumeric(w.n)])
      for (const alt of w.a) {
        if (typeof alt !== 'string') {
          problems.push('a enthält etwas anderes als Text')
          continue
        }
        const key = normalizeNumeric(alt)
        if (seen.has(key)) problems.push(`weitere Lesung „${alt}“ ist doppelt oder gleich der Hauptlesung`)
        seen.add(key)
        for (const p of checkPinyin(w.s, alt, readings, exceptions)) problems.push(`weitere Lesung „${alt}“: ${p}`)
      }
    }
  }
  return problems
}

/** Alle HSK-Wortlisten zusammen: Form jeder Liste, Übereinstimmung mit index.json, keine doppelten Wörter */
export function checkWordLists(
  lists: { file: string; list: WordList }[],
  index: WordListInfo[],
  readings: Readings,
  exceptions?: ReadonlySet<string>,
): Problems {
  const problems: Problems = []
  const where = new Map<string, string>()
  for (const { file, list } of lists) {
    const id = file.replace(/\.json$/, '')
    if (list.id !== id) problems.push(`${file}: id „${list.id}“ passt nicht zum Dateinamen`)
    if (list.verified !== true) problems.push(`${file}: Prüfvermerk fehlt (verified: true)`)
    if (list.level !== Number(id.replace(/\D/g, ''))) problems.push(`${file}: level ${list.level} passt nicht zum Dateinamen`)
    if (!Array.isArray(list.words) || !list.words.length) {
      problems.push(`${file}: keine Wörter`)
      continue
    }
    list.words.forEach((w, i) => {
      const label = `${file} #${i + 1} ${w?.s ?? '?'} (${w?.n ?? '?'})`
      for (const p of checkWord(w, readings, exceptions)) problems.push(`${label}: ${p}`)
      if (typeof w?.s !== 'string' || typeof w?.n !== 'string') return
      const key = wordKey(w)
      const before = where.get(key)
      if (before) problems.push(`${label}: doppelt, steht schon in ${before}`)
      else where.set(key, file)
    })
    const info = index.find((x) => x.id === list.id)
    if (!info) problems.push(`${file}: fehlt in index.json`)
    else {
      if (info.count !== list.words.length) problems.push(`index.json: ${info.id} hat ${info.count} Wörter, die Liste ${list.words.length}`)
      if (info.name !== list.name || info.level !== list.level) problems.push(`index.json: Name oder Stufe von ${info.id} weicht von der Liste ab`)
    }
  }
  for (const info of index) {
    if (!lists.some((l) => l.list.id === info.id)) problems.push(`index.json: Liste ${info.id} gibt es nicht`)
  }
  return problems
}

/** Wörterbuch (HanDeDict, ungeprüft): nur die Form, die die App erwartet */
export function checkDictFormat(dict: unknown): Problems {
  if (!Array.isArray(dict)) return ['dict.json ist keine Liste']
  const bad = dict.findIndex((e) => !Array.isArray(e) || e.length !== 3 || e.some((x) => typeof x !== 'string' || !x))
  return bad >= 0 ? [`dict.json: Eintrag ${bad + 1} hat nicht die Form [Zeichen, Pinyin, Bedeutung]`] : []
}

/** Herkunftsdatei: Das Wörterbuch darf nie als geprüft gelten */
export function checkSources(sources: unknown): Problems {
  const s = sources as { momoziCommit?: unknown; verified?: Record<string, unknown> } | null
  const problems: Problems = []
  if (typeof s?.momoziCommit !== 'string' || !/^[0-9a-f]{40}$/.test(s.momoziCommit)) problems.push('sources.json: momoziCommit fehlt')
  if (s?.verified?.['dict.json'] !== false) problems.push('sources.json: dict.json muss als ungeprüft (false) vermerkt sein')
  if (s?.verified?.['words/*.json'] !== true) problems.push('sources.json: Prüfvermerk der HSK-Listen fehlt')
  return problems
}

// --- vorbereitet für Lektionen, Grammatik und Sätze ---

/**
 * Wortzerlegung eines Satzes: Die Wörter (Schlüssel wie wordKey, "你好|ni3 hao3") ergeben zusammen genau die
 * Zeichen des Satzes (ohne Satzzeichen), und jedes Wort steht in den HSK-Listen.
 */
export function checkBreakdown(hanzi: string, keys: readonly string[], words: ReadonlyMap<string, Word>): Problems {
  const problems: Problems = []
  let joined = ''
  for (const key of keys) {
    const w = words.get(key)
    // Verdopplungen und Stücke getrennter Wörter kennt `words` als Formen (src/lib/word-forms.ts)
    const form = words instanceof WordsWithForms ? words.formProblem(key) : undefined
    if (!w) problems.push(form ?? `Wort „${key}“ steht in keiner Wortliste`)
    joined += w ? w.s : key.split('|')[0]
  }
  const plain = [...hanzi].filter((ch) => !SILENT.test(ch)).join('')
  if (joined !== plain) problems.push(`Wortzerlegung „${joined}“ ergibt nicht den Satz „${plain}“`)
  return problems
}

/**
 * Sätze einer Lektion dürfen nur Wörter nutzen, die bis dahin gelernt wurden. Eine Verdopplung oder ein Stück eines
 * getrennten Worts (src/lib/word-forms.ts) ist bekannt, wenn ihr Grundwort es ist (`baseOf`).
 */
export function checkOnlyKnownWords(keys: readonly string[], known: ReadonlySet<string>, baseOf: (key: string) => string = (k) => k): Problems {
  return [...new Set(keys)]
    .filter((k) => !known.has(baseOf(k)))
    .map((k) => (baseOf(k) === k ? `Wort „${k}“ wurde bis hierhin noch nicht gelernt` : `„${k}“: Grundwort „${baseOf(k)}“ wurde bis hierhin noch nicht gelernt`))
}

/** Zu jedem Schlüssel (Wort oder Satz) gibt es eine Aufnahme in der Audiodatenbank (index.json) */
export function missingAudio(keys: readonly string[], index: { words: Record<string, unknown> }): Problems {
  return [...new Set(keys)].filter((k) => !index.words[k]).map((k) => `Audio fehlt: ${k}`)
}

/** Prüfvermerk einer Inhaltsdatei: { by: "Name", date: "JJJJ-MM-TT" }, Datum gültig und nicht in der Zukunft */
export function checkReviewed(reviewed: unknown, today: string): Problems {
  const r = reviewed as { by?: unknown; date?: unknown } | null | undefined
  if (!r || typeof r !== 'object') return ['Prüfvermerk (reviewed) fehlt – ungeprüfte Inhalte kommen nicht in die App']
  const problems: Problems = []
  if (typeof r.by !== 'string' || !r.by.trim()) problems.push('Prüfvermerk: wer geprüft hat (by) fehlt')
  const date = typeof r.date === 'string' ? r.date : ''
  const parsed = new Date(`${date}T00:00:00Z`)
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date)
  if (!valid) problems.push('Prüfvermerk: Datum (date) fehlt oder ist kein gültiges JJJJ-MM-TT')
  else if (date > today) problems.push(`Prüfvermerk: Datum ${date} liegt in der Zukunft`)
  return problems
}

/**
 * Prüfvermerk nur von Claude: ein Entwurf. Er ist geprüft und darf im Prototyp erscheinen, die Freigabe durch den
 * Nutzer bzw. die Kursleitung steht aber noch aus (docs/lerninhalte.md, „Prüfvermerk und Freigabe“).
 */
export function isDraftMark(reviewed: unknown): boolean {
  const by = (reviewed as { by?: unknown } | null | undefined)?.by
  return typeof by === 'string' && by.trim().toLowerCase() === 'claude'
}

/** Anzahl der Entwurfs-Vermerke (`reviewed` nur von Claude) irgendwo in einer Inhaltsdatei */
export function countDrafts(data: unknown): number {
  if (Array.isArray(data)) return data.reduce((n: number, x) => n + countDrafts(x), 0)
  if (!data || typeof data !== 'object') return 0
  let n = 0
  for (const [k, v] of Object.entries(data)) n += k === 'reviewed' ? (isDraftMark(v) ? 1 : 0) : countDrafts(v)
  return n
}

/** Dateien, für die es keine Prüfung gibt – neue Inhaltsarten brauchen zuerst eine Regel */
export function uncoveredFiles(files: readonly string[], covered: readonly RegExp[]): Problems {
  return files
    .filter((f) => !covered.some((re) => re.test(f)))
    .map((f) => `${f}: für diese Datei gibt es keine Inhaltsprüfung (in scripts/check-content.ts ergänzen)`)
}
