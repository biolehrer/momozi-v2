// Prüfregeln für den Abschluss einer Einheit (content/hskN/recap.json; Typen: RecapFile in src/lib/content.ts, Anzeige:
// components/lesson/UnitRecap.svelte). Je Einheit ein Zeichen, das Momo schreibt: ein Zeichen mit Strichdaten, das in
// einem bis dahin gelernten Wort (`from`) mit genau dieser Lesung steckt, dazu eine kurze deutsche Bedeutung. Darunter
// 3–4 Punkte „Das kannst du jetzt“, kurz, deutsch, ohne Punkt am Ende, jeder mit einem eigenen Satz aus den Lernsätzen
// oder Übungssätzen der Einheit (die damit geprüft und vertont sind). Ob Zeichen und Punkte die Einheit gut
// zusammenfassen, prüft der Mensch: Prüfvermerk.
import type { Word } from '../../src/lib/types.ts'
import { checkGermanText, checkReviewed, isHan, type Problems } from './rules.ts'

const FIELDS = new Set(['level', 'reviewed', 'units'])
const ENTRY_FIELDS = new Set(['unit', 'hanzi', 'pinyin', 'meaning', 'from', 'can'])
const CAN_FIELDS = new Set(['text', 'sentence'])
/** passt in eine Zeile unter das Blatt */
export const MAX_MEANING = 32
/** höchstens zwei Zeilen am schmalen Handy */
export const MAX_CAN = 60
export const MIN_CAN = 3
export const MAX_CAN_ITEMS = 4

/** Lektionen einer Stufe, so weit die Prüfung sie braucht (Form: LessonFile in src/lib/content.ts) */
export interface RecapLessons {
  units?: { id?: string; lessons?: { words?: unknown; extra?: unknown; sentences?: unknown; practice?: unknown }[] }[]
}

