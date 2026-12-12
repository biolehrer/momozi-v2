// Momo im Einsatz: welcher Hinweis gerade offen ist, welche schon kamen (nur auf diesem Gerät, IndexedDB „momo-seen“),
// und die Texte aus content/momo.json, nur mit Prüfvermerk. Wann welcher Hinweis dran ist: lib/momo/hints.ts; Anzeige:
// components/momo/MomoLayer.svelte (in App.svelte). Die Seiten rufen queueMomo auf, wenn etwas Neues erscheint: Nach
// einer ganz kurzen Pause (die neue Seite steht) kommt der erste fällige Hinweis, sofern gerade kein anderer offen ist.
// Tippt man vorher schon etwas an, entfällt er für diesen Besuch und wartet auf die nächste passende Stelle: Momo kommt
// nie mitten in eine Aufgabe. Solange er hereinkommt (SETTLE_MS, nach dem Blättern kürzer), zählt ein Tipp nicht: Er war
// für die Seite darunter gedacht und würde den Hinweis sonst ungelesen schließen. Ein Hinweis gilt als gezeigt, sobald
// er erscheint. Alle von vorn: „Momos Hinweise zurücksetzen“ in den Optionen (resetMomo).
import { untrack } from 'svelte'
import { isReviewed } from '../content'
import { course } from '../course.svelte'
import { getMeta, setMeta } from '../db'
import { EXAM_PASS } from '../exam'
import { SPEAK_PAUSE_MINUTES } from '../lesson/speak'
import type { MomoPose } from './figure'
import { fillText, hintDue, lessonOfGrammar, settled, type MomoFile, type MomoHint, type MomoHintId } from './hints'

export const SEEN_KEY = 'momo-seen'
/** so lange wartet Momo, bis die neue Seite steht: kurz, damit er beim Öffnen kommt und nicht erst beim ersten Tipp */
const DELAY_MS = 150
/** so lange nach dem Erscheinen zählen Tipps, Enter und Leertaste nicht (Sprechblase kommt nach 0,32 s, steht nach 0,58 s) … */
export const SETTLE_MS = 500
/** … und nach dem Blättern auf die nächste Seite */
export const SETTLE_PAGE_MS = 250
/** so lange dauert sein Abgang (MomoLayer.svelte) */
const LEAVE_MS = 300

export interface MomoPageShown {
  title?: string
  text: string
  pose: MomoPose
}

export interface MomoOpen {
  id: MomoHintId
  pages: MomoPageShown[]
  page: number
  /** winkt beim Landen */
  wave: boolean
  /** was auf Seite `page` scharf bleibt */
  spot?: (page: number) => Element | null
  /** ab diesem Zeitpunkt (ms) blättert ein Tipp weiter (settled) */
  readyAt: number
}


const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const momo = $state({
  open: null as MomoOpen | null,
  /** Abgang läuft */
  closing: false,
  /** schon gezeigte Hinweise */
  seen: [] as string[],
})

let hints = new Map<MomoHintId, MomoHint>()
let leaveTimer: ReturnType<typeof setTimeout> | undefined

const modules = import.meta.glob('/content/momo.json', { import: 'default' })

/** Texte und gezeigte Hinweise laden (beim Start der App); ohne sie bleibt Momo einfach weg */
export async function loadMomo() {
  try {
    const [saved, file] = await Promise.all([getMeta<string[]>(SEEN_KEY), modules['/content/momo.json']?.() as Promise<MomoFile> | undefined])
    momo.seen = Array.isArray(saved) ? saved.filter((x) => typeof x === 'string') : []
    if (file && isReviewed(file.reviewed)) hints = new Map(file.hints.map((h) => [h.id, h]))
  } catch {
    hints = new Map()
  }
}

/** Wort aus einem Hinweis (lena: das Wort, bei dessen Vorstellung er kommt) */
export function momoWord(id: MomoHintId): string | undefined {
  return hints.get(id)?.word
}

/** Käme der Hinweis jetzt? (Text da, noch nicht gezeigt oder Testmodus, gerade kein anderer offen) */
export function momoWants(id: MomoHintId): boolean {
  return untrack(() => hints.has(id) && !momo.open && hintDue(id, new Set(momo.seen)))
}

/** Werte für die Platzhalter (hints.ts); `facts`: was die Seite beisteuert, etwa die Stufe des Abschlusstests */
function factsFor(extra: Readonly<Record<string, string>> = {}) {
  return (name: string, arg?: string): string | undefined => {
    if (name === 'lektion') {
      const n = arg && course.data ? lessonOfGrammar(course.data.path, arg) : undefined
      return n === undefined ? undefined : String(n)
    }
    if (name === 'sprechpause') return String(SPEAK_PAUSE_MINUTES)
    if (name === 'bestehen') return String(Math.round(EXAM_PASS * 100))
    return extra[name]
  }
}

