<script lang="ts">
  // Inhalt einer Grammatikkarte: Kopf (Art und Titel), Kurzfassung, Erklärung auf Deutsch, Satzmuster, ein Beispielsatz
  // (anhörbar), Stolperfallen. In der Lektion mit „Verstanden“ (lesson/GrammarCard.svelte), zum Nachschlagen im Fenster
  // (GrammarPopup.svelte, unter „Üben“ → Grammatik und im Lehrplan); dort trägt das Fenster die Art in seiner Kopfzeile
  // (`kicker` aus) und unter dem Titel steht, aus welcher Lektion die Regel stammt (`from`).
  // Mit Pinyin-Anzeige steht über den chinesischen Stellen im Text Pinyin (RichText, zh-text.ts); der Zeilenabstand
  // ist dann überall gleich groß, damit Zeilen mit und ohne Pinyin nicht springen.
  // Kultur-Einschübe (Titel „Kultur: …“) haben dieselbe Form, sehen aber auf einen Blick anders aus als Lernstoff
  // (Kultur soll auf einen Blick als solche erkennbar sein): Kopf mit Teeschale und „Kultur · Gut zu wissen“, alles in
  // Tusche statt in der Farbe der Einheit, die Muster heißen „Wörter dazu“, die Stolperfallen „Tipp“. Eine Kultur-Karte
  // zum Lesen (isReadingCard: ohne Beispielsätze) sagt unten, dass nichts davon abgefragt wird.
  // Der Kopf (Art und Titel) ist durch Abstand und eine feine Linie vom Inhalt abgesetzt; darunter steht die Kurzfassung
  // als eigener Kasten, dann die Erklärung (sonst sind Kopf, Kurzfassung und Erklärung kaum zu unterscheiden).
  // Eine Gegenüberstellung (isContrastCard, Titel „Gegenüberstellung: …“) zeigt statt Mustern und Beispiel ihre Seiten:
  // je Seite ein Schild (把, 被 …), der Satz mit markiertem Unterschied (contrastMarks), seine Übersetzung und wann man
  // diese Form nimmt. Am Handy untereinander, auf breiten Bildschirmen nebeneinander.
  import Icon from './Icon.svelte'
  import RichText from './RichText.svelte'
  import SentenceText from './SentenceText.svelte'
  import SpeakButton from './SpeakButton.svelte'
  import { audio, canPlaySentence, playSentence } from '../lib/audio/audio.svelte'
  import { insertKind, isContrastCard, isReadingCard } from '../lib/content'
  import { course, zhReaderFor } from '../lib/course.svelte'
  import type { PinyinShow } from '../lib/pinyin/pinyin-mode'
  import { contrastMarks } from '../lib/lesson/contrast'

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
    /** Pinyin über den Zeichen: überall, nirgends oder je Wort (Pinyin-Stufe ab HSK 3) */
    pinyin: PinyinShow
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
  const culture = $derived(kind.label === 'Kultur')
  /** Seiten einer Gegenüberstellung mit ihren Sätzen und dem, was sie unterscheidet */
  const sides = $derived.by(() => {
    if (!isContrastCard(g)) return []
    const list = g.contrast.sides.map((side) => ({ side, s: data.sentences.get(side.sentence) }))
    const marks = contrastMarks(list.map((x) => x.s?.words ?? []))
    return list.map((x, i) => ({ ...x, marks: marks[i] }))
  })
</script>

<div class="grammar" class:py={pinyin !== false} class:culture>
  <header class="g-head">
    {#if kicker && culture}
      <p class="tag"><span class="pill"><Icon name="teacup" size={17} />Kultur</span><span class="aside">Gut zu wissen</span></p>
    {:else if kicker}<p class="kicker">{kind.label}</p>{/if}
    <h2><RichText text={kind.title} {reader} {pinyin} /></h2>
    {#if from}<p class="from"><RichText text={from} /></p>{/if}
  </header>
  <p class="summary"><RichText text={g.summary} {reader} {pinyin} /></p>
  <div class="explain">
    {#each g.explain as p, i (i)}<p><RichText text={p} {reader} {pinyin} /></p>{/each}
  </div>

  {#if sides.length}
    <div class="sides" style:--n={sides.length}>
      {#each sides as { side, s, marks }, i (i)}
        <div class="side">
          <div class="side-head">
            <span class="side-label"><RichText text={side.label} {reader} {pinyin} /></span>
            {#if s}
              <SpeakButton size="sm" onclick={() => playSentence(s)} active={audio.playing === `s:${s.id}`} disabled={!audio.ready || !canPlaySentence(s)} />
            {/if}
          </div>
          {#if s}
            <SentenceText {s} size="sm" {pinyin} {marks} />
            <p class="de">{s.de}</p>
          {/if}
          <p class="side-text"><RichText text={side.text} {reader} {pinyin} /></p>
        </div>
      {/each}
    </div>
  {/if}

  {#if culture}<p class="section-title words-title">Wörter dazu</p>{/if}
  {#if g.patterns.length}<div class="patterns">
    {#each g.patterns as pt, i (i)}
      <div class="pattern">
        <span class="form"><RichText text={pt.form} {reader} {pinyin} /></span>
        <span class="pde"><RichText text={pt.de} {reader} {pinyin} /></span>
      </div>
    {/each}
  </div>{/if}

  {#if shown && !sides.length}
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
      <strong>{culture ? 'Tipp' : 'Achtung'}</strong>
      <ul>
        {#each g.pitfalls as p, i (i)}<li><RichText text={p} {reader} {pinyin} /></li>{/each}
      </ul>
    </div>
  {/if}

  {#if isReadingCard(g)}<p class="read-only">Zum Lesen. Wird nicht abgefragt.</p>{/if}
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
    border-bottom: var(--hair) solid var(--line);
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
     den Absätzen der Erklärung */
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

  /* Kultur: Tusche statt Einheitsfarbe, Kopf mit Teeschale. Bewusst ohne Farbe, damit sich die Karte in jeder Einheit
     gleich vom (farbigen) Lernstoff abhebt */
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
  .aside {
    color: var(--muted);
    font-size: 0.875rem;
    font-weight: 600;
  }
  .culture .summary {
    background: var(--surface-2);
    border-style: dashed;
    border-color: var(--trail-on);
  }
  .culture .pattern {
    border-left-color: var(--ink);
  }
  .culture .form {
    font-weight: 600;
  }
  .culture .pitfalls {
    background: var(--surface-2);
  }
  .words-title {
    margin-bottom: -6px !important;
  }
  /* Gegenüberstellung: Seiten als Karten, am Handy untereinander, ab 700 px nebeneinander (höchstens drei je Reihe) */
  .sides {
    display: grid;
    gap: 10px;
    grid-template-columns: minmax(0, 1fr);
  }
  @media (min-width: 700px) {
    .sides {
      grid-template-columns: repeat(min(var(--n), 3), minmax(0, 1fr));
    }
  }
  .side {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 14px 12px;
    border-radius: 14px;
    border: 1px solid var(--line);
    border-top: 4px solid var(--accent);
    background: var(--surface);
  }
  .side :global(.sentence) {
    justify-content: flex-start;
  }
  .side-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .side-label {
    font-weight: 750;
    color: var(--accent);
    font-size: 1.05rem;
  }
  .side-text {
    font-size: 0.95rem;
    padding-top: 6px;
    border-top: 1px dashed var(--line);
  }
  .read-only {
    color: var(--muted);
    font-size: 0.875rem;
    text-align: center;
    margin-top: 4px !important;
  }
</style>
