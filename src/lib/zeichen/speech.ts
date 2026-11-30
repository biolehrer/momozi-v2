// Aussprache unter „Zeichen üben“: nur aus der eigenen Audiodatenbank (biolehrer/momozi-audio, einheitliche KI-Stimme),
// nicht die vorläufigen Aufnahmen aus Momozì. Wörter ohne Aufnahme dort (etwa aus dem Wörterbuch) bleiben stumm.
import { audioIndex, preloadKeys } from '../audio.svelte'
import { wordKey, type Word } from '../types'

export function hasOwnAudio(key: string): boolean {
  return !!audioIndex()?.words[key]
}

/** Aussprache der nächsten Wörter schon laden und dekodieren, damit sie beim Erscheinen sofort spielt */
export function preloadWords(words: Iterable<Word>) {
  preloadKeys([...words].map(wordKey).filter(hasOwnAudio))
}
