// Bereich „Pinyin üben“ (Tab „Üben“): ein kurzer eigener Pfad in Etappen (Anlaute, Auslaute, Schreibweise) und die
// große Silbentabelle (pinyin-table.ts). Inhalte in content/pinyin.json (Prüfung: scripts/content/pinyin-rules.ts).
// Hier steht nur Rechenlogik ohne Svelte-Zustand: welche Aufgaben eine Runde stellt, wie sie abläuft und was als
// geschafft gilt (Tests: pinyin-course.test.ts). Silben mit Ton als Schlüssel wie in pinyin-table.ts („ba1“, „lv4“).
import type { Reviewed } from './content.ts'
import { cellOf, splitSyllableKey, TABLE_FINALS } from './pinyin-table.ts'
import { shuffle, type Rng } from './rng.ts'

/** Was die Etappen einer Gruppe üben: Anlaute, Auslaute oder Schreibregeln */
export type PinyinFocus = 'initial' | 'final' | 'spelling'

/** ein Laut oder eine Schreibregel mit Aussprachehilfe für Deutschsprachige */
export interface PinyinSound {
  /** wie er geschrieben wird („zh“, „ian“) oder kurz die Regel („ü → yu“) */
  sound: string
  /** kurze Aussprachehilfe, immer zu sehen, ausgezeichnet wie in lib/sound-hint.ts („Wie in „i[ch]“, nie wie in „Ta[x]i““) */
  text: string
  /** genauere Erklärung, erst auf Antippen, optional */
  more?: string
  /** Silben mit Ton zum Anhören */
  examples: string[]
}

/** Aufgabe „Wie schreibt man das?“: Die Silbe erklingt, neben der richtigen Schreibweise stehen falsche */
export interface SpellItem {
  say: string
  /** Schreibweisen, die es so nicht gibt („jv3“ für jǚ) */
  wrong: string[]
}

export interface PinyinStage {
  id: string
  title: string
  /** kurz im Knoten des Pfads („zh“, „ai“) */
  glyph: string
  /** worum es geht, ein Satz */
  goal: string
  /** Erklärung vor den Lauten, optional */
  intro?: string
  sounds: PinyinSound[]
  /** Mundskizzen zu dieser Etappe (ids aus `sketches` der Datei), über den Lauten */
  sketches?: string[]
  /** Hinweis am Ende, optional */
  tip?: string
  /** Gruppen ähnlicher Silben im selben Ton: eine erklingt, man wählt, welche */
  listen: string[][]
  spell?: SpellItem[]
}

export interface PinyinUnit {
  id: string
  title: string
  text: string
  focus: PinyinFocus
  stages: PinyinStage[]
}

export interface PinyinFile {
  reviewed?: Reviewed
  intro: string[]
  /** Mundskizzen (Bilder: public/pinyin/mund/<id>.svg), in den Etappen über `sketches` gezeigt */
  sketches?: MouthSketch[]
  units: PinyinUnit[]
}

/**
 * Mundskizze: Kopf im Schnitt (Zunge, Luft) oder Lippen von vorn, gezeichnet von scripts/pinyin/mundskizzen.py.
 * Titel und Text ausgezeichnet wie die Aussprachehilfen (lib/sound-hint.ts).
 */
export interface MouthSketch {
  id: MouthSketchId
  title: string
  text: string
}

/** die Skizzen, die es als Bild gibt */
export const MOUTH_SKETCHES = ['bp', 'jqx', 'zh', 'zcs', 'iue'] as const
export type MouthSketchId = (typeof MOUTH_SKETCHES)[number]

/** Skizzen mit einem Bild je Laut (drei nebeneinander); groß zeigt die App sie einzeln untereinander */
export const SKETCH_PANELS: Readonly<Partial<Record<MouthSketchId, number>>> = { jqx: 3, zh: 3, zcs: 3 }

