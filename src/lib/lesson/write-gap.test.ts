import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { formOf, isGraded, itemsOf, remixed, type Exercise } from './exercises'
import { answer, startSession } from './session'
import {
  addGapWriting,
  gapChar,
  gapsIn,
  gapWrittenRight,
  GAP_LEVEL_BONUS,
  GAP_WRITE_DISTANCE,
  GAP_WRITE_PER_PART,
  GAP_WRITE_PER_ROUND,
  writtenChars,
  type GapSentence,
} from './write-gap'

const SENTENCES: Record<string, GapSentence> = {
  s1: { zh: '我们在找房子。', words: ['我们|wo3 men5', '在|zai4', '找|zhao3', '房子|fang2 zi5'] },
  s2: { zh: '这个小区很安静。', words: ['这个|zhe4 ge5', '小区|xiao3 qu1', '很|hen3', '安静|an1 jing4'] },
  s3: { zh: '他们住在三层。', words: ['他们|ta1 men5', '住|zhu4', '在|zai4', '三|san1', '层|ceng2'] },
  s4: { zh: '我看我的书。', words: ['我|wo3', '看|kan4', '我的|wo3 de5', '书|shu1'] },
}
const sentence = (id: string) => SENTENCES[id]
const q = (key: string): Exercise => ({ kind: 'word-choice', key, mode: 'zh-de', options: [key] })
const build = (id: string): Exercise => ({ kind: 'build', id, prompt: 'de', tiles: [] })
const gaps = (plan: readonly Exercise[]) => plan.flatMap((e, i) => (e.kind === 'write-gap' ? [{ i, ex: e }] : []))
const all = () => true

describe('mögliche Lücken in einem Satz', () => {
  it('jedes Zeichen der Wörter, die man schreiben kann', () => {
    expect(gapsIn(SENTENCES.s1, all, all).map((g) => g.c)).toEqual(['我', '们', '在', '找', '房', '子'])
    expect(gapsIn(SENTENCES.s1, (c) => c === '子', all)).toEqual([{ gap: 3, char: 1, c: '子' }])
  })

  it('nie 他, 她, 它: gleich klingend, oft passen zwei', () => {
    expect(gapsIn(SENTENCES.s3, all, all).map((g) => g.c)).not.toContain('他')
  })

  it('kein Zeichen, das im Satz noch einmal steht (man könnte es abschreiben)', () => {
    expect(gapsIn(SENTENCES.s4, all, all).map((g) => g.c)).toEqual(['看', '的', '书'])
  })

  it('keine Wörter, die canWord ausschließt (Namen), und keine Zeichen aus skip', () => {
    expect(gapsIn(SENTENCES.s1, all, (k) => k !== '房子|fang2 zi5', new Set(['我'])).map((g) => g.c)).toEqual(['们', '在', '找'])
  })

  it('gapChar nennt das gesuchte Zeichen', () => {
    expect(gapChar(SENTENCES.s1, 3, 1)).toBe('子')
    expect(gapChar(SENTENCES.s1, 9, 0)).toBe('')
  })
})

