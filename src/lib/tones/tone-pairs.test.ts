import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import {
  audioHash,
  enoughOptions,
  isThirdToneSandhi,
  levelWeight,
  MIN_PATTERN_WORDS,
  pairBare,
  pairCandidates,
  pairEligible,
  pairLong,
  pairNotes,
  pairOptions,
  pairPinyin,
  pairRound,
  pairShort,
  pairTones,
  pickPairAudio,
  type PairTones,
} from './tone-pairs'

const has = (list: readonly PairTones[], p: PairTones) => list.some((q) => q[0] === p[0] && q[1] === p[1])

describe('Tonpaare: gesprochene Töne', () => {
  it('zwei Silben, 3. vor 3. Ton klingt wie ein 2.', () => {
    expect(pairTones('老师|lao3 shi1')).toEqual([3, 1])
    expect(pairTones('你好|ni3 hao3')).toEqual([2, 3])
    expect(pairTones('谢谢|xie4 xie5')).toEqual([4, 5])
    expect(pairTones('不要|bu2 yao4')).toEqual([2, 4])
    expect(isThirdToneSandhi('你好|ni3 hao3')).toBe(true)
    expect(isThirdToneSandhi('苹果|ping2 guo3')).toBe(false)
  })

  it('keine Tonpaare: andere Silbenzahl, Erhua, leichte erste Silbe', () => {
    expect(pairTones('好|hao3')).toBeNull()
    expect(pairTones('不客气|bu2 ke4 qi5')).toBeNull()
    expect(pairTones('哪儿|na3 r5')).toBeNull()
    expect(pairTones('的话|de5 hua4')).toBeNull()
  })

  it('schwankende Lesungen fallen weg, der Grundton von 一 und 不 nicht', () => {
    expect(pairEligible('老师|lao3 shi1', { s: '老师' })).toBe(true)
    expect(pairEligible('知道|zhi1 dao4', { s: '知道', a: ['zhi1 dao5'] })).toBe(false)
    expect(pairEligible('没有|mei2 you3', { s: '没有', a: ['mei2 you5'] })).toBe(false)
    expect(pairEligible('一起|yi4 qi3', { s: '一起', a: ['yi1 qi3'] })).toBe(true)
    expect(pairEligible('不错|bu2 cuo4', { s: '不错', a: ['bu4 cuo4'] })).toBe(true)
    expect(pairEligible('这个|zhe4 ge5', { s: '这个' })).toBe(false)
    // leichte Silbe aus einem 3. Ton, erste Silbe bleibt tief: „3 + leicht“
    expect(pairEligible('姐姐|jie3 jie5', { s: '姐姐' })).toBe(true)
    expect(pairTones('姐姐|jie3 jie5')).toEqual([3, 5])
    expect(pairEligible('饺子|jiao3 zi5', { s: '饺子' })).toBe(true)
    expect(pairEligible('好|hao3', { s: '好' })).toBe(false)
  })
})

describe('Tonpaare: Möglichkeiten', () => {
  it('nie 3 + 3, leichter Ton nur am Ende eines leichten Worts', () => {
    const c = pairCandidates([2, 3])
    expect(has(c, [3, 3])).toBe(false)
    expect(has(c, [2, 3])).toBe(false)
    expect(c.some((p) => p[1] === 5)).toBe(false)
    expect(c).toHaveLength(14)
    const n = pairCandidates([4, 5])
    expect(n.every((p) => [5, 2, 3].includes(p[1]))).toBe(true)
    expect(has(n, [1, 5])).toBe(true)
    expect(has(n, [4, 2])).toBe(true)
  })

  it('Töne ohne klaren Unterschied in der Aufnahme fallen als Alternative weg', () => {
    const c = pairCandidates([2, 2], [[], [3]])
    expect(c.some((p) => p[1] === 3)).toBe(false)
    expect(enoughOptions([2, 2], [[], [3]])).toBe(true)
    // auf der zweiten Silbe bleibt nichts zum Unterscheiden
    expect(enoughOptions([4, 4], [[], [1, 2, 3]])).toBe(false)
    expect(enoughOptions([3, 1], [[1, 2, 4], []])).toBe(false)
  })

  it('vier verschiedene, darunter die richtige; je eine mit anderer erster und anderer zweiter Silbe', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const answer: PairTones = seed % 3 ? [3, 1] : [2, 3]
      const o = pairOptions(answer, undefined, makeRng(seed))
      expect(o).toHaveLength(4)
      expect(new Set(o.map((p) => p.join('+'))).size).toBe(4)
      expect(has(o, answer)).toBe(true)
      expect(has(o, [3, 3])).toBe(false)
      expect(o.some((p) => p[0] !== answer[0] && p[1] === answer[1])).toBe(true)
      expect(o.some((p) => p[0] === answer[0] && p[1] !== answer[1])).toBe(true)
    }
  })

  it('am liebsten die häufigste Verwechslung (2 und 3, 1 und 4)', () => {
    const o = pairOptions([3, 1], undefined, makeRng(7))
    expect(has(o, [2, 1])).toBe(true)
    expect(has(o, [3, 4])).toBe(true)
  })

  it('leichtes Ende: eine zweite Möglichkeit mit leichtem Ende verrät die Antwort nicht', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const o = pairOptions([4, 5], undefined, makeRng(seed))
      expect(o.filter((p) => p[1] === 5).length).toBeGreaterThanOrEqual(2)
    }
  })

  it('gesperrte Töne kommen nie vor', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const o = pairOptions([4, 2], [[1], [3]], makeRng(seed))
      expect(o.some((p) => p[0] === 1 || p[1] === 3)).toBe(false)
    }
  })
})

