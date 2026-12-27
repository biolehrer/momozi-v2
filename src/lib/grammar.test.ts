import { describe, expect, it } from 'vitest'
import { buildPath, practiceByGrammar, type GrammarPoint, type LessonFile, type Sentence } from './content'
import {
  cardExample,
  initiallyOpen,
  learnedContent,
  learnedUpTo,
  ruleHad,
  rulesByLevel,
  rulesByUnit,
  ruleSentences,
  ruleSources,
  pinyinKeyOf,
  searchRules,
  type PartsDone,
  type RuleUnit,
} from './grammar'
import { isListening, itemsOf } from './lesson/exercises'
import type { Exercise } from './lesson/exercises'
import { GRAMMAR_SENTENCES, interleave, MAX_PRODUCE_RUN } from './lesson/plan'
import { planForGrammar, type CourseIndex } from './lesson/setup'
import type { Word } from './types'
import type { TextPart } from './zh-text'

const W = (s: string, n: string, m: string): [string, Word] => [`${s}|${n}`, { s, n, m }]
const words = new Map<string, Word>([
  W('你', 'ni3', 'du'),
  W('好', 'hao3', 'gut'),
  W('你好', 'ni3 hao3', 'hallo'),
  W('我', 'wo3', 'ich'),
  W('他', 'ta1', 'er'),
  W('是', 'shi4', 'sein'),
  W('老师', 'lao3 shi1', 'Lehrer(in)'),
  W('学生', 'xue2 sheng1', 'Schüler(in)'),
  W('吗', 'ma5', 'Fragepartikel'),
  W('猫', 'mao1', 'Katze'),
])
const S = (id: string, zh: string, w: string[], de: string): [string, Sentence] => [id, { id, zh, words: w, spoken: '', de }]
const sentences = new Map<string, Sentence>([
  S('s1', '你好！', ['你好|ni3 hao3'], 'Hallo!'),
  S('s2', '我是老师。', ['我|wo3', '是|shi4', '老师|lao3 shi1'], 'Ich bin Lehrer.'),
  S('s3', '我是学生。', ['我|wo3', '是|shi4', '学生|xue2 sheng1'], 'Ich bin Schüler.'),
  S('s4', '你是老师吗？', ['你|ni3', '是|shi4', '老师|lao3 shi1', '吗|ma5'], 'Bist du Lehrer?'),
  S('s5', '你是学生吗？', ['你|ni3', '是|shi4', '学生|xue2 sheng1', '吗|ma5'], 'Bist du Schüler?'),
  S('s6', '他是学生吗？', ['他|ta1', '是|shi4', '学生|xue2 sheng1', '吗|ma5'], 'Ist er Schüler?'),
  S('s7', '他是猫吗？', ['他|ta1', '是|shi4', '猫|mao1', '吗|ma5'], 'Ist er eine Katze?'),
])
const G = (id: string, title: string, examples: string[]): [string, GrammarPoint] => [
  id,
  { id, level: 1, title, summary: '', explain: [], patterns: [], examples },
]
const grammar = new Map<string, GrammarPoint>([
  G('g0', 'Kultur: Begrüßen', ['s1']),
  G('g1', 'Der Satz mit 是', ['s2', 's3']),
  G('g2', 'Fragen mit 吗', ['s4', 's5', 's6', 's7']),
])
const R = { by: 'Claude', date: '2026-11-28' }
const files: LessonFile[] = [
  {
    level: 1,
    units: [
      {
        id: 'u1',
        title: 'Eins',
        icon: 'card',
        lessons: [
          { id: 'l1', title: 'Hallo', kind: 'neu', words: ['你好|ni3 hao3', '你|ni3', '好|hao3'], grammar: ['g0'], sentences: ['s1'], practice: [], review: [], reviewed: R },
          {
            id: 'l2',
            title: 'Ich',
            kind: 'neu',
            words: ['我|wo3', '是|shi4', '老师|lao3 shi1', '学生|xue2 sheng1', '吗|ma5'],
            grammar: ['g1', 'g2'],
            sentences: ['s2', 's3', 's4'],
            practice: ['s5'],
            review: [],
            drills: [{ s: 's4', gap: 3, wrong: ['你|ni3'] }],
            parts: [
              { words: ['我|wo3', '是|shi4', '老师|lao3 shi1', '学生|xue2 sheng1'], grammar: ['g1'], sentences: ['s2', 's3'] },
              { words: ['吗|ma5'], grammar: ['g2'], sentences: ['s4'], practice: ['s5'] },
            ],
            reviewed: R,
          },
        ],
      },
      {
        id: 'u2',
        title: 'Zwei',
        lessons: [{ id: 'l3', title: 'Er', kind: 'neu', words: ['他|ta1', '猫|mao1'], grammar: [], sentences: ['s6', 's7'], practice: [], review: [], reviewed: R }],
      },
    ],
  },
]
const path = buildPath(files)
const course: CourseIndex = { path, words, sentences, grammar, levelWords: new Map([[1, [...words.keys()]]]) }
const audio = { word: () => true, sentence: () => true }
const silent = { word: () => false, sentence: () => false }
/** geschafft: so viele Teile je Lektion */
const done =
  (parts: Record<string, number>): PartsDone =>
  (l) =>
    parts[l.id] ?? 0

