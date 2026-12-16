// Die große Silbentabelle unter „Pinyin üben“: Anlaute als Spalten, Auslaute als Zeilen, in jeder Zelle die Silbe so,
// wie sie geschrieben wird (yi statt i, ju statt jü, gui statt guei). Reine Rechenlogik ohne Svelte-Zustand, damit
// App, Inhaltsprüfung und Tests dieselbe Tabelle sehen (Tests: pinyin-table.test.ts).
//
// Grundlage ist die Liste aller Silben in syllables.ts. In die Tabelle kommen alle davon außer den silbischen Nasalen
// (m, n, ng, hm, hng: Ausrufe ohne Vokal, 嗯 ńg, 呣 m̀), den reinen Ausrufen lo (咯) und yo (哟), die nur im
// neutralen Ton vorkommen bzw. eine eigene Zeile bräuchten, und cei, das in den gängigen Silbentabellen fehlt.
// Schlüssel einer Silbe mit Ton: Schreibweise klein, ü als v, Tonziffer dahinter („ma1“, „lv3“, „nve4“, „ju2“), wie im
// Abschnitt `syllables` der Audiodatenbank.
import { numSyllableToMarked } from './pinyin.ts'
import { parseSyllable } from '../speech/syllable.ts'
import { SYLLABLES } from './syllables.ts'

/** Silben aus syllables.ts, die nicht in die Tabelle gehören (Begründung oben) */
const LEFT_OUT = new Set(['m', 'n', 'ng', 'hm', 'hng', 'lo', 'yo', 'cei'])

/** alle Silben der Tabelle (ohne Ton, ü als v), in der Reihenfolge von syllables.ts */
export const TABLE_SYLLABLES: readonly string[] = [...SYLLABLES].filter((s) => !LEFT_OUT.has(s))

/** Anlaute in der üblichen Reihenfolge der Anlauttabelle; '' = kein Anlaut */
export const TABLE_INITIALS = ['', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's'] as const

export type FinalGroup = 'a' | 'i' | 'u' | 'ü'

export interface TableFinal {
  /** Auslaut in voller Schreibung wie in speech/syllable.ts (iou, uei, uen, v für ü); „-i“ für zi, ci, si, zhi, chi, shi, ri */
  id: string
  /** Beschriftung der Zeile: so, wie der Auslaut nach einem Anlaut geschrieben wird (iu, ui, un, ü) */
  label: string
  /** Reihe nach dem ersten Laut: ohne Gleitlaut (a), mit i, mit u, mit ü */
  group: FinalGroup
}

const F = (id: string, label: string, group: FinalGroup): TableFinal => ({ id, label, group })

/** Auslaute als Zeilen, in Reihen geordnet wie in den üblichen Tabellen */
export const TABLE_FINALS: readonly TableFinal[] = [
  F('a', 'a', 'a'),
  F('o', 'o', 'a'),
  F('e', 'e', 'a'),
  F('-i', '-i', 'a'),
  F('er', 'er', 'a'),
  F('ai', 'ai', 'a'),
  F('ei', 'ei', 'a'),
  F('ao', 'ao', 'a'),
  F('ou', 'ou', 'a'),
  F('an', 'an', 'a'),
  F('en', 'en', 'a'),
  F('ang', 'ang', 'a'),
  F('eng', 'eng', 'a'),
  F('ong', 'ong', 'a'),
  F('i', 'i', 'i'),
  F('ia', 'ia', 'i'),
  F('ie', 'ie', 'i'),
  F('iao', 'iao', 'i'),
  F('iou', 'iu', 'i'),
  F('ian', 'ian', 'i'),
  F('in', 'in', 'i'),
  F('iang', 'iang', 'i'),
  F('ing', 'ing', 'i'),
  F('iong', 'iong', 'i'),
  F('u', 'u', 'u'),
  F('ua', 'ua', 'u'),
  F('uo', 'uo', 'u'),
  F('uai', 'uai', 'u'),
  F('uei', 'ui', 'u'),
  F('uan', 'uan', 'u'),
  F('uen', 'un', 'u'),
  F('uang', 'uang', 'u'),
  F('ueng', 'ueng', 'u'),
  F('v', 'ü', 'ü'),
  F('ve', 'üe', 'ü'),
  F('van', 'üan', 'ü'),
  F('vn', 'ün', 'ü'),
]

/** Anlaute, nach denen i für einen eigenen Laut steht („-i“: zi, zhi) */
const BUZZ = new Set(['z', 'c', 's', 'zh', 'ch', 'sh', 'r'])

