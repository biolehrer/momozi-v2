import { describe, expect, it } from 'vitest'
import { changedKeys } from './stamps'

describe('changedKeys', () => {
  it('nennt nur geänderte Schlüssel aus der Liste', () => {
    const prev = { a: 1, b: { x: true }, c: 'z', d: 0 }
    expect(changedKeys(prev, { a: 1, b: { x: false }, c: 'z', d: 5 }, ['a', 'b', 'c'])).toEqual(['b'])
    expect(changedKeys(prev, { ...prev, b: { x: true } }, ['a', 'b', 'c', 'd'])).toEqual([])
  })

  it('ohne früheren Stand: nichts', () => {
    expect(changedKeys(undefined, { a: 1 }, ['a'])).toEqual([])
  })
})
