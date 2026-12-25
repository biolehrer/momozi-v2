import { describe, expect, it } from 'vitest'
import { compareGroups, compareView, exampleSentences, introOrder, referenceView, taughtApart, usageCue, usageIndex, usageParts, usageView, type WordUsageFile } from './word-usage'

const lesson = (words: string[], extra: string[] = [], parts?: { words?: string[]; extra?: string[] }[]) => ({
  words,
  extra,
  grammar: [],
  sentences: [],
  practice: [],
  review: [],
  ...(parts ? { parts } : {}),
})

const file: WordUsageFile = {
  level: 1,
  usage: { '谢谢|xie4 xie5': '„Danke“.' },
  groups: [
    {
      id: 'entschuldigung',
      de: 'Entschuldigung',
      lines: [
        { words: ['对不起|dui4 bu5 qi3'], text: 'echte Entschuldigung', cue: 'echter Fehler' },
        { words: ['不好意思|bu4 hao3 yi4 si5'], text: 'leichtes sorry', cue: 'Kleinigkeiten' },
        { words: ['请问|qing3 wen4'], text: 'vor einer Frage', cue: 'vor einer Frage' },
      ],
      tip: 'Faustregel',
    },
  ],
}
const index = usageIndex([file])

describe('introOrder', () => {
  it('folgt Lektionen, Teilen und darin erst HSK-Wörtern, dann Zusatzwörtern', () => {
    const order = introOrder([
      lesson(['a', 'b'], ['x'], [{ words: ['a'], extra: ['x'] }, { words: ['b'] }]),
      lesson(['c']),
    ])
    expect([...order.keys()]).toEqual(['a', 'x', 'b', 'c'])
  })
})

describe('usageView', () => {
  const order = new Map([
    ['谢谢|xie4 xie5', 0],
    ['对不起|dui4 bu5 qi3', 1],
    ['不好意思|bu4 hao3 yi4 si5', 2],
    ['请问|qing3 wen4', 3],
  ])

  it('zeigt die einzelne Gebrauchszeile', () => {
    expect(usageView('谢谢|xie4 xie5', index, order)).toEqual({ own: ['„Danke“.'], confusable: [] })
  })

  it('zeigt beim ersten Wort einer Gruppe nur seine eigene Zeile', () => {
    expect(usageView('对不起|dui4 bu5 qi3', index, order)).toEqual({ own: ['echte Entschuldigung'], confusable: [] })
  })

  it('zeigt beim späteren Wort die Zeilen der Wörter, die schon drankamen, mit Faustregel', () => {
    const v = usageView('不好意思|bu4 hao3 yi4 si5', index, order)
    expect(v.own).toEqual(['leichtes sorry'])
    expect(v.confusable).toEqual([
      { id: 'entschuldigung', de: 'Entschuldigung', lines: [file.groups![0].lines[0]], tip: 'Faustregel' },
    ])
    expect(usageView('请问|qing3 wen4', index, order).confusable[0].lines.map((l) => l.text)).toEqual(['echte Entschuldigung', 'leichtes sorry'])
  })

  it('zeigt bei Wörtern außerhalb des Pfads nur die eigene Zeile', () => {
    expect(usageView('请问|qing3 wen4', index, new Map()).confusable).toEqual([])
  })

  it('ohne Gebrauch nichts', () => {
    expect(usageView('好|hao3', index, order)).toEqual({ own: [], confusable: [] })
  })
})

