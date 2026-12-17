<script lang="ts">
  // Eine Etappe unter „Töne“ (#/toene/etappe?id=…), Vollbild wie eine Etappe unter „Pinyin üben“: Kopf (Teil, Titel,
  // Ziel im Kasten), darunter nur, was die Etappe zeigt (lib/tones/tone-stages.ts): Töne mit großer Tonkurve auf fünf
  // Tonhöhen, auf der beim Anhören ein Punkt mitläuft; bei `speak` selbst nachsprechen mit eigener Tonkurve
  // (ToneMimic); Wortpaare; Tonänderungen; wo das Tonzeichen steht; typische Fehler. „Üben“ startet die Runde der
  // Etappe in der Hörübung (#/toene-ueben?etappe=…), die die Etappe am Ende abhakt.
  import Icon from '../../components/Icon.svelte'
  import RichText from '../../components/RichText.svelte'
  import ToneChange from '../../components/tones/ToneChange.svelte'
  import ToneContour from '../../components/tones/ToneContour.svelte'
  import ToneMimic from '../../components/tones/ToneMimic.svelte'
  import WordChip from '../../components/tones/WordChip.svelte'
  import { audio, preloadKeys, wordAudioFile } from '../../lib/audio/audio.svelte'
  import { course } from '../../lib/course.svelte'
  import { allStages, unitOf } from '../../lib/pinyin/pinyin-course'
  import { back, go, route } from '../../lib/router.svelte'
  import { loadToneProgress, toneProgress } from '../../lib/tones/tone-progress.svelte'
  import { makeRng } from '../../lib/rng'
  import { pickPairAudio } from '../../lib/tones/tone-pairs'
  import { speakWords, type ToneStage, type ToneUnit } from '../../lib/tones/tone-stages'

  const file = course.data?.tones ?? null
  const units: ToneUnit[] = file?.units ?? []
  const stage: ToneStage | undefined = allStages({ units }).find((s) => s.id === route.query.get('id'))
  const unit = stage ? unitOf({ units }, stage.id) : undefined
  const tones = stage?.tones?.length && file ? file.tones.filter((t) => stage.tones!.includes(t.tone)) : []
  const rules = stage?.rules?.length && file ? stage.rules.flatMap((id) => file.rules.filter((r) => r.id === id)) : []
  const contrasts = stage?.contrasts && file ? file.contrasts : []
  const marks = stage?.marks ? (file?.marks ?? []) : []
  const pitfalls = stage?.pitfalls ? (file?.pitfalls ?? []) : []
  // Nachsprechen: nur Wörter, deren Aufnahme (gewählte Stimme, sonst Hauptstimme) als Vorlage geprüft ist
  const speakMain = $derived.by(() => {
    const out = new Map<string, boolean>()
    if (!stage?.speak || !audio.ready) return out
    for (const e of file?.speak ?? []) {
      const a = pickPairAudio(e, wordAudioFile(e.w), wordAudioFile(e.w, true))
      if (a) out.set(e.w, a.main)
    }
    return out
  })
  const seed = Date.now()
  const speak = $derived(speakWords(stage?.tones, [...speakMain.keys()], makeRng(seed)))

  void loadToneProgress()
  const wasDone = $derived(!!stage && !!toneProgress.value.stages[stage.id])

  // Beispiele vorab laden, damit schon das erste Antippen sofort klingt
  $effect(() => {
    if (!stage || !audio.ready) return
    preloadKeys([
      ...tones.flatMap((t) => t.examples),
      ...(stage.examples ?? []),
      ...contrasts.flatMap((c) => c.words),
      ...rules.flatMap((r) => r.examples ?? []),
    ])
  })

  const leave = () => back('/toene')
  const practise = () => stage && go(`/toene-ueben?etappe=${stage.id}`, { replace: true })

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') return leave()
    if (e.key === 'Enter' && !e.repeat && stage && !(e.target instanceof HTMLButtonElement)) practise()
  }
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{stage ? `${stage.title} – Töne` : 'Töne'} – Momozì 2</title></svelte:head>

