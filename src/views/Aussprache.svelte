<script lang="ts">
  // Erklärkarte des Knotens „Aussprache“ vor Lektion 1 (#/aussprache, Inhalt: content/aussprache.json, lib/aussprache.ts):
  // eine kurze Karte zum Lesen im Stil der Kultur-Karten (Tusche, Marke oben, Kurzfassung gestrichelt, „Tipp“ unten).
  // Sie erklärt einmal, was Pinyin ist, führt ein paar Laute und die vier Töne an derselben Silbe zum Anhören vor und
  // verweist unten auf „Üben“, wo man Pinyin und Töne richtig lernt. Geübt wird hier nichts (Wunsch des Nutzers vom
  // 1.12.2026). „Gelesen“ merkt den Knoten als geschafft, ohne XP und ohne Eintrag für die Tagesserie.
  import Icon from '../components/Icon.svelte'
  import SoundHint from '../components/SoundHint.svelte'
  import SoundLegend from '../components/SoundLegend.svelte'
  import SpeakButton from '../components/SpeakButton.svelte'
  import { audio, hasSyllableAudio, playSyllable, preloadSyllables } from '../lib/audio/audio.svelte'
  import { cardSyllables, shownSyllable, toneOfKey } from '../lib/aussprache'
  import { AUSSPRACHE_ID } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { markNodeRead } from '../lib/progress.svelte'
  import { back, go } from '../lib/router.svelte'

  const data = course.data!
  const card = data.aussprache
  const node = data.nodes.find((n) => n.id === AUSSPRACHE_ID)

  $effect(() => {
    if (card && audio.ready) preloadSyllables(cardSyllables(card))
  })

  const leave = () => back('/')

  async function read() {
    if (node) await markNodeRead(node)
    leave()
  }

  async function toPractice() {
    if (node) await markNodeRead(node)
    go('/ueben', { replace: true })
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.repeat && card) {
      e.preventDefault()
      void read()
    }
  }
</script>

<svelte:window {onkeydown} />

<svelte:head><title>{card ? `${card.title} – ` : ''}Momozì 2</title></svelte:head>

{#snippet listen(key: string)}
  {@const shown = shownSyllable(key)}
  <SpeakButton
    size="sm"
    label="{shown} anhören"
    onclick={() => playSyllable(key)}
    active={audio.playing === `p:${key}`}
    disabled={!audio.ready || !hasSyllableAudio(key)}
  />
{/snippet}

<div class="aussprache">
  <div class="top">
    <button class="icon-btn" aria-label="Schließen" onclick={leave}><Icon name="close" /></button>
  </div>

  <div class="body" class:docked={!!card}>
    {#if !card}
      <div class="empty">
        <p>Diese Erklärung gibt es gerade nicht.</p>
        <button class="btn primary" onclick={leave}>Zum Lernpfad</button>
      </div>
    {:else}
      <article class="card">
        <header class="head">
          <p class="tag"><span class="pill"><span class="mark" aria-hidden="true">ā</span>Aussprache</span><span class="aside">Gut zu wissen</span></p>
          <h1>{card.title}</h1>
        </header>
        <p class="summary">{card.summary}</p>
        {#each card.intro as p, i (i)}<p>{p}</p>{/each}
        <SoundLegend />

        <ul class="rows" aria-label="Laute zum Anhören">
          {#each card.sounds as s (s.form)}
            <li class="row">
              <span class="form sound">{s.form}</span>
              <span class="row-text">
                <span><SoundHint text={s.text} /></span>
                <span class="say">Beispiel: <strong>{shownSyllable(s.listen)}</strong></span>
              </span>
              {@render listen(s.listen)}
            </li>
          {/each}
        </ul>

        <p><SoundHint text={card.toneIntro} /></p>
        <ul class="rows" aria-label="Die vier Töne zum Anhören">
          {#each card.tones as t, i (t.listen)}
            <li class="row">
              <span class="form syllable tone{toneOfKey(t.listen)}">{shownSyllable(t.listen)}</span>
              <span class="row-text">
                <span><span class="tone-no">{i + 1}. Ton:</span> <SoundHint text={t.text} /></span>
                <span class="say">„{t.de}“</span>
              </span>
              {@render listen(t.listen)}
            </li>
          {/each}
        </ul>
        <p><SoundHint text={card.toneNote} /></p>

        <div class="tip">
          <strong>Tipp</strong>
          <p>{card.tip}</p>
          <button class="btn small" onclick={toPractice}>Zu „Üben“</button>
        </div>
        <p class="read-only">Zum Lesen. Wird nicht abgefragt.</p>
      </article>
    {/if}
  </div>

  {#if card}
    <div class="dock bottom">
      <div class="dock-inner"><button class="btn primary" onclick={read}>Gelesen <kbd class="key">↵</kbd></button></div>
    </div>
  {/if}
</div>

<style>
  .top {
    position: sticky;
    top: 0;
    z-index: 6;
    background: var(--bg);
    display: flex;
    align-items: center;
    padding: calc(var(--safe-top) + 6px) 6px 6px;
    max-width: 760px;
    margin: 0 auto;
  }
  .body {
    max-width: 680px;
    margin: 0 auto;
    padding: 8px 20px calc(48px + var(--safe-bottom));
  }
  /* Platz für den Knopf unten, damit er nichts verdeckt */
  .body.docked {
    padding-bottom: calc(112px + var(--safe-bottom));
  }
  .empty {
    padding-top: 20vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    text-align: center;
  }

  /* wie eine Kultur-Karte (components/GrammarText.svelte): Tusche statt Farbe, Marke oben, Kopf mit feiner Linie */
  .card {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .card p {
    margin: 0;
    line-height: 1.55;
  }
  .head {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-bottom: 16px;
    margin-bottom: 4px;
    border-bottom: 1px solid var(--line);
  }
  .head h1 {
    margin: 0;
    font-size: 1.45rem;
    line-height: 1.3;
  }
  .tag {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 4px !important;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px 5px 10px;
    border-radius: 999px;
    background: var(--ink);
    color: var(--bg);
    font-size: 0.8rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .pill .mark {
    font-size: 1rem;
    line-height: 1;
    text-transform: none;
    letter-spacing: 0;
  }
  .aside {
    color: var(--muted);
    font-size: 0.875rem;
    font-weight: 600;
  }
  .card .summary {
    margin-bottom: 10px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--surface-2);
    border: 1px dashed var(--trail-on);
    font-weight: 650;
    font-size: 1.05rem;
  }

  /* Laute und Töne: links groß der Laut bzw. die Silbe, daneben kurz, wie er klingt, rechts zum Anhören */
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 10px 8px 14px;
    border-left: 4px solid var(--ink);
    background: var(--surface);
    border-radius: 0 12px 12px 0;
  }
  .form {
    flex-shrink: 0;
    min-width: 2.2em;
    font-size: 1.35rem;
    font-weight: 700;
    line-height: 1.2;
  }
  /* Pinyin in der Akzentfarbe wie in den Aussprachehilfen (components/SoundHint.svelte) */
  .form.sound {
    color: var(--accent);
  }
  .row-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    line-height: 1.4;
  }
  .say {
    color: var(--muted);
    font-size: 0.95rem;
  }
  .say strong {
    color: var(--ink);
    font-weight: 650;
  }
  .tone-no {
    font-weight: 650;
  }

  .tip {
    margin-top: 8px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--surface-2);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  .tip .btn {
    margin-top: 4px;
  }
  .read-only {
    color: var(--muted);
    font-size: 0.875rem;
    text-align: center;
    margin-top: 4px !important;
  }
</style>
