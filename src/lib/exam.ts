// Abschlusstest einer HSK-Stufe (Lektion der Art „test“ am Ende der Stufe, #/pruefung?id=…, views/Exam.svelte) im
// Format der offiziellen HSK-Prüfung: Aufgabenformen, Reihenfolge und Zeit wie im Original, mit eigenen Aufgaben
// (content/hskN/exam.json, Typen in content.ts). Ausdrücklich keine Lektion, sondern eine Prüfung über die Stufe.
//
// Grundlage ist das Musterheft von 汉考国际 für die neue HSK (Stufen 1–6, veröffentlicht 12/2025, gültig ab 7/2026).
// Den Aufbau je Stufe beschreibt EXAM_LAYOUTS:
//   - HSK 1: 40 Aufgaben, Hören (20, etwa 12 Minuten) und Lesen (20 in 20 Minuten), je vier Teile zu fünf Aufgaben.
//   - HSK 2: 60 Aufgaben, Hören (25, etwa 17 Minuten), Lesen (25 in 25 Minuten) und Schreiben (10 in 10 Minuten).
//     Hören 2, Hören 3 und Lesen 3 haben zehn Aufgaben, hier zwei Blöcke zu fünf, jeder ein eigener Satz mit
//     Beispiel. Schreiben 1 lässt zu einem halb gezeigten Zeichen den fehlenden Baustein wählen (A–F), Schreiben 2
//     ein Zeichen in eine Lücke schreiben.
//   - HSK 3: 70 Aufgaben, Hören (30, etwa 23 Minuten), Lesen (30 in 30 Minuten) und Schreiben (10 in 20 Minuten). Hier
//     unterscheiden sich die zwei Blöcke eines Teils: Im zweiten sind die Gespräche länger (Hören 2), die Lücke steht in
//     einem kurzen Wechsel (Lesen 2) und zu einem längeren Text gibt es zwei Fragen (Lesen 3, vier statt sechs Aufgaben).
//     Solche Sätze tragen die Nummer ihres Blocks (`block`). Schreiben 2 ist in der Prüfung ein eigener Satz zu einem Bild
//     mit einem vorgegebenen Wort. Hier tippt man mit der Pinyin-Tastatur aus „Zeichen tippen“ (lesson/ime.ts) einen
//     Satz zu einer deutschen Vorgabe, in dem das Wort vorkommt (writeSentence): Ein Bild ließe zu viele richtige Sätze
//     zu, um sie ohne Lehrkraft zu werten. Richtig ist der Satz oder eine der weiteren Fassungen, die der Satz nennt.
//   - HSK 4: 70 Aufgaben, Hören (32, etwa 20 Minuten), Lesen (32 in 30 Minuten) und Schreiben (6 in 25 Minuten), vier
//     Antworten (A–D) statt drei. Hören 1 sind 14 kurze Gespräche mit Frage (zwei Blöcke zu sieben). In Hören 2 hört man
//     erst zehn kurze Texte mit je einer Frage, dann vier längere mit je zwei: Die zweite Frage hat keinen eigenen Text
//     (`say` fehlt), ihre Antworten stehen schon beim Hören des Texts da wie auf dem Prüfungsbogen. Lesen 1 wie Lesen 2
//     in HSK 3, Lesen 2 wie Lesen 3 in HSK 3 (neun Texte, dann drei mit je zwei Fragen). Neu ist Lesen 3 (readFill): In
//     einem Text fehlen Satzteile, jeder der Satzteile A–C (zweiter Text A–D) passt in genau eine Lücke, ohne Beispiel.
//     Schreiben 1 wie Schreiben 2 in HSK 3. Schreiben 2 ist in der Prüfung ein Aufsatz von mindestens 80 Zeichen; hier
//     tippt man einen kurzen deutschen Text aus vier oder fünf Sätzen (writeText), jeder Satz wird wie in Schreiben 1
//     gewertet, und die Aufgabe zählt, wenn höchstens EXAM_TEXT_WRONG_MAX Satz falsch ist. Ein freier Aufsatz ließe
//     sich ohne Lehrkraft nicht werten.
//   - HSK 5: 72 Aufgaben, Hören (35, etwa 25 Minuten), Lesen (35 in 35 Minuten) und Schreiben (2 in 40 Minuten), A–D.
//     Hören 1: zehn Gespräche aus drei oder vier Zeilen mit je einer Frage, dann längere Gespräche mit je zwei oder drei
//     Fragen (neun Aufgaben). Hören 2: Erzählungen und Berichte mit je zwei oder drei Fragen (zwei Blöcke zu acht). Wie
//     viele Fragen genau zu welchem Text gehören, zeigt das Musterheft nur an Beispielen; die Gruppen hier sind so
//     gewählt, dass die Zahlen der Teile stimmen. Neu sind Lesen 1 (readCloze): Lückentexte, in denen jede Lücke ihre
//     eigenen vier Wahlen hat, Wörter oder Satzteile (drei Texte mit drei, drei und vier Lücken), und Lesen 2
//     (readOrder): fünf Absätze A–E in die richtige Reihenfolge bringen, zwei Texte. Lesen 3: lange Texte mit je drei
//     oder vier Fragen. Schreiben ist in der Prüfung eine Geschichte zu vier Bildern (mindestens 100 Zeichen) und ein
//     Aufsatz (mindestens 200 Zeichen); hier sind es zwei längere deutsche Texte zum Tippen wie in HSK 4 (writeText in
//     zwei Blöcken), je länger der Text, desto mehr Sätze dürfen falsch sein (textWrongMax).
//   - HSK 6: 82 Aufgaben, Hören (40, etwa 30 Minuten), Lesen (40 in 40 Minuten) und Schreiben (2 in 45 Minuten), A–D.
//     Hören 1: acht kurze Texte ohne Frage, man wählt die Aussage, die zum Gehörten passt (hearQuestion ohne `ask`);
//     Hören 2: fünf längere Texte mit je vier Fragen; beide Teile sind hier eine Form in drei Blöcken (Teilnummer je
//     Block in `numbers`). Hören 3: drei lange Gespräche mit je vier Fragen. Lesen 1: Lückentexte mit vier Wörtern je
//     Lücke (readCloze, zwei Texte zu fünf Lücken); Lesen 2: Lückentexte mit sechs Sätzen für fünf Lücken, einer bleibt
//     übrig (readFill mit `spare`); Lesen 3: fünf Texte mit je vier Fragen. Schreiben ist in der Prüfung ein praktischer
//     Text wie eine Anzeige (mindestens 150 Zeichen) und ein Aufsatz zu einer Streitfrage (mindestens 300 Zeichen); hier
//     zwei längere deutsche Texte zum Tippen wie in HSK 5.
//   Ab HSK 5 hat jeder Block drei Aufgabensätze, und ein Versuch nimmt nach Möglichkeit keinen der letzten zwei
//   Versuche (pickSets): So bringt auch der dritte Versuch Neues.
//   Eine Stufe in zwei Teilen (ab HSK 5, Unit.teil) hat am Ende von Teil 1 einen Zwischentest: derselbe Aufbau, aber
//   eigene Sätze nur mit den Wörtern von Teil 1 (`teil: 1`, examOfLesson). Der Abschlusstest am Ende nimmt die übrigen.
// Pinyin steht in HSK 1 und 2 über allen Zeichen, in HSK 3 nur über der Lücke in Schreiben 1, ab HSK 4 nirgends. Wo die
// Prüfung Fotos zeigt, wählt man hier Wörter in Zeichen.
//
// Ablauf wie in der Prüfung: Im Hören läuft jede Aufgabe von selbst (zweimal vorgespielt, dann kurz Zeit zum Antworten,
// danach die nächste), zurück geht es nicht. Danach läuft eine Uhr für alle übrigen Aufgaben zusammen (Lesen und, ab
// HSK 2, Schreiben), so viel Zeit je Aufgabe wie in der Prüfung (eine Minute); in dieser Zeit kann man frei springen und
// Antworten ändern. Die Prüfung misst Lesen und Schreiben getrennt; eine gemeinsame Uhr mit derselben Summe lässt
// einem die Wahl, wo man die Zeit braucht. Ist die Zeit um, wird abgegeben. Rückmeldung erst am Ende. Wie oft die neue
// Prüfung jede Höraufgabe vorspielt, sagt das Musterheft nicht; die bisherige HSK 1 spielte jede zweimal
// (EXAM_HEAR_PLAYS). Vor dem Start wählt man, ob mit oder ohne Pinyin (gilt für den ganzen Versuch). Wertung: ein Punkt
// je Aufgabe, bestanden ab EXAM_PASS. Für die neue Prüfung ist keine Grenze veröffentlicht, die bisherige HSK 1
// verlangte 60 %; die App ist bewusst strenger.
//
// Ein geschriebenes Zeichen (Schreiben 2) zählt als richtig, wenn es ohne Hilfe fertig wird: Die Schreibfläche zeigt
// keine Hinweise und gibt einen Strich erst nach drei Fehlversuchen vor; ist das nötig, ist die Aufgabe falsch
// (writtenRight). Hanzi Writer verlangt die richtige Strichfolge, die Prüfung auf Papier nicht.
// Reine Rechenlogik ohne Svelte-Zustand.
import type { ExamFile, ExamHearQuestion, ExamHearTalk, ExamReadText, ExamWriteSentence, ExamWriteText, HeardLine, TextLine } from './content.ts'
import { leadingTime, subjectAt, timeOrders } from './lesson/time-order.ts'
import type { Rng } from './rng.ts'

