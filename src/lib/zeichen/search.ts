// Suche unter „Zeichen üben“ (aus Momozì, lib/data.ts und lib/library.ts): Wörter nach Zeichen, Pinyin (mit oder ohne
// Töne) oder deutscher Bedeutung finden, eine eingefügte Vokabelliste in Wörter zerlegen. Gesucht wird in den geprüften
// Wörtern (HSK 1–6 und Zusatzwörter) und auf Wunsch im Wörterbuch (HanDeDict, ungeprüft, in der App immer so
// gekennzeichnet). Reine Rechenlogik ohne Svelte-Zustand (Tests: search.test.ts).
import { inputToNumeric, normalizeNumeric, searchKey, toneSearchKey } from '../pinyin/pinyin.ts'
import { wordKey, type DictEntry, type Word } from '../types.ts'
import { shortMeaning } from './meaning.ts'

/** Ein Wort in der Bibliothek */
export interface LibItem {
  key: string
  word: Word
  /** Abzeichen der Herkunft: „HSK 1“ … „HSK 6“ oder „Zusatzwort“ (beide geprüft); fehlt beim Wörterbuch (ungeprüft) */
  source?: string
}

/** Eintrag im Suchformat */
export interface SearchEntry<T = unknown> {
  s: string
  n: string
  m: string
  /** Pinyin ohne Töne und Leerzeichen */
  pk: string
  /** Pinyin mit Tonziffern, ohne Leerzeichen */
  tk: string
  /** Bedeutung in Kleinbuchstaben */
  ml: string
  /**
   * Angezeigte Kurzbedeutung in Kleinbuchstaben: Treffer dort zählen mehr als in den weiteren Bedeutungen. Bei geprüften
   * Wörtern vorgegeben, im Wörterbuch erst bei Bedarf berechnet (shownLower).
   */
  pm?: string
  /** Malus für seltene Zeichen (rarity), wird zum Suchwert addiert */
  r?: number
  /** Zahl der Einträge, in denen das Wort steckt (compounds), bei Bedarf berechnet */
  c?: number
  /** zugehöriges Element (geprüfte Wörter) */
  item?: T
}

/**
 * Wie gebräuchlich ein Wort ist, geschätzt aus dem Wörterbuch selbst: in wie vielen Einträgen sein seltenstes Zeichen
 * vorkommt. 玉 steckt in 128 Wörtern, Zeichen wie 瑔 nur in ihrem eigenen Eintrag. Seltene Wörter rutschen so bei gleich
 * gutem Treffer nach unten (ähnlich wie Pleco nach Häufigkeit sortiert).
 */
function rarity(s: string, count: Map<string, number>): number {
  let min = Infinity
  for (const c of s) min = Math.min(min, count.get(c) ?? 0)
  return min <= 1 ? 0.6 : min <= 3 ? 0.4 : min <= 10 ? 0.2 : 0
}

/** Wörterbuch ins Suchformat bringen (einmal nach dem Laden) */
export function dictEntries(rows: readonly DictEntry[]): SearchEntry[] {
  const count = new Map<string, number>()
  for (const [s] of rows) for (const c of new Set(s)) count.set(c, (count.get(c) ?? 0) + 1)
  return rows.map(([s, n, m]) => ({ s, n, m, pk: searchKey(n), tk: toneSearchKey(n), ml: m.toLowerCase(), r: rarity(s, count) }))
}

/** Geprüfte Wörter ins Suchformat bringen; Treffer in der Hauptbedeutung zählen mehr */
export function itemEntries(items: readonly LibItem[]): SearchEntry<LibItem>[] {
  return items.map((item) => {
    const n = normalizeNumeric(item.word.n)
    const m = [item.word.m, item.word.x].filter(Boolean).join(' / ')
    return { s: item.word.s, n, m, pk: searchKey(n), tk: toneSearchKey(n), ml: m.toLowerCase(), pm: item.word.m.toLowerCase(), item }
  })
}

