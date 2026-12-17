// Nachgebaute Pinyin-Eingabe für die Übung „Zeichen tippen“: Man tippt Pinyin ohne Töne (ü als v, ' trennt Silben)
// und wählt die Zeichen aus einer Leiste, wie auf einer chinesischen Handytastatur. Hier steckt nur die Rechenlogik:
// Getipptes in Silben zerlegen, die Leiste füllen, ein Stück übernehmen, die Antwort bewerten. Reine Funktionen ohne
// Svelte-Zustand, damit sie sich testen lassen.
//
// Die Leiste (imeCandidates) zeigt wie eine echte Tastatur zuerst Wörter für die längste getippte Silbenfolge, dann für
// kürzere, zuletzt einzelne Zeichen der ersten Silbe; ein gewähltes Stück verbraucht seine Silben, der Rest bleibt
// getippt. Anders als eine echte Tastatur, damit die Übung fair bleibt:
// - nur Einträge aus dem Index, und den baut die App aus den geprüften HSK-Listen, nie aus dem Wörterbuch (dict.json),
// - erst bei ganzen Silben und ohne Abkürzungen (py → 朋友 wäre zu leicht),
// - nicht nach Häufigkeit sortiert, sonst stünde das Richtige fast immer vorn: Gelerntes zuerst, dann niedrige
//   HSK-Stufen, je Gruppe gemischt (fester Startwert je Silbenfolge, damit beim Tippen nichts springt),
// - das erwartete nächste Stück steht immer darin, solange das bisher Gewählte stimmt,
// - beim Hören (audio) nichts, was genau so klingt wie das erwartete Stück (他 / 她 / 它): Dann entscheidet der Ton,
// - `exclude` nimmt weitere heraus, bei deutscher Vorgabe alles, was dasselbe bedeutet.
import { makeRng, seedFrom, shuffle } from '../rng.ts'
import { SYLLABLES } from '../pinyin/syllables.ts'

/** Ausrufe-Silben (嗯 ng, 呣 m …): Tastaturen führen sie unter anderen Buchstaben, getippt werden sie hier nicht */
const INTERJECTIONS: ReadonlySet<string> = new Set(['m', 'n', 'ng', 'hm', 'hng'])
/** Erhua (哪儿 na3 r5): r hängt an der Silbe davor; getippt als „nar“ oder „naer“ */
const ERHUA = 'r'

/** Silben, die man tippen kann: alle Silben ohne Ausrufe, dazu das r der Erhua (nur nach einer Silbe) */
export const IME_SYLLABLES: ReadonlySet<string> = new Set([...[...SYLLABLES].filter((s) => !INTERJECTIONS.has(s)), ERHUA])

/** höchstens so viele Wörter je Silbenfolge, Zeichen je Silbe und Einträge in der ganzen Leiste */
export const WORD_GROUP_MAX = 4
export const CHAR_GROUP_MAX = 6
export const BAR_MAX = 9

/** Silben ohne Ton, klein: "Zhong1 guo2" → ["zhong", "guo"], "na3 r5" → ["na", "r"] */
export function plainSyllables(n: string): string[] {
  return n
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => s.replace(/[1-5]$/, ''))
}

/** Was man für ein Wort tippt: Silben ohne Ton aneinander ("zhidao", "nv", "nar") */
export function typedPinyin(n: string): string {
  return plainSyllables(n).join('')
}

/** Lässt sich das Wort so tippen? Nicht bei Ausrufe-Silben (嗯) und wenn Zeichen und Silben nicht zusammenpassen */
export function canType(w: { s: string; n: string }): boolean {
  const syl = plainSyllables(w.n)
  return syl.length === [...w.s].length && syl.every((s, i) => IME_SYLLABLES.has(s) && (s !== ERHUA || i > 0))
}

/** Eintrag der Leiste: Wort oder einzelnes Zeichen mit seinen Lesungen (Zahlenschreibweise, klein) und HSK-Stufe */
export interface ImeEntry {
  text: string
  reads: string[]
  level: number
}

