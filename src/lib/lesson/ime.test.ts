import { describe, expect, it } from 'vitest'
import {
  BAR_MAX,
  CHAR_GROUP_MAX,
  backspace,
  buildImeIndex,
  KEYBOARD_ROWS,
  PHRASE_MAX,
  keyboardLayoutOf,
  takeAllFirst,
  takeAllSure,
  canType,
  imeCandidates,
  imeTarget,
  judgeTyped,
  pickTarget,
  segmentPinyin,
  takeCandidate,
  typedPinyin,
  typeableWith,
} from './ime'

// kleiner Ausschnitt aus den HSK-Listen (Lesungen wie dort)
const WORDS = [
  { s: '知道', n: 'zhi1 dao4', level: 1 },
  { s: '直到', n: 'zhi2 dao4', level: 3 },
  { s: '指导', n: 'zhi3 dao3', level: 5 },
  { s: '只', n: 'zhi3', level: 1 },
  { s: '纸', n: 'zhi3', level: 2 },
  { s: '买', n: 'mai3', level: 1 },
  { s: '卖', n: 'mai4', level: 1 },
  { s: '麦', n: 'mai4', level: 6 },
  { s: '他', n: 'ta1', level: 1 },
  { s: '她', n: 'ta1', level: 1 },
  { s: '它', n: 'ta1', level: 1 },
  { s: '塔', n: 'ta3', level: 6 },
  { s: '是', n: 'shi4', level: 1 },
  { s: '十', n: 'shi2', level: 1 },
  { s: '时', n: 'shi2', level: 1 },
  { s: '事', n: 'shi4', level: 1 },
  { s: '师', n: 'shi1', level: 1 },
  { s: '市', n: 'shi4', level: 1 },
  { s: '识', n: 'shi5', level: 1 },
  { s: '试', n: 'shi4', level: 2 },
  { s: '史', n: 'shi3', level: 3 },
  { s: '中国', n: 'Zhong1 guo2', level: 1 },
  { s: '中', n: 'zhong1', level: 1 },
  { s: '人', n: 'ren2', level: 1 },
  { s: '朋友', n: 'peng2 you5', level: 1 },
  { s: '哪儿', n: 'na3 r5', level: 1 },
  { s: '那儿', n: 'na4 r5', level: 1 },
  { s: '女', n: 'nv3', level: 1 },
  { s: '西', n: 'xi1', level: 1 },
  { s: '先', n: 'xian1', level: 1 },
  { s: '嗯', n: 'ng4', level: 4 },
  { s: '不客气', n: 'bu2 ke4 qi5', a: ['bu4 ke4 qi5'], level: 1 },
]
const index = buildImeIndex(WORDS)
const known = new Set(WORDS.filter((w) => w.level === 1).flatMap((w) => [w.s, ...w.s]))
const isKnown = (t: string) => known.has(t)
const texts = (buf: string, opts = {}) => imeCandidates(buf, index, { known: isKnown, ...opts }).map((c) => c.text)

describe('Getipptes in Silben zerlegen', () => {
  const syl = (buf: string) => segmentPinyin(buf).map((s) => s.syl)

  it('ganze Silben, die längste Zerlegung mit den wenigsten Silben', () => {
    expect(syl('zhidao')).toEqual(['zhi', 'dao'])
    expect(syl('tashizhongguoren')).toEqual(['ta', 'shi', 'zhong', 'guo', 'ren'])
    expect(syl('xian')).toEqual(['xian'])
    expect(syl('nv')).toEqual(['nv'])
  })

  it("' trennt Silben", () => {
    expect(syl("xi'an")).toEqual(['xi', 'an'])
    expect(segmentPinyin("xi'an").map((s) => s.end)).toEqual([2, 5])
  })

  it('eine angefangene Silbe bleibt übrig', () => {
    expect(segmentPinyin('zhid')).toEqual([{ syl: 'zhi', end: 3 }])
    expect(syl('py')).toEqual([])
  })

  it('Erhua: r nur nach einer Silbe, Ausrufe-Silben gar nicht', () => {
    expect(syl('nar')).toEqual(['na', 'r'])
    expect(syl('r')).toEqual([])
    expect(syl('ng')).toEqual([])
  })
})

