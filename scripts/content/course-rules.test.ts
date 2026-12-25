// Prüft die Regeln für Lektionen, Sätze, Grammatik, Zusatzwörter, Trainings, Geschichten und Podcasts: echte Fehler finden,
// korrekte Inhalte durchlassen.
import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types.ts'
import { checkCourse, checkLessonRefs, checkSpoken, isPermutationOf, zeichenSpotProblems, type CourseInput } from './course-rules.ts'
import { buildReadings } from './rules.ts'

const W = (s: string, n: string, m: string, extra: Partial<Word> = {}): Word => ({ s, n, m, ...extra })
const HSK1: Word[] = [
  W('你', 'ni3', 'du'),
  W('好', 'hao3', 'gut'),
  W('你好', 'ni3 hao3', 'hallo'),
  W('我', 'wo3', 'ich'),
  W('是', 'shi4', 'sein'),
  W('老师', 'lao3 shi1', 'Lehrer(in)'),
  W('学生', 'xue2 sheng1', 'Schüler(in)'),
  W('不', 'bu4', 'nicht'),
  W('吗', 'ma5', 'Fragepartikel'),
  W('也', 'ye3', 'auch'),
  W('很', 'hen3', 'sehr'),
  W('一', 'yi1', 'eins'),
  W('个', 'ge4', 'Zählwort'),
  W('点', 'dian3', 'Uhr; Punkt'),
  W('哪儿', 'na3 r5', 'wo'),
  W('哪', 'na3', 'welche(r, s)', { a: ['nei3'] }),
  W('国', 'guo2', 'Land'),
  W('人', 'ren2', 'Mensch'),
  W('想', 'xiang3', 'denken'),
  W('高兴', 'gao1 xing4', 'froh'),
]
const HSK2: Word[] = [W('姓', 'xing4', 'mit Familiennamen heißen')]
const hsk = new Map<string, { word: Word; level: number }>([
  ...HSK1.map((w): [string, { word: Word; level: number }] => [`${w.s}|${w.n}`, { word: w, level: 1 }]),
  ...HSK2.map((w): [string, { word: Word; level: number }] => [`${w.s}|${w.n}`, { word: w, level: 2 }]),
])
const WORDS = new Map([...hsk].map(([k, v]) => [k, v.word]))
const readings = buildReadings([
  ['保', 'bao3', 'schützen'],
  ['罗', 'luo2', 'Netz'],
  ['德', 'de2', 'Tugend'],
  ['国', 'guo2', 'Land'],
  ['杯', 'bei1', 'Becher'],
  ['没', 'mei2', 'nicht'],
  ['茶', 'cha2', 'Tee'],
  ['北京', 'bei3 jing1', 'Peking'],
  ['问', 'wen4', 'fragen'],
])
const R = { by: 'Claude', date: '2026-11-28' }
const TODAY = '2026-11-28'

describe('gesprochenes Pinyin', () => {
  const ok = (zh: string, words: string[], spoken: string) => expect(checkSpoken({ zh, words, spoken }, WORDS)).toEqual([])
  const bad = (zh: string, words: string[], spoken: string, part: string) => {
    const problems = checkSpoken({ zh, words, spoken }, WORDS)
    expect(problems.join(' | ')).toContain(part)
  }

  it('Grundform und 3.-Ton-Sandhi, auch über Wortgrenzen', () => {
    ok('你好！', ['你好|ni3 hao3'], 'ni2 hao3 !')
    ok('你好！', ['你好|ni3 hao3'], 'ni3 hao3 !')
    ok('我很好。', ['我|wo3', '很|hen3', '好|hao3'], 'wo2/hen2/hao3 .')
    ok('我也很高兴。', ['我|wo3', '也|ye3', '很|hen3', '高兴|gao1 xing4'], 'wo2/ye2/hen3/gao1 xing4 .')
  })
  it('Ketten aus 3. Tönen flüssig: jeder außer dem letzten steigt', () => {
    ok('我也很好。', ['我|wo3', '也|ye3', '很|hen3', '好|hao3'], 'wo2/ye2/hen2/hao3 .')
    bad('我也很好。', ['我|wo3', '也|ye3', '很|hen3', '好|hao3'], 'wo2/ye3/hen2/hao3 .', '(„也“)')
    bad('我也很好。', ['我|wo3', '也|ye3', '很|hen3', '好|hao3'], 'wo2/ye2/hen3/hao3 .', '(„很“)')
    ok('我也很好。', ['我|wo3', '也|ye3', '很|hen3', '好|hao3'], 'wo3/ye3/hen3/hao3 .')
    // vor einem leichten Ton steigt die Silbe aus anderem Grund, die Kette endet davor
    ok('我想想。', ['我|wo3', '想|xiang3', '想|xiang3'], 'wo3/xiang2/xiang5 .')
    // Erhua zählt nicht als Silbe der Kette
    ok('你哪儿好？', ['你|ni3', '哪儿|na3 r5', '好|hao3'], 'ni2/na2 r5/hao3 ?')
    bad('你哪儿好？', ['你|ni3', '哪儿|na3 r5', '好|hao3'], 'ni3/na2 r5/hao3 ?', '(„你“)')
  })
  it('kein Sandhi vor anderem Ton und über Satzzeichen hinweg', () => {
    bad('很高兴。', ['很|hen3', '高兴|gao1 xing4'], 'hen2/gao1 xing4 .', 'Ton 2')
    bad('我，你好！', ['我|wo3', '你好|ni3 hao3'], 'wo2 , ni2 hao3 !', '„我“ gesprochen mit Ton 2')
  })
  it('Erhua-r zählt beim Sandhi nicht als Silbe', () => {
    ok('哪儿好？', ['哪儿|na3 r5', '好|hao3'], 'na2 r5/hao3 ?')
  })
  it('Tonwechsel von 一 und 不', () => {
    ok('不是。', ['不|bu4', '是|shi4'], 'bu2/shi4 .')
    ok('不好。', ['不|bu4', '好|hao3'], 'bu4/hao3 .')
    bad('不好。', ['不|bu4', '好|hao3'], 'bu2/hao3 .', '„不“ gesprochen mit Ton 2')
    ok('一个人。', ['一|yi1', '个|ge4', '人|ren2'], 'yi2/ge5/ren2 .')
    ok('一点。', ['一|yi1', '点|dian3'], 'yi4/dian3 .')
    bad('一个。', ['一|yi1', '个|ge4'], 'yi4/ge4 .', '„一“ gesprochen mit Ton 4')
    // Ordnungszahl und Bruch: 一 bleibt yī, auch vor einem 4. Ton (三分之一是 …)
    const num = new Map([...WORDS, ...[W('第', 'di4', '(Ordnungszahl)'), W('三', 'san1', 'drei'), W('分', 'fen1', 'Teil'), W('之', 'zhi1', '(von)')].map((x): [string, Word] => [`${x.s}|${x.n}`, x])])
    const said = (zh: string, words: string[], spoken: string) => checkSpoken({ zh, words, spoken }, num)
    expect(said('第一是。', ['第|di4', '一|yi1', '是|shi4'], 'di4/yi1/shi4 .')).toEqual([])
    expect(said('第一是。', ['第|di4', '一|yi1', '是|shi4'], 'di4/yi2/shi4 .').join()).toContain('„一“ nach „第“ ist Zahlwort')
    expect(said('三分之一是。', ['三|san1', '分|fen1', '之|zhi1', '一|yi1', '是|shi4'], 'san1/fen1/zhi1/yi2/shi4 .').join()).toContain('„一“ nach „之“ ist Zahlwort')
    bad('不是。', ['不|bu4', '是|shi4'], 'bu1/shi4 .', '„不“ gesprochen mit Ton 1')
  })
  it('neutraler Ton und weitere Lesungen aus der Wortliste', () => {
    ok('想想。', ['想|xiang3', '想|xiang3'], 'xiang2/xiang5 .')
    ok('哪国人？', ['哪|na3', '国|guo2', '人|ren2'], 'nei3/guo2/ren2 ?')
  })
  it('falsche Laute, falscher Ton, falsche Silbenzahl', () => {
    bad('你好！', ['你好|ni3 hao3'], 'ni3 hao4 !', '„好“ gesprochen mit Ton 4')
    bad('你好！', ['你好|ni3 hao3'], 'li3 hao3 !', 'Grundform „ni3“')
    bad('你好！', ['你好|ni3 hao3'], 'ni3 !', '1 Silben gesprochen')
    bad('你好！', ['你好|ni3 hao3'], 'nii3 hao3 !', 'gibt es im Pinyin nicht')
    bad('你好！', ['你好|ni3 hao3'], 'ni hao3 !', 'ohne Ton')
  })
  it('Wörter und Satzzeichen müssen zum Satz passen', () => {
    bad('你好！', ['你好|ni3 hao3'], 'ni2 hao3 .', 'Satzzeichen')
    bad('我是老师。', ['我|wo3', '是|shi4', '老师|lao3 shi1'], 'wo3 shi4/lao3 shi1 .', '2 Wörter, der Satz 3')
    bad('我是。', ['我|wo3', '是|shi4'], 'wo3//shi4 .', 'leeres Wort')
  })
})

describe('isPermutationOf', () => {
  it('dieselben Wörter in anderer Reihenfolge', () => {
    expect(isPermutationOf('今天我去', ['我', '今天', '去'])).toBe(true)
    expect(isPermutationOf('我去今天', ['我', '今天', '去'])).toBe(true)
    expect(isPermutationOf('我今去', ['我', '今天', '去'])).toBe(false)
    expect(isPermutationOf('我我去', ['我', '去'])).toBe(false)
  })
})

