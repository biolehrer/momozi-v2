// Sätze: gesprochenes Pinyin lesen, Anzeige-Pinyin ableiten, Satz in Wörter und Satzzeichen zerlegen.
// Wird von der App und von der Inhaltsprüfung genutzt, deshalb nur abstreifbares TypeScript und Importe mit Endung.
import { splitNumeric } from './pinyin/pinyin.ts'
import { shifted, thirdToneSandhi } from './pinyin/tone-shift.ts'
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

export interface SentenceChar {
  ch: string
  /** Silbe für die Anzeige, wie gesprochen, Zahlenschreibweise ("hao3", "r5" bei Erhua) */
  syl: string
  /** Grundform aus dem Wörterbuch, wenn die Silbe hier anders klingt (lib/pinyin/tone-shift.ts) */
  base?: string
}

export type SentencePart =
  | { kind: 'word'; key: string; index: number; word?: Word; chars: SentenceChar[] }
  | { kind: 'punct'; text: string }

/** öffnende Satzzeichen: Sie enden keine Zeile (wrapGroups) */
const OPENING_PUNCT = new Set([...'“‘《（「『'])

/** Zahlwörter (auch 第一, 两, 几): Sie bleiben beim Umbrechen beim Wort danach */
const NUMERAL = /^第?[0-9一二三四五六七八九十百千万两零几]+$/u
/** Zählwörter und Zusätze nach einer Zahl, die ebenfalls beim Wort danach bleiben (五号楼, 三个人) */
const AFTER_NUMERAL = new Set([...'个号本块口岁件张只条位杯次点分斤元毛双辆碗层'])

const hanziOf = (p: SentencePart) => (p.kind === 'word' ? p.key.split('|')[0] : '')
/** 小 und 老 vor einem Familiennamen (小刘, 老李): Die Anrede bleibt beim Namen */
const TITLE = new Set(['小', '老'])
/** Eigenname: Das Wörterbuch schreibt sein Pinyin groß (Liu2, Hao4 ran2) */
const isName = (p: SentencePart) => p.kind === 'word' && /^\p{Lu}/u.test(p.word?.n ?? '')

/**
 * Teile eines Satzes zu Gruppen, die beim Umbrechen zusammenbleiben (wie im Chinesischen üblich): Satzzeichen beginnen
 * keine Zeile, sie hängen am Wort davor; öffnende Anführungszeichen und Klammern enden keine, sie hängen am Wort danach.
 * Eine Zahl bleibt bei ihrem Wort (三楼, 五号楼, 三个人), 小 und 老 bei einem Wort aus einem Zeichen danach (小刘, 老李:
 * die Anrede mit dem Namen), Familien- und Vorname bleiben beisammen (刘浩然: zwei Namenswörter, im Wörterbuch groß
 * geschrieben, folgen aufeinander), und ein einzelnes Zeichen am Satzende steht nie allein in der letzten Zeile (做饭。 statt
 * 饭。 allein): Es bleibt beim Wort davor. Sonst darf jede Wortgrenze umbrechen, wie im chinesischen Satz zwischen
 * beliebigen Zeichen.
 */
export function wrapGroups(parts: readonly SentencePart[]): SentencePart[][] {
  const groups: SentencePart[][] = []
  let open: SentencePart[] = []
  /** das letzte Wort war eine Zahl (oder ein Zählwort nach ihr): das nächste Wort kommt in dieselbe Gruppe */
  let glue = false
  /** das letzte Wort war 小 oder 老: ein Wort aus einem Zeichen kommt in dieselbe Gruppe */
  let title = false
  /** das letzte Wort war ein Name: ein Name danach kommt in dieselbe Gruppe */
  let name = false
  for (const p of parts) {
    if (p.kind === 'punct' && OPENING_PUNCT.has(p.text)) {
      open.push(p)
      glue = false
    } else if (p.kind === 'punct' && groups.length && !open.length) {
      groups[groups.length - 1].push(p)
      glue = false
    } else if ((glue || (title && [...hanziOf(p)].length === 1) || (name && isName(p))) && p.kind === 'word' && !open.length) {
      groups[groups.length - 1].push(p)
      glue = glue && AFTER_NUMERAL.has(hanziOf(p))
    } else {
      groups.push([...open, p])
      open = []
      glue = p.kind === 'word' && NUMERAL.test(hanziOf(p))
    }
    title = p.kind === 'word' && TITLE.has(hanziOf(p))
    name = isName(p)
  }
  if (open.length) groups.push(open)
  // ein Zeichen allein am Ende (mit Satzzeichen) bleibt beim Wort davor
  const last = groups[groups.length - 1]
  const before = groups[groups.length - 2]
  if (before?.some((x) => x.kind === 'word') && last.filter((x) => x.kind === 'word').length === 1 && [...hanziOf(last.find((x) => x.kind === 'word')!)].length === 1)
    groups.splice(-2, 2, [...groups[groups.length - 2], ...last])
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
    const alone = said ?? thirdToneSandhi(citation)
    const alts = (word?.a ?? []).map(splitNumeric).filter((a) => a.length === citation.length)
    const wordChars = hanzi.map((ch, i) => {
      const c = chars[pos + i] ?? ch
      return citation[i] ? { ch: c, ...shifted(c, citation[i], alone[i], alts.map((a) => a[i])) } : { ch: c, syl: '' }
    })
    pos += hanzi.length
    parts.push({ kind: 'word', key, index, word, chars: wordChars })
  })
  // Satzzeichen am Ende (andere Zeichen bleiben laut Inhaltsprüfung nicht übrig)
  while (pos < chars.length) punct(chars[pos++])
  return parts
}
