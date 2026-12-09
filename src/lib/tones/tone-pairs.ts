// Tonpaare (Bereich „Töne“, Hörübung #/toene-ueben?art=paare): Ein zweisilbiges Wort erklingt, man wählt die
// Tonfolge, die man hört, aus vier Möglichkeiten. Reine Rechenlogik ohne Svelte-Zustand.
//
// Gefragt ist, was gesprochen wird, nicht die Schreibung: 你好 (nǐ hǎo) klingt ní hǎo, richtig ist „2 + 3“. Eine
// Tonfolge „3 + 3“ gibt es gesprochen nicht und wird nie angeboten. 一 und 不 stehen in den Wortschlüsseln schon mit dem
// gesprochenen Ton (一起 yi4 qi3, 不要 bu2 yao4). Der 3. Ton auf der ersten Silbe ist der „halbe“ 3. Ton (tief, ohne
// Anstieg) und wird so gezeichnet.
//
// Wörter und Aufnahmen: content/toene.json (`pairs`). Aufgenommen ist nur, was scripts/speech/tone-pairs.ts mit dem
// Ton-Check der App als eindeutig misst, je Aufnahme (Inhalts-Hash im Dateinamen); Töne, die in einer Aufnahme fast so
// gut passen wie der richtige (`near`), bietet die Übung bei diesem Wort nicht als Alternative an. Prüfung:
// scripts/content/tone-rules.ts. Begründungen: docs/lerninhalte.md, Abschnitt „toene.json“.
import { numSyllableToMarked } from '../pinyin/pinyin.ts'
import { shuffle, type Rng } from '../rng.ts'
import { syllablesOfKey, toneless, toneOfSyllable, type ToneNumber } from './tones.ts'
import type { Word } from '../types.ts'

/** gesprochene Töne der beiden Silben (5 = neutraler Ton, nur auf der zweiten Silbe) */
export type PairTones = readonly [ToneNumber, ToneNumber]

/** je Silbe Töne, die in einer Aufnahme fast so gut passen wie der richtige */
export type NearTones = readonly [readonly ToneNumber[], readonly ToneNumber[]]

/** eine geprüfte Aufnahme eines Wortes: Inhalts-Hash aus dem Dateinamen der Audiodatenbank */
export interface PairAudio {
  h: string
  near?: NearTones
}

/** Wort der Tonpaar-Übung mit seinen eindeutigen Aufnahmen (höchstens eine je Stimme) */
export interface TonePairWord {
  w: string
  audio: PairAudio[]
}

/**
 * Wörter, deren gesprochene Form im Alltag schwankt, ohne dass die Wortliste eine zweite Lesung nennt. Sie taugen
 * nicht für eine Übung, die genau eine Tonfolge als richtig gelten lässt.
 */
export const PAIR_EXCLUDED: ReadonlySet<string> = new Set([
  // 个 ist leicht, das Demonstrativ wird oft zhèi/nèi/něi gesprochen
  '这个|zhe4 ge5',
  '那个|na4 ge5',
  '哪个|na3 ge5',
  // meist als Ergänzung nach dem Verb mit leichtem 下 (看一下 kàn yíxia)
  '一下|yi2 xia4',
  // Nicht ausgeschlossen: 姐姐, 奶奶, 耳朵. Ihre leichte Silbe kommt aus einem 3. Ton, die erste bleibt trotzdem tief
  // (halber 3. Ton, „3 + leicht“), anders als in 小姐 xiáojie oder 想想; Belege in docs/lerninhalte.md.
])

/**
 * Gesprochene Töne eines zweisilbigen Wortes: 3. Ton vor 3. Ton klingt wie ein 2. (你好 → 2, 3). null bei anderer
 * Silbenzahl, Erhua oder neutralem Ton auf der ersten Silbe.
 */