export interface ImeIndex {
  /** Wörter aus mindestens zwei Silben je Silbenfolge ohne Töne ("zhi dao"; Erhua auch mit "er") */
  words: Map<string, ImeEntry[]>
  /** einzelne Zeichen je Silbe ohne Ton ("zhi"), aus allen Wörtern zusammengetragen */
  chars: Map<string, Map<string, ImeEntry>>
}

/** Index aus Wörtern mit ihrer HSK-Stufe; `a` sind weitere richtige Lesungen (Word.a) */
export function buildImeIndex(words: Iterable<{ s: string; n: string; a?: readonly string[]; level: number }>): ImeIndex {
  const index: ImeIndex = { words: new Map(), chars: new Map() }
  for (const w of words) {
    for (const n of [w.n, ...(w.a ?? [])]) {
      if (!canType({ s: w.s, n })) continue
      const read = n.toLowerCase()
      const syl = plainSyllables(n)
      const chars = [...w.s]
      if (syl.length > 1) {
        const keys = [syl.join(' ')]
        if (syl.includes(ERHUA)) keys.push(syl.map((s) => (s === ERHUA ? 'er' : s)).join(' '))
        for (const key of keys) addEntry(index.words, key, w.s, read, w.level)
      }
      const reads = read.split(/\s+/)
      chars.forEach((c, i) => {
        if (syl[i] === ERHUA) return
        let byChar = index.chars.get(syl[i])
        if (!byChar) index.chars.set(syl[i], (byChar = new Map()))
        const e = byChar.get(c)
        if (!e) byChar.set(c, { text: c, reads: [reads[i]], level: w.level })
        else {
          if (!e.reads.includes(reads[i])) e.reads.push(reads[i])
          e.level = Math.min(e.level, w.level)
        }
      })
    }
  }
  return index
}

function addEntry(map: Map<string, ImeEntry[]>, key: string, text: string, read: string, level: number) {
  let list = map.get(key)
  if (!list) map.set(key, (list = []))
  const e = list.find((x) => x.text === text)
  if (!e) list.push({ text, reads: [read], level })
  else {
    if (!e.reads.includes(read)) e.reads.push(read)
    e.level = Math.min(e.level, level)
  }
}

/** eine getippte Silbe und wo sie im Getippten endet */
export interface Segment {
  syl: string
  end: number
}

/**
 * Getipptes in ganze Silben zerlegen: der längste Anfang, der sich ganz in Silben zerlegen lässt, bei Gleichstand mit
 * den wenigsten Silben ("xian" = xian, "xi'an" = xi + an). Was danach kommt (eine angefangene Silbe), bleibt übrig.
 */
export function segmentPinyin(buf: string): Segment[] {
  const n = buf.length
  const best: (Segment[] | null)[] = Array.from({ length: n + 1 }, () => null)
  best[0] = []
  for (let i = 0; i < n; i++) {
    const here = best[i]
    if (!here) continue
    if (buf[i] === "'") {
      if (!best[i + 1] || best[i + 1]!.length > here.length) best[i + 1] = here
      continue
    }
    for (let len = 6; len >= 1; len--) {
      const s = buf.slice(i, i + len)
      if (s.length < len || s.includes("'") || !IME_SYLLABLES.has(s) || (s === ERHUA && here.length === 0)) continue
      const next = [...here, { syl: s, end: i + len }]
      if (!best[i + len] || best[i + len]!.length > next.length) best[i + len] = next
    }
  }
  for (let i = n; i > 0; i--) if (best[i]?.length) return best[i]!
  return []
}

/** Was getippt werden soll: Zeichen, ihre Lesungen (klein, mit Ton) und wo die Wörter enden (gezählt in Zeichen) */
export interface ImeTarget {
  chars: string[]
  reads: string[]
  ends: number[]
}

/** Ziel aus einem Wort oder den Wörtern eines Satzes (ohne Satzzeichen; die stehen in der Übung fest) */
export function imeTarget(words: readonly { s: string; n: string }[]): ImeTarget {
  const t: ImeTarget = { chars: [], reads: [], ends: [] }
  for (const w of words) {
    t.chars.push(...w.s)
    t.reads.push(...w.n.toLowerCase().split(/\s+/).filter(Boolean))
    t.ends.push(t.chars.length)
  }
  return t
}

