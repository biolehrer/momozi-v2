import { describe, expect, it } from 'vitest'
import { insertKind } from './content'

describe('Einschübe: Grammatik oder Kultur', () => {
  it('Titel mit „Kultur:“ ist ein Kultur-Einschub, die Vorsilbe fällt weg', () => {
    expect(insertKind('Kultur: So funktionieren chinesische Namen')).toEqual({ label: 'Kultur', title: 'So funktionieren chinesische Namen' })
  })

  it('alles andere ist Grammatik und bleibt unverändert', () => {
    expect(insertKind('Fragen mit Fragewort: 什么, 谁, 哪')).toEqual({ label: 'Grammatik', title: 'Fragen mit Fragewort: 什么, 谁, 哪' })
    expect(insertKind('Kultur:')).toEqual({ label: 'Grammatik', title: 'Kultur:' })
  })
})
