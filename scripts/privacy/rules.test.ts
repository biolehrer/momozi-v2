// Prüft die Datenschutzregeln: Sie müssen typische Funde melden und Unbedenkliches durchlassen.
// Die Beispiele für Funde werden erst zur Laufzeit zusammengesetzt, damit diese Datei die Prüfung selbst besteht.
import { describe, expect, it } from 'vitest'
import { addedLines, isBinary, scanLine, scanText } from './rules.ts'

const j = (...parts: string[]) => parts.join('')

describe('scanText', () => {
  it('meldet E-Mail-Adressen', () => {
    expect(scanText('a.md', j('Kontakt: jemand.muster', '@', 'gmx.de'))).toEqual(['a.md:1: E-Mail-Adresse'])
    expect(scanText('a.md', j('x', '@', 'mail.uni-hamburg.de'))).toHaveLength(1)
  })

  it('lässt Ersatz- und Beispieladressen durch', () => {
    const ok = [
      'Co-Authored-By: Claude <noreply@anthropic.com>',
      'GitHub <noreply@github.com>',
      '12345+jemand@users.noreply.github.com',
      'jemand@example.com, wer@mail.example.org',
    ]
    for (const text of ok) expect(scanText('a.md', text)).toEqual([])
  })

  it('verwechselt Paketnamen und Versionen nicht mit Adressen', () => {
    expect(scanText('package.json', '"@sveltejs/vite-plugin-svelte": "^7.3.1", "svelte@5.59.0", @media (min-width: 700px)')).toEqual([])
  })

  it('meldet Links zu privaten Seiten', () => {
    expect(scanText('a.md', j('https://claude', '.ai/artifact/abc123'))).toEqual(['a.md:1: Link zu einer privaten Claude-Seite'])
    expect(scanText('a.md', j('https://claude', '.ai/code/session_abc'))).toHaveLength(1)
    expect(scanText('a.md', j('https://claude', '.ai/chat/abc'))).toHaveLength(1)
    expect(scanText('a.md', j('https://docs.google', '.com/document/d/abc/edit'))).toEqual(['a.md:1: Link zu einem Google-Dokument'])
  })

  it('lässt öffentliche Produktseiten durch', () => {
    expect(scanText('a.md', 'https://claude.ai/code und https://claude.com/claude-code')).toEqual([])
  })

  it('meldet Pfade auf einem persönlichen Rechner', () => {
    expect(scanText('a.md', j('/Users', '/jemand/Projekte/momozi'))).toEqual(['a.md:1: Pfad auf einem persönlichen Rechner'])
    expect(scanText('a.md', j('C:', '\\Users\\jemand\\Desktop'))).toHaveLength(1)
    expect(scanText('a.ts', j("'C:", '\\\\Users\\\\jemand'))).toHaveLength(1)
  })

  it('lässt allgemeine Pfade durch', () => {
    expect(scanText('a.md', '/opt/homebrew/bin/gh, ~/.claude/projects, /usr/local/bin, https://api.github.com/users/x')).toEqual([])
  })

  it('meldet Zugangsschlüssel', () => {
    const keys = [
      j('ghp', '_', 'a1B2'.repeat(9)),
      j('github', '_pat_', 'x'.repeat(40)),
      j('sk', '-ant-', 'api03-', 'y'.repeat(30)),
      j('hf', '_', 'Z'.repeat(34)),
      j('AK', 'IA', 'ABCDEFGHIJKLMNOP'),
      j('-----BEGIN ', 'OPENSSH ', 'PRIVATE KEY-----'),
    ]
    for (const key of keys) expect(scanText('a.env', `TOKEN=${key}`), key.slice(0, 6)).toHaveLength(1)
  })

  it('nennt Datei und Zeile, aber nie den Fund selbst', () => {
    const problems = scanText('docs/x.md', j('erste Zeile\nzweite Zeile mit jemand', '@', 'gmx.de'))
    expect(problems).toEqual(['docs/x.md:2: E-Mail-Adresse'])
    expect(problems.join()).not.toContain('gmx')
  })

  it('meldet jeden Fund einzeln', () => {
    expect(scanText('a.md', j('a', '@', 'web.de b', '@', 'web.de'))).toHaveLength(2)
  })
})

describe('addedLines', () => {
  const patch = [
    'diff --git a/docs/neu.md b/docs/neu.md',
    'new file mode 100644',
    'index 0000000..1111111',
    '--- /dev/null',
    '+++ b/docs/neu.md',
    '@@ -0,0 +1,2 @@',
    '+erste Zeile',
    '++++ beginnt mit Pluszeichen',
    'diff --git a/README.md b/README.md',
    'index 2222222..3333333 100644',
    '--- a/README.md',
    '+++ b/README.md',
    '@@ -10 +10 @@ Überschrift',
    '-alt',
    '+neu',
    '@@ -20,0 +21,1 @@',
    '+angehängt',
    '\\ No newline at end of file',
    'diff --git a/weg.md b/weg.md',
    'deleted file mode 100644',
    '--- a/weg.md',
    '+++ /dev/null',
    '@@ -1 +0,0 @@',
    '-gelöscht',
    'diff --git a/bild.png b/bild.png',
    'Binary files a/bild.png and b/bild.png differ',
  ].join('\n')

  it('liefert hinzugefügte Zeilen mit Datei und Zeilennummer', () => {
    expect(addedLines(patch)).toEqual([
      { file: 'docs/neu.md', line: 1, text: 'erste Zeile' },
      { file: 'docs/neu.md', line: 2, text: '+++ beginnt mit Pluszeichen' },
      { file: 'README.md', line: 10, text: 'neu' },
      { file: 'README.md', line: 21, text: 'angehängt' },
    ])
  })

  it('zählt Kontextzeilen mit, falls der Patch welche hat', () => {
    const withContext = ['diff --git a/a.md b/a.md', '--- a/a.md', '+++ b/a.md', '@@ -1,3 +1,4 @@', ' eins', '+zwei', ' drei', '+vier'].join('\n')
    expect(addedLines(withContext).map((a) => a.line)).toEqual([2, 4])
  })
})

describe('scanLine', () => {
  it('meldet die Art jedes Funds', () => {
    expect(scanLine(j('a', '@', 'web.de, /Users', '/jemand'))).toEqual(['E-Mail-Adresse', 'Pfad auf einem persönlichen Rechner'])
    expect(scanLine('nichts Besonderes')).toEqual([])
  })
})

describe('isBinary', () => {
  it('erkennt Binärdateien an Null-Bytes', () => {
    expect(isBinary(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01]))).toBe(true)
    expect(isBinary(new TextEncoder().encode('Grüße 你好'))).toBe(false)
  })
})
