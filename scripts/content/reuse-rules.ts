// Wiederholen und Steigern innerhalb einer Stufe (Lehren aus HSK 3, docs/lerninhalte.md „Was eine Stufe wiederholt“):
// Neues kommt nach seiner Einführung wieder, die Stufe davor bleibt im Gebrauch, und die Texte werden zum Ende hin länger.
// Gemessen wird erst an einer fertigen Stufe (mit Abschlusstest im Pfad), weil spätere Lektionen beim Bau noch fehlen.
// Pflicht ab REUSE_FROM_LEVEL; ältere Stufen entstanden vor diesen Regeln und bekommen nur Hinweise. Eine Stufe in zwei
// Teilen (ab HSK 5, Unit.teil) misst jeden Teil wie eine eigene Stufe, sobald sein Test im Pfad steht (Teil 1: der
// Zwischentest), damit Teil 1 fertig sein kann, bevor es Teil 2 gibt; die Stufe davor von Teil 2 ist Teil 1.
//
// 1. Jedes neue Wort steht in mindestens MIN_SENTENCES Lernsätzen der Stufe.
// 2. Jede Regelkarte kommt in mindestens MIN_LATER_LESSONS späteren Lektionen wieder. Erkannt an ihren Schlüsselwörtern:
//    neue Wörter ihrer Lektion, die als eigenes Stück in den Mustern der Karte stehen (把, 虽然 …). Hat eine Karte mehrere
//    (Sammelkarten wie 重新 / 再次 / 往往 / 偶尔), muss jedes für sich so oft wiederkommen. Karten ohne eigenes neues Wort
//    (Muster aus bekannten Wörtern wie 再也不, 不是 … 而是) misst die Regel an ihren Mustern: Eine Lektion zählt, wenn ein
//    Lernsatz die chinesischen Stücke eines Musters in dieser Reihenfolge enthält. Karten, deren Muster gar kein
//    Chinesisch enthalten, Kultur-Karten und Gegenüberstellungen misst die Regel nicht.
// 3. Mindestens MIN_PREV_SHARE der neuen Wörter der Stufe davor stehen in Lernsätzen dieser Stufe.
// 4. Jede Hälfte der Stufe hat eine Wiederholungslektion ohne neue Wörter (kind „neu“, words leer).
// 5. Geschichten (ohne Alltagstexte), Gespräche und Podcasts werden spürbar länger: Im letzten Drittel des Pfads haben sie
//    im Mittel mindestens MIN_TEXT_GROWTH mehr Schriftzeichen als im ersten. Ein paar Zeichen mehr reichen nicht, denn ab
//    HSK 4 sollen die letzten Rollen den oberen Rand des Textbands erreichen (text-shape.ts). In einer Stufe in zwei
//    Teilen gilt das Wachstum über die ganze Stufe (erstes Drittel von Teil 1 → letztes Drittel von Teil 2), Teil 2
//    beginnt nicht kürzer, als Teil 1 endet, und innerhalb eines Teils werden die Texte nicht kürzer. Wüchse jeder Teil
//    für sich um 15 %, begänne Teil 2 wieder kurz (Sägezahn), und die Podcasts kämen über den Rand des Textbands.
// 6. Register (ab CROSS_FROM_LEVEL): Jeder Zeitungsartikel und jeder Podcast enthält mindestens REGISTER_MIN verschiedene
//    schriftsprachliche Bindewörter (CONNECTIVES ohne die alltäglichen 但是, 虽然, 而且 und ohne 使). Die HSK-Prüfung
//    schreibt ab Stufe 5 mit ihnen; der Testbericht HSK 5 fand sie im Lernstoff kaum, der fast nur 可是 nutzte.
//
// Über die Grenzen hinweg (ab CROSS_FROM_LEVEL, davor Hinweise): Was eine Stufe oder Teil 1 aufgebaut hat, soll danach
// nicht verschwinden. Regel 3 zählt nur, ob ein Wort überhaupt vorkommt; der Testbericht HSK 5 fand, dass die Regeln
// von HSK 4 und von Teil 1 danach kaum wiederkamen, obwohl die Prüfung sie braucht.
// 7. Jede Regelkarte der Stufe davor kommt in mindestens MIN_LATER_LESSONS Lektionen dieser Stufe wieder, gemessen wie
//    Regel 2 über die ganze Stufe, sobald alle Teile fertig sind. Jede Regelkarte von Teil 1 kommt in so vielen
//    Lektionen von Teil 2 wieder.
// 8. Jedes Bindewort aus CONNECTIVES steht in mindestens MIN_CONNECTIVE Lernsätzen der Stufe und in jedem Teil in
//    mindestens MIN_CONNECTIVE_PART, damit es nicht nur am Anfang der Stufe vorkommt.
import type { Problems } from './rules.ts'

