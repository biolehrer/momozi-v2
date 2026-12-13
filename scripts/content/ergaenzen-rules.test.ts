import { describe, expect, it } from 'vitest'
import { checkComplete, type CompleteContext } from './ergaenzen-rules'
import { Zerlegung } from './zerlegung'

const ctx: CompleteContext = {
  chars: new Set([...'眼睛晴请饭思跑节足']),
  singles: new Set([...'晴请饭节足']),
  parts: new Map([
    ['目', 2],
    ['日', 2],
    ['讠', 2],
    ['饣', 2],
    ['田', 2],
    ['⻊', 2],
    ['心', 3],
    ['艹', 2],
    ['口', 2],
  ]),
  noMeaning: new Map([['田', new Set(['思'])]]),
  strokes: (c) => ({ 睛: 13, 晴: 12, 请: 10, 饭: 7, 思: 9, 跑: 12, 节: 5, 足: 7, 目: 5, 日: 4, 讠: 2, 饣: 3, 田: 5, '⻊': 7, 艹: 3, 口: 3 })[c],
  zerlegung: new Zerlegung({ 睛: '⿰目青', 晴: '⿰日青', 请: '⿰讠青', 饭: '⿰饣反', 思: '⿱田心', 跑: '⿰足包', 节: '⿱艹？', 足: '⿱口？' }),
  today: '2026-12-12',
}
const reviewed = { by: 'Claude', date: '2026-12-12' }
const check = (items: unknown[], level = 2) => checkComplete('e.json', { level: 2, reviewed, items }, level, ctx).problems

describe('Zeichen ergänzen: Prüfung', () => {
  it('gültige Aufgaben', () => {
    expect(
      check([
        { char: '睛', part: '目', place: 'left', hide: [0, 1, 2, 3, 4], forms: { 日: '晴', 讠: '请' } },
        { char: '思', part: '田', place: 'top', hide: [0, 1, 2, 3, 4], noMeaning: true },
        { char: '跑', part: '⻊', place: 'left', hide: [0, 1, 2, 3, 4, 5, 6] },
      ]),
    ).toEqual([])
  })

  it('Stelle und Zerlegung müssen passen', () => {
    expect(check([{ char: '饭', part: '饣', place: 'right', hide: [0, 1, 2] }])).toEqual(['e.json 饭 − 饣: an dieser Stelle steht laut Zerlegung 反, nicht 饣'])
    expect(check([{ char: '饭', part: '饣', place: 'top', hide: [0, 1, 2] }])).toEqual(['e.json 饭 − 饣: Zerlegung ⿰饣反 passt nicht zu „top“'])
  })

  it('Striche: so viele wie der Baustein, aufsteigend, im Zeichen', () => {
    expect(check([{ char: '饭', part: '饣', place: 'left', hide: [0, 1] }])).toEqual(['e.json 饭 − 饣: hide nennt 2 Striche, 饣 hat 3'])
    expect(check([{ char: '饭', part: '饣', place: 'left', hide: [0, 2, 1] }])).toEqual(['e.json 饭 − 饣: hide nicht aufsteigend oder außerhalb von 0–6'])
  })

  it('noMeaning, wo content/bausteine.json es sagt', () => {
    expect(check([{ char: '思', part: '田', place: 'top', hide: [0, 1, 2, 3, 4] }])).toEqual([
      'e.json 思 − 田: content/bausteine.json sagt, 田 trägt in 思 nichts zur Bedeutung bei: noMeaning fehlt',
    ])
  })

  it('forms nur, wenn das Zeichen wirklich entsteht und Einzelwort ist', () => {
    expect(check([{ char: '睛', part: '目', place: 'left', hide: [0, 1, 2, 3, 4], forms: { 饣: '晴' } }])).toEqual([
      'e.json 睛 − 目: forms: 饣 an Stelle von 目 ergibt laut Zerlegung nicht 晴',
    ])
    expect(check([{ char: '晴', part: '日', place: 'left', hide: [0, 1, 2, 3], forms: { 目: '睛' } }])).toEqual([
      'e.json 晴 − 日: forms: 睛 steht nicht als Einzelwort in den HSK-Listen',
    ])
    // unten steht bei beiden ein unbekannter Teil (？), das ist nicht derselbe Rest
    expect(check([{ char: '节', part: '艹', place: 'top', hide: [0, 1, 2], forms: { 口: '足' } }])).toEqual([
      'e.json 节 − 艹: forms: 口 an Stelle von 艹 ergibt laut Zerlegung nicht 足',
    ])
  })

  it('Baustein und Zeichen der Stufe, nichts doppelt, Prüfvermerk', () => {
    expect(check([{ char: '思', part: '心', place: 'bottom', hide: [5, 6, 7, 8] }])).toContain('e.json 思 − 心: 心 kommt erst in HSK 3')
    const twice = { char: '饭', part: '饣', place: 'left', hide: [0, 1, 2] }
    expect(check([twice, twice])).toEqual(['e.json 饭 − 饣: steht zweimal in der Datei'])
    expect(checkComplete('e.json', { level: 2, items: [] }, 2, ctx).problems[0]).toMatch(/Prüfvermerk/)
  })
})
