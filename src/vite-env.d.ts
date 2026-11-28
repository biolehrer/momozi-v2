/// <reference types="svelte" />
/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_VERSION__: string

interface ImportMetaEnv {
  /** Basisadresse der Audiodatenbank (mit / am Ende); Standard: ./audio/ auf derselben Seite */
  readonly VITE_AUDIO_BASE?: string
}
