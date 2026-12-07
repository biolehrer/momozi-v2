import { describe, expect, it } from 'vitest'
import { allowedOrigin, handle, handleSlot, type Slot, type SlotStore } from './handle'

function memoryStore(): SlotStore & { slot?: Slot } {
  const s: SlotStore & { slot?: Slot } = {
    get: async () => s.slot,
    put: async (x) => {
      s.slot = x
    },
    delete: async () => {
      s.slot = undefined
    },
  }
  return s
}

/** Dienst mit einem Fach je Kennung im Speicher, wie im Worker */
function service(password = 'geheim') {
  const stores = new Map<string, ReturnType<typeof memoryStore>>()
  return (req: Request) =>
    handle(req, {
      password,
      slot: (id) => (r) => {
        if (!stores.has(id)) stores.set(id, memoryStore())
        return handleSlot(r, stores.get(id)!, 1000)
      },
    })
}

const ID = 'a'.repeat(32)
const URL_ = `https://sync.example/v1/fach/${ID}`
const req = (method: string, init: { body?: unknown; password?: string; origin?: string; query?: string } = {}) =>
  new Request(URL_ + (init.query ?? ''), {
    method,
    headers: {
      'x-sync-password': init.password ?? 'geheim',
      ...(init.origin ? { origin: init.origin } : {}),
      ...(init.body ? { 'content-type': 'application/json' } : {}),
    },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  })

describe('Abgleich-Dienst', () => {
  it('weist ohne richtiges Zugangswort ab', async () => {
    const s = service()
    expect((await s(req('GET', { password: 'falsch' }))).status).toBe(401)
    expect((await s(req('GET', { password: '' }))).status).toBe(401)
    expect((await service('')(req('GET'))).status).toBe(503)
  })

  it('prüft Kennung und Weg', async () => {
    const s = service()
    expect((await s(new Request('https://sync.example/v1/fach/zu-kurz', { headers: { 'x-sync-password': 'geheim' } }))).status).toBe(400)
    expect((await s(new Request('https://sync.example/etwas', { headers: { 'x-sync-password': 'geheim' } }))).status).toBe(404)
  })

  it('schreibt nur auf die erwartete Version', async () => {
    const s = service()
    expect(await (await s(req('GET'))).json()).toEqual({ version: 0 })
    const first = await s(req('PUT', { body: { base: 0, data: 'QUJD' } }))
    expect(await first.json()).toEqual({ version: 1 })
    // das andere Gerät kennt Version 1 noch nicht
    const stale = await s(req('PUT', { body: { base: 0, data: 'REVG' } }))
    expect(stale.status).toBe(409)
    expect(await stale.json()).toEqual({ version: 1 })
    expect(await (await s(req('GET'))).json()).toEqual({ version: 1, data: 'QUJD' })
    // gleiche Version schon bekannt: ohne Block
    expect(await (await s(req('GET', { query: '?have=1' }))).json()).toEqual({ version: 1 })
    expect(await (await s(req('PUT', { body: { base: 1, data: 'REVG' } }))).json()).toEqual({ version: 2 })
  })

  it('lehnt kaputte Blöcke ab und löscht auf Wunsch', async () => {
    const s = service()
    expect((await s(req('PUT', { body: { base: 0, data: '<script>' } }))).status).toBe(400)
    expect((await s(req('PUT', { body: { base: 'x', data: 'QUJD' } }))).status).toBe(400)
    await s(req('PUT', { body: { base: 0, data: 'QUJD' } }))
    expect(await (await s(req('DELETE'))).json()).toEqual({ version: 0 })
    expect(await (await s(req('GET'))).json()).toEqual({ version: 0 })
  })

  it('erlaubt Aufrufe nur aus der App', async () => {
    expect(allowedOrigin('https://biolehrer.github.io')).toBe('https://biolehrer.github.io')
    expect(allowedOrigin('http://localhost:5173')).toBe('http://localhost:5173')
    expect(allowedOrigin('https://example.com')).toBeNull()
    const s = service()
    const pre = await s(new Request(URL_, { method: 'OPTIONS', headers: { origin: 'https://biolehrer.github.io' } }))
    expect(pre.status).toBe(204)
    expect(pre.headers.get('access-control-allow-headers')).toContain('x-sync-password')
    expect((await s(new Request(URL_, { method: 'OPTIONS', headers: { origin: 'https://example.com' } }))).status).toBe(403)
    const res = await s(req('GET', { origin: 'https://biolehrer.github.io' }))
    expect(res.headers.get('access-control-allow-origin')).toBe('https://biolehrer.github.io')
  })
})