describe('Grammatik nachschlagen', () => {
  it('weiß, wo jede Regel erklärt wird', () => {
    const src = ruleSources(path)
    expect(src.get('g0')).toMatchObject({ lesson: { id: 'l1' }, part: 0 })
    expect(src.get('g1')).toMatchObject({ lesson: { id: 'l2' }, part: 0 })
    expect(src.get('g2')).toMatchObject({ lesson: { id: 'l2' }, part: 1 })
  })

  it('eine Regel hatte man, sobald ihr Teil geschafft ist', () => {
    const src = ruleSources(path)
    expect(ruleHad(src.get('g1')!, done({ l1: 1 }))).toBe(false)
    expect(ruleHad(src.get('g1')!, done({ l1: 1, l2: 1 }))).toBe(true)
    expect(ruleHad(src.get('g2')!, done({ l1: 1, l2: 1 }))).toBe(false)
    expect(ruleHad(src.get('g2')!, done({ l1: 1, l2: 2 }))).toBe(true)
  })

  it('gelernt ist, was die geschafften Teile einführen', () => {
    const learned = learnedContent(path, done({ l1: 1, l2: 1 }))
    expect([...learned.sentences]).toEqual(['s1', 's2', 's3'])
    expect(learned.words.has('学生|xue2 sheng1')).toBe(true)
    expect(learned.words.has('吗|ma5')).toBe(false)
    // Testmodus: alles bis zur Lektion der Regel dazu
    const all = learnedUpTo(path, 1, learned)
    expect([...all.sentences].sort()).toEqual(['s1', 's2', 's3', 's4', 's5'])
    expect(all.words.has('吗|ma5')).toBe(true)
    expect(all.words.has('猫|mao1')).toBe(false)
  })

  it('listet die Regeln nach Einheiten, nur die gezeigten, Kultur gekennzeichnet', () => {
    const units = rulesByUnit(path, grammar)
    expect(units.map((u) => [u.id, u.rules.map((r) => r.id)])).toEqual([['u1', ['g0', 'g1', 'g2']]])
    expect(units[0].rules.map((r) => r.culture)).toEqual([true, false, false])
    const had = rulesByUnit(path, grammar, (_, src) => ruleHad(src, done({ l1: 1, l2: 1 })))
    expect(had[0].rules.map((r) => r.id)).toEqual(['g0', 'g1'])
    expect(rulesByUnit(path, grammar, () => false)).toEqual([])
    // ungeprüfte Regeln (nicht in grammar) fehlen
    expect(rulesByUnit(path, new Map([...grammar].filter(([id]) => id !== 'g1')))[0].rules.map((r) => r.id)).toEqual(['g0', 'g2'])
  })

  it('gliedert die Einheiten nach HSK-Stufen und öffnet anfangs nur das Neueste', () => {
    const unit = (level: number, id: string): RuleUnit => ({ level, id, number: 1, title: id, rules: [] })
    const units = [unit(1, 'u1'), unit(1, 'u2'), unit(2, 'u1'), unit(2, 'u2'), unit(2, 'u3')]
    const levels = rulesByLevel(units)
    expect(levels.map((l) => [l.level, l.units.map((u) => u.id)])).toEqual([
      [1, ['u1', 'u2']],
      [2, ['u1', 'u2', 'u3']],
    ])
    // gleiche Einheiten-ID in zwei Stufen bleibt getrennt
    expect(initiallyOpen(levels)).toEqual({ level: 2, unit: '2:u3' })
    expect(rulesByLevel([unit(2, 'a'), unit(1, 'b')]).map((l) => l.level)).toEqual([1, 2])
    expect(rulesByLevel([])).toEqual([])
    expect(initiallyOpen([])).toEqual({})
    // aus dem Pfad, mit dem Symbol der Einheit
    expect(rulesByLevel(rulesByUnit(path, grammar)).map((l) => [l.level, l.units.map((u) => [u.id, u.icon])])).toEqual([[1, [['u1', 'card']]]])
  })

  it('zeigt auf der Karte dasselbe Beispiel wie die Lektion', () => {
    const src = ruleSources(path)
    const examples = (id: string) => grammar.get(id)?.examples
    const has = (id: string) => sentences.has(id)
    // g2: im Teil ist s4 der einzige eigene Lernsatz der Regel (s5 ist Übungssatz)
    expect(cardExample('g2', src.get('g2')!, examples, has)).toBe('s4')
    expect(cardExample('g1', src.get('g1')!, examples, has)).toBe('s2')
    expect(cardExample('g1', src.get('g1')!, examples, (id) => id !== 's2')).toBe('s3')
  })

  it('übt nur gelernte Sätze, die sich bauen lassen', () => {
    const buildable = (id: string) => (sentences.get(id)?.words.length ?? 0) >= 2
    expect(ruleSentences(grammar.get('g2')!, learnedContent(path, done({ l1: 1, l2: 2 })), buildable)).toEqual(['s4', 's5'])
    expect(ruleSentences(grammar.get('g2')!, learnedContent(path, done({ l1: 1, l2: 2, l3: 1 })), buildable)).toEqual(['s4', 's5', 's6', 's7'])
    expect(ruleSentences(grammar.get('g0')!, learnedContent(path, done({ l1: 1 })), buildable)).toEqual([])
  })

  it('nimmt weitere Übungssätze dazu, sobald man ihre Lektion hatte', () => {
    const buildable = (id: string) => (sentences.get(id)?.words.length ?? 0) >= 2
    // s6 (他是学生吗？) übt auch 是, kommt aber erst in l3; s2 ist schon Beispiel
    const more = ['s6', 's2']
    expect(ruleSentences(grammar.get('g1')!, learnedContent(path, done({ l1: 1, l2: 2 })), buildable, more)).toEqual(['s2', 's3'])
    expect(ruleSentences(grammar.get('g1')!, learnedContent(path, done({ l1: 1, l2: 2, l3: 1 })), buildable, more)).toEqual(['s2', 's3', 's6'])
  })

  it('liest weitere Übungssätze nur mit Prüfvermerk', () => {
    const map = practiceByGrammar([
      { level: 1, practice: [{ grammar: 'g1', sentences: ['s6'], reviewed: R }, { grammar: 'g2', sentences: ['s7'] }] },
      undefined,
    ])
    expect([...map]).toEqual([['g1', ['s6']]])
  })
})

