import { describe, expect, it } from 'vitest'
import type { MemoryItem } from './memory'
import { SKILL_AREAS, WEAK_AREA_MIN, weakestAreas } from './weak-areas'

const item = (id: string, weak?: Record<string, number>): MemoryItem => ({ id, box: 1, due: 0, seen: 2, wrong: weak ? 1 : 0, last: 0, ...(weak ? { weak } : {}) })
const words = (n: number, weak?: Record<string, number>, from = 0) => Array.from({ length: n }, (_, i) => item(`w:${from + i}`, weak))
const sentences = (n: number, weak?: Record<string, number>, from = 0) => Array.from({ length: n }, (_, i) => item(`s:${from + i}`, weak))

describe('was gerade am schwersten fällt', () => {
  it('ohne Schwächen oder mit zu wenigen nichts', () => {
    expect(weakestAreas([])).toEqual([])
    expect(weakestAreas([...words(20), ...sentences(10)])).toEqual([])
    expect(weakestAreas([...words(20), ...words(WEAK_AREA_MIN - 1, { 'audio-zh': 1 }, 100)])).toEqual([])
  })

  it('fasst die Formen zu Bereichen zusammen und nennt den mit dem größten Anteil', () => {
    const items = [
      ...words(16),
      ...words(2, { 'audio-zh': 2 }, 100),
      ...sentences(8),
      ...sentences(2, { H: 1 }, 100),
      ...sentences(1, { D: 3 }, 200),
      // Hören: 5 von 32 Wörtern und Sätzen, Lesen: 3 von 32
      ...words(3, { 'zh-de': 1 }, 300),
    ]
    const [top, ...rest] = weakestAreas(items)
    expect(top).toMatchObject({ area: 'hoeren', words: 2, sentences: 3 })
    expect(top.share).toBeCloseTo(5 / 32)
    expect(rest).toEqual([])
  })

  it('Anteil je Bereich: Wörter finden zählt nur Wörter, Sätze bauen nur Sätze', () => {
    // 4 von 10 Sätzen beim Bauen, 4 von 40 Wörtern beim Finden: Bauen ist schwerer, obwohl gleich viele haken
    const items = [...words(36), ...words(4, { 'de-zh': 1 }, 100), ...sentences(6), ...sentences(4, { B: 1 }, 100)]
    expect(weakestAreas(items).map((a) => a.area)).toEqual(['bauen'])
  })

  it('Tippen zählt nach dem Gehörten zum Hören, nach der Bedeutung zum Finden', () => {
    expect(weakestAreas([...words(10), ...words(3, { 'type-audio': 1 }, 100)]).map((a) => a.area)).toEqual(['hoeren'])
    expect(weakestAreas([...words(10), ...words(3, { 'type-de': 1 }, 100)]).map((a) => a.area)).toEqual(['finden'])
  })

  it('ein zweiter Bereich, wenn er fast genauso schwer fällt', () => {
    const items = [...words(20), ...sentences(10), ...sentences(5, { B: 1 }, 100), ...sentences(4, { R: 2 }, 200)]
    // Bauen 5 von 19 Sätzen, Lesen 4 von 39 Wörtern und Sätzen: weit auseinander
    expect(weakestAreas(items).map((a) => a.area)).toEqual(['bauen'])
    const close = [...sentences(10), ...sentences(5, { B: 1 }, 100), ...sentences(4, { R: 2 }, 200)]
    // Bauen 5 von 19, Lesen 4 von 19
    expect(weakestAreas(close).map((a) => a.area)).toEqual(['bauen', 'lesen'])
  })

  it('Sprechen zählt nicht mit', () => {
    expect(weakestAreas([...words(5, { speak: 3 })])).toEqual([])
    expect(Object.values(SKILL_AREAS).flatMap((a) => [...a.words, ...a.sentences])).not.toContain('speak')
  })

  it('jede Form außer Sprechen gehört zu genau einem Bereich', () => {
    const forms = Object.values(SKILL_AREAS).flatMap((a) => [...a.words, ...a.sentences])
    expect(forms.sort()).toEqual(['B', 'D', 'H', 'R', 'T', 'audio-zh', 'de-zh', 'type-audio', 'type-de', 'zh-de'])
  })
})
