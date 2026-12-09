import { describe, expect, it } from 'vitest'
import { checkBausteinInfo, checkBausteine, type BausteinContext, type BausteinInfoContext } from './baustein-rules'
import { zhReader } from '../../src/lib/zh-text'
import { writePartSplit } from './exam-rules'
import { Zerlegung } from './zerlegung'

const zerlegung = new Zerlegung({ 近: '⿺辶斤', 远: '⿺辶元', 进: '⿺辶井', 这: '⿺辶文', 门: '⿰⿱丶丨？', 们: '⿰亻门', 问: '⿵门口', 你: '⿰亻尔', 字: '⿱宀子', 跑: '⿰足包' })
const ctx: BausteinContext = {
  units: new Map([
    ['u1', { written: new Set([...'近远进门问']), before: new Set([...'这们你']) }],
    ['u2', { written: new Set([...'跑字']), before: new Set([...'近远进门问这们你']) }],
  ]),
  zerlegung,
  today: '2026-12-08',
}
const reviewed = { by: 'Claude', date: '2026-12-08' }
const file = (bausteine: unknown[]) => ({ level: 2, bausteine, reviewed })
const check = (bausteine: unknown[]) => checkBausteine('b.json', file(bausteine), 2, ctx).problems

describe('Bausteine', () => {
  it('gültige Datei', () => {
    const r = checkBausteine(
      'b.json',
      file([
        { part: '辶', de: 'Bewegung', unit: 'u1', chars: ['近', '远', '进'], known: ['这'] },
        { part: '门', de: 'Tür', unit: 'u1', chars: ['门', '问'], known: ['们'] },
        { part: '⻊', de: 'Fuß', unit: 'u2', chars: ['跑'] },
      ]),
      2,
      ctx,
    )
    expect(r.problems).toEqual([])
    expect(r.count).toBe(3)
  })

  it('Baustein muss im Zeichen stecken', () => {
    expect(check([{ part: '辶', de: 'Bewegung', unit: 'u1', chars: ['近', '门'] }])).toEqual(['b.json 辶: „门“ enthält den Baustein 辶 laut Zerlegung nicht'])
  })

  it('chars schreibt die Einheit, known wurde vorher geschrieben', () => {
    expect(check([{ part: '辶', de: 'Bewegung', unit: 'u2', chars: ['近'], known: ['远'] }])).toEqual([
      'b.json 辶: „近“ lässt u2 nicht schreiben (write ihrer Lektionen)',
    ])
    expect(check([{ part: '辶', de: 'Bewegung', unit: 'u1', chars: ['近'], known: ['远'] }])).toEqual([
      'b.json 辶: „远“ wurde vor u1 nicht geschrieben',
    ])
    expect(check([{ part: '辶', de: 'Bewegung', unit: 'u1', chars: ['近'], known: ['近'] }])).toContain('b.json 辶: „近“ steht in chars und known')
  })

  it('Einheit, Bedeutung, doppelte Bausteine, Grenze je Einheit', () => {
    expect(check([{ part: '辶', de: 'Bewegung', unit: 'u9', chars: ['近'] }])).toEqual(['b.json 辶: unit „u9“ ist keine Einheit von HSK 2'])
    expect(check([{ part: '辶', de: '', unit: 'u1', chars: [] }]).length).toBe(2)
    expect(
      check([
        { part: '辶', de: 'Bewegung', unit: 'u1', chars: ['近'] },
        { part: '辶', de: 'Bewegung', unit: 'u1', chars: ['远'] },
      ]),
    ).toEqual(['b.json 辶: Baustein steht zweimal in der Datei'])
    const four = ['辶', '门', '亻', '宀'].map((part) => ({ part, de: 'x', unit: 'u2', chars: ['字'] }))
    expect(check(four)).toContain('b.json 宀: u2 führt mehr als 3 Bausteine ein')
  })

  it('Prüfvermerk und Stufe', () => {
    const r = checkBausteine('b.json', { level: 1, bausteine: [] }, 2, ctx).problems
    expect(r.some((p) => p.includes('level 1'))).toBe(true)
    expect(r.length).toBeGreaterThanOrEqual(2)
  })
})

