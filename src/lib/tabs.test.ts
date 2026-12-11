import { describe, expect, it } from 'vitest'
import { tabMove, tabOf, type Tab } from './tabs'

const none = new Map<Tab, string[]>()

describe('tabOf', () => {
  it('ordnet Seiten ihrem Reiter zu', () => {
    expect(tabOf('/')).toBe('/')
    expect(tabOf('/?hsk=2')).toBe('/')
    expect(tabOf('/lektion')).toBe('/')
    expect(tabOf('/ueben')).toBe('/ueben')
    expect(tabOf('/zeichen')).toBe('/ueben')
    expect(tabOf('/zeichen/wort?h=好')).toBe('/ueben')
    expect(tabOf('/grammatik')).toBe('/ueben')
    expect(tabOf('/kultur')).toBe('/ueben')
    expect(tabOf('/pinyin/tabelle')).toBe('/ueben')
    expect(tabOf('/einstellungen')).toBe('/einstellungen')
    expect(tabOf('/speicher')).toBe('/einstellungen')
    expect(tabOf('/sync')).toBe('/einstellungen')
    // nur ganze Bereiche: #/zeichenfoo gehört nicht zu „Zeichen üben“
    expect(tabOf('/zeichenfoo')).toBe('/')
  })
})

describe('tabMove', () => {
  it('Lernen führt aus den Optionen zum Lernpfad, nicht zurück in die Übung davor', () => {
    // Lernpfad → Üben → Zeichen üben → Optionen
    const move = tabMove(['/', '/ueben', '/zeichen', '/einstellungen'], '/', none)
    expect(move).toEqual({ back: 3, base: true, push: [], keep: { tab: '/einstellungen', pages: ['/einstellungen'] } })
  })

  it('Üben öffnet wieder die zuletzt offene Seite samt den Seiten darunter', () => {
    const left = tabMove(['/', '/ueben', '/zeichen', '/zeichen/woerter'], '/einstellungen', none)!
    expect(left.keep).toEqual({ tab: '/ueben', pages: ['/ueben', '/zeichen', '/zeichen/woerter'] })
    expect(left.push).toEqual(['/einstellungen'])
    const memory = new Map([[left.keep!.tab, left.keep!.pages]])
    expect(tabMove(['/', '/einstellungen'], '/ueben', memory)).toEqual({
      back: 1,
      base: true,
      push: ['/ueben', '/zeichen', '/zeichen/woerter'],
      keep: { tab: '/einstellungen', pages: ['/einstellungen'] },
    })
  })

  it('ohne Gemerktes öffnet ein Reiter seine Startseite', () => {
    expect(tabMove(['/'], '/ueben', none)).toEqual({ back: 0, base: true, push: ['/ueben'], keep: null })
  })

  it('der Lernpfad merkt sich nichts, auch nicht die gewählte Stufe als Reiterseite', () => {
    expect(tabMove(['/?hsk=2'], '/ueben', none)?.keep).toBeNull()
  })

  it('merkt nur die Seiten oben, die zum verlassenen Reiter gehören', () => {
    // Grammatik aus einer Lektion heraus geöffnet
    expect(tabMove(['/', '/lektion?id=a', '/grammatik'], '/einstellungen', none)?.keep).toEqual({
      tab: '/ueben',
      pages: ['/grammatik'],
    })
    // unbekannte Einträge (älterer Verlauf) zählen nicht mit
    expect(tabMove([null, null, '/zeichen'], '/', none)).toEqual({
      back: 2,
      base: true,
      push: [],
      keep: { tab: '/ueben', pages: ['/zeichen'] },
    })
  })

  it('tut nichts, wenn die Startseite des Reiters schon offen ist', () => {
    expect(tabMove(['/'], '/', none)).toBeNull()
    expect(tabMove(['/?hsk=2'], '/', none)).toBeNull()
    expect(tabMove(['/', '/ueben'], '/ueben', none)).toBeNull()
  })

  it('aus einer Unterseite zurück zur Startseite des Reiters', () => {
    expect(tabMove(['/', '/ueben', '/zeichen', '/zeichen/woerter'], '/ueben', none)).toEqual({
      back: 2,
      base: false,
      push: [],
      keep: null,
    })
    // direkt in einer Unterseite geöffnet: Startseite neu ablegen
    expect(tabMove(['/zeichen'], '/ueben', none)).toEqual({ back: 0, base: false, push: ['/ueben'], keep: null })
  })
})
