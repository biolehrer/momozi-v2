// Datenmodell der Lerninhalte (Lernpfad). Gilt für die App und für die Inhaltsprüfung (scripts/check-content.ts),
// deshalb nur abstreifbares TypeScript und Importe mit Endung .ts.
//
// Ablage im Repo (je HSK-Stufe ein Ordner, je Inhaltsart eine Datei):
//   content/hsk1/lessons.json        Einheiten und Lektionen in Pfad-Reihenfolge, dazu Training, Geschichte, Gespräch
//                                    und Podcast
//   content/hsk1/sentences.json      Sätze
//   content/hsk1/grammar.json        Grammatikpunkte
//   content/hsk1/grammar-practice.json  weitere Übungssätze je Grammatikpunkt für „Üben“ → Grammatik, optional
//   content/hsk1/stories.json        Geschichten (Erzähltexte mit Fragen), optional
//   content/hsk1/conversations.json  Gespräche (Rollenspiele im Alltag mit Fragen), optional
//   content/hsk1/podcasts.json       Podcasts (Dialoge zum Hören mit Fragen; ohne Aufnahme zum Lesen), optional
//   content/extra-words.json     Wörter außerhalb der HSK-Listen (Namen, Länder …), Form wie HSK-Wörter plus Art (k)
// Wörter werden überall mit ihrem Schlüssel angegeben (wordKey in types.ts: "你好|ni3 hao3").
// Format und Regeln mit Beispielen: docs/lerninhalte.md.
import type { Word } from './types.ts'

/** Prüfvermerk: wer geprüft hat und wann (JJJJ-MM-TT). Inhalte ohne gültigen Vermerk erscheinen nicht in der App. */
export interface Reviewed {
  by: string
  date: string
}

/** neu: führt Wörter, Grammatik und Sätze ein. wiederholung/test: nur Üben von früher Gelerntem. */
export type LessonKind = 'neu' | 'wiederholung' | 'test'

/** Lückenübung mit festen Ablenkern: `wrong` sind Wörter, die an der Lücke sicher falsch sind */
export interface Drill {
  /** Satz-ID */
  s: string
  /** Index der Lücke in `words` des Satzes */
  gap: number
  /** Wortschlüssel, die an dieser Stelle sicher falsch sind */
  wrong: string[]
}

export interface Lesson {
  id: string
  title: string
  /**
   * ein Satz, höchstens 130 Zeichen: was man nach der Lektion kann („Du kannst …“; Wiederholung „Du festigst …“).
   * Steht im kleinen Lektionsfenster des Pfads und im Lehrplan; die Inhaltsprüfung verlangt es für jede Lektion.
   */
  goal?: string
  /** ein kurzer Satz (höchstens 100 Zeichen): die Alltagsszene, in der die Sätze der Lektion spielen */
  scene?: string
  kind: LessonKind
  /** neue HSK-Wörter (Schlüssel) */
  words: string[]
  /**
   * weitere neue Wörter: aus anderen HSK-Stufen (vorgezogen) oder aus extra-words.json. Grenzen je Lektion und Stufe:
   * docs/lerninhalte.md, „Zusatzwortschatz“
   */
  extra?: string[]
  /** neue Grammatikpunkte (IDs) */
  grammar: string[]
  /** Lernsätze: werden gleich aus Bausteinen übersetzt (nicht erst fertig gezeigt) und geübt */
  sentences: string[]
  /** Übungssätze: werden nur geübt */
  practice: string[]
  /** früher eingeführte Sätze, die hier wiederholt werden */
  review: string[]
  /**
   * Abwandlungen (Sätze mit `of`): kommen im Teil, in dem sie stehen, je einmal dran, statt dass ein Satz ein drittes Mal
   * geübt wird; danach wechseln sie sich beim Wiederholen mit ihrem Satz ab (variantIndex). Optional, fehlt: keine.
   */
  variants?: string[]
  /**
   * Bunte Sätze (ohne `of`): frei gemischt aus allem, was man bis zum Ende ihres Teils gelernt hat, mit anderen Figuren,
   * Orten und Situationen. Sie brauchen keinen Platz im Teil (kommen dort nur, wenn Zeit bleibt) und haben keine eigene
   * Karte in der Lernkartei: Wird ein Satz wiederholt, treten sie und andere gelernte Sätze mit seinem Lernwort an seine
   * Stelle (kinIndex), damit Wiederholen bunt bleibt. Optional, fehlt: keine.
   */
  fresh?: string[]
  /** Wörter, deren Zeichen in dieser Lektion geschrieben werden (Schreibübung folgt) */
  write?: string[]
  /** Lückenübungen; jede gehört zum Teil, der ihren Satz enthält */
  drills?: Drill[]
  /**
   * Gliederung in Teile, kurze Übungseinheiten, die man einzeln durchläuft (etwa 5 bis 7 Minuten). Die Teile zerlegen
   * die Listen der Lektion der Reihe nach: words (extra, grammar, sentences, practice, review) aller Teile
   * hintereinander ergeben genau die Liste der Lektion. Ohne `parts` ist die ganze Lektion ein Teil. Lesen über partsOf.
   */
  parts?: LessonPart[]
  reviewed?: Reviewed
}

/** Teil einer Lektion, wie er in lessons.json steht: dieselben Listen wie die Lektion, fehlende sind leer */
export interface LessonPart {
  words?: string[]
  extra?: string[]
  grammar?: string[]
  sentences?: string[]
  practice?: string[]
  review?: string[]
  variants?: string[]
  fresh?: string[]
}

/** Listen, die die Teile einer Lektion unter sich aufteilen (in dieser Reihenfolge geprüft und angezeigt) */
export const PART_LISTS = ['words', 'extra', 'grammar', 'sentences', 'practice', 'review', 'variants', 'fresh'] as const

/** Teil einer Lektion mit allen Listen und seinen Lückenübungen */
export type Part = Required<LessonPart> & { drills: Drill[] }

/**
 * Weitere Knoten im Pfad, ohne eigene Listen. training: übt den Stoff seit dem letzten Training oder Test, die App
 * stellt die Übungen zusammen. geschichte: Erzähltext mit Fragen, ohne Sprecher (stories.json). gespraech:
 * Rollenspiel im Alltag, zwei oder mehr Sprecher, mit Fragen (conversations.json; vorerst zum Lesen, später mit
 * Aufnahme je Sprecher). podcast: Dialog zum Hören mit Fragen (podcasts.json; solange nicht jede Zeile eine Aufnahme hat,
 * liest man ihn als Text, markUnvoicedPodcasts).
 * Geschichte, Gespräch und Podcast tragen die id ihres Texts.
 */
export type NodeKind = 'training' | 'geschichte' | 'gespraech' | 'podcast'
export const NODE_KINDS: readonly NodeKind[] = ['training', 'geschichte', 'gespraech', 'podcast']
/** Knoten mit Text (alle außer Training) */
export type TextKind = Exclude<NodeKind, 'training'>
/**
 * Knoten, die der Pfad selbst einfügt und die nicht in lessons.json stehen. zeichen: ein paar Zeichen aus den Lektionen
 * davor mit Strichfolge schreiben (zeichenNodes); aussprache: freiwilliger Einstieg in Pinyin und Töne vor Lektion 1
 * (withAussprache)
 */
export type PathOnlyKind = 'zeichen' | 'aussprache'
/** Art eines weiteren Knotens im Pfad: aus lessons.json oder vom Pfad eingefügt */
export type StepNodeKind = NodeKind | PathOnlyKind

/** Eintrag eines weiteren Knotens in lessons.json */
export interface PathNode {
  id: string
  kind: NodeKind
  title: string
  /** ein Satz, höchstens 130 Zeichen, wie bei Lektionen („Du liest …“) */
  goal?: string
  reviewed?: Reviewed
}

/** Ist der Eintrag ein weiterer Knoten (Training, Geschichte, Gespräch, Podcast) statt einer Lektion? */
export function isNode(entry: Lesson | PathNode): entry is PathNode {
  return (NODE_KINDS as readonly string[]).includes(entry.kind)
}

export interface Unit {
  id: string
  title: string
  /** Symbol der Einheit in der Siegel-Sammlung (Wahl der HSK-Stufe) und im Lehrplan (Name aus lib/icons.ts) */
  icon?: string
  /**
   * Was man in der Einheit lernt, grob und in ganzen Sätzen („Du lernst …“), höchstens 160 Zeichen. Steht in der
   * Übersicht beim Tipp auf das Siegel am Ende ihrer Rolle im Pfad; ohne: dort nur Umfang und Stand.
   */
  goal?: string
  /** Lektionen und weitere Knoten in Pfad-Reihenfolge */
  lessons: (Lesson | PathNode)[]
  /**
   * Zeichen-Knoten an festen Stellen (ab HSK 2): je einer hinter dem Eintrag `after` (Lektion oder Knoten der Einheit).
   * Ohne dieses Feld setzt der Pfad sie selbst hinter die Trainings (zeichenNodes). Die Wörter verteilen sich gleichmäßig
   * auf die Knoten der Einheit, jeder nimmt nur Wörter aus Lektionen vor ihm.
   */
  zeichen?: ZeichenSpot[]
  /**
   * Teil der Stufe (ab HSK 5): Eine große Stufe ist in zwei Teile gegliedert, die sich wie zwei eng gekoppelte Stufen
   * anfühlen. Teil 1 endet mit einem Zwischentest im Format der Stufe (nur seine Wörter), Teil 2 mit dem Abschlusstest.
   * Entweder tragen alle Einheiten einer Stufe einen Teil oder keine; die Einheiten von Teil 1 kommen zuerst.
   */
  teil?: 1 | 2
}

/** Stelle eines Zeichen-Knotens in der Einheit: id des Knotens (bleibt fest, der Lernstand hängt daran) und Eintrag davor */
export interface ZeichenSpot {
  id: string
  after: string
}

export interface LessonFile {
  level: number
  units: Unit[]
}

/**
 * „Das kannst du jetzt“ am Ende einer Einheit (content/hskN/recap.json, lib/recap.ts): Momo schreibt ihr Zeichen
 * (components/momo/UnitBrush.svelte), danach stehen 3–4 Dinge, die man jetzt kann, je mit einem Satz der Einheit
 */
