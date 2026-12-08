<script lang="ts">
  // QR-Code als SVG (Bibliothek uqr): dunkle Module auf Weiß, mit Ruhezone, auch im dunklen Farbschema, damit jede
  // Kamera ihn liest.
  import { encode } from 'uqr'

  let { text, size = 220, label }: { text: string; size?: number; label: string } = $props()

  const QUIET = 4
  const qr = $derived(encode(text, { ecc: 'M' }))
  const dim = $derived(qr.size + 2 * QUIET)
  /** alle dunklen Module als ein Pfad, je Zeile zusammenhängende Stücke als ein Rechteck */
  const path = $derived.by(() => {
    let d = ''
    qr.data.forEach((row, y) => {
      let x = 0
      while (x < row.length) {
        if (!row[x]) {
          x++
          continue
        }
        const start = x
        while (x < row.length && row[x]) x++
        d += `M${start + QUIET} ${y + QUIET}h${x - start}v1h${start - x}z`
      }
    })
    return d
  })
</script>

<svg
  class="qr"
  width={size}
  height={size}
  viewBox="0 0 {dim} {dim}"
  role="img"
  aria-label={label}
  shape-rendering="crispEdges"
>
  <rect width={dim} height={dim} fill="#fff" />
  <path d={path} fill="#000" />
</svg>

<style>
  .qr {
    display: block;
    max-width: 100%;
    height: auto;
    border-radius: 8px;
  }
</style>
