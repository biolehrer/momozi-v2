import { describe, expect, it } from 'vitest'
import type { GrammarPoint, Lesson, Sentence } from '../content'
import { makeRng } from '../rng'
import type { Word } from '../types'
import { buildIsCorrect } from './answer'
import { buildTiles, meaningTerms, sameMeaning, translationOptions, wordOptions } from './distractors'
import { isIntro, itemsOf, type Exercise } from './exercises'
import { lessonSentenceOwners, mixBlock, planLesson, planPractice, type PlanContext } from './plan'

const W = (s: string, n: string, m: string): [string, Word] => [`${s}|${n}`, { s, n, m }]
const WORDS = new Map<string, Word>([
  W('你', 'ni3', 'du, dir, dich'),
  W('好', 'hao3', 'gut; schön'),
  W('你好', 'ni3 hao3', 'hallo!; guten Tag!'),
  W('我', 'wo3', 'ich, mir, mich'),
  W('是', 'shi4', 'sein; ja'),
  W('老师', 'lao3 shi1', 'Lehrer(in)'),
  W('学生', 'xue2 sheng1', 'Schüler(in); Student(in)'),
  W('大学生', 'da4 xue2 sheng1', 'Student(in)'),
  W('他', 'ta1', 'er, ihm, ihn'),
  W('她', 'ta1', 'sie, ihr (weiblich)'),
  W('这儿', 'zhe4 r5', 'hier'),
  W('这里', 'zhe4 li3', 'hier'),
  W('吗', 'ma5', 'Fragepartikel'),
  W('不', 'bu4', 'nicht; nein'),
  W('谢谢', 'xie4 xie5', 'danke'),
  W('再见', 'zai4 jian4', 'auf Wiedersehen'),
  W('猫', 'mao1', 'Katze'),
  W('狗', 'gou3', 'Hund'),
])
const SENTENCES = new Map<string, Sentence>(
  [
    { id: 's1', zh: '你好！', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 !', de: 'Hallo!' },
    { id: 's2', zh: '我是老师。', words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/shi4/lao3 shi1 .', de: 'Ich bin Lehrer.' },
    { id: 's3', zh: '他是学生。', words: ['他|ta1', '是|shi4', '学生|xue2 sheng1'], spoken: 'ta1/shi4/xue2 sheng1 .', de: 'Er ist Schüler.' },
    { id: 's4', zh: '你是老师吗？', words: ['你|ni3', '是|shi4', '老师|lao3 shi1', '吗|ma5'], spoken: 'ni3/shi4/lao3 shi1/ma5 ?', de: 'Bist du Lehrer?' },
    { id: 's5', zh: '我不是老师。', words: ['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/bu2/shi4/lao3 shi1 .', de: 'Ich bin kein Lehrer.' },
    { id: 's6', zh: '她是老师。', words: ['她|ta1', '是|shi4', '老师|lao3 shi1'], spoken: 'ta1/shi4/lao3 shi1 .', de: 'Sie ist Lehrerin.' },
    { id: 's7', zh: '谢谢！', words: ['谢谢|xie4 xie5'], spoken: 'xie4 xie5 !', de: 'Danke!' },
  ].map((s) => [s.id, s]),
)
const GRAMMAR = new Map<string, GrammarPoint>([
  [
    'g1',
    {
      id: 'g1',
      level: 1,
      title: 'Sätze mit 是',
      summary: 'A ist B.',
      explain: ['…'],
      patterns: [{ form: 'A + 是 + B', de: 'A ist B' }],
      examples: ['s2'],
    },
  ],
])

const LESSON: Lesson = {
  id: 'l2',
  title: 'Ich bin Lehrer',
  kind: 'neu',
  words: ['我|wo3', '是|shi4', '老师|lao3 shi1', '他|ta1', '她|ta1', '学生|xue2 sheng1', '不|bu4'],
  grammar: ['g1'],
  sentences: ['s2', 's3'],
  practice: ['s5', 's6'],
  review: ['s1'],
  drills: [{ s: 's5', gap: 1, wrong: ['吗|ma5'] }],
}

function ctx(seed = 1, audio = true): PlanContext {
  const known = ['你好|ni3 hao3', '谢谢|xie4 xie5', '再见|zai4 jian4', ...LESSON.words]
  return {
    word: (k) => WORDS.get(k),
    sentence: (id) => SENTENCES.get(id),
    grammar: (id) => GRAMMAR.get(id),
    wordAudio: () => audio,
    isName: () => false,
    sentenceAudio: () => audio,
    wordPool: [...LESSON.words, ...known, ...WORDS.keys()],
    tilePool: known,
    sentencePool: ['s2', 's3', 's5', 's6', 's1', 's7', 's4'],
    rng: makeRng(seed),
  }
}

describe('Ablenker', () => {
  it('Bedeutungsbegriffe ohne Klammern und Satzzeichen', () => {
    expect([...meaningTerms('lieben; gern (tun); Liebe')]).toEqual(['lieben', 'gern', 'liebe'])
    expect([...meaningTerms('hallo!; guten Tag!')]).toEqual(['hallo', 'guten tag'])
  })
  it('gleiche Bedeutung erkennen', () => {
    expect(sameMeaning(WORDS.get('这儿|zhe4 r5')!, WORDS.get('这里|zhe4 li3')!)).toBe(true)
    expect(sameMeaning(WORDS.get('学生|xue2 sheng1')!, WORDS.get('大学生|da4 xue2 sheng1')!)).toBe(true)
    expect(sameMeaning(WORDS.get('猫|mao1')!, WORDS.get('狗|gou3')!)).toBe(false)
  })
  it('Wortabfrage: gesuchtes Wort dabei, kein Ablenker mit gleicher Bedeutung', () => {
    for (let seed = 1; seed < 30; seed++) {
      const opts = wordOptions('这儿|zhe4 r5', [...WORDS.keys()], (k) => WORDS.get(k), 4, makeRng(seed))
      expect(opts).toHaveLength(4)
      expect(opts).toContain('这儿|zhe4 r5')
      expect(opts).not.toContain('这里|zhe4 li3')
      expect(new Set(opts).size).toBe(4)
    }
  })
  it('Satzbausteine: alle Wörter des Satzes, Ablenker passen nicht hinein', () => {
    for (let seed = 1; seed < 30; seed++) {
      const s = SENTENCES.get('s3')!
      const tiles = buildTiles(s, [...WORDS.keys()], (k) => WORDS.get(k), 2, makeRng(seed))
      expect(tiles).toHaveLength(5)
      for (const k of s.words) expect(tiles).toContain(k)
      const extra = tiles.filter((k) => !s.words.includes(k))
      expect(extra).not.toContain('大学生|da4 xue2 sheng1') // gleiche Bedeutung wie 学生 (und enthält es)
    }
  })
  it('Satzbausteine: Teile des Satzes taugen nicht als Ablenker', () => {
    const s = SENTENCES.get('s1')! // 你好
    for (let seed = 1; seed < 20; seed++) {
      const extra = buildTiles(s, [...WORDS.keys()], (k) => WORDS.get(k), 2, makeRng(seed)).filter((k) => !s.words.includes(k))
      expect(extra).not.toContain('你|ni3')
      expect(extra).not.toContain('好|hao3')
    }
  })
  it('Übersetzungen: alle verschieden', () => {
    const opts = translationOptions(SENTENCES.get('s2')!, [...SENTENCES.keys()], (id) => SENTENCES.get(id), 3, makeRng(3))
    expect(opts).toHaveLength(3)
    expect(opts).toContain('s2')
    expect(new Set(opts.map((id) => SENTENCES.get(id)!.de)).size).toBe(3)
  })
})

describe('planLesson', () => {
  const plan = planLesson(LESSON, ctx())

  it('jedes neue Wort wird vorgestellt, bevor es abgefragt wird', () => {
    const introduced = new Set<string>()
    for (const e of plan) {
      if (e.kind === 'word-intro') introduced.add(e.key)
      if (e.kind === 'word-choice' && LESSON.words.includes(e.key)) expect(introduced.has(e.key)).toBe(true)
      if (e.kind === 'pairs') for (const k of e.keys.filter((k) => LESSON.words.includes(k))) expect(introduced.has(k)).toBe(true)
    }
    expect([...introduced].sort()).toEqual([...LESSON.words].sort())
  })

  it('Lernsätze werden vorgestellt und dann gebaut, Grammatik vor den Sätzen', () => {
    const at = (pred: (e: Exercise) => boolean) => plan.findIndex(pred)
    const grammar = at((e) => e.kind === 'grammar')
    for (const id of LESSON.sentences) {
      const intro = at((e) => e.kind === 'sentence-intro' && e.id === id)
      const built = at((e) => e.kind === 'build' && e.id === id)
      expect(intro).toBeGreaterThan(grammar)
      expect(built).toBe(intro + 1)
    }
  })

  it('jede Grammatik mit ihren Lernsätzen, erst dann die nächste; geteilte Beispiele nach dem letzten Punkt', () => {
    const point = (id: string, examples: string[]): GrammarPoint => ({ ...GRAMMAR.get('g1')!, id, title: id, examples })
    // g1 zeigt s2 und s3, g2 zeigt s3 und s6; s4 gehört zu keinem Punkt
    const grammar = new Map([point('g1', ['s2', 's3']), point('g2', ['s3', 's6', 's1'])].map((g) => [g.id, g]))
    const lesson: Lesson = { ...LESSON, grammar: ['g1', 'g2'], sentences: ['s6', 's4', 's3', 's2'] }
    const order = planLesson(lesson, { ...ctx(), grammar: (id) => grammar.get(id) })
      .filter((e) => e.kind === 'grammar' || e.kind === 'sentence-intro' || (e.kind === 'build' && lesson.sentences.includes(e.id)))
      .map((e) => (e.kind === 'grammar' ? e.id : `${e.kind === 'build' ? 'bauen' : 'neu'}:${'id' in e ? e.id : ''}`))
    // Lernsätze in ihrer Reihenfolge in der Lektion, s3 erst nach g2, s4 (ohne Punkt) danach
    expect(order.slice(0, 10)).toEqual(['g1', 'neu:s2', 'bauen:s2', 'g2', 'neu:s6', 'bauen:s6', 'neu:s3', 'bauen:s3', 'neu:s4', 'bauen:s4'])
  })

  it('Zuordnung der Sätze: der letzte Grammatikpunkt, der sie nennt', () => {
    const owner = lessonSentenceOwners([
      { id: 'g1', examples: ['a', 'b'] },
      { id: 'g2', examples: ['b', 'c'] },
    ])
    expect(Object.fromEntries(owner)).toEqual({ a: 'g1', b: 'g2', c: 'g2' })
  })

  it('Namen werden vorgestellt, aber nicht abgefragt und nicht als Ablenker angeboten', () => {
    const name = '他|ta1'
    const named = { ...ctx(), isName: (k: string) => k === name, wordPool: ctx().wordPool.filter((k) => k !== name), tilePool: ctx().tilePool }
    for (let seed = 1; seed <= 15; seed++) {
      const plan = planLesson(LESSON, { ...named, rng: makeRng(seed) })
      expect(plan.some((e) => e.kind === 'word-intro' && e.key === name)).toBe(true)
      for (const e of plan) {
        if (e.kind === 'word-choice') {
          expect(e.key).not.toBe(name)
          expect(e.options).not.toContain(name)
        }
        if (e.kind === 'pairs') expect(e.keys).not.toContain(name)
      }
      const practice = planPractice({ words: LESSON.words, sentences: ['s3'] }, { ...named, rng: makeRng(seed) })
      expect(practice.some((e) => (e.kind === 'word-choice' && e.key === name) || (e.kind === 'pairs' && e.keys.includes(name)))).toBe(false)
      expect(practice.some((e) => 'id' in e && e.id === 's3')).toBe(true)
    }
  })

  it('Übungssätze, Lücken und Wiederholung kommen vor', () => {
    const ids = plan.filter((e) => !isIntro(e) && 'id' in e).map((e) => ('id' in e ? e.id : ''))
    expect(ids).toContain('s5')
    expect(ids).toContain('s6')
    expect(ids).toContain('s1')
    expect(plan.some((e) => e.kind === 'gap' && e.id === 's5' && e.options.includes('不|bu4') && e.options.includes('吗|ma5'))).toBe(true)
  })

  it('gleicher Startwert, gleiche Lektion', () => {
    expect(planLesson(LESSON, ctx(7))).toEqual(planLesson(LESSON, ctx(7)))
  })

  it('ohne Aufnahmen keine Hörübungen', () => {
    const silent = planLesson(LESSON, ctx(1, false))
    expect(silent.some((e) => (e.kind === 'word-choice' && e.mode === 'audio-zh') || ('prompt' in e && e.prompt === 'audio'))).toBe(false)
  })

  it('alle Abfragen tragen etwas in die Lernkartei ein', () => {
    for (const e of plan) expect(itemsOf(e).length > 0).toBe(!isIntro(e))
  })
})

describe('mixBlock', () => {
  it('gleiche Übungsart möglichst nicht direkt hintereinander', () => {
    const block: Exercise[] = [
      ...['a', 'b', 'c'].map((id): Exercise => ({ kind: 'translate', id, prompt: 'zh', options: [] })),
      ...['d', 'e', 'f'].map((id): Exercise => ({ kind: 'build', id, prompt: 'de', tiles: [] })),
    ]
    for (let seed = 1; seed < 20; seed++) {
      const out = mixBlock(block, makeRng(seed))
      expect(out).toHaveLength(6)
      for (let i = 1; i < out.length; i++) expect(out[i].kind).not.toBe(out[i - 1].kind)
    }
  })
})

describe('planPractice', () => {
  it('nur die gewählten Inhalte, höchstens size Übungen, keine Vorstellungen', () => {
    const plan = planPractice({ words: LESSON.words, sentences: ['s2', 's3', 's5', 's6'] }, ctx(), undefined, 8)
    expect(plan.length).toBeLessThanOrEqual(8)
    expect(plan.some(isIntro)).toBe(false)
    for (const e of plan) {
      if ('id' in e) expect(['s2', 's3', 's5', 's6']).toContain(e.id)
      if (e.kind === 'word-choice') expect(LESSON.words).toContain(e.key)
    }
  })
})

describe('buildIsCorrect', () => {
  const w = (s: string) => ({ s })
  it('vergleicht den gebauten Satz, nicht die Bausteine', () => {
    expect(buildIsCorrect({ zh: '你好！' }, [w('你好')])).toBe(true)
    expect(buildIsCorrect({ zh: '你好！' }, [w('你'), w('好')])).toBe(true)
    expect(buildIsCorrect({ zh: '我是老师。' }, [w('老师'), w('是'), w('我')])).toBe(false)
  })
  it('weitere richtige Wortstellungen', () => {
    const s = { zh: '我今天去。', alt: ['今天我去。'] }
    expect(buildIsCorrect(s, [w('今天'), w('我'), w('去')])).toBe(true)
    expect(buildIsCorrect(s, [w('我'), w('去'), w('今天')])).toBe(false)
  })
})
