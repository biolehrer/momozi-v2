<script lang="ts">
  // Zahnrad oben rechts in Lektionen, Geschichten und Gesprächen: ein kleines Fenster für Einstellungen, die man mitten
  // in einer Übung umstellen möchte. Vorerst nur die Pinyin-Stufe (lib/pinyin-mode.ts); weitere Punkte kommen als eigener
  // Abschnitt mit Überschrift dazu, alles Übrige bleibt in den Optionen.
  // Eine Wahl wirkt sofort, das Fenster bleibt offen, damit man sieht, was sich ändert; es schließt mit dem Zahnrad,
  // mit Escape, mit Antippen außerhalb oder wenn der Fokus es verlässt. Pfeiltasten wählen wie bei Optionsfeldern. Tasten
  // im Fenster erreichen die Übung dahinter nicht (1–4, Enter).
  import { tick } from 'svelte'
  import Icon from './Icon.svelte'
  import { PINYIN_MODES, type PinyinMode } from '../lib/pinyin-mode'
  import { currentAutoStatus, setPinyinMode } from '../lib/pinyin-mode.svelte'
  import { app } from '../lib/state.svelte'

  let { open = $bindable(false) }: { open?: boolean } = $props()

  const PINYIN: Record<PinyinMode, { label: string; hint: string }> = {
    immer: { label: 'Immer', hint: 'Über jedem Wort' },
    automatisch: { label: 'Automatisch', hint: 'Nicht über Wörtern, die du sicher kannst' },
    aus: { label: 'Aus', hint: 'Nur bei neuen Wörtern und in der Lösung' },
  }

  let root = $state<HTMLElement | null>(null)
  let button = $state<HTMLButtonElement | null>(null)
  let panel = $state<HTMLElement | null>(null)

  const radios = () => [...(panel?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])]

  async function show() {
    open = true
    await tick()
    radios()
      .find((el) => el.getAttribute('aria-checked') === 'true')
      ?.focus()
  }

  function hide(refocus = true) {
    open = false
    if (refocus) button?.focus()
  }

  async function choose(mode: PinyinMode) {
    await setPinyinMode(mode)
  }

  function onkeydown(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      return hide()
    }
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    const list = radios()
    const i = list.indexOf(document.activeElement as HTMLElement)
    if (!step || i < 0) return
    e.preventDefault()
    const k = (i + step + list.length) % list.length
    list[k].focus()
    void choose(PINYIN_MODES[k])
  }

  function onpointerdown(e: PointerEvent) {
    if (open && root && !root.contains(e.target as Node)) hide(false)
  }

  /** Fokus verlässt das Fenster (Tab): schließen */
  function onfocusout(e: FocusEvent) {
    const to = e.relatedTarget as Node | null
    if (open && to && root && !root.contains(to)) hide(false)
  }
</script>

<svelte:window {onpointerdown} />

<div class="quick" bind:this={root} {onfocusout}>
  <button
    class="icon-btn"
    class:open
    bind:this={button}
    aria-label="Einstellungen"
    title="Einstellungen"
    aria-haspopup="dialog"
    aria-expanded={open}
    onclick={() => (open ? hide() : show())}><Icon name="gear" /></button
  >
  {#if open}
    <div class="panel" role="dialog" aria-label="Einstellungen" tabindex="-1" bind:this={panel} {onkeydown}>
      <p class="title" id="quick-pinyin">Pinyin über den Zeichen</p>
      <div role="radiogroup" aria-labelledby="quick-pinyin">
        {#each PINYIN_MODES as m (m)}
          {@const on = app.settings.pinyin === m}
          <button class="item" role="radio" aria-checked={on} tabindex={on ? 0 : -1} onclick={() => choose(m)}>
            <span class="mark">{#if on}<Icon name="check" size={18} stroke={2.5} />{/if}</span>
            <span class="text">
              <span class="label">{PINYIN[m].label}</span>
              <span class="hint">{PINYIN[m].hint}</span>
            </span>
          </button>
        {/each}
      </div>
      <p class="foot">
        Antippen eines Wortes zeigt sein Pinyin kurz an.{#if app.settings.pinyin === 'automatisch'}{' '}{currentAutoStatus()}{/if}
      </p>
    </div>
  {/if}
</div>

<style>
  .quick {
    position: relative;
    flex-shrink: 0;
  }
  .icon-btn {
    color: var(--muted);
  }
  .icon-btn.open {
    background: var(--surface-2);
    color: var(--ink);
  }
  .panel {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 40;
    width: min(310px, calc(100vw - 28px));
    padding: 8px;
    border-radius: 18px;
    border: 1px solid var(--line);
    background: var(--surface);
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.18);
    animation: panel-in 0.14s ease-out;
  }
  .panel:focus {
    outline: none;
  }
  .title {
    margin: 4px 10px 6px;
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    width: 100%;
    min-height: 48px;
    padding: 8px 10px;
    border: none;
    border-radius: 12px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .item[aria-checked='true'] {
    background: var(--accent-soft);
  }
  .item:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .mark {
    width: 20px;
    flex-shrink: 0;
    padding-top: 2px;
    color: var(--accent);
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .label {
    font-weight: 600;
  }
  .hint {
    font-size: 0.85rem;
    color: var(--muted);
  }
  .foot {
    margin: 6px 10px 4px;
    font-size: 0.8rem;
    line-height: 1.35;
    color: var(--muted);
  }
  @media (hover: hover) and (pointer: fine) {
    .item:hover {
      background: var(--surface-2);
    }
    .item[aria-checked='true']:hover {
      background: var(--accent-soft);
    }
  }
  @keyframes panel-in {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }
</style>
