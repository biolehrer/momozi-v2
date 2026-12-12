import { describe, expect, it } from 'vitest'
import type { Contrast, GrammarPoint, Sentence } from '../content'
import { makeRng } from '../rng'
import type { Word } from '../types'
import type { Exercise } from './exercises'
import { addContrasts, contrastExercises, contrastMarks, fitsExercise, pickContrasts, reshapeExercise, RESHAPE_DISTRACTORS } from './contrast'

const W = (s: string, n: string, m: string): [string, Word] => [`${s}|${n}`, { s, n, m }]
const WORDS = new Map<string, Word>([
  W('我', 'wo3', 'ich'),
  W('的', 'de5', 'Partikel'),
  W('手机', 'shou3 ji1', 'Handy'),
  W('弟弟', 'di4 di5', 'jüngerer Bruder'),
  W('把', 'ba3', 'Partikel des Objekts'),
  W('被', 'bei4', 'Passiv-Partikel'),
  W('拿', 'na2', 'nehmen'),
  W('走', 'zou3', 'gehen'),
  W('了', 'le5', 'Partikel'),
  W('门', 'men2', 'Tür'),
  W('水', 'shui3', 'Wasser'),
  W('喝', 'he1', 'trinken'),
])
const S = (id: string, zh: string, words: string[], de: string): Sentence => ({ id, zh, words, de }) as Sentence
const SENTENCES = new Map<string, Sentence>(
  [
    S('ba', '弟弟把我的手机拿走了。', ['弟弟|di4 di5', '把|ba3', '我|wo3', '的|de5', '手机|shou3 ji1', '拿|na2', '走|zou3', '了|le5'], 'Mein Bruder hat mein Handy mitgenommen.'),
    S('bei', '我的手机被弟弟拿走了。', ['我|wo3', '的|de5', '手机|shou3 ji1', '被|bei4', '弟弟|di4 di5', '拿|na2', '走|zou3', '了|le5'], 'Mein Handy wurde von meinem Bruder mitgenommen.'),
    S('ich', '我把弟弟的手机拿走了。', ['我|wo3', '把|ba3', '弟弟|di4 di5', '的|de5', '手机|shou3 ji1', '拿|na2', '走|zou3', '了|le5'], 'Ich habe das Handy meines Bruders mitgenommen.'),
  ].map((s) => [s.id, s]),
)
const CONTRAST: Contrast = {
  sides: [
    { label: '把', text: 'Wer handelt, steht vorn.', sentence: 'ba' },
    { label: '被', text: 'Das Ding steht vorn.', sentence: 'bei' },
  ],
  choose: [
    { situation: 'Dein Bruder hat dein Handy mitgenommen.', answer: 'bei', wrong: ['ich'], why: 'Dein Handy ist weg.' },
    { situation: 'Du hast das Handy deines Bruders mitgenommen.', answer: 'ich', wrong: ['bei'], why: 'Du hast gehandelt.' },
  ],
  reshape: [{ from: 'ba', to: 'bei', task: 'Sag es mit 被.' }],
}
const CARD = { id: 'g-c', contrast: CONTRAST } as Pick<GrammarPoint, 'id' | 'contrast'>

function ctx(seed = 1) {
  return {
    word: (k: string) => WORDS.get(k),
    sentence: (id: string) => SENTENCES.get(id),
    tilePool: [...WORDS.keys()],
    rng: makeRng(seed),
  }
}

describe('Welcher Satz passt?', () => {
  it('bietet den passenden und die falschen Sätze gemischt an', () => {
    const e = fitsExercise('g-c', CONTRAST, 0, makeRng(3), (id) => SENTENCES.get(id))!
    expect(e).toMatchObject({ kind: 'fits', card: 'g-c', index: 0, id: 'bei' })
    expect([...e.options].sort()).toEqual(['bei', 'ich'])
  })

  it('fällt weg, wenn ein Satz fehlt', () => {
    const broken: Contrast = { ...CONTRAST, choose: [{ ...CONTRAST.choose[0], wrong: ['fehlt'] }] }
    expect(fitsExercise('g-c', broken, 0, makeRng(1), (id) => SENTENCES.get(id))).toBeUndefined()
    expect(fitsExercise('g-c', CONTRAST, 5, makeRng(1), (id) => SENTENCES.get(id))).toBeUndefined()
  })
})

