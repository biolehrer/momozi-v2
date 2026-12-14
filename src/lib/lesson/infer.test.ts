import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { inferIndex, inferOption, inferTask } from './infer'

const R = { by: 'Claude', date: '2026-12-14' }
const entry = { wrong: ['家人|jia1 ren2', '工人|gong1 ren2', '看病|kan4 bing4'] }

describe('Wörter erschließen', () => {
  it('nimmt nur geprüfte Dateien', () => {
    const index = inferIndex([
      { level: 3, reviewed: R, words: { '病人|bing4 ren2': entry } },
      { level: 4, words: { '病房|bing4 fang2': entry } },
      undefined,
    ])
    expect([...index.keys()]).toEqual(['病人|bing4 ren2'])
  })

  it('mischt das Wort unter seine drei falschen Antworten', () => {
    const ex = inferTask('病人|bing4 ren2', entry, makeRng(3))
    expect(ex.kind).toBe('infer')
    expect([...ex.options].sort()).toEqual(['病人|bing4 ren2', ...entry.wrong].sort())
  })

  it('zeigt beim Wort die Bedeutung aus der Aufgabe, sonst die erste der Wortliste', () => {
    const ex = { key: '可爱|ke3 ai4' }
    const withDe = { de: 'liebenswert; süß', wrong: [] }
    expect(inferOption('可爱|ke3 ai4', ex, { m: 'süß; liebenswert' }, withDe)).toBe('liebenswert; süß')
    expect(inferOption('可能|ke3 neng2', ex, { m: 'möglich; vielleicht' }, withDe)).toBe('möglich')
    expect(inferOption('可爱|ke3 ai4', ex, { m: 'süß; liebenswert' }, { wrong: [] })).toBe('süß')
  })
})
