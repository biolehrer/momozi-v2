import { describe, expect, it } from 'vitest'
import { isFormProblem, wordForm, WordsWithForms } from './word-forms'
import type { Word } from './types'

const LIST: Word[] = [
  { s: '看', n: 'kan4', m: 'sehen' },
  { s: '看', n: 'kan1', m: 'aufpassen auf' },
  { s: '休息', n: 'xiu1 xi5', m: 'sich ausruhen' },
  { s: '高兴', n: 'gao1 xing4', m: 'froh' },
  { s: '跑步', n: 'pao3 bu4', m: 'joggen' },
  { s: '帮忙', n: 'bang1 mang2', m: 'helfen' },
  { s: '帮', n: 'bang1', m: 'helfen' },
  { s: '忙', n: 'mang2', m: 'beschäftigt' },
  { s: '睡觉', n: 'shui4 jiao4', m: 'schlafen' },
  { s: '个', n: 'ge4', m: 'ZEW' },
  { s: '说', n: 'shuo1', m: 'sprechen' },
]

function words(): WordsWithForms {
  const w = new WordsWithForms()
  for (const x of LIST) w.set(`${x.s}|${x.n}`, x)
  return w
}

const byHanzi = (s: string) => LIST.filter((w) => w.s === s)

describe('wordForm', () => {
  it('erkennt die Verdopplungsmuster mit ihrem Grundwort', () => {
    const cases: [string, string, string][] = [
      ['看看|kan4 kan5', 'AA', '看|kan4'],
      ['看一看|kan4 yi5 kan4', 'A一A', '看|kan4'],
      ['看了看|kan4 le5 kan4', 'A了A', '看|kan4'],
      ['看了一看|kan4 le5 yi5 kan4', 'A了一A', '看|kan4'],
      ['休息休息|xiu1 xi5 xiu1 xi5', 'ABAB', '休息|xiu1 xi5'],
      ['高高兴兴|gao1 gao1 xing4 xing4', 'AABB', '高兴|gao1 xing4'],
      ['跑跑步|pao3 pao5 bu4', 'AAB', '跑步|pao3 bu4'],
      ['说说|shuo1 shuo5', 'AA', '说|shuo1'],
    ]
    for (const [key, kind, base] of cases) {
      const f = wordForm(key, byHanzi)
      expect(f, key).toMatchObject({ kind, base })
    }
  })

  it('übernimmt Zeichen und Lesung der Form und die Bedeutung des Grundworts', () => {
    expect(wordForm('看看|kan4 kan5', byHanzi)).toMatchObject({ word: { s: '看看', n: 'kan4 kan5', m: 'sehen' } })
  })

  it('wählt die Lesung des Grundworts nach den Tönen', () => {
    expect(wordForm('看看|kan1 kan5', byHanzi)).toMatchObject({ base: '看|kan1' })
  })

  it('meldet falsche Töne, falsche feste Zeichen und fehlende Grundwörter', () => {
    expect(isFormProblem(wordForm('看看|kan4 kan2', byHanzi))).toBe(true)
    expect(isFormProblem(wordForm('看一看|kan4 yi2 kan4', byHanzi))).toBe(true)
    expect(isFormProblem(wordForm('唱唱|chang4 chang5', byHanzi))).toBe(true)
  })

  it('lässt Schlüssel, die keiner Form gleichen, als unbekannte Wörter stehen', () => {
    expect(wordForm('飞机|fei1 ji1', byHanzi)).toBeUndefined()
    expect(wordForm('看|kan4', byHanzi)).toBeUndefined()
  })

  it('erkennt Stücke getrennt gebrauchter Wörter', () => {
    expect(wordForm('帮|bang1|帮忙', byHanzi)).toMatchObject({ kind: 'Stück', base: '帮忙|bang1 mang2', word: { s: '帮', m: 'helfen' } })
    expect(wordForm('忙|mang2|帮忙', byHanzi)).toMatchObject({ kind: 'Stück', base: '帮忙|bang1 mang2' })
    expect(wordForm('觉|jiao4|睡觉', byHanzi)).toMatchObject({ base: '睡觉|shui4 jiao4', word: { s: '觉', n: 'jiao4' } })
  })

  it('meldet Stücke, die nicht zum Grundwort passen', () => {
    expect(isFormProblem(wordForm('觉|jue2|睡觉', byHanzi))).toBe(true)
    expect(isFormProblem(wordForm('帮忙|bang1 mang2|帮忙', byHanzi))).toBe(true)
    expect(isFormProblem(wordForm('睡|shui4|帮忙', byHanzi))).toBe(true)
    expect(isFormProblem(wordForm('忙|mang2|帮手', byHanzi))).toBe(true)
  })
})

describe('WordsWithForms', () => {
  it('kennt Formen bei get und has, durchläuft aber nur die Listenwörter', () => {
    const w = words()
    expect(w.has('看看|kan4 kan5')).toBe(true)
    expect(w.get('看看|kan4 kan5')?.s).toBe('看看')
    expect(w.baseOf('忙|mang2|帮忙')).toBe('帮忙|bang1 mang2')
    expect(w.baseOf('忙|mang2')).toBe('忙|mang2')
    expect([...w.keys()]).toHaveLength(LIST.length)
    expect(w.has('唱唱|chang4 chang5')).toBe(false)
    expect(w.formProblem('唱唱|chang4 chang5')).toMatch(/kein Wort „唱“/)
  })

  it('rechnet Formen neu, wenn Wörter dazukommen', () => {
    const w = words()
    expect(w.has('唱唱|chang4 chang5')).toBe(false)
    w.set('唱|chang4', { s: '唱', n: 'chang4', m: 'singen' })
    expect(w.has('唱唱|chang4 chang5')).toBe(true)
  })
})
