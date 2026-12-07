// Wie treffsicher ist der Ton-Check (src/lib/speech/)? Wertet Aufnahmen mit bekanntem Ton aus und zählt, wie oft
// der richtige Ton erkannt und angenommen wird – und wie oft ein falscher Ton durchrutschen würde.
// Läuft nicht im CI (braucht ffmpeg und lokale Aufnahmen); damit wurden die Schwellen in pitch.ts und
// tone-check.ts gewählt.
//
//   node scripts/speech/eval-tones.ts --index ../momozi/public/data/audio.json --base ../momozi/public/audio --source tan
//   node scripts/speech/eval-tones.ts --index ../momozi-audio/index.json --base ../momozi-audio --syllables 2
//
// --index    Momozì data/audio.json oder index.json der Audiodatenbank (Wortschlüssel → Datei)
// --base     Ordner, in dem die Dateien liegen
// --source   nur Einträge dieser Quelle (Momozì: tan, ll, ai)
// --syllables 1 (Standard) oder 2
// --filter   ffmpeg-Audiofilter zum Verfremden, z. B. "rubberband=pitch=0.56" (tiefere Stimme), "aecho=0.8:0.6:30|55:0.4|0.3"
// --snr      weißes Rauschen mit diesem Abstand in dB dazumischen
// --limit    höchstens so viele Dateien
// --compress Tonumfang um die Stimmlage zusammendrücken, z. B. 0.6 (wer die Töne nur angedeutet spricht)
//
// Dazu: wie oft ein Einsilber nach mehr als einer Silbe klingt (Fehlalarm, word-check.ts extraSyllables) bzw. wie
// oft ein Zweisilber auffiele, wenn ein Einsilber verlangt wäre.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { makeRng } from '../../src/lib/rng.ts'
import { register, trackPitch } from '../../src/lib/speech/pitch.ts'
import { acceptTone, checkSyllable, checkTwoSyllables, spokenTones, TONES, type Tone } from '../../src/lib/speech/tone-check.ts'
import { extraSyllables, measureTwoSyllables } from '../../src/lib/speech/word-check.ts'

const args = new Map<string, string>()
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].replace(/^--/, ''), process.argv[i + 1] ?? '')
const indexFile = args.get('index')
const base = args.get('base')
if (!indexFile || !base) {
  console.error('Aufruf: node scripts/speech/eval-tones.ts --index <audio.json|index.json> --base <Ordner> [--source tan] [--syllables 2]')
  process.exit(1)
}
const syllables = Number(args.get('syllables') ?? 1)
const source = args.get('source')
const filter = args.get('filter')
const snr = args.has('snr') ? Number(args.get('snr')) : undefined
const limit = Number(args.get('limit') ?? Infinity)
const compress = Number(args.get('compress') ?? 1)
const RATE = 48000

const index = JSON.parse(fs.readFileSync(indexFile, 'utf8')) as { words: Record<string, { f: string; s?: string }> }
const items = Object.entries(index.words)
  .filter(([key, e]) => {
    const tones = spokenTones(key.split('|')[1] ?? '')
    if (tones.length !== syllables || (source && e.s !== source)) return false
    return syllables === 1 ? tones[0] !== 5 : true
  })
  .slice(0, limit)

function decode(file: string): Float32Array {
  const ff = ['-v', 'quiet', '-i', file, ...(filter ? ['-af', filter] : []), '-f', 'f32le', '-ac', '1', '-ar', String(RATE), 'pipe:1']
  const buf = execFileSync('ffmpeg', ff, { maxBuffer: 1 << 28 })
  const x = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
  if (snr !== undefined) {
    let sum = 0
    let n = 0
    for (const v of x) {
      if (Math.abs(v) > 1e-3) {
        sum += v * v
        n++
      }
    }
    const rng = makeRng(12345)
    const amp = (Math.sqrt(sum / Math.max(1, n)) / 10 ** (snr / 20)) * Math.sqrt(3)
    for (let i = 0; i < x.length; i++) x[i] += amp * (rng() * 2 - 1)
  }
  return x
}

