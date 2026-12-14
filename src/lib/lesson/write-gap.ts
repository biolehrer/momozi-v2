// Zeichen in die Lücke schreiben (ab HSK 3; Anzeige: components/lesson/WriteGap.svelte in views/Lesson.svelte), wie
// Schreiben Teil 1 der HSK-3-Prüfung: ein bekannter Satz, in einem Wort fehlt ein Zeichen, darüber steht sein Pinyin,
// darunter die Übersetzung. Man schreibt das Zeichen Strich für Strich aus dem Gedächtnis.
// Gefragt werden nur Zeichen, die man schon geschrieben hat: Sie stecken in einem Wort mit Karte „Schreiben“ (ein
// Zeichen-Knoten im Pfad oder „Zeichen üben“ hat sie angelegt), wie bei der Schreibübung (writing.ts). Der Satz stammt
// aus der Runde selbst und kommt erst, nachdem man mit ihm gearbeitet hat, mit etwas Abstand: Dann ist er bekannt, das
// Zeichen steht aber nicht mehr vor Augen, und keine spätere Übung desselben Satzes wird verraten (Satz bauen nach dem
// Deutschen etwa). Sparsam wie die Schreibübung: in einem Teil einer Lektion eine, sonst höchstens zwei.
// Zählt als Antwort, aber weder für die Lernkartei der Sätze noch für den Lernstand von „Zeichen üben“: Es ist nur ein
// Zeichen eines Worts, keine Abfrage des ganzen Worts.
// Reine Rechenlogik ohne Svelte-Zustand.
import { HEARD_ALIKE } from './answer.ts'
import type { Exercise } from './exercises.ts'
import type { Rng } from '../rng.ts'

/** erst ab dieser HSK-Stufe (die Prüfung fragt es ab HSK 3) */
export const GAP_WRITE_MIN_LEVEL = 3
/** höchstens so viele in einem Teil einer Lektion (auch im Test einer Rolle) */
export const GAP_WRITE_PER_PART = 1
/** höchstens so viele in einem Training oder einer Wiederholung */
export const GAP_WRITE_PER_ROUND = 2
/** so viele Übungen liegen mindestens zwischen dem letzten Auftauchen des Satzes und der Lücke */
export const GAP_WRITE_DISTANCE = 2
/**
 * Vorrang für Zeichen der eigenen HSK-Stufe (zur Dringlichkeit writeNeed dazu): Sie sind frisch gelernt und genau die,
 * die die Prüfung der Stufe schreiben lässt; sonst kämen meist die häufigsten Zeichen dran (们, 有, 在). Fälliges
 * (writeNeed ab 1) bleibt davor.
 */
export const GAP_LEVEL_BONUS = 0.5
/** Ergebnis der Zeichenfläche (WritingPad), das noch als gewusst zählt: höchstens ein Fehler oder Tipp, keine Lösung */
export const GAP_WRITE_SLIPS = 1

/**
 * Zeichen, die nie in die Lücke kommen: 他, 她 und 它 klingen gleich, und oft passen zwei (他们 und 她们 heißen
 * beide „sie“). Die Hörübungen lassen sie aus demselben Grund gelten (HEARD_ALIKE in answer.ts).
 */
export const NO_GAP_CHARS: ReadonlySet<string> = new Set(HEARD_ALIKE)

export type WriteGap = Extract<Exercise, { kind: 'write-gap' }>

/** was die Auswahl von einem Satz wissen muss */
export interface GapSentence {
  zh: string
  /** Wortschlüssel in Satzfolge (Zeichen|Pinyin) */
  words: readonly string[]
}

/** Sätze, die eine Übung zeigt (auch die Sätze zur Wahl bei „Welcher Satz passt?“ und den Ausgangssatz beim Umformen) */
export function sentencesShown(e: Exercise): string[] {
  switch (e.kind) {
    case 'build':
    case 'translate':
    case 'gap':
    case 'type-sentence':
    case 'write-gap':
      return [e.id]
    case 'fits':
      return [...e.options]
    case 'reshape':
      return [e.from, e.id]
    default:
      return []
  }
}

/** Sätze, mit denen man in einer Übung gearbeitet hat (danach gelten sie als bekannt) */
function sentencesWorked(e: Exercise): string[] {
  switch (e.kind) {
    case 'build':
    case 'translate':
    case 'gap':
    case 'type-sentence':
    case 'fits':
    case 'reshape':
      return [e.id]
    default:
      return []
  }
}

/** das Zeichen, das in die Lücke gehört */
export function gapChar(s: GapSentence, gap: number, char: number): string {
  return [...(s.words[gap] ?? '').split('|')[0]][char] ?? ''
}

/**
 * Mögliche Lücken in einem Satz: Zeichen, die man schreiben kann (`canWrite`), in Wörtern, die `canWord` erlaubt (keine
 * Namen), ohne 他/她/它 und ohne Zeichen, die im Satz noch einmal stehen (sonst könnte man es abschreiben). `skip`:
 * Zeichen, die die Runde schon anders schreiben lässt.
 */
