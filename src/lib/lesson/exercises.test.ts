import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { deranged, remixed, type Exercise } from './exercises'

describe('deranged', () => {
  it('kein Element bleibt an seiner Stelle, keins geht verloren', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const items = ['a', 'b', 'c', 'd'].slice(0, 2 + (seed % 3))
      const out = deranged(items, makeRng(seed))
      expect([...out].sort()).toEqual([...items].sort())
      out.forEach((x, i) => expect(x).not.toBe(items[i]))
    }
  })

  it('ein oder kein Element: unverändert', () => {
    expect(deranged(['a'], makeRng(1))).toEqual(['a'])
    expect(deranged([], makeRng(1))).toEqual([])
  })

  it('gleiche Einträge (zweimal derselbe Baustein) bleiben vollständig', () => {
    const out = deranged(['x', 'x', 'y'], makeRng(7))
    expect([...out].sort()).toEqual(['x', 'x', 'y'])
  })
})

describe('remixed', () => {
  it('Wortabfrage: die richtige Antwort steht woanders', () => {
    const ex: Exercise = { kind: 'word-choice', key: 'b', mode: 'zh-de', options: ['a', 'b', 'c', 'd'] }
    for (let seed = 1; seed <= 50; seed++) {
      const r = remixed(ex, makeRng(seed))
      expect(r.kind === 'word-choice' && r.options.indexOf('b')).not.toBe(1)
    }
  })

  it('Satzbau: Bausteine neu gemischt, die stille Fassung einer Hörübung auch', () => {
    const silent: Exercise = { kind: 'build', id: 's1', prompt: 'de', tiles: ['a', 'b', 'c'] }
    const ex: Exercise = { kind: 'build', id: 's1', prompt: 'audio', tiles: ['a', 'b', 'c'], silent }
    const r = remixed(ex, makeRng(3))
    if (r.kind !== 'build' || r.silent?.kind !== 'build') throw new Error('falsche Art')
    r.tiles.forEach((t, i) => expect(t).not.toBe(ex.tiles[i]))
    r.silent.tiles.forEach((t, i) => expect(t).not.toBe(silent.tiles[i]))
    expect(ex.tiles).toEqual(['a', 'b', 'c']) // die Eingabe bleibt unverändert
  })

  it('Übungen ohne Antworten bleiben, wie sie sind', () => {
    const pairs: Exercise = { kind: 'pairs', keys: ['a', 'b'] }
    expect(remixed(pairs, makeRng(1))).toBe(pairs)
  })
})