export type ExamForm =
  | 'hearWord'
  | 'hearReply'
  | 'hearMatch'
  | 'hearQuestion'
  | 'hearTalk'
  | 'readMatch'
  | 'readReply'
  | 'readGap'
  | 'readText'
  | 'readFill'
  | 'writePart'
  | 'writeChar'
  | 'writeSentence'
  | 'writeText'
  | 'readCloze'
  | 'readOrder'
export type ExamSection = 'hoeren' | 'lesen' | 'schreiben'

/** alle Formen, in der Reihenfolge der Felder von exam.json */
export const EXAM_FORMS: readonly ExamForm[] = [
  'hearWord',
  'hearReply',
  'hearMatch',
  'hearQuestion',
  'hearTalk',
  'readMatch',
  'readReply',
  'readGap',
  'readText',
  'readFill',
  'writePart',
  'writeChar',
  'writeSentence',
  'writeText',
  'readCloze',
  'readOrder',
]

export interface ExamPart {
  form: ExamForm
  section: ExamSection
  /** Nummer des Teils in der offiziellen Prüfung (Hören Teil 2 …) */
  number: number
  name: string
  /** worum es geht, für das Fenster vor dem Teil */
  info: string
  /**
   * Zahl der Wahlmöglichkeiten: drei (A–C) oder vier (A–D, ab HSK 4) je Aufgabe, sechs gemeinsame für einen Block (A–F)
   * oder keine (Zeichen schreiben). HSK 4 Lesen 3 hat gemeinsame Satzteile, so viele wie Lücken (höchstens vier), HSK 5
   * Lesen 2 fünf gemeinsame Absätze (A–E)
   */
  choices: 3 | 4 | 5 | 6 | 0
  /** Blöcke, jeder ein eigener Satz der Form (zehn Aufgaben in der Prüfung: zwei; HSK 5 Lesen 1: drei Texte) */
  blocks: 1 | 2 | 3
  /** Aufgaben je Block, wenn nicht EXAM_ITEMS (HSK 3 Lesen 3: sechs und vier) */
  sizes?: readonly number[]
  /** die Blöcke haben eigene Sätze: Ein Satz gehört zu dem Block, den sein Feld `block` nennt (ohne: Block 1) */
  byBlock?: boolean
  /** Text für das Fenster vor einem weiteren Block (Stelle = Block); mit Text kommt das Fenster auch ohne neue A–F */
  blockInfo?: readonly (string | undefined)[]
  /**
   * Fragen je Text oder Gespräch, je Block (Stelle = Block): [mindestens, höchstens]. Die erste Frage hat den Text, die
   * weiteren nicht (`say`, `text` oder `lines` fehlen). Ohne Angabe hat jede Aufgabe ihren eigenen Text
   */
  groups?: readonly (readonly [min: number, max: number] | undefined)[]
  /** Nummer des Teils in der Prüfung je Block, wo ein Teil hier zwei der Prüfung zusammenfasst (HSK 6 Hören 1 und 2) */
  numbers?: readonly number[]
  /** Blöcke ohne Frage (Stelle = Block, true): man wählt die Aussage, die zum Gehörten passt (HSK 6 Hören 1) */
  noAsk?: readonly (boolean | undefined)[]
  /** Wahlen, die übrig bleiben (HSK 6 Lesen 2: sechs Sätze für fünf Lücken) */
  spare?: number
  /** Text schreiben, je Block: so viele Sätze und mindestens so viele Zeichen wie der Aufsatz der Prüfung */
  texts?: readonly { sentences: readonly [min: number, max: number]; han: number }[]
}

export interface ExamLayout {
  level: number
  /** die Teile in Prüfungsreihenfolge */
  parts: readonly ExamPart[]
  /** ungefähre Dauer in Minuten (Hören läuft von selbst, der Rest hat seine Uhr), für Pfad und Lehrplan */
  minutes: number
  /** Minuten auf der Uhr nach dem Hören, wenn nicht eine je Aufgabe (HSK 3: Schreiben zwei je Aufgabe) */
  timedMinutes?: number
}

const PARTS = {
  hearWord1: {
    form: 'hearWord',
    section: 'hoeren',
    number: 1,
    name: 'Was hörst du?',
    info: 'Du hörst ein Wort oder eine kurze Wendung und wählst, was dazu passt.',
    choices: 3,
    blocks: 1,
  },
  hearReply: {
    form: 'hearReply',
    section: 'hoeren',
    number: 2,
    name: 'Frage und Antwort',
    info: 'Du hörst eine Frage und wählst die passende Antwort.',
    choices: 3,
    blocks: 1,
  },
  hearMatch: {
    form: 'hearMatch',
    section: 'hoeren',
    number: 3,
    name: 'Kurze Gespräche',
    info: 'Du hörst ein kurzes Gespräch. Welches Wort von A bis F passt dazu? Jedes Wort passt nur einmal, eines gehört zum Beispiel.',
    choices: 6,
    blocks: 1,
  },
  hearQuestion: {
    form: 'hearQuestion',
    section: 'hoeren',
    number: 4,
    name: 'Aussage und Frage',
    info: 'Du hörst eine kurze Aussage und danach eine Frage dazu. Wähle die richtige Antwort.',
    choices: 3,
    blocks: 1,
  },
  readMatch: {
    form: 'readMatch',
    section: 'lesen',
    number: 1,
    name: 'Satz und Wort',
    info: 'Welches Wort von A bis F passt zu dem Satz? Jedes Wort passt nur einmal, eines gehört zum Beispiel.',
    choices: 6,
    blocks: 1,
  },
  readReply: {
    form: 'readReply',
    section: 'lesen',
    number: 2,
    name: 'Die passende Antwort',
    info: 'Zu jedem Satz passt eine der Antworten A bis F. Jede Antwort passt nur einmal, eine gehört zum Beispiel.',
    choices: 6,
    blocks: 1,
  },
  readGap: {
    form: 'readGap',
    section: 'lesen',
    number: 3,
    name: 'Lücken füllen',
    info: 'Welches Wort von A bis F gehört in die Lücke? Jedes Wort passt nur einmal, eines gehört zum Beispiel.',
    choices: 6,
    blocks: 1,
  },
  readText: {
    form: 'readText',
    section: 'lesen',
    number: 4,
    name: 'Kurze Texte',
    info: 'Du liest einen kurzen Text und beantwortest die Frage mit ★ dazu.',
    choices: 3,
    blocks: 1,
  },
} as const satisfies Record<string, ExamPart>

const WRITE_SENTENCE = {
  form: 'writeSentence',
  section: 'schreiben',
  name: 'Satz schreiben',
  choices: 0,
  blocks: 1,
} as const

