// Zeichen-Knoten im Lernpfad (zeichenNodes in src/lib/content.ts): Jedes Wort, das eine Lektion in `write` nennt, muss ihr
// Zeichen-Knoten auch schreiben lassen. Ein Knoten nimmt höchstens ZEICHEN_WORDS Wörter mit zusammen ZEICHEN_CHARS
// Zeichen; was darüber hinausgeht, käme im Pfad nie dran, sondern nur im Deck „Aus deinen Lektionen“. Feste Zeichen-Knoten
// (Unit.zeichen) dürfen die Wörter einer Lektion auf mehrere Knoten verteilen. Der Test einer Einheit bekommt keinen
// eigenen Knoten und nennt in `write` nur Wörter, die eine Lektion der Einheit schreiben lässt.
import { buildNodes, buildPath, isNode, zeichenNodes, ZEICHEN_CHARS, ZEICHEN_WORDS, type LessonFile, type PathNodeEntry } from '../../src/lib/content.ts'
import type { Problems } from './rules.ts'

export function checkZeichenNodes(files: readonly LessonFile[]): { summary: string; problems: Problems } {
  const path = buildPath(files)
  const inPath = new Set(path.map((l) => l.id))
  const nodes = zeichenNodes(path, buildNodes(files, path)).filter((n) => n.kind === 'zeichen')
  // feste Zeichen-Knoten (Unit.zeichen) können die Wörter einer Lektion auf mehrere Knoten verteilen
  const nodeOf = new Map<string, PathNodeEntry[]>()
  for (const n of nodes) for (const id of n.covers ?? []) nodeOf.set(id, [...(nodeOf.get(id) ?? []), n])
  const problems: Problems = []
  for (const file of files)
    for (const unit of file.units) {
      const unitWrite = new Set<string>()
      for (const l of unit.lessons) {
        if (isNode(l) || !inPath.has(l.id)) continue
        if (l.kind === 'neu')
          for (const k of l.write ?? []) {
            unitWrite.add(k)
            const ns = nodeOf.get(l.id) ?? []
            if (!ns.some((n) => n.write?.includes(k)))
              problems.push(
                `${l.id}: „${k}“ aus write kommt in keinem Zeichen-Knoten dran` +
                  (ns.length
                    ? ` (${ns.map((n) => `${n.id} hat schon ${n.write?.length ?? 0} Wörter`).join(', ')}; höchstens ${ZEICHEN_WORDS} mit zusammen ${ZEICHEN_CHARS} Zeichen)`
                    : ''),
              )
          }
        else for (const k of l.write ?? []) if (!unitWrite.has(k)) problems.push(`${l.id}: „${k}“ aus write lässt keine Lektion der Einheit davor schreiben`)
      }
    }
  const words = nodes.reduce((n, z) => n + (z.write?.length ?? 0), 0)
  return { summary: `${nodes.length} Zeichen-Knoten mit ${words} Wörtern`, problems }
}