<div class="stage">
  <div class="top">
    <button class="icon-btn" aria-label="Schließen" onclick={leave}><Icon name="close" /></button>
  </div>

  <div class="body">
    {#if !stage}
      <div class="empty">
        <p>Diese Etappe gibt es nicht.</p>
        <button class="btn primary" onclick={() => go('/toene', { replace: true })}>Zu den Tönen</button>
      </div>
    {:else}
      <div class="learn card-in">
        <header class="s-head">
          {#if unit}<p class="kicker">{unit.title}</p>{/if}
          <h1><RichText text={stage.title} /></h1>
        </header>
        <p class="summary"><RichText text={stage.goal} /></p>
        {#if stage.intro}<p class="intro"><RichText text={stage.intro} /></p>{/if}
        {#if stage.examples?.length}
          <div class="chips">{#each stage.examples as k (k)}<WordChip key={k} meaning />{/each}</div>
        {/if}

        {#if tones.length}
          <div class="tones" class:single={tones.length === 1}>
            {#each tones as t, ti (t.tone)}
              <section class="card tone">
                <div class="tone-head">
                  <h2>{t.title}</h2>
                  <span class="mark tone{t.tone}" aria-label="Tonzeichen {t.mark}">{t.mark}</span>
                </div>
                <div class="tone-main">
                  <div class="chart">
                    <!-- beim Öffnen zeichnen sich die Kurven nacheinander (0,4 s je Ton) -->
                    <ToneContour tone={t.tone} grid size={132} draw drawDelay={0.2 + ti * 0.4} run={t.examples.includes(audio.playing ?? '') ? audio.span : null} />
                  </div>
                  <p class="text">{t.text}</p>
                </div>
                <div class="examples" style:--n={Math.min(t.examples.length, 4)}>
                  {#each t.examples as k (k)}<WordChip key={k} />{/each}
                </div>
              </section>
            {/each}
          </div>
          <p class="muted small center">Tippe ein Wort an: Der Punkt läuft auf der Kurve mit.</p>
        {/if}

        {#if speak.length}<ToneMimic words={speak} main={speakMain} />{/if}

        {#if contrasts.length}
          <div class="pairs">
            {#each contrasts as c, i (i)}
              <div class="card pair">{#each c.words as k (k)}<WordChip key={k} meaning />{/each}</div>
            {/each}
          </div>
        {/if}

        {#each rules as r (r.id)}
          <section class="card rule">
            <h2><RichText text={r.title} /></h2>
            {#each r.changes ?? [] as c, i (i)}<ToneChange from={c.from} to={c.to} />{/each}
            <p><RichText text={r.text} /></p>
            {#if r.examples?.length}
              <div class="chips">{#each r.examples as k (k)}<WordChip key={k} meaning />{/each}</div>
            {/if}
          </section>
        {/each}

        {#if marks.length}
          <section class="card rule">
            <h2>So steht es</h2>
            <ul>{#each marks as m, i (i)}<li><RichText text={m} /></li>{/each}</ul>
          </section>
        {/if}

        {#if pitfalls.length}
          <section class="card rule note">
            <h2>Typische Fehler</h2>
            <ul>{#each pitfalls as m, i (i)}<li><RichText text={m} /></li>{/each}</ul>
          </section>
        {/if}
      </div>
      <div class="dock bottom">
        <div class="dock-inner">
          <button class="btn primary" onclick={practise}>{wasDone ? 'Noch einmal üben' : 'Üben'} <kbd class="key">↵</kbd></button>
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  /* fest auf dem Bildschirm wie eine App (wie views/pinyin/PinyinStage.svelte): nur der Inhalt scrollt */
  .stage {
    height: 100dvh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .top {
    flex: none;
    width: 100%;
    position: relative;
    z-index: 6;
    background: var(--bg);
    display: flex;
    align-items: center;
    padding: calc(var(--safe-top) + 6px) 14px 6px 6px;
    max-width: 760px;
    margin: 0 auto;
    min-height: 56px;
  }
  .body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow-y: auto;
    overscroll-behavior: contain;
    width: 100%;
    padding: 4px max(20px, calc((100% - 640px) / 2)) calc(120px + var(--safe-bottom));
  }
  .card-in {
    animation: card-in 0.2s ease-out;
  }
  .empty {
    padding-top: 20vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
  }
  .center {
    text-align: center;
  }
  .learn {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .s-head {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 4px;
    padding-bottom: 14px;
    border-bottom: var(--hair) solid var(--line);
  }
  .kicker {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .learn h1 {
    margin: 0;
    font-size: 1.6rem;
    line-height: 1.25;
  }
  .summary {
    margin: 4px 0 0;
    padding: 10px 14px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
    font-weight: 650;
    line-height: 1.45;
  }
  .intro {
    margin: 0;
    line-height: 1.5;
  }
  h2 {
    margin: 0;
    font-size: 1.05rem;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  /* die Töne: auf dem Handy untereinander, im Querformat zu zweit nebeneinander */
  .tones {
    display: grid;
    gap: 12px;
    grid-template-columns: minmax(0, 1fr);
  }
  .tone {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .tone-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
  .mark {
    font-size: 1.5rem;
    font-weight: 750;
    line-height: 1;
  }
  /* Tonkurve links, Beschreibung rechts daneben */
  .tone-main {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .chart {
    flex: none;
    display: flex;
    padding: 2px 0;
  }
  .text {
    margin: 0;
    line-height: 1.45;
    font-size: 0.95rem;
  }
  .examples {
    display: grid;
    gap: 8px;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  }
  .pairs {
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pair {
    display: flex;
    gap: 8px;
    justify-content: center;
    padding: 10px;
  }
  .rule {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .rule p {
    margin: 0;
    line-height: 1.5;
  }
  .rule ul {
    margin: 0;
    padding-left: 1.2em;
    line-height: 1.5;
  }
  .rule li + li {
    margin-top: 4px;
  }
  .note {
    background: var(--surface-2);
  }
  @media (orientation: landscape) and (min-width: 900px) {
    .tones:not(.single) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .pairs {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
</style>
