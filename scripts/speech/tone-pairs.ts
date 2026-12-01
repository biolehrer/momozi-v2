// Tonpaare (Bereich „Töne“, Hörübung mit zweisilbigen Wörtern, src/lib/tone-pairs.ts): Welche Aufnahmen tragen ihre
// Töne so deutlich, dass man sie im Hörtest sicher erkennen kann? Die KI-Stimmen sprechen manche Töne im Wort anders,
// als sie sollen (der 2. und der 3. Ton am Wortende fast gleich, der halbe 3. Ton der Frauenstimme beginnt oben und
// fällt wie ein 4., leichte Silben kaum kürzer); eine Übung damit würde falsches Hören einüben. Deshalb misst dieses
// Skript jede Aufnahme mit dem Ton-Check der App (src/lib/speech/tone-check.ts, an echten Aufnahmen geeicht) und trägt
// nur eindeutige in content/toene.json ein (`pairs`: Wort und Inhalts-Hash der Datei, je Stimme). Bekommt ein Wort
// später eine neue Aufnahme (neuer Hash), fällt es aus der Übung, bis das Skript wieder gelaufen ist.
//
// Läuft nicht im CI (braucht ffmpeg und die Audiodatenbank als Ordner, etwa ein Klon von biolehrer/momozi-audio):
//   node scripts/speech/tone-pairs.ts --audio ../momozi-audio            Bericht je Wort und Tonfolge
//   node scripts/speech/tone-pairs.ts --audio ../momozi-audio --write    Ergebnis in content/toene.json schreiben
//
// Wörter: alle zweisilbigen Wörter aus HSK 1 bis 3, die pairEligible zulässt (keine schwankende Lesung).
// Eindeutig heißt je Silbe:
//   voller Ton    Der Ton-Check erkennt den gesprochenen Ton als besten (你好: 2. + 3.). Liegt ein anderer Ton fast
//                 gleichauf (weniger als 0,35 Punkte Abstand wie bei clearTone), wird er für dieses Wort als
//                 Alternative gesperrt (`near`); bleiben zu wenige Alternativen (enoughOptions), fällt die Aufnahme weg.
//   leichter Ton  nicht länger als die erste Silbe, steigt am Ende nicht (sonst wäre er mit dem 2. oder 3. Ton zu
//                 verwechseln, die die Übung dort als Alternativen anbietet) und liegt, wo er hingehört: nach dem
//                 3. Ton höher als dieser, nach dem 1. und 4. tiefer.
// Aufnahmen in einer Ausweichstimme (`v` im Index) bleiben draußen: Sie klingen anders als der Rest der Runde.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { trackPitch } from '../../src/lib/speech/pitch.ts'
import { toneFeatures, TONES, type Tone } from '../../src/lib/speech/tone-check.ts'
import { measureTwoSyllables } from '../../src/lib/speech/word-check.ts'
import { audioHash, enoughOptions, pairEligible, pairTones, type NearTones, type PairAudio, type PairTones } from '../../src/lib/tone-pairs.ts'
import type { ToneNumber } from '../../src/lib/tones.ts'
import type { Word } from '../../src/lib/types.ts'

const ROOT = path.resolve(import.meta.dirname, '../..')
const TONES_FILE = path.join(ROOT, 'content/toene.json')
const LEVELS = [1, 2, 3]
const RATE = 48000
/** Abstand der Punkte (0–1), unter dem ein anderer Ton als „fast gleich gut“ gilt (wie bei clearTone) */
const NEAR = 0.35

const args = process.argv.slice(2)
const at = args.indexOf('--audio')
const audioDir = at >= 0 ? args[at + 1] : undefined
const write = args.includes('--write')
if (!audioDir) {
  console.error('Aufruf: node scripts/speech/tone-pairs.ts --audio <Ordner der Audiodatenbank> [--write]')
  process.exit(1)
}

interface Index {
  version: string
  words: Record<string, { f: string; v?: string }>
  variants?: Record<string, { index: string }>
}
const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T
const main = readJson<Index>(path.join(audioDir, 'index.json'))
/** Stimmen: Hauptstimme und Varianten mit eigenem Index (Männerstimme „m“) */
const voices: [string, Index][] = [['f', main]]
for (const [name, v] of Object.entries(main.variants ?? {})) voices.push([name, readJson<Index>(path.join(audioDir, v.index))])

function decode(file: string): Float32Array {
  const buf = execFileSync('ffmpeg', ['-v', 'quiet', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), 'pipe:1'], {
    maxBuffer: 1 << 28,
  })
  return new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
}

