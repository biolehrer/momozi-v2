import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types'
import { checkExamFile, type ExamRulesContext } from './exam-rules'

const TODAY = '2026-12-01'
const R = { by: 'Claude', date: TODAY }
const KEYS = ['好|hao3', '本|ben3', '喝|he1', '叫|jiao4', '呢|ne5', '太|tai4', '在|zai4', '我|wo3', '王|wang2', '没|mei2']
const words = new Map(KEYS.map((k) => [k, { s: k.split('|')[0], n: k.split('|')[1] } as Word]))

/** Zeile mit eigenem Text (die Antworten einer Aufgabe müssen verschieden lauten) */
const line = (id: string, zh = id, w: string[] = ['好|hao3']) => ({ id, zh, words: w, spoken: 'hao3', de: 'gut' })
const heard = (id: string, voice = 'f', zh = id) => ({ ...line(id, zh), voice })
const three = (id: string) => ['a', 'b', 'c'].map((c) => line(`${id}${c}`))
const five = <T>(make: (n: number) => T) => Array.from({ length: 5 }, (_, i) => make(i + 1))
const GAP = ['本|ben3', '喝|he1', '叫|jiao4', '呢|ne5', '太|tai4', '在|zai4']

const six = (id: string) => 'abcdef'.split('').map((c) => line(`${id}-${c}`))

function valid() {
  return {
    level: 1,
    hearWord: [
      {
        id: 'h1-pt-hb1',
        example: { ask: heard('h1-pt-hb1-0'), options: three('h1-pt-hb1-0'), answer: 2 },
        items: five((i) => ({ ask: heard(`h1-pt-hb1-${i}`), options: three(`h1-pt-hb1-${i}`), answer: i % 3 })),
        reviewed: R,
      },
    ],
    hearReply: [
      {
        id: 'h1-pt-ha1',
        example: { ask: heard('h1-pt-ha1-0'), options: three('h1-pt-ha1-0'), answer: 0 },
        items: five((i) => ({ ask: heard(`h1-pt-ha1-${i}`), options: three(`h1-pt-ha1-${i}`), answer: 1 })),
        reviewed: R,
      },
    ],
    hearMatch: [
      {
        id: 'h1-pt-hd1',
        options: six('h1-pt-hd1'),
        example: { lines: [heard('h1-pt-hd1-0-1'), heard('h1-pt-hd1-0-2', 'm')], answer: 0 },
        items: five((i) => ({ lines: [heard(`h1-pt-hd1-${i}-1`, 'm'), heard(`h1-pt-hd1-${i}-2`)], answer: i })),
        reviewed: R,
      },
    ],
    hearQuestion: [
      {
        id: 'h1-pt-hf1',
        example: { say: heard('h1-pt-hf1-0'), ask: heard('h1-pt-hf1-0q', 'm', '问：好吗？'), options: three('h1-pt-hf1-0'), answer: 2 },
        items: five((i) => ({ say: heard(`h1-pt-hf1-${i}`), ask: heard(`h1-pt-hf1-${i}q`, 'm', '问：好吗？'), options: three(`h1-pt-hf1-${i}`), answer: 0 })),
        reviewed: R,
      },
    ],
    readMatch: [
      {
        id: 'h1-pt-lb1',
        options: six('h1-pt-lb1'),
        example: { line: line('h1-pt-lb1-0'), answer: 3 },
        items: [0, 1, 2, 4, 5].map((answer, i) => ({ line: line(`h1-pt-lb1-${i + 1}`), answer })),
        reviewed: R,
      },
    ],
    readReply: [
      {
        id: 'h1-pt-la1',
        options: 'abcdef'.split('').map((c) => line(`h1-pt-la1-${c}`)),
        example: { line: line('h1-pt-la1-0'), answer: 5 },
        items: five((i) => ({ line: line(`h1-pt-la1-${i}`), answer: i - 1 })),
        reviewed: R,
      },
    ],
    readGap: [
      {
        id: 'h1-pt-ll1',
        options: [...GAP],
        example: { line: line('h1-pt-ll1-0', 'x', ['我|wo3', '叫|jiao4']), gap: 1 },
        items: ['本|ben3', '喝|he1', '呢|ne5', '太|tai4', '在|zai4'].map((k, i) => ({ line: line(`h1-pt-ll1-${i + 1}`, 'x', ['我|wo3', k]), gap: 1 })),
        reviewed: R,
      },
    ],
    readText: [
      {
        id: 'h1-pt-lt1',
        example: { text: [line('h1-pt-lt1-0')], ask: line('h1-pt-lt1-0q'), options: three('h1-pt-lt1-0'), answer: 0 },
        items: five((i) => ({ text: [line(`h1-pt-lt1-${i}-1`), line(`h1-pt-lt1-${i}-2`)], ask: line(`h1-pt-lt1-${i}q`), options: three(`h1-pt-lt1-${i}`), answer: 2 })),
        reviewed: R,
      },
    ],
  }
}

const ctx: ExamRulesContext = {
  checkLine: (o, fields) => Object.keys(o).filter((k) => !fields.includes(k)).map((k) => `Feld ${k}`),
  words,
  allowed: (k) => k !== '没|mei2',
  written: (ch) => ch !== '没',
  takenBy: (id) => (id === 'h1-l01-s01' ? 'content/hsk1/sentences.json' : undefined),
  today: TODAY,
}
const check = (d: unknown) => checkExamFile(d, 1, ctx)
/** gültigen Abschlusstest ändern und prüfen */
const changed = (edit: (d: ReturnType<typeof valid>) => void) => {
  const d = valid()
  edit(d)
  return check(d).problems
}

