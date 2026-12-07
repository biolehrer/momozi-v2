// Der Dienst für den Abgleich, ohne Cloudflare-Eigenheiten, damit er sich testen lässt (index.ts verdrahtet ihn).
//
// Je Kopplung zweier Geräte ein Fach: die Version und ein verschlüsselter Block. Den Schlüssel kennen nur die Geräte
// (er steckt im Kopplungscode), der Dienst sieht nur Datensalat und eine Fach-Kennung, die aus dem Code abgeleitet ist.
// Wer das Zugangswort nicht mitschickt, wird sofort abgewiesen.
//
//   GET    /v1/fach/<kennung>[?have=<version>]  → { version, data? }  (data fehlt, wenn have die aktuelle Version ist)
//   PUT    /v1/fach/<kennung>  { base, data }   → { version }  oder 409 { version }, wenn base nicht mehr aktuell ist
//   DELETE /v1/fach/<kennung>                   → { version: 0 }  (Abgleich beenden, Block löschen)

export interface Slot {
  version: number
  data: string
  at: number
}

/** Speicher eines Fachs (im Worker: ein Durable Object) */
export interface SlotStore {
  get(): Promise<Slot | undefined>
  put(slot: Slot): Promise<void>
  delete(): Promise<void>
}

/** größter Block (Base64): gut 6 MB, ein gepackter Lernstand ist weit kleiner */
export const MAX_DATA = 8_000_000
const ID = /^[0-9a-f]{32}$/
const PATH = /^\/v1\/fach\/([^/]+)$/

/** Seiten, die den Dienst aufrufen dürfen: die App auf GitHub Pages und die Entwicklung am eigenen Rechner */
export function allowedOrigin(origin: string | null): string | null {
  if (!origin) return null
  if (origin === 'https://biolehrer.github.io') return origin
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin
  return null
}

function json(body: unknown, status: number, origin: string | null): Response {
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' })
  if (origin) {
    headers.set('access-control-allow-origin', origin)
    headers.set('vary', 'Origin')
  }
  return new Response(JSON.stringify(body), { status, headers })
}

/** Vergleich in gleicher Zeit, egal wo sich die Wörter unterscheiden */
async function samePassword(given: string, expected: string): Promise<boolean> {
  const enc = new TextEncoder()
  const [a, b] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(given)), crypto.subtle.digest('SHA-256', enc.encode(expected))])
  const x = new Uint8Array(a)
  const y = new Uint8Array(b)
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i]
  return diff === 0
}

/** Anfrage prüfen und an das Fach weiterreichen; `slot` liefert den Speicher zur Kennung */
export async function handle(req: Request, env: { password: string | undefined; slot: (id: string) => (req: Request) => Promise<Response> }): Promise<Response> {
  const origin = allowedOrigin(req.headers.get('origin'))
  if (req.method === 'OPTIONS') {
    if (!origin) return new Response(null, { status: 403 })
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'GET, PUT, DELETE',
        'access-control-allow-headers': 'content-type, x-sync-password',
        'access-control-max-age': '86400',
        vary: 'Origin',
      },
    })
  }
  const m = PATH.exec(new URL(req.url).pathname)
  if (!m) return json({ error: 'not found' }, 404, origin)
  if (!env.password) return json({ error: 'not configured' }, 503, origin)
  if (!(await samePassword(req.headers.get('x-sync-password') ?? '', env.password))) return json({ error: 'password' }, 401, origin)
  if (!ID.test(m[1])) return json({ error: 'id' }, 400, origin)
  if (req.method !== 'GET' && req.method !== 'PUT' && req.method !== 'DELETE') return json({ error: 'method' }, 405, origin)
  const len = Number(req.headers.get('content-length') ?? 0)
  if (len > MAX_DATA + 1000) return json({ error: 'too large' }, 413, origin)
  const res = await env.slot(m[1])(req)
  const out = new Response(res.body, res)
  if (origin) {
    out.headers.set('access-control-allow-origin', origin)
    out.headers.set('vary', 'Origin')
  }
  return out
}

/** ein Fach: lesen, nur auf die erwartete Version schreiben, löschen */
export async function handleSlot(req: Request, store: SlotStore, now = Date.now()): Promise<Response> {
  const cur = await store.get()
  const version = cur?.version ?? 0
  if (req.method === 'GET') {
    const have = new URL(req.url).searchParams.get('have')
    if (!cur || (have !== null && Number(have) === version)) return json({ version }, 200, null)
    return json({ version, data: cur.data }, 200, null)
  }
  if (req.method === 'DELETE') {
    await store.delete()
    return json({ version: 0 }, 200, null)
  }
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return json({ error: 'body' }, 400, null)
  }
  const b = body as { base?: unknown; data?: unknown }
  if (typeof b?.base !== 'number' || typeof b.data !== 'string' || !b.data || b.data.length > MAX_DATA || !/^[A-Za-z0-9+/=]+$/.test(b.data)) {
    return json({ error: 'body' }, 400, null)
  }
  if (b.base !== version) return json({ version }, 409, null)
  const next = version + 1
  await store.put({ version: next, data: b.data, at: now })
  return json({ version: next }, 200, null)
}
