<script lang="ts">
  // Inhalt einer Grammatikkarte: Kopf (Art und Titel), Kurzfassung, Erklärung auf Deutsch, Satzmuster, ein Beispielsatz
  // (anhörbar), Stolperfallen. In der Lektion mit „Verstanden“ (lesson/GrammarCard.svelte), zum Nachschlagen im Fenster
  // (GrammarPopup.svelte, unter „Üben“ → Grammatik und im Lehrplan); dort trägt das Fenster die Art in seiner Kopfzeile
  // (`kicker` aus) und unter dem Titel steht, aus welcher Lektion die Regel stammt (`from`).
  // Mit Pinyin-Anzeige steht über den chinesischen Stellen im Text Pinyin (RichText, zh-text.ts); der Zeilenabstand
  // ist dann überall gleich groß, damit Zeilen mit und ohne Pinyin nicht springen.
  // Kultur-Einschübe (Titel „Kultur: …“) haben dieselbe Form und heißen in der Überschrift „Kultur“.
  // Der Kopf (Art und Titel) ist durch Abstand und eine feine Linie vom Inhalt abgesetzt; darunter steht die Kurzfassung
  // als eigener Kasten, dann die Erklärung (Rückmeldung des Nutzers vom 29.11.2026: Kopf, Kurzfassung und Erklärung
  // waren kaum zu unterscheiden).
  import RichText from './RichText.svelte'
  import SentenceText from './SentenceText.svelte'
  import SpeakButton from './SpeakButton.svelte'
  import { audio, canPlaySentence, playSentence } from '../lib/audio.svelte'
  import { insertKind } from '../lib/content'
  import { course, zhReaderFor } from '../lib/course.svelte'

  let {
    id,
    example,
    pinyin,
    kicker = true,
    from,
  }: {
    id: string
    /** der Beispielsatz auf der Karte (ohne: das erste Beispiel der Regel, das es gibt) */
    example?: string
    pinyin: boolean
    /** Art („Grammatik“, „Kultur“) klein über dem Titel */
    kicker?: boolean
    /** kleine Zeile unter dem Titel, etwa „Lektion 3 · Wer bist du?“ */
    from?: string
  } = $props()

  const data = course.data!
  const g = $derived(data.grammar.get(id)!)
  const reader = $derived(zhReaderFor(g.level))
  const shown = $derived(data.sentences.get(example ?? '') ?? g.examples.map((x) => data.sentences.get(x)).find((s) => !!s))
  const kind = $derived(insertKind(g.title))
</script>

<div class="grammar" class:py={pinyin}>
  <header class="g-head">
    {#if kicker}<p class="kicker">{kind.label}</p>{/if}
    <h2><RichText text={kind.title} {reader} {pinyin} /></h2>
    {#if from}<p class="from"><RichText text={from} /></p>{/if}
  </header>
  <p class="summary"><RichText text={g.summary} {reader} {pinyin} /></p>
  <div class="explain">
    {#each g.explain as p, i (i)}<p><RichText text={p} {reader} {pinyin} /></p>{/each}
  </div>

  <div class="patterns">
    {#each g.patterns as pt, i (i)}
      <div class="pattern">
        <span class="form"><RichText text={pt.form} {reader} {pinyin} /></span>
        <span class="pde"><RichText text={pt.de} {reader} {pinyin} /></span>
      </div>
    {/each}
  </div>

  {#if shown}
    <p class="section-title">Beispiel</p>
    <div class="example">
      <div class="ex-text">
        <SentenceText s={shown} size="sm" {pinyin} />
        <p class="de">{shown.de}</p>
      </div>
      <SpeakButton
        size="sm"
        onclick={() => playSentence(shown)}
        active={audio.playing === `s:${shown.id}`}
        disabled={!audio.ready || !canPlaySentence(shown)}
      />
    </div>
  {/if}

  {#if g.pitfalls?.length}
    <div class="pitfalls">
      <strong>Achtung</strong>
      <ul>
        {#each g.pitfalls as p, i (i)}<li><RichText text={p} {reader} {pinyin} /></li>{/each}
      </ul>
    </div>
  {/if}
</div>

<style>
  .grammar {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  /* Kopf: Art klein darüber, Titel groß, mit Abstand und Linie zum Inhalt */
  .g-head {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-bottom: 16px;
    margin-bottom: 4px;
    border-bottom: 1px solid var(--line);
  }
  .kicker {
    font-size: 0.8rem;
    font-weight: 750;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .grammar h2 {
    margin: 0;
    font-size: 1.45rem;
    line-height: 1.3;
  }
  .grammar .from {
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.35;
  }
  .explain {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .grammar p {
    margin: 0;
    line-height: 1.55;
  }
  /* Mit Pinyin: gleichmäßig größerer Zeilenabstand, damit das Pinyin in jede Zeile passt und keine Zeile springt
     (die chinesischen Stellen selbst haben eine kleinere Zeilenhöhe, RichText) */
  .grammar.py p:not(.from),
  .grammar.py li,
  .grammar.py .form,
  .grammar.py .pde {
    line-height: 2;
  }
  .grammar.py h2 {
    line-height: 1.7;
  }
  /* Kurzfassung: eigener Kasten, damit sie sich von Titel und Erklärung abhebt; darunter etwas mehr Luft als zwischen
     den Absätzen der Erklärung (Rückmeldung des Nutzers vom 30.11.2026) */
  .grammar .summary {
    margin-bottom: 10px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
    font-weight: 650;
    font-size: 1.05rem;
  }
  .patterns {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 6px 0;
  }
  .pattern {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 14px;
    border-left: 4px solid var(--accent);
    background: var(--surface);
    border-radius: 0 12px 12px 0;
  }
  .form {
    font-weight: 650;
  }
  .pde {
    color: var(--muted);
    font-size: 0.95rem;
  }
  .example {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
  }
  .ex-text {
    flex: 1;
    min-width: 0;
  }
  .ex-text :global(.sentence) {
    justify-content: flex-start;
  }
  .de {
    color: var(--muted);
    font-size: 0.95rem;
    margin-top: 2px !important;
  }
  .pitfalls {
    margin-top: 8px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--accent-soft);
  }
  .pitfalls ul {
    margin: 6px 0 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .section-title {
    margin: 12px 4px 0 !important;
  }
</style>
