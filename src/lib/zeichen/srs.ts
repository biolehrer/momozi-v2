// Spaced Repetition für „Zeichen üben“ mit FSRS (ts-fsrs), aus Momozì: Jede Abfrageart eines Wortes ist eine eigene
// Karte. Hier liegt alles, was die Datenbank braucht; die Rechenlogik steht in scheduler.ts (Bewertung, nächster
// Termin), plan.ts (was heute dran ist) und order.ts (Reihenfolge). Die Übung zählt für die Tagesserie, gibt aber
// keine XP.
import { createEmptyCard } from 'ts-fsrs'
import { course } from '../course.svelte'
import { db, getMeta, setMeta } from '../db'
import { loadWordList } from '../data'
import { learnedNow } from '../streak.svelte'
import { wordKey, type Word } from '../types'
import { flaggedWords, isHidden } from './marks.svelte'
import { cardId, dayString, overviewOf, planPathRound, planSession, typesFor, type Overview } from './plan'
import { rated } from './comeback'
import { PORTION } from './order'
import { scheduler, type Grade4 } from './scheduler'
import { writeWeight, type SketchGroup } from './sketch'
import { current, FLAGGED, hskSets, lessonWords, LESSONS, practiceDecks, wordsOfDecks, zeichen } from './state.svelte'
import { INTRO_META, SESSION_META, type CardLogRecord, type CardRecord, type QuizType, type Session } from './types'

/** Wie wahrscheinlich man die Karte jetzt noch weiß (0–1, neue Karten 0); ändert nichts */
export function retrievability(c: CardRecord, now = new Date()): number {
  return scheduler.retrievability(c.fsrs, now)
}

export async function allCards(): Promise<CardRecord[]> {
  return (await db()).getAll('cards')
}

async function cardMap(): Promise<Map<string, CardRecord>> {
  return new Map((await allCards()).map((c) => [c.id, c]))
}

/** heute eingeführte neue Wörter (meta INTRO_META: { day, count }) */
export async function introducedToday(): Promise<number> {
  const v = await getMeta<{ day: string; count: number }>(INTRO_META)
  return v && v.day === dayString() ? v.count : 0
}

async function addIntroduced(delta: number) {
  await setMeta(INTRO_META, { day: dayString(), count: Math.max(0, (await introducedToday()) + delta) })
}

/** Wörter für die Übung: die gewählte Quelle (Lektionen oder Meine Decks) oder ein einzelnes Deck, ohne ausgeblendete */
async function practiceWords(deckId?: string): Promise<Word[]> {
  const words = await wordsOfDecks(deckId ? [deckId] : practiceDecks())
  return words.filter((w) => !isHidden(w))
}

/**
 * Überblick über die gewählte Quelle (Lektionen oder Meine Decks), oder nur über ein Deck (dann ohne Tageslimit für neue Wörter: etwa die Vokabeln der
 * letzten Kursstunde). Das Deck „Markiert“ übt alle seine Karten, auch nicht fällige.
 */
export async function overview(deckId?: string): Promise<Overview> {
  const [words, cards, intro] = await Promise.all([practiceWords(deckId), cardMap(), introducedToday()])
  return overviewOf(words, cards, {
    enabled: zeichen.settings.types,
    newLimit: deckId ? Infinity : zeichen.settings.newPerDay - intro,
    everything: deckId === FLAGGED,
    order: course.data?.wordOrder,
    now: Date.now(),
  })
}

/**
 * Neue Übungsrunde: fällige Karten und neue Wörter, angeordnet von orderSession (order.ts), höchstens eine Portion
 * (PORTION). Nach der Portion plant die Runde mit dieser Funktion die nächste aus dem, was dann noch dran ist.
 */
export async function buildSession(deckId?: string): Promise<Session> {
  const [words, cards, intro] = await Promise.all([practiceWords(deckId), cardMap(), introducedToday()])
  const items = planSession(words, cards, {
    enabled: zeichen.settings.types,
    newLimit: deckId ? Infinity : zeichen.settings.newPerDay - intro,
    everything: deckId === FLAGGED,
    order: course.data?.wordOrder,
    size: PORTION,
    now: Date.now(),
  })
  const source = deckId ? undefined : zeichen.settings.source
  return { date: dayString(), deckId, source, items, index: 0, charIndex: 0, stats: { good: 0, again: 0, learned: 0 }, portion: true }
}

/**
 * Runde eines Zeichen-Knotens im Lernpfad (planPathRound): die Wörter des Knotens, auch ausgeblendete (der Knoten gehört
 * zum Lernpfad). Wird nicht als offene Runde gespeichert, eine angefangene Runde unter „Zeichen üben“ bleibt also stehen.
 */
export async function buildPathSession(words: readonly Word[]): Promise<Session> {
  const items = planPathRound(words, await cardMap(), { enabled: zeichen.settings.types, now: Date.now() })
  return { date: dayString(), items, index: 0, charIndex: 0, stats: { good: 0, again: 0, learned: 0, missed: 0 } }
}

export async function saveSession(s: Session) {
  await setMeta(SESSION_META, s)
}

export async function clearSession() {
  await (await db()).delete('meta', SESSION_META)
}

/** Offene Runde von heute mit verbleibenden Aufgaben? Lange Runden aus der Zeit vor den Portionen nicht (Session.portion) */
export async function resumableSession(): Promise<Session | undefined> {
  const s = await getMeta<Session>(SESSION_META)
  if (s && s.date === dayString() && s.index < s.items.length && (s.portion || s.items.length - s.index <= PORTION)) return s
  return undefined
}

