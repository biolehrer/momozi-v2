<script lang="ts">
  // Aussprachehilfe mit Auszeichnung (lib/pinyin/sound-hint.ts): Pinyin in der Akzentfarbe wie der Laut am Zeilenanfang,
  // deutsche Vergleichswörter ohne Anführungszeichen, der gemeinte Laut darin mit Textmarker. So sieht man auf einen
  // Blick, was Pinyin ist, was Deutsch und welcher Teil des Worts gemeint ist.
  import { parseSoundHint } from '../lib/pinyin/sound-hint'

  let { text }: { text: string } = $props()
  const parts = $derived(parseSoundHint(text))
</script>

{#each parts as p, i (i)}{#if p.kind === 'text'}{p.text}{:else if p.kind === 'pinyin'}<span class="py" lang="zh-Latn"
      >{p.text}</span
    >{:else}<span class="word" lang="de"
      >{#each p.bits as b, j (j)}{#if b.mark}<mark>{b.text}</mark>{:else}{b.text}{/if}{/each}</span
    >{/if}{/each}

<style>
  .py {
    color: var(--accent);
    font-weight: 750;
  }
  .word {
    white-space: nowrap;
  }
  mark {
    color: inherit;
    font-weight: 750;
    background: var(--mark);
    border-bottom: 2px solid var(--hint);
    border-radius: 3px 3px 0 0;
    padding: 0 1px;
  }
</style>
