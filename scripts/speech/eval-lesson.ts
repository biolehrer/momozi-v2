// Wie oft besteht ein Einsilber die Sprechübung in Lektionen (lessonOk in src/lib/speech/word-check.ts)? Ton und
// Laut zusammen, an Aufnahmen mit bekanntem Ton und bekannter Silbe. Jede Aufnahme wird gegen das eigene Wort
// geprüft (soll bestehen) und gegen andere Wörter (soll durchfallen), getrennt nach
// - nur Ton falsch (gleiche Silbe, anderer Ton),
// - nur Laut falsch (grob andere Silbe, gleicher Ton),
// - beides falsch (grob andere Silbe, anderer Ton; etwa „ban“ im 1. Ton statt wǒ).
// Vergleicht dabei Schwellen für den Grenzfall (borderline: Ton und Laut beide knapp). Die Behauchung bleibt außen vor.
// Läuft nicht im CI (braucht ffmpeg und lokale Aufnahmen); damit wurden TONE_SURE und SOUND_SURE gewählt.
//
//   node scripts/speech/eval-lesson.ts --index ../momozi/public/data/audio.json --base ../momozi/public/audio --source tan --step 2
//   … --filter "aresample=48000,asetrate=34000,atempo=1.41176,aresample=48000"   (tiefe Stimme)
//
// --index/--base/--source/--filter wie bei eval-sounds.ts; --step nur jede n-te Aufnahme;
// --tone, --sound: Schwellen zum Vergleich (Komma-getrennt), Standard TONE_SURE und SOUND_SURE
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { trackPitch } from '../../src/lib/speech/pitch.ts'
import { decodeTemplates, marginsFor, soundVerdict, syllableOfKey, templateDistances, type TemplateFile } from '../../src/lib/speech/sound.ts'
import { soundTier } from '../../src/lib/speech/syllable.ts'
import { acceptTone, checkSyllable, spokenTones, TONES, type Tone } from '../../src/lib/speech/tone-check.ts'
import { SOUND_SURE, TONE_SURE } from '../../src/lib/speech/word-check.ts'

const args = new Map<string, string>()
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].replace(/^--/, ''), process.argv[i + 1] ?? '')
const indexFile = args.get('index')
const base = args.get('base')
if (!indexFile || !base) {
  console.error('Aufruf: node scripts/speech/eval-lesson.ts --index <audio.json> --base <Ordner> [--source tan] [--step 2] [--filter …]')
  process.exit(1)
}
const templates = decodeTemplates(JSON.parse(fs.readFileSync(args.get('templates') ?? 'public/data/speech/silben.json', 'utf8')) as TemplateFile)
const syllables = [...new Set(templates.map((t) => t.syllable))]
const step = Number(args.get('step') ?? 1)
const filter = args.get('filter')
const source = args.get('source')
const toneSure = (args.get('tone') ?? String(TONE_SURE)).split(',').map(Number)
const soundSure = (args.get('sound') ?? String(SOUND_SURE)).split(',').map(Number)
const RATE = 48000
const index = JSON.parse(fs.readFileSync(indexFile, 'utf8')) as { words: Record<string, { f: string; s?: string }> }
const items = Object.entries(index.words)
  .filter(([key, e]) => {
    const t = spokenTones(key.split('|')[1] ?? '')
    return t.length === 1 && t[0] !== 5 && (!source || e.s === source)
  })
  .filter((_, i) => i % step === 0)

type Kind = 'richtig' | 'nurTon' | 'nurLaut' | 'beides'
const KINDS: Kind[] = ['richtig', 'nurTon', 'nurLaut', 'beides']
/** je Schwellenpaar (Index; -1 = ohne Grenzfall) und Art: Zahl und bestanden */
const counts = new Map<number, Record<Kind, { n: number; passed: number }>>()
const pairs: [number, number][] = toneSure.flatMap((t) => soundSure.map((s): [number, number] => [t, s]))
for (let k = -1; k < pairs.length; k++) counts.set(k, Object.fromEntries(KINDS.map((x) => [x, { n: 0, passed: 0 }])) as Record<Kind, { n: number; passed: number }>)

const started = performance.now()
let skipped = 0
for (const [key, e] of items) {
  const ff = ['-v', 'quiet', '-i', path.join(base, e.f), ...(filter ? ['-af', filter] : []), '-f', 'f32le', '-ac', '1', '-ar', String(RATE), 'pipe:1']
  const buf = execFileSync('ffmpeg', ff, { maxBuffer: 1 << 26 })
  const samples = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
  const r = checkSyllable(trackPitch(samples, RATE))
  const d = templateDistances(samples, RATE, templates)
  if (r.status !== 'ok' || !d) {
    skipped++
    continue
  }
  const said = syllableOfKey(key)
  const tone = spokenTones(key.split('|')[1] ?? '')[0] as Tone
  for (const target of syllables) {
    const tier = target === said ? 'richtig' : soundTier(target, said)
    if (tier !== 'richtig' && tier !== 'grob') continue
    const { margin, onsetMargin } = marginsFor(target, d, templates)
    const soundOk = soundVerdict(margin, onsetMargin) === 'ok'
    for (const t of TONES) {
      const kind: Kind = tier === 'richtig' ? (t === tone ? 'richtig' : 'nurTon') : t === tone ? 'nurLaut' : 'beides'
      const toneOk = acceptTone(r.scores!, t)
      const fit = r.scores![t]
      for (let k = -1; k < pairs.length; k++) {
        const c = counts.get(k)![kind]
        c.n++
        const edge = k >= 0 && fit < pairs[k][0] && margin > pairs[k][1]
        if (toneOk && soundOk && !edge) c.passed++
      }
    }
  }
}

const pct = (a: number, b: number) => `${((100 * a) / Math.max(1, b)).toFixed(1).padStart(5)} %`
console.log(`${items.length} Aufnahmen${filter ? `, Filter ${filter}` : ''}, ohne Urteil ${skipped}`)
for (let k = -1; k < pairs.length; k++) {
  const c = counts.get(k)!
  const label = k < 0 ? 'ohne Grenzfall      ' : `Ton < ${pairs[k][0].toFixed(2)}, Laut > ${String(pairs[k][1]).padEnd(4)}`
  console.log(
    `  ${label} richtig abgelehnt ${pct(c.richtig.n - c.richtig.passed, c.richtig.n)} | durch: nur Ton falsch ${pct(c.nurTon.passed, c.nurTon.n)}, nur Laut falsch ${pct(c.nurLaut.passed, c.nurLaut.n)}, beides falsch ${pct(c.beides.passed, c.beides.n)}`,
  )
}
console.log(`  ${((performance.now() - started) / 1000).toFixed(0)} s`)
