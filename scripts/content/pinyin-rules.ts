// Prüfregeln für den Bereich „Pinyin üben“ (content/pinyin.json, Typen: src/lib/pinyin/pinyin-course.ts).
// Alle Silben, die erklingen oder zur Wahl stehen, sind gültige Silben der Silbentabelle (src/lib/pinyin/pinyin-table.ts) im
// 1. bis 4. Ton, geschrieben wie im Index der Audiodatenbank („ba1“, „lv4“, „ju3“). Hörgruppen unterscheiden sich in
// genau dem, was die Etappe übt: bei den Anlauten nur im Anlaut, bei den Auslauten nur im Auslaut, immer im selben Ton.
// Falsche Schreibweisen in „Wie schreibt man das?“ dürfen keine gültigen Silben sein, sonst wäre die Antwort nicht
// eindeutig. Die Laute der Anlaut- und Auslautgruppen decken alle Anlaute und Auslaute der Tabelle ab.
// Die Texte bleiben knapp (Rückmeldung des Nutzers vom 30.11.2026: auf den ersten Blick zu viel Text): Die
// Aussprachehilfe, die immer zu sehen ist, hat höchstens MAX_HINT Zeichen, Genaueres steht in `more` und erscheint erst
// auf Antippen. Aussprachehilfen sind ausgezeichnet (src/lib/pinyin/sound-hint.ts, Rückmeldung 6.12.2026: sonst unklar, was
// Pinyin ist und was das deutsche Wort): Pinyin in { }, deutsche Vergleichswörter als „i[ch]“ mit dem gemeinten Laut in
// [ ]. Pinyin-Laute ohne Auszeichnung meldet die Prüfung; Längen zählen den Text, wie er zu sehen ist.
// Mundskizzen (`sketches`) gibt es nur, wo ein Bild gezeichnet ist (MOUTH_SKETCHES); jede steht in einer Etappe.
import { allStages, MOUTH_SKETCHES, type PinyinFocus } from '../../src/lib/pinyin/pinyin-course.ts'
import { cellOf, isTableKey, splitSyllableKey, TABLE_FINALS, TABLE_INITIALS } from '../../src/lib/pinyin/pinyin-table.ts'
import { plainSoundHint, soundHintProblems } from '../../src/lib/pinyin/sound-hint.ts'
import { SYLLABLES } from '../../src/lib/pinyin/syllables.ts'
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

const FIELDS = new Set(['reviewed', 'intro', 'sketches', 'units'])
const UNIT_FIELDS = new Set(['id', 'title', 'text', 'focus', 'stages'])
const STAGE_FIELDS = new Set(['id', 'title', 'glyph', 'goal', 'intro', 'sounds', 'sketches', 'tip', 'listen', 'spell'])
const SOUND_FIELDS = new Set(['sound', 'text', 'more', 'examples'])
const FOCUS: readonly PinyinFocus[] = ['initial', 'final', 'spelling']
/** so lang darf das Kürzel im Knoten sein */
const MAX_GLYPH = 5
/** so lang dürfen die Texte sein, die immer zu sehen sind (Zeichen) */
const MAX_HINT = 45
const MAX_GOAL = 90
const MAX_UNIT_TEXT = 60
const MAX_INTRO = 260
/** Text unter einer Mundskizze (Zeichen, wie er zu sehen ist) */
const MAX_SKETCH_TEXT = 120
/** Beispielsilben je Laut: höchstens so viele, damit sie auf dem Handy in eine Zeile passen */
const MAX_EXAMPLES = 3
/** so viele verschiedene Silben müssen in einer Etappe erklingen können, damit eine Runde zustande kommt */
const MIN_SAY = 6

