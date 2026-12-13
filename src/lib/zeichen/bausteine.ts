// Bausteine beim Kennenlernen eines Zeichens (content/hskN/bausteine.json, Typ Baustein in lib/content.ts): je Zeichen
// die Bausteine, die eine Einheit mit ihm einführt. Nur aus geprüften Dateien. Reine Rechenlogik ohne Svelte-Zustand.
import { isReviewed, type Baustein, type BausteinFile, type BausteinInfo, type BausteinInfoFile, type BausteinPlace } from '../content.ts'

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

/**
 * Ein Baustein auf der Seite „Bausteine“ (views/zeichen/Bausteine.svelte): wo er eingeführt wird, die Zeichen, die man mit
 * ihm schreibt (erst die früher geschriebenen, dann die der Einheit), und seine Angaben aus content/bausteine.json
 */
export interface BausteinCard {
  part: string
  de: string
  level: number
  unit: string
  chars: string[]
  info?: BausteinInfo
  /** Bausteine mit ähnlicher Bedeutung (closeMeanings in content/bausteine.json) */
  near: string[]
}

/**
 * Alle geprüften Bausteine in Pfad-Reihenfolge (Stufe, dann Einheit wie in der Datei). Führt eine spätere Stufe denselben
 * Baustein noch einmal ein, kommen ihre Zeichen zur ersten Karte dazu; die Angaben (und near) nur aus einer geprüften Datei.
 */
export function bausteinCards(files: readonly (BausteinFile | undefined)[], info?: BausteinInfoFile): BausteinCard[] {
  const reviewed = info && isReviewed(info.reviewed) ? info : undefined
  const infos = new Map((reviewed?.bausteine ?? []).map((b) => [b.part, b]))
  const near = (part: string) => [...new Set((reviewed?.closeMeanings ?? []).filter((g) => g.includes(part)).flat())].filter((p) => p !== part)
  const out = new Map<string, BausteinCard>()
  const sorted = files.filter((f): f is BausteinFile => !!f && isReviewed(f.reviewed)).sort((a, b) => a.level - b.level)
  for (const f of sorted)
    for (const b of f.bausteine) {
      const card = out.get(b.part)
      const chars = [...(b.known ?? []), ...b.chars]
      if (card) card.chars.push(...chars.filter((c) => !card.chars.includes(c)))
      else out.set(b.part, { part: b.part, de: b.de, level: f.level, unit: b.unit, chars: [...new Set(chars)], info: infos.get(b.part), near: near(b.part) })
    }
  return [...out.values()]
}

/**
 * Einheiten, bis zu denen man gekommen ist: bis zum ersten offenen Schritt hinter dem letzten geschafften, nach einem
 * Sprung mindestens bis zur Zieleinheit. Dort stellt die Seite „Bausteine“ die Bausteine vor (die laufende Einheit
 * gehört dazu, damit man nachschlagen kann, was die Rolle gerade einführt).
 */
export function reachedUnits(
  steps: readonly { id: string; unitId: string }[],
  done: ReadonlySet<string>,
  jumpUnit?: string,
): Set<string> {
  let last = -1
  steps.forEach((s, i) => {
    if (done.has(s.id)) last = i
  })
  const jump = jumpUnit ? steps.findIndex((s) => s.unitId === jumpUnit) : -1
  const end = Math.min(steps.length - 1, Math.max(last + 1, jump))
  return new Set(steps.slice(0, end + 1).map((s) => s.unitId))
}

/** Zeichen → erstes Wort aus `write` der Lektionen (Pfad-Reihenfolge), das es enthält: dorthin führt ein Tipp aufs Zeichen */
export function writeWordOf(lessons: readonly { write?: readonly string[] }[]): Map<string, string> {
  const out = new Map<string, string>()
  for (const l of lessons)
    for (const k of l.write ?? []) for (const ch of k.split('|')[0]) if (!out.has(ch)) out.set(ch, k)
  return out
}

/** trägt der Baustein nichts zur Bedeutung dieses Zeichens bei (nur die Form oder Teil des Lautgebers)? */
export function noMeaning(card: Pick<BausteinCard, 'info'> | undefined, ch: string): boolean {
  return !!card?.info?.noMeaning?.includes(ch)
}

/**
 * Bausteine, die man in einem Wort sieht, für seine Wortseite (views/zeichen/WordPage.svelte): je Zeichen die erreichten
 * Bausteine, in deren Zeichen oder alsoIn es steht, in Reihenfolge der Zeichen und dann der Bausteine. `noMeaning`: Der
 * Baustein trägt hier nichts zur Bedeutung bei (wie auf der Lernkarte).
 */
export function bausteineInWord(
  word: string,
  cards: readonly BausteinCard[],
): { ch: string; part: string; de: string; noMeaning: boolean }[] {
  const out: { ch: string; part: string; de: string; noMeaning: boolean }[] = []
  for (const ch of new Set(word))
    for (const c of cards)
      if (c.chars.includes(ch) || c.info?.alsoIn?.includes(ch)) out.push({ ch, part: c.part, de: c.de, noMeaning: noMeaning(c, ch) })
  return out
}

/** Zeile zur Stelle eines Bausteins auf seiner Seite */
export const PLACE_TEXT: Readonly<Record<BausteinPlace, string>> = {
  links: 'Steht links im Zeichen.',
  rechts: 'Steht rechts im Zeichen.',
  oben: 'Steht oben im Zeichen.',
  unten: 'Steht unten im Zeichen.',
  'links unten': 'Umschließt den Rest des Zeichens von links unten.',
  'links oben': 'Umschließt den Rest des Zeichens von links oben.',
  außen: 'Umschließt den Rest des Zeichens von allen Seiten.',
}
