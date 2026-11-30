<script lang="ts">
  // Beispiel-Ablauf eines Clips mit Platzhaltern (#/clips/beispiel), Vollbild wie eine Lektion. Zeigt die Schritte aus
  // lib/clips.ts (CLIP_STEPS) nacheinander, je Seite eine Hauptaktion unten: Worum es geht, Ansehen, Genau hinhören,
  // Mitlesen, Geschafft. Statt des Videos steht ein dunkler Rahmen im Format 16:9, statt Text graue Balken. Es wird
  // nichts geladen und nichts gespeichert.
  import Icon from '../../components/Icon.svelte'
  import { CLIP_STEPS, CLIPS_NAME } from '../../lib/clips'
  import { back } from '../../lib/router.svelte'

  let at = $state(0)
  const step = $derived(CLIP_STEPS[at])
  const last = CLIP_STEPS.length - 1
  /** Fortschritt oben: die Schritte vor „Geschafft“ */
  const share = $derived(Math.min(1, at / last))

  /** Platzhalter-Auswahl beim Ansehen und beim Hinhören */
  let chosen = $state<number | null>(null)
  let slow = $state(false)

  function next() {
    if (at >= last) return leave()
    at++
    chosen = null
    window.scrollTo(0, 0)
  }

  function leave() {
    back('/clips')
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') return leave()
    if (e.key === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      next()
    }
  }

  const ANSWERS = ['Antwort A', 'Antwort B', 'Antwort C']
  const BUTTON: Record<string, string> = {
    start: 'Clip ansehen',
    watch: 'Weiter',
    listen: 'Weiter',
    read: 'Fertig gelesen',
    done: 'Fertig',
  }
</script>

<svelte:window {onkeydown} />

<svelte:head><title>Beispiel – {CLIPS_NAME} – Momozì 2</title></svelte:head>