describe('Lücken in eine Runde streuen', () => {
  const plan: Exercise[] = [
    build('s1'),
    q('好|hao3'),
    q('茶|cha2'),
    q('你|ni3'),
    build('s2'),
    q('老师|lao3 shi1'),
    q('房子|fang2 zi5'),
    q('小区|xiao3 qu1'),
  ]

  it('höchstens zwei, verteilt auf die Hälften; alle Übungen bleiben in ihrer Reihenfolge', () => {
    expect(GAP_WRITE_PER_ROUND).toBe(2)
    expect(GAP_WRITE_PER_PART).toBe(1)
    for (let seed = 1; seed < 30; seed++) {
      const out = addGapWriting(plan, sentence, all, all, makeRng(seed))
      const g = gaps(out)
      expect(g).toHaveLength(2)
      expect(out.filter((e) => e.kind !== 'write-gap')).toEqual(plan)
      expect(new Set(g.map((x) => x.ex.id))).toEqual(new Set(['s1', 's2']))
    }
  })

  it('erst nachdem man mit dem Satz gearbeitet hat, mit Abstand', () => {
    for (let seed = 1; seed < 30; seed++) {
      const out = addGapWriting(plan, sentence, all, all, makeRng(seed), 1)
      const [{ i, ex }] = gaps(out)
      const last = Math.max(...out.map((e, j) => (j < i && 'id' in e && e.id === ex.id ? j : -1)))
      expect(last).toBeGreaterThanOrEqual(0)
      expect(i - last).toBeGreaterThan(GAP_WRITE_DISTANCE)
    }
  })

  it('kommt der Satz später noch einmal, steht die Lücke erst danach (keine Übung wird verraten)', () => {
    const p: Exercise[] = [build('s1'), q('好|hao3'), q('茶|cha2'), q('你|ni3'), { kind: 'translate', id: 's1', prompt: 'audio', options: [] }, q('书|shu1'), q('看|kan4')]
    const out = addGapWriting(p, sentence, all, all, makeRng(1), 1)
    expect(gaps(out)).toEqual([{ i: 7, ex: expect.objectContaining({ id: 's1' }) }])
  })

  it('Sätze, die nur zur Wahl standen, zählen nicht als bearbeitet, wohl aber als gezeigt', () => {
    const p: Exercise[] = [{ kind: 'fits', card: 'g', index: 0, id: 's2', options: ['s1', 's2'] }, q('a'), q('b'), q('c'), q('d')]
    const out = addGapWriting(p, sentence, all, all, makeRng(1), 2)
    expect(gaps(out).map((g) => g.ex.id)).toEqual(['s2'])
  })

  it('ohne Platz nach dem Satz keine Lücke', () => {
    expect(gaps(addGapWriting([q('a'), build('s1'), q('b')], sentence, all, all, makeRng(1)))).toHaveLength(0)
  })

  it('nur Zeichen, die man geschrieben hat; ohne passendes bleibt die Runde gleich', () => {
    expect(addGapWriting(plan, sentence, () => false, all, makeRng(1))).toEqual(plan)
    const out = addGapWriting(plan, sentence, (c) => c === '静', all, makeRng(1))
    expect(gaps(out).map((g) => g.ex)).toEqual([{ kind: 'write-gap', id: 's2', gap: 3, char: 1 }])
  })

  it('das dringendste Zeichen zuerst', () => {
    for (let seed = 1; seed < 10; seed++) {
      const out = addGapWriting(plan, sentence, all, all, makeRng(seed), 1, (c) => (c === '找' ? 1.5 : 0.2))
      const [{ ex }] = gaps(out)
      expect(gapChar(SENTENCES[ex.id], ex.gap, ex.char)).toBe('找')
    }
  })

  it('keine Zeichen eines Worts, das die Runde schreiben lässt, und nie direkt neben der Schreibübung', () => {
    const p: Exercise[] = [build('s1'), q('a'), q('b'), { kind: 'write', key: '找|zhao3' }, q('找|zhao3'), q('c')]
    for (let seed = 1; seed < 20; seed++) {
      const out = addGapWriting(p, sentence, all, all, makeRng(seed), 1)
      const [{ i, ex }] = gaps(out)
      expect(gapChar(SENTENCES.s1, ex.gap, ex.char)).not.toBe('找')
      expect(out[i - 1].kind).not.toBe('write')
      expect(out[i + 1]?.kind).not.toBe('write')
    }
  })

  it('jeder Satz und jedes Zeichen höchstens einmal, auch beim Auffüllen', () => {
    const p: Exercise[] = [build('s1'), q('a'), q('b'), q('c'), q('d'), q('e'), q('f'), q('g')]
    const out = addGapWriting(p, sentence, all, all, makeRng(2), 2)
    expect(gaps(out)).toHaveLength(1)
  })
})

describe('Bewertung und Ablauf', () => {
  it('gewusst ohne Lösung und mit höchstens einem Fehler oder Tipp', () => {
    expect(gapWrittenRight({ mistakes: 0, tips: 0, hinted: false })).toBe(true)
    expect(gapWrittenRight({ mistakes: 1, tips: 0, hinted: false })).toBe(true)
    expect(gapWrittenRight({ mistakes: 0, tips: 1, hinted: false })).toBe(true)
    expect(gapWrittenRight({ mistakes: 1, tips: 1, hinted: false })).toBe(false)
    expect(gapWrittenRight({ mistakes: 0, tips: 0, hinted: true })).toBe(false)
  })

  it('zählt als Antwort, aber nicht für die Lernkartei; nach einem Fehler kommt sie wieder', () => {
    const ex: Exercise = { kind: 'write-gap', id: 's1', gap: 3, char: 1 }
    expect(isGraded(ex)).toBe(true)
    expect(itemsOf(ex)).toEqual([])
    expect(formOf(ex)).toBeUndefined()
    expect(remixed(ex, makeRng(1))).toEqual(ex)
    const s = answer(startSession([ex, q('a')]), false)
    expect(s.answered).toBe(1)
    expect(s.first).toEqual({})
    expect(s.queue.map((e) => e.ex.kind)).toEqual(['word-choice', 'write-gap'])
  })

  it('geschriebene Zeichen aus den Wörtern mit Karte „Schreiben“, je Zeichen der größte Vorrang', () => {
    const m = writtenChars([
      ['学校|xue2 xiao4', 0.2, false],
      ['学生|xue2 sheng5', 1.3, false],
      ['挺|ting3', 0.1, true],
    ])
    expect(Object.fromEntries(m)).toEqual({ 学: 1.3, 校: 0.2, 生: 1.3, 挺: 0.1 + GAP_LEVEL_BONUS })
    // Zeichen der eigenen Stufe vor älteren, Fälliges (writeNeed ab 1) vor beiden
    expect(m.get('挺')!).toBeGreaterThan(m.get('校')!)
    expect(m.get('学')!).toBeGreaterThan(m.get('挺')!)
  })
})
