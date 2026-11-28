// Übernimmt die Wortdaten aus Momozi (nur lesend):
//   HSK-Wortlisten (Bedeutungen von Hand geprüft)  -> public/data/words/hsk1..6.json + index.json
//   Wörterbuch HanDeDict (NICHT von Hand geprüft)   -> public/data/dict.json
//   Herkunft (Momozi-Commit, Datum)                 -> public/data/sources.json
//
// Momozi bleibt die Quelle für die Wortbedeutungen: Korrekturen dort (z. B. HSK 5/6) fließen mit einem neuen Lauf nach.
//
// Aufruf:  npm run import-words                          (Momozi-Stand auf GitHub, Branch main)
//          npm run import-words -- --ref <Commit|Branch>  (bestimmter Stand)
//          npm run import-words -- --from ../momozi       (lokaler Klon)

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, 'public', 'data')
const REPO = 'biolehrer/momozi'

const args = process.argv.slice(2)
const opt = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const from = opt('--from')
let ref = opt('--ref') ?? 'main'

async function resolveCommit() {
  if (from) return execFileSync('git', ['-C', from, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  if (/^[0-9a-f]{40}$/.test(ref)) return ref
  const res = await fetch(`https://api.github.com/repos/${REPO}/commits/${encodeURIComponent(ref)}`, {
    headers: { Accept: 'application/vnd.github+json' },
  })
  if (!res.ok) throw new Error(`Commit für ${ref} nicht gefunden (${res.status})`)
  return (await res.json()).sha
}

async function read(file, commit) {
  if (from) return fs.readFileSync(path.join(from, file), 'utf8')
  const res = await fetch(`https://raw.githubusercontent.com/${REPO}/${commit}/${file}`)
  if (!res.ok) throw new Error(`${file} nicht ladbar (${res.status})`)
  return res.text()
}

const SYLLABLE = /^(?:[a-zü]+[1-5]|r5?)$/ // Erhua-„r“ ggf. ohne Ton

function check(word, where) {
  const errs = []
  if (!word.s) errs.push('Zeichen fehlen')
  if (!word.m?.trim()) errs.push('Bedeutung fehlt')
  if (!word.n) errs.push('Pinyin fehlt')
  else for (const syl of word.n.toLowerCase().replace(/u:/g, 'ü').replace(/v/g, 'ü').split(' ')) if (!SYLLABLE.test(syl)) errs.push(`Silbe „${syl}“ ohne Ton`)
  if (errs.length) throw new Error(`${where} ${word.s} (${word.n}): ${errs.join(', ')}`)
}

const commit = await resolveCommit()
console.log(`Momozi-Stand: ${commit}${from ? ` (lokal: ${from})` : ''}`)

const index = JSON.parse(await read('public/data/sets/index.json', commit))
const outIndex = []
fs.mkdirSync(path.join(OUT, 'words'), { recursive: true })

for (const info of index) {
  const set = JSON.parse(await read(`public/data/sets/${info.id}.json`, commit))
  const level = Number(info.id.replace(/\D/g, ''))
  const seen = new Set()
  for (const w of set.words) {
    check(w, info.id)
    const key = `${w.s}|${w.n}`
    if (seen.has(key)) throw new Error(`${info.id}: doppelt ${key}`)
    seen.add(key)
  }
  if (set.words.length !== info.count) throw new Error(`${info.id}: ${set.words.length} Wörter, Index sagt ${info.count}`)
  // Felder unverändert übernehmen (gleiche Form wie in Momozi)
  const list = { id: info.id, name: info.name, level, verified: true, words: set.words }
  fs.writeFileSync(path.join(OUT, 'words', `${info.id}.json`), JSON.stringify(list))
  outIndex.push({ id: info.id, name: info.name, level, count: set.words.length })
  console.log(`  ${info.name}: ${set.words.length} Wörter`)
}
fs.writeFileSync(path.join(OUT, 'words', 'index.json'), JSON.stringify(outIndex))

const dict = await read('public/data/dict.json', commit)
const entries = JSON.parse(dict)
if (!Array.isArray(entries) || entries.some((e) => !Array.isArray(e) || e.length !== 3)) throw new Error('dict.json: unerwartetes Format')
fs.writeFileSync(path.join(OUT, 'dict.json'), dict)
console.log(`  Wörterbuch: ${entries.length} Einträge (ungeprüft)`)

const momoziSources = JSON.parse(await read('public/data/sources.json', commit))
fs.writeFileSync(
  path.join(OUT, 'sources.json'),
  JSON.stringify(
    {
      momoziRepo: REPO,
      momoziCommit: commit,
      imported: new Date().toISOString().slice(0, 10),
      handedictDate: momoziSources.handedictDate,
      hskCommit: momoziSources.hskCommit,
      verified: { 'words/*.json': true, 'dict.json': false },
    },
    null,
    2,
  ) + '\n',
)
console.log('Fertig.')
