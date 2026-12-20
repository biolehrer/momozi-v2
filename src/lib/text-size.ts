// Schriftgröße der App (Optionen → Darstellung): fünf feste Stufen, angegeben als Größe der Grundschrift in Pixeln.
// Standard sind 17 px wie bisher. Die Stufen folgen den Textgrößen von iOS (S, L als Standard, XL, XXL, XXXL mit 15,
// 17, 19, 21 und 23 pt Grundschrift), damit sie sich vertraut anfühlen. Angewendet wird eine Stufe als Schriftgröße
// des Wurzelelements, als Anteil an der Schrift des Browsers (rootFontSize). Damit wachsen alle Größen in rem und em
// mit, Abstände und Flächen in px bleiben, und eine im Browser größer eingestellte Schrift wirkt weiter.
// Reine Rechenlogik ohne Svelte-Zustand; angewendet in lib/state.svelte.ts, eingestellt in
// components/TextSizeSetting.svelte (Optionen).
import { plainHanzi } from './sentence.ts'

export const TEXT_SIZES = [15, 17, 19, 21, 23] as const
export type TextSize = (typeof TEXT_SIZES)[number]
export const DEFAULT_TEXT_SIZE: TextSize = 17
export const LARGEST_TEXT_SIZE: TextSize = TEXT_SIZES[TEXT_SIZES.length - 1]

const LABELS: Readonly<Record<TextSize, string>> = {
  15: 'Klein',
  17: 'Standard',
  19: 'Groß',
  21: 'Größer',
  23: 'Sehr groß',
}

/**
 * Gespeicherter Wert → Stufe. Kein Wert oder etwas anderes als eine Zahl ergibt den Standard, Zahlen dazwischen oder
 * außerhalb gehen zur nächstgelegenen Stufe (bei Gleichstand zur kleineren).
 */
export function textSizeOf(value: unknown): TextSize {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_TEXT_SIZE
  let best: TextSize = TEXT_SIZES[0]
  for (const size of TEXT_SIZES) if (Math.abs(size - value) < Math.abs(best - value)) best = size
  return best
}

/** Stelle der Stufe auf dem Regler (0 = kleinste) */
export function textSizeIndex(size: TextSize): number {
  return TEXT_SIZES.indexOf(size)
}

/** Stufe an einer Stelle des Reglers; Stellen außerhalb gehen zum Rand, Bruchteile zur nächsten Stelle */
export function textSizeAt(index: number): TextSize {
  if (!Number.isFinite(index)) return DEFAULT_TEXT_SIZE
  const i = Math.min(TEXT_SIZES.length - 1, Math.max(0, Math.round(index)))
  return TEXT_SIZES[i]
}

/** Name der Stufe für die Anzeige neben dem Regler, etwa „Standard“ */
export function textSizeLabel(size: TextSize): string {
  return LABELS[size]
}

/** Stufe über dem Standard: Die App kennzeichnet das am Wurzelelement (data-large-text), etwa für Silbentrennung */
export function isLargeText(size: TextSize): boolean {
  return size > DEFAULT_TEXT_SIZE
}

/** Faktor gegenüber dem Standard, etwa 19 → 1,118 */
export function textScale(size: TextSize): number {
  return size / DEFAULT_TEXT_SIZE
}

/**
 * Wert für font-size des Wurzelelements: Anteil an der Schrift des Browsers, auf zwei Nachkommastellen gerundet, etwa
 * „111.76%“. Leer beim Standard, dann gilt die Schrift des Browsers unverändert. Nimmt auch Größen zwischen den Stufen
 * (beim Übergang von einer Stufe zur nächsten).
 */
export function rootFontSize(size: number): string {
  if (size === DEFAULT_TEXT_SIZE) return ''
  return `${Math.round((size / DEFAULT_TEXT_SIZE) * 10000) / 100}%`
}

/**
 * Größe an einer Stelle des Reglers, auch zwischen den Stufen (0 = kleinste, 1,5 = halb zwischen zweiter und dritter):
 * Beim Ziehen wächst die Vorschau so stufenlos mit dem Knopf. Außerhalb gilt der Rand.
 */
export function textSizeBetween(index: number): number {
  if (!Number.isFinite(index)) return DEFAULT_TEXT_SIZE
  const f = Math.min(TEXT_SIZES.length - 1, Math.max(0, index))
  const i = Math.min(TEXT_SIZES.length - 2, Math.floor(f))
  return TEXT_SIZES[i] + (TEXT_SIZES[i + 1] - TEXT_SIZES[i]) * (f - i)
}

/**
 * Den Regler beim Gleiten der Schrift an seiner Stelle halten. `drift`: so weit (px) wäre er bei unverändertem Scrollen
 * gewandert, weil die Seite darüber wächst oder schrumpft. Ergebnis: wohin die Seite am Ende scrollt (`scroll`, in den
 * Grenzen 0 bis `maxScroll`), und um wie viel sie bis dahin verschoben steht (`shift`, ganze Pixel für scharfe Schrift).
 * Während des Gleitens scrollt nichts: Scrollen je Bild lief am iPad gegen Safaris eigene Scroll-Verankerung und den
 * federnden Rand, die Seite sprang auf und ab. Verschieben landet im selben Bild wie die neue Schrift.
 */
export function holdAt(scroll: number, drift: number, maxScroll: number): { scroll: number; shift: number } {
  const target = Math.min(Math.max(0, maxScroll), Math.max(0, scroll + drift))
  return { scroll: target, shift: Math.round(scroll - target) || 0 }
}

/** Satz der Vorschau in den Optionen: 我学习汉语。 („Ich lerne Chinesisch.“) */
export const PREVIEW_SENTENCE = 'h1-l15-s06'

/**
 * Satz für die Vorschau: PREVIEW_SENTENCE, fehlt er im Kurs, der erste mit 4 bis 6 Zeichen (ohne Satzzeichen), damit er
 * auch in der größten Stufe auf ein schmales Handy passt.
 */
export function previewSentence<S extends { zh: string }>(sentences: ReadonlyMap<string, S>): S | undefined {
  const fixed = sentences.get(PREVIEW_SENTENCE)
  if (fixed) return fixed
  for (const s of sentences.values()) {
    const n = plainHanzi(s.zh).length
    if (n >= 4 && n <= 6) return s
  }
  return undefined
}
