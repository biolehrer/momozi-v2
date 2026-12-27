// Reihenfolge einer Übungsrunde unter „Zeichen üben“ (aus Momozì): Karten zum selben Wort nie kurz hintereinander,
// neue Wörter zwischen die Wiederholungen gemischt. Dazu die Runde eines Zeichen-Knotens im Lernpfad (orderPathRound):
// neue Wörter in kleinen Gruppen, jede gleich abgefragt, bevor die nächste kommt.
// Nur reine Funktionen ohne App-Zustand (Tests: order.test.ts).
import { wordKey, type Word } from '../types.ts'
import { QUIZ_PRIORITY, type QuizType, type SessionItem } from './types.ts'

/**
 * So viele andere Karten liegen mindestens zwischen zwei Karten zum selben Wort –
 * sonst ist die Antwort von der Karte davor noch im Kurzzeitgedächtnis.
 * Geht nur, wenn genug verschiedene Wörter in der Sitzung sind (ab MIN_GAP + 1).
 */
export const MIN_GAP = 4

/** Ein Wort wird vorgezogen, wenn nach seinen offenen Karten höchstens so viele Karten Spielraum bleiben (siehe interleave) */
export const URGENT_SLACK = 8

/** Gleiche Zeichen gelten als dasselbe Wort, auch mit anderer Lesung (好 hǎo / 好 hào) */
const spreadKey = (it: SessionItem) => it.word.s

/** Wort samt Lesung – Kennenlern-Karte und Abfragen eines Wortes stammen vom selben Word */
const readingKey = (w: Word) => `${w.s}|${w.n}`

export function shuffle<T>(a: T[], rand: () => number = Math.random): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Höchstens so viele Karten derselben Abfrageart am Stück, solange eine andere Art dran sein darf. Ohne diese Grenze
 * kamen in der Wiederholung erst alle Schreib-Karten und dann alle Töne nacheinander (orderSession reiht die Karten
 * eines Wortes reihum, und fast jedes Wort hat Schreiben plus eine weitere Art).
 */
export const MAX_TYPE_RUN = 2

/** Abfrageart einer Karte; Kennenlern-Karten zählen als eigene Art */
const typeOf = (it: SessionItem): string => (it.kind === 'quiz' ? it.type : 'learn')

/**
 * Welche der freien Karten (`free`: Stellen in `rest`, jede darf nach dem Wortabstand jetzt kommen) als Nächstes?
 * Die Abfrageart, von der noch am meisten offen ist (`left`), damit sich keine am Ende staut; dieselbe Art wie die
 * letzten MAX_TYPE_RUN Karten nur, wenn es keine andere gibt. Innerhalb einer Art gilt die Reihenfolge der
 * Warteschlange, also die Fälligkeit. Kennenlern-Karten rücken dabei nie nach hinten: Steht eine vor der gewählten
 * Karte, kommt sie zuerst, so bleiben neue Wörter über die Runde verteilt.
 */
function pickVaried(rest: readonly SessionItem[], free: readonly number[], played: readonly SessionItem[], left: ReadonlyMap<string, number>): number {
  const runType = played.length >= MAX_TYPE_RUN ? typeOf(played[played.length - 1]) : undefined
  const blocked =
    runType !== undefined && played.slice(-MAX_TYPE_RUN).every((it) => typeOf(it) === runType) ? runType : undefined
  const quizzes = free.filter((i) => rest[i].kind === 'quiz')
  const allowed = quizzes.filter((i) => typeOf(rest[i]) !== blocked)
  const pool = allowed.length ? allowed : quizzes.length ? quizzes : free
  let best = pool[0]
  for (const i of pool) if ((left.get(typeOf(rest[i])) ?? 0) > (left.get(typeOf(rest[best])) ?? 0)) best = i
  const learn = free.find((i) => rest[i].kind === 'learn')
  return learn !== undefined && learn < best ? learn : best
}

