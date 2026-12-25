import { describe, expect, it } from 'vitest'
import type { Exercise } from '../lesson/exercises'
import { fillText, greetDue, hintDue, hintsForExercise, lessonHints, lessonOfGrammar, settled, shownWords, type ExerciseContext, type MomoHintId } from './hints'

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

  it('erklärt Sprechen und Pinyin beim ersten Anlass, auch ohne Gruß vorher (etwa nach dem Zurücksetzen)', () => {
    expect(hintDue('sprechen', new Set())).toBe(true)
    expect(hintDue('pinyin', new Set(['lena']))).toBe(true)
    expect(hintDue('sprechen', new Set(['hallo']))).toBe(true)
    expect(hintDue('pinyin', new Set(['hallo', 'pinyin']))).toBe(false)
  })
})

describe('greetDue', () => {
  it('stellt Momo nur vor, solange er noch keinen Hinweis gezeigt hat', () => {
    expect(greetDue(new Set())).toBe(true)
    expect(greetDue(new Set(['hallo']))).toBe(false)
    // kennt ihn schon von der ersten Grammatikkarte (vor dem Gruß beim ersten Öffnen)
    expect(greetDue(new Set(['grammatik']))).toBe(false)
    expect(greetDue(new Set(['sprechen']))).toBe(false)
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
    // geänderter Ton beim neuen Wort (你好 ní): erklärt Momo beim ersten Mal
    const shift = ctx({ toneShift: (k) => k === '你好|ni3 hao3' })
    expect(hintsForExercise({ kind: 'word-intro', key: '你好|ni3 hao3' }, shift)).toEqual(['tonaenderung'])
    expect(hintsForExercise({ kind: 'word-intro', key: '你|ni3' }, shift)).toEqual([])
    // Stummschalter: nur auf iPhone/iPad und nur bei Hörübungen
    const hear: Exercise = { kind: 'translate', id: 's1', prompt: 'audio', options: [] }
    expect(hintsForExercise(hear, ctx({ ios: true }))).toEqual(['stumm'])
    expect(hintsForExercise(hear, ctx())).toEqual([])
  })

  it('erklärt Sprechübung und fehlendes Pinyin, Sprechen zuerst', () => {
    const missing = ctx({ pinyinMissing: (keys) => keys.includes('学生|xue2 sheng1') })
    const speak: Exercise = { kind: 'speak', key: '学生|xue2 sheng1' }
    expect(hintsForExercise(speak, ctx())).toEqual(['sprechen'])
    expect(hintsForExercise(speak, missing)).toEqual(['sprechen', 'pinyin'])
    expect(hintsForExercise({ kind: 'translate', id: 's1', prompt: 'zh', options: [] }, missing)).toEqual(['pinyin'])
    expect(hintsForExercise({ kind: 'translate', id: 's1', prompt: 'audio', options: [] }, missing)).toEqual([])
  })

  it('ab HSK 3 erklärt Momo die strengere Regel statt der einfachen', () => {
    const strict = ctx({ pinyinMissing: (keys) => keys.length > 0, strict: true })
    expect(hintsForExercise({ kind: 'word-choice', key: '电梯|dian4 ti1', mode: 'zh-de', options: [] }, strict)).toEqual(['pinyinstreng'])
  })

  it('erklärt das erste Zeichen tippen; dort fehlt Pinyin mit Absicht', () => {
    const missing = ctx({ pinyinMissing: (keys) => keys.length > 0 })
    expect(hintsForExercise({ kind: 'type', key: '茶|cha2', prompt: 'de', seed: 1 }, missing)).toEqual(['tippen'])
    expect(hintsForExercise({ kind: 'type', key: '茶|cha2', prompt: 'audio', seed: 1 }, ctx())).toEqual(['tippen'])
    expect(hintsForExercise({ kind: 'type-sentence', id: 's1', seed: 1 }, ctx())).toEqual(['tippensatz'])
  })

  it('erklärt das erste Wörter erschließen', () => {
    const ex: Exercise = { kind: 'infer', key: '病人|bing4 ren2', options: ['病人|bing4 ren2', '家人|jia1 ren2'] }
    expect(hintsForExercise(ex, ctx())).toEqual(['erschliessen'])
  })

  it('erklärt das erste Zeichen ergänzen', () => {
    const ex: Exercise = { kind: 'complete', key: '饭|fan4', at: 0, part: '饣', hide: [0, 1, 2], options: [{ part: '饣', de: 'Essen' }] }
    expect(hintsForExercise(ex, ctx())).toEqual(['ergaenzen'])
  })

  it('erklärt das erste Zeichen in die Lücke, danach das fehlende Pinyin über den anderen Wörtern', () => {
    const ex: Exercise = { kind: 'write-gap', id: 's1', gap: 0, char: 0 }
    expect(hintsForExercise(ex, ctx())).toEqual(['luecke'])
    const strict = ctx({ pinyinMissing: (keys) => keys.length > 0, strict: true, sentenceWords: () => ['房子|fang2 zi5'] })
    expect(hintsForExercise(ex, strict)).toEqual(['luecke', 'pinyinstreng'])
  })

  it('erklärt die erste Gegenüberstellung an ihrer Karte, sonst bei „Welcher Satz passt?“, und das erste Umformen', () => {
    const c = ctx({ contrast: (id) => id === 'g-c' })
    expect(hintsForExercise({ kind: 'grammar', id: 'g-c' }, c)).toEqual(['gegenueber'])
    expect(hintsForExercise({ kind: 'grammar', id: 'g-x' }, c)).toEqual(['grammatik'])
    expect(hintsForExercise({ kind: 'fits', card: 'g-c', index: 0, id: 's1', options: ['s1'] }, c)).toEqual(['gegenueber'])
    expect(hintsForExercise({ kind: 'reshape', card: 'g-c', index: 0, id: 's1', from: 's1', tiles: [] }, c)).toEqual(['umformen'])
  })
})

