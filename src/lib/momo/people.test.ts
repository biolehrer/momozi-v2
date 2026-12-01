import { describe, expect, it } from 'vitest'
import { PALETTE, PERSON_IDS, isPerson, paletteStyle, personOutline, personSvg } from './people'

const ids = (svg: string) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
const refs = (svg: string) => [...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1])
const numbers = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number)

describe('Köpfe der festen Figuren', () => {
  it('zeichnet jede Figur ohne Lücken in den Daten', () => {
    for (const who of PERSON_IDS) {
      const svg = personSvg(who, 'p-a')
      expect(svg).toMatch(/^<svg class="m2 person person-[a-z]+" viewBox="0 0 120 120"/)
      expect(svg).not.toMatch(/NaN|undefined|null/)
      // Rand (im dunklen Schema), Umriss, Flächen, wie bei Momo
      for (const layer of ['rim-layer', 'sil-layer', 'fill-layer']) expect(svg).toContain(`class="${layer}"`)
      // Gesicht mit Augen und Glanzpunkten
      expect(svg.match(/class="eye"/g)).toHaveLength(2)
      expect(svg.match(/class="hi"/g)).toHaveLength(4)
    }
  })

  it('bleibt mit Rand im Bild', () => {
    for (const who of PERSON_IDS) {
      for (const d of personOutline(who)) {
        // Rand 7 breit: höchstens 3,5 über die Form hinaus
        for (const n of numbers(d)) expect(n >= 3.5 && n <= 116.5, `${who}: ${n}`).toBe(true)
      }
    }
  })

  it('verweist nur auf eigene Clip-Pfade, eindeutig je Kopf', () => {
    for (const who of PERSON_IDS) {
      const a = personSvg(who, 'p-a')
      const b = personSvg(who, 'p-b')
      expect(refs(a).every((r) => ids(a).includes(r))).toBe(true)
      expect(ids(a).every((id) => id.startsWith('p-a-'))).toBe(true)
      expect(ids(a).filter((id) => ids(b).includes(id))).toEqual([])
    }
  })

  it('erkennt die Sprecher, die eine Figur sind', () => {
    expect(PERSON_IDS.every(isPerson)).toBe(true)
    for (const other of ['xiansheng', 'maijia', 'Lena', '', undefined]) expect(isPerson(other)).toBe(false)
  })

  it('hat für jede Figur alle Farben', () => {
    for (const who of PERSON_IDS) {
      for (const c of Object.values(PALETTE[who])) expect(c).toMatch(/^#[0-9a-f]{6}$/)
      expect(paletteStyle(who).split(';')).toHaveLength(7)
    }
  })
})
