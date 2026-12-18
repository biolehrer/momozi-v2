// Der Hinweis „Nächste Rolle“ am Rand der Rolle: Er bildet sich wie ein Wassertropfen aus dem Rand. Erst wölbt sich
// der Rand, dann wächst daraus ein Tropfen, der über einen dünner werdenden Hals am Rand hängt, sich löst und zur
// Pille mit Text wird. Hier nur die Form (als Umriss längs der Mittellinie) und die Feder, die dem Finger folgt.

/** Lage der Pille, wenn sie ganz gelöst ist (px): Breite, Höhe, Abstand zum Rand */
export interface DropSize {
  width: number
  height: number
  gap: number
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const ramp = (x: number, a: number, b: number) => clamp01((x - a) / (b - a))
const smooth = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Abschnitte des Wegs (Anteil 0 bis 1, 1 = weit genug zum Loslassen) */
export const DROP = {
  /** bis hier wölbt sich der Rand zur vollen Höhe */
  swell: 0.42,
  /** von hier bis `free` wandert der Tropfen vom Rand weg, der Hals wird dünner und reißt */
  leave: 0.26,
  free: 0.74,
  /** ab hier sinkt der Fuß in den Rand zurück */
  sink: 0.4,
  /** von `stretch` bis `long` zieht sich der Tropfen zur Pille in die Länge */
  stretch: 0.4,
  long: 0.94,
  /** Fuß am Rand: so viel höher als der Körper und so weit reicht er hinein (Anteile des Körpers) */
  foot: 2.6,
  reach: 0.9,
  /** Hals zwischen Rand und Tropfen (Anteil des Körpers), wird dünner, bis er reißt */
  neck: 0.42,
}

export interface DropShape {
  /** Halbe Höhe des Körpers, Lage seines randnahen Endes (Abstand zum Rand) und Länge seines geraden Teils */
  r: number
  near: number
  straight: number
  /** halbe Höhe des Fußes am Rand und wie weit er hineinreicht */
  foot: number
  reach: number
  /** halbe Dicke des Halses */
  neck: number
  /** Rundung der Übergänge zwischen Fuß, Hals und Körper (px) */
  blend: number
}

export function dropShape(p: number, size: DropSize): DropShape {
  const R = size.height / 2
  const r = R * smooth(ramp(p, 0, DROP.swell))
  const go = smooth(ramp(p, DROP.leave, DROP.free))
  const hold = 1 - go
  const base = 1 - smooth(ramp(p, DROP.sink, DROP.free))
  return {
    r,
    near: lerp(-r, size.gap, go),
    straight: Math.max(0, size.width - size.height) * smooth(ramp(p, DROP.stretch, DROP.long)),
    // Fuß und Hals schwinden, während der Tropfen sich löst
    foot: r * DROP.foot * base,
    reach: r * DROP.reach,
    neck: r * DROP.neck * hold * hold,
    blend: r * 0.8 * hold,
  }
}

/** polynomisches weiches Maximum: verbindet zwei Formen mit einem runden Übergang (Hals) */
function smax(a: number, b: number, k: number) {
  // nur wo beide Teile da sind; sonst entstünde an freien Enden ein Saum
  k = Math.min(k, 2 * Math.min(a, b))
  if (k <= 0) return Math.max(a, b)
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.max(a, b) + (h * h * k) / 4
}

/** halbe Höhe der Form im Abstand `d` vom Rand */
export function dropHalf(s: DropShape, d: number): number {
  let body = 0
  const a = s.near + s.r
  const b = a + s.straight
  if (s.r > 0) {
    const off = d < a ? a - d : d > b ? d - b : 0
    body = off < s.r ? Math.sqrt(s.r * s.r - off * off) : 0
  }
  // der Fuß ist eine flache, breite Wölbung des Rands, die oben und unten tangential in ihn übergeht (Tiefe längs
  // des Rands wie (1 − y²)²): hoch am Rand, schnell schmal
  const foot = s.reach > 0 && d < s.reach ? s.foot * Math.sqrt(Math.max(0, 1 - Math.sqrt(d / s.reach))) : 0
  const neck = d <= a ? s.neck : 0
  if (body <= 0 && foot <= 0 && neck <= 0) return 0
  // weich verbunden: Fuß, Hals und Körper gehen mit runden Kehlen ineinander über
  return smax(smax(body, neck, s.blend), foot, s.blend)
}

/** Ende der Form (Abstand vom Rand) */
export const dropEnd = (s: DropShape) => Math.max(s.near + 2 * s.r + s.straight, s.foot > 0 ? s.reach : 0) + s.blend / 4

const r2 = (x: number) => Math.round(x * 100) / 100 + 0

/**
 * Umriss als SVG-Pfad. `edge` ist die x-Lage des Rands, `side` 1, wenn die Form nach links in die Fläche wächst
 * (rechter Rand), sonst -1; `cy` die Mitte.
 */
export function dropPath(s: DropShape, edge: number, side: 1 | -1, cy: number): string {
  const end = dropEnd(s)
  if (end <= 0 || (s.r <= 0 && s.foot <= 0)) return ''
  // gleichmäßig über die Länge, dazu dicht an den runden Enden des Körpers, damit sie glatt bleiben
  const ds = new Set<number>()
  const n = 72
  for (let i = 0; i <= n; i++) ds.add((end * i) / n)
  const a = s.near + s.r
  const b = a + s.straight
  for (let i = 0; i <= 16; i++) {
    const c = Math.cos((Math.PI / 2) * (i / 16))
    ds.add(a - s.r * c)
    ds.add(b + s.r * c)
  }
  const list = [...ds].filter((d) => d >= 0 && d <= end).sort((x, y) => x - y)
  const x = (d: number) => r2(edge - side * d)
  const top = list.map((d) => `${x(d)},${r2(cy - dropHalf(s, d))}`)
  const bottom = list.reverse().map((d) => `${x(d)},${r2(cy + dropHalf(s, d))}`)
  // am Rand ein Stück über ihn hinaus, damit der Fuß nahtlos aus dem Rand kommt
  const out = r2(edge + side * 4)
  const h0 = dropHalf(s, 0)
  return `M${out},${r2(cy - h0)}L${top.join('L')}L${bottom.join('L')}L${out},${r2(cy + h0)}Z`
}

/** ein Schritt einer Feder (Antwortzeit s, Nachschwingen 0 bis 1) zum Ziel; gibt Lage und Tempo zurück */
export function springStep(x: number, v: number, target: number, dt: number, response = 0.38, bounce = 0.22) {
  const k = ((2 * Math.PI) / response) ** 2
  const c = (4 * Math.PI * (1 - bounce)) / response
  const steps = Math.max(1, Math.ceil(dt / 0.004))
  const h = dt / steps
  for (let i = 0; i < steps; i++) {
    v += (k * (target - x) - c * v) * h
    x += v * h
  }
  return { x, v }
}
