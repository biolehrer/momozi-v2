// Klänge der App ohne Tondateien, mit Web Audio erzeugt (Klänge selbst: lib/sounds.ts). Ein Klang besteht aus Schichten:
// Anschläge (Holz, Saite, Stein: Summe abklingender Eigenschwingungen) und gefiltertes Rauschen (Papier, Seide,
// Anschlagsgeräusch), dazu ein kleiner, selbst gerechneter Raumhall. Dieselbe Rechnung lief für die Hörproben, aus denen der
// Nutzer am 6.12.2026 gewählt hat (Anlass: die alten Sinustöne klangen „billig, wie ein Levelup in einem Spiel“).

/** eine Eigenschwingung eines angeschlagenen Körpers: Verhältnis zur Grundfrequenz, Lautstärke, Nachklingzeit T60 (s) */
export interface Mode {
  r: number
  g: number
  t60: number
}

/** Anschlag: Holz, Glocke, Saite – Summe abklingender Sinustöne */
export interface Strike {
  kind: 'strike'
  at: number
  f: number
  gain: number
  modes: readonly Mode[]
  /** Tonhöhe beginnt so viele Cent höher und setzt sich (gezupfte Saite) */
  bend?: number
  bendTime?: number
  attack?: number
}

/** gefiltertes Rauschen: Papier, Seide, Stab, Anschlagsgeräusch */
export interface Noise {
  kind: 'noise'
  at: number
  dur: number
  gain: number
  filters: readonly { type: BiquadFilterType; f: number; q: number; to?: number }[]
  /** Hüllkurve: (Anteil der Dauer, Pegel 0–1) */
  env: readonly (readonly [number, number])[]
  /** Knistern: Dichte der Knackser (0–1); ohne: gleichmäßiges Rauschen */
  grain?: number
  /** Pulsieren (Stab, der sich dreht): Hz und Tiefe 0–1 */
  trem?: { rate: number; depth: number }
  seed?: number
}

export type Layer = Strike | Noise

export interface Sfx {
  layers: readonly Layer[]
  /** Gesamtlautstärke */
  gain: number
  /** Anteil Raumhall 0–1 */
  room: number
  /** ab hier darf die Aussprache beginnen (s); der Rest klingt leise darunter aus */
  hold: number
}

/** reproduzierbarer Zufall */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function noiseBuffer(c: BaseAudioContext, dur: number, seed: number, grain?: number): AudioBuffer {
  const n = Math.max(1, Math.ceil(dur * c.sampleRate))
  const b = c.createBuffer(1, n, c.sampleRate)
  const d = b.getChannelData(0)
  const r = rng(seed)
  if (grain === undefined) {
    for (let i = 0; i < n; i++) d[i] = r() * 2 - 1
    return b
  }
  // Knistern: leises Rauschen und einzelne Knackser mit kurzem Nachschwingen, Dichte schwankt langsam
  const p = (grain * 4000) / c.sampleRate
  let slow = 0.5
  let tail = 0
  for (let i = 0; i < n; i++) {
    if (i % 256 === 0) slow = Math.min(1, Math.max(0, slow + (r() - 0.5) * 0.35))
    if (r() < p * (0.3 + 1.4 * slow)) tail = (r() * 2 - 1) * (0.5 + r() * 0.5)
    d[i] = (r() * 2 - 1) * 0.18 + tail
    tail *= 0.55
  }
  return b
}

/** Raumhall (je Kontext einmal): kurzer, dunkler werdender Nachhall eines kleinen Holzraums */
const rooms = new WeakMap<BaseAudioContext, AudioBuffer>()
function roomImpulse(c: BaseAudioContext): AudioBuffer {
  let b = rooms.get(c)
  if (b) return b
  const sr = c.sampleRate
  const n = Math.ceil(sr * 1.1)
  b = c.createBuffer(2, n, sr)
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch)
    const r = rng(7 + ch)
    let lp = 0
    let dc = 0
    for (let i = 0; i < n; i++) {
      const t = i / sr
      const k = Math.min(0.8, 0.2 + t * 0.8) // wird mit der Zeit dunkler
      lp = lp * k + (r() * 2 - 1) * (1 - k)
      dc = dc * 0.985 + lp * 0.015 // ohne Dröhnen unter etwa 100 Hz
      d[i] = (lp - dc) * Math.exp(-t * 6.5) * (t < 0.012 ? t / 0.012 : 1)
    }
  }
  // auf Energie 1 bringen: der Hall ist dann etwa so laut wie das Trockene, `room` regelt den Anteil
  let e = 0
  for (let ch = 0; ch < 2; ch++) for (const v of b.getChannelData(ch)) e += v * v
  const k = 1 / Math.sqrt(e / 2)
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch)
    for (let i = 0; i < n; i++) d[i] *= k
  }
  rooms.set(c, b)
  return b
}

