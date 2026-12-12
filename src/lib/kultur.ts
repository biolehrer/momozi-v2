// Bereich „Kultur“ unter „Üben“ (views/Kultur.svelte): die Kultur-Einschübe aus dem Lernpfad zum Nachlesen, sobald man
// ihren Teil der Lektion geschafft hat (wie unter Grammatik, ruleHad). Eigene Karten ohne Lektion gibt es nicht: Kultur
// steht dort, wo ihr Thema in einer Lektion ohnehin dran ist. Reine Rechenlogik ohne Svelte-Zustand.
import type { RuleEntry, RuleUnit } from './grammar.ts'

/** Kultur-Einschübe einer HSK-Stufe aus dem Lernpfad, in der Reihenfolge des Pfads */
export interface LessonCulture {
  level: number
  rules: RuleEntry[]
}

/** Nur die Kultur-Einschübe aus den Regeln je Einheit (rulesByUnit), nach HSK-Stufen; Stufen ohne Einschub fehlen */
export function lessonCulture(units: readonly RuleUnit[]): LessonCulture[] {
  const out: LessonCulture[] = []
  for (const u of units) {
    const rules = u.rules.filter((r) => r.culture)
    if (!rules.length) continue
    let lv = out.find((l) => l.level === u.level)
    if (!lv) out.push((lv = { level: u.level, rules: [] }))
    lv.rules.push(...rules)
  }
  return out.sort((a, b) => a.level - b.level)
}

/**
 * Herkunft einer Karte („Lektion 6 · Rot oder schwarz?“); heißt die Lektion wie die Karte selbst („Tanzen auf dem
 * Platz“), reicht die Nummer, sonst stünde der Titel doppelt da
 */
export function lessonLabel(number: number, lessonTitle: string, cardTitle: string): string {
  const norm = (s: string) => s.trim().replace(/[\s.!?…]+$/u, '').toLocaleLowerCase('de')
  return norm(lessonTitle) === norm(cardTitle) ? `Lektion ${number}` : `Lektion ${number} · ${lessonTitle}`
}
