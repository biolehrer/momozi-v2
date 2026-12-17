// Einfacher Hash-Router: jede Ansicht hat eine eigene Adresse (#/decks, #/deck?id=…).
// Dadurch schließt die Zurück-Geste (Android) bzw. der Zurück-Button nur die aktuelle Ansicht.

import { tabMove, type Tab } from './tabs'

/**
 * Wie die aktuelle Seite erreicht wurde: neu geöffnet (push), ersetzt (replace), per Zurück/Vor des Browsers oder der
 * Wischgeste (pop) oder per Tipp auf einen Reiter (tab). Bei pop und tab steht die Seite wieder an ihrer alten
 * Scrollposition (App.svelte).
 */
export type Nav = 'push' | 'replace' | 'pop' | 'tab'

export const route = $state({ path: '/', query: new URLSearchParams(), nav: 'push' as Nav })

/** warten auf den nächsten Seitenwechsel (etwa für den Übergang beim Reiterwechsel, components/TabBar.svelte) */
let waiting: (() => void)[] = []
export function nextRoute(): Promise<void> {
  return new Promise((res) => waiting.push(res))
}

/**
 * Jeder Eintrag im Verlauf kennt seine Tiefe und die Adressen der Einträge darunter (`trail`). So weiß ein Tipp auf
 * einen Reiter, welche Seiten oben zum verlassenen Reiter gehören, auch nach dem Neuladen.
 */
interface Entry {
  depth: number
  trail?: (string | null)[]
}

/** Nach dem Zurückspringen im Verlauf noch auszuführen (Tipp auf einen Reiter, `tabMove`) */
let pending: { base: boolean; push: string[] } | null = null
let pendingTimer: ReturnType<typeof setTimeout> | undefined

function parse(nav: Nav) {
  const hash = location.hash.replace(/^#/, '') || '/'
  const [p, q = ''] = hash.split('?')
  route.nav = nav
  route.path = p || '/'
  route.query = new URLSearchParams(q)
  const w = waiting
  waiting = []
  w.forEach((res) => res())
}

function onPop() {
  if (pending) finish()
  else parse('pop')
}

if (typeof window !== 'undefined') {
  // die Scrollposition stellt die App selbst wieder her (App.svelte), sobald die Seite steht
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  window.addEventListener('popstate', onPop)
  window.addEventListener('hashchange', onPop)
  parse('push')
}

function entry(): Entry {
  return (history.state as Entry | null) ?? { depth: 0 }
}

function depth(): number {
  return entry().depth ?? 0
}

/** Adressen der Einträge unter dem aktuellen; unbekannte (ältere Einträge ohne `trail`) als `null` */
function trail(): (string | null)[] {
  const { depth: d = 0, trail: t } = entry()
  return Array.isArray(t) && t.length === d ? t : Array(d).fill(null)
}

function current(): string {
  return location.hash.replace(/^#/, '') || '/'
}

function push(path: string) {
  history.pushState({ depth: depth() + 1, trail: [...trail(), current()] } satisfies Entry, '', '#' + path)
}

export function go(path: string, opts: { replace?: boolean } = {}) {
  if (opts.replace) history.replaceState({ depth: depth(), trail: trail() } satisfies Entry, '', '#' + path)
  else push(path)
  parse(opts.replace ? 'replace' : 'push')
}

/** Eine Ansicht zurück – oder zur Rückfall-Adresse, wenn die App direkt hier geöffnet wurde */
export function back(fallback = '/') {
  if (depth() > 0) history.back()
  else go(fallback, { replace: true })
}

/** zuletzt offene Seiten von „Üben“ und den Optionen, solange ein anderer Reiter offen ist */
const memory = new Map<Tab, string[]>()

/** Tipp auf einen Reiter der Hauptnavigation (lib/tabs.ts); `false`, wenn seine Startseite schon offen ist */
export function goTab(tab: Tab): boolean {
  const move = tabMove([...trail(), current()], tab, memory)
  if (!move) return false
  if (move.keep) memory.set(move.keep.tab, move.keep.pages)
  memory.delete(tab)
  pending = { base: move.base, push: move.push }
  if (move.back > 0) {
    history.go(-move.back)
    // Verlauf kürzer als gedacht (dann kommt kein popstate): hier weitermachen, statt hängen zu bleiben
    clearTimeout(pendingTimer)
    pendingTimer = setTimeout(() => pending && finish(), 800)
  } else finish()
  return true
}

function finish() {
  const { base, push: pages } = pending!
  pending = null
  clearTimeout(pendingTimer)
  // ganz unten liegt der Lernpfad (mit der gewählten Stufe, falls eine gewählt war)
  if (base && current().split('?')[0] !== '/') history.replaceState({ depth: 0, trail: [] } satisfies Entry, '', '#/')
  for (const p of pages) push(p)
  parse('tab')
}