describe('compareView', () => {
  const quizFile: WordUsageFile = {
    level: 1,
    groups: [
      {
        ...file.groups![0],
        quiz: [
          { text: 'A', answer: '对不起|dui4 bu5 qi3', wrong: ['不好意思|bu4 hao3 yi4 si5'] },
          { text: 'B', answer: '请问|qing3 wen4', wrong: ['对不起|dui4 bu5 qi3'] },
          { text: 'C', answer: '不好意思|bu4 hao3 yi4 si5', wrong: ['对不起|dui4 bu5 qi3'] },
          { text: 'D', answer: '对不起|dui4 bu5 qi3', wrong: ['请问|qing3 wen4'] },
          { text: 'E', answer: '不好意思|bu4 hao3 yi4 si5', wrong: ['请问|qing3 wen4'] },
        ],
      },
    ],
  }
  const idx = usageIndex([quizFile])
  const order = new Map([
    ['对不起|dui4 bu5 qi3', 0],
    ['不好意思|bu4 hao3 yi4 si5', 1],
    ['请问|qing3 wen4', 2],
  ])

  it('kommt nach einem Wort, dessen Gruppe man schon kennt', () => {
    expect(compareGroups('对不起|dui4 bu5 qi3', idx, order)).toEqual([])
    expect(compareGroups('不好意思|bu4 hao3 yi4 si5', idx, order)).toEqual(['entschuldigung'])
  })

  it('zeigt nur bekannte Wörter und Fragen, deren Wörter alle schon drankamen', () => {
    const v = compareView('entschuldigung', '不好意思|bu4 hao3 yi4 si5', idx, order)!
    expect(v.lines.map((l) => l.text)).toEqual(['echte Entschuldigung', 'leichtes sorry'])
    expect(v.quiz.map((q) => q.text)).toEqual(['A', 'C'])
    expect(v.tip).toBe('Faustregel')
  })

  it('nimmt höchstens drei Fragen, die mit dem neuen Wort zuerst', () => {
    const v = compareView('entschuldigung', '请问|qing3 wen4', idx, order)!
    expect(v.lines).toHaveLength(3)
    expect(v.quiz.map((q) => q.text)).toEqual(['B', 'D', 'E'])
  })

  it('ohne Gruppe oder Wort im Pfad nichts', () => {
    expect(compareView('gibt-es-nicht', '请问|qing3 wen4', idx, order)).toBeUndefined()
    expect(compareView('entschuldigung', '好|hao3', idx, order)).toBeUndefined()
  })
})

describe('referenceView', () => {
  it('zeigt zum Nachschlagen alle anderen Wörter der Gruppe', () => {
    const v = referenceView('对不起|dui4 bu5 qi3', index)
    expect(v.own).toEqual(['echte Entschuldigung'])
    expect(v.confusable[0].lines.map((l) => l.text)).toEqual(['leichtes sorry', 'vor einer Frage'])
  })
})

describe('Zusatz für ein späteres Wort einer Zeile (later)', () => {
  const laterFile: WordUsageFile = {
    level: 1,
    groups: [
      {
        id: 'muessen',
        de: 'müssen',
        lines: [
          { words: ['要|yao4', '需要|xu1 yao4'], text: 'Alltag: 要', later: 'Förmlicher: 需要', cue: 'nötig' },
          { words: ['必须|bi4 xu1'], text: 'Pflicht', cue: 'Pflicht' },
        ],
      },
    ],
  }
  const idx = usageIndex([laterFile])
  const order = new Map([
    ['要|yao4', 0],
    ['必须|bi4 xu1', 1],
    ['需要|xu1 yao4', 2],
  ])

  it('zeigt den Zusatz auf der Karte erst mit dem letzten Wort der Zeile', () => {
    expect(usageView('要|yao4', idx, order).own).toEqual(['Alltag: 要'])
    expect(usageView('需要|xu1 yao4', idx, order).own).toEqual(['Alltag: 要 Förmlicher: 需要'])
  })

  it('zeigt im Einschub nur bekannte Wörter einer Zeile, den Zusatz erst mit allen', () => {
    expect(compareView('muessen', '必须|bi4 xu1', idx, order)!.lines).toEqual([
      { words: ['要|yao4'], text: 'Alltag: 要', cue: 'nötig' },
      { words: ['必须|bi4 xu1'], text: 'Pflicht', cue: 'Pflicht' },
    ])
    expect(compareView('muessen', '需要|xu1 yao4', idx, order)!.lines[0]).toEqual({
      words: ['要|yao4', '需要|xu1 yao4'],
      text: 'Alltag: 要 Förmlicher: 需要',
      cue: 'nötig',
    })
  })

  it('zeigt zum Nachschlagen die ganze Zeile', () => {
    expect(referenceView('要|yao4', idx).own).toEqual(['Alltag: 要 Förmlicher: 需要'])
    expect(referenceView('必须|bi4 xu1', idx).confusable[0].lines[0].text).toBe('Alltag: 要 Förmlicher: 需要')
  })
})

