<script lang="ts">
  // Meisterprüfung einer Rolle (lib/path/mastery.ts), Anfang und Ende in der Lektion (views/Lesson.svelte, #/meistern):
  // vorher kurz, was gilt (Zahl der Aufgaben, kein Pinyin, höchstens zweimal hören, höchstens drei Fehler, was es dafür
  // gibt), nachher das Ergebnis. Bestanden: Die Rolle wird farbig (zurück im Pfad malt sie sich ein). Nicht bestanden:
  // ruhig, ohne Rot, mit dem Hinweis, dass die Fehler in die Wiederholung kommen und es gleich noch einmal geht.
  import Icon from '../Icon.svelte'
  import { MASTERY_LISTENS, MASTERY_MAX_ERRORS } from '../../lib/path/mastery'

  let {
    phase,
    unit,
    tasks,
    answered = 0,
    errors = 0,
    xp = 0,
    busy = false,
    onstart,
    onagain,
    onclose,
  }: {
    phase: 'start' | 'passed' | 'failed'
    unit: { number: number; title: string }
    /** Aufgaben der Prüfung */
    tasks: number
    /** am Ende: beantwortete Aufgaben und Fehler */
    answered?: number
    errors?: number
    xp?: number
    busy?: boolean
    onstart?: () => void
    onagain?: () => void
    onclose: () => void
  } = $props()

  const LISTENS: Record<number, string> = { 1: 'einmal', 2: 'zweimal', 3: 'dreimal' }

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.repeat || busy) return
    e.preventDefault()
    if (phase === 'start') onstart?.()
    else onclose()
  }
</script>

<svelte:window {onkeydown} />

<div class="mastery">
  <span class="brush rise" class:passed={phase === 'passed'} style="--d: 0.05s" aria-hidden="true"><Icon name="brush" size={44} /></span>
  <p class="kicker rise" style="--d: 0.1s">Meisterprüfung · Einheit {unit.number}</p>
  {#if phase === 'start'}
    <h1 class="rise" style="--d: 0.15s">{unit.title}</h1>
    <ul class="rules rise" style="--d: 0.25s">
      <li><Icon name="check" size={18} stroke={2.5} /><span>{tasks} Aufgaben aus der ganzen Rolle</span></li>
      <li><Icon name="check" size={18} stroke={2.5} /><span>Ohne Pinyin, jede Aufnahme höchstens {LISTENS[MASTERY_LISTENS] ?? `${MASTERY_LISTENS}-mal`}</span></li>
      <li>
        <Icon name="check" size={18} stroke={2.5} /><span
          >Höchstens {MASTERY_MAX_ERRORS} Fehler, Fehler kommen nicht noch einmal</span
        >
      </li>
    </ul>
    <p class="muted reward rise" style="--d: 0.35s">Schaffst du sie, malt Momo deine Rolle in Farbe.</p>
  {:else if phase === 'passed'}
    <h1 class="rise" style="--d: 0.15s">Rolle gemeistert!</h1>
    <p class="muted rise" style="--d: 0.2s">
      {errors === 0 ? 'Ohne einen Fehler.' : `${errors} Fehler in ${answered} Aufgaben.`}
      Zurück im Lernpfad malt Momo deine Rolle in Farbe.
    </p>
    {#if xp}<p class="xp rise" style="--d: 0.25s">+{xp} XP</p>{/if}
  {:else}
    <h1 class="rise" style="--d: 0.15s">Noch nicht gemeistert</h1>
    <p class="muted rise" style="--d: 0.2s">
      {errors} Fehler nach {answered} von {tasks} Aufgaben. Was danebenging, kommt in deine Wiederholung. Beim nächsten Versuch
      kommen andere Aufgaben.
    </p>
    {#if xp}<p class="xp rise" style="--d: 0.25s">+{xp} XP</p>{/if}
  {/if}
</div>

<div class="dock bottom">
  <div class="dock-inner stack">
    {#if phase === 'start'}
      <button class="btn primary" disabled={busy || !tasks} onclick={() => onstart?.()}>Prüfung starten&nbsp;<kbd class="key">↵</kbd></button>
      <button class="btn ghost" onclick={onclose}>Lieber später</button>
    {:else if phase === 'passed'}
      <button class="btn primary" disabled={busy} onclick={onclose}>Zur Rolle&nbsp;<kbd class="key">↵</kbd></button>
    {:else}
      <button class="btn primary" disabled={busy} onclick={onclose}>Zum Lernpfad&nbsp;<kbd class="key">↵</kbd></button>
      <button class="btn ghost" disabled={busy} onclick={() => onagain?.()}>Gleich noch einmal</button>
    {/if}
  </div>
</div>

<style>
  .mastery {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
    padding: 5vh 8px 120px;
    max-width: 440px;
    margin: 0 auto;
  }
  .brush {
    width: 88px;
    height: 88px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-2);
    color: var(--muted);
  }
  /* bestanden: in den Farben der gemeisterten Rolle (Malachitgrün, Azurblau) */
  .brush.passed {
    background: linear-gradient(135deg, #cfe6da, #c9dbea);
    color: #2f6b55;
  }
  .kicker {
    margin: 6px 0 0;
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: var(--muted);
  }
  h1 {
    margin: 0;
  }
  .rules {
    list-style: none;
    margin: 10px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    text-align: left;
  }
  .rules li {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    line-height: 1.35;
  }
  .rules li :global(svg) {
    flex: none;
    margin-top: 2px;
    color: var(--accent);
  }
  .reward {
    margin: 8px 0 0;
  }
  .xp {
    margin: 0;
    font-size: 1.3rem;
    font-weight: 800;
    color: var(--accent);
  }
  p {
    margin: 0;
  }
  .stack {
    flex-direction: column;
  }
  .rise {
    animation: rise 0.4s var(--d, 0s) ease-out both;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .rise {
      animation: none;
    }
  }
</style>
