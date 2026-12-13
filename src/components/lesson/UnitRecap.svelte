<script lang="ts">
  // „Das kannst du jetzt“ nach dem Abschluss einer Einheit (Done.svelte, Inhalt: content/hskN/recap.json): oben das
  // Zeichen, das Momo geschrieben hat, mit dem Siegel der Einheit, darunter 3–4 Dinge, die man jetzt kann, jedes mit
  // einem Satz aus der Einheit zum Anhören (Pinyin nach der Pinyin-Stufe), unten klein, wie viel die Einheit neu
  // gebracht hat. Passt ohne Scrollen auf den Bildschirm.
  import Icon from '../Icon.svelte'
  import SentenceText from '../SentenceText.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import UnitSeal from '../momo/UnitSeal.svelte'
  import { audio, canPlaySentence, playSentence } from '../../lib/audio/audio.svelte'
  import type { UnitRecapEntry } from '../../lib/content'
  import { course } from '../../lib/course.svelte'
  import { isStrokeData, type StrokeData } from '../../lib/momo/brush'
  import { currentPinyin } from '../../lib/pinyin/pinyin-mode.svelte'
  import type { UnitDone } from '../../lib/progress'
  import { countLine } from '../../lib/recap'
  import { loadStrokes } from '../../lib/zeichen/strokes'

  let { unit, recap }: { unit: UnitDone; recap: UnitRecapEntry } = $props()

  const items = $derived(
    recap.can.flatMap((c) => {
      const s = course.data?.sentences.get(c.sentence)
      return s ? [{ text: c.text, s }] : []
    }),
  )
  const count = $derived(course.data?.unitCounts.get(unit.id))
  const pinyin = $derived(currentPinyin(undefined, unit.level))

  // das Zeichen in derselben Form wie auf Momos Blatt (Strichdaten, schon geladen); ohne sie in Druckschrift
  let glyph = $state.raw<StrokeData | null>(null)
  $effect(() => {
    const ch = recap.hanzi
    loadStrokes(ch).then(
      (d) => (glyph = ch === recap.hanzi && isStrokeData(d) ? d : null),
      () => (glyph = null),
    )
  })
</script>

<div class="recap">
  <header>
    <div class="mini">
      {#if glyph}
        <svg viewBox="0 0 1024 1024" aria-hidden="true">
          <g transform="translate(0 900) scale(1 -1)">{#each glyph.strokes as d, i (i)}<path {d} />{/each}</g>
        </svg>
      {:else}
        <span lang="zh-Hans" aria-hidden="true">{recap.hanzi}</span>
      {/if}
      <span class="mini-seal"><UnitSeal number={unit.number} icon={unit.icon} /></span>
    </div>
    <div>
      <p class="muted">Einheit {unit.number} · {unit.title}</p>
      <h1>Das kannst du jetzt</h1>
    </div>
  </header>

  <ul>
    {#each items as { text, s } (s.id)}
      <li>
        <span class="tick"><Icon name="check" size={15} stroke={2.6} /></span>
        <p class="can">{text}</p>
        <SpeakButton
          size="sm"
          label="Beispiel anhören"
          onclick={() => playSentence(s)}
          active={audio.playing === `s:${s.id}`}
          disabled={!audio.ready || !canPlaySentence(s)}
        />
        <div class="example"><SentenceText {s} size="sm" {pinyin} /></div>
      </li>
    {/each}
  </ul>

  {#if count}<p class="count muted">Neu in dieser Einheit: {countLine(count)}</p>{/if}
</div>

<style>
  /* passt ohne Scrollen auf den Bildschirm: Abstände werden auf niedrigen Bildschirmen kleiner (dvh) */
  .recap {
    --gap: clamp(8px, 2.6dvh - 6px, 18px);
    display: flex;
    flex-direction: column;
    gap: var(--gap);
    padding-top: clamp(6px, 6dvh - 24px, 28px);
    width: min(520px, 100%);
    margin-inline: auto;
  }
  header {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  header p,
  header h1 {
    margin: 0;
  }
  header p {
    font-size: 0.9rem;
  }
  h1 {
    font-size: clamp(1.35rem, 3.6dvh, 1.6rem);
    line-height: 1.2;
  }
  .mini {
    position: relative;
    flex: none;
    width: clamp(52px, 9dvh, 64px);
    height: clamp(52px, 9dvh, 64px);
    border-radius: 12px;
    background: var(--surface);
    box-shadow: 0 1px 0 var(--line);
    display: grid;
    place-items: center;
  }
  .mini svg {
    position: absolute;
    inset: 4px;
    width: calc(100% - 8px);
    height: calc(100% - 8px);
    fill: var(--ink);
  }
  .mini > span[lang] {
    font-family: var(--font-zh);
    font-size: 2.6rem;
    line-height: 1;
  }
  .mini-seal {
    position: absolute;
    right: -7px;
    bottom: -7px;
    width: 22px;
    height: 22px;
    transform: rotate(-6deg);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--gap);
  }
  /* je Punkt: Haken, Text und Taste in einer Zeile, darunter der Satz über die ganze Breite (passt so in eine Zeile) */
  li {
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr) auto;
    column-gap: 10px;
    row-gap: 2px;
    align-items: center;
  }
  .tick {
    width: 22px;
    height: 22px;
    border-radius: 7px;
    background: var(--u-soft, var(--accent-soft));
    color: var(--u, var(--accent));
    display: grid;
    place-items: center;
    align-self: start;
    margin-top: 1px;
  }
  .can {
    margin: 0;
    font-weight: 650;
    line-height: 1.3;
  }
  .example {
    grid-column: 2 / -1;
    min-width: 0;
  }
  /* etwas kleiner als sonst, damit auch der längste Satz (11 Zeichen) am Handy in eine Zeile passt */
  .example :global(.sentence) {
    --hz: 1.35rem;
    --cell: 1.2;
    justify-content: flex-start;
  }
  /* Pinyin dazu etwas kleiner, damit sich breite Silben (shàng bān) nicht berühren */
  .example :global(.sentence.sm .py) {
    font-size: 0.62rem;
  }
  @media (max-width: 380px) {
    .example :global(.sentence) {
      --hz: 1.3rem;
    }
  }
  /* niedrige Bildschirme (kleines iPhone im Browser): kleinere Schrift, damit möglichst wenig umbricht */
  @media (max-height: 600px) {
    .recap {
      --gap: 6px;
      padding-top: 2px;
    }
    .mini {
      width: 44px;
      height: 44px;
    }
    li {
      row-gap: 0;
    }
    .can {
      font-size: 0.92rem;
      line-height: 1.25;
    }
    .recap :global(.speak.sm) {
      width: 32px;
      height: 32px;
    }
  }
  .count {
    margin: 0;
    font-size: 0.9rem;
  }
</style>
