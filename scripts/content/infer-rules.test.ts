import { describe, expect, it } from 'vitest'
import type { PathLesson } from '../../src/lib/content.ts'
import type { Word } from '../../src/lib/types.ts'
import { checkInfer, type InferContext } from './infer-rules.ts'

const W = (s: string, n: string, m: string): [string, Word] => [`${s}|${n}`, { s, n, m } as Word]
const words = new Map<string, Word>([
  W('生病', 'sheng1 bing4', 'krank werden'),
  W('人', 'ren2', 'Mensch'),
  W('家人', 'jia1 ren2', 'Familienangehörige'),
  W('工人', 'gong1 ren2', 'Arbeiter'),
  W('看病', 'kan4 bing4', 'zum Arzt gehen'),
  W('病人', 'bing4 ren2', 'Kranker; Patient'),
  W('病号', 'bing4 hao4', 'Kranker'),
  W('大夫', 'dai4 fu5', 'Arzt'),
  W('李', 'li3', 'Li (Name)'),
  W('李子', 'li3 zi5', 'Pflaume'),
  W('子', 'zi3', 'Kind'),
])
const lesson = (id: string, list: string[]) => ({ id, kind: 'neu', words: list }) as unknown as PathLesson
const ctx = (over: Partial<InferContext> = {}): InferContext => ({
  words,
  names: new Set(['李|li3']),
  levelOf: (k) => (k === '病人|bing4 ren2' || k === '大夫|dai4 fu5' || k === '李子|li3 zi5' ? 3 : 1),
  path: [
    lesson('h1-l01', ['生病|sheng1 bing4', '人|ren2', '家人|jia1 ren2', '工人|gong1 ren2', '看病|kan4 bing4', '李|li3', '子|zi3']),
    lesson('h3-l01', ['病人|bing4 ren2', '大夫|dai4 fu5', '李子|li3 zi5']),
  ],
  parts: new Map([
    ['病人|bing4 ren2', [['病', 'krank'], ['人', 'Mensch']]],
    ['李子|li3 zi5', [['李', 'Pflaume'], ['子', '(Nachsilbe)']]],
  ]),
  today: '2026-12-14',
  ...over,
})
const file = 'content/hsk3/erschliessen.json'
const data = (entries: Record<string, unknown>) => ({ level: 3, reviewed: { by: 'Claude', date: '2026-12-14' }, words: entries })
const run = (entries: Record<string, unknown>, c = ctx()) => checkInfer(file, data(entries), c).problems

describe('checkInfer', () => {
  it('nimmt ein Wort aus bekannten Zeichen mit drei passenden falschen Antworten', () => {
    expect(run({ '病人|bing4 ren2': { wrong: ['家人|jia1 ren2', '工人|gong1 ren2', '看病|kan4 bing4'] } })).toEqual([])
  })

  it('verlangt genau drei verschiedene falsche Antworten', () => {
    expect(run({ '病人|bing4 ren2': { wrong: ['家人|jia1 ren2', '工人|gong1 ren2'] } }).join()).toMatch(/genau 3/)
    expect(run({ '病人|bing4 ren2': { wrong: ['家人|jia1 ren2', '家人|jia1 ren2', '工人|gong1 ren2'] } }).join()).toMatch(/doppelt/)
  })

  it('lehnt falsche Antworten mit gleicher Bedeutung ab', () => {
    expect(run({ '病人|bing4 ren2': { wrong: ['家人|jia1 ren2', '工人|gong1 ren2', '病号|bing4 hao4'] } }).join()).toMatch(/teilt eine Bedeutung/)
  })

  it('lehnt eine falsche Antwort ab, die dieselbe Lektion erst danach vorstellt', () => {
    expect(run({ '病人|bing4 ren2': { wrong: ['家人|jia1 ren2', '工人|gong1 ren2', '大夫|dai4 fu5'] } }).join()).toMatch(/erst danach/)
  })

  it('verlangt eine falsche Antwort mit einem Zeichen des Worts', () => {
    const c = ctx({ words: new Map([...words, W('书', 'shu1', 'Buch'), W('茶', 'cha2', 'Tee'), W('水', 'shui3', 'Wasser')]) })
    expect(run({ '病人|bing4 ren2': { wrong: ['书|shu1', '茶|cha2', '水|shui3'] } }, c).join()).toMatch(/Zeichen des Worts/)
  })

  it('zählt Zeichen aus Namen nicht als bekannt und verlangt die Zerlegung', () => {
    const problems = run({ '李子|li3 zi5': { wrong: ['家人|jia1 ren2', '工人|gong1 ren2', '子|zi3'] } }).join()
    expect(problems).toMatch(/李 kam vorher in keinem Wort vor/)
    expect(run({ '病人|bing4 ren2': { wrong: ['家人|jia1 ren2', '工人|gong1 ren2', '看病|kan4 bing4'] } }, ctx({ parts: new Map() })).join()).toMatch(
      /Zerlegung/,
    )
  })

  it('lehnt ein Wort ab, dessen Antwort schon in der Bedeutung eines Teils steht', () => {
    const wrong = ['家人|jia1 ren2', '工人|gong1 ren2', '看病|kan4 bing4']
    const c = ctx({ parts: new Map([['病人|bing4 ren2', [['病', 'krank, Kranker'], ['人', 'Mensch']]]]) })
    expect(run({ '病人|bing4 ren2': { wrong } }, c).join()).toMatch(/verrät die Antwort/)
  })

  it('nimmt als de nur Bedeutungen aus der Wortliste', () => {
    const wrong = ['家人|jia1 ren2', '工人|gong1 ren2', '看病|kan4 bing4']
    expect(run({ '病人|bing4 ren2': { de: 'Patient', wrong } })).toEqual([])
    expect(run({ '病人|bing4 ren2': { de: 'Kunde', wrong } }).join()).toMatch(/nur Bedeutungen aus der Wortliste/)
  })

  it('nimmt nur Wörter der eigenen Stufe', () => {
    expect(run({ '家人|jia1 ren2': { wrong: ['病人|bing4 ren2', '工人|gong1 ren2', '看病|kan4 bing4'] } }).join()).toMatch(/kein Wort aus HSK 3/)
  })
})
