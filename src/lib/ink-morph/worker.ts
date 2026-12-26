// Rechnet den Morph eines Zeichens im Hintergrund (Vorbereitung und alle Bilder, zusammen einige hundert ms), damit das
// Schreiben des Zeichens daneben flüssig bleibt.
import { buildMorph, packAtlas } from './morph'
import type { MorphInput } from './prepare'

export interface MorphRequest {
  id: number
  input: MorphInput
}

export type MorphReply =
  | { id: number; ok: true; atlas: Uint8Array; width: number; height: number; frames: number; S: number }
  | { id: number; ok: false; why: string }

const scope = self as unknown as { onmessage: ((e: MessageEvent<MorphRequest>) => void) | null; postMessage: (m: MorphReply, t?: Transferable[]) => void }

scope.onmessage = ({ data: { id, input } }) => {
  try {
    const r = buildMorph(input)
    if (!r.ok) return scope.postMessage({ id, ok: false, why: r.tried.join(', ') })
    const a = packAtlas(r.frames, input.S)
    scope.postMessage({ id, ok: true, atlas: a.data, width: a.width, height: a.height, frames: r.frames.length, S: input.S }, [a.data.buffer])
  } catch (e) {
    scope.postMessage({ id, ok: false, why: String(e) })
  }
}