export const REUSE_FROM_LEVEL = 4
export const MIN_SENTENCES = 3
export const MIN_LATER_LESSONS = 3
export const MIN_PREV_SHARE = 0.8
export const MIN_TEXT_GROWTH = 0.15
export const CROSS_FROM_LEVEL = 5
export const REGISTER_MIN = 2
export const MIN_CONNECTIVE = 10
export const MIN_CONNECTIVE_PART = 5
/** Bindewörter, die geschriebene Texte tragen und die HSK-Prüfung ab Stufe 5 voraussetzt (Testbericht HSK 5) */
export const CONNECTIVES = [
  '因此', '然而', '由于', '甚至', '于是', '对于', '此外', '尤其', '并且', '不仅',
  '即使', '尽管', '使', '但是', '虽然', '而且', '否则', '无论', '随着', '偶尔',
] as const
/** zählen nicht fürs Register: 但是, 虽然 und 而且 sind auch im Gespräch alltäglich, 使 ist kein Bindewort */
const EVERYDAY = new Set(['但是', '虽然', '而且', '使'])

interface Item {
  id: string
  kind: string
  words?: string[]
  grammar?: string[]
  parts?: { words?: string[]; grammar?: string | string[] }[]
}
interface Card {
  id: string
  title: string
  patterns?: { form: string }[]
  contrast?: unknown
}
interface Text {
  id: string
  form?: string
  lines: { zh: string; words?: string[] }[]
}
export interface ReuseLevel {
  level: number
  units: { id: string; teil?: number; lessons: Item[] }[]
  sentences: { id: string; words: string[]; zh?: string }[]
  grammar: Card[]
  stories?: Text[]
  conversations?: Text[]
  podcasts?: Text[]
}

const MAX_EXAMPLES = 8
const surface = (k: string) => k.split('|')[0]
const han = (t: Text) => t.lines.reduce((n, l) => n + [...l.zh].filter((c) => c >= '\u4e00' && c <= '\u9fff').length, 0)
const list = (xs: string[]) => xs.slice(0, MAX_EXAMPLES).join(', ') + (xs.length > MAX_EXAMPLES ? ` … (${xs.length})` : '')
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

/**
 * Die chinesischen Stücke eines Musters in Reihenfolge, je Stück die Möglichkeiten: „重新 / 再次 + Verb“ → [[重新, 再次]],
 * „把 + Ding + 往 + Ort“ → [[把], [往]]. Was in Klammern steht (Pinyin, Freiwilliges), zählt nicht.
 */
export function patternPieces(form: string): string[][] {
  const tokens = form.replace(/\([^)]*\)/g, ' ').match(/[\u4e00-\u9fff]+|\//g) ?? []
  const pieces: string[][] = []
  tokens.forEach((tok, i) => {
    if (tok === '/') return
    if (i > 0 && tokens[i - 1] === '/' && pieces.length) pieces[pieces.length - 1].push(tok)
    else pieces.push([tok])
  })
  return pieces
}

/** Ob ein Satz die Stücke eines Musters in dieser Reihenfolge enthält (je Stück eine der Möglichkeiten) */
export function followsPattern(zh: string, pieces: readonly string[][]): boolean {
  let at = 0
  for (const options of pieces) {
    const hits = options.map((o) => [zh.indexOf(o, at), o.length]).filter(([i]) => i >= 0)
    if (!hits.length) return false
    const [i, len] = hits.reduce((a, b) => (b[0] < a[0] ? b : a))
    at = i + len
  }
  return true
}