describe('Abschlusstest: Prüfregeln', () => {
  it('ein gültiger Abschlusstest besteht, mit allen Zeilen-IDs und Wörtern', () => {
    const r = check(valid())
    expect(r.problems).toEqual([])
    expect(r.notes).toEqual([])
    expect(r.sets).toBe(8)
    expect(r.lineIds).toContain('h1-pt-hb1-3c')
    expect(r.lineIds).toContain('h1-pt-lb1-f')
    expect(r.lineIds).toContain('h1-pt-hd1-5-2')
    expect(r.lineIds).toContain('h1-pt-hf1-3q')
    expect(r.lineIds).toContain('h1-pt-la1-f')
    expect(new Set(r.lineIds).size).toBe(r.lineIds.length)
    expect([...r.words].sort()).toEqual(['好|hao3', '我|wo3', ...GAP].sort())
  })

  it('Aufbau: Stufe, alle Formen, fünf Aufgaben, Prüfvermerk', () => {
    expect(check([]).problems).toHaveLength(1)
    expect(checkExamFile(valid(), 2, ctx).problems.some((p) => p.includes('level 1 passt nicht'))).toBe(true)
    expect(changed((d) => (d.readGap = []))).toEqual(['readGap: mindestens ein Satz (Beispiel und 5 Aufgaben)'])
    expect(changed((d) => delete (d as Partial<typeof d>).hearMatch)).toEqual(['hearMatch: mindestens ein Satz (Beispiel und 5 Aufgaben)'])
    expect(changed((d) => d.readText[0].items.pop())).toContain('readText h1-pt-lt1: genau 5 Aufgaben (items), nicht 4')
    const d = valid()
    delete (d.hearReply[0] as { reviewed?: unknown }).reviewed
    expect(check(d).notes).toEqual(['hearReply h1-pt-ha1: ohne Prüfvermerk, erscheint nicht in der App'])
    expect(changed((d) => ((d as Record<string, unknown>).extra = 1))).toContain('unbekanntes Feld „extra“')
  })

  it('IDs: Präfix der Stufe und eindeutig, auch gegenüber Sätzen', () => {
    expect(changed((d) => (d.hearReply[0].id = 'h2-pt-ha1')).some((p) => p.includes('beginnt nicht mit „h1-pt-“'))).toBe(true)
    expect(changed((d) => (d.readText[0].items[1].ask.id = 'h1-pt-lt1-1q')).some((p) => p.includes('id schon vergeben'))).toBe(true)
    expect(changed((d) => (d.hearReply[0].items[0].ask.id = 'h1-l01-s01')).some((p) => p.includes('schon vergeben (content/hsk1/sentences.json)'))).toBe(true)
  })

  it('Wortschatz: nur erlaubte Wörter (bis zum Test gelernt, dazu Namen, Orte, Sprachen)', () => {
    const p = changed((d) => (d.readText[0].items[0].ask.words = ['没|mei2']))
    expect(p).toEqual(['readText h1-pt-lt1 items[0] ask h1-pt-lt1-1q: Wort „没|mei2“ ist bis zum Abschlusstest nicht gelernt (erlaubt sind dazu nur Namen, Orte und Sprachen)'])
  })

  it('Hören: Stimme je Zeile, in Teil 4 „问：“ und eine andere Stimme für die Frage', () => {
    expect(changed((d) => delete (d.hearReply[0].items[0].ask as { voice?: string }).voice).some((p) => p.includes('voice fehlt'))).toBe(true)
    expect(changed((d) => ((d.readReply[0].example.line as Record<string, unknown>).voice = 'f')).some((p) => p.includes('Feld voice'))).toBe(true)
    expect(changed((d) => (d.hearQuestion[0].items[2].ask.zh = '好吗？')).some((p) => p.includes('„问：“'))).toBe(true)
    expect(changed((d) => (d.hearQuestion[0].items[2].ask.voice = 'f')).some((p) => p.includes('verschiedene Stimmen'))).toBe(true)
  })

  it('drei verschiedene Antworten und eine gültige Lösung', () => {
    expect(changed((d) => d.hearReply[0].items[0].options.pop()).some((p) => p.includes('genau 3 Antworten'))).toBe(true)
    expect(changed((d) => (d.readText[0].items[0].options[1].zh = d.readText[0].items[0].options[0].zh)).some((p) => p.includes('zwei Antworten lauten gleich'))).toBe(true)
    expect(changed((d) => (d.hearQuestion[0].items[0].answer = 3)).some((p) => p.includes('answer muss'))).toBe(true)
  })

  it('Hören 1: drei verschiedene Wörter je Aufgabe, nur gelernte, und eine gültige Lösung', () => {
    expect(changed((d) => d.hearWord[0].items[0].options.pop())).toContain('hearWord h1-pt-hb1 items[0]: genau 3 Antworten (options), nicht 2')
    expect(changed((d) => (d.hearWord[0].items[0].options[1].zh = d.hearWord[0].items[0].options[0].zh))).toContain(
      'hearWord h1-pt-hb1 items[0]: zwei Antworten lauten gleich',
    )
    expect(changed((d) => (d.hearWord[0].example.options[0].words = ['没|mei2'])).some((p) => p.includes('„没|mei2“ ist bis zum Abschlusstest nicht gelernt'))).toBe(true)
    expect(changed((d) => (d.hearWord[0].items[4].answer = 3)).some((p) => p.includes('answer muss die Stelle der richtigen Antwort'))).toBe(true)
    expect(changed((d) => delete (d.hearWord[0].items[0].ask as { voice?: string }).voice).some((p) => p.includes('voice fehlt'))).toBe(true)
    expect(changed((d) => ((d.hearWord[0].items[0].options[0] as Record<string, unknown>).voice = 'f')).some((p) => p.includes('Feld voice'))).toBe(true)
  })

  it('Hören 3: Gespräche aus zwei Zeilen in zwei Stimmen, jedes der sechs Wörter passt einmal', () => {
    expect(changed((d) => d.hearMatch[0].items[1].lines.pop())).toContain('hearMatch h1-pt-hd1 items[1]: ein Gespräch hat 2 Zeilen (lines), nicht 1')
    expect(changed((d) => (d.hearMatch[0].items[1].lines[1].voice = 'm'))).toContain(
      'hearMatch h1-pt-hd1 items[1]: Die zwei Zeilen eines Gesprächs sprechen verschiedene Stimmen',
    )
    expect(changed((d) => (d.hearMatch[0].items[0].answer = 0)).some((p) => p.includes('passt zu genau einer Aufgabe'))).toBe(true)
    expect(changed((d) => (d.hearMatch[0].items[0].answer = 6)).some((p) => p.includes('(0 bis 5)'))).toBe(true)
    expect(changed((d) => d.hearMatch[0].options.pop())).toContain('hearMatch h1-pt-hd1: genau 6 Wörter (options, A–F), nicht 5')
    expect(changed((d) => (d.hearMatch[0].options[2].zh = d.hearMatch[0].options[0].zh))).toContain('hearMatch h1-pt-hd1: zwei Wörter lauten gleich')
  })

  it('Lesen 1: Satz ohne Stimme, jedes der sechs Wörter passt einmal', () => {
    expect(changed((d) => (d.readMatch[0].items[2].answer = 3)).some((p) => p.includes('passt zu genau einer Aufgabe'))).toBe(true)
    expect(changed((d) => ((d.readMatch[0].example.line as Record<string, unknown>).voice = 'f')).some((p) => p.includes('Feld voice'))).toBe(true)
    expect(changed((d) => (d.readMatch[0].options[5].zh = d.readMatch[0].options[0].zh)).some((p) => p.includes('zwei Wörter lauten gleich'))).toBe(true)
    expect(changed((d) => (d.readMatch[0].options[1].id = 'h1-l01-s01')).some((p) => p.includes('id schon vergeben'))).toBe(true)
  })

  it('Lesen 1: Das Lösungswort steht nicht wörtlich im Satz, sonst genügt bloßes Abgleichen', () => {
    const named = (d: ReturnType<typeof valid>) => (d.readMatch[0].items[0].line.zh = `我叫${d.readMatch[0].options[0].zh}。`)
    expect(changed(named).some((p) => p.includes('items[0]: Das Lösungswort „h1-pt-lb1-a“ steht wörtlich im Satz'))).toBe(true)
    // ein anderes der sechs Wörter im Satz ist erlaubt (eine Falle wie in der Prüfung)
    expect(changed((d) => (d.readMatch[0].items[0].line.zh = `我叫${d.readMatch[0].options[1].zh}。`))).toEqual([])
  })

  it('Lesen Teil 2: jede der sechs Antworten passt zu genau einer Aufgabe', () => {
    expect(changed((d) => (d.readReply[0].items[0].answer = 5)).some((p) => p.includes('genau einer Aufgabe'))).toBe(true)
    expect(changed((d) => (d.readReply[0].items[0].answer = 6)).some((p) => p.includes('(0 bis 5)'))).toBe(true)
    expect(changed((d) => d.readReply[0].options.pop()).some((p) => p.includes('genau 6 Antworten'))).toBe(true)
  })

  it('Lesen Teil 3: sechs Wörter, jedes füllt genau eine Lücke, die nur einmal im Satz steht', () => {
    expect(changed((d) => (d.readGap[0].items[0].line.words = ['我|wo3', '喝|he1']))).toContain(
      'readGap h1-pt-ll1: Jedes der 6 Wörter füllt genau eine Lücke (eine davon im Beispiel)',
    )
    expect(changed((d) => (d.readGap[0].items[0].line.words = ['我|wo3', '好|hao3']))).toContain(
      'readGap h1-pt-ll1: Das Lückenwort jeder Aufgabe muss eines der 6 Wörter in options sein',
    )
    expect(changed((d) => (d.readGap[0].items[0].line.words = ['本|ben3', '本|ben3'])).some((p) => p.includes('mehrmals im Satz'))).toBe(true)
    expect(changed((d) => (d.readGap[0].items[0].gap = 2)).some((p) => p.includes('gap muss'))).toBe(true)
    expect(changed((d) => (d.readGap[0].options[5] = '没|mei2')).some((p) => p.includes('Wort „没|mei2“ ist bis zum Abschlusstest nicht gelernt'))).toBe(true)
    expect(changed((d) => (d.readGap[0].options[5] = '猫|mao1')).some((p) => p.includes('in keiner Wortliste'))).toBe(true)
  })

  it('Lesen Teil 4: ein Text aus ein bis zwei Zeilen', () => {
    expect(changed((d) => (d.readText[0].items[0].text = [])).some((p) => p.includes('text hat 1 bis 2 Zeilen, nicht 0'))).toBe(true)
    expect(
      changed((d) => d.readText[0].items[0].text.push(line('h1-pt-lt1-1-3'))).some((p) => p.includes('text hat 1 bis 2 Zeilen, nicht 3')),
    ).toBe(true)
  })
})