// --- ein kleiner, korrekter Kurs, den die Tests gezielt kaputt machen
interface Course {
  lessons: { level: number; units: { id: string; title: string; icon?: unknown; goal?: unknown; lessons: Record<string, unknown>[] }[] }
  sentences: { level: number; sentences: Record<string, unknown>[] }
  grammar: { level: number; grammar: Record<string, unknown>[] }
  extra: { reviewed?: unknown; words: Record<string, unknown>[] }
  stories?: { level: number; stories: Text[] }
  conversations?: { level: number; conversations: Text[] }
  podcasts?: { level: number; podcasts: Text[] }
  exam?: ExamFixture
}
/** Abschlusstest im HSK-Format, nur so genau getypt, wie die Tests ihn ändern */
type ExamLine = Record<string, unknown> & { id: string }
interface ExamFixture {
  level: number
  hearWord: { items: { options: ExamLine[] }[] }[]
  hearReply: Record<string, unknown>[]
  hearMatch: Record<string, unknown>[]
  hearQuestion: Record<string, unknown>[]
  readMatch: (Record<string, unknown> & { options?: ExamLine[] })[]
  readReply: { items: { line: ExamLine }[] }[]
  readGap: { items: unknown[] }[]
  readText: { items: { ask: ExamLine }[] }[]
}
type Text = Record<string, unknown> & { speakers: Record<string, Record<string, unknown>>; lines: Record<string, unknown>[]; questions: Record<string, unknown>[] }
function course(): Course {
  return {
    lessons: {
      level: 1,
      units: [
        {
          id: 'h1-u01',
          title: 'Begrüßen',
          lessons: [
            {
              id: 'h1-l01',
              title: 'Hallo',
              goal: 'Du kannst Menschen begrüßen.',
              kind: 'neu',
              words: ['你好|ni3 hao3', '你|ni3', '好|hao3', '我|wo3', '是|shi4', '老师|lao3 shi1'],
              extra: ['保罗|bao3 luo2'],
              grammar: ['h1-g01'],
              sentences: ['s1', 's2', 's5'],
              practice: ['s3'],
              review: [],
              write: ['你|ni3'],
              drills: [{ s: 's2', gap: 1, wrong: ['你|ni3'] }],
              reviewed: R,
            },
            {
              id: 'h1-l02',
              title: 'Nicht',
              goal: 'Du kannst verneinen.',
              kind: 'neu',
              words: ['不|bu4', '吗|ma5'],
              extra: ['姓|xing4'],
              grammar: [],
              sentences: ['s4'],
              practice: [],
              review: ['s2'],
              reviewed: R,
            },
            { id: 'h1-l03', title: 'Wiederholung', goal: 'Du festigst die erste Einheit.', kind: 'wiederholung', words: [], grammar: [], sentences: [], practice: [], review: ['s1', 's4'], reviewed: R },
          ],
        },
      ],
    },
    sentences: {
      level: 1,
      sentences: [
        { id: 's1', zh: '你好！', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 !', de: 'Hallo!' },
        { id: 's2', zh: '我是老师。', words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/shi4/lao3 shi1 .', de: 'Ich bin Lehrer.' },
        { id: 's3', zh: '我是保罗。', words: ['我|wo3', '是|shi4', '保罗|bao3 luo2'], spoken: 'wo3/shi4/bao3 luo2 .', de: 'Ich bin Paul.' },
        { id: 's4', zh: '我不是老师。', words: ['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/bu2/shi4/lao3 shi1 .', de: 'Ich bin kein Lehrer.' },
        { id: 's5', zh: '你是老师。', words: ['你|ni3', '是|shi4', '老师|lao3 shi1'], spoken: 'ni3/shi4/lao3 shi1 .', de: 'Du bist Lehrer.' },
      ],
    },
    grammar: {
      level: 1,
      grammar: [
        {
          id: 'h1-g01',
          level: 1,
          title: 'Sätze mit 是',
          summary: 'A 是 B: A ist B.',
          explain: ['是 verbindet zwei Nomen.'],
          patterns: [{ form: 'A + 是 + B', de: 'A ist B' }],
          examples: ['s2', 's5'],
          reviewed: R,
        },
      ],
    },
    extra: {
      reviewed: R,
      words: [
        { s: '保罗', n: 'Bao3 luo2', m: 'Paul (Vorname)', k: 'name' },
        { s: '北京', n: 'Bei3 jing1', m: 'Peking', k: 'ort' },
        { s: '杯', n: 'bei1', m: 'Zählwort für Getränke', k: 'wort' },
        { s: '没', n: 'mei2', m: 'nicht (getan haben)', k: 'wort' },
        { s: '茶', n: 'cha2', m: 'Tee', k: 'wort' },
      ],
    },
  }
}
function inputOf(c: Course, today = TODAY, extraExceptions?: unknown, partRules = false): CourseInput {
  return {
    levels: [
      {
        level: 1,
        lessons: { file: 'content/hsk1/lessons.json', data: c.lessons },
        sentences: { file: 'content/hsk1/sentences.json', data: c.sentences },
        grammar: { file: 'content/hsk1/grammar.json', data: c.grammar },
        ...(c.stories && { stories: { file: 'content/hsk1/stories.json', data: c.stories } }),
        ...(c.conversations && { conversations: { file: 'content/hsk1/conversations.json', data: c.conversations } }),
        ...(c.podcasts && { podcasts: { file: 'content/hsk1/podcasts.json', data: c.podcasts } }),
        ...(c.exam && { exam: { file: 'content/hsk1/exam.json', data: c.exam } }),
      },
    ],
    extra: { file: 'content/extra-words.json', data: c.extra },
    extraExceptions: extraExceptions === undefined ? undefined : { file: 'scripts/content/extra-exceptions.json', data: extraExceptions },
    hsk,
    readings,
    today,
    // Der Mini-Kurs ist für die Grenzen der Übungsteile und den Umfang der Texte zu klein; sie testen part-rules.test.ts
    // und text-shape-rules.test.ts
    skipPartRules: !partRules,
    skipTextShapes: true,
  }
}
const run = (...args: Parameters<typeof inputOf>) => checkCourse(inputOf(...args))
const lesson = (c: Course, i: number) => c.lessons.units[0].lessons[i]
const sentence = (c: Course, id: string) => c.sentences.sentences.find((s) => s.id === id)!
function expectProblem(c: Course, part: string) {
  const { problems } = run(c)
  expect(problems.join('\n')).toContain(part)
}

describe('checkCourse', () => {
  it('ein korrekter Kurs besteht', () => {
    const r = run(course())
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('3 Lektionen in 1 Einheiten, 5 Sätze, 1 Grammatikpunkte, 5 Zusatzwörter')
    expect(r.notes).toContain('HSK 1: 8 von 20 Wörtern in Lektionen eingeführt')
  })

  it('Verdopplungen und Stücke getrennter Wörter: bekannt, sobald das Grundwort gelernt ist', () => {
    const c = course()
    ;(lesson(c, 1).words as string[]).push('想|xiang3', '高兴|gao1 xing4')
    ;(lesson(c, 1).sentences as string[]).push('s6', 's7')
    c.sentences.sentences.push(
      { id: 's6', zh: '我想想。', words: ['我|wo3', '想想|xiang3 xiang5'], spoken: 'wo3/xiang3 xiang5 .', de: 'Ich denke mal nach.' },
      { id: 's7', zh: '高高兴兴！', words: ['高高兴兴|gao1 gao1 xing4 xing4'], spoken: 'gao1 gao1 xing4 xing4 !', de: 'Ganz fröhlich!' },
    )
    expect(run(c).problems).toEqual([])
    // Grundwort erst später gelernt
    const early = course()
    ;(lesson(early, 0).sentences as string[]).push('s6')
    ;(lesson(early, 1).words as string[]).push('想|xiang3')
    early.sentences.sentences.push({ id: 's6', zh: '我想想。', words: ['我|wo3', '想想|xiang3 xiang5'], spoken: 'wo3/xiang3 xiang5 .', de: 'Ich denke mal nach.' })
    expectProblem(early, '„想想|xiang3 xiang5“: Grundwort „想|xiang3“ wurde bis hierhin noch nicht gelernt')
    // falscher Ton in der Form
    const tone = course()
    ;(lesson(tone, 1).words as string[]).push('想|xiang3')
    ;(lesson(tone, 1).sentences as string[]).push('s6')
    tone.sentences.sentences.push({ id: 's6', zh: '我想想。', words: ['我|wo3', '想想|xiang3 xiang4'], spoken: 'wo3/xiang3 xiang4 .', de: 'Ich denke mal nach.' })
    expectProblem(tone, 'kein Wort „想“ mit passender Lesung')
  })

  it('Form: unbekannte Felder, falsche IDs, falsche Stufe, Leerraum im Deutschen', () => {
    let c = course()
    lesson(c, 0).n = 1
    expectProblem(c, 'unbekanntes Feld „n“')
    c = course()
    lesson(c, 0).id = 'H1 L01'
    expectProblem(c, 'nur Kleinbuchstaben')
    c = course()
    c.sentences.level = 2
    expectProblem(c, 'passt nicht zum Ordner')
    c = course()
    sentence(c, 's2').de = 'Ich bin  Lehrer.'
    expectProblem(c, 'doppelte Leerzeichen')
    c = course()
    lesson(c, 0).kind = 'neu2'
    expectProblem(c, 'kind muss')
  })

  it('Symbol einer Einheit: optional, nur Symbole aus src/lib/icons.ts', () => {
    const c = course()
    c.lessons.units[0].icon = 'bowl'
    expect(run(c).problems).toEqual([])
    c.lessons.units[0].icon = 'schale'
    expectProblem(c, 'icon: Symbol „schale“ gibt es nicht')
    c.lessons.units[0].icon = 'toString'
    expectProblem(c, 'icon: Symbol „toString“ gibt es nicht')
  })

  it('Lernziel einer Einheit: optional, deutscher Text, höchstens 160 Zeichen', () => {
    const c = course()
    c.lessons.units[0].goal = 'Du lernst, Leute zu begrüßen, dich vorzustellen und nach dem Namen zu fragen.'
    expect(run(c).problems).toEqual([])
    c.lessons.units[0].goal = 'Du lernst  begrüßen.'
    expectProblem(c, 'goal: doppelte Leerzeichen')
    c.lessons.units[0].goal = 'Du lernst '.repeat(17).trim()
    expectProblem(c, 'goal ist länger als 160 Zeichen')
    c.lessons.units[0].goal = 3
    expectProblem(c, 'goal ist kein Text')
  })

  it('Szene: optional, deutscher Text, höchstens 100 Zeichen', () => {
    let c = course()
    lesson(c, 0).scene = 'Erster Tag an der Uni: Lena begrüßt ihre Mitstudentin und den Lehrer.'
    expect(run(c).problems).toEqual([])
    c = course()
    lesson(c, 0).scene = 'Im Unterricht. '
    expectProblem(c, 'scene: Leerzeichen am Anfang oder Ende')
    c = course()
    lesson(c, 0).scene = 7
    expectProblem(c, 'scene ist kein Text')
    c = course()
    lesson(c, 0).scene = 'ä'.repeat(100)
    expect(run(c).problems).toEqual([])
    lesson(c, 0).scene = 'ä'.repeat(101)
    expectProblem(c, 'scene ist länger als 100 Zeichen')
  })

  it('Lernziel: Pflicht, deutscher Text, höchstens 130 Zeichen', () => {
    let c = course()
    delete lesson(c, 0).goal
    expectProblem(c, 'goal fehlt')
    c = course()
    lesson(c, 0).goal = 'Du kannst grüßen. '
    expectProblem(c, 'goal: Leerzeichen am Anfang oder Ende')
    c = course()
    lesson(c, 0).goal = 'ä'.repeat(130)
    expect(run(c).problems).toEqual([])
    lesson(c, 0).goal = 'ä'.repeat(131)
    expectProblem(c, 'goal ist länger als 130 Zeichen')
  })

  it('Sätze: Zerlegung, Zeichen, weitere Wortstellungen, Doppelte', () => {
    let c = course()
    sentence(c, 's2').words = ['我|wo3', '老师|lao3 shi1']
    expectProblem(c, 'ergibt nicht den Satz')
    c = course()
    sentence(c, 's2').zh = '我是老师.'
    expectProblem(c, 'weder Schriftzeichen noch erlaubtes Satzzeichen')
    c = course()
    sentence(c, 's2').alt = ['老师是我。']
    expect(run(c).problems).toEqual([])
    sentence(c, 's2').alt = ['我是学生。']
    expectProblem(c, 'nicht aus denselben Wörtern')
    c = course()
    sentence(c, 's3').zh = '我是老师！'
    sentence(c, 's3').words = ['我|wo3', '是|shi4', '老师|lao3 shi1']
    sentence(c, 's3').spoken = 'wo3/shi4/lao3 shi1 !'
    expectProblem(c, 'gleicher Satz wie s2')
    c = course()
    sentence(c, 's3').de = 'ich bin Lehrer'
    expectProblem(c, 'gleiche Übersetzung wie s2')
    c = course()
    sentence(c, 's2').spoken = 'wo2/shi4/lao3 shi1 .'
    expectProblem(c, '„我“ gesprochen mit Ton 2')
  })

  it('Verweise auf Lektionen in Grammatiktexten nur als Platzhalter', () => {
    let c = course()
    c.grammar.grammar[0].explain = ['Mehr dazu in Lektion {lektion:h1-g01}.']
    expect(run(c).problems.join('\n')).not.toContain('Lektion')
    c = course()
    c.grammar.grammar[0].explain = ['Verneint wird in Lektion 2.']
    expectProblem(c, 'explain[0]: feste Lektionsnummer „Lektion 2“')
    c = course()
    c.grammar.grammar[0].summary = 'Siehe Lektion {lektion:h1-g99}.'
    expectProblem(c, 'summary: {lektion:h1-g99} nennt keinen Grammatikpunkt, den eine Lektion einführt')
    c = course()
    c.grammar.grammar[0].summary = 'Siehe {lektion}.'
    expectProblem(c, 'summary: geschweifte Klammer ohne gültigen Platzhalter')
    c = course()
    c.grammar.grammar[0].explain = ['Du kennst 才 („erst“, {lektion:h1-g01}).']
    expectProblem(c, 'explain[0]: vor {lektion:h1-g01} fehlt das Wort „Lektion“')
    c = course()
    c.grammar.grammar[0].explain = ['Siehe Lektionen {lektion:h1-g01} und {lektion:h1-g01}.']
    expect(run(c).problems.join('\n')).not.toContain('fehlt das Wort')
  })

  it('jeder Satz und jeder Grammatikpunkt wird genau einmal eingeführt', () => {
    let c = course()
    lesson(c, 1).practice = ['s3']
    expectProblem(c, 'Satz „s3“ wird schon in h1-l01 eingeführt')
    c = course()
    lesson(c, 0).practice = []
    expectProblem(c, 's3: Satz wird in keiner Lektion eingeführt')
    c = course()
    lesson(c, 0).grammar = []
    expectProblem(c, 'h1-g01: Grammatikpunkt wird in keiner Lektion eingeführt')
    c = course()
    lesson(c, 0).sentences = ['s1', 's2', 's9']
    expectProblem(c, 'Satz „s9“ gibt es nicht')
  })

  it('Sätze nutzen nur bis dahin gelernte Wörter', () => {
    const c = course()
    lesson(c, 0).practice = []
    lesson(c, 1).practice = ['s3']
    lesson(c, 0).extra = []
    lesson(c, 1).extra = ['姓|xing4']
    expectProblem(c, 'Wort „保罗|bao3 luo2“ wurde bis hierhin noch nicht gelernt')
  })

  it('Wiederholung nur von früher Eingeführtem, Grammatik-Beispiele rechtzeitig', () => {
    let c = course()
    lesson(c, 0).review = ['s4']
    expectProblem(c, 'review: Satz „s4“ wird erst später eingeführt')
    c = course()
    c.grammar.grammar[0].examples = ['s4']
    expectProblem(c, 'Beispielsatz „s4“ ist in h1-l01 noch nicht eingeführt')
  })

  it('Kultur-Karte zum Lesen: ohne Beispielsätze erlaubt, höchstens drei Absätze; Grammatik braucht Beispiele', () => {
    let c = course()
    c.grammar.grammar.push({ ...c.grammar.grammar[0], id: 'h1-g02', title: 'Kultur: Gemeinsam essen', examples: [] })
    lesson(c, 0).grammar = ['h1-g01', 'h1-g02']
    expect(run(c).problems).toEqual([])
    c.grammar.grammar[1].explain = ['Eins.', 'Zwei.', 'Drei.', 'Vier.']
    expectProblem(c, 'explain: 4 Absätze, eine Kultur-Karte zum Lesen hat höchstens 3')
    c = course()
    c.grammar.grammar[0].examples = []
    expectProblem(c, 'examples: mindestens ein Beispielsatz')
  })

  it('Grammatik: mindestens zwei eigene Lernsätze je Punkt, ein Satz zählt beim letzten Punkt', () => {
    let c = course()
    c.grammar.grammar[0].examples = ['s2']
    expectProblem(c, 'Grammatikpunkt „h1-g01“ hat 1 eigene Lernsätze, nötig sind 2')
    c = course()
    c.grammar.grammar[0].examples = ['s2', 's3']
    expectProblem(c, 'Grammatikpunkt „h1-g01“ hat 1 eigene Lernsätze')
    c = course()
    c.grammar.grammar.push({ ...c.grammar.grammar[0], id: 'h1-g02', title: 'Noch einmal 是', examples: ['s5', 's1'] })
    lesson(c, 0).grammar = ['h1-g01', 'h1-g02']
    expectProblem(c, 'Grammatikpunkt „h1-g01“ hat 1 eigene Lernsätze')
    expect(run(c).problems.join('\n')).not.toContain('„h1-g02“ hat')
    lesson(c, 0).grammar = ['h1-g02', 'h1-g01']
    expectProblem(c, 'Grammatikpunkt „h1-g02“ hat 1 eigene Lernsätze')
    expect(run(c).problems.join('\n')).not.toContain('„h1-g01“ hat')
  })

  it('Wörter: richtige Stufe, Zusatzwörter unter extra, jedes nur einmal', () => {
    let c = course()
    lesson(c, 1).extra = []
    lesson(c, 1).words = ['不|bu4', '吗|ma5', '姓|xing4']
    expectProblem(c, '„姓|xing4“ ist HSK 2')
    c = course()
    lesson(c, 1).extra = ['姓|xing4', '也|ye3']
    expectProblem(c, '„也|ye3“ ist HSK 1 – unter words eintragen')
    c = course()
    lesson(c, 1).words = ['不|bu4', '吗|ma5', '你|ni3']
    expectProblem(c, '„你|ni3“ wird schon in h1-l01 eingeführt')
    c = course()
    lesson(c, 1).words = ['不|bu4', '吗|ma5', '狗|gou3']
    expectProblem(c, 'Wort „狗|gou3“ steht in keiner Wortliste')
    c = course()
    lesson(c, 0).write = ['不|bu4']
    expectProblem(c, 'write: „不|bu4“ ist bis hierhin nicht gelernt')
  })

  it('Zusatzwörter: Form, keine Dopplung mit den HSK-Listen', () => {
    let c = course()
    c.extra.words.push({ s: '你', n: 'ni3', m: 'du' })
    expectProblem(c, 'steht schon in der Wortliste HSK 1')
    c = course()
    c.extra.words.push({ s: '德国', n: 'De2 guo2', k: 'ort' })
    expectProblem(c, 'Bedeutung (m) fehlt')
  })

  it('Zusatzwortschatz: Art jedes Zusatzworts', () => {
    let c = course()
    delete c.extra.words[0].k
    expectProblem(c, '保罗: Art (k) fehlt oder ist unbekannt')
    c = course()
    c.extra.words[1].k = 'stadt'
    expectProblem(c, '北京: Art (k) fehlt oder ist unbekannt')
  })

  it('Zusatzwortschatz: Grenzen je Lektion und Stufe, Namen und Orte zählen nicht mit', () => {
    // HSK 1 hat im Test 20 Wörter: 2 vorgezogene oder Zusatzwörter erlaubt
    let c = course()
    lesson(c, 0).extra = ['保罗|bao3 luo2', '北京|bei3 jing1', '杯|bei1']
    let r = run(c)
    expect(r.problems).toEqual([])
    expect(r.notes).toContain('HSK 1: Zusatzwortschatz 2 von 2, Länder, Städte und Sprachen 1 von 20')
    c = course()
    lesson(c, 1).extra = ['姓|xing4', '杯|bei1', '没|mei2']
    r = run(c)
    expect(r.problems.join('\n')).toContain('HSK 1: 3 vorgezogene oder Zusatzwörter, erlaubt sind 2 (10 % der Wortliste)')
    expect(r.problems.join('\n')).not.toContain('je Lektion')
    lesson(c, 1).extra = ['姓|xing4', '杯|bei1', '没|mei2', '茶|cha2']
    expectProblem(c, 'h1-l02: 4 vorgezogene oder Zusatzwörter, erlaubt sind 3 je Lektion: 姓|xing4, 杯|bei1, 没|mei2, 茶|cha2')
  })

  it('Zusatzwortschatz: Ausnahmen je Lektion', () => {
    const c = course()
    lesson(c, 1).extra = ['姓|xing4', '杯|bei1', '没|mei2', '茶|cha2']
    const ex = (lessons: unknown[]) => ({ _hinweis: 'Test', lessons })
    let r = run(c, TODAY, ex([{ lesson: 'h1-l02', limit: 4, reason: 'Unterrichtslektion' }]))
    expect(r.problems.join('\n')).not.toContain('je Lektion')
    r = run(c, TODAY, ex([{ lesson: 'h1-l02', limit: 6, reason: 'zu viel' }]))
    expect(r.problems.join('\n')).toContain('limit muss eine ganze Zahl über 3 und höchstens 5 sein')
    r = run(c, TODAY, ex([{ lesson: 'h1-l02', limit: 4 }]))
    expect(r.problems.join('\n')).toContain('reason fehlt')
    r = run(c, TODAY, ex([{ lesson: 'h1-l09', limit: 4, reason: 'gibt es nicht' }]))
    expect(r.problems.join('\n')).toContain('Lektion „h1-l09“ gibt es nicht')
    r = run(course(), TODAY, ex([{ lesson: 'h1-l02', limit: 4, reason: 'unnötig' }]))
    expect(r.problems.join('\n')).toContain('Ausnahme für h1-l02 ist nicht nötig')
  })

  it('Lückenübungen', () => {
    let c = course()
    lesson(c, 0).drills = [{ s: 's2', gap: 1, wrong: ['是|shi4'] }]
    expectProblem(c, 'ist das richtige Wort')
    c = course()
    lesson(c, 0).drills = [{ s: 's2', gap: 1, wrong: ['不|bu4'] }]
    expectProblem(c, 'Ablenker „不|bu4“ ist bis hierhin nicht gelernt')
    c = course()
    lesson(c, 0).drills = [{ s: 's2', gap: 5, wrong: ['你|ni3'] }]
    expectProblem(c, 'gap 5 liegt außerhalb des Satzes')
    c = course()
    lesson(c, 0).drills = [{ s: 's4', gap: 1, wrong: ['你|ni3'] }]
    expectProblem(c, 'gehört nicht zu dieser Lektion')
  })

  describe('Teile einer Lektion', () => {
    /** h1-l01 in drei Teilen: Begrüßung, dann 是 mit seinen Sätzen, dann Paul */
    const parted = () => {
      const c = course()
      lesson(c, 0).parts = [
        { words: ['你好|ni3 hao3', '你|ni3', '好|hao3'], sentences: ['s1'] },
        { words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], grammar: ['h1-g01'], sentences: ['s2', 's5'] },
        { extra: ['保罗|bao3 luo2'], practice: ['s3'] },
      ]
      return c
    }
    const parts = (c: Course) => lesson(c, 0).parts as Record<string, string[]>[]

    it('richtig gegliedert besteht, auch eine Wiederholung in Teilen', () => {
      const c = parted()
      lesson(c, 2).parts = [{ review: ['s1'] }, { review: ['s4'] }]
      expect(run(c).problems).toEqual([])
    })

    it('prüft auch die Grenzen der Übungsteile, ohne parts ist die Lektion ein Teil', () => {
      const problems = run(course(), TODAY, undefined, true).problems
      expect(problems).toContain('content/hsk1/lessons.json h1-l01: Teil 1: 7 neue Wörter, erlaubt sind 4 – Lektion in mehr Teile gliedern')
      expect(problems).toContain(
        'content/hsk1/lessons.json h1-l01: Lernsatz „s1“ hat weniger als 2 Wörter – beim Satzbau gäbe es nichts zu bauen; als Übungssatz (practice) eintragen',
      )
      expect(problems).toContain('content/hsk1/lessons.json h1-l02: Teil 1: 1 eigene Sätze, nötig sind mindestens 4')
    })

    it('Form: Liste von Teilen mit bekannten Listen, kein Teil leer', () => {
      let c = course()
      lesson(c, 0).parts = {}
      expectProblem(c, 'parts ist keine Liste')
      c = course()
      lesson(c, 0).parts = []
      expectProblem(c, 'parts ist leer')
      c = parted()
      parts(c)[2] = { extra: ['保罗|bao3 luo2'], practice: ['s3'], drills: [] } as never
      expectProblem(c, 'parts[2]: unbekanntes Feld „drills“')
      c = parted()
      ;(lesson(c, 0).parts as unknown[]).push({})
      expectProblem(c, 'parts[3] ist leer')
      c = parted()
      parts(c)[0].words = ['你好|ni3 hao3', '你|ni3', '你|ni3']
      expectProblem(c, 'parts[0]: words: doppelt')
    })

    it('die Teile ergeben genau die Listen der Lektion, in derselben Reihenfolge', () => {
      let c = parted()
      parts(c)[0].words = ['你好|ni3 hao3', '你|ni3']
      expectProblem(c, 'parts: words „好|hao3“ steht in keinem Teil')
      c = parted()
      parts(c)[2].practice = ['s3', 's4']
      expectProblem(c, 'parts: practice „s4“ steht nicht in practice der Lektion')
      c = parted()
      parts(c)[2].sentences = ['s5']
      expectProblem(c, 'parts: sentences „s5“ steht in mehreren Teilen')
      c = parted()
      parts(c)[1].sentences = ['s5', 's2']
      expectProblem(c, 'parts: sentences der Teile in anderer Reihenfolge als in der Lektion')
    })

    it('Sätze und Lücken nutzen nur Wörter bis zu ihrem Teil', () => {
      let c = parted()
      parts(c)[1].practice = ['s3']
      parts(c)[2] = { extra: ['保罗|bao3 luo2'] }
      expectProblem(c, 'h1-l01 Teil 2: Satz „s3“ nutzt „保罗|bao3 luo2“, das erst in Teil 3 eingeführt wird')
      c = parted()
      lesson(c, 0).drills = [
        { s: 's2', gap: 1, wrong: ['你|ni3'] },
        { s: 's1', gap: 0, wrong: ['我|wo3'] },
      ]
      expectProblem(c, 'h1-l01 Teil 1: Lücke in „s1“: Ablenker „我|wo3“ wird erst in Teil 2 eingeführt')
      expect(run(c).problems.join('\n')).not.toContain('Lücke in „s2“')
    })

    it('kein Satz vor dem Teil seiner Grammatik, mindestens zwei eigene Lernsätze im Teil der Regel', () => {
      let c = parted()
      parts(c)[1] = { words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], sentences: ['s2', 's5'] }
      parts(c)[2] = { extra: ['保罗|bao3 luo2'], grammar: ['h1-g01'], practice: ['s3'] }
      expectProblem(c, 'h1-l01 Teil 2: Satz „s2“ ist Beispiel für „h1-g01“, der erst in Teil 3 erklärt wird')
      expectProblem(c, 'Teil 3: Grammatikpunkt „h1-g01“ hat 0 eigene Lernsätze, nötig sind 2')
      c = parted()
      parts(c)[1].sentences = ['s2']
      parts(c)[2] = { extra: ['保罗|bao3 luo2'], sentences: ['s5'], practice: ['s3'] }
      expectProblem(c, 'Teil 2: Grammatikpunkt „h1-g01“ hat 1 eigene Lernsätze, nötig sind 2: Lernsätze dieses Teils')
    })
  })

  describe('Abwandlungen (variants)', () => {
    /** h1-l01 mit einer Abwandlung von s2: 保罗是老师。 */
    const varied = () => {
      const c = course()
      c.sentences.sentences.push({
        id: 'v1',
        zh: '保罗是老师。',
        words: ['保罗|bao3 luo2', '是|shi4', '老师|lao3 shi1'],
        spoken: 'bao3 luo2/shi4/lao3 shi1 .',
        de: 'Paul ist Lehrer.',
        of: 's2',
      })
      lesson(c, 0).variants = ['v1']
      return c
    }
    const v1 = (c: Course) => sentence(c, 'v1')

    it('richtig eingetragen besteht, auch in Teilen', () => {
      expect(run(varied()).problems).toEqual([])
      const c = varied()
      lesson(c, 0).parts = [
        { words: ['你好|ni3 hao3', '你|ni3', '好|hao3'], sentences: ['s1'] },
        { words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], grammar: ['h1-g01'], sentences: ['s2', 's5'] },
        { extra: ['保罗|bao3 luo2'], practice: ['s3'], variants: ['v1'] },
      ]
      expect(run(c).problems).toEqual([])
    })

    it('gehört zu einem Lern- oder Übungssatz derselben Lektion (of), ohne Ketten', () => {
      let c = varied()
      delete v1(c).of
      expectProblem(c, 'h1-l01 v1: Abwandlung ohne of')
      c = varied()
      v1(c).of = 's4'
      expectProblem(c, 'h1-l01 v1: of „s4“ ist kein Lern- oder Übungssatz dieser Lektion')
      c = varied()
      v1(c).of = 'v1'
      expectProblem(c, 'v1: of nennt den Satz selbst')
      c = varied()
      v1(c).of = 3
      expectProblem(c, 'v1: of ist keine Satz-ID')
      c = varied()
      sentence(c, 's2').of = 's5'
      expectProblem(c, 'h1-l01 s2: Lern- und Übungssätze haben kein of („s5“)')
    })

    it('steht genau einmal unter variants, sonst nirgends in Lektionen', () => {
      let c = varied()
      lesson(c, 0).variants = []
      expectProblem(c, 'v1: Abwandlung steht in keiner Lektion unter variants (in der Lektion von „s2“ eintragen)')
      c = varied()
      lesson(c, 0).sentences = ['s1', 's2', 's5', 'v1']
      expectProblem(c, 'h1-l01: „v1“ steht unter variants und zugleich unter sentences, practice oder review')
      c = varied()
      lesson(c, 1).variants = ['v1']
      expectProblem(c, 'h1-l02: Abwandlung „v1“ steht schon in h1-l01')
      c = varied()
      lesson(c, 0).variants = ['v9']
      expectProblem(c, 'h1-l01: Abwandlung „v9“ gibt es nicht')
    })

    it('nur gelernte Wörter, ein Satz zum Bauen, eigene Übersetzung', () => {
      let c = varied()
      Object.assign(v1(c), { zh: '保罗不是老师。', words: ['保罗|bao3 luo2', '不|bu4', '是|shi4', '老师|lao3 shi1'], spoken: 'bao3 luo2/bu2/shi4/lao3 shi1 .', de: 'Paul ist kein Lehrer.' })
      expectProblem(c, 'h1-l01 v1: Wort „不|bu4“ wurde bis hierhin noch nicht gelernt')
      c = varied()
      Object.assign(v1(c), { zh: '老师！', words: ['老师|lao3 shi1'], spoken: 'lao3 shi1 !', de: 'Herr Lehrer!' })
      expectProblem(c, 'h1-l01 v1: Abwandlung hat weniger als 2 Wörter')
      c = varied()
      v1(c).de = 'Ich bin Lehrer.'
      expectProblem(c, 'v1: gleiche Übersetzung wie s2')
    })

    it('in Teilen: nicht vor ihrem Satz, nur Wörter bis zu ihrem Teil', () => {
      const c = varied()
      lesson(c, 0).parts = [
        { words: ['你好|ni3 hao3', '你|ni3', '好|hao3'], sentences: ['s1'], variants: ['v1'] },
        { words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], grammar: ['h1-g01'], sentences: ['s2', 's5'] },
        { extra: ['保罗|bao3 luo2'], practice: ['s3'] },
      ]
      expectProblem(c, 'h1-l01 Teil 1: Abwandlung „v1“ kommt vor ihrem Satz „s2“ (Teil 2)')
      expectProblem(c, 'h1-l01 Teil 1: Abwandlung „v1“ nutzt „保罗|bao3 luo2“, das erst in Teil 3 eingeführt wird')
      ;(lesson(c, 0).parts as Record<string, string[]>[])[0].variants = []
      expectProblem(c, 'parts: variants „v1“ steht in keinem Teil')
    })

    it('kein Beispiel einer Regel, kein Satz für review oder Lücken: Sie kommt mit ihrem Satz', () => {
      let c = varied()
      c.grammar.grammar[0].examples = ['s2', 's5', 'v1']
      expectProblem(c, 'h1-g01: Beispielsatz „v1“ ist eine Abwandlung: Beispiele sind Lernsätze')
      c = varied()
      lesson(c, 1).review = ['s2', 'v1']
      expectProblem(c, 'h1-l02: review: „v1“ ist eine Abwandlung – sie kommt mit ihrem Satz „s2“ von selbst wieder')
      c = varied()
      lesson(c, 0).drills = [{ s: 'v1', gap: 1, wrong: ['你|ni3'] }]
      expectProblem(c, 'h1-l01 drills[0]: „v1“ ist eine Abwandlung: Lücken nur in Lern-, Übungs- und Wiederholungssätzen')
    })
  })

  it('Grammatiktexte: Pinyin in Klammern passt zu den Zeichen, jede Stelle hat eindeutiges Pinyin (außer 儿 allein)', () => {
    let c = course()
    c.grammar.grammar[0].explain = ['国 (guó) heißt „Land“.']
    expect(run(c).problems).toEqual([])
    c.grammar.grammar[0].explain = ['国 (guò) heißt „Land“.']
    expectProblem(c, 'h1-g01: explain[0]: Pinyin in Klammern hinter „国“: „国“ mit Ton 4 (guo4) ist nicht belegt')
    c = course()
    c.grammar.grammar[0].pitfalls = ['Nicht mit 钟 verwechseln.']
    expectProblem(c, 'h1-g01: pitfalls[0]: kein eindeutiges Pinyin für „钟“ („钟“ steht in keiner Wortliste); Abhilfe: Pinyin in Klammern dahinter')
    // 儿 allein ist das Zeichen als Endung
    c.grammar.grammar[0].pitfalls = ['Das 儿 ist keine eigene Silbe.']
    expect(run(c).problems).toEqual([])
  })

  it('Wiederholungslektionen führen nichts Neues ein', () => {
    const c = course()
    lesson(c, 2).words = ['也|ye3']
    expectProblem(c, 'wiederholung: keine neuen Wörter')
  })

  it('Prüfvermerke: ohne Vermerk nur ein Hinweis, geprüft setzt Geprüftes voraus', () => {
    let c = course()
    delete lesson(c, 1).reviewed
    let r = run(c)
    expect(r.problems).toEqual([])
    expect(r.notes.join(' ')).toContain('1 Lektion ohne Prüfvermerk, ab h1-l02')
    c = course()
    lesson(c, 0).reviewed = { by: 'Claude', date: '2026-11-29' }
    expectProblem(c, 'liegt in der Zukunft')
    c = course()
    delete c.grammar.grammar[0].reviewed
    expectProblem(c, 'ungeprüften Grammatikpunkt „h1-g01“')
    c = course()
    delete c.extra.reviewed
    r = run(c)
    expect(r.problems.join('\n')).toContain('extra-words.json hat aber keinen gültigen Prüfvermerk')
  })
})

