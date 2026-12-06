import { describe, expect, it } from 'vitest'
import { FIGURE_POSES, OUTLINE, ell, mirror, momoSvg } from './figure'

const ids = (svg: string) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
const refs = (svg: string) => [...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1])
const numbers = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number)

describe('momoSvg', () => {
  it('zeichnet jede Pose ohne Lücken in den Daten', () => {
    for (const pose of FIGURE_POSES) {
      const svg = momoSvg(pose, 'm2-a')
      expect(svg).toMatch(/^<svg class="m2 pose-[a-z]+" viewBox="0 0 120 120"/)
      expect(svg).not.toMatch(/NaN|undefined|null/)
      // Rand (im dunklen Schema), Umriss, Flächen
      expect(svg).toContain('class="rim-layer"')
      expect(svg).toContain('class="sil-layer"')
      expect(svg).toContain('class="fill-layer"')
    }
  })

  it('hat die Gruppen für die kleinen Gesten', () => {
    for (const pose of FIGURE_POSES) {
      const svg = momoSvg(pose, 'm2-a')
      for (const g of ['g-tail', 'g-head', 'ear-l', 'ear-r', 'tuft', 'eyes']) expect(svg).toContain(`class="${g}"`)
    }
    // winken kann er beim Erklären und Winken, beide Arme hoch nur beim Freuen
    expect(momoSvg('erklaert', 'x')).toContain('class="g-wave"')
    expect(momoSvg('winkt', 'x')).toContain('class="g-wave"')
    expect(momoSvg('sitzt', 'x')).not.toContain('g-wave')
    expect(momoSvg('freut', 'x')).toContain('class="g-arms-up"')
    expect(momoSvg('freut', 'x')).not.toContain('g-wave')
  })

  it('verweist nur auf eigene Clip-Pfade, eindeutig je Figur', () => {
    const a = momoSvg('erklaert', 'm2-a')
    const b = momoSvg('erklaert', 'm2-b')
    expect(new Set(refs(a))).toEqual(new Set(ids(a)))
    expect(ids(a).every((id) => id.startsWith('m2-a-'))).toBe(true)
    expect(ids(a).filter((id) => ids(b).includes(id))).toEqual([])
  })

  it('schaut beim Freuen mit geschlossenen Augen, sonst mit Glanzaugen', () => {
    expect(momoSvg('freut', 'x')).toContain('class="lid"')
    expect(momoSvg('sitzt', 'x')).toContain('class="hi"')
    expect(momoSvg('sitzt', 'x')).not.toContain('class="lid"')
    expect(momoSvg('winkt', 'x')).toContain('class="hi"')
    expect(momoSvg('winkt', 'x')).toContain('class="tongue"')
  })

  it('dreht beim Erklären den Schwanz auf die andere Seite und den Kopf etwas zur Seite', () => {
    const svg = momoSvg('erklaert', 'x')
    expect(svg).toContain('<g class="g-tail"><g transform="matrix(-1 0 0 1 120 0)">')
    expect(svg).toContain('<g class="g-head"><g transform="rotate(5 60 74)">')
  })
})

describe('Umriss', () => {
  it('bleibt im Bild (viewBox 120 × 120)', () => {
    const all = Object.values(OUTLINE).flatMap(numbers)
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...all)).toBeLessThanOrEqual(120)
  })
})

describe('mirror und ell', () => {
  it('spiegelt zweimal zurück auf den Anfang', () => {
    const d = 'M73.2 22C75 12.6 84.6 6.2 92.8 6.4Z'
    expect(mirror(mirror(d))).toBe(d)
    expect(mirror('M10 5L20 7')).toBe('M110 5L100 7')
  })

  it('zeichnet eine Ellipse ab ihrem oberen Punkt', () => {
    expect(ell(50, 50, 10, 5)).toMatch(/^M50 45C/)
    expect(ell(50, 50, 10, 5)).toMatch(/Z$/)
  })
})