/** HSK 2: aus dem gültigen HSK-1-Test umbenannt, ohne Hören 2 und 4 (gibt es in HSK 2 nicht), dazu die neuen Formen */
function valid2() {
  const one = valid()
  const re = (v: unknown) => JSON.parse(JSON.stringify(v).replaceAll('h1-pt-', 'h2-pt-'))
  const twice = <T extends { id: string }>(list: T[]): T[] =>
    re([...list, ...(JSON.parse(JSON.stringify(list).replaceAll(list[0].id, `${list[0].id}x`)) as T[])])
  const talk = (id: string) => ({
    id,
    example: { lines: [heard(`${id}-0l1`), heard(`${id}-0l2`, 'm')], ask: heard(`${id}-0q`, 'f', '问：好吗？'), options: three(`${id}-0`), answer: 0 },
    items: five((i) => ({
      lines: [heard(`${id}-${i}l1`), heard(`${id}-${i}l2`, 'm')],
      ask: heard(`${id}-${i}q`, 'm', '问：好吗？'),
      options: three(`${id}-${i}`),
      answer: 1,
    })),
    reviewed: R,
  })
  return {
    level: 2,
    hearWord: re(one.hearWord),
    hearMatch: twice(one.hearMatch),
    hearTalk: [talk('h2-pt-hc1'), talk('h2-pt-hc2')],
    readMatch: re(one.readMatch),
    readGap: re(one.readGap),
    readReply: twice(one.readReply),
    readText: re(one.readText),
    // Beispiel 十 (E): 什 aus 亻 und 十; die Aufgaben nehmen die übrigen Bausteine (hier nur zum Aufbau)
    writePart: [
      {
        id: 'h2-pt-sa1',
        options: ['女', '口', '木', '日', '十', '月'],
        example: { word: '好|hao3', char: 0, shown: '子', place: 'left', answer: 4 },
        items: [0, 1, 2, 3, 5].map((answer) => ({ word: '我|wo3', char: 0, shown: '手', answer })),
        reviewed: R,
      },
    ],
    writeChar: [
      {
        id: 'h2-pt-sb1',
        example: { line: line('h2-pt-sb1-0', '我喝', ['我|wo3', '喝|he1']), gap: 1 },
        items: five((i) => ({ line: line(`h2-pt-sb1-${i}`, '好', ['好|hao3']), gap: 0, char: 0 })),
        reviewed: R,
      },
    ],
  }
}
const changed2 = (edit: (d: ReturnType<typeof valid2>) => void) => {
  const d = valid2()
  edit(d)
  return checkExamFile(d, 2, ctx).problems
}

