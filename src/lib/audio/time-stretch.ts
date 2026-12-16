/**
 * Langsamer abspielen bei gleicher Tonhöhe (Tempo im Podcast). Web Audio kann eine Aufnahme nur schneller oder langsamer
 * abspielen, dann ändert sich mit dem Tempo auch die Tonhöhe, und bei einer Tonsprache verschieben sich so die Töne. Darum
 * dehnen wir die Aufnahme vorher selbst, nach WSOLA (Überlappen und Addieren mit Ähnlichkeitssuche, wie es auch
 * Browser für ihre eigenen Abspieler tun): Die Aufnahme wird in kurze, sich überlappende Stücke zerlegt, die im Ergebnis
 * enger aufeinander folgen als in der Vorlage. Jedes Stück wird in einem kleinen Fenster um seine Stelle so gewählt, dass
 * es möglichst nahtlos an das vorige anschließt; so bleiben Stimmlage und Klang erhalten.
 * Reine Rechnung ohne Svelte-Zustand, damit sie sich testen lässt.
 */

/** wählbare Tempi im Podcast, schnellstes zuerst */
export const PODCAST_RATES = [1, 0.9, 0.75] as const
export type PodcastRate = (typeof PODCAST_RATES)[number]

/** gespeicherter Wert als Tempo; Unbekanntes wird zu normal */
export function podcastRateOf(v: unknown): PodcastRate {
  return PODCAST_RATES.find((r) => r === v) ?? 1
}

/** nächstes Tempo beim Antippen: normal, etwas langsamer, langsam, wieder normal */
export function nextPodcastRate(r: PodcastRate): PodcastRate {
  const i = PODCAST_RATES.indexOf(r)
  return PODCAST_RATES[(i + 1) % PODCAST_RATES.length]
}

/** Anzeige: „1×“, „0,9×“, „0,75×“ */
export const rateLabel = (r: number) => `${String(r).replace('.', ',')}×`

/** Länge eines Stücks (s): kurz genug für Silben, lang genug für eine volle Schwingung auch tiefer Stimmen */
const WINDOW = 0.02
/** so weit (s) darf ein Stück vor oder nach seiner Stelle gesucht werden */
const SEARCH = 0.01
/** für die grobe Suche genügt eine Auflösung um 4 kHz (Grundton der Stimme bis etwa 400 Hz); danach wird fein nachgesucht */
const COARSE_RATE = 4000

/**
 * Aufnahme `data` auf das Tempo `rate` bringen (0,75: dauert 4/3 so lang), Tonhöhe unverändert. Bei 1 eine Kopie der
 * Vorlage.
 */
export function stretch(data: Float32Array, sampleRate: number, rate: number): Float32Array<ArrayBuffer> {
  if (rate === 1 || !data.length) return data.slice()
  const n = 2 * Math.max(8, Math.round((sampleRate * WINDOW) / 2))
  const hop = n / 2
  const outLen = Math.ceil(data.length / rate)
  // mindestens ein ganzes Stück lang, damit die Suche nie über das Ende hinaus liest
  const src = data.length >= n ? data : padded(data, n)
  const last = src.length - n
  const radius = Math.round(sampleRate * SEARCH)
  // grobe Suche auf einer ausgedünnten Fassung (jedes `step`-te Sample, vorher gemittelt), dann fein um den besten Treffer
  const step = Math.max(1, Math.round(sampleRate / COARSE_RATE))
  const coarse = thin(src, step)
  const cn = Math.floor(n / step)
  const out = new Float32Array(outLen + n)
  const weight = new Float32Array(outLen + n)
  const win = new Float32Array(n)
  for (let i = 0; i < n; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)

  let prev = 0
  for (let k = 0; k * hop < outLen; k++) {
    let pos = 0
    if (k > 0) {
      // Stelle in der Vorlage, die zu diesem Zeitpunkt im Ergebnis gehört, und die natürliche Fortsetzung des vorigen Stücks
      const nominal = Math.min(last, Math.round(k * hop * rate))
      const ref = Math.min(last, prev + hop)
      const from = Math.max(0, nominal - radius)
      const to = Math.min(last, nominal + radius)
      pos = nominal
      if (step > 1) {
        const c = best(coarse, Math.round(ref / step), Math.ceil(from / step), Math.floor(to / step), cn, 1, nominal / step)
        const center = c * step
        pos = best(src, ref, Math.max(from, center - step), Math.min(to, center + step), n, 4, center)
      } else pos = best(src, ref, from, to, n, 1, nominal)
    }
    const at = k * hop
    for (let i = 0; i < n; i++) {
      out[at + i] += src[pos + i] * win[i]
      weight[at + i] += win[i]
    }
    prev = pos
  }
  // durch die Summe der Fenster teilen: in der Mitte ist sie 1, am Anfang und Ende gleicht das den Auf- und Abstieg aus
  const result = new Float32Array(outLen)
  for (let i = 0; i < outLen; i++) result[i] = weight[i] > 1e-3 ? out[i] / weight[i] : 0
  return result
}

/**
 * Stelle zwischen `from` und `to`, deren Stück (Länge `len`, jedes `stride`-te Sample) am ähnlichsten zu dem ab `ref`
 * ist (Kreuzkorrelation, auf die Energie des Kandidaten normiert); ohne jede Ähnlichkeit bleibt es bei `fallback`
 */
function best(d: Float32Array, ref: number, from: number, to: number, len: number, stride: number, fallback: number): number {
  let top = 0
  let at = Math.round(fallback)
  for (let p = from; p <= to; p++) {
    let dot = 0
    let energy = 0
    for (let i = 0; i < len; i += stride) {
      const a = d[p + i]
      dot += a * d[ref + i]
      energy += a * a
    }
    const s = energy > 0 ? dot / Math.sqrt(energy) : 0
    if (s > top) [top, at] = [s, p]
  }
  return Math.min(Math.max(at, from), to)
}

/** jedes `step`-te Sample als Mittel der `step` Samples davor und danach (grobe Tiefpassfilterung) */
function thin(d: Float32Array, step: number): Float32Array {
  const out = new Float32Array(Math.ceil(d.length / step) + 1)
  for (let j = 0; j * step < d.length; j++) {
    let sum = 0
    const end = Math.min(d.length, (j + 1) * step)
    for (let i = j * step; i < end; i++) sum += d[i]
    out[j] = sum / step
  }
  return out
}

function padded(d: Float32Array, len: number): Float32Array {
  const out = new Float32Array(len)
  out.set(d)
  return out
}
