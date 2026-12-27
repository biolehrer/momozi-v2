// Antworten prüfen. Beim Satzbauen zählt der entstandene Satz, nicht die einzelnen Bausteine: Wer 你 + 好 statt
// 你好 legt, hat denselben Satz gebaut. Weitere richtige Wortstellungen stehen im Satz unter `alt` oder tauschen
// Zeitangabe und Subjekt (time-order.ts, auch ohne Eintrag unter `alt`); eine Anrede, die durch ein Komma abgetrennt
// am Anfang oder Ende steht, darf auch am anderen Ende stehen (丽娜，再见！ und 再见，丽娜！).
// Satzzeichen wählt man nicht selbst: Das Antwortfeld zeigt sie an ihrer Stelle (answerLayout).
import type { Sentence } from '../content.ts'
import { plainHanzi } from '../sentence.ts'
import type { Word } from '../types.ts'
import { acceptedOrders } from './time-order.ts'

/**
 * Wörter, mit denen man jemanden anredet (dazu alle Personennamen): als eigener Satzteil vor oder nach dem Komma
 * eine Anrede. Verglichen werden die Zeichen.
 */
export const ADDRESS_WORDS: ReadonlySet<string> = new Set([
  '老师',
  '大家',
  '先生',
  '小姐',
  '女士',
  '同学',
  '同学们',
  '朋友们',
  '妈妈',
  '爸爸',
  '哥哥',
  '姐姐',
  '弟弟',
  '妹妹',
  '爷爷',
  '奶奶',
  '叔叔',
  '阿姨',
  '医生',
  '服务员',
])

/** Satzzeichen, die einen Satz in Teile gliedern (nicht 、, das Aufzählungen innerhalb eines Teils trennt) */
const CLAUSE_BREAK = /[，,；;：:]/

const hanziOf = (key: string) => key.split('|')[0]

/** Satzteile zwischen Kommas: die Wortschlüssel je Teil, in Satzfolge */
export function clausesOf(s: Pick<Sentence, 'zh' | 'words'>): string[][] {
  // Stellen (gezählt in gelesenen Zeichen), an denen ein neuer Satzteil beginnt
  const breaks: number[] = []
  let at = 0
  for (const ch of s.zh) {
    if (CLAUSE_BREAK.test(ch)) breaks.push(at)
    else if (plainHanzi(ch)) at++
  }
  const out: string[][] = [[]]
  let pos = 0
  for (const k of s.words) {
    while (breaks.length && pos >= breaks[0]) {
      breaks.shift()
      if (out[out.length - 1].length) out.push([])
    }
    out[out.length - 1].push(k)
    pos += [...hanziOf(k)].length
  }
  return out
}

/**
 * Weitere richtige Wortstellungen durch eine Anrede am anderen Ende (nur Zeichen): Besteht der erste Satzteil nur aus
 * Anreden (Namen, 老师, 王老师, 丽娜、欣怡), darf er auch am Ende stehen, und umgekehrt.
 */
export function vocativeOrders(s: Pick<Sentence, 'zh' | 'words'>, isAddress: (key: string) => boolean): string[] {
  const parts = clausesOf(s)
  if (parts.length < 2) return []
  const text = (ws: readonly string[]) => ws.map(hanziOf).join('')
  const vocative = (ws: readonly string[]) => ws.length > 0 && ws.every(isAddress)
  const out: string[] = []
  const first = parts[0]
  const last = parts[parts.length - 1]
  if (vocative(first)) out.push(text(parts.slice(1).flat()) + text(first))
  if (vocative(last)) out.push(text(last) + text(parts.slice(0, -1).flat()))
  return out
}

/** Ist das Wort eine Anrede? Personennamen (`names`, Wortschlüssel) und ADDRESS_WORDS */
export function addressCheck(names: ReadonlySet<string> | undefined): (key: string) => boolean {
  return (key) => !!names?.has(key) || ADDRESS_WORDS.has(hanziOf(key))
}

/**
 * Zeichen, die gleich klingen und an derselben Stelle jeweils einen richtigen Satz ergeben: 他 „er“, 她 „sie“ und 它
 * „es“ sind alle tā (auch in 他们/她们/它们). Beim Hören lässt sich nicht unterscheiden, welches gemeint ist.
 * Andere gleich klingende Wörter eines Satzes (要/药, 的/得, 完/玩) tauschen nicht ohne Unsinn die Plätze; da entscheidet
 * nicht das Ohr, sondern der Satzbau. Gleich klingende Ablenker gibt es beim Hören ohnehin nicht (buildTiles, `audio`).
 */
export const HEARD_ALIKE: readonly string[] = ['他', '她', '它']
const HEARD_ALIKE_RE = /[他她它]/g
/** Text, wie ihn das Ohr unterscheidet: alle tā als 他 */
const heardForm = (text: string) => text.replace(HEARD_ALIKE_RE, '他')

