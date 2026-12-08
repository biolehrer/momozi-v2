// Mikrofon und Wiedergabe für den Versuch „Sprechen“. Alles bleibt auf dem Gerät: Die Aufnahme liegt nur im
// Arbeitsspeicher, nichts wird hochgeladen oder gespeichert.
//
// iOS/Safari: Solange das Mikrofon offen ist, spielt das iPhone leiser bzw. über den Hörer. Darum wird es nur für
// die Dauer einer Aufnahme geöffnet und danach sofort geschlossen, und die Audio-Sitzung wechselt nur dafür auf
// „play-and-record“ (audio.svelte.ts lässt sie währenddessen in Ruhe). Wie im übrigen App-Audio wird der
// AudioContext beim Verlassen der App geschlossen und beim nächsten Antippen neu angelegt.
import workletUrl from './capture-worklet.js?url&no-inline'
import { setCapturing, stopAudio } from '../audio/audio.svelte'
import { createEndpoint, levelOf, rmsOf, type EndpointOptions } from './endpoint'

export type MicError = 'unsupported' | 'denied' | 'nodevice' | 'failed'

export const mic = $state({
  /** idle → starting (Mikrofon wird geöffnet) → listening (Aufnahme läuft) → idle */
  phase: 'idle' as 'idle' | 'starting' | 'listening',
  /** Pegel 0–1 während der Aufnahme */
  level: 0,
  /** Sprechen erkannt (für die Anzeige „Ich höre dich“) */
  heard: false,
  error: null as MicError | null,
  /** was gerade abgespielt wird */
  playing: null as string | null,
})

export interface Take {
  samples: Float32Array
  sampleRate: number
}

let ctx: AudioContext | null = null
const withWorklet = new WeakSet<AudioContext>()
let stopRequest: (() => void) | null = null
let playingSources: AudioBufferSourceNode[] = []

/** Mikrofon überhaupt möglich? (HTTPS und eine Browser-Schnittstelle) */
export function micSupported(): boolean {
  return typeof window !== 'undefined' && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia
}

function audioSession(type: 'playback' | 'play-and-record') {
  const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (s && s.type !== type) {
    try {
      s.type = type
    } catch {
      /* ältere Safari-Versionen */
    }
  }
}

function newContext(sampleRate?: number): AudioContext {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  return sampleRate ? new AC({ sampleRate }) : new AC()
}

/** AudioContext holen; muss aus einem Antippen heraus aufgerufen werden, damit iOS ihn startet */
export function primeAudio(): AudioContext {
  if (ctx?.state === 'closed' || (ctx?.state as string) === 'interrupted') ctx = null
  if (!ctx) ctx = newContext()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

/** alles schließen (Seite verlassen, App im Hintergrund) */
export function releaseAudio() {
  stopRequest?.()
  stopPlayback()
  const old = ctx
  ctx = null
  if (old && old.state !== 'closed') old.close().catch(() => {})
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') releaseAudio()
  })
  window.addEventListener('pagehide', releaseAudio)
}

/** laufende Aufnahme beenden (Antippen „Stopp“) */
export function stopRecording() {
  stopRequest?.()
}

/**
 * Eine Aufnahme machen. Stoppt von selbst nach kurzer Stille, nach der Höchstdauer oder mit stopRecording().
 * Liefert null, wenn nichts zu hören war oder das Mikrofon nicht geht (dann steht der Grund in mic.error).
 */
export async function record(opts: EndpointOptions): Promise<Take | null> {
  if (mic.phase !== 'idle') return null
  mic.error = null
  if (!micSupported()) {
    mic.error = 'unsupported'
    return null
  }
  stopPlayback()
  stopAudio()
  let c = primeAudio()
  mic.phase = 'starting'
  mic.level = 0
  mic.heard = false
  setCapturing(true)
  audioSession('play-and-record')

  let stream: MediaStream | null = null
  const nodes: AudioNode[] = []
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
    })
    let source: MediaStreamAudioSourceNode
    try {
      source = c.createMediaStreamSource(stream)
    } catch {
      // Firefox: Mikrofon und AudioContext müssen dieselbe Abtastrate haben
      const rate = stream.getAudioTracks()[0]?.getSettings().sampleRate
      releaseContextOnly()
      c = ctx = newContext(rate)
      source = c.createMediaStreamSource(stream)
    }
    if (c.state !== 'running') await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 500))]).catch(() => {})

    const chunks: Float32Array[] = []
    const endpoint = createEndpoint(opts)
    let finish: () => void = () => {}
    const finished = new Promise<void>((resolve) => (finish = resolve))
    const onBlock = (block: Float32Array) => {
      if (mic.phase === 'starting') mic.phase = 'listening'
      chunks.push(block)
      const rms = rmsOf(block)
      mic.level = levelOf(rms)
      const state = endpoint.push(rms, block.length / c.sampleRate)
      if (state === 'speaking') mic.heard = true
      if (state === 'done' || state === 'nothing') finish()
    }
    stopRequest = finish

    const mute = c.createGain()
    mute.gain.value = 0
    mute.connect(c.destination)
    nodes.push(source, mute)
    if (await loadWorklet(c)) {
      const node = new AudioWorkletNode(c, 'm2-capture', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 })
      node.port.onmessage = (e: MessageEvent<Float32Array>) => onBlock(e.data)
      source.connect(node).connect(mute)
      nodes.push(node)
      await finished
      node.port.postMessage('stop')
      node.port.onmessage = null
    } else {
      // ältere Browser ohne AudioWorklet (oder Modul ließ sich nicht laden)
      const node = c.createScriptProcessor(2048, 1, 1)
      node.onaudioprocess = (e) => onBlock(e.inputBuffer.getChannelData(0).slice())
      source.connect(node).connect(mute)
      nodes.push(node)
      await finished
      node.onaudioprocess = null
    }

    if (endpoint.state === 'nothing' || !mic.heard) return null
    const total = chunks.reduce((n, ch) => n + ch.length, 0)
    const samples = new Float32Array(total)
    let p = 0
    for (const ch of chunks) {
      samples.set(ch, p)
      p += ch.length
    }
    return { samples, sampleRate: c.sampleRate }
  } catch (e) {
    const name = e instanceof DOMException ? e.name : ''
    mic.error = name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' ? 'nodevice' : 'failed'
    return null
  } finally {
    stopRequest = null
    for (const n of nodes) n.disconnect()
    stream?.getTracks().forEach((t) => t.stop())
    setCapturing(false)
    audioSession('playback')
    mic.phase = 'idle'
    mic.level = 0
  }
}

