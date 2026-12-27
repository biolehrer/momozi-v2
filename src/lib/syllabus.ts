// Lehrplan zum Nachlesen (Optionen → Lehrplan): was in welcher Einheit und Lektion drankommt, mit Ziel, Szene, neuen
// Wörtern und Grammatik, je Einheit mit Symbol, Lernziel und Umfang. Erzeugt aus dem Lernpfad, damit die Übersicht
// nicht veraltet. Sie zeigt nur, was die App auch sonst zeigt: geprüfte Lektionen (buildPath), geprüfte Grammatikpunkte und Wörter aus den geprüften Listen.
// Dazu die Kurzübersicht einer Einheit (unitOverview) für das kleine Fenster beim Tipp auf ihren Kopf im Lernpfad.
// Reine Rechenlogik ohne Svelte-Zustand.
import { isMidTest, testName } from './exam.ts'
import { byTeil, insertKind, isNodeStep, newWordsOf, partCount, unitsOf, type GrammarPoint, type PathLesson, type PathStep } from './content.ts'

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
  /** Symbol der Einheit wie in der Siegel-Sammlung (Unit.icon) */
  icon?: string
  /** was man in der Einheit lernt (Unit.goal), wie in der Übersicht beim Tipp auf ihren Kopf im Lernpfad */
  goal?: string
  /** Umfang für die zugeklappte Einheit, wie im Lernpfad: „5 Lektionen“, „41 neue Wörter“, „4 Grammatikpunkte“ */
  facts: string[]
  /** Teil der Stufe (Unit.teil) */
  teil?: 1 | 2
  lessons: SyllabusLesson[]
}

/** Teil einer Stufe (ab HSK 5) im Lehrplan: welche Einheiten, wie viel Stoff */
export interface SyllabusPart {
  teil: 1 | 2
  /** Nummer der ersten und letzten Einheit */
  from: number
  to: number
  /** neue Lektionen und neue Wörter des Teils */
  lessons: number
  words: number
}

export interface SyllabusLevel {
  level: number
  /** leer, solange die Stufe noch keine Lektionen hat */
  units: SyllabusUnit[]
  /** neue Lektionen (ohne Tests und Abschlusstest), wie „Lektionen“ an den Einheiten */
  lessons: number
  /** neue Wörter der Stufe: HSK- und Zusatzwörter */
  words: number
  /** davon aus der HSK-Liste der Stufe (so viele wie das Deck „HSK N“ unter Zeichen üben); der Rest sind Zusatzwörter */
  hsk: number
  grammar: number
  culture: number
  /** Gegenüberstellungen (ab HSK 3) */
  contrast: number
  /** die Teile der Stufe (ab HSK 5), sonst leer */
  parts: SyllabusPart[]
}

type GrammarTitles = ReadonlyMap<string, Pick<GrammarPoint, 'title'>>

/** „1 Teil“, „4 Teile“ */
export function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

const isCulture = (grammar: GrammarTitles, id: string) => insertKind(grammar.get(id)?.title ?? '').label === 'Kultur'
const isContrast = (grammar: GrammarTitles, id: string) => insertKind(grammar.get(id)?.title ?? '').label === 'Gegenüberstellung'

/** Umfang an Karten: „2 Grammatikpunkte“, „1 Kultur-Einschub“, „1 Gegenüberstellung“; was fehlt, entfällt */
function cardFacts(ids: readonly string[], grammar: GrammarTitles): string[] {
  const culture = ids.filter((id) => isCulture(grammar, id)).length
  const contrast = ids.filter((id) => isContrast(grammar, id)).length
  const rules = ids.length - culture - contrast
  return [
    ...(rules ? [count(rules, 'Grammatikpunkt', 'Grammatikpunkte')] : []),
    ...(culture ? [count(culture, 'Kultur-Einschub', 'Kultur-Einschübe')] : []),
    ...(contrast ? [count(contrast, 'Gegenüberstellung', 'Gegenüberstellungen')] : []),
  ]
}

function lessonEntry(l: PathLesson, words: ReadonlyMap<string, unknown>, grammar: GrammarTitles): SyllabusLesson {
  const ws = newWordsOf(l).filter((k) => words.has(k))
  const gs = l.grammar.filter((id) => grammar.has(id))
  const facts: string[] = []
  if (l.kind === 'neu') {
    if (ws.length) facts.push(count(ws.length, 'neues Wort', 'neue Wörter'))
    facts.push(...cardFacts(gs, grammar))
  } else facts.push(l.kind === 'test' ? testName(l) : 'Test')
  const parts = partCount(l)
  if (parts > 1) facts.push(count(parts, 'Teil', 'Teile'))
  return { lesson: l, words: ws, grammar: gs, facts }
}

/**
 * Umfang der neuen Lektionen (Tests zählen nicht mit): „5 Lektionen“, „41 neue Wörter“ (jedes Wort einmal),
 * „4 Grammatikpunkte“, „1 Kultur-Einschub“; was fehlt, entfällt
 */
function scopeOf(entries: readonly SyllabusLesson[], grammar: GrammarTitles): string[] {
  const fresh = entries.filter((e) => e.lesson.kind === 'neu')
  const ws = new Set(fresh.flatMap((e) => e.words)).size
  const ids = fresh.flatMap((e) => e.grammar)
  const facts = [count(fresh.length, 'Lektion', 'Lektionen')]
  if (ws) facts.push(count(ws, 'neues Wort', 'neue Wörter'))
  facts.push(...cardFacts(ids, grammar))
  return facts
}

