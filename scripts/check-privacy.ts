// Datenschutzprüfung: sucht nach Mustern, die in ein öffentliches Repo nicht gehören (Regeln in
// scripts/privacy/rules.ts). Aufruf: npm run check:privacy   (Exit-Code 1, wenn etwas gefunden wird)
//
// Durchsucht werden
//   1. alle Dateien, die im Repo sind oder bei einem Commit hineinkämen (versioniert und neu, nicht ignoriert),
//   2. alle Commits, die noch nicht auf main sind (der eigene Branch vor dem Push, im CI die Commits des Pull
//      Requests). Was dort hinzugefügt und später wieder gelöscht wurde, steht trotzdem in der Historie und ist
//      nach dem Push öffentlich.
// Der Claude-Hook .claude/hooks/vor-push.mjs führt die Prüfung vor jedem `git push` aus, das CI bei jedem PR.

import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { addedLines, isBinary, scanLine, scanText, SKIPPED_FILES, type Problems } from './privacy/rules.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const BASE = 'origin/main'
const MAX_SHOWN = 100

function git(args: string[]): { ok: boolean; out: string } {
  const run = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 })
  return { ok: run.status === 0, out: run.stdout ?? '' }
}
const skipped = (file: string) => SKIPPED_FILES.some((re) => re.test(file))

const problems: Problems = []

// 1. Dateien
let scanned = 0
const files = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard'])
  .out.split('\0')
  .filter((f) => f && !skipped(f))
for (const file of files) {
  let buf: Buffer
  try {
    buf = fs.readFileSync(path.join(ROOT, file))
  } catch {
    continue // im Arbeitsverzeichnis gelöscht
  }
  if (isBinary(buf)) continue
  scanned++
  problems.push(...scanText(file, buf.toString('utf8')))
}

// 2. Commits, die noch nicht auf main sind
let commits = -1 // -1: nicht geprüft, weil origin/main fehlt
if (git(['rev-parse', '--verify', '--quiet', `${BASE}^{commit}`]).ok) {
  const log = git(['-c', 'core.quotePath=false', 'log', '-p', '-U0', '--no-color', '--no-ext-diff', '--format=%x00%h', `${BASE}..HEAD`])
  commits = 0
  for (const chunk of log.out.split('\0').filter(Boolean)) {
    const nl = chunk.indexOf('\n')
    const sha = nl < 0 ? chunk : chunk.slice(0, nl)
    commits++
    for (const { file, line, text } of addedLines(nl < 0 ? '' : chunk.slice(nl + 1))) {
      if (skipped(file)) continue
      for (const kind of scanLine(text)) problems.push(`Commit ${sha}, ${file}:${line}: ${kind}`)
    }
  }
}

const what =
  `${scanned.toLocaleString('de-DE')} Dateien` +
  (commits < 0 ? ` (Commits nicht geprüft: ${BASE} fehlt)` : ` und ${commits} Commit${commits === 1 ? '' : 's'} seit ${BASE}`)
console.log('Datenschutzprüfung')
if (!problems.length) {
  console.log(`  ✓ ${what} ohne Fund`)
  console.log('\nBestanden.')
} else {
  console.log(`  ✗ ${what} durchsucht`)
  for (const p of problems.slice(0, MAX_SHOWN)) console.log(`      ${p}`)
  if (problems.length > MAX_SHOWN) console.log(`      … und ${problems.length - MAX_SHOWN} weitere`)
  console.log(
    `\nNicht bestanden: ${problems.length} Fund${problems.length === 1 ? '' : 'e'}. ` +
      'Persönliches gehört nicht ins öffentliche Repo, sondern in die privaten Projektdateien (CLAUDE.md). ' +
      'Steht es schon in einem Commit, reicht Löschen nicht: den Commit vor dem Push neu schreiben.',
  )
  process.exitCode = 1
}