/** AudioWorklet-Modul einmal je AudioContext laden; false → ScriptProcessor als Ersatz */
async function loadWorklet(c: AudioContext): Promise<boolean> {
  if (!c.audioWorklet || typeof AudioWorkletNode === 'undefined') return false
  if (withWorklet.has(c)) return true
  try {
    await c.audioWorklet.addModule(workletUrl)
    withWorklet.add(c)
    return true
  } catch {
    return false
  }
}

/** nur den AudioContext ersetzen (ohne laufende Aufnahme abzubrechen) */
function releaseContextOnly() {
  const old = ctx
  ctx = null
  if (old && old.state !== 'closed') old.close().catch(() => {})
}

/** Aufnahme oder Vorlage als AudioBuffer (Abspielen in jedem AudioContext möglich) */
export function toBuffer(take: Take): AudioBuffer {
  const b = new AudioBuffer({ length: Math.max(1, take.samples.length), numberOfChannels: 1, sampleRate: take.sampleRate })
  b.copyToChannel(take.samples as Float32Array<ArrayBuffer>, 0)
  return b
}

const decoded = new Map<string, Promise<AudioBuffer>>()

/** Aufnahme laden und dekodieren (ohne Antippen möglich: dekodiert notfalls in einem OfflineAudioContext) */
export function loadBuffer(url: string): Promise<AudioBuffer> {
  let p = decoded.get(url)
  if (!p) {
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`Audio fehlt: ${url}`)
        return r.arrayBuffer()
      })
      .then((data) => (ctx ?? new OfflineAudioContext(1, 1, 44100)).decodeAudioData(data))
    p.catch(() => decoded.delete(url))
    decoded.set(url, p)
    if (decoded.size > 30) decoded.delete(decoded.keys().next().value!)
  }
  return p
}

export function stopPlayback() {
  for (const s of playingSources) {
    s.onended = null
    try {
      s.stop()
    } catch {
      /* schon beendet */
    }
  }
  playingSources = []
  mic.playing = null
}

export interface Clip {
  buffer: AudioBuffer
  /** Ausschnitt in Sekunden (Standard: ganz) */
  from?: number
  to?: number
  /** Lautstärke-Faktor */
  gain?: number
}

/**
 * Clips nacheinander abspielen (mit kurzer Pause), z. B. Vorlage und eigene Aufnahme direkt hintereinander.
 * Aus einem Antippen heraus aufrufen.
 */
export async function playClips(id: string, clips: Clip[], gap = 0.35): Promise<void> {
  if (mic.phase !== 'idle' || !clips.length) return
  stopPlayback()
  stopAudio()
  const c = primeAudio()
  if (c.state !== 'running') await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 400))]).catch(() => {})
  if (c !== ctx) return
  let t = c.currentTime + 0.03
  const sources: AudioBufferSourceNode[] = []
  for (const clip of clips) {
    const src = c.createBufferSource()
    src.buffer = clip.buffer
    const g = c.createGain()
    g.gain.value = clip.gain ?? 1
    src.connect(g).connect(c.destination)
    const from = clip.from ?? 0
    const len = Math.max(0.05, (clip.to ?? clip.buffer.duration) - from)
    src.start(t, from, len)
    sources.push(src)
    t += len + gap
  }
  playingSources = sources
  mic.playing = id
  const last = sources[sources.length - 1]
  return new Promise((resolve) => {
    last.onended = () => {
      if (playingSources === sources) {
        playingSources = []
        mic.playing = null
      }
      resolve()
    }
  })
}
