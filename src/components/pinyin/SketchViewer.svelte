<script lang="ts">
  // Fenster der Mundskizzen: zeigt genau das angetippte Bild groß, darunter den Satz der Skizze. Zu den anderen Bildern
  // der Etappe kommt man mit Wischen nach links oder rechts, mit den kleinen Pfeilen oder den Pfeiltasten.
  // Wunsch des Nutzers vom 7.12.2026: alle Bilder untereinander wirkten „wie eine billige Notiz“.
  import Popup from '../Popup.svelte'
  import SoundHint from '../SoundHint.svelte'
  import Icon from '../Icon.svelte'
  import { swipeStep, type SketchSlide } from '../../lib/pinyin/pinyin-course'
  import { plainSoundHint } from '../../lib/pinyin/sound-hint'

  let { slides, start = 0, onclose }: { slides: readonly SketchSlide[]; start?: number; onclose: () => void } = $props()

  // svelte-ignore state_referenced_locally
  let index = $state(Math.min(Math.max(start, 0), Math.max(slides.length - 1, 0)))
  const slide = $derived(slides[index])
  /** wie weit der Finger gerade zieht (px), damit das Bild mitgeht */
  let dx = $state(0)
  let touch: { x: number; y: number } | null = null

  function go(d: number) {
    index = Math.min(Math.max(index + d, 0), slides.length - 1)
  }
  function onkey(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft') go(-1)
    else if (e.key === 'ArrowRight') go(1)
  }
  function tstart(e: TouchEvent) {
    if (slides.length < 2 || e.touches.length !== 1) return
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
  function tmove(e: TouchEvent) {
    if (!touch) return
    const mx = e.touches[0].clientX - touch.x
    const my = e.touches[0].clientY - touch.y
    // am Anfang und Ende gibt das Bild nur ein Stück nach
    const edge = (mx > 0 && index === 0) || (mx < 0 && index === slides.length - 1)
    if (Math.abs(mx) > Math.abs(my)) dx = edge ? mx / 4 : mx
  }
  function tend(e: TouchEvent) {
    if (!touch) return
    const t = e.changedTouches[0]
    go(swipeStep(t.clientX - touch.x, t.clientY - touch.y))
    touch = null
    dx = 0
  }
</script>

<svelte:window onkeydown={onkey} />

{#if slide}
  <Popup title={plainSoundHint(slide.sketch.title)} {onclose}>
    <div class="viewer">
      <div
        class="stage"
        ontouchstart={tstart}
        ontouchmove={tmove}
        ontouchend={tend}
        ontouchcancel={() => ((touch = null), (dx = 0))}
        role="group"
        aria-roledescription="Bilder zum Blättern"
        aria-label="Bild {index + 1} von {slides.length}"
      >
        {#key slide.url}
          <img
            src={slide.url}
            alt="Skizze: {plainSoundHint(slide.sketch.text)}"
            style:transform={dx ? `translateX(${dx}px)` : undefined}
            class:dragging={!!dx}
            draggable="false"
          />
        {/key}
        {#if slides.length > 1}
          <button class="arrow prev" onclick={() => go(-1)} disabled={index === 0} aria-label="Voriges Bild">
            <Icon name="chevron" size={18} stroke={2.6} />
          </button>
          <button class="arrow next" onclick={() => go(1)} disabled={index === slides.length - 1} aria-label="Nächstes Bild">
            <Icon name="chevron" size={18} stroke={2.6} />
          </button>
        {/if}
      </div>
      {#if slides.length > 1}
        <div class="dots" aria-hidden="true">
          {#each slides as s, i (s.url)}<span class:on={i === index}></span>{/each}
        </div>
      {/if}
      <p class="caption"><SoundHint text={slide.sketch.text} /></p>
      {#if slide.panel}
        <!-- Rückmeldung des Nutzers vom 6.12.2026: klar machen, dass der Hauch nur den Anlaut betrifft -->
        <p class="air muted small">
          Ein Pfeil: wenig Luft. Drei Pfeile: kräftiger Hauch. Der Hauch kommt nur am Anfang, wenn sich die Zunge löst. Danach
          strömt beim Vokal ganz normal Luft weiter.
        </p>
      {/if}
    </div>
  </Popup>
{/if}

<style>
  .viewer {
    margin: 0;
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .stage {
    position: relative;
    display: flex;
    justify-content: center;
    overflow: hidden;
    border-radius: 16px;
    background: #fffdf8;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
  }
  .stage img {
    display: block;
    width: 100%;
    max-width: 420px;
    height: auto;
    max-height: min(58vh, 520px);
    object-fit: contain;
    transition: transform 0.18s ease-out;
    animation: fade 0.18s ease-out;
    -webkit-user-drag: none;
  }
  .stage img.dragging {
    transition: none;
  }
  @keyframes fade {
    from {
      opacity: 0.3;
    }
  }
  /* kleine Pfeile am Rand des Bilds */
  .arrow {
    position: absolute;
    top: 50%;
    width: 38px;
    height: 38px;
    margin-top: -19px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid rgba(60, 40, 30, 0.12);
    border-radius: 50%;
    background: rgba(255, 253, 248, 0.88);
    color: #3a2f2a;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
  }
  .arrow.prev {
    left: 8px;
  }
  .arrow.prev :global(svg) {
    transform: scaleX(-1);
  }
  .arrow.next {
    right: 8px;
  }
  .arrow:disabled {
    opacity: 0;
    pointer-events: none;
  }
  .arrow:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .dots {
    display: flex;
    justify-content: center;
    gap: 6px;
  }
  .dots span {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--line);
    transition: background 0.15s;
  }
  .dots span.on {
    background: var(--accent);
  }
  .caption {
    margin: 0;
    line-height: 1.5;
  }
  .air {
    margin: -4px 0 0;
    line-height: 1.45;
  }
  @media (prefers-reduced-motion: reduce) {
    .stage img {
      transition: none;
      animation: none;
    }
  }
</style>
