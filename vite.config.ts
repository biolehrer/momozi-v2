import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'node:fs'

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')) as { version: string }

export default defineConfig({
  // relative Pfade: funktioniert unter https://<name>.github.io/<repo>/ unabhängig vom Repo-Namen
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    // Stand des Builds (Optionen → Über), damit man sieht, ob die neueste Fassung läuft; im CI mit Commit
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __BUILD_COMMIT__: JSON.stringify((process.env.GITHUB_SHA ?? '').slice(0, 7)),
  },
  plugins: [
    svelte(),
    // Offline-Modus: Service Worker (Workbox), gleiche Aufteilung wie in Momozi
    VitePWA({
      registerType: 'prompt', // Updates erst nach Tippen auf „Aktualisieren“
      injectRegister: false, // Registrierung in src/lib/pwa.svelte.ts
      manifest: false, // eigenes public/manifest.webmanifest
      workbox: {
        // fest gespeichert: App und HSK-Wortlisten (klein)
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}', 'data/words/*.json', 'data/sources.json'],
        // große Symbole braucht nur das System beim Installieren; Wörterbuch und Audio kommen bei Bedarf
        globIgnores: ['audio/**', 'data/dict.json', 'icons/icon-512.png', 'icons/icon-maskable-512.png'],
        navigateFallback: 'index.html',
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // bei Bedarf gespeichert (Namen auch in src/lib/offline.svelte.ts)
        runtimeCaching: [
          {
            // Audio liegt nicht im Code-Repo, sondern in der Audiodatenbank (src/lib/audio.svelte.ts) – vorläufig auch
            // in Momozì. Dateinamen ändern sich mit dem Inhalt, darum einmal laden und behalten.
            urlPattern: ({ url }) => /\.(mp3|m4a)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'm2-audio', expiration: { maxEntries: 40000 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            // Indizes der Audiodatenbank (index.json) und der vorläufigen Aussprache (Momozì: data/audio.json): zuerst
            // aus dem Netz, damit neu gesprochene Sätze schon beim nächsten Start gelten; offline oder bei langsamer
            // Verbindung aus dem Speicher
            urlPattern: ({ url }) =>
              (url.pathname.includes('audio') && url.pathname.endsWith('/index.json')) || url.pathname.endsWith('/data/audio.json'),
            handler: 'NetworkFirst',
            options: { cacheName: 'm2-audio-index', networkTimeoutSeconds: 4 },
          },
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/data/dict.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'm2-dict' },
          },
        ],
      },
    }),
  ],
  server: { host: true },
})
