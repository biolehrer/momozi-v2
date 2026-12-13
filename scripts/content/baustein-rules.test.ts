import { describe, expect, it } from 'vitest'
import { checkBausteinInfo, checkBausteine, type BausteinContext, type BausteinInfoContext } from './baustein-rules'
import { zhReader } from '../../src/lib/zh-text'
import { writePartAlternatives, writePartSplit } from './exam-rules'
import { Zerlegung } from './zerlegung'

const zerlegung = new Zerlegung({ 近: '⿺辶斤', 远: '⿺辶元', 进: '⿺辶井', 这: '⿺辶文', 门: '⿰⿱丶丨？', 们: '⿰亻门', 问: '⿵门口', 你: '⿰亻尔', 字: '⿱宀子', 跑: '⿰足包', 快: '⿰忄夬', 块: '⿰土夬', 忙: '⿰忄亡', 场: '⿰土勿' })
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
  it('zweite Lösung mit einem anderen Baustein', () => {
    // 夬 mit 忄 ist 快, mit 土 aber auch 块
    expect(writePartAlternatives('快', '夬', 'left', ['土', '女'], ['快', '块', '好'], split)).toEqual([['土', '块']])
    expect(writePartAlternatives('忙', '亡', 'left', ['土', '女'], ['快', '块', '好', '忙'], split)).toEqual([])
  })
  it('场 rechts ist 𠃓, nicht 勿 (berichtigt)', () => {
    expect(writePartSplit('场', '𠃓', '土', 'left', split)).toBeUndefined()
    expect(writePartSplit('场', '勿', '土', 'left', split)).toMatch(/laut Zerlegung/)
  })
})

describe('Angaben für die Seite „Bausteine“', () => {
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
    cards: new Map([
      ['氵', new Set([...'游汉'])],
      ['亻', new Set([...'你们'])],
    ]),
    // 汉 enthält hier zum Prüfen auch 人 (die Grundform von 亻)
    zerlegung: new Zerlegung({ 游: '⿰氵？', 汉: '⿰氵人', 你: '⿰亻尔', 们: '⿰亻门' }),
    today: '2026-12-09',
  }
  const info = (bausteine: unknown[], extra: object = {}) =>
    checkBausteinInfo('i.json', { bausteine, reviewed, ...extra }, infoCtx).problems

  it('lässt gültige Angaben durch', () => {
    expect(
      info([
        { part: '氵', full: '水', fullPinyin: 'shui3', place: 'links', note: 'So sieht 水 „Wasser“ links aus. 游 (yóu) hat ihn.' },
        { part: '亻', full: '人', fullPinyin: 'ren2', alsoIn: ['汉'] },
      ]),
    ).toEqual([])
  })

  it('alsoIn: vollständig (auch die Grundform zählt), nur Zeichen der Stufendateien, nicht doppelt', () => {
    expect(info([{ part: '氵' }, { part: '亻', full: '人', fullPinyin: 'ren2' }])).toEqual([
      'i.json 亻: alsoIn fehlt: 汉 (enthalten laut Zerlegung 亻/人/彳)',
    ])
    expect(info([{ part: '氵', alsoIn: ['游', '好', '你'] }, { part: '亻', alsoIn: ['汉'] }])).toEqual([
      'i.json 氵: alsoIn: „游“ steht schon unter chars oder known',
      'i.json 氵: alsoIn: „好“ ist kein Zeichen der Stufendateien (content/hskN/bausteine.json)',
    ])
  })

  it('noMeaning: nur Zeichen des Bausteins', () => {
    expect(info([{ part: '氵', noMeaning: ['汉'] }, { part: '亻', alsoIn: ['汉'], noMeaning: ['们', '们'] }])).toEqual([
      'i.json 亻: noMeaning nennt ein Zeichen zweimal',
    ])
    expect(info([{ part: '氵', noMeaning: ['你'] }, { part: '亻', alsoIn: ['汉'] }])).toEqual([
      'i.json 氵: noMeaning: „你“ steht nicht unter chars oder known',
    ])
  })

  it('closeMeanings: Gruppen aus mindestens zwei Bausteinen der Stufen', () => {
    const ok = [{ part: '氵' }, { part: '亻', alsoIn: ['汉'] }]
    expect(info(ok, { closeMeanings: [['氵', '亻']] })).toEqual([])
    expect(info(ok, { closeMeanings: [['氵'], ['氵', '走']] })).toEqual([
      'i.json closeMeanings #1: eine Gruppe hat mindestens zwei Bausteine',
      'i.json closeMeanings #2: „走“ ist kein Baustein einer Stufe',
    ])
  })

  it('findet fehlende, fremde und doppelte Bausteine, falsches Pinyin, unbekannte Stelle, Strichdaten', () => {
    const r = info([
      { part: '氵', full: '水', fullPinyin: 'shui4', place: 'mitte' },
      { part: '氵' },
      { part: '⻊', full: '足' },
    ])
    expect(r).toContain('i.json 氵: steht zweimal in der Datei')
    expect(r).toContain('i.json 氵: place ist eins von links, rechts, oben, unten, links unten, links oben, außen')
    expect(r.some((p) => p.startsWith('i.json 氵 full:'))).toBe(true)
    expect(r).toContain('i.json ⻊: kein Baustein einer Stufe (content/hskN/bausteine.json)')
    expect(r).toContain('i.json ⻊: keine Strichdaten, die App kann ihn nicht zeichnen')
    expect(r).toContain('i.json ⻊: full und fullPinyin nur zusammen')
    expect(r).toContain('i.json: Eintrag für den Baustein 亻 fehlt')
    expect(info([{ part: '氵', foo: 1 }, { part: '亻', alsoIn: ['汉'] }], { bar: 2 })).toEqual([
      'i.json: unbekanntes Feld „bar“',
      'i.json 氵: unbekanntes Feld „foo“',
    ])
  })

  it('Merksatz: kurz und jede chinesische Stelle mit eindeutigem, passendem Pinyin', () => {
    expect(info([{ part: '氵', note: 'Wie in 游.' }, { part: '亻', alsoIn: ['汉'] }])[0]).toMatch(/kein eindeutiges Pinyin für „游“/)
    expect(info([{ part: '氵', note: 'Wie in 游 (yòu).' }, { part: '亻', alsoIn: ['汉'] }]).length).toBe(1)
    expect(info([{ part: '氵', note: 'x'.repeat(161) }, { part: '亻', alsoIn: ['汉'] }])).toEqual(['i.json 氵: note hat mehr als 160 Zeichen'])
  })
})