/** Aufbau des Abschlusstests je Stufe (Musterheft der neuen HSK); Stufen ohne Eintrag haben noch keinen */
export const EXAM_LAYOUTS: Readonly<Record<number, ExamLayout>> = {
  1: {
    level: 1,
    minutes: 30,
    parts: [PARTS.hearWord1, PARTS.hearReply, PARTS.hearMatch, PARTS.hearQuestion, PARTS.readMatch, PARTS.readReply, PARTS.readGap, PARTS.readText],
  },
  2: {
    level: 2,
    minutes: 55,
    parts: [
      { ...PARTS.hearWord1, info: 'Du hörst einen kurzen Satz und wählst, welches der drei Wörter dazu passt.' },
      { ...PARTS.hearMatch, number: 2, blocks: 2 },
      {
        form: 'hearTalk',
        section: 'hoeren',
        number: 3,
        name: 'Gespräch und Frage',
        info: 'Du hörst ein kurzes Gespräch und danach eine Frage dazu. Wähle die richtige Antwort.',
        choices: 3,
        blocks: 2,
      },
      PARTS.readMatch,
      { ...PARTS.readGap, number: 2 },
      { ...PARTS.readReply, number: 3, blocks: 2 },
      PARTS.readText,
      {
        form: 'writePart',
        section: 'schreiben',
        number: 1,
        name: 'Zeichen ergänzen',
        info: 'Von einem Zeichen steht nur ein Teil da. Welcher Baustein von A bis F fehlt? Jeder passt nur einmal, einer gehört zum Beispiel.',
        choices: 6,
        blocks: 1,
      },
      {
        form: 'writeChar',
        section: 'schreiben',
        number: 2,
        name: 'Zeichen schreiben',
        info: 'In dem Satz fehlt ein Zeichen, sein Pinyin steht über der Lücke. Schreib es aus dem Kopf.',
        choices: 0,
        blocks: 1,
      },
    ],
  },
  3: {
    level: 3,
    minutes: 75,
    timedMinutes: 50,
    parts: [
      {
        ...PARTS.hearMatch,
        number: 1,
        blocks: 2,
        info: 'Du hörst ein kurzes Gespräch. Welches Wort von A bis F passt dazu? Jedes Wort passt nur einmal, eines gehört zum Beispiel.',
      },
      {
        form: 'hearTalk',
        section: 'hoeren',
        number: 2,
        name: 'Gespräch und Frage',
        info: 'Du hörst ein kurzes Gespräch und danach eine Frage dazu. Wähle die richtige Antwort.',
        choices: 3,
        blocks: 2,
        byBlock: true,
        blockInfo: [undefined, 'Jetzt werden die Gespräche länger: zwei Personen sprechen je zweimal. Danach kommt wieder eine Frage.'],
      },
      {
        ...PARTS.hearQuestion,
        number: 3,
        name: 'Kurzer Bericht und Frage',
        info: 'Eine Person sagt zwei oder drei Sätze, danach hörst du eine Frage dazu. Wähle die richtige Antwort.',
        blocks: 2,
      },
      {
        ...PARTS.readReply,
        number: 1,
        blocks: 2,
      },
      {
        ...PARTS.readGap,
        number: 2,
        blocks: 2,
        byBlock: true,
        blockInfo: [undefined, 'Jetzt steht die Lücke in einem kurzen Wechsel aus zwei Zeilen. Wieder passt jedes Wort von A bis F nur einmal.'],
      },
      {
        ...PARTS.readText,
        number: 3,
        info: 'Du liest einen kurzen Text und beantwortest die Frage mit ★ dazu.',
        blocks: 2,
        sizes: [6, 4],
        byBlock: true,
        blockInfo: [undefined, 'Jetzt kommen zwei längere Texte, zu jedem gibt es zwei Fragen.'],
      },
      {
        form: 'writeChar',
        section: 'schreiben',
        number: 1,
        name: 'Zeichen schreiben',
        info: 'In dem Satz fehlt ein Zeichen, sein Pinyin steht über der Lücke. Schreib es aus dem Kopf.',
        choices: 0,
        blocks: 1,
      },
      {
        ...WRITE_SENTENCE,
        number: 2,
        info: 'Schreib den deutschen Satz auf Chinesisch, mit dem vorgegebenen Wort darin. Du tippst Pinyin ohne Töne und wählst die Zeichen aus der Leiste. In der Prüfung schreibst du hier einen eigenen Satz zu einem Bild.',
      },
    ],
  },
  4: {
    level: 4,
    minutes: 80,
    timedMinutes: 55,
    parts: [
      {
        form: 'hearTalk',
        section: 'hoeren',
        number: 1,
        name: 'Gespräch und Frage',
        info: 'Du hörst ein kurzes Gespräch und danach eine Frage dazu. Wähle die richtige Antwort von A bis D.',
        choices: 4,
        blocks: 2,
        sizes: [7, 7],
      },
      {
        ...PARTS.hearQuestion,
        number: 2,
        name: 'Texte und Fragen',
        info: 'Eine Person erzählt etwas, danach hörst du eine Frage dazu. Wähle die richtige Antwort von A bis D.',
        choices: 4,
        blocks: 2,
        sizes: [10, 8],
        byBlock: true,
        groups: [undefined, [2, 2]],
        blockInfo: [
          undefined,
          'Jetzt werden die Texte länger, und zu jedem kommen zwei Fragen nacheinander. Die Antworten zur zweiten Frage siehst du schon, während du den Text hörst.',
        ],
      },
      {
        ...PARTS.readGap,
        number: 1,
        blocks: 2,
        byBlock: true,
        blockInfo: [undefined, 'Jetzt steht die Lücke in einem kurzen Wechsel aus zwei Zeilen. Wieder passt jedes Wort von A bis F nur einmal.'],
      },
      {
        ...PARTS.readText,
        number: 2,
        info: 'Du liest einen kurzen Text und beantwortest die Frage mit ★ dazu. Wähle von A bis D.',
        choices: 4,
        blocks: 2,
        sizes: [9, 6],
        byBlock: true,
        groups: [undefined, [2, 2]],
        blockInfo: [undefined, 'Jetzt kommen drei längere Texte, zu jedem gibt es zwei Fragen.'],
      },
      {
        form: 'readFill',
        section: 'lesen',
        number: 3,
        name: 'Satzteile im Text',
        info: 'In einem Text fehlen Satzteile. Welcher von A bis C gehört in welche Lücke? Jeder passt genau einmal.',
        choices: 4,
        blocks: 2,
        sizes: [3, 4],
        byBlock: true,
        blockInfo: [undefined, 'Jetzt kommt ein zweiter Text mit vier Lücken und vier Satzteilen von A bis D.'],
      },
      {
        ...WRITE_SENTENCE,
        number: 1,
        info: 'Schreib den deutschen Satz auf Chinesisch, mit dem vorgegebenen Wort darin. Du tippst Pinyin ohne Töne und wählst die Zeichen aus der Leiste. In der Prüfung bildest du hier selbst einen Satz mit dem Wort.',
      },
      {
        form: 'writeText',
        section: 'schreiben',
        number: 2,
        name: 'Kurzen Text schreiben',
        info: 'Schreib den kurzen deutschen Text auf Chinesisch, Satz für Satz mit der Pinyin-Tastatur. Er zählt als richtig, wenn höchstens ein Satz nicht stimmt. In der Prüfung schreibst du hier selbst einen Text mit mindestens 80 Zeichen.',
        choices: 0,
        blocks: 1,
        sizes: [1],
        texts: [{ sentences: [4, 5], han: 80 }],
      },
    ],
  },
  5: {
    level: 5,
    minutes: 105,
    timedMinutes: 75,
    parts: [
      {
        form: 'hearTalk',
        section: 'hoeren',
        number: 1,
        name: 'Gespräche und Fragen',
        info: 'Du hörst ein kurzes Gespräch und danach eine Frage dazu. Wähle die richtige Antwort von A bis D.',
        choices: 4,
        blocks: 2,
        sizes: [10, 9],
        byBlock: true,
        groups: [undefined, [2, 3]],
        blockInfo: [
          undefined,
          'Jetzt werden die Gespräche länger, und zu jedem kommen zwei oder drei Fragen nacheinander. Die Antworten zu den weiteren Fragen siehst du schon, während du das Gespräch hörst.',
        ],
      },
      {
        ...PARTS.hearQuestion,
        number: 2,
        name: 'Längere Texte',
        info: 'Eine Person erzählt oder berichtet etwas, danach hörst du zwei oder drei Fragen dazu. Wähle jeweils von A bis D. Die Antworten zu den weiteren Fragen siehst du schon, während du den Text hörst.',
        choices: 4,
        blocks: 2,
        sizes: [8, 8],
        groups: [
          [2, 3],
          [2, 3],
        ],
      },
      {
        form: 'readCloze',
        section: 'lesen',
        number: 1,
        name: 'Lückentext',
        info: 'In einem Text fehlen Wörter oder Satzteile. Wähle für jede Lücke von A bis D, was hineingehört.',
        choices: 4,
        blocks: 3,
        sizes: [3, 3, 4],
      },
      {
        form: 'readOrder',
        section: 'lesen',
        number: 2,
        name: 'Absätze ordnen',
        info: 'Die fünf Absätze A bis E einer Geschichte sind durcheinandergeraten. Welcher steht an erster Stelle, welcher an zweiter …? Jeder Absatz kommt genau einmal vor.',
        choices: 5,
        blocks: 2,
        blockInfo: [undefined, 'Jetzt kommt ein zweiter Text mit fünf Absätzen.'],
      },
      {
        ...PARTS.readText,
        number: 3,
        name: 'Lange Texte',
        info: 'Du liest einen längeren Text und beantwortest drei oder vier Fragen mit ★ dazu. Wähle von A bis D.',
        choices: 4,
        blocks: 2,
        sizes: [7, 8],
        groups: [
          [3, 4],
          [3, 4],
        ],
      },
      {
        form: 'writeText',
        section: 'schreiben',
        number: 1,
        name: 'Texte schreiben',
        info: 'Schreib die deutsche Geschichte auf Chinesisch, Satz für Satz mit der Pinyin-Tastatur. Sie zählt als richtig, wenn höchstens ein Satz nicht stimmt. In der Prüfung schreibst du hier eine Geschichte zu vier Bildern mit mindestens 100 Zeichen.',
        choices: 0,
        blocks: 2,
        sizes: [1, 1],
        byBlock: true,
        texts: [
          { sentences: [6, 8], han: 100 },
          { sentences: [10, 14], han: 200 },
        ],
        blockInfo: [
          undefined,
          'Jetzt kommt ein längerer Text zu einem Thema. Er zählt als richtig, wenn höchstens zwei Sätze nicht stimmen. In der Prüfung schreibst du hier einen Aufsatz mit mindestens 200 Zeichen.',
        ],
      },
    ],
  },
  6: {
    level: 6,
    minutes: 115,
    timedMinutes: 85,
    parts: [
      {
        ...PARTS.hearQuestion,
        number: 1,
        numbers: [1, 2, 2],
        name: 'Texte und Fragen',
        info: 'Du hörst einen kurzen Text. Welche Aussage von A bis D passt dazu? Eine Frage kommt nicht.',
        choices: 4,
        blocks: 3,
        sizes: [8, 12, 8],
        byBlock: true,
        noAsk: [true],
        groups: [undefined, [4, 4], [4, 4]],
        blockInfo: [
          undefined,
          'Teil 2: Jetzt kommen längere Texte, zu jedem hörst du vier Fragen nacheinander. Die Antworten zu den weiteren Fragen siehst du schon, während du den Text hörst.',
          'Noch zwei längere Texte mit je vier Fragen.',
        ],
      },
      {
        form: 'hearTalk',
        section: 'hoeren',
        number: 3,
        name: 'Lange Gespräche',
        info: 'Du hörst ein längeres Gespräch und danach vier Fragen dazu. Wähle jeweils von A bis D. Die Antworten zu den weiteren Fragen siehst du schon, während du das Gespräch hörst.',
        choices: 4,
        blocks: 1,
        sizes: [12],
        groups: [[4, 4]],
      },
      {
        form: 'readCloze',
        section: 'lesen',
        number: 1,
        name: 'Lückentext',
        info: 'In einem Text fehlen Wörter. Wähle für jede Lücke von A bis D das Wort, das hineingehört.',
        choices: 4,
        blocks: 2,
        sizes: [5, 5],
      },
      {
        form: 'readFill',
        section: 'lesen',
        number: 2,
        name: 'Sätze im Text',
        info: 'In einem Text fehlen fünf Sätze. Welcher von A bis F gehört in welche Lücke? Jeder passt höchstens einmal, einer bleibt übrig.',
        choices: 6,
        blocks: 2,
        sizes: [5, 5],
        spare: 1,
        blockInfo: [undefined, 'Jetzt kommt ein zweiter Text mit fünf Lücken und sechs Sätzen von A bis F.'],
      },
      {
        ...PARTS.readText,
        number: 3,
        name: 'Lange Texte',
        info: 'Du liest einen längeren Text und beantwortest vier Fragen mit ★ dazu. Wähle von A bis D.',
        choices: 4,
        blocks: 2,
        sizes: [12, 8],
        groups: [
          [4, 4],
          [4, 4],
        ],
      },
      {
        form: 'writeText',
        section: 'schreiben',
        number: 1,
        name: 'Texte schreiben',
        info: 'Schreib den deutschen Text auf Chinesisch, Satz für Satz mit der Pinyin-Tastatur. Er zählt als richtig, wenn höchstens einer von fünf Sätzen nicht stimmt. In der Prüfung schreibst du hier einen praktischen Text wie eine Anzeige mit mindestens 150 Zeichen.',
        choices: 0,
        blocks: 2,
        sizes: [1, 1],
        byBlock: true,
        texts: [
          { sentences: [8, 12], han: 150 },
          { sentences: [14, 20], han: 300 },
        ],
        blockInfo: [
          undefined,
          'Jetzt kommt ein Aufsatz zu einer Streitfrage. Auch er zählt als richtig, wenn höchstens einer von fünf Sätzen nicht stimmt. In der Prüfung schreibst du hier einen Aufsatz mit mindestens 300 Zeichen.',
        ],
      },
    ],
  },
}

