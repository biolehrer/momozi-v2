// Abgleich der Inhalte mit der Audiodatenbank (biolehrer/momozi-audio): Was die App abspielen will, hat eine Aufnahme,
// und die Wortzeiten einer Satzaufnahme laufen der Reihe nach. Reine Rechenlogik; das Einlesen macht check-audio.ts.
//
// Warum nicht in der Inhaltsprüfung: Die Audiodatenbank liegt in einem eigenen Repo und kommt erst nach den Inhalten
// (Vertonung in Durchgängen). Fehlt eine Aufnahme, spielt die App den Satz aus Wort-Aufnahmen oder lässt ihn weg; der
// Abschlusstest sortiert Hör-Sätze, die sich nicht abspielen lassen, stillschweigend aus. Dieser Abgleich macht das
// sichtbar, bevor eine Stufe als vertont gilt.

/** Satzaufnahme im Index: Datei, Dauer und je Wort Anfang und Ende in ms */
export interface IndexSentence {
  f: string
  d?: number
  t?: readonly (readonly [number, number])[]
}

/** Text mit Zeilen (Geschichte, Gespräch, Podcast): alle Zeilen mit eigener Aufnahme */
export interface VoicedText {
  id: string
  lines: readonly string[]
}

export type Problems = string[]

/**
 * Wortzeiten einer Satzaufnahme: jedes Wort beginnt nicht vor dem Ende des vorigen und endet nicht vor seinem Anfang.
 * Sonst springt die Wortmarkierung beim Abspielen.
 */
export function timeProblems(key: string, s: IndexSentence): Problems {
  const t = s.t ?? []
  const out: Problems = []
  t.forEach(([a, b], i) => {
    if (b < a) out.push(`${key}: Wort ${i + 1} endet vor seinem Anfang (${a}–${b} ms)`)
    const prev = t[i - 1]
    if (prev && a < prev[1]) out.push(`${key}: Wort ${i + 1} (${a}–${b} ms) beginnt vor dem Ende von Wort ${i} (${prev[0]}–${prev[1]} ms)`)
  })
  return out
}

/**
 * Texte: Hat ein Text überhaupt Aufnahmen, braucht jede seiner Zeilen eine (ein Podcast ganz ohne Aufnahmen ist zum
 * Lesen da und zählt nicht). Eine einzelne fehlende Zeile fällt beim Hören sofort auf.
 */
export function textGaps(texts: readonly VoicedText[], has: (key: string) => boolean): Problems {
  const out: Problems = []
  for (const t of texts) {
    const missing = t.lines.filter((k) => !has(k))
    if (missing.length && missing.length < t.lines.length) out.push(`${t.id}: ohne Aufnahme ${missing.join(', ')}`)
  }
  return out
}

/** Schlüssel, die eine Aufnahme brauchen, aber keine haben (`label` nennt die Art) */
export function missing(keys: Iterable<string>, has: (key: string) => boolean, label: string): Problems {
  return [...new Set(keys)].filter((k) => !has(k)).map((k) => `${label}: ${k}`)
}