export interface PinyinReport {
  summary: string
  problems: Problems
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export function checkPinyin(file: string, data: unknown, today: string): PinyinReport {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`] }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  for (const m of checkReviewed(data.reviewed, today)) p(m)

  const list = (label: string, v: unknown): unknown[] => {
    if (Array.isArray(v)) return v
    p(`${label}: Liste erwartet`)
    return []
  }
  const text = (label: string, v: unknown, required = true) => checkGermanText(label, v, required).forEach(p)
  /** Text mit Auszeichnung für Pinyin und Vergleichswörter */
  const hint = (label: string, v: unknown, required = true) => {
    text(label, v, required)
    if (typeof v === 'string') for (const m of soundHintProblems(v)) p(`${label}: ${m}`)
  }
  const shown = (v: unknown) => (typeof v === 'string' ? plainSoundHint(v) : v)
  /** Silbe der Tabelle im 1. bis 4. Ton? */
  const syllable = (label: string, key: unknown): key is string => {
    if (typeof key === 'string' && isTableKey(key)) return true
    p(`${label}: ${JSON.stringify(key)} ist keine Silbe der Tabelle mit Ton 1 bis 4 (Schreibweise wie „ba1“, „lv4“, „ju3“)`)
    return false
  }

  const intro = list('intro', data.intro)
  if (!intro.length) p('intro: fehlt')
  intro.forEach((t, i) => hint(`intro[${i}]`, t))
  const introLength = intro.reduce((n: number, t) => n + (typeof t === 'string' ? plainSoundHint(t).length : 0), 0)
  if (introLength > MAX_INTRO) p(`intro: zusammen länger als ${MAX_INTRO} Zeichen`)
  /** Text, der immer zu sehen ist: höchstens `max` Zeichen */
  const short = (label: string, v: unknown, max: number) => {
    if (typeof v === 'string' && v.length > max) p(`${label}: länger als ${max} Zeichen (Genaueres gehört in „more“)`)
  }

  // Mundskizzen: nur die gezeichneten (MOUTH_SKETCHES, Bild unter public/pinyin/mund), jede einmal und in einer Etappe
  const sketchIds = new Set<string>()
  const usedSketches = new Set<string>()
  if (data.sketches !== undefined) {
    list('sketches', data.sketches).forEach((k, ki) => {
      const kl = `sketches[${ki}]`
      if (!isObject(k)) return p(`${kl}: Objekt erwartet`)
      for (const f of Object.keys(k)) if (!['id', 'title', 'text'].includes(f)) p(`${kl}: unbekanntes Feld „${f}“`)
      if (typeof k.id !== 'string' || !(MOUTH_SKETCHES as readonly string[]).includes(k.id)) p(`${kl}: id muss eine der Skizzen ${MOUTH_SKETCHES.join(', ')} sein`)
      else if (sketchIds.has(k.id)) p(`${kl}: id „${k.id}“ doppelt`)
      else sketchIds.add(k.id)
      hint(`${kl}.title`, k.title)
      hint(`${kl}.text`, k.text)
      short(`${kl}.text`, shown(k.text), MAX_SKETCH_TEXT)
    })
  }

  const ids = new Set<string>()
  const covered: Record<'initial' | 'final', Set<string>> = { initial: new Set(), final: new Set() }
  let stageCount = 0
  let itemCount = 0

  list('units', data.units).forEach((u, ui) => {
    const ul = `units[${ui}]`
    if (!isObject(u)) return p(`${ul}: Objekt erwartet`)
    for (const k of Object.keys(u)) if (!UNIT_FIELDS.has(k)) p(`${ul}: unbekanntes Feld „${k}“`)
    if (typeof u.id !== 'string' || !/^[a-z0-9-]+$/.test(u.id)) p(`${ul}: id fehlt oder enthält mehr als a–z, 0–9 und -`)
    text(`${ul}.title`, u.title)
    text(`${ul}.text`, u.text)
    short(`${ul}.text`, u.text, MAX_UNIT_TEXT)
    const focus = u.focus as PinyinFocus
    if (!FOCUS.includes(focus)) p(`${ul}: focus muss initial, final oder spelling sein`)
    const stages = list(`${ul}.stages`, u.stages)
    if (!stages.length) p(`${ul}: keine Etappen`)

    stages.forEach((s, si) => {
      const sl = `${ul}.stages[${si}]`
      if (!isObject(s)) return p(`${sl}: Objekt erwartet`)
      stageCount++
      for (const k of Object.keys(s)) if (!STAGE_FIELDS.has(k)) p(`${sl}: unbekanntes Feld „${k}“`)
      const id = s.id
      if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) p(`${sl}: id fehlt oder enthält mehr als a–z, 0–9 und -`)
      else if (ids.has(id)) p(`${sl}: id „${id}“ doppelt`)
      else ids.add(id)
      const label = typeof id === 'string' ? `Etappe „${id}“` : sl
      for (const f of ['title', 'glyph']) text(`${label}.${f}`, s[f])
      hint(`${label}.goal`, s.goal)
      short(`${label}.goal`, shown(s.goal), MAX_GOAL)
      if (typeof s.glyph === 'string' && [...s.glyph].length > MAX_GLYPH) p(`${label}: glyph länger als ${MAX_GLYPH} Zeichen`)
      hint(`${label}.intro`, s.intro, false)
      hint(`${label}.tip`, s.tip, false)
      if (s.sketches !== undefined) {
        const own = list(`${label}.sketches`, s.sketches)
        if (new Set(own).size !== own.length) p(`${label}.sketches: Skizze doppelt`)
        for (const k of own) {
          if (typeof k === 'string' && sketchIds.has(k)) usedSketches.add(k)
          else p(`${label}.sketches: ${JSON.stringify(k)} steht nicht unter „sketches“`)
        }
      }

      const sounds = list(`${label}.sounds`, s.sounds)
      if (!sounds.length) p(`${label}: keine Laute`)
      sounds.forEach((x, xi) => {
        const xl = `${label}.sounds[${xi}]`
        if (!isObject(x)) return p(`${xl}: Objekt erwartet`)
        for (const k of Object.keys(x)) if (!SOUND_FIELDS.has(k)) p(`${xl}: unbekanntes Feld „${k}“`)
        text(`${xl}.sound`, x.sound)
        hint(`${xl}.text`, x.text)
        short(`${xl}.text`, shown(x.text), MAX_HINT)
        hint(`${xl}.more`, x.more, false)
        const examples = list(`${xl}.examples`, x.examples)
        if (!examples.length) p(`${xl}: Beispiele fehlen`)
        if (examples.length > MAX_EXAMPLES) p(`${xl}: mehr als ${MAX_EXAMPLES} Beispiele`)
        for (const e of examples) syllable(`${xl}.examples`, e)
        if (typeof x.sound === 'string' && (focus === 'initial' || focus === 'final')) covered[focus].add(x.sound)
        // die Beispiele einer Anlaut- bzw. Auslautgruppe enthalten diesen Laut
        if (typeof x.sound !== 'string' || (focus !== 'initial' && focus !== 'final')) return
        for (const e of examples) {
          if (typeof e !== 'string' || !isTableKey(e)) continue
          const cell = cellOf(splitSyllableKey(e)!.syllable)
          const ok = focus === 'initial' ? cell.initial === x.sound : finalLabel(cell.final) === x.sound
          if (!ok) p(`${xl}: Beispiel ${e} enthält den Laut „${x.sound}“ nicht`)
        }
      })

      // Hörgruppen
      const say = new Set<string>()
      list(`${label}.listen`, s.listen).forEach((g, gi) => {
        const gl = `${label}.listen[${gi}]`
        const group = list(gl, g)
        if (group.length < 2 || group.length > 4) p(`${gl}: zwei bis vier Silben erwartet`)
        const keys = group.filter((k) => syllable(gl, k)) as string[]
        if (keys.length !== group.length) return
        itemCount += keys.length
        keys.forEach((k) => say.add(k))
        if (new Set(keys).size !== keys.length) p(`${gl}: Silbe doppelt`)
        const parts = keys.map((k) => splitSyllableKey(k)!)
        if (new Set(parts.map((x) => x.tone)).size !== 1) p(`${gl}: Silben in verschiedenen Tönen`)
        const cells = parts.map((x) => cellOf(x.syllable))
        if (focus === 'initial') {
          if (new Set(cells.map((c) => c.final)).size !== 1) p(`${gl}: Silben einer Anlaut-Etappe brauchen denselben Auslaut`)
          if (new Set(cells.map((c) => c.initial)).size !== cells.length) p(`${gl}: zwei Silben mit demselben Anlaut`)
        } else if (focus === 'final') {
          if (new Set(cells.map((c) => c.initial)).size !== 1) p(`${gl}: Silben einer Auslaut-Etappe brauchen denselben Anlaut`)
          if (new Set(cells.map((c) => c.final)).size !== cells.length) p(`${gl}: zwei Silben mit demselben Auslaut`)
        }
      })

      // Schreibaufgaben
      if (s.spell !== undefined) {
        list(`${label}.spell`, s.spell).forEach((it, ii) => {
          const il = `${label}.spell[${ii}]`
          if (!isObject(it)) return p(`${il}: Objekt erwartet`)
          for (const k of Object.keys(it)) if (k !== 'say' && k !== 'wrong') p(`${il}: unbekanntes Feld „${k}“`)
          if (!syllable(`${il}.say`, it.say)) return
          itemCount++
          say.add(it.say)
          const tone = splitSyllableKey(it.say)!.tone
          const wrong = list(`${il}.wrong`, it.wrong)
          if (!wrong.length || wrong.length > 3) p(`${il}: eine bis drei falsche Schreibweisen erwartet`)
          if (new Set(wrong).size !== wrong.length) p(`${il}: falsche Schreibweise doppelt`)
          for (const w of wrong) {
            const parts = typeof w === 'string' ? splitSyllableKey(w) : null
            if (!parts) p(`${il}.wrong: ${JSON.stringify(w)} ist nicht in Zahlenschreibweise („jv3“)`)
            else if (parts.tone !== tone) p(`${il}.wrong: ${w} hat einen anderen Ton als ${it.say}`)
            else if (SYLLABLES.has(parts.syllable)) p(`${il}.wrong: ${w} ist eine gültige Silbe, die Antwort wäre nicht eindeutig`)
          }
        })
      }
      if (say.size < MIN_SAY) p(`${label}: nur ${say.size} verschiedene Silben zum Hören (mindestens ${MIN_SAY})`)
    })
  })

  for (const k of sketchIds) if (!usedSketches.has(k)) p(`Skizze „${k}“ kommt in keiner Etappe vor`)

  // alle Anlaute und Auslaute der Tabelle kommen in einer Etappe vor
  for (const i of TABLE_INITIALS) if (i && !covered.initial.has(i)) p(`Anlaut „${i}“ wird in keiner Anlaut-Etappe erklärt`)
  const finals = new Set([...covered.final, ...spellingSounds(data)])
  for (const f of TABLE_FINALS) if (!finals.has(f.label)) p(`Auslaut „${f.label}“ wird in keiner Etappe erklärt`)

  return {
    summary: `${stageCount} Etappen, ${itemCount} Hör- und Schreibaufgaben`,
    problems,
  }
}

/** Beschriftung eines Auslauts der Tabelle („iou“ → „iu“) */
function finalLabel(id: string): string {
  return TABLE_FINALS.find((f) => f.id === id)?.label ?? id
}

/** Laute der Schreibregel-Etappen (dort steht „-i“) */
function spellingSounds(data: Record<string, unknown>): string[] {
  try {
    const units = (data.units as { focus: string }[]).filter((u) => u.focus === 'spelling')
    return allStages({ units: units as never }).flatMap((s) => s.sounds.map((x) => x.sound))
  } catch {
    return []
  }
}
