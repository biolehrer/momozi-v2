<script lang="ts">
  // Deutscher Text mit eingestreuten chinesischen Wörtern: die chinesischen Stellen in der Pinselschrift der App.
  // Mit `pinyin` und `reader` steht Pinyin über jedem Zeichen (Ruby, wie überall in der App über den Zeichen); woher es
  // kommt, steht in lib/zh-text.ts. Ein Wort bleibt dann auf einer Zeile. Pinyin in Klammern hinter einer Stelle steht dann schon über den Zeichen und
  // entfällt. Stellen ohne eindeutiges Pinyin bleiben ohne (die Inhaltsprüfung meldet sie).
  import { numSyllableToMarked } from '../lib/pinyin'
  import { app } from '../lib/state.svelte'
  import { zhTextParts, type ZhReader } from '../lib/zh-text'

  let { text, reader, pinyin = false }: { text: string; reader?: ZhReader; pinyin?: boolean } = $props()

  const parts = $derived(zhTextParts(text, pinyin ? reader : undefined))
  const toneClass = (syl: string) => {
    if (!app.settings.toneColors) return undefined
    const t = syl.match(/([1-5])$/)?.[1]
    return t ? `tone${t}` : undefined
  }
</script>

{#each parts as p, i (i)}{#if p.kind === 'de'}{p.text}{:else if p.kind === 'zh'}<span class="zh-inline" lang="zh-Hans"
      >{#if p.words}{#each p.words as w, j (j)}{#if j}<wbr />{/if}<span class="w"
            >{#each w as c, k (k)}{#if c.syl}<ruby>{c.ch}<rt class={toneClass(c.syl)}>{numSyllableToMarked(c.syl)}</rt></ruby
                >{:else}{c.ch}{/if}{/each}</span
          >{/each}{:else}{p.text}{/if}</span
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
  rt {
    font-family: var(--font);
    font-size: 0.52em;
    color: var(--muted);
    letter-spacing: 0;
    /* kleiner Abstand, damit die Silben benachbarter Zeichen nicht zusammenlaufen */
    padding: 0 0.12em;
  }
</style>
