import { describe, expect, it } from 'vitest'
import { EXTRA_LINE, lessonLines, sandhiNote, soundFeedback, soundLine, toneHead, toneHint, toneLine } from './feedback'
import { SOUND_SURE, TONE_SURE, type SyllableVerdict, type WordCheck } from './word-check'

const syl = (s: Partial<SyllableVerdict>): SyllableVerdict => ({ target: 3, region: [0, 10], contour: [], ...s })

describe('Ton', () => {
  it('nennt einen anderen Ton nur bei eindeutiger Messung', () => {
    expect(toneHead(syl({ ok: true }))).toBe('Ton passt')
    expect(toneHead(syl({ ok: false, heard: 2, clear: true }))).toBe('Ton klang wie der 2. Ton')
    expect(toneHead(syl({ ok: false, heard: 2, clear: false }))).toBe('Ton noch nicht getroffen')
  })

  it('beschreibt, was die Stimme gemacht hat, und lobt die richtige Richtung', () => {
    expect(toneHint(syl({ ok: false, movement: 'dip' }), 0, 1)).toMatch(/^Die Richtung stimmt/)
    expect(toneHint(syl({ ok: false, movement: 'rise' }), 0, 1)).toMatch(/^Deine Stimme ist gestiegen\. Der 3\. Ton geht tief/)
    expect(toneHint(syl({ ok: false, movement: 'fall' }), 0, 2)).toMatch(/^Die Richtung stimmt.*steigt nicht wieder/)
  })
})

describe('Tonänderung', () => {
  it('erklärt, warum ein geschriebener 3. Ton als 2. verlangt ist', () => {
    expect(sandhiNote('你好|ni3 hao3', 0, syl({ target: 2 }))).toMatch(/als 2\. Ton/)
    expect(sandhiNote('你好|ni3 hao3', 1, syl({ target: 3 }))).toBe('')
    expect(sandhiNote('来|lai2', 0, syl({ target: 2 }))).toBe('')
  })
})

describe('Kurzfassung für Lektionen', () => {
  it('Ton: eine Zeile, nennt immer den Ton, nach dem es eher klang', () => {
    expect(toneLine(syl({ target: 4, ok: true }))).toBeNull()
    expect(toneLine(syl({ target: 4, ok: false, heard: 1, clear: true }))).toBe('Ton falsch, eher wie der 1.\u00a0Ton')
    expect(toneLine(syl({ target: 4, ok: false, heard: 1, clear: false }))).toBe('Ton falsch, eher wie der 1.\u00a0Ton')
    expect(toneLine(syl({ target: 4, ok: false }))).toBe('Ton falsch')
    expect(toneLine(syl({ target: 2, ok: false, heard: 1 }), '学')).toBe('Ton von 学 falsch, eher wie der 1.\u00a0Ton')
    expect(toneLine(undefined)).toBeNull()
  })

  it('Laut: ganz anders, Anfang oder Hauch', () => {
    expect(soundLine({ sound: { verdict: 'wrong', margin: 9, stage: 'whole' } })).toBe('Laut ganz anders')
    expect(soundLine({ sound: { verdict: 'wrong', margin: 1, stage: 'onset' } })).toBe('Anfang klang anders')
    expect(soundLine({ aspiration: 'weak' })).toBe('Zu wenig Hauch am Anfang')
    expect(soundLine({ sound: { verdict: 'ok', margin: -3 }, aspiration: 'ok' })).toBeNull()
    expect(soundLine({ sound: { verdict: 'noisy', margin: 0 } })).toBeNull()
  })
})

describe('Zeilen in Lektionen', () => {
  const check = (s: SyllableVerdict, extra: Partial<WordCheck> = {}): WordCheck => ({ status: 'ok', syllables: [s], ok: s.ok !== false, ...extra })
  it('je Befund eine Zeile, im Grenzfall wohin Ton und Laut eher gingen', () => {
    expect(lessonLines(check(syl({ ok: true, fit: 0.9 })))).toEqual([])
    expect(lessonLines(check(syl({ ok: false, heard: 1, clear: true }), { sound: { verdict: 'wrong', margin: 9, stage: 'whole' } }))).toEqual([
      'Ton falsch, eher wie der 1.\u00a0Ton',
      'Laut ganz anders',
    ])
    const knapp = { sound: { verdict: 'ok' as const, margin: SOUND_SURE + 1 } }
    expect(lessonLines(check(syl({ target: 3, ok: true, heard: 1, fit: TONE_SURE - 0.1 }), knapp))).toEqual(['Ton unklar, eher wie der 1.\u00a0Ton', 'Laut klang eher anders'])
    expect(lessonLines(check(syl({ target: 3, ok: true, heard: 3, fit: TONE_SURE - 0.1 }), knapp))).toEqual(['Ton nicht deutlich', 'Laut klang eher anders'])
    expect(lessonLines({ status: 'silent', syllables: [], ok: false })).toEqual([])
  })

  it('mehr als eine Silbe gehört: nur diese Zeile', () => {
    const w: WordCheck = { status: 'ok', syllables: [syl({ ok: false, heard: 1 })], extraSyllables: true, ok: false, sound: { verdict: 'wrong', margin: 9, stage: 'whole' } }
    expect(lessonLines(w)).toEqual([EXTRA_LINE])
  })

  it('Zweisilber: nennt das Zeichen der ersten Silbe', () => {
    const w: WordCheck = { status: 'ok', syllables: [syl({ target: 2, ok: false, heard: 1 }), syl({ target: 1, ok: true })], ok: false }
    expect(lessonLines(w, '学生')).toEqual(['Ton von 学 falsch, eher wie der 1.\u00a0Ton'])
  })
})

describe('soundFeedback', () => {
  it('unterscheidet falsche Silbe, falschen Anfang und zu wenig Hauch', () => {
    expect(soundFeedback({ sound: { verdict: 'wrong', margin: 9, stage: 'whole' } }, '来|lai2')).toMatchObject({ ok: false, head: 'Laut: klang nach einer anderen Silbe' })
    expect(soundFeedback({ sound: { verdict: 'wrong', margin: 1, onsetMargin: 12, stage: 'onset' } }, '爱|ai4')?.text).toMatch(/direkt mit dem Vokal/)
    expect(soundFeedback({ sound: { verdict: 'wrong', margin: 1, onsetMargin: 12, stage: 'onset' } }, '卖|mai4')?.text).toMatch(/weich mit m/)
    const hauch = soundFeedback({ aspiration: 'weak' }, '天|tian1')
    expect(hauch).toMatchObject({ ok: false, head: 'Laut: zu wenig Hauch am Anfang' })
    expect(hauch?.text).toMatch(/wie d\./)
  })

  it('sagt, wenn der Laut passt oder nicht geprüft wurde', () => {
    expect(soundFeedback({ sound: { verdict: 'ok', margin: -3 }, aspiration: 'ok' }, '他|ta1')).toEqual({ ok: true, head: 'Laut passt ungefähr' })
    expect(soundFeedback({ aspiration: 'ok' }, '苹果|ping2 guo3')).toEqual({ ok: true, head: 'Laut passt ungefähr' })
    expect(soundFeedback({ sound: { verdict: 'noisy', margin: 0 } }, '书|shu1')?.head).toMatch(/nicht geprüft/)
    expect(soundFeedback({}, '你好|ni3 hao3')).toBeNull()
  })
})