export function pairTones(key: string): PairTones | null {
  const syl = syllablesOfKey(key)
  if (syl.length !== 2 || syl.some((s) => /^r[0-5]?$/i.test(s))) return null
  const [a, b] = syl.map(toneOfSyllable)
  if (!a || !b || a === 5) return null
  return a === 3 && b === 3 ? [2, 3] : [a, b]
}

/** Werden die beiden Silben geschrieben als 3. + 3. Ton und gesprochen als 2. + 3.? */
export function isThirdToneSandhi(key: string): boolean {
  const syl = syllablesOfKey(key)
  return syl.length === 2 && toneOfSyllable(syl[0]) === 3 && toneOfSyllable(syl[1]) === 3
}

/**
 * Taugt das Wort für die Übung? Zwei Silben (pairTones), nicht ausgeschlossen, und keine zweite Lesung in der
 * Wortliste – außer dem Grundton von 一 oder 不 (一起 yì qǐ, auch yī qǐ: gesprochen wird yì).
 */
export function pairEligible(key: string, word: Pick<Word, 's' | 'a'>): boolean {
  if (!pairTones(key) || PAIR_EXCLUDED.has(key)) return false
  const own = syllablesOfKey(key)
  const chars = [...word.s]
  return (word.a ?? []).every((alt) => {
    const other = alt.trim().toLowerCase().split(/\s+/)
    if (other.length !== own.length) return false
    return other.every((s, i) => s === own[i] || chars[i] === '一' || chars[i] === '不')
  })
}

/** Inhalts-Hash aus dem Dateinamen der Audiodatenbank („hsk1/w/8001-5e08_lao3shi1.1a2b3c4d.mp3“ → „1a2b3c4d“) */
export function audioHash(file: string | undefined): string | undefined {
  return file?.match(/\.([0-9a-f]{8})\.mp3$/)?.[1]
}

/**
 * Welche Aufnahme spielt die Übung? Die der gewählten Stimme (`own`, Pfad in der Audiodatenbank), wenn sie geprüft
 * ist; sonst die der Hauptstimme (`main`), wenn diese geprüft ist – wie überall in der App spricht die Hauptstimme,
 * was die gewählte Stimme nicht (eindeutig) hat. null: keine geprüfte Aufnahme, das Wort fällt aus der Runde.
 */
export function pickPairAudio(
  entry: TonePairWord,
  own: string | undefined,
  main: string | undefined,
): { main: boolean; near: NearTones } | null {
  const find = (file: string | undefined) => {
    const h = audioHash(file)
    return h ? entry.audio.find((a) => a.h === h) : undefined
  }
  const hit = find(own)
  if (hit) return { main: false, near: hit.near ?? [[], []] }
  const fallback = main !== own ? find(main) : undefined
  return fallback ? { main: true, near: fallback.near ?? [[], []] } : null
}

const samePair = (a: PairTones, b: PairTones) => a[0] === b[0] && a[1] === b[1]

/** Töne, die Lernende am häufigsten verwechseln: 2. mit 3., 1. mit 4. */
const CONFUSED: Record<number, ToneNumber> = { 1: 4, 2: 3, 3: 2, 4: 1 }

/**
 * Mögliche Alternativen zu `answer`: jede gesprochen mögliche Tonfolge (nie 3 + 3, der neutrale Ton nur auf der
 * zweiten Silbe), ohne die Töne, die die Aufnahme nicht klar unterscheidet (`near`). Bei einem leichten Ende kommen
 * auf der zweiten Silbe nur der leichte Ton, der 2. und der 3. Ton in Frage: Beide steigen am Wortende, das leichte
 * Ende tut das in den geprüften Aufnahmen nicht. Bei vollem Ton am Ende wird der leichte Ton nie angeboten: Die KI-Stimme
 * spricht leichte Silben kaum kürzer, ein Hörunterschied wäre nicht verlässlich.
 */
