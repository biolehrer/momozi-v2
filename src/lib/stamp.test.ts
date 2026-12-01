import { describe, expect, it } from 'vitest'
import { MAX_SHIFT, MAX_TURN, MIN_TURN, hasStamp, stampPose } from './stamp'

const ids = Array.from({ length: 60 }, (_, i) => `h1-l${String(i + 1).padStart(2, '0')}`)

describe('stampPose', () => {
  it('ist je Lektion fest', () => {
    expect(stampPose('h1-l07')).toEqual(stampPose('h1-l07'))
  })

  it('dreht spürbar, aber nicht wild, und versetzt nur ein paar Pixel', () => {
    for (const id of ids) {
      const p = stampPose(id)
      expect(Math.abs(p.rot)).toBeGreaterThanOrEqual(MIN_TURN)
      expect(Math.abs(p.rot)).toBeLessThanOrEqual(MAX_TURN)
      expect(Math.abs(p.dx)).toBeLessThanOrEqual(MAX_SHIFT)
      expect(Math.abs(p.dy)).toBeLessThanOrEqual(MAX_SHIFT)
    }
  })

  it('sieht nicht überall gleich aus: beide Richtungen, verschiedene Lagen', () => {
    const poses = ids.map(stampPose)
    expect(poses.some((p) => p.rot > 0)).toBe(true)
    expect(poses.some((p) => p.rot < 0)).toBe(true)
    expect(new Set(poses.map((p) => `${p.rot}/${p.dx}/${p.dy}`)).size).toBeGreaterThan(40)
    // Nachbarn sitzen fast nie gleich
    const same = poses.slice(1).filter((p, i) => p.rot === poses[i].rot).length
    expect(same).toBeLessThan(6)
  })
})

describe('hasStamp', () => {
  it('nur Tests tragen einen Stempel, nicht jede Lektion', () => {
    expect(hasStamp('wiederholung')).toBe(true)
    expect(hasStamp('test')).toBe(true)
    for (const kind of ['neu', 'training', 'geschichte', 'gespraech', 'podcast', 'zeichen']) expect(hasStamp(kind)).toBe(false)
  })
})
