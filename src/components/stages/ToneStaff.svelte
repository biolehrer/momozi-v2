<script lang="ts">
  // Pfad unter „Töne“ als Tonleiter (lib/stage-art.ts): je Teil eine Notenzeile mit fünf feinen Linien für die
  // Tonhöhen, die Etappen sitzen darauf wie Noten, der Weg zwischen ihnen folgt einem Tonverlauf. Eine geschaffte Etappe
  // ist in ihrer Tonfarbe ausgemalt, der Weg dorthin auch; die nächste atmet. Neu geschaffte (seit dem letzten Blick)
  // stempeln ihr Häkchen kurz auf. Titel stehen unter der Zeile.
  import Icon from '../Icon.svelte'
  import { go } from '../../lib/router.svelte'
  import { STAFF_H, STAFF_W, staffLevel, staffLink, staffPath, staffTone, staffX, staffY } from '../../lib/stage-art'

  let {
    unit,
    offset,
    done,
    next,
    fresh,
    href,
  }: {
    unit: { id: string; stages: readonly { id: string; title: string; glyph: string }[] }
    /** Etappen vor diesem Teil (für die Melodie über den ganzen Pfad) */
    offset: number
    done: (id: string) => boolean
    next: string | undefined
    fresh: ReadonlySet<string>
    href: (id: string) => string
  } = $props()

  const n = $derived(unit.stages.length)
  const notes = $derived(
    unit.stages.map((s, i) => {
      const level = staffLevel(offset + i)
      return { stage: s, level, x: staffX(i, n), y: staffY(level), tone: staffTone(level) }
    }),
  )
  const links = $derived(
    notes.slice(1).map((b, i) => {
      const a = notes[i]
      const tone = staffLink(a.level, b.level)
      return { d: staffPath(a.x, a.y, b.x, b.y, tone), tone, on: done(a.stage.id) && done(b.stage.id), to: b.stage.id }
    }),
  )
</script>

<div class="staff" style:--n={n}>
  <div class="field">
    <svg viewBox="0 0 {STAFF_W} {STAFF_H}" preserveAspectRatio="none" aria-hidden="true">
      {#each [5, 4, 3, 2, 1] as l (l)}
        <line class="level" x1="0" x2={STAFF_W} y1={staffY(l)} y2={staffY(l)} />
      {/each}
      {#each links as k (k.to)}
        <path class="link" class:on={k.on} class:fresh={k.on && fresh.has(k.to)} d={k.d} style:--c="var(--tone{k.tone})" pathLength="1" />
      {/each}
    </svg>
    {#each notes as note (note.stage.id)}
      {@const isDone = done(note.stage.id)}
      <button
        class="note"
        class:done={isDone}
        class:next={next === note.stage.id}
        class:fresh={isDone && fresh.has(note.stage.id)}
        style:left="{(note.x / STAFF_W) * 100}%"
        style:top="{(note.y / STAFF_H) * 100}%"
        style:--c="var(--tone{note.tone})"
        aria-label="{note.stage.title}{isDone ? ' (geschafft)' : ''}"
        onclick={() => go(href(note.stage.id))}
      >
        <span class="glyph" lang={/[一-鿿]/.test(note.stage.glyph) ? 'zh-Hans' : undefined}>{note.stage.glyph}</span>
        {#if isDone}<span class="check"><Icon name="check" size={12} stroke={3.4} /></span>{/if}
      </button>
    {/each}
  </div>
  <ol class="titles" aria-hidden="true">
    {#each notes as note (note.stage.id)}
      <li class:next={next === note.stage.id}>{note.stage.title}</li>
    {/each}
  </ol>
</div>

<style>
  .staff {
    margin: 0;
  }
  /* Notenzeile: Höhe fest, Breite der Spalte; die Noten liegen über der Zeichnung an ihrer Stelle */
  /* oben und unten Luft für die halben Noten auf der höchsten und tiefsten Linie */
  .field {
    position: relative;
    height: 150px;
    margin: 26px 2px 30px;
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .level {
    stroke: var(--line);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .link {
    fill: none;
    stroke: var(--trail-off);
    stroke-width: 5;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .link.on {
    stroke: var(--c);
  }
  /* neu geschafft: Der Weg tuscht sich bis zur Note */
  .link.fresh {
    stroke-dasharray: 1;
    animation: ink 0.6s 0.2s ease-out both;
  }
  @keyframes ink {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  .note {
    position: absolute;
    z-index: 1;
    width: 58px;
    height: 58px;
    margin: -29px 0 0 -29px;
    border-radius: 50%;
    border: 3px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    font: inherit;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.06);
    transition: transform 0.08s;
  }
  .note:active {
    transform: scale(0.94);
  }
  .note:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  .glyph {
    font-size: 1rem;
    font-weight: 750;
    white-space: nowrap;
  }
  .glyph[lang] {
    font-family: var(--font-zh);
    font-size: 1.15rem;
    font-weight: 600;
  }
  .note.done {
    background: var(--c);
    border-color: var(--c);
    color: var(--unit-ink);
    box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.16);
  }
  /* die nächste Etappe atmet wie der nächste Knoten im Lernpfad (Lichthof als Schatten, damit die Note hell bleibt) */
  .note.next {
    border-color: var(--accent);
    color: var(--accent);
  }
  .note.next {
    animation: halo 2.8s ease-in-out infinite alternate;
  }
  @keyframes halo {
    from {
      box-shadow: 0 0 0 3px var(--accent-soft);
    }
    to {
      box-shadow: 0 0 0 11px var(--accent-soft);
    }
  }
  .check {
    position: absolute;
    right: -5px;
    bottom: -5px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface);
    color: var(--c);
    border: 2px solid var(--c);
  }
  /* neu geschafft: die Note füllt sich, das Häkchen stempelt auf */
  .note.fresh {
    animation: fill 0.5s ease-out both;
  }
  .note.fresh .check {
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
  .titles {
    list-style: none;
    margin: 6px 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: 6px;
  }
  .titles li {
    text-align: center;
    font-size: 0.85rem;
    font-weight: 650;
    line-height: 1.25;
    color: var(--muted);
    text-wrap: balance;
  }
  .titles li.next {
    color: var(--accent);
  }
  @media (prefers-reduced-motion: reduce) {
    .note.next,
    .note.fresh,
    .note.fresh .check,
    .link.fresh {
      animation: none;
    }
  }
  @media (hover: hover) and (pointer: fine) {
    .note:not(.done):hover {
      background: var(--surface-2);
    }
  }
</style>
