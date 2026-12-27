import { describe, expect, it } from 'vitest'
import { checkFresh, checkVariantKeepsWord, wordDistance } from './fresh-rules'

describe('bunte Sätze', () => {
  it('Abstand in Wörtern', () => {
    expect(wordDistance(['现在', '两', '点'], ['现在', '三', '点'])).toBe(1)
    expect(wordDistance(['我', '吃', '饭'], ['我', '吃', '饭'])).toBe(0)
    expect(wordDistance(['a', 'b', 'c', 'd'], ['x', 'a', 'b', 'c'])).toBe(2)
    expect(wordDistance([], ['a', 'b'])).toBe(2)
  })

  it('findet bunte Sätze, die nur ein, zwei Wörter von einem anderen tauschen, und zu kurze', () => {
    const all = [
      { id: 's1', words: ['我', '今天', '很', '忙'] },
      { id: 'f1', words: ['我', '明天', '很', '忙'] },
      { id: 'f2', words: ['妈妈', '下午', '在', '医院', '工作'] },
      { id: 'f3', words: ['你', '好'] },
    ]
    const p = checkFresh(all.slice(1), all)
    expect(p.some((x) => x.startsWith('f1:') && x.includes('s1'))).toBe(true)
    expect(p.some((x) => x.startsWith('f2:'))).toBe(false)
    expect(p.some((x) => x.startsWith('f3:') && x.includes('mindestens 4'))).toBe(true)
  })
})

describe('Abwandlungen', () => {
  it('behalten ein Lernwort ihres Satzes', () => {
    const base = { id: 's1', words: ['我', '喜欢', '喝', '茶'] }
    const learn = new Set(['喜欢', '茶'])
    expect(checkVariantKeepsWord({ id: 'v1', words: ['他', '喜欢', '喝', '水'] }, base, learn)).toEqual([])
    expect(checkVariantKeepsWord({ id: 'v2', words: ['他们', '是', '学生'] }, base, learn)).toHaveLength(1)
    // ein Satz ohne Lernwort hat keine Vorgabe
    expect(checkVariantKeepsWord({ id: 'v3', words: ['他们', '是', '学生'] }, base, new Set(['猫']))).toEqual([])
  })
})
