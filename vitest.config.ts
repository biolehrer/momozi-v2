import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  // svelte(): Dateien mit Runes (*.svelte.ts) lassen sich so direkt testen
  plugins: [svelte()],
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'sync-worker/**/*.test.ts'],
    // feste Zeitzone, damit Tageswechsel und Zeitumstellung überall gleich getestet werden
    env: { TZ: 'Europe/Berlin' },
  },
})