// --- Training, Geschichte, Gespräch und Podcast: weitere Knoten im Pfad, Texte in stories.json, conversations.json und
// podcasts.json
function withNodes(c = course()): Course {
  c.lessons.units[0].lessons.splice(
    2,
    0,
    { id: 'h1-tr01', kind: 'training', title: 'Training', goal: 'Du übst, was du bisher gelernt hast.', reviewed: R },
    { id: 'h1-st01', kind: 'geschichte', title: 'Der erste Tag', goal: 'Du liest eine kurze Geschichte.', reviewed: R },
    { id: 'h1-pc01', kind: 'podcast', title: 'Bist du Lehrer?', goal: 'Du verstehst ein kurzes Gespräch.', reviewed: R },
    { id: 'h1-cv01', kind: 'gespraech', title: 'Im Kurs', goal: 'Du sprichst mit der Lehrerin.', reviewed: R },
  )
  c.stories = {
    level: 1,
    stories: [
      {
        id: 'h1-st01',
        title: 'Der erste Tag',
        scene: 'Paul ist neu im Kurs.',
        speakers: {},
        lines: [
          { id: 'h1-st01-01', zh: '你好！', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 !', de: 'Hallo!' },
          { id: 'h1-st01-02', zh: '我是保罗。', words: ['我|wo3', '是|shi4', '保罗|bao3 luo2'], spoken: 'wo3/shi4/bao3 luo2 .', de: 'Ich bin Paul.' },
          { id: 'h1-st01-03', zh: '我不是老师。', words: ['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/bu2/shi4/lao3 shi1 .', de: 'Ich bin kein Lehrer.', note: 'Paul erzählt.' },
        ],
        questions: [{ at: 'h1-st01-03', q: 'Ist Paul Lehrer?', options: ['Ja', 'Nein'], answer: 1 }],
        reviewed: R,
      },
    ],
  }
  c.conversations = {
    level: 1,
    conversations: [
      {
        id: 'h1-cv01',
        title: 'Im Kurs',
        scene: 'Paul spricht mit der Lehrerin.',
        speakers: {
          a: { name: '老师', de: 'die Lehrerin', voice: 'f' },
          b: { name: '保罗', de: 'Paul', voice: 'm' },
        },
        role: 'b',
        lines: [
          { id: 'h1-cv01-01', who: 'a', zh: '你是老师吗？', words: ['你|ni3', '是|shi4', '老师|lao3 shi1', '吗|ma5'], spoken: 'ni3/shi4/lao3 shi1/ma5 ?', de: 'Bist du Lehrer?' },
          { id: 'h1-cv01-02', who: 'b', zh: '我不是老师。', words: ['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/bu2/shi4/lao3 shi1 .', de: 'Ich bin kein Lehrer.' },
        ],
        questions: [{ q: 'Ist Paul Lehrer?', options: ['Nein', 'Ja'], answer: 0 }],
        reviewed: R,
      },
    ],
  }
  c.podcasts = {
    level: 1,
    podcasts: [
      {
        id: 'h1-pc01',
        title: 'Bist du Lehrer?',
        scene: 'Zwei Menschen lernen sich kennen.',
        speakers: {
          a: { name: '老师', de: 'die Lehrerin', voice: 'f' },
          b: { name: '保罗', de: 'Paul', voice: 'm' },
        },
        lines: [
          { id: 'h1-pc01-01', who: 'a', zh: '你是老师吗？', words: ['你|ni3', '是|shi4', '老师|lao3 shi1', '吗|ma5'], spoken: 'ni3/shi4/lao3 shi1/ma5 ?', de: 'Bist du Lehrer?' },
          { id: 'h1-pc01-02', who: 'b', zh: '我不是老师。', words: ['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/bu2/shi4/lao3 shi1 .', de: 'Ich bin kein Lehrer.' },
        ],
        questions: [
          { q: 'Wer ist kein Lehrer?', options: ['Paul', 'die Lehrerin', 'beide'], answer: 0 },
          { at: 'h1-pc01-01', q: 'Was fragt die Lehrerin?', options: ['ob Paul Lehrer ist', 'wie Paul heißt'], answer: 0 },
        ],
        reviewed: R,
      },
    ],
  }
  return c
}
const entry = (c: Course, id: string) => c.lessons.units[0].lessons.find((l) => l.id === id)!
const story = (c: Course) => c.stories!.stories[0]
const podcast = (c: Course) => c.podcasts!.podcasts[0]
const conversation = (c: Course) => c.conversations!.conversations[0]
const node = (id: string, kind: string) => ({ id, kind, title: 'Noch einmal', goal: 'Du übst weiter.', reviewed: R })

describe('Training, Geschichte, Gespräch und Podcast', () => {
  it('ein korrekter Kurs mit weiteren Knoten besteht', () => {
    const r = run(withNodes())
    expect(r.problems).toEqual([])
    expect(r.notes.join(' ')).not.toContain('ohne Prüfvermerk')
    expect(r.summary).toBe('3 Lektionen in 1 Einheiten, 5 Sätze, 1 Grammatikpunkte, 5 Zusatzwörter, 1 Training, 1 Geschichte, 1 Gespräch, 1 Podcast')
  })

  it('Knoten: keine eigenen Listen, Lernziel Pflicht, IDs eindeutig neben den Lektionen', () => {
    let c = withNodes()
    entry(c, 'h1-tr01').words = ['也|ye3']
    expectProblem(c, 'h1-tr01: unbekanntes Feld „words“ (training hat keine eigenen Listen)')
    c = withNodes()
    delete entry(c, 'h1-st01').goal
    expectProblem(c, 'h1-st01: goal fehlt')
    c = withNodes()
    entry(c, 'h1-pc01').goal = 'ä'.repeat(131)
    expectProblem(c, 'goal ist länger als 130 Zeichen')
    c = withNodes()
    entry(c, 'h1-tr01').id = 'h1-l01'
    expectProblem(c, 'h1-l01: id doppelt')
    c = withNodes()
    entry(c, 'h1-tr01').kind = 'trainieren'
    expectProblem(c, 'kind muss neu, wiederholung, test, training, geschichte, gespraech, podcast sein')
  })

  it('Training nur, wenn es seit dem letzten Training oder Test neuen Stoff gibt', () => {
    let c = withNodes()
    c.lessons.units[0].lessons.splice(3, 0, node('h1-tr02', 'training'))
    expectProblem(c, 'h1-tr02: Training ohne neue Lektion')
    c = withNodes()
    c.lessons.units[0].lessons.push(node('h1-tr02', 'training'))
    expectProblem(c, 'h1-tr02: Training ohne neue Lektion')
    c = course()
    c.lessons.units[0].lessons.unshift(node('h1-tr00', 'training'))
    expectProblem(c, 'h1-tr00: Training ohne neue Lektion')
  })

  it('jede Geschichte und jeder Podcast steht genau einmal im Pfad, mit passender Art und Stufe', () => {
    let c = withNodes()
    entry(c, 'h1-st01').id = 'h1-st02'
    let problems = run(c).problems.join('\n')
    expect(problems).toContain('h1-st02: Geschichte „h1-st02“ steht nicht in stories.json')
    expect(problems).toContain('stories.json h1-st01: steht nicht im Pfad')
    c = withNodes()
    entry(c, 'h1-pc01').kind = 'geschichte'
    expectProblem(c, '„h1-pc01“ steht in content/hsk1/podcasts.json, der Knoten ist aber „geschichte“')
    c = withNodes()
    entry(c, 'h1-cv01').id = 'h1-cv02'
    expectProblem(c, 'h1-cv02: Gespräch „h1-cv02“ steht nicht in conversations.json')
    c = withNodes()
    c.lessons.units[0].lessons.push(node('h1-st01', 'geschichte'))
    expectProblem(c, 'h1-st01: id doppelt')
    // Text einer anderen Stufe
    c = withNodes()
    const hsk2 = { level: 2, stories: [{ ...story(c), id: 'h1-st09', lines: [{ ...story(c).lines[0], id: 'h1-st09-01' }], questions: [{ q: 'Wer grüßt?', options: ['Paul', 'Lena'], answer: 0 }] }] }
    c.lessons.units[0].lessons.push(node('h1-st09', 'geschichte'))
    const input = inputOf(c)
    input.levels.push({ level: 2, stories: { file: 'content/hsk2/stories.json', data: hsk2 } })
    problems = checkCourse(input).problems.join('\n')
    expect(problems).toContain('„h1-st09“ steht in content/hsk2/stories.json, nicht bei HSK 1')
    expect(problems).toContain('questions: 0 Fragen auf Chinesisch (type zh), in HSK 2 genau 1 je Text')
  })

  it('Zeilen sind wie Sätze geformt und nutzen nur bis dahin gelernte Wörter, auch in den Namen', () => {
    let c = withNodes()
    // Geschichte schon hinter h1-l01: 不 kommt erst in h1-l02
    const lessons = c.lessons.units[0].lessons
    lessons.splice(1, 0, ...lessons.splice(3, 1))
    expectProblem(c, 'h1-st01 h1-st01-03: Wort „不|bu4“ wurde bis hierhin noch nicht gelernt')
    c = withNodes()
    conversation(c).speakers.lena = { name: '丽娜', de: 'Lena', voice: 'f' }
    expectProblem(c, 'speakers.lena: „丽娜“ enthält Zeichen, die bis hierhin nicht gelernt sind')
    c = withNodes()
    conversation(c).speakers.b.name = 'Paul'
    expectProblem(c, 'speakers.b: name fehlt (chinesischer Name, nur Schriftzeichen)')
    c = withNodes()
    story(c).lines[2].spoken = 'wo3/bu1/shi4/lao3 shi1 .'
    expectProblem(c, 'Zeile h1-st01-03: „不“ gesprochen mit Ton 1')
    c = withNodes()
    story(c).lines[0].alt = ['好你！']
    expectProblem(c, 'Zeile h1-st01-01: unbekanntes Feld „alt“')
    c = withNodes()
    story(c).lines[1].words = ['我|wo3', '保罗|bao3 luo2']
    expectProblem(c, 'Zeile h1-st01-02: ')
    c = withNodes()
    story(c).lines = []
    expectProblem(c, 'lines fehlt')
  })

  it('Sprecher: im Podcast bei jeder Zeile', () => {
    let c = withNodes()
    delete podcast(c).lines[0].who
    expectProblem(c, 'Zeile h1-pc01-01: who fehlt')
    c = withNodes()
    podcast(c).lines[1].who = 'c'
    expectProblem(c, 'Zeile h1-pc01-02: who „c“ steht nicht in speakers')
    c = withNodes()
    podcast(c).speakers.a.voice = 'w'
    expectProblem(c, 'speakers.a: voice muss „f“ oder „m“ sein')
    c = withNodes()
    podcast(c).speakers = {}
    expectProblem(c, 'ein Podcast braucht Sprecher')
  })

  it('Gespräch: mindestens zwei Sprecher, jede Zeile mit who, Rolle der Lernenden aus speakers', () => {
    let c = withNodes()
    delete conversation(c).lines[0].who
    expectProblem(c, 'Zeile h1-cv01-01: who fehlt (im Gespräch spricht jede Zeile jemand aus speakers)')
    c = withNodes()
    conversation(c).speakers = { b: conversation(c).speakers.b }
    for (const line of conversation(c).lines) line.who = 'b'
    expectProblem(c, 'speakers: ein Gespräch braucht mindestens zwei Sprecher')
    c = withNodes()
    conversation(c).role = 'c'
    expectProblem(c, 'role „c“ steht nicht in speakers')
    c = withNodes()
    conversation(c).speakers.c = { name: '老师', de: 'ein Lehrer', voice: 'm' }
    conversation(c).role = 'c'
    expectProblem(c, 'role „c“ spricht in keiner Zeile')
    c = withNodes()
    delete conversation(c).role
    expect(run(c).problems).toEqual([])
    c = withNodes()
    story(c).role = 'paul'
    expectProblem(c, 'h1-st01: role gibt es nur im Gespräch')
  })

  it('Rollenspiel: drei Antworten zur Wahl an Zeilen der eigenen Rolle, davon passt mindestens eine nicht', () => {
    const withChoice = () => {
      const c = withNodes()
      conversation(c).lines[1].choice = {
        also: [{ id: 'h1-cv01-02b', zh: '不是。', words: ['不|bu4', '是|shi4'], spoken: 'bu2/shi4 .', de: 'Nein.' }],
        wrong: [{ zh: '你好！', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 !', de: 'Hallo!', why: 'Die Lehrerin fragt, ob du Lehrer bist.' }],
      }
      return c
    }
    const choice = (c: Course) => conversation(c).lines[1].choice as { also?: Record<string, unknown>[]; wrong: Record<string, unknown>[] }
    expect(run(withChoice()).problems).toEqual([])
    // nur im Gespräch und nur an Zeilen der eigenen Rolle
    let c = withChoice()
    conversation(c).lines[0].choice = choice(c)
    expectProblem(c, 'Zeile h1-cv01-01: choice nur an Zeilen der eigenen Rolle (role)')
    c = withChoice()
    story(c).lines[0].choice = { wrong: [] }
    expectProblem(c, 'Zeile h1-st01-01: choice gibt es nur im Gespräch')
    // genau drei Antworten, höchstens eine passt außer der Zeile, mindestens eine nicht
    c = withChoice()
    delete choice(c).also
    expectProblem(c, 'choice: genau 3 Antworten zur Wahl (die Zeile, also und wrong), nicht 2')
    c = withChoice()
    choice(c).also!.push({ id: 'h1-cv01-02c', zh: '我不是。', words: ['我|wo3', '不|bu4', '是|shi4'], spoken: 'wo3/bu2/shi4 .', de: 'Bin ich nicht.' })
    expectProblem(c, 'choice.also: höchstens 1 Antwort, die auch passt')
    c = withChoice()
    choice(c).wrong = []
    expectProblem(c, 'choice.wrong fehlt (mindestens eine Antwort, die nicht passt)')
    // jede Antwort wie eine Zeile geprüft, die falsche mit Begründung, alle verschieden
    c = withChoice()
    delete choice(c).wrong[0].why
    expectProblem(c, 'choice.wrong[0].why fehlt')
    c = withChoice()
    choice(c).wrong[0].spoken = 'ni3 hao4 !'
    expectProblem(c, 'choice.wrong[0]: ')
    c = withChoice()
    choice(c).wrong[0] = { ...choice(c).wrong[0], zh: '我不是老师。', words: ['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'], spoken: 'wo3/bu2/shi4/lao3 shi1 .' }
    expectProblem(c, 'choice.wrong[0]: „我不是老师。“ steht schon unter den Antworten')
    // die Antwort, die auch passt, hat eine eigene ID (für ihre Aufnahme), eindeutig über alle Texte und Sätze
    c = withChoice()
    choice(c).also![0].id = 'h1-cv01-01'
    expectProblem(c, 'choice.also[0]: id „h1-cv01-01“ doppelt im Text')
    c = withChoice()
    choice(c).also![0].id = 's1'
    expectProblem(c, 'Zeile s1: id schon vergeben')
    // nur Wörter, die bis hierhin gelernt sind
    c = withChoice()
    choice(c).wrong[0] = { ...choice(c).wrong[0], zh: '谢谢！', words: ['谢谢|xie4 xie5'], spoken: 'xie4 xie5 !' }
    expectProblem(c, 'Wort „谢谢|xie4 xie5“')
  })

  it('Geschichte: reiner Erzähltext ohne Sprecher und ohne who (Dialoge gehören ins Gespräch)', () => {
    const r = run(withNodes())
    expect(r.problems).toEqual([])
    expect(r.notes.join('\n')).not.toContain('stories.json h1-st01')
    let c = withNodes()
    story(c).speakers = { paul: { name: '保罗', de: 'Paul', voice: 'm' } }
    expectProblem(c, 'stories.json h1-st01: speakers: eine Geschichte hat keine Sprecher (speakers: {}, Dialoge gehören ins Gespräch)')
    c = withNodes()
    story(c).lines[0].who = 'paul'
    expectProblem(c, 'Zeile h1-st01-01: who gibt es in der Geschichte nicht (sie hat nur den Erzähler, Dialoge gehören ins Gespräch)')
    c = withNodes()
    story(c).speakers = { paul: { name: '保罗', de: 'Paul', voice: 'm' } }
    story(c).lines[0].who = 'paul'
    const problems = run(c).problems.join('\n')
    expect(problems).toContain('eine Geschichte hat keine Sprecher')
    expect(problems).toContain('Zeile h1-st01-01: who gibt es in der Geschichte nicht')
  })

  it('Fragen: mindestens eine, 2 bis 4 verschiedene Antworten, gültige Lösung, Bezug auf eine eigene Zeile', () => {
    let c = withNodes()
    story(c).questions = []
    expectProblem(c, 'questions fehlt')
    c = withNodes()
    story(c).questions[0].options = ['Nein']
    expectProblem(c, 'questions[0]: 2 bis 4 Antworten (options), nicht 1')
    c = withNodes()
    story(c).questions[0].options = ['Ja', 'Nein', 'Vielleicht', 'Weiß nicht', 'Egal']
    expectProblem(c, 'nicht 5')
    c = withNodes()
    story(c).questions[0].options = ['Ja', 'Ja']
    expectProblem(c, 'questions[0]: options: doppelt: Ja')
    c = withNodes()
    story(c).questions[0].answer = 2
    expectProblem(c, 'questions[0]: answer muss die Stelle der richtigen Antwort')
    c = withNodes()
    story(c).questions[0].answer = '1'
    expectProblem(c, 'questions[0]: answer muss die Stelle der richtigen Antwort')
    c = withNodes()
    story(c).questions[0].at = 'h1-pc01-01'
    expectProblem(c, 'questions[0]: at „h1-pc01-01“ ist keine Zeile dieses Texts')
    c = withNodes()
    story(c).questions[0].q = 'Ist Paul Lehrer? '
    expectProblem(c, 'questions[0].q: Leerzeichen am Anfang oder Ende')
  })

  it('Fragen mit Bezug auf eine Zeile folgen dem Text', () => {
    const c = withNodes()
    podcast(c).questions.push({ at: 'h1-pc01-02', q: 'Was sagt Paul?', options: ['dass er kein Lehrer ist', 'wie er heißt'], answer: 0 })
    expect(run(c).problems).toEqual([])
    podcast(c).questions.reverse()
    expectProblem(c, 'questions[1]: at „h1-pc01-01“ steht im Text vor „h1-pc01-02“, der Zeile einer früheren Frage')
  })

  describe('Aufgaben zum Text: Lücke, Reihenfolge, Paare, Was hörst du?, Wer sagt das?', () => {
    const gap = (extra: Record<string, unknown> = {}) => ({ type: 'gap', line: 'h1-st01-03', gap: 3, wrong: ['吗|ma5', '好|hao3'], ...extra })
    const order = (lines = ['h1-st01-01', 'h1-st01-02', 'h1-st01-03']) => ({ type: 'order', lines })
    const pairs = (words = ['我|wo3', '老师|lao3 shi1', '保罗|bao3 luo2']) => ({ type: 'pairs', words })
    /** Geschichte mit Verständnisfrage und den Aufgaben */
    function withTasks(...tasks: Record<string, unknown>[]) {
      const c = withNodes()
      story(c).questions.push(...tasks)
      return c
    }
    /** wie run, mit zusätzlichen oder geänderten HSK-1-Wörtern */
    function problemsWith(c: Course, ...changed: Word[]) {
      const input = inputOf(c)
      input.hsk = new Map([...input.hsk, ...changed.map((w): [string, { word: Word; level: number }] => [`${w.s}|${w.n}`, { word: w, level: 1 }])])
      return checkCourse(input).problems.join('\n')
    }

    it('korrekte Aufgaben bestehen, auch im Gespräch', () => {
      expect(run(withTasks(gap(), order(), pairs())).problems).toEqual([])
      const c = withNodes()
      conversation(c).questions.push({ type: 'gap', line: 'h1-cv01-01', gap: 2, wrong: ['好|hao3', '不|bu4'] }, { type: 'pairs', words: ['你|ni3', '我|wo3', '老师|lao3 shi1'] })
      expect(run(c).problems).toEqual([])
    })

    const zhLine = (id: string, zh: string, words: string[], spoken: string, de: string) => ({ id, zh, words, spoken, de })
    const zhTask = (extra: Record<string, unknown> = {}) => ({
      type: 'zh',
      q: zhLine('h1-st01-q1', '你是老师吗？', ['你|ni3', '是|shi4', '老师|lao3 shi1', '吗|ma5'], 'ni3/shi4/lao3 shi1/ma5 ?', 'Bist du Lehrer?'),
      options: [
        zhLine('h1-st01-q1a', '我是老师。', ['我|wo3', '是|shi4', '老师|lao3 shi1'], 'wo3/shi4/lao3 shi1 .', 'Ich bin Lehrer.'),
        zhLine('h1-st01-q1b', '我不是老师。', ['我|wo3', '不|bu4', '是|shi4', '老师|lao3 shi1'], 'wo3/bu2/shi4/lao3 shi1 .', 'Ich bin kein Lehrer.'),
      ],
      answer: 1,
      ...extra,
    })

    it('Frage auf Chinesisch: Frage und 2 bis 4 verschiedene Antworten als Sätze, IDs eindeutig, nur gelernte Wörter', () => {
      expect(run(withTasks(zhTask())).problems).toEqual([])
      expect(run(withTasks(zhTask({ at: 'h1-st01-03' }))).problems).toEqual([])
      expectProblem(withTasks(zhTask({ at: 'h1-pc01-01' })), 'questions[1]: at „h1-pc01-01“ ist keine Zeile dieses Texts')
      expectProblem(withTasks(zhTask({ answer: 2 })), 'questions[1]: answer muss die Stelle der richtigen Antwort in options sein (ab 0)')
      const one = zhTask()
      one.options = [one.options[0]]
      expectProblem(withTasks(one), 'questions[1]: 2 bis 4 Antworten (options), nicht 1')
      const twin = zhTask()
      twin.options[1] = { ...twin.options[0], id: 'h1-st01-q1b' }
      expectProblem(withTasks(twin), 'questions[1]: options[1]: „我是老师。“ steht schon unter den Antworten')
      const dup = zhTask()
      dup.q.id = 'h1-st01-01'
      expectProblem(withTasks(dup), 'questions[1]: q: id „h1-st01-01“ doppelt im Text')
      const noDe = zhTask()
      noDe.options[0] = { ...noDe.options[0], de: '' }
      expect(run(withTasks(noDe)).problems.join('\n')).toContain('questions[1]: options[0]')
    })

    it('Frage auf Chinesisch: gelernte Wörter, gesprochenes Pinyin, höchstens eine, IDs über alle Texte, at folgt dem Text', () => {
      const early = zhTask()
      early.options[0] = zhLine('h1-st01-q1a', '北京。', ['北京|bei3 jing1'], 'bei3 jing1 .', 'Peking.')
      expectProblem(withTasks(early), 'Wort „北京|bei3 jing1“ wurde bis hierhin noch nicht gelernt')
      const tone = zhTask()
      tone.q = { ...tone.q, spoken: 'ni2/shi4/lao3 shi1/ma5 ?' }
      expectProblem(withTasks(tone), '„你“ gesprochen mit Ton 2')
      const second = zhTask()
      second.q = { ...second.q, id: 'h1-st01-q2' }
      second.options = second.options.map((o, i) => ({ ...o, id: `h1-st01-q2${'ab'[i]}` }))
      expectProblem(withTasks(zhTask(), second), 'questions: 2 Fragen auf Chinesisch (type zh), in HSK 1 0 bis 1 je Text')
      const clash = zhTask()
      clash.q = { ...clash.q, id: 'h1-cv01-01' }
      expectProblem(withTasks(clash), 'Zeile h1-cv01-01: id schon vergeben')
      const lessonId = zhTask()
      lessonId.options[0] = { ...lessonId.options[0], id: 's1' }
      expectProblem(withTasks(lessonId), 'Zeile s1: id schon vergeben')
      const same = zhTask()
      expectProblem(withTasks(zhTask(), same), 'questions[2]: q: id „h1-st01-q1“ doppelt im Text')
      const c = withTasks(zhTask({ at: 'h1-st01-01' }))
      story(c).questions[0].at = 'h1-st01-02'
      expectProblem(c, 'questions[1]: at „h1-st01-01“ steht im Text vor „h1-st01-02“')
    })

    it('Frage nach einem Abschnitt (from bis at) und Absätze (para) nur in der Geschichte', () => {
      expect(run(withTasks(zhTask({ from: 'h1-st01-02', at: 'h1-st01-03' }))).problems).toEqual([])
      expectProblem(withTasks(zhTask({ from: 'h1-st01-09', at: 'h1-st01-03' })), 'questions[1]: from „h1-st01-09“ ist keine Zeile dieses Texts')
      expectProblem(withTasks(zhTask({ from: 'h1-st01-02' })), 'questions[1]: from braucht at (die letzte Zeile des Abschnitts)')
      expectProblem(withTasks(zhTask({ from: 'h1-st01-03', at: 'h1-st01-03' })), 'questions[1]: from „h1-st01-03“ steht nicht vor at „h1-st01-03“')
      let c = withNodes()
      story(c).questions[0].from = 'h1-st01-01'
      expect(run(c).problems).toEqual([])
      c = withNodes()
      story(c).lines[1].para = true
      expect(run(c).problems).toEqual([])
      story(c).lines[0].para = true
      expectProblem(c, 'Zeile h1-st01-01: para an der ersten Zeile (der erste Absatz beginnt von selbst)')
      c = withNodes()
      story(c).lines[1].para = false
      expectProblem(c, 'Zeile h1-st01-02: para ist true oder fehlt')
      c = withNodes()
      podcast(c).lines[1].para = true
      expectProblem(c, 'Zeile h1-pc01-02: para (neuer Absatz) gibt es nur in der Geschichte')
    })

    it('Alltagstext: form nur in der Geschichte, Absender der Nachricht, Überschrift oben, Unterschrift unten', () => {
      let c = withNodes()
      story(c).form = 'aushang'
      story(c).lines[0].look = 'title'
      story(c).lines[2].look = 'sign'
      expect(run(c).problems).toEqual([])
      story(c).lines[1].look = 'title'
      story(c).lines[0].look = 'sign'
      let problems = run(c).problems.join('\n')
      expect(problems).toContain('Zeile h1-st01-01: Unterschrift (look: sign) nur am Ende')
      expect(problems).toContain('Zeile h1-st01-02: Überschrift (look: title) nur am Anfang')
      c = withNodes()
      story(c).form = 'zettel'
      expectProblem(c, 'form muss nachricht oder aushang oder artikel sein')
      // Zeitungsartikel: Schlagzeile und Autorzeile wie im Aushang
      c = withNodes()
      story(c).form = 'artikel'
      story(c).lines[0].look = 'title'
      story(c).lines[2].look = 'sign'
      expect(run(c).problems).toEqual([])
      c = withNodes()
      podcast(c).form = 'aushang'
      expectProblem(c, 'form (Alltagstext) gibt es nur in der Geschichte')
      c = withNodes()
      story(c).lines[2].look = 'sign'
      expectProblem(c, 'Zeile h1-st01-03: look (Überschrift, Unterschrift) gibt es nur im Aushang und im Zeitungsartikel (form: aushang, artikel)')
      c = withNodes()
      story(c).form = 'nachricht'
      expectProblem(c, 'sender fehlt (wer die Nachricht schickt: { name, de })')
      story(c).sender = { name: '保罗', de: 'Paul' }
      expect(run(c).problems).toEqual([])
      story(c).sender = { name: '北京', de: 'Peking' }
      expectProblem(c, 'sender: „北京“ enthält Zeichen, die bis hierhin nicht gelernt sind')
      c = withNodes()
      story(c).sender = { name: '保罗', de: 'Paul' }
      problems = run(c).problems.join('\n')
      expect(problems).toContain('sender gibt es nur in der Nachricht (form: nachricht)')
    })

    it('unbekannte Art, unbekannte Felder, mindestens eine Verständnisfrage', () => {
      expectProblem(withTasks({ ...gap(), type: 'luecke' }), 'questions[1]: type „luecke“ gibt es nicht (gap, order, pairs, hear, who, zh; ohne type eine Verständnisfrage)')
      expectProblem(withTasks(gap({ q: 'Welches Wort fehlt?' })), 'questions[1]: unbekanntes Feld „q“')
      expectProblem(withTasks(order(), { ...pairs(), lines: [] }), 'questions[2]: unbekanntes Feld „lines“')
      const c = withTasks(gap())
      story(c).questions.shift()
      expectProblem(c, 'questions: mindestens eine Verständnisfrage (Aufgabe ohne type)')
    })

    it('Lücke: Zeile dieses Texts, gültige Stelle, Wort nur einmal in der Zeile', () => {
      expectProblem(withTasks(gap({ line: 'h1-cv01-01' })), 'questions[1]: line „h1-cv01-01“ ist keine Zeile dieses Texts')
      expectProblem(withTasks(gap({ gap: 4 })), 'questions[1]: gap 4 liegt außerhalb der Zeile')
      expectProblem(withTasks(gap({ gap: -1 })), 'questions[1]: gap muss eine Zahl ab 0 sein')
      expectProblem(withTasks(gap({ gap: '3' })), 'questions[1]: gap muss eine Zahl ab 0 sein')
      const c = withTasks(gap({ line: 'h1-st01-04', gap: 0 }))
      story(c).lines.push({ id: 'h1-st01-04', zh: '我是我。', words: ['我|wo3', '是|shi4', '我|wo3'], spoken: 'wo3/shi4/wo3 .', de: 'Ich bin ich.' })
      expectProblem(c, 'questions[1]: „我“ steht mehrmals in der Zeile: Die Lücke verrät sich')
    })

    it('Lücke: genau zwei verschiedene Ablenker, die den Satz nicht richtig lassen', () => {
      expectProblem(withTasks(gap({ wrong: ['吗|ma5'] })), 'questions[1]: wrong: genau 2 Ablenker, nicht 1')
      expectProblem(withTasks(gap({ wrong: ['吗|ma5', '好|hao3', '你|ni3'] })), 'wrong: genau 2 Ablenker, nicht 3')
      expectProblem(withTasks(gap({ wrong: ['吗|ma5', '吗|ma5'] })), 'questions[1]: wrong: doppelt: 吗|ma5')
      expectProblem(withTasks(gap({ wrong: ['吗|ma5', '老师|lao3 shi1'] })), 'questions[1]: Ablenker „老师|lao3 shi1“ ist das richtige Wort')
      expectProblem(withTasks(gap({ wrong: ['吗|ma5', '老|lao3'] })), 'questions[1]: Ablenker „老|lao3“ steht in keiner Wortliste')
      // dieselben Zeichen mit anderer Lesung: als Ablenker sähe es aus wie das richtige Wort
      let c = withTasks(gap({ wrong: ['吗|ma5', '老师|lao3 shi5'] }))
      expect(problemsWith(c, W('老师', 'lao3 shi5', 'Lehrer(in)'))).toContain('Ablenker „老师|lao3 shi5“ hat dieselben Zeichen wie das richtige Wort')
      c = withTasks(gap({ wrong: ['吗|ma2', '吗|ma5'] }))
      expect(problemsWith(c, W('吗', 'ma2', 'was'))).toContain('Ablenker „吗|ma2“ und „吗|ma5“ haben dieselben Zeichen')
      // Wörter, die einander oft ersetzen: 我真好 wäre auch richtig
      c = withTasks(gap({ line: 'h1-st01-04', gap: 1, wrong: ['吗|ma5', '真|zhen1'] }))
      story(c).lines.push({ id: 'h1-st01-04', zh: '我很好。', words: ['我|wo3', '很|hen3', '好|hao3'], spoken: 'wo3/hen3/hao3 .', de: 'Mir geht es gut.' })
      expect(problemsWith(c, W('真', 'zhen1', 'wirklich'))).toContain(
        'Ablenker „真|zhen1“ kann „很|hen3“ oft ersetzen (INTERCHANGEABLE in distractors.ts): Der Satz könnte richtig bleiben',
      )
      // eine gemeinsame Bedeutung allein schließt einen Ablenker nicht aus (两/二 üben gerade den Unterschied)
      c = withTasks(gap({ wrong: ['吗|ma5', '教师|jiao4 shi1'] }))
      expect(problemsWith(c, W('教师', 'jiao4 shi1', 'Lehrer(in)'))).not.toContain('Der Satz könnte richtig bleiben')
    })

    it('Lücke: Ablenker sind an der Stelle im Pfad schon gelernt', () => {
      expectProblem(withTasks(gap({ wrong: ['吗|ma5', '也|ye3'] })), 'stories.json h1-st01: questions[1]: Ablenker „也|ye3“ ist bis hierhin nicht gelernt')
      // vor h1-l02 ist 吗 noch nicht gelernt
      const c = withTasks(gap())
      const lessons = c.lessons.units[0].lessons
      lessons.splice(1, 0, ...lessons.splice(3, 1))
      story(c).lines.pop()
      story(c).questions = [{ q: 'Wer ist Paul?', options: ['ich', 'du'], answer: 0 }, gap({ line: 'h1-st01-02', gap: 2, wrong: ['吗|ma5', '你|ni3'] })]
      expectProblem(c, 'questions[1]: Ablenker „吗|ma5“ ist bis hierhin nicht gelernt')
    })

    it('Reihenfolge: 3 bis 4 verschiedene Zeilen dieses Texts in Textreihenfolge, keine gleich lautend', () => {
      expectProblem(withTasks(order(['h1-st01-01', 'h1-st01-02'])), 'questions[1]: 3 bis 4 Zeilen (lines), nicht 2')
      expectProblem(withTasks(order(['h1-st01-01', 'h1-st01-02', 'h1-cv01-01'])), 'questions[1]: lines: „h1-cv01-01“ ist keine Zeile dieses Texts')
      expectProblem(withTasks(order(['h1-st01-01', 'h1-st01-03', 'h1-st01-02'])), 'questions[1]: lines: in der Reihenfolge des Texts angeben')
      expectProblem(withTasks(order(['h1-st01-01', 'h1-st01-01', 'h1-st01-02'])), 'questions[1]: lines: doppelt: h1-st01-01')
      expectProblem(withTasks({ type: 'order' }), 'questions[1]: lines fehlt')
      let c = withTasks(order(['h1-st01-01', 'h1-st01-02', 'h1-st01-03', 'h1-st01-04', 'h1-st01-05']))
      story(c).lines.push(
        { id: 'h1-st01-04', zh: '你是老师。', words: ['你|ni3', '是|shi4', '老师|lao3 shi1'], spoken: 'ni3/shi4/lao3 shi1 .', de: 'Du bist Lehrer.' },
        { id: 'h1-st01-05', zh: '你好。', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 .', de: 'Hallo.' },
      )
      expectProblem(c, 'questions[1]: 3 bis 4 Zeilen (lines), nicht 5')
      c = withTasks(order(['h1-st01-01', 'h1-st01-02', 'h1-st01-05']))
      story(c).lines.push({ id: 'h1-st01-05', zh: '你好。', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 .', de: 'Hallo.' })
      expectProblem(c, 'questions[1]: lines: „h1-st01-01“ und „h1-st01-05“ lauten gleich, die Reihenfolge wäre nicht eindeutig')
    })

    it('Paare: 3 bis 5 Wörter aus dem Text, verschiedene Zeichen und Bedeutungen', () => {
      expectProblem(withTasks(pairs(['我|wo3', '老师|lao3 shi1'])), 'questions[1]: 3 bis 5 Wörter (words), nicht 2')
      expectProblem(withTasks(pairs(['我|wo3', '老师|lao3 shi1', '保罗|bao3 luo2', '你好|ni3 hao3', '不|bu4', '是|shi4'])), 'nicht 6')
      expectProblem(withTasks(pairs(['我|wo3', '老师|lao3 shi1', '好|hao3'])), 'questions[1]: words: „好|hao3“ kommt im Text nicht vor')
      expectProblem(withTasks(pairs(['我|wo3', '老师|lao3 shi1', '老|lao3'])), 'questions[1]: words: „老|lao3“ steht in keiner Wortliste')
      expectProblem(withTasks(pairs(['我|wo3', '我|wo3', '老师|lao3 shi1'])), 'questions[1]: words: doppelt: 我|wo3')
      // gemeinsame Bedeutung oder gleiche Kurzbedeutung: Zwei Karten passten zu einer Bedeutung
      let c = withTasks(pairs(['我|wo3', '老师|lao3 shi1', '是|shi4']))
      expect(problemsWith(c, W('是', 'shi4', 'sein; ich'))).toContain('words: „我|wo3“ und „是|shi4“ teilen eine Bedeutung, die Paare wären nicht eindeutig')
      c = withTasks(pairs(['不|bu4', '老师|lao3 shi1', '是|shi4']))
      expect(problemsWith(c, W('不', 'bu4', '(Partikel)'), W('是', 'shi4', '(Partikel)'))).toContain('words: „不|bu4“ und „是|shi4“ teilen eine Bedeutung')
    })
    /** Podcast mit einer dritten Zeile, damit „Was hörst du?“ genug Zeilen hat */
    function podcastWith(...tasks: Record<string, unknown>[]) {
      const c = withNodes()
      podcast(c).lines.push({ id: 'h1-pc01-03', who: 'a', zh: '你好！', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 !', de: 'Hallo!' })
      podcast(c).questions.push(...tasks)
      return c
    }
    const hear = (lines = ['h1-pc01-01', 'h1-pc01-02', 'h1-pc01-03']) => ({ type: 'hear', lines })

    it('Was hörst du? und Wer sagt das?: korrekt im Podcast und im Gespräch, nicht in der Geschichte', () => {
      expect(run(podcastWith(hear(), { type: 'who', line: 'h1-pc01-02' })).problems).toEqual([])
      const c = withNodes()
      conversation(c).lines.push({ id: 'h1-cv01-03', who: 'a', zh: '你好！', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 !', de: 'Hallo!' })
      conversation(c).questions.push({ type: 'hear', lines: ['h1-cv01-01', 'h1-cv01-02', 'h1-cv01-03'] }, { type: 'who', line: 'h1-cv01-01' })
      expect(run(c).problems).toEqual([])
      expectProblem(withTasks({ type: 'who', line: 'h1-st01-01' }), 'questions[1]: Wer sagt das? gibt es nur im Gespräch und im Podcast')
      expectProblem(withTasks(hear(['h1-st01-01', 'h1-st01-02', 'h1-st01-03'])), 'questions[1]: Was hörst du? gibt es nur im Gespräch und im Podcast')
    })

    it('Was hörst du?: 3 bis 6 Zeilen dieses Texts, verschieden im Wortlaut und in der Übersetzung', () => {
      expectProblem(podcastWith(hear(['h1-pc01-01', 'h1-pc01-02'])), 'questions[2]: 3 bis 6 Zeilen (lines), nicht 2')
      expectProblem(podcastWith(hear(['h1-pc01-01', 'h1-pc01-02', 'h1-st01-01'])), 'questions[2]: lines: „h1-st01-01“ ist keine Zeile dieses Texts')
      expectProblem(podcastWith(hear(['h1-pc01-01', 'h1-pc01-01', 'h1-pc01-02'])), 'questions[2]: lines: doppelt: h1-pc01-01')
      let c = podcastWith(hear())
      podcast(c).lines[2].de = 'Ich bin kein Lehrer.'
      expectProblem(c, 'questions[2]: lines: „h1-pc01-02“ und „h1-pc01-03“ haben dieselbe Übersetzung')
      c = podcastWith(hear())
      podcast(c).lines[2] = { ...podcast(c).lines[0], id: 'h1-pc01-03', de: 'Sind Sie Lehrer?' }
      expectProblem(c, 'questions[2]: lines: „h1-pc01-01“ und „h1-pc01-03“ lauten gleich')
    })

    it('Wer sagt das?: eine Zeile dieses Texts', () => {
      expectProblem(podcastWith({ type: 'who', line: 'h1-cv01-01' }), 'questions[2]: line „h1-cv01-01“ ist keine Zeile dieses Texts')
      expectProblem(podcastWith({ type: 'who' }), 'questions[2]: line „undefined“ ist keine Zeile dieses Texts')
    })

    it('keine Aufgabe an einer Zeile, an der im Rollenspiel eine zweite Antwort passt', () => {
      const c = withNodes()
      conversation(c).lines[1].choice = {
        also: [{ id: 'h1-cv01-02b', zh: '不是。', words: ['不|bu4', '是|shi4'], spoken: 'bu2/shi4 .', de: 'Nein.' }],
        wrong: [{ zh: '你好！', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 !', de: 'Hallo!', why: 'Die Lehrerin fragt, ob du Lehrer bist.' }],
      }
      conversation(c).questions.push({ type: 'gap', line: 'h1-cv01-02', gap: 2, wrong: ['好|hao3', '你|ni3'] }, { type: 'who', line: 'h1-cv01-02' })
      const problems = run(c).problems.join('\n')
      expect(problems).toContain('questions[1]: Zeile „h1-cv01-02“ hat im Rollenspiel eine zweite passende Antwort (choice.also)')
      expect(problems).toContain('questions[2]: Zeile „h1-cv01-02“ hat im Rollenspiel eine zweite passende Antwort')
    })
  })

  it('Zeilen-IDs: eindeutig im Text, über alle Texte und neben den Sätzen', () => {
    let c = withNodes()
    story(c).lines[1].id = 'h1-st01-01'
    expectProblem(c, 'Zeile h1-st01-01: id doppelt')
    c = withNodes()
    story(c).lines[0].id = 's1'
    expectProblem(c, 'Zeile s1: id schon vergeben (content/hsk1/sentences.json)')
    c = withNodes()
    podcast(c).lines[1].id = 'h1-st01-01'
    expectProblem(c, 'Zeile h1-st01-01: id schon vergeben (content/hsk1/stories.json)')
  })

  it('Datei: Aufbau und Stufe', () => {
    let c = withNodes()
    ;(c.stories as unknown as Record<string, unknown>).texts = c.stories!.stories
    expectProblem(c, 'stories.json: unbekanntes Feld „texts“')
    c = withNodes()
    c.podcasts!.level = 2
    expectProblem(c, 'podcasts.json: level 2 passt nicht zum Ordner (HSK 1)')
    c = withNodes()
    c.stories = { level: 1 } as unknown as Course['stories']
    expectProblem(c, 'stories.json: erwartet { level, stories: [...] }')
    c = withNodes()
    c.conversations = { level: 1 } as unknown as Course['conversations']
    expectProblem(c, 'conversations.json: erwartet { level, conversations: [...] }')
  })

  it('Prüfvermerk: ohne Vermerk nur ein Hinweis, geprüft setzt Geprüftes voraus', () => {
    let c = withNodes()
    delete story(c).reviewed
    delete entry(c, 'h1-tr01').reviewed
    let r = run(c)
    expect(r.problems.join('\n')).toContain('h1-st01: geprüfter Knoten zeigt den ungeprüften Text aus content/hsk1/stories.json')
    delete entry(c, 'h1-st01').reviewed
    r = run(c)
    expect(r.problems).toEqual([])
    expect(r.notes).toContain('2 Trainings, Geschichten, Gespräche oder Podcasts ohne Prüfvermerk: h1-tr01, h1-st01')
    c = withNodes()
    story(c).reviewed = { by: 'Claude', date: '2026-11-29' }
    expectProblem(c, 'liegt in der Zukunft')
    c = withNodes()
    delete c.extra.reviewed
    expectProblem(c, 'stories.json h1-st01: geprüfter Text nutzt Zusatzwörter, extra-words.json hat aber keinen gültigen Prüfvermerk')
  })
})

// --- Abschlusstest: Testlektion am Ende der Stufe, Aufgaben im HSK-Format in exam.json (Form: exam-rules.test.ts)
/** Zeile aus einem Wort: „我。“ */
function examLine(id: string, key: string, voice?: 'f' | 'm') {
  const [s, n] = key.split('|')
  const m = hsk.get(key)?.word.m ?? 'Paul'
  return { id, zh: `${s}。`, words: [key], spoken: `${n} .`, de: `${m[0].toUpperCase()}${m.slice(1)}.`, ...(voice && { voice }) }
}
/** Frage in Hören Teil 4: „问：我？“ */
const examAsk = (id: string, key: string) => {
  const [s, n] = key.split('|')
  return { id, zh: `问：${s}？`, words: ['问|wen4', key], spoken: `wen4 : ${n} ?`, de: 'Frage: wer?', voice: 'm' }
}
/** sechs Wörter, die bis zum Abschlusstest gelernt sind */
const EXAM_WORDS = ['我|wo3', '是|shi4', '不|bu4', '很|hen3', '老师|lao3 shi1', '学生|xue2 sheng1']
function withExam(c = course()): Course {
  // dazu gelernt: 很, 学生 und 问 (als Zusatzwort, für die Fragen in Hören Teil 4)
  lesson(c, 1).words = ['不|bu4', '吗|ma5', '很|hen3', '学生|xue2 sheng1']
  ;(lesson(c, 1).extra as string[]).push('问|wen4')
  c.extra.words.push({ s: '问', n: 'wen4', m: 'fragen', k: 'wort' })
  c.lessons.units[0].lessons.push({
    id: 'h1-l04',
    title: 'Abschlusstest: HSK 1',
    goal: 'Du zeigst, was du in HSK 1 gelernt hast.',
    kind: 'test',
    words: [],
    grammar: [],
    sentences: [],
    practice: [],
    review: [],
    reviewed: R,
  })
  const three = (id: string, voice?: 'f' | 'm') => EXAM_WORDS.slice(0, 3).map((k, j) => examLine(`${id}${'abc'[j]}`, k, voice && undefined))
  const items = <T>(make: (n: number) => T) => [0, 1, 2, 3, 4, 5].map(make)
  const set = <T>(id: string, list: T[], more = {}) => ({ id, ...more, example: list[0], items: list.slice(1), reviewed: R })
  c.exam = {
    level: 1,
    hearWord: [set('h1-pt-hb1', items((i) => ({ ask: examLine(`h1-pt-hb1-${i}`, EXAM_WORDS[i], 'f'), options: three(`h1-pt-hb1-${i}`), answer: i % 3 })))],
    hearMatch: [
      set(
        'h1-pt-hd1',
        items((i) => ({ lines: [examLine(`h1-pt-hd1-${i}-1`, EXAM_WORDS[i], 'f'), examLine(`h1-pt-hd1-${i}-2`, EXAM_WORDS[5 - i], 'm')], answer: i })),
        { options: EXAM_WORDS.map((k, j) => examLine(`h1-pt-hd1-${'abcdef'[j]}`, k)) },
      ),
    ],
    readMatch: [
      set('h1-pt-lb1', items((i) => ({ line: examLine(`h1-pt-lb1-${i}`, EXAM_WORDS[i]), answer: 5 - i })), {
        options: EXAM_WORDS.map((k, j) => examLine(`h1-pt-lb1-${'abcdef'[j]}`, k)),
      }),
    ],
    hearReply: [set('h1-pt-ha1', items((i) => ({ ask: examLine(`h1-pt-ha1-${i}`, EXAM_WORDS[i], 'f'), options: three(`h1-pt-ha1-${i}`), answer: i % 3 })))],
    hearQuestion: [
      set(
        'h1-pt-hf1',
        items((i) => ({ say: examLine(`h1-pt-hf1-${i}`, EXAM_WORDS[i], 'f'), ask: examAsk(`h1-pt-hf1-${i}q`, EXAM_WORDS[i]), options: three(`h1-pt-hf1-${i}`), answer: 0 })),
      ),
    ],
    readReply: [
      set(
        'h1-pt-la1',
        items((i) => ({ line: examLine(`h1-pt-la1-${i}`, EXAM_WORDS[i]), answer: (i + 1) % 6 })),
        { options: EXAM_WORDS.map((k, j) => examLine(`h1-pt-la1-${'abcdef'[j]}`, k)) },
      ),
    ],
    readGap: [set('h1-pt-ll1', items((i) => ({ line: examLine(`h1-pt-ll1-${i}`, EXAM_WORDS[i]), gap: 0 })), { options: EXAM_WORDS })],
    readText: [
      set(
        'h1-pt-lt1',
        items((i) => ({ text: [examLine(`h1-pt-lt1-${i}`, EXAM_WORDS[i])], ask: examLine(`h1-pt-lt1-${i}q`, '你|ni3'), options: three(`h1-pt-lt1-${i}`), answer: 2 })),
      ),
    ],
  }
  return c
}

describe('Abschlusstest', () => {
  it('ein korrekter Kurs mit Abschlusstest besteht', () => {
    const r = run(withExam())
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('4 Lektionen in 1 Einheiten, 5 Sätze, 1 Grammatikpunkte, 6 Zusatzwörter, 8 Aufgabensätze für den Abschlusstest')
    expect(r.notes.join(' ')).not.toContain('Abschlusstest ohne Aufgaben')
  })

  it('Aufgaben: nur Wörter, die bis zum Abschlusstest gelernt sind, dazu Namen, Orte und Sprachen', () => {
    let c = withExam()
    c.exam!.readText[0].items[0].ask = examLine('h1-pt-lt1-1q', '高兴|gao1 xing4')
    expectProblem(c, 'h1-pt-lt1-1q: Wort „高兴|gao1 xing4“ ist bis zum Abschlusstest nicht gelernt')
    c = withExam()
    c.exam!.readText[0].items[0].ask = examLine('h1-pt-lt1-1q', '保罗|bao3 luo2')
    expect(run(c).problems).toEqual([])
  })

  it('ohne Aufgaben nur ein Hinweis; Aufgaben ohne Abschlusstest erscheinen nirgends', () => {
    let c = withExam()
    delete c.exam
    const r = run(c)
    expect(r.problems).toEqual([])
    expect(r.notes).toContain('HSK 1: Abschlusstest ohne Aufgaben (content/hsk1/exam.json fehlt)')
    c = withExam()
    c.lessons.units[0].lessons.pop()
    expect(run(c).notes).toContain(
      'content/hsk1/exam.json: HSK 1 hat keinen Abschlusstest (Lektion mit kind „test“), die Aufgaben erscheinen nirgends',
    )
  })

  it('Wörter statt Bildern (Hören 1 und 3, Lesen 1): nur gelernte Wörter, Wortform wie ein Satz', () => {
    let c = withExam()
    c.exam!.hearWord[0].items[0].options[2] = examLine('h1-pt-hb1-1c', '高兴|gao1 xing4')
    expectProblem(c, 'h1-pt-hb1-1c: Wort „高兴|gao1 xing4“ ist bis zum Abschlusstest nicht gelernt')
    c = withExam()
    c.exam!.readMatch[0].options![0] = { ...c.exam!.readMatch[0].options![0], spoken: 'wo2 .' }
    expect(run(c).problems.join('\n')).toContain('h1-pt-lb1-a')
  })

  it('Aufgaben: Form wie in exam-rules.ts, Zeilen-IDs eindeutig neben Sätzen', () => {
    let c = withExam()
    c.exam!.readGap[0].items.pop()
    expectProblem(c, 'content/hsk1/exam.json: readGap h1-pt-ll1: genau 5 Aufgaben (items), nicht 4')
    c = withExam()
    c.exam!.readReply[0].items[0].line.id = 's1'
    expectProblem(c, 'id schon vergeben (content/hsk1/sentences.json)')
  })

  it('Aufgaben mit Zusatzwörtern brauchen den Prüfvermerk von extra-words.json', () => {
    const c = withExam()
    delete c.extra.reviewed
    expectProblem(c, 'content/hsk1/exam.json: nutzt Zusatzwörter, extra-words.json hat aber keinen gültigen Prüfvermerk')
  })

  it('Testlektion: ohne eigene Aufgaben, am Ende der Stufe, höchstens eine je Stufe', () => {
    let c = withExam()
    lesson(c, 3).review = ['s1']
    expectProblem(c, 'test: der Abschlusstest hat eigene Aufgaben')
    c = withExam()
    c.lessons.units[0].lessons.push({ ...lesson(c, 2), id: 'h1-l05' })
    expectProblem(c, 'test: der Abschlusstest steht am Ende von HSK 1')
    c = withExam()
    c.lessons.units[0].lessons.push({ ...lesson(c, 3), id: 'h1-l05' })
    expectProblem(c, 'test: HSK 1 hat schon einen Abschlusstest')
  })

  it('Wiederholung braucht weiter Sätze', () => {
    const c = course()
    lesson(c, 2).review = []
    expectProblem(c, 'wiederholung: review nennt keine Sätze')
  })
})

describe('Stufe in zwei Teilen: Zwischentest nach Teil 1', () => {
  /** Kurs mit Test, die Einheit in Teil 1, die Aufgabensätze für den Zwischentest (teil 1) */
  function withMidTest(marked = true): Course {
    const c = withExam()
    ;(c.lessons.units[0] as { teil?: number }).teil = 1
    if (marked) for (const v of Object.values(c.exam!)) if (Array.isArray(v)) for (const x of v) (x as { teil?: number }).teil = 1
    return c
  }

  it('Teil 1 mit seinem Zwischentest ist fertig, bevor es Teil 2 und den Abschlusstest gibt', () => {
    const r = run(withMidTest())
    expect(r.problems).toEqual([])
    expect(r.notes.join('\n')).not.toContain('hat keinen Abschlusstest')
  })

  it('der Zwischentest nimmt nur die Sätze mit teil 1', () => {
    const r = run(withMidTest(false))
    expect(r.problems).toContain('content/hsk1/exam.json: Zwischentest: hearWord: mindestens ein Satz (Beispiel und 5 Aufgaben)')
    expect(r.notes).toContain('content/hsk1/exam.json: HSK 1 hat keinen Abschlusstest (Lektion mit kind „test“), die Aufgaben erscheinen nirgends')
  })

  it('Zwischentest am Ende von Teil 1, Wörter nur bis dorthin', () => {
    let c = withMidTest()
    c.lessons.units[0].lessons.push({ ...lesson(c, 2), id: 'h1-l05' })
    expectProblem(c, 'test: der Zwischentest steht am Ende von Teil 1 von HSK 1')
    c = withMidTest()
    c.exam!.readText[0].items[0].ask = examLine('h1-pt-lt1-1q', '高兴|gao1 xing4')
    expectProblem(c, 'Zwischentest: readText h1-pt-lt1 items[0] ask h1-pt-lt1-1q: Wort „高兴|gao1 xing4“ ist bis zum Zwischentest nicht gelernt')
  })

  it('Sätze mit teil 1 nur in einer Stufe in Teilen; Teile für alle Einheiten, Teil 1 zuerst', () => {
    let c = withExam()
    ;(c.exam!.readText[0] as { teil?: number }).teil = 1
    expectProblem(c, 'Sätze mit teil 1 (Zwischentest), HSK 1 ist aber nicht in Teile gegliedert (Unit.teil)')
    c = withMidTest()
    c.lessons.units.push({ id: 'h1-u2', title: 'Noch eine', lessons: [] } as never)
    expectProblem(c, 'teil: entweder alle Einheiten der Stufe tragen ihren Teil (1 oder 2) oder keine')
    c = withMidTest()
    ;(c.lessons.units[0] as { teil?: number }).teil = 2
    expectProblem(c, 'teil: Teil 2 ohne Teil 1')
    c = withMidTest()
    ;(c.lessons.units[0] as { teil?: number }).teil = 3
    expectProblem(c, 'teil ist 1 oder 2 (Teil der Stufe)')
  })
})

describe('feste Zeichen-Knoten einer Einheit (zeichen)', () => {
  const entries = [{ id: 'a1', kind: 'neu' }, { id: 'p1', kind: 'podcast' }, { id: 'a2', kind: 'neu' }, { id: 'w1', kind: 'wiederholung' }]
  const check = (spots: unknown, ids = new Set<string>()) => zeichenSpotProblems(spots, entries, ids)

  it('ohne Feld nichts, gültige Stellen ohne Befund', () => {
    expect(check(undefined)).toEqual([])
    expect(check([{ id: 'z-eins', after: 'a1' }, { id: 'z-zwei', after: 'a2' }])).toEqual([])
  })

  it('meldet unbekannte Einträge, Stellen hinter dem Test, doppelte ids und falsche Reihenfolge', () => {
    expect(check([{ id: 'z-eins', after: 'x9' }])).toEqual(['zeichen[0]: after „x9“ ist kein Eintrag dieser Einheit'])
    expect(check([{ id: 'z-eins', after: 'w1' }])).toEqual(['zeichen[0]: steht hinter dem Test der Einheit'])
    expect(check([{ id: 'a1', after: 'p1' }], new Set(['a1']))).toEqual(['zeichen[0]: id „a1“ doppelt'])
    expect(check([{ id: 'z-eins', after: 'a2' }, { id: 'z-zwei', after: 'a1' }])).toEqual(['zeichen[1]: nicht in Pfad-Reihenfolge'])
    expect(check([{ id: 'z-eins', after: 'a1' }, { id: 'z-zwei', after: 'a1' }])).toEqual(['zeichen[1]: hinter „a1“ steht schon ein Zeichen-Knoten'])
    expect(check([])).toEqual(['zeichen: erwartet eine Liste [{ id, after }]'])
  })
})

describe('checkLessonRefs: Verweis passt zum Chinesischen daneben', () => {
  const cards: Record<string, { title: string; patterns?: { form: string }[] }> = {
    'h2-g42': { title: 'Mit Ergebnis: 听懂, 写错' },
    'h2-g67': { title: 'Obwohl: 虽然 … 但是 …' },
    'h4-g96': { title: 'Obwohl: 尽管 …, 但是 …', patterns: [{ form: '尽管 …，还是 …' }] },
    'h1-g83': { title: 'Kultur: Wie man Menschen anredet' },
    'h3-g47': { title: 'Sehr, äußerst: 极了' },
  }
  const refs = (text: string) => checkLessonRefs([['t', text]], () => true, (id) => cards[id])
  it('lässt passende Verweise und Verweise ohne Chinesisch durch', () => {
    expect(refs('虽然 …，但是 … (Lektion {lektion:h2-g67}) ist das übliche „obwohl“.')).toEqual([])
    expect(refs('Das übliche „obwohl“. 尽管 …，还是 … (Lektion {lektion:h4-g96}) klingt stärker.')).toEqual([])
    expect(refs('Hinter dem Adjektiv kennst du aus Lektion {lektion:h3-g47}: 热极了.')).toEqual([])
    expect(refs('Weitere Anreden kommen in Lektion {lektion:h1-g83}.')).toEqual([])
  })
  it('findet Verweise auf eine fremde Karte (Testbericht HSK 4, h4-g486)', () => {
    expect(refs('虽然 …，但是 … (Lektion {lektion:h2-g42}) ist das übliche „obwohl“.')[0]).toContain('zeigt auf „Mit Ergebnis')
    expect(refs('Gut. 尽管 …，还是 … (Lektion {lektion:h2-g42}) heißt auch „obwohl“.')).toHaveLength(1)
  })
})
