// Tonänderungen beim Sprechen: Die App schreibt das Pinyin so, wie es gesprochen wird (你好 ní hǎo, 不客气 bú kèqi,
// 一杯 yì bēi), und hebt jede Silbe hervor, die anders klingt als in der Grundform des Wörterbuchs. Antippen zeigt die
// Grundform (ToneTip.svelte). Der neutrale Ton, der zum Wort gehört (早上 zǎoshang, 客气 kèqi), ist keine Änderung:
// So steht das Wort auch im Wörterbuch (GB/T 16159-2012, 6.5.1).
// Wird von der App und von der Inhaltsprüfung genutzt, deshalb nur abstreifbares TypeScript und Importe mit Endung.
import { isErhua, normalizeNumeric, numSyllableToMarked, splitNumeric } from './pinyin.ts'

/** Art der Änderung: 3.-Ton-Sandhi, Tonwechsel von 不 oder 一, leicht gesprochen (个 in 一个), sonst */
export type ShiftKind = 'third' | 'bu' | 'yi' | 'light' | 'other'

const toneOf = (syl: string): number => {
  const m = syl.match(/([0-5])$/)
  return m ? (m[1] === '0' ? 5 : Number(m[1])) : 5
}
const withTone = (syl: string, tone: number) => `${syl.replace(/[0-5]$/, '')}${tone}`

/**
 * Grundform einer Silbe, wie sie im Wörterbuch steht. Die Wortlisten führen 不 und 一 schon im gesprochenen Ton
 * (不客气 bu2 ke4 qi5, 一起 yi4 qi3); deren Grundform ist bù und yī (GB/T 16159-2012, 6.5.2). Ein leichtes 不 wie in
 * 对不起 gehört zum Wort und bleibt.
 */
export function baseSyllable(ch: string, syl: string): string {
  const t = toneOf(syl)
  if (ch === '不' && t !== 4 && t !== 5) return withTone(syl, 4)
  if (ch === '一' && t !== 1 && t !== 5) return withTone(syl, 1)
  return syl
}

/**
 * 3.-Ton-Sandhi in einer Silbenfolge ohne Pause: Jeder 3. Ton direkt vor einem 3. Ton klingt wie ein 2. Ton
 * (你好 ní hǎo). In Ketten (我很好) wird so jeder außer dem letzten zum 2. Ton, wie in flüssiger Rede. Erhua-„r“ trägt
 * keinen Ton und zählt nicht als Silbe dazwischen.
 */
export function thirdToneSandhi(syls: readonly string[]): string[] {
  const out = [...syls]
  for (let i = 0; i < syls.length; i++) {
    if (!syls[i] || isErhua(syls[i]) || toneOf(syls[i]) !== 3) continue
    let j = i + 1
    while (j < syls.length && syls[j] && isErhua(syls[j])) j++
    if (j < syls.length && syls[j] && toneOf(syls[j]) === 3) out[i] = withTone(syls[i], 2)
  }
  return out
}

/** Eine Silbe, wie sie dasteht: gesprochen (`syl`), mit der Grundform, wenn diese anders klingt */
export interface ShiftedSyllable {
  syl: string
  base?: string
}

/**
 * Gesprochene Silbe und Grundform zusammenführen: `base` nur, wenn sich der Ton unterscheidet. `alts`: die Silbe an
 * derselben Stelle in weiteren Lesungen des Wortes (Word.a); ist eine davon leicht und wird die Silbe leicht gesprochen
 * (前面 qiánmian neben qiánmiàn), ist das keine Änderung, sondern eine Lesung des Wortes.
 */
export function shifted(ch: string, citation: string, said: string, alts: readonly string[] = []): ShiftedSyllable {
  if (!citation || isErhua(citation)) return { syl: citation }
  const base = baseSyllable(ch, citation)
  const syl = withTone(citation, toneOf(said))
  if (toneOf(said) === toneOf(base)) return { syl }
  if (toneOf(said) === 5 && alts.some((a) => a && toneOf(a) === 5)) return { syl }
  return { syl, base }
}

