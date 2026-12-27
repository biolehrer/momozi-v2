// Ablenker für Auswahlübungen und Satzbausteine. Grundregel: Ein Ablenker darf nie auch richtig sein. Deshalb
// fallen Wörter mit gleicher Bedeutung heraus (这儿/这里 „hier“, 二/两 „zwei“), ebenso Bausteine, die im Satz schon
// stecken, und Übersetzungen, die gleich lauten. Lückenübungen nutzen nur feste, geprüfte Ablenker (drills).
// Beim Satzbau kommen dazu: keine Füllwörter, die man oft auch zusätzlich einbauen könnte (NO_DISTRACTOR), keine
// Wörter, die ein Wort des Satzes ersetzen könnten (INTERCHANGEABLE) oder zu ihm ebenso gut dazukommen dürften
// (OPTIONAL_WITH), keine Pronomen in Sätzen ohne Pronomen (PRONOUNS), nichts, was der deutsche Satz ausspricht
// (mentionedIn), kein 吗 in Fragen, beim Bauen nach dem Gehörten nichts, was gleich klingt (他/她), und kein Ablenker,
// mit dem sich ein anderer Satz des Kurses mit derselben Übersetzung legen ließe (clashes). Bevorzugt werden Wörter,
// die im Kurs mit den Wörtern des Satzes zusammen vorkommen (echte Fallen wie 他 statt 她 oder 德国 statt 中国), dann
// kürzlich gelernte.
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
 * Erste Bedeutung für knappe Anzeigen (Paare finden, Antworten bei „Was bedeutet das?“): "gut; schön; in Ordnung" →
 * "gut". Eindeutig bleibt sie, weil Paare und Antworten nur aus Wörtern ohne gemeinsame Bedeutung entstehen
 * (sameMeaning).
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
 * Art einer Bedeutung, grob am Deutschen abgelesen (erste Bedeutung, erste Fassung vor dem Komma): Frage („wie
 * viel?“), Ausruf oder Gruß („hallo!“), Zahl, Funktionswort („Partikel …“, „Zählwort …“), Verb (endet auf eine Grundform
 * wie „lernen“, „Auto fahren“), Nomen (großgeschrieben, auch „jüngerer Bruder“), sonst Rest (Adjektive, Pronomen,
 * Adverbien …). Ablenker gleicher Art lassen sich nicht einfach ausschließen: Zu 你好 „hallo!“ passt „Entschuldigung!“
 * besser als „Zimmer“.
 */
export type MeaningClass = 'frage' | 'ausruf' | 'zahl' | 'funktion' | 'verb' | 'nomen' | 'rest'

const NUMBERS = new Set(
  'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf zwanzig hundert tausend zehntausend'.split(' '),
)

export function meaningClass(m: string): MeaningClass {
  // gemerkt: Jede Wortabfrage bewertet den ganzen Vorrat an Wörtern
  let c = classCache.get(m)
  if (c === undefined) classCache.set(m, (c = classify(m)))
  return c
}
const classCache = new Map<string, MeaningClass>()

function classify(m: string): MeaningClass {
  const first = shortMeaning(m)
    .replace(/\([^)]*\)/g, ' ')
    .trim()
  if (/\?$/.test(first)) return 'frage'
  if (/!$/.test(first)) return 'ausruf'
  const words = (first.split(',')[0] ?? '').trim().split(/\s+/).filter(Boolean)
  const last = words[words.length - 1] ?? ''
  if (words.length === 1 && NUMBERS.has(last.toLowerCase())) return 'zahl'
  if (/^(?:Partikel|Fragepartikel|Zählwort|Strukturpartikel|Präposition|Hilfsverb)/.test(words[0] ?? '')) return 'funktion'
  if (/^\p{Lu}/u.test(last)) return 'nomen'
  if (last.length >= 4 && /(?:en|ern|eln)$/.test(last)) return 'verb'
  if (words.some((w) => /^\p{Lu}/u.test(w))) return 'nomen'
  return 'rest'
}