describe('Grammatik gezielt üben', () => {
  const learned = learnedContent(path, done({ l1: 1, l2: 2, l3: 1 }))

  it('baut die Sätze der Regel, ohne Wortabfragen', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const plan = planForGrammar(course, 'g2', learned, audio, seed)
      const ids = new Set(plan.flatMap(itemsOf))
      expect([...ids].every((id) => ['s:s4', 's:s5', 's:s6', 's:s7'].includes(id))).toBe(true)
      expect(plan.every((e) => e.kind === 'build' || e.kind === 'translate' || e.kind === 'gap')).toBe(true)
      // jeder Satz wird nach der Übersetzung gebaut
      for (const id of ids) expect(plan.some((e) => e.kind === 'build' && e.prompt === 'de' && `s:${e.id}` === id)).toBe(true)
      // nie öfter als MAX_PRODUCE_RUN Bilden am Stück, und nicht gleich damit anfangen
      let run = 0
      for (const e of plan) {
        run = e.kind === 'build' || e.kind === 'gap' ? run + 1 : 0
        expect(run).toBeLessThanOrEqual(MAX_PRODUCE_RUN)
      }
      expect(plan[0].kind).toBe('translate')
    }
  })

  it('übt nur, was man schon hatte, und bringt die Lücken der Sätze mit', () => {
    const part = learnedContent(path, done({ l1: 1, l2: 2 }))
    const plans = Array.from({ length: 20 }, (_, i) => planForGrammar(course, 'g2', part, audio, i + 1))
    const ids = new Set(plans.flat().flatMap(itemsOf))
    expect([...ids].sort()).toEqual(['s:s4', 's:s5'])
    expect(plans.some((p) => p.some((e) => e.kind === 'gap' && e.id === 's4'))).toBe(true)
  })

  it('ohne Aufnahmen nichts zum Hören; jede andere Auswahl', () => {
    const plan = planForGrammar(course, 'g2', learned, silent, 3)
    expect(plan.some(isListening)).toBe(false)
    expect(plan.some((e) => e.kind === 'build')).toBe(true)
    const orders = new Set(Array.from({ length: 10 }, (_, i) => planForGrammar(course, 'g2', learned, audio, i + 1).map((e) => e.kind + ('id' in e ? e.id : ''))).map((x) => x.join()))
    expect(orders.size).toBeGreaterThan(1)
  })

  it('höchstens GRAMMAR_SENTENCES Sätze je Runde', () => {
    const many = new Map(sentences)
    const examples: string[] = []
    for (let i = 0; i < 10; i++) {
      many.set(`x${i}`, { id: `x${i}`, zh: '我是学生。', words: ['我|wo3', '是|shi4', '学生|xue2 sheng1'], spoken: '', de: `Satz ${i}` })
      examples.push(`x${i}`)
    }
    const c: CourseIndex = { ...course, sentences: many, grammar: new Map([...grammar, G('g1', 'Der Satz mit 是', ['s2', 's3', ...examples])]) }
    const all = { words: learned.words, sentences: new Set([...learned.sentences, ...examples]) }
    const ids = new Set(planForGrammar(c, 'g1', all, audio, 1).flatMap(itemsOf))
    expect(ids.size).toBe(GRAMMAR_SENTENCES)
  })

  it('weitere Übungssätze kommen erst dazu, wenn man ihre Lektion hatte', () => {
    const c: CourseIndex = { ...course, practice: new Map([['g1', ['s6']]]) }
    const ids = (l: ReturnType<typeof learnedContent>) => new Set(Array.from({ length: 10 }, (_, i) => planForGrammar(c, 'g1', l, audio, i + 1)).flat().flatMap(itemsOf))
    expect([...ids(learnedContent(path, done({ l1: 1, l2: 2 })))].sort()).toEqual(['s:s2', 's:s3'])
    expect([...ids(learned)].sort()).toEqual(['s:s2', 's:s3', 's:s6'])
  })

  it('nichts gelernt, unbekannte Regel oder nur Ein-Wort-Sätze: keine Übungen', () => {
    expect(planForGrammar(course, 'g2', learnedContent(path, done({})), audio, 1)).toEqual([])
    expect(planForGrammar(course, 'gx', learned, audio, 1)).toEqual([])
    expect(planForGrammar(course, 'g0', learned, audio, 1)).toEqual([])
  })
})

