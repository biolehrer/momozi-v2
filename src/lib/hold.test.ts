import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HOLD_MS, holdGesture } from './hold'

describe('Gedrückt halten', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('greift nach HOLD_MS, und der Klick danach zählt nicht', () => {
    const onhold = vi.fn()
    const g = holdGesture(onhold)
    g.down(0, 0)
    vi.advanceTimersByTime(HOLD_MS - 1)
    expect(onhold).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onhold).toHaveBeenCalledOnce()
    expect(g.up()).toBe(true)
  })
  it('kurzes Tippen ist ein Klick', () => {
    const onhold = vi.fn()
    const g = holdGesture(onhold)
    g.down(0, 0)
    vi.advanceTimersByTime(100)
    expect(g.up()).toBe(false)
    vi.advanceTimersByTime(HOLD_MS)
    expect(onhold).not.toHaveBeenCalled()
  })
  it('wandert der Finger weg (Scrollen), greift es nicht', () => {
    const onhold = vi.fn()
    const g = holdGesture(onhold)
    g.down(0, 0)
    g.move(0, 30)
    vi.advanceTimersByTime(HOLD_MS)
    expect(onhold).not.toHaveBeenCalled()
    expect(g.up()).toBe(false)
  })
})
