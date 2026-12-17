<script lang="ts">
  /**
   * Angaben wie „4 Teile · 10 neue Wörter · je 5–7 Min.“: Umgebrochen wird nur zwischen zwei Angaben, nie mitten in
   * einer („0 von ⏎ 2560 XP“). Der Trennpunkt hängt links vor jeder Angabe; beginnt sie eine Zeile, schneidet der Rand
   * ihn ab, sodass keine Zeile mit „·“ beginnt und keine damit endet.
   */
  let { list }: { list: readonly string[] } = $props()
</script>

<span class="facts">{#each list as item, i (i)}{#if i}{' '}{/if}<span class="fact" class:sep={i > 0}>{item}</span>{/each}</span>

<style>
  .facts {
    display: block;
    margin-left: -0.6em;
    clip-path: inset(-1em -1em -1em 0.6em);
  }
  .fact {
    position: relative;
    margin-left: 0.6em;
    white-space: nowrap;
  }
  .sep::before {
    content: '·';
    position: absolute;
    left: -0.6em;
  }
</style>
