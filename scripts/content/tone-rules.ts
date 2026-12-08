// Prüfregeln für den Bereich „Töne“ (content/toene.json, Typen: src/lib/tones/tones.ts).
// Alle Beispiele sind Wörter aus den geprüften HSK-Listen oder Zusatzwörtern, damit Pinyin und Aufnahme stimmen.
// Beispiele für einen Ton haben genau diesen Ton, Wortpaare (contrasts) unterscheiden sich nur im Ton, und die Hörübung
// nutzt nur einsilbige Wörter im 1. bis 4. Ton (der neutrale Ton lässt sich an einer einzelnen Silbe nicht hören).
// Tonpaare (pairs): zweisilbige Wörter ohne schwankende Lesung (pairEligible), je Aufnahme ein Inhalts-Hash; Töne, die
// eine Aufnahme nicht klar unterscheidet (near), dürfen der Übung nicht die Alternativen nehmen (enoughOptions). Ob die
// Aufnahmen eindeutig sind, misst scripts/speech/tone-pairs.ts (braucht die Audiodatenbank, läuft nicht im CI).
// Etappen (units, lib/tones/tone-stages.ts): Jede zeigt Töne, Wortpaare, Tonänderungen oder Tonzeichen, die es in der Datei
// gibt, und übt sie in einer Runde, für die genug Wörter da sind. Zusammen kommen alle Töne und Tonänderungen vor, damit
// der Pfad nichts auslässt, was die Übersicht erklärt. Kurze Texte wie unter „Pinyin üben“.
// Nachsprechen (speak): Einsilber im 1. bis 4. Ton, je Aufnahme ein Inhalts-Hash; welche Aufnahmen der Ton-Check sicher
// erkennt, misst scripts/speech/tone-speak.ts (braucht die Audiodatenbank, läuft nicht im CI).
// Verwechslungen (confusions): je zwei Töne 1–4 mit einem kurzen Hinweis, alle sechs Paare, denn die gezielte Runde
// kann jedes Paar treffen.
import { enoughOptions, MIN_PATTERN_WORDS, pairEligible, pairTones, type PairTones } from '../../src/lib/tones/tone-pairs.ts'
import { makeRng } from '../../src/lib/rng.ts'
import { DRILL_KINDS, markRound, PAIR_POOLS, pairStagePool, speakWords, type PairPool, type ToneDrillKind } from '../../src/lib/tones/tone-stages.ts'
import { singleTone, syllablesOfKey, toneless, toneOfSyllable, type ToneNumber } from '../../src/lib/tones/tones.ts'
import type { Word } from '../../src/lib/types.ts'
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