describe('Tonpaare: Runde', () => {
  const pool = ['老师|lao3 shi1', '好吃|hao3 chi1', '手机|shou3 ji1', '中国|zhong1 guo2', '今年|jin1 nian2', '非常|fei1 chang2', '谢谢|xie4 xie5']

  it('Tonfolgen reihum, Tonfolgen mit zu wenigen Wörtern bleiben draußen', () => {
    expect(MIN_PATTERN_WORDS).toBe(3)
    const r = pairRound(pool, 10, makeRng(1))
    expect(r).toHaveLength(6)
    expect(r).not.toContain('谢谢|xie4 xie5')
    const two = pairRound(pool, 2, makeRng(3))
    expect(new Set(two.map((k) => pairTones(k)!.join('+'))).size).toBe(2)
  })

  it('bekanntere Wörter kommen eher dran, aber nicht immer dieselben', () => {
    const many = ['老师|lao3 shi1', '好吃|hao3 chi1', '手机|shou3 ji1', '北方|bei3 fang1']
    const level = (k: string) => levelWeight(k === '北方|bei3 fang1' ? 3 : 1)
    let first = 0
    let hsk3 = 0
    for (let seed = 1; seed <= 300; seed++) {
      const [k] = pairRound(many, 1, makeRng(seed), undefined, level)
      if (k === '老师|lao3 shi1') first++
      if (k === '北方|bei3 fang1') hsk3++
    }
    expect(first).toBeGreaterThan(hsk3)
    expect(hsk3).toBeGreaterThan(0)
    expect(levelWeight(1)).toBe(3)
    expect(levelWeight(undefined)).toBe(1)
  })

  it('nur Wörter mit geprüfter Aufnahme', () => {
    const r = pairRound(pool, 10, makeRng(2), (k) => k !== '老师|lao3 shi1')
    expect(r).not.toContain('老师|lao3 shi1')
    // 3 + 1 hat dann nur noch zwei Wörter
    expect(r).not.toContain('好吃|hao3 chi1')
  })
})

describe('Tonpaare: Aufnahmen', () => {
  const entry = { w: '老师|lao3 shi1', audio: [{ h: '1a2b3c4d' }, { h: '99887766', near: [[4], []] as [number[], number[]] }] }
  const f = 'hsk1/w/8001-5e08_lao3shi1.1a2b3c4d.mp3'
  const m = 'hsk1/m/8001-5e08_lao3shi1.99887766.mp3'

  it('Hash aus dem Dateinamen', () => {
    expect(audioHash(f)).toBe('1a2b3c4d')
    expect(audioHash('hsk1/w/x.mp3')).toBeUndefined()
    expect(audioHash(undefined)).toBeUndefined()
  })

  it('gewählte Stimme, sonst Hauptstimme, sonst keine', () => {
    expect(pickPairAudio(entry as never, m, f)).toEqual({ main: false, near: [[4], []] })
    expect(pickPairAudio(entry as never, f, f)).toEqual({ main: false, near: [[], []] })
    expect(pickPairAudio(entry as never, 'hsk1/m/x.00000000.mp3', f)).toEqual({ main: true, near: [[], []] })
    expect(pickPairAudio(entry as never, 'hsk1/w/x.00000000.mp3', 'hsk1/w/x.00000000.mp3')).toBeNull()
    expect(pickPairAudio(entry as never, undefined, undefined)).toBeNull()
  })
})

describe('Tonpaare: Anzeige', () => {
  it('Pinyin mit den Tönen einer Möglichkeit und ohne Ton', () => {
    expect(pairPinyin('老师|lao3 shi1', [2, 4])).toBe('láo shì')
    expect(pairPinyin('谢谢|xie4 xie5', [4, 5])).toBe('xiè xie')
    expect(pairPinyin('旅游|lv3 you2', [3, 2])).toBe('lǚ yóu')
    expect(pairBare('旅游|lv3 you2')).toBe('lü you')
    expect(pairShort([4, 5])).toBe('4 + leicht')
    expect(pairLong([3, 1])).toBe('3. Ton + 1. Ton')
  })

  it('Hinweise: Schrift und Klang verschieden, halber 3. Ton und leichte Silbe nur bei Fehlern', () => {
    expect(pairNotes('你好|ni3 hao3', { s: '你好' }, [2, 3], [2, 3])).toEqual([
      'Zwei 3. Töne hintereinander: Der erste klingt wie ein 2. Ton. Im Wörterbuch steht nǐ hǎo.',
    ])
    expect(pairNotes('一起|yi4 qi3', { s: '一起' }, [4, 3], [4, 3])).toEqual(['Vor dem 1., 2. und 3. Ton wird 一 zu yì.'])
    expect(pairNotes('不要|bu2 yao4', { s: '不要' }, [2, 4], [2, 4])).toEqual(['Vor einem 4. Ton wird 不 zu bú.'])
    expect(pairNotes('老师|lao3 shi1', { s: '老师' }, [3, 1], [3, 1])).toEqual([])
    expect(pairNotes('老师|lao3 shi1', { s: '老师' }, [3, 1], [4, 1])[0]).toContain('halber 3. Ton')
    expect(pairNotes('谢谢|xie4 xie5', { s: '谢谢' }, [4, 5], [4, 2])[0]).toContain('leicht')
  })
})
