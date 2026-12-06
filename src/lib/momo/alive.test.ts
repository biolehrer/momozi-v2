import { describe, expect, it } from 'vitest'
import { IDLE, IDLE_TRICKS, TAP, TAP_TRICKS, TARGET_ORIGIN, idleDelay, nextIdle, tailOrigin, tapTrick, type Trick } from './alive'
import { FIGURE_POSES, momoSvg, type FigurePose } from './figure'

/** alle Ziele einer Geste finden sich in der Zeichnung der Haltung, in der sie läuft */
function targetsDrawn(trick: Trick, base: FigurePose) {
  const svg = momoSvg(trick.pose ?? base, 'x')
  for (const m of trick.moves) {
    if (m.target === 'self' || m.target === 'heart') continue
    expect(svg, `${m.target} in ${trick.pose ?? base}`).toContain(`class="${m.target}"`)
  }
}

describe('Gesten', () => {
  it('finden ihre Teile in der Zeichnung', () => {
    for (const t of IDLE_TRICKS) for (const base of FIGURE_POSES) targetsDrawn(IDLE[t], base)
    for (const t of TAP_TRICKS) targetsDrawn(TAP[t], 'sitzt')
  })

  it('haben für jedes Ziel einen Drehpunkt', () => {
    for (const trick of [...Object.values(IDLE), ...Object.values(TAP)])
      for (const m of trick.moves) expect(m.origin ?? (m.target === 'g-tail' ? 'tail' : TARGET_ORIGIN[m.target])).toBeTruthy()
  })

  it('sind fertig, bevor die Haltung zurückwechselt', () => {
    for (const trick of [...Object.values(IDLE), ...Object.values(TAP)])
      for (const m of trick.moves) expect((m.delay ?? 0) + m.ms * (m.iterations ?? 1), m.target).toBeLessThanOrEqual(trick.ms)
  })

  it('beginnen beim Antippen immer mit einem Hüpfer und haben eine ruhige Haltung', () => {
    for (const t of TAP_TRICKS) {
      expect(TAP[t].moves[0].target).toBe('self')
      expect(TAP[t].still).toBeDefined()
    }
  })

  it('drehen den Schwanz beim Erklären um den gespiegelten Ansatz', () => {
    expect(tailOrigin('erklaert')).toBe('36px 106px')
    expect(tailOrigin('sitzt')).toBe('84px 106px')
  })
})

describe('Auswahl', () => {
  it('zeigt nie zweimal dieselbe Leerlauf-Geste hintereinander', () => {
    for (const prev of IDLE_TRICKS) for (const r of [0, 0.3, 0.6, 0.999]) expect(nextIdle(prev, r)).not.toBe(prev)
    expect(new Set([0, 0.2, 0.4, 0.6, 0.8].map((r) => nextIdle(null, r))).size).toBe(IDLE_TRICKS.length)
  })

  it('wartet selten: die erste nach 4–8 s, dann 10–20 s', () => {
    expect(idleDelay(0, true)).toBe(4000)
    expect(idleDelay(0.999, true)).toBeLessThan(8000)
    expect(idleDelay(0, false)).toBe(10000)
    expect(idleDelay(0.999, false)).toBeLessThan(20000)
  })

  it('wechselt beim Antippen reihum und winkt zuerst', () => {
    expect([0, 1, 2, 3, 4].map(tapTrick)).toEqual(['winken', 'freuen', 'herz', 'drehen', 'winken'])
  })
})
