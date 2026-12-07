// Nur für Tests: Änderungen aus merge.ts auf einen Lernstand im Speicher anwenden, so wie store.ts sie in die
// Datenbank schreibt.
import type { Lernstand } from './lernstand'
import { afterReset, type LernstandChanges } from './merge'

/** Änderungen so anwenden, wie store.ts sie schreibt */
export function applied(local: Lernstand, c: LernstandChanges): Lernstand {
  const put = <T>(list: readonly T[], next: readonly T[], key: (x: T) => string) => {
    const m = new Map(list.map((x) => [key(x), x]))
    for (const x of next) m.set(key(x), x)
    return [...m.values()]
  }
  if (c.resetBefore !== undefined) local = afterReset(local, c.resetBefore)
  return {
    ...local,
    lessons: put(local.lessons, c.lessons, (l) => l.lessonId),
    items: put(local.items, c.items, (i) => i.id),
    activity: [...local.activity, ...c.activity],
    days: put(local.days, c.days, (d) => d.day),
    cards: put(local.cards, c.cards, (x) => x.id),
    cardLog: [...local.cardLog, ...c.cardLog],
    decks: put(local.decks, c.decksPut, (d) => d.id).filter((d) => !c.decksDelete.includes(d.id)),
    ...c.meta,
    settings: c.meta.settings ?? local.settings,
    zeichenSettings: c.meta.zeichenSettings ?? local.zeichenSettings,
  }
}