describe('Abschlusstest HSK 2: Prüfregeln', () => {
  it('ein gültiger Test besteht, mit zwei Sätzen für Teile mit zehn Aufgaben', () => {
    const r = checkExamFile(valid2(), 2, ctx)
    expect(r.problems).toEqual([])
    expect(r.sets).toBe(12)
  })

  it('genau die Formen der Stufe; zwei Sätze, wo der Teil zwei Blöcke hat', () => {
    expect(changed2((d) => Object.assign(d, { hearReply: [] }))).toContain('Form „hearReply“ gehört nicht zum Abschlusstest von HSK 2')
    expect(changed2((d) => d.hearTalk.pop()).some((p) => p.startsWith('hearTalk: mindestens 2 Sätze'))).toBe(true)
    expect(checkExamFile({ ...valid(), writeChar: [] }, 1, ctx).problems).toContain('Form „writeChar“ gehört nicht zum Abschlusstest von HSK 1')
    expect(checkExamFile(valid2(), 7, ctx).problems[0]).toContain('HSK 7 hat noch keinen Aufbau')
  })

  it('Gespräch und Frage: zwei Stimmen, Frage mit „问：“, drei Antworten', () => {
    expect(changed2((d) => (d.hearTalk[0].items[0].ask.zh = '好吗？')).some((p) => p.includes('mit „问：“'))).toBe(true)
    expect(changed2((d) => (d.hearTalk[0].items[0].lines[1].voice = 'f')).some((p) => p.includes('verschiedene Stimmen'))).toBe(true)
    expect(changed2((d) => d.hearTalk[0].items[0].options.pop()).some((p) => p.includes('genau 3 Antworten'))).toBe(true)
  })

  it('Zeichen ergänzen: sechs verschiedene Bausteine, jeder fehlt einmal; geschriebene Zeichen', () => {
    expect(changed2((d) => (d.writePart[0].items[0].answer = 4)).some((p) => p.includes('genau einer Aufgabe'))).toBe(true)
    expect(changed2((d) => (d.writePart[0].options[0] = '女女')).some((p) => p.includes('je ein Zeichen'))).toBe(true)
    expect(changed2((d) => (d.writePart[0].options[0] = '口')).some((p) => p.includes('zwei Bausteine sind gleich'))).toBe(true)
    expect(changed2((d) => (d.writePart[0].items[0].char = 1)).some((p) => p.includes('char muss'))).toBe(true)
    expect(changed2((d) => (d.writePart[0].items[0].word = '没|mei2')).some((p) => p.includes('nicht gelernt'))).toBe(true)
    expect(changed2((d) => (d.writePart[0].items[0].word = '猫|mao1')).some((p) => p.includes('in keiner Wortliste'))).toBe(true)
    expect(changed2((d) => Object.assign(d.writePart[0].items[0], { place: 'mitte' })).some((p) => p.includes('place ist'))).toBe(true)
  })

  it('Zeichen ergänzen: nur Bausteine des Kurses, in ihrer Form im Zeichen', () => {
    const d = valid2()
    const parts = new Set(['女', '口', '木', '日', '十', '月'])
    expect(checkExamFile(d, 2, { ...ctx, bausteine: parts }).problems.some((p) => p.includes('kommt im Kurs'))).toBe(false)
    d.writePart[0].options[5] = '足'
    const problems = checkExamFile(d, 2, { ...ctx, bausteine: new Set([...parts, '⻊']) }).problems
    expect(problems).toContain('writePart h2-pt-sa1: Baustein „足“ kommt im Kurs bis HSK 2 nicht vor (content/hskN/bausteine.json, Form wie im Zeichen)')
  })

  it('Zeichen schreiben: Lücke auf einem Zeichen, das man bis zum Test geschrieben hat', () => {
    expect(changed2((d) => (d.writeChar[0].items[0].gap = 1)).some((p) => p.includes('gap muss'))).toBe(true)
    expect(changed2((d) => (d.writeChar[0].items[0].char = 1)).some((p) => p.includes('char muss'))).toBe(true)
    const unwritten = changed2((d) => {
      d.writeChar[0].items[0].line.zh = '没'
      d.writeChar[0].items[0].line.words = ['没|mei2']
    })
    expect(unwritten.some((p) => p.includes('„没“ wird bis zum Abschlusstest nirgends geschrieben'))).toBe(true)
  })
})

