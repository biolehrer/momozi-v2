// Prüft die Regeln für die Lautvorlagen: lesbare Vorlagen durchlassen, kaputte und falsch beschriftete finden.
import { describe, expect, it } from 'vitest'
import type { DictEntry } from '../../src/lib/types.ts'
import { DIM, encodeTemplates, type Features } from '../../src/lib/speech/sound.ts'
import { buildReadings } from './rules.ts'
import { checkSoundTemplates } from './speech-rules.ts'

const R = buildReadings([
  ['喝', 'he1', 'trinken'],
  ['来', 'lai2', 'kommen'],
  ['刘', 'Liu2', 'Liu (Familienname)'],
] as DictEntry[])

function features(n: number, seed = 1): Features {
  const data = new Float32Array(n * DIM)
  for (let i = 0; i < data.length; i++) data[i] = Math.sin(i * 0.7 + seed) * (1 + (i % DIM))
  return { data, n }
}

const good = () =>
  encodeTemplates(
    [
      { key: '喝|he1', features: features(20) },
      { key: '来|lai2', features: features(25, 2) },
      { key: '刘|liu2', features: features(18, 3) },
    ],
    '2026-11-29.3',
  )

describe('checkSoundTemplates', () => {
  it('lässt erzeugte Vorlagen durch', () => {
    const r = checkSoundTemplates('silben.json', good(), R)
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('3 Vorlagen für 3 Silben')
  })

  it('findet Lesungen, die nicht zum Zeichen passen', () => {
    const t = good()
    t.items[1][0] = '来|li2'
    expect(checkSoundTemplates('silben.json', t, R).problems.join('\n')).toMatch(/来\|li2: „来“ wird hier li2 gelesen/)
  })

  it('verlangt Einsilber', () => {
    const t = good()
    t.items[0][0] = '喝水|he1shui3'
    expect(checkSoundTemplates('silben.json', t, R).problems.join('\n')).toMatch(/kein Einsilber/)
  })

  it('findet Daten, die nicht zu den Vorlagen passen', () => {
    const t = good()
    t.items[2][1] = 19
    expect(checkSoundTemplates('silben.json', t, R).problems.join('\n')).toMatch(/data hat \d+ Werte, die Vorlagen brauchen/)
  })

  it('findet doppelte Schlüssel, unpassende Längen und fehlende Quelle', () => {
    const t = good()
    t.items[1][0] = '喝|he1'
    t.source = ''
    const p = checkSoundTemplates('silben.json', t, R).problems.join('\n')
    expect(p).toMatch(/1 Wortschlüssel doppelt/)
    expect(p).toMatch(/Quelle/)
    const short = encodeTemplates([{ key: '喝|he1', features: features(3) }], 'x')
    expect(checkSoundTemplates('silben.json', short, R).problems.join('\n')).toMatch(/3 Messpunkte/)
  })

  it('lehnt falsches Format ab', () => {
    expect(checkSoundTemplates('silben.json', [], R).problems).toEqual(['silben.json: kein Objekt'])
    expect(checkSoundTemplates('silben.json', { ...good(), dim: 13 }, R).problems.join('\n')).toMatch(/dim ist 13/)
    expect(checkSoundTemplates('silben.json', { ...good(), data: 'ä!' }, R).problems.join('\n')).toMatch(/kein Base64/)
    expect(checkSoundTemplates('silben.json', { ...good(), scale: [1] }, R).problems.join('\n')).toMatch(/scale braucht/)
  })
})
