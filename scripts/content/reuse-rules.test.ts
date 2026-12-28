// Prüft die Regeln zum Wiederholen und Steigern innerhalb einer Stufe (reuse-rules.ts) an kleinen gebauten Stufen.
import { describe, expect, it } from 'vitest'
import { CONNECTIVES, checkReuse, followsPattern, patternPieces, type ReuseLevel } from './reuse-rules.ts'

const W = (s: string) => `${s}|x1`
const S = (lesson: string, n: number, ...words: string[]) => ({ id: `${lesson}-s${n}`, words: words.map(W) })
/** Text mit so vielen Schriftzeichen; seine zwei schriftsprachlichen Bindewörter stehen nur unter words, damit die Länge stimmt */
const text = (id: string, chars: number, words = ['因此', '此外']) => ({ id, lines: [{ zh: '好'.repeat(chars), words: words.map(W) }] })

/** Stufe mit Lektionen in 2 Einheiten; l1 führt 把 mit Karte g1 ein, l2b und l4 bringen keine neuen Wörter */
function level(n: number, opts: { later?: number; test?: boolean; podcasts?: number[]; conversations?: number[] } = {}): ReuseLevel {
  const p = `h${n}`
  const later = opts.later ?? 3
  const sentences = [
    S(`${p}-l1`, 1, '把', '书'),
    S(`${p}-l1`, 2, '把', '书'),
    S(`${p}-l1`, 3, '把', '书'),
    ...[`${p}-l2`, `${p}-l3`, `${p}-l4`].map((l, i) => (i < later ? S(l, 1, '把', '旧') : S(l, 1, '旧'))),
    S(`${p}-l2`, 2, '新'),
    S(`${p}-l3`, 2, '新'),
    S(`${p}-l4`, 2, '新'),
    // ab HSK 5 stehen die Bindewörter je zehnmal in der Wiederholungslektion
    ...(n >= 5 ? CONNECTIVES.flatMap((c, i) => Array.from({ length: 10 }, (_, j) => S(`${p}-l2b`, 100 + i * 10 + j, c))) : []),
  ]
  const pod = opts.podcasts ?? [10, 10, 10, 20, 20, 20]
  const conv = opts.conversations ?? []
  return {
    level: n,
    units: [
      {
        id: `${p}-u1`,
        lessons: [
          { id: `${p}-l1`, kind: 'neu', words: [W('把'), W('书')], parts: [{ words: [W('把'), W('书')], grammar: `${p}-g1` }] },
          { id: `${p}-l2`, kind: 'neu', words: [W('新')] },
          { id: `${p}-l2b`, kind: 'neu', words: [] },
          ...pod.slice(0, 3).map((_, i) => ({ id: `${p}-pc${i + 1}`, kind: 'podcast' })),
          ...conv.slice(0, 3).map((_, i) => ({ id: `${p}-cv${i + 1}`, kind: 'gespraech' })),
        ],
      },
      {
        id: `${p}-u2`,
        lessons: [
          { id: `${p}-l3`, kind: 'neu', words: [W('旧')] },
          { id: `${p}-l4`, kind: 'neu', words: [] },
          ...pod.slice(3).map((_, i) => ({ id: `${p}-pc${i + 4}`, kind: 'podcast' })),
          ...conv.slice(3).map((_, i) => ({ id: `${p}-cv${i + 4}`, kind: 'gespraech' })),
          ...(opts.test === false ? [] : [{ id: `${p}-l5`, kind: 'test' }]),
        ],
      },
    ],
    sentences,
    grammar: [{ id: `${p}-g1`, title: 'Der 把-Satz', patterns: [{ form: 'A + 把 + Ding + Verb' }] }],
    podcasts: pod.map((c, i) => text(`${p}-pc${i + 1}`, c)),
    conversations: conv.map((c, i) => text(`${p}-cv${i + 1}`, c)),
  }
}

