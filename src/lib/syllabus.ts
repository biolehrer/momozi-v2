// Lehrplan zum Nachlesen (Optionen → Lehrplan): was in welcher Einheit und Lektion drankommt, mit Ziel, Szene, neuen
// Wörtern und Grammatik. Erzeugt aus dem Lernpfad, damit die Übersicht nicht veraltet. Sie zeigt nur, was die App
// auch sonst zeigt: geprüfte Lektionen (buildPath), geprüfte Grammatikpunkte und Wörter aus den geprüften Listen.
// Reine Rechenlogik ohne Svelte-Zustand.
import { insertKind, newWordsOf, partCount, unitsOf, type GrammarPoint, type PathLesson } from './content.ts'

export interface SyllabusLesson {
  lesson: PathLesson
  /** neue Wörter (Schlüssel): HSK- und Zusatzwörter */
  words: string[]
  /** neue Grammatikpunkte und Kultur-Einschübe (IDs) */
  grammar: string[]
  /** Kurzbeschreibung für die zugeklappte Zeile, etwa „8 neue Wörter“, „2 Grammatikpunkte“, „4 Teile“ */
  facts: string[]
}

export interface SyllabusUnit {
  id: string
  title: string
  /** Nummer der Einheit innerhalb der Stufe (ab 1) */
  number: number
  lessons: SyllabusLesson[]
}

export interface SyllabusLevel {
  level: number
  /** leer, solange die Stufe noch keine Lektionen hat */
  units: SyllabusUnit[]
  lessons: number
  /** neue Wörter der Stufe: HSK- und Zusatzwörter */
  words: number
  grammar: number
  culture: number
}

type GrammarTitles = ReadonlyMap<string, Pick<GrammarPoint, 'title'>>

/** „1 Teil“, „4 Teile“ */
export function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

const isCulture = (grammar: GrammarTitles, id: string) => insertKind(grammar.get(id)?.title ?? '').label === 'Kultur'

function lessonEntry(l: PathLesson, words: ReadonlyMap<string, unknown>, grammar: GrammarTitles): SyllabusLesson {
  const ws = newWordsOf(l).filter((k) => words.has(k))
  const gs = l.grammar.filter((id) => grammar.has(id))
  const culture = gs.filter((id) => isCulture(grammar, id)).length
  const facts: string[] = []
  if (l.kind === 'neu') {
    if (ws.length) facts.push(count(ws.length, 'neues Wort', 'neue Wörter'))
    if (gs.length > culture) facts.push(count(gs.length - culture, 'Grammatikpunkt', 'Grammatikpunkte'))
    if (culture) facts.push(count(culture, 'Kultur-Einschub', 'Kultur-Einschübe'))
  } else facts.push(l.kind === 'test' ? 'Abschlusstest' : 'Test')
  const parts = partCount(l)
  if (parts > 1) facts.push(count(parts, 'Teil', 'Teile'))
  return { lesson: l, words: ws, grammar: gs, facts }
}

/**
 * Der Lehrplan je HSK-Stufe der App: Einheiten mit ihren Lektionen, dazu die Summen der Stufe. Wörter und
 * Grammatikpunkte, die die App nicht kennt (etwa ohne gültigen Prüfvermerk), fehlen auch hier.
 */
export function syllabus(
  path: readonly PathLesson[],
  levels: readonly number[],
  words: ReadonlyMap<string, unknown>,
  grammar: GrammarTitles,
): SyllabusLevel[] {
  const units = unitsOf(path)
  return levels.map((level) => {
    const own: SyllabusUnit[] = units
      .filter((u) => u.level === level)
      .map((u) => ({ id: u.id, title: u.title, number: u.number, lessons: u.lessons.map((l) => lessonEntry(l, words, grammar)) }))
    const lessons = own.flatMap((u) => u.lessons)
    const ids = lessons.flatMap((l) => l.grammar)
    const culture = ids.filter((id) => isCulture(grammar, id)).length
    return {
      level,
      units: own,
      lessons: lessons.length,
      words: new Set(lessons.flatMap((l) => l.words)).size,
      grammar: ids.length - culture,
      culture,
    }
  })
}
