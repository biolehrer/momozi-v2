<script lang="ts">
  // Pinyin eines Wortes wie gesprochen, Erhua angehängt („nǎr“). Silben, die anders klingen als im Wörterbuch (你好 ní,
  // 不客气 bú), stehen in Bernstein (lib/pinyin/tone-shift.ts); `s` (die Zeichen) braucht es, um 不 und 一 zu erkennen.
  // tip: Antippen zeigt die Grundform in einem kleinen Fenster (nur außerhalb von Knöpfen; in einer Antwort zum
  // Antippen bleibt es bei der Farbe). Das Pinyin bleibt sonst in der Farbe seiner Umgebung; „Töne farbig“ färbt die
  // Zeichen (Hanzi.svelte), nicht das Pinyin. dict: die Grundform wie im Wörterbuch (chǎnpǐn statt chánpǐn), für
  // Wortlisten, in denen man nachschlägt; die gesprochene Form steht in Übungen und Sätzen.
  import { isErhua, numSyllableToMarked } from '../lib/pinyin/pinyin'
  import { marked, wordSyllables } from '../lib/pinyin/tone-shift'
  import { showToneTip, tipLines } from '../lib/pinyin/tone-tip.svelte'

  let { n, s = '', tip = false, dict = false }: { n: string; s?: string; tip?: boolean; dict?: boolean } = $props()

  const syls = $derived(
    n ? wordSyllables(s, n).map((x, i) => ({ ...(dict ? { syl: x.base ?? x.syl } : x), ch: [...s][i] ?? '' })) : [],
  )
  /** Silben zum Anzeigen: Erhua an der Silbe davor, Apostroph vor a, o, e mitten im Wort (wie joinSyllables) */
  const pieces = $derived.by(() => {
    const out: { text: string; shift: boolean }[] = []
    for (const x of syls) {
      if (isErhua(x.syl) && out.length) out[out.length - 1].text += 'r'
      else {
        const m = numSyllableToMarked(x.syl)
        out.push({ text: out.length && /^[aoe]/i.test(m.normalize('NFD')) ? '’' + m : m, shift: marked(x) })
      }
    }
    return out
  })
  const lines = $derived(tipLines(syls))
</script>

{#snippet text()}{#each pieces as p, i (i)}{#if p.shift}<span class="shift">{p.text}</span>{:else}{p.text}{/if}{/each}{/snippet}

{#if tip && lines.length}<button
    type="button"
    class="py-tip"
    title="Grundform zeigen"
    onclick={(e) => showToneTip(e.currentTarget, lines)}>{@render text()}</button
  >{:else}{@render text()}{/if}

<style>
  .shift {
    color: var(--shift);
    font-weight: 600;
  }
  .py-tip {
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    touch-action: manipulation;
  }
</style>
