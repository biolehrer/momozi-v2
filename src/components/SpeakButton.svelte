<script lang="ts">
  // Lautsprecher-Taste: leuchtet, solange ihre Aufnahme läuft, und ein sanfter Ring läuft von ihr weg. Mit `icon` dieselbe runde Taste für anderes, das läuft
  // (Pinsel: Strichfolge abspielen auf der Karte „Neues Wort“)
  import Icon from './Icon.svelte'
  import type { IconName } from '../lib/icons'

  let {
    onclick,
    active = false,
    disabled = false,
    size = 'md',
    label = 'Anhören',
    icon = 'speaker',
  }: { onclick: () => void; active?: boolean; disabled?: boolean; size?: 'sm' | 'md' | 'lg'; label?: string; icon?: IconName } = $props()
</script>

<button class="speak {size}" class:active {disabled} aria-label={label} title={label} {onclick}>
  <Icon name={icon} size={size === 'lg' ? 40 : size === 'sm' ? 18 : 24} />
</button>

<style>
  .speak {
    position: relative;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--accent);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition:
      background 0.15s,
      color 0.15s,
      transform var(--dur-release) var(--spring-snappy);
  }
  .speak:global(.pressed) {
    transform: scale(0.94);
  }
  .speak.sm {
    width: 36px;
    height: 36px;
  }
  .speak.lg {
    width: 104px;
    height: 104px;
    border-width: 2px;
  }
  .speak.active {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
  }
  /* spielt: ein Ring löst sich und verblasst, immer wieder (nur Größe und Deckkraft) */
  .speak.active::after {
    content: '';
    position: absolute;
    inset: -1px;
    border-radius: 50%;
    border: 2px solid var(--accent);
    pointer-events: none;
    animation: speak-ring 1.5s ease-out infinite;
  }
  @keyframes speak-ring {
    from {
      transform: scale(1);
      opacity: 0.55;
    }
    to {
      transform: scale(1.4);
      opacity: 0;
    }
  }
  .speak:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .speak:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  @media (hover: hover) and (pointer: fine) {
    .speak:not(:disabled):not(.active):hover {
      background: var(--surface-2);
    }
  }
</style>