export function pairCandidates(answer: PairTones, near: NearTones = [[], []]): PairTones[] {
  const first = ([1, 2, 3, 4] as ToneNumber[]).filter((t) => t === answer[0] || !near[0].includes(t))
  const second = (answer[1] === 5 ? ([5, 2, 3] as ToneNumber[]) : ([1, 2, 3, 4] as ToneNumber[])).filter(
    (t) => t === answer[1] || !near[1].includes(t),
  )
  const out: PairTones[] = []
  for (const a of first) for (const b of second) if (!(a === 3 && b === 3) && !samePair([a, b], answer)) out.push([a, b])
  return out
}

/** Reicht es für eine Aufgabe? Drei Alternativen, darunter eine mit anderer erster und eine mit anderer zweiter Silbe */
export function enoughOptions(answer: PairTones, near?: NearTones): boolean {
  const c = pairCandidates(answer, near)
  return c.length >= 3 && c.some((p) => p[1] === answer[1]) && c.some((p) => p[0] === answer[0])
}

/**
 * Vier Möglichkeiten für eine Aufgabe, gemischt: die richtige, eine mit anderer erster Silbe, eine mit anderer zweiter
 * Silbe (bevorzugt der am häufigsten verwechselte Ton) und eine beliebige. So muss man auf beide Silben hören. Bei einem
 * leichten Ende hat auch eine Alternative ein leichtes Ende, damit „leicht“ die Antwort nicht verrät.
 */
export function pairOptions(
  answer: PairTones,
  near: NearTones | undefined,
  rng: Rng,
  /** nur diese Töne auf der ersten Silbe anbieten (Etappe „不 und 一“: 不 nur bù/bú, 一 nur yī/yí/yì) */
  firstTones?: readonly ToneNumber[],
): PairTones[] {
  let pool = pairCandidates(answer, near).filter((p) => !firstTones || firstTones.includes(p[0]))
  const take = (list: PairTones[], prefer?: (p: PairTones) => boolean): PairTones | undefined => {
    const preferred = prefer ? list.filter(prefer) : []
    const from = preferred.length ? preferred : list
    const p = from.length ? from[Math.floor(rng() * from.length)] : undefined
    if (p) pool = pool.filter((q) => !samePair(q, p))
    return p
  }
  const picked: PairTones[] = []
  const a = take(
    pool.filter((p) => p[1] === answer[1]),
    (p) => p[0] === CONFUSED[answer[0]],
  )
  if (a) picked.push(a)
  const b = take(
    pool.filter((p) => p[0] === answer[0]),
    answer[1] === 5 ? undefined : (p) => p[1] === CONFUSED[answer[1]],
  )
  if (b) picked.push(b)
  while (picked.length < 3 && pool.length) picked.push(take(pool)!)
  return shuffle([answer, ...picked], rng)
}

/**
 * So viele verschiedene Wörter braucht eine Tonfolge, damit sie in Runden vorkommt: Mit nur einem oder zwei Wörtern
 * käme immer dasselbe Wort, und man lernte das Wort statt der Tonfolge.
 */
export const MIN_PATTERN_WORDS = 3

/** Gewicht eines Worts nach HSK-Stufe: Wörter aus HSK 1 kommen dreimal, aus HSK 2 doppelt so oft dran wie spätere */
export function levelWeight(level: number | undefined): number {
  return level === 1 ? 3 : level === 2 ? 2 : 1
}

/** gewichtet mischen: Was mehr wiegt, steht eher vorn (Efraimidis und Spirakis) */
function weightedShuffle(items: readonly string[], rng: Rng, weight: (key: string) => number): string[] {
  return items
    .map((k) => ({ k, r: rng() ** (1 / Math.max(weight(k), 1e-6)) }))
    .sort((a, b) => b.r - a.r)
    .map((x) => x.k)
}

/**
 * Eine Runde: bis zu n Wörter, die Tonfolgen möglichst verschieden (reihum je Tonfolge gezogen), dann gemischt.
 * `usable` lässt nur Wörter mit geprüfter Aufnahme in der gewählten Stimme zu. Tonfolgen mit zu wenigen Wörtern
 * (MIN_PATTERN_WORDS) bleiben draußen. Innerhalb einer Tonfolge kommen bekanntere Wörter eher dran (`weight`, etwa
 * levelWeight der HSK-Stufe), aber nicht immer dieselben.
 */
