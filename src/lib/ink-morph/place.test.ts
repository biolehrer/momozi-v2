import { describe, expect, it } from 'vitest'
import { placeGrid, strokeMatrix } from './place'

describe('Raster über dem Zeichen', () => {
  it('liegt mittig auf der gedruckten Tinte', () => {
    const p = placeGrid({ x0: 10, y0: 20, x1: 90, y1: 100 }, 86)
    expect(p.L).toBeCloseTo(100)
    expect(p.x0 + p.L / 2).toBeCloseTo(50)
    expect(p.y0 + p.L / 2).toBeCloseTo(60)
  })

  it('bildet die Strichdaten dorthin ab, wo die Karte sie zeigt', () => {
    const fit = { k: 1.1, tx: 3, ty: -2 }
    const size = 100
    const place = { x0: -5, y0: -10, L: 120 }
    const m = strokeMatrix(fit, size, place, 256)
    // Punkt (512, 388) der Strichdaten: im Kästchen bei tx + k·512/1024·size, ty + k·(900−388)/1024·size
    const bx = fit.tx + fit.k * 0.5 * size
    const by = fit.ty + fit.k * (512 / 1024) * size
    const gx = m[0] * 512 + m[2] * 388 + m[4]
    const gy = m[1] * 512 + m[3] * 388 + m[5]
    expect(gx).toBeCloseTo(((bx - place.x0) * 256) / place.L)
    expect(gy).toBeCloseTo(((by - place.y0) * 256) / place.L)
  })
})
