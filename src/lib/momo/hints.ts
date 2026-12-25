// Momos Hinweise: wann welcher dran ist (Texte: content/momo.json, Prüfung: scripts/content/momo-rules.ts, Anzeige:
// components/momo/MomoLayer.svelte, Zustand: lib/momo/momo.svelte.ts). Momo kommt nur, wenn etwas zum ersten Mal
// drankommt, und zeigt jeden Hinweis einmal:
//   hallo         allererstes Öffnen, oben im Lernpfad (greetDue): Momo stellt sich kurz vor, winkt und nennt den
//                 freiwilligen Knoten „Aussprache“; die Wahl der HSK-Stufe oben bleibt scharf (für alle, die schon etwas
//                 können). Keine Einführungstour. Zeichen, Pinyin und Töne erklärt der Knoten selbst (früher: Hinweis
//                 `einstieg` auf Wunsch über die Karte „Neu im Chinesischen?“).
//   rolle         erstes Öffnen des Lernpfads als Handrolle, bei Neuen direkt nach hallo als zweite Seite desselben
//                 Auftritts (chain): jede Einheit eine Rolle, zur Seite wischen, eine Station antippen, geschafft gibt
//                 es das Siegel; die Rolle bleibt scharf
//   stufe         erstes Öffnen des Lernpfads in einer neuen HSK-Stufe (ab HSK 2), wenn dort die nächste Station liegt,
//                 etwa nach dem Abschlusstest der Stufe davor: neue Rollen, Früheres kommt weiter dran, die Rollen der
//                 Stufen davor stehen bei der Stufenwahl; die Wahl der HSK-Stufe bleibt scharf
//   meistern      Fenster „Alle Rollen“, sobald sich eine Rolle meistern lässt (lib/path/mastery.ts): freiwillige, strenge
//                 Prüfung je Rolle, bestanden wird sie farbig; die Zeile „Meistern“ bleibt scharf
//   grammatik     erste Grammatikkarte (keine Kultur-Karte)
//   lena          Lena wird zum ersten Mal vorgestellt (Wort `word` des Hinweises); ihre Karte bleibt scharf
//   lesen         erste Geschichte, sobald der Text kommt; der Zähler der Worthilfen bleibt scharf
//   pruefung      Startseite des ersten Abschlusstests (zwei Seiten)
//   pinyin        Stufe „Automatisch“: erste Übung, in der über einem Wort das Pinyin fehlt
//   pinyinstreng  dasselbe in HSK 3, wo „Automatisch“ strenger greift (lib/pinyin/pinyin-mode.ts): erste Übung einer
//                 Lektion ab HSK 3 mit fehlendem Pinyin; kommt statt `pinyin`, wer HSK 1 und 2 übersprungen hat
//   sprechen      erste Sprechübung
//   tippen        erstes „Zeichen tippen“ (zwei Seiten, gegen Ende von Einheit 1): wie man tippt, und warum die App eine
//                 eigene Tastatur hat (fair: Sie bestimmt, was in der Leiste steht)
//   tippensatz    erster Satz zum Tippen (ab Einheit 3): Wort für Wort oder am Stück, Wortgruppen in der Leiste
//   ergaenzen     erstes „Zeichen ergänzen“ (ab HSK 2): fehlender Baustein, Bedeutung des Worts als Hilfe
//   luecke        erstes „Zeichen in die Lücke schreiben“ (ab HSK 3): Pinyin über der Lücke, nur schon geschriebene
//                 Zeichen, so beginnt der Schreibteil der HSK-3-Prüfung
//   erschliessen  erstes „Wörter erschließen“ (ab HSK 3, lib/lesson/infer.ts): neues Wort aus bekannten Zeichen raten,
//                 Raten zählt nicht, „Tipp“ zeigt die Zeichen
//   gegenueber    erste Gegenüberstellung (ab HSK 3, Karte oder „Welcher Satz passt?“, was zuerst kommt): ähnliche Sätze
//                 nebeneinander; in der Übung sind alle Sätze richtig, nur einer passt zur Lage
//   umformen      erstes „Umformen“ (ab HSK 3): einen Satz in die andere Form bringen, Falle unter den Bausteinen
//   ueben         erstes Öffnen des Tabs „Üben“, sobald es etwas zu wiederholen gibt: was „Wiederholen“ tut, dass Fälliges
//                 auch in jeder Lektion steckt, und dass „Zeichen üben“ einen eigenen Plan hat; „Wiederholen“ bleibt scharf
//   schreiben     erste Karte mit Zeichenfläche (Kennenlernen oder Schreiben), unter „Zeichen üben“ oder im Zeichen-Knoten:
//                 erst nachzeichnen, dann aus dem Gedächtnis, Reihenfolge und Richtung zählen, „Tipp“
//   zeichen       erster Zeichen-Knoten im Lernpfad, erste Karte, direkt nach schreiben als zweite Seite desselben
//                 Auftritts (chain): Im Pfad kommen Zeichen nur ab und zu, selbst weiterüben unter „Zeichen üben“
//   baustein      erstes Kennenlernen eines Zeichens mit Baustein (ab HSK 2, lib/zeichen/bausteine.ts), unter „Zeichen
//                 üben“ oder im Zeichen-Knoten: was ein Baustein ist; die Zeile mit dem Baustein bleibt scharf
//   zeichenueben  erstes Öffnen von „Zeichen üben“: was man dort tut, Decks, Lupe
//   bausteine     erstes Öffnen der Seite „Bausteine“ unter „Zeichen üben“ (ab HSK 2): was dort steht, dass
//                 Wörterbücher viele davon Radikale nennen
//   bausteineueben erste Aufgabe von „Bausteine üben“ (views/zeichen/BausteinQuiz.svelte): die drei Aufgabenarten, dass
//                 schwache Bausteine öfter kommen
//   bewerten      erste Abfrage einer Runde unter „Zeichen üben“ (zwei Seiten, nicht im Zeichen-Knoten): was die vier
//                 Tasten Nochmal, Schwer, Gut, Leicht bewirken, was die Zeile darunter sagt, was die App selbst
//                 bewertet (Töne, falsches Schreiben), dass von einem Wort am Tag meist nur Schreiben und eine weitere
//                 Abfrage kommen und dass fehlerfreies Schreiben Töne und Pinyin seltener macht
//   woerterbuch   Suche unter „Zeichen üben“: Schalter „Auch im Wörterbuch suchen“ zum ersten Mal eingeschaltet;
//                 Treffer aus HanDeDict sind ungeprüft und haben keine Aussprache
//   pinyinpfad    erstes Öffnen von „Pinyin üben“ (Reiter „Lernen“): was die Etappen bringen, Tabelle zum Anhören
//   toenepfad     erstes Öffnen von „Töne“ (Reiter „Lernen“): Ton ändert die Bedeutung, Etappen, gezielte Runde bei
//                 Verwechslungen
// Bei den Hinweisen unter „Zeichen üben“ (schreiben, zeichen, zeichenueben, bausteine, bausteineueben, bewerten, woerterbuch; außer baustein) und auf den Pfaden
// von Pinyin und Tönen (pinyinpfad, toenepfad) bleibt nichts scharf, der ganze Hintergrund ist unscharf.
// Jeder Hinweis kommt bei seinem ersten Anlass, in einer Lektionsrunde also auch mehrere (Lesson.svelte), aber nie zwei
// auf einmal und nie mitten in eine Antwort: Er kommt, wenn eine Übung erscheint. Früher kam in einer Runde höchstens
// einer, und Sprechen und Pinyin ließen der ersten Grammatikkarte und Lena den Vortritt; so rutschte die Erklärung der
// Sprechübung bis in Teil 3 von Lektion 1, nach vier Sprechübungen ohne Erklärung; sie gehört zur allerersten.
// Ausschalten lässt Momo sich nicht: Ein Tipp schließt den Hinweis, und er kommt nicht wieder (alle von vorn: „Momos
// Hinweise zurücksetzen“ in den Optionen).
// Platzhalter halten Zahlen in den Texten aktuell: {lektion:<Grammatik-ID>} (Nummer der Lektion mit diesem
// Grammatikpunkt), {sprechpause} (Minuten Pause nach „Gerade nicht“), {bestehen} (Prozent zum Bestehen des
// Abschlusstests), {stufe} (HSK-Stufe des Abschlusstests, nennt die Seite).
// Reine Rechenlogik ohne Svelte-Zustand.
import type { Reviewed } from '../content.ts'

