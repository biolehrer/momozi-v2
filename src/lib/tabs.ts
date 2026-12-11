// Die drei Reiter der Hauptnavigation und was ein Tipp darauf im Verlauf tut. Ohne Browser-Zugriff, damit es sich testen
// lässt; den Verlauf selbst bedient lib/router.svelte.ts.
//
// Jeder Reiter hat seinen eigenen Stapel von Seiten, wie in Apps üblich: Wer unter „Üben“ in „Zeichen üben“ ist, kurz
// in die Optionen geht und dann wieder „Üben“ antippt, landet in „Zeichen üben“. „Lernen“ zeigt immer den Lernpfad.
// Unter allen Reitern liegt der Lernpfad, sodass Zurück aus einem Reiter dort ankommt und nicht durch alle Reiter führt.

export type Tab = '/' | '/ueben' | '/einstellungen'

/** Unterseiten der Optionen; die Versuchsseite der Sprechprüfung (#/sprechen) liegt bei ihren Test-Schaltern */
const SETTINGS = ['/einstellungen', '/sync', '/speicher', '/lizenzen', '/lehrplan', '/sprechen']
/** Bereiche von „Üben“ mit allen Unterseiten (#/zeichen/…, #/pinyin/…, #/toene/…, #/clips/…) */
const PRACTICE = ['/ueben', '/grammatik', '/kultur', '/toene-ueben']
const PRACTICE_AREAS = ['/zeichen', '/pinyin', '/toene', '/clips']

/** Adresse ohne Abfrage (`/?hsk=2` → `/`) */
export function pathOf(entry: string): string {
  return entry.split('?')[0] || '/'
}

/** Reiter, zu dem eine Seite gehört; alles außerhalb von Üben und Optionen gehört zum Lernpfad */
export function tabOf(path: string): Tab {
  const p = pathOf(path)
  if (SETTINGS.includes(p)) return '/einstellungen'
  if (PRACTICE.includes(p) || PRACTICE_AREAS.some((a) => p === a || p.startsWith(a + '/'))) return '/ueben'
  return '/'
}

/**
 * Was ein Tipp auf einen Reiter tun soll:
 * - `back`: so viele Einträge im Verlauf zurück,
 * - `base`: danach muss der unterste Eintrag der Lernpfad sein (sonst wird er ersetzt),
 * - `push`: diese Adressen neu ablegen,
 * - `keep`: die Seiten des verlassenen Reiters, die er sich merkt.
 * `null`, wenn der Reiter schon mit seiner Startseite offen ist.
 */
export interface TabMove {
  back: number
  base: boolean
  push: string[]
  keep: { tab: Tab; pages: string[] } | null
}

/**
 * @param stack Adressen im Verlauf von unten bis zur aktuellen Seite; `null`, wo ein Eintrag unbekannt ist (etwa nach
 *   dem Neuladen eines Verlaufs aus einer älteren Version)
 * @param memory zuletzt offene Seiten je Reiter (unterste zuerst)
 */
export function tabMove(stack: (string | null)[], target: Tab, memory: ReadonlyMap<Tab, string[]>): TabMove | null {
  const here = stack[stack.length - 1] ?? '/'
  const from = tabOf(here)

  if (from === target) {
    // Startseite des Reiters schon offen (beim Lernpfad auch mit gewählter Stufe, #/?hsk=2)
    if (pathOf(here) === target) return null
    // aus einer Unterseite zur Startseite des Reiters: zurück, wenn sie darunter liegt, sonst neu ablegen
    const i = stack.lastIndexOf(target)
    if (i >= 0 && stack.slice(i).every((e) => e !== null && tabOf(e) === target))
      return { back: stack.length - 1 - i, base: false, push: [], keep: null }
    return { back: 0, base: false, push: [target], keep: null }
  }

  // Seiten des verlassenen Reiters oben auf dem Verlauf merken; der Lernpfad braucht das nicht, er öffnet immer sich selbst
  let keep: TabMove['keep'] = null
  if (from !== '/') {
    let i = stack.length
    while (i > 0 && stack[i - 1] !== null && tabOf(stack[i - 1]!) === from) i--
    keep = { tab: from, pages: stack.slice(i) as string[] }
  }
  return {
    back: stack.length - 1,
    base: true,
    push: target === '/' ? [] : (memory.get(target) ?? [target]),
    keep,
  }
}
