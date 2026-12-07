import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { trackPitch } from './pitch'
import { concat, formantSyllable, syllable, toneF0 } from './synth.test-helper'
import { acceptTone, checkTwoSyllables } from './tone-check'
import { borderline, checkWord, extraSyllables, lessonOk, SOUND_SURE, syllablesOfKey, TONE_SURE, tonesOfKey, type SyllableVerdict, type WordCheck } from './word-check'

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

  it('Einsilber verlangt, zwei Silben gesprochen: fällt durch, ohne Urteil über Ton und Laut', () => {
    const two = twoSyllables()
    const c = checkWord(two, 48000, '好|hao3')
    expect(c).toMatchObject({ status: 'ok', extraSyllables: true, ok: false })
    expect(lessonOk(c)).toBe(false)
    // als Zweisilber gefragt: kein Hinweis auf zu viele Silben
    expect(checkWord(two, 48000, '你好|ni3 hao3').extraSyllables).toBeUndefined()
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

describe('Zweisilber ohne Lücke zwischen den Silben', () => {
  it('weitere Silbengrenzen retten die erste Silbe, wenn die gefundene Grenze zu spät liegt', () => {
    // 1. Ton, dann 2. Ton (wie 中文): Die Stimme fällt zur zweiten Silbe hin, die leiseste Stelle liegt in deren
    // tiefem Anfang
    const rate = 48000
    const f0 = (t: number) => (t < 0.45 ? 250 : t < 0.55 ? 250 - (80 * (t - 0.45)) / 0.1 : 170 + (70 * (t - 0.55)) / 0.45)
    const x = syllable({ f0, duration: 0.6, pad: 0.2, rate })
    const from = 0.2 * rate
    const n = 0.6 * rate
    for (let i = 0; i < n; i++) x[from + i] *= 1 - 0.7 * Math.exp(-(((i / n - 0.68) / 0.06) ** 2))
    const track = trackPitch(x, rate)
    expect(acceptTone(checkTwoSyllables(track).syllables![0].scores, 1)).toBe(false)
    const w = checkWord(x, rate, '中文|zhong1 wen2', { track })
    expect(w.syllables[0]).toMatchObject({ target: 1, ok: true })
    expect(lessonOk(w)).toBe(true)
  })
})

describe('Urteil in Lektionen', () => {
  const syl = (target: 1 | 2 | 3 | 4 | 5, ok: boolean | undefined, heard?: 1 | 2 | 3 | 4, clear = false): SyllableVerdict => ({
    target,
    ok,
    heard,
    clear,
    region: [0, 1],
    contour: [],
  })
  const word = (syllables: SyllableVerdict[], extra: Partial<WordCheck> = {}): WordCheck => ({
    status: 'ok',
    syllables,
    ok: syllables.every((s) => s.ok !== false),
    ...extra,
  })

  it('Zweisilber: zählt nur die erste Silbe, Laut und Hauch', () => {
    expect(lessonOk(word([syl(4, true), syl(3, false, 2)]))).toBe(true)
    expect(lessonOk(word([syl(4, false, 1), syl(3, true)]))).toBe(false)
    expect(lessonOk(word([syl(4, true), syl(5, undefined)]))).toBe(true)
    expect(lessonOk(word([syl(1, true), syl(1, true)], { aspiration: 'weak' }))).toBe(false)
    expect(lessonOk({ status: 'silent', syllables: [], ok: false })).toBe(false)
  })

  it('Einsilber: wie das Gesamturteil', () => {
    expect(lessonOk(word([syl(2, true)]))).toBe(true)
    expect(lessonOk(word([syl(2, false, 4)]))).toBe(false)
    expect(lessonOk(word([syl(2, true)], { sound: { verdict: 'wrong', margin: -5 } }))).toBe(false)
  })

  it('Einsilber: fällt durch, wenn Ton und Laut beide nur knapp passen („ban“ statt wǒ)', () => {
    const knapp = { ...syl(3, true), fit: TONE_SURE - 0.1 }
    const sicher = { ...syl(3, true), fit: TONE_SURE + 0.1 }
    const lautKnapp = { sound: { verdict: 'ok' as const, margin: SOUND_SURE + 1 } }
    const lautSicher = { sound: { verdict: 'ok' as const, margin: SOUND_SURE - 1 } }
    expect(borderline(word([knapp], lautKnapp))).toBe(true)
    expect(lessonOk(word([knapp], lautKnapp))).toBe(false)
    // eins von beiden sicher: besteht
    expect(lessonOk(word([sicher], lautKnapp))).toBe(true)
    expect(lessonOk(word([knapp], lautSicher))).toBe(true)
    // ohne Lautvergleich (keine Vorlagen, Lärm) oder bei Zweisilbern gibt es keinen Grenzfall
    expect(lessonOk(word([knapp]))).toBe(true)
    expect(lessonOk(word([knapp], { sound: { verdict: 'noisy', margin: 0 } }))).toBe(true)
    expect(borderline(word([knapp, syl(1, true)], lautKnapp))).toBe(false)
  })
})

/** zwei Silben wie gesprochen: 80 ms stimmlose Lücke dazwischen */
function twoSyllables(): Float32Array {
  const pad = 0.2 * 48000
  const a = syllable({ f0: toneF0(3, 200), duration: 0.3, pad: 0.2 })
  const b = syllable({ f0: toneF0(3, 200), duration: 0.35, pad: 0.2 })
  return concat(a.slice(0, a.length - pad), new Float32Array(0.08 * 48000), b.slice(pad))
}

describe('extraSyllables', () => {
  it('eine Silbe, auch mit kurzem Aussetzer der Stimme (Knarren): keine zweite', () => {
    expect(extraSyllables(trackPitch(syllable({ f0: toneF0(3, 160), duration: 0.5 }), 48000))).toBe(false)
    // Aussetzer mitten in der Silbe, der Pegel bleibt hoch (Knarren: laut, aber ohne messbare Tonhöhe)
    const rng = makeRng(9)
    const one = syllable({ f0: () => 150, duration: 0.5, pad: 0.2 })
    const [a, b] = [0.42 * 48000, 0.5 * 48000]
    one.fill(0, a, b)
    // einzelne, unregelmäßige Stimmlippenschläge (gedämpfte Schwingung) im Abstand von 15–35 ms
    for (let p = a; p < b; p += Math.round((0.015 + 0.02 * rng()) * 48000))
      for (let i = 0; i < 0.012 * 48000 && p + i < b; i++) one[p + i] += 0.3 * Math.exp(-i / 150) * Math.sin((2 * Math.PI * 600 * i) / 48000)
    const t = trackPitch(one, 48000)
    expect(t.f0.some(f => f === 0) && t.f0.filter(f => f > 0).length > 20).toBe(true)
    expect(extraSyllables(t)).toBe(false)
  })

  it('zwei Silben mit kurzer stimmloser Lücke: erkannt', () => {
    expect(extraSyllables(trackPitch(twoSyllables(), 48000))).toBe(true)
  })
})
