// Prüfregeln für die Lautvorlagen der Sprechübung (public/data/speech/silben.json, erzeugt von
// scripts/speech/build-sound-templates.ts, Format: TemplateFile in src/lib/speech/sound.ts).
// Die Vorlagen sind Klangmerkmale, keine Lerninhalte. Geprüft wird, dass die App sie lesen kann und dass jede
// Vorlage zu einem Einsilber mit belegter Lesung gehört – sonst würde der Lautvergleich falsche Silben verlangen.

import { DIM } from '../../src/lib/speech/sound.ts'
import { checkPinyin, type Problems, type Readings } from './rules.ts'

/** Länge einer Vorlage in Messpunkten (20 ms): kürzer als 0,1 s oder länger als 3 s ist keine Silbe */
const MIN_POINTS = 5
const MAX_POINTS = 150

const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/

export function checkSoundTemplates(
  file: string,
  raw: unknown,
  readings: Readings,
  exceptions: ReadonlySet<string> = new Set(),
): { summary: string; problems: Problems } {
  const problems: Problems = []
  const fail = (msg: string) => ({ summary: '', problems: [`${file}: ${msg}`] })
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fail('kein Objekt')
  const t = raw as Record<string, unknown>

  if (typeof t.source !== 'string' || !t.source.trim()) problems.push(`${file}: Angabe der Quelle (source) fehlt`)
  if (t.dim !== DIM) return fail(`dim ist ${String(t.dim)}, die App rechnet mit ${DIM} Merkmalen`)
  if (!Array.isArray(t.scale) || t.scale.length !== DIM || !t.scale.every((x) => typeof x === 'number' && Number.isFinite(x) && x > 0))
    problems.push(`${file}: scale braucht ${DIM} positive Zahlen`)
  if (!Array.isArray(t.items) || !t.items.length) return fail('keine Vorlagen (items)')
  if (typeof t.data !== 'string' || !BASE64.test(t.data)) return fail('data ist kein Base64')

  let points = 0
  const seen = new Set<string>()
  const syllables = new Set<string>()
  for (const item of t.items as unknown[]) {
    if (!Array.isArray(item) || item.length !== 2 || typeof item[0] !== 'string' || !Number.isInteger(item[1])) {
      problems.push(`${file}: Vorlage ${JSON.stringify(item)} hat nicht die Form [Wortschlüssel, Messpunkte]`)
      continue
    }
    const [key, n] = item as [string, number]
    points += n
    if (n < MIN_POINTS || n > MAX_POINTS) problems.push(`${file}: ${key}: ${n} Messpunkte, erlaubt sind ${MIN_POINTS}–${MAX_POINTS}`)
    seen.add(key)
    const [hanzi, pinyin = ''] = key.split('|')
    if ([...hanzi].length !== 1 || !/^[a-z]+[1-5]$/.test(pinyin)) {
      problems.push(`${file}: ${key} ist kein Einsilber (Zeichen|Silbe mit Ton, z. B. 喝|he1)`)
      continue
    }
    syllables.add(pinyin.slice(0, -1))
    for (const p of checkPinyin(hanzi, pinyin, readings, exceptions)) problems.push(`${file}: ${key}: ${p}`)
  }
  if (seen.size !== t.items.length) problems.push(`${file}: ${t.items.length - seen.size} Wortschlüssel doppelt`)

  const padding = t.data.endsWith('==') ? 2 : t.data.endsWith('=') ? 1 : 0
  const bytes = (t.data.length / 4) * 3 - padding
  if (bytes !== points * DIM) problems.push(`${file}: data hat ${bytes} Werte, die Vorlagen brauchen ${points * DIM}`)

  return { summary: `${t.items.length.toLocaleString('de-DE')} Vorlagen für ${syllables.size} Silben`, problems }
}
