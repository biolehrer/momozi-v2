// Sätze: gesprochenes Pinyin lesen, Anzeige-Pinyin ableiten, Satz in Wörter und Satzzeichen zerlegen.
// Wird von der App und von der Inhaltsprüfung genutzt, deshalb nur abstreifbares TypeScript und Importe mit Endung.
import { splitNumeric } from './pinyin/pinyin.ts'
import type { Word } from './types.ts'

/** Satzzeichen, Symbole und Leerraum: werden nicht gelesen (wie in scripts/content/rules.ts) */
export const SILENT = /[\s\p{P}\p{S}]/u

/** Chinesische Satzzeichen und ihre Schreibweise im gesprochenen Pinyin; andere (Anführungszeichen) zählen nicht */
export const PUNCT_SPOKEN: Readonly<Record<string, string>> = {
  '，': ',',
  '、': ',',
  '。': '.',
  '？': '?',
  '！': '!',
  '：': ':',
  '；': ';',
}

export type SpokenToken = { kind: 'word'; syllables: string[] } | { kind: 'punct'; text: string }

const isPunctToken = (t: string) => /^[\p{P}]+$/u.test(t) && !t.includes('/')

/**
 * Gesprochenes Pinyin zerlegen: "ni2 hao3 , wo3/jiao4/Bao3 luo2 ." → Wort [ni2 hao3], Satzzeichen „,“,
 * Wort [wo3], Wort [jiao4], Wort [Bao3 luo2], Satzzeichen „.“. Leere Wörter (z. B. „//“) bleiben als leere Liste
 * erhalten, damit die Inhaltsprüfung sie melden kann.
 */
export function parseSpoken(spoken: string): SpokenToken[] {
  const out: SpokenToken[] = []
  let run: string[] = []
  const flush = () => {
    if (!run.length) return
    for (const w of run.join(' ').split('/')) out.push({ kind: 'word', syllables: splitNumeric(w) })
    run = []
  }
  for (const t of spoken.trim().split(/\s+/).filter(Boolean)) {
    if (isPunctToken(t)) {
      flush()
      out.push({ kind: 'punct', text: t })
    } else run.push(t)
  }
  flush()
  return out
}

/** Silben je Wort (ohne Satzzeichen) */
export function spokenWords(spoken: string): string[][] {
  return parseSpoken(spoken).flatMap((t) => (t.kind === 'word' ? [t.syllables] : []))
}

/** Satzzeichen eines chinesischen Satzes in der Schreibweise des gesprochenen Pinyins */
export function zhPunctuation(zh: string): string[] {
  return [...zh].flatMap((ch) => (PUNCT_SPOKEN[ch] ? [PUNCT_SPOKEN[ch]] : []))
}

/** Nur die gelesenen Zeichen (ohne Satzzeichen und Leerraum) */
export function plainHanzi(text: string): string {
  return [...text].filter((ch) => !SILENT.test(ch)).join('')
}

const toneOf = (syl: string): number => {
  const m = syl.match(/([0-5])$/)
  return m ? (m[1] === '0' ? 5 : Number(m[1])) : 5
}
const baseOf = (syl: string): string => syl.replace(/[0-5]$/, '')

/**
 * Anzeige-Pinyin einer Silbe: Ton wie gesprochen (一/不-Wechsel, neutraler Ton), nur den 3.-Ton-Sandhi
 * (3 → 2 vor einem 3. Ton) zeigt die App wie in Lehrbüchern üblich nicht an. Schreibweise (Großbuchstaben bei
 * Namen, ü) kommt aus der Grundform.
 */
export function displaySyllable(citation: string, spoken: string | undefined): string {
  if (!spoken) return citation
  const c = toneOf(citation)
  const s = toneOf(spoken)
  const tone = c === 3 && s === 2 ? 3 : s
  return `${baseOf(citation)}${tone}`
}

export interface SentenceChar {
  ch: string
  /** Silbe für die Anzeige, Zahlenschreibweise ("hao3", "r5" bei Erhua) */
  syl: string
}

export type SentencePart =
  | { kind: 'word'; key: string; index: number; word?: Word; chars: SentenceChar[] }
  | { kind: 'punct'; text: string }

/** öffnende Satzzeichen: Sie enden keine Zeile (wrapGroups) */
const OPENING_PUNCT = new Set([...'“‘《（「『'])

/**
 * Teile eines Satzes zu Gruppen, die beim Umbrechen zusammenbleiben (wie im Chinesischen üblich): Satzzeichen beginnen
 * keine Zeile, sie hängen am Wort davor; öffnende Anführungszeichen und Klammern enden keine, sie hängen am Wort danach.
 */
export function wrapGroups(parts: readonly SentencePart[]): SentencePart[][] {
  const groups: SentencePart[][] = []
  let open: SentencePart[] = []
  for (const p of parts) {
    if (p.kind === 'punct' && OPENING_PUNCT.has(p.text)) open.push(p)
    else if (p.kind === 'punct' && groups.length && !open.length) groups[groups.length - 1].push(p)
    else {
      groups.push([...open, p])
      open = []
    }
  }
  if (open.length) groups.push(open)
  return groups
}

/**
 * Satz für die Anzeige zerlegen: Wörter (mit Anzeige-Pinyin je Zeichen) und Satzzeichen in der Reihenfolge von zh.
 * `lookup` liefert das Wort zu einem Schlüssel (HSK-Liste oder Zusatzwörter).
 */
export function sentenceParts(
  s: { zh: string; words: readonly string[]; spoken: string },
  lookup: (key: string) => Word | undefined,
): SentencePart[] {
  const spoken = spokenWords(s.spoken)
  const parts: SentencePart[] = []
  const chars = [...s.zh]
  let pos = 0
  const punct = (ch: string) => {
    const last = parts[parts.length - 1]
    if (last?.kind === 'punct') last.text += ch
    else parts.push({ kind: 'punct', text: ch })
  }
  s.words.forEach((key, index) => {
    const word = lookup(key)
    const hanzi = [...(word?.s ?? key.split('|')[0])]
    while (pos < chars.length && SILENT.test(chars[pos])) punct(chars[pos++])
    const citation = splitNumeric(word?.n ?? key.split('|')[1] ?? '')
    const said = spoken[index]?.length === citation.length ? spoken[index] : undefined
    const wordChars = hanzi.map((ch, i) => ({
      ch: chars[pos + i] ?? ch,
      syl: citation[i] ? displaySyllable(citation[i], said?.[i]) : '',
    }))
    pos += hanzi.length
    parts.push({ kind: 'word', key, index, word, chars: wordChars })
  })
  // Satzzeichen am Ende (andere Zeichen bleiben laut Inhaltsprüfung nicht übrig)
  while (pos < chars.length) punct(chars[pos++])
  return parts
}
