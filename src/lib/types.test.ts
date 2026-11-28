import { describe, expect, it } from 'vitest'
import { wordKey } from './types'

describe('wordKey', () => {
  it('Zeichen und vereinheitlichtes Pinyin', () => {
    expect(wordKey({ s: '你好', n: 'ni3 hao3' })).toBe('你好|ni3 hao3')
  })
  it('gleiche Lesung in anderer Schreibweise ergibt denselben Schlüssel', () => {
    expect(wordKey({ s: '绿', n: 'lu:4' })).toBe(wordKey({ s: '绿', n: 'lv4' }))
    expect(wordKey({ s: '吧', n: 'ba0' })).toBe(wordKey({ s: '吧', n: 'ba5' }))
  })
  it('andere Lesung, anderes Wort', () => {
    expect(wordKey({ s: '行', n: 'xing2' })).not.toBe(wordKey({ s: '行', n: 'hang2' }))
  })
})