describe('Was man tippt', () => {
  it('Silben ohne Ton aneinander, ü als v', () => {
    expect(typedPinyin('Zhong1 guo2')).toBe('zhongguo')
    expect(typedPinyin('nv3')).toBe('nv')
    expect(typedPinyin('na3 r5')).toBe('nar')
  })

  it('Ausrufe-Silben und unpassende Wörter lassen sich nicht tippen', () => {
    expect(canType({ s: '嗯', n: 'ng4' })).toBe(false)
    expect(canType({ s: '知道', n: 'zhi1' })).toBe(false)
    expect(canType({ s: '哪儿', n: 'na3 r5' })).toBe(true)
  })
})

describe('Leiste', () => {
  it('Wörter für die längste Silbenfolge vor den Zeichen der ersten Silbe', () => {
    const out = texts('zhidao')
    expect(out.slice(0, 3).sort()).toEqual(['知道', '指导', '直到'].sort())
    expect(out.slice(3).every((t) => [...t].length === 1)).toBe(true)
    expect(out).toContain('知')
  })

  it('keine Abkürzungen: Wörter erst, wenn alle Silben ganz getippt sind', () => {
    expect(texts('py')).toEqual([])
    expect(texts('pengy')).toEqual(['朋'])
    expect(texts('pengyou')[0]).toBe('朋友')
  })

  it('Erhua mit r oder er, ü als v', () => {
    expect(texts('nar')).toEqual(expect.arrayContaining(['哪儿', '那儿']))
    expect(texts('naer')).toEqual(expect.arrayContaining(['哪儿', '那儿']))
    expect(texts('nv')).toEqual(['女'])
  })

  it('weitere Lesungen (Word.a) zählen mit, ohne doppelten Eintrag', () => {
    expect(texts('bukeqi').filter((t) => t === '不客气')).toHaveLength(1)
    expect(index.words.get('bu ke qi')?.[0].reads).toEqual(['bu2 ke4 qi5', 'bu4 ke4 qi5'])
  })

  it('Gelerntes zuerst, höchstens CHAR_GROUP_MAX Zeichen je Silbe', () => {
    const out = texts('shi')
    expect(out).toHaveLength(CHAR_GROUP_MAX)
    // sieben gelernte shi-Zeichen: Für ungelernte (试, 史) ist kein Platz
    expect(out.every(isKnown)).toBe(true)
  })

  it('das erwartete Stück steht immer darin, auch wenn die Gruppe voll ist', () => {
    for (let seed = 0; seed < 20; seed++) {
      const target = imeTarget([{ s: '史', n: 'shi3' }])
      expect(texts('shi', { target, seed })).toContain('史')
    }
  })

  it('nie mehr als BAR_MAX Einträge, nichts doppelt', () => {
    const out = texts('zhongguo')
    expect(out.length).toBeLessThanOrEqual(BAR_MAX)
    expect(new Set(out).size).toBe(out.length)
  })

  it('beim Hören nichts, was genau so klingt; andere Töne bleiben', () => {
    const target = imeTarget([{ s: '他', n: 'ta1' }])
    const out = texts('ta', { target, audio: true })
    expect(out).toContain('他')
    expect(out).toContain('塔')
    expect(out).not.toContain('她')
    expect(out).not.toContain('它')
    const mai = texts('mai', { target: imeTarget([{ s: '买', n: 'mai3' }]), audio: true })
    expect(mai).toEqual(expect.arrayContaining(['买', '卖', '麦']))
  })

  it('bei deutscher Vorgabe bleibt Gleichklang, exclude nimmt heraus', () => {
    const target = imeTarget([{ s: '他', n: 'ta1' }])
    const out = texts('ta', { target, exclude: (t: string) => t === '它' })
    expect(out).toEqual(expect.arrayContaining(['他', '她']))
    expect(out).not.toContain('它')
  })

  it('im Satz: nach 他是 steht 中国 als ganzes Wort, aber nicht der Rest des Satzes am Stück', () => {
    const target = imeTarget([
      { s: '他', n: 'ta1' },
      { s: '是', n: 'shi4' },
      { s: '中国', n: 'Zhong1 guo2' },
      { s: '人', n: 'ren2' },
    ])
    const out = texts('zhongguoren', { target, committed: '他是' })
    expect(out).toContain('中国')
    expect(out).toContain('中')
    expect(out).not.toContain('中国人')
    // stimmt das Gewählte nicht, wird nichts erzwungen
    expect(texts('zhongguoren', { target, committed: '她是' })).not.toContain('中国人')
  })

  it('Satz: Wortgruppen mit Abwandlung vorn, ohne Abwandlung keine', () => {
    const target = imeTarget([
      { s: '他', n: 'ta1' },
      { s: '是', n: 'shi4' },
      { s: '中国', n: 'Zhong1 guo2' },
      { s: '人', n: 'ren2' },
    ])
    const phrases = (buf: string, committed = '', seed = 1) =>
      imeCandidates(buf, index, { target, committed, phrases: true, known: isKnown, seed }).filter((c) => [...c.text].length > 2)
    for (let seed = 0; seed < 10; seed++) {
      const all = phrases('tashizhongguoren', '', seed).map((c) => c.text)
      expect(all).toContain('他是中国人')
      expect(all.length).toBeGreaterThan(1)
      expect(all.length).toBeLessThanOrEqual(PHRASE_MAX)
      expect(all.every((t) => [...t].length === 5)).toBe(true)
    }
    // ein Teil: nur die ganzen Wörter, die getippt sind
    const part = imeCandidates('tashi', index, { target, phrases: true, seed: 2 }).map((c) => c.text)
    expect(part.filter((t) => [...t].length === 2)).toContain('他是')
    // nach 他是: 中国人 als Gruppe (Abwandlung: 中 → anderes zhong? keins im Ausschnitt; 人 → keins): keine Gruppe
    expect(phrases('zhongguoren', '他是')).toEqual([])
    // stimmt das Gewählte nicht, keine Gruppe
    expect(phrases('shizhongguoren', '她')).toEqual([])
    // ohne phrases (Wort tippen) bleibt alles wie vorher
    expect(imeCandidates('tashi', index, { target }).some((c) => c.text === '他是')).toBe(false)
  })

  it('gleiche Eingabe, gleiche Reihenfolge; anderer Startwert, andere Mischung möglich', () => {
    expect(texts('shi', { seed: 3 })).toEqual(texts('shi', { seed: 3 }))
    const orders = new Set(Array.from({ length: 10 }, (_, seed) => texts('shi', { seed }).join('')))
    expect(orders.size).toBeGreaterThan(1)
  })
})

