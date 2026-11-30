// Einstellungen von „Zeichen üben“ als reine Rechenlogik ohne Svelte-Zustand (Tests: settings.test.ts); den Zustand
// hält lib/zeichen/state.svelte.ts.
//
// „Üben starten“ übt entweder die Schreibwörter der abgeschlossenen Lektionen (anfangs gewählt) oder „Meine Decks“:
// die Decks, die man selbst eingeschaltet hat, um gezielt zu lernen. Von sich aus ist nichts weiter eingeschaltet.
import { QUIZ_TYPES, type CustomDeck, type PracticeSource, type QuizType, type ZeichenSettings } from './types.ts'

/** automatisches Deck: Schreibwörter der abgeschlossenen Lektionen */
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
