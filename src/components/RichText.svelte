<script lang="ts">
  // Deutscher Text mit eingestreuten chinesischen Wörtern: die chinesischen Stellen in der Pinselschrift der App
  let { text }: { text: string } = $props()
  const parts = $derived(text.split(/([\p{Script=Han}，。？！、：；…]+)/u).filter(Boolean))
  const isZh = (t: string) => /\p{Script=Han}/u.test(t)
</script>

{#each parts as p, i (i)}{#if isZh(p)}<span class="zh-inline" lang="zh-Hans">{p}</span>{:else}{p}{/if}{/each}

<style>
  .zh-inline {
    font-family: var(--font-zh);
    font-size: 1.15em;
  }
</style>
