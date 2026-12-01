// Prüfregeln für den Bereich „Töne“ (content/toene.json, Typen: src/lib/tones.ts).
// Alle Beispiele sind Wörter aus den geprüften HSK-Listen oder Zusatzwörtern, damit Pinyin und Aufnahme stimmen.
// Beispiele für einen Ton haben genau diesen Ton, Wortpaare (contrasts) unterscheiden sich nur im Ton, und die Hörübung
// nutzt nur einsilbige Wörter im 1. bis 4. Ton (der neutrale Ton lässt sich an einer einzelnen Silbe nicht hören).
// Tonpaare (pairs): zweisilbige Wörter ohne schwankende Lesung (pairEligible), je Aufnahme ein Inhalts-Hash; Töne, die
// eine Aufnahme nicht klar unterscheidet (near), dürfen der Übung nicht die Alternativen nehmen (enoughOptions). Ob die
// Aufnahmen eindeutig sind, misst scripts/speech/tone-pairs.ts (braucht die Audiodatenbank, läuft nicht im CI).
import { enoughOptions, MIN_PATTERN_WORDS, pairEligible, pairTones, type PairTones } from '../../src/lib/tone-pairs.ts'
import { singleTone, syllablesOfKey, toneless, toneOfSyllable, type ToneNumber } from '../../src/lib/tones.ts'
import type { Word } from '../../src/lib/types.ts'
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

const FIELDS = new Set(['reviewed', 'intro', 'tones', 'marks', 'pitfalls', 'contrasts', 'rules', 'practice', 'pairs'])
const PAIR_FIELDS = new Set(['w', 'audio'])
const PAIR_AUDIO_FIELDS = new Set(['h', 'near'])
/** so viele Tonfolgen müssen genug Wörter für die Runden haben (MIN_PATTERN_WORDS), damit die Übung abwechselt */
const MIN_PAIR_PATTERNS = 8
const TONE_FIELDS = new Set(['tone', 'title', 'mark', 'text', 'examples'])
const RULE_FIELDS = new Set(['title', 'text', 'examples'])
/** mindestens so viele Übungswörter je Ton */
const MIN_PRACTICE_PER_TONE = 5

