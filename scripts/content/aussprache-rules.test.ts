import { describe, expect, it } from 'vitest'
import { checkAussprache, MAX_TEXT } from './aussprache-rules.ts'

const valid = () => ({
  reviewed: { by: 'Claude', date: '2026-12-01' },
  title: 'Pinyin und Töne',
  summary: 'Pinyin zeigt, wie ein Zeichen klingt.',
  intro: ['Chinesisch schreibt man mit Zeichen.', 'Hör dir diese an:'],
  sounds: [
    { form: 'x', text: 'wie in „i[ch]“', listen: 'xie4' },
    { form: 'zh', text: 'wie „[dsch]“', listen: 'zhong1' },
    { form: 'e', text: 'wie in „[O]fen“, aber mit breiten Lippen', listen: 'he1' },
  ],
  toneIntro: 'Bei {ma} ergibt jeder Ton ein anderes Wort:',
  tones: [
    { text: 'hoch', listen: 'ma1', de: 'Mutter' },
    { text: 'steigend', listen: 'ma2', de: 'Hanf' },
    { text: 'tief', listen: 'ma3', de: 'Pferd' },
    { text: 'fallend', listen: 'ma4', de: 'schimpfen' },
  ],
  toneNote: 'Silben ohne Zeichen sind kurz und leicht.',
  tip: 'Gründlich lernst du beides unter „Üben“.',
})
const check = (d: unknown) => checkAussprache('aussprache.json', d, '2026-12-01')
const text = (d: unknown) => check(d).problems.join(' ')

describe('checkAussprache', () => {
  it('verlangt eindeutige Aussprachehilfen (Pinyin in { }, Laut im deutschen Wort markiert)', () => {
    const d = valid()
    d.sounds[0].text = 'wie ch in „ich“, nie „ks“'
    expect(text(d)).toMatch(/sounds\[0\]\.text: nicht ausgezeichnet: ch/)
    expect(text(d)).toContain('„ich“: den gemeinten Laut markieren')
    const e = valid()
    e.toneIntro = 'Bei {ma ergibt jeder Ton ein anderes Wort:'
    expect(text(e)).toContain('toneIntro: { … } nicht geschlossen')
  })

  it('lässt eine gültige Karte durch', () => {
    const r = check(valid())
    expect(r.problems).toEqual([])
    expect(r.summary).toMatch(/^3 Laute, 4 Töne, \d+ Zeichen Text$/)
  })

  it('verlangt einen Prüfvermerk und kennt nur seine Felder', () => {
    const { reviewed: _, ...rest } = valid()
    expect(text(rest)).toContain('Prüfvermerk')
    expect(text({ ...valid(), extra: 1 })).toContain('unbekanntes Feld „extra“')
  })

  it('Silben zum Anhören stammen aus der Silbentabelle mit Ton 1 bis 4', () => {
    const d = valid()
    d.sounds[0].listen = 'xie'
    expect(text(d)).toContain('sounds[0].listen: "xie" ist keine Silbe der Tabelle')
    const e = valid()
    e.sounds[0].listen = 'xie5'
    expect(text(e)).toContain('keine Silbe der Tabelle')
  })

  it('führt einen Laut an einer Silbe vor, die ihn als Anlaut oder Auslaut hat', () => {
    const d = valid()
    d.sounds[0].listen = 'qu4'
    expect(text(d)).toContain('„qu4“ hat „x“ weder als Anlaut noch als Auslaut')
    const ü = valid()
    ü.sounds[2] = { form: 'ü', text: 'wie in „[ü]ber“', listen: 'lv4' }
    expect(check(ü).problems).toEqual([])
  })

  it('die vier Töne in Reihenfolge an derselben Silbe', () => {
    const d = valid()
    d.tones[1].listen = 'ma3'
    expect(text(d)).toContain('sollte im 2. Ton stehen')
    const e = valid()
    e.tones[3].listen = 'da4'
    expect(text(e)).toContain('alle vier Töne an derselben Silbe')
    const f = valid()
    f.tones.pop()
    expect(text(f)).toContain('genau die vier Töne')
  })

  it('bleibt kurz: etwa eine Minute Lesen', () => {
    const d = valid()
    d.intro = ['x'.repeat(MAX_TEXT), 'Hör zu:']
    expect(text(d)).toContain(`höchstens ${MAX_TEXT}`)
  })

  it('prüft die Texte wie überall (keine doppelten Leerzeichen, Klammern zu)', () => {
    const d = valid()
    d.tip = 'Unter  „Üben“'
    expect(text(d)).toContain('tip: doppelte Leerzeichen')
  })
})
