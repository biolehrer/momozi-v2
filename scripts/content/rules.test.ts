// Prüft die Prüfregeln: Sie müssen echte Fehler finden und korrekte Inhalte durchlassen.
import { describe, expect, it } from 'vitest'
import type { DictEntry, Word, WordList, WordListInfo } from '../../src/lib/types.ts'
import {
  countDrafts,
  isDraftMark,
  buildReadings,
  checkBreakdown,
  checkDictFormat,
  checkGermanText,
  checkOnlyKnownWords,
  checkPinyin,
  checkReviewed,
  checkSources,
  checkWord,
  checkWordLists,
  missingAudio,
  uncoveredFiles,
} from './rules.ts'

const DICT: DictEntry[] = [
  ['你', 'ni3', 'du'],
  ['好', 'hao3', 'gut'],
  ['好', 'hao4', 'gern haben'],
  ['你好', 'ni3 hao3', 'Hallo'],
  ['吗', 'ma5', 'Fragepartikel'],
  ['绿', 'lu:4', 'grün'],
  ['一', 'yi1', 'eins'],
  ['点', 'dian3', 'Punkt'],
  ['儿', 'er2', 'Kind'],
  ['他', 'ta1', 'er'],
  ['是', 'shi4', 'sein'],
  ['学', 'xue2', 'lernen'],
  ['生', 'sheng1', 'geboren'],
  ['学生', 'xue2 sheng5', 'Schüler'],
  ['不', 'bu4', 'nicht'],
  ['要', 'yao4', 'wollen'],
  ['长', 'chang2', 'lang'],
  ['长', 'zhang3', 'wachsen'],
  ['踏', 'ta4', 'treten'],
]
const R = buildReadings(DICT)

describe('checkPinyin', () => {
  it('lässt korrekte Wörter und Sätze durch', () => {
    expect(checkPinyin('你好', 'ni3 hao3', R)).toEqual([])
    expect(checkPinyin('绿', 'lv4', R)).toEqual([])
    expect(checkPinyin('绿', 'lü4', R)).toEqual([])
    expect(checkPinyin('一点儿', 'yi1 dian3 r5', R)).toEqual([])
    expect(checkPinyin('他是学生吗？', 'ta1 shi4 xue2 sheng5 ma5 ?', R)).toEqual([])
    expect(checkPinyin('你好，他是学生。', 'ni3 hao3 , ta1 shi4 xue2 sheng5 .', R)).toEqual([])
  })

  it('neutraler Ton und Tonänderung bei 一/不 sind erlaubt', () => {
    expect(checkPinyin('好', 'hao5', R)).toEqual([])
    expect(checkPinyin('一点儿', 'yi4 dian3 r5', R)).toEqual([])
    expect(checkPinyin('不要', 'bu2 yao4', R)).toEqual([])
  })

  it('findet fehlenden Ton', () => {
    expect(checkPinyin('你好', 'ni3 hao', R)).toEqual([expect.stringContaining('kein Ton')])
  })

  it('findet erfundene Silben', () => {
    expect(checkPinyin('你', 'nii3', R)).toContainEqual(expect.stringContaining('gibt es im Pinyin nicht'))
  })

  it('findet falsche Silbenzahl', () => {
    expect(checkPinyin('你好', 'ni3', R)).toEqual(['2 Zeichen, aber 1 Silben'])
    expect(checkPinyin('你', 'ni3 hao3', R)).toEqual(['1 Zeichen, aber 2 Silben'])
  })

  it('findet vertauschte Silben', () => {
    const p = checkPinyin('你好', 'hao3 ni3', R)
    expect(p).toHaveLength(2)
    expect(p[0]).toContain('„你“ wird hier hao3 gelesen')
  })

  it('findet falschen Ton', () => {
    expect(checkPinyin('你', 'ni2', R)).toEqual([expect.stringContaining('mit Ton 2 (ni2) ist nicht belegt')])
  })

  it('Mehrfachlesungen: jede belegte Lesung gilt, unbelegte nicht', () => {
    expect(checkPinyin('长', 'chang2', R)).toEqual([])
    expect(checkPinyin('长', 'zhang3', R)).toEqual([])
    expect(checkPinyin('长', 'zhang1', R)).toHaveLength(1)
  })

  it('von Hand geprüfte Ausnahmen', () => {
    expect(checkPinyin('踏', 'ta1', R)).toHaveLength(1)
    expect(checkPinyin('踏', 'ta1', R, new Set(['踏|ta1']))).toEqual([])
  })

  it('Erhua-r nur bei 儿', () => {
    expect(checkPinyin('一点', 'yi1 r5', R)).toEqual([expect.stringContaining('Erhua')])
  })

  it('unbekanntes Zeichen und Nicht-Schriftzeichen', () => {
    expect(checkPinyin('龘', 'da2', R)).toEqual([expect.stringContaining('belegt sind nur: –')])
    expect(checkPinyin('T恤', 't5 xu4', R)).toContainEqual('„T“ ist kein chinesisches Schriftzeichen')
  })
})

