import { describe, expect, it } from 'vitest'
import { register, sdf } from './field'

function disc(S: number, cx: number, cy: number, r: number) {
  const a = new Float32Array(S * S)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) a[y * S + x] = Math.hypot(x - cx, y - cy) < r ? 1 : 0
  return a
}

describe('Abstandsfelder', () => {
  it('sind innen negativ, außen positiv und messen den Abstand zur Kante', () => {
    const S = 64
    const f = sdf(disc(S, 32, 32, 10), S)
    expect(f[32 * S + 32]).toBeLessThan(-8)
    expect(f[32 * S + 60]).toBeGreaterThan(15)
    expect(f[32 * S + 60]).toBeLessThan(20)
  })

  it('Registrierung findet eine Verschiebung', () => {
    const S = 64
    const dW = sdf(disc(S, 36, 32, 10), S)
    const dP = sdf(disc(S, 28, 32, 10), S)
    const r = register(dW, dP, S, { levels: [8, 16] })
    // in der Mitte der Druckform zeigt das Feld zur geschriebenen Form (+8 px in x)
    const c = r.g >> 1
    expect(r.vx[c * r.g + c - 1]).toBeGreaterThan(4)
  })
})