describe('Übernehmen und Löschen', () => {
  it('ein Stück verbraucht seine Silben, der Rest bleibt getippt', () => {
    const [zhi] = imeCandidates('zhidao', index).filter((c) => c.text === '知')
    expect(takeCandidate({ committed: '', buf: 'zhidao' }, zhi)).toEqual({ committed: '知', buf: 'dao' })
    const [xi] = imeCandidates("xi'an", index).filter((c) => c.text === '西')
    expect(takeCandidate({ committed: '', buf: "xi'an" }, xi)).toEqual({ committed: '西', buf: 'an' })
  })

  it('Leertaste: der erste Eintrag, so lange, bis kein Pinyin mehr übrig ist', () => {
    const bar = (s: { committed: string; buf: string }) => imeCandidates(s.buf, index, { seed: 4 })
    const firsts: string[] = []
    let s = { committed: '他', buf: 'tashi' }
    while (s.buf) {
      const c = bar(s)[0]
      firsts.push(c.text)
      s = takeCandidate(s, c)
    }
    expect(takeAllFirst({ committed: '他', buf: 'tashi' }, bar)).toEqual({ committed: '他' + firsts.join(''), buf: '' })
    // zu einer angefangenen Silbe gibt es nichts: Sie bleibt stehen
    const rest = takeAllFirst({ committed: '', buf: 'tashizh' }, bar)
    expect(rest.buf).toBe('zh')
    expect([...rest.committed]).toHaveLength(2)
    expect(takeAllFirst({ committed: '知', buf: '' }, bar)).toEqual({ committed: '知', buf: '' })
  })

  it('Leertaste im Test: nur eindeutige Stücke, sonst bleibt das Pinyin zur Wahl stehen', () => {
    const bars: Record<string, { text: string; end: number }[]> = {
      wode: [
        { text: '我得', end: 4 },
        { text: '我的', end: 4 },
      ],
      ta: [{ text: '他', end: 2 }],
      '': [],
    }
    const bar = (s: { buf: string }) => bars[s.buf] ?? []
    expect(takeAllSure({ committed: '', buf: 'wode' }, bar)).toEqual({ committed: '', buf: 'wode' })
    expect(takeAllSure({ committed: '我的', buf: 'ta' }, bar)).toEqual({ committed: '我的他', buf: '' })
  })

  it('Tastatur: QWERTZ oder QWERTY, jede mit allen 26 Buchstaben', () => {
    for (const rows of Object.values(KEYBOARD_ROWS)) expect([...rows.join('')].sort().join('')).toBe('abcdefghijklmnopqrstuvwxyz')
    expect(keyboardLayoutOf('qwerty')).toBe('qwerty')
    expect(keyboardLayoutOf(undefined)).toBe('qwertz')
    expect(keyboardLayoutOf('dvorak')).toBe('qwertz')
  })

  it('Löschtaste: erst Getipptes, dann das letzte Zeichen', () => {
    expect(backspace({ committed: '知', buf: 'da' })).toEqual({ committed: '知', buf: 'd' })
    expect(backspace({ committed: '知道', buf: '' })).toEqual({ committed: '知', buf: '' })
    expect(backspace({ committed: '', buf: '' })).toEqual({ committed: '', buf: '' })
  })
})

