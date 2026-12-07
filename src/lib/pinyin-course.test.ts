import { describe, expect, it } from 'vitest'
import {
  allStages,
  answerRun,
  contrastSounds,
  doneCount,
  drillItems,
  emptyProgress,
  markStage,
  mimicSyllables,
  missedSyllables,
  nextStage,
  pathLine,
  hintFits,
  runFinished,
  runItem,
  runProgress,
  stageAfter,
  sketchBigUrls,
  sketchSlides,
  widenOptions,
  sketchesFor,
  swipeStep,
  soundEntries,
  stageSketches,
  startRun,
  syllableFilesFromWords,
  unitOf,
  type PinyinFile,
  type PinyinStage,
} from './pinyin-course.ts'
import { makeRng } from './rng.ts'

const stage: PinyinStage = {
  id: 'bp',
  title: 'b p',
  glyph: 'b p',
  goal: 'Hauch',
  sounds: [
    { sound: 'b', text: 'ohne Hauch', examples: ['ba1'] },
    { sound: 'p', text: 'mit Hauch', examples: ['pa4'] },
  ],
  listen: [
    ['bai2', 'pai2'],
    ['bao1', 'pao1'],
    ['bei4', 'pei4'],
  ],
  spell: [{ say: 'bu4', wrong: ['bv4'] }],
}

const file: PinyinFile = {
  intro: ['Pinyin'],
  units: [
    { id: 'a', title: 'Anlaute', text: 'x', focus: 'initial', stages: [stage, { ...stage, id: 'dt', sounds: [{ sound: 'd', text: 'x', examples: ['da4'] }] }] },
    { id: 'f', title: 'Auslaute', text: 'x', focus: 'final', stages: [{ ...stage, id: 'ai', sounds: [{ sound: 'ai', text: 'x', examples: ['ai4'] }] }] },
    { id: 's', title: 'Schreibweise', text: 'x', focus: 'spelling', stages: [{ ...stage, id: 'kurz', sounds: [{ sound: '-i', text: 'x', examples: ['si4'] }] }] },
  ],
}

