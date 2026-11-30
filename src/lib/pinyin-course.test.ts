import { describe, expect, it } from 'vitest'
import {
  answerRun,
  doneCount,
  drillItems,
  emptyProgress,
  examplesBySyllable,
  markStage,
  nextStage,
  runFinished,
  runItem,
  runProgress,
  stageAfter,
  stagesBySound,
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

  it('findet zu Anlaut und Auslaut die erklärende Etappe, -i bei den Schreibregeln', () => {
    expect(stagesBySound(file, 'initial').get('d')?.id).toBe('dt')
    expect(stagesBySound(file, 'final').get('ai')?.id).toBe('ai')
    expect(stagesBySound(file, 'final').get('-i')?.id).toBe('kurz')
    expect(stagesBySound(file, 'initial').get('ai')).toBeUndefined()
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

  it('wählt als Beispiel das Wort der niedrigsten Stufe und lässt Namen weg', () => {
    const words: [string, { s: string; n: string }][] = [
      ['把|ba3', { s: '把', n: 'ba3' }],
      ['靶|ba3', { s: '靶', n: 'ba3' }],
      ['八|ba1', { s: '八', n: 'ba1' }],
      ['女|nü3', { s: '女', n: 'nü3' }],
      ['丽|li4', { s: '丽', n: 'li4' }],
      ['你好|ni3 hao3', { s: '你好', n: 'ni3 hao3' }],
    ]
    const level: Record<string, number> = { '把|ba3': 3, '靶|ba3': 1, '八|ba1': 1 }
    const ex = examplesBySyllable(words, (k) => level[k], (k) => k === '丽|li4')
    expect(ex.get('ba3')?.s).toBe('靶')
    expect(ex.get('nv3')?.s).toBe('女')
    expect(ex.has('li4')).toBe(false)
    expect(ex.size).toBe(3)
  })
})