const pct = (a: number, b: number) => `${((100 * a) / Math.max(1, b)).toFixed(1).padStart(5)} %`
const confusion = new Map<string, number>()
const bump = (k: string) => confusion.set(k, (confusion.get(k) ?? 0) + 1)
let none = 0
let right = 0
let rated = 0
let takenRight = 0
let takenWrong = 0
let others = 0
let wordsAll = 0
let wordsOk = 0
// Zweisilber mit Ausweichgrenzen (word-check.ts): ganze Wörter, erste Silbe (Urteil in Lektionen), falscher erster Ton
let altWords = 0
let altWordsOk = 0
let altFirstOk = 0
let altWrongFirst = 0
let altWrongFirstCaught = 0
// Silbenzahl: als mehrsilbig gehört
let counted = 0
let extra = 0
const started = performance.now()

for (const [key, entry] of items) {
  const track = trackPitch(decode(path.join(base, entry.f)), RATE)
  if (compress !== 1) {
    const ref = register(track.f0, track.rms)
    for (let i = 0; i < track.f0.length; i++) if (track.f0[i]) track.f0[i] = ref * (track.f0[i] / ref) ** compress
  }
  counted++
  if (extraSyllables(track)) extra++
  const tones = spokenTones(key.split('|')[1])
  const results =
    syllables === 1
      ? [checkSyllable(track)].map((r) => (r.status === 'ok' ? { best: r.best!, scores: r.scores! } : null))
      : (() => {
          const r = checkTwoSyllables(track)
          return r.status === 'ok' ? r.syllables!.map((s) => ({ best: s.best, scores: s.scores })) : [null]
        })()
  if (results.some((r) => !r)) {
    none++
    continue
  }
  let all = true
  results.forEach((r, i) => {
    const target = tones[i]
    if (target === 5 || !r) return
    const label = syllables === 1 ? `Ton ${target}` : `Silbe ${i + 1}, Ton ${target}`
    bump(`${label}>${r.best}`)
    rated++
    if (r.best === target) right++
    for (const t of TONES) {
      const ok = acceptTone(r.scores, t)
      if (t === target) {
        if (ok) takenRight++
        else all = false
      } else {
        others++
        if (ok) takenWrong++
      }
    }
  })
  wordsAll++
  if (all) wordsOk++
  if (syllables === 2) {
    const accepts = (t: readonly (Tone | 5)[], only?: number) => {
      const w = measureTwoSyllables(track, t)
      return w.status === 'ok' && w.syllables!.every((s, i) => (only !== undefined && i !== only) || t[i] === 5 || acceptTone(s.scores, t[i] as Tone))
    }
    altWords++
    if (accepts(tones)) altWordsOk++
    if (accepts(tones, 0)) altFirstOk++
    if (tones[0] !== 5)
      for (const t of TONES)
        if (t !== tones[0]) {
          altWrongFirst++
          if (!accepts([t, tones[1]], 0)) altWrongFirstCaught++
        }
  }
}

console.log(`${items.length} Dateien${filter ? `, Filter ${filter}` : ''}${snr !== undefined ? `, Rauschen ${snr} dB` : ''}${compress !== 1 ? `, Tonumfang ×${compress}` : ''}`)
console.log(`  ohne auswertbare Stimme   ${none}`)
console.log(`  Ton erkannt               ${pct(right, rated)}`)
console.log(`  richtiger Ton angenommen  ${pct(takenRight, rated)}${syllables > 1 ? `  (ganze Wörter: ${pct(wordsOk, wordsAll)})` : ''}`)
console.log(`  falscher Ton angenommen   ${pct(takenWrong, others)}`)
console.log(`  ${syllables === 1 ? 'als mehrsilbig gehört (Fehlalarm)' : 'als Einsilber verlangt: zweite Silbe bemerkt'} ${pct(extra, counted)}`)
if (syllables === 2) {
  console.log(`  mit Ausweichgrenzen (word-check.ts): ganze Wörter angenommen ${pct(altWordsOk, altWords)}, erste Silbe ${pct(altFirstOk, altWords)}`)
  console.log(`    falscher Ton auf der ersten Silbe erkannt ${pct(altWrongFirstCaught, altWrongFirst)}`)
}
const labels = [...new Set([...confusion.keys()].map((k) => k.split('>')[0]))].sort()
for (const l of labels) {
  const row = TONES.map((t: Tone) => `${t}: ${String(confusion.get(`${l}>${t}`) ?? 0).padStart(4)}`).join('  ')
  console.log(`  ${l.padEnd(16)} erkannt als  ${row}`)
}
console.log(`  ${((performance.now() - started) / 1000).toFixed(0)} s`)
