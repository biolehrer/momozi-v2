// Wiederholen und Steigern innerhalb einer Stufe (Lehren aus HSK 3, docs/lerninhalte.md „Was eine Stufe wiederholt“):
// Neues kommt nach seiner Einführung wieder, die Stufe davor bleibt im Gebrauch, und die Texte werden zum Ende hin länger.
// Gemessen wird erst an einer fertigen Stufe (mit Abschlusstest im Pfad), weil spätere Lektionen beim Bau noch fehlen.
// Pflicht ab REUSE_FROM_LEVEL; ältere Stufen entstanden vor diesen Regeln und bekommen nur Hinweise.
//
// 1. Jedes neue Wort steht in mindestens MIN_SENTENCES Lernsätzen der Stufe.
// 2. Jede Regelkarte kommt in mindestens MIN_LATER_LESSONS späteren Lektionen wieder. Erkannt an ihren Schlüsselwörtern:
//    neue Wörter ihrer Lektion, die in den Mustern der Karte stehen (把, 虽然 …). Karten ohne solche Wörter (reine
//    Satzbauregeln), Kultur-Karten und Gegenüberstellungen misst die Regel nicht.
// 3. Mindestens MIN_PREV_SHARE der neuen Wörter der Stufe davor stehen in Lernsätzen dieser Stufe.
// 4. Jede Hälfte der Stufe hat eine Wiederholungslektion ohne neue Wörter (kind „neu“, words leer).
// 5. Geschichten (ohne Alltagstexte), Gespräche und Podcasts werden spürbar länger: Im letzten Drittel des Pfads haben sie
//    im Mittel mindestens MIN_TEXT_GROWTH mehr Schriftzeichen als im ersten. Ein paar Zeichen mehr reichen nicht, denn ab
//    HSK 4 sollen die letzten Rollen den oberen Rand des Textbands erreichen (text-shape.ts).
import type { Problems } from './rules.ts'

export const REUSE_FROM_LEVEL = 4
export const MIN_SENTENCES = 3
export const MIN_LATER_LESSONS = 3
export const MIN_PREV_SHARE = 0.8
export const MIN_TEXT_GROWTH = 0.15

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
  lines: { zh: string }[]
}
export interface ReuseLevel {
  level: number
  units: { id: string; lessons: Item[] }[]
  sentences: { id: string; words: string[] }[]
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

/** Lektion eines Satzes: h3-l14-s29 → h3-l14 (Abwandlungen h3-l14-v03 ebenso) */
const lessonOfSentence = (id: string) => id.slice(0, id.lastIndexOf('-'))

export function checkReuse(levels: readonly ReuseLevel[]): { summary: string; problems: Problems; notes: string[] } {
  const problems: Problems = []
  const notes: string[] = []
  const sorted = [...levels].sort((a, b) => a.level - b.level)
  const newWordsOf = (lv: ReuseLevel) => lv.units.flatMap((u) => u.lessons.filter((l) => l.kind === 'neu').flatMap((l) => l.words ?? []))
  let judged = 0

  for (const lv of sorted) {
    const path = lv.units.flatMap((u) => u.lessons)
    if (!path.some((l) => l.kind === 'test')) continue // Stufe noch im Bau
    judged++
    const strict = lv.level >= REUSE_FROM_LEVEL
    const report = (rule: string, bad: string[]) => {
      if (!bad.length) return
      if (strict) problems.push(...bad.map((b) => `HSK ${lv.level}, ${rule}: ${b}`))
      else notes.push(`HSK ${lv.level} (vor diesen Regeln gebaut), ${rule}: ${list(bad)}`)
    }
    const lessons = path.filter((l) => l.kind === 'neu')
    const order = lessons.map((l) => l.id)
    const wordsByLesson = new Map<string, Set<string>>()
    const sentenceCount = new Map<string, number>()
    for (const s of lv.sentences) {
      const lid = lessonOfSentence(s.id)
      const set = wordsByLesson.get(lid) ?? new Set<string>()
      for (const k of new Set(s.words)) {
        set.add(k)
        sentenceCount.set(k, (sentenceCount.get(k) ?? 0) + 1)
      }
      wordsByLesson.set(lid, set)
    }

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
      const ids = new Set([...(l.grammar ?? []), ...(l.parts ?? []).flatMap((p) => (p.grammar === undefined ? [] : [p.grammar].flat()))])
      for (const id of ids) {
        const card = cards.get(id)
        if (!card || card.contrast || card.title.startsWith('Kultur')) continue
        const forms = (card.patterns ?? []).map((p) => p.form).join(' ')
        const keys = (l.words ?? []).filter((k) => forms.includes(surface(k)))
        if (!keys.length) {
          unmeasured++
          continue
        }
        const later = order.slice(i + 1).filter((lid) => keys.some((k) => wordsByLesson.get(lid)?.has(k))).length
        if (later < MIN_LATER_LESSONS) fewLater.push(`${id} ${card.title} (${keys.map(surface).join(' ')}: ${later})`)
      }
    }
    report(`Regelkarte in weniger als ${MIN_LATER_LESSONS} späteren Lektionen`, fewLater)
    if (unmeasured) notes.push(`HSK ${lv.level}: ${unmeasured} Regelkarten ohne eigenes Schlüsselwort, Wiederkehr nicht gemessen`)

    // 3. Wortschatz der Stufe davor im Gebrauch
    const prev = sorted.find((x) => x.level === lv.level - 1)
    if (prev) {
      const prevWords = [...new Set(newWordsOf(prev))]
      const unused = prevWords.filter((k) => !sentenceCount.has(k))
      const share = 1 - unused.length / prevWords.length
      if (share < MIN_PREV_SHARE)
        report(
          `nur ${Math.round(share * 100)} % der Wörter von HSK ${prev.level} in Lernsätzen (mindestens ${Math.round(MIN_PREV_SHARE * 100)} %), fehlen etwa`,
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

    // 5. Texte werden spürbar länger
    const position = new Map(path.map((l, i) => [l.id, i]))
    for (const [name, texts] of [
      ['Geschichten', (lv.stories ?? []).filter((t) => !t.form)],
      ['Gespräche', lv.conversations ?? []],
      ['Podcasts', lv.podcasts ?? []],
    ] as const) {
      const placed = texts.filter((t) => position.has(t.id)).sort((a, b) => position.get(a.id)! - position.get(b.id)!)
      if (placed.length < 6) continue
      const third = Math.floor(placed.length / 3)
      const first = mean(placed.slice(0, third).map(han))
      const last = mean(placed.slice(-third).map(han))
      if (last < first * (1 + MIN_TEXT_GROWTH))
        report(`Texte werden nicht um ${Math.round(MIN_TEXT_GROWTH * 100)} % länger`, [
          `${name}: im letzten Drittel ${Math.round(last)} Schriftzeichen, im ersten ${Math.round(first)}`,
        ])
    }
  }
  return { summary: `${judged} fertige Stufen gemessen, Pflicht ab HSK ${REUSE_FROM_LEVEL}`, problems, notes }
}