/** Woran eine Regelkarte zu erkennen ist: ein Schlüsselwort oder, wenn sie keins hat, ihre Muster */
interface Marker {
  card: string
  title: string
  key?: string
  patterns?: string[][][]
}

/** die Erkennungszeichen der Regelkarten, die eine Lektion einführt (wie Regel 2 sie misst) */
function markersOf(l: Item, cards: ReadonlyMap<string, Card>): { markers: Marker[]; unmeasured: number } {
  const markers: Marker[] = []
  let unmeasured = 0
  const ids = new Set([...(l.grammar ?? []), ...(l.parts ?? []).flatMap((p) => (p.grammar === undefined ? [] : [p.grammar].flat()))])
  for (const id of ids) {
    const card = cards.get(id)
    if (!card || card.contrast || card.title.startsWith('Kultur')) continue
    const patterns = (card.patterns ?? []).map((p) => patternPieces(p.form)).filter((p) => p.length)
    const pieces = new Set(patterns.flat(2))
    // jedes Schlüsselwort für sich, damit bei Sammelkarten keins verschwindet
    const keys = (l.words ?? []).filter((k) => pieces.has(surface(k)))
    if (keys.length) markers.push(...keys.map((key) => ({ card: id, title: card.title, key })))
    else if (patterns.length) markers.push({ card: id, title: card.title, patterns })
    else unmeasured++
  }
  return { markers, unmeasured }
}

const describe = (m: Marker) =>
  m.key
    ? `${m.card} ${m.title} (${surface(m.key)}`
    : `${m.card} ${m.title} (Muster ${[...new Set(m.patterns!.map((p) => p.map((o) => o.join('/')).join(' … ')))].join(' | ')}`

/** Lernsätze einer Stufe oder eines Teils, nach Lektion: ihre Wörter und ihr Chinesisch */
function byLesson(sentences: ReuseLevel['sentences']) {
  const words = new Map<string, Set<string>>()
  const texts = new Map<string, string[]>()
  for (const s of sentences) {
    const lid = lessonOfSentence(s.id)
    if (s.zh) texts.set(lid, [...(texts.get(lid) ?? []), s.zh])
    const set = words.get(lid) ?? new Set<string>()
    for (const k of s.words) set.add(k)
    words.set(lid, set)
  }
  /** in wie vielen dieser Lektionen die Karte vorkommt */
  const count = (m: Marker, lessons: readonly string[]) =>
    lessons.filter((lid) =>
      m.key ? words.get(lid)?.has(m.key) : (texts.get(lid) ?? []).some((zh) => m.patterns!.some((p) => followsPattern(zh, p))),
    ).length
  return { words, count }
}

/** Mittel der Schriftzeichen im ersten und letzten Drittel der Texte, in Pfad-Reihenfolge; unter 6 Texten nichts */
function thirds(texts: readonly Text[], position: ReadonlyMap<string, number>): { first: number; last: number } | undefined {
  const placed = texts.filter((t) => position.has(t.id)).sort((a, b) => position.get(a.id)! - position.get(b.id)!)
  if (placed.length < 6) return undefined
  const third = Math.floor(placed.length / 3)
  return { first: mean(placed.slice(0, third).map(han)), last: mean(placed.slice(-third).map(han)) }
}

const textKinds = (lv: ReuseLevel) =>
  [
    ['Geschichten', (lv.stories ?? []).filter((t) => !t.form)],
    ['Gespräche', lv.conversations ?? []],
    ['Podcasts', lv.podcasts ?? []],
  ] as const

/** die Erkennungszeichen aller Regelkarten, die eine Stufe oder ein Teil einführt */
const cardsOf = (lv: ReuseLevel) => {
  const cards = new Map(lv.grammar.map((g) => [g.id, g]))
  return lv.units.flatMap((u) => u.lessons).filter((l) => l.kind === 'neu').flatMap((l) => markersOf(l, cards).markers)
}

/** in wie vielen Lernsätzen jedes Bindewort steht */
const connectiveCounts = (sentences: ReuseLevel['sentences']): [string, number][] =>
  CONNECTIVES.map((c) => [c, sentences.filter((s) => s.words.some((k) => surface(k) === c)).length])

