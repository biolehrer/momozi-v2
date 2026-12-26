import { defineConfig, type Plugin } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'node:fs'
import path from 'node:path'
import { DERIVED_STROKES, radicalStrokes } from './src/lib/zeichen/derived-strokes'

const STROKE_DIR = path.resolve('node_modules/hanzi-writer-data')

/**
 * Größte Datei, die der Service Worker fest speichert. Die Lernsätze einer Stufe sind je ein Stück (HSK 4 gut 2 MB,
 * HSK 5 voraussichtlich 3,5 bis 4 MB; übertragen gepackt nur ein Bruchteil) und müssen offline da sein.
 */
const PRECACHE_MAX = 8 * 1024 * 1024

/**
 * Bricht den Build ab, wenn ein Stück Code oder Inhalt über PRECACHE_MAX wächst: Workbox ließe es sonst nur mit einer
 * Warnung aus dem Speicher für offline weg, und die App fände die Inhalte ohne Netz nicht.
 */
function precacheLimit(): Plugin {
  return {
    name: 'momozi-precache-limit',
    apply: 'build',
    generateBundle(_, bundle) {
      for (const [name, out] of Object.entries(bundle)) {
        const size = Buffer.byteLength(out.type === 'chunk' ? out.code : out.source)
        if (size > PRECACHE_MAX)
          this.error(`${name}: ${(size / 1024 / 1024).toFixed(1)} MiB, mehr als ${PRECACHE_MAX / 1024 / 1024} MiB (PRECACHE_MAX): offline nicht gespeichert. Datei teilen oder Grenze anheben.`)
      }
    },
  }
}

/** Dateiname einer Strichdaten-Datei: Unicode-Codepunkt in Hex, z. B. 我 -> 6211.json (wie in src/lib/zeichen/strokes.ts) */
function strokeFileName(ch: string): string {
  return ch.codePointAt(0)!.toString(16) + '.json'
}

/** Strichdaten eines Zeichens als Text; Bausteine ohne eigene Daten (⻊) aus dem Radikal eines Zeichens */
function strokeJson(ch: string): string | null {
  const from = DERIVED_STROKES[ch]
  const file = path.join(STROKE_DIR, `${from ?? ch}.json`)
  if (!fs.existsSync(file)) return null
  const text = fs.readFileSync(file, 'utf8')
  return from ? JSON.stringify(radicalStrokes(JSON.parse(text))) : text
}

/**
 * Strichdaten für „Zeichen üben“ (hanzi-writer-data, Arphic Public License) unter ./strokes/<hex>.json, wie in Momozì:
 * im Entwicklungsserver direkt aus node_modules, beim Bauen als Kopie in dist/strokes. So liegen alle Daten auf der
 * eigenen Seite (kein fremdes CDN) und werden nur bei Bedarf geladen.
 */
function strokes(): Plugin {
  return {
    name: 'momozi-strokes',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = req.url?.match(/\/strokes\/([0-9a-f]+)\.json(?:\?.*)?$/)
        if (!m) return next()
        const json = strokeJson(String.fromCodePoint(parseInt(m[1], 16)))
        if (json === null) {
          res.statusCode = 404
          return res.end()
        }
        res.setHeader('Content-Type', 'application/json')
        res.end(json)
      })
    },
    writeBundle(options) {
      const out = path.join(options.dir ?? 'dist', 'strokes')
      fs.mkdirSync(out, { recursive: true })
      let count = 0
      for (const f of fs.readdirSync(STROKE_DIR)) {
        if (!f.endsWith('.json') || f === 'package.json') continue
        const ch = f.slice(0, -5)
        if ([...ch].length !== 1) continue
        fs.copyFileSync(path.join(STROKE_DIR, f), path.join(out, strokeFileName(ch)))
        count++
      }
      for (const ch of Object.keys(DERIVED_STROKES)) {
        const json = strokeJson(ch)
        if (json === null) throw new Error(`Strichdaten für ${ch} fehlen`)
        fs.writeFileSync(path.join(out, strokeFileName(ch)), json)
        count++
      }
      fs.copyFileSync(path.join(STROKE_DIR, 'ARPHICPL.TXT'), path.join(out, 'ARPHICPL.TXT'))
      this.info(`${count} Strichdaten-Dateien kopiert`)
    },
  }
}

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
    strokes(),
    precacheLimit(),
    // Offline-Modus: Service Worker (Workbox), gleiche Aufteilung wie in Momozi
    VitePWA({
      registerType: 'prompt', // Updates erst nach Tippen auf „Aktualisieren“
      injectRegister: false, // Registrierung in src/lib/pwa.svelte.ts
      manifest: false, // eigenes public/manifest.webmanifest
      workbox: {
        // fest gespeichert: App und HSK-Wortlisten (klein)
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}', 'data/words/*.json', 'data/sources.json'],
        // über der Workbox-Grenze von 2 MiB (Lernsätze je Stufe, siehe PRECACHE_MAX)
        maximumFileSizeToCacheInBytes: PRECACHE_MAX,
        // große Symbole und Startbilder braucht nur das System beim Installieren; Wörterbuch, Audio und Strichdaten kommen bei Bedarf
        globIgnores: ['splash/**', 'audio/**', 'strokes/**', 'data/dict.json', 'icons/icon-512.png', 'icons/icon-maskable-512.png'],
        navigateFallback: 'index.html',
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // bei Bedarf gespeichert (Namen auch in src/lib/offline.svelte.ts)
        runtimeCaching: [
          {
            // Audio liegt nicht im Code-Repo, sondern in der Audiodatenbank (src/lib/audio/audio.svelte.ts). Dateinamen
            // ändern sich mit dem Inhalt, darum einmal laden und behalten.
            urlPattern: ({ url }) => /\.(mp3|m4a)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'm2-audio', expiration: { maxEntries: 40000 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            // Indizes der Audiodatenbank (index.json, dazu je Stimmvariante etwa index-m.json für die Männerstimme):
            // zuerst aus dem Netz, damit neu gesprochene Sätze schon beim nächsten Start gelten; offline oder bei
            // langsamer Verbindung aus dem Speicher
            urlPattern: ({ url }) => url.pathname.includes('audio') && /\/index(-[a-z0-9_]+)?\.json$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'm2-audio-index', networkTimeoutSeconds: 4 },
          },
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/data/dict.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'm2-dict' },
          },
          {
            // Strichdaten unter „Zeichen üben“ (Plugin strokes oben): ändern sich nicht, einmal laden und behalten
            urlPattern: ({ url }) => url.pathname.includes('/strokes/'),
            handler: 'CacheFirst',
            options: { cacheName: 'm2-strokes', expiration: { maxEntries: 12000 } },
          },
        ],
      },
    }),
  ],
  server: { host: true },
})