describe('Schreiben 1: Zeichen aus gezeigtem und fehlendem Baustein', () => {
  const split = (ch: string) => zerlegung.split(ch)
  it('passt', () => {
    expect(writePartSplit('你', '尔', '亻', 'left', split)).toBeUndefined()
    expect(writePartSplit('字', '子', '宀', 'top', split)).toBeUndefined()
    expect(writePartSplit('跑', '包', '⻊', 'left', split)).toBeUndefined()
  })
  it('falsche Stelle, falscher Baustein, keine Daten', () => {
    expect(writePartSplit('你', '尔', '亻', 'right', split)).toMatch(/fehlender Baustein rechts/)
    expect(writePartSplit('你', '尔', '女', 'left', split)).toMatch(/laut Zerlegung ⿰亻尔/)
    expect(writePartSplit('近', '斤', '辶', 'left', split)).toMatch(/⿺/)
    expect(writePartSplit('好', '子', '女', 'left', split)).toBe('zu „好“ gibt es keine Zerlegung')
  })
})

describe('Angaben für den Reiter „Bausteine“', () => {
  const readings = new Map([
    ['水', new Set(['shui3'])],
    ['人', new Set(['ren2'])],
    ['游', new Set(['you2'])],
  ])
  const reader = zhReader(new Map([['水|shui3', { s: '水', n: 'shui3', m: 'Wasser' }]]), () => true, [])
  const infoCtx: BausteinInfoContext = {
    parts: new Map([
      ['氵', 2],
      ['亻', 2],
    ]),
    readings,
    readerFor: () => reader,
    hasStrokes: (c) => c !== '⻊',
    today: '2026-12-09',
  }
  const info = (bausteine: unknown[]) => checkBausteinInfo('i.json', { bausteine, reviewed }, infoCtx).problems

  it('lässt gültige Angaben durch', () => {
    expect(
      info([
        { part: '氵', full: '水', fullPinyin: 'shui3', place: 'links', note: 'So sieht 水 „Wasser“ links aus. 游 (yóu) hat ihn.' },
        { part: '亻', full: '人', fullPinyin: 'ren2' },
      ]),
    ).toEqual([])
  })

  it('findet fehlende, fremde und doppelte Bausteine, falsches Pinyin, unbekannte Stelle, Strichdaten', () => {
    const r = info([
      { part: '氵', full: '水', fullPinyin: 'shui4', place: 'rechts' },
      { part: '氵' },
      { part: '⻊', full: '足' },
    ])
    expect(r).toContain('i.json 氵: steht zweimal in der Datei')
    expect(r).toContain('i.json 氵: place ist eins von links, oben, unten, links unten, links oben, außen')
    expect(r.some((p) => p.startsWith('i.json 氵 full:'))).toBe(true)
    expect(r).toContain('i.json ⻊: kein Baustein einer Stufe (content/hskN/bausteine.json)')
    expect(r).toContain('i.json ⻊: keine Strichdaten, die App kann ihn nicht zeichnen')
    expect(r).toContain('i.json ⻊: full und fullPinyin nur zusammen')
    expect(r).toContain('i.json: Eintrag für den Baustein 亻 fehlt')
  })

  it('Merksatz: kurz und jede chinesische Stelle mit eindeutigem, passendem Pinyin', () => {
    expect(info([{ part: '氵', note: 'Wie in 游.' }, { part: '亻' }])[0]).toMatch(/kein eindeutiges Pinyin für „游“/)
    expect(info([{ part: '氵', note: 'Wie in 游 (yòu).' }, { part: '亻' }]).length).toBe(1)
    expect(info([{ part: '氵', note: 'x'.repeat(161) }, { part: '亻' }])).toEqual(['i.json 氵: note hat mehr als 160 Zeichen'])
  })
})
