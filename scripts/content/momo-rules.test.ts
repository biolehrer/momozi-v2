import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types'
import { MAX_TEXT, checkChinese, checkMomo, checkPlaceholders } from './momo-rules'

const W = (s: string, n: string, m = 'x'): [string, Word] => [`${s}|${n}`, { s, n, m }]
const words = new Map<string, Word>([W('丽娜', 'li4 na4'), W('你好', 'ni3 hao3'), W('好', 'hao3')])
const lessonGrammar = new Set(['h1-g80'])
const TODAY = '2026-11-30'
const ctx = { words, lessonGrammar, today: TODAY }

interface Hint {
  id: string
  where: string
  pose: string
  wave?: boolean
  word?: string
  pages: { title?: string; text: string; pose?: string }[]
}

function valid(): { reviewed?: { by: string; date: string }; hints: Hint[] } {
  const page = (title?: string) => ({ ...(title ? { title } : {}), text: 'Ein kurzer Text.' })
  return {
    reviewed: { by: 'Claude', date: TODAY },
    hints: [
      { id: 'grammatik', where: 'Erste Grammatikkarte.', pose: 'erklaert', pages: [page('Deine erste Grammatik')] },
      {
        id: 'lena',
        where: 'Lena kommt.',
        pose: 'erklaert',
        word: '丽娜|li4 na4',
        pages: [{ title: 'Das ist Lena', text: 'Sie heißt 丽娜 Lìnà. Mehr in Lektion {lektion:h1-g80}.' }],
      },
      { id: 'lesen', where: 'Erste Geschichte.', pose: 'erklaert', pages: [page('Lesen')] },
      {
        id: 'pruefung',
        where: 'Abschlusstest.',
        pose: 'erklaert',
        pages: [page('Kurz bevor du startest'), { text: 'HSK {stufe}, ab {bestehen} Prozent.', pose: 'freut' }],
      },
      {
        id: 'zwischentest',
        where: 'Zwischentest.',
        pose: 'erklaert',
        pages: [page('Kurz bevor du startest'), { text: 'Band 1 von HSK {stufe}, ab {bestehen} Prozent.', pose: 'freut' }],
      },
      { id: 'pinyin', where: 'Pinyin fehlt.', pose: 'erklaert', pages: [page('Wo ist das Pinyin?')] },
      { id: 'pinyinstreng', where: 'Pinyin fehlt ab HSK 3.', pose: 'erklaert', pages: [page('Ab HSK 3 weniger Pinyin')] },
      { id: 'tonaenderung', where: 'Erster geänderter Ton.', pose: 'erklaert', pages: [page('Ein Ton ändert sich')] },
      { id: 'sprechen', where: 'Sprechübung.', pose: 'sitzt', pages: [{ title: 'Sprich mit!', text: '{sprechpause} Minuten Pause.' }] },
      { id: 'tippen', where: 'Zeichen tippen.', pose: 'erklaert', pages: [page('Tippen wie in China'), { text: 'Warum eine eigene Tastatur.' }] },
      { id: 'tippensatz', where: 'Satz tippen.', pose: 'erklaert', pages: [page('Ganze Sätze tippen')] },
      { id: 'ergaenzen', where: 'Zeichen ergänzen.', pose: 'erklaert', pages: [page('Zeichen ergänzen')] },
      { id: 'luecke', where: 'Zeichen in die Lücke.', pose: 'erklaert', pages: [page('Zeichen in die Lücke')] },
      { id: 'erschliessen', where: 'Wörter erschließen.', pose: 'erklaert', pages: [page('Wörter erschließen')] },
      { id: 'gegenueber', where: 'Gegenüberstellung.', pose: 'erklaert', pages: [page('Ähnliche Sätze')] },
      { id: 'umformen', where: 'Umformen.', pose: 'erklaert', pages: [page('Umformen')] },
      { id: 'ueben', where: 'Tab Üben.', pose: 'erklaert', pages: [page('Hier übst du extra')] },
      { id: 'schreiben', where: 'Erste Zeichenfläche.', pose: 'erklaert', pages: [page('Strich für Strich')] },
      {
        id: 'zeichen',
        where: 'Erster Zeichen-Knoten.',
        pose: 'erklaert',
        pages: [page('Zeichen im Lernpfad'), { text: 'Übe selbst unter „Zeichen üben“.', pose: 'freut' }],
      },
      { id: 'baustein', where: 'Erster Baustein.', pose: 'erklaert', pages: [page('Zeichen aus Bausteinen')] },
      { id: 'zeichenueben', where: 'Zeichen üben.', pose: 'erklaert', pages: [page('Zeichen üben')] },
      { id: 'bausteine', where: 'Seite Bausteine.', pose: 'erklaert', pages: [page('Bausteine nachschlagen')] },
      { id: 'bausteineueben', where: 'Bausteine üben.', pose: 'erklaert', pages: [page('Bausteine üben')] },
      { id: 'bewerten', where: 'Erste Abfrage.', pose: 'erklaert', pages: [page('Wie gut wusstest du es?'), { text: 'Ein Wort am Tag.', pose: 'freut' }] },
      { id: 'woerterbuch', where: 'Wörterbuch.', pose: 'erklaert', pages: [page('Wörter aus dem Wörterbuch')] },
      { id: 'hallo', where: 'Erstes Öffnen.', pose: 'erklaert', wave: true, pages: [page('Hallo, ich bin Momo!')] },
      { id: 'rolle', where: 'Erste Rolle.', pose: 'erklaert', pages: [page('Jede Einheit ist eine Rolle')] },
      { id: 'stufe', where: 'Neue Stufe.', pose: 'freut', pages: [page('Neue Stufe, neue Rollen')] },
      { id: 'meistern', where: 'Alle Rollen.', pose: 'erklaert', pages: [page('Rollen meistern')] },
      { id: 'pinyinpfad', where: 'Pinyin üben.', pose: 'erklaert', pages: [page('Pinyin in Etappen')] },
      { id: 'toenepfad', where: 'Töne.', pose: 'erklaert', pages: [page('Töne in Etappen')] },
    ],
  }
}

