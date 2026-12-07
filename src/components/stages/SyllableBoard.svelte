<script lang="ts">
  // Pfad unter „Pinyin“ als kleine Silbentafel (lib/stage-art.ts): Die Etappen der Anlaute sind Spalten, die der
  // Auslaute Zeilen, jede Zelle zeigt Silben aus beiden. Eine geschaffte Etappe färbt ihren Kopf und ihren Streifen
  // (Anlaute in ihrer Farbe, Auslaute in ihrer), sind Spalte und Zeile geschafft, ist die Zelle voll und zeigt ihre
  // Silben (vorher bleibt sie leer: Wunsch des Nutzers vom 7.12.2026, die Seite wirkte überladen). Die Etappen der
  // Schreibweise stehen als zwei Kacheln darunter. Die nächste Etappe atmet, neu geschaffte stempeln ihr Häkchen auf.
  import Icon from '../Icon.svelte'
  import { markSyllable } from '../../lib/pinyin-table'
  import type { PinyinUnit } from '../../lib/pinyin-course'
  import { go } from '../../lib/router.svelte'
  import { boardCell, stageParts } from '../../lib/stage-art'

  let {
    units,
    done,
    next,
    fresh,
    href,
  }: {
    units: readonly PinyinUnit[]
    done: (id: string) => boolean
    next: string | undefined
    fresh: ReadonlySet<string>
    href: (id: string) => string
  } = $props()

  const cols = $derived(units.filter((u) => u.focus === 'initial').flatMap((u) => u.stages))
  const rows = $derived(units.filter((u) => u.focus === 'final').flatMap((u) => u.stages))
  const tiles = $derived(units.filter((u) => u.focus === 'spelling').flatMap((u) => u.stages))
  const colParts = $derived(cols.map((s) => stageParts(s.sounds, 'initial')))
  const rowParts = $derived(rows.map((s) => stageParts(s.sounds, 'final')))
  const unitTitle = (focus: string) => units.find((u) => u.focus === focus)?.title ?? ''
</script>

