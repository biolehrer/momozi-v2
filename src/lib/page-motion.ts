// Seitenwechsel räumlich: Eine Unterseite kommt von rechts, die alte weicht leicht zurück; Zurück läuft umgekehrt.
// Vollbild-Ansichten (Lektion, Übungsrunde, Prüfung, Geschichte …) kommen von unten und fahren beim Schließen nach
// unten weg. Reiter blenden nur über (components/TabBar.svelte). Läuft über die View Transitions des Browsers
// (Animation in app.css, „Seitenwechsel“); ältere Browser und „Bewegung reduzieren“ wechseln sofort. Hat das System
// selbst schon eine Bewegung gezeigt (Zurück-Wischgeste in Safari), gibt es keine zweite.
import { tabOf } from './tabs'

/** Vollbild ohne Tab-Leiste (App.svelte): Lektion, Training, Prüfungen, Geschichten, Übungsrunden */
export const FOCUS_PATHS = [
  '/lektion',
  '/wiederholen',
  '/grammatik/ueben',
  '/einstufung',
  '/meistern',
  '/pruefung',
  '/toene-ueben',
  '/toene/etappe',
  '/pinyin/etappe',
  '/geschichte',
  '/gespraech',
  '/podcast',
  '/zeichen/ueben',
  '/zeichen/pfad',
  '/zeichen/frei',
  '/zeichen/bausteine-ueben',
  '/clips/beispiel',
  '/aussprache',
]

export const isFocus = (path: string) => FOCUS_PATHS.includes(path)

export type PageMotion = 'forward' | 'back' | 'up' | 'down'

/**
 * Welche Bewegung ein Wechsel von `from` nach `to` bekommt (Pfade ohne Abfrage); `null`: sofort. `push`: neu
 * geöffnet, `pop`: zurück. Ersetzen (Reiter unter „Zeichen üben“, Weiterleitungen) bewegt nichts.
 */
export function pageMotion(from: string, to: string, kind: 'push' | 'pop' | 'replace'): PageMotion | null {
  if (kind === 'replace' || from === to) return null
  const a = isFocus(from)
  const b = isFocus(to)
  if (!a && b) return kind === 'push' ? 'up' : null
  if (a && !b) return kind === 'pop' ? 'down' : null
  // zwischen Reitern (etwa über einen Verweis) nur ohne Bewegung; innerhalb eines Reiters oder von Vollbild zu Vollbild
  if (!a && tabOf(from) !== tabOf(to)) return null
  return kind === 'push' ? 'forward' : 'back'
}

let running: ViewTransition | null = null

/** Läuft gerade ein Seitenwechsel? (Der Lernpfad wartet damit, bis die Lektion ganz weggefahren ist.) */
export function pageMoving(): boolean {
  return running !== null
}

/** Eine Aufgabe gleitet gerade herein (lib/lesson/task-slide.ts): bis sie fast steht, gilt das wie ein Seitenwechsel */
let entering: Promise<void> | null = null

/** Bewegung melden, nach der erst gespielt, geschrieben und vorgeladen wird (`settled`, `whenSettled`) */
export function holdFor(ms: number) {
  const mine: Promise<void> = new Promise((done) => setTimeout(done, ms)).then(() => {
    if (entering === mine) entering = null
  })
  entering = mine
}

/**
 * Wartet, bis keine Seite und keine Aufgabe mehr hereingleitet: Ton und Strichfolge einer neuen Übung beginnen erst,
 * wenn sie im Bild steht. Wartet einen Frame vorab, damit eine Bewegung, die im selben Durchgang wie die Seite startet
 * (Übergang der neuen Aufgabe), schon gemeldet ist.
 */
export async function settled(): Promise<void> {
  if (typeof requestAnimationFrame === 'function') await new Promise((r) => requestAnimationFrame(r))
  while (running || entering) {
    if (running) await running.finished.catch(() => {})
    else await entering
  }
}

/**
 * `f` jetzt ausführen oder, wenn gerade ein Seitenwechsel läuft, gleich danach: Vorladen (etwa Audio) holt und
 * entpackt nichts, während die Seiten gleiten.
 */
export function whenSettled(f: () => void) {
  if (running || entering) void settled().finally(f)
  else f()
}

function still(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Führt `change` (DOM wechselt die Seite) mit der Bewegung `motion` aus. Ein neuer Wechsel beendet einen laufenden
 * (der Browser überspringt den alten), nichts blockiert.
 */
export function movePage(motion: PageMotion | null, change: () => Promise<void> | void) {
  const root = document.documentElement
  if (!motion || still() || typeof document.startViewTransition !== 'function' || root.dataset.slide || root.dataset.vt === 'tab') {
    void change()
    return
  }
  root.dataset.vt = motion
  // neben der Seitenleiste (Tablet quer, PC) gleiten die Seiten nur in ihrer Fläche: Die Bilder werden links um die
  // Leiste beschnitten (app.css), sonst zöge ihr leerer Streifen mit über den Bildschirm
  const nav = parseFloat(getComputedStyle(document.querySelector('.shell') ?? root).paddingLeft) || 0
  root.style.setProperty('--vt-nav', `${nav}px`)
  root.toggleAttribute('data-vt-nav', nav > 0)
  const t = document.startViewTransition(change)
  running = t
  void t.finished.finally(() => {
    if (running !== t) return
    running = null
    if (root.dataset.vt === motion) delete root.dataset.vt
  })
}
