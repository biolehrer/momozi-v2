import { describe, expect, it } from 'vitest'
import { TAP_SLOP, isStylus, stylusTap } from './stylus'

const pen = (x: number, y: number) => ({ clientX: x, clientY: y, touchType: 'stylus' })
const finger = (x: number, y: number) => ({ clientX: x, clientY: y, touchType: 'direct' })

describe('Antippen mit dem Stift', () => {
  it('erkennt den Apple Pencil an touchType', () => {
    expect(isStylus(pen(0, 0))).toBe(true)
    expect(isStylus(finger(0, 0))).toBe(false)
    expect(isStylus({ clientX: 0, clientY: 0 })).toBe(false)
  })
  it('kleine Bewegungen des Stifts sind noch ein Antippen', () => {
    expect(stylusTap(pen(103, 104), { x: 100, y: 100 })).toBe(true)
    expect(stylusTap(pen(100 + TAP_SLOP, 100), { x: 100, y: 100 })).toBe(true)
  })
  it('weiter gewandert ist es Ziehen; Finger gelten nie als Antippen', () => {
    expect(stylusTap(pen(100 + TAP_SLOP + 1, 100), { x: 100, y: 100 })).toBe(false)
    expect(stylusTap(finger(101, 100), { x: 100, y: 100 })).toBe(false)
    expect(stylusTap(pen(101, 100), null)).toBe(false)
  })
})