/** Adresse des Bilds einer Mundskizze, mit `panel` (1, 2, …) das Bild eines einzelnen Lauts */
export const sketchUrl = (id: string, base = '/', panel?: number) => `${base}pinyin/mund/${id}${panel ? `-${panel}` : ''}.svg`

/** Bilder, die groß erscheinen: die einzelnen Laute, sonst das ganze Bild */
export function sketchBigUrls(id: MouthSketchId, base = '/'): string[] {
  const n = SKETCH_PANELS[id] ?? 0
  return n ? Array.from({ length: n }, (_, i) => sketchUrl(id, base, i + 1)) : [sketchUrl(id, base)]
}

/** ein Bild im Fenster der Mundskizzen: ein Laut eines Streifens oder ein ganzes Bild */
export interface SketchSlide {
  sketch: MouthSketch
  url: string
  /** Laut im Streifen (1, 2, …), 0 bei einem ganzen Bild */
  panel: number
}

/**
 * alle Bilder der Skizzen hintereinander, Streifen Laut für Laut (zum Blättern im Fenster). Mit `only` (Laute, ü als v)
 * bleiben von einem Streifen nur die Bilder dieser Laute; die Laute eines Streifens stehen in seinem Titel in derselben
 * Reihenfolge wie die Bilder („{j} {q} {x}“).
 */
export function sketchSlides(sketches: readonly MouthSketch[], base = '/', only?: readonly string[]): SketchSlide[] {
  return sketches.flatMap((sketch) => {
    const n = SKETCH_PANELS[sketch.id] ?? 0
    if (!n) return [{ sketch, url: sketchUrl(sketch.id, base), panel: 0 }]
    const sounds = soundTokens(sketch.title)
    return Array.from({ length: n }, (_, i) => ({ sketch, url: sketchUrl(sketch.id, base, i + 1), panel: i + 1 })).filter(
      (sl) => !only || only.includes(sounds[sl.panel - 1]),
    )
  })
}

/** Wischen im Fenster: genug waagerecht gezogen blättert (nach links gezogen → nächstes Bild), sonst nichts */
export function swipeStep(dx: number, dy: number, min = 48): -1 | 0 | 1 {
  if (Math.abs(dx) < min || Math.abs(dx) < Math.abs(dy) * 1.2) return 0
  return dx < 0 ? 1 : -1
}

/** Skizzen einer Etappe in ihrer Reihenfolge (unbekannte ids fallen weg) */
export function stageSketches(file: Pick<PinyinFile, 'sketches'>, stage: Pick<PinyinStage, 'sketches'>): MouthSketch[] {
  const all = file.sketches ?? []
  return (stage.sketches ?? []).flatMap((id) => all.filter((k) => k.id === id))
}

/** eine Aufgabe der Runde */
export interface DrillItem {
  /** die Silbe, die erklingt */
  say: string
  /** zur Wahl, darunter `say` */
  options: string[]
  /** listen: ähnliche Silben zur Wahl; spell: Schreibweisen zur Wahl; dictate: selbst tippen (ohne Ton, `options` leer) */
  kind: 'listen' | 'spell' | 'dictate'
}

/** so viele Diktat-Aufgaben mischt eine Runde unter die übrigen */
export const DICTATE_PER_ROUND = 2

/** was man beim Diktat tippt: die Silbe ohne Ton, ü als v nur dort, wo Punkte geschrieben werden (lv, nve, aber ju) */
export function dictationAnswer(key: string): string {
  return key.replace(/[1-5]$/, '')
}

