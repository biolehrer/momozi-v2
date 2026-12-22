// Gewählte Stimme der Aussprache (Optionen → Aussprache, Zahnrad in Lektionen): die Hauptstimme der Audiodatenbank
// (Frauenstimme) oder eine Variante, die die Datenbank in `variants` anbietet (bisher „m“, die Männerstimme). Eine
// Variante hat einen eigenen Index (etwa index-m.json) mit denselben Schlüsseln wie index.json; die App lädt ihn nur,
// wenn die Variante gewählt ist. Ihr `scope` nennt, was sie abdeckt: Wörter, dazu Lernsätze und die Silben der
// Silbentabelle, sobald die Datenbank sie in dieser Stimme hat. Was die Variante nicht abdeckt, darin fehlt oder (bei
// Sätzen) nicht mehr zum Satz passt, spricht die Hauptstimme. Zeilen mit Sprecher (Gespräche, Podcasts) behalten immer
// die Stimmen ihrer Rollen.
// Reine Rechenlogik ohne Svelte-Zustand und ohne Browser-Abhängigkeiten (types.ts nutzt WordVoice auch in den Skripten);
// angewandt in audio.svelte.ts.

/** gewählte Stimme: „f“ Hauptstimme (Frau), „m“ Männerstimme (der Name stammt aus der Zeit, als sie nur für Wörter galt) */
export type WordVoice = 'f' | 'm'

/** gespeicherte Einstellung lesen: Unbekanntes gilt als Hauptstimme */
export function wordVoiceOf(v: unknown): WordVoice {
  return v === 'm' ? 'm' : 'f'
}

/** Eintrag in `variants` von index.json */
export interface VoiceVariant {
  /** Index der Variante, relativ zur Datenbank („index-m.json“) */
  index: string
  /** Stimme der Variante (Schlüssel in `voices`) */
  voice: string
  /** Stand des Index der Variante */
  version: string
  /**
   * was die Variante abdeckt, Bereiche (VariantArea) durch Komma oder Leerzeichen getrennt („words sentences“); ohne
   * Angabe nur Wörter
   */
  scope?: string
}

/** Bereiche, die eine Variante abdecken kann: Wörter, Sätze (Satz-IDs wie in index.json) und Silben der Silbentabelle */
export type VariantArea = 'words' | 'sentences' | 'syllables'

/** Stimme mit Modell und Lizenz (wie `Voice` in audio.svelte.ts) */
export interface VariantVoice {
  name: string
  model: string
  license: string
  url?: string
}

/** Aufnahme eines Wortes (wie `AudioEntry` in audio.svelte.ts): Datei, Ausweichstimme, Dauer in ms */
export interface VariantWord {
  f: string
  v?: string
  d?: number
}

/** Aufnahme eines Satzes (wie `SentenceAudio` in audio.svelte.ts): `p` ist das gesprochene Pinyin, `t` die Wortzeiten */
export interface VariantSentence {
  f: string
  p: string
  d?: number
  t?: [number, number][]
  v?: string
}

/** Aufnahme einer Silbe mit Ton (wie `SyllableAudio` in audio.svelte.ts) */
export interface VariantSyllable extends VariantWord {
  w?: string
  q?: 'ton' | 'silbe' | 'nur_tonmass'
}

/**
 * Hörprobe einer Stimme (`sample` in index.json und im Index einer Variante): ein kurzer Satz, den Optionen →
 * Aussprache beim Umschalten spielt. `zh` und `p` (gesprochenes Pinyin) nennen den Satz für die Durchsicht.
 */
export interface VoiceSample {
  f: string
  d?: number
  zh?: string
  p?: string
}

/** Index einer Variante: Wörter, Sätze und Silben mit denselben Schlüsseln und Einträgen wie in index.json */
export interface VariantIndex {
  version: string
  voice: VariantVoice
  /** Ausweichstimmen einzelner Wörter (`v` im Eintrag) */
  voices?: Record<string, VariantVoice>
  words: Record<string, VariantWord>
  /** Lernsätze in dieser Stimme; gilt nur, wenn `scope` „sentences“ nennt */
  sentences?: Record<string, VariantSentence>
  /** Silben der Silbentabelle in dieser Stimme; gilt nur, wenn `scope` „syllables“ nennt */
  syllables?: Record<string, VariantSyllable>
  /** Hörprobe in dieser Stimme */
  sample?: VoiceSample
}