describe('lessonHints', () => {
  const word = (key: string): Exercise => ({ kind: 'word-choice', key, mode: 'zh-de', options: [] })
  const speak = (key: string): Exercise => ({ kind: 'speak', key })
  const grammar: Exercise = { kind: 'grammar', id: 'h1-g01' }
  const lena: Exercise = { kind: 'word-intro', key: '丽娜|li4 na4' }

  /** eine Runde so durchgehen wie Lesson.svelte: bei jeder Übung der erste fällige Hinweis, der in der Runde noch fehlt */
  function walk(round: readonly Exercise[], seen: Set<string>, c = ctx()): string[] {
    const shown = new Set<MomoHintId>()
    const out: string[] = []
    round.forEach((ex, i) => {
      const id = lessonHints(ex, c, shown).find((h) => hintDue(h, seen))
      if (!id) return
      seen.add(id)
      shown.add(id)
      out.push(`${i + 1}:${id}`)
    })
    return out
  }

  it('erklärt die erste Sprechübung sofort, auch wenn die erste Grammatikkarte oder Lena in der Runde noch kommt', () => {
    // so sah Teil 1 von Lektion 1 aus: Sprechübung vor der ersten Grammatikkarte
    expect(walk([word('你|ni3'), speak('你|ni3'), word('好|hao3'), grammar, speak('好|hao3')], new Set(['hallo']))).toEqual([
      '2:sprechen',
      '4:grammatik',
    ])
    expect(walk([speak('你|ni3'), lena, speak('好|hao3')], new Set(['hallo', 'grammatik']))).toEqual(['1:sprechen', '2:lena'])
  })

  it('wartet nicht auf Momos Gruß (wer schon weiter ist, bekommt keinen)', () => {
    expect(walk([speak('你|ni3'), grammar], new Set())).toEqual(['1:sprechen', '2:grammatik'])
  })

  it('erklärt fehlendes Pinyin bei seinem ersten Anlass, auch nach der Sprechübung in derselben Runde', () => {
    const missing = ctx({ pinyinMissing: () => true })
    expect(walk([speak('你|ni3'), word('好|hao3')], new Set(['hallo']), missing)).toEqual(['1:sprechen', '2:pinyin'])
  })

  it('zeigt jeden Hinweis nur einmal, auch über Runden hinweg', () => {
    const seen = new Set(['hallo'])
    expect(walk([speak('你|ni3'), speak('好|hao3')], seen)).toEqual(['1:sprechen'])
    expect(walk([speak('你|ni3'), grammar], seen)).toEqual(['2:grammatik'])
    expect(walk([speak('你|ni3'), grammar, lena], new Set(['sprechen', 'grammatik', 'lena']))).toEqual([])
  })

  it('lässt Kultur-Karten aus', () => {
    expect(walk([{ kind: 'grammar', id: 'h1-g80' }, grammar], new Set(['hallo']))).toEqual(['2:grammatik'])
  })
})

describe('Tipps beim Hereinkommen', () => {
  it('zählen erst ab readyAt, ohne Animationen gleich', () => {
    expect(settled({ readyAt: 1000 }, 999)).toBe(false)
    expect(settled({ readyAt: 1000 }, 1000)).toBe(true)
    expect(settled({ readyAt: 1000 }, 0, true)).toBe(true)
  })
})
