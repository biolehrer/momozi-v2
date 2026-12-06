<script lang="ts">
  // Nachgebaute Buchstabentastatur (QWERTZ oder QWERTY nach den Optionen, lib/lesson/ime.ts KEYBOARD_ROWS) für „Zeichen
  // tippen“ (TypeWord) und das Pinyin-Diktat: drei Reihen Buchstaben, v trägt klein ein ü, rechts in der letzten Reihe
  // die Löschtaste (gehalten löscht sie nach einer kurzen Pause weiter). Die unterste Reihe (Leertaste, Prüfen …) gibt
  // die Übung mit. Die Tasten nehmen nie den Fokus, damit die Eingabe dort bleibt, wo sie ist.
  import { onDestroy, type Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import { KEYBOARD_ROWS } from '../lib/lesson/ime'
  import { app } from '../lib/state.svelte'

  let {
    disabled = false,
    onkey,
    onerase,
    canErase,
    bottom,
  }: {
    disabled?: boolean
    onkey: (k: string) => void
    onerase: () => void
    /** gibt es noch etwas zu löschen? (beendet das Weiterlöschen beim Halten) */
    canErase: () => boolean
    bottom?: Snippet
  } = $props()

  const ROWS = $derived(KEYBOARD_ROWS[app.settings.keyboard] ?? KEYBOARD_ROWS.qwertz)
  const noFocus = (e: MouseEvent) => e.preventDefault()

  // Löschtaste halten: nach einer kurzen Pause wiederholt sie
  let repeat: ReturnType<typeof setTimeout> | undefined
  function startRepeat(e: PointerEvent) {
    e.preventDefault()
    onerase()
    stopRepeat()
    const again = (ms: number) => {
      repeat = setTimeout(() => {
        if (!canErase()) return stopRepeat()
        onerase()
        again(70)
      }, ms)
    }
    again(450)
  }
  export function stopRepeat() {
    clearTimeout(repeat)
    repeat = undefined
  }
  onDestroy(stopRepeat)
</script>

<div class="kb" role="group" aria-label="Tastatur">
  {#each ROWS as row, r (row)}
    <div class="row" class:mid={r === 1}>
      {#each row as k (k)}
        <button class="k" {disabled} aria-label={k === 'v' ? 'v (für ü)' : k} onmousedown={noFocus} onclick={() => onkey(k)}>
          {k}{#if k === 'v'}<small aria-hidden="true">ü</small>{/if}
        </button>
      {/each}
      {#if r === 2}
        <button
          class="k fn"
          aria-label="Löschen"
          {disabled}
          onpointerdown={startRepeat}
          onpointerup={stopRepeat}
          onpointerleave={stopRepeat}
          onpointercancel={stopRepeat}
          oncontextmenu={(e) => e.preventDefault()}
          onclick={(e) => {
            // nur Tastatur (Enter/Leertaste auf der fokussierten Taste); Finger und Maus löschen schon beim Drücken
            if (e.detail === 0) onerase()
          }}><Icon name="backspace" size={22} stroke={1.8} /></button
        >
      {/if}
    </div>
  {/each}
  {#if bottom}<div class="row">{@render bottom()}</div>{/if}
</div>

<style>
  .kb {
    display: grid;
    gap: 8px;
    padding: 8px 4px calc(8px + var(--safe-bottom));
  }
  .row {
    display: flex;
    justify-content: center;
    gap: 5px;
  }
  .row.mid {
    padding: 0 5%;
  }
  /* auch für die Tasten der untersten Reihe, die die Übung mitgibt */
  .kb :global(.k) {
    flex: 1;
    min-width: 0;
    height: 44px;
    position: relative;
    padding: 0;
    border: none;
    border-radius: 7px;
    background: var(--surface);
    color: var(--ink);
    box-shadow: 0 1px 0 var(--line);
    font: 400 1.3rem/1 var(--font);
    cursor: pointer;
    touch-action: manipulation;
  }
  .kb :global(.k:active:not(:disabled)) {
    background: var(--line);
  }
  .kb :global(.k:disabled) {
    color: var(--ink);
    cursor: default;
  }
  .k small {
    position: absolute;
    top: 3px;
    right: 5px;
    font-size: 0.7rem;
    color: var(--muted);
  }
  .kb :global(.k.fn) {
    flex: 1.5;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--line);
  }
  .kb :global(.k.space) {
    flex: 4;
    font-size: 0.95rem;
    color: var(--muted);
  }
  .kb :global(.k.go) {
    flex: 2.5;
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 700;
    font-size: 1.05rem;
  }
  .kb :global(.k.go[aria-disabled='true']) {
    opacity: 0.45;
  }
  /* niedrige Bildschirme (kleines iPhone im Browser): flachere Tasten */
  @media (max-height: 640px) {
    .kb {
      gap: 6px;
      padding-top: 6px;
    }
    .kb :global(.k) {
      height: 38px;
    }
  }
</style>
