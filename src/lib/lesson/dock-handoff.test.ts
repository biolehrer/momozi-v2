import { describe, expect, it } from 'vitest'
import { clearOut, planDock, radii, sourceOf } from './dock-handoff'

describe('Tasten beim Aufgabenwechsel', () => {
  it('bleiben, wo die nächste Aufgabe Tasten hat, und gehen mit, wo keine sind', () => {
    expect(planDock(1, 1)).toBe('morph')
    expect(planDock(1, 2)).toBe('morph')
    expect(planDock(2, 1)).toBe('morph')
    expect(planDock(1, 0)).toBe('leave')
    expect(planDock(0, 2)).toBe('arrive')
    expect(planDock(0, 0)).toBe('none')
  })

  it('wachsen aus der passenden alten Taste', () => {
    // gleich viele: jede aus ihrer eigenen
    expect([0, 1].map((j) => sourceOf(j, 2, 2))).toEqual([0, 1])
    // eine wird zu fünf (Weiter → Töne): alle aus der einen
    expect([0, 1, 2, 3, 4].map((j) => sourceOf(j, 1, 5))).toEqual([0, 0, 0, 0, 0])
    // mehrere werden zu einer: aus der Fläche aller
    expect(sourceOf(0, 3, 1)).toBe(-1)
    // zwei werden zu vier: links aus der linken, rechts aus der rechten
    expect([0, 1, 2, 3].map((j) => sourceOf(j, 2, 4))).toEqual([0, 0, 1, 1])
  })

  it('rechnen die Ecken gegen die Verzerrung', () => {
    expect(radii([20, 20, 0, 0], 2, 0.5)).toBe('10px 10px 0px 0px / 40px 40px 0px 0px')
    expect(radii([14, 14, 14, 14], 1, 1)).toBe('14px 14px 14px 14px / 14px 14px 14px 14px')
  })
})

describe('Fenster, das gleich nach „Weiter“ wiederkommt', () => {
  it('verliert, was das Zurückziehen hinterlassen hat, nur das Häkchen zeichnet sich weiter', () => {
    const cancelled: string[] = []
    const anim = (name: string, css = false) => ({ ...(css ? { animationName: 'draw' } : {}), cancel: () => cancelled.push(name) })
    const removed: string[] = []
    const btn = { style: { opacity: '0' } }
    const node = {
      getAnimations: () => [anim('Form'), anim('Inhalt'), anim('Häkchen', true)],
      querySelectorAll: (sel: string) => (sel.includes('data-skin') ? [{ remove: () => removed.push('Haut') }] : [btn]),
    }
    clearOut(node as unknown as HTMLElement)
    expect(cancelled).toEqual(['Form', 'Inhalt'])
    expect(removed).toEqual(['Haut'])
    expect(btn.style.opacity).toBe('')
  })
})