/** Variante für die gewählte Stimme, wenn die Datenbank sie anbietet und sie Wörter abdeckt */
export function wordVariant(variants: Readonly<Record<string, VoiceVariant>> | undefined, voice: WordVoice): VoiceVariant | undefined {
  if (voice === 'f') return undefined
  const v = variants?.[voice]
  if (!v || typeof v.index !== 'string' || !v.index || /^[a-z]+:|^\/|\.\./i.test(v.index)) return undefined
  return covers(v.scope, 'words') ? v : undefined
}

/** Deckt eine Variante mit diesem `scope` den Bereich ab? Ohne Angabe gilt sie nur für Wörter */
export function covers(scope: string | undefined, area: VariantArea): boolean {
  if (scope === undefined) return area === 'words'
  return scope.split(/[\s,]+/).includes(area)
}

/** Ist der geladene Index der Variante (Datei und Stand) der, den index.json gerade nennt? */
export function variantCurrent(wanted: VoiceVariant, loaded: { file: string; version: string } | null): boolean {
  return !!loaded && loaded.file === wanted.index && loaded.version === wanted.version
}

/** Eintrag eines Wortes oder einer Silbe: aus der Variante, sonst aus der Hauptstimme */
export function pickEntry<E>(key: string, main: Readonly<Record<string, E>> | undefined, variant: Readonly<Record<string, E>> | undefined): E | undefined {
  return variant?.[key] ?? main?.[key]
}

/**
 * Eintrag eines Wortes: wie pickEntry; ein Stück eines getrennt gebrauchten Wortes („下|xia4|下班“, lib/word-forms.ts)
 * hat keine eigene Aufnahme und klingt wie sein Zeichen allein („下|xia4“).
 */
export function pickWordEntry<E>(key: string, main: Readonly<Record<string, E>> | undefined, variant: Readonly<Record<string, E>> | undefined): E | undefined {
  const e = pickEntry(key, main, variant)
  if (e) return e
  const parts = key.split('|')
  return parts.length === 3 ? pickEntry(`${parts[0]}|${parts[1]}`, main, variant) : undefined
}

/**
 * Aufnahme eines Satzes: aus der Variante, solange sie zum Satz passt (`p` = `spoken`), sonst aus der Hauptstimme,
 * ebenso nur passend. Zeilen mit Sprecher (`who`: Gespräche, Podcasts) nehmen nie die Variante, sie behalten die
 * Stimmen ihrer Rollen.
 */
export function pickSentenceEntry<E extends { p: string }>(
  s: { id: string; spoken: string; who?: string },
  main: Readonly<Record<string, E>> | undefined,
  variant: Readonly<Record<string, E>> | undefined,
): E | undefined {
  const v = s.who === undefined ? variant?.[s.id] : undefined
  if (v && v.p === s.spoken) return v
  const m = main?.[s.id]
  return m && m.p === s.spoken ? m : undefined
}

/**
 * Setzt die App einen Satz ohne eigene Aufnahme aus Wort-Aufnahmen zusammen, dann in der gewählten Stimme, wenn die
 * Variante alle seine Wörter hat (`variantWords`: ihre Wörter, nur wenn sie gewählt ist); sonst ganz in der
 * Hauptstimme, damit ein Satz nie zwei Stimmen mischt. Zeilen mit Sprecher bleiben bei der Hauptstimme.
 */
export function composeInVariant(s: { words: readonly string[]; who?: string }, variantWords: Readonly<Record<string, unknown>> | undefined): boolean {
  return !!variantWords && s.who === undefined && s.words.length > 0 && s.words.every((k) => !!variantWords[k])
}

/**
 * Hörprobe der gewählten Stimme, immer aus deren eigenem Index (`variant`: der geladene Index der Variante, die gewählt
 * ist). Die Probe einer anderen Stimme kommt nie, sonst hörte man beim Umschalten die falsche; ohne Probe spielt die
 * Seite ein Wort in der gewählten Stimme.
 */
export function sampleOf(
  voice: WordVoice,
  main: { sample?: VoiceSample } | null | undefined,
  variant: { sample?: VoiceSample } | null | undefined,
): VoiceSample | undefined {
  const s = voice === 'f' ? main?.sample : variant?.sample
  return s && typeof s.f === 'string' && s.f ? s : undefined
}

/**
 * Stand, zu dem der Speicher aufgeräumt ist (audio-cache.ts): der Hauptindex und, solange eine Variante gewählt ist,
 * deren Index. Mit der Hauptstimme bleibt es beim Stand des Hauptindex allein, wie vor den Varianten.
 */
export function pruneStamp(mainVersion: string, variant?: { file: string; version: string }): string {
  return variant ? `${mainVersion}|${variant.file}@${variant.version}` : mainVersion
}
