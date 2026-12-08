<script lang="ts">
  // QR-Code mit der Kamera lesen, in einem Fenster. Wo der Browser QR-Codes selbst erkennt (BarcodeDetector, etwa
  // Chrome unter Android), nimmt er das; sonst (Safari, iPad) liest jsQR die Bilder, nachgeladen erst beim Scannen.
  // `accept` entscheidet, ob ein gelesener Text passt; passt er nicht, wird weitergescannt und ein Hinweis gezeigt.
  import { onDestroy, onMount } from 'svelte'
  import Popup from './Popup.svelte'

  let {
    title,
    hint,
    accept,
    onresult,
    onclose,
    fallback,
    onfallback,
  }: {
    title: string
    hint: string
    accept: (text: string) => boolean
    onresult: (text: string) => void
    onclose: () => void
    /** Ausweg ohne Kamera, etwa „Code abtippen“ */
    fallback?: string
    onfallback?: () => void
  } = $props()

  let video = $state<HTMLVideoElement>()
  let error = $state('')
  let wrong = $state(false)
  let stream: MediaStream | null = null
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined

  type Detect = (source: HTMLVideoElement) => Promise<string | null>

  async function detector(): Promise<Detect> {
    const BD = (globalThis as { BarcodeDetector?: any }).BarcodeDetector
    if (BD) {
      try {
        const formats: string[] = await BD.getSupportedFormats()
        if (formats.includes('qr_code')) {
          const d = new BD({ formats: ['qr_code'] })
          return async (v) => {
            const codes: { rawValue: string }[] = await d.detect(v)
            return codes[0]?.rawValue ?? null
          }
        }
      } catch {
        /* weiter mit jsQR */
      }
    }
    const jsQR = (await import('jsqr')).default
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    return async (v) => {
      const w = v.videoWidth
      const h = v.videoHeight
      if (!w || !h) return null
      const scale = Math.min(1, 720 / Math.max(w, h))
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
      return jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })?.data ?? null
    }
  }

  function stop() {
    stopped = true
    clearTimeout(timer)
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
  }

  onMount(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      error = 'Dieser Browser lässt die App nicht an die Kamera.'
      return
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
    } catch (e) {
      error =
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? 'Die App darf die Kamera nicht benutzen. Du kannst es in den Einstellungen des Geräts erlauben.'
          : 'Die Kamera ließ sich nicht starten.'
      return
    }
    if (stopped || !video) return stop()
    video.srcObject = stream
    await video.play().catch(() => {})
    const detect = await detector()
    const scan = async () => {
      if (stopped || !video) return
      try {
        const text = await detect(video)
        if (text) {
          if (accept(text)) {
            stop()
            onresult(text)
            return
          }
          wrong = true
        }
      } catch {
        /* einzelnes Bild nicht lesbar */
      }
      timer = setTimeout(scan, 200)
    }
    void scan()
  })
  onDestroy(stop)
</script>

<Popup {title} {onclose}>
  {#if error}
    <p class="bad">{error}</p>
  {:else}
    <div class="frame">
      <!-- svelte-ignore a11y_media_has_caption -->
      <video bind:this={video} playsinline muted></video>
      <span class="aim" aria-hidden="true"></span>
    </div>
    <p class="muted small">{wrong ? 'Das ist kein Kopplungscode von Momozì. ' : ''}{hint}</p>
  {/if}
  {#if fallback && onfallback}
    <button class="link small" onclick={onfallback}>{fallback}</button>
  {/if}
</Popup>

<style>
  .frame {
    position: relative;
    aspect-ratio: 1;
    width: min(100%, 360px);
    margin: 0 auto;
    border-radius: 12px;
    overflow: hidden;
    background: #000;
  }
  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .aim {
    position: absolute;
    inset: 15%;
    border: 3px solid rgb(255 255 255 / 0.85);
    border-radius: 12px;
    box-shadow: 0 0 0 999px rgb(0 0 0 / 0.25);
  }
  p {
    margin: 12px 0 0;
    text-align: center;
  }
  .bad {
    color: var(--bad);
    text-align: left;
  }
  .link {
    display: block;
    margin: 12px auto 0;
    background: none;
    border: 0;
    padding: 4px 8px;
    color: var(--muted);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
</style>
