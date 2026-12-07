import { describe, expect, it } from 'vitest'
import type { Activity } from '../types'
import { emptyLernstand, parseLernstand, type Lernstand } from './lernstand'
import { syncOnce, type SyncDeps, type SyncMemo } from './engine'
import { applied } from './testing'

/** Dienst im Speicher: ein Fach mit Version und Block */
function server() {
  return { version: 0, data: undefined as string | undefined, puts: 0 }
}

/** Gerät mit Lernstand im Speicher; der „verschlüsselte“ Block ist hier einfach der Text */
function device(srv: ReturnType<typeof server>, start: Partial<Lernstand> = {}) {
  const d = {
    state: { ...emptyLernstand(), ...start } as Lernstand,
    memo: { version: 0, hash: '' } as SyncMemo,
    calm: true,
    /** vor dem Hochladen: das andere Gerät kommt dazwischen */
    beforePut: undefined as (() => Promise<void>) | undefined,
  }
  const deps: SyncDeps = {
    read: async () => parseLernstand(JSON.stringify(d.state)),
    apply: async (c) => {
      d.state = applied(d.state, c)
    },
    get: async (have) =>
      srv.version === have || !srv.data ? { version: srv.version } : { version: srv.version, data: srv.data },
    put: async (base, data) => {
      const hook = d.beforePut
      d.beforePut = undefined
      await hook?.()
      if (base !== srv.version) return { ok: false, version: srv.version }
      srv.version++
      srv.data = data
      srv.puts++
      return { ok: true, version: srv.version }
    },
    seal: async (t) => t,
    open: async (t) => t,
    hash: async (t) => String(t.length) + ':' + t.slice(-40),
    calm: () => d.calm,
  }
  return {
    d,
    async sync() {
      const r = await syncOnce(d.memo, deps)
      d.memo = r.memo
      return r
    },
  }
}

const round = (at: number): Activity => ({
  at,
  kind: 'wiederholung',
  xp: 5,
  correct: 1,
  total: 1,
})
const learn = (dev: ReturnType<typeof device>, at: number) => {
  dev.d.state = {
    ...dev.d.state,
    activity: [...dev.d.state.activity, round(at)],
    days: [...dev.d.state.days.filter((x) => x.day !== '2026-12-7'), { day: '2026-12-7', at }],
  }
}
const rounds = (dev: ReturnType<typeof device>) => dev.d.state.activity.map((a) => a.at).sort((a, b) => a - b)

describe('syncOnce', () => {
  it('bringt zwei Geräte zusammen, auch wenn beide ohne Netz gelernt haben', async () => {
    const srv = server()
    const phone = device(srv)
    const ipad = device(srv)
    learn(phone, 1)
    expect((await phone.sync()).uploaded).toBe(true)
    const first = await ipad.sync()
    expect(first.applied?.rounds).toBe(1)
    expect(first.uploaded).toBe(false)
    // beide lernen getrennt weiter
    learn(phone, 2)
    learn(ipad, 3)
    await phone.sync()
    const r = await ipad.sync()
    expect(r.applied?.rounds).toBe(1)
    expect(r.uploaded).toBe(true)
    await phone.sync()
    expect(rounds(phone)).toEqual([1, 2, 3])
    expect(rounds(ipad)).toEqual([1, 2, 3])
    expect(phone.d.state.days).toEqual(ipad.d.state.days)
    // danach kein Hin und Her mehr
    const puts = srv.puts
    await ipad.sync()
    await phone.sync()
    await ipad.sync()
    expect(srv.puts).toBe(puts)
  })

  it('lädt nichts hoch und nichts herunter, wenn sich nichts geändert hat', async () => {
    const srv = server()
    const phone = device(srv)
    learn(phone, 1)
    await phone.sync()
    const before = srv.puts
    const r = await phone.sync()
    expect(r).toMatchObject({ uploaded: false, deferred: false })
    expect(r.applied).toBeUndefined()
    expect(srv.puts).toBe(before)
  })

  it('löst einen Konflikt, wenn das andere Gerät zwischendurch hochlädt', async () => {
    const srv = server()
    const phone = device(srv)
    const ipad = device(srv)
    learn(phone, 1)
    await phone.sync()
    await ipad.sync()
    learn(phone, 2)
    learn(ipad, 3)
    // während das iPad hochladen will, kommt das Handy dazwischen
    ipad.d.beforePut = async () => void (await phone.sync())
    const r = await ipad.sync()
    expect(r.uploaded).toBe(true)
    await phone.sync()
    expect(rounds(ipad)).toEqual([1, 2, 3])
    expect(rounds(phone)).toEqual([1, 2, 3])
  })

  it('spielt mitten in einer Übungsrunde nichts ein', async () => {
    const srv = server()
    const phone = device(srv)
    const ipad = device(srv)
    learn(phone, 1)
    await phone.sync()
    ipad.d.calm = false
    expect(await ipad.sync()).toMatchObject({
      deferred: true,
      uploaded: false,
    })
    expect(rounds(ipad)).toEqual([])
    ipad.d.calm = true
    expect((await ipad.sync()).applied?.rounds).toBe(1)
  })

  it('lädt in ein leeres Fach den eigenen Stand hoch', async () => {
    const srv = server()
    const phone = device(srv)
    learn(phone, 1)
    await phone.sync()
    // Fach beim Dienst gelöscht
    srv.version = 0
    srv.data = undefined
    expect((await phone.sync()).uploaded).toBe(true)
    expect(srv.version).toBe(1)
  })
})