<div class="clip">
  <div class="top">
    <button class="icon-btn" aria-label="Schließen" onclick={leave}><Icon name="close" /></button>
    <div class="progress" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * share)}>
      <span style="width: {100 * share}%"></span>
    </div>
  </div>

  <div class="body">
    {#key at}
      <div class="card-in">
        {#if step.id === 'done'}
          <div class="done">
            <div class="seal" aria-hidden="true"><span lang="zh-Hans">好</span></div>
            <h1>Clip geschafft!</h1>
            <p class="muted">{step.text}</p>
          </div>
        {:else}
          <header class="s-head">
            <p class="kicker">Schritt {at + 1} von {last}</p>
            <h1>{step.title}</h1>
          </header>
          <p class="what">{step.text}</p>

          {#if step.id === 'start'}
            <div class="scene">
              <span class="label">Szene</span>
              <span class="bar w90"></span>
              <span class="bar w60"></span>
            </div>
            <p class="label">Wörter vorab</p>
            <div class="words">
              {#each [1, 2, 3] as n (n)}
                <span class="word"><span class="bar w40 thin"></span><span class="bar w80"></span><span class="bar w60 thin"></span></span>
              {/each}
            </div>
            <p class="source muted small">Quelle: Kanal · Lizenz · Link zum Original</p>
          {:else}
            <div class="frame" class:small={step.id === 'read'} aria-hidden="true">
              <Icon name="play" size={step.id === 'read' ? 30 : 40} />
              <span class="frame-text">
                {#if step.id === 'watch'}Hier läuft der ganze Clip{:else if step.id === 'listen'}Abschnitt 1 von 3{:else}Clip mit Text{/if}
              </span>
            </div>

            {#if step.id === 'listen'}
              <div class="controls">
                <button class="btn small"><Icon name="replay" size={18} /> Noch einmal</button>
                <button class="btn small" class:on={slow} aria-pressed={slow} onclick={() => (slow = !slow)}>Langsamer</button>
              </div>
            {/if}

            {#if step.id === 'watch' || step.id === 'listen'}
              <p class="q">{step.id === 'watch' ? 'Worum geht es?' : 'Was hast du gehört?'}</p>
              <div class="options">
                {#each ANSWERS as a, i (a)}
                  <button class="option" class:selected={chosen === i} onclick={() => (chosen = i)}>{a}</button>
                {/each}
              </div>
            {:else}
              <ol class="lines">
                {#each [0, 1, 2] as n (n)}
                  <li class="line" class:now={n === 0}>
                    <span class="bar w50 thin"></span>
                    <span class="bar {n === 1 ? 'w70' : 'w90'} tall"></span>
                  </li>
                {/each}
              </ol>
              <p class="muted small">Wörter antippen zeigt die Bedeutung. Die ganze Übersetzung gibt es danach.</p>
            {/if}
          {/if}
        {/if}
      </div>
    {/key}
  </div>

  <div class="dock bottom">
    <div class="dock-inner">
      <button class="btn primary" onclick={next}>{BUTTON[step.id]} <kbd class="key">↵</kbd></button>
    </div>
  </div>
</div>

<style>
  .clip {
    min-height: 100dvh;
  }
  .top {
    position: sticky;
    top: 0;
    z-index: 6;
    background: var(--bg);
    display: flex;
    align-items: center;
    gap: 10px;
    padding: calc(var(--safe-top) + 6px) 14px 6px 6px;
    max-width: 760px;
    margin: 0 auto;
    min-height: 56px;
  }
  .progress {
    flex: 1;
    height: 12px;
    border-radius: 6px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .progress span {
    display: block;
    height: 100%;
    background: var(--accent);
    border-radius: 6px;
    transition: width 0.35s ease;
  }
  .body {
    max-width: 680px;
    margin: 0 auto;
    padding: 4px 20px calc(120px + var(--safe-bottom));
  }
  .card-in {
    animation: card-in 0.2s ease-out;
  }
  /* Kopf wie bei der Grammatikkarte und unter „Pinyin üben“: klein der Schritt, Titel, feine Linie */
  .s-head {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 4px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--line);
  }
  .kicker {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  h1 {
    margin: 0;
    font-size: 1.6rem;
    line-height: 1.25;
  }
  .what {
    margin: 12px 0 16px;
    color: var(--muted);
    line-height: 1.45;
  }
  .label {
    display: block;
    margin: 0 0 8px;
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--muted);
  }
  /* graue Balken statt Text */
  .bar {
    display: block;
    height: 12px;
    border-radius: 6px;
    background: var(--surface-2);
  }
  .bar.thin {
    height: 8px;
  }
  .bar.tall {
    height: 20px;
  }
  .w40 {
    width: 40%;
  }
  .w50 {
    width: 50%;
  }
  .w60 {
    width: 60%;
  }
  .w70 {
    width: 70%;
  }
  .w80 {
    width: 80%;
  }
  .w90 {
    width: 90%;
  }
  .scene {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 18px;
    padding: 12px 14px 14px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .scene .label {
    margin: 0;
  }
  .words {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  .word {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 7px;
    padding: 14px 10px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .source {
    margin: 18px 0 0;
  }
  /* Platz des Videos: dunkel, 16:9, nichts darüber (eingebettete Player dürfen nicht überdeckt werden) */
  .frame {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    border-radius: 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: #1f1b16;
    color: #f0e8da;
    /* feiner Rand, damit der Rahmen auch im dunklen Schema vom Grund absteht */
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.1);
  }
  .frame.small {
    width: 72%;
    margin: 0 auto;
  }
  .frame-text {
    font-size: 0.9rem;
    opacity: 0.8;
  }
  .controls {
    display: flex;
    justify-content: center;
    gap: 10px;
    margin-top: 12px;
  }
  .controls .on {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent);
  }
  .q {
    margin: 20px 0 10px;
    font-weight: 700;
    font-size: 1.1rem;
  }
  .lines {
    list-style: none;
    margin: 18px 0 12px;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  /* Zeile, die gerade läuft: hervorgehoben */
  .line {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 14px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--surface);
  }
  .line.now {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-soft);
  }
  /* Abschluss wie unter „Pinyin üben“ */
  .done {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding-top: 8vh;
    text-align: center;
  }
  .done p {
    margin: 0;
    max-width: 30em;
  }
  .seal {
    width: 116px;
    height: 116px;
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
  .seal span {
    font-family: var(--font-zh);
    font-size: 76px;
    line-height: 1;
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
</style>
