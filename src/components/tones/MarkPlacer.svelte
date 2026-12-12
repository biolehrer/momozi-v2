<script lang="ts">
  // „Wo steht das Tonzeichen?“ (Etappe unter „Töne“): Die Silbe steht groß da, darunter liegt das Tonzeichen in seiner
  // Tonfarbe. Man zieht es auf einen Vokal oder tippt den Vokal einfach an; Antippen geht ohne Erklärung, Ziehen ist nur
  // die anschaulichere Geste dazu. Nur Vokale sind Ziele, damit man über die Regel nachdenkt und nicht über Mitlaute.
  // Nach der Antwort steht die Silbe richtig geschrieben da; ein falsch gewählter Vokal bleibt rot unterlegt.
  // Rechenlogik (welche Buchstaben, welcher Vokal richtig): markSpots in lib/tones/tone-stages.ts.
  import type { Snippet } from 'svelte'
  import { markedLetter } from '../../lib/tones/tone-stages'

  let {
    letters,
    vowels,
    right,
    tone,
    picked,
    onpick,
    head,
  }: {
    letters: readonly string[]
    vowels: readonly number[]
    right: number
    tone: 1 | 2 | 3 | 4
    picked: number | null
    onpick: (i: number) => void
    /** über der Silbe, mit ihr zusammen mittig (das Wort in Zeichen) */
    head?: Snippet
  } = $props()

  /** Tonzeichen als Strich wie im Pinyin: ¯ ˊ ˇ ˋ */
  const STROKE: Record<number, string> = {
    1: 'M8,20 L40,20',
    2: 'M12,30 L36,10',
    3: 'M10,10 L24,30 L38,10',
    4: 'M12,10 L36,30',
  }

  const answered = $derived(picked !== null)
  /** Stelle, über der das gezogene Zeichen gerade schwebt */
  let over = $state<number | null>(null)
  /** gezogenes Zeichen: Es schwebt etwas über dem Finger, damit der Finger das Ziel nicht verdeckt; Ziel ist die Stelle
   *  unter dem Zeichen, nicht unter dem Finger */
  let drag = $state<{ id: number; x: number; y: number } | null>(null)
  const LIFT = 46

  function spotAt(x: number, y: number): number | null {
    for (const el of document.elementsFromPoint(x, y)) {
      const spot = (el as HTMLElement).closest?.<HTMLElement>('[data-spot]')
      if (spot && !(spot as HTMLButtonElement).disabled) return Number(spot.dataset.spot)
    }
    return null
  }

  function down(e: PointerEvent) {
    if (answered || e.button > 0) return
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY - LIFT }
  }
  function move(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return
    drag = { ...drag, x: e.clientX, y: e.clientY - LIFT }
    over = spotAt(drag.x, drag.y)
  }
  function up(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return
    const target = spotAt(e.clientX, e.clientY - LIFT)
    drag = null
    over = null
    if (target !== null) onpick(target)
  }
  function cancel() {
    drag = null
    over = null
  }
</script>