/** Nummer des Prüfungsteils, zu dem Block `block` (ab 0) eines Teils gehört */
export const partNumber = (p: ExamPart, block: number): number => p.numbers?.[block] ?? p.number

/** Nummern der Prüfungsteile eines Teils als Text („1“, „1 und 2“) */
export const partNumbers = (p: ExamPart): string => [...new Set(p.numbers ?? [p.number])].join(' und ')

/** Aufbau des Abschlusstests einer Stufe; undefined, wenn es für sie noch keinen gibt */
export function examLayout(level: number): ExamLayout | undefined {
  return EXAM_LAYOUTS[level]
}

export const SECTION_NAMES: Readonly<Record<ExamSection, string>> = { hoeren: 'Hören', lesen: 'Lesen', schreiben: 'Schreiben' }

/** Aufgaben je Satz einer Form (wie je Teil in der Prüfung; Teile mit zehn Aufgaben haben zwei Blöcke) */
export const EXAM_ITEMS = 5
/** so oft wird jede Höraufgabe vorgespielt */
export const EXAM_HEAR_PLAYS = 2
/** Pause zwischen zwei Durchgängen einer Höraufgabe (ms) */
export const EXAM_HEAR_PAUSE = 1500
/** Pause zwischen Aussage und Frage (Hören Teil 4 in HSK 1, Teil 3 in HSK 2; ms) */
export const EXAM_QUESTION_PAUSE = 700
/** Zeit zum Antworten nach dem letzten Durchgang, dann kommt die nächste Aufgabe (ms) */
export const EXAM_ANSWER_TIME = 12_000
/** Zeit je Aufgabe nach dem Hören wie in der Prüfung: eine Minute (HSK 1 Lesen 20 in 20; HSK 2 Lesen 25 in 25, Schreiben 10 in 10) */
export const EXAM_READ_PER_TASK = 60_000
/** bestanden ab diesem Anteil richtiger Aufgaben */
export const EXAM_PASS = 0.8
/** Schreiben 2: beim so-vielten Versuch an einem Strich gibt die Schreibfläche ihn vor (die Aufgabe ist dann falsch) */
export const EXAM_STROKE_TRIES = 4

