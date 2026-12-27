// Einstellungen von „Zeichen üben“ als reine Rechenlogik ohne Svelte-Zustand (Tests: settings.test.ts); den Zustand
// hält lib/zeichen/state.svelte.ts.
//
// „Üben starten“ übt entweder die Wörter der geschafften Lektionen und Teile (anfangs gewählt) oder „Meine Decks“: die
// Decks, die man selbst eingeschaltet hat, um gezielt zu lernen. Von sich aus ist nichts weiter eingeschaltet.
import { QUIZ_TYPES, type CustomDeck, type PracticeSource, type QuizType, type ZeichenSettings } from './types.ts'

/** automatisches Deck: alle neuen Wörter der geschafften Lektionen und Teile (lessonDeckKeys) */
export const LESSONS = 'lektionen'
/** automatisches Deck: alle markierten Wörter */
export const FLAGGED = 'markiert'

export const DEFAULT_ZEICHEN: ZeichenSettings = {
  newPerDay: 10,
  types: Object.fromEntries(QUIZ_TYPES.map((t) => [t, true])) as Record<QuizType, boolean>,
  source: 'lessons',
  activeDecks: [],
}

/** Die automatischen Decks lassen sich nicht unter „Meine Decks“ einschalten */
function ownOnly(ids: readonly string[]): string[] {
  return [...new Set(ids)].filter((id) => id !== LESSONS && id !== FLAGGED)
}

/**
 * Gespeicherte Einstellungen lesen, fehlende Felder mit den Vorgaben füllen. Die erste Fassung kannte noch keinen
 * Umschalter (`source` fehlt): Dort waren „Aus deinen Lektionen“ und das beim ersten Öffnen angelegte, leere „Mein Deck“
 * von sich aus eingeschaltet. Diese Vorgaben fallen weg; selbst eingeschaltete Decks mit Wörtern bleiben eingeschaltet.
 */
export function readSettings(
  saved: Partial<ZeichenSettings> | undefined,
  decks: readonly Pick<CustomDeck, 'id' | 'words'>[],
): ZeichenSettings {
  const s: ZeichenSettings = {
    ...structuredClone(DEFAULT_ZEICHEN),
    ...saved,
    types: { ...DEFAULT_ZEICHEN.types, ...saved?.types },
  }
  if (saved && saved.source === undefined) {
    const empty = new Set(decks.filter((d) => d.words.length === 0).map((d) => d.id))
    s.activeDecks = (saved.activeDecks ?? []).filter((id) => !empty.has(id))
  }
  if (s.source !== 'own') s.source = 'lessons'
  s.activeDecks = ownOnly(s.activeDecks ?? [])
  return s
}

/** Decks hinter „Üben starten“ */
export function practiceDeckIds(s: Pick<ZeichenSettings, 'source' | 'activeDecks'>): string[] {
  return s.source === 'own' ? ownOnly(s.activeDecks) : [LESSONS]
}

/** Gehört eine offene Runde zur gewählten Quelle? Runden der ersten Fassung (ohne Quelle) gelten für beide. */
export function sessionMatches(session: { deckId?: string; source?: PracticeSource }, source: PracticeSource): boolean {
  return !!session.deckId || !session.source || session.source === source
}

/**
 * Setzt „Üben“ eine offene Runde fort, statt neu zu planen? Ja, wenn sie dasselbe übt: dasselbe Deck, oder ohne Deck
 * die gewählte Quelle. So geht nach dem Neuladen der Seite (etwa wenn das Handy die App im Hintergrund beendet hat)
 * nichts von der Runde verloren.
 */
export function sameRound(session: { deckId?: string; source?: PracticeSource }, deckId: string | undefined, source: PracticeSource): boolean {
  return deckId ? session.deckId === deckId : !session.deckId && sessionMatches(session, source)
}

/** was lessonDeckKeys von einer Lektion des Pfads braucht (Listen wie in content/hskN/lessons.json) */
export interface DeckLesson {
  id: string
  words?: readonly string[]
  extra?: readonly string[]
  write?: readonly string[]
  /** Teile der Lektion, je mit den Wörtern, die sie einführen */
  parts?: readonly { words?: readonly string[]; extra?: readonly string[] }[]
}

/**
 * Wörter des Decks „Aus deinen Lektionen“ (Schlüssel): alles, was die abgeschlossenen Lektionen neu einführen (`words`,
 * `extra`) samt den Wörtern aus `write`, in der Reihenfolge des Lernpfads und ohne Doppelte. Namen (`k: name` in
 * extra-words.json) bleiben draußen: Die Lektionen fragen sie nie als eigenes Wort ab, und hier wären sie es.
 * Früher stand hier nur `write` (die paar Wörter, die ein Zeichen-Knoten im Pfad schreiben lässt): Nach Lektion 1 kam
 * so nur 你好 ins Deck, nicht 您, 老师 und die anderen.
 * Von einer begonnenen Lektion kommen schon die Wörter ihrer geschafften Teile dazu (`partsDone`): Eine HSK-5-Lektion
 * hat sechs Teile, sonst gäbe es nach dem ersten Teil tagelang nichts zu schreiben.
 */
export function lessonDeckKeys<L extends DeckLesson>(
  path: readonly L[],
  done: ReadonlySet<string>,
  names: ReadonlySet<string>,
  partsDone: (l: L) => number = () => 0,
): string[] {
  const out = new Set<string>()
  const add = (keys: readonly string[]) => {
    for (const k of keys) if (!names.has(k)) out.add(k)
  }
  for (const l of path) {
    if (done.has(l.id)) add([...(l.words ?? []), ...(l.extra ?? []), ...(l.write ?? [])])
    else for (const p of l.parts?.slice(0, partsDone(l)) ?? []) add([...(p.words ?? []), ...(p.extra ?? [])])
  }
  return [...out]
}
