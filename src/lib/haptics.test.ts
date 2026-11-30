import { afterEach, describe, expect, it, vi } from 'vitest'
import { canVibrate, haptic, PATTERNS } from './haptics'
import { app } from './state.svelte'

describe('haptic', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    app.settings.haptics = true
  })

  it('vibriert mit dem Muster der Rückmeldung, bei Fehlern zweimal', () => {
    const vibrate = vi.fn(() => true)
    vi.stubGlobal('navigator', { vibrate })
    haptic('good')
    haptic('bad')
    expect(vibrate.mock.calls).toEqual([[PATTERNS.good], [[20, 60, 20]]])
  })

  it('still, wenn in den Optionen ausgeschaltet', () => {
    const vibrate = vi.fn(() => true)
    vi.stubGlobal('navigator', { vibrate })
    app.settings.haptics = false
    haptic('tap')
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('ohne navigator.vibrate (iPhone): nichts, auch kein Fehler', () => {
    vi.stubGlobal('navigator', {})
    expect(canVibrate()).toBe(false)
    expect(() => haptic('bad')).not.toThrow()
  })
})
