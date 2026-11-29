import { describe, expect, it } from 'vitest'
import { checkAspiration, unvoicedLead } from './onset'

/** Lautstärke je Messpunkt aus dB-Werten (Grundrauschen −60 dB) */
function level(parts: [db: number, count: number][]): { level: Float32Array } {
  const out: number[] = []
  for (const [db, n] of parts) for (let i = 0; i < n; i++) out.push(10 ** (db / 20))
  return { level: Float32Array.from(out) }
}

describe('unvoicedLead', () => {
  it('zählt das hörbare stimmlose Stück vor dem Vokal', () => {
    // Stille, Verschluss, 12 Punkte Hauch, dann der Vokal ab Punkt 32
    const tr = level([[-60, 20], [-30, 12], [-10, 30], [-60, 10]])
    expect(unvoicedLead(tr, 32)).toBe(12)
  })

  it('überbrückt kurze Täler, aber keine längere Pause', () => {
    expect(unvoicedLead(level([[-60, 20], [-30, 5], [-60, 2], [-30, 5], [-10, 30], [-60, 10]]), 32)).toBe(12)
    expect(unvoicedLead(level([[-60, 20], [-30, 5], [-60, 4], [-30, 5], [-10, 30], [-60, 10]]), 34)).toBe(5)
  })

  it('nimmt digitale Stille nicht als Grundrauschen', () => {
    // Datei beginnt mit Nullen, dann Raumgeräusch −60 dB: der Hauch zählt ab dem Raumgeräusch
    expect(unvoicedLead(level([[-200, 30], [-60, 20], [-30, 3], [-10, 30], [-60, 10]]), 53)).toBe(3)
  })

  it('urteilt nicht bei verrauschter Aufnahme', () => {
    expect(unvoicedLead(level([[-40, 20], [-30, 12], [-25, 30]]), 32)).toBeNull()
  })
})

describe('checkAspiration', () => {
  const take = (lead: number) => level([[-60, 20], [-30, lead], [-10, 30], [-60, 10]])
  it('erkennt einen zu kurzen Hauch bei p/t/k', () => {
    expect(checkAspiration(take(12), 32, 'tian')).toBe('ok')
    expect(checkAspiration(take(3), 23, 'tian')).toBe('weak')
    expect(checkAspiration(take(2), 22, 'pa')).toBe('weak')
  })

  it('ist bei q/c/ch großzügiger (Reibung von j/z/zh ist auch lang)', () => {
    expect(checkAspiration(take(8), 28, 'qian')).toBe('weak')
    expect(checkAspiration(take(12), 32, 'qian')).toBe('ok')
    expect(checkAspiration(take(10), 30, 'chi')).toBe('ok')
  })

  it('prüft nur behauchte Anlaute', () => {
    expect(checkAspiration(take(3), 23, 'dian')).toBeUndefined()
    expect(checkAspiration(take(3), 23, 'ai')).toBeUndefined()
    expect(checkAspiration(take(3), 23, 'shu')).toBeUndefined()
  })
})