describe('Umformen', () => {
  it('legt alle Wörter des Zielsatzes hin, dazu 把 als Falle und Ablenker, aber keine anderen Wörter des Ausgangssatzes', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const e = reshapeExercise('g-c', CONTRAST, 0, ctx(seed))!
      expect(e).toMatchObject({ kind: 'reshape', id: 'bei', from: 'ba' })
      const target = SENTENCES.get('bei')!.words
      const rest = [...e.tiles]
      for (const w of target) {
        const at = rest.indexOf(w)
        expect(at, w).toBeGreaterThanOrEqual(0)
        rest.splice(at, 1)
      }
      expect(rest).toContain('把|ba3')
      expect(rest.filter((k) => SENTENCES.get('ba')!.words.includes(k))).toEqual(['把|ba3'])
      expect(rest.length).toBeGreaterThan(1)
      expect(rest.length).toBeLessThanOrEqual(1 + RESHAPE_DISTRACTORS)
    }
  })

  it('fällt weg ohne Umformung oder Satz', () => {
    expect(reshapeExercise('g-c', { ...CONTRAST, reshape: undefined }, 0, ctx())).toBeUndefined()
    expect(reshapeExercise('g-c', { ...CONTRAST, reshape: [{ from: 'ba', to: 'fehlt', task: 'x' }] }, 0, ctx())).toBeUndefined()
  })
})

describe('Übungen einer Karte', () => {
  it('erst alle „Welcher Satz passt?“, dann „Umformen“', () => {
    expect(contrastExercises(CARD, ctx()).map((e) => e.kind)).toEqual(['fits', 'fits', 'reshape'])
  })

  it('eine gewöhnliche Grammatikkarte hat keine', () => {
    expect(contrastExercises({ id: 'g' }, ctx())).toEqual([])
  })

  it('für eine Runde höchstens so viele wie verlangt, beide Arten im Wechsel', () => {
    for (const seed of [1, 2, 3, 4]) {
      const picked = pickContrasts([CARD], ctx(seed), 2)
      expect(picked.map((e) => e.kind).sort()).toEqual(['fits', 'reshape'])
    }
    expect(pickContrasts([CARD], ctx(), 1)).toHaveLength(1)
    expect(pickContrasts([], ctx(), 2)).toEqual([])
  })
})

describe('In eine Runde verteilen', () => {
  const plan = Array.from({ length: 6 }, (_, i) => ({ kind: 'grammar', id: `p${i}` }) as Exercise)
  const extra = [{ kind: 'grammar', id: 'x1' } as Exercise, { kind: 'grammar', id: 'x2' } as Exercise]
  const ids = (es: Exercise[]) => es.map((e) => (e as { id: string }).id)

  it('gleichmäßig, nie am Anfang, nie direkt hintereinander, sonst unverändert', () => {
    const out = ids(addContrasts(plan, extra))
    expect(out).toHaveLength(8)
    expect(out.filter((id) => id.startsWith('p'))).toEqual(ids(plan))
    const at = ['x1', 'x2'].map((id) => out.indexOf(id))
    expect(at[0]).toBeGreaterThan(0)
    expect(at[1] - at[0]).toBeGreaterThan(1)
  })

  it('ohne Zusatz bleibt die Runde, eine leere Runde bekommt sie trotzdem', () => {
    expect(ids(addContrasts(plan, []))).toEqual(ids(plan))
    expect(ids(addContrasts([], extra))).toEqual(['x1', 'x2'])
  })
})

describe('Was die Sätze unterscheidet', () => {
  it('markiert die Wörter, die nicht in jedem anderen Satz stehen', () => {
    const ba = SENTENCES.get('ba')!.words
    const bei = SENTENCES.get('bei')!.words
    expect(contrastMarks([ba, bei])).toEqual([[1], [3]])
  })

  it('bei nur einem Satz nichts', () => {
    expect(contrastMarks([['a|a1']])).toEqual([[]])
  })
})