export interface UnitRecapEntry {
  /** die Einheit (Unit.id) */
  unit: string
  /** das Zeichen, das Momo schreibt: eins, das die Einheit zusammenfasst */
  hanzi: string
  /** seine Lesung als Silbe mit Tonzahl, wie in `from` */
  pinyin: string
  /** kurze deutsche Bedeutung für die Zeile unter dem Blatt */
  meaning: string
  /** gelerntes Wort (Schlüssel „Zeichen|Pinyin“), in dem das Zeichen mit dieser Lesung steckt */
  from: string
  /** was man jetzt kann (ohne Punkt, klein weiter nach „Das kannst du jetzt“) und ein Satz aus der Einheit dazu */
  can: { text: string; sentence: string }[]
}

export interface RecapFile {
  level: number
  reviewed: Reviewed
  units: UnitRecapEntry[]
}

/** Sprecher oder Figur eines Texts: chinesischer Name, deutscher Name, Stimme für eine spätere Aufnahme */
export interface Speaker {
  name: string
  de: string
  voice?: 'f' | 'm'
}

/**
 * Zeile eines Texts: Form und Prüfung wie ein Satz (Wortzerlegung, gesprochenes Pinyin, nur bekannte Wörter), steht
 * aber nicht in sentences.json und kommt so nicht in Satzbau, Lernkartei oder Satzaufnahme. `who`: Schlüssel aus
 * `speakers`; in Gesprächen und Podcasts spricht jede Zeile jemand, Geschichten haben nur den Erzähler (ohne `who`).
 */
export interface TextLine {
  id: string
  who?: string
  zh: string
  words: string[]
  spoken: string
  de: string
  lit?: string
  note?: string
  /** nur in der Geschichte: Mit dieser Zeile beginnt ein neuer Absatz (nie an der ersten Zeile) */
  para?: true
  /** nur im Alltagstext (`form`): Überschrift (steht oben in der Mitte) oder Unterschrift (steht unten rechts) */
  look?: TextLook
  /** nur im Gespräch, an Zeilen der eigenen Rolle: Die Lernenden wählen, was ihre Figur sagt (Rollenspiel) */
  choice?: TextChoice
}

/**
 * Rollenspiel im Gespräch: An einer Zeile der eigenen Rolle stehen drei Antworten zur Wahl, die Zeile selbst und die
 * Antworten aus `also` und `wrong`. Was passt, führt das Gespräch gleich weiter; ins Gespräch kommt die gewählte
 * Antwort. Was nicht passt, erklärt `why`, und man wählt noch einmal.
 */
export interface TextChoice {
  /** passt auch (andere Worte oder eine andere eigene Wahl): Form wie eine Zeile, mit eigener ID für die Aufnahme */
  also?: TextAlt[]
  /** passt nicht: auf etwas anderes geantwortet, passt nicht zur Szene oder ist falsch gebaut */
  wrong: TextMiss[]
}

/** Antwort im Rollenspiel, die auch passt: wie eine Zeile, aber ohne Sprecher (sie gehört zur Zeile mit `choice`) */
export interface TextAlt {
  id: string
  zh: string
  words: string[]
  spoken: string
  de: string
  lit?: string
  note?: string
}

/** Antwort im Rollenspiel, die nicht passt: Satz, Übersetzung und warum er hier nicht passt */
export interface TextMiss {
  zh: string
  words: string[]
  spoken: string
  de: string
  why: string
}

/**
 * Verständnisfrage auf Deutsch: 2 bis 4 Antworten, `answer` ist die richtige. `at`: die Zeile, in der die Antwort steht
 * („Wo steht das?“ markiert sie); Fragen mit `at` stehen in der Reihenfolge ihrer Zeilen. Fragt sie nach einem ganzen
 * Abschnitt (in der Geschichte einem Absatz), ist `from` seine erste Zeile und `at` seine letzte.
 */
export interface TextQuestion {
  type?: undefined
  at?: string
  from?: string
  q: string
  options: string[]
  answer: number
}

/** Lücke in einer Zeile des Texts wie die drills der Lektionen: richtig ist `words[gap]` der Zeile, dazu zwei Ablenker */
export interface TextGap {
  type: 'gap'
  line: string
  gap: number
  wrong: string[]
}

/** 3 bis 4 Zeilen des Texts in die richtige Reihenfolge bringen; in den Daten stehen sie in der Reihenfolge des Texts */
export interface TextOrder {
  type: 'order'
  lines: string[]
}

/** Wortpaare: 3 bis 5 Wörter aus dem Text ihrer Bedeutung zuordnen */
export interface TextPairs {
  type: 'pairs'
  words: string[]
}

/**
 * Was hörst du? (nur Gespräch und Podcast, deren Zeilen vertont sind): 3 bis 6 Zeilen des Texts. Die App spielt bei jedem
 * Durchgang eine andere davon und bietet die deutschen Übersetzungen von drei dieser Zeilen zur Wahl (lib/story.ts,
 * hearChoices); bei „Gerade nicht hören“ oder ohne Aufnahme steht die Zeile in Zeichen da
 */
export interface TextHear {
  type: 'hear'
  lines: string[]
}

/** Wer sagt das? (nur Gespräch und Podcast): eine Zeile des Texts, man wählt unter den Sprechern, wer sie sagt */
export interface TextWho {
  type: 'who'
  line: string
}

/** Satz einer chinesischen Verständnisfrage (Frage oder Antwort): Form wie eine Zeile, die ID ist im Text eindeutig */
export interface TextZhSentence {
  id: string
  zh: string
  words: string[]
  spoken: string
  de: string
}

/**
 * Verständnisfrage auf Chinesisch wie in der HSK: Frage und 2 bis 4 Antworten als Sätze aus bis dahin gelernten Wörtern;
 * die Übersetzungen erscheinen erst nach der richtigen Wahl. `at` und `from` wie bei der deutschen Frage
 */
export interface TextZh {
  type: 'zh'
  at?: string
  from?: string
  q: TextZhSentence
  options: TextZhSentence[]
  answer: number
}

/**
 * Aufgabe zu einem Text, in der Reihenfolge der Daten: Verständnisfrage (ohne `type`), Lücke, Reihenfolge, Wortpaare,
 * Frage auf Chinesisch, im Gespräch und im Podcast auch „Was hörst du?“ und „Wer sagt das?“
 */
export type TextTask = TextQuestion | TextGap | TextOrder | TextPairs | TextHear | TextWho | TextZh

/** Zeile eines Alltagstexts, die nicht zum Fließtext gehört: Überschrift oder Unterschrift */
export type TextLook = 'title' | 'sign'
export const TEXT_LOOKS: readonly TextLook[] = ['title', 'sign']

/**
 * Alltagstext als Spielart der Geschichte (ab HSK 3): nachricht – eine Nachricht im Chat, jeder Absatz eine Sprechblase,
 * darüber der Name (`sender`); aushang – ein Zettel am Schwarzen Brett, mit Überschrift und Unterschrift (`look`), auch
 * eine Anzeige (招聘启事) oder Hinweise; artikel – ein Zeitungsartikel (ab HSK 4) mit Schlagzeile (`look: title`), Absätzen
 * und Autorzeile (`look: sign`)
 */
export type TextForm = 'nachricht' | 'aushang' | 'artikel'
export const TEXT_FORMS: readonly TextForm[] = ['nachricht', 'aushang', 'artikel']

/** Geschichte, Gespräch oder Podcast */
export interface ReadingText {
  id: string
  title: string
  /** ein kurzer Satz (höchstens 100 Zeichen) wie die Szene einer Lektion */
  scene: string
  /** Geschichte: leer */
  speakers: Record<string, Speaker>
  /** nur Gespräch: Schlüssel aus `speakers`, den die Lernenden spielen (steht rechts, wie eigene Nachrichten) */
  role?: string
  /** nur Geschichte: Alltagstext statt Erzählung, so sieht er aus */
  form?: TextForm
  /** nur in der Nachricht: wer sie schickt (Name in Zeichen, die bis dahin gelernt sind, und auf Deutsch) */
  sender?: Pick<Speaker, 'name' | 'de'>
  lines: TextLine[]
  /** Aufgaben nach dem Lesen (Verständnisfragen und die Formen aus TextTask) */
  questions: TextTask[]
  reviewed?: Reviewed
}

export interface StoryFile {
  level: number
  stories: ReadingText[]
}

export interface ConversationFile {
  level: number
  conversations: ReadingText[]
}

export interface PodcastFile {
  level: number
  podcasts: ReadingText[]
}

// Abschlusstest einer Stufe im Format der offiziellen HSK-Prüfung (content/hskN/exam.json, lib/exam.ts, Aufbau je
// Stufe dort in EXAM_LAYOUTS): die Aufgabenformen der neuen HSK 1 und 2 (Musterheft von 汉考国际, gültig ab Juli 2026).
// Jede Form hat mehrere Sätze aus einem Beispiel und fünf Aufgaben wie auf einem Prüfungsbogen; je Versuch kommt von
// jeder Form ein Satz dran, bei Teilen mit zehn Aufgaben zwei. Eine Datei enthält genau die Formen ihrer Stufe. Alle
// Zeilen sind geformt wie Sätze (Wortzerlegung, gesprochenes Pinyin) und nutzen nur Wörter der Stufe sowie Namen und
// Orte aus dem Zusatzwortschatz. Wo die Prüfung Fotos zeigt, stehen hier Wörter in Zeichen: Wer die Zeichen kennt, hat
// das Bild vor Augen.

/** Zeile zum Hören: spricht die Frauen- oder die Männerstimme (Aufnahme in der Audiodatenbank unter ihrer id) */
export interface HeardLine extends TextLine {
  voice: 'f' | 'm'
}

/** Hören Teil 1: ein Wort oder eine kurze Wendung hören, das passende von drei Wörtern wählen (`answer`: Stelle in `options`) */
export interface ExamHearWord {
  ask: HeardLine
  options: TextLine[]
  answer: number
}

/** Hören Teil 2: eine Frage hören, die passende Antwort aus drei wählen (`answer`: Stelle in `options`) */
export interface ExamHearReply {
  ask: HeardLine
  options: TextLine[]
  answer: number
}

