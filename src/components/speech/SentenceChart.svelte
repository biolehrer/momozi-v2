<script lang="ts">
  // Satzmelodie beim Nachsprechen: breite, blasse Linie = Vorlage, kräftige Linie = die eigene Stimme, zeitlich auf die
  // Vorlage gelegt (lib/speech/shadow.ts). Unter der Kurve stehen die Wörter an ihrer Stelle; Wörter, die anders
  // klangen, sind sanft hinterlegt. Beide Kurven in Halbtönen um die eigene Stimmlage.

  let {
    reference,
    own = [],
    start,
    words,
    marked = [],
  }: {
    /** Vorlage, je 10 ms ab `start` (null = keine Stimme) */
    reference: (number | null)[]
    /** eigene Stimme auf derselben Zeitachse */
    own?: (number | null)[]
    /** Zeit des ersten Werts in der Vorlage (s) */
    start: number
    /** Wörter mit Zeitraum in der Vorlage (s) */
    words: { label: string; from: number; to: number }[]
    /** Index der markierten Wörter */
    marked?: number[]
  } = $props()

  const W = 320
  const H = 132
  const LABEL = 30
  const PAD = 10
  /** angezeigter Bereich in Halbtönen um die Mitte */
  const RANGE = 9
  const STEP = 0.01

  const t0 = $derived(Math.min(start, words[0]?.from ?? start))
  const t1 = $derived(Math.max(start + reference.length * STEP, words[words.length - 1]?.to ?? 0))
  const x = (t: number) => PAD + ((t - t0) / Math.max(0.1, t1 - t0)) * (W - 2 * PAD)
  const y = (st: number) => H / 2 - (Math.max(-RANGE, Math.min(RANGE, st)) / RANGE) * (H / 2 - PAD)

  function path(values: (number | null)[]): string {
    let d = ''
    let open = false
    values.forEach((v, i) => {
      if (v === null || !Number.isFinite(v)) {
        open = false
        return
      }
      d += `${open ? 'L' : 'M'}${x(start + i * STEP).toFixed(1)} ${y(v).toFixed(1)}`
      open = true
    })
    return d
  }
  /** Schriftgröße der Wortbeschriftung: passt sich an, wenn ein Wort wenig Platz hat */
  const fontFor = (label: string, from: number, to: number) => Math.max(10, Math.min(17, ((x(to) - x(from)) / Math.max(1, [...label].length)) * 0.95))
</script>

<svg class="chart" viewBox="0 0 {W} {H + LABEL}" role="img" aria-label="Satzmelodie: Vorlage und eigene Stimme">
  {#each words as w, i (i)}
    {#if marked.includes(i)}
      <rect class="mark" x={x(w.from)} y={PAD / 2} width={Math.max(2, x(w.to) - x(w.from))} height={H + LABEL - PAD} rx="6" />
    {/if}
  {/each}
  <line class="guide" x1={PAD} x2={W - PAD} y1={y(6)} y2={y(6)} />
  <line class="guide mid" x1={PAD} x2={W - PAD} y1={y(0)} y2={y(0)} />
  <line class="guide" x1={PAD} x2={W - PAD} y1={y(-6)} y2={y(-6)} />
  {#each words as w, i (i)}
    {#if i}<line class="cut" x1={x(w.from)} x2={x(w.from)} y1={PAD} y2={H - PAD} />{/if}
  {/each}
  <path class="reference" d={path(reference)} />
  {#if own.length}<path class="own" d={path(own)} />{/if}
  {#each words as w, i (i)}
    <text
      class="word"
      class:marked={marked.includes(i)}
      lang="zh-Hans"
      x={(x(w.from) + x(w.to)) / 2}
      y={H + LABEL / 2 + 3}
      font-size={fontFor(w.label, w.from, w.to)}>{w.label}</text
    >
  {/each}
</svg>

<style>
  .chart {
    width: 100%;
    height: auto;
    display: block;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 12px;
  }
  .guide {
    stroke: var(--line);
    stroke-width: 1;
    stroke-dasharray: 3 4;
  }
  .guide.mid {
    stroke-dasharray: none;
  }
  .cut {
    stroke: var(--line);
    stroke-width: 1;
  }
  .mark {
    fill: var(--mark);
  }
  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .reference {
    stroke: var(--muted);
    stroke-width: 7;
    opacity: 0.4;
  }
  .own {
    stroke: var(--ink);
    stroke-width: 2.5;
  }
  .word {
    fill: var(--ink);
    text-anchor: middle;
    dominant-baseline: middle;
  }
  .word.marked {
    fill: var(--hint);
    font-weight: 700;
  }
</style>
