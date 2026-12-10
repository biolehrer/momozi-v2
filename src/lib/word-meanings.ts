// Geschärfte deutsche Bedeutungen für Wörter mit gleicher Übersetzung (content/hskN/word-meanings.json, Prüfung:
// scripts/content/meaning-rules.ts). Die HSK-Listen kommen unverändert aus Momozì (npm run import-words); dort heißen
// 对不起 und 不好意思 beide „Entschuldigung!“. Wo sich Wörter einer Wortgruppe (word-usage.json) die erste Bedeutung
// teilen, ersetzt diese Datei die Bedeutung, damit sie sich schon in der Bedeutungszeile unterscheiden: in Antworten,
// Paaren, Abfragen und auf der Wortseite. Angewendet beim Laden der Listen (lib/data.ts), also überall gleich.
// `was` hält die Bedeutung aus Momozì fest: Ändert ein neuer Import sie, gilt wieder die neue, und die Prüfung meldet
// den Eintrag zum Nachsehen. Den Kernbegriff behalten die Schärfungen (Zusatz in Klammern oder andere Reihenfolge),
// damit die Wörter weiter als gleichbedeutend gelten und nie Ablenker füreinander werden (sameMeaning).
// Nur abstreifbares TypeScript: die Inhaltsprüfung nutzt dieselbe Logik.
import type { Word } from './types.ts'

export interface MeaningFix {
  /** die geschärfte Bedeutung */
  m: string
  /** die Bedeutung aus der HSK-Liste, die sie ersetzt */
  was: string
}

export interface WordMeaningsFile {
  level: number
  reviewed?: { by: string; date: string }
  /** Wortschlüssel (Zeichen|Pinyin wie in der Liste) → Schärfung */
  meanings: Record<string, MeaningFix>
}

/** Wörter einer Liste mit den Schärfungen; Einträge, deren `was` nicht mehr stimmt, wirken nicht */
export function applyMeanings(words: readonly Word[], meanings: Readonly<Record<string, MeaningFix>> | undefined): Word[] {
  if (!meanings) return [...words]
  return words.map((w) => {
    const fix = meanings[`${w.s}|${w.n}`]
    return fix && fix.was === w.m ? { ...w, m: fix.m } : w
  })
}
