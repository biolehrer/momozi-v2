import { describe, expect, it } from 'vitest'
import { displaySyllable, parseSpoken, plainHanzi, sentenceParts, spokenWords, wrapGroups, zhPunctuation, type SentencePart } from './sentence'
import type { Word } from './types'

const WORDS: Record<string, Word> = {
  '你好|ni3 hao3': { s: '你好', n: 'ni3 hao3', m: 'hallo!' },
  '我|wo3': { s: '我', n: 'wo3', m: 'ich' },
  '叫|jiao4': { s: '叫', n: 'jiao4', m: 'heißen' },
  '保罗|bao3 luo2': { s: '保罗', n: 'Bao3 luo2', m: 'Paul (Name)' },
  '也|ye3': { s: '也', n: 'ye3', m: 'auch' },
  '不|bu4': { s: '不', n: 'bu4', m: 'nicht' },
  '去|qu4': { s: '去', n: 'qu4', m: 'gehen' },
  '一|yi1': { s: '一', n: 'yi1', m: 'eins' },
  '个|ge4': { s: '个', n: 'ge4', m: 'Zählwort' },
  '人|ren2': { s: '人', n: 'ren2', m: 'Mensch' },
  '一点儿|yi4 dian3 r5': { s: '一点儿', n: 'yi4 dian3 r5', m: 'ein bisschen' },
}
const lookup = (k: string) => WORDS[k]

describe('parseSpoken', () => {
  it('Wörter, Silben und Satzzeichen', () => {
    expect(parseSpoken('ni2 hao3 , wo3/jiao4/Bao3 luo2 .')).toEqual([
      { kind: 'word', syllables: ['ni2', 'hao3'] },
      { kind: 'punct', text: ',' },
      { kind: 'word', syllables: ['wo3'] },
      { kind: 'word', syllables: ['jiao4'] },
      { kind: 'word', syllables: ['Bao3', 'luo2'] },
      { kind: 'punct', text: '.' },
    ])
  })
  it('überzählige Leerzeichen stören nicht', () => {
    expect(spokenWords('  wo2/ye3 /bu2/qu4  . ')).toEqual([['wo2'], ['ye3'], ['bu2'], ['qu4']])
  })
  it('leere Wörter bleiben sichtbar (für die Inhaltsprüfung)', () => {
    expect(spokenWords('wo3//qu4 .')).toEqual([['wo3'], [], ['qu4']])
  })
  it('Satzzeichen am Wort angeklebt ist kein Satzzeichen-Teil', () => {
    expect(parseSpoken('hao3,')).toEqual([{ kind: 'word', syllables: ['hao3,'] }])
  })
})

describe('zhPunctuation und plainHanzi', () => {
  it('chinesische Satzzeichen in Pinyin-Schreibweise', () => {
    expect(zhPunctuation('你好，我叫保罗。你呢？')).toEqual([',', '.', '?'])
    expect(zhPunctuation('“好！”')).toEqual(['!'])
  })
  it('nur gelesene Zeichen', () => {
    expect(plainHanzi('你好，我叫保罗。')).toBe('你好我叫保罗')
  })
})

describe('displaySyllable', () => {
  it('3.-Ton-Sandhi wird nicht angezeigt', () => {
    expect(displaySyllable('ni3', 'ni2')).toBe('ni3')
  })
  it('一/不-Wechsel und neutraler Ton werden angezeigt', () => {
    expect(displaySyllable('bu4', 'bu2')).toBe('bu2')
    expect(displaySyllable('yi1', 'yi2')).toBe('yi2')
    expect(displaySyllable('ge4', 'ge5')).toBe('ge5')
  })
  it('Schreibweise aus der Grundform', () => {
    expect(displaySyllable('Ma3', 'ma3')).toBe('Ma3')
  })
  it('ohne gesprochene Silbe: Grundform', () => {
    expect(displaySyllable('hao3', undefined)).toBe('hao3')
  })
})

