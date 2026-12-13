// Gegenüberstellungen (Karte „Gegenüberstellung: …“ in grammar.json, Feld `contrast`, Typen in content.ts): ähnliche
// Sätze zu schwerer Grammatik nebeneinander, etwa 把 oder 被, 看懂了/看得懂/看不懂. Nach der Karte kommen ihre
// Übungen:
//   - „Welcher Satz passt?“ (fits): Eine Lage steht auf Deutsch da, darunter zwei oder drei fast gleiche Sätze. Alle
//     sind richtiges Chinesisch, nur einer passt zur Lage. Wer nur auf Fehler im Satz achtet, findet hier keinen.
//   - „Umformen“ (reshape): Ein Satz soll in die andere Form, gebaut aus Bausteinen wie beim Satzbau. Unter den Bausteinen
//     liegen die Wörter, die nur der Ausgangssatz hat (把 beim Umformen in 被), dazu ein, zwei Ablenker wie sonst.
// In der Lektion kommen alle Übungen der Karte direkt nach ihr (plan.ts, planLesson). Danach kehren sie wieder:
// in Trainings, im Test der Einheit, in der Meisterprüfung (addContrasts, lib/lesson/setup.ts) und unter
// „Üben“ → Grammatik in einer eigenen Liste (planContrast). Die Übungen zählen für den passenden Satz und den
// Zielsatz (itemsOf in exercises.ts).
// Reine Rechenlogik ohne Svelte-Zustand.
import { isContrastCard, type Contrast, type GrammarPoint, type Sentence } from '../content.ts'
import { shuffle, type Rng } from '../rng.ts'
import { buildTiles } from './distractors.ts'
import type { Exercise } from './exercises.ts'
import type { PlanContext } from './plan.ts'

export type Fits = Extract<Exercise, { kind: 'fits' }>
export type Reshape = Extract<Exercise, { kind: 'reshape' }>
export type ContrastExercise = Fits | Reshape

/** Ablenker beim Umformen zusätzlich zu den Wörtern, die nur der Ausgangssatz hat (mindestens einer) */
export const RESHAPE_DISTRACTORS = 2
/** so viele Übungen einer Gegenüberstellung in einem Training, einem Teil des Tests einer Einheit, einer Meisterprüfung */
export const CONTRAST_PER_ROUND = 2

type Ctx = Pick<PlanContext, 'sentence' | 'word' | 'tilePool' | 'rng' | 'course'>

const variantOf = (s: Sentence) => (s.of ? { of: s.of } : {})

/** „Welcher Satz passt?“ Nummer `index` der Karte, Antworten gemischt; fehlt ein Satz: keine Übung */
export function fitsExercise(card: string, contrast: Contrast, index: number, rng: Rng, sentence: Ctx['sentence']): Fits | undefined {
  const c = contrast.choose[index]
  const answer = c && sentence(c.answer)
  if (!answer || !c.wrong.length || !c.wrong.every((id) => sentence(id))) return undefined
  return { kind: 'fits', card, index, id: answer.id, options: shuffle([answer.id, ...c.wrong], rng), ...variantOf(answer) }
}

/**
 * „Umformen“ Nummer `index` der Karte: Bausteine des Zielsatzes, die Wörter, die nur der Ausgangssatz hat, und ein paar
 * Ablenker aus Bekanntem (buildTiles, ohne die Wörter des Ausgangssatzes, die schon als Falle daliegen)
 */
export function reshapeExercise(card: string, contrast: Contrast, index: number, ctx: Ctx): Reshape | undefined {
  const r = contrast.reshape?.[index]
  const from = r && ctx.sentence(r.from)
  const to = r && ctx.sentence(r.to)
  if (!from || !to) return undefined
  const traps = [...new Set(from.words.filter((k) => !to.words.includes(k)))]
  const pool = ctx.tilePool.filter((k) => !traps.includes(k) && !from.words.includes(k))
  const built = buildTiles(to, pool, ctx.word, RESHAPE_DISTRACTORS, ctx.rng, { course: ctx.course })
  return { kind: 'reshape', card, index, id: to.id, from: from.id, tiles: shuffle([...built, ...traps], ctx.rng), ...variantOf(to) }
}

/** Alle Übungen einer Karte in ihrer Reihenfolge: erst „Welcher Satz passt?“, dann „Umformen“ */
export function contrastExercises(card: Pick<GrammarPoint, 'id' | 'contrast'>, ctx: Ctx): ContrastExercise[] {
  if (!isContrastCard(card)) return []
  const out: ContrastExercise[] = []
  card.contrast.choose.forEach((_, i) => {
    const e = fitsExercise(card.id, card.contrast, i, ctx.rng, ctx.sentence)
    if (e) out.push(e)
  })
  card.contrast.reshape?.forEach((_, i) => {
    const e = reshapeExercise(card.id, card.contrast, i, ctx)
    if (e) out.push(e)
  })
  return out
}

/**
 * Höchstens `max` Übungen aus den Karten `cards` für eine Runde (Training, Test, Meisterprüfung): zufällige Karten und
 * Aufgaben, „Welcher Satz passt?“ und „Umformen“ im Wechsel, damit beide drankommen
 */
export function pickContrasts(cards: readonly Pick<GrammarPoint, 'id' | 'contrast'>[], ctx: Ctx, max = CONTRAST_PER_ROUND): ContrastExercise[] {
  const all = shuffle(
    cards.flatMap((c) => contrastExercises(c, ctx)),
    ctx.rng,
  )
  const fits = all.filter((e) => e.kind === 'fits')
  const reshape = all.filter((e) => e.kind === 'reshape')
  const out: ContrastExercise[] = []
  for (let i = 0; out.length < max && i < all.length; i++) {
    if (i < fits.length) out.push(fits[i])
    if (out.length < max && i < reshape.length) out.push(reshape[i])
  }
  return out
}

/**
 * Übungen `extra` gleichmäßig in die Runde verteilen, nie ganz an den Anfang (erst ankommen) und nie zwei direkt
 * hintereinander; die Reihenfolge der Runde bleibt sonst, wie sie ist
 */
export function addContrasts(plan: readonly Exercise[], extra: readonly Exercise[]): Exercise[] {
  if (!extra.length) return [...plan]
  const out = [...plan]
  const n = extra.length
  // Stellen von hinten einfügen, damit die vorderen sich nicht verschieben
  for (let k = n - 1; k >= 0; k--) {
    const at = Math.min(plan.length, Math.max(1, Math.round((plan.length * (k + 1)) / (n + 1))))
    out.splice(at, 0, extra[k])
  }
  return out
}

/**
 * Was die Sätze einer Gegenüberstellung unterscheidet: je Satz die Stellen der Wörter, die nicht in jedem anderen Satz
 * stehen (把 gegen 被, 看懂 gegen 看得懂). Die Karte und „Welcher Satz passt?“ markieren sie, damit der Blick auf den
 * Unterschied fällt statt auf das Gleiche. Bei nur einem Satz: nichts.
 */
export function contrastMarks(sentences: readonly (readonly string[])[]): number[][] {
  return sentences.map((words, i) => {
    const others = sentences.filter((_, j) => j !== i)
    if (!others.length) return []
    return words.flatMap((k, at) => (others.every((o) => o.includes(k)) ? [] : [at]))
  })
}
