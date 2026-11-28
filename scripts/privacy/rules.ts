// Regeln der Datenschutzprüfung. Das Repo ist öffentlich (die App läuft über GitHub Pages), und schon ein
// gepushter Branch ist für alle sichtbar. Die Regeln schlagen auf typische Muster an, die nicht hineingehören:
// E-Mail-Adressen, Links zu privaten Seiten, Pfade auf einem persönlichen Rechner und Zugangsschlüssel.
// Arbeitsvorlieben oder Angaben zu Personen erkennt keine Mustersuche; dafür gilt die Regel in CLAUDE.md.
//
// Die Muster sind bewusst allgemein gehalten: Persönliches selbst (Namen, echte Adressen) darf auch hier nicht
// stehen. Wer eine Ausnahme ergänzt, lockert die Prüfung und braucht dafür die Freigabe des Nutzers (CLAUDE.md).
// scripts/check-privacy.ts wendet die Regeln auf alle Dateien an, rules.test.ts prüft, dass sie anschlagen.

export type Problems = string[]

/** Nicht durchsucht: von npm erzeugt, enthält nur Angaben fremder Pakete (z. B. Kontaktadressen ihrer Autoren) */
export const SKIPPED_FILES: readonly RegExp[] = [/^package-lock\.json$/]

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g

/** Unbedenkliche Adressen: Ersatzadressen ohne Postfach und die reservierten Beispiel-Domains (RFC 2606) */
const ALLOWED_EMAILS: readonly RegExp[] = [
  /^noreply@anthropic\.com$/i,
  /^noreply@github\.com$/i,
  /@users\.noreply\.github\.com$/i,
  /@(?:[A-Za-z0-9-]+\.)*example\.(?:com|org|net)$/i,
]

const PATTERNS: readonly { name: string; re: RegExp }[] = [
  // Unterhaltungen, Projekte, Artifacts und Sessions bei Claude; die Produktseite …/code allein ist unbedenklich
  { name: 'Link zu einer privaten Claude-Seite', re: /claude\.ai\/(?:artifact|chat|project|share|code\/[\w-]+)/g },
  { name: 'Link zu einem Google-Dokument', re: /(?:docs\.google\.com\/(?:document|spreadsheets|presentation|forms)|drive\.google\.com\/(?:file|drive|open))\b/g },
  { name: 'Pfad auf einem persönlichen Rechner', re: /\/Users\/[^/\s"'`]+|\b[A-Za-z]:\\{1,2}Users\\{1,2}[^\\\s"'`]+/g },
  {
    name: 'Zugangsschlüssel',
    re: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}|hf_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|xox[abprs]-[A-Za-z0-9-]{10,})/g,
  },
  { name: 'privater Schlüssel', re: /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/g },
]

/** Binärdateien (Bilder, Schriften) überspringen: Sie enthalten in den ersten Bytes eine Null */
export function isBinary(buf: Uint8Array): boolean {
  return buf.subarray(0, 8000).includes(0)
}

/** Art jedes Funds in einer Zeile (leer = nichts gefunden) */
export function scanLine(line: string): string[] {
  const found: string[] = []
  for (const [email] of line.matchAll(EMAIL)) {
    if (!ALLOWED_EMAILS.some((re) => re.test(email))) found.push('E-Mail-Adresse')
  }
  for (const { name, re } of PATTERNS) {
    for (const _ of line.matchAll(re)) found.push(name)
  }
  return found
}

/**
 * Durchsucht einen Text. Die Meldungen nennen nur Datei, Zeile und Art des Funds, nie den Fund selbst:
 * Die Ausgabe des CI ist bei einem öffentlichen Repo ebenfalls öffentlich.
 */
export function scanText(file: string, text: string): Problems {
  return text.split('\n').flatMap((line, i) => scanLine(line).map((kind) => `${file}:${i + 1}: ${kind}`))
}

export interface AddedLine {
  file: string
  line: number
  text: string
}

/**
 * Hinzugefügte Zeilen aus einem Patch ohne Kontextzeilen (`git log -p -U0` bzw. `git diff -U0`), mit ihrer
 * Zeilennummer in der neuen Fassung der Datei. Gelöschte Dateien und Binärdateien liefern keine Zeilen.
 */
export function addedLines(patch: string): AddedLine[] {
  const added: AddedLine[] = []
  let file: string | null = null
  let inHeader = false // zwischen "diff --git" und dem ersten "@@": dort ist "+++ " der Dateiname, kein Inhalt
  let next = 0
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ')) {
      file = null
      inHeader = true
    } else if (inHeader && line.startsWith('+++ ')) {
      const name = line.slice(4).replace(/\t$/, '')
      file = name === '/dev/null' ? null : name.replace(/^b\//, '')
    } else if (line.startsWith('@@')) {
      inHeader = false
      next = Number(/\+(\d+)/.exec(line)?.[1] ?? 0)
    } else if (!inHeader && file && line.startsWith('+')) added.push({ file, line: next++, text: line.slice(1) })
    else if (!inHeader && file && line.startsWith(' ')) next++
  }
  return added
}
