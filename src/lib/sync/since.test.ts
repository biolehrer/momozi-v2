import { describe, expect, it } from 'vitest'
import { sinceText } from './since'

describe('sinceText', () => {
  it('nennt die Zeit seit dem letzten Abgleich', () => {
    const now = new Date(2026, 11, 7, 22, 0).getTime()
    expect(sinceText(now - 20_000, now)).toBe('gerade eben')
    expect(sinceText(now - 5 * 60_000, now)).toBe('vor 5 Min.')
    expect(sinceText(now - 3 * 3_600_000, now)).toBe('vor 3 Std.')
    expect(sinceText(new Date(2026, 11, 5, 9, 30).getTime(), now)).toBe('am 5.12., 09:30')
  })
})
