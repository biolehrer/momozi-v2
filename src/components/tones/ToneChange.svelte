<script lang="ts">
  // Bild einer Tonänderung (Etappen unter „Töne“, content/toene.json rules[].changes): links die Töne im Wörterbuch,
  // rechts die gesprochenen, je Silbe eine kleine Tonkurve. Ein 3. Ton, auf den noch eine Silbe folgt, ist gesprochen
  // der halbe 3. Ton (tief, ohne Anstieg), wie bei den Tonpaaren.
  import Icon from '../Icon.svelte'
  import ToneContour from './ToneContour.svelte'
  import type { ToneNumber } from '../../lib/tones/tones'

  let { from, to }: { from: ToneNumber[]; to: ToneNumber[] } = $props()
  const label = (ts: ToneNumber[]) => ts.map((t) => (t === 5 ? 'leicht' : t)).join(' + ')
</script>

<div class="change" role="img" aria-label="Im Wörterbuch {label(from)}, gesprochen {label(to)}">
  <div class="side">
    <span class="tones">{#each from as t, i (i)}<ToneContour tone={t} size={40} />{/each}</span>
    <span class="cap">Wörterbuch {label(from)}</span>
  </div>
  <span class="arrow" aria-hidden="true"><Icon name="chevron" size={20} /></span>
  <div class="side">
    <span class="tones">{#each to as t, i (i)}<ToneContour tone={t} size={40} half={t === 3 && i < to.length - 1} />{/each}</span>
    <span class="cap strong">gesprochen {label(to)}</span>
  </div>
</div>

<style>
  .change {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 10px 8px;
    border-radius: 12px;
    background: var(--surface-2);
  }
  .side {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .tones {
    display: inline-flex;
    gap: 2px;
  }
  .cap {
    font-size: 0.8rem;
    color: var(--muted);
    white-space: nowrap;
  }
  .strong {
    color: var(--ink);
    font-weight: 650;
  }
  .arrow {
    color: var(--muted);
    display: inline-flex;
  }
</style>
