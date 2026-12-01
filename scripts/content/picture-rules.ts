// Prüfregeln für die Bilder der Bildteile im Abschlusstest (content/pictures.json, Typ PictureFile in
// src/lib/content.ts). Ein Bild sind ein bis PICTURE_SHOW_MAX Bildzeichen aus Noto Emoji nebeneinander; ihre Dateien
// liegen unter public/pictures/<name>.svg (npm run import-pictures holt genau die genannten).
//
// Geprüft wird:
//   - Aufbau: { pictures, reviewed }, je Bild id, show, de und sonst nichts; Prüfvermerk (ohne ihn erscheint kein Bild,
//     und kein Abschlusstest mit Bildteilen lässt sich starten)
//   - id klein mit Bindestrichen, eindeutig; show 1 bis PICTURE_SHOW_MAX Namen, je mit Datei; de ein deutscher Text,
//     der beschreibt, was zu sehen ist (für die Auswertung und Bildschirmleser)
//   - public/pictures enthält nur Bildzeichen, die ein Bild nennt, und den Lizenztext (LICENSE.txt)
//   - Bilder, die kein Abschlusstest nennt: Hinweis
import { checkGermanText, checkReviewed, type Problems } from './rules.ts'

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)

/** höchstens so viele Bildzeichen nebeneinander in einem Bild */
export const PICTURE_SHOW_MAX = 3
/** Dateien in public/pictures, die kein Bildzeichen sind */
export const PICTURE_EXTRA_FILES = ['LICENSE.txt']
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export interface PictureContext {
  /** Dateinamen in public/pictures */
  files: readonly string[]
  /** Bild-IDs, die Abschlusstests nennen */
  used: ReadonlySet<string>
  today: string
}

export interface PictureReport {
  problems: Problems
  notes: string[]
  /** IDs der Bilder, die in der App erscheinen (nur mit gültigem Prüfvermerk) */
  ids: Set<string>
  count: number
}

export function checkPictures(data: unknown, ctx: PictureContext): PictureReport {
  const problems: Problems = []
  const notes: string[] = []
  const ids = new Set<string>()
  if (!isObj(data) || !Array.isArray(data.pictures)) return { problems: ['erwartet { pictures: [...], reviewed }'], notes, ids, count: 0 }
  for (const k of Object.keys(data)) if (k !== 'pictures' && k !== 'reviewed') problems.push(`unbekanntes Feld „${k}“`)
  const icons = new Set(ctx.files.filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)))
  const named = new Set<string>()
  const seen = new Set<string>()
  data.pictures.forEach((p: unknown, i: number) => {
    const where = `pictures[${i}]${isObj(p) && typeof p.id === 'string' ? ` ${p.id}` : ''}`
    if (!isObj(p)) return problems.push(`${where}: kein Bild`)
    for (const k of Object.keys(p)) if (!['id', 'show', 'de'].includes(k)) problems.push(`${where}: unbekanntes Feld „${k}“`)
    if (typeof p.id !== 'string' || !ID.test(p.id)) problems.push(`${where}: id fehlt oder ist nicht klein mit Bindestrichen`)
    else if (seen.has(p.id)) problems.push(`${where}: id doppelt`)
    else seen.add(p.id)
    const show = Array.isArray(p.show) ? p.show : []
    if (!show.length || show.length > PICTURE_SHOW_MAX || show.some((n) => typeof n !== 'string'))
      problems.push(`${where}: show nennt 1 bis ${PICTURE_SHOW_MAX} Bildzeichen (Namen aus Noto Emoji)`)
    for (const n of show) {
      if (typeof n !== 'string') continue
      named.add(n)
      if (!icons.has(n)) problems.push(`${where}: Bildzeichen „${n}“ fehlt in public/pictures (npm run import-pictures)`)
    }
    problems.push(...checkGermanText('de', p.de).map((x) => `${where}: ${x}`))
  })
  for (const f of ctx.files) {
    if (PICTURE_EXTRA_FILES.includes(f)) continue
    if (!f.endsWith('.svg') || !named.has(f.slice(0, -4))) problems.push(`public/pictures/${f}: kein Bild nennt diese Datei (npm run import-pictures räumt auf)`)
  }
  for (const f of PICTURE_EXTRA_FILES) if (!ctx.files.includes(f)) problems.push(`public/pictures/${f} fehlt (Lizenz der Bildzeichen)`)
  const unused = [...seen].filter((id) => !ctx.used.has(id))
  if (unused.length) notes.push(`${unused.length} Bild${unused.length === 1 ? '' : 'er'} nennt kein Abschlusstest: ${unused.join(', ')}`)
  if (data.reviewed === undefined) notes.push('ohne Prüfvermerk: Die Bilder erscheinen nicht, die Bildteile des Abschlusstests fehlen')
  else {
    const r = checkReviewed(data.reviewed, ctx.today)
    problems.push(...r)
    if (!r.length) for (const id of seen) ids.add(id)
  }
  return { problems, notes, ids, count: data.pictures.length }
}

/** Bild-IDs, die eine Datei des Abschlusstests nennt (alle Listen unter dem Schlüssel `pictures`) */
export function picturesIn(data: unknown): Set<string> {
  const out = new Set<string>()
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk)
    else if (isObj(v))
      for (const [k, x] of Object.entries(v)) {
        if (k === 'pictures' && Array.isArray(x)) for (const id of x) if (typeof id === 'string') out.add(id)
        walk(x)
      }
  }
  walk(data)
  return out
}