/**
 * Lässt sich das Wort mit der Leiste aus `index` tippen? Als ganzes Wort oder Zeichen für Zeichen: Jede Silbe muss
 * passen (canType) und jedes Zeichen in einem Wort des Index vorkommen, mit dieser Silbe (Töne egal, wie beim Tippen).
 * So geht auch 没, das als eigenes Wort in keiner HSK-Liste steht, über 没有.
 */
export function typeableWith(index: ImeIndex, w: { s: string; n: string }): boolean {
  if (!canType(w)) return false
  const syl = plainSyllables(w.n)
  return [...w.s].every((c, i) => syl[i] === ERHUA || !!index.chars.get(syl[i])?.has(c))
}

/**
 * Welches von mehreren richtigen Zielen (andere Wortstellung, gleichwertiges Wort) gerade getippt wird: das erste, zu dem
 * das Gewählte passt und dessen nächste Silben mit dem Getippten beginnen; sonst das erste, zu dem das Gewählte passt;
 * sonst das erste. Danach richtet sich, welches Stück die Leiste sicher zeigt (imeCandidates, `target`).
 */
export function pickTarget(targets: readonly ImeTarget[], committed: string, buf: string): ImeTarget {
  const done = [...committed]
  const fits = targets.filter((t) => done.length <= t.chars.length && done.every((c, i) => c === t.chars[i]))
  const typed = segmentPinyin(buf).map((s) => s.syl)
  const next = fits.find((t) => {
    const want = t.reads.slice(done.length, done.length + typed.length).map((r) => r.replace(/[1-5]$/, ''))
    return want.length === typed.length && want.every((r, i) => r === typed[i])
  })
  return next ?? fits[0] ?? targets[0]
}

export interface CandidateOptions {
  /** Was getippt werden soll: Sein nächstes Stück steht immer in der Leiste, solange `committed` dazu passt */
  target?: ImeTarget
  /** schon gewählte Zeichen */
  committed?: string
  /** Hörübung: nichts, was genau so klingt wie das erwartete Stück */
  audio?: boolean
  /** weitere Einträge, die nicht in die Leiste dürfen (bei deutscher Vorgabe: was dasselbe bedeutet) */
  exclude?: (text: string) => boolean
  /** gelernt? Gelerntes kommt zuerst in die Leiste */
  known?: (text: string) => boolean
  /** Startwert fürs Mischen (z. B. je Aufgabe), damit nicht immer dieselbe Reihenfolge kommt */
  seed?: number
  /**
   * Satz tippen: Wortgruppen vorschlagen, wenn das Getippte mehrere Wörter des Ziels ganz enthält (phraseCandidates),
   * wie eine echte Tastatur, die 他是中国人 auf einmal anbietet
   */
  phrases?: boolean
}

/** Eintrag der Leiste und bis wohin er das Getippte verbraucht */
export interface Candidate {
  text: string
  end: number
}

/** Das erwartete nächste Stück zu `k` Silben, wenn das bisher Gewählte stimmt: ein Zeichen oder der Rest des Worts */
function expected(target: ImeTarget | undefined, committed: string, key: string, k: number): { text: string; read: string } | null {
  if (!target) return null
  const done = [...committed]
  if (done.length > target.chars.length || done.some((c, i) => c !== target.chars[i])) return null
  const at = done.length
  const nextEnd = target.ends.find((e) => e > at)
  if (nextEnd === undefined || at + k > target.chars.length || (k > 1 && at + k !== nextEnd)) return null
  const reads = target.reads.slice(at, at + k)
  if (reads.map((r) => r.replace(/[1-5]$/, '')).join(' ') !== key) return null
  return { text: target.chars.slice(at, at + k).join(''), read: reads.join(' ') }
}

/** höchstens so viele Wortgruppen in der Leiste (die richtige und Abwandlungen) */
export const PHRASE_MAX = 3