/** Hören Teil 3: ein kurzes Gespräch aus zwei Zeilen (zwei Stimmen) hören, das passende der sechs Wörter des Satzes zuordnen */
export interface ExamHearMatch {
  lines: HeardLine[]
  answer: number
}

/**
 * Hören Teil 4: eine kurze Aussage hören, dann die Frage dazu („问：…“), die Antwort aus drei wählen (HSK 4: vier). Ohne
 * `say`: weitere Frage zum Text der Aufgabe davor (HSK 4 Hören 2, zweiter Block: ein längerer Text mit zwei Fragen;
 * HSK 5 Hören 2: jeder Text mit zwei oder drei; HSK 6 Hören 2: mit vier). Ohne `ask` (HSK 6 Hören 1, ExamPart.noAsk):
 * keine Frage, die Wahlen sind Aussagen, und die passende ist richtig
 */
export interface ExamHearQuestion {
  say?: HeardLine
  ask?: HeardLine
  options: TextLine[]
  answer: number
}

/**
 * Hören Teil 3 in HSK 2: ein kurzes Gespräch aus zwei Zeilen (zwei Stimmen), dann die Frage dazu („问：…“), die Antwort
 * aus drei wählen (HSK 4 Hören 1: aus vier, das Gespräch zwei bis vier Zeilen). Ohne `lines`: weitere Frage zum
 * Gespräch der Aufgabe davor (HSK 5 Hören 1, zweiter Block: ein längeres Gespräch mit zwei oder drei Fragen)
 */
export interface ExamHearTalk {
  lines?: HeardLine[]
  ask: HeardLine
  options: TextLine[]
  answer: number
}

/** Lesen Teil 1: einen Satz lesen, das passende der sechs Wörter des Satzes (A–F) zuordnen */
export interface ExamReadMatch {
  line: TextLine
  answer: number
}

/** Lesen Teil 2: eine Äußerung lesen, die passende Antwort aus den sechs des Satzes (A–F) zuordnen */
export interface ExamReadReply {
  line: TextLine
  answer: number
}

/**
 * Lesen Teil 3 (HSK 3: Teil 2): Satz mit Lücke, richtig ist `line.words[gap]`, eines der sechs Wörter des Satzes (A–F).
 * `before`: Zeile davor, auf die der Satz antwortet (HSK 3, zweiter Block: Lücke in einem kurzen Wechsel A/B)
 */
export interface ExamReadGap {
  before?: TextLine
  line: TextLine
  gap: number
}

/**
 * Lesen Teil 4 (HSK 3: Teil 3, HSK 4: Teil 2): ein kurzer Text aus einer oder zwei Zeilen (HSK 4: bis vier), eine Frage
 * dazu (★), die Antwort aus drei wählen (HSK 4: vier). Ohne `text`: weitere Frage zum Text der Aufgabe davor (ab HSK 3,
 * zweiter Block; HSK 5 Lesen 3: lange Texte mit drei oder vier Fragen)
 */
export interface ExamReadText {
  text?: TextLine[]
  ask: TextLine
  options: TextLine[]
  answer: number
}

/**
 * Schreiben Teil 1 in HSK 2: ein Wort mit Pinyin, von dessen `char`-tem Zeichen (ab 0) nur der Baustein `shown` dasteht;
 * der fehlende ist einer der sechs Bausteine des Satzes (A–F, `answer`). `place`: wo der fehlende sitzt (Standard rechts)
 */
export interface ExamWritePart {
  word: string
  char: number
  shown: string
  place?: 'left' | 'right' | 'top' | 'bottom'
  answer: number
}

/**
 * Schreiben Teil 2 in HSK 2: ein Satz, in dem ein Zeichen fehlt: das `char`-te (ab 0, Standard 0) des Worts an Stelle
 * `gap`. Sein Pinyin steht über der Lücke, das Zeichen schreibt man auf die Schreibfläche
 */
export interface ExamWriteChar {
  line: TextLine
  gap: number
  char?: number
}

/**
 * HSK 3 Schreiben 2: einen Satz zur deutschen Vorgabe (`line.de`) mit der Pinyin-Tastatur tippen, in dem das vorgegebene
 * Wort vorkommt (`word`: seine Stelle in `line.words`). Richtig ist der Satz oder eine weitere Fassung aus `alt` (andere
 * Wortstellung oder gleichwertige Wörter, je als Wortschlüssel ohne Satzzeichen)
 */
export interface ExamWriteSentence {
  line: TextLine
  word: number
  alt?: string[][]
}

/**
 * HSK 4 Lesen 3, eine Lücke im Text: Sie steht nach den ersten `at` Stücken des Texts (0: ganz vorn), richtig ist der
 * Satzteil `answer` aus den Wahlen des Satzes
 */
export interface ExamReadFill {
  at: number
  answer: number
}

/**
 * HSK 4 Schreiben 2 (in der Prüfung ein kurzer Aufsatz, mindestens 80 Zeichen): eine deutsche Vorgabe aus vier oder fünf
 * Sätzen zu einem Thema, man tippt sie Satz für Satz mit der Pinyin-Tastatur. Jeder Satz wird wie in Schreiben 1
 * gewertet (er selbst oder eine Fassung aus `alt`)
 */
export interface ExamWriteText {
  /** Thema wie in der Prüfung, deutsch („Meine schönste Reise“) */
  topic: string
  lines: { line: TextLine; alt?: string[][] }[]
}

/**
 * HSK 5 Lesen 1, eine Lücke im Text: Sie steht nach den ersten `at` Stücken des Texts, und anders als in HSK 4 Lesen 3
 * hat jede Lücke ihre eigenen vier Wahlen (A–D, Wörter oder Satzteile); richtig ist `answer`
 */
export interface ExamReadCloze {
  at: number
  options: TextLine[]
  answer: number
}

/** HSK 5 Lesen 2, eine Stelle der Reihenfolge: welcher der Absätze (A–E, Stelle in `paras`) hier steht */
export interface ExamReadOrder {
  answer: number
}

/** ein Satz einer Aufgabenform: ein Beispiel (vorgelöst wie auf dem Prüfungsbogen) und fünf Aufgaben */
export interface ExamSet<I> {
  id: string
  /** Block (ab 1), zu dem der Satz gehört, in Teilen mit eigenen Sätzen je Block (ExamPart.byBlock, ohne: 1) */
  block?: number
  /** Zwischentest (ab HSK 5): Satz für den Test am Ende von Teil 1, nur mit dessen Wörtern; ohne: Abschlusstest */
  teil?: 1
  example: I
  items: I[]
  reviewed?: Reviewed
}

export interface ExamFile {
  level: number
  hearWord: ExamSet<ExamHearWord>[]
  hearReply: ExamSet<ExamHearReply>[]
  /** sechs Wörter (A–F); jedes passt zu genau einem Gespräch (eines davon das Beispiel) */
  hearMatch: (ExamSet<ExamHearMatch> & { options: TextLine[] })[]
  hearQuestion: ExamSet<ExamHearQuestion>[]
  /** sechs Wörter (A–F); jedes passt zu genau einem Satz (einer davon das Beispiel) */
  readMatch: (ExamSet<ExamReadMatch> & { options: TextLine[] })[]
  /** jede der sechs Antworten passt zu genau einer Äußerung (eine davon ist das Beispiel) */
  readReply: (ExamSet<ExamReadReply> & { options: TextLine[] })[]
  /** sechs Wortschlüssel; jedes Wort füllt genau eine Lücke (eine davon im Beispiel) */
  readGap: (ExamSet<ExamReadGap> & { options: string[] })[]
  readText: ExamSet<ExamReadText>[]
  /** ab HSK 2: Gespräch und Frage (Hören 3) */
  hearTalk?: ExamSet<ExamHearTalk>[]
  /** ab HSK 2: sechs Bausteine (A–F); jeder fehlt in genau einer Aufgabe (eine davon das Beispiel) */
  writePart?: (ExamSet<ExamWritePart> & { options: string[] })[]
  /** ab HSK 2: Zeichen schreiben */
  writeChar?: ExamSet<ExamWriteChar>[]
  /** ab HSK 3: Satz tippen */
  writeSentence?: ExamSet<ExamWriteSentence>[]
  /**
   * ab HSK 4: Satzteile in die Lücken eines Texts (Lesen 3). Ohne Beispiel wie in der Prüfung: `text` sind die Stücke des
   * Texts ohne die Lücken, `options` die Satzteile (A–C, A–D), jeder passt in genau eine Lücke
   */
  readFill?: ExamFillSet[]
  /** ab HSK 4: einen kurzen Text tippen (Schreiben 2); ein Satz hat genau eine Aufgabe und kein Beispiel */
  writeText?: ExamTextSet[]
  /** ab HSK 5: Lückentext, je Lücke vier eigene Wahlen (Lesen 1), ohne Beispiel */
  readCloze?: ExamClozeSet[]
  /** ab HSK 5: Absätze in die richtige Reihenfolge bringen (Lesen 2), ohne Beispiel */
  readOrder?: ExamOrderSet[]
}

/** Satz von Lesen 1 in HSK 5 (Lückentext): `text` sind die Stücke ohne die Lücken, jede Lücke eine Aufgabe */
export interface ExamClozeSet {
  id: string
  block?: number
  teil?: 1
  text: TextLine[]
  items: ExamReadCloze[]
  reviewed?: Reviewed
}

/**
 * Satz von Lesen 2 in HSK 5: fünf Absätze A–E (`paras`, je eine bis vier Zeilen) in gemischter Reihenfolge; die fünf
 * Aufgaben sind die Stellen 1 bis 5, jede nennt den Absatz, der dort steht
 */
export interface ExamOrderSet {
  id: string
  block?: number
  teil?: 1
  paras: TextLine[][]
  items: ExamReadOrder[]
  reviewed?: Reviewed
}

/** Satz von Lesen 3 in HSK 4 (Satzteile in einen Text): ohne Beispiel */
export interface ExamFillSet {
  id: string
  block?: number
  teil?: 1
  text: TextLine[]
  options: TextLine[]
  items: ExamReadFill[]
  reviewed?: Reviewed
}

