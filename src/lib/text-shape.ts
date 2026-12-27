// Umfang der Texte je HSK-Stufe: wie lang Geschichte, Gespräch und Podcast sind, wie viele Aufgaben folgen und wie viele
// Worthilfen man beim Lesen hat. Die Inhaltsprüfung hält die Grenzen ein (scripts/content/text-shape-rules.ts), die
// Leseansicht (views/Story.svelte) nimmt daraus die Worthilfen. Gründe in docs/lerninhalte.md, „Wie lang ein Text ist“.
//
// Ab HSK 3 werden die Texte länger: mehr Raum für die Begebenheit, ihre Wendung und die Reaktionen, nicht mehr Themen.
// Geschichten gliedern sich in Absätze, und eine der Fragen auf Chinesisch fragt nach einem ganzen Abschnitt wie Lesen
// Teil 3 der Prüfung. HSK 4 verlängert sie noch einmal um etwa die Hälfte, HSK 5 noch einmal: Seine Lesetexte in der
// Prüfung haben 400 bis 500 Zeichen in mehreren Absätzen (Musterheft, Lesen 3), Hörtexte gut 200. HSK 6 schließt am
// oberen Rand von HSK 5 an, mit vier Fragen je Text wie in seiner Prüfung.
import type { NodeKind } from './content.ts'

export type TextKind = Exclude<NodeKind, 'training'>

/** Zahlenbereich, beide Grenzen eingeschlossen */
export type Range = readonly [min: number, max: number]

export interface TextShape {
  /** Zeilen des Texts */
  lines: Range
  /** chinesische Schriftzeichen aller Zeilen zusammen (ohne Satzzeichen); ohne Angabe keine Grenze */
  han?: Range
  /** Absätze (nur Geschichte, Zeilen mit `para` beginnen einen neuen; Überschrift und Unterschrift zählen nicht) */
  paras?: Range
  /** Aufgaben nach dem Text ohne die Fragen auf Chinesisch */
  tasks: number
  /** Fragen auf Chinesisch (type zh) */
  zh: Range
  /** so viele der Fragen auf Chinesisch fragen nach einem ganzen Abschnitt (`from` bis `at`) */
  zhSpan: number
  /** Gespräch: so viele Zeilen spricht die eigene Rolle mindestens */
  roleLines?: number
}

/** Stufenband: gilt ab Stufe `from` bis zum nächsten Band */
interface Band {
  from: number
  /** so viele Bedeutungen darf man je Text beim Lesen aufdecken; ihre Wörter kommen in die Wiederholung */
  helps: number
  shapes: Readonly<Record<TextKind, TextShape>>
  /** Alltagstext (Geschichte mit `form`): kürzer als die erzählte Geschichte; fehlt er, gibt es auf der Stufe keine */
  alltag?: TextShape
}

/** Abschnitt, nach dem eine Frage im Gespräch oder Podcast fragt: mindestens so viele Zeilen */
export const SPAN_LINES_MIN = 3

