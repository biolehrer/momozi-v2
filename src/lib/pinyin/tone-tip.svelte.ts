// Kleines Fenster beim Antippen einer hervorgehobenen Silbe: zeigt die Grundform und warum die Silbe hier anders klingt
// (lib/pinyin/tone-shift.ts). Es gibt immer nur eines; es schließt nach ein paar Sekunden oder beim nächsten Tippen.
import { marked, type ShiftedSyllable } from './tone-shift'

/** eine geänderte Silbe: Zeichen, gesprochen, Grundform */
export interface TipLine {
  ch: string
  syl: string
  base: string
}

/** so lange bleibt das Fenster stehen */
export const TIP_MS = 3500

export const toneTip = $state<{ lines: TipLine[]; x: number; y: number; below: boolean }>({ lines: [], x: 0, y: 0, below: false })

let timer: ReturnType<typeof setTimeout> | undefined

/** Geänderte Silben eines Wortes für das Fenster (leer, wenn nichts anders klingt) */
export function tipLines(chars: readonly ({ ch: string } & ShiftedSyllable)[]): TipLine[] {
  return chars.flatMap((c) => (c.base && marked(c) ? [{ ch: c.ch, syl: c.syl, base: c.base }] : []))
}

/** so viel Platz braucht das Fenster unter der Silbe (px, mit Rand) */
const ROOM_BELOW = 150

/**
 * Fenster als kleine Sprechblase unter `anchor` öffnen (oder darüber, wenn unten kein Platz ist): So verdeckt es nie
 * die Leiste oben mit Schließen-Knopf und Fortschritt
 */
export function showToneTip(anchor: Element, lines: TipLine[]) {
  if (!lines.length) return
  const r = anchor.getBoundingClientRect()
  const below = r.bottom + ROOM_BELOW < innerHeight || r.top < ROOM_BELOW
  toneTip.lines = lines
  toneTip.x = Math.min(Math.max(r.left + r.width / 2, 130), innerWidth - 130)
  toneTip.y = below ? r.bottom + 6 : r.top - 6
  toneTip.below = below
  clearTimeout(timer)
  timer = setTimeout(hideToneTip, TIP_MS)
}

export function hideToneTip() {
  clearTimeout(timer)
  toneTip.lines = []
}