/**
 * Karten so anordnen, dass Karten zum selben Wort mindestens `gap` andere Karten Abstand haben.
 * `queue` ist nach Vorrang sortiert. An jeder Stelle kommt eine Karte dran, deren Wort lange genug nicht dran war
 * (welche, entscheidet pickVaried) – außer ein Wort hat so viele offene Karten, dass sie sonst nicht mehr mit Abstand
 * in den Rest passen (meist gegen Ende): dann dieses. Passt gar keine, die Karte, deren Wort am längsten her ist.
 * Abfragen zu einem neuen Wort kommen erst nach seiner Kennenlern-Karte.
 * pickVaried sorgt dabei für Abwechslung bei den Abfragearten. Das ändert nur die Reihenfolge in der Runde, nicht,
 * welche Karten dabei sind oder wann sie wieder fällig werden.
 * `recent`: zuletzt gespielte Karten (älteste zuerst), damit der Abstand auch über den Anfang hinweg gilt.
 */
export function interleave(queue: SessionItem[], gap = MIN_GAP, recent: SessionItem[] = [], urgentAt = URGENT_SLACK): SessionItem[] {
  const rest = [...queue]
  const out: SessionItem[] = []
  const last = new Map<string, number>()
  recent.forEach((it, i) => last.set(spreadKey(it), i - recent.length))
  const open = new Map<string, number>()
  for (const it of rest) open.set(spreadKey(it), (open.get(spreadKey(it)) ?? 0) + 1)
  const learnFirst = new Set(queue.filter((it) => it.kind === 'learn').map((it) => readingKey(it.word)))
  const left = new Map<string, number>()
  for (const it of rest) left.set(typeOf(it), (left.get(typeOf(it)) ?? 0) + 1)
  const played = [...recent]
  while (rest.length) {
    const pos = out.length
    const free: number[] = []
    const seen = new Set<string>()
    let urgent = -1
    let urgentSlack = Infinity
    let oldest = -1
    let oldestAt = Infinity
    for (let i = 0; i < rest.length; i++) {
      const it = rest[i]
      if (it.kind === 'quiz' && learnFirst.has(readingKey(it.word))) continue
      const k = spreadKey(it)
      // je Wort nur seine vorderste Karte: Schreiben bleibt vor den Abfragen, die das Zeichen zeigen (orderSession)
      if (seen.has(k)) continue
      seen.add(k)
      const at = last.get(k) ?? -Infinity
      if (pos - at - 1 >= gap) {
        free.push(i)
        // Platz, den die offenen Karten dieses Wortes mit Abstand brauchen, gegen den Platz, der noch übrig ist
        const slack = rest.length - ((open.get(k)! - 1) * (gap + 1) + 1)
        if (slack < urgentSlack) {
          urgentSlack = slack
          urgent = i
        }
      } else if (at < oldestAt) {
        oldestAt = at
        oldest = i
      }
    }
    // Es gibt immer eine Kandidatin: die Kennenlern-Karte eines wartenden neuen Wortes ist nie gesperrt
    const chosen = urgent >= 0 && urgentSlack <= urgentAt ? urgent : free.length ? pickVaried(rest, free, played, left) : oldest
    const [it] = rest.splice(chosen, 1)
    out.push(it)
    played.push(it)
    left.set(typeOf(it), left.get(typeOf(it))! - 1)
    last.set(spreadKey(it), pos)
    open.set(spreadKey(it), open.get(spreadKey(it))! - 1)
    if (it.kind === 'learn') learnFirst.delete(readingKey(it.word))
  }
  return varyTypes(out, gap, recent)
}

/** So weit (Stellen) tauscht varyTypes höchstens eine Karte: Die Runde bleibt ungefähr in der Reihenfolge der Fälligkeit */
export const VARY_REACH = 10

/** Karten über MAX_TYPE_RUN hinaus in Folgen gleicher Abfrageart, gezählt in seq[from..to] samt der Folgen, die dort hineinreichen */
function runExcess(seq: readonly SessionItem[], from: number, to: number): number {
  let a = Math.max(0, from)
  while (a > 0 && typeOf(seq[a - 1]) === typeOf(seq[a])) a--
  let b = Math.min(seq.length - 1, to)
  while (b < seq.length - 1 && typeOf(seq[b + 1]) === typeOf(seq[b])) b++
  let excess = 0
  for (let i = a; i <= b; ) {
    let j = i
    while (j < b && typeOf(seq[j + 1]) === typeOf(seq[i])) j++
    excess += Math.max(0, j - i + 1 - MAX_TYPE_RUN)
    i = j + 1
  }
  return excess
}

