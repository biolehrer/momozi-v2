// Gedächtnis für den Lernpfad: Wie sicher sitzt ein Wort, ein Satz? Einfache Lernkartei (Leitner-System) mit
// wachsenden Abständen. Nach jeder Lektion oder Wiederholung wird jedes geübte Element einmal bewertet: ohne Fehler
// eine Stufe hoch, mit Fehler zwei Stufen zurück. Die Wiederholung holt fällige und schwache Elemente zuerst.
// Dazu merkt sich die Kartei je Element, in welcher Übungsform es zuletzt schwerfiel (`weak`: Hören, Lesen, ins
// Chinesische, Nachsprechen …), damit die Wiederholung es genau so abfragt.
// Reine Rechenlogik ohne Speicher, damit sie sich testen lässt (gespeichert wird in lib/progress.svelte.ts).

/** Element-IDs: "w:<Wortschlüssel>", "s:<Satz-ID>" */
export type ItemId = string

export const wordItem = (key: string): ItemId => `w:${key}`
export const sentenceItem = (id: string): ItemId => `s:${id}`

export interface MemoryItem {
  id: ItemId
  /** Fach der Lernkartei, 0 = unsicher */
  box: number
  /** fällig ab (Zeitpunkt in ms) */
  due: number
  /** wie oft geübt (je Sitzung einmal gezählt) */
  seen: number
  /** wie oft mit Fehler */
  wrong: number
  /** zuletzt geübt */
  last: number
  /** richtige Runden in Folge seit dem letzten Fehler (fehlt bei Einträgen von vor diesem Feld: runOf) */
  run?: number
  /**
   * Schwächen je Übungsform (fehlt: keine bekannt): Geht der erste Versuch einer Runde in dieser Form daneben, wächst
   * der Wert, gelingt er, schrumpft er (noteForm). Formen wie formOf in lib/lesson/exercises.ts: Wörter 'zh-de',
   * 'audio-zh', 'de-zh', 'type-de', 'type-audio' (tippen), Sätze 'R', 'H', 'B', 'D', 'T' (tippen), dazu 'speak' fürs Nachsprechen
   * eines Worts.
   */
  weak?: Record<string, number>
}

/** so weit wächst eine Schwäche höchstens: Nach drei gelungenen Versuchen ist sie wieder weg */
export const WEAK_MAX = 3
/** Nachsprechen zählt nur halb: Die Prüfung ohne KI lehnt auch richtig Gesprochenes manchmal ab */
export const SPEAK_WEIGHT = 0.5
/** Form fürs Nachsprechen */
export const SPEAK_FORM = 'speak'

/** Abstand je Fach in Tagen: Fach 1 morgen wieder, Fach 2 in zwei Tagen … */
export const INTERVAL_DAYS = [0, 1, 2, 4, 8, 16, 32, 64] as const
export const MAX_BOX = INTERVAL_DAYS.length - 1

const DAY = 24 * 60 * 60 * 1000

/** Beginn des Tages in n Tagen (Gerätezeit) – so ist ein Element den ganzen Tag über fällig, nicht erst abends */
function startOfDayIn(now: number, days: number): number {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + days)
  return d.getTime()
}

/** Ergebnis einer Sitzung eintragen: ohne Fehler eine Stufe hoch, mit Fehler zwei zurück */
export function rememberResult(prev: MemoryItem | undefined, id: ItemId, correct: boolean, now: number): MemoryItem {
  const box = correct ? Math.min(MAX_BOX, (prev?.box ?? 0) + 1) : Math.max(0, (prev?.box ?? 0) - 2)
  return {
    id,
    box,
    due: box === 0 ? now : startOfDayIn(now, INTERVAL_DAYS[box]),
    seen: (prev?.seen ?? 0) + 1,
    wrong: (prev?.wrong ?? 0) + (correct ? 0 : 1),
    last: now,
    run: correct ? (prev ? runOf(prev) : 0) + 1 : 0,
    ...(prev?.weak ? { weak: prev.weak } : {}),
  }
}

/** Ersten Versuch einer Runde in einer Übungsform eintragen: daneben wächst die Schwäche, gelungen schrumpft sie */
export function noteForm(weak: Readonly<Record<string, number>> | undefined, form: string, correct: boolean): Record<string, number> | undefined {
  const out = { ...weak }
  const step = correct ? -1 : form === SPEAK_FORM ? SPEAK_WEIGHT : 1
  const v = Math.min(WEAK_MAX, Math.max(0, (out[form] ?? 0) + step))
  if (v > 0) out[form] = v
  else delete out[form]
  return Object.keys(out).length ? out : undefined
}

/** Schlüssel für den ersten Versuch je Element und Form in einer Runde (Session.forms) */
export const formResultKey = (id: ItemId, form: string) => `${id}|${form}`

/**
 * Ergebnis einer Runde für die Lernkartei: `first` je Element (Fach, Fälligkeit), `forms` je Element und Form
 * (formResultKey; Schwächen). Formen ohne Eintrag in `first` (Nachsprechen) ändern nur die Schwächen eines Elements,
 * das schon in der Kartei steht.
 */
export function rememberRound(
  prev: (id: ItemId) => MemoryItem | undefined,
  first: Readonly<Record<ItemId, boolean>>,
  forms: Readonly<Record<string, boolean>>,
  now: number,
): MemoryItem[] {
  const out = new Map<ItemId, MemoryItem>()
  for (const [id, ok] of Object.entries(first)) out.set(id, rememberResult(prev(id), id, ok, now))
  for (const [k, ok] of Object.entries(forms)) {
    const cut = k.lastIndexOf('|')
    const id = k.slice(0, cut)
    const item = out.get(id) ?? prev(id)
    if (!item) continue
    const next: MemoryItem = { ...item, weak: noteForm(item.weak, k.slice(cut + 1), ok) }
    if (!next.weak) delete next.weak
    out.set(id, next)
  }
  return [...out.values()]
}