/** Satz von Schreiben 2 in HSK 4 (kurzen Text tippen): eine Aufgabe, ohne Beispiel; HSK 5: Block 1 Geschichte, 2 Aufsatz */
export interface ExamTextSet {
  id: string
  block?: number
  teil?: 1
  items: ExamWriteText[]
  reviewed?: Reviewed
}

/**
 * Baustein von Zeichen (content/hskN/bausteine.json): ein sichtbarer Teil, den mehrere Zeichen teilen, mit seiner
 * Bedeutung; nicht immer das Wörterbuch-Radikal. Eine Einheit (Rolle) führt ihn mit ihren Zeichen-Knoten ein: `chars`
 * sind Zeichen, die sie schreiben lässt, `known` schon früher geschriebene mit demselben Baustein (zum Wiedererkennen).
 * Die App zeigt ihn beim Kennenlernen der Zeichen aus `chars` (components/zeichen/LearnCard.svelte).
 */
export interface Baustein {
  /** wie er im Zeichen aussieht, etwa 辶 */
  part: string
  /** Bedeutung, kurz („Bewegung“) */
  de: string
  unit: string
  chars: string[]
  known?: string[]
}

export interface BausteinFile {
  level: number
  bausteine: Baustein[]
  reviewed?: Reviewed
}

/** Stelle eines Bausteins, der im Zeichen immer an derselben Stelle steht (氵 links, 刂 rechts, 艹 oben, 辶 von links unten) */
export const BAUSTEIN_PLACES = ['links', 'rechts', 'oben', 'unten', 'links unten', 'links oben', 'außen'] as const
export type BausteinPlace = (typeof BAUSTEIN_PLACES)[number]

/**
 * Angaben zu einem Baustein für die Seite „Bausteine“ unter „Zeichen üben“ (content/bausteine.json, für alle Stufen):
 * Grundform, wenn er im Zeichen anders aussieht als allein (氵 und 水), feste Stelle im Zeichen und ein kurzer Merksatz.
 * Bedeutung und Zeichen stehen in den Dateien der Stufen (BausteinFile).
 */
export interface BausteinInfo {
  part: string
  /** Grundform als eigenes Zeichen, etwa 水 zu 氵 */
  full?: string
  /** Pinyin der Grundform (Zahlenschreibweise, „shui3“) */
  fullPinyin?: string
  place?: BausteinPlace
  /** Merksatz auf Deutsch; Chinesisches darin bekommt Pinyin wie die Gebrauchszeilen (lib/zh-text.ts) */
  note?: string
  /**
   * Zeichen der Stufendateien, in denen der Baustein (oder eine Form, die man dafür halten kann) auch steckt, ohne dort
   * unter chars/known zu stehen. „Bausteine üben“ nimmt ihn bei diesen Zeichen nicht als falsche Antwort.
   */
  alsoIn?: string[]
  /**
   * Zeichen aus chars/known, zu deren Bedeutung der Baustein nichts beiträgt: Er ist nur die Form (田 in 鱼) oder ein Teil
   * dessen, was den Klang angibt (门 in 们). Lernkarte und Baustein-Seite sagen dort „hier ohne diese Bedeutung“,
   * die Übung nach der Antwort, dass er nichts zur Bedeutung beiträgt: damit keine falsche Eselsbrücke entsteht.
   */
  noMeaning?: string[]
}

export interface BausteinInfoFile {
  bausteine: BausteinInfo[]
  /** Gruppen von Bausteinen mit ähnlicher Bedeutung (辶 Bewegung, 走 Laufen): ist eine die richtige, steht keine andere zur Wahl */
  closeMeanings?: string[][]
  reviewed?: Reviewed
}

/** Stelle des fehlenden Bausteins bei „Zeichen ergänzen“: links, rechts (⿰), oben, unten (⿱) */
export const COMPLETE_PLACES = ['left', 'right', 'top', 'bottom'] as const
export type CompletePlace = (typeof COMPLETE_PLACES)[number]

/**
 * Aufgabe „Zeichen ergänzen“ (content/hskN/ergaenzen.json, Logik lib/zeichen/complete.ts): dem Zeichen `char` fehlt der
 * Baustein `part`, dessen Striche in den Strichdaten die Nummern `hide` haben (aus Make Me a Hanzi, derselben Quelle
 * wie die Strichdaten). Zerlegung in zwei Quellen gegengeprüft (Make Me a Hanzi, CHISE über cjkvi-ids).
 */
export interface CompleteItem {
  char: string
  part: string
  place: CompletePlace
  hide: number[]
  /** der Baustein trägt die Bedeutung des Zeichens nicht (nur die Form, wie 田 in 思) */
  noMeaning?: boolean
  /** andere Bausteine an derselben Stelle → Zeichen, das sie ergäben (als Einzelwort in den HSK-Listen), etwa 日 → 晴 */
  forms?: Record<string, string>
}

export interface CompleteFile {
  level: number
  items: CompleteItem[]
  reviewed?: Reviewed
}

export interface Sentence {
  id: string
  /** Zeichen mit chinesischen Satzzeichen */
  zh: string
  /** Wortschlüssel in Satzfolge, ohne Satzzeichen; zusammen genau die Zeichen von zh */
  words: string[]
  /**
   * Pinyin wie gesprochen: Zahlentöne, Wörter durch „/“, Silben eines Wortes durch Leerzeichen, Satzzeichen als
   * eigene Teile, Töne wie gesprochen (3.-Ton-Sandhi, 一/不, neutrale Töne). Grundlage für die Satz-Audiodatei.
   * Beispiel: 你好，我叫保罗。 → "ni2 hao3 , wo3/jiao4/Bao3 luo2 ."
   */
  spoken: string
  /** deutsche Übersetzung */
  de: string
  /** wörtliche Übersetzung (optional; steht nach der ersten Antwort in der Rückmeldung) */
  lit?: string
  /** kurzer Hinweis (optional; steht nach der ersten Antwort in der Rückmeldung) */
  note?: string
  /**
   * weitere richtige Wortstellungen mit denselben Wörtern (für „Satz bauen“). Eine durch Komma abgetrennte Anrede am
   * Anfang oder Ende gilt ohnehin an beiden Enden (answer.ts).
   */
  alt?: string[]
  /**
   * Abwandlung eines Lern- oder Übungssatzes derselben Lektion (seine ID): gleiches Muster, anderer Inhalt oder anders
   * gebaut, mit eigener deutscher Übersetzung. Steht unter `variants` der Lektion und zählt in der Lernkartei für diesen
   * Satz (itemsOf in lib/lesson/exercises.ts), damit Abwechslung den Berg Fälliges nicht wachsen lässt.
   */
  of?: string
}

export interface SentenceFile {
  level: number
  sentences: Sentence[]
}

export interface GrammarPattern {
  /** Satzmuster, z. B. "Subjekt + 是 + Nomen" */
  form: string
  /** Bedeutung auf Deutsch */
  de: string
}

/**
 * Gegenüberstellung (Karte „Gegenüberstellung: …“ in grammar.json, Logik lib/lesson/contrast.ts): ähnliche Sätze zu
 * schwerer Grammatik nebeneinander (把 oder 被, 看懂了/看得懂/看不懂). Sie kommt, wenn beide Seiten bekannt sind, und
 * wiederholt dabei die ältere. Alle Sätze sind Kurssätze (sentences.json), eingeführt spätestens im Teil der Karte.
 */
export interface Contrast {
  /** zwei bis vier Seiten, nebeneinander auf der Karte */
  sides: ContrastSide[]
  /** Übung „Welcher Satz passt?“: eine Lage auf Deutsch, dazu fast gleiche Sätze, alle richtig, nur einer passt */
  choose: ContrastChoice[]
  /** Übung „Umformen“: ein Satz in die andere Form, mit Bausteinen gebaut (optional; nicht jedes Paar lässt sich umformen) */
  reshape?: ContrastReshape[]
}

export interface ContrastSide {
  /** Kurzname der Seite, etwa „把“, „Ergebnis“, „früh: 就“ */
  label: string
  /** wann man diese Form nimmt, ein bis zwei Sätze auf Deutsch */
  text: string
  /** Beispielsatz (Satz-ID) */
  sentence: string
}

export interface ContrastChoice {
  /** die Lage auf Deutsch, ohne den gesuchten Satz zu übersetzen */
  situation: string
  /** der passende Satz (Satz-ID) */
  answer: string
  /** fast gleiche Sätze, die richtiges Chinesisch sind, aber nicht zur Lage passen (Satz-IDs, ein oder zwei) */
  wrong: string[]
  /** warum der passende passt, nach der Antwort */
  why: string
}

export interface ContrastReshape {
  /** Ausgangssatz (Satz-ID) */
  from: string
  /** Zielsatz in der anderen Form (Satz-ID), wird aus Bausteinen gebaut */
  to: string
  /** Auftrag auf Deutsch, etwa „Sag es mit 被.“ */
  task: string
}

export interface GrammarPoint {
  id: string
  level: number
  /** Nummer im HSK-3.0-Grammatiklehrplan (optional) */
  ref?: string
  title: string
  /** ein Satz */
  summary: string
  /** Erklärung in Absätzen, auf Deutsch */
  explain: string[]
  patterns: GrammarPattern[]
  /** Beispielsätze (Satz-IDs) */
  examples: string[]
  /** typische Fehler deutscher Lernender (optional) */
  pitfalls?: string[]
  /** nur bei Gegenüberstellungen (Titel „Gegenüberstellung: …“, `examples` leer) */
  contrast?: Contrast
  reviewed?: Reviewed
}

export interface GrammarFile {
  level: number
  grammar: GrammarPoint[]
}

/**
 * Verweis auf eine Lektion in Lerntexten (Grammatik, Momos Hinweise): {lektion:<Grammatik-ID>} steht für die Nummer der
 * Lektion, die den Punkt einführt. Feste Nummern würden still falsch, sobald eine Lektion eingeschoben wird.
 */
export const LESSON_REF = /\{lektion:([^{}\s]*)\}/g

