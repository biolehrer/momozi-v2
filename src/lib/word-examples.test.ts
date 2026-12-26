import { describe, expect, it } from 'vitest'
import type { Sentence } from './content'
import {
  hasMore,
  inlineHanzi,
  listedMeanings,
  meaningLabel,
  pickVaried,
  sameMeaning,
  wordExamples,
  type ExampleSource,
  type WordExample,
  type WordSense,
  PAGE,
  WINDOW,
} from './word-examples'

const ZAI = '在|zai4'
const s = (id: string, zh: string, words: string[]): Sentence => ({ id, zh, words, spoken: '', de: id })

const SENTENCES = [
  s('a', '我在医院。', ['我|wo3', ZAI, '医院|yi1 yuan4']),
  s('b', '他在医院。', ['他|ta1', ZAI, '医院|yi1 yuan4']),
  s('c', '我在家。', ['我|wo3', ZAI, '家|jia1']),
  s('d', '我在学校学习。', ['我|wo3', ZAI, '学校|xue2 xiao4', '学习|xue2 xi2']),
  s('e', '我在看书。', ['我|wo3', ZAI, '看|kan4', '书|shu1']),
  s('f', '我在家看书。', ['我|wo3', ZAI, '家|jia1', '看|kan4', '书|shu1']),
  s('g', '浩然在家。', ['浩然|Hao4 ran2', ZAI, '家|jia1']),
]

function source(over: Partial<ExampleSource> = {}, senses: Record<string, WordSense[]> = {}): ExampleSource {
  const rules: Record<string, string[]> = { ort: ['a', 'b', 'c'], tun: ['d', 'f'], dabei: ['e'] }
  return {
    sentences: new Map(SENTENCES.map((x) => [x.id, x])),
    senses: new Map(Object.entries(senses)),
    ruleSentences: (id) => rules[id] ?? [],
    order: new Map(SENTENCES.map((x, i) => [x.id, i])),
    learned: () => true,
    ruleHad: () => true,
    names: new Set(['浩然|Hao4 ran2']),
    ...over,
  }
}

const SENSES: Record<string, WordSense[]> = {
  [ZAI]: [
    { de: 'gerade dabei sein', grammar: 'dabei' },
    { de: 'ist an einem Ort', grammar: 'ort' },
    { de: 'Ort, an dem man etwas tut', grammar: 'tun' },
  ],
}

describe('pickVaried', () => {
  it('nimmt Sätze mit neuen Partnern vor solchen, die nur das Subjekt tauschen', () => {
    const picked = pickVaried(ZAI, ['a', 'b', 'c'], 2, source())
    expect(picked.map((x) => x.id)).toEqual(['a', 'c'])
  })

  it('zählt Namen nicht als Partner', () => {
    // g bringt nur 家 (浩然 zählt nicht), c ebenso: dann gilt die Reihenfolge des Pfads
    expect(pickVaried(ZAI, ['g', 'c'], 1, source()).map((x) => x.id)).toEqual(['c'])
  })

  it('bevorzugt gelernte Sätze, auch wenn ein späterer mehr Partner hätte', () => {
    const src = source({ learned: (id) => id !== 'd' })
    expect(pickVaried(ZAI, ['d', 'c'], 2, src).map((x) => x.id)).toEqual(['c', 'd'])
  })

  it('lässt Sätze ohne das Wort und doppelte Sätze weg', () => {
    const extra = s('x', '我在医院。', ['我|wo3', ZAI, '医院|yi1 yuan4'])
    const other = s('y', '我是学生。', ['我|wo3', '是|shi4', '学生|xue2 sheng5'])
    const sentences = new Map([...SENTENCES, extra, other].map((x) => [x.id, x]))
    expect(pickVaried(ZAI, ['a', 'x', 'y'], 3, source({ sentences })).map((x) => x.id)).toEqual(['a'])
  })
})

