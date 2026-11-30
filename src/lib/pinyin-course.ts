// Bereich „Pinyin üben“ (Tab „Üben“): ein kurzer eigener Pfad in Etappen (Anlaute, Auslaute, Schreibweise) und die
// große Silbentabelle (pinyin-table.ts). Inhalte in content/pinyin.json (Prüfung: scripts/content/pinyin-rules.ts).
// Hier steht nur Rechenlogik ohne Svelte-Zustand: welche Aufgaben eine Runde stellt, wie sie abläuft und was als
// geschafft gilt (Tests: pinyin-course.test.ts). Silben mit Ton als Schlüssel wie in pinyin-table.ts („ba1“, „lv4“).
import type { Reviewed } from './content.ts'
import { shuffle, type Rng } from './rng.ts'

/** Was die Etappen einer Gruppe üben: Anlaute, Auslaute oder Schreibregeln */
export type PinyinFocus = 'initial' | 'final' | 'spelling'

/** ein Laut oder eine Schreibregel mit Aussprachehilfe für Deutschsprachige */
export interface PinyinSound {
  /** wie er geschrieben wird („zh“, „ian“) oder kurz die Regel („ü → yu“) */
  sound: string
  /** kurze Aussprachehilfe, immer zu sehen („Wie ch in „ich“, nie „ks““) */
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
  units: PinyinUnit[]
}

/** eine Aufgabe der Runde */
export interface DrillItem {
  /** die Silbe, die erklingt */
  say: string
  /** zur Wahl, darunter `say` */
  options: string[]
  kind: 'listen' | 'spell'
}

/** so viele Aufgaben hat eine Runde höchstens */
export const ROUND_SIZE = 10
/** mit weniger Aufgaben (zu wenig Aufnahmen) gibt es keine Runde */
export const MIN_ROUND = 3

/**
 * Aufgaben einer Runde: bis zu n, reihum aus den Hörgruppen und Schreibaufgaben gezogen, damit möglichst viele
 * verschiedene Gegensätze drankommen. Nur Silben, die `usable` zulässt (eine Aufnahme haben), können erklingen; die
 * anderen stehen trotzdem zur Wahl. Dieselbe Silbe kommt erst wieder, wenn alle anderen dran waren, und nie zweimal
 * hintereinander.
 */
export function drillItems(stage: PinyinStage, n: number, rng: Rng, usable: (key: string) => boolean): DrillItem[] {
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

/** Etappe zur Schreibweise von Silben ohne Anlaut (yi, wu, yu); die Silbentabelle verweist bei solchen Silben darauf */
export const NO_INITIAL_STAGE = 'y-w-ue'

/** alle Etappen in Pfad-Reihenfolge */
export function allStages(file: Pick<PinyinFile, 'units'>): PinyinStage[] {
  return file.units.flatMap((u) => u.stages)
}

/** Gruppe, zu der eine Etappe gehört */
export function unitOf(file: Pick<PinyinFile, 'units'>, id: string): PinyinUnit | undefined {
  return file.units.find((u) => u.stages.some((s) => s.id === id))
}

/** Zahl der geschafften Etappen; Einträge zu Etappen, die es nicht mehr gibt, zählen nicht */
export function doneCount(file: Pick<PinyinFile, 'units'>, p: PinyinProgress): number {
  return allStages(file).filter((s) => p.stages[s.id]).length
}

/** erste Etappe, die noch nicht geschafft ist (undefined: alle geschafft) */
export function nextStage(file: Pick<PinyinFile, 'units'>, p: PinyinProgress): PinyinStage | undefined {
  return allStages(file).find((s) => !p.stages[s.id])
}

/** Etappe nach `id` im Pfad */
export function stageAfter(file: Pick<PinyinFile, 'units'>, id: string): PinyinStage | undefined {
  const all = allStages(file)
  const i = all.findIndex((s) => s.id === id)
  return i < 0 ? undefined : all[i + 1]
}

/**
 * Etappe, die einen Laut erklärt, je Anlaut bzw. Auslaut (für den Verweis aus der Silbentabelle). Schlüssel wie die
 * Laute der Etappen („zh“, „ian“, „ü“): zuerst aus den Gruppen mit diesem Schwerpunkt, dann aus den Schreibregeln
 * („-i“).
 */
export function stagesBySound(file: Pick<PinyinFile, 'units'>, focus: 'initial' | 'final'): Map<string, PinyinStage> {
  const out = new Map<string, PinyinStage>()
  for (const f of [focus, 'spelling']) {
    for (const u of file.units) {
      if (u.focus !== f) continue
      for (const s of u.stages) for (const x of s.sounds) if (!out.has(x.sound)) out.set(x.sound, s)
    }
  }
  return out
}

/**
 * Beispielwort je Silbe mit Ton für die Silbentabelle: einsilbige Wörter (ein Zeichen) aus den geprüften Listen, bei
 * mehreren das aus der niedrigsten Stufe (`level`, Zusatzwörter ohne Stufe zuletzt), sonst das erste. Namen fallen weg
 * (`skip`).
 */
export function examplesBySyllable<W extends { s: string; n: string }>(
  words: Iterable<[string, W]>,
  level: (key: string) => number | undefined,
  skip: (key: string) => boolean = () => false,
): Map<string, W> {
  const out = new Map<string, { w: W; level: number }>()
  for (const [key, w] of words) {
    if ([...w.s].length !== 1 || skip(key)) continue
    const py = w.n.trim().toLowerCase().replace(/ü|u:/g, 'v')
    if (!/^[a-z]+[1-4]$/.test(py)) continue
    const lv = level(key) ?? Infinity
    const old = out.get(py)
    if (!old || lv < old.level) out.set(py, { w, level: lv })
  }
  return new Map([...out].map(([k, v]) => [k, v.w]))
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