const CJK = /[㐀-鿿豈-﫿]/
const PINYIN_ONLY = /^[a-zA-ZüÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ0-5\s':]+$/
const HAS_TONE = /[0-5]|[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/

/** Kurzbedeutung, wie sie in der Liste steht (wordFromDict); wird am Eintrag gemerkt */
function shownLower(e: SearchEntry): string {
  if (e.pm === undefined) e.pm = (shortMeaning(e.m) || e.m).toLowerCase()
  return e.pm
}

/** Klammerzusätze entfernen: „italien (staat in süd europa)“ → „italien“ */
function stripParens(s: string): string {
  return s.replace(/\([^)]*\)?/g, ' ').replace(/\s+/g, ' ').trim()
}

function glossList(head: string): string[] {
  return head
    .split(/\s*[;/,]\s*/)
    .map((g) => g.replace(/[!?.…]+$/, '').trim())
    .filter(Boolean)
}

const sameGloss = (g: string, q: string) => g === q || g.replace(/^(sich|etw\.|jmdn\.|jmdm\.)\s+/i, '') === q

/**
 * Ist das Suchwort eine der Bedeutungen (ohne Klammerzusatz)? 0 = die einzige Bedeutung (咖啡 „Kaffee“), 0.1 = die erste
 * von mehreren, 0.2 = eine spätere; null = keine. `caseOk`: auch in Groß- und Kleinschreibung gleich.
 */
function glossTier(head: string, headCase: string, ql: string, q: string): { tier: number; caseOk: boolean } | null {
  const gl = glossList(head)
  const i = gl.findIndex((g) => sameGloss(g, ql))
  if (i < 0) return null
  const caseOk = sameGloss(glossList(headCase)[i] ?? '', q)
  return { tier: gl.length === 1 ? 0 : i === 0 ? 0.1 : 0.2, caseOk }
}

/**
 * In wie vielen anderen Einträgen steckt das Wort (日本 → 日本人, 日本语 …)? Grobes Maß dafür, wie gebräuchlich es ist;
 * entscheidet bei fast gleich guten Treffern (日本 vor 东洋 für „Japan“). Wird nur für die besten Treffer berechnet.
 */
function compounds(e: SearchEntry, pool: readonly SearchEntry[]): number {
  // Einzelzeichen stecken in sehr vielen Wörtern ganz anderer Bedeutung, das sagt über ihre eigene nichts
  if ([...e.s].length < 2) return 0
  if (e.c === undefined) {
    let n = 0
    for (const o of pool) if (o.s.length > e.s.length && o.s.includes(e.s)) n++
    e.c = n
  }
  return e.c
}

/** Sucht nach Zeichen, Pinyin (mit oder ohne Töne) oder deutscher Bedeutung; die besten Treffer zuerst */
export function search<E extends SearchEntry>(entries: readonly E[], query: string, limit = 60): E[] {
  const q = query.trim()
  if (!q) return []
  const hits: { e: E; score: number }[] = []

  if (CJK.test(q)) {
    for (const e of entries) {
      let score = -1
      if (e.s === q) score = 0
      else if (e.s.startsWith(q)) score = 1
      else if (e.s.includes(q)) score = 2
      if (score >= 0) hits.push({ e, score })
    }
  } else {
    const ql = q.toLowerCase()
    const pinyinish = PINYIN_ONLY.test(q)
    const pk = pinyinish ? searchKey(q) : ''
    const tk = pinyinish && HAS_TONE.test(q) ? toneSearchKey(inputToNumeric(q).numeric) : ''
    for (const e of entries) {
      let score = 99
      if (pk) {
        if (tk && e.tk === tk) score = 0
        else if (e.pk === pk) score = tk ? 1.2 : 0.4
        else if (pk.length >= 2 && e.pk.startsWith(pk)) score = 3.5
      }
      if (ql.length >= 2 && e.ml.includes(ql)) {
        // Klammerzusätze zählen nicht als Bedeutung: „Italien (Staat in Süd Europa)“ ist ein genauer Treffer für
        // „Italien“, „Turin (Stadt in Italien)“ dagegen nur eine Erklärung, sonst verdrängen hunderte Orte das Land
        const head = stripParens(e.ml)
        const i = head.indexOf(ql)
        let s2: number
        if (i >= 0) {
          const headCase = stripParens(e.m)
          const boundary = i === 0 || /[\s;/,"„-]/.test(head[i - 1])
          const g = glossTier(head, headCase, ql, q)
          s2 = g ? g.tier : boundary ? 2 : 4
          // Groß- und Kleinschreibung passt nicht: „gehen“ meint das Verb, nicht 竞走 „Gehen (Sportdisziplin)“,
          // „essen“ nicht die Stadt 埃森 „Essen“
          if (!(g ? g.caseOk : headCase.slice(i, i + q.length) === q)) s2 += 0.3
        } else {
          s2 = 5 // nur in einer Klammer-Erklärung
        }
        // Passt nur in den weiteren Bedeutungen, nicht in der angezeigten Kurzbedeutung (门 „Schule“ als Denkrichtung,
        // 宗 „Sekte, Schule“): nach hinten
        if (!shownLower(e).includes(ql)) s2 += 0.5
        if (s2 < score) score = s2
      }
      if (score < 99) hits.push({ e, score })
    }
  }

  for (const h of hits) h.score += [...h.e.s].length * 0.05 + (h.e.r ?? 0)
  hits.sort((a, b) => a.score - b.score)
  // fast gleich gute Spitzentreffer: das gebräuchlichere Wort zuerst (höchstens 0,15 Unterschied)
  const top = hits.slice(0, 12).filter((h) => h.score < 1)
  if (top.length > 1) {
    for (const h of top) h.score -= Math.min(0.15, 0.05 * Math.log10(1 + compounds(h.e, entries)))
    hits.sort((a, b) => a.score - b.score)
  }
  return hits.slice(0, limit).map((h) => h.e)
}

/** Wort aus einem Wörterbuch-Eintrag: Kurzbedeutung als m, alles als weitere Bedeutungen */
export function wordFromDict(e: Pick<SearchEntry, 's' | 'n' | 'm'>): Word {
  return { s: e.s, n: e.n, m: shortMeaning(e.m) || e.m, x: e.m }
}

export function itemFromDict(e: Pick<SearchEntry, 's' | 'n' | 'm'>): LibItem {
  const w = wordFromDict(e)
  return { key: wordKey(w), word: w }
}

export function groupBySimp<T>(list: readonly T[], simp: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>()
  for (const x of list) {
    const s = simp(x)
    const arr = m.get(s)
    if (arr) arr.push(x)
    else m.set(s, [x])
  }
  return m
}

const CJK_RUN = /[㐀-鿿豈-﫿]+/g

/**
 * Zusammenhängende Zeichenfolge in bekannte Wörter zerlegen: möglichst wenige Teile, bei Gleichstand mehr geprüfte
 * Wörter und ausgewogenere Längen (谢谢你好 → 谢谢 + 你好).
 */
function segment(run: string, known: (s: string) => boolean, isReviewed: (s: string) => boolean): string[] {
  const chars = [...run]
  const n = chars.length
  type Best = { parts: number; reviewed: number; maxLen: number; prev: number }
  const best: (Best | null)[] = Array(n + 1).fill(null)
  best[0] = { parts: 0, reviewed: 0, maxLen: 0, prev: -1 }
  const better = (a: Best, b: Best | null) =>
    !b || a.parts < b.parts || (a.parts === b.parts && (a.reviewed > b.reviewed || (a.reviewed === b.reviewed && a.maxLen < b.maxLen)))
  for (let i = 0; i < n; i++) {
    const cur = best[i]
    if (!cur) continue
    for (let len = 1; len <= Math.min(8, n - i); len++) {
      const w = chars.slice(i, i + len).join('')
      if (len > 1 && !known(w)) continue
      const cand: Best = { parts: cur.parts + 1, reviewed: cur.reviewed + (isReviewed(w) ? 1 : 0), maxLen: Math.max(cur.maxLen, len), prev: i }
      if (better(cand, best[i + len])) best[i + len] = cand
    }
  }
  const out: string[] = []
  for (let j = n; j > 0; j = best[j]!.prev) out.unshift(chars.slice(best[j]!.prev, j).join(''))
  return out
}

/**
 * Schriftzeichen-Wörter aus einem eingefügten Text holen (Vokabelliste aus dem Kurs). Pinyin, Übersetzungen, Nummern usw.
 * dürfen mit drinstehen. Zeichenfolgen, die kein bekanntes Wort sind, werden zerlegt.
 */
export function tokenize(text: string, known: (s: string) => boolean, isReviewed: (s: string) => boolean = () => false): string[] {
  const out: string[] = []
  for (const run of text.match(CJK_RUN) ?? []) {
    if (known(run)) out.push(run)
    else out.push(...segment(run, known, isReviewed))
  }
  return [...new Set(out)]
}

export interface PasteEntry {
  token: string
  /** 0 = nicht gefunden, 1 = eindeutig, mehr = Lesung wählen */
  options: LibItem[]
}

/** Geprüfte Wörter haben Vorrang (geprüfte Bedeutung, Aussprache), sonst das Wörterbuch */
export function matchTokens(
  tokens: readonly string[],
  reviewedBySimp: ReadonlyMap<string, LibItem[]>,
  dictBySimp: ReadonlyMap<string, Pick<SearchEntry, 's' | 'n' | 'm'>[]>,
): PasteEntry[] {
  return tokens.map((token) => {
    const own = reviewedBySimp.get(token)
    if (own?.length) return { token, options: own }
    const seen = new Set<string>()
    const options: LibItem[] = []
    for (const e of dictBySimp.get(token) ?? []) {
      const it = itemFromDict(e)
      if (!seen.has(it.key)) {
        seen.add(it.key)
        options.push(it)
      }
    }
    return { token, options }
  })
}