describe('checkMomo', () => {
  it('lässt eine gültige Datei durch', () => {
    const r = checkMomo('momo.json', valid(), ctx)
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('31 Hinweise, 36 Seiten')
  })

  it('lässt im Zwischentest das Wort „Abschlusstest“ nicht zu', () => {
    const d = valid()
    const hint = (d.hints as { id: string; pages: { text: string }[] }[]).find((h) => h.id === 'zwischentest')!
    hint.pages[1].text = 'Dieser Abschlusstest prüft HSK {stufe}.'
    expect(checkMomo('momo.json', d, ctx).problems.join(' ')).toContain('kein Abschlusstest')
  })

  it('verlangt einen Prüfvermerk', () => {
    const d = valid()
    delete d.reviewed
    expect(checkMomo('momo.json', d, ctx).problems.join(' ')).toContain('Prüfvermerk')
  })

  it('kennt nur die Hinweise der App, jeden genau einmal', () => {
    const d = valid()
    d.hints[2].id = 'grammatik'
    const problems = checkMomo('momo.json', d, ctx).problems.join('\n')
    expect(problems).toContain('kommt doppelt vor')
    expect(problems).toContain('Hinweis „lesen“ fehlt')
    const e = valid()
    e.hints[0].id = 'tour'
    expect(checkMomo('momo.json', e, ctx).problems.join(' ')).toContain('id muss einer der Hinweise der App sein')
  })

  it('verlangt eine oder zwei Seiten, die erste mit Überschrift', () => {
    const d = valid()
    d.hints[2].pages = [{ text: 'Ohne Überschrift.' }]
    expect(checkMomo('momo.json', d, ctx).problems.join(' ')).toContain('braucht eine Überschrift')
    const e = valid()
    e.hints[2].pages = []
    expect(checkMomo('momo.json', e, ctx).problems.join(' ')).toContain('eine oder zwei Seiten')
  })

  it('hält die Texte kurz', () => {
    const d = valid()
    d.hints[0].pages[0].text = 'a'.repeat(MAX_TEXT + 1)
    expect(checkMomo('momo.json', d, ctx).problems.join(' ')).toContain(`höchstens ${MAX_TEXT}`)
  })

  it('prüft Haltung und das Wort für Lena', () => {
    const d = valid()
    d.hints[0].pose = 'tanzt'
    d.hints[1].word = '莉娜|li4 na4'
    d.hints[2] = { ...d.hints[2], word: '你好|ni3 hao3' }
    const problems = checkMomo('momo.json', d, ctx).problems.join('\n')
    expect(problems).toContain('pose muss')
    expect(problems).toContain('word muss das Wort sein')
    expect(problems).toContain('word gibt es nur beim Hinweis „lena“')
  })
})

describe('checkPlaceholders', () => {
  it('kennt nur auflösbare Platzhalter', () => {
    expect(checkPlaceholders('t', 'Lektion {lektion:h1-g80}', 'lena', lessonGrammar)).toEqual([])
    expect(checkPlaceholders('t', 'Lektion {lektion:h1-g99}', 'lena', lessonGrammar)[0]).toContain('keinen Grammatikpunkt')
    expect(checkPlaceholders('t', 'Lektion {lektion}', 'lena', lessonGrammar)[0]).toContain('keinen Grammatikpunkt')
    expect(checkPlaceholders('t', '{morgen}', 'lena', lessonGrammar)[0]).toContain('unbekannter Platzhalter')
    expect(checkPlaceholders('t', '{bestehen:80}', 'pruefung', lessonGrammar)[0]).toContain('braucht keine Angabe')
    expect(checkPlaceholders('t', 'HSK {stufe}', 'lesen', lessonGrammar)[0]).toContain('nur in den Hinweisen „pruefung“ und „zwischentest“')
    expect(checkPlaceholders('t', 'offen { geblieben', 'lesen', lessonGrammar)[0]).toContain('geschweifte Klammer')
  })
})

describe('checkChinese', () => {
  it('lässt bekannte Wörter mit passendem Pinyin durch', () => {
    expect(checkChinese('t', 'Sie heißt dort 丽娜 Lìnà, weil …', words)).toEqual([])
    expect(checkChinese('t', 'Sie heißt dort 丽娜 Lì nà.', words)).toEqual([])
    expect(checkChinese('t', 'Auf Chinesisch 你好 sagen', words)).toEqual([])
  })

  it('findet unbekannte Wörter und falsches Pinyin', () => {
    expect(checkChinese('t', 'Momo heißt 墨墨.', words)[0]).toContain('kein Wort aus den HSK-Listen')
    expect(checkChinese('t', 'Sie heißt 丽娜 Lìná.', words)[0]).toContain('erwartet „lìnà“')
    expect(checkChinese('t', 'Sie heißt 丽娜 Lìnàa.', words)[0]).toContain('passt nicht')
  })
})