describe('drillItems', () => {
  it('zieht reihum aus allen Gruppen und lässt jede gezogene Silbe auch zur Wahl stehen', () => {
    const items = drillItems(stage, 4, makeRng(1), () => true)
    expect(items).toHaveLength(4)
    const groups = new Set(items.map((i) => i.options.slice().sort().join()))
    expect(groups.size).toBe(4)
    for (const i of items) expect(i.options).toContain(i.say)
    expect(items.find((i) => i.say === 'bu4')).toEqual({ say: 'bu4', options: expect.arrayContaining(['bu4', 'bv4']), kind: 'spell' })
  })

  it('spielt nur Silben mit Aufnahme, die anderen bleiben Antwortmöglichkeit', () => {
    const items = drillItems(stage, 8, makeRng(2), (k) => k.startsWith('b'))
    expect(items.length).toBeGreaterThan(0)
    for (const i of items) expect(i.say.startsWith('b')).toBe(true)
    expect(items.some((i) => i.options.some((o) => o.startsWith('p')))).toBe(true)
  })

  it('wiederholt eine Silbe erst, wenn alle anderen dran waren, und nie direkt hintereinander', () => {
    for (let seed = 0; seed < 30; seed++) {
      const items = drillItems(stage, 8, makeRng(seed), () => true)
      expect(items).toHaveLength(7)
      expect(new Set(items.map((i) => i.say)).size).toBe(7)
      const more = drillItems(stage, 10, makeRng(seed), (k) => k !== 'bu4')
      for (let i = 1; i < more.length; i++) expect(more[i].say).not.toBe(more[i - 1].say)
    }
  })

  it('stellt wechselnd zwei bis vier Silben zur Wahl, die sich nur im geübten Laut unterscheiden', () => {
    const anlaute = { sounds: ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l'].map((sound) => ({ sound, text: 'x', examples: [] })) }
    const sizes = new Set<number>()
    for (let seed = 0; seed < 40; seed++) {
      const opts = widenOptions(['dong1', 'tong1'], anlaute, 'initial', () => true, makeRng(seed))
      sizes.add(opts.length)
      expect(opts.slice(0, 2)).toEqual(['dong1', 'tong1'])
      // nur echte Silben mit demselben Auslaut und Ton: nong, long (bong, pong, mong, fong gibt es nicht)
      for (const o of opts.slice(2)) expect(['nong1', 'long1']).toContain(o)
    }
    expect([...sizes].sort()).toEqual([2, 3, 4])
    const auslaute = { sounds: ['a', 'o', 'e', 'ai', 'ei', 'ao', 'ou'].map((sound) => ({ sound, text: 'x', examples: [] })) }
    for (let seed = 0; seed < 20; seed++) {
      const opts = widenOptions(['bai2', 'bei2'], auslaute, 'final', (k) => k !== 'bo2', makeRng(seed))
      for (const o of opts) expect(['bai2', 'bei2', 'ba2', 'bao2']).toContain(o)
    }
    expect(widenOptions(['bu4', 'bv4'], anlaute, 'spelling', () => true, makeRng(1))).toEqual(['bu4', 'bv4'])
    expect(widenOptions(['a1', 'b1', 'c1', 'd1'], anlaute, 'initial', () => true, makeRng(1))).toHaveLength(4)
  })

  it('liefert nichts ohne Aufnahmen', () => {
    expect(drillItems(stage, 8, makeRng(3), () => false)).toEqual([])
  })
})

describe('Ablauf einer Runde', () => {
  it('stellt falsch beantwortete Aufgaben einmal hinten an und wertet nur den ersten Versuch', () => {
    const items = drillItems(stage, 3, makeRng(4), () => true)
    let r = startRun(items)
    r = answerRun(r, false)
    expect(r.queue).toHaveLength(4)
    expect(runProgress(r)).toBe(0)
    r = answerRun(r, true)
    r = answerRun(r, true)
    expect(runItem(r)).toEqual(items[0])
    r = answerRun(r, false)
    expect(runFinished(r)).toBe(true)
    expect(r.queue).toHaveLength(4)
    expect(r.firstRight).toBe(2)
    expect(runProgress(r)).toBe(1)
  })
})

describe('Lernstand', () => {
  it('hakt Etappen ab, behält die beste Wertung und findet die nächste', () => {
    let p = emptyProgress()
    expect(nextStage(file, p)?.id).toBe('bp')
    p = markStage(p, 'bp', 0.75, 1)
    p = markStage(p, 'bp', 0.5, 2)
    expect(p.stages.bp).toEqual({ at: 2, best: 0.75 })
    expect(nextStage(file, p)?.id).toBe('dt')
    expect(stageAfter(file, 'dt')?.id).toBe('ai')
    expect(stageAfter(file, 'kurz')).toBeUndefined()
  })

  it('zählt nur Etappen, die es noch gibt, und kennt ihre Gruppe', () => {
    let p = markStage(emptyProgress(), 'bp', 1, 1)
    p = markStage(p, 'alt', 1, 2)
    expect(doneCount(file, p)).toBe(1)
    expect(unitOf(file, 'ai')?.id).toBe('f')
    expect(unitOf(file, 'alt')).toBeUndefined()
  })
})

describe('Mundskizzen', () => {
  it('nimmt die Skizzen einer Etappe in ihrer Reihenfolge, unbekannte fallen weg', () => {
    const sketches = [
      { id: 'zh', title: '{zh}', text: 'a' },
      { id: 'zcs', title: '{z}', text: 'b' },
    ] as const
    expect(stageSketches({ sketches: [...sketches] }, { sketches: ['zcs', 'gibtsnicht', 'zh'] }).map((k) => k.id)).toEqual(['zcs', 'zh'])
    expect(stageSketches({}, { sketches: ['zh'] })).toEqual([])
    expect(stageSketches({ sketches: [...sketches] }, {})).toEqual([])
  })

  it('zeigt Streifen groß Laut für Laut, andere Skizzen ganz', () => {
    expect(sketchBigUrls('jqx', '/b/')).toEqual(['/b/pinyin/mund/jqx-1.svg', '/b/pinyin/mund/jqx-2.svg', '/b/pinyin/mund/jqx-3.svg'])
    expect(sketchBigUrls('bp')).toEqual(['/pinyin/mund/bp.svg'])
  })

  it('reiht die Bilder der Skizzen zum Blättern auf, Streifen Laut für Laut', () => {
    const bp = { id: 'bp' as const, title: '{b} und {p}', text: 'x' }
    const jqx = { id: 'jqx' as const, title: '{j} {q} {x}', text: 'y' }
    const slides = sketchSlides([bp, jqx], '/b/')
    expect(slides.map((s) => [s.sketch.id, s.panel, s.url])).toEqual([
      ['bp', 0, '/b/pinyin/mund/bp.svg'],
      ['jqx', 1, '/b/pinyin/mund/jqx-1.svg'],
      ['jqx', 2, '/b/pinyin/mund/jqx-2.svg'],
      ['jqx', 3, '/b/pinyin/mund/jqx-3.svg'],
    ])
    expect(sketchSlides([])).toEqual([])
    expect(sketchSlides([bp, jqx], '/', ['j', 'q']).map((s) => [s.sketch.id, s.panel])).toEqual([
      ['bp', 0],
      ['jqx', 1],
      ['jqx', 2],
    ])
  })

  it('zeigt in der Runde nur Skizzen zu den Lauten, in denen sich die Antworten unterscheiden', () => {
    const jqx = { title: '{j} {q} {x}' }
    const iue = { title: '{i} und {ü}' }
    expect(sketchesFor([jqx], 'initial', ['gai1', 'kai1'])).toEqual([])
    expect(sketchesFor([jqx], 'initial', ['ji1', 'qi1', 'xi1'])).toEqual([jqx])
    expect(sketchesFor([jqx], 'initial', ['ji1', 'ji1'])).toEqual([])
    expect(sketchesFor([iue], 'final', ['nv3', 'ni3'])).toEqual([iue])
    expect(sketchesFor([iue], 'final', ['na3', 'nai3'])).toEqual([])
    expect(sketchesFor([iue, jqx], 'spelling', ['ju2'])).toEqual([iue, jqx])
  })

  it('blättert nur bei deutlichem waagerechtem Wischen', () => {
    expect(swipeStep(-80, 10)).toBe(1)
    expect(swipeStep(80, 10)).toBe(-1)
    expect(swipeStep(-30, 0)).toBe(0)
    expect(swipeStep(-60, 70)).toBe(0)
  })
})

describe('Nachsprechen', () => {
  const stage = (over: Partial<PinyinStage>): PinyinStage => ({
    id: 'x',
    title: 'X',
    glyph: 'x',
    goal: 'Ziel.',
    listen: [],
    sounds: [
      { sound: 'zh', text: 'a', examples: ['zhi1', 'zhong1'] },
      { sound: 'z', text: 'b', examples: ['zi4', 'zhi1'] },
      { sound: 'r', text: 'c', examples: ['ri4'] },
    ],
    ...over,
  })

  it('nimmt je Laut die erste brauchbare Beispielsilbe, keine doppelt', () => {
    const usable = (k: string) => k !== 'zhi1' && k !== 'ri4'
    expect(mimicSyllables(stage({}), usable)).toEqual([
      { sound: 'zh', key: 'zhong1' },
      { sound: 'z', key: 'zi4' },
    ])
    const all = () => true
    expect(mimicSyllables(stage({ sounds: [stage({}).sounds[0], { sound: 'zh2', text: 'd', examples: ['zhi1'] }] }), all)).toEqual([
      { sound: 'zh', key: 'zhi1' },
    ])
  })

  it('lässt die Schreib-Etappen aus', () => {
    expect(mimicSyllables(stage({ spell: [{ say: 'zi4', wrong: ['zii4'] }] }), () => true)).toEqual([])
  })
})

describe('Aufnahmen und Beispiele je Silbe', () => {
  it('nimmt Einsilber aus den Wort-Aufnahmen, das erste je Silbe', () => {
    const files = syllableFilesFromWords({
      '八|ba1': { f: 'a.mp3' },
      '巴|ba1': { f: 'b.mp3' },
      '女|nv3': { f: 'c.mp3' },
      '爸爸|ba4 ba5': { f: 'd.mp3' },
      '的|de5': { f: 'e.mp3' },
    })
    expect(files.get('ba1')).toBe('a.mp3')
    expect(files.get('nv3')).toBe('c.mp3')
    expect(files.has('ba4')).toBe(false)
    expect(files.get('de5')).toBe('e.mp3')
  })
})

describe('Merksatz nach Verwechslung', () => {
  const sounds = [
    { sound: 'b', text: 'Ohne Hauch', examples: [] },
    { sound: 'p', text: 'Mit Hauch', examples: [] },
    { sound: 'm', text: 'Wie im Deutschen', examples: [] },
    { sound: 'f', text: 'Wie im Deutschen', examples: [] },
  ]
  it('nennt die Anlaute, in denen sich die Silben unterscheiden, die richtige zuerst', () => {
    expect(contrastSounds({ sounds }, 'initial', ['pao1', 'bao1']).map((s) => s.sound)).toEqual(['p', 'b'])
  })
  it('schweigt, wenn beide Laute wie im Deutschen klingen oder ein Laut fehlt', () => {
    expect(contrastSounds({ sounds }, 'initial', ['mei2', 'fei2'])).toEqual([])
    expect(contrastSounds({ sounds }, 'initial', ['bai2', 'tai2'])).toEqual([])
  })
  it('vergleicht in Auslaut-Etappen den Auslaut, auch in Kurz- und ü-Schreibung', () => {
    const finals = [
      { sound: 'iu', text: 'Wie „iou“', examples: [] },
      { sound: 'ü', text: 'Wie „ü“', examples: [] },
      { sound: 'u', text: 'Lippen rund', examples: [] },
      { sound: 'ie', text: 'Wie „i-e“', examples: [] },
    ]
    expect(contrastSounds({ sounds: finals }, 'final', ['lu4', 'lv4']).map((s) => s.sound)).toEqual(['u', 'ü'])
    expect(contrastSounds({ sounds: finals }, 'final', ['jiu1', 'jie1']).map((s) => s.sound)).toEqual(['iu', 'ie'])
  })
  it('gibt in Schreib-Etappen keinen Merksatz', () => {
    expect(contrastSounds({ sounds }, 'spelling', ['bao1', 'pao1'])).toEqual([])
  })
})

describe('Abschluss einer Runde', () => {
  it('nennt die beim ersten Versuch falschen Silben einmal', () => {
    let r = startRun([
      { say: 'ba1', options: ['ba1', 'pa1'], kind: 'listen' },
      { say: 'pa1', options: ['ba1', 'pa1'], kind: 'listen' },
    ])
    r = answerRun(r, false)
    r = answerRun(r, true)
    r = answerRun(r, false)
    expect(missedSyllables(r)).toEqual(['ba1'])
  })
})

describe('Stand auf der Kachel', () => {
  it('nennt vorher den Umfang, dann Stand und nächste Etappe', () => {
    expect(pathLine(file, emptyProgress())).toEqual({ text: '4 Etappen', share: 0 })
    const p = markStage(emptyProgress(), 'bp', 1, 1)
    expect(pathLine(file, p)).toEqual({ text: '1 von 4', share: 0.25, next: 'dt' })
    let all = emptyProgress()
    for (const s of allStages(file)) all = markStage(all, s.id, 1, 1)
    expect(pathLine(file, all)).toEqual({ text: 'Alle 4 geschafft', share: 1 })
  })
})

describe('Lautliste', () => {
  it('fasst Laute wie im Deutschen in einer Zeile zusammen', () => {
    const e = soundEntries([
      { sound: 'b', text: 'Ohne Hauch', examples: ['ba1'] },
      { sound: 'm', text: 'Wie im Deutschen', examples: ['ma3', 'mai3'] },
      { sound: 'p', text: 'Mit Hauch', examples: ['pa4'] },
      { sound: 'f', text: 'Wie im Deutschen', examples: ['fa1'] },
    ])
    expect(e.map((x) => x.sounds.join(' '))).toEqual(['b', 'm f', 'p'])
    expect(e[1].examples).toEqual(['ma3', 'fa1'])
  })
  it('lässt einen einzelnen solchen Laut stehen', () => {
    expect(soundEntries([{ sound: 'm', text: 'Wie im Deutschen', examples: ['ma3'] }])).toHaveLength(1)
  })
})

describe('Hinweis in der Runde', () => {
  const goal = 'Der Hauch unterscheidet {b} von {p} und {d} von {t}.'
  it('zeigt das Ziel nur, wenn es die Laute der Antworten nennt', () => {
    expect(hintFits(goal, 'initial', ['ba1', 'pa1'])).toBe(true)
    expect(hintFits(goal, 'initial', ['man3', 'fan3'])).toBe(false)
    expect(hintFits(goal, 'initial', ['ba1', 'pa1', 'ma1'])).toBe(false)
  })
  it('vergleicht bei Auslauten die Auslaute, {-n} für alle auf -n, ü wie v', () => {
    const fin = '{-n} endet vorn, {-ng} hinten; Vorsicht bei {ü}.'
    expect(hintFits(fin, 'final', ['ban1', 'bang1'])).toBe(true)
    expect(hintFits(fin, 'final', ['ba1', 'bo1'])).toBe(false)
    expect(hintFits('{an} oder {ang}?', 'final', ['ban1', 'bang1'])).toBe(true)
    expect(hintFits('{u} oder {ü}?', 'final', ['lu4', 'lv4'])).toBe(true)
  })
  it('passt in Schreib-Etappen immer', () => {
    expect(hintFits('Silben ohne Anlaut bekommen {y} oder {w}.', 'spelling', ['yi1', 'wu1'])).toBe(true)
  })
})
