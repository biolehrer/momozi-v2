// Übung „Zeichen ergänzen“ (Anzeige: components/lesson/CompleteChar.svelte, components/zeichen/HalfGlyph.svelte): ein
// bekanntes Wort, ein Zeichen darin nur halb, der fehlende Baustein ist aus einer kleinen Auswahl zu wählen, wie in
// Schreiben Teil 1 der HSK-2-Prüfung. Reine Rechenlogik ohne Svelte-Zustand.
import type { CompleteFile, CompleteItem, CompletePlace } from '../content.ts'
import { shuffle, type Rng } from '../rng.ts'
import type { Exercise } from '../lesson/exercises.ts'

/** Feld für den fehlenden Baustein in SVG-Koordinaten (1024 × 1024, y nach unten): sein Umriss mit etwas Luft */
export interface Slot {
  x: number
  y: number
  w: number
  h: number
}

/** so viel Luft um den Umriss des fehlenden Bausteins (Einheiten der Strichdaten) */
const SLOT_PAD = 40
/** kleinste Seite des Felds: Schmale Bausteine wie 讠 sollen nicht wie ein Strich aussehen */
const SLOT_MIN = 180

/**
 * Umriss der Striche `strokes` (Pfade der Strichdaten: y zählt nach oben, Grundlinie bei 900) als Feld in
 * SVG-Koordinaten, mit Luft und Mindestgröße, innerhalb des Kästchens. Grob über die Stützpunkte der Pfade, wie cropBox.
 */
export function slotBox(strokes: readonly string[]): Slot | null {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const d of strokes) {
    const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = nums[i]
      const y = 900 - nums[i + 1]
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
  }
  if (!isFinite(x0)) return null
  const grow = (a: number, b: number): [number, number] => {
    const lo = a - SLOT_PAD
    const hi = b + SLOT_PAD
    const missing = Math.max(0, SLOT_MIN - (hi - lo))
    return [lo - missing / 2, hi + missing / 2]
  }
  const [gx0, gx1] = grow(x0, x1)
  const [gy0, gy1] = grow(y0, y1)
  const cx0 = Math.max(24, gx0)
  const cy0 = Math.max(24, gy0)
  const cx1 = Math.min(1000, gx1)
  const cy1 = Math.min(1000, gy1)
  const r = Math.round
  return { x: r(cx0), y: r(cy0), w: r(cx1 - cx0), h: r(cy1 - cy0) }
}

// ---------------------------------------------------------------------------------------------------------------------
// Aufgaben bauen
//
// Antwort ist immer ein erreichter Baustein (Seite „Bausteine“, reachedBausteine), falsche Antworten sind andere
// erreichte Bausteine, die an derselben Stelle eines Zeichens stehen können (links, rechts, oben, unten; abgelesen an
// allen Aufgaben). Sicher falsch heißt: Der Baustein steckt nicht schon im Zeichen (seine Zeichen und alsoIn, wie bei
// „Bausteine üben“), und ergäbe er ein anderes Zeichen, ist das Wort damit kein Wort gleicher Bedeutung (他们/她们).
// Ergibt ein falscher Baustein ein bekanntes Zeichen (日 + 青 = 晴), kommt er bevorzugt dran: Daran lernt man am meisten.


/** Zeichen → seine Aufgaben (meist eine) */
export type CompleteIndex = ReadonlyMap<string, readonly CompleteItem[]>

export function completeIndex(files: readonly (CompleteFile | undefined)[], reviewed: (f: CompleteFile) => boolean): CompleteIndex {
  const out = new Map<string, CompleteItem[]>()
  for (const f of files) {
    if (!f || !reviewed(f)) continue
    for (const it of f.items) out.set(it.char, [...(out.get(it.char) ?? []), it])
  }
  return out
}

/** Bausteine je Stelle, an der sie in einer Aufgabe fehlen */
export function partsByPlace(index: CompleteIndex): Map<CompletePlace, Set<string>> {
  const out = new Map<CompletePlace, Set<string>>()
  for (const items of index.values())
    for (const it of items) out.set(it.place, new Set([...(out.get(it.place) ?? []), it.part]))
  return out
}

/** ein erreichter Baustein, soweit es hier darauf ankommt */
export interface CompleteCard {
  part: string
  de: string
  /** Zeichen, in denen man ihn sieht (chars und alsoIn): dort ist er keine falsche Antwort */
  seen: ReadonlySet<string>
}

/** Antworten je Aufgabe, wenn es genug gibt */
export const COMPLETE_OPTIONS = 4
/** weniger als drei wären fast ein Münzwurf */
export const COMPLETE_MIN_OPTIONS = 3

type Complete = Extract<Exercise, { kind: 'complete' }>

/**
 * Aufgabe zum Wort `key` (Zeichen `s`): ein Zeichen mit Aufgabe, dessen Baustein erreicht ist (zufällig, wenn es
 * mehrere gibt), dazu bis zu drei falsche Bausteine. `formed(at, ch)`: Schlüssel des Einzelworts `ch`, wenn es eins gibt
 * (für die Rückmeldung); `clash(at, ch)`: wäre das Wort mit `ch` an Stelle `at` ein Wort gleicher Bedeutung? Ohne
 * passende Aufgabe oder mit zu wenigen falschen Antworten: undefined.
 */