export { lessonOfGrammar } from '../content.ts'
import { isListening, type Exercise } from '../lesson/exercises.ts'
import type { MomoPose } from './figure.ts'

export const MOMO_HINTS = [
  'hallo',
  'rolle',
  'stufe',
  'meistern',
  'grammatik',
  'lena',
  'lesen',
  'pruefung',
  'pinyin',
  'pinyinstreng',
  'tonaenderung',
  'stumm',
  'sprechen',
  'tippen',
  'tippensatz',
  'ergaenzen',
  'luecke',
  'erschliessen',
  'gegenueber',
  'umformen',
  'ueben',
  'schreiben',
  'zeichen',
  'baustein',
  'zeichenueben',
  'bausteine',
  'bausteineueben',
  'bewerten',
  'woerterbuch',
  'pinyinpfad',
  'toenepfad',
] as const

export type MomoHintId = (typeof MOMO_HINTS)[number]

/**
 * Stellt Momo sich jetzt vor? Nur, solange er noch gar keinen Hinweis gezeigt hat (auch nach „zurücksetzen“); wer ihn
 * kennt, seit er sich noch bei der ersten Grammatikkarte vorstellte, bekommt hallo nicht mehr
 */
export function greetDue(seen: ReadonlySet<string>): boolean {
  return seen.size === 0
}

