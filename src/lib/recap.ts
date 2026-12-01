// Abschluss einer Einheit (content/hskN/recap.json, docs/lerninhalte.md „recap.json“): das Zeichen, das Momo schreibt,
// und „Das kannst du jetzt“, dazu wie viel die Einheit neu gebracht hat. Rechenlogik ohne Svelte-Zustand.
import { isNode, isReviewed, newWordsOf, type LessonFile, type RecapFile, type UnitRecapEntry } from './content'

export interface UnitCount {
  /** neue Wörter der Lektionen samt Zusatzwörtern */
  words: number
  /** Zeichen in diesen Wörtern, die im Pfad vorher noch nicht vorkamen */
  chars: number
}

const han = (s: string) => [...s].filter((ch) => /\p{Script=Han}/u.test(ch))

/**
 * Wie viele Wörter und Zeichen jede Einheit neu bringt, je Unit.id. Die Stufen der Reihe nach: Ein Zeichen zählt in
 * der ersten Einheit, deren Wörter es enthalten, ein Wort in der ersten Lektion, die es einführt.
 */
export function unitCounts(files: readonly LessonFile[]): Map<string, UnitCount> {
  const out = new Map<string, UnitCount>()
  const words = new Set<string>()
  const chars = new Set<string>()
  for (const file of [...files].sort((a, b) => a.level - b.level))
    for (const unit of file.units) {
      const count = { words: 0, chars: 0 }
      for (const entry of unit.lessons) {
        if (isNode(entry)) continue
        for (const key of newWordsOf(entry)) {
          if (words.has(key)) continue
          words.add(key)
          count.words++
          for (const ch of han(key.split('|')[0])) if (!chars.has(ch)) chars.add(ch), count.chars++
        }
      }
      out.set(unit.id, count)
    }
  return out
}

/** Einträge geprüfter recap.json-Dateien je Unit.id */
export function recapsOf(files: readonly (RecapFile | undefined)[], today?: string): Map<string, UnitRecapEntry> {
  const out = new Map<string, UnitRecapEntry>()
  for (const f of files) if (f && isReviewed(f.reviewed, today)) for (const u of f.units) out.set(u.unit, u)
  return out
}

/** „69 Wörter und 89 Zeichen“ */
export function countLine({ words, chars }: UnitCount): string {
  const w = `${words} ${words === 1 ? 'Wort' : 'Wörter'}`
  return chars ? `${w} und ${chars} Zeichen` : w
}
