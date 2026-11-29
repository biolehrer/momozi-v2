/// <reference types="svelte" />
/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_VERSION__: string
/** Zeitpunkt des Builds (ISO) */
declare const __BUILD_TIME__: string
/** Commit des Builds (kurz), leer außerhalb des CI */
declare const __BUILD_COMMIT__: string

interface ImportMetaEnv {
  /** Basisadresse der Audiodatenbank (mit / am Ende); Standard: https://biolehrer.github.io/momozi-audio/ */
  readonly VITE_AUDIO_BASE?: string
  /** vorläufige Aussprache aus Momozì (mit / am Ende, leer = aus); Standard: die Momozì-Seite */
  readonly VITE_PROVISIONAL_AUDIO_BASE?: string
}
