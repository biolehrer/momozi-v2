import { describe, expect, it } from 'vitest'
import { sfxLength } from './sfx'
import { STAMP, rollSfx, rollSpeed } from './sounds'

describe('Klänge der App', () => {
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

  it('Rolle und Siegel halten die Aussprache nicht auf', () => {
    expect(rollSfx(1.7).hold).toBe(0)
    expect(STAMP.hold).toBe(0)
  })

  it('Siegel: kurz, ohne nachklingenden Ton (der erste Entwurf klang wie eine Trommel)', () => {
    expect(sfxLength(STAMP)).toBeLessThanOrEqual(0.4)
    for (const l of STAMP.layers) if (l.kind === 'strike') for (const m of l.modes) expect(m.t60).toBeLessThanOrEqual(0.03)
  })
})
