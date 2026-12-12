<script lang="ts">
  // Deutscher Text mit eingestreuten chinesischen Wörtern: die chinesischen Stellen in der Pinselschrift der App.
  // Mit `pinyin` und `reader` steht Pinyin über jedem Zeichen (Ruby, wie überall in der App über den Zeichen); woher es
  // kommt, steht in lib/zh-text.ts. Ein Wort bleibt dann auf einer Zeile. Pinyin in Klammern hinter einer Stelle steht dann schon über den Zeichen und
  // entfällt. Stellen ohne eindeutiges Pinyin bleiben ohne (die Inhaltsprüfung meldet sie).
  // Pinyin wie gesprochen; Silben, die anders klingen als im Wörterbuch, in Bernstein, Antippen des Wortes zeigt die
  // Grundform (lib/pinyin/tone-tip.svelte.ts).
  // Mit „Töne farbig“ steht jedes Zeichen in der Farbe seines Tons (lib/tones/tone-colors.ts), auch ohne Pinyin-Anzeige; das
  // Pinyin bleibt grau.
  import { numSyllableToMarked } from '../lib/pinyin/pinyin'
  import { marked } from '../lib/pinyin/tone-shift'
  import { showToneTip, tipLines } from '../lib/pinyin/tone-tip.svelte'
  import { app } from '../lib/state.svelte'
  import { syllableColors, toneClass } from '../lib/tones/tone-colors'
  import { zhTextParts, type ZhReader } from '../lib/zh-text'

  let { text, reader, pinyin = false }: { text: string; reader?: ZhReader; pinyin?: boolean } = $props()

  /** Silben braucht es für das Pinyin über den Zeichen und für die Tonfarben */
  const parts = $derived(zhTextParts(text, pinyin || app.settings.toneColors ? reader : undefined))
  const colored = $derived(app.settings.toneColors)
</script>

{#each parts as p, i (i)}{#if p.kind === 'de'}{p.text}{:else if p.kind === 'reading'}{#if !pinyin}{p.text}{/if}{:else if p.kind === 'zh'}<span
      class="zh-inline"
      lang="zh-Hans"
      >{#if p.words}{#each p.words as w, j (j)}{@const tones = colored ? syllableColors(w.map((c) => c.syl)) : []}{@const lines = pinyin ? tipLines(w) : []}{#if j}<wbr />{/if}{#snippet chars()}{#each w as c, k (k)}{#if c.syl && pinyin}<ruby
                  ><span class={toneClass(tones[k])}>{c.ch}</span><rt class:shift={marked(c)}>{numSyllableToMarked(c.syl)}</rt></ruby
                >{:else}<span class={toneClass(tones[k])}>{c.ch}</span>{/if}{/each}{/snippet}{#if lines.length}<span
            class="w tip"
            role="button"
            tabindex="0"
            onclick={(e) => showToneTip(e.currentTarget, lines)}
            onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && showToneTip(e.currentTarget, lines)}>{@render chars()}</span
          >{:else}<span class="w">{@render chars()}</span>{/if}{/each}{:else}{p.text}{/if}</span
    >{/if}{/each}

<style>
  .zh-inline {
    font-family: var(--font-zh);
    font-size: 1.15em;
    /* Eigene Zeilenhöhe unter der des Absatzes: Zeilen mit chinesischen Stellen werden nicht höher als die übrigen */
    line-height: 1.2;
  }
  /* ein Wort bricht mit Pinyin nicht über zwei Zeilen; zwischen den Wörtern darf die Zeile umbrechen (wbr) */
  .w {
    white-space: nowrap;
  }
  ruby {
    ruby-align: center;
  }
  rt.shift {
    color: var(--shift);
    font-weight: 600;
  }
  .w.tip {
    cursor: pointer;
  }
  rt {
    font-family: var(--font);
    /* lesbar auch in kleinem Text (Gebrauchszeile unter einem neuen Wort): mindestens 11 px bei normaler Schriftgröße */
    font-size: max(0.52em, 0.6875rem);
    color: var(--muted);
    letter-spacing: 0;
    /* kleiner Abstand, damit die Silben benachbarter Zeichen nicht zusammenlaufen */
    padding: 0 0.12em;
  }
</style>