/**
 * Bis zu dieser HSK-Stufe steht in der offiziellen Prüfung Pinyin über den Zeichen (Probeprüfungen HSK 1 und 2:
 * „试卷上的试题都加拼音“, alle Aufgaben mit Pinyin; im Musterheft der neuen Prüfung ebenso bei HSK 1 und 2). Für höhere
 * Stufen ist das nicht belegt; die Frage vor dem Start nennt dann keine Regel, sondern fragt nur.
 */
export const OFFICIAL_PINYIN_MAX_LEVEL = 2

export const LETTERS = 'ABCDEF'

/** Antworten beim Zeichen schreiben (ohne Hilfe geschrieben oder nicht), Satz und Text schreiben (richtig oder nicht) statt einer Wahl */
export const WRITE_WRONG = 0
export const WRITE_RIGHT = 1

/** Ergebnis der Schreibfläche: richtig, wenn kein Strich vorgegeben werden musste */
export function writtenRight(r: { given: number }): boolean {
  return r.given === 0
}

/** was alle Sätze gemeinsam haben, mit oder ohne Beispiel */
interface AnySet {
  id: string
  block?: number
  items: readonly unknown[]
}

/** Ist die Lektion der Zwischentest am Ende von Teil 1 einer Stufe in zwei Teilen (statt des Abschlusstests)? */
export const isMidTest = (l: { kind: string; teil?: number }): boolean => l.kind === 'test' && l.teil === 1

/** Name des Tests im Pfad, im Lehrplan und auf seiner Seite */
export const testName = (l: { kind: string; teil?: number }): string => (isMidTest(l) ? 'Zwischentest' : 'Abschlusstest')

/**
 * Die Sätze, die der Test einer Lektion nimmt: der Zwischentest die mit `teil: 1`, der Abschlusstest alle übrigen. So
 * kann Teil 1 einer Stufe mit seinem Test fertig sein, bevor es Teil 2 gibt.
 */
export function examOfLesson(file: ExamFile, lesson: { kind: string; teil?: number }): ExamFile {
  const mid = isMidTest(lesson)
  const out: Record<string, unknown> = { level: file.level }
  for (const [k, v] of Object.entries(file))
    if (Array.isArray(v)) out[k] = (v as { teil?: number }[]).filter((s) => (s.teil === 1) === mid)
  return out as unknown as ExamFile
}

/** die Sätze einer Form (nur geprüfte; das filtert das Laden der Inhalte) */
export function setsOf(file: ExamFile, form: ExamForm): readonly AnySet[] {
  return file[form] ?? []
}

/** Formen ohne Beispiel vor den Aufgaben (wie in der Prüfung: Lesen 3 und Schreiben 2 in HSK 4, Lesen 1 und 2 und Schreiben in HSK 5) */
export const hasExample = (form: ExamForm): boolean => !(['readFill', 'writeText', 'readCloze', 'readOrder'] as ExamForm[]).includes(form)

/**
 * Teile mit gemeinsamen Wahlen je Block, von denen jede nur einmal passt: die sechs Wörter oder Antworten (A–F), die
 * Satzteile in HSK 4 Lesen 3 und die Absätze in HSK 5 Lesen 2
 */
export const sharesChoices = (p: ExamPart): boolean => p.choices === 6 || p.form === 'readFill' || p.form === 'readOrder'

/** Aufgaben im Block `block` (ab 0) eines Teils */
export const blockSize = (p: ExamPart, block: number): number => p.sizes?.[block] ?? EXAM_ITEMS

/** Aufgaben eines Teils (alle Blöcke) */
export const partSize = (p: ExamPart): number => Array.from({ length: p.blocks }, (_, b) => blockSize(p, b)).reduce((a, n) => a + n, 0)

/** Stelle der ersten Aufgabe von Block `block` in seinem Teil (ab 0) */
export const blockStart = (p: ExamPart, block: number): number => Array.from({ length: block }, (_, b) => blockSize(p, b)).reduce((a, n) => a + n, 0)

/** Block (ab 0), zu dem ein Satz gehört; ohne eigene Sätze je Block passt jeder Satz in jeden Block (undefined) */
const ownBlock = (p: ExamPart, s: AnySet): number | undefined => (p.byBlock ? (s.block ?? 1) - 1 : undefined)

/** Sätze, die in Block `block` eines Teils passen: richtige Zahl von Aufgaben, bei eigenen Sätzen je Block der richtige */
function usableSets(file: ExamFile, p: ExamPart, block: number) {
  return setsOf(file, p.form).filter((s) => s.items.length === blockSize(p, block) && (ownBlock(p, s) ?? block) === block)
}

/**
 * gibt es zu jedem Block jedes Teils einen eigenen Satz? Erst dann lässt sich der Abschlusstest starten. Blöcke ohne
 * eigene Sätze teilen sich die Sätze ihrer Größe, also braucht es so viele verschiedene, wie Blöcke diese Größe haben
 */
export function examReady(file: ExamFile | undefined, layout: ExamLayout | undefined): file is ExamFile {
  if (!file || !layout) return false
  return layout.parts.every((p) =>
    Array.from({ length: p.blocks }, (_, b) => {
      const need = p.byBlock ? 1 : Array.from({ length: p.blocks }, (_, o) => blockSize(p, o)).filter((n) => n === blockSize(p, b)).length
      return usableSets(file, p, b).length >= need
    }).every(Boolean),
  )
}

/**
 * Platz eines Satzes im Versuch: der erste Block eines Teils heißt wie seine Form, der zweite `${form}2`. So bleiben
 * Versuche gültig, die vor den Blöcken gespeichert wurden.
 */
export const slotOf = (form: ExamForm, block: number): string => (block ? `${form}${block + 1}` : form)

/** je Platz (slotOf) die id des Satzes */
export type ExamSets = Record<string, string>

/**
 * Je Block ein Satz für einen Versuch: zufällig, verschiedene in den Blöcken eines Teils, und nach Möglichkeit keiner
 * aus den letzten Versuchen (`recent`, der letzte zuerst): erst keiner aus allen, sonst keiner aus dem letzten. Bei drei
 * Sätzen je Block bringt so jeder der ersten drei Versuche andere. Ohne genug Sätze für einen Teil: undefined.
 */
export function pickSets(
  file: ExamFile,
  layout: ExamLayout,
  recent: Partial<ExamSets> | readonly (Partial<ExamSets> | undefined)[] | undefined,
  rng: Rng,
): ExamSets | undefined {
  const tries = (Array.isArray(recent) ? recent : [recent]) as readonly (Partial<ExamSets> | undefined)[]
  const out: ExamSets = {}
  for (const p of layout.parts) {
    const taken = new Set<string>()
    const usedIn = (t: Partial<ExamSets> | undefined) => new Set(Array.from({ length: p.blocks }, (_, b) => t?.[slotOf(p.form, b)]))
    const lastOnes = usedIn(tries[0])
    const allOnes = new Set(tries.flatMap((t) => [...usedIn(t)]))
    for (let b = 0; b < p.blocks; b++) {
      const usable = usableSets(file, p, b).filter((s) => !taken.has(s.id))
      if (!usable.length) return undefined
      const unseen = usable.filter((s) => !allOnes.has(s.id))
      const fresh = usable.filter((s) => !lastOnes.has(s.id))
      const from = unseen.length ? unseen : fresh.length ? fresh : usable
      const pick = from[Math.floor(rng() * from.length)]
      out[slotOf(p.form, b)] = pick.id
      taken.add(pick.id)
    }
  }
  return out
}

/** Aufgabe im Abschlusstest: Form, Block (Platz des Satzes) und Stelle in den Aufgaben ihres Satzes */
export interface ExamTask {
  form: ExamForm
  block: number
  slot: string
  item: number
}

/** alle Aufgaben in Prüfungsreihenfolge: je Teil und Block die Aufgaben seines Satzes (meist fünf) */
export function examTasks(layout: ExamLayout): ExamTask[] {
  return layout.parts.flatMap((p) =>
    Array.from({ length: p.blocks }, (_, block) =>
      Array.from({ length: blockSize(p, block) }, (_, item) => ({ form: p.form, block, slot: slotOf(p.form, block), item })),
    ).flat(),
  )
}

