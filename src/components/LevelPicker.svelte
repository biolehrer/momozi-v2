<script lang="ts">
  // ENTWURF: Inhalt des Fensters „HSK-Stufe“ in drei Varianten (a Liste, b Kacheln, c Treppe), dazu kompakte Siegel.
  import Icon from './Icon.svelte'
  import UnitSeal from './momo/UnitSeal.svelte'
  import { isIconName } from '../lib/icons'
  import { unitHue } from '../lib/colors'
  import type { LevelSummary } from '../lib/progress'

  type SealUnit = { id: string; number: number; title: string; icon?: string; level: number; on: boolean; hanzi?: string }
  let {
    variant,
    summaries,
    shown,
    later,
    onpick,
    seals,
  }: {
    variant: 'a' | 'b' | 'c'
    summaries: LevelSummary[]
    shown: number
    later: number[]
    onpick: (lvl: number) => void
    seals: { teil?: number; units: SealUnit[] }[]
  } = $props()

  const open = $derived(summaries.filter((x) => x.lessons))
  const pct = (x: { xp: number; maxXp: number }) => (x.maxXp ? x.xp / x.maxXp : 0)
  const finished = (x: LevelSummary) => x.lessons > 0 && x.done >= x.lessons
  const cur = $derived(open.find((x) => x.level === shown))
  /** alle Stufen der Reihe nach, spätere ohne Lektionen als „folgt“ */
  const all = $derived([...open.map((x) => ({ level: x.level, x })), ...later.map((level) => ({ level, x: undefined }))])
  const sealCount = $derived(seals.reduce((n, g) => n + g.units.filter((u) => u.on).length, 0))
  const sealTotal = $derived(seals.reduce((n, g) => n + g.units.length, 0))

  /** Ring: Umfang für r = 26 */
  const C = 2 * Math.PI * 26
</script>

