// Wie gut erkennt der Satzvergleich (src/lib/speech/shadow.ts) Abweichungen? Vorlage ist die Frauenstimme, „gesprochen“
// wird mit der Männerstimme (anderer Sprecher, andere Stimmlage). Fälle:
// - richtig: derselbe Satz → kein Wort sollte auffallen;
// - Ton eingebaut: in einem einsilbigen Wort die gemessene Tonhöhe durch einen idealen Tonverlauf ersetzt, einmal mit
//   gleichem Ton (Gegenprobe: wie einzeln gesprochen), einmal mit anderem Ton (soll auffallen);
// - Wort ausgelassen, letztes Wort fehlt (soll an der Stelle auffallen);
// - anderes Wort: Abwandlung des Satzes, die sich in genau einem Wort unterscheidet (soll an der Stelle auffallen);
// - anderer Satz: ein ganz anderer Satz ähnlicher Länge (soll weitgehend auffallen).
// Läuft nicht im CI (braucht ffmpeg und die Aufnahmen aus momozi-audio).
//
//   node scripts/speech/eval-shadow.ts --audio ../momozi-audio [--step 3] [--level hsk1] [--swap] [--dump werte.json]
//
// --swap: Männerstimme als Vorlage, Frauenstimme spricht.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { compareSentence, type ShadowResult } from '../../src/lib/speech/shadow.ts'
import { trackPitch } from '../../src/lib/speech/pitch.ts'
import { targetCurve, type Tone } from '../../src/lib/speech/tone-check.ts'

const args = new Map<string, string>()
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i].replace(/^--/, '')
  const v = process.argv[i + 1]
  if (v === undefined || v.startsWith('--')) args.set(k, '1')
  else {
    args.set(k, v)
    i++
  }
}
const base = args.get('audio')
if (!base) {
  console.error('Aufruf: node scripts/speech/eval-shadow.ts --audio <momozi-audio> [--step 3] [--level hsk1] [--swap]')
  process.exit(1)
}
const step = Number(args.get('step') ?? 1)
const level = args.get('level') ?? 'hsk1'
const swap = args.has('swap')
const RATE = 24000
/** Halbtöne je Chao-Stufe in targetCurve (tone-check.ts) */
const CHAO_STEP = 2.5

interface Entry {
  f: string
  p: string
  t?: [number, number][]
}
interface Index {
  sentences: Record<string, Entry>
  syllables: Record<string, { f: string }>
}
const female = JSON.parse(fs.readFileSync(path.join(base, 'index.json'), 'utf8')) as Index
const male = JSON.parse(fs.readFileSync(path.join(base, 'index-m.json'), 'utf8')) as Index
const [refIdx, ownIdx] = swap ? [male, female] : [female, male]

interface Sentence {
  id: string
  words: string[]
  spoken: string
}
const content = JSON.parse(fs.readFileSync(`content/${level}/sentences.json`, 'utf8')) as { sentences: Sentence[] }
const byId = new Map(content.sentences.map((s) => [s.id, s]))

function decode(file: string, filter?: string): Float32Array {
  const ff = [
    '-v',
    'quiet',
    '-i',
    path.join(base!, file),
    ...(filter ? ['-af', filter] : []),
    '-f',
    'f32le',
    '-ac',
    '1',
    '-ar',
    String(RATE),
    'pipe:1',
  ]
  const buf = execFileSync('ffmpeg', ff, { maxBuffer: 1 << 26 })
  return new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
}
/** Wörter des gesprochenen Texts: je Wort die Silben mit Tonzahl */
const spokenWords = (p: string) =>
  p.split('/').map((w) =>
    w
      .replace(/[^a-z0-9 ]/gi, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean),
  )

const ids = content.sentences
  .filter((s) => /-l\d+-s\d+$/.test(s.id) && refIdx.sentences[s.id]?.t && ownIdx.sentences[s.id]?.t)
  .map((s) => s.id)
  .filter((_, i) => i % step === 0)

