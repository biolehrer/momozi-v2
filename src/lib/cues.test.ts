import { afterEach, describe, expect, it, vi } from 'vitest'

const playNotes = vi.fn()
const playSfx = vi.fn()
vi.mock('./audio.svelte', () => ({ playNotes, playSfx }))

const { answerCue, cuesOn, stampCue } = await import('./cues')
const { STAMP } = await import('./sounds')
const { CUE_MAX, CUE_NOTES, cueHeadroom, cueLength } = await import('./cue-notes')
const { hearing } = await import('./hearing.svelte')
const { app } = await import('./state.svelte')

describe('Klänge für richtig und falsch', () => {
  afterEach(() => {
    playNotes.mockClear()
    playSfx.mockClear()
    app.settings.cueSounds = true
    app.settings.autoplay = true
    hearing.paused = false
  })

  it('sind kürzer als 150 ms, damit die Aussprache danach nicht wartet', () => {
    expect(cueLength(CUE_NOTES.good)).toBeLessThanOrEqual(CUE_MAX)
    expect(cueLength(CUE_NOTES.bad)).toBeLessThanOrEqual(CUE_MAX)
  })

  it('sind am Handy zu hören, aber leiser als die Aussprache, ohne zu übersteuern', () => {
    for (const notes of [CUE_NOTES.good, CUE_NOTES.bad]) {
      // 0,09–0,12 waren kaum zu hören, 0,3–0,4 etwa so laut wie die Stimme und zu laut
      const loudest = Math.max(...notes.map((n) => n.gain))
      expect(loudest).toBeGreaterThanOrEqual(0.17)
      expect(loudest).toBeLessThanOrEqual(0.28)
      expect(cueHeadroom(notes)).toBeLessThanOrEqual(0.9)
    }
  })

  it('richtig steigt und klingt heller als falsch', () => {
    const good = CUE_NOTES.good
    expect(good[good.length - 1].f).toBeGreaterThan(good[0].f)
    expect(Math.max(...CUE_NOTES.bad.map((n) => n.f))).toBeLessThan(Math.min(...good.map((n) => n.f)))
  })

  it('spielen den passenden Klang', () => {
    answerCue(true)
    answerCue(false)
    expect(playNotes.mock.calls).toEqual([[CUE_NOTES.good], [CUE_NOTES.bad]])
  })

  it('still mit eigenem Schalter aus', () => {
    app.settings.cueSounds = false
    answerCue(true)
    expect(playNotes).not.toHaveBeenCalled()
  })

  it('still, wenn die Aussprache nicht von selbst spielt (Optionen oder „Gerade nicht hören“)', () => {
    app.settings.autoplay = false
    expect(cuesOn()).toBe(false)
    app.settings.autoplay = true
    hearing.paused = true
    expect(cuesOn()).toBe(false)
    answerCue(false)
    expect(playNotes).not.toHaveBeenCalled()
  })

  it('Siegel: Stempel zur Zeit, wenn es aufkommt, mit demselben Schalter', () => {
    stampCue(0.42)
    expect(playSfx.mock.calls).toEqual([[STAMP, 0.42]])
    app.settings.cueSounds = false
    stampCue()
    expect(playSfx).toHaveBeenCalledTimes(1)
  })
})
