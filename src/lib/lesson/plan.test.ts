import { describe, expect, it } from 'vitest'
import type { GrammarPoint, Lesson, Sentence } from '../content'
import { makeRng } from '../rng'
import type { Word } from '../types'
import { buildIsCorrect } from './answer'
import {
  buildTiles,
  canAssemble,
  canSplit,
  clashes,
  MAX_TILES,
  meaningTerms,
  mentionedIn,
  NO_DISTRACTOR,
  sameMeaning,
  sentenceIndex,
  splitWord,
  translationOptions,
  wordOptions,
  meaningClass,
  mightMeanSame,
  sharedWords,
  soundAffinity,
} from './distractors'
import { sentenceItem, wordItem } from '../memory'
import { dueOf, isIntro, isListening, itemsOf, shownExercise, type Exercise } from './exercises'
import {
  arrange,
  canBuild,
  DUE_SECONDS,
  MAX_PRODUCE_RUN,
  mixBlock,
  PART_SECONDS,
  planLesson,
  planPractice,
  planReview,
  SECONDS,
  secondsOf,
  SENTENCE_EXERCISES_MAX,
  withSilent,
  type PartInput,
  type PlanContext,
} from './plan'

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
    { id: 's8', zh: '你好，老师！', words: ['你好|ni3 hao3', '老师|lao3 shi1'], spoken: 'ni2 hao3 , lao3 shi1 !', de: 'Hallo, Lehrer!' },
    { id: 's9', zh: '你好，我是老师。', words: ['你好|ni3 hao3', '我|wo3', '是|shi4', '老师|lao3 shi1'], spoken: 'ni2 hao3 , wo3/shi4/lao3 shi1 .', de: 'Hallo, ich bin Lehrer.' },
  ].map((s) => [s.id, s]),
)
/** Abwandlungen (`of`): gleiches Muster wie ihr Satz, anderer Inhalt, eigene Übersetzung */
const VARIANTS = new Map<string, Sentence>(
  [
    { id: 'v1', zh: '他不是老师。', words: ['他|ta1', '不|bu4', '是|shi4', '老师|lao3 shi1'], spoken: 'ta1/bu2/shi4/lao3 shi1 .', de: 'Er ist kein Lehrer.', of: 's5' },
    { id: 'v2', zh: '她是学生。', words: ['她|ta1', '是|shi4', '学生|xue2 sheng1'], spoken: 'ta1/shi4/xue2 sheng1 .', de: 'Sie ist Schülerin.', of: 's6' },
    { id: 'v3', zh: '你好，我是学生。', words: ['你好|ni3 hao3', '我|wo3', '是|shi4', '学生|xue2 sheng1'], spoken: 'ni2 hao3 , wo3/shi4/xue2 sheng1 .', de: 'Hallo, ich bin Schüler.', of: 's9' },
    { id: 'v4', zh: '我是学生。', words: ['我|wo3', '是|shi4', '学生|xue2 sheng1'], spoken: 'wo3/shi4/xue2 sheng1 .', de: 'Ich bin Schüler.', of: 's2' },
  ].map((s) => [s.id, s]),
)
/** Kontext, der auch die Abwandlungen kennt */
const withVariants = (c: PlanContext): PlanContext => ({ ...c, sentence: (id) => VARIANTS.get(id) ?? SENTENCES.get(id) })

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
  const known = ['你好|ni3 hao3', '你|ni3', '好|hao3', '谢谢|xie4 xie5', '再见|zai4 jian4', ...LESSON.words]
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
  it('Art der Bedeutung grob am Deutschen', () => {
    expect(meaningClass('hallo!; guten Tag!')).toBe('ausruf')
    expect(meaningClass('wie viel?; wie viele?')).toBe('frage')
    expect(meaningClass('Zimmer; Raum')).toBe('nomen')
    expect(meaningClass('Lehrer(in)')).toBe('nomen')
    expect(meaningClass('lernen; studieren')).toBe('verb')
    expect(meaningClass('(sich) ausruhen')).toBe('verb')
    expect(meaningClass('gut; schön')).toBe('rest')
    expect(meaningClass('ich, mir, mich')).toBe('rest')
    expect(meaningClass('jüngerer Bruder')).toBe('nomen')
    expect(meaningClass('Auto fahren')).toBe('verb')
    expect(meaningClass('acht')).toBe('zahl')
    expect(meaningClass('Zählwort für Bücher, Hefte')).toBe('funktion')
    expect(meaningClass('Fragepartikel')).toBe('funktion')
  })
  it('Klang: gleiche Silben mit anderem Ton, gleicher Anlaut oder Auslaut', () => {
    expect(soundAffinity({ n: 'mai3' }, { n: 'mai4' })).toBe(2)
    expect(soundAffinity({ n: 'hao3' }, { n: 'gao3' })).toBe(1)
    expect(soundAffinity({ n: 'shi4' }, { n: 'shu1' })).toBe(1)
    expect(soundAffinity({ n: 'hao3' }, { n: 'bu4' })).toBe(0)
    expect(soundAffinity({ n: 'ni3 hao3' }, { n: 'hao3' })).toBe(0)
  })
  it('Wortabfrage nach Bedeutung: Ablenker gleicher Art zuerst', () => {
    const pool = [...WORDS.keys()]
    for (let seed = 1; seed < 20; seed++) {
      const opts = wordOptions('猫|mao1', pool, (k) => WORDS.get(k), 3, makeRng(seed))
      // die übrigen Nomen: 狗 Hund, 老师 Lehrer(in), 学生/大学生 (gleiche Bedeutung untereinander, nur eins)
      for (const k of opts) expect(meaningClass(WORDS.get(k)!.m)).toBe('nomen')
    }
  })
  it('Wortabfrage nach dem Gehörten: kein gleich klingendes Wort, ähnlich klingende zuerst', () => {
    const pool = [...WORDS.keys()]
    for (let seed = 1; seed < 20; seed++) {
      const opts = wordOptions('他|ta1', pool, (k) => WORDS.get(k), 4, makeRng(seed), 'audio-zh')
      expect(opts).toContain('他|ta1')
      expect(opts).not.toContain('她|ta1')
    }
    const near = wordOptions('好|hao3', pool, (k) => WORDS.get(k), 2, makeRng(1), 'audio-zh')
    // 好 hǎo: mit einer Silbe und gleichem Auslaut oder Anlaut klingt am ähnlichsten (猫 māo)
    expect(near).toContain('猫|mao1')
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
  it('Wortabfrage: gelernte Wörter vor ungelernten, auch wenn ein ungelerntes besser passt', () => {
    // gelernt: 你好, 谢谢, 老师; 猫 und 狗 noch nicht (wie „Hund“ neben 你好 in der ersten Lektion)
    const known = new Set(['你好|ni3 hao3', '谢谢|xie4 xie5', '老师|lao3 shi1', '再见|zai4 jian4'])
    const pool = ['你好|ni3 hao3', '谢谢|xie4 xie5', '猫|mao1', '狗|gou3', '老师|lao3 shi1', '再见|zai4 jian4']
    for (let seed = 1; seed < 20; seed++) {
      const opts = wordOptions('你好|ni3 hao3', pool, (k) => WORDS.get(k), 4, makeRng(seed), 'de-zh', (k) => known.has(k))
      expect(new Set(opts)).toEqual(known)
    }
    // reicht Gelerntes nicht, füllen ungelernte Wörter auf
    const few = wordOptions('你好|ni3 hao3', pool, (k) => WORDS.get(k), 4, makeRng(1), 'de-zh', (k) => k === '你好|ni3 hao3' || k === '谢谢|xie4 xie5')
    expect(few).toHaveLength(4)
    expect(few).toContain('谢谢|xie4 xie5')
  })
  it('Übersetzungen: zuerst Sätze mit denselben Wörtern, aber keiner, der dasselbe sagen könnte', () => {
    const S = (id: string, zh: string, words: string[], de: string): [string, Sentence] => [id, { id, zh, words, spoken: '', de }]
    const more = new Map<string, Sentence>([
      S('t', '我早上喝茶。', ['我|wo3', '早上|zao3 shang5', '喝|he1', '茶|cha2'], 'Morgens trinke ich Tee.'),
      S('near', '我晚上喝茶。', ['我|wo3', '晚上|wan3 shang5', '喝|he1', '茶|cha2'], 'Abends trinke ich Tee.'),
      S('same', '我早上很喜欢喝茶。', ['我|wo3', '早上|zao3 shang5', '很|hen3', '喜欢|xi3 huan5', '喝|he1', '茶|cha2'], 'Morgens trinke ich gern Tee.'),
      ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((x, i) => S(x, '谢谢！', ['谢谢|xie4 xie5'], `Satz ${i}`)),
    ])
    for (let seed = 1; seed < 20; seed++) {
      const opts = translationOptions(more.get('t')!, [...more.keys()].filter((k) => k !== 't').reverse(), (id) => more.get(id), 4, makeRng(seed))
      expect(opts).toHaveLength(4)
      expect(opts).toContain('t')
      expect(opts).toContain('near')
    }
  })
  it('Übersetzungen: die übrigen Ablenker ähnlich lang wie der Satz', () => {
    const S = (id: string, zh: string, de: string): [string, Sentence] => [id, { id, zh, words: [`${zh}|x`], spoken: '', de }]
    const more = new Map<string, Sentence>([
      S('t', '今天很冷。', 'Heute ist es kalt.'),
      ...['a', 'b', 'c', 'd', 'e', 'f'].map((x, i) => S(x, '这半年浩然的公司特别忙，他每天都很晚才回家。', `Langer Satz ${i}`)),
      ...['k', 'l', 'm'].map((x, i) => S(x, '明天不忙。', `Kurzer Satz ${i}`)),
    ])
    for (let seed = 1; seed < 10; seed++) {
      const opts = translationOptions(more.get('t')!, [...more.keys()].filter((k) => k !== 't'), (id) => more.get(id), 4, makeRng(seed))
      expect(opts.filter((id) => ['k', 'l', 'm'].includes(id))).toHaveLength(3)
    }
  })
  it('Übersetzungen beim Hören: kein Satz, der genau so klingt (他/她)', () => {
    const S = (id: string, zh: string, words: string[], spoken: string, de: string): [string, Sentence] => [id, { id, zh, words, spoken, de }]
    const more = new Map<string, Sentence>([
      S('t', '他是中国人。', ['他|ta1', '是|shi4', '中国人|zhong1 guo2 ren2'], 'ta1/shi4/zhong1 guo2 ren2 .', 'Er ist Chinese.'),
      S('she', '她是中国人。', ['她|ta1', '是|shi4', '中国人|zhong1 guo2 ren2'], 'ta1/shi4/zhong1 guo2 ren2 .', 'Sie ist Chinesin.'),
      S('q', '她是中国人吗？', ['她|ta1', '是|shi4', '中国人|zhong1 guo2 ren2', '吗|ma5'], 'ta1/shi4/zhong1 guo2 ren2/ma5 ?', 'Ist sie Chinesin?'),
      ...['a', 'b', 'c', 'd', 'e'].map((x, i) => S(x, '谢谢！', ['谢谢|xie4 xie5'], 'xie4 xie5 !', `Satz ${i}`)),
    ])
    const pool = [...more.keys()].filter((k) => k !== 't')
    let read = false
    for (let seed = 1; seed < 20; seed++) {
      const heard = translationOptions(more.get('t')!, pool, (id) => more.get(id), 4, makeRng(seed), true)
      expect(heard).not.toContain('she')
      expect(heard).toContain('q') // 吗 hört man
      read ||= translationOptions(more.get('t')!, pool, (id) => more.get(id), 4, makeRng(seed)).includes('she')
    }
    // beim Lesen bleibt 她 eine echte Falle
    expect(read).toBe(true)
  })
  it('Übersetzungen: Sätze, die sich nur in Füllwörtern unterscheiden, könnten dasselbe sagen', () => {
    const s = (...words: string[]) => ({ words: words.map((w) => `${w}|x`) })
    expect(mightMeanSame(s('今天', '冷'), s('今天', '很', '冷'))).toBe(true) // 很
    expect(mightMeanSame(s('今天', '很', '冷'), s('今天', '天气', '很', '冷'))).toBe(true) // OPTIONAL_WITH
    expect(mightMeanSame(s('明天', '见'), s('我们', '明天', '见'))).toBe(true) // Pronomen ergänzt
    expect(mightMeanSame(s('我', '想', '喝', '茶'), s('我', '要', '喝', '茶'))).toBe(true) // INTERCHANGEABLE
    expect(mightMeanSame(s('我', '早上', '喝', '茶'), s('我', '晚上', '喝', '茶'))).toBe(false)
    expect(mightMeanSame(s('他', '是', '老师'), s('她', '是', '老师'))).toBe(false) // beide mit Pronomen
    expect(mightMeanSame(s('他们', '都', '不', '是', '老师'), s('他们', '不', '都', '是', '老师'))).toBe(false)
    expect(sharedWords(s('我', '早上', '喝', '茶'), s('我', '晚上', '喝', '茶'))).toBe(2)
    expect(sharedWords(s('我', '是', '老师'), s('你', '是', '学生'))).toBe(0)
  })
  it('Übersetzungen: keine, die sich nur in der Klammer unterscheiden', () => {
    const more = new Map<string, Sentence>([
      ['a', { id: 'a', zh: '您好！', words: ['您好|nin2 hao3'], spoken: 'nin2 hao3 !', de: 'Guten Tag! (höflich)' }],
      ['b', { id: 'b', zh: '老师好！', words: ['老师|lao3 shi1', '好|hao3'], spoken: 'lao3 shi1 hao3 !', de: 'Guten Tag! (zur Lehrkraft)' }],
      ['c', { id: 'c', zh: '我是老师。', words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/shi4/lao3 shi1 .', de: 'Ich bin Lehrer.' }],
    ])
    for (let seed = 1; seed < 20; seed++) {
      const opts = translationOptions(more.get('a')!, [...more.keys()], (id) => more.get(id), 3, makeRng(seed))
      expect(opts).toContain('a')
      expect(opts).not.toContain('b')
    }
  })
})

describe('Ablenker beim Satzbau', () => {
  const more = new Map<string, Word>([
    ...WORDS,
    W('的', 'de5', 'Partikel für Besitz/Attribut'),
    W('很', 'hen3', 'sehr'),
    W('想', 'xiang3', 'denken; möchten; vermissen'),
    W('要', 'yao4', 'wollen; müssen; brauchen'),
    W('喝', 'he1', 'trinken'),
    W('茶', 'cha2', 'Tee'),
    W('谁', 'shei2', 'wer?'),
    W('您', 'nin2', 'Sie, Ihnen (höflich)'),
    W('中国', 'zhong1 guo2', 'China'),
    W('人', 'ren2', 'Mensch'),
  ])
  const look = (k: string) => more.get(k)
  const S = (id: string, zh: string, words: string[], de: string): Sentence => ({ id, zh, words, spoken: '', de })
  const tea = S('t1', '我想喝茶。', ['我|wo3', '想|xiang3', '喝|he1', '茶|cha2'], 'Ich möchte Tee trinken.')
  const who = S('t2', '他是谁？', ['他|ta1', '是|shi4', '谁|shei2'], 'Wer ist er?')
  const sir = S('t3', '老师好！', ['老师|lao3 shi1', '好|hao3'], 'Guten Tag! (zur Lehrkraft)')
  const polite = S('t4', '您好！', ['您|nin2', '好|hao3'], 'Guten Tag! (höflich)')
  const all = [...more.keys()]
  const extras = (s: Sentence, tiles: string[]) => tiles.filter((k) => !s.words.includes(k))
  const many = (s: Sentence, opts: Parameters<typeof buildTiles>[5] = {}, want = 3) =>
    Array.from({ length: 40 }, (_, i) => extras(s, buildTiles(s, all, look, want, makeRng(i + 1), opts))).flat()

  it('drei Ablenker, wenn genug passende bekannt sind', () => {
    for (let seed = 1; seed < 20; seed++) expect(extras(tea, buildTiles(tea, all, look, 3, makeRng(seed)))).toHaveLength(3)
  })

  it('keine Füllwörter, die man auch zusätzlich einbauen könnte', () => {
    const used = many(SENTENCES.get('s2')!)
    for (const k of used) expect(NO_DISTRACTOR.has(look(k)!.s)).toBe(false)
    expect(used).not.toContain('的|de5')
    expect(used).not.toContain('很|hen3')
  })

  it('kein Wort, das ein Wort des Satzes ersetzen könnte (想 und 要)', () => {
    expect(many(tea)).not.toContain('要|yao4')
  })

  it('吗 nicht in Fragen, wohl aber in Aussagen', () => {
    expect(many(who)).not.toContain('吗|ma5')
    expect(many(SENTENCES.get('s3')!)).toContain('吗|ma5')
  })

  it('nach dem Gehörten nichts, was gleich klingt (他 und 她 sind beide tā)', () => {
    const s3 = SENTENCES.get('s3')!
    expect(many(s3, { audio: true })).not.toContain('她|ta1')
    expect(many(s3)).toContain('她|ta1')
  })

  it('kein Ablenker, der einen gleichwertigen anderen Satz des Kurses ergäbe', () => {
    const course = sentenceIndex([sir, polite, ...SENTENCES.values()])
    // 老师好！ unterscheidet nur der Hinweis „(zur Lehrkraft)“ von 您好！: 您 wäre eine Falle mit zweiter richtiger Lösung
    expect(clashes(sir, look('您|nin2')!, ['老师', '好', '您'], course)).toBe(true)
    expect(many(sir, { course })).not.toContain('您|nin2')
    // ohne Hinweis: ein anderer Satz mit anderer Übersetzung ist eine erlaubte Falle (她是老师 heißt etwas anderes)
    expect(clashes(SENTENCES.get('s2')!, look('她|ta1')!, ['我', '是', '老师', '她'], course)).toBe(false)
  })

  it('mit Hinweis: auch kein Satz mit gemeinsamem Inhaltswort, ganz anderes bleibt eine Falle', () => {
    const thanks = S('t9', '谢谢老师！', ['谢谢|xie4 xie5', '老师|lao3 shi1'], 'Danke! (zur Lehrkraft)')
    const formal = S('t10', '谢谢您！', ['谢谢|xie4 xie5', '您|nin2'], 'Ich danke Ihnen!')
    const bye = S('t11', '老师，再见！', ['老师|lao3 shi1', '再见|zai4 jian4'], 'Auf Wiedersehen! (zur Lehrkraft)')
    const course = sentenceIndex([thanks, formal, bye, sir, polite])
    // 谢谢您 wäre beim Dank an die Lehrkraft auch richtig
    expect(clashes(thanks, look('您|nin2')!, ['谢谢', '老师', '您'], course)).toBe(true)
    // 老师好 „Guten Tag!“ ist kein Abschied
    expect(clashes(bye, look('好|hao3')!, ['老师', '再见', '好'], course)).toBe(false)
  })

  it('nichts, was der deutsche Satz ausspricht (Essen und 吃 „essen“)', () => {
    const eat = W('吃', 'chi1', 'essen')[1]
    expect(mentionedIn('Magst du chinesisches Essen?', eat)).toBe(true)
    expect(mentionedIn('Ich trinke Tee.', look('喝|he1')!)).toBe(true)
    expect(mentionedIn('Trinkst du Tee?', look('喝|he1')!)).toBe(true)
    // mehrteilige Bedeutungen als Wortfolge, Hinweise in Klammern zählen nicht
    expect(mentionedIn('Guten Tag!', look('你好|ni3 hao3')!)).toBe(true)
    expect(mentionedIn('Sie ist Lehrerin.', look('您|nin2')!)).toBe(true)
    expect(mentionedIn('Ich bin Lehrer.', look('您|nin2')!)).toBe(false)
    expect(mentionedIn('Ich bin Lehrer.', look('喝|he1')!)).toBe(false)
  })

  it('keine Pronomen in Sätzen ohne Pronomen (你 vor einer Aufforderung wäre auch richtig)', () => {
    const go = S('t8', '喝茶吧！', ['喝|he1', '茶|cha2', '吧|ba5'], 'Trink doch Tee!')
    const used = many(go)
    for (const p of ['你|ni3', '我|wo3', '他|ta1', '她|ta1', '您|nin2']) expect(used).not.toContain(p)
    expect(many(SENTENCES.get('s3')!)).toContain('她|ta1')
  })

  it('nach 喜欢, 爱, 想 und 要 kein 吃 oder 喝, die dort auch fehlen dürften', () => {
    const like = S('t6', '我喜欢茶。', ['我|wo3', '喜欢|xi3 huan5', '茶|cha2'], 'Ich mag Tee.')
    const words = new Map([...more, W('喜欢', 'xi3 huan5', 'mögen'), W('吃', 'chi1', 'essen')])
    const used = Array.from({ length: 40 }, (_, i) => buildTiles(like, [...words.keys()], (k) => words.get(k), 3, makeRng(i + 1))).flat()
    expect(used).not.toContain('喝|he1')
    expect(used).not.toContain('吃|chi1')
  })

  it('Wörter, die im Kurs mit denen des Satzes vorkommen, zuerst', () => {
    // 中国 und 人 stehen im Kurs mit 老师 in einem Satz, 猫 und 狗 nie; dazu viele andere Sätze wie in einem echten Kurs
    const filler = Array.from({ length: 100 }, (_, i) => S(`f${i}`, '', [`词${i}|ci2`], ''))
    const t7 = S('t7', '老师是中国人。', ['老师|lao3 shi1', '是|shi4', '中国|zhong1 guo2', '人|ren2'], 'Der Lehrer ist Chinese.')
    const course = sentenceIndex([...SENTENCES.values(), t7, ...filler])
    expect(course.together('老师', '中国')).toBe(true)
    expect(course.together('老师', '猫')).toBe(false)
    // sehr häufige Wörter verbinden nichts
    expect(sentenceIndex([...SENTENCES.values(), t7]).together('老师', '中国')).toBe(false)
    const lehrer = SENTENCES.get('s2')!
    const near = ['你|ni3', '你好|ni3 hao3', '她|ta1', '吗|ma5', '不|bu4', '中国|zhong1 guo2', '人|ren2']
    const seen = new Set<string>()
    for (let seed = 1; seed < 30; seed++) {
      const d = extras(lehrer, buildTiles(lehrer, all, look, 3, makeRng(seed), { course }))
      expect(d).toHaveLength(3)
      for (const k of d) seen.add(k)
    }
    expect([...seen].sort()).toEqual([...near].sort())
  })

  it('Verzeichnis der Sätze ändert nichts an den Antworten, macht sie nur schneller', () => {
    const all = new Map([...SENTENCES, ...VARIANTS])
    const course = sentenceIndex(all.values())
    // dieselben Partner wie together, dieselben Sätze wie sharedWords > 0, die Abwandlungen je Satz
    for (const a of ['老师', '学生', '你好'])
      for (const b of ['老师', '学生', '你好', '谢谢', '不']) expect(course.partners(a).has(b)).toBe(course.together(a, b))
    for (const t of all.values())
      expect([...course.sharing(t)].sort()).toEqual([...all.values()].filter((s) => sharedWords(t, s) > 0).map((s) => s.id).sort())
    expect([...course.variants('s9')]).toEqual(['v3'])
    const look = (id: string) => all.get(id)
    for (const t of all.values())
      for (let seed = 1; seed < 20; seed++) {
        const pool = [...all.keys()]
        expect(translationOptions(t, pool, look, 3, makeRng(seed), seed % 2 === 0, course)).toEqual(translationOptions(t, pool, look, 3, makeRng(seed), seed % 2 === 0))
      }
  })

  it('höchstens MAX_TILES Bausteine, aber ein Ablenker, wenn möglich', () => {
    const long = S('t5', '你好你好我是中国人谢谢再见', ['你好|ni3 hao3', '你好|ni3 hao3', '我|wo3', '是|shi4', '中国|zhong1 guo2', '人|ren2', '谢谢|xie4 xie5', '再见|zai4 jian4'], 'x')
    for (let seed = 1; seed < 10; seed++) {
      expect(buildTiles(SENTENCES.get('s9')!, all, look, 9, makeRng(seed)).length).toBeLessThanOrEqual(MAX_TILES)
      expect(extras(long, buildTiles(long, all, look, 3, makeRng(seed)))).toHaveLength(1)
    }
  })

  it('kürzlich Gelerntes zuerst: Ablenker aus den vorn stehenden Wörtern des Vorrats', () => {
    const recent = ['猫|mao1', '狗|gou3', '谢谢|xie4 xie5']
    const pool = [...recent, ...all.filter((k) => !recent.includes(k))]
    // die ersten zwölf Wörter des Vorrats, die nicht im Satz stehen
    const head = pool.filter((k) => !tea.words.includes(k)).slice(0, 12)
    for (let seed = 1; seed < 10; seed++) {
      const d = extras(tea, buildTiles(tea, pool, look, 3, makeRng(seed)))
      expect(d.every((k) => head.includes(k))).toBe(true)
    }
  })

  it('Zeichen aus Bausteinen legen, jeder höchstens einmal', () => {
    expect(canAssemble('老师您好', ['老师', '好', '您'])).toBe(true)
    expect(canAssemble('你好', ['你', '好'])).toBe(true)
    expect(canAssemble('好好', ['好'])).toBe(false)
    expect(canAssemble('你们好', ['你', '好'])).toBe(false)
  })
})

describe('planLesson', () => {
  const plan = planLesson(LESSON, ctx())

  it('Wörter erschließen: die Frage steht direkt vor der Karte des Worts und kostet keine Richtzeit', () => {
    const guess: Exercise = { kind: 'infer', key: '学生|xue2 sheng1', options: ['学生|xue2 sheng1'] }
    const withInfer = planLesson(LESSON, { ...ctx(), infer: (k) => (k === '学生|xue2 sheng1' ? guess : undefined) })
    const at = withInfer.findIndex((e) => e.kind === 'infer')
    expect(withInfer[at + 1]).toEqual({ kind: 'word-intro', key: '学生|xue2 sheng1' })
    expect(withInfer.filter((e) => e.kind === 'infer')).toHaveLength(1)
    expect(secondsOf([guess])).toBe(0)
    expect(isIntro(guess)).toBe(true)
  })

  it('Einschub „Unterschied“ je Gruppe einmal, nach den neuen Wörtern und vor der Grammatik, ohne Richtzeit', () => {
    // 他 und 她 gleichen sich (nur zum Testen), 学生 und 老师 auch
    const groups: Record<string, string[]> = { '她|ta1': ['ta'], '学生|xue2 sheng1': ['ta', 'schule'] }
    const withCompare = planLesson(LESSON, { ...ctx(), compare: (k) => groups[k] ?? [] })
    const usage = withCompare.filter((e) => e.kind === 'usage')
    expect(usage).toEqual([
      { kind: 'usage', group: 'ta', key: '学生|xue2 sheng1' },
      { kind: 'usage', group: 'schule', key: '学生|xue2 sheng1' },
    ])
    const at = withCompare.indexOf(usage[0])
    const lastWord = Math.max(...withCompare.map((e, i) => (e.kind === 'word-intro' || e.kind === 'pairs' ? i : -1)))
    expect(at).toBeGreaterThan(lastWord)
    expect(at).toBeLessThan(withCompare.findIndex((e) => e.kind === 'grammar'))
    expect(SECONDS.usage).toBe(0)
    expect(withCompare.filter((e) => e.kind !== 'usage')).toEqual(plan)
  })

  it('jedes neue Wort wird vorgestellt, bevor es abgefragt wird', () => {
    const introduced = new Set<string>()
    for (const e of plan) {
      if (e.kind === 'word-intro') introduced.add(e.key)
      if (e.kind === 'word-choice' && LESSON.words.includes(e.key)) expect(introduced.has(e.key)).toBe(true)
      if (e.kind === 'pairs') for (const k of e.keys.filter((k) => LESSON.words.includes(k))) expect(introduced.has(k)).toBe(true)
    }
    expect([...introduced].sort()).toEqual([...LESSON.words].sort())
  })

  it('Ablenker gleich nach der Vorstellung: nie ein Wort des Teils, dessen Karte erst noch kommt', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const known = new Set(['你好|ni3 hao3', '你|ni3', '好|hao3', '谢谢|xie4 xie5', '再见|zai4 jian4'])
      const p = planLesson(LESSON, { ...ctx(seed), isKnown: (k) => known.has(k) })
      const introduced = new Set<string>()
      for (const e of p) {
        if (e.kind === 'word-intro') introduced.add(e.key)
        if (e.kind === 'grammar') break
        if (e.kind === 'word-choice') for (const k of e.options) if (LESSON.words.includes(k)) expect(introduced.has(k)).toBe(true)
      }
    }
  })

  it('nach höchstens zwei neuen Wortkarten kommt eine Abfrage', () => {
    const known = new Set(['你好|ni3 hao3', '你|ni3', '好|hao3', '谢谢|xie4 xie5', '再见|zai4 jian4'])
    for (const seed of [1, 2, 3]) {
      let run = 0
      for (const e of planLesson(LESSON, { ...ctx(seed), isKnown: (k) => known.has(k) })) {
        if (e.kind === 'grammar') break
        run = e.kind === 'word-intro' ? run + 1 : e.kind === 'word-choice' ? 0 : run
        expect(run).toBeLessThanOrEqual(2)
      }
    }
  })

  it('ganz am Anfang (nichts bekannt): lieber drei Antworten aus Gezeigtem als Unbekanntes', () => {
    const first = planLesson({ ...LESSON, words: ['我|wo3', '是|shi4', '老师|lao3 shi1', '他|ta1'] }, { ...ctx(), isKnown: () => false })
    const choices = first.filter((e) => e.kind === 'word-choice').slice(0, 3)
    for (const e of choices) {
      if (e.kind !== 'word-choice') continue
      expect(e.options).toHaveLength(3)
      expect([...e.options].sort()).toEqual(['我|wo3', '是|shi4', '老师|lao3 shi1'].sort())
    }
  })

  it('Lernsätze werden nicht vorgestellt, sondern gleich nach ihrer Grammatik gebaut', () => {
    const at = (pred: (e: Exercise) => boolean) => plan.findIndex(pred)
    const grammar = at((e) => e.kind === 'grammar')
    LESSON.sentences.forEach((id, i) => {
      const first = at((e) => 'id' in e && e.id === id)
      expect(plan[first]).toMatchObject({ kind: 'build', id, prompt: 'de' })
      expect(first).toBe(grammar + 1 + i)
    })
    expect(plan.some((e) => (e.kind as string) === 'sentence-intro')).toBe(false)
  })

  it('jede Grammatik mit ihren Lernsätzen, erst dann die nächste; geteilte Beispiele nach dem letzten Punkt', () => {
    const point = (id: string, examples: string[]): GrammarPoint => ({ ...GRAMMAR.get('g1')!, id, title: id, examples })
    // g1 zeigt s2 und s3, g2 zeigt s3 und s6; s4 gehört zu keinem Punkt
    const grammar = new Map([point('g1', ['s2', 's3']), point('g2', ['s3', 's6', 's1'])].map((g) => [g.id, g]))
    const lesson: Lesson = { ...LESSON, grammar: ['g1', 'g2'], sentences: ['s6', 's4', 's3', 's2'] }
    const order = planLesson(lesson, { ...ctx(), grammar: (id) => grammar.get(id) })
      .filter((e) => e.kind === 'grammar' || (e.kind === 'build' && lesson.sentences.includes(e.id)))
      .map((e) => (e.kind === 'grammar' ? e.id : `bauen:${'id' in e ? e.id : ''}`))
    // Lernsätze in ihrer Reihenfolge in der Lektion, s3 erst nach g2, s4 (ohne Punkt) danach. g2 zeigt s6 als
    // Beispiel, gebaut wird es erst im Übungsblock; s2 ist der einzige Satz von g1 und wird gleich gebaut
    expect(order.slice(0, 5)).toEqual(['g1', 'bauen:s2', 'g2', 'bauen:s3', 'bauen:s4'])
  })

  it('die Grammatikkarte zeigt einen ihrer Lernsätze als Beispiel, gebaut wird es sicher im Übungsblock', () => {
    const point = (id: string, examples: string[]): GrammarPoint => ({ ...GRAMMAR.get('g1')!, id, title: id, examples })
    const grammar = new Map([point('g1', ['s2', 's3', 's6'])].map((g) => [g.id, g]))
    const lesson: Lesson = { ...LESSON, grammar: ['g1'], sentences: ['s3', 's2', 's6'] }
    for (let seed = 1; seed <= 10; seed++) {
      const plan = planLesson(lesson, { ...ctx(seed), grammar: (id) => grammar.get(id) }, undefined, { keepAll: true, seconds: 60 })
      const card = plan.findIndex((e) => e.kind === 'grammar')
      expect(plan[card]).toEqual({ kind: 'grammar', id: 'g1', example: 's3' })
      // gleich danach die übrigen Lernsätze, das Beispiel nicht
      expect(plan.slice(card + 1, card + 3).map((e) => ('id' in e ? `${e.kind}:${e.id}` : e.kind))).toEqual(['build:s2', 'build:s6'])
      // im Übungsblock auf jeden Fall nach der Übersetzung gebaut, auch wenn die Zeit knapp ist
      expect(plan.slice(card + 3).some((e) => e.kind === 'build' && e.id === 's3' && e.prompt === 'de')).toBe(true)
    }
  })

  it('nach einer Grammatikkarte höchstens zweimal bauen, weitere Lernsätze sicher im Übungsblock', () => {
    const point = (id: string, examples: string[]): GrammarPoint => ({ ...GRAMMAR.get('g1')!, id, title: id, examples })
    const grammar = new Map([point('g1', ['s2', 's3', 's5', 's6', 's9'])].map((g) => [g.id, g]))
    const lesson: Lesson = { ...LESSON, grammar: ['g1'], sentences: ['s2', 's3', 's5', 's6', 's9'], practice: [], drills: [] }
    for (let seed = 1; seed <= 10; seed++) {
      const plan = planLesson(lesson, { ...ctx(seed), grammar: (id) => grammar.get(id) }, undefined, { keepAll: true, seconds: PART_SECONDS })
      const card = plan.findIndex((e) => e.kind === 'grammar')
      // s2 steht als Beispiel auf der Karte, gleich danach zwei Lernsätze, dann etwas zum Verstehen
      expect(plan.slice(card + 1, card + 4).map(label)).toEqual(['build:s3', 'build:s5', expect.not.stringMatching(/^(build|gap)/)])
      // s6 und s9 baut man im Übungsblock auf jeden Fall nach der Übersetzung
      for (const id of ['s6', 's9']) expect(plan.slice(card + 3).some((e) => e.kind === 'build' && e.id === id && e.prompt === 'de')).toBe(true)
      expect(longestProduceRun(plan)).toBeLessThanOrEqual(MAX_PRODUCE_RUN)
    }
  })

  it('übrige Lernsätze ohne Grammatik ebenso', () => {
    const lesson: Lesson = { ...LESSON, grammar: [], sentences: ['s2', 's3', 's5', 's6'], practice: [], drills: [] }
    for (let seed = 1; seed <= 10; seed++) {
      const plan = planLesson(lesson, ctx(seed), undefined, { keepAll: true, seconds: PART_SECONDS })
      const first = plan.findIndex((e) => e.kind === 'build')
      expect(plan.slice(first, first + 3).map(label)).toEqual(['build:s2', 'build:s3', expect.not.stringMatching(/^(build|gap)/)])
      for (const id of ['s5', 's6']) expect(plan.slice(first + 2).some((e) => e.kind === 'build' && e.id === id && e.prompt === 'de')).toBe(true)
      expect(longestProduceRun(plan)).toBeLessThanOrEqual(MAX_PRODUCE_RUN)
    }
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

describe('arrange', () => {
  const w = (key: string, mode: 'zh-de' | 'de-zh' = 'zh-de'): Exercise => ({ kind: 'word-choice', key, mode, options: [key] })
  const t = (id: string, prompt: 'zh' | 'audio' = 'zh'): Exercise => ({ kind: 'translate', id, prompt, options: [] })
  const b = (id: string, prompt: 'de' | 'audio' = 'de'): Exercise => ({ kind: 'build', id, prompt, tiles: [] })
  const g = (id: string): Exercise => ({ kind: 'gap', id, gap: 0, options: [] })
  const show = (ex: Exercise[]) =>
    ex
      .map((e) => {
        if (e.kind === 'word-choice') return (e.mode === 'zh-de' ? '' : 'd') + e.key
        if (e.kind === 'build') return `${e.prompt === 'de' ? 'B' : 'D'}:${e.id}`
        if (e.kind === 'gap') return `G:${e.id}`
        return 'id' in e ? `${e.kind === 'translate' && e.prompt === 'audio' ? 'H' : 'T'}:${e.id}` : e.kind
      })
      .join(' ')
  const produces = (e: Exercise | undefined) => e?.kind === 'build' || e?.kind === 'gap'
  const sentenceOf = (e: Exercise | undefined) => (e && (e.kind === 'translate' || produces(e)) && 'id' in e ? e.id : undefined)

  it('Bilden verteilt über den Block, nicht am Anfang', () => {
    expect(show(arrange([w('1'), w('2'), w('3'), w('4'), w('5'), w('6')], [b('a'), b('b'), b('c')]))).toBe('1 B:a 2 3 B:b 4 5 B:c 6')
  })

  it('denselben Satz erst verstehen, kurz danach bilden, nicht direkt hintereinander', () => {
    expect(show(arrange([w('1'), t('a'), w('2'), w('3')], [b('a')]))).toBe('1 T:a 2 B:a 3')
    // zweimal zu verstehen: Bauen geht nach dem ersten Mal; b ist nur zu bilden und kommt an seiner Stelle
    expect(show(arrange([t('a'), w('1'), w('2'), t('a'), w('3')], [b('a'), b('b')]))).toBe('1 T:a 2 B:a 3 B:b T:a')
    // was danach zu bilden ist, unter gleich schweren zuerst verstehen; die nur zu verstehenden halten danach Abstand
    expect(show(arrange([t('x'), w('1'), t('y'), w('2'), t('a'), w('3')], [b('a', 'audio')]))).toBe('T:a 1 D:a T:x 2 T:y 3')
  })

  it('leicht beginnen: lesen vor hören, Wort erkennen vor Wort schreiben', () => {
    const out = show(arrange([t('a', 'audio'), t('b'), w('3', 'de-zh'), w('1'), t('c', 'audio'), t('d'), w('2')], []))
    expect(out).toBe('T:b 1 H:a d3 T:d 2 H:c')
  })

  it('mehr zu bilden als zu verstehen: höchstens zweimal am Stück, solange es noch etwas zu verstehen gibt', () => {
    const out = arrange([t('a'), t('b'), t('c')], [b('a'), g('a'), b('b'), g('b'), b('c'), g('c')])
    const lastUnderstood = out.length - 1 - [...out].reverse().findIndex((e) => !produces(e))
    out.slice(0, lastUnderstood).forEach((e, i) => expect(produces(e) && produces(out[i + 1]) && produces(out[i + 2])).toBe(false))
    expect(produces(out[0])).toBe(false)
  })

  it('sonst dreimal Bilden am Stück: etwas zum Verstehen rückt dazwischen, wo es geht', () => {
    expect(show(arrange([w('0'), t('b')], [b('a'), b('b'), g('b')]))).toBe('T:b B:a B:b 0 G:b')
    expect(show(arrange([t('a'), t('b')], [b('a'), g('b'), b('c')]))).toBe('T:b B:c T:a G:b B:a')
  })

  it('bleibt nur derselbe Satz übrig, rückt eine Übung so, dass er nicht direkt hintereinander kommt', () => {
    expect(show(arrange([t('a'), w('1'), t('a')], [b('a'), b('c')]))).toBe('T:a 1 T:a B:c B:a')
  })

  it('davor: nicht mit demselben Satz weiter, dort schon gebaute Sätze lassen sich gleich bilden', () => {
    expect(show(arrange([t('a'), t('b'), w('1')], [], [b('a')]))).toBe('1 T:a T:b')
    const understand = [t('x'), w('1'), t('y'), w('2'), t('a'), w('3')]
    expect(show(arrange(understand, [b('a', 'audio')], [b('a')]))).toBe('T:x 1 T:y D:a 2 T:a 3')
  })

  it('zufällige Blöcke: alles genau einmal, Regeln eingehalten', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = makeRng(seed)
      const pick = (n: number) => Math.floor(rng() * n)
      const understand: Exercise[] = []
      const produce: Exercise[] = []
      for (let i = 0; i < 3 + pick(6); i++) understand.push(w(String(i), pick(2) ? 'zh-de' : 'de-zh'))
      const ids = ['a', 'b', 'c', 'd', 'e'].slice(0, 1 + pick(5))
      for (const id of ids) {
        if (pick(4)) understand.push(t(id, pick(2) ? 'zh' : 'audio'))
        for (let k = pick(3); k > 0; k--) produce.push(pick(3) ? b(id, pick(2) ? 'de' : 'audio') : g(id))
      }
      const before = pick(2) ? [b(ids[0])] : []
      const out = arrange(mixBlock(understand, rng), mixBlock(produce, rng), before)
      expect([...out].sort((x, y) => show([x]).localeCompare(show([y])))).toEqual(
        [...understand, ...produce].sort((x, y) => show([x]).localeCompare(show([y]))),
      )
      // nie mit Bilden anfangen, solange es etwas zu verstehen gibt
      expect(produces(out[0])).toBe(false)
      out.forEach((e, i) => {
        const id = sentenceOf(e)
        // nicht im Block zu verstehen oder davor gebaut: frei, sonst erst nach dem ersten Verstehen
        const understood = out.findIndex((x) => x.kind === 'translate' && x.id === id)
        if (produces(e) && understood >= 0 && !before.some((x) => sentenceOf(x) === id)) expect(understood).toBeLessThan(i)
      })
      // genug anderes dazwischen (mindestens so viele Wörter wie Satzübungen): derselbe Satz nie direkt hintereinander
      const sentenceItems = out.filter((e) => sentenceOf(e)).length
      if (out.length - sentenceItems >= sentenceItems)
        out.forEach((e, i) => sentenceOf(e) && expect(sentenceOf(i ? out[i - 1] : before.at(-1))).not.toBe(sentenceOf(e)))
    }
  })

  it('nur eine der beiden Listen', () => {
    expect(arrange([], [b('a'), b('b')])).toEqual([b('a'), b('b')])
    expect(show(arrange([w('1'), t('a')], []))).toBe('T:a 1')
    expect(arrange([], [])).toEqual([])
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
    const hello = { zh: '你好！', words: ['你好|ni3 hao3'] }
    expect(buildIsCorrect(hello, [w('你好')])).toBe(true)
    expect(buildIsCorrect(hello, [w('你'), w('好')])).toBe(true)
    expect(buildIsCorrect(SENTENCES.get('s2')!, [w('老师'), w('是'), w('我')])).toBe(false)
  })
  it('weitere richtige Wortstellungen', () => {
    const s = { zh: '我今天去。', alt: ['今天我去。'], words: ['我|wo3', '今天|jin1 tian1', '去|qu4'] }
    expect(buildIsCorrect(s, [w('今天'), w('我'), w('去')])).toBe(true)
    expect(buildIsCorrect(s, [w('我'), w('去'), w('今天')])).toBe(false)
  })
})

/** wie in setup.ts: zusammengesetzte Wörter im Wechsel ganz und zerlegt, angefangen mit ganz */
function alternating(c: PlanContext): PlanContext {
  let split = true
  return { ...c, splitTiles: () => (split = !split) }
}
const lookup = (k: string) => WORDS.get(k)
/** Beginn des Übungsblocks: nach dem ersten Bauen des letzten Lernsatzes */
const blockStart = (plan: Exercise[], learn: readonly string[]) =>
  Math.max(...learn.map((id) => plan.findIndex((e) => e.kind === 'build' && e.id === id))) + 1
const builds = (plan: Exercise[]) => plan.filter((e): e is Extract<Exercise, { kind: 'build' }> => e.kind === 'build')
/** wie oft höchstens Bilden (bauen, Lücken) am Stück */
function longestProduceRun(plan: readonly Exercise[]): number {
  let longest = 0
  let run = 0
  for (const e of plan) {
    run = e.kind === 'build' || e.kind === 'gap' ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  return longest
}
const label = (e: Exercise | undefined) => (e && 'id' in e ? `${e.kind}:${e.id}` : e?.kind)

describe('Satzbau', () => {
  it('ein Wort allein ist kein Satz: nie bauen, sondern verstehen', () => {
    expect(canBuild(SENTENCES.get('s1')!)).toBe(false)
    expect(canBuild(SENTENCES.get('s8')!)).toBe(true)
    const lesson: Lesson = { ...LESSON, sentences: ['s1', 's2'], practice: ['s7', 's5'] }
    for (let seed = 1; seed <= 10; seed++) {
      const plans = [
        planLesson(lesson, ctx(seed)),
        planLesson(lesson, ctx(seed, false)),
        planPractice({ words: [], sentences: ['s1', 's7', 's2', 's5'] }, ctx(seed)),
        planReview({ words: [], sentences: ['s1', 's7', 's2'] }, ctx(seed)),
      ]
      for (const plan of plans) expect(builds(plan).some((e) => e.id === 's1' || e.id === 's7')).toBe(false)
      const plan = plans[0]
      expect(plan.find((e) => 'id' in e && e.id === 's1')).toMatchObject({ kind: 'translate', id: 's1' })
      expect(plan.some((e) => e.kind === 'translate' && e.id === 's7')).toBe(true)
    }
  })

  it('zusammengesetzte Wörter: Zerlegung in bekannte Wörter mit denselben Silben, möglichst wenige Teile', () => {
    const known = new Set(['你|ni3', '好|hao3', '谢|xie4', '学生|xue2 sheng1'])
    expect(splitWord('你好|ni3 hao3', lookup, known)).toEqual(['你|ni3', '好|hao3'])
    expect(splitWord('你好|ni3 hao3', lookup, new Set(['你|ni3']))).toBeNull()
    expect(splitWord('谢谢|xie4 xie5', lookup, known)).toBeNull() // 谢 mit Ton 5 ist kein Wort
    expect(splitWord('你|ni3', lookup, known)).toBeNull()
    const more = new Map<string, Word>([
      ['大学生|da4 xue2 sheng1', { s: '大学生', n: 'da4 xue2 sheng1', m: 'Student' }],
      ['中国|Zhong1 guo2', { s: '中国', n: 'Zhong1 guo2', m: 'China' }],
    ])
    const all = new Set(['大|da4', '学|xue2', '生|sheng1', '学生|xue2 sheng1', '中|zhong1', '国|guo2'])
    expect(splitWord('大学生|da4 xue2 sheng1', (k) => more.get(k), all)).toEqual(['大|da4', '学生|xue2 sheng1'])
    expect(splitWord('中国|Zhong1 guo2', (k) => more.get(k), all)).toEqual(['中|zhong1', '国|guo2'])
  })

  it('zerlegte Bausteine: dieselben Zeichen, der gebaute Satz zählt, Teile sind keine Ablenker', () => {
    const s = SENTENCES.get('s8')!
    const pool = ctx().tilePool
    expect(canSplit(s, pool, lookup)).toBe(true)
    expect(canSplit(SENTENCES.get('s2')!, pool, lookup)).toBe(false)
    for (let seed = 1; seed < 20; seed++) {
      const tiles = buildTiles(s, pool, lookup, 2, makeRng(seed), { split: true })
      expect(tiles).toContain('你|ni3')
      expect(tiles).toContain('好|hao3')
      expect(tiles).not.toContain('你好|ni3 hao3')
      expect(tiles).toHaveLength(5)
      expect(buildTiles(s, pool, lookup, 2, makeRng(seed))).toContain('你好|ni3 hao3')
    }
    expect(buildIsCorrect(s, ['你|ni3', '好|hao3', '老师|lao3 shi1'].map((k) => WORDS.get(k)!))).toBe(true)
  })

  it('im Wechsel ganz und zerlegt; Lernsätze werden beim ersten Bauen ganz gebaut', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const review = builds(planReview({ words: [], sentences: ['s8', 's9', 's2'] }, alternating(ctx(seed))))
      const withHello = review.filter((e) => e.id !== 's2')
      expect(withHello.some((e) => e.tiles.includes('你好|ni3 hao3'))).toBe(true)
      expect(withHello.some((e) => e.tiles.includes('你|ni3') && e.tiles.includes('好|hao3'))).toBe(true)
      const lesson = planLesson({ ...LESSON, sentences: ['s8', 's9'], grammar: [] }, alternating(ctx(seed)))
      // auch Lernsätze, die erst im Übungsblock gebaut werden (nach zwei Lernsätzen am Stück)
      const fourInARow: Lesson = { ...LESSON, sentences: ['s2', 's3', 's8', 's9'], grammar: [], practice: [], drills: [] }
      const later = planLesson(fourInARow, alternating(ctx(seed)), undefined, { keepAll: true, seconds: PART_SECONDS })
      for (const plan of [lesson, later])
        for (const id of ['s8', 's9']) {
          const first = plan.find((e): e is Extract<Exercise, { kind: 'build' }> => e.kind === 'build' && e.id === id)
          expect(first?.tiles).toContain('你好|ni3 hao3')
        }
    }
  })
})

describe('Teile einer Lektion', () => {
  const part = {
    words: ['我|wo3', '是|shi4', '老师|lao3 shi1'],
    grammar: ['g1'],
    sentences: ['s2'],
    practice: ['s5', 's6', 's9'],
    review: ['s1'],
    drills: [{ s: 's5', gap: 1, wrong: ['吗|ma5'] }],
  }
  const opts = { seconds: PART_SECONDS, keepAll: true, earlier: { sentences: ['s3', 's4'], words: ['他|ta1', '学生|xue2 sheng1'] } }
  const due = { words: ['谢谢|xie4 xie5'], sentences: ['s7'] }

  it('jeder Übungssatz in zwei Formen (mit Lücke: verstehen und Lücke), Abwandlungen, frühere Teile; in der Richtzeit', () => {
    const variants = ['v1', 'v2', 'v3', 'v4']
    for (let seed = 1; seed <= 10; seed++) {
      const plan = planLesson({ ...part, variants }, withVariants(alternating(ctx(seed))), due, opts)
      const count = (id: string) => plan.filter((e) => !isIntro(e) && 'id' in e && e.id === id).length
      for (const id of part.practice) expect(count(id)).toBe(SENTENCE_EXERCISES_MAX)
      expect(plan.some((e) => e.kind === 'gap' && e.id === 's5')).toBe(true)
      expect(plan.some((e) => e.kind === 'build' && e.id === 's5')).toBe(false)
      for (const id of variants) expect(count(id)).toBe(1)
      expect(count('s3') + count('s4')).toBeGreaterThan(0)
      expect(secondsOf(plan)).toBeLessThanOrEqual(PART_SECONDS)
      expect(secondsOf(plan)).toBeGreaterThan(PART_SECONDS - 25)
    }
  })

  it('kein Satz öfter als zweimal im Teil, der ihn einführt (Lernsätze: bauen und verstehen)', () => {
    const lessons: PartInput[] = [part, LESSON, { ...LESSON, drills: [] }, { ...part, variants: ['v1', 'v2'] }, { ...LESSON, sentences: ['s2', 's3', 's8', 's9'] }]
    for (const lesson of lessons)
      for (let seed = 1; seed <= 20; seed++) {
        const plan = planLesson(lesson, withVariants(alternating(ctx(seed))), due, { ...opts, seconds: PART_SECONDS * 2 })
        const counts = new Map<string, number>()
        for (const e of plan) if (!isIntro(e) && 'id' in e) counts.set(e.id, (counts.get(e.id) ?? 0) + 1)
        for (const [, n] of counts) expect(n).toBeLessThanOrEqual(SENTENCE_EXERCISES_MAX)
        // Lernsätze: in der Einführung oder im Block gebaut, dazu verstanden oder die Lücke
        for (const id of lesson.sentences) expect(counts.get(id)).toBe(SENTENCE_EXERCISES_MAX)
      }
  })

  it('Abwandlungen zählen in der Lernkartei für ihren Satz, auch in der stillen Fassung', () => {
    const c = withVariants(ctx(5))
    const plan = withSilent(planLesson({ ...part, variants: ['v1', 'v2', 'v3'] }, c, undefined, opts), c)
    const shown = plan.filter((e) => 'id' in e && VARIANTS.has(e.id))
    expect(shown).toHaveLength(3)
    for (const e of shown) {
      const base = VARIANTS.get((e as { id: string }).id)!.of!
      expect(itemsOf(e)).toEqual([sentenceItem(base)])
      const silent = 'silent' in e ? e.silent : undefined
      if (silent) expect(itemsOf(silent)).toEqual([sentenceItem(base)])
    }
    // nie nach dem Gehörten bauen: Eine Abwandlung ist neu
    expect(shown.some((e) => e.kind === 'build' && e.prompt === 'audio')).toBe(false)
  })

  it('beim Wiederholen im Wechsel mit Abwandlungen (ctx.rotate), nie zweimal dieselbe', () => {
    const rotate = (id: string, used: ReadonlySet<string>) => {
      const options = [id, ...[...VARIANTS.values()].filter((v) => v.of === id).map((v) => v.id)]
      return options.find((x) => x !== id && !used.has(x)) ?? id
    }
    for (let seed = 1; seed <= 10; seed++) {
      const c = { ...withVariants(ctx(seed)), rotate }
      const review = planReview({ sentences: ['s2', 's6', 's3'], words: [] }, c)
      const ids = new Set(review.flatMap((e) => ('id' in e ? [e.id] : [])))
      expect([...ids].sort()).toEqual(['s3', 'v2', 'v4'])
      expect(review.filter((e) => 'id' in e && e.id === 'v4').flatMap(itemsOf)).toContain(sentenceItem('s2'))
      const practice = planPractice({ sentences: ['s6', 's6'], words: [] }, c)
      expect(practice.filter((e) => 'id' in e).map((e) => (e as { id: string }).id)).toEqual(['v2'])
      // frühere Teile und Fälliges im Lektionsteil: dieselbe Abwandlung nur einmal
      const plan = planLesson({ ...part, variants: ['v1'] }, c, { words: [], sentences: ['s2'] }, { ...opts, earlier: { sentences: ['s5', 's6'], words: [] } })
      const counts = new Map<string, number>()
      for (const e of plan) if (!isIntro(e) && 'id' in e) counts.set(e.id, (counts.get(e.id) ?? 0) + 1)
      expect(counts.get('v1')).toBe(1)
    }
  })

  it('ein Satz und seine Abwandlungen sind nie falsche Übersetzung füreinander', () => {
    const family = (id: string) => {
      const root = VARIANTS.get(id)?.of ?? id
      return new Set([root, ...[...VARIANTS.values()].filter((v) => v.of === root).map((v) => v.id)])
    }
    let checked = 0
    for (let seed = 1; seed <= 20; seed++) {
      // auch wenn der Vorrat Abwandlungen enthielte
      const c = { ...withVariants(ctx(seed)), sentencePool: [...SENTENCES.keys(), ...VARIANTS.keys()] }
      const plan = planReview({ sentences: ['s2', 'v4', 's5', 'v1', 's6', 'v2'], words: [] }, c)
      for (const e of plan) {
        if (e.kind !== 'translate') continue
        const others = [...family(e.id)].filter((id) => id !== e.id)
        expect(e.options.filter((o) => others.includes(o))).toEqual([])
        checked++
      }
    }
    expect(checked).toBeGreaterThan(20)
  })

  it('Übungsblock: Bilden über den ganzen Block verteilt, denselben Satz erst verstehen', () => {
    const produces = (e: Exercise) => e.kind === 'build' || e.kind === 'gap'
    const sentenceOf = (e: Exercise | undefined) => (e && (e.kind === 'translate' || produces(e)) && 'id' in e ? e.id : undefined)
    for (let seed = 1; seed <= 10; seed++) {
      const plan = planLesson(part, ctx(seed), due, opts)
      const block = plan.slice(blockStart(plan, part.sentences))
      const at = block.flatMap((e, i) => (produces(e) ? [i] : []))
      // nicht erst am Ende: das erste Bilden im ersten Drittel des Blocks, das letzte in der zweiten Hälfte
      expect(at[0]).toBeLessThan(block.length / 3)
      expect(at[at.length - 1]).toBeGreaterThanOrEqual(block.length / 2)
      block.forEach((e, i) => {
        const id = sentenceOf(e)
        // nie zweimal derselbe Satz direkt hintereinander
        if (id) expect(sentenceOf(block[i - 1])).not.toBe(id)
        // gibt es den Satz im Block auch zu verstehen, kommt das zuerst (außer bei Lernsätzen: schon in der Einführung
        // gebaut)
        const understood = block.findIndex((x) => x.kind === 'translate' && x.id === id)
        if (produces(e) && understood >= 0 && !part.sentences.includes(id!)) expect(understood).toBeLessThan(i)
      })
    }
  })

  it('reicht die Zeit nicht: Übungssätze, Lücken und das freigehaltene Fällige trotzdem einmal, sonst nichts', () => {
    const plan = planLesson(part, ctx(), due, { ...opts, seconds: 0 })
    const block = plan.slice(blockStart(plan, part.sentences))
    expect(block.filter((e) => !dueOf(e)).map((e) => ('id' in e ? e.id : '')).sort()).toEqual(['s5', 's5', 's6', 's9'])
    expect(block.filter((e) => dueOf(e)).flatMap(itemsOf).sort()).toEqual([sentenceItem('s7'), wordItem('谢谢|xie4 xie5')].sort())
    const short = planLesson(part, ctx(), due, { seconds: 0 }).filter((e) => !isIntro(e) && e.kind !== 'build' && e.kind !== 'word-choice' && e.kind !== 'pairs')
    expect(short.filter((e) => !dueOf(e))).toEqual([])
  })

  describe('Fälliges aus der Lernkartei', () => {
    const many = { words: ['谢谢|xie4 xie5', '你|ni3', '好|hao3', '再见|zai4 jian4'], sentences: ['s7', 's8', 's4'] }
    const only = { seconds: PART_SECONDS, keepAll: true }
    const dueIn = (plan: readonly Exercise[]) => plan.filter((e) => dueOf(e))

    it('so viel, wie in DUE_SECONDS passt, kommt sicher dran: Sätze und Wörter im Wechsel, Sätze zuerst', () => {
      for (let seed = 1; seed <= 10; seed++) {
        const sure = dueIn(planLesson(part, ctx(seed), many, { ...only, seconds: 0 }))
        expect(secondsOf(sure)).toBeLessThanOrEqual(DUE_SECONDS)
        // im Wechsel: mindestens zwei Sätze und zwei Wörter, die wichtigsten zuerst
        const items = sure.flatMap(itemsOf)
        expect(items).toContain(sentenceItem('s7'))
        expect(items).toContain(sentenceItem('s8'))
        expect(items).toContain(wordItem('谢谢|xie4 xie5'))
        expect(items).toContain(wordItem('你|ni3'))
        expect(items.length).toBeLessThan(many.words.length + many.sentences.length)
      }
    })

    it('mit Zeit kommt alles, und der Teil bleibt in der Richtzeit', () => {
      for (let seed = 1; seed <= 10; seed++) {
        const plan = planLesson({ ...part, practice: ['s5'], drills: [] }, ctx(seed), many, only)
        expect(dueIn(plan).flatMap(itemsOf).sort()).toEqual([...many.words.map(wordItem), ...many.sentences.map(sentenceItem)].sort())
        expect(secondsOf(plan)).toBeLessThanOrEqual(PART_SECONDS)
      }
    })

    it('ist der Teil voll, weicht anderes dem Fälligen, nicht umgekehrt', () => {
      for (let seed = 1; seed <= 10; seed++) {
        const without = planLesson(part, ctx(seed), undefined, opts)
        const withDue = planLesson(part, ctx(seed), many, opts)
        expect(secondsOf(dueIn(withDue))).toBeGreaterThan(DUE_SECONDS / 2)
        // höchstens um eine Übung länger als ohne Fälliges: die Zeit dafür kommt aus der Richtzeit
        expect(secondsOf(withDue)).toBeLessThanOrEqual(Math.max(PART_SECONDS, secondsOf(without)) + 20)
      }
    })

    it('ohne Fälliges keine Kennzeichnung; was zuletzt danebenging, heißt „hat zuletzt gewackelt“', () => {
      expect(dueIn(planLesson(part, ctx(), undefined, opts))).toEqual([])
      const shaky = new Set([sentenceItem('s7'), wordItem('你|ni3')])
      const plan = planLesson(part, { ...ctx(), shaky: (id) => shaky.has(id) }, many, only)
      for (const e of dueIn(plan)) expect(dueOf(e)).toBe(itemsOf(e).some((id) => shaky.has(id)) ? 'shaky' : 'older')
      expect(dueIn(plan).some((e) => dueOf(e) === 'shaky')).toBe(true)
      // ohne Angabe gilt nichts als gewackelt
      expect(dueIn(planLesson(part, ctx(), many, only)).every((e) => dueOf(e) === 'older')).toBe(true)
    })
  })

  it('Wiederholungsteil und gemischte Runde: jeder Satz verstehen und bauen, dazu Wörter', () => {
    const sentences = ['s2', 's3', 's4', 's5', 's6']
    for (let seed = 1; seed <= 10; seed++) {
      const plan = planReview({ sentences, words: LESSON.words }, ctx(seed))
      expect(plan.some(isIntro)).toBe(false)
      for (const id of sentences) {
        expect(plan.some((e) => e.kind === 'translate' && e.id === id)).toBe(true)
        expect(plan.some((e) => e.kind === 'build' && e.id === id)).toBe(true)
      }
      expect(plan.some((e) => e.kind === 'word-choice' || e.kind === 'pairs')).toBe(true)
      expect(secondsOf(plan)).toBeLessThanOrEqual(PART_SECONDS)
    }
  })
})

describe('Gerade nicht hören: stille Fassung jeder Hörübung (withSilent)', () => {
  /** Form zum Vergleichen: Wort und Abfrageart oder Satz mit R/H/B/D */
  const form = (e: Exercise | undefined) =>
    e?.kind === 'word-choice'
      ? `${e.key}:${e.mode}`
      : e?.kind === 'translate'
        ? `${e.id}:${e.prompt === 'zh' ? 'R' : 'H'}`
        : e?.kind === 'build'
          ? `${e.id}:${e.prompt === 'de' ? 'B' : 'D'}`
          : e?.kind
  const strip = (e: Exercise) => {
    if (!('silent' in e)) return e
    const { silent: _silent, ...rest } = e
    return rest
  }
  const word = (mode: 'zh-de' | 'de-zh' | 'audio-zh'): Exercise => ({ kind: 'word-choice', key: '老师|lao3 shi1', mode, options: [] })
  const translate = (id: string, prompt: 'zh' | 'audio'): Exercise => ({ kind: 'translate', id, prompt, options: [] })
  const build = (id: string, prompt: 'de' | 'audio'): Exercise => ({ kind: 'build', id, prompt, tiles: [] })

  it('jede Hörübung bekommt eine stille Übung mit demselben Wort oder Satz, die Runde selbst bleibt gleich', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const c = ctx(seed)
      const planned = planLesson(LESSON, c)
      const plan = withSilent(planned, c)
      expect(plan.some(isListening)).toBe(true)
      expect(plan.map(strip)).toEqual(planned)
      for (const e of plan) {
        const silent = 'silent' in e ? e.silent : undefined
        if (!isListening(e)) {
          expect(silent).toBeUndefined()
          continue
        }
        expect(silent).toBeDefined()
        expect(isListening(silent!)).toBe(false)
        expect(itemsOf(silent!)).toEqual(itemsOf(e))
      }
    }
  })

  it('Fälliges bleibt auch in der stillen Fassung als Wiederholung gekennzeichnet', () => {
    const due = { words: ['谢谢|xie4 xie5', '你|ni3', '再见|zai4 jian4'], sentences: ['s7', 's8', 's4'] }
    let seen = 0
    for (let seed = 1; seed <= 10; seed++) {
      const c = ctx(seed)
      for (const e of withSilent(planLesson(LESSON, c, due), c)) {
        const silent = 'silent' in e ? e.silent : undefined
        if (!silent || !dueOf(e)) continue
        expect(dueOf(silent)).toBe(dueOf(e))
        seen++
      }
    }
    expect(seen).toBeGreaterThan(0)
  })

  it('nimmt eine Form, die die Runde für dieses Wort oder diesen Satz noch nicht hat', () => {
    const c = ctx(3)
    const silentOf = (plan: Exercise[]) => withSilent(plan, c).map((e) => form('silent' in e ? e.silent : undefined))
    // Zeichen zum Gehörten: zur Bedeutung, gibt es die schon, Bedeutung zum Zeichen
    expect(silentOf([word('audio-zh')])).toEqual(['老师|lao3 shi1:de-zh'])
    expect(silentOf([word('de-zh'), word('audio-zh')])).toEqual([undefined, '老师|lao3 shi1:zh-de'])
    // Übersetzung zum Gehörten: zum gelesenen Satz, gibt es den schon, nach der Übersetzung bauen
    expect(silentOf([translate('s2', 'audio')])).toEqual(['s2:R'])
    expect(silentOf([translate('s2', 'zh'), translate('s2', 'audio')])).toEqual([undefined, 's2:B'])
    // nach dem Gehörten bauen: nach der Übersetzung, gibt es das schon, übersetzen
    expect(silentOf([build('s2', 'audio')])).toEqual(['s2:B'])
    expect(silentOf([build('s2', 'de'), build('s2', 'audio')])).toEqual([undefined, 's2:R'])
    // zwei Hörübungen zum selben Satz: verschiedene stille Formen
    expect(silentOf([translate('s3', 'audio'), translate('s3', 'audio')])).toEqual(['s3:R', 's3:B'])
  })

  it('ist keine Form mehr frei, bleibt es bei der ersten (ein Wort allein wird nicht gebaut)', () => {
    const plan = withSilent([translate('s1', 'zh'), translate('s1', 'audio')], ctx(2))
    expect(form('silent' in plan[1] ? plan[1].silent : undefined)).toBe('s1:R')
  })

  it('die Lektion zeigt die stille Fassung nur, solange der Schalter an ist', () => {
    const [e] = withSilent([translate('s2', 'audio')], ctx(4))
    expect(shownExercise(e, false)).toBe(e)
    expect(form(shownExercise(e, true))).toBe('s2:R')
    const reading = translate('s2', 'zh')
    expect(shownExercise(reading, true)).toBe(reading)
  })
})
