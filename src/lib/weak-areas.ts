// Was gerade am schwersten fällt (Zeile unter „Wiederholen“ im Tab „Üben“): Die Lernkartei merkt sich je Wort und Satz
// die Übungsform, in der es zuletzt danebenging (MemoryItem.weak in lib/memory.ts). Hier werden die Formen zu vier
// Bereichen zusammengefasst, die man als Lernende versteht, und verglichen, welcher Anteil der geübten Wörter und Sätze
// in welchem Bereich gerade hakt. Sprechen zählt nicht mit: Die Prüfung ohne KI lehnt auch richtig Gesprochenes manchmal
// ab, eine Aussage „Sprechen fällt dir schwer“ wäre zu oft falsch. Reine Rechenlogik ohne Svelte-Zustand.
import type { MemoryItem } from './memory.ts'

export type SkillArea = 'hoeren' | 'lesen' | 'finden' | 'bauen'

/** Bereiche mit ihren Formen (formOf in lib/lesson/exercises.ts) und dem Namen in der Zeile */
export const SKILL_AREAS: Readonly<Record<SkillArea, { name: string; words: readonly string[]; sentences: readonly string[] }>> = {
  // Wort zum Gehörten wählen oder tippen (beim Tippen nach dem Gehörten entscheidet der Ton), Übersetzung zum Gehörten,
  // Satz nach dem Gehörten bauen
  hoeren: { name: 'Hören', words: ['audio-zh', 'type-audio'], sentences: ['H', 'D'] },
  // Bedeutung zum Zeichen, Übersetzung zum gelesenen Satz
  lesen: { name: 'Lesen', words: ['zh-de'], sentences: ['R'] },
  // Zeichen zur deutschen Bedeutung wählen oder tippen
  finden: { name: 'Wörter zur Bedeutung finden', words: ['de-zh', 'type-de'], sentences: [] },
  // Satz nach der deutschen Übersetzung bauen oder tippen
  bauen: { name: 'Sätze bauen', words: [], sentences: ['B', 'T'] },
}

/** so viele Wörter und Sätze müssen in einem Bereich haken, damit die Zeile ihn nennt */
export const WEAK_AREA_MIN = 3
/** ein zweiter Bereich kommt dazu, wenn sein Anteil mindestens so nah am schwersten liegt */
export const WEAK_AREA_CLOSE = 0.8

export interface WeakArea {
  area: SkillArea
  /** Wörter und Sätze, die in diesem Bereich gerade haken */
  words: number
  sentences: number
  /** Anteil an den geübten Wörtern und Sätzen, die in diesem Bereich vorkommen können */
  share: number
}

const isWord = (i: MemoryItem) => i.id.startsWith('w:')
const isSentence = (i: MemoryItem) => i.id.startsWith('s:')
const weakIn = (i: MemoryItem, forms: readonly string[]) => forms.some((f) => (i.weak?.[f] ?? 0) > 0)

/**
 * Die Bereiche, die gerade am schwersten fallen: der mit dem größten Anteil hakender Wörter und Sätze, dazu ein zweiter,
 * wenn er fast genauso schwer ist (WEAK_AREA_CLOSE). Leer, solange kein Bereich WEAK_AREA_MIN hakende Elemente hat.
 */
export function weakestAreas(items: Iterable<MemoryItem>): WeakArea[] {
  const all = [...items]
  const words = all.filter(isWord)
  const sentences = all.filter(isSentence)
  const areas = (Object.keys(SKILL_AREAS) as SkillArea[]).map((area): WeakArea => {
    const forms = SKILL_AREAS[area]
    const w = forms.words.length ? words.filter((i) => weakIn(i, forms.words)).length : 0
    const s = forms.sentences.length ? sentences.filter((i) => weakIn(i, forms.sentences)).length : 0
    const possible = (forms.words.length ? words.length : 0) + (forms.sentences.length ? sentences.length : 0)
    return { area, words: w, sentences: s, share: possible ? (w + s) / possible : 0 }
  })
  const ranked = areas.filter((a) => a.words + a.sentences >= WEAK_AREA_MIN).sort((a, b) => b.share - a.share)
  const [top, second] = ranked
  if (!top) return []
  return second && second.share >= top.share * WEAK_AREA_CLOSE ? [top, second] : [top]
}
