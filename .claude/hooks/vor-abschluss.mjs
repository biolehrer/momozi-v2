// Claude-Code-Hook (Stop): läuft, bevor Claude eine Antwort abschließt.
// Gibt es im Repo Änderungen, die noch nicht geprüft sind, laufen alle Prüfungen (npm run verify: Typprüfung,
// Tests, Inhaltsprüfung, Build). Schlagen sie fehl, verhindert Exit-Code 2 den Abschluss, und Claude bekommt die
// Fehlermeldung, um sie zu beheben. Nach 3 Fehlversuchen in Folge für denselben Stand lässt der Hook los, damit
// nichts endlos läuft; dann bleibt das CI als Sperre.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'

const ROOT = path.resolve(import.meta.dirname, '../..')
const MAX_BLOCKS = 3
const STATE_FILE = path.join(ROOT, 'node_modules', '.cache', 'momozi-hooks', 'verify.json')

let input = {}
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'))
} catch {
  /* ohne Eingabe weiter */
}
const session = String(input.session_id ?? 'ohne-sitzung')

const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30 })

const head = git('rev-parse', 'HEAD')
if (head.status !== 0) process.exit(0) // kein Git-Repo: nichts zu tun
const status = git('status', '--porcelain').stdout

// Nichts Eigenes zu prüfen: keine Änderungen und der Stand ist schon auf main (dort prüft das CI)
if (!status.trim() && git('merge-base', '--is-ancestor', 'HEAD', 'origin/main').status === 0) process.exit(0)

// Fingerabdruck des Stands: Commit + Änderungen + neue Dateien
const hash = crypto.createHash('sha256')
hash.update(head.stdout)
hash.update(git('diff', 'HEAD', '--binary').stdout)
for (const f of git('ls-files', '--others', '--exclude-standard', '-z').stdout.split('\0').filter(Boolean)) {
  hash.update(`\0${f}\0`)
  try {
    hash.update(fs.readFileSync(path.join(ROOT, f)))
  } catch {
    /* inzwischen gelöscht */
  }
}
const fingerprint = hash.digest('hex')

let state = { green: '', gaveUp: '', blocks: {} }
try {
  state = { ...state, ...JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) }
} catch {
  /* noch kein Zustand */
}
function save() {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true })
    fs.writeFileSync(STATE_FILE, JSON.stringify(state))
  } catch {
    /* ohne node_modules kein Zustand */
  }
}

if (state.green === fingerprint || state.gaveUp === fingerprint) process.exit(0)

function block(message) {
  const n = (state.blocks[session] ?? 0) + 1
  if (n > MAX_BLOCKS) {
    state.blocks[session] = 0
    state.gaveUp = fingerprint
    save()
    process.stdout.write(
      JSON.stringify({
        systemMessage: `Die automatischen Prüfungen sind nach ${MAX_BLOCKS} Versuchen noch rot. Claude hört trotzdem auf; das CI blockiert den Pull Request, bis sie bestanden sind.`,
      }),
    )
    process.exit(0)
  }
  state.blocks[session] = n
  save()
  process.stderr.write(
    `Die automatischen Prüfungen (npm run verify) sind nicht bestanden – Versuch ${n} von ${MAX_BLOCKS}. ` +
      `Bitte die Ursache beheben, bevor du abschließt. Prüfungen nicht abschwächen, überspringen oder Ausnahmen ` +
      `ohne Beleg eintragen; wenn sich etwas nicht beheben lässt, das offen sagen.\n\n${message.trim()}\n`,
  )
  process.exit(2)
}

if (!fs.existsSync(path.join(ROOT, 'node_modules'))) block('Abhängigkeiten fehlen: zuerst `npm ci` ausführen.')

const run = spawnSync('npm', ['run', 'verify'], {
  cwd: ROOT,
  encoding: 'utf8',
  maxBuffer: 1 << 26,
  shell: process.platform === 'win32',
})
if (run.status === 0) {
  state.green = fingerprint
  state.blocks[session] = 0
  save()
  process.exit(0)
}
const output = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim().split('\n')
block((output.length > 80 ? ['…', ...output.slice(-80)] : output).join('\n'))