/** kleinster Abstand (andere Karten dazwischen) der Karte an Stelle i zur nächsten Karte zum selben Wort davor und danach */
function nearest(seq: readonly SessionItem[], i: number): number {
  const k = spreadKey(seq[i])
  let d = Infinity
  for (let j = i - 1; j >= 0 && i - j - 1 < d; j--) if (spreadKey(seq[j]) === k) d = i - j - 1
  for (let j = i + 1; j < seq.length && j - i - 1 < d; j++) if (spreadKey(seq[j]) === k) d = j - i - 1
  return d
}

/**
 * Lange Folgen derselben Abfrageart aufbrechen, die interleave nicht vermeiden konnte (der Wortabstand hat dort
 * Vorrang): Karten zweier Wörter tauschen die Plätze, wenn das die Folgen kürzer macht. Getauscht wird nur, was
 * höchstens VARY_REACH Stellen auseinander liegt, die Reihenfolge der Karten eines Wortes bleibt (Kennenlernen zuerst,
 * Schreiben vor den anderen Arten), und kein Wort rückt näher an seine anderen Karten, als `gap` erlaubt (oder als es
 * vorher schon stand). `recent` steht fest davor und zählt mit.
 */
function varyTypes(items: SessionItem[], gap: number, recent: readonly SessionItem[]): SessionItem[] {
  const seq = [...recent, ...items]
  const start = recent.length
  const between = (key: string, i: number, j: number) => seq.slice(i + 1, j).some((x) => spreadKey(x) === key)
  for (let guard = seq.length * 4; guard > 0; guard--) {
    let best: [number, number] | undefined
    let bestGain = 0
    for (let i = start; i < seq.length; i++) {
      if (runExcess(seq, i, i) === 0) continue
      for (let j = Math.max(start, i - VARY_REACH); j <= Math.min(seq.length - 1, i + VARY_REACH); j++) {
        const [a, b] = j < i ? [j, i] : [i, j]
        const ka = spreadKey(seq[a])
        const kb = spreadKey(seq[b])
        if (a === b || ka === kb || typeOf(seq[a]) === typeOf(seq[b]) || between(ka, a, b) || between(kb, a, b)) continue
        const before = runExcess(seq, a - 1, b + 1)
        const da = nearest(seq, a)
        const db = nearest(seq, b)
        ;[seq[a], seq[b]] = [seq[b], seq[a]]
        const gain = before - runExcess(seq, a - 1, b + 1)
        const ok = nearest(seq, a) >= Math.min(gap, db) && nearest(seq, b) >= Math.min(gap, da)
        ;[seq[a], seq[b]] = [seq[b], seq[a]]
        if (ok && gain > bestGain) {
          bestGain = gain
          best = [a, b]
        }
      }
    }
    if (!best) break
    const [a, b] = best
    ;[seq[a], seq[b]] = [seq[b], seq[a]]
  }
  return seq.slice(start)
}


/**
 * Plant diese Antwort die Karte neu (FSRS)? Nur die erste Abfrage einer Karte in der Runde. Die Kopie nach „Nochmal“
 * (`repeat`) und das zweite Schreiben im Zeichen-Knoten (`second`) sind Übung: Sie kommen ins Protokoll, die Karte
 * bleibt, wie die erste Antwort sie geplant hat. Sonst hielte FSRS ein „Gut“ in der Wiederholung für eine bestandene
 * Wiederholung derselben Karte, und weil es dort für „Gut“ mindestens einen Tag mehr gibt als für „Schwer“, käme ein
 * gerade vergessenes Wort erst übermorgen wieder statt morgen.
 */
export function schedules(it: SessionItem): boolean {
  return it.kind === 'quiz' && !it.repeat && !it.second
}

/** Kopie einer Karte nach „Nochmal“: als Wiederholung markiert, nie als geplantes zweites Schreiben (dropSecond) */
function repeatOf(it: SessionItem): SessionItem {
  if (it.kind !== 'quiz') return { ...it }
  const { second: _second, ...rest } = it
  return { ...rest, repeat: true }
}

/**
 * „Nochmal“ für die Karte an Stelle `index`: eine Kopie (als Wiederholung markiert, `repeat`) kommt nach etwa `gap`
 * anderen Karten wieder, der Rest der Sitzung wird dafür neu auf Abstand gebracht. Gibt die neue Kartenliste zurück.
 */
