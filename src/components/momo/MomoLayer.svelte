<script lang="ts">
  // Momos Auftritt (Zustand: lib/momo/momo.svelte.ts): Der Bildschirm wird leicht unscharf, Momo springt von unten herein
  // und landet unten links, darüber seine Sprechblase. Beim Landen federn Ohren, Haarbüschel und Schwanz nach, bei
  // seinem ersten Hinweis winkt er, danach blinzelt er nur noch. Was er erklärt, bleibt scharf (Loch im Schleier mit
  // hellem Ring, lib/momo/spot.ts; je Seite, siehe measure). Ein Tipp irgendwo blättert weiter (lange Hinweise haben zwei Seiten) oder schließt,
  // ebenso Enter und Leertaste; Esc schließt. Solange er da ist, gehören Tasten und Tipps ihm, nicht der Übung darunter.
  // Mit „Bewegung reduzieren“ erscheint er ohne Sprung und Gesten (app.css schaltet Animationen ab).
  import { onMount, tick } from 'svelte'
  import Momo from './Momo.svelte'
  import { closeMomo, momo, nextMomo } from '../../lib/momo/momo.svelte'
  import { holeClip, spotRect, type Rect } from '../../lib/momo/spot'

  const open = $derived(momo.open)
  const page = $derived(open?.pages[open.page])
  const last = $derived(!open || open.page >= open.pages.length - 1)
  /** scharfer Bereich: Ring und clip-path des Schleiers */
  let spot = $state<{ ring: Rect; clip: string } | null>(null)
  let next = $state<HTMLButtonElement | null>(null)

  function measure() {
    const o = momo.open
    const el = o?.spot?.(o.page)
    const vw = window.innerWidth
    const vh = window.innerHeight
    const ring = el ? spotRect(el.getBoundingClientRect(), vw, vh) : null
    spot = ring ? { ring, clip: holeClip(vw, vh, ring) } : null
  }

  onMount(() => {
    const before = document.activeElement
    measure()
    // die Übung darunter kommt eben erst herein: ihre Lage noch zweimal nachmessen
    const timers = [setTimeout(measure, 160), setTimeout(measure, 420)]
    window.addEventListener('resize', measure)
    window.addEventListener('keydown', onkey, true)
    void tick().then(() => next?.focus({ preventScroll: true }))
    return () => {
      timers.forEach(clearTimeout)
      window.removeEventListener('resize', measure)
      window.removeEventListener('keydown', onkey, true)
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true })
    }
  })

  // neue Seite: Was scharf bleibt, kann sich ändern (Einstieg: auf der zweiten Seite der Tab „Üben“)
  let measuredPage = 0
  $effect(() => {
    const p = open?.page ?? 0
    if (p === measuredPage) return
    measuredPage = p
    measure()
  })

  /** Tasten gehören Momo: Enter und Leertaste blättern (auf dem Knopf über seinen Klick), Esc schließt, Tab bleibt hier */
  function onkey(e: KeyboardEvent) {
    e.stopImmediatePropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      closeMomo()
    } else if (e.key === 'Tab') {
      e.preventDefault()
      next?.focus({ preventScroll: true })
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target !== next) {
      e.preventDefault()
      if (!e.repeat) nextMomo()
    }
  }
</script>

