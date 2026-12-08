// Bausteine beim Kennenlernen eines Zeichens (content/hskN/bausteine.json, Typ Baustein in lib/content.ts): je Zeichen
// die Bausteine, die eine Einheit mit ihm einführt. Nur aus geprüften Dateien. Reine Rechenlogik ohne Svelte-Zustand.
import { isReviewed, type Baustein, type BausteinFile } from '../content.ts'

/** Zeichen → Bausteine, die mit ihm eingeführt werden (meist einer) */
export type BausteinIndex = ReadonlyMap<string, readonly Baustein[]>

export function bausteinIndex(files: readonly (BausteinFile | undefined)[]): BausteinIndex {
  const out = new Map<string, Baustein[]>()
  for (const f of files) {
    if (!f || !isReviewed(f.reviewed)) continue
    for (const b of f.bausteine)
      for (const ch of b.chars) {
        const list = out.get(ch) ?? []
        if (!list.some((x) => x.part === b.part)) list.push(b)
        out.set(ch, list)
      }
  }
  return out
}

/** Zeile beim Zeichen: Baustein, Bedeutung und die schon bekannten Zeichen mit ihm (ohne das Zeichen selbst) */
export function bausteinLines(ch: string, index: BausteinIndex): { part: string; de: string; also: string[] }[] {
  return (index.get(ch) ?? []).map((b) => ({ part: b.part, de: b.de, also: (b.known ?? []).filter((x) => x !== ch) }))
}