const FIELDS = new Set(['reviewed', 'intro', 'units', 'tones', 'marks', 'pitfalls', 'contrasts', 'rules', 'confusions', 'practice', 'pairs', 'speak'])
const PAIR_FIELDS = new Set(['w', 'audio'])
const PAIR_AUDIO_FIELDS = new Set(['h', 'near'])
/** so viele Tonfolgen müssen genug Wörter für die Runden haben (MIN_PATTERN_WORDS), damit die Übung abwechselt */
const MIN_PAIR_PATTERNS = 8
/** so viele Wörter je Ton braucht eine Etappe mit Nachsprechen, damit „Nächstes“ abwechselt */
const MIN_SPEAK_WORDS = 4
/** Länge eines Hinweises zu einer Verwechslung (steht nach einer falschen Antwort im Rückmeldefenster) */
const MAX_CONFUSION_TEXT = 140
const TONE_FIELDS = new Set(['tone', 'title', 'mark', 'text', 'examples'])
const RULE_FIELDS = new Set(['id', 'title', 'text', 'changes', 'examples'])
const UNIT_FIELDS = new Set(['id', 'title', 'text', 'stages'])
const STAGE_FIELDS = new Set(['id', 'title', 'glyph', 'goal', 'intro', 'examples', 'tones', 'contrasts', 'rules', 'marks', 'pitfalls', 'speak', 'drill', 'pool'])
/** Längen wie unter „Pinyin üben“ (pinyin-rules.ts) */
const MAX_GLYPH = 5
const MAX_GOAL = 90
const MAX_UNIT_TEXT = 60
const MAX_STAGE_INTRO = 200
/** so viele Aufgaben muss eine Etappe mindestens stellen können */
const MIN_STAGE_ITEMS = 6
/** so viele Wortpaare braucht die Runde „Hör den Unterschied“ */
const MIN_STAGE_CONTRASTS = 3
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
  const ruleIds = new Set<string>()
  rules.forEach((r, i) => {
    const label = `rules[${i}]`
    if (!isObject(r)) return p(`${label}: Objekt erwartet`)
    for (const k of Object.keys(r)) if (!RULE_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
    if (r.id !== undefined) {
      if (typeof r.id !== 'string' || !/^[a-z0-9-]+$/.test(r.id)) p(`${label}: id enthält mehr als a–z, 0–9 und -`)
      else if (ruleIds.has(r.id)) p(`${label}: id „${r.id}“ doppelt`)
      else ruleIds.add(r.id)
    }
    checkGermanText(`${label}.title`, r.title).forEach(p)
    checkGermanText(`${label}.text`, r.text).forEach(p)
    if (r.examples !== undefined) for (const k of list(`${label}.examples`, r.examples)) known(label, k)
    // Bild der Tonänderung: gleich viele Silben (2 oder 3) vorher und nachher, Töne 1–5, und es ändert sich etwas
    if (r.changes !== undefined)
      list(`${label}.changes`, r.changes).forEach((c, j) => {
        const cl = `${label}.changes[${j}]`
        const tones = (v: unknown) => Array.isArray(v) && v.length >= 2 && v.length <= 3 && v.every((t) => [1, 2, 3, 4, 5].includes(t as number))
        if (!isObject(c) || !tones(c.from) || !tones(c.to)) return p(`${cl}: from und to brauchen je 2 oder 3 Töne (1–5)`)
        const from = c.from as number[]
        const to = c.to as number[]
        if (from.length !== to.length) p(`${cl}: from und to haben verschieden viele Silben`)
        else if (from.join() === to.join()) p(`${cl}: from und to sind gleich`)
      })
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

  // Verwechslungen
  if (data.confusions !== undefined) {
    const seenPairs = new Set<string>()
    list('confusions', data.confusions).forEach((c, i) => {
      const label = `confusions[${i}]`
      if (!isObject(c)) return p(`${label}: Objekt erwartet`)
      for (const k of Object.keys(c)) if (k !== 'tones' && k !== 'text') p(`${label}: unbekanntes Feld „${k}“`)
      const t = c.tones
      if (!Array.isArray(t) || t.length !== 2 || !t.every((x) => [1, 2, 3, 4].includes(x as number)) || t[0] >= t[1])
        p(`${label}.tones: zwei verschiedene Töne 1–4, der kleinere zuerst`)
      else if (seenPairs.has(t.join('-'))) p(`${label}: ${t.join(' und ')} doppelt`)
      else seenPairs.add(t.join('-'))
      checkGermanText(`${label}.text`, c.text).forEach(p)
      if (typeof c.text === 'string' && [...c.text].length > MAX_CONFUSION_TEXT) p(`${label}.text: länger als ${MAX_CONFUSION_TEXT} Zeichen`)
    })
    for (const a of [1, 2, 3, 4]) for (const b of [1, 2, 3, 4]) if (a < b && !seenPairs.has(`${a}-${b}`)) p(`confusions: Hinweis zu ${a}. und ${b}. Ton fehlt`)
  }

  // Nachsprechen
  const speakKeys: string[] = []
  if (data.speak !== undefined)
    list('speak', data.speak).forEach((e, i) => {
      const label = `speak[${i}]`
      if (!isObject(e)) return p(`${label}: Objekt erwartet`)
      for (const k of Object.keys(e)) if (!PAIR_FIELDS.has(k)) p(`${label}: unbekanntes Feld „${k}“`)
      if (!known(label, e.w)) return
      const t = singleTone(e.w)
      if (!t || t === 5 || syllablesOfKey(e.w).length !== 1) return p(`${label}: ${e.w} ist kein Einsilber im 1. bis 4. Ton`)
      if (speakKeys.includes(e.w)) p(`${label}: ${e.w} doppelt`)
      const audio = list(`${label}.audio`, e.audio)
      if (!audio.length) p(`${label}: keine geprüfte Aufnahme`)
      const hashes = new Set<string>()
      audio.forEach((a, j) => {
        const al = `${label}.audio[${j}]`
        if (!isObject(a)) return p(`${al}: Objekt erwartet`)
        for (const k of Object.keys(a)) if (k !== 'h') p(`${al}: unbekanntes Feld „${k}“`)
        if (typeof a.h !== 'string' || !/^[0-9a-f]{8}$/.test(a.h)) p(`${al}: h muss der Inhalts-Hash der Datei sein (8 Zeichen 0–9, a–f)`)
        else if (hashes.has(a.h)) p(`${al}: Aufnahme doppelt`)
        else hashes.add(a.h)
      })
      speakKeys.push(e.w)
    })

  // Etappen
  let stageCount = 0
  if (data.units !== undefined) {
    const pairKeys = Array.isArray(data.pairs) ? data.pairs.flatMap((e) => (isObject(e) && typeof e.w === 'string' ? [e.w] : [])) : []
    const shownTones = new Set<number>()
    const shownRules = new Set<string>()
    const stageIds = new Set<string>()
    const short = (label: string, v: unknown, max: number) => {
      if (typeof v === 'string' && [...v].length > max) p(`${label}: länger als ${max} Zeichen`)
    }
    list('units', data.units).forEach((u, ui) => {
      const ul = `units[${ui}]`
      if (!isObject(u)) return p(`${ul}: Objekt erwartet`)
      for (const k of Object.keys(u)) if (!UNIT_FIELDS.has(k)) p(`${ul}: unbekanntes Feld „${k}“`)
      if (typeof u.id !== 'string' || !/^[a-z0-9-]+$/.test(u.id)) p(`${ul}: id fehlt oder enthält mehr als a–z, 0–9 und -`)
      checkGermanText(`${ul}.title`, u.title).forEach(p)
      checkGermanText(`${ul}.text`, u.text).forEach(p)
      short(`${ul}.text`, u.text, MAX_UNIT_TEXT)
      const stages = list(`${ul}.stages`, u.stages)
      if (!stages.length) p(`${ul}: keine Etappen`)
      stages.forEach((st, si) => {
        const sl0 = `${ul}.stages[${si}]`
        if (!isObject(st)) return p(`${sl0}: Objekt erwartet`)
        stageCount++
        for (const k of Object.keys(st)) if (!STAGE_FIELDS.has(k)) p(`${sl0}: unbekanntes Feld „${k}“`)
        const id = st.id
        if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) p(`${sl0}: id fehlt oder enthält mehr als a–z, 0–9 und -`)
        else if (stageIds.has(id)) p(`${sl0}: id „${id}“ doppelt`)
        else stageIds.add(id)
        const sl = typeof id === 'string' ? `Etappe „${id}“` : sl0
        for (const f of ['title', 'glyph', 'goal']) checkGermanText(`${sl}.${f}`, st[f]).forEach(p)
        if (st.intro !== undefined) checkGermanText(`${sl}.intro`, st.intro).forEach(p)
        if (typeof st.glyph === 'string' && [...st.glyph].length > MAX_GLYPH) p(`${sl}: glyph länger als ${MAX_GLYPH} Zeichen`)
        short(`${sl}.goal`, st.goal, MAX_GOAL)
        short(`${sl}.intro`, st.intro, MAX_STAGE_INTRO)
        if (st.examples !== undefined) for (const k of list(`${sl}.examples`, st.examples)) known(`${sl}.examples`, k)
        if (st.tones !== undefined)
          for (const t of list(`${sl}.tones`, st.tones)) {
            if (![1, 2, 3, 4, 5].includes(t as number)) p(`${sl}.tones: ${JSON.stringify(t)} ist kein Ton (1–5)`)
            else shownTones.add(t as number)
          }
        if (st.rules !== undefined)
          for (const r of list(`${sl}.rules`, st.rules)) {
            if (typeof r !== 'string' || !ruleIds.has(r)) p(`${sl}.rules: keine Tonänderung mit id ${JSON.stringify(r)}`)
            else shownRules.add(r)
          }
        for (const f of ['contrasts', 'marks', 'pitfalls', 'speak'])
          if (st[f] !== undefined && typeof st[f] !== 'boolean') p(`${sl}.${f}: true oder false erwartet`)
        if (st.marks && !Array.isArray(data.marks)) p(`${sl}: zeigt Tonzeichen, aber marks fehlt`)
        if (st.pitfalls && !Array.isArray(data.pitfalls)) p(`${sl}: zeigt typische Fehler, aber pitfalls fehlt`)
        if (st.speak === true) {
          // Nachsprechen: genug Wörter je Ton 1–4 der Etappe in `speak`
          const own = Array.isArray(st.tones) ? (st.tones as number[]).filter((t) => t >= 1 && t <= 4) : []
          if (!own.length) p(`${sl}: speak braucht Töne 1–4 in tones`)
          for (const t of own) {
            const n = speakWords([t], speakKeys, makeRng(1)).length
            if (n < MIN_SPEAK_WORDS) p(`${sl}: nur ${n} Wörter zum Nachsprechen im ${t}. Ton (speak, mindestens ${MIN_SPEAK_WORDS})`)
          }
        }
        const drill = st.drill as ToneDrillKind
        if (!DRILL_KINDS.includes(drill)) return p(`${sl}: drill muss ${DRILL_KINDS.join(', ')} sein`)
        if (st.pool !== undefined && (drill !== 'pairs' || !PAIR_POOLS.includes(st.pool as PairPool)))
          p(`${sl}: pool nur bei drill „pairs“, und nur ${PAIR_POOLS.join(', ')}`)
        // genug Aufgaben für eine Runde
        let items = 0
        if (drill === 'tones') items = practice.filter((k) => typeof k === 'string' && singleTone(k) && singleTone(k) !== 5).length
        if (drill === 'contrast') {
          if (!st.contrasts) p(`${sl}: Die Runde „Hör den Unterschied“ braucht contrasts: true`)
          if (contrasts.length < MIN_STAGE_CONTRASTS) p(`${sl}: weniger als ${MIN_STAGE_CONTRASTS} Wortpaare`)
          items = contrasts.length * 2
        }
        if (drill === 'pairs') items = pairStagePool(pairKeys, st.pool as PairPool | undefined, makeRng(1)).length
        if (drill === 'marks') items = markRound(practice.filter((k): k is string => typeof k === 'string'), MIN_STAGE_ITEMS, makeRng(1)).length
        if (items < MIN_STAGE_ITEMS) p(`${sl}: nur ${items} Aufgaben für die Runde (mindestens ${MIN_STAGE_ITEMS})`)
      })
    })
    for (const t of seen) if (!shownTones.has(t)) p(`units: Der ${t === 5 ? 'neutrale Ton' : `${t}. Ton`} kommt in keiner Etappe vor`)
    for (const r of ruleIds) if (!shownRules.has(r)) p(`units: Die Tonänderung „${r}“ kommt in keiner Etappe vor`)
    for (const [i, r] of rules.entries()) if (isObject(r) && r.id === undefined) p(`rules[${i}]: id fehlt (für die Etappen)`)
  }

  return {
    summary: `${stageCount ? `${stageCount} Etappen, ` : ''}${seen.size} Töne, ${contrasts.length} Wortpaare, ${rules.length} Tonänderungen, ${practice.length} Wörter für die Hörübung${pairSummary}${speakKeys.length ? `, ${speakKeys.length} zum Nachsprechen` : ''}`,
    problems,
  }
}
