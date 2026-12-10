import { describe, expect, it } from 'vitest'
import { bausteinCards, bausteineInWord, bausteinIndex, bausteinLines, noMeaning, reachedUnits, writeWordOf } from './bausteine'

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

describe('Seite „Bausteine“', () => {
  const h2 = {
    level: 2,
    reviewed,
    bausteine: [
      { part: '辶', de: 'Bewegung', unit: 'h2-u01', chars: ['近', '远'], known: ['这'] },
      { part: '氵', de: 'Wasser', unit: 'h2-u03', chars: ['游'] },
    ],
  }
  const h3 = { level: 3, reviewed, bausteine: [{ part: '辶', de: 'Bewegung', unit: 'h3-u02', chars: ['送', '近'] }] }

  it('Karten in Pfad-Reihenfolge, spätere Stufen ergänzen Zeichen, Angaben nur geprüft', () => {
    const info = { reviewed, bausteine: [{ part: '氵', full: '水', fullPinyin: 'shui3', place: 'links' as const }] }
    const cards = bausteinCards([h3, undefined, h2], info)
    expect(cards.map((c) => [c.part, c.level, c.unit, c.chars.join('')])).toEqual([
      ['辶', 2, 'h2-u01', '这近远送'],
      ['氵', 2, 'h2-u03', '游'],
    ])
    expect(cards[1].info?.full).toBe('水')
    expect(bausteinCards([h2], { bausteine: info.bausteine })[1].info).toBeUndefined()
    expect(bausteinCards([{ ...h2, reviewed: undefined }])).toEqual([])
  })

  it('ohne Bedeutung: aus noMeaning der Angaben', () => {
    const card = { info: { part: '田', noMeaning: ['鱼'] } }
    expect(noMeaning(card, '鱼')).toBe(true)
    expect(noMeaning(card, '男')).toBe(false)
    expect(noMeaning(undefined, '鱼')).toBe(false)
  })

  it('Bausteine in einem Wort: aus den Zeichen und alsoIn, mit „ohne Bedeutung“', () => {
    const info = { reviewed, bausteine: [{ part: '辶', alsoIn: ['送'] }, { part: '氵', noMeaning: ['游'] }] }
    const cards = bausteinCards([h2], info)
    expect(bausteineInWord('远近', cards)).toEqual([
      { ch: '远', part: '辶', de: 'Bewegung', noMeaning: false },
      { ch: '近', part: '辶', de: 'Bewegung', noMeaning: false },
    ])
    expect(bausteineInWord('送游', cards)).toEqual([
      { ch: '送', part: '辶', de: 'Bewegung', noMeaning: false },
      { ch: '游', part: '氵', de: 'Wasser', noMeaning: true },
    ])
    expect(bausteineInWord('好', cards)).toEqual([])
  })

  it('ähnliche Bedeutungen (closeMeanings) als near, nur aus der geprüften Datei', () => {
    const info = { reviewed, closeMeanings: [['辶', '走', '⻊']], bausteine: [] }
    expect(bausteinCards([h2], info).map((c) => c.near)).toEqual([['走', '⻊'], []])
    expect(bausteinCards([h2], { ...info, reviewed: undefined })[0].near).toEqual([])
  })

  const steps = [
    { id: 'a', unitId: 'u1' },
    { id: 'b', unitId: 'u1' },
    { id: 'c', unitId: 'u2' },
    { id: 'd', unitId: 'u3' },
    { id: 'e', unitId: 'u4' },
  ]
  it('erreichte Einheiten: bis zum nächsten offenen Schritt, nach einem Sprung bis zum Ziel', () => {
    expect([...reachedUnits(steps, new Set())]).toEqual(['u1'])
    expect([...reachedUnits(steps, new Set(['a', 'b']))]).toEqual(['u1', 'u2'])
    expect([...reachedUnits(steps, new Set(['a']), 'u3')]).toEqual(['u1', 'u2', 'u3'])
    expect([...reachedUnits(steps, new Set(['a', 'b', 'c', 'd', 'e']))]).toEqual(['u1', 'u2', 'u3', 'u4'])
  })

  it('Wort zum Zeichen: das erste aus write', () => {
    const m = writeWordOf([{ write: ['游泳|you2 yong3'] }, {}, { write: ['旅游|lv3 you2', '水|shui3'] }])
    expect(m.get('游')).toBe('游泳|you2 yong3')
    expect(m.get('旅')).toBe('旅游|lv3 you2')
  })
})