describe('Abschlusstest HSK 3: Satz schreiben', () => {
  const sentence = (id: string, w = ['我|wo3', '在|zai4', '呢|ne5']) => ({ line: line(id, 'x', w), word: 1 })
  const file = (edit: (s: { id: string; example: ReturnType<typeof sentence>; items: Record<string, unknown>[]; reviewed: typeof R }) => void = () => {}) => {
    const s = { id: 'h3-pt-ws1', example: sentence('h3-pt-ws1-0'), items: five((i) => sentence(`h3-pt-ws1-${i}`) as Record<string, unknown>), reviewed: R }
    edit(s)
    return { level: 3, writeSentence: [s] }
  }
  /** nur die Befunde zu Satz schreiben (die übrigen Teile fehlen hier absichtlich) */
  const problems = (d: unknown, typeable = (k: string) => k !== '王|wang2') =>
    checkExamFile(d, 3, { ...ctx, typeable }).problems.filter((p) => p.startsWith('writeSentence'))

  it('ein gültiger Satz besteht, auch mit weiteren Fassungen', () => {
    expect(problems(file())).toEqual([])
    expect(problems(file((s) => (s.items[0].alt = [['在|zai4', '我|wo3', '呢|ne5']])))).toEqual([])
  })

  it('drei bis zwölf Wörter, das Wort im Satz, alles tippbar', () => {
    expect(problems(file((s) => (s.items[0] = sentence('h3-pt-ws1-1', ['我|wo3', '在|zai4']))))[0]).toContain('3 bis 12 Wörter, nicht 2')
    expect(problems(file((s) => (s.items[1].word = 3)))[0]).toContain('word muss')
    expect(problems(file((s) => (s.items[2] = sentence('h3-pt-ws1-3', ['我|wo3', '叫|jiao4', '王|wang2'])))))
      .toEqual(['writeSentence h3-pt-ws1 items[2]: „王|wang2“ lässt sich mit der Pinyin-Tastatur nicht tippen (nur Zeichen aus den HSK-Listen)'])
  })

  it('weitere Fassungen: bekannte, gelernte, tippbare Wörter, keine Wiederholung', () => {
    const alt = (a: unknown) => problems(file((s) => (s.items[0].alt = a)))
    expect(alt([['我|wo3', '在|zai4', '呢|ne5']])[0]).toContain('wiederholt den Satz')
    expect(alt([['在|zai4', '我|wo3'], ['在|zai4', '我|wo3']])[0]).toContain('wiederholt den Satz oder eine andere Fassung')
    expect(alt([['在|zai4', '猫|mao1']])[0]).toContain('eine Liste von Wortschlüsseln')
    expect(alt([['在|zai4', '没|mei2']])[0]).toContain('„没|mei2“ ist bis zum Abschlusstest nicht gelernt')
    expect(alt([['在|zai4', '王|wang2']])[0]).toContain('lässt sich mit der Pinyin-Tastatur nicht tippen')
    expect(alt('我在呢')[0]).toContain('eine Liste von Wortschlüsseln')
  })
})

describe('Abschlusstest HSK 4: neue Formen', () => {
  const four = (id: string) => ['a', 'b', 'c', 'd'].map((c) => line(`${id}${c}`))
  /** nur die Befunde einer Form (die übrigen Teile fehlen hier absichtlich) */
  const only = (form: string, d: unknown, extra: Partial<ExamRulesContext> = {}) =>
    checkExamFile(d, 4, { ...ctx, ...extra }).problems.filter((p) => p.startsWith(form))

  describe('Hören 2: zehn kurze Texte, dann vier längere mit je zwei Fragen', () => {
    const q = (id: string, say: boolean, voice = 'f') => ({
      ...(say ? { say: heard(`${id}s`, voice) } : {}),
      ask: heard(`${id}q`, voice === 'f' ? 'm' : 'f', '问：好吗？'),
      options: four(id),
      answer: 3,
    })
    const sets = (edit: (b2: { items: Record<string, unknown>[] }) => void = () => {}) => {
      const b1 = { id: 'h4-pt-hq1', example: q('h4-pt-hq1-0', true), items: Array.from({ length: 10 }, (_, i) => q(`h4-pt-hq1-${i + 1}`, true)), reviewed: R }
      const b2 = {
        id: 'h4-pt-hq2',
        block: 2,
        example: q('h4-pt-hq2-0', true),
        items: Array.from({ length: 8 }, (_, i) => q(`h4-pt-hq2-${i + 1}`, i % 2 === 0)) as Record<string, unknown>[],
        reviewed: R,
      }
      edit(b2)
      return { level: 4, hearQuestion: [b1, b2] }
    }

    it('gültig: zweite Frage ohne eigenen Text, vier Antworten', () => {
      expect(only('hearQuestion', sets())).toEqual([])
    })

    it('je Text genau zwei Fragen, nur im zweiten Block ohne Text', () => {
      expect(only('hearQuestion', sets((b) => delete b.items[2].say))).toContain(
        'hearQuestion h4-pt-hq2 items[2]: say fehlt (zu jedem Text genau zwei Fragen, die erste mit dem Text)',
      )
      expect(only('hearQuestion', sets((b) => (b.items[1].say = heard('h4-pt-hq2-2s'))))).toContain(
        'hearQuestion h4-pt-hq2 items[1]: zweite Frage zum Text davor, ohne eigenen say',
      )
      const d = sets()
      delete (d.hearQuestion[0].items[3] as Record<string, unknown>).say
      expect(only('hearQuestion', d).some((p) => p.includes('h4-pt-hq1 items[3] say: keine Zeile'))).toBe(true)
    })

    it('vier Antworten statt drei', () => {
      expect(only('hearQuestion', sets((b) => (b.items[0].options = three('x'))))).toContain('hearQuestion h4-pt-hq2 items[0]: genau 4 Antworten (options), nicht 3')
    })
  })

  describe('Lesen 3: Satzteile in den Text', () => {
    const fill = (edit: (s: Record<string, any>) => void = () => {}) => {
      const s: Record<string, any> = {
        id: 'h4-pt-lf1',
        text: [line('h4-pt-lf1-t1'), line('h4-pt-lf1-t2'), line('h4-pt-lf1-t3')],
        options: [line('h4-pt-lf1-oa'), line('h4-pt-lf1-ob'), line('h4-pt-lf1-oc')],
        items: [
          { at: 1, answer: 2 },
          { at: 2, answer: 0 },
          { at: 3, answer: 1 },
        ],
        reviewed: R,
      }
      edit(s)
      return { level: 4, readFill: [s] }
    }
    const problems = (d: unknown) => only('readFill', d).filter((p) => !p.includes('Block 2'))

    it('gültig: drei Lücken, drei Satzteile, kein Beispiel', () => {
      expect(problems(fill())).toEqual([])
    })

    it('jeder Satzteil passt in genau eine Lücke, gemischt', () => {
      expect(problems(fill((s) => (s.items[1].answer = 2)))).toContain('readFill h4-pt-lf1: Jede der 3 Wahlen (A–C) passt zu genau einer Aufgabe')
      expect(problems(fill((s) => s.items.forEach((it: { answer: number }, j: number) => (it.answer = j))))).toContain(
        'readFill h4-pt-lf1: Die Lösungen stehen der Reihe nach (A, B, C …); die Satzteile mischen',
      )
      expect(problems(fill((s) => s.options.pop()))).toContain('readFill h4-pt-lf1: genau 3 Satzteile (options), so viele wie Lücken, nicht 2')
    })

    it('Lücken an aufsteigenden Stellen im Text, nie zwei direkt hintereinander', () => {
      expect(problems(fill((s) => (s.items[2].at = 2)))).toContain('readFill h4-pt-lf1 items[2]: Die Lücken stehen in Reihenfolge, mit Text dazwischen (at steigt)')
      expect(problems(fill((s) => (s.items[2].at = 4)))[0]).toContain('at muss eine Stelle im Text sein (0 bis 3')
      expect(problems(fill((s) => (s.example = s.items[0])))).toContain('readFill h4-pt-lf1: unbekanntes Feld „example“')
    })
  })

  describe('Schreiben 2: kurzen Text tippen', () => {
    // 好我在呢 hat 4 Zeichen; zwanzig Sätze à vier wären zu viele, darum längere Zeilen
    const long = (id: string) => ({ line: line(id, '我在呢好我在呢好我在呢好我在呢好我在呢好', ['我|wo3', '在|zai4', '呢|ne5', '好|hao3']) })
    const text = (edit: (it: Record<string, any>) => void = () => {}) => {
      const it: Record<string, any> = { topic: 'Mein Wochenende', lines: [1, 2, 3, 4].map((k) => long(`h4-pt-wt1-${k}`)) }
      edit(it)
      return { level: 4, writeText: [{ id: 'h4-pt-wt1', items: [it], reviewed: R }] }
    }
    const problems = (d: unknown) => only('writeText', d, { typeable: (k) => k !== '王|wang2' })

    it('gültig: Thema, vier Sätze, zusammen 80 Zeichen', () => {
      expect(problems(text())).toEqual([])
    })

    it('vier oder fünf Sätze, mindestens 80 Zeichen, jeder tippbar', () => {
      expect(problems(text((it) => it.lines.pop()))).toEqual([
        'writeText h4-pt-wt1 items[0]: 4 bis 5 Sätze (lines), nicht 3',
        'writeText h4-pt-wt1 items[0]: zusammen 60 Zeichen, mindestens 80 wie der Aufsatz der Prüfung',
      ])
      expect(problems(text((it) => (it.lines[0] = { line: line('h4-pt-wt1-1', '我在呢好', ['我|wo3', '王|wang2', '好|hao3']) }))).join('\n')).toContain(
        '„王|wang2“ lässt sich mit der Pinyin-Tastatur nicht tippen',
      )
      expect(problems(text((it) => delete it.topic))).toContain('writeText h4-pt-wt1 items[0]: topic fehlt (das Thema, deutsch)')
      expect(problems(text((it) => (it.lines[1].alt = [['我|wo3', '在|zai4', '呢|ne5', '好|hao3']])))[0]).toContain('wiederholt den Satz')
    })
  })
})