/** Höhe der leichten Silbe gegenüber der ersten: nach dem 3. Ton höher, nach dem 1. und 4. tiefer, nach dem 2. nicht höher */
function neutralPlaced(before: ToneNumber, level1: number, level2: number): boolean {
  if (before === 3) return level2 - level1 >= 1
  if (before === 1 || before === 4) return level1 - level2 >= 1
  return level2 <= level1 + 1
}

interface Verdict {
  ok: boolean
  why: string
  near: NearTones
}

/** Ist die Aufnahme eindeutig genug für die Übung? */
function judge(file: string, tones: PairTones): Verdict {
  const near: [ToneNumber[], ToneNumber[]] = [[], []]
  const w = measureTwoSyllables(trackPitch(decode(file), RATE), tones)
  if (w.status !== 'ok') return { ok: false, why: `nicht messbar (${w.status})`, near }
  const [s1, s2] = w.syllables!
  const why: string[] = []
  w.syllables!.forEach((s, i) => {
    const t = tones[i]
    if (t === 5) return
    if (s.best !== t) why.push(`Silbe ${i + 1} klingt wie ${s.best}. Ton`)
    else near[i] = TONES.filter((o: Tone) => o !== t && s.scores[o] > s.scores[t] - NEAR)
  })
  if (tones[1] === 5) {
    const mean = (c: number[]) => c.reduce((a, b) => a + b, 0) / c.length
    if (s2.region[1] - s2.region[0] > s1.region[1] - s1.region[0]) why.push('leichte Silbe zu lang')
    if (toneFeatures(s2.contour).rise >= 2) why.push('leichte Silbe steigt')
    if (!neutralPlaced(tones[0], mean(s1.contour), mean(s2.contour))) why.push('leichte Silbe falsch hoch')
  }
  if (!why.length && !enoughOptions(tones, near)) why.push(`zu wenig klare Alternativen (nah: ${near.map((n) => n.join('') || '-').join('/')})`)
  return { ok: !why.length, why: why.join(', '), near }
}

const keys: { key: string; level: number }[] = []
for (const level of LEVELS) {
  const list = readJson<{ words: Word[] }>(path.join(ROOT, `public/data/words/hsk${level}.json`))
  for (const w of list.words) {
    const key = `${w.s}|${w.n.toLowerCase()}`
    if (pairEligible(key, w) && !keys.some((k) => k.key === key)) keys.push({ key, level })
  }
}

const entries: { w: string; audio: PairAudio[] }[] = []
const stats = new Map<string, { all: number; ok: number }>()
for (const { key, level } of keys) {
  const tones = pairTones(key)!
  const audio: PairAudio[] = []
  const report: string[] = []
  for (const [voice, index] of voices) {
    const e = index.words[key]
    if (!e || e.v) {
      report.push(`${voice}: ${e ? 'Ausweichstimme' : 'keine Aufnahme'}`)
      continue
    }
    const v = judge(path.join(audioDir, e.f), tones)
    const id = `${voice} ${tones.join('+')}`
    const s = stats.get(id) ?? { all: 0, ok: 0 }
    s.all++
    if (v.ok) {
      s.ok++
      const h = audioHash(e.f)
      if (!h) throw new Error(`Dateiname ohne Inhalts-Hash: ${e.f}`)
      audio.push(v.near.some((n) => n.length) ? { h, near: v.near } : { h })
    }
    stats.set(id, s)
    report.push(`${voice}: ${v.ok ? (v.near.some((n) => n.length) ? `ja, nah ${v.near.map((n) => n.join('') || '-').join('/')}` : 'ja') : v.why}`)
  }
  if (audio.length) entries.push({ w: key, audio })
  console.log(`${key.padEnd(18)} HSK ${level}  ${tones.join('+')}  ${report.join(' | ')}`)
}

console.log(`\nAudiodatenbank ${main.version}: eindeutig je Stimme und Tonfolge`)
for (const k of [...stats.keys()].sort()) console.log(`  ${k.padEnd(8)} ${stats.get(k)!.ok} von ${stats.get(k)!.all}`)
console.log(`${entries.length} von ${keys.length} Wörtern mit mindestens einer eindeutigen Aufnahme`)

if (write) {
  // je Wort eine Zeile, der Rest wie gewohnt eingerückt
  const file = readJson<Record<string, unknown>>(TONES_FILE)
  file.pairs = []
  const text = JSON.stringify(file, null, 2).replace(
    '"pairs": []',
    `"pairs": [\n${entries.map((e) => `    ${JSON.stringify(e)}`).join(',\n')}\n  ]`,
  )
  fs.writeFileSync(TONES_FILE, text + '\n')
  console.log(`content/toene.json: ${entries.length} Wörter eingetragen`)
}
