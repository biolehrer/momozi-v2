import { describe, expect, it } from 'vitest'
import type { TextLine } from './content'
import { makeRng } from './rng'
import { chatSides, gapChoices, namedLines, nextLineHelp, orderDeck, orderPick, readingResult, readingShare, WORD_HELPS, wordTap } from './story'

const line = (id: string, who?: string): TextLine => ({ id, ...(who ? { who } : {}), zh: '好。', words: ['好|hao3'], spoken: 'hao3 .', de: 'Gut.' })

describe('gapChoices', () => {
  it('richtig ist das Wort an der Lücke, dazu die beiden Ablenker, gemischt', () => {
    const line = { words: ['丽娜|li4 na4', '在|zai4', '书店|shu1 dian4', '等|deng3', '欣怡|xin1 yi2'] }
    const { right, options } = gapChoices({ gap: 1, wrong: ['有|you3', '是|shi4'] }, line, makeRng(1))
    expect(right).toBe('在|zai4')
    expect([...options].sort()).toEqual(['在|zai4', '是|shi4', '有|you3'].sort())
  })
})

describe('orderDeck', () => {
  it('gemischt, aber nie schon in der richtigen Reihenfolge', () => {
    const lines = ['a', 'b', 'c']
    for (let seed = 1; seed <= 50; seed++) {
      const deck = orderDeck(lines, makeRng(seed))
      expect([...deck].sort()).toEqual(lines)
      expect(deck).not.toEqual(lines)
    }
  })
})

describe('orderPick', () => {
  it('jede angetippte Zeile bekommt die nächste Nummer', () => {
    expect(orderPick([], 'b')).toEqual(['b'])
    expect(orderPick(['b'], 'a')).toEqual(['b', 'a'])
  })

  it('eine nummerierte Zeile gibt ihre Nummer und alle späteren zurück', () => {
    expect(orderPick(['b', 'a', 'c'], 'a')).toEqual(['b'])
    expect(orderPick(['b', 'a'], 'b')).toEqual([])
  })
})

describe('wordTap', () => {
  it('erst das fehlende Pinyin, dann die Bedeutung', () => {
    expect(wordTap('好|hao3', false, [])).toBe('pinyin')
    expect(wordTap('好|hao3', true, [])).toBe('bedeutung')
  })

  it('höchstens drei Worthilfen je Text, danach keine mehr', () => {
    expect(WORD_HELPS).toBe(3)
    expect(wordTap('好|hao3', true, ['我|wo3', '是|shi4'])).toBe('bedeutung')
    expect(wordTap('好|hao3', true, ['我|wo3', '是|shi4', '人|ren2'])).toBe('aus')
    // fehlendes Pinyin kostet nichts und geht auch ohne Worthilfe
    expect(wordTap('好|hao3', false, ['我|wo3', '是|shi4', '人|ren2'])).toBe('pinyin')
  })

  it('ein schon aufgedecktes Wort kostet nichts mehr', () => {
    expect(wordTap('我|wo3', true, ['我|wo3', '是|shi4', '人|ren2'])).toBe('wieder')
    expect(wordTap('我|wo3', false, ['我|wo3'])).toBe('wieder')
  })
})

describe('readingResult', () => {
  it('jede Worthilfe zählt als Fehler und kommt als nicht gewusst in die Lernkartei', () => {
    expect(readingResult(2, 2, ['老师|lao3 shi1'])).toEqual({ first: { 'w:老师|lao3 shi1': false }, correct: 2, answered: 3 })
  })

  it('Wörter verfehlter Lücken und Paare kommen ebenso in die Lernkartei', () => {
    expect(readingResult(3, 5, [], ['w:在|zai4', 'w:前|qian2'])).toEqual({ first: { 'w:在|zai4': false, 'w:前|qian2': false }, correct: 3, answered: 5 })
  })

  it('ohne Worthilfen zählen nur die Fragen', () => {
    expect(readingResult(1, 2, [])).toEqual({ first: {}, correct: 1, answered: 2 })
  })
})

describe('readingShare', () => {
  it('Text und jede gelöste Frage sind je ein Schritt', () => {
    expect(readingShare(false, 0, 2)).toBe(0)
    expect(readingShare(true, 0, 2)).toBeCloseTo(1 / 3)
    expect(readingShare(true, 2, 2)).toBe(1)
  })

  it('ohne Fragen ist der gelesene Text alles', () => {
    expect(readingShare(true, 0, 0)).toBe(1)
  })
})

describe('chatSides', () => {
  it('die Rolle der Lernenden rechts, alle anderen links', () => {
    const sides = chatSides({ role: 'lena', lines: [line('1', 'verkaeufer'), line('2', 'lena'), line('3', 'kunde'), line('4', 'lena')] })
    expect(Object.fromEntries(sides)).toEqual({ verkaeufer: 'left', lena: 'right', kunde: 'left' })
  })

  it('ohne Rolle: wer zuerst spricht links, der Nächste rechts, weitere abwechselnd; Erzählzeilen ohne Seite', () => {
    const sides = chatSides({ lines: [line('0'), line('1', 'a'), line('2', 'b'), line('3', 'a'), line('4', 'c')] })
    expect(Object.fromEntries(sides)).toEqual({ a: 'left', b: 'right', c: 'left' })
  })
})

describe('namedLines', () => {
  it('zu zweit steht jeder Name nur über der ersten Zeile seiner Seite', () => {
    const lines = [line('1', 'lena'), line('2', 'passant'), line('3', 'lena'), line('4', 'passant'), line('5', 'passant')]
    const sides = chatSides({ role: 'lena', lines })
    expect([...namedLines(lines, sides)]).toEqual(['1', '2'])
  })

  it('wechselt auf einer Seite der Sprecher, steht der Name wieder da; Erzählzeilen haben keinen', () => {
    const lines = [line('0'), line('1', 'a'), line('2', 'lena'), line('3', 'b'), line('4', 'lena'), line('5', 'a')]
    const sides = chatSides({ role: 'lena', lines })
    expect([...namedLines(lines, sides)]).toEqual(['1', '2', '3', '5'])
  })
})

describe('nextLineHelp', () => {
  it('fehlt Pinyin: erst das Pinyin, dann die Übersetzung, dann wieder zu', () => {
    expect(nextLineHelp('keine', true)).toBe('pinyin')
    expect(nextLineHelp('pinyin', true)).toBe('übersetzung')
    expect(nextLineHelp('übersetzung', true)).toBe('keine')
  })

  it('steht über allen Wörtern Pinyin: gleich die Übersetzung', () => {
    expect(nextLineHelp('keine', false)).toBe('übersetzung')
    expect(nextLineHelp('übersetzung', false)).toBe('keine')
  })
})
