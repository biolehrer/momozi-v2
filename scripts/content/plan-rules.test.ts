import { describe, expect, it } from 'vitest'
import type { Sentence } from '../../src/lib/content.ts'
import type { Exercise } from '../../src/lib/lesson/exercises.ts'
import { buildProblem, runProblem, variantProblem } from './plan-rules.ts'

const SENTENCES = new Map<string, Pick<Sentence, 'id' | 'words'>>([
  ['s1', { id: 's1', words: ['你好|ni3 hao3'] }],
  ['s2', { id: 's2', words: ['我|wo3', '是|shi4', '学生|xue2 sheng1'] }],
])
const sentence = (id: string) => SENTENCES.get(id) as Sentence | undefined
const w = (key: string): Exercise => ({ kind: 'word-choice', key, mode: 'zh-de', options: [key] })
const t = (id: string): Exercise => ({ kind: 'translate', id, prompt: 'zh', options: [] })
const b = (id: string): Exercise => ({ kind: 'build', id, prompt: 'de', tiles: [] })
const g = (id: string): Exercise => ({ kind: 'gap', id, gap: 0, options: [] })

describe('Satzbau in den Runden', () => {
  it('ohne Sätze zum Bauen kein Problem (ein Wort allein ist kein Satz)', () => {
    expect(buildProblem([w('我|wo3'), w('是|shi4')], sentence)).toBeNull()
    expect(buildProblem([w('我|wo3'), t('s1')], sentence)).toBeNull()
  })

  it('Sätze zum Bauen, aber kein Satzbau', () => {
    expect(buildProblem([w('我|wo3'), t('s2'), t('s1')], sentence)).toMatch(/kein Satzbau/)
  })

  it('der erste Satzbau spätestens zur Hälfte der geschätzten Dauer', () => {
    // 2 × 12 s übersetzen, dann 20 s bauen: 24 von 44 s davor
    expect(buildProblem([t('s2'), t('s2'), b('s2')], sentence)).toMatch(/erst nach 55 % der Runde \(Übung 3 von 3\)/)
    // 12 von 44 s davor
    expect(buildProblem([t('s2'), b('s2'), t('s2')], sentence)).toBeNull()
  })
})

describe('Bilden am Stück', () => {
  it('zweimal am Stück ist in Ordnung', () => {
    expect(runProblem([t('s2'), b('s2'), g('s3'), t('s1'), b('s1'), b('s2')])).toBeNull()
  })

  it('dreimal oder öfter: die längste Reihe wird genannt, Lücken zählen mit', () => {
    expect(runProblem([t('s2'), b('s2'), b('s3'), g('s1'), t('s1'), b('s1'), b('s2'), b('s3'), b('s4')])).toBe(
      '4-mal Bilden am Stück (Übung 6 bis 9 von 9), höchstens 2',
    )
  })
})

describe('Abwandlungen im Teil', () => {
  it('jede Abwandlung und jeder bunte Satz des Teils kommt dran, in welcher Form auch immer; sonst werden die fehlenden genannt', () => {
    expect(variantProblem([t('s2'), b('v1'), t('v2')], ['v1', 'v2'])).toBeNull()
    expect(variantProblem([t('s2'), g('v1')], [])).toBeNull()
    expect(variantProblem([t('s2'), b('v1')], ['v1', 'v2'])).toBe(
      'Satz „v2“ (Abwandlung oder bunter Satz) kommt nicht dran, die Richtzeit des Teils reicht nicht: weniger davon oder in einen späteren Teil',
    )
    expect(variantProblem([t('s2'), g('v1')], ['v1', 'v2'])).toMatch(/^Sätze „v1“, „v2“ \(Abwandlungen oder bunte Sätze\) kommen nicht dran/)
  })
})
