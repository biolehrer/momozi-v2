import { describe, expect, it } from 'vitest'
import { bausteinIndex, bausteinLines } from './bausteine'

const reviewed = { by: 'Claude', date: '2026-12-08' }

describe('Bausteine beim Zeichen', () => {
  const index = bausteinIndex([
    {
      level: 2,
      reviewed,
      bausteine: [
        { part: '辶', de: 'Bewegung', unit: 'u1', chars: ['近', '远'], known: ['这', '还'] },
        { part: '斤', de: 'Axt', unit: 'u1', chars: ['近'] },
      ],
    },
    { level: 3, bausteine: [{ part: '口', de: 'Mund', unit: 'u9', chars: ['问'] }] },
    undefined,
  ])

  it('nur geprüfte Dateien, je Zeichen alle Bausteine', () => {
    expect(index.get('问')).toBeUndefined()
    expect(index.get('近')?.map((b) => b.part)).toEqual(['辶', '斤'])
  })

  it('Zeile mit Bedeutung und schon bekannten Zeichen', () => {
    expect(bausteinLines('远', index)).toEqual([{ part: '辶', de: 'Bewegung', also: ['这', '还'] }])
    expect(bausteinLines('好', index)).toEqual([])
  })
})
