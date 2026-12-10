import { describe, expect, it } from 'vitest'
import { applyMeanings } from './word-meanings'

describe('applyMeanings', () => {
  const words = [
    { s: '对不起', n: 'dui4 bu5 qi3', m: 'Entschuldigung!; es tut mir leid' },
    { s: '我', n: 'wo3', m: 'ich' },
  ]

  it('ersetzt die Bedeutung, solange die Liste noch die alte hat', () => {
    const out = applyMeanings(words, { '对不起|dui4 bu5 qi3': { m: 'Entschuldigung! (echter Fehler); es tut mir leid', was: 'Entschuldigung!; es tut mir leid' } })
    expect(out.map((w) => w.m)).toEqual(['Entschuldigung! (echter Fehler); es tut mir leid', 'ich'])
    expect(words[0].m).toBe('Entschuldigung!; es tut mir leid')
  })

  it('lässt die Bedeutung, wenn ein neuer Import sie geändert hat', () => {
    expect(applyMeanings(words, { '对不起|dui4 bu5 qi3': { m: 'x', was: 'Entschuldigung!' } })[0].m).toBe('Entschuldigung!; es tut mir leid')
  })
})