describe('Abschlusstest HSK 5: neue Formen', () => {
  const four = (id: string) => ['a', 'b', 'c', 'd'].map((c) => line(`${id}${c}`))
  const only = (form: string, d: unknown, extra: Partial<ExamRulesContext> = {}) =>
    checkExamFile(d, 5, { ...ctx, ...extra }).problems.filter((p) => p.startsWith(form))

  describe('Hören 1: kurze Gespräche, dann längere mit zwei oder drei Fragen', () => {
    const talk = (id: string, n: number) => Array.from({ length: n }, (_, k) => heard(`${id}l${k}`, k % 2 ? 'm' : 'f'))
    const q = (id: string, lines: number) => ({
      ...(lines ? { lines: talk(id, lines) } : {}),
      ask: heard(`${id}q`, 'm', '问：好吗？'),
      options: four(id),
      answer: 1,
    })
    // zweiter Block: 3 + 2 + 2 + 2 Fragen
    const OWN = [true, false, false, true, false, true, false, true, false]
    const sets = (edit: (b2: { items: Record<string, unknown>[] }) => void = () => {}) => {
      const b1 = { id: 'h5-pt-ht1', example: q('h5-pt-ht1-0', 4), items: Array.from({ length: 10 }, (_, i) => q(`h5-pt-ht1-${i + 1}`, 4)), reviewed: R }
      const b2 = {
        id: 'h5-pt-ht2',
        block: 2,
        example: q('h5-pt-ht2-0', 6),
        items: OWN.map((own, i) => q(`h5-pt-ht2-${i + 1}`, own ? 6 : 0)) as Record<string, unknown>[],
        reviewed: R,
      }
      edit(b2)
      return { level: 5, hearTalk: [b1, b2] }
    }

    it('gültig: Gruppen aus zwei oder drei Fragen, weitere ohne eigenes Gespräch', () => {
      expect(only('hearTalk', sets())).toEqual([])
    })

    it('höchstens drei Fragen je Gespräch, das längere Gespräch fünf bis zehn Zeilen', () => {
      expect(only('hearTalk', sets((b) => delete b.items[3].lines))).toContain(
        'hearTalk h5-pt-ht2 items[0]: zu diesem Text 5 Fragen, erlaubt sind 2 bis 3 (weitere Fragen ohne eigenen lines)',
      )
      expect(only('hearTalk', sets((b) => ((b.items[0] as { lines: unknown[] }).lines = talk('h5-pt-ht2-1x', 4)))).join('\n')).toContain(
        'ein Gespräch hat 5 bis 10 Zeilen (lines), nicht 4',
      )
    })
  })

  describe('Lesen 1: Lückentext mit eigenen Wahlen je Lücke', () => {
    const cloze = (edit: (s: Record<string, any>) => void = () => {}) => {
      const s: Record<string, any> = {
        id: 'h5-pt-lc1',
        text: [line('h5-pt-lc1-t1'), line('h5-pt-lc1-t2'), line('h5-pt-lc1-t3')],
        items: [1, 2, 3].map((at, j) => ({ at, options: four(`h5-pt-lc1-${at}`), answer: j })),
        reviewed: R,
      }
      edit(s)
      return { level: 5, readCloze: [s] }
    }
    const problems = (d: unknown) => only('readCloze', d).filter((p) => !p.startsWith('readCloze: mindestens'))

    it('gültig: drei Lücken mit je vier Wahlen, kein Beispiel', () => {
      expect(problems(cloze())).toEqual([])
    })

    it('vier verschiedene Wahlen je Lücke, gemischte Lösungen, Lücken in Reihenfolge', () => {
      expect(problems(cloze((s) => s.items[0].options.pop()))).toContain('readCloze h5-pt-lc1 items[0]: genau 4 Antworten (options), nicht 3')
      expect(problems(cloze((s) => s.items.forEach((it: { answer: number }) => (it.answer = 2))))).toContain(
        'readCloze h5-pt-lc1: Alle Lücken haben denselben Lösungsbuchstaben; die Wahlen mischen',
      )
      expect(problems(cloze((s) => (s.items[2].at = 2)))).toContain('readCloze h5-pt-lc1 items[2]: Die Lücken stehen in Reihenfolge, mit Text dazwischen (at steigt)')
    })
  })

  describe('Lesen 2: Absätze ordnen', () => {
    const order = (edit: (s: Record<string, any>) => void = () => {}) => {
      const s: Record<string, any> = {
        id: 'h5-pt-lo1',
        paras: [0, 1, 2, 3, 4].map((j) => [line(`h5-pt-lo1-${j}a`), line(`h5-pt-lo1-${j}b`)]),
        items: [1, 0, 4, 3, 2].map((answer) => ({ answer })),
        reviewed: R,
      }
      edit(s)
      return { level: 5, readOrder: [s, { ...s, id: 'h5-pt-lo2', paras: s.paras.map((p: { id: string }[]) => p.map((l) => ({ ...l, id: l.id.replace('lo1', 'lo2') }))) }] }
    }
    const problems = (d: unknown) => only('readOrder', d).filter((p) => p.includes('lo1'))

    it('gültig: fünf Absätze, jeder an genau einer Stelle', () => {
      expect(only('readOrder', order())).toEqual([])
    })

    it('jeder Absatz genau einmal, nicht schon geordnet, fünf Absätze', () => {
      expect(problems(order((s) => (s.items[1].answer = 1)))).toContain('readOrder h5-pt-lo1: Jede der 5 Wahlen (A–E) passt zu genau einer Aufgabe')
      expect(problems(order((s) => s.items.forEach((it: { answer: number }, j: number) => (it.answer = j))))).toContain(
        'readOrder h5-pt-lo1: Die Absätze stehen schon in der richtigen Reihenfolge da; sie mischen',
      )
      expect(problems(order((s) => s.paras[0].push(...[1, 2, 3].map((k) => line(`h5-pt-lo1-0x${k}`))))).join('\n')).toContain('paras[0]: 1 bis 4 Zeilen, nicht 5')
    })
  })

  describe('Lesen 3: lange Texte mit drei oder vier Fragen', () => {
    const q = (id: string, text: boolean) => ({ ...(text ? { text: [line(`${id}t1`), line(`${id}t2`)] } : {}), ask: line(`${id}q`), options: four(id), answer: 0 })
    const set = (id: string, own: boolean[], block?: number) => ({
      id,
      ...(block ? { block } : {}),
      example: q(`${id}-0`, true),
      items: own.map((o, i) => q(`${id}-${i + 1}`, o)),
      reviewed: R,
    })
    it('Gruppen aus drei oder vier Fragen; zwei Fragen sind zu wenig', () => {
      const ok = { level: 5, readText: [set('h5-pt-lt1', [true, false, false, true, false, false, false]), set('h5-pt-lt2', [true, false, false, false, true, false, false, false])] }
      expect(only('readText', ok)).toEqual([])
      const bad = { level: 5, readText: [set('h5-pt-lt1', [true, false, true, false, false, false, false])] }
      expect(only('readText', bad)).toContain('readText h5-pt-lt1 items[0]: zu diesem Text 2 Fragen, erlaubt sind 3 bis 4 (weitere Fragen ohne eigenen text)')
    })
  })

  describe('Schreiben: Geschichte und Aufsatz in zwei Blöcken', () => {
    // zwanzig Zeichen je Satz
    const long = (id: string) => ({ line: line(id, '我在呢好我在呢好我在呢好我在呢好我在呢好', ['我|wo3', '在|zai4', '呢|ne5', '好|hao3']) })
    const text = (id: string, n: number, block: number) => ({
      id,
      block,
      items: [{ topic: 'Ein Ausflug', lines: Array.from({ length: n }, (_, k) => long(`${id}-${k + 1}`)) }],
      reviewed: R,
    })
    const problems = (d: unknown) => only('writeText', d, { typeable: (k) => k !== '王|wang2' })

    it('Block 1 sechs bis acht Sätze (100 Zeichen), Block 2 zehn bis vierzehn (200 Zeichen)', () => {
      expect(problems({ level: 5, writeText: [text('h5-pt-wt1', 6, 1), text('h5-pt-wt2', 10, 2)] })).toEqual([])
      expect(problems({ level: 5, writeText: [text('h5-pt-wt1', 5, 1), text('h5-pt-wt2', 9, 2)] })).toEqual([
        'writeText h5-pt-wt1 items[0]: 6 bis 8 Sätze (lines), nicht 5',
        'writeText h5-pt-wt2 items[0]: 10 bis 14 Sätze (lines), nicht 9',
        'writeText h5-pt-wt2 items[0]: zusammen 180 Zeichen, mindestens 200 wie der Aufsatz der Prüfung',
      ])
    })
  })
})

