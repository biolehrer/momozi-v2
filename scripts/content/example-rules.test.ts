import { describe, expect, it } from 'vitest'
import type { Sentence } from '../../src/lib/content'
import type { Word } from '../../src/lib/types'
import { WordsWithForms } from '../../src/lib/word-forms'
import { usageIndex } from '../../src/lib/word-usage'
import { checkWordExamples, examplesReader } from './example-rules'

const W = (s: string, n: string, m = ''): Word => ({ s, n, m })
const words = new WordsWithForms()
for (const w of [
  ...['你好|ni3 hao3', '好|hao3', '您|nin2', '老师|lao3 shi1', '你|ni3', '大家|da4 jia1', '再见|zai4 jian4', '你们|ni3 men5', '我|wo3'],
  ...['是|shi4', '学生|xue2 sheng1', '不|bu4', '吗|ma5', '他|ta1', '很|hen3', '还|hai2', '书|shu1', '看|kan4', '一|yi1', '点|dian3'],
]) {
  const [s, n] = w.split('|')
  words.set(w, W(s, n))
}
words.set('丽娜|li4 na4', W('丽娜', 'Li4 na4'))
const TODAY = '2026-12-26'
const FILE = 'content/hsk1/word-examples.json'
const lesson = (id: string, level: number, ws: string[], more: { extra?: string[]; sentences?: string[] } = {}) => ({
  id,
  level,
  words: ws,
  extra: more.extra ?? [],
  grammar: [],
  sentences: more.sentences ?? [],
  practice: [],
  review: [],
})
// neun Wörter und ein Name in Lektion 1: Erst danach kennt man genug Wörter für eigene Sätze (EARLY)
const path = [
  lesson('h1-l01', 1, ['你好|ni3 hao3', '好|hao3', '您|nin2', '老师|lao3 shi1', '你|ni3', '大家|da4 jia1', '再见|zai4 jian4', '你们|ni3 men5', '我|wo3'], { extra: ['丽娜|li4 na4'] }),
  lesson('h1-l02', 1, ['是|shi4', '学生|xue2 sheng1', '不|bu4', '吗|ma5', '他|ta1', '很|hen3'], { sentences: ['h1-l02-s01'] }),
  lesson('h2-l01', 2, ['看|kan4', '书|shu1', '还|hai2', '点|dian3', '一|yi1']),
]
const sentences: Sentence[] = [{ id: 'h1-l02-s01', zh: '他是学生。', words: ['他|ta1', '是|shi4', '学生|xue2 sheng1'], spoken: 'ta1/shi4/xue2 sheng1 .', de: 'Er ist Student.' }]
const usage = usageIndex([{ level: 1, usage: { '吗|ma5': 'Macht eine Frage: 你是老师吗？' }, examples: { '你是老师吗？': 'Bist du Lehrer?' } }])
const ctx = {
  words,
  names: new Set(['丽娜|li4 na4']),
  path,
  sentences: new Map(sentences.map((s) => [s.id, s])),
  usage,
  readerFor: examplesReader(words, () => true, sentences, () => false),
  today: TODAY,
}

type Entry = { sense?: string; zh: string; de: string; words: string[]; ahead?: string[] }
function valid(): { level: number; reviewed: { by: string; date: string }; examples: Record<string, Entry[]> } {
  return {
    level: 1,
    reviewed: { by: 'Claude', date: TODAY },
    examples: {
      '是|shi4': [{ zh: '我是老师。', de: 'Ich bin Lehrer.', words: ['我|wo3', '是|shi4', '老师|lao3 shi1'] }],
      '学生|xue2 sheng1': [{ zh: '你们是学生。', de: 'Ihr seid Studenten.', words: ['你们|ni3 men5', '是|shi4', '学生|xue2 sheng1'] }],
      '不|bu4': [{ zh: '我不是学生。', de: 'Ich bin kein Student.', words: ['我|wo3', '不|bu4', '是|shi4', '学生|xue2 sheng1'] }],
      '他|ta1': [
        { zh: '他是老师。', de: 'Er ist Lehrer.', words: ['他|ta1', '是|shi4', '老师|lao3 shi1'] },
        { sense: 'jemand (allgemein)', zh: '他是谁？', de: 'Wer ist das?', words: ['他|ta1', '是|shi4', '谁|shei2'] },
      ],
      '很|hen3': [{ zh: '你很好。', de: 'Du bist sehr nett.', words: ['你|ni3', '很|hen3', '好|hao3'] }],
    },
  }
}

