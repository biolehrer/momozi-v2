// „Töne farbig“ (Einstellung toneColors, in den Optionen und im Zahnrad-Fenster): Die Schriftzeichen stehen in der Farbe
// ihres Tons, das Pinyin bleibt grau. Farben wie in Pleco (app.css, --tone1 bis --tone5): 1 rot, 2 grün, 3 blau,
// 4 lila, neutraler Ton grau. Der Ton eines Zeichens ist der seiner Silbe im Pinyin an derselben Stelle, in Sätzen also
// mit den gesprochenen Tönen von 一 und 不 (bú kè qi). Das Erhua-儿 (哪儿 nǎr) ist keine eigene Silbe und steht in der
// Farbe der Silbe davor.
// Reine Rechenlogik ohne Svelte-Zustand; angewendet in components/Hanzi.svelte, SentenceText.svelte und RichText.svelte.
import { isErhua, splitNumeric, tonesOf, type Tone } from '../pinyin/pinyin.ts'
import { SILENT } from '../sentence.ts'

/** Farbe je Silbe (Zahlenschreibweise, leer bei Satzzeichen): Ton 1–5, null für ungefärbt */
export function syllableColors(syls: readonly string[]): Tone[] {
  const out: Tone[] = []
  for (const syl of syls) {
    if (isErhua(syl)) out.push(out.length ? out[out.length - 1] : null)
    else out.push(syl ? (tonesOf(syl)[0] ?? null) : null)
  }
  return out
}

export interface ColoredChar {
  ch: string
  tone: Tone
}

/**
 * Zeichen eines Wortes mit ihrer Farbe. `numeric`: das Pinyin dazu („bu2 ke4 qi5“), eine Silbe je Zeichen; Satzzeichen
 * und Leerraum dürfen ohne Silbe sein. null, wenn Zeichen und Silben nicht zusammenpassen: Dann bleibt das Wort
 * ungefärbt, statt ein Zeichen in einer falschen Farbe zu zeigen.
 */
export function coloredChars(hanzi: string, numeric: string): ColoredChar[] | null {
  const chars = [...hanzi]
  const syls = splitNumeric(numeric)
  const colors = syllableColors(syls)
  if (chars.length === syls.length) return chars.map((ch, i) => ({ ch, tone: colors[i] }))
  if (chars.filter((ch) => !SILENT.test(ch)).length !== syls.length) return null
  let k = 0
  return chars.map((ch) => ({ ch, tone: SILENT.test(ch) ? null : colors[k++] }))
}

/** CSS-Klasse der Farbe (app.css: .tone1 bis .tone5) */
export function toneClass(tone: Tone | undefined): string | undefined {
  return tone ? `tone${tone}` : undefined
}
