import { describe, expect, it } from 'vitest'
import { coloredChars, syllableColors, toneClass } from './tone-colors'

describe('syllableColors', () => {
  it('Ton je Silbe, neutraler Ton als 5', () => {
    expect(syllableColors(['bu2', 'ke4', 'qi5'])).toEqual([2, 4, 5])
    expect(syllableColors(['ma1', 'ma2', 'ma3', 'ma4', 'ma0'])).toEqual([1, 2, 3, 4, 5])
  })

  it('Erhua-r in der Farbe der Silbe davor', () => {
    expect(syllableColors(['na3', 'r5'])).toEqual([3, 3])
    expect(syllableColors(['hao3', 'wan2', 'r5'])).toEqual([3, 2, 2])
    expect(syllableColors(['r5'])).toEqual([null])
  })

  it('Satzzeichen und Silben ohne Ton bleiben ungefärbt', () => {
    expect(syllableColors(['ni3', '', 'hao3'])).toEqual([3, null, 3])
    expect(syllableColors(['T', 'xu4'])).toEqual([null, 4])
  })

  it('儿 als volle Silbe hat seinen eigenen Ton', () => {
    expect(syllableColors(['nv3', 'er2'])).toEqual([3, 2])
  })
})

describe('coloredChars', () => {
  it('ein Zeichen je Silbe', () => {
    expect(coloredChars('不客气', 'bu2 ke4 qi5')).toEqual([
      { ch: '不', tone: 2 },
      { ch: '客', tone: 4 },
      { ch: '气', tone: 5 },
    ])
    expect(coloredChars('哪儿', 'na3 r5')).toEqual([
      { ch: '哪', tone: 3 },
      { ch: '儿', tone: 3 },
    ])
  })

  it('Satzzeichen ohne eigene Silbe', () => {
    expect(coloredChars('你好！', 'ni3 hao3')).toEqual([
      { ch: '你', tone: 3 },
      { ch: '好', tone: 3 },
      { ch: '！', tone: null },
    ])
  })

  it('passen Zeichen und Silben nicht zusammen, bleibt das Wort ungefärbt', () => {
    expect(coloredChars('卡拉OK', 'ka3 la1 OK')).toBeNull()
    expect(coloredChars('你好', 'ni3')).toBeNull()
    expect(coloredChars('你好', '')).toBeNull()
  })
})

describe('toneClass', () => {
  it('Klasse nur mit Ton', () => {
    expect(toneClass(3)).toBe('tone3')
    expect(toneClass(5)).toBe('tone5')
    expect(toneClass(null)).toBeUndefined()
    expect(toneClass(undefined)).toBeUndefined()
  })
})
