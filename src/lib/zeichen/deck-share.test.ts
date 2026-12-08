import { describe, expect, it } from 'vitest'
import { wordKey, type DictEntry, type Word } from '../types'
import {
  decodeDeck,
  deckLink,
  deckText,
  encodeDeck,
  findShareParam,
  importName,
  needsDict,
  parseDeckText,
  resolveDeck,
  sameDeck,
} from './deck-share'
import { wordFromDict } from './search'

const nihao: Word = { s: '你好', n: 'ni3 hao3', m: 'hallo' }
const xiexie: Word = { s: '谢谢', n: 'xie4 xie5', m: 'danke' }
const dict: DictEntry[] = [
  ['马口铁', 'ma3 kou3 tie3', 'Weißblech, verniertes Blech'],
  ['行', 'hang2', 'Reihe, Linie'],
  ['行', 'hang2', 'Firma, Geschäft'],
]
const tin = wordFromDict({ s: dict[0][0], n: dict[0][1], m: dict[0][2] })
const firm = wordFromDict({ s: dict[2][0], n: dict[2][1], m: dict[2][2] })
const reviewed = new Map([nihao, xiexie].map((w) => [wordKey(w), w]))
const isReviewed = (w: Word) => reviewed.has(wordKey(w))

describe('deckText / parseDeckText', () => {
  it('geprüfte Wörter nur mit Zeichen und Pinyin, Wörterbuch-Wörter mit voller Bedeutung', () => {
    const text = deckText('Kurs 3', [nihao, tin], isReviewed)
    expect(text).toBe('MD1\nKurs 3\n你好\tni3 hao3\n马口铁\tma3 kou3 tie3\tWeißblech, verniertes Blech')
    expect(parseDeckText(text)).toEqual({
      name: 'Kurs 3',
      words: [
        { s: '你好', n: 'ni3 hao3' },
        { s: '马口铁', n: 'ma3 kou3 tie3', m: 'Weißblech, verniertes Blech' },
      ],
    })
  })

  it('Zeilenumbrüche und Tabs im Namen brechen das Format nicht', () => {
    const d = parseDeckText(deckText('a\tb\nc', [nihao], isReviewed))
    expect(d?.name).toBe('a b c')
    expect(d?.words).toHaveLength(1)
  })

  it('leeres Deck und leerer Name', () => {
    expect(parseDeckText(deckText('', [], isReviewed))).toEqual({ name: 'Geteiltes Deck', words: [] })
  })

  it('fremder Inhalt gibt null', () => {
    expect(parseDeckText('hallo')).toBeNull()
    expect(parseDeckText('MD1')).toBeNull()
    expect(parseDeckText('MD1\nx\nnur-zeichen')).toBeNull()
  })
})

describe('encodeDeck / decodeDeck', () => {
  it('hin und zurück, gepackt', async () => {
    const text = deckText('Kursstunde 3', [nihao, xiexie, tin], isReviewed)
    const d = await encodeDeck(text)
    expect(d[0]).toBe('z')
    expect(d).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(await decodeDeck(d)).toEqual(parseDeckText(text))
  })

  it('liest auch ungepackte Links', async () => {
    const text = deckText('Ohne Packen', [nihao], isReviewed)
    const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(text)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
    expect((await decodeDeck('u' + b64))?.name).toBe('Ohne Packen')
  })

  it('100 Wörter bleiben ein handlicher Link', async () => {
    const words = Array.from({ length: 100 }, (_, i): Word => ({ s: String.fromCharCode(0x4e00 + i * 7) + '子', n: `zi${(i % 4) + 1} zi5`, m: 'x' }))
    const d = await encodeDeck(deckText('Groß', words, () => true))
    expect(d.length).toBeLessThan(2500)
  })

  it('kaputte Links geben null', async () => {
    expect(await decodeDeck('')).toBeNull()
    expect(await decodeDeck('zABC')).toBeNull()
    expect(await decodeDeck('x' + 'AAAA')).toBeNull()
    expect(await decodeDeck('z!!')).toBeNull()
    expect(await decodeDeck('u' + btoa('kein Deck'))).toBeNull()
  })

  it('zu groß entpackt: null', async () => {
    const huge = 'MD1\nx\n' + '你\tni3\n'.repeat(200_000)
    const d = await encodeDeck(huge)
    expect(d.length).toBeLessThan(20_000)
    expect(await decodeDeck(d)).toBeNull()
  })
})