export interface Playing {
  /** rasch ausblenden (Aufrollen übersprungen) */
  stop(fade?: number): void
}

/** einen Klang zur Zeit t0 (auf der Uhr von c) abspielen */
export function renderSfx(c: BaseAudioContext, dest: AudioNode, sfx: Sfx, t0: number): Playing {
  const master = c.createGain()
  master.gain.value = sfx.gain
  master.connect(dest)
  if (sfx.room > 0) {
    const conv = c.createConvolver()
    conv.normalize = false
    conv.buffer = roomImpulse(c)
    const wet = c.createGain()
    wet.gain.value = sfx.room
    master.connect(conv).connect(wet).connect(dest)
  }
  const nodes: AudioScheduledSourceNode[] = []
  for (const l of sfx.layers) {
    const a = t0 + l.at
    if (l.kind === 'strike') {
      const att = l.attack ?? 0.0015
      for (const m of l.modes) {
        const f = l.f * m.r
        if (f >= c.sampleRate / 2.2) continue
        const o = c.createOscillator()
        o.frequency.setValueAtTime(f * Math.pow(2, (l.bend ?? 0) / 1200), a)
        if (l.bend) o.frequency.setTargetAtTime(f, a, (l.bendTime ?? 0.05) / 3)
        const g = c.createGain()
        g.gain.setValueAtTime(0, a)
        g.gain.linearRampToValueAtTime(l.gain * m.g, a + att)
        g.gain.setTargetAtTime(0, a + att, m.t60 / 6.91)
        o.connect(g).connect(master)
        o.start(a)
        o.stop(a + att + m.t60 * 1.2)
        nodes.push(o)
      }
    } else {
      const src = c.createBufferSource()
      src.buffer = noiseBuffer(c, l.dur + 0.05, l.seed ?? 1, l.grain)
      let node: AudioNode = src
      for (const fl of l.filters) {
        const bq = c.createBiquadFilter()
        bq.type = fl.type
        bq.Q.value = fl.q
        bq.frequency.setValueAtTime(fl.f, a)
        if (fl.to) bq.frequency.exponentialRampToValueAtTime(fl.to, a + l.dur)
        node = node.connect(bq)
      }
      const g = c.createGain()
      g.gain.setValueAtTime(0, a)
      for (const [x, y] of l.env) g.gain.linearRampToValueAtTime(l.gain * y, a + x * l.dur)
      node = node.connect(g)
      if (l.trem) {
        const tg = c.createGain()
        tg.gain.value = 1 - l.trem.depth / 2
        const lfo = c.createOscillator()
        lfo.frequency.value = l.trem.rate
        const depth = c.createGain()
        depth.gain.value = l.trem.depth / 2
        lfo.connect(depth).connect(tg.gain)
        lfo.start(a)
        lfo.stop(a + l.dur + 0.05)
        nodes.push(lfo)
        node = node.connect(tg)
      }
      node.connect(master)
      src.start(a)
      src.stop(a + l.dur + 0.05)
      nodes.push(src)
    }
  }
  return {
    stop(fade = 0.06) {
      const t = c.currentTime
      master.gain.cancelScheduledValues(t)
      master.gain.setValueAtTime(master.gain.value, t)
      master.gain.linearRampToValueAtTime(0, t + fade)
      for (const n of nodes) {
        try {
          n.stop(t + fade + 0.01)
        } catch {
          // schon beendet
        }
      }
    },
  }
}

/** Länge eines Klangs bis zum Verklingen (s) */
export function sfxLength(sfx: Sfx): number {
  return Math.max(
    0,
    ...sfx.layers.map((l) => (l.kind === 'strike' ? l.at + Math.max(...l.modes.map((m) => m.t60)) : l.at + l.dur)),
  )
}

/**
 * obere Schranke für die Spitze eines Klangs: zu jedem Einsatz alle Schichten, die dann klingen, mit voller Phase
 * aufaddiert (Anschläge schon so weit abgeklungen, wie ihre Nachklingzeit sagt), Hall mitgerechnet
 */
export function sfxPeakBound(sfx: Sfx): number {
  const at = (l: Layer, t: number): number => {
    const dt = t - l.at
    if (dt < 0) return 0
    if (l.kind === 'noise') return dt <= l.dur ? l.gain * Math.max(...l.env.map(([, y]) => y)) : 0
    return l.gain * l.modes.reduce((sum, m) => sum + m.g * Math.exp((-6.91 * dt) / m.t60), 0)
  }
  const dry = Math.max(...sfx.layers.map((l) => sfx.layers.reduce((sum, o) => sum + at(o, l.at), 0)))
  return sfx.gain * dry * (1 + sfx.room)
}
