import { describe, expect, it } from 'vitest'
import type { TextLine } from './content'
import { makeRng } from './rng'
import {
  chatSides,
  choiceDeck,
  gapChoices,
  HEAR_OPTIONS,
  hearChoices,
  namedLines,
  nextLineHelp,
  orderDeck,
  orderPick,
  otherFitting,
  readingResult,
  readingShare,
  readsAsFlow,
  shownLine,
  spanOf,
  textBlocks,
  WORD_HELPS,
  wordTap,
} from './story'

const line = (id: string, who?: string): TextLine => ({ id, ...(who ? { who } : {}), zh: '好。', words: ['好|hao3'], spoken: 'hao3 .', de: 'Gut.' })

describe('gapChoices', () => {
  it('richtig ist das Wort an der Lücke, dazu die beiden Ablenker, gemischt', () => {
    const line = { words: ['丽娜|li4 na4', '在|zai4', '书店|shu1 dian4', '等|deng3', '欣怡|xin1 yi2'] }
    const { right, options } = gapChoices({ gap: 1, wrong: ['有|you3', '是|shi4'] }, line, makeRng(1))
    expect(right).toBe('在|zai4')
    expect([...options].sort()).toEqual(['在|zai4', '是|shi4', '有|you3'].sort())
  })
})

describe('hearChoices', () => {
  it('eine Zeile zum Hören, ihre Übersetzung und zwei andere aus der Aufgabe zur Wahl', () => {
    const lines = ['a', 'b', 'c', 'd', 'e']
    const played = new Set<string>()
    for (let seed = 1; seed <= 40; seed++) {
      const { line, options } = hearChoices(lines, makeRng(seed))
      expect(options).toHaveLength(HEAR_OPTIONS)
      expect(new Set(options).size).toBe(HEAR_OPTIONS)
      expect(options).toContain(line)
      expect(options.every((o) => lines.includes(o))).toBe(true)
      played.add(line)
    }
    // bei jedem Durchgang eine andere Zeile: über viele Durchgänge kommt jede einmal dran
    expect([...played].sort()).toEqual(lines)
  })

  it('mit genau drei Zeilen stehen alle zur Wahl', () => {
    const { options } = hearChoices(['a', 'b', 'c'], makeRng(7))
    expect([...options].sort()).toEqual(['a', 'b', 'c'])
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

describe('spanOf', () => {
  const lines = ['a', 'b', 'c', 'd'].map((id) => ({ id }))
  it('alle Zeilen von from bis at, sonst nur at', () => {
    expect(spanOf(lines, 'b', 'd')).toEqual(['b', 'c', 'd'])
    expect(spanOf(lines, 'c', 'b')).toEqual(['b'])
    expect(spanOf(lines, 'x', 'c')).toEqual(['c'])
  })
})

describe('textBlocks', () => {
  it('Absätze an para, Überschrift und Unterschrift für sich', () => {
    const lines = [
      { id: 't', look: 'title' as const },
      { id: 'a' },
      { id: 'b' },
      { id: 'c', para: true as const },
      { id: 's1', look: 'sign' as const },
      { id: 's2', look: 'sign' as const },
    ]
    expect(textBlocks(lines).map((b) => [b.look, b.lines.map((l) => l.id).join('')])).toEqual([
      ['title', 't'],
      ['para', 'ab'],
      ['para', 'c'],
      ['sign', 's1s2'],
    ])
  })
  it('ohne Absätze ist alles ein Block, und nur dann steht jede Zeile für sich', () => {
    const lines = [{ id: 'a' }, { id: 'b' }] as TextLine[]
    expect(textBlocks(lines)).toHaveLength(1)
    expect(readsAsFlow({ lines })).toBe(false)
    expect(readsAsFlow({ lines: [{ id: 'a' }, { id: 'b', para: true }] as TextLine[] })).toBe(true)
    expect(readsAsFlow({ form: 'aushang', lines })).toBe(true)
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
  it('eine Worthilfe ist kein Fehler, kommt aber als nicht gewusst in die Lernkartei', () => {
    expect(readingResult(2, 2, ['老师|lao3 shi1'])).toEqual({ first: { 'w:老师|lao3 shi1': false }, correct: 2, answered: 2 })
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

describe('Rollenspiel', () => {
  const asked: TextLine = {
    ...line('cv-04', 'lena'),
    zh: '两个。',
    words: ['两|liang3', '个|ge4'],
    spoken: 'liang3/ge5 .',
    de: 'Zwei.',
    choice: {
      also: [{ id: 'cv-04b', zh: '我要两个。', words: ['我|wo3', '要|yao4', '两|liang3', '个|ge4'], spoken: 'wo3/yao4/liang3/ge5 .', de: 'Ich nehme zwei.' }],
      wrong: [{ zh: '我两岁。', words: ['我|wo3', '两|liang3', '岁|sui4'], spoken: 'wo2/liang3/sui4 .', de: 'Ich bin zwei Jahre alt.', why: 'Das ist das Alter.' }],
    },
  }

  it('drei Antworten gemischt: die Zeile und was auch passt mit ihrer ID und dem Sprecher, was nicht passt mit Begründung', () => {
    const deck = choiceDeck(asked, makeRng(3))
    expect(deck.map((o) => o.key).sort()).toEqual(['cv-04', 'cv-04:0', 'cv-04b'])
    const alt = deck.find((o) => o.key === 'cv-04b')!
    expect(alt.fits).toBe(true)
    expect(alt.line).toMatchObject({ id: 'cv-04b', who: 'lena', zh: '我要两个。' })
    expect(alt.line).not.toHaveProperty('choice')
    const miss = deck.find((o) => o.key === 'cv-04:0')!
    expect(miss).toMatchObject({ fits: false, why: 'Das ist das Alter.', de: 'Ich bin zwei Jahre alt.' })
    expect(miss.line).toBeUndefined()
    // die richtige steht nicht immer vorn
    const firsts = new Set(Array.from({ length: 30 }, (_, seed) => choiceDeck(asked, makeRng(seed + 1))[0].key))
    expect(firsts.size).toBeGreaterThan(1)
    expect(choiceDeck(line('x', 'lena'), makeRng(1))).toEqual([])
  })

  it('im Gespräch steht die gewählte Antwort, vor der Wahl die Zeile selbst; daneben, was auch gepasst hätte', () => {
    expect(shownLine(asked).zh).toBe('两个。')
    expect(shownLine(asked)).not.toHaveProperty('choice')
    expect(shownLine(asked, 'cv-04b')).toMatchObject({ id: 'cv-04b', who: 'lena', zh: '我要两个。' })
    expect(shownLine(asked, 'cv-04').zh).toBe('两个。')
    expect(otherFitting(asked, 'cv-04').map((l) => l.zh)).toEqual(['我要两个。'])
    expect(otherFitting(asked, 'cv-04b').map((l) => l.zh)).toEqual(['两个。'])
    // passt nur die Zeile selbst, gibt es nichts weiter
    expect(otherFitting({ ...asked, choice: { wrong: asked.choice!.wrong } }, 'cv-04')).toEqual([])
    expect(otherFitting(line('x', 'lena'), 'x')).toEqual([])
  })

  it('jede beantwortete Zeile der eigenen Rolle ist ein Schritt im Fortschritt', () => {
    expect(readingShare(false, 0, 2, 0, 3)).toBe(0)
    expect(readingShare(false, 0, 2, 3, 3)).toBeCloseTo(3 / 6)
    expect(readingShare(true, 2, 2, 3, 3)).toBe(1)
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
