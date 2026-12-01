<script lang="ts">
  // Häkchen oder Kreuz in einer Antwortkarte nach der Antwort, damit richtig und falsch nicht nur an der Farbe hängen
  // (Grün und Rot sind auch Tonfarben, und nicht jeder unterscheidet sie). Lage und Farbe: .opt-mark in app.css.
  import Icon from '../Icon.svelte'

  let { mark }: { mark: 'good' | 'bad' | null } = $props()
</script>

{#if mark}
  <span class="opt-mark {mark}" aria-hidden="true"><Icon name={mark === 'good' ? 'check' : 'close'} size={14} stroke={3} /></span>
{/if}