describe('Zwischentest nach Teil 1 (Sätze mit teil 1)', () => {
  /** gültiger Test, alle Sätze für den Zwischentest */
  const mid = () => {
    const d = valid() as Record<string, unknown>
    for (const v of Object.values(d)) if (Array.isArray(v)) for (const s of v) s.teil = 1
    return d
  }

  it('prüft die Sätze mit teil 1 als eigenen Test, der Abschlusstest nimmt sie nicht', () => {
    expect(checkExamFile(mid(), 1, { ...ctx, teil: 1 }).problems).toEqual([])
    expect(checkExamFile(mid(), 1, ctx).problems).toContain('hearWord: mindestens ein Satz (Beispiel und 5 Aufgaben)')
    expect(check(valid()).problems).toEqual([])
    expect(checkExamFile(valid(), 1, { ...ctx, teil: 1 }).problems).toContain('Zwischentest: hearWord: mindestens ein Satz (Beispiel und 5 Aufgaben)')
  })

  it('kennzeichnet Befunde des Zwischentests und kennt nur teil 1', () => {
    const d = mid()
    ;(d.hearWord as Record<string, unknown>[])[0].items = []
    expect(checkExamFile(d, 1, { ...ctx, teil: 1 }).problems).toContain('Zwischentest: hearWord h1-pt-hb1: genau 5 Aufgaben (items), nicht 0')
    const e = valid() as Record<string, unknown>
    ;(e.hearWord as Record<string, unknown>[])[0].teil = 2
    expect(check(e).problems).toContain('hearWord h1-pt-hb1: teil ist 1 (Satz des Zwischentests nach Teil 1) oder fehlt (Abschlusstest)')
  })

  it('fileOnly prüft nur die Datei, keine Sätze', () => {
    expect(checkExamFile({ ...mid(), level: 2 }, 1, { ...ctx, fileOnly: true }).problems).toEqual(['level 2 passt nicht zum Ordner (HSK 1)'])
  })
})

