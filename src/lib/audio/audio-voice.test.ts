import { describe, expect, it } from 'vitest'
import {
  composeInVariant,
  covers,
  pickEntry,
  pickSentenceEntry,
  pickWordEntry,
  pruneStamp,
  sampleOf,
  variantCurrent,
  wordVariant,
  wordVoiceOf,
  type VoiceVariant,
} from './audio-voice'

const m: VoiceVariant = { index: 'index-m.json', voice: 'zm_013', version: '2026-12-01.1', scope: 'words' }

describe('Stimme der Aussprache', () => {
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

  it('liest aus scope, welche Bereiche die Variante abdeckt', () => {
    // ohne Angabe nur Wörter (so kam die Männerstimme zuerst)
    expect(covers(undefined, 'words')).toBe(true)
    expect(covers(undefined, 'sentences')).toBe(false)
    expect(covers(undefined, 'syllables')).toBe(false)
    expect(covers('words', 'sentences')).toBe(false)
    expect(covers('words sentences', 'sentences')).toBe(true)
    expect(covers('words sentences', 'syllables')).toBe(false)
    expect(covers('words, sentences,syllables', 'syllables')).toBe(true)
    // nur ganze Namen
    expect(covers('words sentence', 'sentences')).toBe(false)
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
    expect(pickEntry('你好|ni3 hao3', main, variant)).toEqual({ f: 'hsk1/m/a.mp3' })
    // fehlt in der Männerstimme (etwa noch nicht sicher erkannt): Frauenstimme
    expect(pickEntry('低|di1', main, variant)).toEqual({ f: 'hsk2/w/b.mp3' })
    expect(pickEntry('你好|ni3 hao3', main, undefined)).toEqual({ f: 'hsk1/w/a.mp3' })
    expect(pickEntry('猫|mao1', main, variant)).toBeUndefined()
    expect(pickEntry('你好|ni3 hao3', undefined, undefined)).toBeUndefined()
  })

  it('spielt ein Stück eines getrennten Wortes wie sein Zeichen allein', () => {
    const main = { '下|xia4': { f: 'hsk1/w/x.mp3' }, '下班|xia4 ban1': { f: 'hsk1/w/xb.mp3' } }
    const variant = { '下|xia4': { f: 'hsk1/m/x.mp3' } }
    expect(pickWordEntry('下|xia4|下班', main, variant)).toEqual({ f: 'hsk1/m/x.mp3' })
    expect(pickWordEntry('下|xia4|下班', main, undefined)).toEqual({ f: 'hsk1/w/x.mp3' })
    expect(pickWordEntry('下班|xia4 ban1', main, variant)).toEqual({ f: 'hsk1/w/xb.mp3' })
    // Zeichen mit anderem Ton als im Stück oder ganz ohne Aufnahme: stumm
    expect(pickWordEntry('班|ban1|下班', main, variant)).toBeUndefined()
    expect(pickWordEntry('看看|kan4 kan5', main, variant)).toBeUndefined()
  })

  it('spielt einen Satz aus der Variante, solange er passt, sonst in der Hauptstimme', () => {
    const satz = { id: 'h1-l01-s01', spoken: 'ni3 hao3 .' }
    const main = { 'h1-l01-s01': { f: 's/f.mp3', p: 'ni3 hao3 .' } }
    const variant = { 'h1-l01-s01': { f: 's/m.mp3', p: 'ni3 hao3 .' } }
    expect(pickSentenceEntry(satz, main, variant)?.f).toBe('s/m.mp3')
    expect(pickSentenceEntry(satz, main, undefined)?.f).toBe('s/f.mp3')
    // fehlt in der Variante: Hauptstimme
    expect(pickSentenceEntry(satz, main, {})?.f).toBe('s/f.mp3')
    // Variante zu einem älteren Wortlaut: Hauptstimme, wenn die passt
    expect(pickSentenceEntry(satz, main, { 'h1-l01-s01': { f: 's/m-alt.mp3', p: 'ni3 hao3 !' } })?.f).toBe('s/f.mp3')
    // keine passt: keine Aufnahme (die App setzt den Satz dann aus Wörtern zusammen)
    expect(pickSentenceEntry({ ...satz, spoken: 'nin2 hao3 .' }, main, variant)).toBeUndefined()
    // passt nur die Variante, gilt sie
    expect(pickSentenceEntry(satz, { 'h1-l01-s01': { f: 's/f-alt.mp3', p: 'ni3 hao3 !' } }, variant)?.f).toBe('s/m.mp3')
  })

  it('lässt Zeilen mit Sprecher (Gespräche, Podcasts) bei den Stimmen ihrer Rollen', () => {
    const zeile = { id: 'h1-cv01-01', spoken: 'ni3 hao3 .', who: 'lena' }
    const main = { 'h1-cv01-01': { f: 'cv/lena.mp3', p: 'ni3 hao3 .' } }
    const variant = { 'h1-cv01-01': { f: 'cv/m.mp3', p: 'ni3 hao3 .' } }
    expect(pickSentenceEntry(zeile, main, variant)?.f).toBe('cv/lena.mp3')
    expect(pickSentenceEntry(zeile, {}, variant)).toBeUndefined()
  })

  it('setzt einen Satz ohne Aufnahme nur dann in der gewählten Stimme zusammen, wenn sie alle Wörter hat', () => {
    const words = { '我|wo3': { f: 'm/wo.mp3' }, '是|shi4': { f: 'm/shi.mp3' } }
    expect(composeInVariant({ words: ['我|wo3', '是|shi4'] }, words)).toBe(true)
    // ein Wort fehlt in der Männerstimme: ganzer Satz in der Hauptstimme, nie zwei Stimmen in einem Satz
    expect(composeInVariant({ words: ['我|wo3', '是|shi4', '外|wai4'] }, words)).toBe(false)
    // Hauptstimme gewählt (keine Variante)
    expect(composeInVariant({ words: ['我|wo3'] }, undefined)).toBe(false)
    expect(composeInVariant({ words: [] }, words)).toBe(false)
    // Zeilen mit Sprecher bleiben bei der Hauptstimme
    expect(composeInVariant({ words: ['我|wo3'], who: 'paul' }, words)).toBe(false)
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
