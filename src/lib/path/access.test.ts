import { describe, expect, it } from 'vitest'
import { stepStates } from '../progress'
import { routeTarget, targetLocked } from './access'

const q = (s: string) => new URLSearchParams(s)

/** Einheit 1: zwei Lektionen und eine Geschichte; Einheit 2: Lektion und Test */
const STEPS = [
  { id: 'l1', unitId: 'u1' },
  { id: 'l2', unitId: 'u1' },
  { id: 'st1', unitId: 'u1' },
  { id: 'l3', unitId: 'u2' },
  { id: 'test', unitId: 'u2' },
]

describe('Ziel einer Adresse', () => {
  it('Schritte: Lektion und Training, Texte, Abschlusstest, Zeichen-Knoten', () => {
    expect(routeTarget('/lektion', q('id=h1-l20'))).toEqual({ kind: 'step', id: 'h1-l20' })
    expect(routeTarget('/lektion', q('id=h1-l20&teil=2'))).toEqual({ kind: 'step', id: 'h1-l20' })
    expect(routeTarget('/gespraech', q('id=h1-cv01'))).toEqual({ kind: 'step', id: 'h1-cv01' })
    expect(routeTarget('/pruefung', q('id=h1-l44'))).toEqual({ kind: 'step', id: 'h1-l44' })
    expect(routeTarget('/zeichen/pfad', q('id=h1-tr01-zeichen'))).toEqual({ kind: 'step', id: 'h1-tr01-zeichen' })
  })

  it('Training einer Einheit und Meisterprüfung', () => {
    expect(routeTarget('/lektion', q('einheit=h1-u03'))).toEqual({ kind: 'unit', id: 'h1-u03' })
    expect(routeTarget('/meistern', q('einheit=h1-u03&runde=2'))).toEqual({ kind: 'mastery', id: 'h1-u03' })
  })

  it('alles andere öffnet keinen Schritt', () => {
    expect(routeTarget('/wiederholen', q(''))).toBeNull()
    expect(routeTarget('/grammatik/ueben', q('id=h1-g01'))).toBeNull()
    expect(routeTarget('/einstufung', q('ziel=h1-u03'))).toBeNull()
    expect(routeTarget('/zeichen/ueben', q('id=x'))).toBeNull()
    expect(routeTarget('/lektion', q(''))).toBeNull()
  })
})

describe('gesperrt', () => {
  const fresh = stepStates(STEPS, new Set())
  const never = () => false

  it('frischer Lernstand: nur der erste Schritt ist frei', () => {
    expect(targetLocked({ kind: 'step', id: 'l1' }, STEPS, fresh, never)).toBe(false)
    expect(targetLocked({ kind: 'step', id: 'l3' }, STEPS, fresh, never)).toBe(true)
    expect(targetLocked({ kind: 'step', id: 'test' }, STEPS, fresh, never)).toBe(true)
  })

  it('Geschafftes und alles bis zum nächsten offenen Schritt bleibt frei', () => {
    const states = stepStates(STEPS, new Set(['l1', 'l2']))
    expect(targetLocked({ kind: 'step', id: 'l1' }, STEPS, states, never)).toBe(false)
    expect(targetLocked({ kind: 'step', id: 'st1' }, STEPS, states, never)).toBe(false)
    expect(targetLocked({ kind: 'step', id: 'l3' }, STEPS, states, never)).toBe(true)
  })

  it('Testmodus („Alle Lektionen freischalten“): nichts gesperrt', () => {
    const states = stepStates(STEPS, new Set(), true)
    expect(STEPS.some((s) => targetLocked({ kind: 'step', id: s.id }, STEPS, states, never))).toBe(false)
  })

  it('Training einer Einheit: gesperrt, solange ihr erster Schritt gesperrt ist', () => {
    expect(targetLocked({ kind: 'unit', id: 'u1' }, STEPS, fresh, never)).toBe(false)
    expect(targetLocked({ kind: 'unit', id: 'u2' }, STEPS, fresh, never)).toBe(true)
    const states = stepStates(STEPS, new Set(['l1', 'l2', 'st1']))
    expect(targetLocked({ kind: 'unit', id: 'u2' }, STEPS, states, never)).toBe(false)
  })

  it('Meisterprüfung: nur, wenn die Rolle sich meistern lässt', () => {
    expect(targetLocked({ kind: 'mastery', id: 'u1' }, STEPS, fresh, never)).toBe(true)
    expect(targetLocked({ kind: 'mastery', id: 'u1' }, STEPS, fresh, (u) => u === 'u1')).toBe(false)
  })

  it('Unbekanntes ist nicht gesperrt (die Seite sagt, dass es das nicht mehr gibt)', () => {
    expect(targetLocked({ kind: 'step', id: 'gibtsnicht' }, STEPS, fresh, never)).toBe(false)
    expect(targetLocked({ kind: 'unit', id: 'u9' }, STEPS, fresh, never)).toBe(false)
    expect(targetLocked({ kind: 'mastery', id: 'u9' }, STEPS, fresh, never)).toBe(false)
  })
})