/**
 * Wird die Silbe orange hervorgehoben? Nur bei einer Tonregel (3.-Ton-Sandhi, 不, 一). Eine leicht gesprochene Silbe
 * (个 in 一个 yí ge, 友 in 小朋友) behält ihre Grundform für die Prüfung, wird aber nicht markiert: Der Neutralton
 * ist eine Eigenschaft der Aussprache, keine Tonregel (Prüfungsrahmen Putonghua: 轻声 und 变调 getrennt), und steht
 * ohnehin ohne Tonzeichen da. Sonst wären in manchen Sätzen ein Drittel der Silben orange.
 */
export function marked(x: ShiftedSyllable): boolean {
  return !!x.base && toneOf(x.syl) !== 5
}

/**
 * Silben eines Wortes, allein gesprochen: Ton aus der Wortliste (不/一 schon gewechselt), dazu der 3.-Ton-Sandhi im
 * Wort. "你好", "ni3 hao3" → ní (Grundform nǐ), hǎo.
 */
export function wordSyllables(hanzi: string, numeric: string): ShiftedSyllable[] {
  // allein gesprochen gilt die Hauptlesung; weitere Lesungen braucht es hier nicht
  const chars = [...hanzi]
  const syls = splitNumeric(numeric)
  const said = thirdToneSandhi(syls)
  return syls.map((s, i) => shifted(chars.length === syls.length ? chars[i] : '', s, said[i]))
}

/** Gesprochene Lesung eines Wortes in Zahlenschreibweise ("你好", "ni3 hao3" → "ni2 hao3") */
export function spokenNumeric(hanzi: string, numeric: string): string {
  return wordSyllables(hanzi, numeric)
    .map((x) => x.syl)
    .join(' ')
}

/** Art der Änderung von `base` zu `syl` an Zeichen `ch` */
export function shiftKind(ch: string, base: string, syl: string): ShiftKind {
  const b = toneOf(base)
  const s = toneOf(syl)
  if (s === 5) return 'light'
  if (ch === '不') return 'bu'
  if (ch === '一') return 'yi'
  if (b === 3 && s === 2) return 'third'
  return 'other'
}

/** Kurzer Grund für das Fenster beim Antippen */
export function shiftReason(ch: string, base: string, syl: string): string {
  const s = toneOf(syl)
  switch (shiftKind(ch, base, syl)) {
    case 'third':
      return 'Vor einem weiteren 3. Ton klingt ein 3. Ton wie ein 2. Bei mehreren hintereinander, flüssig gesprochen, alle außer dem letzten.'
    case 'bu':
      return 'Vor einem 4. Ton wird 不 zum 2. Ton. Allein heißt es bù.'
    case 'yi':
      return s === 2
        ? 'Vor einem 4. Ton (auch vor 个) wird 一 zum 2. Ton. Allein und beim Zählen heißt es yī.'
        : 'Vor dem 1., 2. und 3. Ton wird 一 zum 4. Ton. Allein und beim Zählen heißt es yī.'
    case 'light':
      return 'Hier leicht gesprochen, ohne eigenen Ton.'
    default:
      return 'Hier anders gesprochen.'
  }
}

/** Grundform mit Tonzeichen ("ni3" → "nǐ") */
export const baseMarked = (base: string) => numSyllableToMarked(base)

/**
 * Weitere Lesungen eines Wortes ohne die Grundform: Die Wortlisten führen bei 不 und 一 die Grundform als weitere
 * Lesung (不客气 „auch bùkèqi“); die zeigt jetzt das Antippen der hervorgehobenen Silbe.
 */
export function otherReadings(word: { s: string; n: string; a?: readonly string[] }): string[] {
  const base = normalizeNumeric(
    wordSyllables(word.s, word.n)
      .map((x) => x.base ?? x.syl)
      .join(' '),
  )
  return (word.a ?? []).filter((a) => normalizeNumeric(a) !== base)
}