describe('checkGermanText', () => {
  it('in Ordnung', () => {
    expect(checkGermanText('Bedeutung', 'gut; schön (好看 = hübsch)')).toEqual([])
    expect(checkGermanText('Bedeutung', '„Hallo“ sagen')).toEqual([])
    expect(checkGermanText('x', undefined, false)).toEqual([])
    expect(checkGermanText('x', '', false)).toEqual([])
  })
  it('findet Fehler', () => {
    expect(checkGermanText('Bedeutung', '')).toEqual(['Bedeutung fehlt'])
    expect(checkGermanText('Bedeutung', '   ')).toContain('Bedeutung ist leer')
    expect(checkGermanText('Bedeutung', 'gut ')).toEqual(['Bedeutung: Leerzeichen am Anfang oder Ende'])
    expect(checkGermanText('Bedeutung', 'gut;  schön')).toEqual(['Bedeutung: doppelte Leerzeichen oder Zeilenumbruch'])
    expect(checkGermanText('Bedeutung', 'gut (sehr')).toEqual(['Bedeutung: Klammer ( … ) nicht geschlossen'])
    expect(checkGermanText('Bedeutung', 'gut) (sehr')).toEqual(['Bedeutung: Klammer ( … ) nicht geschlossen'])
    expect(checkGermanText('Bedeutung', '„Hallo sagen')).toEqual(['Bedeutung: Klammer „ … “ nicht geschlossen'])
    expect(checkGermanText('Bedeutung', 42)).toEqual(['Bedeutung ist kein Text'])
  })
})

describe('checkWord', () => {
  const ok: Word = { s: '你好', n: 'ni3 hao3', m: 'Hallo', x: 'Guten Tag', h: 1 }
  it('korrektes Wort', () => {
    expect(checkWord(ok, R)).toEqual([])
    expect(checkWord({ s: '好', n: 'hao3', m: 'gut', x: '' }, R)).toEqual([])
  })
  it('fehlende Felder', () => {
    expect(checkWord({ ...ok, m: '' }, R)).toEqual(['Bedeutung (m) fehlt'])
    expect(checkWord({ ...ok, n: '' }, R)).toEqual(['Pinyin (n) fehlt'])
  })
  it('unbekanntes Feld', () => {
    expect(checkWord({ ...ok, q: 1 } as unknown as Word, R)).toEqual(['unbekanntes Feld „q“'])
  })
  it('h nur mit weiteren Bedeutungen', () => {
    expect(checkWord({ ...ok, x: '' }, R)).toContainEqual(expect.stringContaining('h = 1'))
  })
  it('weitere Lesungen werden mitgeprüft', () => {
    expect(checkWord({ s: '好', n: 'hao3', m: 'gut', a: ['hao4'] }, R)).toEqual([])
    expect(checkWord({ s: '好', n: 'hao3', m: 'gut', a: ['hao3'] }, R)).toEqual([expect.stringContaining('doppelt')])
    expect(checkWord({ s: '好', n: 'hao3', m: 'gut', a: ['hao2'] }, R)).toEqual([expect.stringContaining('nicht belegt')])
    expect(checkWord({ s: '好', n: 'hao3', m: 'gut', a: [] }, R)).toHaveLength(1)
  })
  it('Leerzeichen in Zeichen oder Pinyin', () => {
    expect(checkWord({ ...ok, s: '你 好' }, R)).toContainEqual(expect.stringContaining('Leer- oder Satzzeichen'))
    expect(checkWord({ ...ok, n: 'ni3  hao3' }, R)).toContainEqual(expect.stringContaining('überzählige Leerzeichen'))
  })
})