/** Nummer der Lektion, die den Grammatikpunkt `id` einführt (erste neue Lektion im Pfad mit diesem Punkt) */
export function lessonOfGrammar(
  path: readonly { kind: string; number: number; grammar?: readonly string[] }[],
  id: string,
): number | undefined {
  return path.find((l) => l.kind === 'neu' && l.grammar?.includes(id))?.number
}

/**
 * Verweise auf Lektionen (LESSON_REF) durch ihre Nummer ersetzen. Steht die Lektion (noch) nicht im Pfad, weil eine
 * ungeprüfte Lektion davor den Pfad beendet, steht „…“ da; ohne Grammatikpunkt lässt die Inhaltsprüfung nichts durch.
 */
export function fillLessonRefs(text: string, path: Parameters<typeof lessonOfGrammar>[0]): string {
  return text.replace(LESSON_REF, (_, id: string) => String(lessonOfGrammar(path, id) ?? '…'))
}

/** Grammatikpunkt mit eingesetzten Lektionsnummern in allen Texten (fillLessonRefs) */
export function withLessonRefs<G extends Pick<GrammarPoint, 'title' | 'summary' | 'explain' | 'patterns' | 'pitfalls'>>(
  g: G,
  path: Parameters<typeof lessonOfGrammar>[0],
): G {
  const fill = (t: string) => fillLessonRefs(t, path)
  return {
    ...g,
    title: fill(g.title),
    summary: fill(g.summary),
    explain: g.explain.map(fill),
    patterns: g.patterns.map((p) => ({ ...p, form: fill(p.form), de: fill(p.de) })),
    ...(g.pitfalls ? { pitfalls: g.pitfalls.map(fill) } : {}),
  }
}

/**
 * Weitere Übungssätze zu einer Grammatikregel für „Üben“ → Grammatik: Lern- und Übungssätze späterer Teile und
 * Lektionen, die genau diese Regel üben. Sie kommen in eine Runde, sobald man sie im Lernpfad hatte (lib/grammar.ts).
 */
export interface GrammarPractice {
  /** ID des Grammatikpunkts */
  grammar: string
  /** Satz-IDs, nicht vor dem Teil eingeführt, der die Regel erklärt, und nicht schon unter ihren `examples` */
  sentences: string[]
  reviewed?: Reviewed
}

/** content/hskN/grammar-practice.json: weitere Übungssätze je Grammatikregel der Stufe */
export interface GrammarPracticeFile {
  level: number
  practice: GrammarPractice[]
}

/** Weitere Übungssätze je Regel aus den Dateien, nur Einträge mit Prüfvermerk */
export function practiceByGrammar(files: readonly (GrammarPracticeFile | undefined)[]): Map<string, readonly string[]> {
  const out = new Map<string, readonly string[]>()
  for (const f of files) for (const p of f?.practice ?? []) if (isReviewed(p.reviewed)) out.set(p.grammar, p.sentences)
  return out
}

/**
 * Art eines Zusatzworts (Feld `k`): Personenname, Ort (Land, Stadt, Kontinent außerhalb der HSK-Listen), Sprache oder
 * sonstiges Wort. Die Art entscheidet, gegen welche Grenze das Wort zählt (docs/lerninhalte.md, „Zusatzwortschatz“).
 */
export type ExtraKind = 'name' | 'ort' | 'sprache' | 'wort'
export const EXTRA_KINDS: readonly ExtraKind[] = ['name', 'ort', 'sprache', 'wort']

export type ExtraWord = Word & { k: ExtraKind }

export interface ExtraWordsFile {
  reviewed?: Reviewed
  words: ExtraWord[]
}

/**
 * Ein Teil eines Wortes für die Zerlegung auf der Karte „Neues Wort“: Zeichen (eins oder ein bekanntes Teilwort) und
 * kurze deutsche Bedeutung, wie das Zeichen im Wort gemeint ist. Reine Funktion steht in Klammern: „(Mehrzahl)“.
 */
export type WordPart = readonly [zh: string, de: string]

/** content/hskN/word-parts.json: Zerlegung ausgewählter Wörter aus mehreren Zeichen (你好 → 你 du + 好 gut) */
export interface WordPartsFile {
  level: number
  reviewed?: Reviewed
  /** Wortschlüssel → Teile in Wortfolge; zusammen genau die Zeichen des Wortes */
  words: Record<string, WordPart[]>
}

/**
 * Übung „Wörter erschließen“ (content/hskN/erschliessen.json, lib/lesson/infer.ts): ein neues Wort aus Zeichen, die man
 * schon kennt, und was zur Wahl steht, bevor seine Karte „Neues Wort“ kommt
 */
export interface InferEntry {
  /** Bedeutung als Antwort, wenn die erste der Wortliste nicht die ist, die sich aus den Zeichen ergibt (可爱: „liebenswert; süß“) */
  de?: string
  /** drei Wörter, deren Bedeutungen als falsche Antworten dastehen */
  wrong: string[]
}

export interface InferFile {
  level: number
  reviewed?: Reviewed
  /** Wortschlüssel → Aufgabe */
  words: Record<string, InferEntry>
}

/**
 * Gültiger Prüfvermerk? Form und Datum; Einzelheiten meldet die Inhaltsprüfung (checkReviewed). Ohne `today` wird
 * nicht geprüft, ob das Datum in der Zukunft liegt – die App soll Inhalte nicht verstecken, nur weil die Uhr eines
 * Geräts falsch geht (die Inhaltsprüfung prüft das beim Einchecken).
 */
export function isReviewed(r: unknown, today?: string): r is Reviewed {
  if (!r || typeof r !== 'object') return false
  const { by, date } = r as { by?: unknown; date?: unknown }
  if (typeof by !== 'string' || !by.trim() || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(`${date}T00:00:00Z`)
  return !isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date) && (today === undefined || date <= today)
}

/** Lektion im Pfad, mit Stufe, Einheit und Position */
export interface PathLesson extends Lesson {
  level: number
  unitId: string
  unitTitle: string
  /** Nummer der Einheit innerhalb der Stufe (ab 1) */
  unitNumber: number
  /** Symbol der Einheit (Unit.icon) */
  unitIcon?: string
  /** was man in der Einheit lernt (Unit.goal) */
  unitGoal?: string
  /** Teil der Stufe (Unit.teil); ein Test in Teil 1 ist der Zwischentest */
  teil?: 1 | 2
  /**
   * Nummer der Lektion innerhalb der Stufe (ab 1). Gezählt werden nur Lektionen mit neuem Stoff (kind „neu“), denn nur
   * sie heißen in der App „Lektion …“; Test und Abschlusstest tragen die Nummer der Lektion davor und zeigen sie nicht.
   */
  number: number
  /** Position im gesamten Pfad (ab 0) */
  index: number
}

/** Einheit im Pfad mit ihren Lektionen */
export interface PathUnit {
  level: number
  id: string
  title: string
  /** Nummer der Einheit innerhalb der Stufe (ab 1) */
  number: number
  /** Teil der Stufe (Unit.teil) */
  teil?: 1 | 2
  lessons: PathLesson[]
}

/**
 * Training, Geschichte, Gespräch oder Podcast im Pfad, mit Stufe, Einheit und Stelle zwischen den Lektionen; dazu die
 * Zeichen-Knoten, die der Pfad selbst einfügt (zeichenNodes)
 */
export interface PathNodeEntry extends Omit<PathNode, 'kind'> {
  kind: StepNodeKind
  level: number
  unitId: string
  unitTitle: string
  unitNumber: number
  unitIcon?: string
  unitGoal?: string
  teil?: 1 | 2
  /** Lektionen davor im Pfad: Der Knoten steht zwischen path[at - 1] und path[at] */
  at: number
  /**
   * Podcast, bei dem noch nicht jede Zeile eine eigene Aufnahme hat: Er steht wie jeder Knoten im Pfad, man liest ihn
   * aber als Text mit Worthilfen (wie bei „Gerade nicht hören“), bis die Aufnahmen da sind
   */
  unvoiced?: boolean
  /** Zeichen-Knoten: die Wörter, deren Zeichen er schreiben lässt (Schlüssel, aus `write` der Lektionen) */
  write?: string[]
  /** Zeichen-Knoten: die Lektionen, aus denen sie stammen (ids, in Pfad-Reihenfolge) */
  covers?: string[]
  /** freiwillig (Aussprache): sperrt nichts, ist nie als Nächstes dran und zählt weder zur Einheit noch zu den XP */
  optional?: boolean
}

/** Schritt im Pfad: Lektion oder weiterer Knoten (an `kind` zu unterscheiden, isNodeStep) */
export type PathStep = PathLesson | PathNodeEntry

export function isNodeStep(step: PathStep): step is PathNodeEntry {
  return step.kind === 'zeichen' || step.kind === 'aussprache' || (NODE_KINDS as readonly string[]).includes(step.kind)
}

/** Symbol, Lernziel und Teil einer Einheit für ihre Schritte im Pfad (nur, was sie hat) */
function unitInfo(unit: Unit): { unitIcon?: string; unitGoal?: string; teil?: 1 | 2 } {
  return {
    ...(unit.icon ? { unitIcon: unit.icon } : {}),
    ...(unit.goal ? { unitGoal: unit.goal } : {}),
    ...(unit.teil ? { teil: unit.teil } : {}),
  }
}

/**
 * Training, Geschichte, Gespräch und Podcast mit gültigem Prüfvermerk, in Pfad-Reihenfolge, mit ihrer Stelle zwischen den
 * Lektionen aus `buildPath`. Knoten hinter dem sichtbaren Teil des Pfads (ab der ersten ungeprüften Lektion) fehlen.
 */
export function buildNodes(files: readonly LessonFile[], path: readonly PathLesson[], today?: string): PathNodeEntry[] {
  const out: PathNodeEntry[] = []
  let at = 0
  for (const file of [...files].sort((a, b) => a.level - b.level)) {
    for (const [u, unit] of file.units.entries()) {
      const info = { level: file.level, unitId: unit.id, unitTitle: unit.title, unitNumber: u + 1, ...unitInfo(unit) }
      for (const entry of unit.lessons) {
        if (!isNode(entry)) {
          if (path[at]?.id !== entry.id) return out
          at++
        } else if (isReviewed(entry.reviewed, today)) out.push({ ...entry, ...info, at })
        // feste Zeichen-Knoten direkt hinter ihrem Eintrag; ihre Wörter setzt zeichenNodes ein
        for (const z of unit.zeichen ?? [])
          if (z.after === entry.id) out.push({ id: z.id, kind: 'zeichen', title: ZEICHEN_TITLE, ...info, at })
      }
    }
  }
  return out
}

