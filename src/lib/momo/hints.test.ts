import { describe, expect, it } from 'vitest'
import type { Exercise } from '../lesson/exercises'
import { fillText, greetDue, hintDue, hintsForExercise, lessonOfGrammar, roundHints, shownWords, type ExerciseContext } from './hints'

const sentences: Record<string, string[]> = { s1: ['我|wo3', '是|shi4', '学生|xue2 sheng1'] }
const sentenceWords = (id: string) => sentences[id]

function ctx(over: Partial<ExerciseContext> = {}): ExerciseContext {
  return {
    culture: (id) => id === 'h1-g80',
    lenaWord: '丽娜|li4 na4',
    pinyinMissing: () => false,
    sentenceWords,
    ...over,
  }
}

describe('hintDue', () => {
  it('zeigt jeden Hinweis nur einmal', () => {
    expect(hintDue('grammatik', new Set())).toBe(true)
    expect(hintDue('grammatik', new Set(['grammatik']))).toBe(false)
    expect(hintDue('lena', new Set())).toBe(true)
  })

  it('lässt Pinyin und Sprechen warten, bis Momo sich vorgestellt hat', () => {
    expect(hintDue('sprechen', new Set())).toBe(false)
    expect(hintDue('pinyin', new Set(['lena']))).toBe(false)
    expect(hintDue('sprechen', new Set(['hallo']))).toBe(true)
    expect(hintDue('pinyin', new Set(['hallo', 'pinyin']))).toBe(false)
  })

  it('zählt auf Geräten von früher die erste Grammatikkarte als Vorstellung', () => {
    expect(hintDue('sprechen', new Set(['grammatik']))).toBe(true)
  })

  it('zeigt selbst aufgerufene Hinweise (Karte „Neu im Chinesischen?“) bei jedem Tipp, auch vor Momos Vorstellung', () => {
    expect(hintDue('einstieg', new Set())).toBe(true)
    expect(hintDue('einstieg', new Set(['einstieg', 'grammatik']))).toBe(true)
  })

  it('zeigt zum Testen jeden Hinweis bei jedem Anlass', () => {
    expect(hintDue('grammatik', new Set(['grammatik']), true)).toBe(true)
    expect(hintDue('sprechen', new Set(), true)).toBe(true)
    expect(hintDue('grammatik', new Set(['grammatik']), false)).toBe(false)
  })
})

describe('greetDue', () => {
  it('stellt Momo nur vor, solange er noch keinen Hinweis gezeigt hat', () => {
    expect(greetDue(new Set())).toBe(true)
    expect(greetDue(new Set(['hallo']))).toBe(false)
    // kennt ihn schon von der ersten Grammatikkarte (vor dem Gruß beim ersten Öffnen)
    expect(greetDue(new Set(['grammatik']))).toBe(false)
    expect(greetDue(new Set(['einstieg']))).toBe(false)
  })
})

describe('fillText', () => {
  const fact = (name: string, arg?: string) => (name === 'lektion' && arg === 'h1-g80' ? '5' : name === 'bestehen' ? '80' : undefined)

  it('setzt Werte ein', () => {
    expect(fillText('Mehr in Lektion {lektion:h1-g80}.', fact)).toBe('Mehr in Lektion 5.')
    expect(fillText('ab {bestehen} Prozent', fact)).toBe('ab 80 Prozent')
    expect(fillText('ohne Platzhalter', fact)).toBe('ohne Platzhalter')
  })

  it('gibt null zurück, wenn ein Wert fehlt', () => {
    expect(fillText('Lektion {lektion:h1-g99}', fact)).toBeNull()
    expect(fillText('HSK {stufe}', fact)).toBeNull()
  })
})

describe('lessonOfGrammar', () => {
  const path = [
    { kind: 'neu', number: 4, grammar: ['h1-g07'] },
    { kind: 'wiederholung', number: 5, grammar: ['h1-g80'] },
    { kind: 'neu', number: 6, grammar: ['h1-g10', 'h1-g80'] },
  ]

  it('nennt die erste neue Lektion mit dem Grammatikpunkt', () => {
    expect(lessonOfGrammar(path, 'h1-g80')).toBe(6)
    expect(lessonOfGrammar(path, 'h1-g07')).toBe(4)
    expect(lessonOfGrammar(path, 'h1-g99')).toBeUndefined()
  })
})

