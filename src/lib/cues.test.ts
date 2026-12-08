import { afterEach, describe, expect, it, vi } from 'vitest'

const playSfx = vi.fn()
vi.mock('./audio/audio.svelte', () => ({ playSfx }))

const { answerCue, cuesOn, stampCue } = await import('./cues')
const { CUE_MAX, CUES, STAMP } = await import('./audio/sounds')
const { sfxLength } = await import('./audio/sfx')
const { hearing } = await import('./audio/hearing.svelte')
const { app } = await import('./state.svelte')

describe('Klänge für richtig und falsch', () => {
  afterEach(() => {
    playSfx.mockClear()
    app.settings.cueSounds = true
    app.settings.autoplay = true
    hearing.paused = false
  })

  it('lassen die Aussprache höchstens 150 ms warten und klingen dann kurz aus', () => {
    for (const sfx of [CUES.good, CUES.bad]) {
      expect(sfx.hold).toBeGreaterThan(0)
      expect(sfx.hold).toBeLessThanOrEqual(CUE_MAX)
      expect(sfxLength(sfx)).toBeLessThanOrEqual(0.6)
    }
  })

  it('richtig steigt und klingt heller als falsch', () => {
    const pitches = (s: typeof CUES.good) => s.layers.flatMap((l) => (l.kind === 'strike' ? [l.f] : []))
    const good = pitches(CUES.good)
    expect(good[good.length - 1]).toBeGreaterThan(good[0])
    expect(Math.max(...pitches(CUES.bad))).toBeLessThan(Math.min(...good))
  })

  it('spielen den passenden Klang', () => {
    answerCue(true)
    answerCue(false)
    expect(playSfx.mock.calls).toEqual([[CUES.good], [CUES.bad]])
  })

  it('still mit eigenem Schalter aus', () => {
    app.settings.cueSounds = false
    answerCue(true)
    expect(playSfx).not.toHaveBeenCalled()
  })

  it('still, wenn die Aussprache nicht von selbst spielt (Optionen oder „Gerade nicht hören“)', () => {
    app.settings.autoplay = false
    expect(cuesOn()).toBe(false)
    app.settings.autoplay = true
    hearing.paused = true
    expect(cuesOn()).toBe(false)
    answerCue(false)
    expect(playSfx).not.toHaveBeenCalled()
  })

  it('Siegel: Stempel zur Zeit, wenn es aufkommt, mit demselben Schalter', () => {
    stampCue(0.42)
    expect(playSfx.mock.calls).toEqual([[STAMP, 0.42]])
    app.settings.cueSounds = false
    stampCue()
    expect(playSfx).toHaveBeenCalledTimes(1)
  })
})