/** Lektionen und Knoten in Pfad-Reihenfolge; ein Knoten steht vor der Lektion an seiner Stelle `at` */
export function pathSteps(path: readonly PathLesson[], nodes: readonly PathNodeEntry[]): PathStep[] {
  const steps: PathStep[] = []
  let n = 0
  for (let i = 0; i <= path.length; i++) {
    while (n < nodes.length && nodes[n].at <= i) steps.push(nodes[n++])
    if (i < path.length) steps.push(path[i])
  }
  return steps
}

/**
 * Lektionen, die ein Training übt: die neuen Lektionen derselben Stufe seit dem letzten Training, der letzten
 * Wiederholung oder dem letzten Test davor, in Pfad-Reihenfolge
 */
export function trainingLessons(steps: readonly PathStep[], training: PathNodeEntry): PathLesson[] {
  const out: PathLesson[] = []
  for (let i = steps.findIndex((s) => s.id === training.id) - 1; i >= 0; i--) {
    const s = steps[i]
    if (s.level !== training.level) break
    if (isNodeStep(s)) {
      if (s.kind === 'training') break
      continue
    }
    if (s.kind !== 'neu') break
    out.unshift(s)
  }
  return out
}

const ZEICHEN_TITLE = 'Zeichen schreiben'

/** Zeichen-Knoten: höchstens so viele Wörter und so viele Zeichen zusammen (eine Runde von etwa 5 Minuten) */
export const ZEICHEN_WORDS = 5
export const ZEICHEN_CHARS = 8

/**
 * Ein paar Wörter zum Schreiben aus den Lektionen (Feld `write`): reihum aus jeder Lektion eins, damit jede vorkommt,
 * höchstens ZEICHEN_WORDS Wörter mit zusammen höchstens ZEICHEN_CHARS Zeichen. Ein Wort, das nicht mehr passt, wird
 * übersprungen, ein kürzeres danach kann noch kommen.
 */
export function zeichenWords(lessons: readonly Pick<Lesson, 'write'>[], max = ZEICHEN_WORDS): string[] {
  const lists = lessons.map((l) => l.write ?? [])
  const out: string[] = []
  let chars = 0
  for (let round = 0; out.length < max && lists.some((l) => l.length > round); round++) {
    for (const list of lists) {
      const k = list[round]
      if (k === undefined || out.includes(k) || out.length >= max) continue
      const n = [...k.split('|')[0]].length
      if (chars + n > ZEICHEN_CHARS) continue
      out.push(k)
      chars += n
    }
  }
  return out
}

/**
 * Zeichen schreiben im Pfad: Jede Einheit bekommt hinter jedem Training einen Knoten „zeichen“ mit Wörtern aus den
 * Lektionen seit dem vorigen Training (beim ersten: seit Beginn der Einheit), und zwar erst nach der nächsten Lektion,
 * damit zwei Übungen nicht direkt aufeinanderfolgen; kommt in der Einheit keine Lektion mehr, direkt hinter dem Training.
 * Dazu kommt einer vor dem Test der Einheit mit den Lektionen nach dem letzten Training (ohne Training: mit der ganzen
 * Einheit; ohne Test: hinter ihrer letzten Lektion). So schreibt jede Einheit etwa gleich viel, und `write` jeder Lektion
 * gehört zu genau einem Knoten. Jeder Knoten nimmt ein paar Wörter daraus (zeichenWords); Lektionen ohne Wörter zum
 * Schreiben geben keinen. An derselben Stelle wie andere Knoten kommt er nach ihnen. Nur wenn die nächste Lektion nach
 * dem Training die letzte der Einheit ist, steht der Knoten des Trainings direkt hinter ihr (vor Gespräch und Geschichte),
 * damit er nicht unmittelbar vor dem Knoten am Ende steht; liegt dann gar nichts dazwischen, wird aus beiden einer. Die id
 * leitet sich vom Training oder von der Einheit ab, damit der Lernstand am Knoten hängen bleibt. Eine Einheit mit festen
 * Stellen (Unit.zeichen, buildNodes) bekommt stattdessen genau diese Knoten, mit Wörtern aus fixedZeichen; so kann jede
 * Einheit ihren eigenen Rhythmus haben, auch ohne Training. Gibt alle Knoten in Pfad-Reihenfolge zurück.
 */
export function zeichenNodes(path: readonly PathLesson[], nodes: readonly PathNodeEntry[]): PathNodeEntry[] {
  const added: PathNodeEntry[] = []
  /** Knoten, die an ihrer Stelle vor den Knoten aus lessons.json stehen */
  const early = new Set<PathNodeEntry>()
  /** feste Zeichen-Knoten (Unit.zeichen) mit ihren Wörtern; ohne Wörter fallen sie weg */
  const fixed = new Map<PathNodeEntry, PathNodeEntry | undefined>()
  for (const u of unitStepsOf(pathSteps(path, nodes))) {
    const lessons = u.steps.filter((s): s is PathLesson => s.kind === 'neu')
    const spots = u.steps.filter((s): s is PathNodeEntry => s.kind === 'zeichen' && !s.write)
    if (spots.length) {
      for (const [z, filled] of fixedZeichen(u.steps, lessons, spots)) fixed.set(z, filled)
      continue
    }
    const between = (from: number, until: number) =>
      lessons.filter((l) => {
        const i = u.steps.indexOf(l)
        return i > from && i < until
      })
    const lastLesson = lessons[lessons.length - 1]
    let prev: { training: PathNodeEntry; at: number; covered: PathLesson[]; node: PathNodeEntry } | undefined
    let from = -1
    for (const t of u.steps.filter((s): s is PathNodeEntry => s.kind === 'training')) {
      const until = u.steps.indexOf(t)
      const covered = between(from, until)
      from = until
      const after = path[t.at]
      const next = after && after.kind === 'neu' && after.level === t.level && after.unitId === t.unitId ? after : undefined
      const at = next ? t.at + 1 : t.at
      const node = zeichenNode(t, `${t.id}-zeichen`, at, covered)
      prev = undefined
      if (!node) continue
      added.push(node)
      if (next && next === lastLesson) early.add(node)
      prev = { training: t, at, covered, node }
    }
    const rest = between(from, u.steps.length)
    const last = rest[rest.length - 1]
    if (!last) continue
    const test = u.steps.find((s): s is PathLesson => s.kind === 'wiederholung')
    const at = test ? test.index : last.index + 1
    const others = nodes.some((n) => n.at === at)
    if (prev && prev.at === at && !(early.has(prev.node) && others)) {
      // direkt hintereinander: ein Knoten für beide
      const merged = zeichenNode(prev.training, prev.node.id, at, [...prev.covered, ...rest])!
      added[added.indexOf(prev.node)] = merged
      if (early.delete(prev.node)) early.add(merged)
      continue
    }
    const node = zeichenNode(last, `${u.id}-zeichen`, at, rest)
    if (node) added.push(node)
  }
  // stabil sortiert: an derselben Stelle zuerst die Knoten aus lessons.json (und feste Zeichen-Knoten an ihrem Platz
  // dazwischen), dann die übrigen Zeichen-Knoten (außer early)
  const rank = (n: PathNodeEntry) => (n.kind !== 'zeichen' || fixed.has(n) ? 1 : early.has(n) ? 0 : 2)
  return [...nodes, ...added]
    .sort((a, b) => a.at - b.at || rank(a) - rank(b))
    .flatMap((n) => (fixed.has(n) ? (fixed.get(n) ?? []) : [n]))
}

/**
 * Wörter für die festen Zeichen-Knoten einer Einheit: der Reihe nach, jeder höchstens ZEICHEN_WORDS und etwa gleich viele
 * (die noch offenen Wörter der Einheit geteilt durch die noch offenen Knoten), nur aus Lektionen vor ihm und ohne Wörter,
 * die ein Knoten davor schon hat. `covers` nennt die Lektionen, aus denen seine Wörter stammen.
 */
function fixedZeichen(
  steps: readonly PathStep[],
  lessons: readonly PathLesson[],
  spots: readonly PathNodeEntry[],
): Map<PathNodeEntry, PathNodeEntry | undefined> {
  const out = new Map<PathNodeEntry, PathNodeEntry | undefined>()
  const used = new Set<string>()
  const all = new Set(lessons.flatMap((l) => l.write ?? []))
  spots.forEach((z, i) => {
    const before = lessons.filter((l) => steps.indexOf(l) < steps.indexOf(z))
    const open = before.map((l) => ({ id: l.id, write: (l.write ?? []).filter((k) => !used.has(k)) }))
    const max = Math.min(ZEICHEN_WORDS, Math.ceil((all.size - used.size) / (spots.length - i)))
    const write = zeichenWords(open, max)
    for (const k of write) used.add(k)
    const covers = open.filter((l) => l.write.some((k) => write.includes(k))).map((l) => l.id)
    out.set(z, write.length ? { ...z, write, covers } : undefined)
  })
  return out
}

/** Zeichen-Knoten an der Stelle `at` mit Wörtern aus `lessons`, Stufe und Einheit wie `like`; ohne Wörter keiner */
function zeichenNode(like: PathStep, id: string, at: number, lessons: readonly PathLesson[]): PathNodeEntry | undefined {
  const write = zeichenWords(lessons)
  if (!write.length) return undefined
  const { level, unitId, unitTitle, unitNumber, unitIcon, unitGoal } = like
  return {
    id,
    kind: 'zeichen',
    title: ZEICHEN_TITLE,
    level,
    unitId,
    unitTitle,
    unitNumber,
    ...(unitIcon ? { unitIcon } : {}),
    ...(unitGoal ? { unitGoal } : {}),
    at,
    write,
    covers: lessons.map((l) => l.id),
  }
}

/**
 * Knoten ohne die Zeichen-Knoten: für den Pfad, wenn „Zeichen schreiben im Lernpfad“ aus ist. Sie sperren dann nichts,
 * zählen nicht zur Einheit und nicht zu den XP der Stufe; was man darin schon geschafft hat, bleibt gespeichert.
 */
