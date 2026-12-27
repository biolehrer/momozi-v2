<script lang="ts">
  // Inhalt des Fensters „HSK-Stufe“ im Lernpfad (views/Path.svelte): die Stufen als Treppe, jede Stufe eine Säule, die
  // nach rechts höher wird und sich mit den XP der Stufe von unten füllt. Geschaffte Stufen tragen einen kleinen roten
  // Stempel, Stufen mit zwei Teilen (ab HSK 5) eine feine Linie an der Grenze von Teil 1, Stufen ohne Lektionen stehen
  // gestrichelt mit Schloss da. Antippen zeigt erst nur die Zahlen der Stufe darunter (Anteil, Balken je Teil,
  // Lektionen, XP) und ihre Siegel, klein, acht in einer Reihe; gewechselt wird erst mit dem Knopf „Zu HSK N wechseln“.
  // So kann man in andere Stufen hineinschauen, ohne den Lernpfad zu verlassen, und das Fenster bleibt kurz.
  import Icon from './Icon.svelte'
  import UnitSeal from './momo/UnitSeal.svelte'
  import { isIconName } from '../lib/icons'
  import { unitHue } from '../lib/colors'
  import type { LevelSummary } from '../lib/progress'

  type SealUnit = { id: string; number: number; title: string; icon?: string; level: number; on: boolean; hanzi?: string }
  let {
    summaries,
    shown,
    later,
    onpick,
    sealsOf,
  }: {
    summaries: LevelSummary[]
    /** angezeigte Stufe */
    shown: number
    /** Stufen ohne Lektionen */
    later: number[]
    onpick: (level: number) => void
    /** Siegel einer Stufe je Teil (ohne Teile eine Gruppe); leer: keine Siegel-Sammlung */
    sealsOf: (level: number) => { teil?: number; units: SealUnit[] }[]
  } = $props()

  /** niedrigste und höchste Säule (px) */
  const LOW = 48
  const HIGH = 190

  const pct = (x: { xp: number; maxXp: number }) => (x.maxXp ? x.xp / x.maxXp : 0)
  const percent = (x: { xp: number; maxXp: number }) => Math.round(100 * pct(x))
  const finished = (x: LevelSummary) => x.lessons > 0 && x.done >= x.lessons
  /** Stufen der Reihe nach, die ohne Lektionen als „folgt“ */
  const steps = $derived([
    ...summaries.filter((x) => x.lessons).map((x) => ({ level: x.level, x })),
    ...later.map((level) => ({ level, x: undefined })),
  ])
  const height = (i: number) => LOW + (i * (HIGH - LOW)) / Math.max(1, steps.length - 1)
  /** angetippte Säule: zeigt ihre Zahlen und Siegel; ohne Tipp die angezeigte Stufe */
  let peek = $state<number | null>(null)
  const looked = $derived(peek ?? shown)
  const cur = $derived(summaries.find((x) => x.level === looked && x.lessons))
  const seals = $derived(sealsOf(looked))
  const sealCount = $derived(seals.reduce((n, g) => n + g.units.filter((u) => u.on).length, 0))
  const sealTotal = $derived(seals.reduce((n, g) => n + g.units.length, 0))
</script>