export function completeTask(
  key: string,
  s: string,
  index: CompleteIndex,
  cards: readonly CompleteCard[],
  rng: Rng,
  formed: (ch: string) => string | undefined = () => undefined,
  clash: (at: number, ch: string) => boolean = () => false,
): Complete | undefined {
  const byPart = new Map(cards.map((c) => [c.part, c]))
  const places = partsByPlace(index)
  const chars = [...s]
  const found = chars.flatMap((ch, at) => (index.get(ch) ?? []).filter((it) => byPart.has(it.part)).map((it) => ({ it, at })))
  for (const { it, at } of shuffle(found, rng)) {
    const fits = places.get(it.place) ?? new Set<string>()
    const wrong = cards.filter((c) => {
      if (c.part === it.part || !fits.has(c.part) || c.seen.has(it.char)) return false
      const other = it.forms?.[c.part]
      return !other || !clash(at, other)
    })
    if (wrong.length + 1 < COMPLETE_MIN_OPTIONS) continue
    // erst die, die ein bekanntes Zeichen ergäben (höchstens eine), dann die übrigen
    const mixed = shuffle(wrong, rng)
    const withForm = mixed.filter((c) => it.forms?.[c.part] && formed(it.forms[c.part]))
    const first = withForm.slice(0, 1)
    const rest = mixed.filter((c) => !first.includes(c)).slice(0, COMPLETE_OPTIONS - 1 - first.length)
    const opt = (c: CompleteCard) => {
      const other = it.forms?.[c.part]
      const k = other ? formed(other) : undefined
      return k ? { part: c.part, de: c.de, forms: k } : { part: c.part, de: c.de }
    }
    const options = shuffle([byPart.get(it.part)!, ...first, ...rest], rng).map(opt)
    return {
      kind: 'complete',
      key,
      at,
      part: it.part,
      hide: [...it.hide],
      options,
      ...(it.noMeaning ? { noMeaning: true } : {}),
    }
  }
  return undefined
}

/** höchstens so viele Aufgaben „Zeichen ergänzen“ in einem Training oder einer Wiederholung */
export const COMPLETE_PER_ROUND = 3
/** höchstens so viele in einem Teil einer Lektion */
export const COMPLETE_PER_PART = 2
/** so viele in einem Teil des Tests einer Einheit, wo es passende Wörter gibt: Dort gehört die Übung fest dazu */
export const COMPLETE_PER_TEST_PART = 3

/** Wörter, die eine Übung zeigt (wie in writing.ts) */
function keysOf(e: Exercise): string[] {
  switch (e.kind) {
    case 'word-intro':
    case 'infer':
    case 'word-choice':
    case 'type':
    case 'speak':
    case 'write':
    case 'complete':
      return [e.key]
    case 'pairs':
      return e.keys
    default:
      return []
  }
}

/**
 * Aufgaben „Zeichen ergänzen“ einstreuen, wie das Schreiben (writing.ts): Die Runde wird in `max` gleich lange
 * Abschnitte geteilt, in jedem kommt möglichst eine Aufgabe dazu (hat ein Abschnitt kein passendes Wort, füllen andere
 * Wörter der Runde auf, bis `max` erreicht ist), für ein Wort einer Wortabfrage, direkt vor der
 * ersten Übung der Runde, die das Wort zeigt (sonst stünde das ganze Zeichen kurz vorher da), nie ganz am Anfang.
 * Wörter, die die Runde vorstellt, tippen oder schreiben lässt, nicht. `task` baut die Aufgabe (completeTask) oder
 * findet keine. Zählt nicht für die Lernkartei der Wörter (itemsOf). Ohne passendes Wort bleibt die Runde, wie sie ist.
 */
export function addCompleting(plan: readonly Exercise[], task: (key: string) => Complete | undefined, rng: Rng, max = COMPLETE_PER_ROUND): Exercise[] {
  const firstAt = new Map<string, number>()
  const skip = new Set<string>()
  plan.forEach((e, at) => {
    for (const k of keysOf(e)) if (!firstAt.has(k)) firstAt.set(k, at)
    if (e.kind === 'word-intro' || e.kind === 'type' || e.kind === 'write' || e.kind === 'complete') skip.add(e.key)
  })
  const candidates: { at: number; key: string }[] = []
  for (const e of plan) {
    if (e.kind !== 'word-choice' || skip.has(e.key) || candidates.some((c) => c.key === e.key)) continue
    const at = firstAt.get(e.key) ?? 0
    if (at >= 1) candidates.push({ at, key: e.key })
  }
  const chosen: { at: number; ex: Complete }[] = []
  for (let k = 0; k < max; k++) {
    const from = Math.floor((plan.length * k) / max)
    const to = Math.floor((plan.length * (k + 1)) / max)
    for (const c of shuffle(candidates.filter((c) => c.at >= from && c.at < to && !chosen.some((x) => x.ex.key === c.key)), rng)) {
      const ex = task(c.key)
      if (ex) {
        chosen.push({ at: c.at, ex })
        break
      }
    }
  }
  // Abschnitte ohne passendes Wort: mit den übrigen Wörtern auffüllen
  for (const c of shuffle(candidates, rng)) {
    if (chosen.length >= max) break
    if (chosen.some((x) => x.ex.key === c.key || x.at === c.at)) continue
    const ex = task(c.key)
    if (ex) chosen.push({ at: c.at, ex })
  }
  const out = [...plan]
  for (const c of chosen.sort((a, b) => b.at - a.at)) out.splice(c.at, 0, c.ex)
  return out
}