describe('Verstehen und Bilden verzahnen', () => {
  const R = (id: string): Exercise => ({ kind: 'translate', id, prompt: 'zh', options: [] })
  const H = (id: string): Exercise => ({ kind: 'translate', id, prompt: 'audio', options: [] })
  const B = (id: string): Exercise => ({ kind: 'build', id, prompt: 'de', tiles: [] })
  const D = (id: string): Exercise => ({ kind: 'build', id, prompt: 'audio', tiles: [] })
  const show = (l: Exercise[]) => l.map((e) => `${e.kind === 'build' ? (e.prompt === 'de' ? 'B' : 'D') : e.kind === 'translate' ? (e.prompt === 'zh' ? 'R' : 'H') : 'L'}${'id' in e ? e.id : ''}`)

  it('beginnt mit Verstehen, höchstens zweimal Bilden am Stück, gelesen vor gehört', () => {
    const out = show(interleave([H('b'), R('a')], [B('a'), B('b'), D('a'), D('b')]))
    expect(out[0]).toBe('Ra')
    expect(out.join(' ').match(/[BD]\w [BD]\w [BD]/)).toBeNull()
    expect(out).toHaveLength(6)
  })

  it('nach dem Gehörten bauen erst nach dem Bauen nach der Übersetzung, nie derselbe Satz direkt hintereinander', () => {
    const out = show(interleave([R('a'), H('b'), R('c')], [D('a'), B('a'), B('b'), D('b'), B('c'), D('c')]))
    for (const id of ['a', 'b', 'c']) expect(out.indexOf(`B${id}`)).toBeLessThan(out.indexOf(`D${id}`))
    for (let i = 1; i < out.length; i++) expect(out[i].slice(1)).not.toBe(out[i - 1].slice(1))
  })

  it('was keinen Platz hat, kommt ans Ende', () => {
    expect(show(interleave([R('a')], [B('a'), B('b'), B('c')]))).toEqual(['Ra', 'Bb', 'Ba', 'Bc'])
    expect(show(interleave([], [B('a')]))).toEqual(['Ba'])
  })
})

