import { describe, expect, it } from 'vitest'
import { lineGap, loudness, SAME_SPEAKER_GAP, SPAN_LEAD, SPAN_TAIL, speechSpan, TURN_GAP } from './dialogue-audio'

/** Sinuston: `parts` sind Abschnitte von [Sekunden, Amplitude] */
function tone(rate: number, parts: [number, number][], hz = 997): Float32Array {
  const total = parts.reduce((s, [d]) => s + d, 0)
  const data = new Float32Array(Math.round(total * rate))
  let i = 0
  for (const [d, amp] of parts) {
    const end = i + Math.round(d * rate)
    for (; i < end; i++) data[i] = amp * Math.sin((2 * Math.PI * hz * i) / rate)
  }
  return data
}

describe('speechSpan', () => {
  it('schneidet die Stille vorn und hinten ab und lässt einen kleinen Rand', () => {
    const [from, to] = speechSpan(
      tone(24000, [
        [0.15, 0],
        [1.5, 0.4],
        [0.8, 0],
      ]),
      24000,
    )
    expect(from).toBeCloseTo(0.15 - SPAN_LEAD, 2)
    expect(to).toBeCloseTo(1.65 + SPAN_TAIL, 2)
  })

  it('behält leise Silben am Ende (bis -40 dB unter der lautesten Stelle)', () => {
    const [, to] = speechSpan(
      tone(24000, [
        [1, 0.5],
        [0.3, 0.02],
        [0.8, 0],
      ]),
      24000,
    )
    expect(to).toBeCloseTo(1.3 + SPAN_TAIL, 2)
  })

  it('bleibt in der Aufnahme', () => {
    const [from, to] = speechSpan(tone(24000, [[1, 0.5]]), 24000)
    expect(from).toBe(0)
    expect(to).toBeCloseTo(1, 5)
  })

  it('eine stille Aufnahme spielt ganz', () => {
    expect(speechSpan(new Float32Array(24000), 24000)).toEqual([0, 1])
  })
})

describe('lineGap', () => {
  it('beim Sprecherwechsel etwas länger als im selben Redebeitrag', () => {
    expect(lineGap('xinyi', 'haoran')).toBe(TURN_GAP)
    expect(lineGap('xinyi', 'xinyi')).toBe(SAME_SPEAKER_GAP)
    expect(SAME_SPEAKER_GAP).toBeLessThan(TURN_GAP)
  })

  it('ohne Sprecher wie ein Wechsel', () => {
    expect(lineGap(undefined, undefined)).toBe(TURN_GAP)
  })

  it('bleibt eine kurze Pause wie im Gespräch, keine Sekunde', () => {
    expect(TURN_GAP).toBeLessThan(0.6)
    expect(SAME_SPEAKER_GAP).toBeGreaterThan(0.1)
  })
})

describe('loudness', () => {
  it('Sinus 997 Hz mit voller Amplitude: -3,01 LUFS (Referenz der Norm)', () => {
    expect(loudness(tone(48000, [[2, 1]]), 48000)).toBeCloseTo(-3.01, 1)
    expect(loudness(tone(24000, [[2, 1]]), 24000)).toBeCloseTo(-3.01, 1)
  })

  it('halbe Amplitude: 6 dB leiser', () => {
    const full = loudness(tone(48000, [[2, 1]]), 48000)
    const half = loudness(tone(48000, [[2, 0.5]]), 48000)
    expect(full - half).toBeCloseTo(6.02, 1)
  })

  it('hört tiefe Töne leiser als mittlere (K-Filter)', () => {
    const low = loudness(tone(48000, [[2, 0.5]], 30), 48000)
    const mid = loudness(tone(48000, [[2, 0.5]], 997), 48000)
    expect(low).toBeLessThan(mid - 2)
  })

  it('Pausen im Gesprochenen ziehen die Lautheit kaum herunter (Schwelle)', () => {
    const steady = loudness(tone(48000, [[2, 0.5]]), 48000)
    const pauses = loudness(
      tone(48000, [
        [1, 0.5],
        [1, 0],
        [1, 0.5],
      ]),
      48000,
    )
    // ein Drittel Stille senkte den bloßen Mittelwert um 1,8 dB; die Schwelle lässt die stillen Blöcke weg
    expect(steady - pauses).toBeLessThan(0.8)
  })

  it('misst nur den angegebenen Bereich, auch kürzer als ein Block', () => {
    const data = tone(48000, [
      [1, 1],
      [1, 0.5],
    ])
    expect(loudness(data, 48000, 1.2, 1.5)).toBeCloseTo(loudness(tone(48000, [[2, 0.5]]), 48000), 0)
  })

  it('Stille hat keine Lautheit', () => {
    expect(loudness(new Float32Array(48000), 48000)).toBe(-Infinity)
  })
})