describe('checkWordLists', () => {
  const list = (id: string, words: Word[], extra: Partial<WordList> = {}): { file: string; list: WordList } => ({
    file: `${id}.json`,
    list: { id, name: id.toUpperCase(), level: Number(id.slice(3)), verified: true, words, ...extra },
  })
  const info = (id: string, count: number): WordListInfo => ({ id, name: id.toUpperCase(), level: Number(id.slice(3)), count })
  const hao: Word = { s: '好', n: 'hao3', m: 'gut' }
  const ni: Word = { s: '你', n: 'ni3', m: 'du' }

  it('in Ordnung', () => {
    expect(checkWordLists([list('hsk1', [hao]), list('hsk2', [ni])], [info('hsk1', 1), info('hsk2', 1)], R)).toEqual([])
  })
  it('doppelte Wörter, auch über Listen hinweg und in anderer Schreibweise', () => {
    const p = checkWordLists([list('hsk1', [hao]), list('hsk2', [{ ...hao, n: 'Hao3' }])], [info('hsk1', 1), info('hsk2', 1)], R)
    expect(p).toEqual([expect.stringContaining('doppelt, steht schon in hsk1.json')])
  })
  it('Prüfvermerk fehlt', () => {
    const p = checkWordLists([list('hsk1', [hao], { verified: false as unknown as true })], [info('hsk1', 1)], R)
    expect(p).toEqual(['hsk1.json: Prüfvermerk fehlt (verified: true)'])
  })
  it('index.json passt nicht', () => {
    expect(checkWordLists([list('hsk1', [hao])], [info('hsk1', 2)], R)).toEqual([expect.stringContaining('hat 2 Wörter')])
    expect(checkWordLists([list('hsk1', [hao])], [], R)).toEqual(['hsk1.json: fehlt in index.json'])
    expect(checkWordLists([list('hsk1', [hao])], [info('hsk1', 1), info('hsk2', 1)], R)).toEqual(['index.json: Liste hsk2 gibt es nicht'])
  })
  it('Fehler im Wort mit Fundstelle', () => {
    const p = checkWordLists([list('hsk1', [hao, { ...ni, n: 'ni2' }])], [info('hsk1', 2)], R)
    expect(p).toEqual([expect.stringMatching(/^hsk1\.json #2 你 \(ni2\): /)])
  })
})

describe('Wörterbuch und Herkunft', () => {
  it('Form des Wörterbuchs', () => {
    expect(checkDictFormat(DICT)).toEqual([])
    expect(checkDictFormat({})).toEqual(['dict.json ist keine Liste'])
    expect(checkDictFormat([['好', 'hao3']])).toHaveLength(1)
  })
  it('Wörterbuch darf nie als geprüft gelten', () => {
    const ok = { momoziCommit: 'a'.repeat(40), verified: { 'words/*.json': true, 'dict.json': false } }
    expect(checkSources(ok)).toEqual([])
    expect(checkSources({ ...ok, verified: { 'words/*.json': true, 'dict.json': true } })).toHaveLength(1)
  })
})

describe('vorbereitet für Lektionen und Sätze', () => {
  const words = new Map<string, Word>([
    ['他|ta1', { s: '他', n: 'ta1', m: 'er' }],
    ['是|shi4', { s: '是', n: 'shi4', m: 'sein' }],
    ['学生|xue2 sheng5', { s: '学生', n: 'xue2 sheng5', m: 'Schüler' }],
  ])

  it('Wortzerlegung ergibt den Satz', () => {
    expect(checkBreakdown('他是学生。', ['他|ta1', '是|shi4', '学生|xue2 sheng5'], words)).toEqual([])
    expect(checkBreakdown('他是学生。', ['他|ta1', '学生|xue2 sheng5'], words)).toEqual([expect.stringContaining('ergibt nicht den Satz')])
    expect(checkBreakdown('他是老师。', ['他|ta1', '是|shi4', '老师|lao3 shi1'], words)).toEqual([
      expect.stringContaining('steht in keiner Wortliste'),
    ])
  })

  it('nur bereits gelernte Wörter', () => {
    const known = new Set(['他|ta1', '是|shi4'])
    expect(checkOnlyKnownWords(['他|ta1', '是|shi4'], known)).toEqual([])
    expect(checkOnlyKnownWords(['他|ta1', '学生|xue2 sheng5', '学生|xue2 sheng5'], known)).toEqual([
      'Wort „学生|xue2 sheng5“ wurde bis hierhin noch nicht gelernt',
    ])
  })

  it('Audio vorhanden', () => {
    const index = { words: { '他|ta1': { f: 'ta1.mp3' } } }
    expect(missingAudio(['他|ta1'], index)).toEqual([])
    expect(missingAudio(['他|ta1', '是|shi4'], index)).toEqual(['Audio fehlt: 是|shi4'])
  })

  it('Prüfvermerk', () => {
    expect(checkReviewed({ by: 'Bio', date: '2026-11-28' }, '2026-11-28')).toEqual([])
    expect(checkReviewed(undefined, '2026-11-28')).toEqual([expect.stringContaining('fehlt')])
    expect(checkReviewed({ by: '', date: '2026-11-28' }, '2026-11-28')).toHaveLength(1)
    expect(checkReviewed({ by: 'Bio', date: '2026-02-30' }, '2026-11-28')).toHaveLength(1)
    expect(checkReviewed({ by: 'Bio', date: '2026-13-01' }, '2026-11-28')).toHaveLength(1)
    expect(checkReviewed({ by: 'Bio', date: '2027-01-01' }, '2026-11-28')).toEqual([expect.stringContaining('Zukunft')])
  })

  it('jede Inhaltsdatei braucht eine Prüfung', () => {
    const covered = [/^public\/data\/words\/hsk\d+\.json$/]
    expect(uncoveredFiles(['public/data/words/hsk1.json'], covered)).toEqual([])
    expect(uncoveredFiles(['content/lessons/hsk1/01.json'], covered)).toEqual([expect.stringContaining('keine Inhaltsprüfung')])
  })
})

describe('Entwürfe (Prüfvermerk nur von Claude)', () => {
  it('erkennt Vermerke von Claude als Entwurf', () => {
    expect(isDraftMark({ by: 'Claude', date: '2026-11-28' })).toBe(true)
    expect(isDraftMark({ by: 'Kursleitung', date: '2026-11-28' })).toBe(false)
    expect(isDraftMark(undefined)).toBe(false)
  })

  it('zählt Entwürfe in verschachtelten Inhalten', () => {
    const data = {
      reviewed: { by: 'Claude', date: '2026-11-28' },
      units: [{ lessons: [{ reviewed: { by: 'Claude', date: '2026-11-28' } }, { reviewed: { by: 'Kursleitung', date: '2026-11-29' } }, {}] }],
    }
    expect(countDrafts(data)).toBe(2)
    expect(countDrafts([])).toBe(0)
  })
})