/**
 * Wortgruppen für einen Satz: Enthält das Getippte die Silben der nächsten zwei oder mehr Wörter des Ziels (und stimmt
 * das bisher Gewählte), steht die Gruppe dieser Wörter in der Leiste, dazu Abwandlungen, in denen ein Wort durch ein
 * gleich getipptes anderes ersetzt ist (他是 / 她是). Ohne Abwandlung keine Gruppe: Sonst verriete sie, dass alles stimmt.
 */
export function phraseCandidates(segs: readonly Segment[], index: ImeIndex, opts: CandidateOptions): Candidate[] {
  const t = opts.target
  if (!t) return []
  const done = [...(opts.committed ?? '')]
  if (done.length > t.chars.length || done.some((c, i) => c !== t.chars[i])) return []
  const at = done.length
  if (at > 0 && !t.ends.includes(at)) return []
  const syl = segs.map((s) => s.syl)
  const ends = t.ends.filter((e) => e > at)
  // die meisten ganzen Wörter, deren Silben das Getippte von vorn enthält
  let m = 0
  for (let k = ends.length; k >= 2; k--) {
    const want = t.reads.slice(at, ends[k - 1]).map((r) => r.replace(/[1-5]$/, ''))
    if (want.length <= syl.length && want.every((w, i) => w === syl[i])) {
      m = k
      break
    }
  }
  if (!m) return []
  const bounds = [at, ...ends.slice(0, m)]
  const parts = bounds.slice(1).map((e, i) => t.chars.slice(bounds[i], e).join(''))
  const keys = bounds.slice(1).map((e, i) => t.reads.slice(bounds[i], e).map((r) => r.replace(/[1-5]$/, '')).join(' '))
  const rng = makeRng(seedFrom(`${opts.seed ?? 0}|phrase|${keys.join('|')}`))
  const variants: string[] = []
  parts.forEach((part, i) => {
    const group = [...part].length > 1 ? (index.words.get(keys[i]) ?? []) : [...(index.chars.get(keys[i])?.values() ?? [])]
    for (const e of group) {
      if (e.text === part || opts.exclude?.(e.text)) continue
      variants.push(parts.map((p, j) => (j === i ? e.text : p)).join(''))
    }
  })
  if (!variants.length) return []
  const known = (v: string) => (opts.known ? [...v].every((c) => opts.known!(c)) : false)
  const ordered = [...shuffle(variants.filter(known), rng), ...shuffle(variants.filter((v) => !known(v)), rng)]
  const picked = [parts.join(''), ...new Set(ordered)].slice(0, PHRASE_MAX)
  const end = segs[keys.join(' ').split(' ').length - 1].end
  return shuffle(picked, rng).map((text) => ({ text, end }))
}

/** Leiste zum Getippten: Wörter für die längste Silbenfolge zuerst, zuletzt Zeichen der ersten Silbe */
export function imeCandidates(buf: string, index: ImeIndex, opts: CandidateOptions = {}): Candidate[] {
  const segs = segmentPinyin(buf)
  const out: Candidate[] = opts.phrases ? phraseCandidates(segs, index, opts) : []
  for (let k = segs.length; k >= 1 && out.length < BAR_MAX; k--) {
    const key = segs
      .slice(0, k)
      .map((s) => s.syl)
      .join(' ')
    const group: ImeEntry[] = k > 1 ? (index.words.get(key) ?? []) : [...(index.chars.get(key)?.values() ?? [])]
    const want = expected(opts.target, opts.committed ?? '', key, k)
    const allowed = group.filter(
      (e) => e.text !== want?.text && !(opts.audio && want && e.reads.includes(want.read)) && !opts.exclude?.(e.text),
    )
    const rng = makeRng(seedFrom(`${opts.seed ?? 0}|${key}`))
    const known = shuffle(
      allowed.filter((e) => opts.known?.(e.text)),
      rng,
    )
    const levels = [...new Set(allowed.map((e) => e.level))].sort((a, b) => a - b)
    const rest = levels.flatMap((l) =>
      shuffle(
        allowed.filter((e) => e.level === l && !opts.known?.(e.text)),
        rng,
      ),
    )
    const cap = Math.min(k > 1 ? WORD_GROUP_MAX : CHAR_GROUP_MAX, BAR_MAX - out.length)
    const picked = [...(want ? [want.text] : []), ...[...known, ...rest].map((e) => e.text)]
      .filter((t) => !out.some((c) => c.text === t))
      .slice(0, cap)
    for (const text of shuffle(picked, rng)) out.push({ text, end: segs[k - 1].end })
  }
  return out
}

