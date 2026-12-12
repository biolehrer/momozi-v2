import { describe, expect, it } from 'vitest'
import { cropBox, FULL_BOX } from './glyph'

describe('Ausschnitt eines gezeichneten Bausteins', () => {
  it('quadratisch um die Striche, y gespiegelt um die Grundlinie', () => {
    // Striche von x 100–300 und y 500–700 (Daten) → SVG-y 200–400
    expect(cropBox(['M 100 500 L 300 700'], 0)).toBe('100 200 200 200')
    // schmal und hoch: Seite = Höhe, waagerecht mittig
    expect(cropBox(['M 100 100 L 150 500'], 0)).toBe('-75 400 400 400')
  })
  it('eng um die Striche, wenn nicht quadratisch', () => {
    expect(cropBox(['M 100 100 L 150 500'], 0, false)).toBe('100 400 50 400')
    expect(cropBox(['M 100 100 L 150 500'], 0.1, false)).toBe('60 360 130 480')
  })
  it('ohne Striche die ganze Fläche', () => {
    expect(cropBox([])).toBe(FULL_BOX)
  })
})