/** Eingabe vereinheitlichen: klein, ü als v, ohne Leerzeichen und Apostroph */
export function normalizeTyped(typed: string): string {
  return typed.toLowerCase().replace(/ü/g, 'v').replace(/[\s']/g, '')
}

export const checkDictation = (typed: string, key: string): boolean => normalizeTyped(typed) === dictationAnswer(key)

/**
 * Hinweis zu typischen Schreibfehlern beim Diktat (nur wenn der Laut stimmte, die Schreibweise aber nicht): ü mit
 * Punkten nach j, q, x, y; ü ohne Punkte nach l und n; die volle statt der kurzen Form (guei statt gui). null: kein
 * solcher Fehler.
 */
export function dictationNote(typed: string, key: string): string | null {
  const t = normalizeTyped(typed)
  const a = dictationAnswer(key)
  if (!t || t === a) return null
  if (/^[jqxy]/.test(a) && t === a.replace(/^([jqxy])u/, '$1v')) return `Nach ${a[0]} schreibt man ü ohne Punkte: ${a.replace('v', 'ü')}.`
  if (/^[ln]v/.test(a) && t === a.replace('v', 'u')) return `Nach ${a[0]} braucht ü seine Punkte, sonst wäre es u: ${a.replace('v', 'ü')}.`
  const long = a.replace(/ui$/, 'uei').replace(/iu$/, 'iou').replace(/un$/, 'uen')
  if (long !== a && t === long) return `Geschrieben wird die Kurzform: ${a}.`
  return null
}

/** Anlaute, wie man sie tippt (zwei Buchstaben zuerst); y und w gehören zur Schreibweise des Auslauts */
const TYPED_INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's']

/**
 * Getipptes beim Diktat in Anlaut und Auslaut teilen (zwei Felder): Anlaut ist der Anfang, der ein Anlaut ist (zh vor
 * z), der Rest der Auslaut. `open`: Der Anlaut kann noch weitergehen (z, c, s ohne h dahinter), die Schreibmarke
 * bleibt dann im Anlaut-Feld.
 */
export function splitTyped(typed: string): { initial: string; final: string; open: boolean } {
  const t = normalizeTyped(typed)
  const initial = TYPED_INITIALS.find((i) => t.startsWith(i)) ?? ''
  const final = t.slice(initial.length)
  return { initial, final, open: !final && /^[zcs]$/.test(initial) }
}

/** ein Stück des Vergleichs: richtig, fehlte (stand in der Lösung) oder zu viel (getippt, gehört nicht hinein) */
export interface DictationPiece {
  text: string
  kind: 'ok' | 'missing' | 'extra'
}

/**
 * Vergleich nach einem Diktat, getrennt nach Anlaut und Auslaut: Buchstaben, die in derselben Reihenfolge in Lösung
 * und Eingabe stehen, sind richtig; die übrigen der Lösung fehlten, die übrigen der Eingabe waren zu viel. Nebeneinander
 * stehende Buchstaben derselben Art sind zusammengefasst. ü steht als ü.
 */
export function compareDictation(typed: string, key: string): { initial: DictationPiece[]; final: DictationPiece[] } {
  const t = splitTyped(typed)
  const a = splitTyped(dictationAnswer(key))
  return { initial: diffLetters(t.initial, a.initial), final: diffLetters(t.final, a.final) }
}

function diffLetters(typed: string, answer: string): DictationPiece[] {
  const n = typed.length
  const m = answer.length
  // längste gemeinsame Teilfolge
  const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) L[i][j] = typed[i] === answer[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out: DictationPiece[] = []
  const push = (ch: string, kind: DictationPiece['kind']) => {
    const c = ch === 'v' ? 'ü' : ch
    const last = out[out.length - 1]
    if (last?.kind === kind) last.text += c
    else out.push({ text: c, kind })
  }
  let i = 0
  let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && typed[i] === answer[j]) {
      push(answer[j], 'ok')
      i++
      j++
    } else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) push(answer[j++], 'missing')
    else push(typed[i++], 'extra')
  }
  return out
}

/** so viele Aufgaben hat eine Runde höchstens */
export const ROUND_SIZE = 10
/** mit weniger Aufgaben (zu wenig Aufnahmen) gibt es keine Runde */
export const MIN_ROUND = 3

