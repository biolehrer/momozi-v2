import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types'
import { MAX_CAN, MAX_MEANING, checkRecap, type RecapLessons } from './recap-rules'

const W = (s: string, n: string): [string, Word] => [`${s}|${n}`, { s, n, m: 'x' }]
const words = new Map<string, Word>([W('好', 'hao3'), W('你好', 'ni3 hao3'), W('时间', 'shi2 jian1'), W('家', 'jia1'), W('谢谢', 'xie4 xie5')])
const TODAY = '2026-12-01'
const FILE = 'content/hsk1/recap.json'
const lessons: RecapLessons = {
  units: [
    {
      id: 'h1-u01',
      lessons: [
        { words: ['你好|ni3 hao3', '好|hao3'], sentences: ['s1', 's2'], practice: ['p1'] },
        { words: ['谢谢|xie4 xie5'], extra: ['时间|shi2 jian1'], sentences: ['s3'], practice: [] },
      ],
    },
    { id: 'h1-u02', lessons: [{ words: ['家|jia1'], sentences: ['s4', 's5', 's6'], practice: [] }] },
  ],
}
const strokes = new Set(['好', '时', '家', '谢'])
const ctx = { lessons, words, hasStrokes: (c: string) => strokes.has(c), today: TODAY }

type Entry = { unit: string; hanzi: string; pinyin: string; meaning: string; from: string; can: { text: string; sentence: string }[] }
function valid(): { level?: number; reviewed?: { by: string; date: string }; units: Entry[] } {
  return {
    level: 1,
    reviewed: { by: 'Claude', date: TODAY },
    units: [
      {
        unit: 'h1-u01',
        hanzi: '时',
        pinyin: 'shi2',
        meaning: 'Zeit',
        from: '时间|shi2 jian1',
        can: [
          { text: 'Menschen begrüßen', sentence: 's1' },
          { text: 'dich bedanken', sentence: 's3' },
          { text: 'sagen, dass es dir gut geht', sentence: 'p1' },
        ],
      },
    ],
  }
}

describe('checkRecap', () => {
  it('lässt eine gültige Datei durch und nennt Einheiten ohne Abschluss', () => {
    const r = checkRecap(FILE, valid(), ctx)
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('1 von 2 Einheiten')
    expect(r.notes).toEqual([`${FILE}: Einheit h1-u02 hat noch keinen Abschluss „Das kannst du jetzt“`])
  })

  it('verlangt Prüfvermerk, passende Stufe und bekannte Felder', () => {
    const d = valid() as ReturnType<typeof valid> & { extra?: number }
    delete d.reviewed
    d.level = 2
    d.extra = 1
    const problems = checkRecap(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('Prüfvermerk')
    expect(problems).toContain('level muss 1 sein')
    expect(problems).toContain('unbekanntes Feld „extra“')
  })

  it('kennt nur Einheiten der Stufe, jede einmal', () => {
    const d = valid()
    d.units.push({ ...d.units[0] }, { ...d.units[0], unit: 'h1-u09' })
    const problems = checkRecap(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('Einheit h1-u01: steht doppelt')
    expect(problems).toContain('Einheit h1-u09: keine Einheit dieser Stufe')
  })

  it('verlangt ein Zeichen mit Strichdaten', () => {
    const d = valid()
    d.units[0].hanzi = '时间'
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain('genau ein chinesisches Zeichen')
    d.units[0] = { ...d.units[0], hanzi: '你', pinyin: 'ni3', from: '你好|ni3 hao3' }
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain('keine Strichdaten')
  })

  it('verlangt ein bis dahin gelerntes Wort, in dem das Zeichen mit dieser Lesung steckt', () => {
    const d = valid()
    d.units[0].from = '家|jia1'
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain('„家|jia1“ ist bis zum Ende der Einheit nicht eingeführt')
    d.units[0].from = '吃|chi1'
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain('kein Wort aus den HSK-Listen')
    d.units[0].from = '你好|ni3 hao3'
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain('„时“ steckt nicht im Wort 你好')
    d.units[0] = { ...d.units[0], hanzi: '好', pinyin: 'hao4', from: '你好|ni3 hao3' }
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain('pinyin „hao4“ passt nicht zu „好“ in 你好 (ni3 hao3)')
    d.units[0].pinyin = 'hao3'
    expect(checkRecap(FILE, d, ctx).problems).toEqual([])
  })

  it('zählt Wörter früherer Stufen als gelernt', () => {
    const d = valid()
    d.units[0] = { ...d.units[0], hanzi: '家', pinyin: 'jia1', from: '家|jia1' }
    expect(checkRecap(FILE, d, ctx).problems).toHaveLength(1)
    expect(checkRecap(FILE, d, { ...ctx, earlier: new Set(['家|jia1']) }).problems).toEqual([])
  })

  it('verlangt eine kurze deutsche Bedeutung', () => {
    const d = valid()
    d.units[0].meaning = 'x'.repeat(MAX_MEANING + 1)
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain(`höchstens ${MAX_MEANING}`)
    d.units[0].meaning = 'Zeit 时'
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain('keine chinesischen Zeichen in der Bedeutung')
    d.units[0].meaning = ''
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain('meaning fehlt')
  })

  it('verlangt 3 bis 4 kurze Punkte ohne Satzzeichen am Ende', () => {
    const d = valid()
    d.units[0].can = d.units[0].can.slice(0, 2)
    expect(checkRecap(FILE, d, ctx).problems.join('\n')).toContain('can braucht 3 bis 4 Punkte')
    const e = valid()
    e.units[0].can[0].text = 'Menschen begrüßen.'
    e.units[0].can[1].text = 'y'.repeat(MAX_CAN + 1)
    e.units[0].can[2].text = 'sagen: 你好'
    const problems = checkRecap(FILE, e, ctx).problems.join('\n')
    expect(problems).toContain('can[0]: text ohne Satzzeichen am Ende')
    expect(problems).toContain(`can[1]: text hat ${MAX_CAN + 1} Zeichen`)
    expect(problems).toContain('can[2]: keine chinesischen Zeichen im Text')
  })

  it('verlangt je Punkt einen eigenen Satz aus der Einheit', () => {
    const d = valid()
    d.units[0].can[1].sentence = 's4'
    d.units[0].can[2].sentence = 's1'
    const problems = checkRecap(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('can[1]: Satz „s4“ ist kein Lern- oder Übungssatz dieser Einheit')
    expect(problems).toContain('can[2]: Satz „s1“ steht schon bei einem anderen Punkt')
  })
})