describe('searchRules', () => {
  const text: Record<string, { title: string; summary: string }> = {
    a: { title: 'Zählwörter', summary: '他买了一辆车。' },
    b: { title: 'V不了', summary: 'etwas nicht schaffen' },
    c: { title: '了 am Satzende', summary: 'eine Änderung' },
    d: { title: '把', summary: 'das Objekt nach vorn' },
  }
  const rules = Object.keys(text).map((id) => ({ id }))
  const find = (q: string) => searchRules(rules, q, (id) => text[id]).map((r) => r.id)
  it('findet Zeichen und deutsche Stichwörter, alle Wörter der Suche, Treffer im Titel zuerst', () => {
    expect(find('了')).toEqual(['b', 'c', 'a'])
    expect(find('了 satzende')).toEqual(['c'])
    expect(find('OBJEKT')).toEqual(['d'])
    expect(find('  ')).toEqual([])
  })

  it('findet über das Pinyin der Wörter im Titel, ohne Töne und vom Wortanfang an', () => {
    const withPy: Record<string, { title: string; summary: string; pinyin?: string }> = {
      a: { title: 'Bald und allmählich: 快要', summary: '', pinyin: 'kuaiyao' },
      b: { title: 'Wohin damit? 把箱子放在这儿', summary: '', pinyin: 'ba xiangzi fang zai zher' },
      c: { title: 'Ziemlich und besonders: 比较, 特别', summary: '', pinyin: 'bijiao tebie' },
      d: { title: 'Vergleich mit 比', summary: '', pinyin: 'bi' },
    }
    const ids = Object.keys(withPy).map((id) => ({ id }))
    const by = (q: string) => searchRules(ids, q, (id) => withPy[id]).map((r) => r.id)
    expect(by('ba')).toEqual(['a', 'b'])
    expect(by('bǐ')).toEqual(['c', 'd'])
    expect(by('BIJIAO')).toEqual(['c'])
    expect(by('iao')).toEqual([])
    expect(by('fang zai')).toEqual(['b'])
  })

  it('setzt den Suchschlüssel aus den Wörtern einer chinesischen Stelle zusammen (Grundform der Töne)', () => {
    const parts: TextPart[] = [
      { kind: 'de', text: 'Vergleich: ' },
      { kind: 'zh', text: '比较不', words: [[{ ch: '比', syl: 'bi3' }, { ch: '较', syl: 'jiao4' }], [{ ch: '不', syl: 'bu2', base: 'bu4' }]] },
    ]
    expect(pinyinKeyOf(parts)).toBe('bijiao bu')
  })
})