describe('sentenceParts', () => {
  it('Wörter mit Anzeige-Pinyin je Zeichen, Satzzeichen dazwischen', () => {
    const parts = sentenceParts(
      { zh: '你好，我叫保罗。', words: ['你好|ni3 hao3', '我|wo3', '叫|jiao4', '保罗|bao3 luo2'], spoken: 'ni2 hao3 , wo3/jiao4/Bao3 luo2 .' },
      lookup,
    )
    expect(parts.map((p) => (p.kind === 'punct' ? p.text : p.chars.map((c) => `${c.ch}:${c.syl}`).join(' ')))).toEqual([
      '你:ni3 好:hao3',
      '，',
      '我:wo3',
      '叫:jiao4',
      '保:Bao3 罗:luo2',
      '。',
    ])
    expect(parts[0]).toMatchObject({ kind: 'word', key: '你好|ni3 hao3', index: 0 })
  })
  it('3.-Ton-Sandhi über Wortgrenzen versteckt, 不-Wechsel sichtbar', () => {
    const parts = sentenceParts({ zh: '我也不去。', words: ['我|wo3', '也|ye3', '不|bu4', '去|qu4'], spoken: 'wo2/ye3/bu2/qu4 .' }, lookup)
    const syls = parts.flatMap((p) => (p.kind === 'word' ? p.chars.map((c) => c.syl) : []))
    expect(syls).toEqual(['wo3', 'ye3', 'bu2', 'qu4'])
  })
  it('neutraler Ton im Satz (一个人)', () => {
    const parts = sentenceParts({ zh: '一个人', words: ['一|yi1', '个|ge4', '人|ren2'], spoken: 'yi2/ge5/ren2' }, lookup)
    expect(parts.flatMap((p) => (p.kind === 'word' ? p.chars.map((c) => c.syl) : []))).toEqual(['yi2', 'ge5', 'ren2'])
  })
  it('Erhua: r bei 儿', () => {
    const parts = sentenceParts({ zh: '一点儿', words: ['一点儿|yi4 dian3 r5'], spoken: 'yi4 dian3 r5' }, lookup)
    expect(parts[0].kind === 'word' && parts[0].chars.map((c) => c.syl)).toEqual(['yi4', 'dian3', 'r5'])
  })
  it('falsch ausgerichtetes gesprochenes Pinyin: Grundform statt Unsinn', () => {
    const parts = sentenceParts({ zh: '你好', words: ['你好|ni3 hao3'], spoken: 'ni2' }, lookup)
    expect(parts[0].kind === 'word' && parts[0].chars.map((c) => c.syl)).toEqual(['ni3', 'hao3'])
  })
})

describe('wrapGroups', () => {
  const w = (key: string): SentencePart => ({ kind: 'word', key, index: 0, chars: [] })
  const p = (text: string): SentencePart => ({ kind: 'punct', text })
  const shape = (groups: SentencePart[][]) => groups.map((g) => g.map((x) => (x.kind === 'word' ? x.key : x.text)).join(''))

  it('Satzzeichen hängen am Wort davor, öffnende am Wort danach', () => {
    const parts = [w('浩然'), p('，'), w('你'), w('家'), w('有'), w('几'), w('口'), w('人'), p('？')]
    expect(shape(wrapGroups(parts))).toEqual(['浩然，', '你', '家', '有', '几', '口', '人？'])
    expect(shape(wrapGroups([w('他'), w('说'), p('：'), p('“'), w('你好'), p('！'), p('”')]))).toEqual(['他', '说：', '“你好！”'])
  })

  it('Satzzeichen am Anfang bleiben für sich, nichts geht verloren', () => {
    expect(shape(wrapGroups([p('…'), w('好')]))).toEqual(['…', '好'])
    expect(shape(wrapGroups([w('好'), p('（')]))).toEqual(['好', '（'])
    expect(wrapGroups([])).toEqual([])
  })
})