describe('shownWords', () => {
  it('nennt die Wörter, über denen Pinyin stehen kann', () => {
    expect(shownWords({ kind: 'word-choice', key: 'a', mode: 'de-zh', options: ['a', 'b'] }, sentenceWords)).toEqual(['a'])
    expect(shownWords({ kind: 'pairs', keys: ['a', 'b'] }, sentenceWords)).toEqual(['a', 'b'])
    expect(shownWords({ kind: 'build', id: 's1', prompt: 'de', tiles: ['x', 'y'] }, sentenceWords)).toEqual(['x', 'y'])
    expect(shownWords({ kind: 'translate', id: 's1', prompt: 'zh', options: [] }, sentenceWords)).toEqual(sentences.s1)
    expect(shownWords({ kind: 'gap', id: 's1', gap: 0, options: ['你|ni3'] }, sentenceWords)).toEqual([...sentences.s1, '你|ni3'])
    expect(shownWords({ kind: 'speak', key: 'a' }, sentenceWords)).toEqual(['a'])
  })

  it('lässt Übungen ohne chinesischen Text weg', () => {
    expect(shownWords({ kind: 'translate', id: 's1', prompt: 'audio', options: [] }, sentenceWords)).toEqual([])
    expect(shownWords({ kind: 'word-intro', key: 'a' }, sentenceWords)).toEqual([])
    expect(shownWords({ kind: 'grammar', id: 'h1-g01' }, sentenceWords)).toEqual([])
  })
})

describe('hintsForExercise', () => {
  it('erklärt die erste Grammatikkarte, aber keine Kultur-Karte', () => {
    expect(hintsForExercise({ kind: 'grammar', id: 'h1-g01' }, ctx())).toEqual(['grammatik'])
    expect(hintsForExercise({ kind: 'grammar', id: 'h1-g80' }, ctx())).toEqual([])
  })

  it('stellt Lena vor, wenn ihr Name als neues Wort kommt', () => {
    expect(hintsForExercise({ kind: 'word-intro', key: '丽娜|li4 na4' }, ctx())).toEqual(['lena'])
    expect(hintsForExercise({ kind: 'word-intro', key: '你|ni3' }, ctx())).toEqual([])
    expect(hintsForExercise({ kind: 'word-intro', key: '丽娜|li4 na4' }, ctx({ lenaWord: undefined }))).toEqual([])
  })

  it('erklärt Sprechübung und fehlendes Pinyin, Sprechen zuerst', () => {
    const missing = ctx({ pinyinMissing: (keys) => keys.includes('学生|xue2 sheng1') })
    const speak: Exercise = { kind: 'speak', key: '学生|xue2 sheng1' }
    expect(hintsForExercise(speak, ctx())).toEqual(['sprechen'])
    expect(hintsForExercise(speak, missing)).toEqual(['sprechen', 'pinyin'])
    expect(hintsForExercise({ kind: 'translate', id: 's1', prompt: 'zh', options: [] }, missing)).toEqual(['pinyin'])
    expect(hintsForExercise({ kind: 'translate', id: 's1', prompt: 'audio', options: [] }, missing)).toEqual([])
  })
})

describe('roundHints', () => {
  const speak: Exercise = { kind: 'speak', key: '你|ni3' }
  const lena: Exercise = { kind: 'word-intro', key: '丽娜|li4 na4' }
  const word: Exercise = { kind: 'word-intro', key: '你|ni3' }
  const all = () => true

  it('lässt der Sprechübung den Vortritt, wenn in der Runde kein einmaliger Moment mehr kommt', () => {
    expect(roundHints(speak, [word], ctx(), all)).toEqual(['sprechen'])
    expect(roundHints(speak, [], ctx(), all)).toEqual(['sprechen'])
  })

  it('hält Sprechen und Pinyin zurück, wenn Lena oder die erste Grammatikkarte noch kommt', () => {
    const missing = ctx({ pinyinMissing: () => true })
    expect(roundHints(speak, [word, lena], missing, all)).toEqual([])
    expect(roundHints(speak, [{ kind: 'grammar', id: 'h1-g01' }], ctx(), all)).toEqual([])
  })

  it('wartet nicht auf Momente, deren Hinweis schon kam, und nicht auf Kultur-Karten', () => {
    expect(roundHints(speak, [lena], ctx(), (id) => id !== 'lena')).toEqual(['sprechen'])
    expect(roundHints(speak, [{ kind: 'grammar', id: 'h1-g80' }], ctx(), all)).toEqual(['sprechen'])
  })

  it('zeigt einen einmaligen Moment immer', () => {
    expect(roundHints(lena, [lena], ctx(), all)).toEqual(['lena'])
  })
})
