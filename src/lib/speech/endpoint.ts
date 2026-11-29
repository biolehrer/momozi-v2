// Ende einer Aufnahme erkennen: Die Aufnahme stoppt von selbst, sobald nach dem Sprechen eine kurze Stille folgt
// (oder nach einer Höchstdauer). Arbeitet nur mit der Lautstärke je Block – reine Rechenlogik, getestet in
// endpoint.test.ts.

export interface EndpointOptions {
  /** so lange Stille nach dem Sprechen beendet die Aufnahme (Sekunden) */
  silence: number
  /** Höchstdauer der Aufnahme (Sekunden) */
  max: number
  /** ohne Sprechen bis hierhin: aufgeben (Sekunden) */
  timeout: number
}

export type EndpointState = 'waiting' | 'speaking' | 'done' | 'nothing'

/** Lautstärke (RMS) → 0–1 für die Pegelanzeige (−60 dB bis 0 dB) */
export function levelOf(rms: number): number {
  if (rms <= 0) return 0
  return Math.max(0, Math.min(1, (20 * Math.log10(rms) + 60) / 60))
}

export function rmsOf(block: Float32Array): number {
  let s = 0
  for (let i = 0; i < block.length; i++) s += block[i] * block[i]
  return block.length ? Math.sqrt(s / block.length) : 0
}

/**
 * Zustandsautomat für das Aufnahmeende. `push(rms, seconds)` je Block; liefert den Zustand danach.
 * Grundrauschen = leisester Block bisher; Sprechen beginnt, wenn es mindestens 60 ms deutlich darüber liegt; Stille
 * heißt: wieder nah am Rauschen und weit unter dem lautesten Block.
 */
export function createEndpoint(opts: EndpointOptions) {
  let noise = Infinity
  let peak = 0
  let time = 0
  let loud = 0
  let quiet = 0
  let state: EndpointState = 'waiting'
  return {
    get state() {
      return state
    },
    push(rms: number, seconds: number): EndpointState {
      if (state === 'done' || state === 'nothing') return state
      time += seconds
      noise = Math.min(noise, Math.max(rms, 1e-5))
      const on = Math.max(noise * 6, 0.003)
      if (state === 'waiting') {
        loud = rms > on ? loud + seconds : 0
        if (loud >= 0.06) {
          state = 'speaking'
          peak = rms
        } else if (time >= opts.timeout) state = 'nothing'
      } else {
        peak = Math.max(peak, rms)
        const off = Math.max(noise * 3, peak * 0.08)
        quiet = rms < off ? quiet + seconds : 0
        if (quiet >= opts.silence) state = 'done'
      }
      if (time >= opts.max && state !== 'done') state = state === 'speaking' ? 'done' : 'nothing'
      return state
    },
  }
}