describe('checkWordExamples', () => {
  it('lässt eine gültige Datei durch', () => {
    const d = valid()
    d.examples['他|ta1'].pop()
    const r = checkWordExamples(FILE, d, ctx)
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('5 Wörter mit Beispielsatz, 1 mit Satz in der Gebrauchszeile, 0 Sätze zu weiteren Bedeutungen')
  })

  it('nur Wörter aus den Listen, die man an der Karte schon kennt, und das Wort selbst', () => {
    const d = valid()
    // 谁 steht in keiner Liste
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([`${FILE}: 他 (他|ta1) 2: Wort „谁|shei2“ steht in keiner Wortliste`])
    d.examples['他|ta1'].pop()
    // 是 kommt in derselben Lektion vor 学生, 你们 in einer früheren: bekannt
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([])
    // 他 und 吗 kommen in derselben Lektion erst nach 学生: An der Karte kennt man sie noch nicht
    d.examples['学生|xue2 sheng1'][0] = { zh: '他是学生吗？', de: 'Ist er Student?', words: ['他|ta1', '是|shi4', '学生|xue2 sheng1', '吗|ma5'] }
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([
      `${FILE}: 学生 (学生|xue2 sheng1) 1: „他是学生吗？“: Wort „他|ta1“ wurde bis hierhin noch nicht gelernt (Karte 学生 in h1-l02)`,
      `${FILE}: 学生 (学生|xue2 sheng1) 1: „他是学生吗？“: Wort „吗|ma5“ wurde bis hierhin noch nicht gelernt (Karte 学生 in h1-l02)`,
    ])
    // 看 und 书 bringt erst eine spätere Lektion
    d.examples['学生|xue2 sheng1'][0] = { zh: '学生看书。', de: 'Die Studenten lesen.', words: ['学生|xue2 sheng1', '看|kan4', '书|shu1'] }
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([
      `${FILE}: 学生 (学生|xue2 sheng1) 1: „学生看书。“: Wort „看|kan4“ wurde bis hierhin noch nicht gelernt (Karte 学生 in h1-l02)`,
      `${FILE}: 学生 (学生|xue2 sheng1) 1: „学生看书。“: Wort „书|shu1“ wurde bis hierhin noch nicht gelernt (Karte 学生 in h1-l02)`,
    ])
    d.examples['学生|xue2 sheng1'][0] = { zh: '你是老师。', de: 'Du bist Lehrer.', words: ['你|ni3', '是|shi4', '老师|lao3 shi1'] }
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([`${FILE}: 学生 (学生|xue2 sheng1) 1: das Wort 学生 steht nicht in der Zerlegung von „你是老师。“`])
  })

  it('nur wo es nicht anders geht: das Wort der Karte direkt danach, ausdrücklich in ahead', () => {
    const d = valid()
    d.examples['他|ta1'].pop()
    const neg = { zh: '你们不是学生。', de: 'Ihr seid keine Studenten.', words: ['你们|ni3 men5', '不|bu4', '是|shi4', '学生|xue2 sheng1'] }
    // 不 ist die Karte direkt nach 学生, in derselben Lektion
    d.examples['学生|xue2 sheng1'][0] = { ...neg, ahead: ['不|bu4'] }
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([])
    d.examples['学生|xue2 sheng1'][0] = neg
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([
      `${FILE}: 学生 (学生|xue2 sheng1) 1: „你们不是学生。“: Wort „不|bu4“ wurde bis hierhin noch nicht gelernt (Karte 学生 in h1-l02)`,
    ])
    // nicht weiter voraus, nicht über die Lektion hinaus, nur ein Wort, und nur eines aus dem Satz
    d.examples['学生|xue2 sheng1'][0] = { zh: '他是学生吗？', de: 'Ist er Student?', words: ['他|ta1', '是|shi4', '学生|xue2 sheng1', '吗|ma5'], ahead: ['吗|ma5'] }
    d.examples['很|hen3'][0] = { zh: '你很好。', de: 'Du bist sehr nett.', words: ['你|ni3', '很|hen3', '好|hao3'], ahead: ['看|kan4'] }
    d.examples['不|bu4'][0] = { zh: '我不是学生。', de: 'Ich bin kein Student.', words: ['我|wo3', '不|bu4', '是|shi4', '学生|xue2 sheng1'], ahead: ['吗|ma5'] }
    d.examples['是|shi4'][0] = { zh: '我是老师。', de: 'Ich bin Lehrer.', words: ['我|wo3', '是|shi4', '老师|lao3 shi1'], ahead: ['学生|xue2 sheng1', '不|bu4'] }
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([
      `${FILE}: 是 (是|shi4) 1: ahead: Liste mit genau einem Wortschlüssel erwartet`,
      `${FILE}: 学生 (学生|xue2 sheng1) 1: ahead „吗|ma5“: nur das Wort der Karte direkt nach 学生 in derselben Lektion (不)`,
      `${FILE}: 学生 (学生|xue2 sheng1) 1: „他是学生吗？“: Wort „他|ta1“ wurde bis hierhin noch nicht gelernt (Karte 学生 in h1-l02)`,
      `${FILE}: 学生 (学生|xue2 sheng1) 1: „他是学生吗？“: Wort „吗|ma5“ wurde bis hierhin noch nicht gelernt (Karte 学生 in h1-l02)`,
      `${FILE}: 不 (不|bu4) 1: ahead „吗|ma5“ steht nicht in der Zerlegung von „我不是学生。“`,
      `${FILE}: 很 (很|hen3) 1: ahead „看|kan4“: nur das Wort der Karte direkt nach 很 in derselben Lektion (keine)`,
    ])
  })

  it('der erste Satz zeigt die oberste Bedeutung, weitere haben eine Bedeutung; nicht neben einem Satz im Gebrauch', () => {
    const d = valid()
    d.examples['他|ta1'][1] = { zh: '他是老师吗？', de: 'Ist er Lehrer?', words: ['他|ta1', '是|shi4', '老师|lao3 shi1', '吗|ma5'] }
    d.examples['吗|ma5'] = [{ zh: '你好吗？', de: 'Wie geht es dir?', words: ['你|ni3', '好|hao3', '吗|ma5'] }]
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([
      `${FILE}: 他 (他|ta1) 2: nur der erste Satz zeigt die oberste Bedeutung; weitere Sätze brauchen sense`,
      `${FILE}: 吗 (吗|ma5) 1: die erste Gebrauchszeile hat schon einen Beispielsatz; hier nur Sätze zu weiteren Bedeutungen (mit sense)`,
    ])
  })

  it('kein Satz der eigenen Lektion, kein Satz doppelt, Form und Länge', () => {
    const d = valid()
    d.examples['他|ta1'] = [{ zh: '他是学生。', de: 'Er ist Student', words: ['他|ta1', '是|shi4', '学生|xue2 sheng1'] }]
    d.examples['很|hen3'][0].zh = '你很好'
    d.examples['不|bu4'].push({ sense: 'nein', zh: '我是老师。', de: 'Ich bin Lehrer.', words: ['我|wo3', '是|shi4', '老师|lao3 shi1'] })
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([
      `${FILE}: 不 (不|bu4) 2: „我是老师。“ steht schon bei 是 (是|shi4)`,
      `${FILE}: 不 (不|bu4) 2: das Wort 不 steht nicht in der Zerlegung von „我是老师。“`,
      `${FILE}: 他 (他|ta1) 1: de endet mit . ? oder !`,
      `${FILE}: 他 (他|ta1) 1: „他是学生。“ ist ein Satz der Lektion h1-l02; die Karte soll die Übungen nicht vorwegnehmen`,
      `${FILE}: 很 (很|hen3) 1: „你很好“ endet mit 。, ？ oder ！`,
    ])
  })

  it('eine weitere Bedeutung der Wortliste heißt wie dort, damit der Satz sie beim Aufklappen ersetzt', () => {
    const before = words.get('不|bu4')!
    words.set('不|bu4', { ...before, x: 'nein (不，我不是 = nein, ich bin es nicht) / nicht (vor Verben) / un- (不好)' })
    try {
      const d = valid()
      d.examples['他|ta1'].pop()
      d.examples['不|bu4'].push({ sense: 'nein (als Antwort)', zh: '不，我不是学生。', de: 'Nein, ich bin kein Student.', words: ['不|bu4', '我|wo3', '不|bu4', '是|shi4', '学生|xue2 sheng1'] })
      expect(checkWordExamples(FILE, d, ctx).problems).toEqual([
        `${FILE}: 不 (不|bu4) 2: zeigt die weitere Bedeutung „nein (不，我不是 = nein, ich bin es nicht)“ aus der Wortliste: sense genau „nein“ nennen, dann ersetzt der Satz sie beim Aufklappen`,
      ])
      // so genannt ersetzt der Satz den Eintrag; „nicht“ ist der zweite Eintrag ohne seine Klammer
      d.examples['不|bu4'][1].sense = 'nein'
      d.examples['不|bu4'].push({ sense: 'nicht', zh: '你不好。', de: 'Du bist nicht nett.', words: ['你|ni3', '不|bu4', '好|hao3'] })
      expect(checkWordExamples(FILE, d, ctx).problems).toEqual([])
      // Wort für Wort derselbe Anfang: auch ohne Kurzbeispiel im Satz
      d.examples['不|bu4'][2].sense = 'nicht (vor Verben und Adjektiven)'
      expect(checkWordExamples(FILE, d, ctx).problems).toEqual([
        `${FILE}: 不 (不|bu4) 3: zeigt die weitere Bedeutung „nicht (vor Verben)“ aus der Wortliste: sense genau „nicht (vor Verben)“ nennen, dann ersetzt der Satz sie beim Aufklappen`,
      ])
    } finally {
      words.set('不|bu4', before)
    }
  })

  it('verlangt einen Satz für jedes Wort der Stufe außer Namen und den allerersten Wörtern', () => {
    const d = valid()
    d.examples['他|ta1'].pop()
    delete d.examples['很|hen3']
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([`${FILE}: 很 (很|hen3, h1-l02): kein Beispielsatz zur obersten Bedeutung`])
  })

  it('Stufe, Namen und eindeutiges Pinyin', () => {
    const d = valid()
    d.examples['他|ta1'].pop()
    ;(d.examples as Record<string, Entry[]>)['还|hai2'] = [{ zh: '我还看书。', de: 'Ich lese noch.', words: ['我|wo3', '还|hai2', '看|kan4', '书|shu1'] }]
    ;(d.examples as Record<string, Entry[]>)['丽娜|li4 na4'] = [{ zh: '丽娜很好。', de: 'Lena ist nett.', words: ['丽娜|li4 na4', '很|hen3', '好|hao3'] }]
    expect(checkWordExamples(FILE, d, ctx).problems).toEqual([
      `${FILE}: 还 (还|hai2): gehört in die Datei von HSK 2 (dort führt der Lernpfad es ein, h2-l01)`,
      `${FILE}: 丽娜 (丽娜|li4 na4): Namen bekommen keine Beispielsätze`,
    ])
    const two = {
      level: 2,
      reviewed: { by: 'Claude', date: TODAY },
      examples: {
        '还|hai2': [{ zh: '我还看书。', de: 'Ich lese noch.', words: ['我|wo3', '还|hai2', '看|kan4', '书|shu1'] }],
        '书|shu1': [{ zh: '我看看书。', de: 'Ich schaue mal ins Buch.', words: ['我|wo3', '看看|kan4 kan5', '书|shu1'] }],
        // Verdopplung zählt als das Wort selbst
        '看|kan4': [{ zh: '你看看。', de: 'Schau mal.', words: ['你|ni3', '看看|kan4 kan5'] }],
        '一|yi1': [{ zh: '我看一点书。', de: 'Ich lese ein bisschen.', words: ['我|wo3', '看|kan4', '一|yi1', '点|dian3', '书|shu1'] }],
      },
    }
    expect(checkWordExamples('content/hsk2/word-examples.json', two, ctx).problems).toEqual([
      'content/hsk2/word-examples.json: 一: kein eindeutiges Pinyin für „我看一点书。“ („一点“: Ton von 一 hängt von der Bedeutung ab)',
      'content/hsk2/word-examples.json: 点 (点|dian3, h2-l01): kein Beispielsatz zur obersten Bedeutung',
    ])
  })
})
