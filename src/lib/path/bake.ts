// Die lavierte Landschaft einer Rolle (wash.ts, Filter in Path.svelte) einmal als Bild festhalten: SVG-Filter live über
// einer breiten Rolle bremsen jedes Schieben, weil der Browser sie bei jedem Bild neu rechnet. Hier werden die Formen
// mit ihren berechneten Farben (CSS-Variablen, Thema, Farbe der Einheit) in ein eigenes SVG kopiert; als Bild gemalt
// rechnet der Browser die Filter nur einmal. Das SVG-Bild wird danach noch über ein Canvas in Pixel in Bildschirmauflösung
// umgerechnet: Safari am iPad malt SVG-Bilder mit Filtern sonst grob und die ganze Rolle wirkt verschwommen.

const NS = 'http://www.w3.org/2000/svg'
/** Höchstens so viele Pixel je Canvas (iOS Safari: Fläche bis ~16,7 Mio., Kante bis 16 384) */
const MAX_AREA = 16_000_000
const MAX_SIDE = 16_384

/** Malt das dekodierte SVG-Bild in Bildschirmauflösung in ein Canvas und gibt eine Blob-URL des PNG zurück */
async function rasterize(img: HTMLImageElement, W: number, H: number): Promise<string | null> {
  const k = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(MAX_AREA / (W * H)), MAX_SIDE / W, MAX_SIDE / H)
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(W * k))
  c.height = Math.max(1, Math.round(H * k))
  const cx = c.getContext('2d')
  if (!cx) return null
  cx.drawImage(img, 0, 0, c.width, c.height)
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'))
  c.width = c.height = 0
  return blob ? URL.createObjectURL(blob) : null
}

const PAINT = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'opacity']

/** `url("http://…/#roll-far")` oder `url(#roll-far)` → `url(#roll-far)` */
function localUrl(v: string): string {
  const m = /url\(\s*["']?[^"'#)]*(#[^"')]+)["']?\s*\)/.exec(v)
  return m ? `url(${m[1]})` : v
}

function copyStyle(from: Element, to: Element, props: readonly string[]) {
  const cs = getComputedStyle(from)
  for (const p of props) {
    const v = cs.getPropertyValue(p)
    if (v && v !== 'none' && v !== 'normal') to.setAttribute(p, p === 'fill' || p === 'stroke' ? localUrl(v) : v)
    else if (v === 'none' && (p === 'fill' || p === 'stroke')) to.setAttribute(p, 'none')
  }
}

/**
 * Malt die Gruppe `layers` (mit den Verläufen und Filtern aus `defs`) als eigenes SVG und gibt eine Blob-URL zurück, die
 * schon dekodiert ist, wenn möglich als PNG in Bildschirmauflösung. Die Gruppe darf dabei unsichtbar sein (display: none),
 * berechnete Farben gibt es trotzdem.
 */
export async function bakeLayers(defs: SVGDefsElement, layers: SVGGElement, W: number, H: number): Promise<string | null> {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('xmlns', NS)
  svg.setAttribute('width', String(W))
  svg.setAttribute('height', String(H))
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  const d2 = defs.cloneNode(true) as SVGDefsElement
  const stops = defs.querySelectorAll('stop')
  d2.querySelectorAll('stop').forEach((s, i) => {
    const cs = getComputedStyle(stops[i])
    s.setAttribute('stop-color', cs.getPropertyValue('stop-color'))
    s.setAttribute('stop-opacity', cs.getPropertyValue('stop-opacity') || '1')
    s.removeAttribute('class')
  })
  svg.appendChild(d2)
  const g2 = layers.cloneNode(true) as SVGGElement
  g2.removeAttribute('style')
  const a = [layers, ...layers.querySelectorAll('*')]
  const b = [g2, ...g2.querySelectorAll('*')]
  a.forEach((el, i) => {
    const to = b[i]
    if (el.tagName === 'g') {
      const fl = getComputedStyle(el).getPropertyValue('filter')
      if (fl && fl !== 'none') to.setAttribute('filter', localUrl(fl))
    } else if (el.tagName === 'path') copyStyle(el, to, PAINT)
    to.removeAttribute('class')
  })
  svg.appendChild(g2)
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const png = await rasterize(img, W, H).catch(() => null)
    if (!png) return url
    URL.revokeObjectURL(url)
    const out = new Image()
    out.src = png
    await out.decode()
    return png
  } catch {
    URL.revokeObjectURL(url)
    return null
  }
}
