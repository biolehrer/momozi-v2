import { describe, expect, it } from 'vitest'
import { holeClip, spotRect } from './spot'

describe('spotRect', () => {
  it('lässt etwas Luft um das Element', () => {
    expect(spotRect({ left: 20, top: 100, width: 200, height: 50 }, 390, 844)).toEqual({ x: 12, y: 92, w: 216, h: 66 })
  })

  it('bleibt auf dem Bildschirm', () => {
    expect(spotRect({ left: 2, top: 4, width: 380, height: 50 }, 390, 844)).toEqual({ x: 0, y: 0, w: 390, h: 62 })
  })

  it('gibt nichts zurück, wenn das Element nicht zu sehen ist', () => {
    expect(spotRect({ left: 20, top: 900, width: 200, height: 50 }, 390, 844)).toBeNull()
    expect(spotRect({ left: 20, top: -200, width: 200, height: 50 }, 390, 844)).toBeNull()
  })

  it('gibt nichts zurück für ein Element ohne eigene Fläche (display: contents)', () => {
    expect(spotRect({ left: 0, top: 0, width: 0, height: 0 }, 390, 844)).toBeNull()
  })
})

describe('holeClip', () => {
  it('schneidet ein abgerundetes Rechteck aus der ganzen Fläche', () => {
    const clip = holeClip(390, 844, { x: 12, y: 92, w: 216, h: 66 })
    expect(clip.startsWith('path(evenodd, "M0 0H390V844H0Z')).toBe(true)
    expect(clip).toContain('M28 92H212A16 16 0 0 1 228 108V142A16 16 0 0 1 212 158H28A16 16 0 0 1 12 142V108A16 16 0 0 1 28 92Z')
  })

  it('macht die Ecken bei kleinen Bereichen nicht größer als die halbe Höhe', () => {
    expect(holeClip(390, 844, { x: 0, y: 0, w: 100, h: 20 })).toContain('A10 10 0 0 1')
  })
})