/** die verschiedenen schriftsprachlichen Bindewörter eines Textes (nach seinen Wörtern, sonst nach den Zeichen) */
function registerWords(t: Text): string[] {
  const found = new Set<string>()
  for (const line of t.lines) {
    const words = line.words?.map(surface)
    for (const c of CONNECTIVES) {
      if (EVERYDAY.has(c)) continue
      if (words ? words.includes(c) : line.zh.includes(c)) found.add(c)
    }
  }
  return [...found]
}

/** Lektion eines Satzes: h3-l14-s29 → h3-l14 (Abwandlungen h3-l14-v03 ebenso) */
const lessonOfSentence = (id: string) => id.slice(0, id.lastIndexOf('-'))

/** Was eine Regel misst: eine Stufe oder einer ihrer Teile, mit den Lernsätzen seiner Lektionen */
interface Stage extends ReuseLevel {
  name: string
  teil?: number
}

/** eine Stufe, oder bei einer Stufe in zwei Teilen jeder Teil für sich */
export function stagesOf(lv: ReuseLevel): Stage[] {
  const teile = [...new Set(lv.units.map((u) => u.teil).filter((t): t is number => t !== undefined))].sort()
  if (!teile.length) return [{ ...lv, name: `HSK ${lv.level}` }]
  return teile.map((teil) => {
    const units = lv.units.filter((u) => u.teil === teil)
    const ids = new Set(units.flatMap((u) => u.lessons.map((l) => l.id)))
    return { ...lv, name: `HSK ${lv.level}, Teil ${teil}`, teil, units, sentences: lv.sentences.filter((x) => ids.has(lessonOfSentence(x.id))) }
  })
}

