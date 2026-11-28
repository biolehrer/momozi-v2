// Ablenker für Auswahlübungen und Satzbausteine. Grundregel: Ein Ablenker darf nie auch richtig sein. Deshalb
// fallen Wörter mit gleicher Bedeutung heraus (这儿/这里 „hier“, 二/两 „zwei“), ebenso Bausteine, die im Satz schon
// stecken, und Übersetzungen, die gleich lauten. Lückenübungen nutzen nur feste, geprüfte Ablenker (drills).
import type { Sentence } from '../content.ts'
import { shuffle, type Rng } from '../rng.ts'
import { plainHanzi } from '../sentence.ts'
import type { Word } from '../types.ts'

/** Einzelbegriffe einer Bedeutung: "lieben; gern (tun); Liebe" → {lieben, gern, liebe} */
export function meaningTerms(m: string): Set<string> {
  return new Set(
    m
      .replace(/\([^)]*\)/g, ' ')
      .split(/[;,/]/)
      .map((t) =>
        t
          .trim()
          .toLowerCase()
          .replace(/[!?.…]+$/g, '')
          .trim(),
      )
      .filter(Boolean),
  )
}

/**
 * Erste Bedeutung für knappe Anzeigen (Paare finden): "gut; schön; in Ordnung" → "gut". Eindeutig bleibt sie, weil
 * Paare nur aus Wörtern ohne gemeinsame Bedeutung entstehen (sameMeaning).
 */
export function shortMeaning(m: string): string {
  return m.split(';')[0].trim() || m.trim()
}

/** Teilen zwei Wörter eine Bedeutung? Dann taugt keines als Ablenker für das andere. */
export function sameMeaning(a: Word, b: Word): boolean {
  const ta = meaningTerms(a.m)
  for (const t of meaningTerms(b.m)) if (ta.has(t)) return true
  return false
}

type Lookup = (key: string) => Word | undefined

/**
 * Antwortmöglichkeiten für eine Wortabfrage: das gesuchte Wort und bis zu n − 1 Ablenker aus `pool`
 * (in dessen Reihenfolge bevorzugt: erst Wörter der Lektion, dann bekannte, dann weitere der Stufe), gemischt.
 */
export function wordOptions(target: string, pool: readonly string[], word: Lookup, n: number, rng: Rng): string[] {
  const t = word(target)
  if (!t) return [target]
  const picked: Word[] = []
  const keys: string[] = []
  // aus den ersten Kandidaten zufällig wählen, damit nicht immer dieselben Ablenker kommen
  const candidates = pool.filter((k) => k !== target)
  const head = shuffle(candidates.slice(0, Math.max(8, n * 3)), rng)
  for (const k of [...head, ...candidates.slice(Math.max(8, n * 3))]) {
    if (keys.length >= n - 1) break
    const w = word(k)
    if (!w || w.s === t.s || sameMeaning(w, t) || picked.some((p) => p.s === w.s || sameMeaning(p, w))) continue
    picked.push(w)
    keys.push(k)
  }
  return shuffle([target, ...keys], rng)
}

/** Schlüssel eines bekannten Worts mit diesen Zeichen und Silben (Großschreibung der Silben egal: 中国 → 中|zhong1) */
function knownPiece(s: string, n: string, known: ReadonlySet<string>): string | undefined {
  return [`${s}|${n}`, `${s}|${n.toLowerCase()}`].find((k) => known.has(k))
}

/**
 * Zerlegung eines zusammengesetzten Worts in bekannte Wörter mit denselben Silben, möglichst wenige Teile:
 * 你好|ni3 hao3 → 你|ni3 + 好|hao3, 中国人 → 中国 + 人. Ohne passende Zerlegung (谢谢 xie4 xie5: 谢 mit Ton 5 ist kein
 * Wort) null.
 */
export function splitWord(key: string, word: Lookup, known: ReadonlySet<string>): string[] | null {
  const w = word(key)
  if (!w) return null
  const chars = [...w.s]
  const syllables = w.n.split(' ')
  const n = chars.length
  if (n < 2 || syllables.length !== n) return null
  // best[i]: kürzeste Zerlegung der Zeichen ab i (ohne das ganze Wort selbst)
  const best: (string[] | null)[] = Array.from({ length: n + 1 }, () => null)
  best[n] = []
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j <= n; j++) {
      const rest = best[j]
      if (!rest || (i === 0 && j === n)) continue
      const piece = knownPiece(chars.slice(i, j).join(''), syllables.slice(i, j).join(' '), known)
      if (piece && (!best[i] || best[i]!.length > rest.length + 1)) best[i] = [piece, ...rest]
    }
  }
  return best[0]
}

/** Lässt sich im Satz ein Wort in bekannte Wörter zerlegen (splitWord)? */
export function canSplit(s: Pick<Sentence, 'words'>, pool: readonly string[], word: Lookup): boolean {
  const known = new Set(pool)
  return s.words.some((k) => !!splitWord(k, word, known))
}

/**
 * Bausteine für „Satz bauen“: die Wörter des Satzes und bis zu `extra` Ablenker, gemischt. Ablenker stecken weder
 * im Satz noch teilen sie eine Bedeutung mit einem Wort des Satzes. `split`: zusammengesetzte Wörter, soweit möglich,
 * in bekannte Wörter aus `pool` zerlegen (你好 → 你 + 好); richtig ist der gebaute Satz, nicht die Bausteine.
 */
export function buildTiles(s: Sentence, pool: readonly string[], word: Lookup, extra: number, rng: Rng, split = false): string[] {
  const known = new Set(pool)
  const pieces = split ? s.words.flatMap((k) => splitWord(k, word, known) ?? [k]) : s.words
  const inSentence = [...s.words, ...pieces].map(word).filter((w): w is Word => !!w)
  const plain = [s.zh, ...(s.alt ?? [])].map(plainHanzi)
  const distractors: string[] = []
  const chosen: Word[] = []
  for (const k of shuffle(
    pool.filter((k) => !s.words.includes(k) && !pieces.includes(k)),
    rng,
  )) {
    if (distractors.length >= extra) break
    const w = word(k)
    if (!w) continue
    if (plain.some((p) => p.includes(w.s))) continue
    if (inSentence.some((x) => x.s.includes(w.s) || w.s.includes(x.s) || sameMeaning(x, w))) continue
    if (chosen.some((x) => x.s === w.s || sameMeaning(x, w))) continue
    chosen.push(w)
    distractors.push(k)
  }
  return shuffle([...pieces, ...distractors], rng)
}

const normDe = (t: string) =>
  t
    .toLowerCase()
    .replace(/[.,!?;:…„“"'»«()–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Antwortmöglichkeiten für „Übersetzung wählen“: der Satz und bis zu n − 1 andere mit anders lautender Übersetzung */
export function translationOptions(
  target: Sentence,
  pool: readonly string[],
  sentence: (id: string) => Sentence | undefined,
  n: number,
  rng: Rng,
): string[] {
  const seen = new Set([normDe(target.de)])
  const out: string[] = []
  const candidates = pool.filter((id) => id !== target.id)
  const head = shuffle(candidates.slice(0, Math.max(8, n * 3)), rng)
  for (const id of [...head, ...candidates.slice(Math.max(8, n * 3))]) {
    if (out.length >= n - 1) break
    const s = sentence(id)
    if (!s) continue
    const d = normDe(s.de)
    if (seen.has(d)) continue
    seen.add(d)
    out.push(id)
  }
  return shuffle([target.id, ...out], rng)
}