/** Zelle einer Silbe: Anlaut ('' = keiner) und Auslaut (id aus TABLE_FINALS) */
export function cellOf(syllable: string): { initial: string; final: string } {
  const { initial, final } = parseSyllable(syllable)
  return { initial, final: final === 'i' && BUZZ.has(initial) ? '-i' : final }
}

const cellKey = (initial: string, final: string) => `${initial}|${final}`

/** Silbe je Zelle; Zellen ohne Silbe fehlen */
const CELLS: ReadonlyMap<string, string> = new Map(
  TABLE_SYLLABLES.map((s) => {
    const c = cellOf(s)
    return [cellKey(c.initial, c.final), s]
  }),
)

/** geschriebene Silbe in der Zelle (ü als v), undefined: diese Verbindung gibt es nicht */
export function syllableAt(initial: string, final: string): string | undefined {
  return CELLS.get(cellKey(initial, final))
}

/** Schlüssel einer Silbe mit Ton („ma“, 1 → „ma1“) */
export function syllableKey(syllable: string, tone: number): string {
  return `${syllable}${tone}`
}

/** Anzeige mit Tonzeichen und ü („lv“, 3 → „lǚ“; Ton 5 oder 0: ohne Zeichen) */
export function markSyllable(syllable: string, tone = 5): string {
  return numSyllableToMarked(`${syllable}${tone}`)
}

/** Schlüssel „ma1“ in Silbe und Ton zerlegen; null, wenn keine Tonziffer 1–5 dahintersteht */
export function splitSyllableKey(key: string): { syllable: string; tone: number } | null {
  const m = key.match(/^([a-z]+)([1-5])$/)
  return m ? { syllable: m[1], tone: Number(m[2]) } : null
}

/** gültige Silbe der Tabelle mit Ton 1–4? */
export function isTableKey(key: string): boolean {
  const s = splitSyllableKey(key)
  return !!s && s.tone <= 4 && TABLE_SYLLABLES.includes(s.syllable)
}

/**
 * Güte einer Silbenaufnahme in der Audiodatenbank: `wort` (geprüfte Wortaufnahme eines Einsilbers), `ton` (Silbe und
 * Ton erkannt), `silbe` (Silbe erkannt, Ton unsicher), `tonmass` (nur nach dem gemessenen Tonverlauf ausgewählt, die
 * Silbe selbst ist unsicher). undefined: keine Aufnahme.
 */
export type SyllableQuality = 'wort' | 'ton' | 'silbe' | 'tonmass'

const RANK: Record<SyllableQuality, number> = { wort: 3, ton: 3, silbe: 2, tonmass: 1 }
/** andere Töne, wenn der 1. Ton unsicher ist, in dieser Reihenfolge */
const FALLBACK_TONES = [4, 2, 3]

/**
 * Die eine Aufnahme, die die Silbentabelle beim Antippen spielt (eine normale Aussprache je Silbe statt vier Töne; die
 * Töne übt der Bereich „Töne“). Ohne Ton lässt sich eine Silbe nicht sprechen, darum der gleichbleibende 1. Ton,
 * solange wenigstens die Silbe sicher erkannt ist. Sonst ein anderer Ton mit sicherer Aufnahme (der beste, bei
 * Gleichstand 4., 2., 3. Ton), sonst doch der 1. Ton. undefined: keine Aufnahme.
 *
 * `inMainVoice`: Aufnahmen in der Hauptstimme des Index gehen vor. Einzelne Silben stehen dort noch in einer älteren
 * Stimme; die Tabelle soll trotzdem einheitlich klingen, darum lieber ein anderer Ton in der Hauptstimme als der
 * 1. Ton in der alten. Erst wenn die Silbe in keinem Ton in der Hauptstimme vorliegt, zählen alle Aufnahmen.
 */
export function plainSyllableKey(
  syllable: string,
  quality: (key: string) => SyllableQuality | undefined,
  inMainVoice?: (key: string) => boolean,
): string | undefined {
  if (inMainVoice) {
    const main = plainSyllableKey(syllable, (k) => (inMainVoice(k) ? quality(k) : undefined))
    if (main) return main
  }
  const rank = (tone: number) => {
    const q = quality(syllableKey(syllable, tone))
    return q ? RANK[q] : 0
  }
  if (rank(1) >= RANK.silbe) return syllableKey(syllable, 1)
  let best = 0
  let bestRank = RANK.silbe - 1
  for (const t of FALLBACK_TONES) {
    if (rank(t) > bestRank) [best, bestRank] = [t, rank(t)]
  }
  if (best) return syllableKey(syllable, best)
  const any = [1, ...FALLBACK_TONES].find((t) => rank(t) > 0)
  return any ? syllableKey(syllable, any) : undefined
}
