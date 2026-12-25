import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types'
import { zhReader } from '../../src/lib/zh-text'
import { checkWordSenses, type SenseContext } from './sense-rules'

const W = (s: string, n: string, m: string): [string, Word] => [`${s}|${n}`, { s, n, m }]
const words = new Map<string, Word>([W('在', 'zai4', 'in, an'), W('我', 'wo3', 'ich'), W('家', 'jia1', 'Zuhause'), W('看', 'kan4', 'sehen'), W('还', 'hai2', 'noch'), W('没', 'mei2', 'nicht')])
const FILE = 'content/hsk1/word-usage.json'
const ctx: SenseContext = {
  words,
  levelOf: (k) => (words.has(k) ? 1 : undefined),
  sentences: new Map([
    ['s1', { words: ['我|wo3', '在|zai4', '家|jia1'] }],
    ['s2', { words: ['我|wo3', '在|zai4', '看|kan4'] }],
    ['s3', { words: ['我|wo3', '看|kan4'] }],
  ]),
  rules: new Map([
    ['h1-g01', ['s1']],
    ['h1-g02', ['s2']],
    ['h1-g03', ['s3']],
  ]),
  readerFor: () => zhReader(words, () => true, []),
}
const valid = () => ({
  senses: {
    '在|zai4': [
      { de: 'ist an einem Ort', grammar: 'h1-g01' },
      { de: 'gerade dabei (还没)', grammar: 'h1-g02' },
    ],
  },
})

describe('checkWordSenses', () => {
  it('lässt gültige Bedeutungen und Dateien ohne senses durch', () => {
    expect(checkWordSenses(FILE, valid(), ctx)).toEqual([])
    expect(checkWordSenses(FILE, { usage: {} }, ctx)).toEqual([])
  })

  it('verlangt die Datei der Stufe des Wortes und mindestens zwei Bedeutungen', () => {
    expect(checkWordSenses('content/hsk2/word-usage.json', valid(), ctx)).toEqual([
      'content/hsk2/word-usage.json: senses 在|zai4: gehört in die Datei von HSK 1 (Stufe des Wortes)',
    ])
    expect(checkWordSenses(FILE, { senses: { '在|zai4': [valid().senses['在|zai4'][0]] } }, ctx)).toEqual([
      `${FILE}: senses 在|zai4: Liste mit mindestens zwei Bedeutungen erwartet`,
    ])
    expect(checkWordSenses(FILE, { senses: { '水|shui3': [] } }, ctx)).toEqual([`${FILE}: senses 水|shui3: kein Wort aus den HSK-Listen oder Zusatzwörtern`])
  })

  it('meldet fehlende Regeln, Sätze ohne das Wort und Regeln ohne Satz mit dem Wort', () => {
    const d = valid()
    d.senses['在|zai4'].push({ de: 'gibt es nicht', grammar: 'h1-g99' }, { de: 'ohne Wort', grammar: 'h1-g03' })
    ;(d.senses['在|zai4'] as unknown[]).push({ de: 'eigene Sätze', sentences: ['s1', 's3', 'sx'] }, { de: 'nichts' })
    expect(checkWordSenses(FILE, d, ctx)).toEqual([
      `${FILE}: senses 在|zai4 3: Grammatikregel „h1-g99“ gibt es nicht`,
      `${FILE}: senses 在|zai4 4: kein Satz der Regel h1-g03 enthält 在`,
      `${FILE}: senses 在|zai4 5: 在 steht nicht in der Wortzerlegung von s3`,
      `${FILE}: senses 在|zai4 5: Satz „sx“ gibt es nicht`,
      `${FILE}: senses 在|zai4 6: braucht eine Grammatikregel (grammar) oder Sätze (sentences)`,
    ])
  })

  it('meldet doppelte, zu lange und fehlende Überschriften und unbekannte Felder', () => {
    const d = valid()
    ;(d.senses['在|zai4'] as unknown[]).push(
      { de: 'ist an einem Ort', sentences: ['s1'] },
      { de: 'x'.repeat(41), sentences: ['s1'], note: 1 },
      { grammar: 'h1-g01' },
    )
    expect(checkWordSenses(FILE, d, ctx)).toEqual([
      `${FILE}: senses 在|zai4 3: Überschrift „ist an einem Ort“ doppelt`,
      `${FILE}: senses 在|zai4 4: unbekanntes Feld „note“`,
      `${FILE}: senses 在|zai4 4: de: 41 Zeichen, höchstens 40`,
      `${FILE}: senses 在|zai4 5: de fehlt`,
      `${FILE}: senses 在|zai4 5: Regel h1-g01 ohne eigene Sätze doppelt (gleiche Sätze)`,
    ])
  })
})
