<script lang="ts">
  // Zahl, die hochzählt (Abschluss-Bildschirm); bei „Bewegung reduzieren“ sofort der Endwert
  import { onMount } from 'svelte'

  let { to, duration = 700 }: { to: number; duration?: number } = $props()
  let shown = $state(0)

  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shown = to
      return
    }
    const start = performance.now() + 250
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration))
      shown = Math.round(to * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // Kommen keine Bilder (Stromsparen, gedrosselter Browser), steht trotzdem der Endwert da
    const sure = setTimeout(() => {
      cancelAnimationFrame(raf)
      shown = to
    }, 250 + duration + 300)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(sure)
    }
  })
</script>

{shown}