export function requeue(items: SessionItem[], index: number, gap = MIN_GAP): SessionItem[] {
  const rest = items.slice(index + 1)
  const it = items[index]
  rest.splice(Math.min(rest.length, gap), 0, repeatOf(it))
  const recent = items.slice(Math.max(0, index + 1 - (gap + 1)), index + 1)
  return [...items.slice(0, index + 1), ...interleave(rest, gap, recent)]
}

/** So viele andere Karten liegen im Lernpfad etwa zwischen einer Karte mit „Nochmal“ und ihrer Wiederholung */
export const PATH_REQUEUE_GAP = 3

/**
 * „Nochmal“ in der Runde eines Zeichen-Knotens: Die Kopie (`repeat`) kommt nach etwa `gap` anderen Karten wieder, der
 * Rest bleibt, wie er ist. requeue() brächte die Runde neu auf Abstand und zöge dabei die Kennenlern-Karten der
 * nächsten Gruppe nach vorn (orderPathRound). Direkt neben einer Karte zum selben Wort landet die Kopie nur, wenn sonst
 * kein Platz in der Nähe ist.
 */
export function requeueNear(items: SessionItem[], index: number, gap = PATH_REQUEUE_GAP): SessionItem[] {
  const it = items[index]
  const copy = repeatOf(it)
  const rest = items.slice(index + 1)
  const k = spreadKey(it)
  // p: so viele Karten kommen vor der Kopie; p = 0 hieße direkt nach der Karte selbst
  const free = (p: number) => p > 0 && spreadKey(rest[p - 1]) !== k && (p >= rest.length || spreadKey(rest[p]) !== k)
  const near = Math.min(gap, rest.length)
  let at = near
  for (let d = 0; d <= gap; d++) {
    const hit = [near + d, near - d].find((p) => p <= rest.length && free(p))
    if (hit !== undefined) {
      at = hit
      break
    }
  }
  rest.splice(at, 0, copy)
  return [...items.slice(0, index + 1), ...rest]
}

/**
 * Karten mischen: möglichst nie zwei Karten zum selben Wort und nie zweimal dieselbe Abfrageart hintereinander, sonst
 * zufällig. Ein Wort mit vielen offenen Karten kommt öfter dran; eines, das sonst nicht mehr ohne Nachbarn zum selben
 * Wort unterzubringen wäre, sofort. `prev`: die Karte davor.
 */
export function mixCards(items: readonly SessionItem[], prev?: SessionItem, rand: () => number = Math.random): SessionItem[] {
  const byWord = new Map<string, SessionItem[]>()
  for (const it of shuffle([...items], rand)) byWord.set(spreadKey(it), [...(byWord.get(spreadKey(it)) ?? []), it])
  const out: SessionItem[] = []
  let last = prev
  for (let left = items.length; left > 0; left--) {
    const open = [...byWord].filter(([, list]) => list.length > 0)
    const others = open.filter(([key]) => !last || key !== spreadKey(last))
    const pool = others.length ? others : open
    // braucht ab jetzt jede zweite Stelle: muss gleich dran
    let entry = pool.find(([, list]) => 2 * list.length - 1 >= left)
    if (!entry) {
      let r = rand() * pool.reduce((n, [, list]) => n + list.length, 0)
      entry = pool.find(([, list]) => (r -= list.length) < 0) ?? pool[pool.length - 1]
    }
    const list = entry[1]
    const lastType = last?.kind === 'quiz' ? last.type : undefined
    const i = Math.max(0, list.findIndex((it) => it.kind !== 'quiz' || it.type !== lastType))
    const [it] = list.splice(i, 1)
    out.push(it)
    last = it
  }
  return out
}

/** So viele neue Wörter lernt man im Lernpfad höchstens am Stück kennen, bevor sie abgefragt werden (siehe pathGroups) */
export const PATH_NEW_RUN = 2

/**
 * Größen der Gruppen neuer Wörter: je `run`, ein einzelnes übriges Wort kommt zur letzten Gruppe dazu
 * (5 → 2 + 3, 4 → 2 + 2, 3 → 3). Mehr als `run` + 1 neue am Stück gibt es also nie.
 */
