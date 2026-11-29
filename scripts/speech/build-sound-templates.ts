// Vorlagen für den groben Lautvergleich (src/lib/speech/sound.ts) aus den Einsilber-Aufnahmen der Audiodatenbank
// berechnen und als public/data/speech/silben.json ablegen. Braucht ffmpeg und eine lokale Kopie von momozi-audio;
// läuft nicht im CI. Neu ausführen, wenn sich die Aufnahmen der Einsilber deutlich ändern (andere Stimme).
//
//   node scripts/speech/build-sound-templates.ts --index ../momozi-audio/index.json --base ../momozi-audio
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { encodeTemplates, soundFeatures, syllableOfKey } from '../../src/lib/speech/sound.ts'

const args = new Map<string, string>()
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].replace(/^--/, ''), process.argv[i + 1] ?? '')
const indexFile = args.get('index')
const base = args.get('base')
const out = args.get('out') ?? 'public/data/speech/silben.json'
const perSyllable = Number(args.get('per-syllable') ?? 0)
if (!indexFile || !base) {
  console.error('Aufruf: node scripts/speech/build-sound-templates.ts --index <index.json> --base <Ordner> [--per-syllable 1]')
  process.exit(1)
}
const RATE = 48000
const index = JSON.parse(fs.readFileSync(indexFile, 'utf8')) as { version?: string; words: Record<string, { f: string; v?: string }> }
// nur Einsilber der Hauptstimme
const entries = Object.entries(index.words)
  .filter(([key, e]) => (key.split('|')[1] ?? '').trim().split(/\s+/).length === 1 && !e.v && syllableOfKey(key))
  .sort(([a], [b]) => (a < b ? -1 : 1))
const count = new Map<string, number>()
const items: { key: string; features: NonNullable<ReturnType<typeof soundFeatures>> }[] = []
for (const [key, e] of entries) {
  const syl = syllableOfKey(key)
  if (perSyllable && (count.get(syl) ?? 0) >= perSyllable) continue
  const buf = execFileSync('ffmpeg', ['-v', 'quiet', '-i', path.join(base, e.f), '-f', 'f32le', '-ac', '1', '-ar', String(RATE), 'pipe:1'], { maxBuffer: 1 << 26 })
  const features = soundFeatures(new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)), RATE)
  if (!features) continue
  items.push({ key, features })
  count.set(syl, (count.get(syl) ?? 0) + 1)
}
const file = encodeTemplates(items, index.version ?? '')
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify(file))
console.log(`${items.length} Vorlagen, ${count.size} Silben, ${(fs.statSync(out).size / 1024).toFixed(0)} KB → ${out}`)
