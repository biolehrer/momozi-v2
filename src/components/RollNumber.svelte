<script lang="ts">
  // Zahl, die einmal weiterrollt: erst „from“, nach „delay“ ms schiebt sich „to“ von unten herein und „from“ nach oben
  // hinaus (Tagesserie am Ende der ersten Übung des Tages und oben im Lernpfad). Ohne „from“ oder bei „Bewegung
  // reduzieren“ steht gleich „to“ da. Vorleseprogramme lesen nur „to“. „shown“ gibt die Zahl heraus, die gerade zu sehen ist,
  // damit ein Wort dahinter passt („0 Tage“, dann „1 Tag“).
  import { onMount } from 'svelte'

  let { from, to, delay = 0, shown = $bindable() }: { from?: number; to: number; delay?: number; shown?: number } = $props()

  /** Dauer des Rollens (Herausschieben plus Hereinschieben, siehe CSS) */
  const ROLL_MS = 600

  const still = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches
  // gilt ab dem ersten Bild, damit nicht kurz der neue Wert aufblitzt
  let phase = $state<'from' | 'roll' | 'to'>(startPhase())

  function startPhase(): 'from' | 'to' {
    return from === undefined || from === to || still() ? 'to' : 'from'
  }

  $effect.pre(() => {
    shown = phase === 'from' && from !== undefined ? from : to
  })

  onMount(() => {
    if (phase === 'to') return
    const roll = setTimeout(() => (phase = 'roll'), delay)
    const end = setTimeout(() => (phase = 'to'), delay + ROLL_MS)
    return () => {
      clearTimeout(roll)
      clearTimeout(end)
    }
  })
</script>

<span class="roll" class:go={phase === 'roll'} aria-hidden="true"
  >{#if phase !== 'to'}<span class="old">{from}</span>{/if}{#if phase !== 'from'}<span class="new">{to}</span>{/if}</span
><span class="sr">{to}</span>

<style>
  .roll {
    display: inline-grid;
    overflow: hidden;
    vertical-align: bottom;
    font-variant-numeric: tabular-nums;
  }
  .roll > span {
    grid-area: 1 / 1;
    text-align: center;
  }
  .go .old {
    animation: roll-out 0.4s ease-in both;
  }
  .go .new {
    animation: roll-in 0.5s 0.1s cubic-bezier(0.2, 0.8, 0.3, 1.2) both;
  }
  @keyframes roll-out {
    to {
      transform: translateY(-110%);
      opacity: 0;
    }
  }
  @keyframes roll-in {
    from {
      transform: translateY(110%);
      opacity: 0;
    }
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