/** HSK 5 aus zwei Teilen wie level(5): Teil 1 endet mit dem Zwischentest, Teil 2 (ids h5-z…) mit dem Abschlusstest */
function split(
  opts: { later?: number; teil2?: boolean; test2?: boolean; podcasts1?: number[]; podcasts2?: number[]; ba2?: string } = {},
): ReuseLevel {
  const a = level(5, { later: opts.later, podcasts: opts.podcasts1 })
  const json = JSON.stringify(level(5, { test: opts.test2, podcasts: opts.podcasts2 ?? [20, 20, 20, 30, 30, 30] }))
  const b = JSON.parse(json.replaceAll('h5-', 'h5-z').replaceAll('把', opts.ba2 ?? '把')) as ReuseLevel
  const t2 = opts.teil2 === false ? [] : b.units.map((u) => ({ ...u, teil: 2 }))
  return {
    ...a,
    units: [...a.units.map((u) => ({ ...u, teil: 1 })), ...t2],
    sentences: [...a.sentences, ...(t2.length ? b.sentences : [])],
    grammar: [...a.grammar, ...b.grammar],
    podcasts: [...a.podcasts!, ...(t2.length ? b.podcasts! : [])],
    conversations: [],
  }
}

describe('checkReuse', () => {
  it('lässt eine Stufe durch, die Neues wiederholt und längere Texte hat', () => {
    const r = checkReuse([level(4)])
    expect(r.problems).toEqual([])
    expect(r.notes).toEqual([])
  })

  it('meldet ab HSK 4 eine Regelkarte, die zu selten wiederkommt, und Wörter in zu wenigen Sätzen', () => {
    const r = checkReuse([level(4, { later: 2 })])
    expect(r.problems).toContain('HSK 4, Regelkarte in weniger als 3 späteren Lektionen: h4-g1 Der 把-Satz (把: 2)')
    expect(r.problems.some((p) => p.includes('neues Wort in weniger als 3 Lernsätzen') && p.includes('旧'))).toBe(false)
  })

  it('gibt bei älteren Stufen nur Hinweise', () => {
    const r = checkReuse([level(3, { later: 0 })])
    expect(r.problems).toEqual([])
    expect(r.notes.some((n) => n.startsWith('HSK 3 (vor diesen Regeln gebaut), Regelkarte'))).toBe(true)
  })

  it('misst eine Stufe erst, wenn der Abschlusstest im Pfad steht', () => {
    expect(checkReuse([level(4, { later: 0, test: false })]).problems).toEqual([])
  })

  it('verlangt eine Wiederholungslektion in jeder Hälfte', () => {
    const lv = level(4)
    lv.units[1].lessons.find((l) => l.id === 'h4-l4')!.words = [W('甲')]
    lv.sentences.push(S('h4-l4', 3, '甲'), S('h4-l4', 4, '甲'), S('h4-l4', 5, '甲'))
    expect(checkReuse([lv]).problems).toEqual(['HSK 4, Hälfte ohne Wiederholungslektion (Lektion ohne neue Wörter): zweite Hälfte (h4-u2 bis h4-u2)'])
  })

  it('meldet Texte, die zum Ende nicht länger werden', () => {
    const r = checkReuse([level(4, { podcasts: [20, 20, 20, 10, 10, 10] })])
    expect(r.problems).toEqual(['HSK 4, Texte werden nicht um 15 % länger: Podcasts: im letzten Drittel 10 Schriftzeichen, im ersten 20'])
  })

  it('verlangt spürbares Wachstum, auch bei Gesprächen', () => {
    const r = checkReuse([level(4, { podcasts: [100, 100, 100, 108, 108, 108], conversations: [100, 100, 100, 115, 115, 115] })])
    expect(r.problems).toEqual(['HSK 4, Texte werden nicht um 15 % länger: Podcasts: im letzten Drittel 108 Schriftzeichen, im ersten 100'])
    const g = checkReuse([level(4, { conversations: [100, 100, 100, 110, 110, 110] })])
    expect(g.problems).toEqual(['HSK 4, Texte werden nicht um 15 % länger: Gespräche: im letzten Drittel 110 Schriftzeichen, im ersten 100'])
  })

  it('verlangt, dass die Wörter der Stufe davor im Gebrauch bleiben', () => {
    const prev = level(3)
    prev.units[0].lessons[1].words = ['新', '甲', '乙', '丙', '丁'].map(W)
    const r = checkReuse([prev, level(4)])
    expect(r.problems.filter((p) => p.includes('Wörter von HSK 3'))).toEqual([
      'HSK 4, nur 50 % der Wörter von HSK 3 in Lernsätzen (mindestens 80 %), fehlen etwa: 甲, 乙, 丙, 丁',
    ])
  })

  it('misst bei Sammelkarten jedes Schlüsselwort für sich', () => {
    const lv = level(4)
    const l1 = lv.units[0].lessons[0]
    l1.words = [W('把'), W('书'), W('往')]
    lv.grammar[0].patterns = [{ form: 'A + 把 / 往 + Ding + Verb' }]
    lv.sentences.push(S('h4-l1', 4, '往'), S('h4-l1', 5, '往'), S('h4-l1', 6, '往'), S('h4-l2', 3, '往'))
    // 把 kommt in drei späteren Lektionen wieder, 往 nur in einer: das reicht nicht mehr
    expect(checkReuse([lv]).problems).toEqual(['HSK 4, Regelkarte in weniger als 3 späteren Lektionen: h4-g1 Der 把-Satz (往: 1)'])
  })

  it('zählt nur Wörter, die als eigenes Stück im Muster stehen', () => {
    const lv = level(4)
    lv.units[0].lessons[0].words = [W('把'), W('书')]
    // 书 steckt nur in 书包, ist also kein Schlüsselwort der Karte
    lv.grammar[0].patterns = [{ form: 'A + 把 + 书包 + Verb' }]
    expect(checkReuse([lv]).problems).toEqual([])
  })

  it('misst Karten ohne eigenes neues Wort an ihren Mustern', () => {
    const lv = level(4)
    lv.grammar[0].patterns = [{ form: '再也不 / 再也没 + Verb (+ 了)' }]
    lv.units[0].lessons[0].words = [W('书')]
    const zh = (l: string, n: number, text: string) => ({ id: `${l}-s${n}`, words: [W('书')], zh: text })
    lv.sentences.push(zh('h4-l2', 9, '他再也不来了。'), zh('h4-l3', 9, '我再也没去过。'))
    expect(checkReuse([lv]).problems).toEqual([
      'HSK 4, Regelkarte in weniger als 3 späteren Lektionen: h4-g1 Der 把-Satz (Muster 再也不/再也没: 2)',
    ])
    lv.sentences.push(zh('h4-l4', 9, '她再也不说了。'))
    expect(checkReuse([lv]).problems).toEqual([])
  })

  describe('Stufe in zwei Teilen (ab HSK 5)', () => {
    it('misst Teil 1 für sich, sobald sein Zwischentest im Pfad steht, auch ohne Teil 2', () => {
      expect(checkReuse([split({ teil2: false })]).problems).toEqual([])
      expect(checkReuse([split({ teil2: false, later: 2 })]).problems).toEqual([
        'HSK 5, Teil 1, Regelkarte in weniger als 3 späteren Lektionen: h5-g1 Der 把-Satz (把: 2)',
      ])
    })

    it('zählt für Teil 1 nur seine eigenen Lektionen', () => {
      // Teil 2 bringt 把 noch oft, das hilft der Karte aus Teil 1 nicht
      expect(checkReuse([split({ later: 2 })]).problems).toEqual([
        'HSK 5, Teil 1, Regelkarte in weniger als 3 späteren Lektionen: h5-g1 Der 把-Satz (把: 2)',
      ])
    })

    it('misst Teil 2 erst mit dem Abschlusstest und nimmt Teil 1 als Stufe davor', () => {
      const lv = split({ test2: false })
      lv.units[0].lessons[1].words = ['新', '甲', '乙', '丙', '丁'].map(W)
      lv.sentences.push(S('h5-l2', 7, '甲'), S('h5-l2', 8, '甲', '乙', '丙', '丁'), S('h5-l2', 9, '甲', '乙', '丙', '丁'))
      lv.sentences.push(S('h5-l2', 10, '乙', '丙', '丁'))
      expect(checkReuse([lv]).problems).toEqual([])
      lv.units[3].lessons.push({ id: 'h5-zl5', kind: 'test' })
      expect(checkReuse([lv]).problems).toEqual([
        'HSK 5, Teil 2, nur 50 % der Wörter von HSK 5, Teil 1 in Lernsätzen (mindestens 80 %), fehlen etwa: 甲, 乙, 丙, 丁',
      ])
    })

    it('verlangt das Wachstum über die ganze Stufe und je Teil nur, dass die Texte nicht kürzer werden', () => {
      expect(checkReuse([split({ teil2: false, podcasts1: [10, 10, 10, 10, 10, 10] })]).problems).toEqual([])
      expect(checkReuse([split({ podcasts1: [20, 20, 20, 20, 20, 20], podcasts2: [20, 20, 20, 22, 22, 22] })]).problems).toEqual([
        'HSK 5, Texte werden über die Stufe nicht um 15 % länger: Podcasts: im letzten Drittel von Teil 2 22 Schriftzeichen, im ersten von Teil 1 20',
      ])
      expect(checkReuse([split({ podcasts2: [30, 30, 30, 25, 25, 25] })]).problems).toEqual([
        'HSK 5, Teil 2, Texte werden zum Ende des Teils kürzer: Podcasts: im letzten Drittel 25 Schriftzeichen, im ersten 30',
      ])
    })

    it('verlangt, dass Teil 2 nicht kürzer beginnt, als Teil 1 endet', () => {
      expect(checkReuse([split({ podcasts2: [15, 15, 15, 30, 30, 30] })]).problems).toEqual([
        'HSK 5, Teil 2 beginnt mit kürzeren Texten, als Teil 1 endet: Podcasts: im ersten Drittel von Teil 2 15 Schriftzeichen, im letzten von Teil 1 20',
      ])
    })
  })

  describe('über die Grenzen ab HSK 5', () => {
    /** HSK 5 wie level(5), aber mit 将 statt 把: die Karte aus HSK 4 kommt dann nicht wieder */
    const without把 = () => JSON.parse(JSON.stringify(level(5)).replaceAll('把', '将')) as ReuseLevel
    const card = 'HSK 5, Regelkarte von HSK 4 in weniger als 3 Lektionen: h4-g1 Der 把-Satz (把: 0)'

    it('verlangt, dass die Regelkarten der Stufe davor wiederkommen', () => {
      expect(checkReuse([level(4), level(5)]).problems).toEqual([])
      expect(checkReuse([level(4), without把()]).problems).toContain(card)
    })

    it('gibt vor HSK 5 nur Hinweise auf Karten der Stufe davor', () => {
      const lv = JSON.parse(JSON.stringify(level(4)).replaceAll('把', '将')) as ReuseLevel
      const r = checkReuse([level(3), lv])
      expect(r.problems.filter((p) => p.includes('Regelkarte von'))).toEqual([])
      expect(r.notes).toContain('HSK 4 (vor diesen Regeln gebaut), Regelkarte von HSK 3 in weniger als 3 Lektionen: h3-g1 Der 把-Satz (把: 0)')
    })

    it('misst Karten der Stufe davor erst, wenn alle Teile fertig sind', () => {
      const lv = without把()
      lv.units = [...lv.units.map((u) => ({ ...u, teil: 1 })), { id: 'h5-u3', teil: 2, lessons: [{ id: 'h5-l9', kind: 'neu', words: [] }] }]
      expect(checkReuse([level(4), lv]).problems).not.toContain(card)
    })

    it('misst die ganze Stufe noch nicht, solange es nur Teil 1 mit dem Zwischentest gibt', () => {
      const lv = without把()
      lv.units = lv.units.map((u) => ({ ...u, teil: 1 }))
      expect(checkReuse([level(4), lv]).problems).not.toContain(card)
      lv.units.push({ id: 'h5-u3', teil: 2, lessons: [{ id: 'h5-l9', kind: 'neu', words: [] }, { id: 'h5-l10', kind: 'test' }] })
      expect(checkReuse([level(4), lv]).problems).toContain(card)
    })

    it('verlangt, dass die Regelkarten von Teil 1 in Teil 2 wiederkommen', () => {
      expect(checkReuse([split({ ba2: '将' })]).problems).toContain(
        'HSK 5, Teil 2, Regelkarte von Teil 1 in weniger als 3 Lektionen von Teil 2: h5-g1 Der 把-Satz (把: 0)',
      )
    })

    it('verlangt jedes Bindewort zehnmal in der Stufe', () => {
      const lv = level(5)
      lv.sentences = lv.sentences.filter((x, i, all) => !x.words.includes(W('因此')) || all.indexOf(x) !== all.findIndex((y) => y.words.includes(W('因此'))))
      expect(checkReuse([lv]).problems).toEqual(['HSK 5, Bindewort in weniger als 10 Lernsätzen: 因此 (9)'])
    })

    it('verlangt jedes Bindewort fünfmal in jedem Teil', () => {
      const lv = split()
      let left = 4
      lv.sentences = lv.sentences.filter((x) => !(x.id.startsWith('h5-l2b') && x.words.includes(W('甚至'))) || left-- > 0)
      expect(checkReuse([lv]).problems).toEqual(['HSK 5, Teil 1, Bindewort in weniger als 5 Lernsätzen des Teils: 甚至 (4)'])
    })
  })

  describe('Register ab HSK 5', () => {
    it('verlangt in Podcasts und Zeitungsartikeln zwei verschiedene schriftsprachliche Bindewörter', () => {
      const lv = level(5)
      lv.podcasts![0] = text('h5-pc1', 10, ['因此', '因此', '但是', '虽然', '而且', '使'])
      lv.stories = [{ ...text('h5-ar1', 10, ['然而']), form: 'artikel' }, { ...text('h5-st1', 10, []) }]
      lv.units[0].lessons.push({ id: 'h5-ar1', kind: 'geschichte' }, { id: 'h5-st1', kind: 'geschichte' })
      expect(checkReuse([lv]).problems).toEqual([
        'HSK 5, Zeitungsartikel oder Podcast mit weniger als 2 schriftsprachlichen Bindewörtern: h5-ar1 (然而)',
        'HSK 5, Zeitungsartikel oder Podcast mit weniger als 2 schriftsprachlichen Bindewörtern: h5-pc1 (因此)',
      ])
    })

    it('misst das Register vor HSK 5 nicht', () => {
      const lv = level(4)
      lv.podcasts![0] = text('h4-pc1', 10, [])
      expect(checkReuse([lv]).problems).toEqual([])
    })
  })

  it('zerlegt Muster in chinesische Stücke und findet sie in Reihenfolge', () => {
    expect(patternPieces('重新 / 再次 + Verb')).toEqual([['重新', '再次']])
    expect(patternPieces('不是 …，而是 … (bú shì)')).toEqual([['不是'], ['而是']])
    expect(patternPieces('Verb + 了 (le)')).toEqual([['了']])
    expect(followsPattern('他不是老师，而是学生。', [['不是'], ['而是']])).toBe(true)
    expect(followsPattern('他而是不是', [['不是'], ['而是']])).toBe(false)
  })
})
