<script lang="ts" module>
  export interface ChartSyllable {
    /** Soll-Kurve in Halbtönen */
    target: number[]
    /** Tonfarbe 1–5 der Soll-Kurve */
    tone: number
    /** eigene Kurve in Halbtönen (fehlt, solange nichts aufgenommen ist) */
    own?: number[]
    ok?: boolean
  }
</script>

<script lang="ts">
  // Tonhöhe im Versuch „Sprechen“: breite, blasse Linie = Soll-Verlauf (Wörter: idealisierter Ton je Silbe, Sätze:
  // gemessen an der Vorlage), kräftige Linie = die eigene Stimme. Beide sind auf ihre eigene Stimmlage bezogen
  // (Halbtöne um den Mittelwert), damit tiefe und hohe Stimmen vergleichbar sind.

  let {
    syllables = [],
    reference = [],
    own = [],
  }: {
    /** Wörter: je Silbe Soll und Ist */
    syllables?: ChartSyllable[]
    /** Sätze: Verlauf der Vorlage (null = Lücke) */
    reference?: (number | null)[]
    /** Sätze: eigener Verlauf */
    own?: (number | null)[]
  } = $props()

  const W = 320
  const H = 132
  const PAD = 12
  /** angezeigter Bereich in Halbtönen um die Mitte */
  const RANGE = 9

  const y = (st: number) => H / 2 - (Math.max(-RANGE, Math.min(RANGE, st)) / RANGE) * (H / 2 - PAD)

  /** Linienzug mit Lücken bei null */
  function path(values: (number | null)[], x0: number, x1: number): string {
    let d = ''
    let open = false
    values.forEach((v, i) => {
      if (v === null || !Number.isFinite(v)) {
        open = false
        return
      }
      const x = values.length === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (values.length - 1)
      d += `${open ? 'L' : 'M'}${x.toFixed(1)} ${y(v).toFixed(1)}`
      open = true
    })
    return d
  }

  const mean = (v: (number | null)[]) => {
    const n = v.filter((x): x is number => x !== null)
    return n.length ? n.reduce((s, x) => s + x, 0) / n.length : 0
  }
  /** Kurven einer Gruppe gemeinsam auf ihren Mittelwert setzen */
  const centred = (groups: (number | null)[][]) => {
    const m = mean(groups.flat())
    return groups.map((g) => g.map((v) => (v === null ? null : v - m)))
  }

  const word = $derived.by(() => {
    if (!syllables.length) return null
    const n = syllables.length
    const slot = (W - 2 * PAD) / n
    const targets = centred(syllables.map((s) => s.target))
    const owns = syllables.every((s) => s.own) ? centred(syllables.map((s) => s.own!)) : null
    return syllables.map((s, i) => {
      const x0 = PAD + slot * i + (n > 1 ? 10 : 0)
      const x1 = PAD + slot * (i + 1) - (n > 1 ? 10 : 0)
      return { tone: s.tone, ok: s.ok, target: path(targets[i], x0, x1), own: owns ? path(owns[i], x0, x1) : '' }
    })
  })

  const sentence = $derived.by(() => {
    if (syllables.length) return null
    const [ref, me] = [centred([reference])[0], centred([own])[0]]
    return { ref: path(ref, PAD, W - PAD), own: path(me, PAD, W - PAD) }
  })
</script>

<svg class="chart" viewBox="0 0 {W} {H}" role="img" aria-label="Tonhöhe: Soll-Verlauf und eigene Stimme">
  <line class="guide" x1={PAD} x2={W - PAD} y1={y(6)} y2={y(6)} />
  <line class="guide mid" x1={PAD} x2={W - PAD} y1={y(0)} y2={y(0)} />
  <line class="guide" x1={PAD} x2={W - PAD} y1={y(-6)} y2={y(-6)} />
  {#if word}
    {#each word as s, i (i)}
      <path class="target" d={s.target} style:--c="var(--tone{s.tone})" />
    {/each}
    {#each word as s, i (i)}
      {#if s.own}<path class="own" class:bad={s.ok === false} d={s.own} />{/if}
    {/each}
  {:else if sentence}
    <path class="reference" d={sentence.ref} />
    <path class="own" d={sentence.own} />
  {/if}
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
  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .target {
    stroke: var(--c);
    stroke-width: 14;
    opacity: 0.28;
  }
  .reference {
    stroke: var(--muted);
    stroke-width: 6;
    opacity: 0.45;
  }
  .own {
    stroke: var(--ink);
    stroke-width: 3;
  }
  .own.bad {
    stroke: var(--bad);
  }
</style>