{#snippet head(stage: PinyinUnit['stages'][number], kind: 'col' | 'row')}
  {@const isDone = done(stage.id)}
  <button
    class="head {kind}"
    class:done={isDone}
    class:next={next === stage.id}
    class:fresh={isDone && fresh.has(stage.id)}
    aria-label="{stage.title}{isDone ? ' (geschafft)' : ''}"
    onclick={() => go(href(stage.id))}
  >
    <span class="glyph">{stage.glyph}</span>
    {#if isDone}<span class="check"><Icon name="check" size={11} stroke={3.4} /></span>{/if}
  </button>
{/snippet}

<div class="board" style:--cols={cols.length}>
  <div class="grid" role="group" aria-label="Silbentafel">
    <div class="corner" aria-hidden="true">
      <span class="c-ini">{unitTitle('initial')} →</span>
      <span class="c-fin">{unitTitle('final')} ↓</span>
    </div>
    {#each cols as c (c.id)}{@render head(c, 'col')}{/each}
    {#each rows as r, ri (r.id)}
      {@render head(r, 'row')}
      {#each cols as c, ci (c.id)}
        {@const a = done(c.id)}
        {@const b = done(r.id)}
        <div class="cell" class:ini={a} class:fin={b} class:full={a && b} aria-hidden="true">
          {#if a && b}{#each boardCell(colParts[ci], rowParts[ri]) as syl (syl)}<span>{markSyllable(syl)}</span>{/each}{/if}
        </div>
      {/each}
    {/each}
  </div>
  {#if tiles.length}
    <p class="tiles-title">{unitTitle('spelling')}</p>
    <div class="tiles">
      {#each tiles as t (t.id)}
        {@const isDone = done(t.id)}
        <button
          class="tile-stage"
          class:done={isDone}
          class:next={next === t.id}
          class:fresh={isDone && fresh.has(t.id)}
          onclick={() => go(href(t.id))}
        >
          <span class="glyph">{t.glyph}</span>
          <span class="t-title">{t.title}</span>
          {#if isDone}<span class="check"><Icon name="check" size={11} stroke={3.4} /></span>{/if}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .board {
    --ini: var(--initial-c);
    --fin: var(--final-c);
    margin-top: 8px;
  }
  .grid {
    display: grid;
    grid-template-columns: 64px repeat(var(--cols), minmax(0, 1fr));
    gap: 6px;
  }
  .corner {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 2px 0;
    font-size: 0.68rem;
    font-weight: 750;
    letter-spacing: 0.02em;
    line-height: 1.15;
  }
  .c-ini {
    color: var(--ini);
  }
  .c-fin {
    color: var(--fin);
  }
  .head {
    position: relative;
    z-index: 1;
    min-height: 52px;
    border-radius: 14px;
    border: 2px solid var(--line);
    border-bottom-width: 4px;
    background: var(--surface);
    color: var(--ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 4px;
    font: inherit;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.08s;
  }
  .head:active,
  .tile-stage:active {
    transform: scale(0.95);
  }
  .head.col {
    --c: var(--ini);
  }
  .head.row {
    --c: var(--fin);
  }
  .glyph {
    font-weight: 750;
    font-size: 1rem;
    white-space: nowrap;
  }
  .head.done,
  .tile-stage.done {
    background: var(--c);
    border-color: var(--c);
    color: var(--unit-ink);
  }
  .head.next,
  .tile-stage.next {
    border-color: var(--accent);
    color: var(--accent);
  }
  .head.next,
  .tile-stage.next {
    animation: halo 2.8s ease-in-out infinite alternate;
  }
  @keyframes halo {
    from {
      box-shadow: 0 0 0 2px var(--accent-soft);
    }
    to {
      box-shadow: 0 0 0 8px var(--accent-soft);
    }
  }
  .check {
    position: absolute;
    right: -6px;
    top: -6px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface);
    color: var(--c);
    border: 2px solid var(--c);
  }
  .head.fresh,
  .tile-stage.fresh {
    animation: fill 0.5s ease-out both;
  }
  .head.fresh .check,
  .tile-stage.fresh .check {
    animation: stamp 0.45s 0.45s cubic-bezier(0.2, 0.8, 0.3, 1.3) both;
  }
  @keyframes fill {
    from {
      background: var(--surface);
      border-color: var(--line);
      color: var(--ink);
    }
  }
  @keyframes stamp {
    from {
      opacity: 0;
      transform: scale(2.2) rotate(-20deg);
    }
  }
  /* Zellen: Silben blass, bis Spalte oder Zeile geschafft ist; dann ein Streifen in deren Farbe, voll, wenn beide */
  .cell {
    min-height: 40px;
    border-radius: 12px;
    border: 1px dashed var(--outline);
    display: flex;
    flex-wrap: wrap;
    align-content: center;
    justify-content: center;
    gap: 0 6px;
    padding: 4px;
    font-size: 0.82rem;
    font-weight: 650;
    color: var(--muted);
    opacity: 0.55;
    transition:
      background 0.4s,
      opacity 0.4s;
  }
  .cell.ini {
    opacity: 1;
    border-style: solid;
    border-color: color-mix(in srgb, var(--ini) 35%, transparent);
    background: color-mix(in srgb, var(--ini) 10%, var(--surface));
  }
  .cell.fin {
    opacity: 1;
    border-style: solid;
    border-color: color-mix(in srgb, var(--fin) 35%, transparent);
    background: color-mix(in srgb, var(--fin) 10%, var(--surface));
  }
  .cell.full {
    border-color: transparent;
    background: linear-gradient(135deg, color-mix(in srgb, var(--ini) 26%, var(--surface)), color-mix(in srgb, var(--fin) 26%, var(--surface)));
    color: var(--ink);
  }
  .tiles-title {
    margin: 18px 0 8px;
    font-size: 0.75rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .tile-stage {
    --c: var(--accent);
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: 10px 14px;
    border-radius: 14px;
    border: 2px solid var(--line);
    border-bottom-width: 4px;
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .t-title {
    font-size: 0.85rem;
    font-weight: 650;
    opacity: 0.85;
  }
  @media (prefers-reduced-motion: reduce) {
    .head.next,
    .tile-stage.next,
    .head.fresh,
    .tile-stage.fresh,
    .head.fresh .check,
    .tile-stage.fresh .check {
      animation: none;
    }
  }
  @media (hover: hover) and (pointer: fine) {
    .head:not(.done):hover,
    .tile-stage:not(.done):hover {
      background: var(--surface-2);
    }
  }
</style>