export const partOf = (layout: ExamLayout, form: ExamForm): ExamPart => layout.parts.find((p) => p.form === form)!

/** Abschnitte, die der Aufbau hat, in Prüfungsreihenfolge */
export function sectionsOf(layout: ExamLayout): ExamSection[] {
  return [...new Set(layout.parts.map((p) => p.section))]
}

/** Stellen der Aufgaben eines Abschnitts (Hören, Lesen, Schreiben); ohne den Abschnitt leer am Ende */
export function sectionRange(layout: ExamLayout, section: ExamSection): { start: number; end: number } {
  const tasks = examTasks(layout)
  const own = tasks.flatMap((t, i) => (partOf(layout, t.form).section === section ? [i] : []))
  return own.length ? { start: own[0], end: own[own.length - 1] + 1 } : { start: tasks.length, end: tasks.length }
}

/** Stellen der Aufgaben mit Uhr: alles nach dem Hören (Lesen und Schreiben) */
export function timedRange(layout: ExamLayout): { start: number; end: number } {
  return { start: sectionRange(layout, 'hoeren').end, end: examTasks(layout).length }
}

/** Zeit für alles nach dem Hören (ms) */
export function readTime(layout: ExamLayout): number {
  if (layout.timedMinutes) return layout.timedMinutes * 60_000
  const r = timedRange(layout)
  return (r.end - r.start) * EXAM_READ_PER_TASK
}

/** Umfang des Abschlusstests einer Stufe für Pfad und Lehrplan („60 Aufgaben“, „etwa 55 Minuten“); leer ohne Aufbau */
export function examFacts(level: number): string[] {
  const layout = examLayout(level)
  return layout ? [`${examTasks(layout).length} Aufgaben`, `etwa ${layout.minutes} Minuten`] : []
}

/** Minuten als Text „12:05“ (mm:ss), aufgerundet auf ganze Sekunden */
export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Satz einer Form nach id */
export function setById<F extends ExamForm>(file: ExamFile, form: F, id: string | undefined): NonNullable<ExamFile[F]>[number] | undefined {
  return ((file[form] ?? []) as NonNullable<ExamFile[F]>[number][]).find((s) => s.id === id)
}

/** Wahlmöglichkeit: eine Zeile, ein Wortschlüssel (Lücken) oder ein Baustein (HSK 2 Schreiben 1) */
export type ExamChoice = TextLine | string | { part: string }

/** Wahlmöglichkeiten einer Aufgabe in der Reihenfolge A, B, C …; Zeichen, Satz und Text schreiben haben keine */
export function choicesOf(file: ExamFile, sets: ExamSets, t: ExamTask): ExamChoice[] {
  const id = sets[t.slot]
  switch (t.form) {
    case 'hearWord':
      return setById(file, 'hearWord', id)?.items[t.item]?.options ?? []
    case 'hearMatch':
      return setById(file, 'hearMatch', id)?.options ?? []
    case 'readMatch':
      return setById(file, 'readMatch', id)?.options ?? []
    case 'hearReply':
      return setById(file, 'hearReply', id)?.items[t.item]?.options ?? []
    case 'hearQuestion':
      return setById(file, 'hearQuestion', id)?.items[t.item]?.options ?? []
    case 'hearTalk':
      return setById(file, 'hearTalk', id)?.items[t.item]?.options ?? []
    case 'readReply':
      return setById(file, 'readReply', id)?.options ?? []
    case 'readGap':
      return setById(file, 'readGap', id)?.options ?? []
    case 'readText':
      return setById(file, 'readText', id)?.items[t.item]?.options ?? []
    case 'readFill':
      return setById(file, 'readFill', id)?.options ?? []
    case 'readCloze':
      return setById(file, 'readCloze', id)?.items[t.item]?.options ?? []
    case 'readOrder':
      // die Absätze A–E, je mit ihrer ersten Zeile (für die Auswertung; die Aufgabe zeigt sie ganz)
      return (setById(file, 'readOrder', id)?.paras ?? []).map((p) => p[0]).filter(Boolean)
    case 'writePart':
      return (setById(file, 'writePart', id)?.options ?? []).map((part) => ({ part }))
    case 'writeChar':
    case 'writeSentence':
    case 'writeText':
      return []
  }
}

/** Formen, die man schreibt statt wählt: Antwort WRITE_RIGHT oder WRITE_WRONG */
export const isWriteForm = (form: ExamForm): form is 'writeChar' | 'writeSentence' | 'writeText' =>
  form === 'writeChar' || form === 'writeSentence' || form === 'writeText'

/** Formen, deren Antwort getippt wird (gespeichert in ExamState.typed) */
export const isTypedForm = (form: ExamForm): form is 'writeSentence' | 'writeText' => form === 'writeSentence' || form === 'writeText'

/** Zahl der möglichen Antworten einer Aufgabe (Zeichen, Satz und Text schreiben: richtig oder falsch) */
export function answerCount(file: ExamFile, sets: ExamSets, t: ExamTask): number {
  if (isWriteForm(t.form)) return setById(file, t.form, sets[t.slot])?.items[t.item] ? 2 : 0
  return choicesOf(file, sets, t).length
}

/** Satz schreiben: die richtigen Fassungen, je als Wortschlüssel (der Satz ohne Satzzeichen, dann die aus `alt`) */
export function sentenceForms(it: Pick<ExamWriteSentence, 'line' | 'alt'>): string[][] {
  return [it.line.words, ...(it.alt ?? [])]
}

/** nur die Zeichen (ohne Satzzeichen und Leerzeichen) */
const hanziOf = (s: string) => s.replace(/[^\p{Script=Han}]/gu, '')

/**
 * Satz schreiben: die weiteren Fassungen für „Auch richtig“, als Zeichen. Fassungen, die sich nur in der Wortzerlegung
 * unterscheiden (正在 / 正 在), sehen gleich aus: Jede steht einmal da, und keine, die wie der Satz selbst aussieht.
 */
export function otherForms(it: Pick<ExamWriteSentence, 'line' | 'alt'>): string[] {
  const seen = new Set([hanziOf(it.line.words.map((k) => k.split('|')[0]).join(''))])
  const out: string[] = []
  for (const ws of it.alt ?? []) {
    const zh = ws.map((k) => k.split('|')[0]).join('')
    if (seen.has(hanziOf(zh))) continue
    seen.add(hanziOf(zh))
    out.push(zh)
  }
  return out
}

/** Satz schreiben: Ist der getippte Text der Satz oder eine seiner weiteren Fassungen? Satzzeichen zählen nicht */
export function typedRight(it: Pick<ExamWriteSentence, 'line' | 'alt'>, typed: string): boolean {
  const t = hanziOf(typed)
  return !!t && sentenceForms(it).some((ws) => hanziOf(ws.map((k) => k.split('|')[0]).join('')) === t)
}

/** Text schreiben: so viele Sätze dürfen falsch sein, und die Aufgabe zählt noch (bei bis zu neun Sätzen; textWrongMax) */
export const EXAM_TEXT_WRONG_MAX = 1

/** Text schreiben: so viele der `n` Sätze dürfen falsch sein, einer je angefangene fünf, mindestens EXAM_TEXT_WRONG_MAX */
export const textWrongMax = (n: number): number => Math.max(EXAM_TEXT_WRONG_MAX, Math.floor(n / 5))

/** Text schreiben: Die getippten Sätze stehen in ExamState.typed in einer Zeichenkette, je Satz eine Zeile */
export function typedLines(typed: string | undefined, n: number): string[] {
  const parts = (typed ?? '').split('\n')
  return Array.from({ length: n }, (_, i) => parts[i] ?? '')
}

/** Text schreiben: die Sätze wieder zu einer Zeichenkette (leer, wenn nichts getippt ist) */
export const joinTyped = (lines: readonly string[]): string => (lines.some(Boolean) ? lines.join('\n') : '')