/** Alles, was nötig ist, um eine Bewertung zurückzunehmen („Rückgängig“) */
export interface RatingUndo {
  id: string
  /** Karte vor der Bewertung (undefined: gab es noch nicht) */
  prev: CardRecord | undefined
  logKey: number
}

/**
 * Bewertung speichern: 1 Nochmal, 2 Schwer, 3 Gut, 4 Leicht (scheduler.ts; die Karte danach: rated in comeback.ts). Zählt für
 * die Tagesserie. `practice`: nur ins Protokoll, die Karte bleibt, wie sie ist (Wiederholung nach „Nochmal“, zweites
 * Schreiben im Zeichen-Knoten; schedules in order.ts). Gibt es die Karte noch nicht oder wurde sie nie bewertet, zählt
 * die Antwort trotzdem. `flawless`: Schreiben ohne Fehler, Tipp und Lösung (WriteQuiz). Mit Gut oder Leicht kommen
 * dann Töne und Pinyin des Wortes später (`clean`, plan.ts). `at`: Zeitpunkt der Bewertung; die Runde gibt den
 * Zeitpunkt mit, zu dem sie die Zeile unter den Tasten berechnet hat (comeback.ts), damit die Karte genau dann
 * wiederkommt.
 */
export async function rateCard(
  word: Word,
  type: QuizType,
  grade: Grade4,
  practice = false,
  flawless = true,
  at = new Date(),
): Promise<RatingUndo> {
  const k = wordKey(word)
  const id = cardId(k, type)
  const d = await db()
  const existing = await d.get('cards', id)
  const record = rated({ existing, id, wordKey: k, type, grade, at, practice, flawless })
  const tx = d.transaction(['cards', 'cardLog'], 'readwrite')
  const log: CardLogRecord = { cardId: id, type, rating: grade, at: at.getTime(), ...(record ? {} : { practice: true }) }
  const writes: Promise<unknown>[] = [tx.objectStore('cardLog').add(log)]
  if (record) writes.push(tx.objectStore('cards').put(record))
  const [logKey] = await Promise.all([...writes, tx.done])
  await learnedNow()
  return { id, prev: existing, logKey: logKey as number }
}

/** Bewertung zurücknehmen: Karte genau wie vorher, Eintrag im Protokoll weg */
export async function undoRating(u: RatingUndo) {
  const d = await db()
  const tx = d.transaction(['cards', 'cardLog'], 'readwrite')
  await Promise.all([
    u.prev ? tx.objectStore('cards').put(u.prev) : tx.objectStore('cards').delete(u.id),
    tx.objectStore('cardLog').delete(u.logKey),
    tx.done,
  ])
}

/** Neues Wort gilt als eingeführt: leere Karten anlegen, Tageszähler erhöhen. Gibt die neu angelegten Karten zurück. */
export async function markIntroduced(word: Word): Promise<string[]> {
  const d = await db()
  const k = wordKey(word)
  const now = new Date()
  const created: string[] = []
  const tx = d.transaction('cards', 'readwrite')
  for (const type of typesFor(word, zeichen.settings.types)) {
    const id = cardId(k, type)
    if (!(await tx.store.get(id))) {
      await tx.store.put({ id, wordKey: k, type, fsrs: createEmptyCard(now), createdAt: now.getTime() })
      created.push(id)
    }
  }
  await tx.done
  await addIntroduced(1)
  return created
}

/** Kennenlernen zurücknehmen: angelegte (leere) Karten löschen, Tageszähler wieder senken */
export async function undoIntroduced(created: string[]) {
  const d = await db()
  const tx = d.transaction('cards', 'readwrite')
  for (const id of created) await tx.store.delete(id)
  await tx.done
  await addIntroduced(-1)
}

export async function wordProgress(word: Word): Promise<Map<QuizType, CardRecord>> {
  const list = await (await db()).getAllFromIndex('cards', 'byWord', wordKey(word))
  return new Map(list.map((c) => [c.type, c]))
}

/** Schlüssel aller schon eingeführten Wörter */
export async function introducedKeys(): Promise<Set<string>> {
  return new Set((await allCards()).map((c) => c.wordKey))
}

/**
 * Wörter zum freien Zeichnen, nach Deck: die Schreibwörter der abgeschlossenen Lektionen, alle markierten Wörter (auch
 * noch nicht geübte, die sind bewusst gewählt) und aus den übrigen Decks die schon eingeführten. Ausgeblendete nie.
 */
export async function sketchGroups(): Promise<SketchGroup[]> {
  const known = await introducedKeys()
  const shown = (w: Word) => !isHidden(w)
  const learned = (w: Word) => known.has(wordKey(w)) && shown(w)
  const groups: SketchGroup[] = [
    { id: LESSONS, name: 'Aus deinen Lektionen', words: lessonWords().filter(shown) },
    { id: FLAGGED, name: 'Markiert', words: flaggedWords().map(current).filter(shown) },
    ...zeichen.decks.map((d) => ({ id: d.id, name: d.name, words: d.words.map(current).filter(learned) })),
  ]
  for (const s of hskSets()) groups.push({ id: s.id, name: s.name, words: (await loadWordList(s.id)).words.filter(learned) })
  return groups.filter((g) => g.words.length)
}

/** Gewicht je Wort (wordKey) beim freien Zeichnen: Wörter, deren Schreib-Karte man bald vergessen würde, öfter */
export async function writeWeights(words: readonly Word[]): Promise<Map<string, number>> {
  const cards = await cardMap()
  const now = new Date()
  return new Map(
    words.map((w) => {
      const c = cards.get(cardId(wordKey(w), 'write'))
      return [wordKey(w), writeWeight(c ? retrievability(c, now) : 0)]
    }),
  )
}