{#snippet detail(x: LevelSummary, title = true)}
  <div class="detail">
    {#if title}<div class="d-head">
      <span class="d-title">HSK {x.level}</span>
      <span class="d-pct">{Math.round(100 * pct(x))} %</span>
    </div>{/if}
    {#if x.parts.length}
      <span class="part-bars" aria-hidden="true">
        {#each x.parts as part (part.teil)}
          <span class="part-bar" style:flex-grow={part.maxXp}
            ><span class="bar"><span style="width: {100 * pct(part)}%"></span></span><span class="part-label">Teil {part.teil}</span></span
          >
        {/each}
      </span>
    {:else}
      <span class="bar" aria-hidden="true"><span style="width: {100 * pct(x)}%"></span></span>
    {/if}
    <span class="d-facts">{x.done} von {x.lessons} Lektionen · {x.xp} XP</span>
  </div>
{/snippet}

{#if variant === 'a'}
  <div class="list">
    {#each all as { level, x } (level)}
      {#if x}
        {@const on = level === shown}
        <button class="row" class:on aria-pressed={on} onclick={() => onpick(level)}>
          <span class="r-lv">HSK {level}</span>
          {#if on}
            <span class="r-grow"></span>
            <span class="d-pct">{Math.round(100 * pct(x))} %</span>
          {:else if finished(x)}
            <span class="r-grow"></span>
            <span class="r-done"><Icon name="check" size={14} stroke={3} /></span>
          {:else}
            <span class="r-grow"><span class="bar thin"><span style="width: {100 * pct(x)}%"></span></span></span>
            <span class="r-pct">{Math.round(100 * pct(x))} %</span>
          {/if}
        </button>
        {#if on}<div class="row-detail">{@render detail(x, false)}</div>{/if}
      {:else}
        <div class="row off"><span class="r-lv">HSK {level}</span><span class="r-grow"></span><span class="r-later">folgt</span></div>
      {/if}
    {/each}
  </div>
{:else if variant === 'b'}
  <div class="tiles">
    {#each all as { level, x } (level)}
      {#if x}
        {@const on = level === shown}
        {@const p = pct(x)}
        <button class="tile" class:on aria-pressed={on} aria-label="HSK {level}" onclick={() => onpick(level)}>
          <svg class="ring" viewBox="0 0 60 60" aria-hidden="true">
            <circle cx="30" cy="30" r="26" class="track" />
            {#if x.parts.length}
              {@const tot = x.parts.reduce((n, q) => n + q.maxXp, 0) || 1}
              {@const gap = 3}
              {#each x.parts as part, i (part.teil)}
                {@const start = x.parts.slice(0, i).reduce((n, q) => n + q.maxXp, 0) / tot}
                {@const len = (part.maxXp / tot) * C - gap}
                <circle cx="30" cy="30" r="26" class="seg-track" stroke-dasharray="{len} {C}" stroke-dashoffset={-start * C} />
                <circle cx="30" cy="30" r="26" class="fill" stroke-dasharray="{len * pct(part)} {C}" stroke-dashoffset={-start * C} />
              {/each}
            {:else}
              <circle cx="30" cy="30" r="26" class="fill" stroke-dasharray="{p * C} {C}" />
            {/if}
          </svg>
          <span class="t-num">{level}</span>
          {#if finished(x)}<span class="t-stamp" aria-hidden="true"><Icon name="check" size={13} stroke={3} /></span>{/if}
          <span class="t-lv">HSK {level}</span>
        </button>
      {:else}
        <div class="tile off">
          <span class="t-lock"><Icon name="lock" size={20} /></span>
          <span class="t-lv">HSK {level} folgt</span>
        </div>
      {/if}
    {/each}
  </div>
  {#if cur}{@render detail(cur)}{/if}
{:else}
  <div class="stairs" style:--n={all.length}>
    {#each all as { level, x }, i (level)}
      {@const h = 34 + (i * 86) / Math.max(1, all.length - 1)}
      {#if x}
        {@const on = level === shown}
        <button class="step" class:on class:full={finished(x)} aria-pressed={on} aria-label="HSK {level}" onclick={() => onpick(level)}>
          <span class="s-col" style:height="{h}px">
            <span class="s-fill" style:height="{100 * pct(x)}%"></span>
            {#if x.parts.length > 1}
              {@const tot = x.parts.reduce((n, q) => n + q.maxXp, 0) || 1}
              <span class="s-tick" style:bottom="{(100 * x.parts[0].maxXp) / tot}%"></span>
            {/if}
            {#if finished(x)}<span class="s-stamp" aria-hidden="true"><Icon name="check" size={12} stroke={3} /></span>{/if}
          </span>
          <span class="s-lv">{level}</span>
        </button>
      {:else}
        <div class="step off">
          <span class="s-col" style:height="{h}px"><span class="s-lock"><Icon name="lock" size={16} /></span></span>
          <span class="s-lv">{level}</span>
        </div>
      {/if}
    {/each}
  </div>
  {#if cur}{@render detail(cur)}{/if}
{/if}

{#if sealTotal}
  <section class="seals" aria-label="Siegel in HSK {shown}">
    <div class="seals-head">
      <h3>Siegel</h3>
      <span class="muted small">{sealCount} von {sealTotal}</span>
    </div>
    {#each seals as g (g.teil ?? 0)}
      {#if g.teil}<p class="seals-part">Teil {g.teil}</p>{/if}
      <ul>
        {#each g.units as u (u.id)}
          <li class={unitHue(u.number, u.level)} class:off={!u.on} title="Einheit {u.number}: {u.title}">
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
  .bar {
    display: block;
    height: 8px;
    border-radius: 4px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .bar.thin {
    height: 5px;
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

  /* Stand der gewählten Stufe */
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

  /* ---------- A: Liste ---------- */
  .list {
    border: var(--hair) solid var(--line);
    border-radius: 16px;
    background: var(--surface);
    overflow: hidden;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 50px;
    padding: 0 16px;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .row + .row,
  .row-detail + .row {
    border-top: var(--hair) solid var(--line);
  }
  .row.on {
    background: color-mix(in srgb, var(--accent) 8%, transparent);
  }
  .row.on :global(svg) {
    color: var(--accent);
  }
  .row.off {
    cursor: default;
    color: var(--muted);
  }
  .r-lv {
    font-weight: 800;
    min-width: 3.6em;
  }
  .row.off .r-lv {
    font-weight: 600;
  }
  .r-grow {
    flex: 1;
    min-width: 0;
  }
  .r-pct,
  .r-later {
    font-size: 0.875rem;
    color: var(--muted);
    min-width: 2.8em;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .r-done {
    width: 22px;
    height: 22px;
    border-radius: 7px;
    display: grid;
    place-items: center;
    background: var(--seal);
    color: var(--seal-ink);
    transform: rotate(-6deg);
  }
  .row-detail {
    padding: 2px 16px 14px;
    background: color-mix(in srgb, var(--accent) 8%, transparent);
  }

  /* ---------- B: Kacheln ---------- */
  .tiles {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 18px;
  }
  .tile {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 12px 6px 8px;
    border-radius: 16px;
    border: var(--hair) solid var(--line);
    background: var(--surface);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .tile.on {
    border: 2px solid var(--accent);
    padding: 11px 5px 7px;
    background: color-mix(in srgb, var(--accent) 6%, var(--surface));
  }
  .tile.off {
    cursor: default;
    border-style: dashed;
    background: none;
    color: var(--muted);
  }
  .tile.off .t-lv {
    font-weight: 600;
  }
  .ring {
    width: 52px;
    height: 52px;
    transform: rotate(-90deg);
  }
  .ring circle {
    fill: none;
    stroke-width: 5;
    stroke-linecap: round;
  }
  .ring .track {
    stroke: var(--surface-2);
  }
  .tile:has(.seg-track) .track {
    stroke: none;
  }
  .ring .seg-track {
    stroke: var(--surface-2);
  }
  .ring .fill {
    stroke: var(--xp);
  }
  .t-num {
    position: absolute;
    top: 12px;
    height: 52px;
    display: grid;
    place-items: center;
    font-weight: 800;
    font-size: 1.3rem;
  }
  .t-stamp {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 22px;
    height: 22px;
    border-radius: 7px;
    display: grid;
    place-items: center;
    background: var(--seal);
    color: var(--seal-ink);
    transform: rotate(-6deg);
  }
  .tile.on .t-stamp {
    top: 7px;
    right: 7px;
  }
  .t-lv {
    font-size: 0.875rem;
    font-weight: 700;
  }
  .tile.on .t-lv {
    color: var(--accent);
  }
  .t-lock {
    height: 52px;
    display: grid;
    place-items: center;
    color: var(--outline);
  }

  /* ---------- C: Treppe ---------- */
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
  .s-col {
    position: relative;
    display: block;
    border-radius: 10px 10px 6px 6px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .s-fill {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--xp);
  }
  .step.on .s-col {
    outline: 2.5px solid var(--accent);
    outline-offset: 2px;
  }
  .s-tick {
    position: absolute;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--surface);
    opacity: 0.9;
  }
  .s-stamp {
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
  .s-lv {
    text-align: center;
    font-weight: 800;
    font-size: 1rem;
  }
  .step.on .s-lv {
    color: var(--accent);
  }
  .step.off {
    cursor: default;
    color: var(--muted);
  }
  .step.off .s-col {
    background: none;
    border: 2px dashed var(--line);
  }
  .s-lock {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--outline);
  }
  .step.off .s-lv {
    font-weight: 600;
  }

  /* ---------- Siegel, kompakt ---------- */
  .seals {
    margin-top: 18px;
    padding-top: 14px;
    border-top: var(--hair) solid var(--line);
  }
  .seals-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
  .seals h3 {
    margin: 0;
    font-size: 1rem;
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
  .muted {
    color: var(--muted);
  }
  .small {
    font-size: 0.875rem;
  }
</style>