export function withoutWriting(nodes: readonly PathNodeEntry[]): PathNodeEntry[] {
  return nodes.filter((n) => n.kind !== 'zeichen')
}

/**
 * Podcasts ohne Aufnahme zum Lesen (`unvoiced`): Zum Hören ist ein Podcast erst, wenn jede seiner Zeilen eine eigene
 * Aufnahme hat (`voiced`, Audiodatenbank); bis dahin liest man ihn als Text. Alle anderen Knoten bleiben, wie sie sind.
 */
export function markUnvoicedPodcasts(nodes: readonly PathNodeEntry[], voiced: ReadonlySet<string>): PathNodeEntry[] {
  return nodes.map((n) => (n.kind === 'podcast' && !voiced.has(n.id) ? { ...n, unvoiced: true } : n))
}

/** Hat jede Zeile des Texts eine eigene Aufnahme? Ein Text ohne Zeilen hat keine */
export function allLinesVoiced(text: Pick<ReadingText, 'lines'>, hasAudio: (line: TextLine) => boolean): boolean {
  return text.lines.length > 0 && text.lines.every(hasAudio)
}

/** id des Knotens „Aussprache“ vor Lektion 1 von HSK 1 */
export const AUSSPRACHE_ID = 'h1-aussprache'

/**
 * Freiwilliger Startknoten „Aussprache“: steht vor der ersten Lektion von HSK 1 und öffnet eine kurze Erklärkarte zu
 * Pinyin und Tönen (content/aussprache.json, views/Aussprache.svelte), die auf „Pinyin lernen“ und „Töne“ unter „Üben“
 * verweist. Er sperrt nichts (optional), ist nie „Als Nächstes“ dran und bringt keine XP; gelesen gilt er als
 * geschafft. Ohne HSK-1-Lektion im Pfad bleiben die Knoten, wie sie sind.
 */
export function withAussprache(path: readonly PathLesson[], nodes: readonly PathNodeEntry[]): PathNodeEntry[] {
  const first = path.find((l) => l.level === 1)
  if (!first) return [...nodes]
  const { level, unitId, unitTitle, unitNumber, unitIcon, unitGoal } = first
  const node: PathNodeEntry = {
    id: AUSSPRACHE_ID,
    kind: 'aussprache',
    title: 'Aussprache',
    level,
    unitId,
    unitTitle,
    unitNumber,
    ...(unitIcon ? { unitIcon } : {}),
    ...(unitGoal ? { unitGoal } : {}),
    at: first.index,
    optional: true,
  }
  // vor allen anderen Knoten an dieser Stelle
  const i = nodes.findIndex((n) => n.at >= first.index)
  return i < 0 ? [...nodes, node] : [...nodes.slice(0, i), node, ...nodes.slice(i)]
}

/** Welche Lektionen etwa ein Training übt: „Lektion 7“, „Lektion 4 und 5“, „Lektion 1 bis 3“ (leer: „“) */
export function lessonRange(lessons: readonly Pick<PathLesson, 'number'>[]): string {
  const first = lessons[0]
  const last = lessons[lessons.length - 1]
  if (!first || !last) return ''
  if (lessons.length === 1) return `Lektion ${first.number}`
  return `Lektion ${first.number} ${lessons.length === 2 ? 'und' : 'bis'} ${last.number}`
}

/**
 * Adresse eines Schritts in der App: Lektion und Training laufen als Übungsrunde (#/lektion), Geschichte und Gespräch
 * haben ihre eigene Seite zum Lesen (#/geschichte, #/gespraech), der Abschlusstest seine Prüfungsseite (#/pruefung),
 * ein Zeichen-Knoten eine Runde unter „Zeichen üben“ (#/zeichen/pfad), der Knoten „Aussprache“ seine Erklärkarte
 * (#/aussprache)
 */
export function stepPath(step: Pick<PathStep, 'id' | 'kind'>): string {
  const page =
    step.kind === 'geschichte' || step.kind === 'gespraech' || step.kind === 'podcast'
      ? step.kind
      : step.kind === 'test'
        ? 'pruefung'
        : step.kind === 'zeichen'
          ? 'zeichen/pfad'
          : 'lektion'
  if (step.kind === 'aussprache') return '/aussprache'
  return `/${page}?id=${encodeURIComponent(step.id)}`
}

/** Einheit im Pfad mit ihren Lektionen und Knoten */
export interface PathUnitSteps {
  level: number
  id: string
  title: string
  number: number
  icon?: string
  goal?: string
  /** Teil der Stufe (Unit.teil) */
  teil?: 1 | 2
  steps: PathStep[]
}

/** Die Einheiten des Pfads mit Lektionen und Knoten in Pfad-Reihenfolge */
export function unitStepsOf(steps: readonly PathStep[]): PathUnitSteps[] {
  const units: PathUnitSteps[] = []
  for (const s of steps) {
    const last = units[units.length - 1]
    if (last && last.level === s.level && last.id === s.unitId) last.steps.push(s)
    else
      units.push({
        level: s.level,
        id: s.unitId,
        title: s.unitTitle,
        number: s.unitNumber,
        ...(s.unitIcon ? { icon: s.unitIcon } : {}),
        ...(s.unitGoal ? { goal: s.unitGoal } : {}),
        ...(s.teil ? { teil: s.teil } : {}),
        steps: [s],
      })
  }
  return units
}

/**
 * Einheiten einer Stufe nach ihren Teilen (ab HSK 5, Unit.teil), in Pfad-Reihenfolge: je Teil seine Einheiten. Eine Stufe
 * ohne Teile ergibt eine Gruppe ohne `teil`.
 */
export function byTeil<T extends { teil?: 1 | 2 }>(units: readonly T[]): { teil?: 1 | 2; units: T[] }[] {
  const groups: { teil?: 1 | 2; units: T[] }[] = []
  for (const u of units) {
    const last = groups[groups.length - 1]
    if (last && last.teil === u.teil) last.units.push(u)
    else groups.push({ ...(u.teil ? { teil: u.teil } : {}), units: [u] })
  }
  return groups
}

/** Die Einheiten des Pfads in Pfad-Reihenfolge, je mit ihren Lektionen */
export function unitsOf(path: readonly PathLesson[]): PathUnit[] {
  const units: PathUnit[] = []
  for (const l of path) {
    const last = units[units.length - 1]
    if (last && last.level === l.level && last.id === l.unitId) last.lessons.push(l)
    else units.push({ level: l.level, id: l.unitId, title: l.unitTitle, number: l.unitNumber, ...(l.teil ? { teil: l.teil } : {}), lessons: [l] })
  }
  return units
}

/**
 * Art eines Einschubs aus grammar.json: Ein Titel „Kultur: …“ ist ein Kultur-Einschub (etwa zu chinesischen Namen),
 * „Gegenüberstellung: …“ eine Gegenüberstellung (isContrastCard), alles andere Grammatik. Die App zeigt die Art als
 * Überschrift und den Titel ohne Vorsilbe.
 */
export function insertKind(title: string): { label: InsertLabel; title: string } {
  const m = title.match(/^(Kultur|Gegenüberstellung):\s*(\S.*)$/s)
  return m ? { label: m[1] as InsertLabel, title: m[2] } : { label: 'Grammatik', title }
}

/** Art eines Einschubs aus grammar.json: Grammatikregel, Kultur-Einschub oder Gegenüberstellung (Contrast) */
export type InsertLabel = 'Grammatik' | 'Kultur' | 'Gegenüberstellung'

/**
 * Gegenüberstellung: Karte mit ähnlichen Sätzen nebeneinander (Titel „Gegenüberstellung: …“, Feld `contrast`). Sie
 * zählt nicht als neue Regel des Teils, hat keine eigenen Lernsätze (`examples` leer), danach kommen ihre Übungen
 * „Welcher Satz passt?“ und „Umformen“ (lib/lesson/contrast.ts).
 */
export function isContrastCard(point: Pick<GrammarPoint, 'contrast'>): point is GrammarPoint & { contrast: Contrast } {
  return !!point.contrast
}

/**
 * Kultur-Karte zum Lesen: ein Kultur-Einschub ohne Beispielsätze (`examples` leer). Die Lektion zeigt sie an ihrer Stelle
 * im Teil, danach wird nichts dazu gebaut und nichts abgefragt. Sie zählt nicht als neue Regel des Teils und hat keine
 * Runde unter „Üben“ → Grammatik; nachlesen lässt sie sich dort und im Lehrplan.
 */
export function isReadingCard(point: Pick<GrammarPoint, 'title' | 'examples'>): boolean {
  return insertKind(point.title).label === 'Kultur' && !point.examples.length
}

/** Alle neuen Wörter einer Lektion (oder eines Teils): HSK-Wörter und Zusatzwörter */
export function newWordsOf(lesson: { readonly words: readonly string[]; readonly extra?: readonly string[] }): string[] {
  return [...lesson.words, ...(lesson.extra ?? [])]
}

/**
 * Lektionen, aus denen die Sätze eines Teils stammen (Test einer Einheit: Teil 1 fragt h2-l01 und h2-l02 ab), in der
 * Reihenfolge ihres ersten Auftretens; abgelesen an den IDs der Sätze (h2-l01-s07, Abwandlungen h2-l01-s07-v1)
 */
export function lessonsOfPart(part: Partial<Pick<Part, 'sentences' | 'practice' | 'review'>>): string[] {
  const out: string[] = []
  for (const id of [...(part.sentences ?? []), ...(part.practice ?? []), ...(part.review ?? [])]) {
    const m = /^(h\d+-l\d+)-/.exec(id)
    if (m && !out.includes(m[1])) out.push(m[1])
  }
  return out
}

/** Zahl der Teile einer Lektion (ohne `parts`: 1) */
export function partCount(lesson: Pick<Lesson, 'parts'>): number {
  return lesson.parts?.length || 1
}

/**
 * Die Teile einer Lektion mit allen Listen (fehlende leer). Ohne `parts` ist die ganze Lektion ein Teil. Jede
 * Lückenübung kommt in den ersten Teil, der ihren Satz enthält (sentences, practice oder review).
 */