export interface RecapContext {
  /** lessons.json derselben Stufe */
  lessons: RecapLessons
  /** Wörter, die Lektionen früherer Stufen einführen (Schlüssel) */
  earlier?: ReadonlySet<string>
  /** Wörter der HSK-Listen und Zusatzwörter */
  words: ReadonlyMap<string, Word>
  /** gibt es Strichdaten für dieses Zeichen? */
  hasStrokes: (ch: string) => boolean
  today: string
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

export function checkRecap(file: string, data: unknown, ctx: RecapContext): { summary: string; problems: Problems; notes: string[] } {
  const problems: Problems = []
  const notes: string[] = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`], notes }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  const level = file.match(/hsk(\d+)\//)?.[1]
  if (data.level !== Number(level)) p(`level muss ${level} sein (wie der Ordner)`)
  for (const m of checkReviewed(data.reviewed, ctx.today)) p(m)
  if (!Array.isArray(data.units)) {
    p('units: Liste erwartet')
    return { summary: '', problems, notes }
  }

  // Einheiten der Stufe in Pfad-Reihenfolge: bis dahin eingeführte Wörter, Sätze der Einheit
  const units = (ctx.lessons.units ?? []).map((u) => ({
    id: String(u.id),
    words: (u.lessons ?? []).flatMap((l) => [...strings(l.words), ...strings(l.extra)]),
    sentences: new Set((u.lessons ?? []).flatMap((l) => [...strings(l.sentences), ...strings(l.practice)])),
  }))
  const known = new Map<string, Set<string>>()
  const sofar = new Set(ctx.earlier ?? [])
  for (const u of units) {
    for (const w of u.words) sofar.add(w)
    known.set(u.id, new Set(sofar))
  }

  const seen = new Set<string>()
  const used = new Set<string>()
  data.units.forEach((entry, i) => {
    if (!isObject(entry)) return p(`units[${i}]: Objekt erwartet`)
    const id = typeof entry.unit === 'string' ? entry.unit : ''
    const label = id ? `Einheit ${id}` : `units[${i}]`
    for (const k of Object.keys(entry)) if (!ENTRY_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
    const unit = units.find((u) => u.id === id)
    if (!unit) return p(`${label}: keine Einheit dieser Stufe (lessons.json)`)
    if (seen.has(id)) p(`${label}: steht doppelt`)
    seen.add(id)

    // das Zeichen, seine Lesung und das gelernte Wort, aus dem es stammt
    const hanzi = typeof entry.hanzi === 'string' ? entry.hanzi : ''
    if ([...hanzi].length !== 1 || !isHan(hanzi)) p(`${label}: hanzi muss genau ein chinesisches Zeichen sein`)
    else if (!ctx.hasStrokes(hanzi)) p(`${label}: für „${hanzi}“ gibt es keine Strichdaten (Momo kann es nicht schreiben)`)
    const from = typeof entry.from === 'string' ? entry.from : ''
    const word = ctx.words.get(from)
    if (!word) p(`${label}: from „${from}“ ist kein Wort aus den HSK-Listen oder Zusatzwörtern`)
    else if (!known.get(id)?.has(from)) p(`${label}: „${from}“ ist bis zum Ende der Einheit nicht eingeführt`)
    else if (hanzi) {
      const chars = [...word.s]
      const syllables = word.n.split(' ')
      const pinyin = typeof entry.pinyin === 'string' ? entry.pinyin : ''
      if (!chars.includes(hanzi)) p(`${label}: „${hanzi}“ steckt nicht im Wort ${word.s}`)
      else if (chars.length !== syllables.length) p(`${label}: ${word.s} hat nicht so viele Silben wie Zeichen, Lesung nicht ablesbar`)
      else if (!chars.some((c, j) => c === hanzi && syllables[j] === pinyin))
        p(`${label}: pinyin „${pinyin}“ passt nicht zu „${hanzi}“ in ${word.s} (${word.n})`)
    }
    const meaning = checkGermanText(`${label}: meaning`, entry.meaning)
    meaning.forEach(p)
    if (!meaning.length && typeof entry.meaning === 'string') {
      if (entry.meaning.length > MAX_MEANING) p(`${label}: meaning hat ${entry.meaning.length} Zeichen, höchstens ${MAX_MEANING}`)
      if (/\p{Script=Han}/u.test(entry.meaning)) p(`${label}: keine chinesischen Zeichen in der Bedeutung`)
    }

    // was man jetzt kann, je mit einem Satz der Einheit
    if (!Array.isArray(entry.can) || entry.can.length < MIN_CAN || entry.can.length > MAX_CAN_ITEMS)
      return p(`${label}: can braucht ${MIN_CAN} bis ${MAX_CAN_ITEMS} Punkte`)
    entry.can.forEach((c, j) => {
      const at = `${label} can[${j}]`
      if (!isObject(c)) return p(`${at}: Objekt erwartet`)
      for (const k of Object.keys(c)) if (!CAN_FIELDS.has(k)) p(`${at}: unbekanntes Feld „${k}“`)
      const text = checkGermanText(`${at}: text`, c.text)
      text.forEach(p)
      if (!text.length && typeof c.text === 'string') {
        if (c.text.length > MAX_CAN) p(`${at}: text hat ${c.text.length} Zeichen, höchstens ${MAX_CAN}`)
        if (/[.!?]$/.test(c.text)) p(`${at}: text ohne Satzzeichen am Ende (er setzt „Das kannst du jetzt“ fort)`)
        if (/\p{Script=Han}/u.test(c.text)) p(`${at}: keine chinesischen Zeichen im Text, dafür gibt es den Satz`)
      }
      const s = typeof c.sentence === 'string' ? c.sentence : ''
      if (!unit.sentences.has(s)) p(`${at}: Satz „${s}“ ist kein Lern- oder Übungssatz dieser Einheit`)
      else if (used.has(s)) p(`${at}: Satz „${s}“ steht schon bei einem anderen Punkt`)
      used.add(s)
    })
  })
  for (const u of units) if (!seen.has(u.id)) notes.push(`${file}: Einheit ${u.id} hat noch keinen Abschluss „Das kannst du jetzt“`)
  return { summary: `${seen.size} von ${units.length} Einheiten`, problems, notes }
}
