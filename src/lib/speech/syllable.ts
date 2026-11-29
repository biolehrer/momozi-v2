// Pinyin-Silben grob einordnen: Wie verschieden sind zwei Silben im Klang? Grundlage für den Lautvergleich
// (sound.ts): Er soll grob falsche Silben erkennen, feine Unterschiede aber nicht bemängeln.

const INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's']

/** Anlaut-Klassen nach Art der Bildung */
const INITIAL_CLASS: Record<string, string> = {
  b: 'stop', d: 'stop', g: 'stop',
  p: 'stopA', t: 'stopA', k: 'stopA',
  z: 'aff', zh: 'aff', j: 'aff',
  c: 'affA', ch: 'affA', q: 'affA',
  f: 'fric', s: 'fric', sh: 'fric', x: 'fric', h: 'fric',
  m: 'nasal', n: 'nasal',
  l: 'liquid', r: 'liquid',
  '': 'zero',
}
/** Oberklassen: Verschluss- und Reibelaute, klingende Anlaute, kein Anlaut */
const INITIAL_SUPER: Record<string, string> = {
  stop: 'obstruent', stopA: 'obstruent', aff: 'obstruent', affA: 'obstruent', fric: 'obstruent',
  nasal: 'sonorant', liquid: 'sonorant',
  zero: 'zero',
}

const Y_W: Record<string, string> = {
  yi: 'i', yin: 'in', ying: 'ing', ya: 'ia', yao: 'iao', ye: 'ie', you: 'iou', yan: 'ian', yang: 'iang', yong: 'iong',
  yo: 'io', yu: 'v', yue: 've', yuan: 'van', yun: 'vn',
  wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai', wei: 'uei', wan: 'uan', wen: 'uen', wang: 'uang', weng: 'ueng',
}

export interface Syllable {
  /** Anlaut ('' = keiner) */
  initial: string
  /** Auslaut in voller Schreibung (iou statt iu, uei statt ui, v für ü) */
  final: string
}

/** eine Pinyin-Silbe (mit oder ohne Tonzahl) in Anlaut und Auslaut zerlegen */
export function parseSyllable(pinyin: string): Syllable {
  let s = pinyin.toLowerCase().replace(/[0-5]$/, '').replace(/ü|u:/g, 'v')
  if (s === 'r' || s === 'er') return { initial: '', final: 'er' }
  if (/^[yw]/.test(s)) return { initial: '', final: Y_W[s] ?? s.slice(1) }
  const initial = INITIALS.find((i) => s.startsWith(i)) ?? ''
  s = s.slice(initial.length)
  if ('jqx'.includes(initial) && initial && s.startsWith('u')) s = 'v' + s.slice(1)
  if (s === 'iu') s = 'iou'
  else if (s === 'ui') s = 'uei'
  else if (s === 'un') s = 'uen'
  else if (s === 'vn' || s === 'v' || s === 've' || s === 'van') {
    /* schon voll */
  }
  return { initial, final: s }
}

/** Kern und Endung eines Auslauts: Vokalgruppe und Art des Endes */
function finalShape(final: string): { group: string; coda: string } {
  if (final === 'er') return { group: 'er', coda: '' }
  const coda = final.endsWith('ng') || final.endsWith('n') ? 'nasal' : /[^i]i$|ei$/.test(final) && final.length > 1 ? 'i' : /ao$|ou$/.test(final) ? 'u' : ''
  // Kern ohne Gleitlaut vorn (i, u, ü) und ohne Endung
  let core = final.replace(/(ng|n)$/, '')
  if (coda === 'i') core = core.slice(0, -1)
  if (coda === 'u') core = core.slice(0, -1)
  if (core.length > 1 && 'iuv'.includes(core[0])) core = core.slice(1)
  const group = /a/.test(core) ? 'a' : /[oe]/.test(core) ? 'e' : core === 'u' ? 'u' : 'i'
  return { group, coda }
}

export type SoundTier = 'gleich' | 'fein' | 'mittel' | 'grob'

/**
 * Wie verschieden zwei Silben klingen (ohne Ton):
 * - fein: Anlaut aus derselben Klasse (zh/j/z, s/sh/x, m/n) und Auslaut mit gleichem Kern und gleicher Endung
 *   (an/ang, i/ü, ie/ue) – lässt sich ohne KI nicht verlässlich trennen;
 * - mittel: Anlaut aus einer anderen Klasse derselben Oberklasse (b/p, z/s, l/n), Auslaut ähnlich;
 * - grob: anderer Vokal oder andere Endung (lai/li, ma/mu, ba/ban), oder Anlaut aus einer anderen Oberklasse
 *   (Reibe-/Verschlusslaut gegen m, n, l, r oder gegen keinen Anlaut: sa/la, ma/a).
 */
export function soundTier(a: string, b: string): SoundTier {
  const x = parseSyllable(a)
  const y = parseSyllable(b)
  if (x.initial === y.initial && x.final === y.final) return 'gleich'
  const cx = INITIAL_CLASS[x.initial]
  const cy = INITIAL_CLASS[y.initial]
  const initDiff = x.initial === y.initial ? 0 : cx === cy ? 1 : INITIAL_SUPER[cx] === INITIAL_SUPER[cy] ? 2 : 3
  const fx = finalShape(x.final)
  const fy = finalShape(y.final)
  const finalDiff = x.final === y.final ? 0 : fx.group === fy.group && fx.coda === fy.coda ? 1 : 2
  if (finalDiff === 2 || initDiff === 3) return 'grob'
  return initDiff === 2 ? 'mittel' : 'fein'
}
