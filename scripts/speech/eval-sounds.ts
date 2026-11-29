// Wie treffsicher ist der grobe Lautvergleich (src/lib/speech/sound.ts)? Vergleicht Aufnahmen mit bekannter Silbe
// gegen die Vorlagen (public/data/speech/silben.json) und zählt:
// - wie oft richtige Aussprache abgelehnt wird (jede Aufnahme gegen ihre eigene Silbe),
// - wie oft eine falsche Silbe durchgeht (jede Aufnahme gegen alle anderen Silben), getrennt nach grob, mittel, fein
//   (syllable.ts). Ziel: kaum Richtiges ablehnen, grob Falsches meist erkennen.
// Läuft nicht im CI (braucht ffmpeg und lokale Aufnahmen); damit wurde SOUND_THRESHOLD gewählt.
//
//   node scripts/speech/eval-sounds.ts --index ../momozi/public/data/audio.json --base ../momozi/public/audio --source tan
//   … --filter "highpass=f=180,equalizer=f=3000:t=q:w=1:g=6"   (Handy-Klang)
//   … --filter "aresample=48000,asetrate=40800,atempo=1.17647,aresample=48000"   (tiefere Stimme)
//
// --index/--base/--source wie bei eval-tones.ts; --templates (Standard public/data/speech/silben.json);
// --step nur jede n-te Aufnahme; --threshold andere Schwelle
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { decodeTemplates, marginFor, SOUND_THRESHOLD, syllableOfKey, templateDistances, type TemplateFile } from '../../src/lib/speech/sound.ts'
import { soundTier } from '../../src/lib/speech/syllable.ts'

const args = new Map<string, string>()
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].replace(/^--/, ''), process.argv[i + 1] ?? '')
const indexFile = args.get('index')
const base = args.get('base')
if (!indexFile || !base) {
  console.error('Aufruf: node scripts/speech/eval-sounds.ts --index <audio.json> --base <Ordner> [--source tan] [--filter …]')
  process.exit(1)
}
const templates = decodeTemplates(JSON.parse(fs.readFileSync(args.get('templates') ?? 'public/data/speech/silben.json', 'utf8')) as TemplateFile)
const thresholds = (args.get('threshold') ?? String(SOUND_THRESHOLD)).split(',').map(Number)
const step = Number(args.get('step') ?? 1)
const filter = args.get('filter')
const source = args.get('source')
const RATE = 48000
const index = JSON.parse(fs.readFileSync(indexFile, 'utf8')) as { words: Record<string, { f: string; s?: string }> }
const items = Object.entries(index.words)
  .filter(([key, e]) => (key.split('|')[1] ?? '').trim().split(/\s+/).length === 1 && (!source || e.s === source))
  .filter((_, i) => i % step === 0)
const syllables = [...new Set(templates.map((t) => t.syllable))]

const right = thresholds.map(() => ({ n: 0, rejected: 0 }))
const wrong = thresholds.map(() => ({ grob: { n: 0, passed: 0 }, mittel: { n: 0, passed: 0 }, fein: { n: 0, passed: 0 } }) as Record<string, { n: number; passed: number }>)
const passedGross = new Set<string>()
let silent = 0
const started = performance.now()
for (const [key, e] of items) {
  const ff = ['-v', 'quiet', '-i', path.join(base, e.f), ...(filter ? ['-af', filter] : []), '-f', 'f32le', '-ac', '1', '-ar', String(RATE), 'pipe:1']
  const buf = execFileSync('ffmpeg', ff, { maxBuffer: 1 << 26 })
  const d = templateDistances(new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)), RATE, templates)
  if (!d) {
    silent++
    continue
  }
  const said = syllableOfKey(key)
  for (const target of syllables) {
    const margin = marginFor(target, d, templates)
    const tier = target === said ? 'richtig' : soundTier(target, said)
    if (tier === 'gleich') continue
    thresholds.forEach((th, k) => {
      const ok = margin <= th
      if (tier === 'richtig') {
        right[k].n++
        if (!ok) right[k].rejected++
      } else {
        wrong[k][tier].n++
        if (ok) wrong[k][tier].passed++
        if (ok && k === 0 && tier === 'grob') passedGross.add(`${said}→${target}`)
      }
    })
  }
}
const pct = (a: number, b: number) => `${((100 * a) / Math.max(1, b)).toFixed(1).padStart(5)} %`
console.log(`${items.length} Aufnahmen${filter ? `, Filter ${filter}` : ''}, ohne auswertbaren Laut ${silent}`)
thresholds.forEach((th, k) => {
  const w = wrong[k]
  console.log(`  Schwelle ${String(th).padEnd(5)} richtig abgelehnt ${pct(right[k].rejected, right[k].n)} | falsch durch: grob ${pct(w.grob.passed, w.grob.n)}  mittel ${pct(w.mittel.passed, w.mittel.n)}  fein ${pct(w.fein.passed, w.fein.n)}`)
})
console.log(`  Beispiele grob durchgerutscht bei Schwelle ${thresholds[0]} (gesagt→verlangt): ${[...passedGross].slice(0, 15).join(', ')}`)
console.log(`  ${((performance.now() - started) / 1000).toFixed(0)} s`)
