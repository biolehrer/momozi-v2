import { describe, expect, it, vi } from 'vitest'
import { loadLatest, MissingAudio, staleAudioUrls, throttled } from './audio-cache'

const BASE = 'https://example.org/audio/'

describe('staleAudioUrls', () => {
  it('alles, was der Index nicht mehr nennt', () => {
    const current = new Set([`${BASE}hsk1/w/ni3hao3.2f7c1a9e.mp3`, `${BASE}hsk1/s/h1-l01-s01.0b1c2d3e.mp3`])
    const cached = [
      `${BASE}hsk1/w/ni3hao3.2f7c1a9e.mp3`, // gilt
      `${BASE}hsk1/w/ni3hao3.11aa22bb.mp3`, // alte Fassung
      `${BASE}hsk1/w/ni3hao3.mp3`, // aus der Zeit vor den Prüfsummen im Namen
      `${BASE}hsk1/s/h1-l01-s01.0b1c2d3e.mp3`, // gilt
      'https://example.org/momozi/audio/ni3hao3.mp3', // frühere vorläufige Aussprache aus Momozì
    ]
    expect(staleAudioUrls(cached, current)).toEqual([
      `${BASE}hsk1/w/ni3hao3.11aa22bb.mp3`,
      `${BASE}hsk1/w/ni3hao3.mp3`,
      'https://example.org/momozi/audio/ni3hao3.mp3',
    ])
  })

  it('leerer Speicher, nichts zu räumen', () => {
    expect(staleAudioUrls([], new Set())).toEqual([])
  })
})

describe('loadLatest', () => {
  /** Index im Speicher (alt) und auf dem Server (neu); refresh übernimmt den Server-Stand */
  function setup(server: Record<string, string>) {
    let index = { 'ni3 hao3': 'alt.mp3' } as Record<string, string>
    const files = new Set(Object.values(server))
    const load = vi.fn(async (url: string) => {
      if (!files.has(url)) throw new MissingAudio(url)
      return `Ton von ${url}`
    })
    const refresh = vi.fn(async () => {
      index = { ...server }
    })
    return { resolve: () => index['ni3 hao3'], load, refresh }
  }

  it('Datei da: kein Neuladen', async () => {
    const t = setup({ 'ni3 hao3': 'alt.mp3' })
    expect(await loadLatest(t.resolve, t.load, t.refresh)).toEqual({ url: 'alt.mp3', data: 'Ton von alt.mp3' })
    expect(t.refresh).not.toHaveBeenCalled()
  })

  it('Datei fehlt, weil neu gesprochen: Index neu laden, neue Adresse', async () => {
    const t = setup({ 'ni3 hao3': 'neu.mp3' })
    expect(await loadLatest(t.resolve, t.load, t.refresh)).toEqual({ url: 'neu.mp3', data: 'Ton von neu.mp3' })
    expect(t.refresh).toHaveBeenCalledTimes(1)
    expect(t.load.mock.calls.map(([u]) => u)).toEqual(['alt.mp3', 'neu.mp3'])
  })

  it('Datei fehlt, der neue Index nennt dieselbe: Fehler, kein zweiter Versuch', async () => {
    const t = setup({ 'ni3 hao3': 'alt.mp3' })
    const load = vi.fn(async (url: string): Promise<string> => {
      throw new MissingAudio(url)
    })
    await expect(loadLatest(t.resolve, load, t.refresh)).rejects.toBeInstanceOf(MissingAudio)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('anderer Fehler (offline, kaputte Datei): kein Neuladen', async () => {
    const t = setup({ 'ni3 hao3': 'neu.mp3' })
    const load = vi.fn(async (): Promise<string> => {
      throw new TypeError('Failed to fetch')
    })
    await expect(loadLatest(t.resolve, load, t.refresh)).rejects.toBeInstanceOf(TypeError)
    expect(t.refresh).not.toHaveBeenCalled()
  })

  it('ohne Adresse: Fehler, nichts geladen', async () => {
    const load = vi.fn(async () => 'x')
    await expect(loadLatest(() => undefined, load, async () => {})).rejects.toThrow()
    expect(load).not.toHaveBeenCalled()
  })
})

describe('throttled', () => {
  it('gleichzeitige Aufrufe warten auf dasselbe Neuladen', async () => {
    let finish = () => {}
    const refresh = vi.fn(() => new Promise<void>((r) => (finish = r)))
    const once = throttled(refresh, 60_000, () => 0)
    const a = once()
    const b = once()
    expect(refresh).toHaveBeenCalledTimes(1)
    let done = false
    void b.then(() => (done = true))
    await Promise.resolve()
    expect(done).toBe(false)
    finish()
    await a
    await b
    expect(done).toBe(true)
  })

  it('höchstens einmal je Zeitraum, danach wieder', async () => {
    let now = 0
    const refresh = vi.fn(async () => {})
    const once = throttled(refresh, 60_000, () => now)
    await once()
    now = 59_999
    await once()
    expect(refresh).toHaveBeenCalledTimes(1)
    now = 60_000
    await once()
    expect(refresh).toHaveBeenCalledTimes(2)
  })

  it('Fehler beim Neuladen kommt nicht beim Aufrufer an', async () => {
    const once = throttled(async () => {
      throw new Error('offline')
    }, 60_000)
    await expect(once()).resolves.toBeUndefined()
  })
})