const cache = new Map<string, Float32Array>()
const load = (idx: Index, id: string) => {
  const key = `${idx === female ? 'f' : 'm'}:${id}`
  let x = cache.get(key)
  if (!x) cache.set(key, (x = decode(idx.sentences[id].f)))
  return x
}
const times = (e: Entry) => e.t!.map(([a, b]): [number, number] => [a / 1000, b / 1000])

type Bucket = {
  words: number
  flagged: number
  sentences: number
  anyFlag: number
}
const bucket = (): Bucket => ({
  words: 0,
  flagged: 0,
  sentences: 0,
  anyFlag: 0,
})
const stats = {
  richtig: bucket(),
  gegenprobe: { hit: 0, n: 0, others: bucket() },
  tonFalsch: {
    hit: 0,
    melody: 0,
    n: 0,
    others: bucket(),
    pairs: new Map<string, { n: number; hit: number }>(),
  },
  anderesWort: { hit: 0, n: 0, others: bucket() },
  ausgelassen: { hit: 0, missing: 0, n: 0, others: bucket() },
  letztesFehlt: { hit: 0, n: 0, others: bucket() },
  andererSatz: bucket(),
}
const flagged = (r: ShadowResult, i: number) =>
  r.status === 'other' || (!!r.words[i] && r.words[i].verdict !== 'ok' && r.words[i].verdict !== 'unclear')
let otherFalse = 0
let otherHit = 0
let otherN = 0
function count(b: Bucket, r: ShadowResult, skip = -1) {
  b.sentences++
  let any = false
  r.words.forEach((w, i) => {
    if (i === skip) return
    b.words++
    if (flagged(r, i)) {
      b.flagged++
      any = true
    }
  })
  if (any) b.anyFlag++
}
const shapes: Record<string, unknown>[] = []
const note = (kind: string, r: ShadowResult, i: number, info = '') => {
  const w = r.words[i]
  const mean = r.words.reduce((s, x) => s + x.sound, 0) / Math.max(1, r.words.length)
  const part = (j: number) => {
    const [a, b] = r.spans[j]?.ref ?? [0, 0]
    const k0 = Math.round((a - r.curveStart) / 0.01)
    const k1 = Math.round((b - r.curveStart) / 0.01)
    return {
      ref: r.refCurve.slice(Math.max(0, k0), k1),
      own: r.ownCurve.slice(Math.max(0, k0), k1),
    }
  }
  const { ref, own } = part(i)
  const nb = [i - 1, i + 1].filter((j) => j >= 0 && j < r.words.length).map(part)
  if (w)
    shapes.push({
      kind,
      info,
      shape: w.shape,
      local: w.local,
      level: w.level,
      sound: w.sound,
      mean,
      stretch: w.stretch,
      verdict: w.verdict,
      n: r.words.length,
      ref,
      own,
      nb,
    })
}

