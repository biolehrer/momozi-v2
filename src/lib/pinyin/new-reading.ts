// Neue Lesungen bekannter Zeichen: Ein Wort bringt ein Zeichen, das man aus früheren Wörtern kennt, mit einer anderen
// Lesung (方便 biàn, wo man 便 aus 便宜 als pián kennt; 音乐 yuè neben 快乐 lè; 只 zhǐ neben dem Zählwort zhī).
// Solche Wörter liest man leicht falsch, deshalb behalten sie unter „Automatisch“ ab HSK 3 ihr Pinyin länger
// (lib/pinyin/pinyin-mode.ts).
//
// Früher ist ein Wort aus einer niedrigeren HSK-Stufe oder eines, das der Pfad vorher vorstellt (introOrder). Als
// bekannt gelten die Lesungen im Wörterbuch des Worts und seine weiteren (Word.a). Keine neue Lesung ist:
//   - der Neutralton im neuen Wort (头发 tóufa): Er gehört zum Wort, nicht zum Zeichen;
//   - ein voller Ton, wo man das Zeichen nur tonlos im Inneren eines Worts kennt (东西 dōngxi → 西瓜 xīguā,
//     衣服 → 服务): Der volle Ton ist die eigentliche Lesung. Kennt man es auch mit vollem Ton, zählt nur der
//     (为 wèi → 认为 rènwéi ist neu, obwohl 因为 es tonlos hat). Tonlose Wörter aus einem Zeichen (得 de, 了 le, 着 zhe)
//     sind dagegen eine eigene Lesung, darum ist 得到 dédào eine neue;
//   - 一 und 不: Ihr Ton wechselt nach Regeln, nicht je Wort (lib/pinyin/tone-shift.ts).
// Reine Rechenlogik; die Wörter liefert course.svelte.ts.
import { normalizeNumeric, numSyllableToMarked, splitNumeric } from './pinyin.ts'
import type { Word } from '../types.ts'

/** Ein Zeichen eines Worts mit einer Lesung, die frühere Wörter nicht haben */
export interface NewReading {
  ch: string
  /** Silbe im neuen Wort, Zahlenschreibweise (bian4) */
  syl: string
  /** Lesungen des Zeichens in früheren Wörtern (pian2) */
  known: string[]
  /** je Lesung in `known` ein Wort, aus dem man sie kennt, das früheste (便宜) */
  from: string[]
}

/** Zeichen, deren Ton nach Regeln wechselt: keine neue Lesung */
const RULE_TONES = new Set(['一', '不'])

const toneless = (syl: string) => syl.replace(/[1-5]$/, '')
const isNeutral = (syl: string) => syl.endsWith('5')

interface Seen {
  syl: string
  /** das Wort mit dieser Lesung */
  word: string
  /** tonlos im Inneren eines mehrsilbigen Worts (东西 xi5): steht für jeden Ton derselben Silbe */
  inner: boolean
  level?: number
  rank?: number
}

/**
 * Nachschlagen neuer Lesungen. `level`: HSK-Stufe je Wort (Zusatzwörter: keine), `rank`: Platz im Pfad (introOrder;
 * Wörter, die der Pfad noch nicht vorstellt: keiner). Ein Wort ist früher als ein anderes, wenn seine Stufe niedriger ist
 * oder der Pfad es vorher vorstellt.
 */
export function newReadings(
  words: Iterable<readonly [string, Word]>,
  level: (key: string) => number | undefined,
  rank: (key: string) => number | undefined,
): (key: string) => NewReading[] {
  const byChar = new Map<string, Seen[]>()
  const byKey = new Map<string, Word>()
  for (const [key, w] of words) {
    byKey.set(key, w)
    const chars = [...w.s]
    const readings = [w.n, ...(w.a ?? [])].map((n) => splitNumeric(normalizeNumeric(n))).filter((s) => s.length === chars.length)
    for (const syls of readings)
      chars.forEach((ch, i) => {
        let list = byChar.get(ch)
        if (!list) byChar.set(ch, (list = []))
        list.push({ syl: syls[i], word: w.s, inner: chars.length > 1 && isNeutral(syls[i]), level: level(key), rank: rank(key) })
      })
  }
  const earlier = (a: Seen, lv: number | undefined, rk: number | undefined) =>
    (a.level !== undefined && lv !== undefined && a.level < lv) || (a.rank !== undefined && rk !== undefined && a.rank < rk)
  const memo = new Map<string, NewReading[]>()
  return (key) => {
    const hit = memo.get(key)
    if (hit) return hit
    const out: NewReading[] = []
    const w = byKey.get(key)
    const syls = w ? splitNumeric(normalizeNumeric(w.n)) : []
    if (w && syls.length === [...w.s].length) {
      const lv = level(key)
      const rk = rank(key)
      ;[...w.s].forEach((ch, i) => {
        const syl = syls[i]
        if (RULE_TONES.has(ch) || isNeutral(syl)) return
        const before = (byChar.get(ch) ?? []).filter((x) => earlier(x, lv, rk))
        if (!before.length) return
        // tonlos im Inneren steht nur dann für jeden Ton, wenn man das Zeichen sonst mit keinem vollen Ton kennt
        const firm = before.filter((x) => !x.inner)
        if (firm.length ? firm.some((x) => x.syl === syl) : before.some((x) => toneless(x.syl) === toneless(syl))) return
        const known = [...new Set((firm.length ? firm : before).map((x) => x.syl))]
        // je Lesung das früheste Wort, in dem sie einen vollen Platz hat: nach Platz im Pfad, Stufe, dann das kürzeste
        // (要 vor 不要); tonlos im Inneren (觉得) nur, wenn es nichts anderes gibt
        const cmp = (a: number, b: number) => (a === b ? 0 : a - b)
        const order = (x: Seen, y: Seen) =>
          Number(x.inner) - Number(y.inner) ||
          cmp(x.rank ?? Infinity, y.rank ?? Infinity) ||
          cmp(x.level ?? Infinity, y.level ?? Infinity) ||
          [...x.word].length - [...y.word].length
        const first = (s: string) => before.filter((x) => x.syl === s).sort(order)[0].word
        out.push({ ch, syl, known, from: known.map(first) })
      })
    }
    memo.set(key, out)
    return out
  }
}

/**
 * Hinweis auf der Karte „Neues Wort“: „便 kennst du aus 便宜 als pián, hier liest man es biàn.“ Aus dem Zeichen allein
 * (只, 得) ohne „aus …“; mehrere bekannte Lesungen mit „oder“.
 */
export function readingHint(r: NewReading): string {
  const as = r.known.map((syl, i) => (r.from[i] && r.from[i] !== r.ch ? `aus ${r.from[i]} als ${numSyllableToMarked(syl)}` : `als ${numSyllableToMarked(syl)}`))
  return `${r.ch} kennst du ${as.join(' oder ')}, hier liest man es ${numSyllableToMarked(r.syl)}.`
}
