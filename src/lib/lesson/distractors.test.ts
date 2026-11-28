import { describe, expect, it } from 'vitest'
import { meaningTerms, sameMeaning, shortMeaning } from './distractors'

describe('Bedeutungen', () => {
  it('shortMeaning nimmt die erste Bedeutung', () => {
    expect(shortMeaning('gut; schön; in Ordnung; sehr (vor Adjektiven)')).toBe('gut')
    expect(shortMeaning('du, dir, dich')).toBe('du, dir, dich')
    expect(shortMeaning('Sie, Ihnen (höflich)')).toBe('Sie, Ihnen (höflich)')
    expect(shortMeaning('  hallo!; guten Tag! ')).toBe('hallo!')
  })

  it('erste Bedeutungen von Wörtern ohne gemeinsame Bedeutung sind verschieden', () => {
    const a = { s: '好', n: 'hao3', m: 'gut; schön; in Ordnung' }
    const b = { s: '您', n: 'nin2', m: 'Sie, Ihnen (höflich)' }
    expect(sameMeaning(a, b)).toBe(false)
    expect(shortMeaning(a.m)).not.toBe(shortMeaning(b.m))
    expect(meaningTerms(shortMeaning(a.m))).toEqual(new Set(['gut']))
  })
})