describe('Abschlusstest HSK 6: neue Formen', () => {
  const four = (id: string) => ['a', 'b', 'c', 'd'].map((c) => line(`${id}${c}`))
  const only = (form: string, d: unknown) => checkExamFile(d, 6, ctx).problems.filter((p) => p.startsWith(form))

  describe('Hören 1 ohne Frage, Hören 2 mit vier Fragen je Text', () => {
    const q = (id: string, say: boolean, ask: boolean) => ({
      ...(say ? { say: heard(`${id}s`) } : {}),
      ...(ask ? { ask: heard(`${id}q`, 'm', '问：好吗？') } : {}),
      options: four(id),
      answer: 2,
    })
    const sets = (edit: (b1: { items: Record<string, unknown>[] }) => void = () => {}) => {
      const b1 = {
        id: 'h6-pt-hq1',
        block: 1,
        example: q('h6-pt-hq1-0', true, false),
        items: Array.from({ length: 8 }, (_, i) => q(`h6-pt-hq1-${i + 1}`, true, false)) as Record<string, unknown>[],
        reviewed: R,
      }
      const long = (b: number, n: number) => ({
        id: `h6-pt-hq${b}`,
        block: b,
        example: q(`h6-pt-hq${b}-0`, true, true),
        items: Array.from({ length: n }, (_, i) => q(`h6-pt-hq${b}-${i + 1}`, i % 4 === 0, true)),
        reviewed: R,
      })
      edit(b1)
      return { level: 6, hearQuestion: [b1, long(2, 12), long(3, 8)] }
    }

    it('gültig: Block 1 Aussagen ohne Frage, Blöcke 2 und 3 je vier Fragen zu einem Text', () => {
      expect(only('hearQuestion', sets())).toEqual([])
    })

    it('in Block 1 keine Frage', () => {
      expect(only('hearQuestion', sets((b) => (b.items[0].ask = heard('x', 'm', '问：好吗？'))))).toContain(
        'hearQuestion h6-pt-hq1 items[0]: In diesem Block kommt keine Frage (ask weglassen); die Wahlen sind Aussagen',
      )
    })
  })

  it('Hören 3: lange Gespräche mit acht bis sechzehn Zeilen', () => {
    const talk = (id: string, n: number) => Array.from({ length: n }, (_, k) => heard(`${id}l${k}`, k % 2 ? 'm' : 'f'))
    const q = (id: string, lines: number) => ({ ...(lines ? { lines: talk(id, lines) } : {}), ask: heard(`${id}q`, 'm', '问：好吗？'), options: four(id), answer: 1 })
    const set = (n: number) => ({
      id: 'h6-pt-ht1',
      example: q('h6-pt-ht1-0', n),
      items: Array.from({ length: 12 }, (_, i) => q(`h6-pt-ht1-${i + 1}`, i % 4 === 0 ? n : 0)),
      reviewed: R,
    })
    expect(only('hearTalk', { level: 6, hearTalk: [set(10)] })).toEqual([])
    expect(only('hearTalk', { level: 6, hearTalk: [set(6)] }).join('\n')).toContain('ein Gespräch hat 8 bis 16 Zeilen (lines), nicht 6')
  })

  describe('Lesen 2: sechs Sätze für fünf Lücken', () => {
    const fill = (edit: (s: Record<string, any>) => void = () => {}) => {
      const s: Record<string, any> = {
        id: 'h6-pt-lf1',
        text: Array.from({ length: 6 }, (_, k) => line(`h6-pt-lf1-t${k}`)),
        options: 'abcdef'.split('').map((c) => line(`h6-pt-lf1-o${c}`)),
        items: [3, 0, 5, 1, 4].map((answer, j) => ({ at: j + 1, answer })),
        reviewed: R,
      }
      edit(s)
      const t = JSON.parse(JSON.stringify(s))
      t.id = 'h6-pt-lf2'
      return { level: 6, readFill: [s, t] }
    }
    const problems = (d: unknown) => only('readFill', d).filter((p) => !p.startsWith('readFill h6-pt-lf2'))

    it('gültig: ein Satz bleibt übrig', () => {
      expect(problems(fill())).toEqual([])
    })

    it('sechs Sätze, jeder höchstens einmal', () => {
      expect(problems(fill((s) => s.options.pop()))).toContain('readFill h6-pt-lf1: genau 6 Satzteile (options), 1 mehr als Lücken, nicht 5')
      expect(problems(fill((s) => (s.items[1].answer = 3)))).toContain('readFill h6-pt-lf1: Jede Wahl passt höchstens zu einer Lücke')
    })
  })
})