{#if open && page}
  <div class="momo-layer" class:closing={momo.closing} class:wave={open.wave && open.page === 0} role="presentation" onclick={nextMomo}>
    <div class="veil" style:clip-path={spot?.clip}></div>
    {#if spot}
      <div class="ring" style:left="{spot.ring.x}px" style:top="{spot.ring.y}px" style:width="{spot.ring.w}px" style:height="{spot.ring.h}px"></div>
    {/if}
    <div class="col">
      <div class="bubble" role="dialog" aria-modal="true" aria-label="Hinweis von Momo">
        {#key open.page}
          <div class="b-body" class:swap={open.page > 0}>
            {#if page.title}<p class="b-title">{page.title}</p>{/if}
            <p class="b-text">{page.text}</p>
          </div>
        {/key}
        <div class="b-foot">
          <span class="b-dots" aria-hidden="true">
            {#if open.pages.length > 1}{#each open.pages as _, i (i)}<i class:on={i === open.page}></i>{/each}{/if}
          </span>
          <button
            class="b-next"
            bind:this={next}
            aria-label={last ? 'Hinweis schließen' : 'Weiter'}
            onclick={(e) => {
              e.stopPropagation()
              nextMomo()
            }}>{last ? 'Tippen zum Schließen' : 'Tippen für weiter'}</button
          >
        </div>
      </div>
      {#key page.pose}
        <div class="momo-box" class:hop={open.page > 0}><Momo pose={page.pose} /></div>
      {/key}
    </div>
  </div>
{/if}

<style>
  .momo-layer {
    position: fixed;
    inset: 0;
    z-index: 50;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    user-select: none;
    -webkit-user-select: none;
  }
  .veil {
    position: absolute;
    inset: 0;
    background: var(--momo-veil);
    -webkit-backdrop-filter: blur(6px) saturate(0.85);
    backdrop-filter: blur(6px) saturate(0.85);
    animation: veil-in 0.22s ease-out both;
  }
  .ring {
    position: absolute;
    border-radius: 16px;
    box-shadow:
      0 0 0 3px var(--momo-ring),
      0 10px 30px rgb(0 0 0 / 0.18);
    pointer-events: none;
    animation: veil-in 0.25s ease-out 0.1s both;
  }
  /* Spalte wie die Übungen; Momo unten links, die Sprechblase darüber */
  .col {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: min(100%, 560px);
    transform: translateX(-50%);
    pointer-events: none;
  }
  .momo-box {
    position: absolute;
    left: max(10px, var(--safe-left));
    bottom: calc(var(--safe-bottom) + 14px);
    width: 120px;
    height: 120px;
    transform-origin: 50% 100%;
    animation: m-jump 0.72s cubic-bezier(0.3, 0.7, 0.4, 1) both;
  }
  .momo-box.hop {
    animation: m-hop 0.42s cubic-bezier(0.3, 0.7, 0.4, 1) both;
  }
  .bubble {
    position: absolute;
    left: max(14px, var(--safe-left));
    right: max(14px, var(--safe-right));
    bottom: calc(var(--safe-bottom) + 140px);
    padding: 16px 18px 8px;
    border-radius: 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    box-shadow: var(--momo-shadow);
    color: var(--ink);
    transform-origin: 70px 100%;
    pointer-events: auto;
    animation: b-in 0.26s cubic-bezier(0.2, 0.9, 0.3, 1.15) 0.32s both;
  }
  /* Spitze der Sprechblase zu Momos Kopf */
  .bubble::after {
    content: '';
    position: absolute;
    left: 58px;
    bottom: -9px;
    width: 16px;
    height: 16px;
    background: var(--surface);
    border-right: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
    transform: rotate(45deg);
    border-bottom-right-radius: 4px;
  }
  /* sehr niedrige Bildschirme (Handy quer): der Text rollt, die Spitze bleibt zu sehen */
  .b-body {
    max-height: calc(100dvh - var(--safe-top) - var(--safe-bottom) - 220px);
    overflow-y: auto;
  }
  .b-title {
    margin: 0 0 6px;
    font-size: 1.06rem;
    font-weight: 750;
    line-height: 1.3;
  }
  .b-text {
    margin: 0;
    font-size: 0.97rem;
    line-height: 1.5;
    text-wrap: pretty;
  }
  .b-body.swap {
    animation: b-swap 0.22s ease-out;
  }
  .b-foot {
    margin-top: 6px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .b-dots {
    display: inline-flex;
    gap: 5px;
    align-items: center;
  }
  .b-dots i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--line);
  }
  .b-dots i.on {
    background: var(--muted);
  }
  .b-next {
    margin-right: -8px;
    padding: 8px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: var(--muted);
    font: inherit;
    font-size: 0.8rem;
    cursor: pointer;
  }
  .b-next:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 0;
  }

  /* Abgang */
  .closing .veil {
    animation: veil-out 0.2s ease-in 0.08s both;
  }
  .closing .ring {
    animation: veil-out 0.12s ease-in both;
  }
  .closing .bubble {
    animation: b-out 0.14s ease-in both;
  }
  .closing .momo-box {
    animation: m-jump-out 0.28s ease-in both;
  }

  /* kleine Gesten: beim Landen federn Ohren, Haarbüschel und Schwanz nach, beim ersten Hinweis winkt er */
  .momo-layer :global(.m2 :is(.ear-l, .ear-r, .tuft, .g-tail, .g-wave, .eyes)) {
    transform-box: view-box;
  }
  .momo-layer :global(.m2 .ear-l) {
    transform-origin: 34px 31px;
    animation: ear-l 0.75s ease-out 0.46s both;
  }
  .momo-layer :global(.m2 .ear-r) {
    transform-origin: 86px 31px;
    animation: ear-r 0.75s ease-out 0.46s both;
  }
  .momo-layer :global(.m2 .tuft) {
    transform-origin: 60px 17px;
    animation: tuft 0.8s ease-out 0.44s both;
  }
  .momo-layer :global(.m2 .g-tail) {
    transform-origin: 84px 106px;
    animation:
      tail-wag 1s ease-in-out 0.5s both,
      tail-idle 4.4s ease-in-out 1.6s infinite;
  }
  .momo-layer :global(.m2.pose-erklaert .g-tail) {
    transform-origin: 36px 106px;
  }
  .momo-layer :global(.m2 .g-wave) {
    transform-origin: 80px 80px;
  }
  .momo-layer.wave :global(.m2 .g-wave) {
    animation: wave 1.25s ease-in-out 0.72s both;
  }
  .momo-layer :global(.m2:is(.pose-sitzt, .pose-erklaert) .eyes) {
    transform-origin: 60px 52px;
    animation: blink 4.2s 1.6s infinite;
  }

  @keyframes veil-in {
    from {
      opacity: 0;
    }
  }
  @keyframes veil-out {
    to {
      opacity: 0;
    }
  }
  @keyframes m-jump {
    0% {
      transform: translateY(150%) scale(0.92, 1.08);
    }
    52% {
      transform: translateY(-12%) scale(0.96, 1.05);
    }
    72% {
      transform: translateY(0) scale(1.08, 0.92);
    }
    86% {
      transform: translateY(-3%) scale(0.98, 1.02);
    }
    100% {
      transform: none;
    }
  }
  @keyframes m-hop {
    40% {
      transform: translateY(-9%) scale(0.97, 1.04);
    }
    70% {
      transform: translateY(0) scale(1.05, 0.95);
    }
  }
  @keyframes m-jump-out {
    to {
      transform: translateY(150%);
    }
  }
  @keyframes b-in {
    from {
      opacity: 0;
      transform: translateY(10px) scale(0.92);
    }
  }
  @keyframes b-out {
    to {
      opacity: 0;
      transform: translateY(6px) scale(0.97);
    }
  }
  @keyframes b-swap {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
  @keyframes ear-l {
    30% {
      transform: rotate(-14deg);
    }
    60% {
      transform: rotate(6deg);
    }
    82% {
      transform: rotate(-2deg);
    }
  }
  @keyframes ear-r {
    30% {
      transform: rotate(14deg);
    }
    60% {
      transform: rotate(-6deg);
    }
    82% {
      transform: rotate(2deg);
    }
  }
  @keyframes tuft {
    25% {
      transform: rotate(-24deg);
    }
    55% {
      transform: rotate(13deg);
    }
    80% {
      transform: rotate(-4deg);
    }
  }
  @keyframes tail-wag {
    22% {
      transform: rotate(9deg);
    }
    46% {
      transform: rotate(-6deg);
    }
    70% {
      transform: rotate(3deg);
    }
  }
  @keyframes tail-idle {
    50% {
      transform: rotate(2.5deg);
    }
  }
  @keyframes wave {
    15% {
      transform: rotate(-16deg);
    }
    35% {
      transform: rotate(7deg);
    }
    55% {
      transform: rotate(-16deg);
    }
    75% {
      transform: rotate(5deg);
    }
  }
  @keyframes blink {
    0%,
    94%,
    100% {
      transform: none;
    }
    96.5% {
      transform: scaleY(0.12);
    }
  }
</style>