/** Platzhalter in den Texten; `lektion` braucht eine Grammatik-ID, `stufe` nennt die Seite, die den Hinweis zeigt */
export const PLACEHOLDERS = ['lektion', 'sprechpause', 'bestehen', 'stufe'] as const

export const PLACEHOLDER = /\{([a-z]+)(?::([^{}\s]*))?\}/g

export interface MomoPage {
  /** Überschrift (auf der ersten Seite Pflicht) */
  title?: string
  text: string
  /** Haltung auf dieser Seite, sonst die des Hinweises */
  pose?: MomoPose
}

export interface MomoHint {
  id: MomoHintId
  /** wo und wann der Hinweis kommt (für die Durchsicht) */
  where: string
  pose: MomoPose
  /** winkt beim Landen (nur beim ersten Hinweis) */
  wave?: boolean
  /** lena: das Wort, bei dessen Vorstellung Momo kommt */
  word?: string
  /** eine oder zwei Seiten */
  pages: MomoPage[]
}

export interface MomoFile {
  reviewed?: Reviewed
  hints: MomoHint[]
}

/** Darf der Hinweis jetzt kommen? Wenn er noch nicht gezeigt wurde */
export function hintDue(id: MomoHintId, seen: ReadonlySet<string>): boolean {
  return !seen.has(id)
}

/**
 * Platzhalter ersetzen; `fact(name, arg)` liefert den Wert oder undefined. Ergebnis null, wenn ein Platzhalter offen
 * bleibt: Dann kommt der Hinweis lieber gar nicht als mit einer Lücke.
 */
export function fillText(text: string, fact: (name: string, arg?: string) => string | undefined): string | null {
  let ok = true
  const out = text.replace(PLACEHOLDER, (_: string, name: string, arg?: string) => {
    const v = fact(name, arg || undefined)
    if (v === undefined) ok = false
    return v ?? ''
  })
  return ok ? out : null
}


/** Wörter, über denen eine Übung Pinyin zeigt, wenn die Pinyin-Stufe es zulässt (Vorstellen und Erklären: immer) */
export function shownWords(ex: Exercise, sentenceWords: (id: string) => readonly string[] | undefined): string[] {
  switch (ex.kind) {
    // Antworten zeigen Pinyin, wenn das gefragte Wort es zeigt (WordChoice)
    case 'word-choice':
    case 'speak':
    case 'infer':
      return [ex.key]
    case 'pairs':
      return [...ex.keys]
    case 'build':
      return [...ex.tiles]
    case 'translate':
      return ex.prompt === 'zh' ? [...(sentenceWords(ex.id) ?? [])] : []
    case 'gap':
      return [...(sentenceWords(ex.id) ?? []), ...ex.options]
    case 'write-gap':
      return [...(sentenceWords(ex.id) ?? [])]
    case 'fits':
      return ex.options.flatMap((id) => sentenceWords(id) ?? [])
    case 'reshape':
      return [...(sentenceWords(ex.from) ?? []), ...ex.tiles]
    default:
      return []
  }
}

