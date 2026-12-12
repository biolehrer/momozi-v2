import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng.ts'
import { contrastOf, contrastRound, firstTonesFor, markChoices, markedLetter, markRound, markRule, markSpots, pairStagePool, speakWords } from './tone-stages.ts'
import { pairOptions } from './tone-pairs.ts'

const PAIRS = [
  '水果|shui3 guo3',
  '所以|suo3 yi3',
  '老师|lao3 shi1',
  '好吃|hao3 chi1',
  '喜欢|xi3 huan5',
  '朋友|peng2 you5',
  '谢谢|xie4 xie5',
  '学生|xue2 sheng5',
  '中国|zhong1 guo2',
  '不要|bu2 yao4',
  '一起|yi4 qi3',
  '明天|ming2 tian1',
  '再见|zai4 jian4',
]

describe('pairStagePool', () => {
  it('nimmt ohne Teil alle Tonpaare', () => {
    expect(pairStagePool(PAIRS, undefined, makeRng(1))).toEqual(PAIRS)
  })

  it('übt 不 und 一 nur mit Wörtern, die damit anfangen', () => {
    expect(pairStagePool(PAIRS, 'bu-yi', makeRng(1)).sort()).toEqual(['一起|yi4 qi3', '不要|bu2 yao4'].sort())
  })

  it('mischt geschriebene 3 + 3 mit ebenso vielen anderen Wörtern mit 3. Ton vorn', () => {
    const pool = pairStagePool(PAIRS, 'sandhi', makeRng(2))
    expect(pool.slice(0, 2)).toEqual(['水果|shui3 guo3', '所以|suo3 yi3'])
    expect(pool).toHaveLength(4)
    for (const k of pool.slice(2)) expect(['老师|lao3 shi1', '好吃|hao3 chi1', '喜欢|xi3 huan5']).toContain(k)
  })

  it('mischt leichte zweite Silben mit Wörtern, die dort einen vollen Ton haben', () => {
    const pool = pairStagePool(PAIRS, 'neutral', makeRng(3))
    const neutral = pool.filter((k) => k.endsWith('5'))
    expect(neutral).toHaveLength(4)
    expect(pool).toHaveLength(8)
  })
})

describe('Wortpaare', () => {
  const C = [{ words: ['买|mai3', '卖|mai4'] }, { words: ['十|shi2', '是|shi4'] }]
  it('findet das Paar eines Worts', () => {
    expect(contrastOf(C, '卖|mai4')).toEqual(['买|mai3', '卖|mai4'])
    expect(contrastOf(C, '好|hao3')).toBeUndefined()
  })
  it('übt nur Paare, deren Wörter alle zu hören sind', () => {
    expect(contrastRound(C, 10, makeRng(1), (k) => k !== '是|shi4').sort()).toEqual(['买|mai3', '卖|mai4'])
  })
})

describe('markChoices', () => {
  it('setzt das Zeichen nach den Regeln und bietet die anderen Vokale als falsch an', () => {
    expect(markChoices('hao3')).toEqual({ right: 'hǎo', wrong: ['haǒ'] })
    expect(markChoices('xie4')).toEqual({ right: 'xiè', wrong: ['xìe'] })
    expect(markChoices('you3')).toEqual({ right: 'yǒu', wrong: ['yoǔ'] })
    expect(markChoices('liu4')).toEqual({ right: 'liù', wrong: ['lìu'] })
    expect(markChoices('gui4')).toEqual({ right: 'guì', wrong: ['gùi'] })
    expect(markChoices('jiao1')).toEqual({ right: 'jiāo', wrong: ['jīao', 'jiaō'] })
    expect(markChoices('lve4')).toEqual({ right: 'lüè', wrong: ['lǜe'] })
  })
  it('lässt Silben mit einem Vokal oder ohne Ton aus', () => {
    expect(markChoices('ma3')).toBeNull()
    expect(markChoices('nv3')).toBeNull()
    expect(markChoices('men5')).toBeNull()
  })
  it('zieht je Schreibweise nur einen Einsilber', () => {
    const keys = markRound(['好|hao3', '号|hao4', '马|ma3', '谢|xie4', '你们|ni3 men5'], 10, makeRng(1))
    expect(keys).toHaveLength(2)
    expect(keys).toContain('谢|xie4')
  })
})