describe('usageCue', () => {
  it('nimmt den Kurzhinweis der eigenen Zeile', () => {
    expect(usageCue('不好意思|bu4 hao3 yi4 si5', index)).toBe('Kleinigkeiten')
  })

  it('reiht Hinweise aus mehreren Gruppen ohne Wiederholung', () => {
    const many = usageIndex([
      {
        level: 1,
        groups: [
          { id: 'wollen', de: 'möchten', lines: [{ words: ['想|xiang3'], text: 'a', cue: 'Wunsch' }, { words: ['要|yao4'], text: 'b', cue: 'bestimmt' }] },
          { id: 'meinen', de: 'denken', lines: [{ words: ['想|xiang3'], text: 'c', cue: 'nachdenken' }, { words: ['觉得|jue2 de5'], text: 'd', cue: 'finden' }] },
          { id: 'noch', de: 'x', lines: [{ words: ['想|xiang3'], text: 'e', cue: 'Wunsch' }, { words: ['要|yao4'], text: 'f', cue: 'g' }] },
        ],
      },
    ])
    expect(usageCue('想|xiang3', many)).toBe('Wunsch · nachdenken')
  })

  it('ist leer für Wörter ohne Gruppe', () => {
    expect(usageCue('谢谢|xie4 xie5', index)).toBe('')
  })

  it('zeigt mit Lernstand nur Gruppen, in denen man ein Wort einer anderen Zeile kennt', () => {
    const many = usageIndex([
      {
        level: 1,
        groups: [
          { id: 'heissen', de: 'heißen', lines: [{ words: ['叫|jiao4'], text: 'a', cue: 'heißen, rufen' }, { words: ['让|rang4'], text: 'b', cue: 'lassen' }] },
          { id: 'rufen', de: 'rufen', lines: [{ words: ['叫|jiao4'], text: 'c', cue: 'rufen, holen' }, { words: ['喊|han3'], text: 'd', cue: 'laut rufen' }] },
        ],
      },
    ])
    expect(usageCue('叫|jiao4', many, () => false)).toBe('')
    expect(usageCue('叫|jiao4', many, (k) => k === '叫|jiao4')).toBe('')
    expect(usageCue('叫|jiao4', many, (k) => k === '让|rang4')).toBe('heißen, rufen')
    expect(usageCue('叫|jiao4', many, () => true)).toBe('heißen, rufen · rufen, holen')
  })
})

describe('taughtApart', () => {
  it('trennt Wörter verschiedener Zeilen einer Gruppe, nicht Wörter ohne gemeinsame Gruppe', () => {
    expect(taughtApart('对不起|dui4 bu5 qi3', '不好意思|bu4 hao3 yi4 si5', index)).toBe(true)
    expect(taughtApart('对不起|dui4 bu5 qi3', '谢谢|xie4 xie5', index)).toBe(false)
  })
})

describe('Beispielsätze und Übersetzungen', () => {
  it('findet ganze Sätze, nicht Wendungen ohne Satzzeichen', () => {
    expect(exampleSentences('„Danke“: 谢谢你, 谢谢老师.')).toEqual([])
    expect(exampleSentences('Fragt zurück: 我叫丽娜，你呢？ Ohne Satz davor: 他呢？')).toEqual(['我叫丽娜，你呢？', '他呢？'])
  })

  it('Übersetzung direkt unter ihrem Satz, nicht am Ende der Zeile; Sätze ohne Übersetzung bleiben im Text', () => {
    const idx = usageIndex([{ level: 1, examples: { '我在家。': 'Ich bin zu Hause.', '别走！': 'Geh nicht!', '这个楼有二十层。': 'Dieses Haus hat zwanzig Stockwerke.' } }])
    expect(usageParts('Ort: 我在家。 Bitte: 别走！ Neu: 你好！', idx)).toEqual([
      { text: 'Ort:' },
      { text: '我在家。', de: 'Ich bin zu Hause.' },
      { text: 'Bitte:' },
      { text: '别走！', de: 'Geh nicht!' },
      { text: 'Neu: 你好！' },
    ])
    expect(usageParts('Zählt Stockwerke: 这个楼有二十层。 Mit Zahl davor auch das Geschoss: 五层.', idx)).toEqual([
      { text: 'Zählt Stockwerke:' },
      { text: '这个楼有二十层。', de: 'Dieses Haus hat zwanzig Stockwerke.' },
      { text: 'Mit Zahl davor auch das Geschoss: 五层.' },
    ])
    expect(usageParts('Ohne Beispiel: 谢谢你.', idx)).toEqual([{ text: 'Ohne Beispiel: 谢谢你.' }])
  })
})