describe('deckLink / findShareParam', () => {
  it('baut den Link auf der App-Adresse', () => {
    expect(deckLink('https://example.org/app/#/zeichen/deck?id=1', 'zAbc')).toBe('https://example.org/app/#/zeichen/geteilt?d=zAbc')
  })

  it('findet den Link im Text einer Nachricht', () => {
    const link = deckLink('https://example.org/app/', 'zAb-_9')
    expect(findShareParam(link)).toBe('zAb-_9')
    expect(findShareParam(`Mein Deck „Kurs“ (12 Wörter): ${link} – viel Spaß!`)).toBe('zAb-_9')
    expect(findShareParam('https://example.org/app/#/zeichen/geteilt?x=1&d=uQUJD')).toBe('uQUJD')
    expect(findShareParam('https://example.org/app/#/zeichen/deck?id=d1')).toBeNull()
    expect(findShareParam('')).toBeNull()
  })
})

describe('resolveDeck', () => {
  it('geprüfte Wörter aus den eigenen Daten, auch wenn der Link andere Angaben trägt', () => {
    const r = resolveDeck({ name: 'x', words: [{ s: '你好', n: 'ni3 hao3', m: 'erfunden' }] }, reviewed, null)
    expect(r.words).toEqual([nihao])
    expect(r.unreviewed).toBe(0)
  })

  it('Wörterbuch: gleicher Eintrag unter gleichlautenden, sonst der erste', () => {
    const r = resolveDeck(
      {
        name: 'x',
        words: [
          { s: '行', n: 'hang2', m: 'Firma, Geschäft' },
          { s: '马口铁', n: 'ma3 kou3 tie3', m: 'anders' },
        ],
      },
      reviewed,
      dict,
    )
    expect(r.words).toEqual([firm, tin])
    expect(r.unreviewed).toBe(2)
  })

  it('unbekannte Wörter fallen weg, Doppelte auch', () => {
    const deck = { name: 'x', words: [{ s: '你好', n: 'ni3 hao3' }, { s: '你好', n: 'ni3 hao3' }, { s: '虚构', n: 'xu1 gou4', m: 'erfunden' }] }
    expect(needsDict(deck, reviewed)).toBe(true)
    const r = resolveDeck(deck, reviewed, dict)
    expect(r.words).toEqual([nihao])
    expect(r.missing).toEqual(['虚构'])
  })

  it('ohne Wörterbuch-Wörter braucht es das Wörterbuch nicht', () => {
    expect(needsDict({ name: 'x', words: [{ s: '谢谢', n: 'xie4 xie5' }] }, reviewed)).toBe(false)
  })
})

describe('importName / sameDeck', () => {
  it('zählt bei gleichem Namen hoch', () => {
    expect(importName('Kurs', ['Mein Deck'])).toBe('Kurs')
    expect(importName('Kurs', ['Kurs', 'Kurs (2)'])).toBe('Kurs (3)')
  })

  it('gleiches Deck: gleicher Name, gleiche Wörter, Reihenfolge egal', () => {
    expect(sameDeck({ name: 'a', words: [nihao, xiexie] }, { name: 'a', words: [xiexie, nihao] })).toBe(true)
    expect(sameDeck({ name: 'a', words: [nihao] }, { name: 'b', words: [nihao] })).toBe(false)
    expect(sameDeck({ name: 'a', words: [nihao] }, { name: 'a', words: [xiexie] })).toBe(false)
  })
})
