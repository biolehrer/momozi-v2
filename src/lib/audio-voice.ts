// Stimme der einzelnen Wörter (Optionen → Aussprache, Zahnrad in Lektionen): die Hauptstimme der Audiodatenbank
// (Frauenstimme) oder eine Variante, die die Datenbank in `variants` anbietet (bisher „m“, die Männerstimme). Eine
// Variante hat einen eigenen Index (etwa index-m.json) mit denselben Wortschlüsseln wie index.json; die App lädt ihn nur,
// wenn die Variante gewählt ist. Fehlt ein Wort in der Variante, spricht die Hauptstimme. Sätze, Gespräche und die
// Silbentabelle behalten ihre Stimmen, ebenso Sätze, die die App vorläufig aus Wörtern zusammensetzt.
// Reine Rechenlogik ohne Svelte-Zustand und ohne Browser-Abhängigkeiten (types.ts nutzt WordVoice auch in den Skripten);
// angewandt in audio.svelte.ts.

/** Stimme der Wörter: „f“ Hauptstimme (Frau), „m“ Männerstimme */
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
  /** was die Variante abdeckt, bisher nur „words“ */
  scope?: string
}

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

/** Index einer Variante: Wörter mit denselben Schlüsseln und Einträgen wie in index.json */
export interface VariantIndex {
  version: string
  voice: VariantVoice
  /** Ausweichstimmen einzelner Wörter (`v` im Eintrag) */
  voices?: Record<string, VariantVoice>
  words: Record<string, VariantWord>
  /** Hörprobe in dieser Stimme */
  sample?: VoiceSample
}

/** Variante für die gewählte Stimme, wenn die Datenbank sie anbietet und sie Wörter abdeckt */
export function wordVariant(variants: Readonly<Record<string, VoiceVariant>> | undefined, voice: WordVoice): VoiceVariant | undefined {
  if (voice === 'f') return undefined
  const v = variants?.[voice]
  if (!v || typeof v.index !== 'string' || !v.index || /^[a-z]+:|^\/|\.\./i.test(v.index)) return undefined
  return coversWords(v.scope) ? v : undefined
}

/** `scope` nennt die Bereiche durch Komma oder Leerzeichen getrennt; ohne Angabe gilt die Variante für Wörter */
function coversWords(scope: string | undefined): boolean {
  if (scope === undefined) return true
  return scope.split(/[\s,]+/).includes('words')
}

/** Ist der geladene Index der Variante (Datei und Stand) der, den index.json gerade nennt? */
export function variantCurrent(wanted: VoiceVariant, loaded: { file: string; version: string } | null): boolean {
  return !!loaded && loaded.file === wanted.index && loaded.version === wanted.version
}

/** Eintrag eines Wortes: aus der Variante, sonst aus der Hauptstimme */
export function pickWordEntry<E>(key: string, main: Readonly<Record<string, E>> | undefined, variant: Readonly<Record<string, E>> | undefined): E | undefined {
  return variant?.[key] ?? main?.[key]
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
