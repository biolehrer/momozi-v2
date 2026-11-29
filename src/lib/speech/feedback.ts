// Rückmeldungen zum Sprechen in Worten: was die Stimme gemacht hat und wie es richtig klingt. Getrennt von der Seite,
// damit Versuch und spätere Sprechübungen in den Lektionen dieselben Sätze verwenden.
import { parseSyllable } from './syllable.ts'
import type { Movement, Tone } from './tone-check.ts'
import { borderline, syllablesOfKey, type SyllableVerdict, type WordCheck } from './word-check.ts'

const HINTS: Record<Tone, string> = {
  1: 'Der 1. Ton setzt hoch an und bleibt gerade.',
  2: 'Der 2. Ton steigt aus der Mitte nach oben, wie ein erstauntes „Was?“.',
  3: 'Der 3. Ton geht tief hinunter und am Ende wieder etwas hoch.',
  4: 'Der 4. Ton fällt kurz und kräftig von oben nach unten, wie ein bestimmtes „Nein!“.',
}
const HALF_THIRD = 'Der 3. Ton vor einer weiteren Silbe geht nur tief hinunter und steigt nicht wieder.'
const MOVED: Record<Movement, string> = {
  flat: 'Deine Stimme ist gleich geblieben.',
  rise: 'Deine Stimme ist gestiegen.',
  fall: 'Deine Stimme ist gefallen.',
  dip: 'Deine Stimme ist erst gefallen und dann gestiegen.',
}

/** Kopfzeile zum Ton einer Silbe: einen anderen Ton nur nennen, wenn die Messung eindeutig ist */
export function toneHead(s: SyllableVerdict): string {
  if (s.ok) return 'Ton passt'
  return s.clear && s.heard ? `Ton klang wie der ${s.heard}. Ton` : 'Ton noch nicht getroffen'
}

/**
 * Hinweis zu einer Silbe, deren Ton nicht passt: was die Stimme gemacht hat (gemessen, verlässlich) und wie der
 * Zielton läuft. Der 3. Ton vor einer weiteren Silbe steigt nicht wieder. `i`/`count`: Stelle der Silbe im Wort.
 */
export function toneHint(s: SyllableVerdict, i: number, count: number): string {
  if (s.target === 5) return ''
  const half = s.target === 3 && i < count - 1
  const expected: Movement = s.target === 1 ? 'flat' : s.target === 2 ? 'rise' : s.target === 4 || half ? 'fall' : 'dip'
  const moved = s.movement === expected ? 'Die Richtung stimmt, nur noch nicht deutlich genug.' : s.movement ? MOVED[s.movement] : ''
  return `${moved} ${half ? HALF_THIRD : HINTS[s.target]}`.trim()
}

/**
 * Geschriebener 3. Ton, der vor einem weiteren 3. Ton als 2. gesprochen wird (你好: nǐ wird ní): Ohne diesen Hinweis
 * wirkt „klang wie der 3. Ton“ wie ein Widerspruch zum Pinyin. `key`: Wortschlüssel, `i`: Silbe.
 */
export function sandhiNote(key: string, i: number, s: SyllableVerdict): string {
  const written = (key.split('|')[1] ?? '').trim().split(/\s+/)[i]?.match(/[1-5]$/)?.[0]
  return written === '3' && s.target === 2 ? 'Vor einem weiteren 3. Ton spricht man den 3. Ton als 2. Ton.' : ''
}

/**
 * Kurzfassung für Sprechübungen in Lektionen: eine Zeile zum Ton der ersten Silbe, ohne Erklärung (die Grafik zeigt,
 * wie der Ton laufen soll). Einen anderen Ton nennt sie nur, wenn die Messung eindeutig ist. null: Ton passt.
 */
export function toneLine(s: SyllableVerdict | undefined): string | null {
  if (!s || s.ok !== false) return null
  return s.clear && s.heard ? `Ton falsch, eher wie der ${s.heard}. Ton` : 'Ton falsch'
}

/** Kurzfassung zum Laut für Sprechübungen in Lektionen (eine Zeile). null: Laut passt oder wurde nicht geprüft. */
export function soundLine(check: Pick<WordCheck, 'sound' | 'aspiration'>): string | null {
  if (check.sound?.verdict === 'wrong') return check.sound.stage === 'onset' ? 'Anfang klang anders' : 'Laut ganz anders'
  if (check.aspiration === 'weak') return 'Zu wenig Hauch am Anfang'
  return null
}

/** Rückmeldung für Sprechübungen in Lektionen: je Befund eine kurze Zeile (Ton, Laut), leer, wenn alles passt */
export function lessonLines(check: WordCheck): string[] {
  if (check.status !== 'ok') return []
  const lines = [toneLine(check.syllables[0]), soundLine(check)].filter((l): l is string => !!l)
  return lines.length || !borderline(check) ? lines : ['Ton und Laut unklar']
}

/** unbehauchter Partner je behauchtem Anlaut */
const UNASPIRATED: Record<string, string> = { p: 'b', t: 'd', k: 'g', q: 'j', c: 'z', ch: 'zh' }

export interface SoundFeedback {
  ok: boolean
  head: string
  text?: string
}

/**
 * Rückmeldung zum Laut: grober Lautvergleich (Einsilber) und Behauchung am Wortanfang. null: Laut nicht geprüft
 * (Zweisilber ohne behauchten Anlaut, keine Vorlagen). Bei Lärm sagt sie, dass nicht geprüft wurde.
 */
export function soundFeedback(check: Pick<WordCheck, 'sound' | 'aspiration'>, key: string): SoundFeedback | null {
  const first = syllablesOfKey(key)[0] ?? ''
  if (check.sound?.verdict === 'wrong') {
    if (check.sound.stage === 'onset') {
      const ini = parseSyllable(first).initial
      const text = ini
        ? `Hör auf den Anfang der Vorlage: Die Silbe beginnt weich mit ${ini}, nicht mit einem harten Laut wie b oder d.`
        : 'Hör auf den Anfang der Vorlage: Die Silbe beginnt direkt mit dem Vokal, ohne b, d oder g davor.'
      return { ok: false, head: 'Laut: Der Anfang klang anders', text }
    }
    return { ok: false, head: 'Laut: klang nach einer anderen Silbe', text: 'Hör dir die Vorlage noch einmal an und achte auf den Anlaut und den Vokal.' }
  }
  if (check.aspiration === 'weak') {
    const ini = parseSyllable(first).initial
    return {
      ok: false,
      head: 'Laut: zu wenig Hauch am Anfang',
      text: `Nach ${ini} kommt ein kräftiger Hauch, sonst klingt es wie ${UNASPIRATED[ini] ?? 'ein anderer Laut'}. Halte eine Hand vor den Mund: Du solltest den Luftstoß spüren.`,
    }
  }
  if (check.sound?.verdict === 'noisy') return { ok: true, head: 'Laut nicht geprüft: Drumherum ist es zu laut.' }
  if (check.sound?.verdict === 'ok' || check.aspiration === 'ok') return { ok: true, head: 'Laut passt ungefähr' }
  return null
}

/** Hinweis bei zu langer neutraler zweiter Silbe (kein Fehler) */
export const NEUTRAL_HINT = 'Die zweite Silbe hat den neutralen Ton: kurz und leicht, ohne eigenen Ton.'
