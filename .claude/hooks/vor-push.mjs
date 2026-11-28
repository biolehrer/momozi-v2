// Claude-Code-Hook (PreToolUse, Bash): läuft vor jedem Shell-Befehl von Claude. Enthält der Befehl ein `git push`,
// läuft vorher die Datenschutzprüfung (scripts/check-privacy.ts): Das Repo ist öffentlich, und schon ein gepushter
// Branch ist für alle sichtbar – das CI käme dafür zu spät. Bei einem Fund verhindert Exit-Code 2 den Push, und
// Claude bekommt die Meldung.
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

const command = String(input.tool_input?.command ?? '')
if (!/\bgit\b[^\n;&|]*\bpush\b/.test(command)) process.exit(0)

const run = spawnSync(process.execPath, ['scripts/check-privacy.ts'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })
if (run.status === 0) process.exit(0)

process.stderr.write(
  'Push gestoppt: Die Datenschutzprüfung hat etwas gefunden, das nicht ins öffentliche Repo gehört. ' +
    'Entfernen (steht es schon in einem Commit: den Commit neu schreiben) und erst dann pushen. ' +
    'Persönliches gehört in die privaten Projektdateien. Die Prüfung nicht umgehen; ist ein Fund unbedenklich, ' +
    'den Nutzer fragen.\n\n' +
    `${run.stdout ?? ''}${run.stderr ?? ''}`.trim() +
    '\n',
)
process.exit(2)