export function pathGroups(n: number, run = PATH_NEW_RUN): number[] {
  const sizes: number[] = []
  for (let left = n; left > 0; ) {
    const take = left === run + 1 ? left : Math.min(run, left)
    sizes.push(take)
    left -= take
  }
  return sizes
}

/** neues Wort in der Runde eines Zeichen-Knotens: `types` gleich nach dem Kennenlernen, `later` eine Gruppe später */
export interface PathFresh {
  word: Word
  types: QuizType[]
  later: QuizType[]
}

/**
 * Runde eines Zeichen-Knotens im Lernpfad anordnen. Die neuen Wörter kommen in Gruppen von zwei, höchstens drei
 * (pathGroups): erst ihre Kennenlern-Karten, dann ihre Abfragen gemischt mit den späteren Abfragen der Gruppe davor
 * (`later`, das zweite Schreiben, markiert als `second`) und einem Teil der schon bekannten Karten (`known`). Erst danach kommen die
 * nächsten neuen Wörter. Zum Schluss die späteren Abfragen der letzten Gruppe und die übrigen bekannten Karten.
 * Gemischt wird mit mixCards: abwechslungsreich, ohne zwei Karten zum selben Wort hintereinander, wo es geht.
 */
export function orderPathRound(fresh: readonly PathFresh[], known: readonly SessionItem[], rand: () => number = Math.random): SessionItem[] {
  const sizes = pathGroups(fresh.length)
  const out: SessionItem[] = []
  const mix = (items: SessionItem[]) => out.push(...mixCards(items, out[out.length - 1], rand))
  const quizzes = (f: PathFresh, types: QuizType[], second = false) =>
    types.map((type): SessionItem => (second ? { kind: 'quiz', word: f.word, type, second } : { kind: 'quiz', word: f.word, type }))
  let carry: SessionItem[] = []
  let from = 0
  let k = 0
  sizes.forEach((size, g) => {
    const group = fresh.slice(from, (from += size))
    out.push(...group.map((f): SessionItem => ({ kind: 'learn', word: f.word })))
    // die bekannten Karten gleichmäßig auf die Gruppen und den Schluss verteilen
    const upto = Math.round(((g + 1) * known.length) / (sizes.length + 1))
    mix([...group.flatMap((f) => quizzes(f, f.types)), ...carry, ...known.slice(k, upto)])
    k = upto
    carry = group.flatMap((f) => quizzes(f, f.later, true))
  })
  mix([...carry, ...known.slice(k)])
  return out
}

/**
 * Erstes Schreiben eines neuen Wortes im Zeichen-Knoten fehlerfrei: Das geplante zweite Schreiben (`second`) desselben
 * Wortes fällt weg, wer es kann, muss es nicht gleich noch einmal zeigen. Gibt die Kartenliste ohne diese Karte zurück
 * (unverändert, wenn keine mehr aussteht).
 */
export function dropSecond(items: readonly SessionItem[], index: number): SessionItem[] {
  const it = items[index]
  if (!it || it.kind !== 'quiz') return [...items]
  const at = items.findIndex(
    (x, i) => i > index && x.kind === 'quiz' && x.second && !x.repeat && x.type === it.type && readingKey(x.word) === readingKey(it.word),
  )
  return at < 0 ? [...items] : [...items.slice(0, at), ...items.slice(at + 1)]
}

/** fällige Karte mit Fälligkeitszeitpunkt (ms) */
export interface DueCard {
  item: SessionItem
  at: number
}

/** Wörter für eine Portion von höchstens `size` Karten, in der Reihenfolge, in der orderSession sie mischt */
function portionOf(
  groups: DueCard[][],
  fresh: { word: Word; types: QuizType[] }[],
  size: number,
): [DueCard[][], { word: Word; types: QuizType[] }[]] {
  type Block = { due: DueCard[] } | { fresh: { word: Word; types: QuizType[] } }
  const blocks: Block[] = []
  let r = 0
  fresh.forEach((f, n) => {
    const upto = Math.round(((n + 1) * groups.length) / (fresh.length + 1))
    while (r < upto) blocks.push({ due: groups[r++] })
    blocks.push({ fresh: f })
  })
  while (r < groups.length) blocks.push({ due: groups[r++] })
  const takeDue: DueCard[][] = []
  const takeFresh: { word: Word; types: QuizType[] }[] = []
  let count = 0
  for (const b of blocks) {
    const n = 'due' in b ? b.due.length : 1 + b.fresh.types.length
    if (count > 0 && count + n > size) break
    count += n
    if ('due' in b) takeDue.push(b.due)
    else takeFresh.push(b.fresh)
  }
  return [takeDue, takeFresh]
}

