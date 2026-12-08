// Kurz aufdecken: Antippen eines Wortes ohne Pinyin zeigt es für ein paar Sekunden (Pinyin-Stufe „Automatisch“ oder
// „Aus“, lib/pinyin/pinyin-mode.ts). Erneutes Antippen verlängert. Wer eine Peek-Instanz anlegt, räumt sie mit clear() ab.

/** so lange bleibt aufgedecktes Pinyin stehen */
export const PEEK_MS = 3000

export class Peek {
  #shown = $state<string[]>([])
  #timers = new Map<string, ReturnType<typeof setTimeout>>()

  has(id: string): boolean {
    return this.#shown.includes(id)
  }

  show(id: string) {
    clearTimeout(this.#timers.get(id))
    if (!this.has(id)) this.#shown = [...this.#shown, id]
    this.#timers.set(
      id,
      setTimeout(() => {
        this.#shown = this.#shown.filter((x) => x !== id)
        this.#timers.delete(id)
      }, PEEK_MS),
    )
  }

  clear() {
    for (const t of this.#timers.values()) clearTimeout(t)
    this.#timers.clear()
    this.#shown = []
  }
}
