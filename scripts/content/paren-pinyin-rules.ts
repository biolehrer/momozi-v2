// Pinyin in Klammern hinter chinesischen Zeichen in Erklärtexten, Kultur-Karten und Übersetzungen: „高考 (gāokǎo)“.
// Linie wie in Lehrbüchern und Wörterbüchern: Silben eines Wortes zusammen (GB/T 16159, Apostroph vor a/o/e mitten im
// Wort), Töne in der Grundform; nur 一 und 不 dürfen wie gesprochen stehen (yìqǐ, bú shì). Die gesprochene Form mit
// Tonänderung zeigt die App über den Zeichen (orange markiert), in der Klammer wäre sie nicht als Änderung erkennbar.
// Klammern, deren Inhalt kein Pinyin ist („Uhr“, „Yīng von English“), bleiben unberührt.
import { inputToNumeric } from '../../src/lib/pinyin/pinyin.ts'
import { SYLLABLES } from '../../src/lib/pinyin/syllables.ts'
import { checkPinyin, isHan, type Problems, type Readings } from './rules.ts'

const MARKED = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙ]/
const PAREN = /[(（]([^()（）]*)[)）]/g

/** Ein Wort aus Pinyin in Silben zerlegen („gāokǎo“ -> gāo, kǎo); Apostroph trennt fest. undefined: kein Pinyin */
export function splitMarked(token: string): string[] | undefined {
  const out: string[] = []
  for (const part of token.split(/['’-]/)) {
    const syls = splitPart(part)
    if (!syls) return undefined
    out.push(...syls)
  }
  return out
}

function baseOf(s: string): string {
  return inputToNumeric(s).numeric.replace(/[0-5]$/, '').toLowerCase()
}

const VOWEL_START = /^[aoeāáǎàēéěèōóǒò]/i

/**
 * Silben eines Wortteils ohne Apostroph. Mitten im Wort beginnt keine Silbe mit a, o oder e (sonst stünde ein Apostroph):
 * „Lìnà“ ist lì-nà, nicht lìn-à. Nur wenn es so nicht aufgeht, ist eine solche Silbe erlaubt (`loose`), und die Prüfung
 * meldet den fehlenden Apostroph.
 */
function splitPart(part: string, loose = false): string[] | undefined {
  if (!part) return undefined
  const chars = [...part]
  // längste Silbe zuerst, mit Rücksprung; höchstens ein Tonzeichen je Silbe; Erhua-r am Wortende
  const go = (i: number): string[] | undefined => {
    if (i === chars.length) return []
    for (let j = Math.min(chars.length, i + 6); j > i; j--) {
      const syl = chars.slice(i, j).join('')
      if ([...syl].filter((c) => MARKED.test(c)).length > 1) continue
      if (i && !loose && VOWEL_START.test(syl)) continue
      const base = baseOf(syl)
      if ((i || j < chars.length) && /^(n|ng|m|hm|hng)$/.test(base)) continue // 嗯 n, 呣 m nur allein
      if (!(SYLLABLES.has(base) || (base === 'r' && j === chars.length && i > 0))) continue
      const rest = go(j)
      if (rest) return [syl, ...rest]
    }
    return undefined
  }
  return go(0) ?? (loose ? undefined : splitPart(part, true))
}

export interface ParenContext {
  readings: Readings
  /** von Hand geprüfte Lesungen („踏|ta1“) */
  exceptions: ReadonlySet<string>
  /** Wörter mit mehreren Silben (Zeichen), die in der Klammer zusammenstehen müssen */
  words: ReadonlySet<string>
  /** Stellen, an denen ein bekanntes Wort getrennt stehen darf: „一点|yī diǎn“ (mit Grund in der Datei) */
  apart: ReadonlySet<string>
}

/**
 * Eine Silbe ohne Tonzeichen hinter genau einem Zeichen liest die App als leichten Ton (过 (guo), 了 (le), src/lib/zh-text.ts
 * readingOf): Das Zeichen muss diese Lesung haben. Alles andere ohne Tonzeichen ist kein Pinyin und bleibt Text.
 */
function lightSyllable(label: string, text: string, at: number, inner: string, ctx: ParenContext): Problems {
  if (!/^[a-zü]+$/i.test(inner) || !SYLLABLES.has(baseOf(inner))) return []
  const before = text.slice(0, at).trimEnd()
  const chars = [...before]
  const ch = chars[chars.length - 1]
  if (!ch || !isHan(ch) || (chars.length > 1 && isHan(chars[chars.length - 2]))) return []
  return checkPinyin(ch, `${baseOf(inner)}5`, ctx.readings, ctx.exceptions).map((p) => `${label}: „${ch} (${inner})“: ${p}`)
}

/** Alle Pinyin-Klammern in einem Text prüfen */
export function checkParenPinyin(label: string, text: string, ctx: ParenContext): Problems {
  const problems: Problems = []
  for (const m of text.matchAll(PAREN)) {
    const inner = m[1].trim()
    if (!MARKED.test(inner)) {
      problems.push(...lightSyllable(label, text, m.index, inner, ctx))
      continue
    }
    const tokens = inner.split(/\s+/).filter(Boolean)
    const split = tokens.map((t) => splitMarked(t.replace(/[,，.;!?]+$/, '')))
    if (split.some((s) => !s)) continue // kein reines Pinyin
    const syls = split.flat() as string[]
    // die Zeichen direkt davor, eins je Silbe (Erhua-r gehört zu 儿); Satzzeichen und Leerraum zählen nicht
    const before = [...text.slice(0, m.index)]
    const han: string[] = []
    for (let i = before.length - 1; i >= 0 && han.length < syls.length; i--) {
      const ch = before[i]
      if (isHan(ch)) han.unshift(ch)
      else if (/[\p{L}\p{N}]/u.test(ch)) break
    }
    const hanzi = han.join('')
    const where = `${label}: „${hanzi} (${inner})“`
    if (han.length < syls.length) {
      if (han.length) problems.push(`${where}: ${syls.length} Silben, aber nur ${han.length} Zeichen davor`)
      continue
    }
    const numeric = syls.map((s) => (baseOf(s) === 'r' ? 'r5' : inputToNumeric(s).numeric)).join(' ')
    for (const p of checkPinyin(hanzi, numeric, ctx.readings, ctx.exceptions)) problems.push(`${where}: ${p}`)

    // bekannte Wörter zusammen
    const tokenOf = split.flatMap((s, ti) => s!.map(() => ti))
    for (let i = 0; i < han.length; ) {
      let len = 0
      for (let l = Math.min(han.length - i, 6); l > 1; l--)
        if (ctx.words.has(han.slice(i, i + l).join(''))) {
          len = l
          break
        }
      if (!len) {
        i++
        continue
      }
      const word = han.slice(i, i + len).join('')
      if (tokenOf[i] !== tokenOf[i + len - 1]) {
        const shown = syls.slice(i, i + len).join(' ')
        if (!ctx.apart.has(`${word}|${shown}`)) problems.push(`${where}: ${word} ist ein Wort, sein Pinyin steht zusammen (${shown.replace(/ /g, '')})`)
      }
      i += len
    }
    // Apostroph vor a, o, e mitten im Wort
    split.forEach((t, ti) => {
      const parts = tokens[ti].replace(/[,，.;!?]+$/, '').split(/['’-]/)
      for (const part of parts)
        (splitPart(part) ?? []).forEach((x, k, all) => {
          if (k && VOWEL_START.test(x)) problems.push(`${where}: vor „${x}“ fehlt der Apostroph (${all.slice(0, k).join('')}’${all.slice(k).join('')})`)
        })
      void t
    })
  }
  return problems
}

/** Alle Texte einer Inhaltsdatei durchgehen (Pfad im Fehler, damit man die Stelle findet) */
export function checkParenPinyinIn(file: string, data: unknown, ctx: ParenContext): Problems {
  const problems: Problems = []
  const walk = (v: unknown, at: string) => {
    if (typeof v === 'string') {
      if (/[(（]/.test(v)) problems.push(...checkParenPinyin(`${file} ${at}`, v, ctx))
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`))
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k)
  }
  walk(data, '')
  return problems
}