export interface ToneReport {
  summary: string
  problems: Problems
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export function checkTones(file: string, data: unknown, words: ReadonlyMap<string, Word>, today: string): ToneReport {
  const problems: Problems = []
  const p = (msg: string) => problems.push(`${file}: ${msg}`)
  if (!isObject(data)) return { summary: '', problems: [`${file}: Objekt erwartet`] }
  for (const k of Object.keys(data)) if (!FIELDS.has(k)) p(`unbekanntes Feld „${k}“`)
  for (const m of checkReviewed(data.reviewed, today)) p(m)

  const texts = (label: string, v: unknown, required: boolean) => {
    if (v === undefined && !required) return
    if (!Array.isArray(v) || !v.length) return p(`${label}: Liste von Texten erwartet`)
    v.forEach((t, i) => checkGermanText(`${label}[${i}]`, t).forEach(p))
  }
  texts('intro', data.intro, true)
  texts('marks', data.marks, false)
  texts('pitfalls', data.pitfalls, false)

  /** Wortschlüssel aus den Wortlisten? */
  const known = (label: string, key: unknown): key is string => {
    if (typeof key === 'string' && words.has(key)) return true
    p(`${label}: ${JSON.stringify(key)} ist kein Wort aus den HSK-Listen oder Zusatzwörtern`)
    return false
  }
  const list = (label: string, v: unknown): unknown[] => {
    if (Array.isArray(v)) return v
    p(`${label}: Liste erwartet`)
    return []
  }

  // die vier Töne und der neutrale Ton, jeder genau einmal
  const tones = list('tones', data.tones)
  const seen = new Set<number>()
  tones.forEach((t, i) => {
    const label = `tones[${i}]`
    if (!isObject(t)) return p(`${label}: Objekt erwartet`)
    for (const k of Object.keys(t)) if (!TONE_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
    const tone = t.tone
    if (typeof tone !== 'number' || ![1, 2, 3, 4, 5].includes(tone)) return p(`${label}: tone muss 1 bis 5 sein`)
    if (seen.has(tone)) p(`${label}: Ton ${tone} kommt doppelt vor`)
    seen.add(tone)
    for (const f of ['title', 'mark', 'text']) checkGermanText(`${label}.${f}`, t[f]).forEach(p)
    const examples = list(`${label}.examples`, t.examples)
    if (!examples.length) p(`${label}: Beispiele fehlen`)
    for (const k of examples) {
      if (!known(label, k)) continue
      if (tone === 5) {
        if (!syllablesOfKey(k).slice(1).some((s) => toneOfSyllable(s) === 5)) p(`${label}: ${k} hat nach der ersten Silbe keine leichte Silbe`)
      } else if (singleTone(k) !== tone) p(`${label}: ${k} ist kein einsilbiges Wort im ${tone}. Ton`)
    }
  })
  for (const t of [1, 2, 3, 4, 5]) if (!seen.has(t)) p(`tones: Ton ${t} fehlt`)

  // Wortpaare: gleiche Silbe, verschiedene Töne
  const contrasts = list('contrasts', data.contrasts)
  contrasts.forEach((c, i) => {
    const label = `contrasts[${i}]`
    if (!isObject(c)) return p(`${label}: Objekt erwartet`)
    const ws = list(`${label}.words`, c.words).filter((k) => known(label, k)) as string[]
    if (ws.length < 2) return p(`${label}: mindestens zwei Wörter nötig`)
    const syls = ws.map(syllablesOfKey)
    if (syls.some((s) => s.length !== 1)) return p(`${label}: nur einsilbige Wörter`)
    if (new Set(syls.map((s) => toneless(s[0]))).size !== 1) p(`${label}: Die Wörter klingen nicht bis auf den Ton gleich`)
    if (new Set(syls.map((s) => toneOfSyllable(s[0]))).size !== ws.length) p(`${label}: Zwei Wörter haben denselben Ton`)
  })

  // Tonänderungen
  const rules = list('rules', data.rules)
  rules.forEach((r, i) => {
    const label = `rules[${i}]`
    if (!isObject(r)) return p(`${label}: Objekt erwartet`)
    for (const k of Object.keys(r)) if (!RULE_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
    checkGermanText(`${label}.title`, r.title).forEach(p)
    checkGermanText(`${label}.text`, r.text).forEach(p)
    if (r.examples !== undefined) for (const k of list(`${label}.examples`, r.examples)) known(label, k)
  })

  // Hörübung
  const practice = list('practice', data.practice)
  const perTone = new Map<number, number>()
  const unique = new Set<string>()
  practice.forEach((k, i) => {
    const label = `practice[${i}]`
    if (!known(label, k)) return
    if (unique.has(k)) p(`${label}: ${k} doppelt`)
    unique.add(k)
    const t = singleTone(k)
    if (!t || t === 5) return p(`${label}: ${k} ist kein einsilbiges Wort im 1. bis 4. Ton`)
    perTone.set(t, (perTone.get(t) ?? 0) + 1)
  })
  for (const t of [1, 2, 3, 4]) {
    const n = perTone.get(t) ?? 0
    if (n < MIN_PRACTICE_PER_TONE) p(`practice: nur ${n} Wörter im ${t}. Ton (mindestens ${MIN_PRACTICE_PER_TONE})`)
  }

  // Tonpaare
  let pairSummary = ''
  if (data.pairs !== undefined) {
    const pairs = list('pairs', data.pairs)
    const seenPairs = new Set<string>()
    const perPattern = new Map<string, number>()
    pairs.forEach((e, i) => {
      const label = `pairs[${i}]`
      if (!isObject(e)) return p(`${label}: Objekt erwartet`)
      for (const k of Object.keys(e)) if (!PAIR_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
      if (!known(label, e.w)) return
      const key = e.w
      if (seenPairs.has(key)) p(`${label}: ${key} doppelt`)
      seenPairs.add(key)
      const answer = pairTones(key)
      if (!answer) return p(`${label}: ${key} ist kein zweisilbiges Wort mit Ton auf der ersten Silbe`)
      if (!pairEligible(key, words.get(key)!)) p(`${label}: ${key} hat eine schwankende Lesung oder ist ausgeschlossen`)
      const audio = list(`${label}.audio`, e.audio)
      if (!audio.length) p(`${label}: keine geprüfte Aufnahme`)
      const hashes = new Set<string>()
      audio.forEach((a, j) => {
        const al = `${label}.audio[${j}]`
        if (!isObject(a)) return p(`${al}: Objekt erwartet`)
        for (const k of Object.keys(a)) if (!PAIR_AUDIO_FIELDS.has(k)) p(`${al}: unbekanntes Feld „${k}“`)
        if (typeof a.h !== 'string' || !/^[0-9a-f]{8}$/.test(a.h)) p(`${al}: h muss der Inhalts-Hash der Datei sein (8 Zeichen 0–9, a–f)`)
        else if (hashes.has(a.h)) p(`${al}: Aufnahme doppelt`)
        else hashes.add(a.h)
        if (a.near === undefined) return
        const near = a.near
        const ok =
          Array.isArray(near) &&
          near.length === 2 &&
          near.every((n, k) => Array.isArray(n) && n.every((t) => [1, 2, 3, 4].includes(t as number) && t !== answer[k]))
        if (!ok) return p(`${al}: near braucht je Silbe eine Liste anderer Töne (1–4) als des richtigen`)
        if (!enoughOptions(answer, near as [ToneNumber[], ToneNumber[]]))
          p(`${al}: Mit diesen Tönen in near bleiben zu wenige Alternativen für die Übung`)
      })
      const id = (answer as PairTones).join('+')
      perPattern.set(id, (perPattern.get(id) ?? 0) + 1)
    })
    const usable = [...perPattern.values()].filter((n) => n >= MIN_PATTERN_WORDS).length
    if (usable < MIN_PAIR_PATTERNS)
      p(`pairs: nur ${usable} Tonfolgen mit mindestens ${MIN_PATTERN_WORDS} Wörtern (mindestens ${MIN_PAIR_PATTERNS})`)
    pairSummary = `, ${pairs.length} Wörter für Tonpaare in ${perPattern.size} Tonfolgen`
  }

  return {
    summary: `${seen.size} Töne, ${contrasts.length} Wortpaare, ${rules.length} Tonänderungen, ${practice.length} Wörter für die Hörübung${pairSummary}`,
    problems,
  }
}
