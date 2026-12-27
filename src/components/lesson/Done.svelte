<script module lang="ts">
  /** neues Wort für den Rückblick am Ende eines Lektionsteils: Zeichen, Pinyin mit Zahlentönen, erste Bedeutung */
  export type DoneWord = { s: string; n: string; de: string }
  /** Stand der Rolle: Anteil ihrer geschafften Lektionsteile (0–1) */
  export type DoneRoll = { number: number; title: string; share: number }
</script>

<script lang="ts">
  // Abschluss eines Lektionsteils oder einer Wiederholung: Siegel, XP, geschaffte Teile der Lektion, Trefferquote,
  // Tagesserie (nur bei der ersten Übung des Tages, wenn sie wächst), Stand der HSK-Stufe. Am Ende eines Lektionsteils
  // statt der Teile und der Stufe: die neu gelernten Wörter (words) und ein Balken für die Rolle (roll); den Stand der
  // Lektion zeigt schon der Knoten im Pfad, die Zahlen der ganzen Stufe sind zu groß, als dass sich etwas bewegt. Nach dem Siegel hüpft Momo klein daneben und freut sich mit (ohne Sprechblase; bei
  // „Bewegung reduzieren“ sitzt er gleich da).
  // Ist damit eine ganze Einheit geschafft (unit, lib/progress.ts: unitJustDone), kommt einmal ein eigener Abschluss: das
  // Siegel in der Farbe der Einheit mit ihrem Symbol, „Einheit N geschafft!“ mit ihrem Titel und ein kurzer Regen aus
  // Papierschnipseln (das einzige Konfetti der App neben dem Ende einer Stufe; ohne Bewegung gar keins). Hat die Einheit
  // einen Abschluss in recap.json (lib/recap.ts), schreibt stattdessen Momo ihr Zeichen und stempelt ihr Siegel
  // (momo/UnitBrush.svelte), und „Weiter“ führt erst zu „Das kannst du jetzt“ (UnitRecap.svelte), dort dann die
  // üblichen Knöpfe. Geschichte und Gespräch: dazu, wie viele Wörter nachgeschlagen wurden (note), und
  // der Weg zum Nachlesen mit Übersetzung (extra).
  import { untrack } from 'svelte'
  import CountUp from '../CountUp.svelte'
  import Icon from '../Icon.svelte'
  import Momo from '../momo/Momo.svelte'
  import UnitBrush from '../momo/UnitBrush.svelte'
  import RollNumber from '../RollNumber.svelte'
  import UnitRecap from './UnitRecap.svelte'
  import Pinyin from '../Pinyin.svelte'
  import { stampCue } from '../../lib/cues'
  import { course } from '../../lib/course.svelte'
  import { isIconName } from '../../lib/icons'
  import type { UnitDone } from '../../lib/progress'
  import { streak, streakStep } from '../../lib/streak.svelte'
  import { screenIn, taskIn } from '../../lib/lesson/task-slide'

  let {
    title,
    xp,
    correct,
    answered,
    streakStarted,
    level,
    parts,
    onclose,
    next,
    note,
    extra,
    unit,
    words,
    roll,
  }: {
    title: string
    xp: number
    correct: number
    answered: number
    /** heute zum ersten Mal gelernt: Serie wächst */
    streakStarted: boolean
    level?: { level: number; xp: number; maxXp: number; done: number; lessons: number }
    /** Lektion mit mehreren Teilen: wie viele geschafft sind */
    parts?: { done: number; total: number }
    onclose: () => void
    next?: { label: string; go: () => void }
    /** kleine Zeile unter der Trefferquote */
    note?: string
    /** weiterer Knopf unter der Trefferquote */
    extra?: { label: string; go: () => void }
    /** damit ist diese Einheit ganz geschafft: eigener Abschluss */
    unit?: UnitDone
    /** neu gelernte Wörter des Teils */
    words?: DoneWord[]
    /** Stand der Rolle; ersetzt Teile und Stufe */
    roll?: DoneRoll
  } = $props()
  const rollPct = $derived(roll ? Math.round(100 * roll.share) : 0)

  /** Stempel, wenn das Siegel aufkommt (Animation `stamp`: 70 % von 0,45 s) */
  function stampOnce() {
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    // nur einmal beim Erscheinen, nicht erneut, wenn sich ein Schalter ändert
    untrack(() => stampCue(still ? 0 : 0.31))
  }

  /** Papierschnipsel beim Abschluss einer Einheit: fächern vom Siegel nach oben aus und fallen dann (feste Werte) */
  const CONFETTI = Array.from({ length: 18 }, (_, i) => {
    const a = ((-165 + (150 * i) / 17) * Math.PI) / 180
    const r = 92 + ((i * 37) % 64)
    return { x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r), rot: ((i * 67) % 360) - 180, delay: 0.32 + (i % 5) * 0.03, k: i % 4 }
  })

  /**
   * Knöpfe unten: Gibt es einen nächsten Schritt (nur der nächste Teil derselben Lektion; eine neue Station beginnt
   * immer im Lernpfad), ist er der hervorgehobene Knopf und Enter führt dorthin; daneben geht es zurück zum Lernpfad.
   * Sonst nur „Weiter“ zum Pfad.
   */
  const go = $derived(next?.go ?? onclose)

  /** Abschluss der Einheit mit Momos Zeichen und „Das kannst du jetzt“ (nur mit geprüftem Eintrag in recap.json) */
  const recap = $derived(unit ? course.data?.recaps.get(unit.id) : undefined)
  let showRecap = $state(false)

  // erste Übung des Tages: Die Serie zählt sichtbar weiter (alter Wert, dann der neue), die Anzeige leuchtet kurz auf
  const streakRise = $derived(streakStarted ? streakStep(streak) : undefined)
  const streakDays = $derived(streakRise?.to ?? streak.days)
  /** Zahl, die die Serie gerade zeigt (vor dem Weiterrollen die alte), für „Tag“ oder „Tage“ */
  let streakShown = $state<number>()

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      if (recap && !showRecap) showRecap = true
      else go()
    }
  }
