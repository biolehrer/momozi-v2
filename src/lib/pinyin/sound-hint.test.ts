import { describe, expect, it } from 'vitest'
import { parseSoundHint, plainSoundHint, soundHintProblems } from './sound-hint.ts'

describe('parseSoundHint', () => {
  it('trennt Pinyin, Vergleichswort und Text', () => {
    expect(parseSoundHint('Wie {j}, aber wie in „i[ch]“')).toEqual([
      { kind: 'text', text: 'Wie ' },
      { kind: 'pinyin', text: 'j' },
      { kind: 'text', text: ', aber wie in ' },
      {
        kind: 'word',
        bits: [
          { text: 'i', mark: false },
          { text: 'ch', mark: true },
        ],
      },
    ])
  })

  it('kennt ganz markierte Lautfolgen und mehrere Markierungen', () => {
    expect(parseSoundHint('„[jän]“')).toEqual([{ kind: 'word', bits: [{ text: 'jän', mark: true }] }])
    expect(parseSoundHint('„[D]o[t]“')[0]).toEqual({
      kind: 'word',
      bits: [
        { text: 'D', mark: true },
        { text: 'o', mark: false },
        { text: 't', mark: true },
      ],
    })
  })

  it('lässt Anführungszeichen ohne Markierung stehen', () => {
    expect(parseSoundHint('wie bei der Rückfrage „Was?“')).toEqual([{ kind: 'text', text: 'wie bei der Rückfrage „Was?“' }])
  })
})

describe('plainSoundHint', () => {
  it('zeigt den Text ohne Auszeichnung', () => {
    expect(plainSoundHint('Wie in „i[ch]“, nicht wie in „Ta[x]i“; wie {q}')).toBe('Wie in ich, nicht wie in Taxi; wie q')
  })
})

describe('soundHintProblems', () => {
  it('nimmt eindeutige Hilfen an', () => {
    expect(soundHintProblems('Wie in „i[ch]“, nicht wie in „Ta[x]i“')).toEqual([])
    expect(soundHintProblems('Wie {j} mit kräftigem Hauch, in einem Zug')).toEqual([])
    expect(soundHintProblems('Etwa „[dj]“, er klingt an')).toEqual([])
  })

  it('meldet Pinyin-Laute ohne Auszeichnung', () => {
    expect(soundHintProblems('Wie ch in „i[ch]“')[0]).toContain('nicht ausgezeichnet: ch')
    expect(soundHintProblems('Kein deutsches e')[0]).toContain('e')
    expect(soundHintProblems('Nach z, c und s ist das -i kein i')[0]).toContain('z, c, s, i')
  })

  it('meldet unklare Lautfolgen in Anführungszeichen', () => {
    expect(soundHintProblems('Wie in „Ta[x]i“, nie „ks“')).toEqual(['„ks“: als Laut „[ks]“ oder im Wort markieren'])
  })

  it('meldet Vergleichswörter ohne markierten Laut', () => {
    expect(soundHintProblems('Mit Hauch, wie in „Post“')).toEqual(['„Post“: den gemeinten Laut markieren, etwa „[P]ost“'])
    expect(soundHintProblems('wie bei der Rückfrage „Was?“')).toEqual([])
  })

  it('meldet Klammerfehler', () => {
    expect(soundHintProblems('Wie {j')).toContain('{ … } nicht geschlossen oder verschachtelt')
    expect(soundHintProblems('Wie [ch] in ich')).toContain('[ ] nur in einem deutschen Vergleichswort „…“')
    expect(soundHintProblems('Wie {}')).toContain('leeres { } oder [ ]')
  })
})
