import { describe, expect, it } from 'vitest'
import { pickWordEntry, pruneStamp, sampleOf, variantCurrent, wordVariant, wordVoiceOf, type VoiceVariant } from './audio-voice'

const m: VoiceVariant = { index: 'index-m.json', voice: 'zm_013', version: '2026-12-01.1', scope: 'words' }

describe('Stimme der Wörter', () => {
  it('liest die gespeicherte Einstellung, Unbekanntes gilt als Frauenstimme', () => {
    expect(wordVoiceOf('m')).toBe('m')
    expect(wordVoiceOf('f')).toBe('f')
    expect(wordVoiceOf(undefined)).toBe('f')
    expect(wordVoiceOf('x')).toBe('f')
    expect(wordVoiceOf(1)).toBe('f')
  })

  it('findet die Variante der gewählten Stimme', () => {
    expect(wordVariant({ m }, 'm')).toBe(m)
    // Hauptstimme braucht keine Variante
    expect(wordVariant({ m }, 'f')).toBeUndefined()
    // Datenbank ohne Varianten oder ohne diese
    expect(wordVariant(undefined, 'm')).toBeUndefined()
    expect(wordVariant({}, 'm')).toBeUndefined()
  })

  it('nimmt eine Variante nur für Wörter und nur mit eigenem Index in der Datenbank', () => {
    expect(wordVariant({ m: { ...m, scope: 'sentences' } }, 'm')).toBeUndefined()
    expect(wordVariant({ m: { ...m, scope: 'words, sentences' } }, 'm')).toBeDefined()
    expect(wordVariant({ m: { ...m, scope: undefined } }, 'm')).toBeDefined()
    expect(wordVariant({ m: { ...m, index: '' } }, 'm')).toBeUndefined()
    expect(wordVariant({ m: { ...m, index: 'https://example.org/index-m.json' } }, 'm')).toBeUndefined()
    expect(wordVariant({ m: { ...m, index: '/index-m.json' } }, 'm')).toBeUndefined()
    expect(wordVariant({ m: { ...m, index: '../index-m.json' } }, 'm')).toBeUndefined()
    expect(wordVariant({ m: { ...m, index: 'm/index.json' } }, 'm')).toBeDefined()
  })

  it('erkennt, ob der geladene Index der Variante noch gilt', () => {
    expect(variantCurrent(m, { file: 'index-m.json', version: '2026-12-01.1' })).toBe(true)
    expect(variantCurrent(m, { file: 'index-m.json', version: '2026-11-30.9' })).toBe(false)
    expect(variantCurrent(m, { file: 'index-x.json', version: '2026-12-01.1' })).toBe(false)
    expect(variantCurrent(m, null)).toBe(false)
  })

  it('spielt ein Wort aus der Variante, sonst in der Hauptstimme', () => {
    const main = { '你好|ni3 hao3': { f: 'hsk1/w/a.mp3' }, '低|di1': { f: 'hsk2/w/b.mp3' } }
    const variant = { '你好|ni3 hao3': { f: 'hsk1/m/a.mp3' } }
    expect(pickWordEntry('你好|ni3 hao3', main, variant)).toEqual({ f: 'hsk1/m/a.mp3' })
    // fehlt in der Männerstimme (etwa noch nicht sicher erkannt): Frauenstimme
    expect(pickWordEntry('低|di1', main, variant)).toEqual({ f: 'hsk2/w/b.mp3' })
    expect(pickWordEntry('你好|ni3 hao3', main, undefined)).toEqual({ f: 'hsk1/w/a.mp3' })
    expect(pickWordEntry('猫|mao1', main, variant)).toBeUndefined()
    expect(pickWordEntry('你好|ni3 hao3', undefined, undefined)).toBeUndefined()
  })

  it('spielt als Hörprobe nur die Probe der gewählten Stimme', () => {
    const main = { sample: { f: 'sample/f.1234abcd.mp3', zh: '你好！我会说中文，你呢？' } }
    const variant = { sample: { f: 'sample/m.5678abcd.mp3' } }
    expect(sampleOf('f', main, variant)?.f).toBe('sample/f.1234abcd.mp3')
    expect(sampleOf('m', main, variant)?.f).toBe('sample/m.5678abcd.mp3')
    // Männerstimme ohne eigene Probe (oder ihr Index fehlt): nicht die Frauen-Probe, die Seite nimmt ein Wort
    expect(sampleOf('m', main, {})).toBeUndefined()
    expect(sampleOf('m', main, null)).toBeUndefined()
    expect(sampleOf('f', {}, variant)).toBeUndefined()
    expect(sampleOf('f', { sample: { f: '' } }, variant)).toBeUndefined()
  })

  it('räumt je Stand des Hauptindex und der gewählten Variante einmal auf', () => {
    expect(pruneStamp('2026-12-01.1')).toBe('2026-12-01.1')
    expect(pruneStamp('2026-12-01.1', { file: 'index-m.json', version: '2026-12-01.1' })).toBe('2026-12-01.1|index-m.json@2026-12-01.1')
    expect(pruneStamp('2026-12-01.1', { file: 'index-m.json', version: '2026-12-01.2' })).not.toBe(
      pruneStamp('2026-12-01.1', { file: 'index-m.json', version: '2026-12-01.1' }),
    )
  })
})
