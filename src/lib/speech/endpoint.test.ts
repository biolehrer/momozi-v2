import { describe, expect, it } from 'vitest'
import { createEndpoint, levelOf, rmsOf } from './endpoint'

const BLOCK = 0.02
/** Folge von Blöcken mit gleicher Lautstärke */
const run = (ep: ReturnType<typeof createEndpoint>, rms: number, seconds: number) => {
  let s = ep.state
  for (let t = 0; t < seconds - 1e-9; t += BLOCK) s = ep.push(rms, BLOCK)
  return s
}

describe('createEndpoint', () => {
  const opts = { silence: 0.6, max: 4, timeout: 3 }

  it('wartet, erkennt Sprechen und stoppt nach kurzer Stille', () => {
    const ep = createEndpoint(opts)
    expect(run(ep, 0.001, 0.3)).toBe('waiting')
    expect(run(ep, 0.05, 0.4)).toBe('speaking')
    expect(run(ep, 0.001, 0.4)).toBe('speaking')
    expect(run(ep, 0.001, 0.3)).toBe('done')
  })

  it('eine kurze Pause im Wort beendet die Aufnahme nicht', () => {
    const ep = createEndpoint(opts)
    run(ep, 0.001, 0.2)
    run(ep, 0.05, 0.3)
    run(ep, 0.001, 0.3)
    expect(run(ep, 0.05, 0.3)).toBe('speaking')
  })

  it('ein einzelner Knacks gilt nicht als Sprechen', () => {
    const ep = createEndpoint(opts)
    run(ep, 0.001, 0.2)
    ep.push(0.2, BLOCK)
    expect(run(ep, 0.001, 0.2)).toBe('waiting')
  })

  it('ohne Sprechen: nach der Wartezeit aufgeben', () => {
    const ep = createEndpoint(opts)
    expect(run(ep, 0.001, 3.1)).toBe('nothing')
  })

  it('Höchstdauer beendet auch ohne Stille', () => {
    const ep = createEndpoint(opts)
    run(ep, 0.001, 0.2)
    expect(run(ep, 0.05, 4)).toBe('done')
  })

  it('lautes Grundrauschen: Sprechen muss deutlich darüber liegen', () => {
    const ep = createEndpoint(opts)
    run(ep, 0.02, 0.3)
    expect(run(ep, 0.04, 0.3)).toBe('waiting')
    expect(run(ep, 0.2, 0.3)).toBe('speaking')
  })
})

describe('Pegel', () => {
  it('RMS und Anzeige 0–1 (−60 dB bis 0 dB)', () => {
    expect(rmsOf(Float32Array.from([0.5, -0.5, 0.5, -0.5]))).toBeCloseTo(0.5)
    expect(levelOf(0)).toBe(0)
    expect(levelOf(1)).toBe(1)
    expect(levelOf(0.001)).toBeCloseTo(0)
    expect(levelOf(0.0316)).toBeCloseTo(0.5, 1)
  })
})
