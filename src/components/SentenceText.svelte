<script lang="ts">
  // Ein Satz mit Pinyin über jedem Zeichen (Töne wie gesprochen, ohne 3.-Ton-Sandhi – lib/sentence.ts).
  // Antippen eines Wortes spielt nur dieses Wort; beim Abspielen des ganzen Satzes ist das gesprochene Wort markiert.
  // gap: dieses Wort ist eine Lücke (Lückenübung); fill füllt sie (nach der Antwort).
  // Außen ein span (als Flexbox), damit der Satz auch in einem Knopf stehen darf (Geschichte: Antippen zeigt die
  // Übersetzung); dann tappable={false}, sonst stünden Knöpfe im Knopf. Umbrochen wird zwischen Gruppen (wrapGroups):
  // Satzzeichen beginnen keine Zeile.
  import type { Sentence } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { audio, hasWordAudio, playKey } from '../lib/audio.svelte'
  import { numSyllableToMarked } from '../lib/pinyin'
  import { sentenceParts, wrapGroups } from '../lib/sentence'
  import { app } from '../lib/state.svelte'

  let {
    s,
    pinyin = true,
    size = 'md',
    tappable = true,
    gap = -1,
    fill = null,
    fillState = null,
  }: {
    s: Sentence
    pinyin?: boolean
    size?: 'sm' | 'md' | 'lg'
    tappable?: boolean
    gap?: number
    fill?: string | null
    fillState?: 'good' | 'bad' | null
  } = $props()

  const parts = $derived(sentenceParts(s, (k) => course.data?.words.get(k)))
  const groups = $derived(wrapGroups(parts))
  const playingThis = $derived(audio.playing === `s:${s.id}`)
  // Aufnahmen laden im Hintergrund: neu zeichnen, sobald der Index da ist
  const canTap = (key: string) => tappable && audio.ready && hasWordAudio(key)
  const toneClass = (syl: string) => {
    if (!app.settings.toneColors) return ''
    const t = syl.match(/([1-5])$/)?.[1]
    return t ? `tone${t}` : ''
  }
  const fillWord = $derived(fill ? course.data?.words.get(fill) : undefined)
</script>

{#snippet charsOf(chars: { ch: string; syl: string }[])}
  {#each chars as c, j (j)}<span class="ch"
      ><span class="py {toneClass(c.syl)}">{c.syl ? numSyllableToMarked(c.syl) : ' '}</span><span class="hz">{c.ch}</span></span
    >{/each}
{/snippet}

<span class="sentence {size}" class:pinyin lang="zh-Hans">
  {#each groups as g, gi (gi)}<span class="group">{#each g as p, i (i)}
    {#if p.kind === 'punct'}
      <span class="punct"><span class="py" aria-hidden="true">&nbsp;</span><span class="hz">{p.text}</span></span>
    {:else if p.index === gap && !fillWord}
      <span class="word gap" aria-label="Lücke">
        {#each p.chars as _c, j (j)}<span class="ch"><span class="py">&nbsp;</span><span class="hz">&#x3000;</span></span>{/each}
      </span>
    {:else}
      {@const chars =
        p.index === gap && fillWord ? [...fillWord.s].map((ch, j) => ({ ch, syl: fillWord.n.split(' ')[j] ?? '' })) : p.chars}
      {@const key = p.index === gap && fill ? fill : p.key}
      {@const cls = [
        'word',
        p.index === gap && 'filled',
        p.index === gap && fillState,
        playingThis && audio.activeWord === p.index && 'active',
        audio.playing === key && 'speaking',
      ]}
      {#if canTap(key)}
        <button class={cls} onclick={() => playKey(key)}>{@render charsOf(chars)}</button>
      {:else}
        <span class={cls}>{@render charsOf(chars)}</span>
      {/if}
    {/if}
  {/each}</span>{/each}
</span>

<style>
  .sentence {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: center;
    row-gap: 6px;
    line-height: 1.1;
  }
  .group {
    display: inline-flex;
    align-items: flex-end;
  }
  .word,
  .punct {
    display: inline-flex;
    padding: 2px 3px;
    border-radius: 8px;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
  }
  button.word {
    cursor: pointer;
    touch-action: manipulation;
  }
  .ch,
  .punct {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
  }
  .py {
    font-size: 0.8rem;
    color: var(--muted);
    min-height: 1.1em;
    white-space: nowrap;
    font-family: var(--font);
  }
  .sentence:not(.pinyin) .py {
    display: none;
  }
  .hz {
    font-family: var(--font-zh);
    font-size: 1.9rem;
  }
  .sm .hz {
    font-size: 1.35rem;
  }
  .sm .py {
    font-size: 0.72rem;
  }
  .lg .hz {
    font-size: 2.5rem;
  }
  .lg .py {
    font-size: 0.95rem;
  }
  .punct .hz {
    padding: 0 1px;
  }
  .word.active,
  .word.speaking {
    background: var(--accent-soft);
  }
  .word.active .hz,
  .word.speaking .hz {
    color: var(--accent);
  }
  .gap .hz {
    border-bottom: 3px solid var(--accent);
  }
  .gap {
    padding-bottom: 4px;
  }
  .word.filled {
    border-bottom: 3px solid var(--line);
    border-radius: 8px 8px 0 0;
  }
  .word.filled.good,
  .word.good {
    color: var(--good);
    border-color: var(--good);
  }
  .word.filled.bad,
  .word.bad {
    color: var(--bad);
    border-color: var(--bad);
  }
  button.word:focus-visible {
    outline: 2px solid var(--accent);
  }
  @media (hover: hover) and (pointer: fine) {
    button.word:hover {
      background: var(--surface-2);
    }
  }
</style>