export interface ExerciseContext {
  /** Kultur-Einschub statt Grammatik? */
  culture: (grammarId: string) => boolean
  /** Gegenüberstellung statt Grammatik (isContrastCard)? Fehlt: nie */
  contrast?: (grammarId: string) => boolean
  /** Wort, bei dessen Vorstellung Momo Lena vorstellt */
  lenaWord?: string
  /** fehlt über einem dieser Wörter das Pinyin (nur Stufe „Automatisch“)? */
  pinyinMissing: (keys: readonly string[]) => boolean
  /** Inhalt ab HSK 3: „Automatisch“ greift strenger */
  strict?: boolean
  /** Wörter eines Lernsatzes */
  sentenceWords: (id: string) => readonly string[] | undefined
  /** zeigt das Pinyin dieses Wortes allein gesprochen einen geänderten Ton (你好 ní)? */
  toneShift?: (key: string) => boolean
  /** iPhone oder iPad: Stummschalter und Stumm-Modus machen die App still (IDLE_SESSION in audio.svelte.ts) */
  ios?: boolean
}

/**
 * Hinweise, die zu einer Übung passen, wichtigster zuerst: die Grammatikkarte (keine Kultur-Karte; bei einer
 * Gegenüberstellung deren Hinweis), Lenas Vorstellung, der erste geänderte Ton beim neuen Wort (你好 ní), die Sprechübung, Zeichen tippen, Zeichen ergänzen, Wörter
 * erschließen, Gegenüberstellungen, auf iPhone/iPad die erste Hörübung (Stummschalter), fehlendes Pinyin. Ob einer schon kam, entscheidet momo.svelte.ts; es kommt der erste
 * fällige.
 */
export function hintsForExercise(ex: Exercise, ctx: ExerciseContext): MomoHintId[] {
  if (ex.kind === 'grammar') return ctx.culture(ex.id) ? [] : ctx.contrast?.(ex.id) ? ['gegenueber'] : ['grammatik']
  if (ex.kind === 'word-intro') {
    const intro: MomoHintId[] = ctx.lenaWord && ex.key === ctx.lenaWord ? ['lena'] : []
    if (ctx.toneShift?.(ex.key)) intro.push('tonaenderung')
    return intro
  }
  const out: MomoHintId[] = []
  if (ex.kind === 'speak') out.push('sprechen')
  if (ex.kind === 'type') out.push('tippen')
  if (ex.kind === 'type-sentence') out.push('tippensatz')
  if (ex.kind === 'complete') out.push('ergaenzen')
  if (ex.kind === 'write-gap') out.push('luecke')
  if (ex.kind === 'infer') out.push('erschliessen')
  if (ex.kind === 'fits') out.push('gegenueber')
  if (ex.kind === 'reshape') out.push('umformen')
  if (ctx.ios && isListening(ex)) out.push('stumm')
  if (ctx.pinyinMissing(shownWords(ex, ctx.sentenceWords))) out.push(ctx.strict ? 'pinyinstreng' : 'pinyin')
  return out
}

/**
 * Hinweise für die Übung, die in einer Lektionsrunde gerade erscheint: die passenden, die in dieser Runde noch nicht
 * kamen (`shown`). Ob sie überhaupt noch fällig sind, entscheidet hintDue.
 */
export function lessonHints(ex: Exercise, ctx: ExerciseContext, shown: ReadonlySet<MomoHintId>): MomoHintId[] {
  return hintsForExercise(ex, ctx).filter((id) => !shown.has(id))
}

/**
 * Ist ein Hinweis so weit da, dass ein Tipp ihm gilt (lib/momo/momo.svelte.ts)? Erst ab `readyAt`, solange er hereinkommt,
 * war ein Tipp noch für die Seite darunter gedacht. Ohne Animationen („Bewegung reduzieren“) gleich.
 */
export function settled(o: { readyAt: number }, now: number, reduce = false): boolean {
  return reduce || now >= o.readyAt
}
