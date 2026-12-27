// mit Endung, damit auch Node (scripts/check-content.ts) die Datei direkt laden kann
import { normalizeNumeric } from './pinyin/pinyin.ts'
import type { PinyinMode } from './pinyin/pinyin-mode.ts'
import type { TextSize } from './text-size.ts'
import type { WordVoice } from './audio/audio-voice.ts'
import type { KeyboardLayout } from './lesson/ime.ts'
import type { PodcastRate } from './audio/time-stretch.ts'

/**
 * Ein Wort – gleiche Form wie in Momozi, damit sich „Zeichen üben“ (Tab „Üben“) später ohne Umbau übernehmen lässt.
 * Felder: s = vereinfachte Zeichen, n = Pinyin in Zahlenschreibweise ("ni3 hao3"), m = deutsche Kurzbedeutung,
 * x = weitere Bedeutungen (Gruppen durch " / "), h = 1: weitere Bedeutungen von Hand nach Alltagsgebrauch sortiert,
 * a = weitere richtige Lesungen.
 */
export interface Word {
  s: string
  n: string
  m: string
  x?: string
  h?: 1
  a?: string[]
}

/** Eindeutiger Schlüssel eines Wortes (wie in Momozi) */
export function wordKey(w: Pick<Word, 's' | 'n'>): string {
  return `${w.s}|${w.n ? normalizeNumeric(w.n) : ''}`
}

/** Eine HSK-Wortliste aus public/data/words/ – Bedeutungen von Hand geprüft */
export interface WordList {
  id: string
  name: string
  level: number
  verified: true
  words: Word[]
}

export interface WordListInfo {
  id: string
  name: string
  level: number
  count: number
}

/**
 * Eintrag aus public/data/dict.json: [Zeichen, Pinyin, Bedeutung].
 * Direkt aus HanDeDict übernommen, NICHT von Hand geprüft und nicht nach Gebrauch gewichtet.
 * In der Oberfläche immer als „Wörterbuch (ungeprüft)“ kennzeichnen.
 */
export type DictEntry = [s: string, n: string, m: string]

export type Theme = 'auto' | 'light' | 'dark'

export interface Settings {
  theme: Theme
  /** Aussprache automatisch abspielen */
  autoplay: boolean
  /**
   * Stimme der Aussprache: Frauenstimme (Hauptstimme der Audiodatenbank) oder Männerstimme, wenn die Datenbank sie
   * anbietet (lib/audio/audio-voice.ts). Gilt für Wörter, Lernsätze und die Silbentabelle, soweit die Datenbank sie in dieser
   * Stimme hat; Zeilen in Gesprächen und Podcasts behalten die Stimmen ihrer Rollen.
   */
  voice: WordVoice
  /** Pinyin nach Ton einfärben */
  toneColors: boolean
  /**
   * Pinyin über den Zeichen in Übungen, Geschichten und Gesprächen (lib/pinyin/pinyin-mode.ts): immer, automatisch (nicht über
   * sicheren Wörtern) oder aus. Neue Wörter und die Lösung nach einer Antwort zeigen es immer.
   */
  pinyin: PinyinMode
  /** Schriftgröße: Grundschrift in px, eine der Stufen aus lib/text-size.ts (Standard 17) */
  textSize: TextSize
  /** kurz vibrieren bei Antworten und beim Antippen von Bausteinen (lib/haptics.ts; nur wo das Gerät es kann) */
  haptics: boolean
  /** kurzer Klang bei richtigen und falschen Antworten (lib/cues.ts; nur, wenn die Aussprache von selbst spielt) */
  cueSounds: boolean
  /** neue Wörter: die Zeichen schreiben sich auf der Karte „Neues Wort“ einmal selbst (components/lesson/IntroHanzi.svelte) */
  strokeIntro: boolean
  /**
   * Zeichen-Knoten („Zeichen schreiben“) im Lernpfad. Aus: Der Pfad läuft ohne sie (course.svelte.ts, withoutWriting in
   * lib/content.ts), etwa für alle, die vor allem sprechen und hören lernen wollen; „Zeichen üben“ bleibt. Nicht empfohlen.
   */
  zeichenInPath: boolean
  /**
   * „Wiederholen“ mischt die fälligen Schreibkarten aus „Zeichen üben“ mit ein (lib/lesson/writing.ts, mixDueWriting).
   * Umgeschaltet im Fenster, das sich beim Gedrückthalten der Karte „Wiederholen“ öffnet (views/PracticeHub.svelte).
   */
  reviewZeichen: boolean
  /** Tastatur beim Zeichen tippen (components/lesson/TypeWord.svelte): QWERTZ oder QWERTY */
  keyboard: KeyboardLayout
  /** Tempo im Podcast, Tonhöhe bleibt (lib/audio/time-stretch.ts): normal, 0,9 oder 0,75; gewählt im Abspieler */
  podcastRate: PodcastRate
  /** Testmodus: alle Lektionen des Lernpfads freischalten */
  unlockAll: boolean
  /** Testmodus: Momos Hinweise bei jedem Anlass zeigen, nicht nur beim ersten Mal (lib/momo) */
}

/** Lektion im Lernpfad, die mindestens einmal abgeschlossen wurde */
export interface LessonProgress {
  lessonId: string
  /** HSK-Stufe der Lektion – XP zählen je Stufe */
  level: number
  /** XP aus allen Durchgängen */
  xp: number
  /**
   * geschaffte Teile der Lektion, der Reihe nach (content.ts, partsOf). Fehlt bei Einträgen aus der Zeit vor den
   * Teilen; die Lektion gilt dann als ganz geschafft.
   */
  parts?: number
  /** Abschluss aller Teile; fehlt, solange erst ein Teil geschafft ist */
  doneAt?: number
  /** zuletzt ein Teil zum ersten Mal geschafft (keine Wiederholung): Momos Station, progress.ts momoIndex */
  freshAt?: number
  /** letzte Runde */
  lastAt: number
  /** wie viele Runden (Teile und Wiederholungen) */
  count: number
}

/** Eintrag im Lernprotokoll: jede abgeschlossene Lektion, Wiederholung, jeder Einstufungstest und Abschlusstest */
export interface Activity {
  id?: number
  at: number
  kind: 'lektion' | 'wiederholung' | 'einstufung' | 'pruefung' | 'meisterung'
  lessonId?: string
  xp: number
  /** Abfragen beim ersten Versuch richtig / insgesamt */
  correct: number
  total: number
}
