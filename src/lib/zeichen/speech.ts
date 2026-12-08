// Aussprache unter „Zeichen üben“: nur aus der eigenen Audiodatenbank (biolehrer/momozi-audio, einheitliche KI-Stimme),
// nicht die vorläufigen Aufnahmen aus Momozì. Wörter ohne Aufnahme dort (etwa aus dem Wörterbuch) bleiben stumm.
import { audioIndex, playKey, preloadKeys } from '../audio/audio.svelte'
import { autoplayOn } from '../audio/hearing.svelte'
import { wordKey, type Word } from '../types'

export function hasOwnAudio(key: string): boolean {
  return !!audioIndex()?.words[key]
}

/** Aussprache der nächsten Wörter schon laden und dekodieren, damit sie beim Erscheinen sofort spielt */
export function preloadWords(words: Iterable<Word>) {
  preloadKeys([...words].map(wordKey).filter(hasOwnAudio))
}

/**
 * Aussprache ein zweites Mal von selbst, sobald ein Wort fertig gezeichnet ist (Kennenlernen, Schreiben, frei zeichnen;
 * das erste Mal beim Erscheinen der Karte, WordSpeak auto). Wie dort nur mit „Aussprache automatisch abspielen“ und
 * nicht bei „Gerade nicht hören“ (Wunsch des Nutzers vom 5.12.2026).
 */
export function replayWord(word: Word) {
  const key = wordKey(word)
  if (autoplayOn() && hasOwnAudio(key)) void playKey(key)
}
