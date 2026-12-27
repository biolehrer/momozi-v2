import { describe, expect, it } from 'vitest'
import { missing, textGaps, timeProblems } from './audio-rules.ts'

describe('timeProblems', () => {
  it('lässt Wortzeiten der Reihe nach durch, auch direkt aneinander', () => {
    expect(timeProblems('a', { f: 'a.mp3', t: [[0, 100], [100, 250], [300, 400]] })).toEqual([])
    expect(timeProblems('a', { f: 'a.mp3' })).toEqual([])
  })
  it('meldet ein Wort, das vor dem Ende des vorigen beginnt (那 und 部 in h5-l153a-v33)', () => {
    const p = timeProblems('h5-l153a-v33', { f: 'x.mp3', t: [[260, 310], [260, 480], [500, 1080]] })
    expect(p).toEqual(['h5-l153a-v33: Wort 2 (260–480 ms) beginnt vor dem Ende von Wort 1 (260–310 ms)'])
  })
  it('meldet ein Wort, das vor seinem Anfang endet', () => {
    expect(timeProblems('a', { f: 'a.mp3', t: [[100, 50]] })[0]).toContain('endet vor seinem Anfang')
  })
})

describe('textGaps', () => {
  const has = (k: string) => k !== 'cv-03' && !k.startsWith('pc-')
  it('meldet einzelne fehlende Zeilen eines vertonten Texts, nicht einen Text ganz ohne Aufnahmen', () => {
    expect(
      textGaps(
        [
          { id: 'cv', lines: ['cv-01', 'cv-02', 'cv-03'] },
          { id: 'pc', lines: ['pc-01', 'pc-02'] },
        ],
        has,
      ),
    ).toEqual(['cv: ohne Aufnahme cv-03'])
  })
})

describe('missing', () => {
  it('nennt jeden fehlenden Schlüssel einmal', () => {
    expect(missing(['a', 'b', 'b'], (k) => k === 'a', 'Lernsatz')).toEqual(['Lernsatz: b'])
  })
})
