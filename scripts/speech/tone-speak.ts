// Nachsprechen (Bereich „Töne“, Etappe mit `speak`, src/components/tones/ToneMimic.svelte): Welche Einsilber taugen als
// Vorlage? Die KI-Stimmen sprechen manche einzelne Silbe zu flach (der 2. Ton steigt kaum, der 1. sinkt ab, siehe die
// Tonmessung vom 29.11.2026). Wer so eine Aufnahme genau nachahmt, hörte vom Ton-Check „falsch“. Deshalb misst dieses
// Skript jede Aufnahme mit demselben Ton-Check, der danach die eigene Stimme prüft (src/lib/speech/word-check.ts), und
// trägt nur Aufnahmen ein, die er annimmt und als ihren eigenen Ton am besten erkennt (`speak` in content/toene.json:
// Wort und Inhalts-Hash der Datei, je Stimme). Neue Aufnahme (neuer Hash) = Wort fällt heraus, bis das Skript wieder lief.
//
// Läuft nicht im CI (braucht ffmpeg und die Audiodatenbank als Ordner, etwa ein Klon von biolehrer/momozi-audio):
//   node scripts/speech/tone-speak.ts --audio ../momozi-audio            Bericht je Ton und Stimme
//   node scripts/speech/tone-speak.ts --audio ../momozi-audio --write    Ergebnis in content/toene.json schreiben
//
// Wörter: einsilbige Wörter aus HSK 1 und 2 im 1. bis 4. Ton, ohne schwankende Lesung (pairEligible gilt sinngemäß:
// keine zweite Lesung in der Wortliste), damit Anfänger sie kennen.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { checkWord } from '../../src/lib/speech/word-check.ts'
import { audioHash, type PairAudio } from '../../src/lib/tones/tone-pairs.ts'
import { singleTone } from '../../src/lib/tones/tones.ts'
import type { Word } from '../../src/lib/types.ts'
import { readTonesFile, writeTonesFile } from './tones-file.ts'

const ROOT = path.resolve(import.meta.dirname, '../..')
const LEVELS = [1, 2]
const RATE = 48000

const args = process.argv.slice(2)
const at = args.indexOf('--audio')
const audioDir = at >= 0 ? args[at + 1] : undefined
if (!audioDir) {
  console.error('Aufruf: node scripts/speech/tone-speak.ts --audio <Ordner der Audiodatenbank> [--write]')
  process.exit(1)
}

interface Index {
  version: string
  words: Record<string, { f: string; v?: string }>
  variants?: Record<string, { index: string }>
}
const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T
const main = readJson<Index>(path.join(audioDir, 'index.json'))
const voices: [string, Index][] = [['f', main]]
for (const [name, v] of Object.entries(main.variants ?? {})) voices.push([name, readJson<Index>(path.join(audioDir, v.index))])

/** Aufnahme als Zahlen, mit einer halben Sekunde Stille davor und danach wie bei einer Aufnahme vom Mikrofon */
function decode(file: string): Float32Array {
  const buf = execFileSync('ffmpeg', ['-v', 'quiet', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), 'pipe:1'], { maxBuffer: 1 << 28 })
  const s = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
  const out = new Float32Array(s.length + RATE)
  out.set(s, RATE / 2)
  return out
}

const keys: { key: string; level: number }[] = []
for (const level of LEVELS) {
  const list = readJson<{ words: Word[] }>(path.join(ROOT, `public/data/words/hsk${level}.json`))
  for (const w of list.words) {
    const key = `${w.s}|${w.n.toLowerCase()}`
    const t = singleTone(key)
    const variants = list.words.filter((o) => o.s === w.s).length
    if (t && t !== 5 && [...w.s].length === 1 && variants === 1 && !keys.some((k) => k.key === key)) keys.push({ key, level })
  }
}

const entries: { w: string; audio: PairAudio[] }[] = []
const stats = new Map<string, { all: number; ok: number }>()
for (const { key, level } of keys) {
  const tone = singleTone(key)!
  const audio: PairAudio[] = []
  const report: string[] = []
  for (const [voice, index] of voices) {
    const e = index.words[key]
    if (!e || e.v) {
      report.push(`${voice}: ${e ? 'Ausweichstimme' : 'keine Aufnahme'}`)
      continue
    }
    const c = checkWord(decode(path.join(audioDir, e.f)), RATE, key)
    const s = c.syllables[0]
    const ok = c.status === 'ok' && s?.ok === true && s.heard === tone
    const id = `${voice} ${tone}`
    const st = stats.get(id) ?? { all: 0, ok: 0 }
    st.all++
    if (ok) {
      st.ok++
      const h = audioHash(e.f)
      if (!h) throw new Error(`Dateiname ohne Inhalts-Hash: ${e.f}`)
      audio.push({ h })
    }
    stats.set(id, st)
    report.push(`${voice}: ${ok ? 'ja' : c.status !== 'ok' ? `nicht messbar (${c.status})` : `klingt wie ${s?.heard}. Ton${s?.ok ? ' (angenommen)' : ''}`}`)
  }
  if (audio.length) entries.push({ w: key, audio })
  console.log(`${key.padEnd(12)} HSK ${level}  ${report.join(' | ')}`)
}

console.log(`\nAudiodatenbank ${main.version}: als Vorlage geeignet je Stimme und Ton`)
for (const k of [...stats.keys()].sort()) console.log(`  ${k.padEnd(4)} ${stats.get(k)!.ok} von ${stats.get(k)!.all}`)
console.log(`${entries.length} von ${keys.length} Wörtern mit mindestens einer geeigneten Aufnahme`)

if (args.includes('--write')) {
  const file = readTonesFile()
  file.speak = entries
  writeTonesFile(file)
  console.log(`content/toene.json: ${entries.length} Wörter eingetragen`)
}