/** Silben einer Lesung ohne Töne, mit Anlaut und Auslaut: "hao3" → { base: "hao", initial: "h", final: "ao" } */
function syllables(n: string): { base: string; initial: string; final: string }[] {
  return n
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((x) => {
      const base = x.replace(/[0-9]/g, '').replace('ü', 'v')
      const initial = base.match(/^(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/)?.[0] ?? ''
      return { base, initial, final: base.slice(initial.length) }
    })
}

/**
 * Wie ähnlich klingt ein Ablenker? 2: dieselben Silben, nur andere Töne (mǎi/mài); 1: gleich viele Silben, und an
 * einer Stelle stimmt die Silbe, der Anlaut oder der Auslaut (hǎo/hào, hǎo/gǎo, shì/shū); sonst 0. Gleich klingende
 * Wörter (他/她) taugen beim Hören gar nicht (sameSound).
 */
export function soundAffinity(a: Pick<Word, 'n'>, b: Pick<Word, 'n'>): number {
  const x = syllables(a.n)
  const y = syllables(b.n)
  if (x.length !== y.length || !x.length) return 0
  if (x.every((s, i) => s.base === y[i].base)) return 2
  return x.some((s, i) => s.base === y[i].base || (s.initial && s.initial === y[i].initial) || (s.final && s.final === y[i].final)) ? 1 : 0
}

/** Art der Wortabfrage: Bedeutung zum Zeichen, Zeichen zur Bedeutung, Zeichen zum Gehörten */
export type ChoiceMode = 'zh-de' | 'de-zh' | 'audio-zh'

/**
 * Antwortmöglichkeiten für eine Wortabfrage: das gesuchte Wort und bis zu n − 1 Ablenker aus `pool` (in dessen
 * Reihenfolge bevorzugt: erst Wörter der Lektion, dann bekannte, dann weitere der Stufe), gemischt. Vor der Reihenfolge
 * zählt, ob man einen Ablenker schon gelernt hat (`known`): Ein ungelerntes Wort wie 狗 „Hund“ neben dem gerade
 * gelernten 你好 lässt sich ohne Wissen ausschließen, ein gelerntes nicht. Danach zählt, wie gut ein Ablenker passt:
 * bei Bedeutungen dieselbe Art (meaningClass), beim Hören ähnlicher Klang (soundAffinity); gleich klingende Wörter
 * fallen beim Hören heraus, sonst wären zwei Antworten richtig.
 */
export function wordOptions(
  target: string,
  pool: readonly string[],
  word: Lookup,
  n: number,
  rng: Rng,
  mode: ChoiceMode = 'zh-de',
  known?: (key: string) => boolean,
  near?: (key: string) => boolean,
): string[] {
  const t = word(target)
  if (!t) return [target]
  const picked: Word[] = []
  const keys: string[] = []
  // aus den ersten Kandidaten zufällig wählen, damit nicht immer dieselben Ablenker kommen
  const candidates = pool.filter((k) => k !== target)
  const headSize = Math.max(8, n * 3)
  const ordered = [...shuffle(candidates.slice(0, headSize), rng), ...candidates.slice(headSize)]
  const tClass = meaningClass(t.m)
  const affinity = (w: Word | undefined) => (!w ? 0 : mode === 'audio-zh' ? soundAffinity(t, w) : meaningClass(w.m) === tClass ? 1 : 0)
  // Gelerntes vor Ungelerntem, darunter Wörter derselben Lektion (`near`: 年底 neben 年初 ist eine echte Falle, ein
  // beliebiges Wort aus einer anderen Stufe nicht), dann nach Passung (höchstens 2), bei Gleichstand in der Reihenfolge
  // des Vorrats (sort ist stabil)
  const score = (k: string) => (known?.(k) ? 10 + (near?.(k) ? 3 : 0) : 0) + affinity(word(k))
  const scored = ordered.map((k) => ({ k, a: score(k) })).sort((p, q) => q.a - p.a)
  for (const { k } of scored) {
    if (keys.length >= n - 1) break
    const w = word(k)
    if (!w || w.s === t.s || sameMeaning(w, t) || picked.some((p) => p.s === w.s || sameMeaning(p, w))) continue
    if (mode === 'audio-zh' && (sameSound(w, t) || picked.some((p) => sameSound(p, w)))) continue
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
 * Wörter, die man in vielen Sätzen auch zusätzlich einbauen könnte, ohne dass sich die deutsche Übersetzung ändert
 * (verglichen werden die Zeichen): Partikeln (的 了 着 过 呢 啊 吧 …), 是 (今天星期一 und 今天是星期一), das blasse
 * „sehr“ 很, 一 und 个 (有个朋友 und 有一个朋友), 在 und 正在 für die Verlaufsform, 就, 一下, 和 und 跟 (丽娜、欣怡 und
 * 丽娜和欣怡), dazu 这 und 那 mit 这个, 那个, 这些, 那些, weil man den deutschen Artikel („das Essen“) oft auch so
 * wiedergeben kann. Als Ablenker beim Satzbau würden sie richtige Sätze als falsch werten lassen.
 */
export const NO_DISTRACTOR: ReadonlySet<string> = new Set([
  ...['的', '了', '着', '过', '地', '得', '呢', '啊', '呀', '吧', '哦', '嘛', '啦'],
  ...['是', '很', '一', '个', '在', '正在', '正', '就', '一下', '和', '跟'],
  ...['这', '那', '这个', '那个', '这些', '那些'],
])

/**
 * Wörter, die einander oft ersetzen können, obwohl ihre Bedeutungen in der Wortliste keinen gemeinsamen Begriff haben
 * (sonst fängt sameMeaning sie ab): Steht eins im Satz, ist keins der anderen Ablenker. Verglichen werden die Zeichen.
 */
export const INTERCHANGEABLE: readonly (readonly string[])[] = [
  ['想', '要'], // „möchten“ und „wollen“
  ['喜欢', '爱'], // „mögen“ und „gern tun“
  ['对', '是'], // „Ja.“
  ['有', '没'], // 没去 und 没有去
  ['很', '真', '太', '非常', '挺', '特别'], // „sehr“, „wirklich“
  ['大家', '你们'], // 大家好 und 你们好 „Hallo zusammen!“
  ['对不起', '不好意思'], // „Entschuldigung!“
]

/**
 * Wörter, die zu bestimmten Wörtern des Satzes dazukommen dürfen, ohne dass sich die deutsche Übersetzung ändert:
 * Steht ein Wort aus `with` im Satz, ist keins aus `words` Ablenker. Verglichen werden die Zeichen.
 */
export const OPTIONAL_WITH: readonly { with: readonly string[]; words: readonly string[] }[] = [
  // 我喜欢中国菜 und 我喜欢吃中国菜 „Ich mag chinesisches Essen“, 我喜欢中国歌 und 我喜欢听中国歌
  { with: ['喜欢', '爱'], words: ['吃', '喝', '看', '听'] },
  // 我要茶 und 我要喝茶 „Ich möchte Tee“
  { with: ['想', '要'], words: ['吃', '喝'] },
  // 今天很冷 und 今天天气很冷 „Heute ist es kalt“
  { with: ['冷', '热', '下雨', '下', '雪', '雨'], words: ['天气', '天'] },
  // 你姐姐多大 und 你姐姐今年多大 „Wie alt ist deine ältere Schwester?“
  { with: ['多大', '岁'], words: ['今年'] },
  // 八点了 und 现在八点了 „Es ist schon acht“, 下雨了 und 现在下雨了 „Es regnet“, 太晚了 und 现在太晚了
  { with: ['点', '晚', '早', '了'], words: ['现在'] },
  // 这个很便宜 und 这个东西很便宜 „Das ist billig“
  { with: ['这', '那', '这个', '那个'], words: ['东西'] },
]

/**
 * Personalpronomen und 大家. In einem Satz ohne eins lässt sich oft eins ergänzen, ohne dass er falsch wird
 * (不要看手机 und 你不要看手机 „Schau nicht aufs Handy!“, 明天见 und 我们明天见 „Bis morgen!“); dort sind sie keine
 * Ablenker. Was der deutsche Satz ausspricht, schließt mentionedIn ohnehin aus.
 */
export const PRONOUNS: ReadonlySet<string> = new Set(['我', '你', '您', '他', '她', '它', '我们', '你们', '他们', '她们', '它们', '大家', '咱们'])

/**
 * Formen eines deutschen Worts für den Vergleich mit dem deutschen Satz: klein, ä/ö/ü → a/o/u, dazu ohne übliche
 * Endungen (trinkst, trinken → trink; Lehrerin → lehrer), soweit drei Buchstaben bleiben
 */
function formsDe(word: string): string[] {
  const w = word.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
  const out = [w]
  for (const ending of [/(en|st|et|e|t|n)$/, /(innen|in)$/]) {
    const stem = w.replace(ending, '')
    if (stem !== w && stem.length >= 3) out.push(stem)
  }
  return out
}

/**
 * Spricht der deutsche Satz aus, was das Wort bedeutet? Dann könnte es in einer richtigen Übersetzung stehen
 * („Magst du chinesisches Essen?“ mit 吃 „essen“, „Er ist Lehrer, nicht Student“ mit 他), taugt also nicht als Falle.
 * Verglichen werden die Bedeutungen ohne Klammern mit den Wörtern des Satzes, einfache Endungen abgeschnitten
 * („trinkst“ und „trinken“); mehrteilige Bedeutungen als Wortfolge.
 */
export function mentionedIn(de: string, w: Pick<Word, 'm'>): boolean {
  const text = normDe(de)
  const words = new Set(text.split(' ').flatMap(formsDe))
  for (const term of meaningTerms(w.m)) {
    if (term.includes(' ')) {
      if (` ${text} `.includes(` ${normDe(term)} `)) return true
    } else if (formsDe(term).some((f) => words.has(f))) return true
  }
  return false
}

/** So viele Bausteine liegen beim Satzbau höchstens aus (Satz und Ablenker); einen Ablenker gibt es trotzdem, wenn möglich */
export const MAX_TILES = 9
/** aus so vielen der zuerst genannten (kürzlich gelernten) möglichen Ablenkern wird zufällig gewählt */
const RECENT = 12

/** Deutsche Übersetzung zum Vergleichen: ohne Satzzeichen und Großschreibung */
const normDe = (t: string) =>
  t
    .toLowerCase()
    .replace(/[.,!?;:…„“"'»«()–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Deutsche Übersetzung ohne Hinweise in Klammern, Satzzeichen und Großschreibung: „Guten Tag! (höflich)“ → „guten tag“ */
const coreDe = (t: string) => {
  // gemerkt: Jede Übung vergleicht den Satz mit dem ganzen Vorrat, die Texte wiederholen sich
  let core = coreCache.get(t)
  if (core === undefined) coreCache.set(t, (core = normDe(t.replace(/\([^)]*\)/g, ' '))))
  return core
}
const coreCache = new Map<string, string>()

/** Lassen sich die Zeichen `text` aus den Bausteinen legen, jeder höchstens einmal? */
export function canAssemble(text: string, tiles: readonly string[]): boolean {
  const chars = new Set(tiles.join(''))
  if (![...text].every((ch) => chars.has(ch))) return false
  const used = tiles.map(() => false)
  const from = (i: number): boolean => {
    if (i === text.length) return true
    for (let j = 0; j < tiles.length; j++) {
      if (used[j] || !tiles[j] || !text.startsWith(tiles[j], i)) continue
      used[j] = true
      if (from(i + tiles[j].length)) return true
      used[j] = false
    }
    return false
  }
  return from(0)
}

/** Die Sätze des Kurses, aufbereitet für die Wahl der Ablenker */
export interface CourseSentences {
  /** Sätze, in denen ein Zeichen vorkommt (für clashes) */
  withChar: (char: string) => readonly Sentence[]
  /**
   * Kommen zwei Wörter (Zeichen) im Kurs im selben Satz vor? Sehr häufige Wörter (in mehr als COMMON aller Sätze,
   * etwa 我 oder 你) zählen nicht, sonst wäre alles verwandt.
   */
  together: (a: string, b: string) => boolean
  /** Wörter (Zeichen), mit denen `a` im Kurs in einem Satz vorkommt, wie bei together; leer, wenn `a` sehr häufig ist */
  partners: (a: string) => ReadonlySet<string>
  /** Sätze (IDs), die mindestens ein Inhaltswort mit `s` teilen (sharedWords > 0), `s` selbst eingeschlossen */
  sharing: (s: Pick<Sentence, 'words'>) => ReadonlySet<string>
  /** Abwandlungen (IDs) des Satzes `root` (Sentence.of) */
  variants: (root: string) => ReadonlySet<string>
}

/** Anteil der Sätze, ab dem ein Wort als sehr häufig gilt */
const COMMON = 0.08

/** Verzeichnisse: Zeichen → Sätze, Wort → Wörter im selben Satz */
export function sentenceIndex(sentences: Iterable<Sentence>): CourseSentences {
  const index = new Map<string, Sentence[]>()
  const pairs = new Map<string, Set<string>>()
  const count = new Map<string, number>()
  const byContent = new Map<string, string[]>()
  const family = new Map<string, Set<string>>()
  let total = 0
  for (const s of sentences) {
    total++
    for (const w of new Set(contentHanzi(s))) {
      const list = byContent.get(w)
      if (list) list.push(s.id)
      else byContent.set(w, [s.id])
    }
    if (s.of) {
      const set = family.get(s.of)
      if (set) set.add(s.id)
      else family.set(s.of, new Set([s.id]))
    }
    for (const ch of new Set(plainHanzi([s.zh, ...(s.alt ?? [])].join('')))) {
      const list = index.get(ch)
      if (list) list.push(s)
      else index.set(ch, [s])
    }
    const words = [...new Set(s.words.map((k) => k.split('|')[0]))]
    for (const a of words) {
      count.set(a, (count.get(a) ?? 0) + 1)
      let set = pairs.get(a)
      if (!set) pairs.set(a, (set = new Set()))
      for (const b of words) if (b !== a) set.add(b)
    }
  }
  const common = (w: string) => (count.get(w) ?? 0) > total * COMMON
  const none: ReadonlySet<string> = new Set()
  const partnerCache = new Map<string, ReadonlySet<string>>()
  return {
    withChar: (ch) => index.get(ch) ?? [],
    together: (a, b) => !common(a) && !common(b) && !!pairs.get(a)?.has(b),
    partners: (a) => {
      let set = partnerCache.get(a)
      // ohne sehr häufige Partner, wie together
      if (!set) partnerCache.set(a, (set = common(a) ? none : new Set([...(pairs.get(a) ?? [])].filter((b) => !common(b)))))
      return set
    },
    sharing: (s) => new Set(contentHanzi(s).flatMap((w) => byContent.get(w) ?? [])),
    variants: (root) => family.get(root) ?? none,
  }
}

/** häufige deutsche Wörter ab vier Buchstaben, die nichts über den Inhalt eines Satzes sagen (für clashes) */
const FUNCTION_DE = new Set(
  'eine einen einem einer eines bist sind seid sein nicht kein keine keinen euch ihnen mich dich sich unser aber oder auch noch schon sehr hier dort doch denn wird werden haben habe hast'.split(
    ' ',
  ),
)

/** Inhaltswörter einer Übersetzung (ab vier Buchstaben) in ihren Formen (formsDe) */
function contentForms(text: string): Set<string> {
  return new Set(
    text
      .split(' ')
      .filter((w) => w.length >= 4 && !FUNCTION_DE.has(w))
      .flatMap(formsDe),
  )
}

/**
 * Ergibt ein Ablenker zusammen mit den Bausteinen einen anderen Satz des Kurses, der dasselbe heißt? Verglichen wird
 * die Übersetzung ohne Hinweise in Klammern. Hat der gesuchte Satz selbst einen Hinweis („Danke! (zur Lehrkraft)“),
 * beschreibt der die Lage, und andere Sätze dafür wären oft auch richtig (谢谢您 „Ich danke Ihnen!“); dann genügt
 * schon ein gemeinsames Inhaltswort („danke“). Ganz anderes (老师好 „Guten Tag!“ statt 老师，再见！) bleibt eine Falle.
 */
export function clashes(target: Sentence, d: Pick<Word, 's'>, tiles: readonly string[], course: CourseSentences): boolean {
  const core = coreDe(target.de)
  const forms = /\(/.test(target.de) ? contentForms(core) : null
  const similar = (de: string) => {
    const other = coreDe(de)
    return other === core || (!!forms && [...contentForms(other)].some((f) => forms.has(f)))
  }
  for (const t of course.withChar([...d.s][0])) {
    if (t.id === target.id || !similar(t.de)) continue
    if ([t.zh, ...(t.alt ?? [])].map(plainHanzi).some((p) => p.includes(d.s) && canAssemble(p, tiles))) return true
  }
  return false
}

/** Klingen zwei Wörter gleich (Silben und Töne der Grundform)? 他 und 她 sind beide tā. */
export function sameSound(a: Pick<Word, 'n'>, b: Pick<Word, 'n'>): boolean {
  return a.n.toLowerCase() === b.n.toLowerCase()
}

/** Silben eines Satzes, wie gesprochen (`spoken`), ohne Satzzeichen und Wortgrenzen: "ta1/shi4 ." → "ta1shi4" */
const heardSyllables = (s: Pick<Sentence, 'spoken'>) => s.spoken.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** Klingen zwei Sätze gleich (dieselben Silben und Töne, wie gesprochen)? 他是谁？ und 她是谁？ */
export function soundsAlike(a: Pick<Sentence, 'spoken'>, b: Pick<Sentence, 'spoken'>): boolean {
  return heardSyllables(a) === heardSyllables(b)
}

export interface TileOptions {
  /** zusammengesetzte Wörter, soweit möglich, in bekannte Wörter aus dem Vorrat zerlegen (你好 → 你 + 好) */
  split?: boolean
  /** nach dem Gehörten bauen: kein Ablenker, der wie ein Wort des Satzes klingt */
  audio?: boolean
  /** Sätze des Kurses: kein Ablenker, der einen gleichwertigen anderen Satz ergäbe (clashes); verwandte zuerst */
  course?: CourseSentences
}

/**
 * Bausteine für „Satz bauen“: die Wörter des Satzes und bis zu `want` Ablenker (zusammen höchstens MAX_TILES, aber
 * mindestens ein Ablenker, wenn es einen gibt), gemischt. `pool`: bekannte Wörter, kürzlich gelernte zuerst. Gewählt
 * wird zufällig, zuerst unter den Wörtern, die im Kurs mit einem Wort des Satzes zusammen vorkommen, dann unter den
 * übrigen, jeweils zuerst unter den RECENT ersten. Ablenker stecken weder im Satz noch teilen sie Zeichen oder eine
 * Bedeutung mit einem Wort des Satzes oder miteinander; dazu die Regeln oben in der Datei. Richtig ist der gebaute
 * Satz, nicht die Bausteine.
 */
export function buildTiles(s: Sentence, pool: readonly string[], word: Lookup, want: number, rng: Rng, opts: TileOptions = {}): string[] {
  const known = new Set(pool)
  const pieces = opts.split ? s.words.flatMap((k) => splitWord(k, word, known) ?? [k]) : s.words
  const inSentence = [...s.words, ...pieces].map(word).filter((w): w is Word => !!w)
  const plain = [s.zh, ...(s.alt ?? [])].map(plainHanzi)
  const question = /[？?]\s*$/.test(s.zh)
  const has = (h: string) => inSentence.some((w) => w.s === h)
  const blocked = new Set([
    ...INTERCHANGEABLE.filter((g) => g.some(has)).flat(),
    ...OPTIONAL_WITH.filter((o) => o.with.some(has)).flatMap((o) => o.words),
    ...(inSentence.some((w) => PRONOUNS.has(w.s)) ? [] : PRONOUNS),
  ])
  const n = Math.min(want, Math.max(1, MAX_TILES - pieces.length))
  const tiles = pieces.map((k) => word(k)?.s ?? '')
  const course = opts.course
  // kommt im Kurs mit einem Wort des Satzes zusammen vor (together); die Partner einmal je Wort statt je Kandidat
  const partners = course ? inSentence.filter((x) => !NO_DISTRACTOR.has(x.s)).map((x) => course.partners(x.s)) : []
  const related = (w: Word) => partners.some((set) => set.has(w.s))
  const candidates = pool.filter((k) => !s.words.includes(k) && !pieces.includes(k))
  const near = candidates.filter((k) => {
    const w = word(k)
    return !!w && related(w)
  })
  const nearSet = new Set(near)
  const far = candidates.filter((k) => !nearSet.has(k))
  const order = [near, far].flatMap((list) => [...shuffle(list.slice(0, RECENT), rng), ...shuffle(list.slice(RECENT), rng)])
  const distractors: string[] = []
  const chosen: Word[] = []
  for (const k of order) {
    if (distractors.length >= n) break
    const w = word(k)
    if (!w || NO_DISTRACTOR.has(w.s) || blocked.has(w.s) || (question && w.s === '吗')) continue
    if (plain.some((p) => p.includes(w.s)) || mentionedIn(s.de, w)) continue
    if (inSentence.some((x) => x.s.includes(w.s) || w.s.includes(x.s) || sameMeaning(x, w) || (opts.audio && sameSound(x, w)))) continue
    if (chosen.some((x) => x.s.includes(w.s) || w.s.includes(x.s) || sameMeaning(x, w) || (opts.audio && sameSound(x, w)))) continue
    if (course && clashes(s, w, [...tiles, ...chosen.map((x) => x.s), w.s], course)) continue
    chosen.push(w)
    distractors.push(k)
  }
  return shuffle([...pieces, ...distractors], rng)
}

/**
 * Zeichen der Wörter eines Satzes, in Satzfolge. Gemerkt je Wortliste: Jede Übersetzungsübung vergleicht ihren Satz mit
 * dem ganzen Vorrat (bis zu einigen tausend Sätzen), das Zerlegen der Schlüssel kostete sonst den Großteil der Planung.
 */
function hanziOfWords(s: Pick<Sentence, 'words'>): readonly string[] {
  let hanzi = hanziCache.get(s.words)
  if (!hanzi) hanziCache.set(s.words, (hanzi = s.words.map((k) => k.split('|')[0])))
  return hanzi
}
const hanziCache = new WeakMap<readonly string[], readonly string[]>()

/** Inhaltswörter (Zeichen) eines Satzes für sharedWords, ebenso gemerkt */
function contentHanzi(s: Pick<Sentence, 'words'>): readonly string[] {
  let content = contentCache.get(s.words)
  if (!content) contentCache.set(s.words, (content = hanziOfWords(s).filter((w) => !NO_DISTRACTOR.has(w) && !PRONOUNS.has(w))))
  return content
}
const contentCache = new WeakMap<readonly string[], readonly string[]>()

/** Wörter (Zeichen), die in `a` öfter vorkommen als in `b` */
function without(a: readonly string[], b: readonly string[]): string[] {
  const rest = [...b]
  return a.filter((w) => {
    const i = rest.indexOf(w)
    if (i < 0) return true
    rest.splice(i, 1)
    return false
  })
}

/**
 * Könnte `b` dasselbe sagen wie `a`? Ja, wenn sich die Sätze nur in Wörtern unterscheiden, die man oft weglassen oder
 * dazunehmen kann, ohne dass sich die Übersetzung ändert: NO_DISTRACTOR (很, 了, 是 …), OPTIONAL_WITH (今天很冷 und
 * 今天天气很冷), Pronomen, wenn einem der Sätze eins fehlt (明天见 und 我们明天见), und Wörter, die einander ersetzen
 * können (INTERCHANGEABLE: 我想喝茶 und 我要喝茶). Dann taugt `b` nicht als falsche Übersetzung zu `a`, auch wenn sein
 * deutscher Text anders lautet. Dieselben Wörter in anderer Folge sagen etwas anderes (他们都不是老师 „Keiner von ihnen
 * ist Lehrer“, 他们不都是老师 „Nicht alle …“); gleichwertige Wortstellungen stehen nicht als eigene Sätze im Kurs,
 * sondern unter `alt`.
 */
export function mightMeanSame(a: Pick<Sentence, 'words'>, b: Pick<Sentence, 'words'>): boolean {
  const x = hanziOfWords(a)
  const y = hanziOfWords(b)
  const diff = [...without(x, y), ...without(y, x)]
  if (!diff.length) return false
  const has = (w: string) => x.includes(w) || y.includes(w)
  const optional = new Set([...NO_DISTRACTOR, ...OPTIONAL_WITH.filter((o) => o.with.some(has)).flatMap((o) => o.words)])
  const pronounMissing = !x.some((w) => PRONOUNS.has(w)) || !y.some((w) => PRONOUNS.has(w))
  const replaces = (w: string) => INTERCHANGEABLE.some((g) => g.includes(w) && diff.some((v) => v !== w && g.includes(v)))
  return diff.every((w) => optional.has(w) || (pronounMissing && PRONOUNS.has(w)) || replaces(w))
}

/**
 * Wie viele Inhaltswörter haben zwei Sätze gemeinsam? Ohne NO_DISTRACTOR und Pronomen, die fast überall stehen.
 * 我早上喝茶 und 我晚上喝茶 teilen 喝 und 茶.
 */
export function sharedWords(a: Pick<Sentence, 'words'>, b: Pick<Sentence, 'words'>): number {
  const x = contentHanzi(a)
  const y = contentHanzi(b)
  // meist teilen zwei Sätze gar nichts: dann ohne Zählen
  if (!x.some((w) => y.includes(w))) return 0
  return x.length - without(x, y).length
}

/**
 * Antwortmöglichkeiten für „Übersetzung wählen“: der Satz und bis zu n − 1 andere mit anders lautender Übersetzung.
 * Bis zu n − 2 davon teilen Wörter mit dem Satz (sharedWords, die mit den meisten zuerst): 我早上喝茶 mit „Abends
 * trinke ich Tee.“ als Ablenker lässt sich nur lösen, wenn man 早上 wirklich liest. Die übrigen kommen wie bisher aus dem
 * Vorrat (Sätze des Teils zuerst), damit nicht alle Antworten fast gleich lauten. Übersetzungen, die sich nur im Hinweis
 * in Klammern unterscheiden („Guten Tag! (höflich)“ und „Guten Tag! (zur Lehrkraft)“), gelten als gleich: Beim Hören
 * ließe sich zwischen ihnen nur raten. Kein Ablenker darf dasselbe sagen können wie der Satz (mightMeanSame). Beim
 * Hören (`heard`) auch keiner, der genau so klingt (soundsAlike): 他是中国人 und 她是中国人 sind beide „tā shì
 * Zhōngguórén“, zwischen „Er ist Chinese.“ und „Sie ist Chinesin.“ ließe sich nur raten. `course`: Sätze des Kurses,
 * aus denen `sentence` liest (nur schneller, gleiches Ergebnis).
 */
/** so viele Sätze des Vorrats vergleicht translationOptions nach der Länge, bevor es die übrigen Ablenker nimmt */
const FILL_LOOK = 12

export function translationOptions(
  target: Sentence,
  pool: readonly string[],
  sentence: (id: string) => Sentence | undefined,
  n: number,
  rng: Rng,
  heard = false,
  course?: CourseSentences,
): string[] {
  const seen = new Set([coreDe(target.de)])
  const out: string[] = []
  // Reihenfolge: die ersten headSize des Vorrats gemischt, dann der Rest wie er steht. Der Rest wird nur durchlaufen,
  // nicht kopiert: Der Vorrat umfasst bald alle Sätze des Kurses, gebraucht werden aber nur wenige.
  const headSize = Math.max(8, n * 3)
  const head: string[] = []
  let restFrom = 0
  while (restFrom < pool.length && head.length < headSize) {
    const id = pool[restFrom++]
    if (id !== target.id) head.push(id)
  }
  const mixed = shuffle(head, rng)
  const each = (visit: (id: string) => boolean | void) => {
    for (const id of mixed) if (visit(id) === false) return
    for (let i = restFrom; i < pool.length; i++) if (pool[i] !== target.id && visit(pool[i]) === false) return
  }
  const take = (id: string): boolean => {
    const s = sentence(id)
    if (!s || out.includes(id)) return false
    const d = coreDe(s.de)
    if (seen.has(d) || mightMeanSame(target, s) || (heard && soundsAlike(target, s))) return false
    seen.add(d)
    out.push(id)
    return true
  }
  // Sätze ohne gemeinsames Wort gleich aussortieren (course.sharing), statt jeden einzeln zu vergleichen
  const sharing = course?.sharing(target)
  const near: { id: string; shared: number }[] = []
  each((id) => {
    if (sharing && !sharing.has(id)) return
    const s = sentence(id)
    const shared = s ? Math.min(2, sharedWords(target, s)) : 0
    if (shared > 0) near.push({ id, shared })
  })
  // ähnlich lang wie die Lösung: Ein kurzer Satz zwischen drei langen verrät sich durch seine Länge
  const len = (id: string) => [...plainHanzi(sentence(id)?.zh ?? '')].length
  const own = [...plainHanzi(target.zh)].length
  const gap = (id: string) => Math.abs(len(id) - own) / Math.max(own, 1)
  // nur unter den ersten FILL_LOOK nach der Länge: Längen aller Sätze mit gemeinsamem Wort zu vergleichen, wäre bei
  // häufigen Wörtern (我, 是) zu langsam
  near.sort((p, q) => q.shared - p.shared)
  const gaps = new Map(near.slice(0, FILL_LOOK).map(({ id }) => [id, gap(id)]))
  const first = near.slice(0, FILL_LOOK).sort((p, q) => q.shared - p.shared || gaps.get(p.id)! - gaps.get(q.id)!)
  for (const { id } of [...first, ...near.slice(FILL_LOOK)]) {
    if (out.length >= Math.max(1, n - 2)) break
    take(id)
  }
  // die übrigen aus den ersten passenden des Vorrats, die mit der ähnlichsten Länge zuerst
  const fill: string[] = []
  each((id) => {
    if (fill.length >= FILL_LOOK) return false
    if (id !== target.id && !out.includes(id)) fill.push(id)
  })
  const fillGap = new Map(fill.map((id) => [id, gap(id)]))
  for (const id of fill.sort((p, q) => fillGap.get(p)! - fillGap.get(q)!)) {
    if (out.length >= n - 1) break
    take(id)
  }
  each((id) => {
    if (out.length >= n - 1) return false
    take(id)
  })
  return shuffle([target.id, ...out], rng)
}