export function partsOf(lesson: Pick<Lesson, (typeof PART_LISTS)[number] | 'drills' | 'parts'>): Part[] {
  const source: readonly LessonPart[] = lesson.parts?.length ? lesson.parts : [lesson]
  const parts: Part[] = source.map((p) => ({
    words: p.words ?? [],
    extra: p.extra ?? [],
    grammar: p.grammar ?? [],
    sentences: p.sentences ?? [],
    practice: p.practice ?? [],
    review: p.review ?? [],
    variants: p.variants ?? [],
    fresh: p.fresh ?? [],
    drills: [],
  }))
  for (const d of lesson.drills ?? []) {
    parts.find((p) => p.sentences.includes(d.s) || p.practice.includes(d.s) || p.review.includes(d.s))?.drills.push(d)
  }
  return parts
}

/** Alle Sätze, die eine Lektion einführt (Abwandlungen nicht: variantIndex) */
export function introducedSentencesOf(lesson: Pick<Lesson, 'sentences' | 'practice'>): string[] {
  return [...lesson.sentences, ...lesson.practice]
}

/** Abwandlung im Pfad: ihre Satz-ID und wo sie steht (Lektion im Pfad, Teil ab 0) */
export interface VariantRef {
  id: string
  lesson: number
  part: number
}

/**
 * Abwandlungen je Satz (`of`), in Pfad-Reihenfolge: für jeden Lern- und Übungssatz, wo seine Abwandlungen stehen.
 * Beim Wiederholen wechseln sie sich mit ihm ab, aber nur die, deren Teil man schon erreicht hat (variantsReached).
 */
export function variantIndex(path: readonly PathLesson[], sentence: (id: string) => Sentence | undefined): Map<string, VariantRef[]> {
  const out = new Map<string, VariantRef[]>()
  for (const lesson of path)
    partsOf(lesson).forEach((p, part) => {
      for (const id of p.variants) {
        const base = sentence(id)?.of
        if (base) out.set(base, [...(out.get(base) ?? []), { id, lesson: lesson.index, part }])
      }
    })
  return out
}

/** Abwandlungen, die man bis zum Teil `part` der Lektion an Stelle `lesson` erreicht hat (einschließlich) */
export function variantsReached(refs: readonly VariantRef[] | undefined, lesson: number, part = Infinity): string[] {
  return (refs ?? []).filter((r) => r.lesson < lesson || (r.lesson === lesson && r.part <= part)).map((r) => r.id)
}

/** So viele Stellvertreter merkt sich kinIndex je Satz höchstens (bunte Sätze zuerst, dann andere Lektionen, die nächsten zuerst) */
export const KIN_MAX = 24

/**
 * Stellvertreter je Lern- und Übungssatz, in Pfad-Reihenfolge: andere gelernte Sätze, die beim Wiederholen an seine
 * Stelle treten können und dann für ihn zählen (setup.ts, variantRotation). So kommt beim Wiederholen nicht immer
 * derselbe Satz, sondern dasselbe Lernziel in anderen Sätzen. Steht der Satz für eine Grammatikregel (sentencesByGrammar),
 * sind es die anderen Sätze dieser Regel (ihre Lern- und Beispielsätze, `practiceOf`); sonst die Lern-, Übungs- und
 * bunten Sätze (`fresh`), die eines seiner Lernwörter enthalten (neue Wörter seiner Lektion, ohne Namen). Abwandlungen
 * gehören nicht dazu (variantIndex), Sätze ohne Lernwort haben keine.
 */
export function kinIndex(
  path: readonly PathLesson[],
  sentence: (id: string) => Sentence | undefined,
  examplesOf: (grammarId: string) => readonly string[] | undefined,
  practiceOf: (grammarId: string) => readonly string[] | undefined = () => undefined,
  isName: (key: string) => boolean = () => false,
): Map<string, VariantRef[]> {
  /** wo ein Lern-, Übungs- oder bunter Satz zuerst steht */
  const at = new Map<string, VariantRef>()
  const fresh = new Set<string>()
  for (const lesson of path)
    partsOf(lesson).forEach((p, part) => {
      for (const id of [...p.sentences, ...p.practice, ...p.fresh]) if (!at.has(id)) at.set(id, { id, lesson: lesson.index, part })
      p.fresh.forEach((id) => fresh.add(id))
    })
  const byWord = new Map<string, string[]>()
  for (const id of at.keys()) for (const k of new Set(sentence(id)?.words ?? [])) byWord.set(k, [...(byWord.get(k) ?? []), id])
  /** Regel je Satz und Sätze je Regel */
  const ruleOf = new Map<string, string>()
  const members = new Map<string, Set<string>>()
  for (const lesson of path) {
    if (lesson.kind !== 'neu') continue
    for (const g of sentencesByGrammar(lesson, examplesOf).groups) {
      const set = members.get(g.grammar) ?? new Set<string>()
      for (const id of [...g.sentences, ...(examplesOf(g.grammar) ?? []), ...(practiceOf(g.grammar) ?? [])]) set.add(id)
      members.set(g.grammar, set)
      for (const id of g.sentences) ruleOf.set(id, g.grammar)
    }
  }
  const out = new Map<string, VariantRef[]>()
  for (const lesson of path) {
    if (lesson.kind !== 'neu') continue
    const learnWords = new Set(newWordsOf(lesson).filter((k) => !isName(k)))
    for (const id of introducedSentencesOf(lesson)) {
      const rule = ruleOf.get(id)
      let ids: Iterable<string>
      if (rule) ids = members.get(rule) ?? []
      else {
        const learn = (sentence(id)?.words ?? []).filter((k) => learnWords.has(k))
        ids = new Set(learn.flatMap((k) => byWord.get(k) ?? []))
      }
      const refs = [...ids].filter((x) => x !== id && at.has(x) && !sentence(x)?.of).map((x) => at.get(x)!)
      const order = (r: VariantRef) => r.lesson * 1000 + r.part
      // bunte Sätze zuerst, dann Sätze anderer Lektionen (die nächsten danach zuerst), zuletzt die eigene Lektion
      const rank = (r: VariantRef) => (fresh.has(r.id) ? 0 : r.lesson > lesson.index ? 1 : r.lesson < lesson.index ? 2 : 3)
      const dist = (r: VariantRef) => Math.abs(r.lesson - lesson.index)
      refs.sort((a, b) => rank(a) - rank(b) || dist(a) - dist(b) || order(a) - order(b))
      const kept = refs.slice(0, KIN_MAX).sort((a, b) => order(a) - order(b))
      if (kept.length) out.set(id, kept)
    }
  }
  return out
}

/** Mindestzahl eigener Lernsätze je Grammatikpunkt einer Lektion (geprüft in scripts/content/course-rules.ts) */
export const GRAMMAR_OWN_SENTENCES_MIN = 2

/**
 * So viele Wörter braucht ein Satz, damit man ihn aus Bausteinen bauen kann: Ein Wort allein ist kein Satz, ein einzelner
 * Baustein nichts zu bauen. Lernsätze brauchen mindestens so viele (scripts/content/part-rules.ts).
 */
export const BUILD_WORDS_MIN = 2

export interface GrammarGroup {
  grammar: string
  sentences: string[]
}

/**
 * Lernsätze einer Lektion je Grammatikpunkt, damit nach jeder Erklärung gleich Sätze mit genau dieser Regel kommen.
 * Ein Lernsatz gehört zum letzten Grammatikpunkt der Lektion, unter dessen Beispielen (`examples`) er steht; so wird
 * keine Regel gebaut, bevor sie erklärt ist. Gruppen in der Reihenfolge von `lesson.grammar`, Sätze in der
 * Reihenfolge von `lesson.sentences`. Lernsätze, die zu keinem Grammatikpunkt gehören, stehen in `rest`.
 */
export function sentencesByGrammar(
  lesson: Pick<Lesson, 'grammar' | 'sentences'>,
  examplesOf: (grammarId: string) => readonly string[] | undefined,
): { groups: GrammarGroup[]; rest: string[] } {
  const own = new Set(lesson.sentences)
  const owner = new Map<string, string>()
  for (const g of lesson.grammar) for (const id of examplesOf(g) ?? []) if (own.has(id)) owner.set(id, g)
  return {
    groups: lesson.grammar.map((g) => ({ grammar: g, sentences: lesson.sentences.filter((id) => owner.get(id) === g) })),
    rest: lesson.sentences.filter((id) => !owner.has(id)),
  }
}

/**
 * Lektionen aller Stufen in Pfad-Reihenfolge (Stufe, dann Reihenfolge in der Datei). Sichtbar ist nur der Anfang
 * bis vor die erste Lektion ohne gültigen Prüfvermerk: Spätere Lektionen bauen auf den früheren auf (Wörter,
 * Sätze), eine ungeprüfte Lücke würde sie unbrauchbar machen.
 */
export function buildPath(files: readonly LessonFile[], today?: string): PathLesson[] {
  const out: PathLesson[] = []
  const sorted = [...files].sort((a, b) => a.level - b.level)
  for (const file of sorted) {
    let number = 0
    for (const [u, unit] of file.units.entries()) {
      for (const lesson of unit.lessons) {
        // Training, Geschichte, Gespräch und Podcast: buildNodes
        if (isNode(lesson)) continue
        if (!isReviewed(lesson.reviewed, today)) return out
        if (lesson.kind === 'neu') number++
        out.push({
          ...lesson,
          level: file.level,
          unitId: unit.id,
          unitTitle: unit.title,
          unitNumber: u + 1,
          ...unitInfo(unit),
          number,
          index: out.length,
        })
      }
    }
  }
  return out
}

/** Wörter, die vor einer Lektion schon gelernt sind (alle neuen Wörter der Lektionen davor) */
export function knownBefore(path: readonly PathLesson[], index: number): Set<string> {
  const known = new Set<string>()
  for (const l of path.slice(0, index)) for (const k of newWordsOf(l)) known.add(k)
  return known
}

/** Sätze, die vor einer Lektion schon eingeführt sind */
export function sentencesBefore(path: readonly PathLesson[], index: number): string[] {
  return path.slice(0, index).flatMap(introducedSentencesOf)
}
