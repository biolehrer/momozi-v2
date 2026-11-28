import { describe, expect, it } from 'vitest'
import { computeStreak, dayKey } from './streak.svelte'

// Zeitzone Europe/Berlin (vitest.config.ts)
const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min)
const days = (...dates: Date[]) => new Set(dates.map(dayKey))

describe('dayKey', () => {
  it('Testumgebung läuft in Europe/Berlin (sonst prüft der Zeitumstellungstest nichts)', () => {
    expect(at(2026, 3, 28).getTimezoneOffset()).toBe(-60)
    expect(at(2026, 3, 30).getTimezoneOffset()).toBe(-120)
  })

  it('Gerätezeit, Tageswechsel um Mitternacht', () => {
    expect(dayKey(at(2026, 3, 5, 23, 59))).toBe('2026-3-5')
    expect(dayKey(at(2026, 3, 6, 0, 0))).toBe('2026-3-6')
  })
})

describe('computeStreak', () => {
  it('ohne Lerntage: keine Serie', () => {
    expect(computeStreak(new Set(), at(2026, 5, 10))).toEqual({ days: 0, today: false, warn: false })
  })

  it('heute gelernt: Serie zählt heute mit', () => {
    const learned = days(at(2026, 5, 8), at(2026, 5, 9), at(2026, 5, 10))
    expect(computeStreak(learned, at(2026, 5, 10))).toEqual({ days: 3, today: true, warn: false })
  })

  it('heute noch nicht gelernt: Serie von gestern bleibt stehen', () => {
    const learned = days(at(2026, 5, 8), at(2026, 5, 9))
    expect(computeStreak(learned, at(2026, 5, 10, 9))).toEqual({ days: 2, today: false, warn: false })
  })

  it('Lücke beendet die Serie', () => {
    const learned = days(at(2026, 5, 6), at(2026, 5, 7), at(2026, 5, 9))
    expect(computeStreak(learned, at(2026, 5, 10)).days).toBe(1)
    expect(computeStreak(learned, at(2026, 5, 11)).days).toBe(0)
  })

  it('roter Punkt erst ab 23:30, wenn heute noch nicht gelernt', () => {
    const learned = days(at(2026, 5, 9))
    expect(computeStreak(learned, at(2026, 5, 10, 23, 29)).warn).toBe(false)
    expect(computeStreak(learned, at(2026, 5, 10, 23, 30)).warn).toBe(true)
    expect(computeStreak(new Set([...learned, dayKey(at(2026, 5, 10))]), at(2026, 5, 10, 23, 45)).warn).toBe(false)
  })

  it('kein roter Punkt ohne laufende Serie', () => {
    expect(computeStreak(new Set(), at(2026, 5, 10, 23, 45)).warn).toBe(false)
  })

  it('Zeitumstellung (Sommerzeit 29.3., Winterzeit 25.10.2026) unterbricht die Serie nicht', () => {
    const spring = days(at(2026, 3, 28), at(2026, 3, 29), at(2026, 3, 30))
    expect(computeStreak(spring, at(2026, 3, 30, 0, 30)).days).toBe(3)
    const autumn = days(at(2026, 10, 24), at(2026, 10, 25), at(2026, 10, 26))
    expect(computeStreak(autumn, at(2026, 10, 26, 0, 30)).days).toBe(3)
  })

  it('über den Monats- und Jahreswechsel', () => {
    const learned = days(at(2025, 12, 30), at(2025, 12, 31), at(2026, 1, 1))
    expect(computeStreak(learned, at(2026, 1, 1)).days).toBe(3)
  })
})
