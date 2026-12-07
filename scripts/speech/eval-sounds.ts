// Wie treffsicher ist der grobe Lautvergleich (src/lib/speech/sound.ts) und die Prüfung der Behauchung
// (src/lib/speech/onset.ts)? Vergleicht Aufnahmen mit bekannter Silbe gegen die Vorlagen
// (public/data/speech/silben.json) und zählt:
// - wie oft richtige Aussprache abgelehnt wird (jede Aufnahme gegen ihre eigene Silbe),
// - wie oft eine falsche Silbe durchgeht (jede Aufnahme gegen alle anderen Silben), getrennt nach grob, mittel, fein
//   (syllable.ts), dazu zwei Anlautfehler: Verschlusslaut vor dem Vokal (bai statt ai) und statt m/n (bai statt mai),
// - bei der Behauchung: wie oft p/t/k/q/c/ch als zu schwach gelten und wie oft b/d/g/j/z/zh dort durchgehen würden.
// Ziel: kaum Richtiges ablehnen, grob Falsches meist erkennen.
// Läuft nicht im CI (braucht ffmpeg und lokale Aufnahmen); damit wurden SOUND_THRESHOLD, ONSET_THRESHOLD,
// UNASPIRATED_MAX und AFFRICATE_MAX gewählt. Die Behauchung wird je Paar ausgegeben (p/b, t/d, …).
//
//   node scripts/speech/eval-sounds.ts --index ../momozi/public/data/audio.json --base ../momozi/public/audio --source tan
//   … --filter "highpass=f=180,equalizer=f=3000:t=q:w=1:g=6"   (Handy-Klang)
//   … --filter "aresample=48000,asetrate=40800,atempo=1.17647,aresample=48000"   (tiefere Stimme)
//
// --index/--base/--source wie bei eval-tones.ts; --templates (Standard public/data/speech/silben.json);
// --step nur jede n-te Aufnahme; --threshold andere Schwelle(n), --onset andere Schwelle der Anlaut-Stufe
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { checkAspiration, highBand, UNASPIRATED_MAX } from '../../src/lib/speech/onset.ts'
import { trackPitch } from '../../src/lib/speech/pitch.ts'
import { decodeTemplates, marginsFor, ONSET_THRESHOLD, SOUND_THRESHOLD, soundVerdict, syllableOfKey, templateDistances, type TemplateFile } from '../../src/lib/speech/sound.ts'
import { parseSyllable, soundTier } from '../../src/lib/speech/syllable.ts'
import { checkSyllable } from '../../src/lib/speech/tone-check.ts'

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
const onsetThreshold = Number(args.get('onset') ?? ONSET_THRESHOLD)
const STOPS = new Set(['b', 'd', 'g', 'p', 't', 'k'])
/** unbehauchter Partner je behauchtem Anlaut */
const PARTNER: Record<string, string> = { p: 'b', t: 'd', k: 'g', q: 'j', c: 'z', ch: 'zh' }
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
const wrong = thresholds.map(
  () =>
    ({
      grob: { n: 0, passed: 0 },
      mittel: { n: 0, passed: 0 },
      fein: { n: 0, passed: 0 },
      vorVokal: { n: 0, passed: 0 },
      stattNasal: { n: 0, passed: 0 },
    }) as Record<string, { n: number; passed: number }>,
)
/** je behauchtem Anlaut: richtig gesprochen (n, davon als zu schwach abgelehnt) und Partner statt seiner (n, davon erkannt) */
const pairs: Record<string, { n: number; weak: number; partner: number; caught: number }> = {}
for (const k of Object.keys(PARTNER)) pairs[k] = { n: 0, weak: 0, partner: 0, caught: 0 }
const passedGross = new Set<string>()
let silent = 0
const started = performance.now()
for (const [key, e] of items) {
  const ff = ['-v', 'quiet', '-i', path.join(base, e.f), ...(filter ? ['-af', filter] : []), '-f', 'f32le', '-ac', '1', '-ar', String(RATE), 'pipe:1']
  const buf = execFileSync('ffmpeg', ff, { maxBuffer: 1 << 26 })
  const samples = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
  const said = syllableOfKey(key)
  // Behauchung: am ersten stimmhaften Messpunkt der Silbe, wie in der App
  const track = trackPitch(samples, RATE)
  const syl = checkSyllable(track)
  if (syl.status === 'ok') {
    const start = syl.region![0]
    const ini = parseSyllable(said).initial
    const high = highBand(samples, RATE, track.times)
    if (UNASPIRATED_MAX[ini] !== undefined && pairs[ini]) {
      pairs[ini].n++
      if (checkAspiration(track, start, said, high) === 'weak') pairs[ini].weak++
    }
    const asTarget = Object.keys(PARTNER).find((k) => PARTNER[k] === ini)
    if (asTarget) {
      pairs[asTarget].partner++
      if (checkAspiration(track, start, asTarget + parseSyllable(said).final, high) === 'weak') pairs[asTarget].caught++
    }
  }
  const d = templateDistances(samples, RATE, templates)
  if (!d) {
    silent++
    continue
  }
  const ps = parseSyllable(said)
  for (const target of syllables) {
    const { margin, onsetMargin } = marginsFor(target, d, templates)
    const tier = target === said ? 'richtig' : soundTier(target, said)
    if (tier === 'gleich') continue
    const pt = parseSyllable(target)
    const sameFinalStop = tier === 'grob' && ps.final === pt.final && STOPS.has(ps.initial)
    thresholds.forEach((th, k) => {
      const ok = soundVerdict(margin, onsetMargin, th, onsetThreshold) === 'ok'
      if (tier === 'richtig') {
        right[k].n++
        if (!ok) right[k].rejected++
      } else {
        wrong[k][tier].n++
        if (ok) wrong[k][tier].passed++
        if (ok && k === 0 && tier === 'grob') passedGross.add(`${said}→${target}`)
        const special = sameFinalStop && pt.initial === '' ? 'vorVokal' : sameFinalStop && (pt.initial === 'm' || pt.initial === 'n') ? 'stattNasal' : ''
        if (special) {
          wrong[k][special].n++
          if (ok) wrong[k][special].passed++
        }
      }
    })
  }
}
const pct = (a: number, b: number) => `${((100 * a) / Math.max(1, b)).toFixed(1).padStart(5)} %`
console.log(`${items.length} Aufnahmen${filter ? `, Filter ${filter}` : ''}, ohne auswertbaren Laut ${silent}`)
thresholds.forEach((th, k) => {
  const w = wrong[k]
  console.log(`  Schwelle ${String(th).padEnd(5)} richtig abgelehnt ${pct(right[k].rejected, right[k].n)} | falsch durch: grob ${pct(w.grob.passed, w.grob.n)}  mittel ${pct(w.mittel.passed, w.mittel.n)}  fein ${pct(w.fein.passed, w.fein.n)}`)
  console.log(`  ${''.padEnd(15)} Anlaut (Stufe ${onsetThreshold}): b/d/g/p/t/k vor dem Vokal durch ${pct(w.vorVokal.passed, w.vorVokal.n)}, statt m/n durch ${pct(w.stattNasal.passed, w.stattNasal.n)}`)
})
const sum = Object.values(pairs).reduce((a, p) => ({ n: a.n + p.n, weak: a.weak + p.weak, partner: a.partner + p.partner, caught: a.caught + p.caught }), { n: 0, weak: 0, partner: 0, caught: 0 })
console.log(`  Behauchung: p/t/k/q/c/ch als zu schwach abgelehnt ${pct(sum.weak, sum.n)} (${sum.n}) | b/d/g/j/z/zh statt behaucht erkannt ${pct(sum.caught, sum.partner)} (${sum.partner})`)
for (const [k, p] of Object.entries(pairs))
  console.log(`    ${k.padEnd(2)}: richtig abgelehnt ${pct(p.weak, p.n)} (${p.n}) | ${PARTNER[k].padEnd(2)} statt ${k.padEnd(2)} erkannt ${pct(p.caught, p.partner)} (${p.partner})`)
console.log(`  Beispiele grob durchgerutscht bei Schwelle ${thresholds[0]} (gesagt→verlangt): ${[...passedGross].slice(0, 15).join(', ')}`)
console.log(`  ${((performance.now() - started) / 1000).toFixed(0)} s`)