/** Form, in der ein Element zuletzt am schwersten fiel, unter den möglichen `forms`; ohne bekannte Schwäche undefined */
export function weakestForm<F extends string>(item: MemoryItem | undefined, forms: readonly F[]): F | undefined {
  let best: F | undefined
  let max = 0
  for (const f of forms) {
    const v = item?.weak?.[f] ?? 0
    if (v > max) {
      max = v
      best = f
    }
  }
  return best
}

/** Richtige Runden in Folge; Einträge von vor diesem Feld zählen so viele, wie ihr Fach hoch ist (bestmögliche Schätzung) */
export function runOf(item: MemoryItem): number {
  return item.run ?? item.box
}

/**
 * Ging das Element beim letzten Mal daneben (in der letzten Runde ein Fehler)? Dann kennzeichnet eine Lektion es als
 * Wiederholung, die „zuletzt gewackelt“ hat (DueMark in lib/lesson/exercises.ts)
 */
export function wasShaky(item: MemoryItem): boolean {
  return item.wrong > 0 && runOf(item) === 0
}

/** Fach, ab dem ein Element als sicher gilt: in mindestens drei Runden richtig (Fehler werfen zwei Fächer zurück) */
export const SECURE_BOX = 3

/**
 * Sicher gelernt: mindestens im Fach SECURE_BOX und beim letzten Mal ohne Fehler. Nach einem Fehler ist ein Element
 * erst wieder sicher, wenn es danach einmal richtig war (und dann noch mindestens im Fach SECURE_BOX liegt).
 */
export function isSecure(item: MemoryItem | undefined): boolean {
  return !!item && item.box >= SECURE_BOX && runOf(item) >= 1
}

/** beim Springen übersprungene Wörter: so viele werden je Tag zum ersten Mal fällig (assumeKnown) */
export const ASSUMED_PER_DAY = 10

/**
 * Wörter, die man beim Vorspringen übersprungen hat (lib/path/placement.ts, skippedWords), als vermutlich bekannt in die
 * Lernkartei: Fach SECURE_BOX, aber noch nicht sicher (run 0), bis eine Wiederholung es zeigt. Damit nicht alles auf einmal
 * kommt, werden ab morgen je Tag ASSUMED_PER_DAY fällig, in der Reihenfolge des Pfads. Schon vorhandene Einträge bleiben,
 * wie sie sind (`have`).
 */
export function assumeKnown(ids: readonly ItemId[], have: (id: ItemId) => boolean, now: number): MemoryItem[] {
  const fresh = [...new Set(ids)].filter((id) => !have(id))
  return fresh.map((id, i) => ({
    id,
    box: SECURE_BOX,
    due: startOfDayIn(now, 1 + Math.floor(i / ASSUMED_PER_DAY)),
    seen: 0,
    wrong: 0,
    last: now,
    run: 0,
  }))
}

export function isDue(item: MemoryItem, now: number): boolean {
  return item.due <= now
}

/**
 * Elemente für eine Wiederholung: zuerst die fälligen (unsichere vor sicheren, häufige Fehler zuerst, am längsten
 * überfällige zuerst), danach – falls noch Platz ist und `fill` gesetzt – die schwächsten noch nicht fälligen.
 */
export function pickForReview(items: readonly MemoryItem[], n: number, now: number, fill = true): MemoryItem[] {
  const byNeed = (a: MemoryItem, b: MemoryItem) => a.box - b.box || b.wrong - a.wrong || a.due - b.due
  const due = items.filter((i) => isDue(i, now)).sort(byNeed)
  if (due.length >= n || !fill) return due.slice(0, n)
  const rest = items.filter((i) => !isDue(i, now)).sort(byNeed)
  return [...due, ...rest].slice(0, n)
}

/** Stand der Lernkartei für „Üben“: fällige Wörter und Sätze und wann das Nächste fällig wird */
export interface DueSummary {
  words: number
  sentences: number
  /** in wie vielen Tagen das nächste noch nicht fällige Element fällig wird (1 = morgen); null, wenn keins wartet */
  nextInDays: number | null
}

export function dueSummary(items: Iterable<MemoryItem>, now: number): DueSummary {
  let words = 0
  let sentences = 0
  let next: number | null = null
  for (const item of items) {
    if (isDue(item, now)) {
      if (item.id.startsWith('w:')) words++
      else if (item.id.startsWith('s:')) sentences++
    } else {
      const days = daysUntilDue(item, now)
      if (next === null || days < next) next = days
    }
  }
  return { words, sentences, nextInDays: next }
}

/**
 * Ab so vielen fälligen Wörtern und Sätzen fragt das Fenster einer neuen Lektion im Lernpfad „Erst wiederholen?“:
 * eine volle Runde „Wiederholen“ (REVIEW_ITEMS in lesson/setup.ts). Bei 40 reichte eine Runde schon nicht mehr.
 */
export const DUE_NUDGE = 20

/** Ist so viel fällig, dass der Pfad vor einer neuen Lektion zum Wiederholen rät (DUE_NUDGE)? */
export function tooMuchDue(summary: Pick<DueSummary, 'words' | 'sentences'>): boolean {
  return summary.words + summary.sentences >= DUE_NUDGE
}

/** Wie viele Tage bis zur Fälligkeit (0 = heute fällig) – für Anzeigen */
export function daysUntilDue(item: MemoryItem, now: number): number {
  return Math.max(0, Math.ceil((item.due - startOfDayIn(now, 0)) / DAY))
}
