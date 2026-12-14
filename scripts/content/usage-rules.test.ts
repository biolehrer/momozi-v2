import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types'
import { zhReader } from '../../src/lib/zh-text'
import { checkUsageAcrossLevels, checkWordUsage } from './usage-rules'

const W = (s: string, n: string, m: string): [string, Word] => [`${s}|${n}`, { s, n, m }]
const words = new Map<string, Word>([
  W('我', 'wo3', 'ich'),
  W('对不起', 'dui4 bu5 qi3', 'Entschuldigung! (echter Fehler); es tut mir leid'),
  W('不好意思', 'bu4 hao3 yi4 si5', 'Entschuldigung! (Ansprechen, Stören); verlegen sein'),
  W('谢谢', 'xie4 xie5', 'danke'),
  W('老师', 'lao3 shi1', 'Lehrer(in)'),
  W('好', 'hao3', 'gut'),
])
const TODAY = '2026-12-06'
const FILE = 'content/hsk1/word-usage.json'
const lesson = (ws: string[]) => ({ level: 1, words: ws, grammar: [], sentences: [], practice: [], review: [] })
const path = [lesson(['我|wo3', '谢谢|xie4 xie5', '对不起|dui4 bu5 qi3']), lesson(['老师|lao3 shi1', '不好意思|bu4 hao3 yi4 si5', '好|hao3'])]
const ctx = { words, names: new Set<string>(), path, reader: zhReader(words, () => true, []), today: TODAY }

function valid(): Record<string, unknown> {
  return {
    level: 1,
    reviewed: { by: 'Claude', date: TODAY },
    usage: { '谢谢|xie4 xie5': 'Wem man dankt, steht dahinter: 谢谢我.' },
    groups: [
      {
        id: 'entschuldigung',
        de: 'Entschuldigung',
        lines: [
          { words: ['对不起|dui4 bu5 qi3'], text: 'Echte Entschuldigung.', cue: 'echter Fehler' },
          { words: ['不好意思|bu4 hao3 yi4 si5'], text: 'Leichtes sorry, auch zu 老师.', cue: 'Kleinigkeiten' },
        ],
        tip: 'Im Zweifel 不好意思.',
      },
    ],
  }
}