/**
 * Ergebnis beim Satzbau: `exact` (wie im Kurs), `alt` (weitere Wortstellung aus den Lerninhalten), `anrede` (Anrede am
 * anderen Ende), `klang` (nach dem Gehörten gebaut, nur 他/她/它 vertauscht, HEARD_ALIKE) oder `false`
 */
export type BuildResult = 'exact' | 'alt' | 'anrede' | 'klang' | false

export function checkBuild(
  s: Pick<Sentence, 'zh' | 'alt' | 'words'> & { id?: string },
  chosen: readonly Pick<Word, 's'>[],
  isAddress: (key: string) => boolean = () => false,
  heard = false,
  isName?: (hanzi: string) => boolean,
): BuildResult {
  const answer = chosen.map((w) => w.s).join('')
  const exact = plainHanzi(s.zh)
  const alt = otherForms(s, isName).map(plainHanzi)
  const vocative = vocativeOrders(s, isAddress)
  if (exact === answer) return 'exact'
  if (alt.includes(answer)) return 'alt'
  if (vocative.includes(answer)) return 'anrede'
  if (heard && [exact, ...alt, ...vocative].some((t) => heardForm(t) === heardForm(answer))) return 'klang'
  return false
}

/**
 * Weitere richtige Fassungen eines Satzes mit Satzzeichen: die hinterlegten (`alt`), dazu jede Stellung mit getauschter
 * Zeitangabe und Subjekt (acceptedOrders), ohne doppelte
 */
export function otherForms(s: Pick<Sentence, 'zh' | 'alt' | 'words'> & { id?: string }, isName?: (hanzi: string) => boolean): string[] {
  const out = [...(s.alt ?? [])]
  for (const t of acceptedOrders(s, isName)) if (!out.some((o) => plainHanzi(o) === plainHanzi(t))) out.push(t)
  return out
}

/**
 * „Auch richtig“ beim Satzbau: welche Art und welche Wörter des Kurssatzes anders stehen (für die Rückmeldung). `zeit`:
 * eine weitere Wortstellung (`alt`), in der Zeitangabe und Subjekt die Plätze tauschen (lesson/time-order.ts)
 */
export interface AlsoRight {
  note: 'alt' | 'anrede' | 'zeit' | 'klang'
  /** Stellen in `words` des Satzes */
  marks: number[]
}

/** Stellen der Teile (Länge in Zeichen je Teil), die den Zeichenbereich [from, to) berühren */
function partsIn(lengths: readonly number[], from: number, to: number): number[] {
  const out: number[] = []
  let at = 0
  lengths.forEach((len, i) => {
    if (at < to && at + len > from) out.push(i)
    at += len
  })
  return out
}

/**
 * Was steht bei einer „auch richtigen“ Antwort anders als im Kurs? Für die Rückmeldung, die es im Satz des Kurses und
 * in der gebauten Antwort markiert, damit man hinschaut. `klang`: alle Wörter mit 他/她/它, im Kurs und in der Antwort
 * (bei zwei tā im Satz zeigt das, welches wohin gehört). `anrede`: die Anrede (im Kurs der erste Satzteil, wenn er nur
 * aus Anreden besteht, sonst der letzte; in der Antwort steht sie am anderen Ende). `alt`: alles zwischen dem gleichen
 * Anfang und dem gleichen Ende von Kurssatz und Antwort. Ergebnis: Stellen in `s.words` und in `answer`.
 */
export function differingParts(
  s: Pick<Sentence, 'zh' | 'words'>,
  answer: readonly Pick<Word, 's'>[],
  result: 'alt' | 'anrede' | 'klang',
  isAddress: (key: string) => boolean = () => false,
): { course: number[]; answer: number[] } {
  if (result === 'klang') {
    const alike = (text: string) => HEARD_ALIKE.some((h) => text.includes(h))
    return {
      course: s.words.flatMap((k, i) => (alike(hanziOf(k)) ? [i] : [])),
      answer: answer.flatMap((w, i) => (alike(w.s) ? [i] : [])),
    }
  }
  const courseLengths = s.words.map((k) => [...hanziOf(k)].length)
  const answerLengths = answer.map((w) => [...w.s].length)
  const given = answerLengths.reduce((a, b) => a + b, 0)
  if (result === 'anrede') {
    const parts = clausesOf(s)
    const vocative = (ws: readonly string[]) => ws.length > 0 && ws.every(isAddress)
    if (parts.length < 2) return { course: [], answer: [] }
    const front = vocative(parts[0])
    const clause = front ? parts[0] : parts[parts.length - 1]
    if (!vocative(clause)) return { course: [], answer: [] }
    const len = clause.reduce((n, k) => n + [...hanziOf(k)].length, 0)
    const first = front ? 0 : s.words.length - clause.length
    return {
      course: Array.from({ length: clause.length }, (_, i) => first + i),
      // in der Antwort am anderen Ende
      answer: front ? partsIn(answerLengths, given - len, given) : partsIn(answerLengths, 0, len),
    }
  }
  const a = [...plainHanzi(s.zh)]
  const b = [...answer.map((w) => w.s).join('')]
  let head = 0
  while (head < a.length && head < b.length && a[head] === b[head]) head++
  let tail = 0
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++
  return { course: partsIn(courseLengths, head, a.length - tail), answer: partsIn(answerLengths, head, b.length - tail) }
}

