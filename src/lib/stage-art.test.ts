import { describe, expect, it } from 'vitest'
import { boardCell, newlyDone, stageParts, staffLevel, staffLink, staffPath, staffTone, staffY } from './stage-art.ts'

describe('Tonleiter', () => {
  it('legt die Etappen auf Tonhöhen 1–5', () => {
    for (let i = 0; i < 20; i++) expect(staffLevel(i)).toBeGreaterThanOrEqual(1)
    for (let i = 0; i < 20; i++) expect(staffLevel(i)).toBeLessThanOrEqual(5)
    expect(staffY(5)).toBeLessThan(staffY(1))
  })
  it('formt den Weg wie einen Tonverlauf', () => {
    expect(staffLink(5, 5)).toBe(1)
    expect(staffLink(3, 5)).toBe(2)
    expect(staffLink(1, 4)).toBe(3)
    expect(staffLink(5, 1)).toBe(4)
  })
  it('färbt nach der Tonhöhe', () => {
    expect(staffTone(5)).toBe(1)
    expect(staffTone(1)).toBe(3)
  })
  it('zeichnet den 1. Ton gerade, die anderen als Kurve', () => {
    expect(staffPath(0, 10, 100, 10, 1)).toBe('M0 10 L100 10')
    expect(staffPath(0, 60, 100, 20, 2)).toMatch(/^M0 60 C/)
    expect(staffPath(0, 100, 100, 30, 3)).toMatch(/C30 11[0-9]/)
  })
})

describe('Silbentafel', () => {
  it('übersetzt Laute einer Etappe in Anlaute und Auslaute der Tabelle', () => {
    expect(stageParts([{ sound: 'b' }, { sound: 'p' }], 'initial')).toEqual(['b', 'p'])
    expect(stageParts([{ sound: 'iu' }, { sound: 'üe' }, { sound: 'an' }], 'final')).toEqual(['iou', 've', 'an'])
  })
  it('zeigt in jeder Zelle Silben, die es gibt', () => {
    expect(boardCell(['b', 'p', 'm'], ['a', 'o', 'e'])).toEqual(['ba', 'bo', 'me'])
    expect(boardCell(['zh', 'ch'], ['a', 'i'])).toEqual(['zha'])
    expect(boardCell(['j', 'q', 'x'], ['a', 'o'])).toEqual([])
    expect(boardCell(['j'], ['v', 've'])).toEqual(['ju', 'jue'])
  })
})

describe('neu geschaffte Etappen', () => {
  it('meldet nichts beim ersten Blick, danach nur Neues', () => {
    expect(newlyDone(undefined, ['a']).size).toBe(0)
    expect([...newlyDone(new Set(['a']), ['a', 'b'])]).toEqual(['b'])
  })
})