/**
 * Text schreiben: Gleichwertiges, das die hinterlegten Fassungen nicht alle aufzählen. Wer frei aus dem Deutschen
 * übersetzt, schreibt mal 上周末 statt 上个周末 (auch 下/这, Woche), lässt neben 和/跟 das 一起 weg oder setzt es dazu.
 */
function looseText(h: string): string {
  const t = h.replace(/([上下这])个(周末|星期|礼拜)/g, '$1$2')
  return /[和跟]/.test(t) ? t.replace(/一起/g, '') : t
}

/**
 * Text schreiben: alle Fassungen eines Satzes, aus denen gewertet wird: die hinterlegten, dazu jede mit getauschter
 * Zeitangabe und Subjekt (上个周末我… / 我上个周末…, lib/lesson/time-order.ts), alles durch looseText
 */
export function textForms(it: Pick<ExamWriteSentence, 'line' | 'alt'>, isName?: (hanzi: string) => boolean): Set<string> {
  const out = new Set<string>()
  for (const words of sentenceForms(it)) {
    const hz = words.map((k) => k.split('|')[0])
    const plain = hanziOf(hz.join(''))
    out.add(looseText(plain))
    // mit den Satzteilen des Satzes und als ein Satzteil (上个周末，我… steht mit Komma, getippt oft ohne)
    const zhs = words === it.line.words ? [it.line.zh, plain] : [plain]
    for (const zh of zhs) for (const v of timeOrders({ zh, words }, isName)) out.add(looseText(hanziOf(v)))
    // Zeit vorn, das Subjekt mit Begleitung dahinter: 上个周末我和朋友… → 我和朋友上个周末…
    const tl = leadingTime(hz)
    const sl = tl ? subjectAt(hz, tl, isName) : 0
    const partner = tl + sl + 1
    const pl = sl && ['和', '跟'].includes(hz[tl + sl]) ? subjectAt(hz, partner, isName) : 0
    if (pl) {
      const end = partner + pl + (hz[partner + pl] === '们' ? 1 : 0)
      if (end < hz.length) out.add(looseText([...hz.slice(tl, end), ...hz.slice(0, tl), ...hz.slice(end)].join('')))
    }
  }
  return out
}

/** Text schreiben: Stimmt ein getippter Satz? Wie Satz schreiben, aber auch mit den Spielräumen aus textForms */
export function textLineRight(it: Pick<ExamWriteSentence, 'line' | 'alt'>, typed: string, isName?: (hanzi: string) => boolean): boolean {
  const t = hanziOf(typed)
  return !!t && (typedRight(it, typed) || textForms(it, isName).has(looseText(t)))
}

/** Text schreiben: je Satz, ob er stimmt (textLineRight), und ob die Aufgabe zählt. `isName`: Personennamen (Subjekt) */
export function textResult(
  it: ExamWriteText,
  typed: string | undefined,
  isName?: (hanzi: string) => boolean,
): { right: boolean[]; ok: boolean } {
  const right = typedLines(typed, it.lines.length).map((t, i) => textLineRight(it.lines[i], t, isName))
  return { right, ok: right.filter((r) => !r).length <= textWrongMax(it.lines.length) }
}

/** Satz eines Texts als Aufgabe zum Tippen (ohne vorgegebenes Wort) */
export const textSentence = (l: ExamWriteText['lines'][number]): ExamWriteSentence => ({ line: l.line, word: -1, alt: l.alt })

/** Zeichen, das in Schreiben 2 zu schreiben ist: das `char`-te Zeichen (ab 0) des Lückenworts */
export function charToWrite(it: { line: TextLine; gap: number; char?: number }): string {
  const key = it.line.words[it.gap] ?? ''
  return [...key.split('|')[0]][it.char ?? 0] ?? ''
}

/** richtige Antwort einer Aufgabe (Stelle in choicesOf, in Schreiben 2 WRITE_RIGHT); -1, wenn es die Aufgabe nicht (mehr) gibt */
export function solutionOf(file: ExamFile, sets: ExamSets, t: ExamTask): number {
  const id = sets[t.slot]
  switch (t.form) {
    case 'hearWord':
      return setById(file, 'hearWord', id)?.items[t.item]?.answer ?? -1
    case 'hearMatch':
      return setById(file, 'hearMatch', id)?.items[t.item]?.answer ?? -1
    case 'readMatch':
      return setById(file, 'readMatch', id)?.items[t.item]?.answer ?? -1
    case 'hearReply':
      return setById(file, 'hearReply', id)?.items[t.item]?.answer ?? -1
    case 'hearQuestion':
      return setById(file, 'hearQuestion', id)?.items[t.item]?.answer ?? -1
    case 'hearTalk':
      return setById(file, 'hearTalk', id)?.items[t.item]?.answer ?? -1
    case 'readReply':
      return setById(file, 'readReply', id)?.items[t.item]?.answer ?? -1
    case 'readGap': {
      const set = setById(file, 'readGap', id)
      const it = set?.items[t.item]
      return set && it ? set.options.indexOf(it.line.words[it.gap]) : -1
    }
    case 'readText':
      return setById(file, 'readText', id)?.items[t.item]?.answer ?? -1
    case 'readFill':
      return setById(file, 'readFill', id)?.items[t.item]?.answer ?? -1
    case 'readCloze':
      return setById(file, 'readCloze', id)?.items[t.item]?.answer ?? -1
    case 'readOrder':
      return setById(file, 'readOrder', id)?.items[t.item]?.answer ?? -1
    case 'writePart':
      return setById(file, 'writePart', id)?.items[t.item]?.answer ?? -1
    case 'writeChar':
    case 'writeSentence':
    case 'writeText':
      return setById(file, t.form, id)?.items[t.item] ? WRITE_RIGHT : -1
  }
}

/** Text einer Aufgabe in Lesen 4 (HSK 3: Lesen 3); eine zweite Frage ohne eigenen Text nimmt den der Aufgabe davor */
export function textOf(items: readonly ExamReadText[], i: number): TextLine[] {
  for (let k = i; k >= 0; k--) if (items[k]?.text) return items[k].text!
  return []
}

/** Hören 2 in HSK 4 und 5: Text einer Aufgabe; eine weitere Frage ohne eigenen Text nimmt den der Aufgabe davor */
export function sayOf(items: readonly ExamHearQuestion[], i: number): HeardLine | undefined {
  for (let k = i; k >= 0; k--) if (items[k]?.say) return items[k].say
  return undefined
}

/** Hören 1 in HSK 5: Gespräch einer Aufgabe; eine weitere Frage ohne eigenes Gespräch nimmt das der Aufgabe davor */
export function talkOf(items: readonly ExamHearTalk[], i: number): HeardLine[] {
  for (let k = i; k >= 0; k--) if (items[k]?.lines) return items[k].lines!
  return []
}

/**
 * Stelle einer Frage in ihrer Gruppe (ab 0: die Frage mit dem Text) und die Zahl der Fragen der Gruppe: Hören mit
 * mehreren Fragen je Text (HSK 4 und 5) und lange Lesetexte. Ohne Gruppen ist jede Aufgabe eine eigene
 */
export function groupAt(items: readonly { say?: unknown; text?: unknown; lines?: unknown }[], i: number): { index: number; size: number } {
  const own = (k: number) => items[k]?.say !== undefined || items[k]?.text !== undefined || items[k]?.lines !== undefined
  let start = i
  while (start > 0 && !own(start)) start--
  let end = i + 1
  while (end < items.length && !own(end)) end++
  return { index: i - start, size: end - start }
}

/**
 * Lesen 3 in HSK 4: der Text in Reihenfolge, je Stück eine Zeile oder eine Lücke (Stelle der Aufgabe im Satz). Lücken
 * an derselben Stelle stehen in der Reihenfolge der Aufgaben
 */
export function fillPieces(set: { text: readonly TextLine[]; items: readonly { at: number }[] }): ({ line: TextLine } | { gap: number })[] {
  const out: ({ line: TextLine } | { gap: number })[] = []
  for (let k = 0; k <= set.text.length; k++) {
    set.items.forEach((it, i) => {
      if (it.at === k) out.push({ gap: i })
    })
    if (k < set.text.length) out.push({ line: set.text[k] })
  }
  return out
}

