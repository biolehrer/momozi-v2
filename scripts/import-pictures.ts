// Bildzeichen für die Bildteile des Abschlusstests holen (Hören 1 und 3, Lesen 1): liest content/pictures.json und
// schreibt für jedes dort genannte Zeichen public/pictures/<name>.svg aus Noto Emoji (Paket @iconify-json/noto, © Google,
// Apache-Lizenz 2.0, Lizenztext in public/pictures/LICENSE.txt). Dateien, die kein Bild mehr nennt, fallen weg.
// Aufruf: npm run import-pictures   (danach npm run check:content)
import fs from 'node:fs'
import path from 'node:path'
import type { PictureFile } from '../src/lib/content.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, 'public/pictures')
const SOURCE = path.join(ROOT, 'node_modules/@iconify-json/noto/icons.json')

interface IconSet {
  width?: number
  height?: number
  icons: Record<string, { body: string; width?: number; height?: number }>
}

const pictures = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/pictures.json'), 'utf8')) as PictureFile
const set = JSON.parse(fs.readFileSync(SOURCE, 'utf8')) as IconSet
const names = [...new Set(pictures.pictures.flatMap((p) => p.show))].sort()
const missing = names.filter((n) => !set.icons[n])
if (missing.length) {
  console.error(`In Noto Emoji nicht gefunden: ${missing.join(', ')}`)
  process.exit(1)
}
fs.mkdirSync(OUT, { recursive: true })
for (const n of names) {
  const icon = set.icons[n]
  const w = icon.width ?? set.width ?? 128
  const h = icon.height ?? set.height ?? 128
  fs.writeFileSync(path.join(OUT, `${n}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${icon.body}</svg>\n`)
}
let removed = 0
for (const f of fs.readdirSync(OUT)) {
  if (f.endsWith('.svg') && !names.includes(f.slice(0, -4))) {
    fs.rmSync(path.join(OUT, f))
    removed++
  }
}
console.log(`${names.length} Bildzeichen geschrieben${removed ? `, ${removed} entfernt` : ''} (public/pictures)`)
