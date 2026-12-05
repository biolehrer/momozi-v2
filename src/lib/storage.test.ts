import { describe, expect, it } from 'vitest'
import {
  NBSP,
  SENTENCE_FILE_AVG,
  WORD_FILE_AVG,
  formatBytes,
  hanziOfWords,
  isSentenceFileOf,
  levelContent,
  levelRecordingIds,
  offlineShare,
  sentenceFileBytes,
  sharePercent,
  wordFileBytes,
} from './storage'

describe('Speicher', () => {
  it('schätzt die Größe einer Aufnahme aus ihrer Dauer', () => {
    // gemessen: 爱 (912 ms) hat 13 118 Bytes, 八 (888 ms) 12 926 Bytes
    expect(wordFileBytes(912)).toBe(13_118)
    expect(wordFileBytes(888)).toBe(12_926)
    expect(sentenceFileBytes(2500)).toBe(20_400)
    // ohne brauchbare Dauer: Durchschnitt
    expect(wordFileBytes()).toBe(WORD_FILE_AVG)
    expect(wordFileBytes(0)).toBe(WORD_FILE_AVG)
    expect(wordFileBytes(Number.NaN)).toBe(WORD_FILE_AVG)
    expect(sentenceFileBytes(undefined)).toBe(SENTENCE_FILE_AVG)
  })

  it('schreibt Größen auf Deutsch, Zahl und Einheit untrennbar', () => {
    const f = (n: number) => {
      const s = formatBytes(n)
      expect(s).not.toContain(' ')
      return s.replace(NBSP, ' ')
    }
    expect(f(0)).toBe('0 KB')
    expect(f(-5)).toBe('0 KB')
    expect(f(120)).toBe('1 KB')
    expect(f(450_400)).toBe('450 KB')
    expect(f(999_499)).toBe('999 KB')
    expect(f(999_500)).toBe('1 MB')
    expect(f(4_320_000)).toBe('4,3 MB')
    expect(f(4_020_000)).toBe('4 MB')
    expect(f(9_949_999)).toBe('9,9 MB')
    expect(f(9_950_000)).toBe('10 MB')
    expect(f(23_400_000)).toBe('23 MB')
    expect(f(1_230_000_000)).toBe('1,2 GB')
  })

  it('sammelt die Zeichen der Wörter für die Strichfolgen', () => {
    expect(hanziOfWords(['我们|wo3 men5', '你|ni3', '一点儿|yi4 dian3 r5', '我|wo3', 'T恤|ti1 xu4'])).toEqual(['我', '们', '你', '一', '点', '儿', '恤'])
  })

  it('stellt zusammen, was eine Stufe braucht', () => {
    const course = {
      levelWords: new Map([
        [1, ['我|wo3', '你|ni3']],
        [2, ['跑步|pao3 bu4']],
      ]),
      levelSentences: new Map([[1, ['h1-l01-s01', 'h1-l01-s02']]]),
      path: [
        { level: 1, words: ['我|wo3'], extra: ['李|li3'] },
        { level: 1, words: ['你|ni3'], extra: ['跑步|pao3 bu4'] },
      ],
    }
    expect(levelContent(1, course)).toEqual({
      words: ['我|wo3', '你|ni3', '李|li3', '跑步|pao3 bu4'],
      sentences: ['h1-l01-s01', 'h1-l01-s02'],
      lessons: true,
    })
    // ohne Lektionen: nur die Wörter der Liste
    expect(levelContent(2, course)).toEqual({ words: ['跑步|pao3 bu4'], sentences: [], lessons: false })
    expect(levelContent(7, course)).toEqual({ words: [], sentences: [], lessons: false })
  })

  it('rechnet aus, wie viel schon auf dem Gerät liegt', () => {
    const files = [
      { url: 'https://x/a.mp3', bytes: 100 },
      { url: 'https://x/b.mp3', bytes: 300 },
      { url: 'https://x/a.mp3', bytes: 100 },
      { url: 'https://x/c.json', bytes: 600 },
    ]
    expect(offlineShare(files, new Set(['https://x/a.mp3', 'https://x/other.mp3']))).toEqual({
      totalBytes: 1000,
      missingBytes: 900,
      missing: ['https://x/b.mp3', 'https://x/c.json'],
      share: 0.1,
    })
    const all = offlineShare(files, new Set(['https://x/a.mp3', 'https://x/b.mp3', 'https://x/c.json']))
    expect(all.missing).toEqual([])
    expect(all.share).toBe(1)
    // nichts zu laden: gilt als vollständig
    expect(offlineShare([], new Set()).share).toBe(1)
  })

  it('erkennt die Satzaufnahmen einer Stufe in jeder Stimme und Fassung, nicht die Wörter', () => {
    const ids = new Set(['h1-l01-s01', 'h1-cv01-03b'])
    const base = 'https://example.org/momozi-audio/'
    expect(isSentenceFileOf(`${base}hsk1/s/h1-l01-s01.7e7ac61f.mp3`, ids)).toBe(true)
    expect(isSentenceFileOf(`${base}hsk1/sm/h1-l01-s01.cb068f51.mp3`, ids)).toBe(true)
    expect(isSentenceFileOf(`${base}hsk1/s/h1-cv01-03b.02101554.mp3`, ids)).toBe(true)
    // andere Sätze, Wörter und Silben bleiben
    expect(isSentenceFileOf(`${base}hsk1/s/h1-l01-s010.7e7ac61f.mp3`, ids)).toBe(false)
    expect(isSentenceFileOf(`${base}hsk2/s/h2-l01-s01.7e7ac61f.mp3`, ids)).toBe(false)
    expect(isSentenceFileOf(`${base}hsk1/w/4e00_yi1.4749da28.mp3`, ids)).toBe(false)
    expect(isSentenceFileOf(`${base}index.json`, ids)).toBe(false)
  })

  it('sammelt die IDs mit Satzaufnahme einer Stufe: Sätze, Textzeilen samt zweiter Antwort, Abschlusstest', () => {
    const line = (id: string, extra = {}) => ({ id, zh: '你好！', words: ['你好|ni3 hao3'], spoken: 'ni2 hao3 !', de: 'Hallo!', ...extra })
    const texts = [
      { id: 'h1-cv01', lines: [line('h1-cv01-01'), line('h1-cv01-02', { choice: { also: [line('h1-cv01-02b')], wrong: [{ zh: '再见！', words: [], spoken: 'zai4 jian4 !', de: 'Tschüss!' }] } })] },
    ]
    const exam = { level: 1, hearWord: [{ id: 'h1-pt-hw01', example: { line: line('h1-pt-hw01-0') }, items: [{ line: line('h1-pt-hw01-1') }] }] }
    expect([...levelRecordingIds(['h1-l01-s01', 'h1-l01-v01'], texts, exam)].sort()).toEqual(
      ['h1-cv01-01', 'h1-cv01-02', 'h1-cv01-02b', 'h1-l01-s01', 'h1-l01-v01', 'h1-pt-hw01-0', 'h1-pt-hw01-1'].sort(),
    )
    expect([...levelRecordingIds([], [], undefined)]).toEqual([])
  })

  it('zeigt den Anteil in ganzen Prozent', () => {
    expect(sharePercent(0, false)).toBe(0)
    expect(sharePercent(0.001, false)).toBe(1)
    expect(sharePercent(0.384, false)).toBe(38)
    expect(sharePercent(0.999, false)).toBe(99)
    expect(sharePercent(1, false)).toBe(99)
    expect(sharePercent(0.2, true)).toBe(100)
  })
})
