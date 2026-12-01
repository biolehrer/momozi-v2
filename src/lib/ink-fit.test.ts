import { describe, expect, it } from 'vitest'
import { MAX_K, MIN_K, fitInk, scaleBox, strokeInk } from './ink-fit'

describe('strokeInk', () => {
  it('rechnet das Raster von Make Me a Hanzi in Anteile mit y nach unten um', () => {
    // ein waagerechter Strich von (100, 400) bis (924, 360)
    const b = strokeInk(['M 100 400 Q 500 420 924 400 L 924 360 Q 500 340 100 360 Z'])!
    expect(b.x0).toBeCloseTo(100 / 1024)
    expect(b.x1).toBeCloseTo(924 / 1024)
    expect(b.y0).toBeCloseTo((900 - 420) / 1024)
    expect(b.y1).toBeCloseTo((900 - 340) / 1024)
  })

  it('nimmt alle Striche zusammen und kommt mit Kommazahlen zurecht', () => {
    const b = strokeInk(['M 10.5 800 L 20 790 Z', 'M 500 -50 L 510 -40 Z'])!
    expect(b.x0).toBeCloseTo(10.5 / 1024)
    expect(b.x1).toBeCloseTo(510 / 1024)
    expect(b.y0).toBeCloseTo(100 / 1024)
    expect(b.y1).toBeCloseTo(950 / 1024)
  })

  it('gibt ohne Striche nichts zurück', () => {
    expect(strokeInk([])).toBeNull()
    expect(strokeInk(['Z'])).toBeNull()
  })
})

describe('fitInk', () => {
  it('legt die Mitten aufeinander und vergrößert nach der längeren Seite', () => {
    const from = { x0: 10, y0: 10, x1: 90, y1: 70 }
    const to = { x0: 0, y0: 0, x1: 88, y1: 60 }
    const f = fitInk(from, to)
    expect(f.k).toBeCloseTo(1.1)
    expect(f.tx + f.k * 50).toBeCloseTo(44)
    expect(f.ty + f.k * 40).toBeCloseTo(30)
  })

  it('richtet flache Zeichen wie 一 nach der Breite aus, nicht nach der Strichdicke', () => {
    const from = { x0: 10, y0: 45, x1: 90, y1: 53 }
    const to = { x0: 12, y0: 40, x1: 92, y1: 52 }
    expect(fitInk(from, to).k).toBeCloseTo(1)
  })

  it('begrenzt die Vergrößerung, wenn die Messung nicht passt', () => {
    expect(fitInk({ x0: 0, y0: 0, x1: 10, y1: 10 }, { x0: 0, y0: 0, x1: 100, y1: 100 }).k).toBe(MAX_K)
    expect(fitInk({ x0: 0, y0: 0, x1: 100, y1: 100 }, { x0: 0, y0: 0, x1: 10, y1: 10 }).k).toBe(MIN_K)
    expect(fitInk({ x0: 0, y0: 0, x1: 0, y1: 0 }, { x0: 0, y0: 0, x1: 10, y1: 10 }).k).toBe(1)
  })

  it('scaleBox vergrößert vom Ursprung aus', () => {
    expect(scaleBox({ x0: 0.125, y0: 0.25, x1: 0.5, y1: 0.75 }, 100)).toEqual({ x0: 12.5, y0: 25, x1: 50, y1: 75 })
  })
})
