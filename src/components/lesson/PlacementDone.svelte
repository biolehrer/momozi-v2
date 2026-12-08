<script lang="ts">
  // Ende des Einstufungstests (lib/path/placement.ts): wie viel richtig war, je übersprungener Einheit, und die Wahl, wohin es
  // geht. Bestanden: zur Ziel-Einheit springen oder doch nicht. Nicht bestanden: Empfehlung, ab der ersten Einheit mit
  // zu vielen Fehlern zu lernen (dorthin springen oder hier weiterlernen), trotzdem springen geht auch.
  import Icon from '../Icon.svelte'
  import { unitHue } from '../../lib/colors'
  import { enough, needed, unitLabel, type PlacementResult } from '../../lib/path/placement'

  interface UnitRef {
    id: string
    number: number
    level: number
    title: string
  }

  let {
    result,
    target,
    suggest,
    here,
    xp,
    busy = false,
    onchoose,
  }: {
    result: PlacementResult
    /** Einheit, zu der man springen wollte */
    target: UnitRef
    /** nicht bestanden: Einheit, ab der man lernen sollte */
    suggest?: UnitRef
    /** die empfohlene Einheit ist die, in der man gerade lernt: dann heißt es „hier weiterlernen“ */
    here: boolean
    xp: number
    busy?: boolean
    /** Einheit, zu der es geht (null: nicht springen) */
    onchoose: (unitId: string | null) => void
  } = $props()

  /** Stufe, in der man gerade lernt (die der ersten übersprungenen Einheit): Einheiten anderer Stufen tragen ihre Stufe im Namen */
  const level = $derived(result.units[0]?.level ?? target.level)
  const name = (u: UnitRef) => unitLabel(u, level)

  /** Knöpfe unten, der erste ist der empfohlene (Enter) */
  const choices = $derived.by((): { label: string; unit: string | null }[] => {
    if (result.passed) return [{ label: `Zu ${name(target)} springen`, unit: target.id }, { label: 'Doch nicht springen', unit: null }]
    if (!suggest || here) return [{ label: 'Hier weiterlernen', unit: null }, { label: `Trotzdem zu ${name(target)}`, unit: target.id }]
    return [{ label: `Zu ${name(suggest)} springen`, unit: suggest.id }, { label: `Trotzdem zu ${name(target)}`, unit: target.id }]
  })

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat && !busy) {
      e.preventDefault()
      onchoose(choices[0].unit)
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="placed">
  <div class="score rise" style="--d: 0.05s" class:passed={result.passed}>
    <strong>{result.correct}</strong><span>von {result.total}</span>
  </div>
  <h1 class="rise" style="--d: 0.15s">{result.passed ? 'Bestanden!' : 'Noch nicht ganz'}</h1>
  <p class="muted need rise" style="--d: 0.2s">Zum Springen nötig: {needed(result.total)} von {result.total} richtig</p>
  <p class="xp rise" style="--d: 0.25s">+{xp} XP</p>

  <ul class="units rise" style="--d: 0.3s" aria-label="Ergebnis je Einheit">
    {#each result.units as u (u.id)}
      {@const ok = enough(u.correct, u.total)}
      <li class="tint {unitHue(u.number)}" class:weak={!ok}>
        <span class="no" aria-hidden="true">{u.number}</span>
        <span class="name">
          <span class="title">{name(u)} · {u.title}</span>
          <span class="bar" aria-hidden="true"><span style="width: {(100 * u.correct) / u.total}%"></span></span>
        </span>
        <span class="count">{u.correct}/{u.total}</span>
        <span class="mark" aria-hidden="true"><Icon name={ok ? 'check' : 'close'} size={18} stroke={2.75} /></span>
        <span class="sr-only">{ok ? 'sitzt' : 'noch unsicher'}</span>
      </li>
    {/each}
  </ul>

  <p class="advice rise" style="--d: 0.4s">
    {#if result.passed}
      Weiter geht es mit Einheit {target.number}, „{target.title}“. Was du überspringst, bleibt offen. Deine Antworten kommen in
      die Lernkartei, Fehler also bald zur Wiederholung.
    {:else if suggest && here}
      Schon in Einheit {suggest.number}, „{suggest.title}“, hat noch einiges gefehlt. Am besten lernst du hier weiter.
    {:else if suggest}
      Der Stoff vor Einheit {suggest.number} sitzt. In Einheit {suggest.number}, „{suggest.title}“, hat noch einiges gefehlt. Am
      besten springst du dorthin und lernst ab da.
    {/if}
  </p>
  {#if !result.passed && suggest && !here}
    <button class="btn ghost stay rise" style="--d: 0.45s" disabled={busy} onclick={() => onchoose(null)}>Nicht springen</button>
  {/if}
</div>

<div class="dock bottom">
  <div class="dock-inner stack">
    {#each choices as c, i (c.label)}
      <button class="btn" class:primary={i === 0} disabled={busy} onclick={() => onchoose(c.unit)}
        >{c.label}{#if i === 0}&nbsp;<kbd class="key">↵</kbd>{/if}</button
      >
    {/each}
  </div>
</div>

<style>
  .placed {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 12px;
    padding-top: 4vh;
    /* Platz für die zwei Knöpfe übereinander unten */
    padding-bottom: 70px;
  }
  .score {
    width: 124px;
    height: 124px;
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 8px solid var(--surface-2);
    font-variant-numeric: tabular-nums;
  }
  .score.passed {
    border-color: var(--good);
  }
  .score strong {
    font-size: 2.6rem;
    line-height: 1;
    font-weight: 800;
  }
  .score span {
    color: var(--muted);
    font-size: 0.9rem;
  }
  h1 {
    margin: 4px 0 0;
  }
  .need {
    margin: 0;
  }
  .xp {
    margin: 0;
    font-size: 1.3rem;
    font-weight: 800;
    color: var(--accent);
  }
  .units {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    width: min(420px, 100%);
    display: flex;
    flex-direction: column;
    gap: 8px;
    text-align: left;
  }
  .units li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .no {
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--u);
    color: var(--unit-ink);
    font-weight: 800;
  }
  .name {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .title {
    font-weight: 650;
    line-height: 1.25;
  }
  .bar {
    height: 6px;
    border-radius: 3px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--u);
    border-radius: 3px;
  }
  .count {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }
  .mark {
    display: inline-flex;
    color: var(--good);
  }
  .weak .mark {
    color: var(--bad);
  }
  .advice {
    margin: 6px 0 0;
    max-width: 420px;
    line-height: 1.5;
  }
  .stay {
    min-height: 44px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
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
