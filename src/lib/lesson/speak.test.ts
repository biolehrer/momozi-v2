import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import type { Exercise } from './exercises'
import { addSpeaking, pauseUntil, SPEAK_PAUSE_MINUTES, SPEAK_PER_ROUND, speakable, speakingAllowed } from './speak'

const q = (key: string): Exercise => ({ kind: 'word-choice', key, mode: 'zh-de', options: [key] })
const intro = (key: string): Exercise => ({ kind: 'word-intro', key })
const build: Exercise = { kind: 'build', id: 's1', prompt: 'de', tiles: [] }

describe('Sprechübungen einstreuen', () => {
  const plan: Exercise[] = [intro('好|hao3'), q('好|hao3'), q('你好|ni3 hao3'), build, build, q('茶|cha2'), build, q('老师|lao3 shi1'), build, build]

  it('höchstens drei, je direkt nach einer Wortabfrage desselben Worts, eine je Drittel', () => {
    for (let seed = 1; seed < 30; seed++) {
      const out = addSpeaking(plan, () => true, makeRng(seed))
      const at = out.flatMap((e, i) => (e.kind === 'speak' ? [i] : []))
      expect(SPEAK_PER_ROUND).toBe(3)
      expect(at.length).toBe(3)
      for (const i of at) {
        const before = out[i - 1]
        expect(before.kind).toBe('word-choice')
        expect(before.kind === 'word-choice' && before.key).toBe((out[i] as { key: string }).key)
      }
      // je eine im ersten (Übung 0–2), zweiten (3–5) und letzten Drittel (6–9) der ursprünglichen Runde
      const keys = at.map((i) => (out[i] as { key: string }).key)
      expect(['好|hao3', '你好|ni3 hao3']).toContain(keys[0])
      expect(keys.slice(1)).toEqual(['茶|cha2', '老师|lao3 shi1'])
      expect(out.filter((e) => e.kind !== 'speak')).toEqual(plan)
    }
  })

  it('kurze Runde mit wenigen Wortabfragen: nur so viele, wie es passende gibt', () => {
    const short: Exercise[] = [q('好|hao3'), build, build, build, build, build]
    expect(addSpeaking(short, () => true, makeRng(1)).filter((e) => e.kind === 'speak')).toEqual([{ kind: 'speak', key: '好|hao3' }])
  })

  it('Wörter, die zuletzt beim Nachsprechen schwerfielen, zuerst', () => {
    for (let seed = 1; seed < 30; seed++) {
      const out = addSpeaking(plan, () => true, makeRng(seed), undefined, (k) => (k === '茶|cha2' ? 1 : k === '老师|lao3 shi1' ? 0.5 : 0))
      expect(out.filter((e) => e.kind === 'speak').map((e) => (e as { key: string }).key)).toContain('茶|cha2')
    }
  })

  it('nur erlaubte Wörter, jedes höchstens einmal', () => {
    const out = addSpeaking([q('好|hao3'), build, q('好|hao3'), build], () => true, makeRng(3))
    expect(out.filter((e) => e.kind === 'speak')).toEqual([{ kind: 'speak', key: '好|hao3' }])
    expect(addSpeaking(plan, (k) => k === '茶|cha2', makeRng(1)).filter((e) => e.kind === 'speak')).toEqual([{ kind: 'speak', key: '茶|cha2' }])
    expect(addSpeaking(plan, () => false, makeRng(1))).toEqual(plan)
    expect(addSpeaking([build, build], () => true, makeRng(1))).toEqual([build, build])
  })

  it('ein oder zwei Silben', () => {
    expect(speakable('好|hao3')).toBe(true)
    expect(speakable('谢谢|xie4 xie5')).toBe(true)
    expect(speakable('对不起|dui4 bu5 qi3')).toBe(false)
  })
})

describe('Pause', () => {
  const now = 1_000_000
  it('Pause dauert 20 Minuten', () => {
    expect(SPEAK_PAUSE_MINUTES).toBe(20)
    expect(pauseUntil(now) - now).toBe(20 * 60_000)
  })
  it('Sprechübungen nur mit Mikrofon und ohne laufende Pause', () => {
    const on = { supported: true, pausedUntil: 0 }
    expect(speakingAllowed(on, now)).toBe(true)
    expect(speakingAllowed({ ...on, supported: false }, now)).toBe(false)
    expect(speakingAllowed({ ...on, pausedUntil: pauseUntil(now) }, now + 60_000)).toBe(false)
    expect(speakingAllowed({ ...on, pausedUntil: pauseUntil(now) }, pauseUntil(now))).toBe(true)
  })
  it('ging das Mikrofon zuletzt nicht (gesperrt, keins da), kommen keine Sprechübungen', () => {
    expect(speakingAllowed({ supported: true, pausedUntil: 0, micFailed: true }, now)).toBe(false)
    expect(speakingAllowed({ supported: true, pausedUntil: 0, micFailed: false }, now)).toBe(true)
  })
})