<div class="stairs" style:--n={steps.length}>
  {#each steps as { level, x }, i (level)}
    {#if x}
      {@const on = level === shown}
      <button
        class="step"
        class:on
        class:peek={level === looked && !on}
        aria-pressed={level === looked}
        aria-label="HSK {level}, {finished(x) ? 'geschafft' : `${percent(x)} Prozent`}"
        onclick={() => (peek = level)}
      >
        <span class="col" style:height="{height(i)}px">
          <span class="fill" style:height="{100 * pct(x)}%"></span>
          {#if x.parts.length > 1}
            {@const all = x.parts.reduce((n, q) => n + q.maxXp, 0) || 1}
            <span class="tick" style:bottom="{(100 * x.parts[0].maxXp) / all}%"></span>
          {/if}
          {#if finished(x)}<span class="stamp" aria-hidden="true"><Icon name="check" size={12} stroke={3} /></span>{/if}
        </span>
        <span class="num">{level}</span>
      </button>
    {:else}
      <div class="step off" role="img" aria-label="HSK {level}: Lektionen folgen">
        <span class="col" style:height="{height(i)}px"><span class="lock"><Icon name="lock" size={16} /></span></span>
        <span class="num">{level}</span>
      </div>
    {/if}
  {/each}
</div>

{#if cur}
  <div class="detail">
    <div class="d-head">
      <span class="d-title">HSK {cur.level}</span>
      <span class="d-pct">{percent(cur)} %</span>
    </div>
    {#if cur.parts.length}
      <!-- je Teil ein Stück des Balkens, so lang wie sein Anteil an der Stufe -->
      <span class="part-bars" aria-hidden="true">
        {#each cur.parts as part (part.teil)}
          <span class="part-bar" style:flex-grow={part.maxXp}
            ><span class="bar"><span style="width: {100 * pct(part)}%"></span></span><span class="part-label">Band {part.teil}</span></span
          >
        {/each}
      </span>
    {:else}
      <span class="bar" aria-hidden="true"><span style="width: {100 * pct(cur)}%"></span></span>
    {/if}
    <span class="d-facts">{cur.done} von {cur.lessons} Lektionen · {cur.xp} XP</span>
    {#if cur.level !== shown}
      <button class="btn primary go" onclick={() => onpick(cur.level)}>Zu HSK {cur.level} wechseln</button>
    {/if}
  </div>
{/if}

{#if sealTotal}
  <section class="seals" aria-labelledby="seals-title">
    <div class="seals-head">
      <h3 id="seals-title">Siegel</h3>
      <span class="seals-count">{sealCount} von {sealTotal}</span>
    </div>
    {#each seals as g (g.teil ?? 0)}
      {#if g.teil}<p class="seals-part">Band {g.teil}</p>{/if}
      <ul>
        {#each g.units as u (u.id)}
          <li
            class={unitHue(u.number, u.level)}
            class:off={!u.on}
            aria-label="Rolle {u.number}, {u.title}: {u.on ? `geschafft${u.hanzi ? `, Zeichen ${u.hanzi}` : ''}` : 'noch offen'}"
          >
            <span class="sq" aria-hidden="true">
              {#if u.on}<UnitSeal number={u.number} icon={u.icon} />{:else if isIconName(u.icon)}<Icon name={u.icon} size={16} />{/if}
            </span>
          </li>
        {/each}
      </ul>
    {/each}
  </section>
{/if}

<style>
  /* ---------- Treppe ---------- */
  .stairs {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    align-items: end;
    gap: 8px;
    margin: 4px 0 18px;
  }
  .step {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .step:focus-visible {
    outline: none;
  }
  .step:focus-visible .col {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .col {
    position: relative;
    display: block;
    border-radius: 10px 10px 6px 6px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .fill {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--xp);
  }
  .step.on .col {
    outline: 2.5px solid var(--accent);
    outline-offset: 2px;
  }
  /* angetippt, aber nicht die angezeigte Stufe */
  .step.peek .col {
    outline: 2.5px dashed var(--accent);
    outline-offset: 2px;
  }
  .go {
    margin-top: 12px;
    width: 100%;
  }
  /* Grenze zwischen Teil 1 und Teil 2 */
  .tick {
    position: absolute;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--surface);
    opacity: 0.9;
  }
  .stamp {
    position: absolute;
    top: 7px;
    left: 50%;
    width: 20px;
    height: 20px;
    margin-left: -10px;
    border-radius: 6px;
    display: grid;
    place-items: center;
    background: var(--seal);
    color: var(--seal-ink);
    transform: rotate(-6deg);
  }
  .num {
    text-align: center;
    font-weight: 800;
  }
  .step.on .num {
    color: var(--accent);
  }
  .step.off {
    color: var(--muted);
  }
  .step.off .col {
    background: none;
    border: 2px dashed var(--line);
  }
  .step.off .num {
    font-weight: 600;
  }
  .lock {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--outline);
  }

  /* ---------- Stand der angezeigten Stufe ---------- */
  .detail {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .d-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
  .d-title {
    font-weight: 800;
    font-size: 1.05rem;
  }
  .d-pct {
    font-weight: 700;
    color: var(--xp);
    font-variant-numeric: tabular-nums;
  }
  .d-facts {
    font-size: 0.875rem;
    color: var(--muted);
  }
  .bar {
    display: block;
    height: 8px;
    border-radius: 4px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--xp);
    border-radius: 4px;
  }
  .part-bars {
    display: flex;
    gap: 6px;
  }
  .part-bar {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .part-label {
    font-size: 0.75rem;
    color: var(--muted);
  }

  /* ---------- Siegel ---------- */
  .seals {
    margin-top: 18px;
    padding-top: 14px;
    border-top: var(--hair) solid var(--line);
  }
  .seals-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
  }
  .seals h3 {
    margin: 0;
    font-size: 1rem;
  }
  .seals-count {
    font-size: 0.875rem;
    color: var(--muted);
  }
  .seals-part {
    margin: 12px 0 0;
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--muted);
  }
  .seals ul {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 8px 6px;
  }
  .seals li {
    display: grid;
    place-items: center;
  }
  .sq {
    width: 34px;
    height: 34px;
    display: grid;
    place-items: center;
    transform: rotate(-4deg);
  }
  .off .sq {
    transform: none;
    border-radius: 9px;
    border: 1.5px dashed var(--line);
    color: var(--outline);
  }
</style>
