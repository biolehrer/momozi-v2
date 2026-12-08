import { describe, expect, it } from 'vitest'
import { newPairCode } from './crypto'
import { codeFromScan, pairLink } from './pairlink'

describe('pairLink / codeFromScan', () => {
  it('findet den Code im Link wieder', () => {
    const code = newPairCode().replace(/-/g, '')
    const link = pairLink(code, 'https://example.org/app/')
    expect(link).toBe(`https://example.org/app/#/sync?kopplung=${code}`)
    expect(codeFromScan(link)).toBe(code)
  })

  it('nimmt auch den Code allein, mit Bindestrichen oder klein geschrieben', () => {
    const code = newPairCode()
    expect(codeFromScan(code)).toBe(code.replace(/-/g, ''))
    expect(codeFromScan(` ${code.toLowerCase()} `)).toBe(code.replace(/-/g, ''))
  })

  it('lehnt fremde QR-Codes ab', () => {
    expect(codeFromScan('https://example.org/')).toBeNull()
    expect(codeFromScan('WIFI:S:netz;T:WPA;P:geheim;;')).toBeNull()
    expect(codeFromScan('https://example.org/#/sync?kopplung=ZU-KURZ')).toBeNull()
    expect(codeFromScan('')).toBeNull()
  })
})
