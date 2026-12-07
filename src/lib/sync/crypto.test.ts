import { describe, expect, it } from 'vitest'
import {
  CODE_LENGTH,
  formatCode,
  newPairCode,
  normalizeCode,
  openText,
  pairKey,
  sealText,
  SealError,
  slotId,
} from './crypto'

describe('Kopplungscode', () => {
  it('hat 20 Zeichen in Vierergruppen und lässt sich wieder einlesen', () => {
    const code = newPairCode()
    expect(code).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){4}$/)
    expect(normalizeCode(code)).toBe(code.replace(/-/g, ''))
  })

  it('verzeiht Kleinbuchstaben, Leerzeichen und verwechselbare Zeichen', () => {
    const fixed = newPairCode(() => new Uint8Array(CODE_LENGTH).map((_, i) => i))
    expect(fixed).toBe('0123-4567-89AB-CDEF-GHJK')
    expect(normalizeCode(' o123 4567 89ab cdef ghjk ')).toBe('0123456789ABCDEFGHJK')
    expect(normalizeCode('I123-4567-89AB-CDEF-GHJK')).toBe('1123456789ABCDEFGHJK')
    expect(normalizeCode('0123-4567-89AB-CDEF-GHJ')).toBeNull()
    expect(normalizeCode('0123-4567-89AB-CDEF-GHJU')).toBeNull()
    expect(formatCode('0123456789ABCDEFGHJK')).toBe('0123-4567-89AB-CDEF-GHJK')
  })

  it('leitet je Code eine feste Fach-Kennung ab', async () => {
    const a = await slotId('0123456789ABCDEFGHJK')
    expect(a).toMatch(/^[0-9a-f]{32}$/)
    expect(await slotId('0123456789ABCDEFGHJK')).toBe(a)
    expect(await slotId('0123456789ABCDEFGHJM')).not.toBe(a)
  })
})

describe('Verschlüsselung', () => {
  it('packt, verschlüsselt und liest wieder', async () => {
    const key = await pairKey('0123456789ABCDEFGHJK')
    const text = JSON.stringify({ hallo: '你好', viel: 'x'.repeat(100_000) })
    const sealed = await sealText(text, key)
    expect(sealed).toMatch(/^[A-Za-z0-9+/=]+$/)
    expect(sealed.length).toBeLessThan(5000)
    expect(await openText(sealed, key)).toBe(text)
    // zufälliger IV: zweimal verschlüsselt sieht anders aus
    expect(await sealText(text, key)).not.toBe(sealed)
  })

  it('lehnt einen anderen Code und Beschädigtes ab', async () => {
    const sealed = await sealText('geheim', await pairKey('0123456789ABCDEFGHJK'))
    await expect(openText(sealed, await pairKey('0123456789ABCDEFGHJM'))).rejects.toThrow(SealError)
    await expect(openText('AAAA', await pairKey('0123456789ABCDEFGHJK'))).rejects.toThrow(SealError)
  })
})