<div class="placer">
  <div class="center">
  {@render head?.()}
  <div class="word" role="group" aria-label="Buchstaben der Silbe">
    {#each letters as ch, i (i)}
      {#if vowels.includes(i)}
        {@const n = vowels.indexOf(i) + 1}
        <!-- nach der Antwort: richtig gesetzt in Tonfarbe, falsch gesetzt blass in Rot (sichtbar, wo man es hingesetzt hat) -->
        {@const missed = answered && picked === i && i !== right}
        {@const shown = (answered && i === right) || (!answered && over === i) || missed}
        <button
          class="letter spot"
          class:over={!answered && over === i}
          class:good={answered && i === right}
          class:bad={picked === i && i !== right}
          data-spot={i}
          disabled={answered}
          aria-label="Tonzeichen auf {ch}"
          onclick={() => onpick(i)}
        >
          <span class="ch" class:inked={shown} class:missed class:settled={answered && i === right} style:--ink-tone="var(--tone{tone})"
            >{shown ? markedLetter(ch, tone) : ch}</span
          >
          {#if !answered}<kbd class="key">{n}</kbd>{/if}
        </button>
      {:else}
        <span class="letter">{ch}</span>
      {/if}
    {/each}
  </div>
  </div>

  <!-- bleibt nach der Antwort unsichtbar stehen, damit die Silbe nicht springt -->
  <div class="dock-mark" class:gone={answered} inert={answered}>
      <button
        class="token"
        class:empty={!!drag}
        aria-label="{tone}. Ton: Zeichen auf einen Vokal ziehen oder den Vokal antippen"
        onpointerdown={down}
        onpointermove={move}
        onpointerup={up}
        onpointercancel={cancel}
        onlostpointercapture={cancel}
      >
        <svg viewBox="0 0 48 40" width="46" height="38" aria-hidden="true">
          <path d={STROKE[tone]} stroke="var(--tone{tone})" />
        </svg>
      </button>
    <p class="how muted small">{tone}. Ton · auf den Vokal ziehen oder ihn antippen</p>
  </div>
</div>

{#if drag && over === null}
  <svg class="floating" viewBox="0 0 48 40" width="54" height="45" style:left="{drag.x}px" style:top="{drag.y}px" aria-hidden="true">
    <path d={STROKE[tone]} stroke="var(--tone{tone})" />
  </svg>
{/if}

<style>
  .placer {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
  }
  /* Wort und Silbe zusammen mittig über dem Tonzeichen */
  .center {
    margin: auto 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding-bottom: 12px;
  }
  .word {
    display: flex;
    justify-content: center;
    align-items: flex-end;
    gap: 6px;
    font-size: 3.4rem;
    font-weight: 700;
    line-height: 1;
  }
  .letter {
    position: relative;
    display: inline-flex;
    justify-content: center;
    min-width: 0.62em;
    /* Platz über dem Buchstaben für das Tonzeichen, gleich hoch bei Mit- und Selbstlauten */
    padding: 0.32em 0.1em 0.14em;
    border: 2px solid transparent;
    border-radius: 16px;
  }
  /* Vokale sind die Ziele: helle Felder mit gestricheltem Rand */
  .spot {
    min-width: 0.95em;
    border: 2px dashed var(--line);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition:
      background 0.12s,
      border-color 0.12s,
      transform 0.12s;
  }
  /* das Zeichen schwebt über diesem Vokal: Er zeigt es schon blass, als würde es gleich einrasten */
  .spot.over {
    border-style: solid;
    border-color: var(--muted);
    transform: translateY(-2px);
  }
  .spot:disabled {
    cursor: default;
    border-color: transparent;
    background: none;
  }
  .spot.good {
    border: 2px solid var(--good);
    background: var(--good-soft);
  }
  .spot.bad {
    border: 2px solid var(--bad);
    background: var(--bad-soft);
  }
  .spot:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .ch.inked {
    color: var(--ink-tone);
  }
  .spot.over .ch.inked {
    opacity: 0.6;
  }
  .ch.inked.missed {
    color: var(--bad);
    opacity: 0.55;
  }
  .ch.settled {
    animation: settle 0.22s ease-out;
  }
  .spot kbd.key {
    position: absolute;
    left: 50%;
    bottom: -1.7rem;
    translate: -50% 0;
    font-size: 0.7rem;
  }
  @media (hover: hover) and (pointer: fine) {
    .spot:not(:disabled):hover {
      border-color: var(--muted);
      border-style: solid;
    }
  }
  /* das Zeichen liegt im Daumenbereich, von dort zieht man es nach oben */
  .dock-mark {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 28px 0 4px;
  }
  .token {
    width: 84px;
    height: 84px;
    border-radius: 50%;
    border: 1px solid var(--line);
    background: var(--surface);
    box-shadow: 0 3px 0 var(--line);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  /* während des Ziehens bleibt nur die leere Mulde, das Zeichen schwebt über dem Finger */
  .token.empty {
    cursor: grabbing;
    box-shadow: inset 0 2px 4px rgb(0 0 0 / 0.08);
  }
  .token.empty svg {
    opacity: 0.18;
  }
  .token path,
  .floating path {
    fill: none;
    stroke-width: 6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .floating {
    position: fixed;
    z-index: 50;
    translate: -50% -50%;
    pointer-events: none;
    filter: drop-shadow(0 3px 4px rgb(0 0 0 / 0.18));
  }
  .dock-mark.gone {
    visibility: hidden;
  }
  .how {
    margin: 0;
    text-align: center;
  }
  @keyframes settle {
    from {
      transform: translateY(-0.2em);
      opacity: 0.5;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ch.settled {
      animation: none;
    }
    .spot {
      transition: none;
    }
  }
</style>