export function pairRound(
  pool: readonly string[],
  n: number,
  rng: Rng,
  usable: (key: string) => boolean = () => true,
  weight: (key: string) => number = () => 1,
  /** so viele Wörter braucht eine Tonfolge mindestens, um dranzukommen (kleine Etappen unter „Töne“: 1) */
  minPattern = MIN_PATTERN_WORDS,
): string[] {
  const byPattern = new Map<string, string[]>()
  for (const k of new Set(pool)) {
    const t = pairTones(k)
    if (!t || !usable(k)) continue
    const id = t.join('+')
    byPattern.set(id, [...(byPattern.get(id) ?? []), k])
  }
  const queues = shuffle([...byPattern.values()].filter((q) => q.length >= minPattern), rng).map((q) =>
    weightedShuffle(q, rng, weight),
  )
  const out: string[] = []
  while (out.length < n && queues.some((q) => q.length)) {
    for (const q of queues) {
      const k = q.shift()
      if (k && out.length < n) out.push(k)
    }
  }
  return shuffle(out, rng)
}

/** Pinyin der beiden Silben mit den Tönen `tones` („lao3 shi1“, [3, 1] → „lǎo shī“), für die Antworten */
export function pairPinyin(key: string, tones: PairTones): string {
  return syllablesOfKey(key)
    .map((s, i) => numSyllableToMarked(`${s.replace(/[0-5]$/, '')}${tones[i]}`))
    .join(' ')
}

/** Silben ohne Ton („lao shi“, „lü you“), für die Aufgabe */
export function pairBare(key: string): string {
  return syllablesOfKey(key).map(toneless).join(' ')
}

/** kurze Beschriftung einer Tonfolge: „3 + 1“, „4 + leicht“ */
export function pairShort(t: PairTones): string {
  return `${t[0]} + ${t[1] === 5 ? 'leicht' : t[1]}`
}

/** ausgeschrieben: „3. Ton + 1. Ton“, „4. Ton + leichter Ton“ */
export function pairLong(t: PairTones): string {
  const one = (x: ToneNumber) => (x === 5 ? 'leichter Ton' : `${x}. Ton`)
  return `${one(t[0])} + ${one(t[1])}`
}

/**
 * Kurze Erklärungen nach der Antwort. Immer, wo Schrift und Klang auseinandergehen (zwei 3. Töne, 一, 不); den halben
 * 3. Ton und den leichten Ton nur, wenn man diese Silbe falsch gehört hat.
 */
export function pairNotes(key: string, word: Pick<Word, 's'>, answer: PairTones, chosen: PairTones | null): string[] {
  const notes: string[] = []
  const syl = syllablesOfKey(key)
  const chars = [...word.s]
  if (isThirdToneSandhi(key)) {
    const written = syl.map(numSyllableToMarked).join(' ')
    notes.push(`Zwei 3. Töne hintereinander: Der erste klingt wie ein 2. Ton. Im Wörterbuch steht ${written}.`)
  }
  if (chars[0] === '一' && answer[0] === 2) notes.push('Vor einem 4. Ton wird 一 zu yí.')
  if (chars[0] === '一' && answer[0] === 4) notes.push('Vor dem 1., 2. und 3. Ton wird 一 zu yì.')
  if (chars[0] === '不' && answer[0] === 2) notes.push('Vor einem 4. Ton wird 不 zu bú.')
  if (chosen && answer[0] === 3 && chosen[0] !== 3)
    notes.push('Vor einem anderen Ton bleibt der 3. Ton tief und steigt nicht mehr an (halber 3. Ton).')
  if (chosen && answer[1] === 5 && chosen[1] !== 5)
    notes.push('Die zweite Silbe ist leicht (neutraler Ton): kurz und ohne eigenen Tonverlauf.')
  return notes
}