describe('markRule', () => {
  it('nennt die Regel, die das Zeichen setzt', () => {
    expect(markRule('hao3')).toBe('In hao steht a: Darauf kommt das Zeichen.')
    expect(markRule('xie4')).toBe('In xie steht e: Darauf kommt das Zeichen.')
    expect(markRule('you3')).toBe('Bei ou steht das Zeichen auf dem o.')
    expect(markRule('gui4')).toBe('Ohne a, e oder ou steht das Zeichen auf dem letzten Vokal.')
  })
})

describe('firstTonesFor', () => {
  it('bietet bei 不 und 一 nur ihre möglichen Töne an', () => {
    expect(firstTonesFor('不要|bu2 yao4')).toEqual([2, 4])
    expect(firstTonesFor('一起|yi4 qi3')).toEqual([1, 2, 4])
    expect(firstTonesFor('老师|lao3 shi1')).toBeUndefined()
    for (let seed = 1; seed < 20; seed++) {
      const opts = pairOptions([2, 4], undefined, makeRng(seed), [2, 4])
      expect(opts).toHaveLength(4)
      for (const o of opts) expect([2, 4]).toContain(o[0])
    }
  })
})

describe('speakWords', () => {
  const keys = ['他|ta1', '书|shu1', '今天|jin1 tian1', '人|ren2', '我|wo3', '你|ni3', '吗|ma5']
  it('nimmt nur Einsilber der Töne der Etappe, abwechselnd nach Ton', () => {
    const out = speakWords([1, 2, 3, 5], keys, makeRng(3))
    expect(out).toHaveLength(5)
    expect(out.slice(0, 3).map((k) => k.slice(-1))).toEqual(['1', '2', '3'])
    expect(new Set(out)).toEqual(new Set(['他|ta1', '书|shu1', '人|ren2', '我|wo3', '你|ni3']))
  })
  it('nur die Töne der Etappe; ohne Töne nichts', () => {
    expect(new Set(speakWords([3], keys, makeRng(1)))).toEqual(new Set(['我|wo3', '你|ni3']))
    expect(speakWords(undefined, keys, makeRng(1))).toEqual([])
    expect(speakWords([4], keys, makeRng(1))).toEqual([])
  })
})

describe('markSpots', () => {
  it('nennt Buchstaben, Vokale und den Vokal mit dem Zeichen', () => {
    expect(markSpots('qian2')).toEqual({ letters: ['q', 'i', 'a', 'n'], vowels: [1, 2], right: 2, tone: 2 })
    expect(markSpots('you3')).toEqual({ letters: ['y', 'o', 'u'], vowels: [1, 2], right: 1, tone: 3 })
    expect(markSpots('gui4')?.right).toBe(2)
    expect(markSpots('liu4')?.right).toBe(2)
    expect(markSpots('jiao1')).toMatchObject({ vowels: [1, 2, 3], right: 2 })
    expect(markSpots('xue2')).toMatchObject({ letters: ['x', 'u', 'e'], right: 2 })
  })
  it('ü mit Punkten bleibt ein Ziel', () => {
    expect(markSpots('nve4')).toEqual({ letters: ['n', 'ü', 'e'], vowels: [1, 2], right: 2, tone: 4 })
  })
  it('leer bei nur einem Vokal oder ohne Ton', () => {
    expect(markSpots('ma3')).toBeNull()
    expect(markSpots('hao5')).toBeNull()
  })
  it('setzt das Zeichen auf einen Buchstaben', () => {
    expect(markedLetter('a', 2)).toBe('á')
    expect(markedLetter('ü', 3)).toBe('ǚ')
    expect(markedLetter('n', 2)).toBe('n')
  })
})
