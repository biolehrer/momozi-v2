// Erklärkarte des Knotens „Aussprache“ vor Lektion 1 (content/aussprache.json, Prüfung: scripts/content/aussprache-rules.ts,
// Anzeige: views/Aussprache.svelte). Eine kurze Karte zum Lesen im Stil der Kultur-Karten: was Pinyin ist, ein paar
// Laute, die anders klingen als im Deutschen, und die vier Töne an derselben Silbe, alles zum Anhören. Geübt wird darin
// nichts; unten verweist sie auf „Pinyin lernen“ und „Töne“ unter „Üben“ (Wunsch des Nutzers vom 1.12.2026: einmal
// alles erklären, gelernt wird im Bereich „Üben“).
// Reine Rechenlogik ohne Svelte-Zustand.
import type { Reviewed } from './content.ts'
import { markSyllable, splitSyllableKey } from './pinyin/pinyin-table.ts'

/** ein Laut, der anders klingt als im Deutschen, mit einer Silbe zum Anhören */
export interface AusspracheSound {
  /** Anlaut oder Auslaut, wie er im Pinyin steht („x“, „zh“, „e“) */
  form: string
  /** wie er klingt, kurz */
  text: string
  /** Silbe zum Anhören, Schlüssel der Silbentabelle mit Ton („xie4“) */
  listen: string
}

/** einer der vier Töne an der Beispielsilbe */
export interface AusspracheTone {
  /** wie die Stimme verläuft, kurz */
  text: string
  /** die Silbe in diesem Ton („ma1“) */
  listen: string
  /** was die Silbe in diesem Ton bedeutet */
  de: string
}

export interface AusspracheFile {
  reviewed?: Reviewed
  title: string
  /** Kurzfassung im gestrichelten Kasten */
  summary: string
  /** Absätze vor den Lauten */
  intro: string[]
  sounds: AusspracheSound[]
  /** Absatz vor den Tönen */
  toneIntro: string
  /** die vier Töne in Reihenfolge, alle an derselben Silbe */
  tones: AusspracheTone[]
  /** Absatz nach den Tönen (Tonzeichen, leichter Ton) */
  toneNote: string
  /** Verweis auf „Üben“ ganz unten */
  tip: string
}

/** Silbe mit Tonzeichen zur Anzeige („xie4“ → „xiè“); ohne gültigen Schlüssel der Schlüssel selbst */
export function shownSyllable(key: string): string {
  const s = splitSyllableKey(key)
  return s ? markSyllable(s.syllable, s.tone) : key
}

/** Ton eines Silbenschlüssels (1–4, für die Farbe; 0 ohne gültigen Schlüssel) */
export function toneOfKey(key: string): number {
  return splitSyllableKey(key)?.tone ?? 0
}

/** alle Silben der Karte zum Vorladen, ohne doppelte */
export function cardSyllables(card: Pick<AusspracheFile, 'sounds' | 'tones'>): string[] {
  return [...new Set([...card.sounds.map((s) => s.listen), ...card.tones.map((t) => t.listen)])]
}
