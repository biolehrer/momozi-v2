// Umfang der Texte je HSK-Stufe (Grenzen in src/lib/text-shape.ts): Zeilen, Schriftzeichen, Absätze, Aufgaben, Fragen
// auf Chinesisch und die Frage nach einem Abschnitt. Wie rules.ts ohne Dateizugriff, damit text-shape-rules.test.ts
// zeigen kann, dass sie Fehler finden. Aufgerufen von checkCourse; die Form der Felder prüft dort checkTextForm.
import { textBlocks } from '../../src/lib/story.ts'
import { alltagShape, SPAN_LINES_MIN, textShape, type Range, type TextKind, type TextShape } from '../../src/lib/text-shape.ts'
import { isHan, type Problems } from './rules.ts'

type Obj = Record<string, unknown>
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x)

const NAMES: Readonly<Record<TextKind, string>> = { geschichte: 'Geschichte', gespraech: 'Gespräch', podcast: 'Podcast' }
const within = (n: number, [min, max]: Range) => n >= min && n <= max
const span = ([min, max]: Range) => (min === max ? `genau ${min}` : `${min} bis ${max}`)

const linesOf = (text: Obj) => (Array.isArray(text.lines) ? text.lines : []).filter(isObj)
const tasksOf = (text: Obj) => (Array.isArray(text.questions) ? text.questions : []).filter(isObj)
/** Absätze als Bereiche [erste, letzte Zeile]: wie die Leseansicht sie teilt, ohne Überschrift und Unterschrift */
function paragraphs(lines: readonly Obj[]): [number, number][] {
  const at = new Map(lines.map((l, i) => [l, i]))
  return textBlocks(lines as { para?: true; look?: 'title' | 'sign' }[])
    .filter((b) => b.look === 'para')
    .map((b) => [at.get(b.lines[0] as Obj)!, at.get(b.lines[b.lines.length - 1] as Obj)!])
}
/** Umfang eines Texts: Alltagstexte haben ihren eigenen; undefined, wo es auf der Stufe keine Alltagstexte gibt */
const shapeOf = (text: Obj, kind: TextKind, level: number): TextShape | undefined =>
  kind === 'geschichte' && text.form !== undefined ? alltagShape(level) : textShape(level, kind)

/**
 * Prüft, ob ein Text der Art `kind` den Umfang seiner Stufe hat: Zeilen, Schriftzeichen und Absätze in den Grenzen,
 * so viele Aufgaben wie vorgesehen (ohne die Fragen auf Chinesisch), im Gespräch genug Zeilen der eigenen Rolle.
 */
export function checkTextSize(text: Obj, kind: TextKind, level: number): Problems {
  const shape = shapeOf(text, kind, level)
  if (!shape) return [`Alltagstexte (form) gibt es in HSK ${level} noch nicht`]
  const p: Problems = []
  const where = `${text.form !== undefined ? 'Alltagstext' : NAMES[kind]} in HSK ${level}`
  const lines = linesOf(text)
  const tasks = tasksOf(text)
  if (!within(lines.length, shape.lines)) p.push(`${lines.length} Zeilen (${where}: ${span(shape.lines)})`)
  if (shape.han) {
    const han = lines.reduce((n, l) => n + (typeof l.zh === 'string' ? [...l.zh].filter(isHan).length : 0), 0)
    if (!within(han, shape.han)) p.push(`${han} Schriftzeichen ohne Satzzeichen (${where}: ${span(shape.han)})`)
  }
  const paras = paragraphs(lines).length
  if (shape.paras && !within(paras, shape.paras)) p.push(`${paras === 1 ? 'ein Absatz' : `${paras} Absätze`} (${where}: ${span(shape.paras)}; para an der ersten Zeile jedes weiteren)`)
  const others = tasks.filter((q) => q.type !== 'zh').length
  if (others !== shape.tasks) p.push(`${others} Aufgaben ohne die Fragen auf Chinesisch (${where}: ${shape.tasks})`)
  if (shape.roleLines && typeof text.role === 'string') {
    const own = lines.filter((l) => l.who === text.role).length
    if (own < shape.roleLines) p.push(`die eigene Rolle spricht ${own} Zeilen (${where}: mindestens ${shape.roleLines})`)
  }
  return p
}

/**
 * Fragen auf Chinesisch je Stufe: wie viele, und wo die Stufe eine Frage nach einem Abschnitt verlangt (`from` bis
 * `at`), ist das in der Geschichte genau ein Absatz, im Gespräch und im Podcast mindestens SPAN_LINES_MIN Zeilen.
 */
export function checkZhQuestions(text: Obj, kind: TextKind, level: number): Problems {
  const shape = shapeOf(text, kind, level)
  if (!shape) return []
  const p: Problems = []
  const lines = linesOf(text)
  const zh = tasksOf(text).filter((q) => q.type === 'zh')
  if (!within(zh.length, shape.zh)) p.push(`questions: ${zh.length} Fragen auf Chinesisch (type zh), in HSK ${level} ${span(shape.zh)} je Text`)
  if (shape.zhSpan) {
    const paras = paragraphs(lines)
    const index = new Map(lines.map((l, i) => [l.id, i]))
    const spans = zh.filter((q) => typeof q.from === 'string' && index.has(q.from) && typeof q.at === 'string' && index.has(q.at))
    const fitting = spans.filter((q) => {
      const a = index.get(q.from)!
      const b = index.get(q.at)!
      if (kind !== 'geschichte') return b - a + 1 >= SPAN_LINES_MIN
      // genau ein Absatz
      return paras.some(([x, y]) => x === a && y === b)
    })
    const what = kind === 'geschichte' ? 'einem ganzen Absatz' : `einem Abschnitt von mindestens ${SPAN_LINES_MIN} Zeilen`
    if (fitting.length < shape.zhSpan)
      p.push(`zu wenige Fragen auf Chinesisch nach ${what} (from: seine erste Zeile, at: seine letzte), in HSK ${level} mindestens ${shape.zhSpan}`)
  }
  return p
}
