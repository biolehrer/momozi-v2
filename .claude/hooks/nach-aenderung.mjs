// Claude-Code-Hook (PostToolUse): läuft nach jeder Dateiänderung durch Claude.
// Prüft sofort nur, was schnell geht und gleich etwas aussagt:
//   Inhaltsdateien (public/data/, content/, Prüfregeln) -> Inhaltsprüfung
//   JSON-Dateien mit Daten oder Einstellungen          -> gültiges JSON
// Bei einem Fehler Exit-Code 2: Claude bekommt die Meldung und behebt sie (Exit 1 würde nur angezeigt).
// Typprüfung, Tests und Build laufen gesammelt vor dem Abschluss (vor-abschluss.mjs) und im CI.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const ROOT = path.resolve(import.meta.dirname, '../..')

let input = {}
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'))
} catch {
  process.exit(0)
}

const file = input.tool_input?.file_path ?? input.tool_input?.notebook_path
if (typeof file !== 'string') process.exit(0)
const rel = path.relative(ROOT, path.resolve(input.cwd ?? process.cwd(), file)).split(path.sep).join('/')
if (rel.startsWith('../') || path.isAbsolute(rel)) process.exit(0)

function fail(message) {
  process.stderr.write(`${message.trim()}\n`)
  process.exit(2)
}

const isData = /^(public\/data|content|scripts\/content)\//.test(rel)
if (rel.endsWith('.json') && (isData || rel === 'package.json' || rel === '.claude/settings.json')) {
  try {
    JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
  } catch (e) {
    fail(`${rel} ist kein gültiges JSON: ${e.message}`)
  }
}

if (isData || rel === 'scripts/check-content.ts') {
  const run = spawnSync(process.execPath, ['scripts/check-content.ts'], { cwd: ROOT, encoding: 'utf8' })
  if (run.status !== 0) fail(`Inhaltsprüfung nach der Änderung an ${rel} nicht bestanden:\n${run.stdout}${run.stderr}`)
}
