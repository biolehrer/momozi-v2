// Wortstellung beim Satzbau: Zeitangabe vor oder nach dem Subjekt (src/lib/lesson/time-order.ts). Wie rules.ts ohne
// Dateizugriff, damit order-rules.test.ts zeigen kann, dass die Regeln Fehler finden. Aufgerufen von check-content.ts.
//
// Wann etwas geschieht, darf vor oder nach dem Subjekt stehen (我早上喝茶 / 早上我喝茶). Die App nimmt jede solche
// Stellung beim Satzbau und beim Tippen von selbst an (acceptedOrders), außer src/lib/lesson/order-exceptions.ts
// begründet, warum sie in diesem Satz nicht passt. Die Begründungen sind sprachliche Entscheidungen; neue Einträge
// nur mit Freigabe des Nutzers. Hier wird geprüft, dass die Ausnahmen noch zu den Sätzen passen.
import type { Sentence } from '../../src/lib/content.ts'
import { timeOrders, type OrderExceptions } from '../../src/lib/lesson/time-order.ts'
import { plainHanzi } from '../../src/lib/sentence.ts'
import type { Problems } from './rules.ts'

/**
 * Prüft die Ausnahmen gegen die Sätze einer oder mehrerer Stufen: Sie nennen nur Sätze und Stellungen, die es gibt,
 * nicht zugleich unter `alt`, und haben eine Begründung
 */
export function checkTimeOrders(
  sentences: readonly Pick<Sentence, 'id' | 'zh' | 'words' | 'alt'>[],
  isName: (hanzi: string) => boolean,
  exceptions: OrderExceptions,
): Problems {
  const out: Problems = []
  const byId = new Map(sentences.filter((s) => typeof s.zh === 'string' && Array.isArray(s.words)).map((s) => [s.id, s]))
  for (const [id, entry] of Object.entries(exceptions)) {
    if (id.startsWith('_')) continue
    const s = byId.get(id)
    if (!s) {
      out.push(`order-exceptions.ts: Satz „${id}“ gibt es nicht`)
      continue
    }
    if (typeof entry !== 'object' || entry === null) {
      out.push(`order-exceptions.ts: „${id}“ braucht Stellung → Begründung`)
      continue
    }
    const own = timeOrders(s, isName)
    const alt = new Set((s.alt ?? []).map(plainHanzi))
    for (const [order, why] of Object.entries(entry)) {
      if (!own.includes(order)) out.push(`order-exceptions.ts: „${order}“ ist keine Stellung von ${id} (Satz geändert?)`)
      else if (alt.has(plainHanzi(order))) out.push(`order-exceptions.ts: „${order}“ steht schon unter alt von ${id}`)
      if (typeof why !== 'string' || why.trim().length < 10) out.push(`order-exceptions.ts: „${order}“ (${id}) braucht eine Begründung`)
    }
  }
  return out
}