export function buildIsCorrect(
  s: Pick<Sentence, 'zh' | 'alt' | 'words'> & { id?: string },
  chosen: readonly Pick<Word, 's'>[],
  isAddress?: (key: string) => boolean,
  isName?: (hanzi: string) => boolean,
): boolean {
  return checkBuild(s, chosen, isAddress, false, isName) !== false
}

/**
 * Reihenfolge der Bausteine in der Auswahl (Stellen in `tiles`), die nicht schon die Lösung zeigt: Ergeben die
 * Bausteine des Satzes von links nach rechts gelesen eine richtige Antwort, tauschen zwei von ihnen die Plätze. Bei
 * zwei Bausteinen ohne Ablenker läge die Lösung sonst in jeder zweiten Runde fertig da, und nach einem Fehler, wenn
 * die Bausteine neu gemischt werden, sogar sicher. Bausteine des Satzes sind alle, deren Zeichen im Satz stehen
 * (Ablenker kommen darin nie vor, lib/lesson/distractors.ts). Geht es nicht anders (ein Baustein, jede Folge
 * richtig), bleibt es, wie es ist.
 */
export function unsolvedOrder(
  s: Pick<Sentence, 'zh' | 'alt' | 'words'> & { id?: string },
  tiles: readonly Pick<Word, 's'>[],
  isAddress?: (key: string) => boolean,
  isName?: (hanzi: string) => boolean,
): number[] {
  const order = tiles.map((_, i) => i)
  const plain = plainHanzi(s.zh)
  const own = order.filter((i) => plain.includes(tiles[i].s))
  const solved = (o: readonly number[]) => buildIsCorrect(s, o.filter((i) => own.includes(i)).map((i) => tiles[i]), isAddress, isName)
  if (own.length < 2 || !solved(order)) return order
  for (let a = 0; a < own.length; a++)
    for (let b = a + 1; b < own.length; b++) {
      if (tiles[own[a]].s === tiles[own[b]].s) continue
      const swapped = [...order]
      swapped[own[a]] = own[b]
      swapped[own[b]] = own[a]
      if (!solved(swapped)) return swapped
    }
  return order
}

/** Satzzeichen eines Satzes und ihre Stelle: nach wie vielen gelesenen Zeichen sie stehen */
export function punctuationOf(zh: string): { at: number; text: string }[] {
  const out: { at: number; text: string }[] = []
  let at = 0
  for (const ch of zh) {
    if (plainHanzi(ch)) at++
    else if (ch.trim()) {
      const last = out[out.length - 1]
      if (last && last.at === at) last.text += ch
      else out.push({ at, text: ch })
    }
  }
  return out
}

/** Ein gewählter Baustein im Antwortfeld (Stelle in `chosen`) mit den Satzzeichen, die ihm folgen (oft keine) */
export interface AnswerTile {
  tile: number
  marks: string
}

/**
 * Was im Antwortfeld steht: die gewählten Bausteine (ihre Zeichen in `chosen`), jeder mit den Satzzeichen des Satzes,
 * die ihm folgen: ein Zeichen im Satz, sobald die Bausteine bis dahin genau so viele Zeichen haben wie der Satz vor
 * dem Zeichen, am Ende das Schlusszeichen (。？！) hinter dem letzten Baustein, solange nicht gerade ein Komma den
 * Abschluss bildet. So steht ein richtig gebauter Satz mit allen Satzzeichen da, ohne dass man sie selbst wählen
 * muss, und ein Satzzeichen rutscht nie allein an den Anfang einer Zeile. `forms`: weitere richtige Fassungen mit
 * Satzzeichen (otherForms); beginnt die Antwort wie eine von ihnen und nicht wie der Satz selbst, gelten deren Zeichen
 * (年初的时候，北京… gebaut als 北京年初的时候… bekommt kein Komma hinter 的).
 */
export function answerLayout(zh: string, chosen: readonly string[], forms: readonly string[] = []): AnswerTile[] {
  const built = chosen.join('')
  if (!plainHanzi(zh).startsWith(built)) {
    const form = forms.find((f) => plainHanzi(f).startsWith(built))
    if (form) zh = form
  }
  const marks = punctuationOf(zh)
  const total = [...plainHanzi(zh)].length
  const inner = marks.filter((m) => m.at > 0 && m.at < total)
  const end = marks
    .filter((m) => m.at === total)
    .map((m) => m.text)
    .join('')
  let at = 0
  const out = chosen.map((text, tile) => {
    at += [...text].length
    return { tile, marks: inner.filter((m) => m.at === at).map((m) => m.text).join('') }
  })
  const last = out[out.length - 1]
  if (last && !last.marks) last.marks = end
  return out
}
