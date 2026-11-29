import { describe, expect, it } from 'vitest'
import { parseSyllable, soundTier } from './syllable'

describe('parseSyllable', () => {
  it('zerlegt in Anlaut und vollen Auslaut', () => {
    expect(parseSyllable('lai2')).toEqual({ initial: 'l', final: 'ai' })
    expect(parseSyllable('shui3')).toEqual({ initial: 'sh', final: 'uei' })
    expect(parseSyllable('liu4')).toEqual({ initial: 'l', final: 'iou' })
    expect(parseSyllable('jun4')).toEqual({ initial: 'j', final: 'vn' })
    expect(parseSyllable('lv4')).toEqual({ initial: 'l', final: 'v' })
    expect(parseSyllable('yuan2')).toEqual({ initial: '', final: 'van' })
    expect(parseSyllable('wo3')).toEqual({ initial: '', final: 'uo' })
    expect(parseSyllable('er4')).toEqual({ initial: '', final: 'er' })
  })
})

describe('soundTier', () => {
  it('grob: anderer Vokal oder Anlaut aus einer ganz anderen Klasse', () => {
    expect(soundTier('lai', 'hai')).toBe('grob')
    expect(soundTier('lai', 'li')).toBe('grob')
    expect(soundTier('ma', 'a')).toBe('grob')
    expect(soundTier('he', 'xi')).toBe('grob')
  })
  it('mittel: anderer Anlaut derselben Oberklasse', () => {
    expect(soundTier('lai', 'nai')).toBe('mittel')
    expect(soundTier('ba', 'pa')).toBe('mittel')
  })
  it('fein: was sich ohne KI nicht verlässlich trennen lässt', () => {
    expect(soundTier('shu', 'su')).toBe('fein')
    expect(soundTier('zhi', 'ji')).toBe('fein')
    expect(soundTier('an', 'ang')).toBe('fein')
    expect(soundTier('qu', 'qi')).toBe('fein')
  })
  it('gleich: Ton spielt keine Rolle', () => {
    expect(soundTier('ma1', 'ma3')).toBe('gleich')
  })
})