describe('Bewertung', () => {
  it('Ziel, erlaubte Alternative oder falsch; Satzzeichen und Leerzeichen zählen nicht', () => {
    expect(judgeTyped('知道', '知道')).toBe('right')
    expect(judgeTyped('他是中国人', '他是中国人。')).toBe('right')
    expect(judgeTyped('认识', '知道', ['认识'])).toBe('alt')
    expect(judgeTyped('直到', '知道', ['认识'])).toBe('wrong')
    expect(judgeTyped('', '知道', [''])).toBe('wrong')
  })
})

describe('Mehrere richtige Sätze', () => {
  const a = imeTarget([{ s: '他', n: 'ta1' }, { s: '是', n: 'shi4' }, { s: '中国', n: 'Zhong1 guo2' }, { s: '人', n: 'ren2' }])
  const b = imeTarget([{ s: '中国', n: 'Zhong1 guo2' }, { s: '人', n: 'ren2' }, { s: '是', n: 'shi4' }, { s: '他', n: 'ta1' }])

  it('das Ziel, dessen nächste Silben getippt sind; sonst das erste, zu dem das Gewählte passt', () => {
    expect(pickTarget([a, b], '', '')).toBe(a)
    expect(pickTarget([a, b], '', 'zhongguo')).toBe(b)
    expect(pickTarget([a, b], '中国', '')).toBe(b)
    expect(pickTarget([a, b], '他', 'shi')).toBe(a)
    // passt zu keinem: das erste, damit die Leiste weiter etwas zeigt
    expect(pickTarget([a, b], '她', 'shi')).toBe(a)
  })

  it('die Leiste zeigt das nächste Stück des gewählten Ziels', () => {
    const t = pickTarget([a, b], '中国人', 'shi')
    expect(imeCandidates('shi', index, { target: t, committed: '中国人' }).map((c) => c.text)).toContain('是')
  })
})

describe('Was sich tippen lässt', () => {
  it('Wörter und Zeichen, die mit dieser Silbe in einem Wort des Index stehen', () => {
    expect(typeableWith(index, { s: '知道', n: 'zhi1 dao4' })).toBe(true)
    // kein eigenes Wort im Index, aber beide Zeichen mit ihrer Silbe
    expect(typeableWith(index, { s: '中人', n: 'zhong1 ren2' })).toBe(true)
    expect(typeableWith(index, { s: '那儿', n: 'na4 r5' })).toBe(true)
    // Zeichen fehlt oder hat im Index eine andere Silbe
    expect(typeableWith(index, { s: '北京', n: 'Bei3 jing1' })).toBe(false)
    expect(typeableWith(index, { s: '中', n: 'zhong4' })).toBe(true)
    expect(typeableWith(index, { s: '人', n: 'ren4' })).toBe(true)
    expect(typeableWith(index, { s: '他', n: 'shi4' })).toBe(false)
    expect(typeableWith(index, { s: '嗯', n: 'ng4' })).toBe(false)
  })
})