export interface MomoOptions {
  /** was scharf bleibt, je Hinweis und Seite */
  spot?: (id: MomoHintId, page: number) => Element | null
  /** Werte für Platzhalter, die nur die Seite kennt */
  facts?: Readonly<Record<string, string>>
  /** wenn der Hinweis erscheint (bei `chain` für jeden gezeigten) */
  onshow?: (id: MomoHintId) => void
  /**
   * alle fälligen Hinweise aus `ids` als ein Auftritt, Seite an Seite (sonst nur der erste): für zwei Hinweise, die
   * beim ersten Mal zusammen kommen, einzeln aber auch an anderer Stelle (schreiben und zeichen im ersten Zeichen-Knoten)
   */
  chain?: boolean
}

/** Den ersten fälligen Hinweis aus `ids` gleich zeigen (mit `chain` alle fälligen nacheinander); false, wenn keiner dran ist */
export function showMomo(ids: readonly MomoHintId[], opts: MomoOptions = {}): boolean {
  return untrack(() => {
    const fact = factsFor(opts.facts)
    const shown: MomoHintId[] = []
    const pages: MomoPageShown[] = []
    /** zu welchem Hinweis und welcher seiner Seiten jede gezeigte Seite gehört (für `spot`) */
    const owners: { id: MomoHintId; page: number }[] = []
    for (const id of ids) {
      const hint = momoWants(id) ? hints.get(id) : undefined
      if (!hint) continue
      const own: MomoPageShown[] = []
      for (const p of hint.pages) {
        const text = fillText(p.text, fact)
        const title = p.title === undefined ? undefined : fillText(p.title, fact)
        if (text === null || title === null) {
          own.length = 0
          break
        }
        own.push({ title, text, pose: p.pose ?? hint.pose })
      }
      if (!own.length) continue
      shown.push(id)
      pages.push(...own)
      owners.push(...own.map((_, page) => ({ id, page })))
      if (!opts.chain) break
    }
    const id = shown[0]
    if (!id) return false
    const hint = hints.get(id)!
    const fresh = shown.filter((x) => !momo.seen.includes(x))
    if (fresh.length) {
      momo.seen = [...momo.seen, ...fresh]
      void setMeta(SEEN_KEY, momo.seen).catch(() => {})
    }
    clearTimeout(leaveTimer)
    momo.closing = false
    const spot = opts.spot
    momo.open = {
      id,
      pages,
      page: 0,
      wave: !!hint.wave,
      spot: spot ? (page) => (owners[page] ? spot(owners[page].id, owners[page].page) : null) : undefined,
      readyAt: Date.now() + SETTLE_MS,
    }
    for (const x of shown) opts.onshow?.(x)
    return true
  })
}

/**
 * Hinweis nach ganz kurzer Pause zeigen, wenn die neue Seite steht. Gibt eine Funktion zurück, die das Warten abbricht
 * (für $effect). Tippt man vorher schon etwas an oder drückt eine Taste, entfällt er hier und wartet auf die nächste
 * passende Stelle: Momo kommt nie mitten in eine Antwort.
 */
export function queueMomo(ids: readonly MomoHintId[], opts: MomoOptions = {}): () => void {
  if (!ids.some(momoWants)) return () => {}
  const off = () => {
    clearTimeout(timer)
    window.removeEventListener('pointerdown', off, true)
    window.removeEventListener('keydown', off, true)
  }
  const timer = setTimeout(() => {
    off()
    showMomo(ids, opts)
  }, DELAY_MS)
  window.addEventListener('pointerdown', off, true)
  window.addEventListener('keydown', off, true)
  return off
}

/** weiterblättern oder schließen */
export function nextMomo() {
  const o = momo.open
  if (!o || momo.closing || !settled(o, Date.now(), reduceMotion())) return
  if (o.page < o.pages.length - 1) momo.open = { ...o, page: o.page + 1, readyAt: Date.now() + SETTLE_PAGE_MS }
  else closeMomo()
}

/** schließen, mit kurzem Abgang (bei „Bewegung reduzieren“ sofort) */
export function closeMomo() {
  if (!momo.open || momo.closing) return
  if (reduceMotion()) return dismissMomo()
  momo.closing = true
  leaveTimer = setTimeout(dismissMomo, LEAVE_MS)
}

/** sofort weg, etwa beim Wechsel der Seite */
export function dismissMomo() {
  clearTimeout(leaveTimer)
  untrack(() => {
    if (momo.open) momo.open = null
    if (momo.closing) momo.closing = false
  })
}

/** alle Hinweise wieder zeigen (Optionen, zum Testen) */
export async function resetMomo() {
  momo.seen = []
  await setMeta(SEEN_KEY, [])
}