/** Stück aus der Leiste übernehmen: hängt es an das Gewählte an und nimmt seine Silben aus dem Getippten */
export function takeCandidate(state: { committed: string; buf: string }, c: Candidate): { committed: string; buf: string } {
  return { committed: state.committed + c.text, buf: state.buf.slice(c.end).replace(/^'+/, '') }
}

/**
 * Leertaste: den ersten Eintrag der Leiste nehmen und so weiter, bis kein Pinyin mehr übrig ist („woaini“ + Leertaste
 * → 我 + 爱 + 你, wenn sie jeweils vorn stehen). `bar` liefert die Leiste zum Stand. Bleibt eine angefangene Silbe übrig,
 * zu der es nichts gibt, hört es dort auf.
 */
export function takeAllFirst(
  state: { committed: string; buf: string },
  bar: (s: { committed: string; buf: string }) => readonly Candidate[],
): { committed: string; buf: string } {
  let s = state
  // jede Runde verbraucht mindestens eine Silbe; mehr Runden als Buchstaben gibt es nicht
  for (let i = 0; i <= state.buf.length && s.buf; i++) {
    const first = bar(s)[0]
    if (!first) break
    s = takeCandidate(s, first)
  }
  return s
}

/**
 * Leertaste im Abschlusstest: nimmt wie takeAllFirst ein Stück nach dem anderen, aber nur, solange die Leiste genau
 * einen Eintrag hat. Die Leiste ist gemischt (der erste Eintrag ist Zufall); in einer Übung zeigt die Rückmeldung gleich,
 * wenn die Leertaste das Falsche nahm, im Test bliebe ein falsches Zeichen unbemerkt stehen. Bleibt Pinyin übrig, muss
 * man in der Leiste wählen.
 */
export function takeAllSure(
  state: { committed: string; buf: string },
  bar: (s: { committed: string; buf: string }) => readonly Candidate[],
): { committed: string; buf: string } {
  return takeAllFirst(state, (s) => {
    const c = bar(s)
    return c.length === 1 ? c : []
  })
}

/** Tastaturbelegung beim Zeichen tippen (Optionen): QWERTZ wie am deutschen Rechner, QWERTY wie auf chinesischen Handys */
export type KeyboardLayout = 'qwertz' | 'qwerty'

export const KEYBOARD_ROWS: Readonly<Record<KeyboardLayout, readonly string[]>> = {
  qwertz: ['qwertzuiop', 'asdfghjkl', 'yxcvbnm'],
  qwerty: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
}

/** gespeicherte Belegung; Unbekanntes wird QWERTZ */
export function keyboardLayoutOf(v: unknown): KeyboardLayout {
  return v === 'qwerty' ? 'qwerty' : 'qwertz'
}

/** Löschtaste: erst Getipptes, dann das zuletzt gewählte Zeichen */
export function backspace(state: { committed: string; buf: string }): { committed: string; buf: string } {
  if (state.buf) return { committed: state.committed, buf: state.buf.slice(0, -1) }
  return { committed: [...state.committed].slice(0, -1).join(''), buf: '' }
}

/** Bewertung: genau das Ziel, eine erlaubte Alternative (gelerntes Wort mit derselben Bedeutung) oder falsch */
export type TypedResult = 'right' | 'alt' | 'wrong'

export function judgeTyped(answer: string, target: string, alternatives: readonly string[] = []): TypedResult {
  const clean = (s: string) => s.replace(/[\s，。！？、,.!?]/g, '')
  const a = clean(answer)
  if (a === clean(target)) return 'right'
  return a && alternatives.some((x) => clean(x) === a) ? 'alt' : 'wrong'
}
