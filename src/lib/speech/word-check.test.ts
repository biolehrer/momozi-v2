import { describe, expect, it } from 'vitest'
import { formantSyllable, syllable, toneF0 } from './synth.test-helper'
import { checkWord, syllablesOfKey, tonesOfKey } from './word-check'

const A: [number, number, number] = [750, 1250, 2700]

describe('Wortschlüssel', () => {
  it('liefert Töne nach Tonänderung und Silben ohne Ton', () => {
    expect(tonesOfKey('你好|ni3 hao3')).toEqual([2, 3])
    expect(syllablesOfKey('你好|ni3 hao3')).toEqual(['ni', 'hao'])
  })
})

describe('checkWord', () => {
  it('Einsilber: richtiger Ton passt, falscher nicht', () => {
    const samples = syllable({ f0: toneF0(4, 200) })
    const right = checkWord(samples, 48000, '是|shi4')
    expect(right).toMatchObject({ status: 'ok', ok: true })
    expect(right.syllables[0]).toMatchObject({ target: 4, heard: 4, ok: true })
    expect(checkWord(samples, 48000, '十|shi2')).toMatchObject({ status: 'ok', ok: false })
  })

  it('ohne Vorlagen kein Lautvergleich, bei mehr als zwei Silben kein Urteil', () => {
    const samples = syllable({ f0: toneF0(4, 200) })
    expect(checkWord(samples, 48000, '是|shi4').sound).toBeUndefined()
    expect(checkWord(samples, 48000, '电视机|dian4 shi4 ji1').status).toBe('unsupported')
    expect(checkWord(new Float32Array(48000), 48000, '是|shi4')).toMatchObject({ status: 'silent', ok: false })
  })

  it('erkennt zu wenig Hauch bei t am Wortanfang', () => {
    const ta = formantSyllable({ from: A, f0: 200, fricative: 0.13 })
    const da = formantSyllable({ from: A, f0: 200, fricative: 0.005 })
    expect(checkWord(ta, 22050, '他|ta1')).toMatchObject({ aspiration: 'ok', ok: true })
    expect(checkWord(da, 22050, '他|ta1')).toMatchObject({ aspiration: 'weak', ok: false })
    expect(checkWord(da, 22050, '大|da4').aspiration).toBeUndefined()
  })

  it('neutrale zweite Silbe: Hinweis nur, wenn sie deutlich länger ist als die erste', () => {
    const word = (second: number) => {
      const a = syllable({ f0: toneF0(4, 200), duration: 0.3, pad: 0.05 })
      const b = syllable({ f0: () => 150, duration: second, pad: 0.05 })
      const out = new Float32Array(a.length + b.length + 9600)
      out.set(a, 4800)
      out.set(b, 4800 + a.length)
      return out
    }
    const long = checkWord(word(0.5), 48000, '谢谢|xie4 xie5')
    expect(long.status).toBe('ok')
    expect(long.neutralTooLong).toBe(true)
    expect(long.ok).toBe(true)
    expect(checkWord(word(0.15), 48000, '谢谢|xie4 xie5').neutralTooLong).toBe(false)
    expect(checkWord(word(0.15), 48000, '妈妈|ma1 ma5').neutralTooLong).toBe(false)
  })
})