export function checkReuse(levels: readonly ReuseLevel[]): { summary: string; problems: Problems; notes: string[] } {
  const problems: Problems = []
  const notes: string[] = []
  const sorted = [...levels].sort((a, b) => a.level - b.level)
  const newWordsOf = (lv: ReuseLevel) => lv.units.flatMap((u) => u.lessons.filter((l) => l.kind === 'neu').flatMap((l) => l.words ?? []))
  const stages = sorted.flatMap(stagesOf)
  let judged = 0

  for (const lv of stages) {
    const path = lv.units.flatMap((u) => u.lessons)
    if (!path.some((l) => l.kind === 'test')) continue // Stufe noch im Bau
    judged++
    const strict = lv.level >= REUSE_FROM_LEVEL
    const report = (rule: string, bad: string[]) => {
      if (!bad.length) return
      if (strict) problems.push(...bad.map((b) => `${lv.name}, ${rule}: ${b}`))
      else notes.push(`${lv.name} (vor diesen Regeln gebaut), ${rule}: ${list(bad)}`)
    }
    const lessons = path.filter((l) => l.kind === 'neu')
    const order = lessons.map((l) => l.id)
    const sentenceCount = new Map<string, number>()
    for (const s of lv.sentences) for (const k of new Set(s.words)) sentenceCount.set(k, (sentenceCount.get(k) ?? 0) + 1)
    const { count } = byLesson(lv.sentences)

    // 1. neue Wörter in mindestens MIN_SENTENCES Lernsätzen
    report(
      `neues Wort in weniger als ${MIN_SENTENCES} Lernsätzen`,
      newWordsOf(lv)
        .filter((k) => (sentenceCount.get(k) ?? 0) < MIN_SENTENCES)
        .map((k) => `${surface(k)} (${sentenceCount.get(k) ?? 0})`),
    )

    // 2. Regelkarten in mindestens MIN_LATER_LESSONS späteren Lektionen
    const cards = new Map(lv.grammar.map((g) => [g.id, g]))
    const fewLater: string[] = []
    let unmeasured = 0
    for (const [i, l] of lessons.entries()) {
      const found = markersOf(l, cards)
      unmeasured += found.unmeasured
      for (const m of found.markers) {
        const later = count(m, order.slice(i + 1))
        if (later < MIN_LATER_LESSONS) fewLater.push(`${describe(m)}: ${later})`)
      }
    }
    report(`Regelkarte in weniger als ${MIN_LATER_LESSONS} späteren Lektionen`, fewLater)
    if (unmeasured) notes.push(`${lv.name}: ${unmeasured} Regelkarten ohne chinesisches Muster, Wiederkehr nicht gemessen`)

    // 3. Wortschatz der Stufe davor im Gebrauch (bei Teil 2 einer Stufe in zwei Teilen: Teil 1)
    const prev =
      lv.teil === 2
        ? stages.find((x) => x.level === lv.level && x.teil === 1)
        : (() => {
            const p = sorted.find((x) => x.level === lv.level - 1)
            return p && { ...p, name: `HSK ${p.level}` }
          })()
    if (prev) {
      const prevWords = [...new Set(newWordsOf(prev))]
      const unused = prevWords.filter((k) => !sentenceCount.has(k))
      const share = 1 - unused.length / prevWords.length
      if (share < MIN_PREV_SHARE)
        report(
          `nur ${Math.round(share * 100)} % der Wörter von ${prev.name} in Lernsätzen (mindestens ${Math.round(MIN_PREV_SHARE * 100)} %), fehlen etwa`,
          [list(unused.map(surface))],
        )
    }

    // 4. Wiederholungslektion ohne neue Wörter in jeder Hälfte
    const half = Math.ceil(lv.units.length / 2)
    const halves = [lv.units.slice(0, half), lv.units.slice(half)]
    report(
      'Hälfte ohne Wiederholungslektion (Lektion ohne neue Wörter)',
      halves
        .map((h, i) => ({ h, i }))
        .filter(({ h }) => h.length && !h.some((u) => u.lessons.some((l) => l.kind === 'neu' && !(l.words ?? []).length)))
        .map(({ h, i }) => `${i === 0 ? 'erste' : 'zweite'} Hälfte (${h[0].id} bis ${h[h.length - 1].id})`),
    )

    const cross = (rule: string, bad: string[]) => (lv.level >= CROSS_FROM_LEVEL ? report(rule, bad) : bad.length && notes.push(`${lv.name}, ${rule}: ${list(bad)}`))

    // 7. Regelkarten von Teil 1 kommen in Teil 2 wieder
    if (lv.teil === 2 && prev) {
      const fewer = cardsOf(prev)
        .map((m) => ({ m, n: count(m, order) }))
        .filter(({ n }) => n < MIN_LATER_LESSONS)
        .map(({ m, n }) => `${describe(m)}: ${n})`)
      cross(`Regelkarte von Teil 1 in weniger als ${MIN_LATER_LESSONS} Lektionen von Teil 2`, fewer)
    }

    // 8. Bindewörter in jedem Teil (für die ganze Stufe unten)
    if (lv.teil && lv.level >= CROSS_FROM_LEVEL) {
      const few = connectiveCounts(lv.sentences)
        .filter(([, n]) => n < MIN_CONNECTIVE_PART)
        .map(([c, n]) => `${c} (${n})`)
      report(`Bindewort in weniger als ${MIN_CONNECTIVE_PART} Lernsätzen des Teils`, few)
    }

    // 5. Texte werden spürbar länger; ein Teil einer Stufe in zwei Teilen wird nur nicht kürzer (die 15 % gelten unten
    // über die ganze Stufe)
    const position = new Map(path.map((l, i) => [l.id, i]))
    const growth = lv.teil ? 0 : MIN_TEXT_GROWTH
    for (const [name, texts] of textKinds(lv)) {
      const t = thirds(texts, position)
      if (t && t.last < t.first * (1 + growth))
        report(growth ? `Texte werden nicht um ${Math.round(growth * 100)} % länger` : 'Texte werden zum Ende des Teils kürzer', [
          `${name}: im letzten Drittel ${Math.round(t.last)} Schriftzeichen, im ersten ${Math.round(t.first)}`,
        ])
    }

    // 6. Register: Zeitungsartikel und Podcasts mit schriftsprachlichen Bindewörtern
    if (lv.level >= CROSS_FROM_LEVEL) {
      const thin = [...(lv.stories ?? []).filter((t) => t.form === 'artikel'), ...(lv.podcasts ?? [])]
        .filter((t) => position.has(t.id))
        .map((t) => ({ t, found: registerWords(t) }))
        .filter(({ found }) => found.length < REGISTER_MIN)
        .map(({ t, found }) => `${t.id} (${found.join(', ') || 'keins'})`)
      report(`Zeitungsartikel oder Podcast mit weniger als ${REGISTER_MIN} schriftsprachlichen Bindewörtern`, thin)
    }
  }

  // Über die ganze Stufe, sobald alle ihre Teile fertig sind
  for (const lv of sorted) {
    const parts = stagesOf(lv)
    if (!parts.every((x) => x.units.some((u) => u.lessons.some((l) => l.kind === 'test')))) continue
    // Eine Stufe in zwei Teilen ist erst mit Teil 2 fertig: Teil 1 mit seinem Zwischentest misst die Schleife oben
    if (parts.some((x) => x.teil) && !parts.some((x) => x.teil === 2)) continue
    const name = `HSK ${lv.level}`
    const report = (rule: string, bad: string[]) => {
      if (!bad.length) return
      if (lv.level >= CROSS_FROM_LEVEL) problems.push(...bad.map((b) => `${name}, ${rule}: ${b}`))
      else notes.push(`${name} (vor diesen Regeln gebaut), ${rule}: ${list(bad)}`)
    }

    // 7. Regelkarten der Stufe davor kommen in dieser Stufe wieder
    const before = sorted.find((x) => x.level === lv.level - 1)
    if (before) {
      const order = lv.units.flatMap((u) => u.lessons).filter((l) => l.kind === 'neu').map((l) => l.id)
      const { count } = byLesson(lv.sentences)
      report(
        `Regelkarte von HSK ${before.level} in weniger als ${MIN_LATER_LESSONS} Lektionen`,
        cardsOf(before)
          .map((m) => ({ m, n: count(m, order) }))
          .filter(({ n }) => n < MIN_LATER_LESSONS)
          .map(({ m, n }) => `${describe(m)}: ${n})`),
      )
    }

    // 8. Bindewörter in der ganzen Stufe
    if (lv.level >= CROSS_FROM_LEVEL)
      report(
        `Bindewort in weniger als ${MIN_CONNECTIVE} Lernsätzen`,
        connectiveCounts(lv.sentences)
          .filter(([, n]) => n < MIN_CONNECTIVE)
          .map(([c, n]) => `${c} (${n})`),
      )

    if (parts.length < 2) continue
    // 5. Wachstum über die ganze Stufe, und Teil 2 beginnt nicht kürzer, als Teil 1 endet (Pflicht wie die Regeln 1–5)
    const reportText = (rule: string, bad: string[]) =>
      lv.level >= REUSE_FROM_LEVEL ? problems.push(...bad.map((b) => `${name}, ${rule}: ${b}`)) : bad.length && notes.push(`${name}, ${rule}: ${list(bad)}`)
    const [one, two] = parts.map((x) => new Map(x.units.flatMap((u) => u.lessons).map((l, i) => [l.id, i])))
    for (const [kind, texts] of textKinds(lv)) {
      const a = thirds(texts, one)
      const b = thirds(texts, two)
      if (!a || !b) continue
      if (b.last < a.first * (1 + MIN_TEXT_GROWTH))
        reportText(`Texte werden über die Stufe nicht um ${Math.round(MIN_TEXT_GROWTH * 100)} % länger`, [
          `${kind}: im letzten Drittel von Teil 2 ${Math.round(b.last)} Schriftzeichen, im ersten von Teil 1 ${Math.round(a.first)}`,
        ])
      if (b.first < a.last)
        reportText('Teil 2 beginnt mit kürzeren Texten, als Teil 1 endet', [
          `${kind}: im ersten Drittel von Teil 2 ${Math.round(b.first)} Schriftzeichen, im letzten von Teil 1 ${Math.round(a.last)}`,
        ])
    }
  }
  return { summary: `${judged} fertige Stufen oder Teile gemessen, Pflicht ab HSK ${REUSE_FROM_LEVEL}`, problems, notes }
}
