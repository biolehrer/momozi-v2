import { describe, expect, it } from 'vitest'
import { sfxLength, sfxPeakBound, type Sfx } from './sfx'
import { CUES, rollSfx, rollSpeed } from './sounds'

describe('Klänge der App', () => {
  const all: [string, Sfx][] = [
    ['richtig', CUES.good],
    ['falsch', CUES.bad],
    ['Rolle kurz', rollSfx(0.7)],
    ['Rolle lang', rollSfx(1.7)],
  ]

  it.each(all)('%s übersteuert nicht', (_, sfx) => {
    // schlimmster Fall: alle Schichten zugleich mit voller Stärke, dazu der Hall
    expect(sfxPeakBound(sfx)).toBeLessThanOrEqual(0.95)
  })

  it('Rolle: so lang wie die Bewegung, still am Anfang und am Ende, am lautesten in der Mitte', () => {
    for (const dur of [0.7, 1.3, 1.7]) {
      const sfx = rollSfx(dur)
      expect(sfxLength(sfx)).toBeGreaterThanOrEqual(dur)
      expect(sfxLength(sfx)).toBeLessThanOrEqual(dur + 0.2)
      const rush = sfx.layers[0]
      expect(rush.kind).toBe('noise')
      if (rush.kind !== 'noise') continue
      expect(rush.dur).toBe(dur)
      expect(rush.env[0][1]).toBe(0)
      expect(rush.env[rush.env.length - 1][1]).toBe(0)
    }
    expect(rollSpeed(0.5)).toBe(1)
    expect(rollSpeed(0)).toBe(0)
    expect(rollSpeed(1)).toBe(0)
  })

  it('Rolle hält die Aussprache nicht auf', () => {
    expect(rollSfx(1.7).hold).toBe(0)
  })
})