</script>

<svelte:window {onkeydown} />

{#if unit && recap && showRecap}
  <div class="done-screen" in:taskIn>
    <UnitRecap {unit} {recap} />
  </div>
{:else}
  <!-- blendet nur ein, ohne zu gleiten (lib/lesson/task-slide.ts, screenIn): das Ende der Runde, keine weitere Aufgabe -->
  <div class="done done-screen" class:with-brush={!!(unit && recap)} in:screenIn|global>
    {#if unit && recap}
      <div class="brush-box">
        <UnitBrush hanzi={recap.hanzi} pinyin={recap.pinyin} meaning={recap.meaning} number={unit.number} icon={unit.icon} />
      </div>
    {:else}
      <div class="seal-row" aria-hidden="true">
        {#if unit}
          <span class="confetti">
            {#each CONFETTI as c, i (i)}<i class="c{c.k}" style:--x="{c.x}px" style:--y="{c.y}px" style:--r="{c.rot}deg" style:--cd="{c.delay}s"></i>{/each}
          </span>
        {/if}
        <div class="seal" class:unit-seal={!!unit} {@attach stampOnce}>
          {#if unit && isIconName(unit.icon)}<Icon name={unit.icon} size={62} stroke={2} />{:else}<span lang="zh-Hans">好</span>{/if}
        </div>
        <span class="momo-hop"><Momo pose="freut" /></span>
      </div>
    {/if}
    {#if unit}
      <h1 class="rise" style="--d: 0.25s">Rolle {unit.number} geschafft!</h1>
      <p class="unit-title rise" style="--d: 0.3s">{unit.title}</p>
    {:else}
      <h1 class="rise" style="--d: 0.25s">{title}</h1>
    {/if}
    {#if parts && !roll}
      <div class="parts rise" style="--d: 0.3s" role="img" aria-label="{parts.done} von {parts.total} Teilen der Lektion geschafft">
        {#each Array.from({ length: parts.total }, (_, i) => i) as i (i)}<span class:on={i < parts.done}></span>{/each}
      </div>
    {/if}
    <div class="xp rise" style="--d: 0.35s">+<CountUp to={xp} /> XP</div>
    {#if answered}
      <p class="muted rise" style="--d: 0.45s">Beim ersten Versuch richtig: {correct} von {answered}</p>
    {/if}
    {#if note}<p class="muted small note rise" style="--d: 0.5s">{note}</p>{/if}
    {#if extra}<button class="btn extra rise" style="--d: 0.5s" onclick={extra.go}>{extra.label}</button>{/if}
    <!-- die Serie nur, wenn sie mit dieser Übung gewachsen ist (erste des Tages); danach ändert sie sich heute nicht mehr -->
    {#if streakStarted}
      <div class="rise" style="--d: 0.55s">
        <div class="streak ignite streak-pop" style="--pop-delay: 1s">
          <span class="flame"><Icon name="flame" size={26} /></span>
          <span><strong><RollNumber from={streakRise?.from} to={streakDays} delay={1050} bind:shown={streakShown} /></strong> {(streakShown ?? streakDays) === 1 ? 'Tag' : 'Tage'} in Folge</span>
        </div>
      </div>
    {/if}
    {#if words?.length}
      <div class="look rise" style="--d: 0.6s">
        <p class="look-head">Neu gelernt</p>
        <ul class="new-words">
          {#each words as w (w.s + w.n)}
            <li><span class="py"><Pinyin dict s={w.s} n={w.n} /></span><span class="zh" lang="zh-Hans">{w.s}</span><span class="de">{w.de}</span></li>
          {/each}
        </ul>
      </div>
    {/if}
    {#if roll}
      <div class="roll rise" style="--d: 0.65s" role="img" aria-label="Rolle {roll.number}: {rollPct} Prozent">
        <div class="roll-head">
          <span class="roll-title">Rolle {roll.number} · {roll.title}</span>
          <span class="muted">{rollPct} %</span>
        </div>
        <div class="bar"><span class="fill-x" style="--p: {100 * roll.share}"></span></div>
      </div>
    {:else if level && level.maxXp}
      <div class="level rise" style="--d: 0.65s">
        <div class="level-head">
          <span>HSK {level.level}</span>
          <span class="muted">{level.xp} von {level.maxXp} XP</span>
        </div>
        <div class="bar"><span class="fill-x" style="--p: {(100 * level.xp) / level.maxXp}"></span></div>
        <span class="muted small">{level.done} von {level.lessons} Lektionen</span>
      </div>
    {/if}
  </div>
{/if}

<div class="dock bottom">
  <div class="dock-inner">
    {#if recap && !showRecap}
      <button class="btn primary" onclick={() => (showRecap = true)}>Weiter <kbd class="key">↵</kbd></button>
    {:else if next}
      <button class="btn" onclick={onclose}>Zum Lernpfad</button>
      <button class="btn primary" onclick={next.go}>{next.label} <kbd class="key">↵</kbd></button>
    {:else}
      <button class="btn primary" onclick={onclose}>Weiter <kbd class="key">↵</kbd></button>
    {/if}
  </div>
</div>

<style>
  /* Rückblick: neue Wörter in einer Zeile, darunter der Stand der Rolle */
  .look {
    width: min(100%, 420px);
    align-items: center;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .look-head {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .look ul {
    list-style: none;
    margin: 0 0 4px;
    padding: 0;
  }
  /* neue Wörter in einer Zeile; mehr als passen, lassen sich seitlich schieben */
  /* umbrechen statt seitlich scrollen: ein viertes Wort rechts außerhalb sähe niemand */
  .new-words {
    display: flex;
    flex-wrap: wrap;
    max-width: 100%;
    justify-content: center;
    gap: 6px;
  }
  .new-words li {
    flex: none;
    display: grid;
    justify-items: center;
    padding: 4px 10px;
    border-radius: 12px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .new-words .py,
  .new-words .de {
    font-size: 0.7rem;
    color: var(--muted);
    white-space: nowrap;
  }
  .new-words .zh {
    font-size: 1.15rem;
    line-height: 1.25;
  }
  .roll {
    width: min(100%, 420px);
    display: flex;
    flex-direction: column;
    gap: 8px;
    text-align: left;
  }
  .roll-head {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-weight: 600;
  }
  .roll-title {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* passt ohne Scrollen auf den Bildschirm, auch am Handy im Browser mit seinen Leisten: Abstände, Siegel und XP werden
     auf niedrigen Bildschirmen kleiner (dvh: die sichtbare Höhe); die Seiten darum lassen unten nur Platz für die Knöpfe
     (.done-screen in Lesson, Story, zeichen/Practice) */
  .done {
    --gap: clamp(6px, 2.4dvh - 6px, 14px);
    --seal-size: clamp(72px, 18dvh - 30px, 116px);
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: var(--gap);
    padding-top: clamp(4px, 10dvh - 46px, 48px);
  }
  .done p {
    margin: 0;
  }
  /* Abschluss einer Einheit mit Momos Zeichen: Das Blatt bekommt den Platz, den der Rest auf dem Bildschirm übrig lässt
     (zwischen 150 und 320 px; ohne feste Höhe der Seite, etwa in der Geschichte, nach der Bildschirmhöhe); Momo hüpft
     dabei vor der Schrift herein */
  .done.with-brush {
    height: 100%;
  }
  .brush-box {
    position: relative;
    z-index: 1;
    width: 100%;
    flex: 1 1 auto;
    height: clamp(150px, 42dvh - 40px, 320px);
    min-height: 150px;
    max-height: 320px;
  }
  .done h1 {
    font-size: clamp(1.35rem, 3.6dvh, 1.6rem);
  }
  .seal {
    width: var(--seal-size);
    height: var(--seal-size);
    border-radius: 22px;
    background: var(--seal);
    color: var(--seal-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow:
      inset 0 0 0 5px rgb(255 255 255 / 0.18),
      0 10px 30px rgb(184 67 44 / 0.3);
    transform: rotate(-4deg);
    animation: stamp 0.45s cubic-bezier(0.2, 0.8, 0.3, 1.2) both;
  }
  /* unten etwas Platz, damit Momos Füße nicht in die Überschrift ragen */
  .seal-row {
    position: relative;
    margin-bottom: max(0px, var(--seal-size) * 0.14 - var(--gap) + 2px);
  }
  /* Momo sitzt rechts unten am Siegel und hüpft nach dem Stempeln herein; wächst und schrumpft mit dem Siegel */
  .momo-hop {
    position: absolute;
    left: calc(100% - var(--seal-size) * 0.17);
    bottom: calc(var(--seal-size) * -0.14);
    width: calc(var(--seal-size) * 0.66);
    height: calc(var(--seal-size) * 0.66);
    transform-origin: 50% 100%;
    animation: hop 0.75s 0.4s cubic-bezier(0.3, 0.7, 0.4, 1) both;
  }
  /* Abschluss einer Einheit: Siegel in ihrer Farbe mit ihrem Symbol */
  .seal.unit-seal {
    background: var(--u, var(--seal));
    color: var(--unit-ink, var(--seal-ink));
    box-shadow:
      inset 0 0 0 5px rgb(255 255 255 / 0.2),
      0 10px 30px color-mix(in srgb, var(--u, var(--seal)) 35%, transparent);
  }
  .unit-title {
    margin: calc(2px - var(--gap)) 0 0;
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--muted);
  }
  .confetti {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 0;
    height: 0;
  }
  /* ohne Bewegung unsichtbar: nur die Animation zeigt die Schnipsel */
  .confetti i {
    position: absolute;
    left: -4px;
    top: -6px;
    width: 8px;
    height: 12px;
    border-radius: 2px;
    opacity: 0;
    animation: confetti 1.5s var(--cd, 0.3s) cubic-bezier(0.2, 0.7, 0.4, 1) both;
  }
  .confetti .c0 {
    background: var(--u, var(--seal));
  }
  .confetti .c1 {
    background: var(--seal);
  }
  .confetti .c2 {
    background: var(--hint);
  }
  .confetti .c3 {
    background: var(--u-soft, var(--surface-2));
  }
  @keyframes confetti {
    0% {
      opacity: 1;
      transform: translate(0, 0) rotate(0) scale(0.5);
    }
    45% {
      opacity: 1;
      transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(1);
    }
    100% {
      opacity: 0;
      transform: translate(calc(var(--x) * 1.15), calc(var(--y) + 90px)) rotate(calc(var(--r) * 2)) scale(0.9);
    }
  }
  .seal span {
    font-family: var(--font-zh);
    font-size: calc(var(--seal-size) * 0.66);
    line-height: 1;
  }
  .parts {
    display: flex;
    gap: 6px;
  }
  .parts span {
    width: 26px;
    height: 8px;
    border-radius: 4px;
    background: var(--surface-2);
  }
  .parts span.on {
    background: var(--accent);
  }
  /* dicht unter der Trefferquote */
  .note {
    margin-top: calc(4px - var(--gap));
  }
  .extra {
    min-height: 44px;
  }
  /* sehr niedrige Bildschirme (kleines iPhone im Browser) */
  @media (max-height: 600px) {
    .extra {
      min-height: 36px;
      padding-block: 6px;
    }
  }
  .xp {
    font-size: clamp(1.8rem, 4.4dvh, 2.2rem);
    line-height: 1.15;
    font-weight: 800;
    color: var(--accent);
    font-variant-numeric: tabular-nums;
  }
  .streak {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: clamp(7px, 1.4dvh, 10px) 16px;
    border-radius: 999px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .flame {
    color: var(--muted);
    display: inline-flex;
  }
  .streak.ignite .flame {
    color: var(--hint);
    animation: ignite 0.6s 0.95s ease-out both;
  }
  .level {
    width: min(360px, 100%);
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: clamp(9px, 2dvh - 2px, 14px) 16px;
    border-radius: var(--radius);
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .level-head {
    display: flex;
    justify-content: space-between;
    font-weight: 650;
  }
  .bar {
    height: 10px;
    border-radius: 5px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--accent);
    border-radius: 5px;
    /* füllt sich, sobald der Abschluss steht */
    animation: fill-in var(--dur-calm) 0.8s var(--spring-calm) backwards;
  }
  @keyframes fill-in {
    from {
      transform: translateX(-100%);
    }
  }
  .rise {
    animation: rise 0.4s var(--d, 0s) ease-out both;
  }
  @keyframes stamp {
    from {
      opacity: 0;
      transform: scale(1.7) rotate(-14deg);
    }
    70% {
      opacity: 1;
      transform: scale(0.94) rotate(-3deg);
    }
  }
  @keyframes hop {
    from {
      opacity: 0;
      transform: translate(-14px, 26px) scale(0.7);
    }
    45% {
      opacity: 1;
      transform: translate(0, -12px) scale(1.02);
    }
    72% {
      transform: translate(0, 0) scale(1.06, 0.92);
    }
    86% {
      transform: translate(0, -2px) scale(0.98, 1.03);
    }
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  @keyframes ignite {
    from {
      color: var(--muted);
      transform: scale(0.8);
    }
    60% {
      transform: scale(1.25);
    }
  }
</style>
