// Prüfregeln für die weiteren Übungssätze je Grammatikregel (content/hskN/grammar-practice.json; Typen:
// GrammarPracticeFile in src/lib/content.ts, genutzt von „Üben“ → Grammatik in src/lib/grammar.ts). Wie rules.ts ohne
// Dateizugriff, damit practice-rules.test.ts zeigen kann, dass sie Fehler finden.
//
// Ob ein Satz die Regel wirklich übt, ist eine sprachliche Entscheidung und steht im Prüfvermerk. Maschinell geprüft wird,
// was die App braucht: Die Regel gibt es geprüft im Lernpfad, die Sätze gibt es, sie lassen sich bauen, sie kommen im
// Lernpfad vor und nicht vor dem Teil, der die Regel erklärt (sonst nutzten sie die Regel, bevor sie erklärt ist), und
// sie stehen nicht schon unter den Beispielen der Regel.
import { introducedSentencesOf, partsOf, type GrammarPoint, type PathLesson, type Sentence } from '../../src/lib/content.ts'
import { ruleSources } from '../../src/lib/grammar.ts'
import { canBuild } from '../../src/lib/lesson/plan.ts'
import { checkReviewed, type Problems } from './rules.ts'

export interface PracticeContext {
  /** Stufe laut Ordnername (content/hsk1 → 1) */
  level: number
  /** Lernpfad mit den geprüften Lektionen */
  path: readonly PathLesson[]
  sentences: ReadonlyMap<string, Pick<Sentence, 'words'>>
  /** geprüfte Grammatikpunkte */
  grammar: ReadonlyMap<string, Pick<GrammarPoint, 'level' | 'examples'>>
  /** heutiges Datum JJJJ-MM-TT (für Prüfvermerke) */
  today: string
}

type Obj = Record<string, unknown>
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)

/** Wo ein Satz im Pfad eingeführt wird: Position zum Vergleichen (Lektion, dann Teil) */
function introducedAt(path: readonly PathLesson[]): Map<string, { lesson: PathLesson; part: number }> {
  const out = new Map<string, { lesson: PathLesson; part: number }>()
  for (const lesson of path)
    partsOf(lesson).forEach((p, part) => {
      for (const id of introducedSentencesOf(p)) if (!out.has(id)) out.set(id, { lesson, part })
    })
  return out
}

const before = (a: { lesson: PathLesson; part: number }, b: { lesson: PathLesson; part: number }) =>
  a.lesson.index < b.lesson.index || (a.lesson === b.lesson && a.part < b.part)

/** Prüft eine Datei grammar-practice.json */
export function checkGrammarPractice(file: string, raw: unknown, ctx: PracticeContext): { summary: string; problems: Problems } {
  const problems: Problems = []
  const add = (where: string, list: Problems) => problems.push(...list.map((p) => `${file} ${where}: ${p}`))
  if (!isObj(raw)) return { summary: '', problems: [`${file}: kein Objekt`] }
  const extra = Object.keys(raw).filter((k) => !['level', 'practice'].includes(k))
  if (extra.length) add('', [`unbekannte Felder: ${extra.join(', ')}`])
  if (raw.level !== ctx.level) add('', [`level ist ${String(raw.level)}, laut Ordner ${ctx.level}`])
  if (!Array.isArray(raw.practice)) return { summary: '', problems: [...problems, `${file}: practice fehlt oder ist keine Liste`] }

  const sources = ruleSources(ctx.path)
  const at = introducedAt(ctx.path)
  const seen = new Set<string>()
  let rules = 0
  let total = 0
  raw.practice.forEach((entry: unknown, i: number) => {
    if (!isObj(entry)) return add(`Eintrag ${i + 1}`, ['kein Objekt'])
    const id = typeof entry.grammar === 'string' ? entry.grammar : ''
    const where = id ? `„${id}“` : `Eintrag ${i + 1}`
    const p: Problems = []
    const unknown = Object.keys(entry).filter((k) => !['grammar', 'sentences', 'reviewed'].includes(k))
    if (unknown.length) p.push(`unbekannte Felder: ${unknown.join(', ')}`)
    if (!id) p.push('grammar fehlt')
    else if (seen.has(id)) p.push('steht doppelt in der Datei')
    seen.add(id)
    // ohne Prüfvermerk ein Entwurf: erscheint nicht in der App
    if (entry.reviewed !== undefined) p.push(...checkReviewed(entry.reviewed, ctx.today))
    const point = ctx.grammar.get(id)
    const src = sources.get(id)
    if (id && !point) p.push('Grammatikpunkt unbekannt oder ohne Prüfvermerk')
    else if (point && point.level !== ctx.level) p.push(`Grammatikpunkt gehört zu HSK ${point.level}, die Datei zu HSK ${ctx.level}`)
    else if (id && !src) p.push('keine Lektion im Lernpfad führt diesen Grammatikpunkt ein')
    const list = entry.sentences
    if (!Array.isArray(list) || !list.length || list.some((s) => typeof s !== 'string')) {
      p.push('sentences muss eine nicht leere Liste von Satz-IDs sein')
      return add(where, p)
    }
    const ids = list as string[]
    const dup = ids.filter((s, j) => ids.indexOf(s) !== j)
    if (dup.length) p.push(`Sätze doppelt: ${[...new Set(dup)].join(', ')}`)
    for (const s of new Set(ids)) {
      const sentence = ctx.sentences.get(s)
      if (!sentence) {
        p.push(`Satz „${s}“ gibt es nicht`)
        continue
      }
      if (!canBuild(sentence)) p.push(`Satz „${s}“ hat weniger als zwei Wörter, daraus lässt sich nichts bauen`)
      if (point?.examples.includes(s)) p.push(`Satz „${s}“ steht schon unter den Beispielen der Regel`)
      const from = at.get(s)
      if (!from) p.push(`Satz „${s}“ führt keine Lektion im Lernpfad ein (Lern- oder Übungssatz)`)
      else if (src && before(from, src))
        p.push(`Satz „${s}“ kommt im Lernpfad vor der Regel (${from.lesson.id} Teil ${from.part + 1}, die Regel erst in ${src.lesson.id} Teil ${src.part + 1})`)
    }
    if (!p.length && entry.reviewed !== undefined) {
      rules++
      total += ids.length
    }
    add(where, p)
  })
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  return { summary: `${n(total, 'Satz', 'Sätze')} zu ${n(rules, 'Regel', 'Regeln')} mit Prüfvermerk`, problems }
}