describe('wordExamples', () => {
  it('zeigt ohne Bedeutungen einen Block ohne Überschrift', () => {
    const blocks = wordExamples(ZAI, source(), WINDOW)
    expect(blocks).toHaveLength(1)
    expect(blocks[0].de).toBeUndefined()
    expect(blocks[0].sentences).toHaveLength(3)
  })

  it('gliedert nach Bedeutungen in der Folge des Pfads, im Fenster je ein Satz', () => {
    const blocks = wordExamples(ZAI, source({}, SENSES), WINDOW)
    expect(blocks.map((b) => b.de)).toEqual(['ist an einem Ort', 'Ort, an dem man etwas tut', 'gerade dabei sein'])
    expect(blocks.map((b) => b.sentences.length)).toEqual([1, 1, 1])
    expect(blocks[0].grammar).toBe('ort')
  })

  it('zeigt auf der Wortseite zwei Sätze je Bedeutung', () => {
    const blocks = wordExamples(ZAI, source({}, SENSES), PAGE)
    expect(blocks.map((b) => b.sentences.map((x) => x.id))).toEqual([['a', 'c'], ['d', 'f'], ['e']])
  })

  it('lässt Bedeutungen weg, deren Regel man noch nicht hatte', () => {
    const blocks = wordExamples(ZAI, source({ ruleHad: (id) => id === 'ort' }, SENSES), WINDOW)
    expect(blocks.map((b) => b.de)).toEqual(['ist an einem Ort'])
  })

  it('zeigt alle Bedeutungen, wenn man noch keine hatte', () => {
    expect(wordExamples(ZAI, source({ ruleHad: () => false }, SENSES), WINDOW)).toHaveLength(3)
  })

  it('nimmt eigene Sätze statt der Sätze der Regel', () => {
    const senses = { [ZAI]: [{ de: 'zu Hause', grammar: 'ort', sentences: ['c'] }, SENSES[ZAI][2]] }
    const blocks = wordExamples(ZAI, source({}, senses), PAGE)
    expect(blocks[0].sentences.map((x) => x.id)).toEqual(['c'])
  })

  it('fällt auf gewöhnliche Beispiele zurück, wenn keine Bedeutung einen Satz hat', () => {
    const senses = { [ZAI]: [{ de: 'leer', grammar: 'keine' }] }
    expect(wordExamples(ZAI, source({}, senses), WINDOW)[0].de).toBeUndefined()
  })
})

describe('hasMore', () => {
  it('bietet „Mehr Beispiele“ nur bei gewöhnlichen Wörtern mit mehr Sätzen', () => {
    expect(hasMore(ZAI, source())).toBe(true)
    expect(hasMore(ZAI, source({}, SENSES))).toBe(false)
    expect(hasMore('家|jia1', source())).toBe(false)
  })
})

describe('listedMeanings', () => {
  const X = 'frei haben (我今天休息 = ich habe heute frei) / gut (Film, Buch: 这本书很好看 = das Buch ist gut) / abfahren (Zug, Bus)'
  const ex = (sense: string): WordExample => ({ sense, zh: '我今天休息。', de: 'Ich habe heute frei.', words: [] })

  it('kennt eine weitere Bedeutung mit und ohne Kurzbeispiel', () => {
    expect(meaningLabel('frei haben (我今天休息 = ich habe heute frei)')).toBe('frei haben')
    expect(meaningLabel('gut (Film, Buch: 这本书很好看 = das Buch ist gut)')).toBe('gut (Film, Buch)')
    expect(meaningLabel('abfahren (Zug, Bus)')).toBe('abfahren (Zug, Bus)')
    expect(inlineHanzi('frei haben (我今天休息 = ich habe heute frei)')).toBe('我今天休息')
    expect(inlineHanzi('Handschrift (他的字很好看)')).toBe('他的字很好看')
    expect(inlineHanzi('abfahren (Zug, Bus)')).toBe('')
    expect(sameMeaning('Frei haben', 'frei haben (我今天休息 = ich habe heute frei)')).toBe(true)
    expect(sameMeaning('abfahren', 'abfahren (Zug, Bus)')).toBe(true)
    expect(sameMeaning('abfahren (Zug)', 'abfahren (Zug, Bus)')).toBe(false)
  })

  it('nennt die ersten zwei, ohne die, zu denen ein Satz dasteht', () => {
    expect(listedMeanings(X, [])).toEqual(['frei haben (我今天休息 = ich habe heute frei)', 'gut (Film, Buch: 这本书很好看 = das Buch ist gut)'])
    expect(listedMeanings(X, [ex('frei haben')])).toEqual(['gut (Film, Buch: 这本书很好看 = das Buch ist gut)'])
    expect(listedMeanings(X, [ex('frei haben'), ex('gut (Film, Buch)')])).toEqual([])
    expect(listedMeanings(undefined, [ex('frei haben')])).toEqual([])
  })
})
