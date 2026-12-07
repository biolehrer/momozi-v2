// Gespräch mit dem Abgleich-Dienst (sync-worker/src/handle.ts): ein Fach lesen, schreiben, löschen.

/** Adresse des Dienstes; leer: kein automatischer Abgleich (etwa in einer Kopie der App ohne Dienst) */
export const SYNC_URL: string = import.meta.env.VITE_SYNC_URL ?? 'https://momozi-sync.momozi.workers.dev'

/** Fehler beim Dienst, mit Grund für die Anzeige */
export class RemoteError extends Error {
  constructor(
    readonly kind: 'password' | 'offline' | 'server',
    message: string,
  ) {
    super(message)
  }
}

async function call(path: string, password: string, init: RequestInit = {}): Promise<Response> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  let res: Response
  try {
    res = await fetch(SYNC_URL + path, {
      ...init,
      cache: 'no-store',
      signal: ctrl.signal,
      headers: {
        'x-sync-password': password,
        ...(init.body ? { 'content-type': 'application/json' } : {}),
      },
    })
  } catch {
    throw new RemoteError('offline', 'Keine Verbindung zum Abgleich-Dienst.')
  } finally {
    clearTimeout(timer)
  }
  if (res.status === 401) throw new RemoteError('password', 'Das Zugangswort stimmt nicht.')
  if (!res.ok && res.status !== 409)
    throw new RemoteError('server', `Der Abgleich-Dienst meldet einen Fehler (${res.status}).`)
  return res
}

const version = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0)

export async function getSlot(id: string, password: string, have: number): Promise<{ version: number; data?: string }> {
  const body = (await (await call(`/v1/fach/${id}?have=${have}`, password)).json()) as {
    version?: unknown
    data?: unknown
  }
  return {
    version: version(body.version),
    ...(typeof body.data === 'string' ? { data: body.data } : {}),
  }
}

export async function putSlot(
  id: string,
  password: string,
  base: number,
  data: string,
): Promise<{ ok: boolean; version: number }> {
  const res = await call(`/v1/fach/${id}`, password, {
    method: 'PUT',
    body: JSON.stringify({ base, data }),
  })
  const body = (await res.json()) as { version?: unknown }
  return { ok: res.status !== 409, version: version(body.version) }
}

export async function deleteSlot(id: string, password: string): Promise<void> {
  await call(`/v1/fach/${id}`, password, { method: 'DELETE' })
}