const BANDS: readonly Band[] = [
  {
    // HSK 1: kurz und einfach, Fragen auf Chinesisch freiwillig (die Texte haben keine)
    from: 1,
    helps: 3,
    shapes: {
      geschichte: { lines: [3, 6], tasks: 5, zh: [0, 1], zhSpan: 0 },
      gespraech: { lines: [5, 8], tasks: 6, zh: [0, 1], zhSpan: 0, roleLines: 2 },
      podcast: { lines: [6, 12], tasks: 6, zh: [0, 1], zhSpan: 0 },
    },
  },
  {
    // HSK 2: gleiche Längen, genau eine Frage auf Chinesisch
    from: 2,
    helps: 3,
    shapes: {
      geschichte: { lines: [3, 6], tasks: 5, zh: [1, 1], zhSpan: 0 },
      gespraech: { lines: [5, 8], tasks: 6, zh: [1, 1], zhSpan: 0, roleLines: 2 },
      podcast: { lines: [6, 12], tasks: 6, zh: [1, 1], zhSpan: 0 },
    },
  },
  {
    // HSK 3: etwa doppelt so lang, Geschichten in Absätzen, zwei Fragen auf Chinesisch, eine davon zu einem Abschnitt
    from: 3,
    helps: 5,
    shapes: {
      geschichte: { lines: [8, 12], han: [150, 250], paras: [2, 3], tasks: 6, zh: [2, 2], zhSpan: 1 },
      gespraech: { lines: [10, 14], tasks: 7, zh: [2, 2], zhSpan: 1, roleLines: 4 },
      podcast: { lines: [14, 20], han: [220, 320], tasks: 7, zh: [2, 2], zhSpan: 1 },
    },
    // Aushang oder Nachricht: kurz wie die echten, mit Überschrift und Unterschrift; Aufgaben wie die Geschichte
    alltag: { lines: [4, 10], han: [60, 200], paras: [1, 3], tasks: 6, zh: [2, 2], zhSpan: 1 },
  },
  {
    // HSK 4: noch einmal etwa anderthalbmal so lang, eine Aufgabe mehr nach Geschichte und Podcast, eine Worthilfe mehr.
    // Alltagstexte werden länger (Anzeige, Zeitungsartikel, Hinweise für Prüflinge)
    from: 4,
    helps: 6,
    shapes: {
      geschichte: { lines: [12, 16], han: [260, 400], paras: [3, 4], tasks: 7, zh: [2, 2], zhSpan: 1 },
      gespraech: { lines: [12, 18], tasks: 7, zh: [2, 2], zhSpan: 1, roleLines: 5 },
      podcast: { lines: [18, 26], han: [350, 500], tasks: 8, zh: [2, 2], zhSpan: 1 },
    },
    alltag: { lines: [6, 14], han: [120, 300], paras: [1, 4], tasks: 7, zh: [2, 2], zhSpan: 1 },
  },
  {
    // HSK 5: beginnt etwa am oberen Rand von HSK 4 und reicht bis zu den langen Lesetexten der Prüfung; gleich viele
    // Aufgaben, aber eine Frage auf Chinesisch mehr (in der Prüfung hat jeder lange Text drei oder vier Fragen auf
    // Chinesisch), eine Worthilfe mehr. Alltagstexte bis zu einem kurzen Artikel
    from: 5,
    helps: 7,
    shapes: {
      geschichte: { lines: [14, 20], han: [380, 600], paras: [4, 5], tasks: 7, zh: [3, 3], zhSpan: 1 },
      gespraech: { lines: [14, 22], tasks: 7, zh: [3, 3], zhSpan: 1, roleLines: 6 },
      podcast: { lines: [22, 32], han: [480, 720], tasks: 8, zh: [3, 3], zhSpan: 1 },
    },
    alltag: { lines: [8, 16], han: [200, 420], paras: [2, 5], tasks: 7, zh: [3, 3], zhSpan: 1 },
  },
  {
    // HSK 6: beginnt am oberen Rand von HSK 5 und reicht bis zu den langen Lese- und Hörtexten der Prüfung (Musterheft:
    // je Text vier Fragen, Lesen 3 und Hören 2); eine Frage auf Chinesisch mehr, eine Worthilfe mehr. Alltagstexte bis zu
    // einem Artikel oder einer längeren Anzeige (Schreiben 1 der Prüfung: eine Anzeige mit mindestens 150 Zeichen)
    from: 6,
    helps: 8,
    shapes: {
      geschichte: { lines: [18, 26], han: [560, 850], paras: [5, 6], tasks: 7, zh: [4, 4], zhSpan: 1 },
      gespraech: { lines: [18, 28], tasks: 7, zh: [4, 4], zhSpan: 1, roleLines: 7 },
      podcast: { lines: [28, 40], han: [680, 1000], tasks: 8, zh: [4, 4], zhSpan: 1 },
    },
    alltag: { lines: [10, 20], han: [380, 600], paras: [3, 6], tasks: 7, zh: [4, 4], zhSpan: 1 },
  },
]

function band(level: number): Band {
  return [...BANDS].reverse().find((b) => b.from <= level) ?? BANDS[0]
}

/** Umfang eines Texts der Art `kind` auf Stufe `level` (über der letzten Stufe gilt deren Umfang) */
export function textShape(level: number, kind: TextKind): TextShape {
  return band(level).shapes[kind]
}

/** Umfang eines Alltagstexts (Aushang, Nachricht) auf Stufe `level`; undefined, wo es noch keine gibt */
export function alltagShape(level: number): TextShape | undefined {
  return band(level).alltag
}

/** so viele Worthilfen (aufgedeckte Bedeutungen) hat man beim Lesen eines Texts dieser Stufe */
export function wordHelps(level: number | undefined): number {
  return band(level ?? 1).helps
}