const started = performance.now()
let k = 0
for (const id of ids) {
  const ref = { samples: load(refIdx, id), sampleRate: RATE }
  const refT = times(refIdx.sentences[id])
  const ownSamples = load(ownIdx, id)
  // richtig
  const ok = compareSentence(ref, { samples: ownSamples, sampleRate: RATE }, refT)
  count(stats.richtig, ok)
  if (ok.status === 'other') otherFalse++

  // Wort ausgelassen (nicht das erste oder letzte) und letztes Wort fehlt
  {
    const t = times(ownIdx.sentences[id])
    if (t.length >= 3) {
      const wi = Math.floor(t.length / 2)
      const a = Math.round(t[wi][0] * RATE)
      const b = Math.round(t[wi + 1][0] * RATE)
      const cut = new Float32Array(ownSamples.length - (b - a))
      cut.set(ownSamples.subarray(0, a), 0)
      cut.set(ownSamples.subarray(b), a)
      const r = compareSentence(ref, { samples: cut, sampleRate: RATE }, refT)
      stats.ausgelassen.n++
      if (flagged(r, wi)) stats.ausgelassen.hit++
      if (r.words[wi]?.verdict === 'missing') stats.ausgelassen.missing++
      count(stats.ausgelassen.others, r, wi)
    }
    if (t.length >= 2) {
      const last = t.length - 1
      const r = compareSentence(
        ref,
        {
          samples: ownSamples.slice(0, Math.round(t[last][0] * RATE)),
          sampleRate: RATE,
        },
        refT,
      )
      stats.letztesFehlt.n++
      if (flagged(r, last)) stats.letztesFehlt.hit++
      count(stats.letztesFehlt.others, r, last)
    }
  }
  ok.words.forEach((_, i) => note('richtig', ok, i))

  // Ton eingebaut: in jedem einsilbigen Wort mit vollem Ton die Tonhöhe der Männeraufnahme durch einen idealen Verlauf
  // ersetzen (Chao-Werte wie im Tonbild der Wörter, auf die Spannweite des Sprechers gebracht): mit dem richtigen Ton
  // (Gegenprobe: Lernende sprechen den Ton oft wie einzeln) und mit jedem anderen
  const words = spokenWords(ownIdx.sentences[id].p)
  const ownT = times(ownIdx.sentences[id])
  const ownTrack = trackPitch(ownSamples, RATE)
  const voiced = [...ownTrack.f0].filter((f) => f > 0).sort((x, y) => x - y)
  const med = voiced[Math.floor(voiced.length / 2)]
  const spread = 12 * Math.log2(voiced[Math.floor(voiced.length * 0.9)] / voiced[Math.floor(voiced.length * 0.1)])
  words.forEach((w, wi) => {
    if (w.length !== 1 || !/[1-4]$/.test(w[0]) || !ownT[wi] || ownT[wi][1] - ownT[wi][0] <= 0.12) return
    const tone = Number(w[0].slice(-1)) as Tone
    const [t0, t1] = ownT[wi]
    const idx: number[] = []
    ownTrack.times.forEach((t, i) => {
      if (t >= t0 && t <= t1 && ownTrack.f0[i] > 0) idx.push(i)
    })
    if (idx.length < 5) return
    for (const t of [1, 2, 3, 4] as Tone[]) {
      const curve = targetCurve(t, 'alone', idx.length)
      const f0 = Float32Array.from(ownTrack.f0)
      // Chao 1–5 entspricht etwa der Spannweite des Sprechers (10.–90. Perzentil)
      idx.forEach((i, k) => (f0[i] = med * 2 ** (((curve[k] / (4 * CHAO_STEP)) * spread) / 12)))
      const r = compareSentence(ref, { samples: ownSamples, sampleRate: RATE, track: { ...ownTrack, f0 } }, refT)
      if (t === tone) {
        stats.gegenprobe.n++
        if (flagged(r, wi)) stats.gegenprobe.hit++
        count(stats.gegenprobe.others, r, wi)
        note('gegenprobe', r, wi, `${tone}`)
      } else {
        stats.tonFalsch.n++
        if (flagged(r, wi)) stats.tonFalsch.hit++
        if (r.words[wi]?.verdict === 'melody') stats.tonFalsch.melody++
        count(stats.tonFalsch.others, r, wi)
        note('tonFalsch', r, wi, `${tone}→${t}`)
        const key = `${tone}→${t}`
        const p = stats.tonFalsch.pairs.get(key) ?? { n: 0, hit: 0 }
        p.n++
        if (flagged(r, wi)) p.hit++
        stats.tonFalsch.pairs.set(key, p)
      }
    }
  })

  // anderes Wort: Abwandlung mit genau einem anderen Wort
  const s = byId.get(id)!
  const lesson = id.replace(/-s\d+$/, '')
  const variant = content.sentences.find(
    (v) =>
      v.id.startsWith(`${lesson}-v`) &&
      v.words.length === s.words.length &&
      v.words.filter((w, i) => w !== s.words[i]).length === 1 &&
      ownIdx.sentences[v.id] &&
      spokenWords(v.spoken).length === refT.length,
  )
  if (variant) {
    const at = variant.words.findIndex((w, i) => w !== s.words[i])
    const r = compareSentence(ref, { samples: load(ownIdx, variant.id), sampleRate: RATE }, refT)
    stats.anderesWort.n++
    if (flagged(r, at)) stats.anderesWort.hit++
    count(stats.anderesWort.others, r, at)
    note('anderesWort', r, at)
  }

  // anderer Satz ähnlicher Länge
  const dur = refT[refT.length - 1][1] - refT[0][0]
  const other = ids.find((o) => {
    if (o === id || o.replace(/-s\d+$/, '') === lesson) return false
    const t = times(ownIdx.sentences[o])
    const d = t[t.length - 1][1] - t[0][0]
    return Math.abs(d - dur) < 0.15 * dur
  })
  if (other) {
    const r = compareSentence(ref, { samples: load(ownIdx, other), sampleRate: RATE }, refT)
    count(stats.andererSatz, r)
    otherN++
    if (r.status === 'other') otherHit++
    r.words.forEach((_, i) => note('andererSatz', r, i))
  }
  if (++k % 20 === 0) console.error(`${k}/${ids.length}`)
}

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)} %` : '–')
const show = (name: string, b: Bucket) =>
  console.log(`${name}: Wörter auffällig ${pct(b.flagged, b.words)} (${b.flagged}/${b.words}), Sätze mit Auffälligem ${pct(b.anyFlag, b.sentences)}`)
console.log(`${ids.length} Sätze (${level}), Vorlage ${swap ? 'Männer' : 'Frauen'}stimme, ${((performance.now() - started) / 1000).toFixed(0)} s`)
show('richtig', stats.richtig)
console.log(`Gegenprobe (gleicher Ton eingebaut): Wort auffällig ${pct(stats.gegenprobe.hit, stats.gegenprobe.n)} (${stats.gegenprobe.n})`)
show('  übrige Wörter', stats.gegenprobe.others)
console.log(
  `Ton falsch eingebaut: erkannt ${pct(stats.tonFalsch.hit, stats.tonFalsch.n)}, davon als Melodie ${pct(stats.tonFalsch.melody, stats.tonFalsch.n)} (${stats.tonFalsch.n})`,
)
for (const [p, v] of [...stats.tonFalsch.pairs].sort()) console.log(`  ${p}: ${pct(v.hit, v.n)} (${v.n})`)
show('  übrige Wörter', stats.tonFalsch.others)
console.log(`anderes Wort: erkannt ${pct(stats.anderesWort.hit, stats.anderesWort.n)} (${stats.anderesWort.n})`)
show('  übrige Wörter', stats.anderesWort.others)
console.log(
  `Wort ausgelassen: erkannt ${pct(stats.ausgelassen.hit, stats.ausgelassen.n)}, davon als fehlend ${pct(stats.ausgelassen.missing, stats.ausgelassen.n)} (${stats.ausgelassen.n})`,
)
show('  übrige Wörter', stats.ausgelassen.others)
console.log(`letztes Wort fehlt: erkannt ${pct(stats.letztesFehlt.hit, stats.letztesFehlt.n)} (${stats.letztesFehlt.n})`)
show('  übrige Wörter', stats.letztesFehlt.others)
show('anderer Satz', stats.andererSatz)
console.log(`„anderer Satz“ erkannt: ${pct(otherHit, otherN)} (${otherN}); richtiger Satz fälschlich so: ${pct(otherFalse, stats.richtig.sentences)}`)
if (args.has('dump')) fs.writeFileSync(args.get('dump')!, JSON.stringify(shapes))