/**
 * Aufgaben einer Runde: bis zu n, reihum aus den Hörgruppen und Schreibaufgaben gezogen, damit möglichst viele
 * verschiedene Gegensätze drankommen. Nur Silben, die `usable` zulässt (eine Aufnahme haben), können erklingen; die
 * anderen stehen trotzdem zur Wahl. Dieselbe Silbe kommt erst wieder, wenn alle anderen dran waren, und nie zweimal
 * hintereinander. `dictate`: so viele Aufgaben davon sind ein Diktat (Silbe hören, selbst tippen).
 */
export function drillItems(stage: PinyinStage, n: number, rng: Rng, usable: (key: string) => boolean, dictate = 0): DrillItem[] {
  const pools: DrillItem[][] = []
  for (const group of stage.listen) {
    const items = group.filter(usable).map((say) => ({ say, options: group, kind: 'listen' as const }))
    if (items.length) pools.push(shuffle(items, rng))
  }
  for (const s of stage.spell ?? []) {
    if (usable(s.say)) pools.push([{ say: s.say, options: [s.say, ...s.wrong], kind: 'spell' }])
  }
  const out: DrillItem[] = []
  const used = new Set<string>()
  let order = shuffle(pools, rng)
  while (out.length < n && order.some((p) => p.length)) {
    for (const pool of order) {
      if (out.length >= n) break
      // erst Silben, die in dieser Runde noch nicht erklungen sind
      const i = Math.max(0, pool.findIndex((it) => !used.has(it.say)))
      const [item] = pool.splice(i, 1)
      if (!item) continue
      used.add(item.say)
      out.push({ ...item, options: shuffle(item.options, rng) })
    }
    order = shuffle(order, rng)
  }
  // Diktat: Silben der Etappe selbst tippen, am liebsten welche, die in der Runde noch nicht erklingen; sie ersetzen
  // die letzten gezogenen Aufgaben, damit die Runde nicht länger wird
  const candidates = [...new Set([...stage.listen.flat(), ...(stage.spell ?? []).map((sp) => sp.say)])].filter(usable)
  const fresh = shuffle(candidates.filter((k) => !used.has(k)), rng)
  const picks = [...fresh, ...shuffle(candidates.filter((k) => used.has(k)), rng)].slice(0, Math.min(dictate, n))
  if (picks.length) out.splice(Math.max(0, Math.min(out.length, n - picks.length)))
  for (const say of picks) out.push({ say, options: [], kind: 'dictate' })
  return spreadRepeats(shuffle(out, rng))
}