/**
 * Der Lehrplan je HSK-Stufe der App: Einheiten mit ihren Lektionen, dazu die Summen der Stufe. Wörter und
 * Grammatikpunkte, die die App nicht kennt (etwa ohne gültigen Prüfvermerk), fehlen auch hier. `levelOf`: HSK-Stufe
 * eines Worts aus den Wortlisten (Zusatzwörter haben keine).
 */
export function syllabus(
  path: readonly PathLesson[],
  levels: readonly number[],
  words: ReadonlyMap<string, unknown>,
  grammar: GrammarTitles,
  levelOf: (key: string) => number | undefined = () => undefined,
): SyllabusLevel[] {
  const units = unitsOf(path)
  return levels.map((level) => {
    const own: SyllabusUnit[] = units
      .filter((u) => u.level === level)
      .map((u) => {
        const entries = u.lessons.map((l) => lessonEntry(l, words, grammar))
        const { unitIcon: icon, unitGoal: goal } = u.lessons[0]
        return {
          id: u.id,
          title: u.title,
          number: u.number,
          ...(icon ? { icon } : {}),
          ...(goal ? { goal } : {}),
          facts: scopeOf(entries, grammar),
          ...(u.teil ? { teil: u.teil } : {}),
          lessons: entries,
        }
      })
    const lessons = own.flatMap((u) => u.lessons)
    const ids = lessons.flatMap((l) => l.grammar)
    const culture = ids.filter((id) => isCulture(grammar, id)).length
    const contrast = ids.filter((id) => isContrast(grammar, id)).length
    const ws = new Set(lessons.flatMap((l) => l.words))
    return {
      level,
      units: own,
      lessons: lessons.filter((l) => l.lesson.kind === 'neu').length,
      words: ws.size,
      hsk: [...ws].filter((k) => levelOf(k) === level).length,
      grammar: ids.length - culture - contrast,
      culture,
      contrast,
      parts: byTeil(own).flatMap(({ teil, units: us }) => {
        if (!teil) return []
        const ls = us.flatMap((u) => u.lessons).filter((l) => l.lesson.kind === 'neu')
        return [{ teil, from: us[0].number, to: us[us.length - 1].number, lessons: ls.length, words: new Set(ls.flatMap((l) => l.words)).size }]
      }),
    }
  })
}

/**
 * Kurzübersicht einer Einheit: Umfang, was außer den Lektionen kommt, eigener Stand. Kein ganzer Lehrplan; was man
 * inhaltlich lernt, steht als Text an der Einheit (Unit.goal), nicht als Liste der Lektionstitel.
 */
export interface UnitOverview {
  /** Umfang: „5 Lektionen“, „41 neue Wörter“, „4 Grammatikpunkte“, „1 Kultur-Einschub“, „1 Gegenüberstellung“ (was fehlt, entfällt) */
  facts: string[]
  /** weitere Schritte nach Art: „2 Trainings“, „1 Geschichte“, „1 Gespräch“, „1 Test“, „1 Abschlusstest“ */
  extras: string[]
  /** neue Lektionen der Einheit und wie viele davon geschafft sind */
  lessons: number
  done: number
  /** alle Schritte der Einheit geschafft (Podcasts ohne Aufnahme zählen nicht) */
  complete: boolean
}

/** weitere Schritte einer Einheit in dieser Reihenfolge, mit Einzahl und Mehrzahl */
/** Zählweise der weiteren Schritte; der Zwischentest (ab HSK 5) ist eine Lektion der Art „test“, zählt aber eigens */
const EXTRAS: readonly [PathStep['kind'] | 'zwischentest', string, string][] = [
  ['training', 'Training', 'Trainings'],
  ['zeichen', 'Zeichenübung', 'Zeichenübungen'],
  ['geschichte', 'Geschichte', 'Geschichten'],
  ['gespraech', 'Gespräch', 'Gespräche'],
  ['podcast', 'Podcast', 'Podcasts'],
  ['wiederholung', 'Test', 'Tests'],
  ['zwischentest', 'Zwischentest', 'Zwischentests'],
  ['test', 'Abschlusstest', 'Abschlusstests'],
]
const extraKind = (s: PathStep): string => (isMidTest(s) ? 'zwischentest' : s.kind)

/**
 * Kurzübersicht einer Einheit aus ihren Schritten im Pfad (unitStepsOf). Gezählt wird nur, was die App kennt (wie im
 * Lehrplan); freiwillige Knoten wie „Aussprache“ fehlen, wie sie auch nichts aufhalten.
 */
export function unitOverview(
  steps: readonly PathStep[],
  done: ReadonlySet<string>,
  words: ReadonlyMap<string, unknown>,
  grammar: GrammarTitles,
): UnitOverview {
  const real = steps.filter((s) => !(isNodeStep(s) && s.optional))
  const lessons = real.filter((s): s is PathLesson => s.kind === 'neu')
  const facts = scopeOf(
    lessons.map((l) => lessonEntry(l, words, grammar)),
    grammar,
  )
  const extras = EXTRAS.flatMap(([kind, one, many]) => {
    const n = real.filter((s) => extraKind(s) === kind).length
    return n ? [count(n, one, many)] : []
  })
  return {
    facts,
    extras,
    lessons: lessons.length,
    done: lessons.filter((l) => done.has(l.id)).length,
    complete: real.length > 0 && real.every((s) => done.has(s.id)),
  }
}
