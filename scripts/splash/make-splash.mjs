// Startbilder für iPhone und iPad (apple-touch-startup-image), hell und dunkel: der Grund des Farbschemas mit dem Logo
// in der Mitte, genau wie das Startbild in index.html (#boot, 88 px). iOS zeigt sie beim Öffnen der installierten App,
// statt eines weißen Bildschirms. Erzeugt public/splash/*.png und schreibt die Verweise in index.html (zwischen den
// Markierungen). Neu laufen lassen, wenn sich Logo, Grundfarben oder Geräte ändern:
//   node scripts/splash/make-splash.mjs
// Braucht Playwright mit Chromium und Python mit Pillow (beides nicht in den Abhängigkeiten). Pillow verkleinert die
// Bilder auf 128 Farben (gut 30 statt 150 KB, ohne sichtbaren Unterschied).
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

/** Bildschirm in CSS-Pixeln (hochkant) und Pixeldichte */
const IPHONES = [
  [440, 956, 3], // 16 Pro Max, 17 Pro Max
  [420, 912, 3], // Air
  [402, 874, 3], // 16 Pro, 17, 17 Pro
  [430, 932, 3], // 14 Pro Max, 15 Plus/Pro Max, 16 Plus
  [393, 852, 3], // 14 Pro, 15, 15 Pro, 16
  [428, 926, 3], // 12/13 Pro Max, 14 Plus
  [390, 844, 3], // 12, 13, 14, 16e
  [375, 812, 3], // X, XS, 11 Pro, 12/13 mini
  [414, 896, 3], // XS Max, 11 Pro Max
  [414, 896, 2], // XR, 11
  [414, 736, 3], // 8 Plus
  [375, 667, 2], // 8, SE 2/3
]
const IPADS = [
  [1032, 1376], // Pro 13 (M4)
  [1024, 1366], // Pro 12,9, Air 13
  [834, 1210], // Pro 11 (M4)
  [834, 1194], // Pro 11
  [820, 1180], // Air 10,9, iPad 10./11.
  [834, 1112], // Air 10,5
  [810, 1080], // iPad 10,2
  [768, 1024], // iPad 9,7, mini 5
  [744, 1133], // mini 6/7
]
const SCHEMES = { hell: { bg: '#f5efe3', media: 'light' }, dunkel: { bg: '#14120f', media: 'dark' } }
const LOGO = 88

const root = path.resolve(import.meta.dirname, '../..')
const out = path.join(root, 'public/splash')
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
const svg = fs.readFileSync(path.join(root, 'public/icons/icon.svg'), 'utf8')
const logo = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

const shots = []
for (const [w, h, d] of IPHONES) shots.push({ w, h, d, o: 'portrait' })
for (const [w, h] of IPADS) {
  shots.push({ w, h, d: 2, o: 'portrait' })
  shots.push({ w: h, h: w, d: 2, o: 'landscape', dw: w, dh: h })
}

const browser = await chromium.launch()
const links = []
for (const [name, { bg, media }] of Object.entries(SCHEMES)) {
  for (const s of shots) {
    const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.d })
    await page.setContent(
      `<html style="margin:0;background:${bg}"><body style="margin:0;height:100vh;display:grid;place-items:center">` +
        `<img src="${logo}" width="${LOGO}" height="${LOGO}"></body></html>`,
    )
    await page.waitForLoadState('load')
    const file = `${name}-${s.w * s.d}x${s.h * s.d}.png`
    await page.screenshot({ path: path.join(out, file) })
    await page.close()
    const dw = s.dw ?? s.w
    const dh = s.dh ?? s.h
    links.push(
      `    <link rel="apple-touch-startup-image" href="splash/${file}" media="(device-width: ${dw}px) and (device-height: ${dh}px) and (-webkit-device-pixel-ratio: ${s.d}) and (orientation: ${s.o}) and (prefers-color-scheme: ${media})" />`,
    )
  }
}
await browser.close()

execFileSync('python3', [
  '-c',
  `import glob
from PIL import Image
for f in glob.glob(${JSON.stringify(out + '/*.png')}):
    Image.open(f).convert('RGB').quantize(colors=128, method=Image.Quantize.MEDIANCUT).save(f, optimize=True)`,
])

const html = path.join(root, 'index.html')
const start = '    <!-- Startbilder (scripts/splash/make-splash.mjs) -->'
const end = '    <!-- /Startbilder -->'
let text = fs.readFileSync(html, 'utf8')
const block = [start, ...links, end].join('\n')
const a = text.indexOf(start)
text = a >= 0 ? text.slice(0, a) + block + text.slice(text.indexOf(end) + end.length) : text.replace('    <title>', `${block}\n    <title>`)
fs.writeFileSync(html, text)
console.log(`${links.length} Startbilder`)