/**
 * So viele Karten hat eine Runde unter „Zeichen üben“ höchstens (ohne die Kopien nach „Nochmal“): Wer viel fällig
 * hat, übt in Portionen und kann nach jeder aufhören. Die nächste Portion plant die Runde neu aus dem, was dann noch
 * fällig ist; jede Bewertung ist da schon gespeichert.
 */
export const PORTION = 20

/**
 * Sitzung anordnen:
 * - Wiederholungen: Wörter nach ihrer am längsten fälligen Karte, die Karten reihum (erst von jedem Wort eine,
 *   dann die nächste); von einem Wort Schreiben zuerst, dann Bedeutung, Töne, Pinyin (QUIZ_PRIORITY)
 * - neue Wörter (Kennenlern-Karte, dann die Abfragen in zufälliger Folge) gleichmäßig dazwischen
 * - zuletzt mit interleave() auf Abstand gebracht
 * `size`: höchstens so viele Karten (PORTION). Ein Wort kommt dann ganz oder gar nicht in die Runde, mit allen seinen
 * fälligen Karten oder als neues Wort samt Abfrage; dran sind die am längsten fälligen Wörter, neue gleichmäßig
 * dazwischen wie in der ganzen Runde. Ein einzelnes Wort mit mehr Karten kommt trotzdem, sonst bliebe die Runde leer.
 */
export function orderSession(
  due: DueCard[],
  fresh: { word: Word; types: QuizType[] }[],
  rand: () => number = Math.random,
  size = Infinity,
): SessionItem[] {
  const byWord = new Map<string, DueCard[]>()
  for (const d of due) {
    const k = readingKey(d.item.word)
    byWord.set(k, [...(byWord.get(k) ?? []), d])
  }
  // je Wort Schreiben zuerst (QUIZ_PRIORITY): Was danach kommt, zeigt das Zeichen schon, das Schreiben bliebe nicht ehrlich
  const rank = (d: DueCard) => (d.item.kind === 'quiz' ? QUIZ_PRIORITY.indexOf(d.item.type) : -1)
  const first = (g: DueCard[]) => Math.min(...g.map((d) => d.at))
  let groups = [...byWord.values()].map((g) => g.sort((a, b) => rank(a) - rank(b) || a.at - b.at)).sort((a, b) => first(a) - first(b))
  if (size < groups.reduce((n, g) => n + g.length, 0) + fresh.reduce((n, f) => n + 1 + f.types.length, 0)) {
    ;[groups, fresh] = portionOf(groups, fresh, size)
  }
  const reviews: SessionItem[] = []
  for (let round = 0; groups.some((g) => g.length > round); round++) {
    for (const g of groups) if (round < g.length) reviews.push(g[round].item)
  }

  const queue: SessionItem[] = []
  let r = 0
  fresh.forEach(({ word, types }, n) => {
    const upto = Math.round(((n + 1) * reviews.length) / (fresh.length + 1))
    while (r < upto) queue.push(reviews[r++])
    const quizzes = types.map((type): SessionItem => ({ kind: 'quiz', word, type }))
    queue.push({ kind: 'learn', word }, ...shuffle(quizzes, rand))
  })
  while (r < reviews.length) queue.push(reviews[r++])
  return interleave(queue)
}

/**
 * „Überspringen“ auf der Kennenlern-Karte, ohne ein Zeichen nachgezeichnet zu haben: Das Wort bleibt neu, darum fallen
 * seine weiteren Karten in dieser Runde weg (sonst plante die erste Abfrage es doch ein). Gibt die neue Kartenliste zurück.
 */
export function dropSkipped(items: SessionItem[], index: number): SessionItem[] {
  const key = wordKey(items[index].word)
  return [...items.slice(0, index + 1), ...items.slice(index + 1).filter((it) => wordKey(it.word) !== key)]
}