describe('checkWordUsage', () => {
  it('lässt eine gültige Datei durch', () => {
    const r = checkWordUsage(FILE, valid(), ctx)
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('1 Gebrauchszeilen, 1 Wortgruppen mit 2 Zeilen und 0 Fragen, 1 Paare mit gleicher Bedeutung geprüft')
  })

  it('verlangt eine Gruppe oder Begründung für Wörter mit gleicher Bedeutung', () => {
    const d = valid()
    delete d.groups
    expect(checkWordUsage(FILE, d, ctx).problems).toEqual([
      `${FILE}: 对不起 und 不好意思 teilen sich eine deutsche Bedeutung: in eine Gruppe aufnehmen (mit Gebrauch) oder unter distinct begründen`,
    ])
    d.distinct = [{ words: ['对不起|dui4 bu5 qi3', '不好意思|bu4 hao3 yi4 si5'], why: 'Nur zum Testen.' }]
    expect(checkWordUsage(FILE, d, ctx).problems).toEqual([])
  })

  it('meldet überflüssige Einträge unter distinct', () => {
    const d = { ...valid(), distinct: [{ words: ['我|wo3', '老师|lao3 shi1'], why: 'Grund.' }] }
    expect(checkWordUsage(FILE, d, ctx).problems).toHaveLength(2)
  })

  it('erlaubt im Text nur Wörter, die man dort schon kennt', () => {
    const d = valid()
    // 老师 kommt erst in Lektion 2; die Zeile von 对不起 steht schon auf seiner Karte in Lektion 1
    ;(d.groups as { lines: { text: string }[] }[])[0].lines[0].text = 'Echte Entschuldigung, auch zu 老师.'
    expect(checkWordUsage(FILE, d, ctx).problems).toEqual([
      `${FILE}: Karte 对不起: „老师“ in „Echte Entschuldigung, auch zu …“ nutzt Wörter, die dort noch nicht gelernt sind`,
    ])
  })

  it('prüft den Zusatz later dort, wo er erscheint: mit dem letzten Wort seiner Zeile', () => {
    const d = valid()
    const group = (d.groups as { lines: Record<string, unknown>[] }[])[0]
    // 对不起 (Lektion 1) und 不好意思 (Lektion 2) teilen sich eine Zeile: Der Zusatz darf 老师 aus Lektion 2 nennen
    group.lines = [
      { words: ['对不起|dui4 bu5 qi3', '不好意思|bu4 hao3 yi4 si5'], text: 'Entschuldigung.', later: 'Leichter, auch zu 老师.', cue: 'Entschuldigung' },
      { words: ['好|hao3'], text: 'Gut.', cue: 'gut' },
    ]
    expect(checkWordUsage(FILE, d, ctx).problems).toEqual([])
    group.lines[0].text = 'Entschuldigung, auch zu 老师.'
    expect(checkWordUsage(FILE, d, ctx).problems).toEqual([
      `${FILE}: Karte 对不起: „老师“ in „Entschuldigung, auch zu 老师.…“ nutzt Wörter, die dort noch nicht gelernt sind`,
    ])
    group.lines[0].text = 'Entschuldigung.'
    group.lines[0].later = 'x'.repeat(140)
    group.lines[1].later = 'Auch gut.'
    expect(checkWordUsage(FILE, d, ctx).problems).toEqual([
      `${FILE}: Gruppe entschuldigung Zeile 1: text und later zusammen 156 Zeichen, höchstens 150`,
      `${FILE}: Gruppe entschuldigung Zeile 2: later nur in Zeilen mit mehreren Wörtern (Zusatz für das Wort, das später dazukommt)`,
    ])
  })

  it('prüft Form, Wörter und Längen', () => {
    const d = valid()
    d.level = 2
    d.extra = 1
    d.usage = { '对不起|dui4 bu5 qi3': 'Doppelt.', '水|shui3': 'Wasser.' }
    ;(d.groups as Record<string, unknown>[])[0].id = 'Groß'
    ;(d.groups as Record<string, unknown>[])[0].de = 'x'.repeat(40)
    ;(d.groups as { lines: unknown[] }[])[0].lines.push({ words: ['我|wo3'], text: 'x'.repeat(200), cue: 'ich' })
    const problems = checkWordUsage(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('level muss 1 sein')
    expect(problems).toContain('unbekanntes Feld „extra“')
    expect(problems).toContain('„水|shui3“ ist kein Wort')
    expect(problems).toContain('对不起 hat schon eine einzelne Gebrauchszeile')
    expect(problems).toContain('id in Kleinbuchstaben')
    expect(problems).toContain('de: 40 Zeichen')
    expect(problems).toContain('200 Zeichen, höchstens 150')
  })

  it('verlangt verschiedene erste Bedeutungen für Wörter verschiedener Zeilen', () => {
    const same = new Map(words)
    same.set('不好意思|bu4 hao3 yi4 si5', { s: '不好意思', n: 'bu4 hao3 yi4 si5', m: 'Entschuldigung! (echter Fehler); verlegen sein' })
    expect(checkWordUsage(FILE, valid(), { ...ctx, words: same }).problems).toEqual([
      `${FILE}: Gruppe entschuldigung: 不好意思 hat dieselbe erste Bedeutung „Entschuldigung! (echter Fehler)“ wie ein Wort aus Zeile 1; in word-meanings.json schärfen`,
    ])
  })

  it('verlangt je Zeile einen Kurzhinweis, der unterscheidet', () => {
    const d = valid()
    const lines = (d.groups as { lines: Record<string, unknown>[] }[])[0].lines
    delete lines[0].cue
    lines[1].cue = 'x'.repeat(41)
    expect(checkWordUsage(FILE, d, ctx).problems.join('\n')).toMatch(/Zeile 1: cue fehlt[\s\S]*Zeile 2: cue: 41 Zeichen, höchstens 40/)
    lines[0].cue = 'sorry wie 老师.'
    lines[1].cue = 'sorry wie 老师.'
    const problems = checkWordUsage(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('Zeile 1: cue ohne chinesische Zeichen')
    expect(problems).toContain('Zeile 1: cue ohne Punkt am Ende')
    expect(problems).toContain('Zeile 2: cue gleicht einer anderen Zeile der Gruppe')
  })

  it('verlangt Wörter, die der Lernpfad einführt', () => {
    const d = valid()
    const other = new Map(words)
    other.set('水|shui3', { s: '水', n: 'shui3', m: 'Wasser' })
    d.usage = { '水|shui3': 'Wasser.' }
    expect(checkWordUsage(FILE, d, { ...ctx, words: other }).problems).toEqual([`${FILE}: usage 水|shui3: 水 wird im Lernpfad bis HSK 1 nicht eingeführt`])
  })

  it('prüft die Fragen „Was passt besser?“', () => {
    const d = valid()
    const g = (d.groups as Record<string, unknown>[])[0]
    g.quiz = [{ text: 'Du hast etwas Schlimmes getan.', answer: '对不起|dui4 bu5 qi3', wrong: ['不好意思|bu4 hao3 yi4 si5'] }]
    expect(checkWordUsage(FILE, d, ctx).problems).toEqual([])
    g.quiz = [
      { text: 'Lage', answer: '我|wo3', wrong: [] },
      { text: 'Lage', answer: '对不起|dui4 bu5 qi3', wrong: ['对不起|dui4 bu5 qi3'], extra: 1 },
    ]
    const problems = checkWordUsage(FILE, d, ctx).problems.join('\n')
    expect(problems).toContain('Frage 1: answer „我|wo3“ ist kein Wort der Gruppe')
    expect(problems).toContain('Frage 1: wrong braucht mindestens ein Wort')
    expect(problems).toContain('Frage 2: Antworten doppelt')
    expect(problems).toContain('Frage 2: unbekanntes Feld „extra“')
  })

  it('meldet Fragen, die in keinem Einschub drankommen', () => {
    const d = valid()
    const q = { text: 'Lage', answer: '对不起|dui4 bu5 qi3', wrong: ['不好意思|bu4 hao3 yi4 si5'] }
    ;(d.groups as Record<string, unknown>[])[0].quiz = [q, q, q, { ...q, text: 'Vierte Lage' }]
    expect(checkWordUsage(FILE, d, ctx).problems).toEqual([`${FILE}: Gruppe entschuldigung Frage 4: kommt in keinem Einschub dran (je Einschub höchstens drei, die mit dem neuen Wort zuerst)`])
  })
})

describe('checkUsageAcrossLevels', () => {
  const H1 = 'content/hsk1/word-usage.json'
  const H2 = 'content/hsk2/word-usage.json'
  const group = (id: string) => ({ id, de: 'x', lines: [] })

  it('lässt verschiedene IDs, Zeilen und gleiche Übersetzungen durch', () => {
    const { problems } = checkUsageAcrossLevels([
      { file: H1, data: { groups: [group('entschuldigung')], usage: { '谢谢|xie4 xie5': 'a' }, examples: { '谢谢你。': 'Danke dir.' } } },
      { file: H2, data: { groups: [group('helfen')], usage: { '帮助|bang1 zhu4': 'b' }, examples: { '谢谢你。': 'Danke dir.' } } },
    ])
    expect(problems).toEqual([])
  })

  it('meldet eine Gruppen-ID in zwei Stufen', () => {
    const { problems } = checkUsageAcrossLevels([
      { file: H1, data: { groups: [group('oft')] } },
      { file: H2, data: { groups: [group('oft')] } },
    ])
    expect(problems).toEqual([`${H2}: Gruppe oft steht schon in ${H1}`])
  })

  it('meldet eine Gebrauchszeile in zwei Stufen', () => {
    const { problems } = checkUsageAcrossLevels([
      { file: H1, data: { usage: { '好|hao3': 'a' } } },
      { file: H2, data: { usage: { '好|hao3': 'b' } } },
    ])
    expect(problems).toEqual([`${H2}: Gebrauchszeile für 好|hao3 steht schon in ${H1}`])
  })

  it('meldet einen Beispielsatz mit anderer Übersetzung', () => {
    const { problems } = checkUsageAcrossLevels([
      { file: H1, data: { examples: { '我很好。': 'Mir geht es gut.' } } },
      { file: H2, data: { examples: { '我很好。': 'Ich bin gut.' } } },
    ])
    expect(problems).toEqual([`${H2}: Beispielsatz 我很好。 ist in ${H1} anders übersetzt („Mir geht es gut.“)`])
  })
})
