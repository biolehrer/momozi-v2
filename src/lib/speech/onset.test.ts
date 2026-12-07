import { describe, expect, it } from 'vitest'
import { aspirationTail, checkAspiration, highBand, unvoicedLead } from './onset'
import { makeRng } from '../rng'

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

describe('Hauch nach der Reibung (q, ch)', () => {
  const take = (lead: number) => level([[-60, 20], [-30, lead], [-10, 30], [-60, 10]])
  /** Hochton-Pegel: höchster Punkt `tail` Messpunkte vor dem Einsatz der Stimme bei Punkt `start` */
  const high = (start: number, tail: number) => Float32Array.from({ length: start + 40 }, (_, i) => (i === start - tail ? 1 : i < start ? 0.3 : 0.01))

  it('misst vom lautesten Punkt der Reibung bis zum Einsatz der Stimme', () => {
    expect(aspirationTail(high(32, 7), 32, 12)).toBe(7)
    expect(aspirationTail(high(32, 1), 32, 12)).toBe(1)
    expect(aspirationTail(high(32, 1), 32, 0)).toBe(0)
  })

  it('j statt q: langer Vorlauf, aber die Stimme setzt gleich nach der Reibung ein', () => {
    // 12 Punkte Vorlauf allein gälten als behaucht; mit dem kurzen Hauch danach nicht mehr
    expect(checkAspiration(take(12), 32, 'qian')).toBe('ok')
    expect(checkAspiration(take(12), 32, 'qian', high(32, 2))).toBe('weak')
    expect(checkAspiration(take(12), 32, 'qian', high(32, 7))).toBe('ok')
    expect(checkAspiration(take(12), 32, 'chi', high(32, 2))).toBe('weak')
    // c: bleibt beim Vorlauf allein
    expect(checkAspiration(take(12), 32, 'cai', high(32, 2))).toBe('ok')
  })

  it('Hochton-Pegel: Rauschen über 3 kHz zählt, ein tiefer Ton kaum', () => {
    const rate = 16000
    const rng = makeRng(5)
    const x = new Float32Array(rate)
    for (let i = 0; i < rate / 2; i++) x[i] = (rng() * 2 - 1) * 0.1
    for (let i = rate / 2; i < rate; i++) x[i] = 0.3 * Math.sin((2 * Math.PI * 200 * i) / rate)
    const h = highBand(x, rate, [0.25, 0.75])
    expect(h[0]).toBeGreaterThan(0.03)
    expect(h[1]).toBeLessThan(0.001)
    // zu tiefe Abtastrate: keine Messung, es zählt der Vorlauf allein
    expect(highBand(new Float32Array(4000), 4000, [0.1])).toHaveLength(0)
    expect(checkAspiration(take(12), 32, 'qian', new Float32Array(0))).toBe('ok')
  })
})