/** Ist `answer` bei Aufgabe `t` richtig? */
export function isRight(file: ExamFile, sets: ExamSets, t: ExamTask, answer: number | null | undefined): boolean {
  return answer != null && answer === solutionOf(file, sets, t)
}

/** Wahl beim Beispiel eines Blocks (für die Anzeige „Beispiel: F“ und um die Wahl dort zu kennzeichnen); -1 ohne Wahl */
export function exampleSolution(file: ExamFile, sets: ExamSets, form: ExamForm, slot: string = form): number {
  const id = sets[slot]
  switch (form) {
    case 'readGap': {
      const set = setById(file, 'readGap', id)
      return set ? set.options.indexOf(set.example.line.words[set.example.gap]) : -1
    }
    case 'writeChar':
    case 'writeSentence':
    case 'writeText':
    case 'readFill':
    case 'readCloze':
    case 'readOrder':
      return -1
    default: {
      const set = setById(file, form, id) as { example?: { answer: number } } | undefined
      return set?.example?.answer ?? -1
    }
  }
}

/** Ein angefangener Versuch, wie er gespeichert wird (bis zur Abgabe) */
export interface ExamState {
  /** Lektion des Abschlusstests */
  lesson: string
  /** Beginn des Versuchs */
  started: number
  sets: ExamSets
  /** gewählte Antwort je Aufgabe (Stelle in choicesOf, Zeichen, Satz und Text schreiben: WRITE_RIGHT/WRITE_WRONG), null: offen; Stellen wie in examTasks() */
  answers: (number | null)[]
  /**
   * Satz und Text schreiben: das Getippte je Aufgabe (Stelle wie in answers), zum Weitertippen und für die Auswertung;
   * beim Text je Satz eine Zeile (typedLines)
   */
  typed?: Record<number, string>
  /**
   * Aufgabe, bis zu der man gekommen ist. Im Hören ist es die laufende Aufgabe (sie beginnt beim Weitermachen von
   * vorn); ab der ersten Aufgabe danach läuft die Uhr.
   */
  reached: number
  /** mit Pinyin über den Zeichen (vor dem Start gewählt) */
  pinyin: boolean
  /** verbleibende Zeit nach dem Hören (ms); die Uhr läuft nur, solange der Abschlusstest offen ist */
  readLeft: number
  /** das Fenster vor dem Teil der erreichten Aufgabe ist bestätigt (sonst kommt es beim Weitermachen noch einmal) */
  begun?: boolean
}

/** neuer Versuch */
export function newExamState(layout: ExamLayout, lesson: string, sets: ExamSets, pinyin: boolean, now: number): ExamState {
  return {
    lesson,
    started: now,
    sets,
    answers: examTasks(layout).map(() => null),
    reached: 0,
    pinyin,
    readLeft: readTime(layout),
    begun: false,
  }
}

/**
 * Darf man zu Aufgabe `i`? Im Hören nur zur laufenden Aufgabe (es geht von selbst weiter, zurück nicht). Danach zu
 * jeder Aufgabe mit Uhr (Lesen und Schreiben), sobald sie begonnen hat.
 */
export function canVisit(layout: ExamLayout, reached: number, i: number): boolean {
  const timed = timedRange(layout)
  if (reached < timed.start) return i === reached
  return i >= timed.start && i < timed.end
}

/**
 * Kommt vor Aufgabe `i` ein Fenster mit Beispiel? Am Anfang jedes Teils, dazu am Anfang eines weiteren Blocks mit
 * neuen gemeinsamen Wahlen (A–F); hat jede Aufgabe ihre eigenen Antworten, geht es im zweiten Block einfach weiter.
 */
export function startsPart(layout: ExamLayout, i: number): boolean {
  const tasks = examTasks(layout)
  if (i === 0) return true
  if (i >= tasks.length || tasks[i].slot === tasks[i - 1].slot) return false
  const p = partOf(layout, tasks[i].form)
  return tasks[i].block === 0 || sharesChoices(p) || !!p.blockInfo?.[tasks[i].block]
}

export interface ExamPartResult {
  form: ExamForm
  correct: number
  total: number
}

export interface ExamResult {
  correct: number
  total: number
  /** auf ganze Zahlen gerundet */
  percent: number
  sections: { id: ExamSection; correct: number; total: number }[]
  parts: ExamPartResult[]
  /** Stellen der falsch beantworteten oder offenen Aufgaben */
  wrong: number[]
  /** so viele Punkte braucht man zum Bestehen */
  needed: number
  passed: boolean
}

/** Punkte zum Bestehen bei `total` Aufgaben */
export function examNeeded(total: number): number {
  return Math.ceil(EXAM_PASS * total - 1e-9)
}

/** Auswertung: ein Punkt je richtiger Aufgabe; offene Aufgaben zählen als falsch */
export function examResult(file: ExamFile, layout: ExamLayout, state: Pick<ExamState, 'sets' | 'answers'>): ExamResult {
  const tasks = examTasks(layout)
  const ok = tasks.map((t, i) => isRight(file, state.sets, t, state.answers[i]))
  const count = (pred: (t: ExamTask) => boolean) => {
    const own = tasks.flatMap((t, i) => (pred(t) ? [i] : []))
    return { correct: own.filter((i) => ok[i]).length, total: own.length }
  }
  const correct = ok.filter(Boolean).length
  const total = tasks.length
  const percent = total ? Math.round((100 * correct) / total) : 0
  return {
    correct,
    total,
    percent,
    sections: sectionsOf(layout).map((id) => ({ id, ...count((t) => partOf(layout, t.form).section === id) })),
    parts: layout.parts.map((p) => ({ form: p.form, ...count((t) => t.form === p.form) })),
    wrong: tasks.flatMap((_, i) => (ok[i] ? [] : [i])),
    needed: examNeeded(total),
    passed: total > 0 && correct >= examNeeded(total),
  }
}

/**
 * Gespeicherten Versuch weiterführen: nur einer dieser Lektion, dessen Sätze es alle noch gibt und dessen Antworten zu
 * ihren Wahlmöglichkeiten passen (nach einer Änderung der Inhalte fängt man neu an).
 */
export function resumeExam(raw: unknown, lesson: string, file: ExamFile, layout: ExamLayout): ExamState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as { [K in keyof ExamState]?: unknown }
  const tasks = examTasks(layout)
  if (s.lesson !== lesson || typeof s.started !== 'number' || typeof s.pinyin !== 'boolean') return null
  if (typeof s.readLeft !== 'number' || !(s.readLeft >= 0) || s.readLeft > readTime(layout)) return null
  if (!Number.isInteger(s.reached) || (s.reached as number) < 0 || (s.reached as number) >= tasks.length) return null
  if (s.begun !== undefined && typeof s.begun !== 'boolean') return null
  const sets = s.sets as Partial<Record<string, unknown>> | undefined
  if (!sets || typeof sets !== 'object') return null
  for (const p of layout.parts)
    for (let b = 0; b < p.blocks; b++) {
      const id = sets[slotOf(p.form, b)]
      const set = typeof id === 'string' ? setById(file, p.form, id) : undefined
      if (!set || set.items.length !== blockSize(p, b) || (ownBlock(p, set) ?? b) !== b) return null
    }
  const answers = s.answers
  if (!Array.isArray(answers) || answers.length !== tasks.length) return null
  const valid = tasks.every((t, i) => {
    const a = answers[i]
    return a === null || (Number.isInteger(a) && a >= 0 && a < answerCount(file, sets as ExamSets, t))
  })
  if (!valid) return null
  const typed = s.typed
  if (typed !== undefined && (!typed || typeof typed !== 'object' || Object.entries(typed).some(([k, v]) => !tasks[Number(k)] || !isTypedForm(tasks[Number(k)].form) || typeof v !== 'string')))
    return null
  return {
    lesson,
    started: s.started,
    sets: sets as ExamSets,
    answers: answers as (number | null)[],
    reached: s.reached as number,
    pinyin: s.pinyin,
    readLeft: s.readLeft,
    begun: (s.begun as boolean | undefined) ?? false,
    ...(typed ? { typed: typed as Record<number, string> } : {}),
  }
}
