// Morph-Bilder im Web Worker anfordern. Bis zu drei Worker rechnen die Zeichen eines Wortes nebeneinander; sie bleiben
// für die nächsten Wörter bestehen.
import type { MorphInput } from './prepare'
import type { MorphReply, MorphRequest } from './worker'

export interface MorphFrames {
  atlas: Uint8Array
  width: number
  height: number
  frames: number
  S: number
}

const POOL = 3
const workers: Worker[] = []
let next = 0
let ids = 0
const waiting = new Map<number, (r: MorphFrames | null) => void>()

function worker(): Worker | null {
  if (typeof Worker === 'undefined') return null
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 2
  const size = Math.max(1, Math.min(POOL, cores - 1))
  if (workers.length < size) {
    try {
      const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
      w.onmessage = ({ data }: MessageEvent<MorphReply>) => {
        const done = waiting.get(data.id)
        waiting.delete(data.id)
        done?.(data.ok ? { atlas: data.atlas, width: data.width, height: data.height, frames: data.frames, S: data.S } : null)
      }
      w.onerror = () => {
        for (const done of waiting.values()) done(null)
        waiting.clear()
      }
      workers.push(w)
    } catch {
      return workers[0] ?? null
    }
  }
  return workers[next++ % workers.length] ?? null
}

/** Bilder des Morphs; null, wenn er für dieses Zeichen nicht sauber geht (dann wird übergeblendet) */
export function requestMorph(input: MorphInput): Promise<MorphFrames | null> {
  const w = worker()
  if (!w) return Promise.resolve(null)
  const id = ++ids
  return new Promise((resolve) => {
    waiting.set(id, resolve)
    const msg: MorphRequest = { id, input }
    w.postMessage(msg, [input.print.buffer])
  })
}