/** gleiche Silben nicht direkt hintereinander: bei Bedarf mit einer späteren tauschen */
function spreadRepeats(items: DrillItem[]): DrillItem[] {
  for (let i = 1; i < items.length; i++) {
    if (items[i].say !== items[i - 1].say) continue
    const j = items.findIndex((it, k) => k > i && it.say !== items[i - 1].say && it.say !== items[i + 1]?.say)
    if (j > 0) [items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

/**
 * Ablauf einer Runde (wie die Hörübung der Töne): Falsch beantwortete Aufgaben kommen am Ende noch einmal (einmal).
 * Der Balken zählt erledigte Aufgaben, gewertet wird der erste Versuch.
 */
export interface PinyinRun {
  queue: DrillItem[]
  pos: number
  /** Stellen in der ursprünglichen Runde, die schon einmal falsch waren */
  missed: number[]
  /** Stelle jeder Aufgabe in der Schlange in der ursprünglichen Runde */
  origin: number[]
  total: number
  done: number
  firstRight: number
}

export function startRun(items: readonly DrillItem[]): PinyinRun {
  return { queue: [...items], pos: 0, missed: [], origin: items.map((_, i) => i), total: items.length, done: 0, firstRight: 0 }
}

export function runItem(r: PinyinRun): DrillItem | undefined {
  return r.queue[r.pos]
}

export function runFinished(r: PinyinRun): boolean {
  return r.pos >= r.queue.length
}

export function runProgress(r: PinyinRun): number {
  return r.total ? r.done / r.total : 0
}

export function answerRun(r: PinyinRun, correct: boolean): PinyinRun {
  const item = runItem(r)
  if (!item) return r
  const at = r.origin[r.pos]
  const retry = r.missed.includes(at)
  const next: PinyinRun = { ...r, pos: r.pos + 1 }
  if (!retry && correct) next.firstRight = r.firstRight + 1
  if (correct || retry) next.done = r.done + 1
  else {
    next.queue = [...r.queue, item]
    next.origin = [...r.origin, at]
    next.missed = [...r.missed, at]
  }
  return next
}

/** Silben, die in dieser Runde beim ersten Versuch falsch waren (für den Abschluss), ohne Doppelte */
export function missedSyllables(r: PinyinRun): string[] {
  return [...new Set(r.missed.map((at) => r.queue[at]?.say).filter((k): k is string => !!k))]
}

/** Lernstand des Bereichs (gespeichert unter meta „pinyin“): je geschaffter Etappe wann und wie gut */
export interface PinyinProgress {
  stages: Record<string, { at: number; best: number }>
}

export const emptyProgress = (): PinyinProgress => ({ stages: {} })

/** Etappe als geschafft eintragen; `score` ist der Anteil richtig beim ersten Versuch (0–1), der beste bleibt */
export function markStage(p: PinyinProgress, id: string, score: number, now: number): PinyinProgress {
  const old = p.stages[id]
  return { stages: { ...p.stages, [id]: { at: now, best: Math.max(score, old?.best ?? 0) } } }
}

/** Pfad aus Gruppen mit Etappen (auch der Pfad unter „Töne“, lib/tone-stages.ts) */
interface StageFile<S extends { id: string }> {
  units: readonly { stages: readonly S[] }[]
}

/** alle Etappen in Pfad-Reihenfolge */
export function allStages<S extends { id: string } = PinyinStage>(file: StageFile<S>): S[] {
  return file.units.flatMap((u) => [...u.stages])
}

/** Gruppe, zu der eine Etappe gehört */
export function unitOf<U extends { stages: readonly { id: string }[] } = PinyinUnit>(file: { units: readonly U[] }, id: string): U | undefined {
  return file.units.find((u) => u.stages.some((s) => s.id === id))
}

/** Zahl der geschafften Etappen; Einträge zu Etappen, die es nicht mehr gibt, zählen nicht */
export function doneCount(file: StageFile<{ id: string }>, p: PinyinProgress): number {
  return allStages(file).filter((s) => p.stages[s.id]).length
}

/** erste Etappe, die noch nicht geschafft ist (undefined: alle geschafft) */
export function nextStage<S extends { id: string } = PinyinStage>(file: StageFile<S>, p: PinyinProgress): S | undefined {
  return allStages(file).find((s) => !p.stages[s.id])
}

/**
 * Silben zum Nachsprechen in einer Etappe (components/pinyin/SyllableMimic.svelte): je Laut die erste Beispielsilbe,
 * deren Aufnahme taugt (`usable`), in der Reihenfolge der Laute. Die Schreib-Etappen (mit `spell`) haben keine: Dort
 * geht es um die Schrift, nicht um den Klang.
 */
export function mimicSyllables(stage: PinyinStage, usable: (key: string) => boolean): { sound: string; key: string }[] {
  if (stage.spell?.length) return []
  const out: { sound: string; key: string }[] = []
  const seen = new Set<string>()
  for (const s of stage.sounds) {
    const key = s.examples.find((k) => usable(k) && !seen.has(k))
    if (!key) continue
    seen.add(key)
    out.push({ sound: s.sound, key })
  }
  return out
}

/** Laute, die „wie im Deutschen“ klingen: Ihr Unterschied braucht nach einem Fehler keinen Merksatz */
const PLAIN_SOUND = /^wie im deutschen$/i

/**
 * Merksatz nach einer verwechselten Silbe (Runde einer Etappe): die Laute der Etappe, in denen sich die Silben `keys`
 * unterscheiden, je mit ihrer kurzen Hilfe, in der Reihenfolge von `keys` (die richtige Silbe zuerst übergeben). In
 * den Anlaut-Etappen zählt der Anlaut, in den Auslaut-Etappen der Auslaut (iu und iou, ü und v sind derselbe). Leer,
 * wenn ein Laut nicht in der Etappe steht, sich nichts unterscheidet, alle nur „wie im Deutschen“ klingen oder die
 * Etappe Schreibregeln übt.
 */
export function contrastSounds(stage: Pick<PinyinStage, 'sounds'>, focus: PinyinFocus, keys: readonly string[]): PinyinSound[] {
  if (focus === 'spelling') return []
  const finalId = (sound: string) => TABLE_FINALS.find((f) => f.label === sound)?.id ?? sound.replace(/ü/g, 'v')
  const out: PinyinSound[] = []
  for (const key of keys) {
    const syl = splitSyllableKey(key)?.syllable
    if (!syl) return []
    const cell = cellOf(syl)
    const part = focus === 'initial' ? cell.initial : cell.final
    const sound = stage.sounds.find((s) => (focus === 'initial' ? s.sound === part : finalId(s.sound) === part))
    if (!sound) return []
    if (!out.includes(sound)) out.push(sound)
  }
  if (out.length < 2 || out.every((s) => PLAIN_SOUND.test(s.text.trim()))) return []
  return out
}

/**
 * Passt das Ziel der Etappe (`goal`) als Hinweis zur Aufgabe? Nur, wenn es jeden Laut nennt ({…}), in dem sich die
 * Silben zur Wahl unterscheiden (UI-Plan vom 7.12.2026: „Der Hauch unterscheidet b von p“ hilft bei mǎn oder fǎn nicht).
 * In den Anlaut-Etappen zählt der Anlaut, in den Auslaut-Etappen der Auslaut („{-ng}“ nennt alle auf -ng); in den
 * Schreib-Etappen passt es immer.
 */
export function hintFits(goal: string, focus: PinyinFocus, options: readonly string[]): boolean {
  if (focus === 'spelling') return true
  const tokens = soundTokens(goal)
  const named = new Set(tokens.filter((t) => !t.startsWith('-')))
  /** „{-n}“, „{-ng}“: alle Auslaute mit diesem Ende */
  const ends = tokens.filter((t) => t.startsWith('-')).map((t) => t.slice(1))
  const parts = differingParts(focus, options)
  if (!parts || parts.size < 2) return false
  return [...parts].every((x) => named.has(x) || (focus === 'final' && ends.some((e) => x.endsWith(e))))
}

/** Pinyin-Laute in `{ }` eines Texts, ü als v */
const soundTokens = (text: string) => [...text.matchAll(/\{([^}]+)\}/g)].map((m) => m[1].replace(/ü/g, 'v'))

/** Anlaute bzw. Auslaute (ü als v) der Antworten einer Aufgabe; null, wenn eine keine Silbe der Tabelle ist */
export function differingParts(focus: PinyinFocus, options: readonly string[]): Set<string> | null {
  const parts = new Set<string>()
  for (const key of options) {
    const syl = splitSyllableKey(key)?.syllable
    if (!syl) return null
    const cell = cellOf(syl)
    const part = focus === 'initial' ? cell.initial : (TABLE_FINALS.find((f) => f.id === cell.final)?.label ?? cell.final)
    parts.add(part.replace(/ü/g, 'v'))
  }
  return parts
}

/**
 * Mundskizzen, die zu einer Aufgabe passen: nur die, deren Titel einen der Laute nennt, in denen sich die Antworten
 * unterscheiden (die Skizze zu j, q, x hilft nicht bei gāi oder kāi). In Schreib-Etappen alle.
 */
export function sketchesFor<K extends Pick<MouthSketch, 'title'>>(sketches: readonly K[], focus: PinyinFocus, options: readonly string[]): K[] {
  if (focus === 'spelling') return [...sketches]
  const parts = differingParts(focus, options)
  if (!parts || parts.size < 2) return []
  return sketches.filter((k) => soundTokens(k.title).some((t) => parts.has(t)))
}

/**
 * Stand eines kurzen Pfads auf seiner Kachel unter „Üben“, immer im selben Stil (UI-Plan vom 7.12.2026): vor dem Start,
 * was einen erwartet („9 Etappen“), danach der Stand („3 von 9“, „Alle 9 geschafft“). `next` ist die Etappe, zu der
 * „Weiter“ auf der Kachel führt (nur, wenn begonnen und noch nicht fertig); `share` füllt den dünnen Balken.
 */
export function pathLine(
  file: StageFile<{ id: string; title: string }>,
  p: PinyinProgress,
): { text: string; share: number; next?: string } {
  const done = doneCount(file, p)
  const total = allStages(file).length
  if (!done) return { text: `${total} Etappen`, share: 0 }
  const next = nextStage(file, p)
  return next ? { text: `${done} von ${total}`, share: done / total, next: next.id } : { text: `Alle ${total} geschafft`, share: 1 }
}

/** ein Eintrag der Lautliste einer Etappe: ein Laut oder mehrere, die „wie im Deutschen“ klingen */
export interface SoundEntry {
  /** Laute (meist einer) */
  sounds: string[]
  text: string
  more?: string
  examples: string[]
}

/**
 * Lautliste einer Etappe zum Lesen (UI-Bericht vom 6.12.2026: kürzer für Anfänger): Laute, die „wie im Deutschen“
 * klingen, stehen zusammen in einer Zeile an der Stelle des ersten von ihnen, mit je einer Beispielsilbe; alle anderen
 * einzeln wie in der Datei. Erst ab zwei solchen Lauten.
 */
export function soundEntries(sounds: readonly PinyinSound[]): SoundEntry[] {
  const plain = sounds.filter((s) => /^wie im deutschen\.?$/i.test(s.text.trim()) && !s.more)
  if (plain.length < 2) return sounds.map((s) => ({ sounds: [s.sound], text: s.text, more: s.more, examples: s.examples }))
  const out: SoundEntry[] = []
  for (const s of sounds) {
    if (!plain.includes(s)) out.push({ sounds: [s.sound], text: s.text, more: s.more, examples: s.examples })
    else if (s === plain[0])
      out.push({ sounds: plain.map((p) => p.sound), text: s.text, examples: plain.map((p) => p.examples[0]).filter((k): k is string => !!k) })
  }
  return out
}

/** Etappe nach `id` im Pfad */
export function stageAfter<S extends { id: string } = PinyinStage>(file: StageFile<S>, id: string): S | undefined {
  const all = allStages(file)
  const i = all.findIndex((s) => s.id === id)
  return i < 0 ? undefined : all[i + 1]
}

/**
 * Datei je Silbe mit Ton aus den Wort-Aufnahmen der Datenbank: Einsilber (ein Zeichen, eine Silbe) wie „八|ba1“.
 * Ersatz, solange die Datenbank keinen eigenen Abschnitt `syllables` mit dieser Silbe hat. Bei mehreren Wörtern gilt
 * das erste.
 */
export function syllableFilesFromWords(words: Readonly<Record<string, { f: string }>>): Map<string, string> {
  const out = new Map<string, string>()
  for (const [key, e] of Object.entries(words)) {
    const bar = key.indexOf('|')
    const hanzi = key.slice(0, bar)
    const py = key.slice(bar + 1)
    if ([...hanzi].length !== 1 || !/^[a-z]+[1-5]$/.test(py) || out.has(py)) continue
    out.set(py, e.f)
  }
  return out
}
