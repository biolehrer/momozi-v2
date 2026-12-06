// Aussprachehilfen für Deutschsprachige („Pinyin üben“, Karte „Aussprache“): Pinyin und deutsche Vergleichswörter sollen
// sich auf den ersten Blick unterscheiden (Rückmeldung 6.12.2026: Bei „wie ch in „ich“, nie „ks““ war unklar, was Pinyin
// ist, was das deutsche Wort und welcher Teil gemeint ist). Dafür eine kleine Auszeichnung im Text:
//   {x}        Pinyin (erscheint wie der Laut am Zeilenanfang, in der Akzentfarbe)
//   „i[ch]“    deutsches Vergleichswort, der Teil in [ ] ist der gemeinte Laut (Textmarker); die Anführungszeichen
//              fallen in der Anzeige weg
//   „[jän]“    ganz markiert: so sprechen, wie man es deutsch liest
// „…“ ohne [ ] bleibt gewöhnlicher Text mit Anführungszeichen (etwa die Rückfrage „Was?“).
// Nur Rechenlogik ohne Svelte-Zustand (Tests: sound-hint.test.ts), angezeigt von components/SoundHint.svelte.

/** ein Stück eines deutschen Vergleichsworts: `mark` = der gemeinte Laut */
export interface WordBit {
  text: string
  mark: boolean
}

export type HintPart =
  | { kind: 'text'; text: string }
  | { kind: 'pinyin'; text: string }
  | { kind: 'word'; bits: WordBit[] }

/** „…“ mit [ ] darin: ein deutsches Vergleichswort */
const WORD = /„([^“]*\[[^“]*)“/g
const PINYIN = /\{([^{}]*)\}/g

function wordBits(inner: string): WordBit[] {
  const bits: WordBit[] = []
  const re = /\[([^[\]]*)\]/g
  let last = 0
  for (const m of inner.matchAll(re)) {
    if (m.index > last) bits.push({ text: inner.slice(last, m.index), mark: false })
    bits.push({ text: m[1], mark: true })
    last = m.index + m[0].length
  }
  if (last < inner.length) bits.push({ text: inner.slice(last), mark: false })
  return bits
}

function pushText(parts: HintPart[], text: string) {
  for (const [i, piece] of text.split(PINYIN).entries()) {
    if (!piece) continue
    parts.push(i % 2 ? { kind: 'pinyin', text: piece } : { kind: 'text', text: piece })
  }
}

/** Zerlegt eine Aussprachehilfe in Text, Pinyin und deutsche Vergleichswörter */
export function parseSoundHint(text: string): HintPart[] {
  const parts: HintPart[] = []
  let last = 0
  for (const m of text.matchAll(WORD)) {
    pushText(parts, text.slice(last, m.index))
    parts.push({ kind: 'word', bits: wordBits(m[1]) })
    last = m.index + m[0].length
  }
  pushText(parts, text.slice(last))
  return parts
}

/** Der Text, wie er zu sehen ist (ohne Auszeichnung): für Längenprüfung und Vorlesen */
export function plainSoundHint(text: string): string {
  return parseSoundHint(text)
    .map((p) => (p.kind === 'word' ? p.bits.map((b) => b.text).join('') : p.text))
    .join('')
}

/** Laute des Pinyin (Anlaute, Auslaute, y und w): stehen sie unausgezeichnet im Text, ist unklar, ob Pinyin gemeint ist */
const PINYIN_SOUNDS = new Set(
  (
    'b p m f d t n l g k h j q x zh ch sh r z c s y w ' +
    'a o e i u ü er ai ei ao ou an en ang eng ong ia ie iao iu ian in iang ing iong ua uo uai ui uan un uang ueng üe ' +
    'üan ün iou uei uen'
  ).split(' '),
)
/** kleingeschriebene deutsche Wörter, die zufällig wie ein Pinyin-Laut aussehen */
const GERMAN_WORDS = new Set(['in', 'an', 'er'])

/**
 * Was an einer Aussprachehilfe nicht eindeutig ist: Klammern, die nicht aufgehen, [ ] außerhalb eines Vergleichsworts,
 * ein Vergleichswort ohne markierten Laut („wie in „Post““), eine Lautfolge in „…“ ohne Markierung, leeres { } oder [ ], und Pinyin-Laute ohne { } („wie ch in …“).
 */
export function soundHintProblems(text: string): string[] {
  const problems: string[] = []
  // Klammern { } und [ ] dürfen nicht verschachtelt oder offen sein
  for (const [open, close] of [
    ['{', '}'],
    ['[', ']'],
  ]) {
    let depth = 0
    for (const ch of text) {
      if (ch === open && ++depth > 1) break
      if (ch === close && --depth < 0) break
    }
    if (depth !== 0) problems.push(`${open} … ${close} nicht geschlossen oder verschachtelt`)
  }
  if (/\{\s*\}|\[\s*\]/.test(text)) problems.push('leeres { } oder [ ]')
  const outside = text.replace(WORD, '')
  if (/[[\]]/.test(outside)) problems.push('[ ] nur in einem deutschen Vergleichswort „…“')
  // eine kurze Lautfolge in „…“ ohne Markierung („nie „ks““): Wort oder Laut? So nicht eindeutig
  for (const m of outside.matchAll(/„([a-zäöüß-]{1,5})“/g)) problems.push(`„${m[1]}“: als Laut „[${m[1]}]“ oder im Wort markieren`)
  // „wie in „Post““: ein Vergleichswort ohne markierten Laut
  for (const m of outside.matchAll(/\bin „([^“]*)“/g)) problems.push(`„${m[1]}“: den gemeinten Laut markieren, etwa „[P]ost“`)
  // alles, was nicht ausgezeichnet ist
  const bare = outside.replace(PINYIN, ' ')
  const loose = [...bare.matchAll(/(?<![\p{L}-])-?([a-zäöüß]+)(?![\p{L}])/gu)]
    .map((m) => m[1])
    .filter((w) => PINYIN_SOUNDS.has(w) && !GERMAN_WORDS.has(w))
  if (loose.length) problems.push(`nicht ausgezeichnet: ${[...new Set(loose)].join(', ')} (Pinyin in { }, Deutsch als „Wo[rt]“)`)
  return problems
}
