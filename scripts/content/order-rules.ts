// Wortstellung beim Satzbau: Zeitangabe vor oder nach dem Subjekt (src/lib/lesson/time-order.ts). Wie rules.ts ohne
// Dateizugriff, damit order-rules.test.ts zeigen kann, dass die Regeln Fehler finden. Aufgerufen von check-content.ts.
//
// Wann etwas geschieht, darf vor oder nach dem Subjekt stehen (我早上喝茶 / 早上我喝茶). Damit der Satzbau richtiges
// Chinesisch nicht als falsch wertet, braucht jeder Satz, in dem Zeitangabe und Subjekt die Plätze tauschen können,
// jede dieser Stellungen unter `alt` – oder eine Begründung in scripts/content/order-exceptions.json, warum sie hier
// nicht passt. Die Begründungen sind sprachliche Entscheidungen; neue Einträge nur mit Freigabe des Nutzers.
import type { Sentence } from '../../src/lib/content.ts'
import { timeOrders } from '../../src/lib/lesson/time-order.ts'
import { plainHanzi } from '../../src/lib/sentence.ts'
import type { Problems } from './rules.ts'

/** Ausnahmen: Satz-ID → Stellung (mit Satzzeichen, wie timeOrders sie liefert) → Begründung; Schlüssel mit „_“ sind Hinweise */
export type OrderExceptions = Record<string, Record<string, string> | string>

/**
 * Prüft die Sätze einer oder mehrerer Stufen:
 *   - jede Stellung aus timeOrders steht unter `alt` oder ist mit Begründung als Ausnahme eingetragen
 *   - Ausnahmen nennen nur Sätze und Stellungen, die es gibt, nicht zugleich unter `alt`, und haben eine Begründung
 */
export function checkTimeOrders(
  sentences: readonly Pick<Sentence, 'id' | 'zh' | 'words' | 'alt'>[],
  isName: (hanzi: string) => boolean,
  exceptions: OrderExceptions,
): Problems {
  const out: Problems = []
  const orders = new Map<string, string[]>()
  for (const s of sentences) {
    if (typeof s.zh !== 'string' || !Array.isArray(s.words)) continue
    const own = orders.set(s.id, timeOrders(s, isName)).get(s.id)!
    const alt = new Set((s.alt ?? []).map(plainHanzi))
    const skip = exceptions[s.id]
    for (const t of own) {
      if (alt.has(plainHanzi(t))) continue
      if (typeof skip === 'object' && typeof skip[t] === 'string') continue
      out.push(`${s.id} ${s.zh}: Zeitangabe und Subjekt können tauschen („${t}“) – unter alt eintragen oder in order-exceptions.json begründen`)
    }
  }
  for (const [id, entry] of Object.entries(exceptions)) {
    if (id.startsWith('_')) continue
    const own = orders.get(id)
    if (!own) {
      out.push(`order-exceptions.json: Satz „${id}“ gibt es nicht`)
      continue
    }
    if (typeof entry !== 'object' || entry === null) {
      out.push(`order-exceptions.json: „${id}“ braucht Stellung → Begründung`)
      continue
    }
    const alt = new Set((sentences.find((s) => s.id === id)?.alt ?? []).map(plainHanzi))
    for (const [order, why] of Object.entries(entry)) {
      if (!own.includes(order)) out.push(`order-exceptions.json: „${order}“ ist keine Stellung von ${id} (Satz geändert?)`)
      else if (alt.has(plainHanzi(order))) out.push(`order-exceptions.json: „${order}“ steht schon unter alt von ${id}`)
      if (typeof why !== 'string' || why.trim().length < 10) out.push(`order-exceptions.json: „${order}“ (${id}) braucht eine Begründung`)
    }
  }
  return out
}
