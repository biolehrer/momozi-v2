import { describe, expect, it } from 'vitest'
import { staleAudioUrls } from './audio-cache'

const BASE = 'https://example.org/audio/'

describe('staleAudioUrls', () => {
  it('nur Adressen der Datenbank, die der Index nicht mehr nennt', () => {
    const current = new Set([`${BASE}hsk1/w/ni3hao3.2f7c1a9e.mp3`, `${BASE}hsk1/s/h1-l01-s01.0b1c2d3e.mp3`])
    const cached = [
      `${BASE}hsk1/w/ni3hao3.2f7c1a9e.mp3`, // gilt
      `${BASE}hsk1/w/ni3hao3.11aa22bb.mp3`, // alte Fassung
      `${BASE}hsk1/w/ni3hao3.mp3`, // aus der Zeit vor den Prüfsummen im Namen
      `${BASE}hsk1/s/h1-l01-s01.0b1c2d3e.mp3`, // gilt
      'https://example.org/momozi/audio/ni3hao3.mp3', // vorläufige Aussprache: bleibt
    ]
    expect(staleAudioUrls(cached, BASE, current)).toEqual([`${BASE}hsk1/w/ni3hao3.11aa22bb.mp3`, `${BASE}hsk1/w/ni3hao3.mp3`])
  })

  it('leerer Speicher, nichts zu räumen', () => {
    expect(staleAudioUrls([], BASE, new Set())).toEqual([])
  })
})