export function gapsIn(
  s: GapSentence,
  canWrite: (char: string) => boolean,
  canWord: (key: string) => boolean,
  skip: ReadonlySet<string> = new Set(),
): { gap: number; char: number; c: string }[] {
  const count = new Map<string, number>()
  for (const c of s.zh) count.set(c, (count.get(c) ?? 0) + 1)
  const out: { gap: number; char: number; c: string }[] = []
  s.words.forEach((key, gap) => {
    if (!canWord(key)) return
    ;[...key.split('|')[0]].forEach((c, char) => {
      if (/\p{Script=Han}/u.test(c) && !NO_GAP_CHARS.has(c) && !skip.has(c) && count.get(c) === 1 && canWrite(c)) out.push({ gap, char, c })
    })
  })
  return out
}

/**
 * Lücken zum Schreiben einstreuen: Die Runde wird in `max` gleich lange Abschnitte geteilt, in jedem kommt höchstens
 * eine Lücke dazu; Abschnitte ohne passenden Satz füllen die anderen auf. Ein Satz kommt in Frage, sobald man mit ihm
 * gearbeitet hat (gebaut, übersetzt, ergänzt, getippt); die Lücke steht mindestens GAP_WRITE_DISTANCE Übungen nach
 * seinem letzten Auftauchen in der Runde, damit danach keine Übung desselben Satzes mehr kommt. Nie direkt neben einer
 * Schreibübung. Gesucht wird das Zeichen mit dem größten `need` (wie dringend es geschrieben werden sollte), sonst ein
 * zufälliges; jedes Zeichen und jeder Satz höchstens einmal. Zeichen von Wörtern, die die Runde schreiben lässt, nicht.
 */
export function addGapWriting(
  plan: readonly Exercise[],
  sentence: (id: string) => GapSentence | undefined,
  canWrite: (char: string) => boolean,
  canWord: (key: string) => boolean,
  rng: Rng,
  max = GAP_WRITE_PER_ROUND,
  need: (char: string) => number = () => 0,
): Exercise[] {
  const lastAt = new Map<string, number>()
  const worked = new Set<string>()
  const skip = new Set<string>()
  plan.forEach((e, at) => {
    for (const id of sentencesShown(e)) lastAt.set(id, at)
    for (const id of sentencesWorked(e)) worked.add(id)
    if (e.kind === 'write') for (const c of e.key.split('|')[0]) skip.add(c)
  })
  const nearWrite = (at: number) => plan[at - 1]?.kind === 'write' || plan[at]?.kind === 'write'
  type Candidate = { at: number; ex: WriteGap; c: string; need: number }
  const candidates: Candidate[] = []
  for (const id of worked) {
    const s = sentence(id)
    if (!s) continue
    let at = (lastAt.get(id) ?? 0) + 1 + GAP_WRITE_DISTANCE
    while (at <= plan.length && nearWrite(at)) at++
    if (at > plan.length) continue
    for (const g of gapsIn(s, canWrite, canWord, skip)) {
      candidates.push({ at, ex: { kind: 'write-gap', id, gap: g.gap, char: g.char }, c: g.c, need: need(g.c) })
    }
  }
  const chosen: Candidate[] = []
  const free = (c: Candidate) => !chosen.some((x) => x.c === c.c || x.ex.id === c.ex.id || x.at === c.at)
  /** aus `list` das dringendste Zeichen, bei Gleichstand ein zufälliges */
  const pick = (list: Candidate[]): Candidate | undefined => {
    const open = list.filter(free)
    const most = Math.max(0, ...open.map((c) => c.need))
    const top = most > 0 ? open.filter((c) => c.need === most) : open
    return top.length ? top[Math.floor(rng() * top.length)] : undefined
  }
  for (let k = 0; k < max; k++) {
    const from = Math.floor((plan.length * k) / max)
    const to = k === max - 1 ? plan.length + 1 : Math.floor((plan.length * (k + 1)) / max)
    const c = pick(candidates.filter((c) => c.at >= from && c.at < to))
    if (c) chosen.push(c)
  }
  while (chosen.length < max) {
    const c = pick(candidates)
    if (!c) break
    chosen.push(c)
  }
  const out = [...plan]
  for (const c of chosen.sort((a, b) => b.at - a.at)) out.splice(c.at, 0, c.ex)
  return out
}

/** Ergebnis der Zeichenfläche: gewusst, wenn ohne Lösung und mit höchstens GAP_WRITE_SLIPS Fehlern oder Tipps */
export function gapWrittenRight(r: { mistakes: number; tips: number; hinted: boolean }): boolean {
  return !r.hinted && r.mistakes + r.tips <= GAP_WRITE_SLIPS
}

/**
 * Was man schreiben kann: die Zeichen der Wörter mit Karte „Schreiben“ (`cards`: Wortschlüssel, Dringlichkeit
 * writeNeed aus writing.ts, Wort der eigenen HSK-Stufe?), je Zeichen der größte Vorrang seiner Wörter
 */
export function writtenChars(cards: Iterable<[key: string, need: number, sameLevel: boolean]>): Map<string, number> {
  const out = new Map<string, number>()
  for (const [key, writeNeed, sameLevel] of cards) {
    const need = writeNeed + (sameLevel ? GAP_LEVEL_BONUS : 0)
    for (const c of key.split('|')[0]) {
      if (/\p{Script=Han}/u.test(c)) out.set(c, Math.max(need, out.get(c) ?? 0))
    }
  }
  return out
}
