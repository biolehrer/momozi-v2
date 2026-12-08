// Prüfregeln für die Erklärkarte des Knotens „Aussprache“ (content/aussprache.json, Typen: src/lib/aussprache.ts).
// Eine kurze Karte zum Lesen: Sie bleibt knapp (zusammen höchstens MAX_TEXT Zeichen, etwa eine Minute Lesen). Jede Silbe
// zum Anhören ist eine Silbe der Silbentabelle im 1. bis 4. Ton, geschrieben wie im Index der Audiodatenbank („xie4“);
// ein Laut wird an einer Silbe vorgeführt, die ihn als Anlaut oder Auslaut hat. Die vier Töne stehen in Reihenfolge an
// derselben Silbe, damit man nur den Ton hört, der sich ändert. Ob die Aufnahmen da sind, prüft die App beim Abspielen
// (die Audiodatenbank liegt nicht im Repo); gewählt sind Silben mit Wortaufnahme oder erkanntem Ton.
// Aussprachehilfen und Texte mit Pinyin sind ausgezeichnet (src/lib/pinyin/sound-hint.ts): Pinyin in { }, deutsche
// Vergleichswörter als „i[ch]“. Längen zählen den Text, wie er zu sehen ist.
import { cellOf, isTableKey, splitSyllableKey } from '../../src/lib/pinyin/pinyin-table.ts'
import { plainSoundHint, soundHintProblems } from '../../src/lib/pinyin/sound-hint.ts'
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

const FIELDS = new Set(['reviewed', 'title', 'summary', 'intro', 'sounds', 'toneIntro', 'tones', 'toneNote', 'tip'])
const SOUND_FIELDS = new Set(['form', 'text', 'listen'])
const TONE_FIELDS = new Set(['text', 'listen', 'de'])
/** alle Texte zusammen: etwa eine Minute Lesen */
export const MAX_TEXT = 1300
const MAX_SUMMARY = 160
const MAX_INTRO = 2
const MIN_SOUNDS = 3
const MAX_SOUNDS = 6
/** so lang darf eine Zeile zu einem Laut oder Ton sein, damit sie auf dem Handy neben der Silbe Platz hat */
const MAX_ROW = 70

export interface AusspracheReport {
  summary: string
  problems: Problems
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export function checkAussprache(file: string, data: unknown, today: string): AusspracheReport {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`] }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  for (const m of checkReviewed(data.reviewed, today)) p(m)

  let length = 0
  /** `hint`: Text mit Auszeichnung für Pinyin und Vergleichswörter (sound-hint.ts) */
  const text = (label: string, v: unknown, max?: number, hint = false) => {
    checkGermanText(label, v).forEach(p)
    if (typeof v !== 'string') return
    if (hint) for (const m of soundHintProblems(v)) p(`${label}: ${m}`)
    const shown = hint ? plainSoundHint(v) : v
    length += shown.length
    if (max && shown.length > max) p(`${label}: länger als ${max} Zeichen`)
  }
  const list = (label: string, v: unknown): unknown[] => {
    if (Array.isArray(v)) return v
    p(`${label}: Liste erwartet`)
    return []
  }
  /** Silbe der Tabelle im 1. bis 4. Ton? */
  const syllable = (label: string, key: unknown): key is string => {
    if (typeof key === 'string' && isTableKey(key)) return true
    p(`${label}: ${JSON.stringify(key)} ist keine Silbe der Tabelle mit Ton 1 bis 4 (Schreibweise wie „xie4“)`)
    return false
  }

  text('title', data.title)
  text('summary', data.summary, MAX_SUMMARY)
  const intro = list('intro', data.intro)
  if (!intro.length || intro.length > MAX_INTRO) p(`intro: ein oder ${MAX_INTRO} Absätze erwartet`)
  intro.forEach((t, i) => text(`intro[${i}]`, t))

  const sounds = list('sounds', data.sounds)
  if (sounds.length < MIN_SOUNDS || sounds.length > MAX_SOUNDS) p(`sounds: ${MIN_SOUNDS} bis ${MAX_SOUNDS} Laute erwartet`)
  const forms = new Set<string>()
  sounds.forEach((s, i) => {
    const label = `sounds[${i}]`
    if (!isObject(s)) return p(`${label}: Objekt erwartet`)
    for (const k of Object.keys(s)) if (!SOUND_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
    text(`${label}.text`, s.text, MAX_ROW, true)
    if (typeof s.form !== 'string' || !/^[a-zü]+$/.test(s.form)) return p(`${label}.form: Anlaut oder Auslaut in Kleinbuchstaben erwartet`)
    if (forms.has(s.form)) p(`${label}.form: „${s.form}“ steht doppelt`)
    forms.add(s.form)
    if (!syllable(`${label}.listen`, s.listen)) return
    const cell = cellOf(splitSyllableKey(s.listen)!.syllable)
    const final = cell.final === '-i' ? 'i' : cell.final.replace('v', 'ü')
    if (cell.initial !== s.form && final !== s.form)
      p(`${label}.listen: „${s.listen}“ hat „${s.form}“ weder als Anlaut noch als Auslaut`)
  })

  text('toneIntro', data.toneIntro, undefined, true)
  const tones = list('tones', data.tones)
  if (tones.length !== 4) p('tones: genau die vier Töne erwartet')
  const bases = new Set<string>()
  tones.forEach((t, i) => {
    const label = `tones[${i}]`
    if (!isObject(t)) return p(`${label}: Objekt erwartet`)
    for (const k of Object.keys(t)) if (!TONE_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
    text(`${label}.text`, t.text, MAX_ROW, true)
    text(`${label}.de`, t.de, MAX_ROW)
    if (!syllable(`${label}.listen`, t.listen)) return
    const s = splitSyllableKey(t.listen)!
    if (s.tone !== i + 1) p(`${label}.listen: „${t.listen}“ sollte im ${i + 1}. Ton stehen (Töne in Reihenfolge)`)
    bases.add(s.syllable)
  })
  if (bases.size > 1) p(`tones: alle vier Töne an derselben Silbe erwartet, nicht an ${[...bases].join(', ')}`)
  text('toneNote', data.toneNote, undefined, true)
  text('tip', data.tip)

  if (length > MAX_TEXT) p(`zusammen ${length} Zeichen Text, höchstens ${MAX_TEXT} (etwa eine Minute Lesen)`)
  return { summary: `${sounds.length} Laute, ${tones.length} Töne, ${length} Zeichen Text`, problems }
}
