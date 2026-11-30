<script lang="ts">
  // App-Logo: dasselbe Bild wie das App-Symbol (public/icons/icon.svg): Momo, fröhlich, als Aufkleber auf Siegelrot,
  // mit kleinem Siegel 墨 (Figur aus lib/momo/figure.ts, das Zeichen in Pinselschrift aus dem früheren Symbol). Als
  // Bild, damit es überall gleich aussieht, unabhängig davon, welche chinesischen Schriften das Gerät hat.
  let { size = 44 }: { size?: number } = $props()

  const src = `${import.meta.env.BASE_URL}icons/icon.svg`
</script>

<img class="logo-img" {src} alt="" width={size} height={size} draggable="false" />

<style>
  .logo-img {
    display: block;
    flex-shrink: 0;
    user-select: none;
    -webkit-user-select: none;
    -webkit-user-drag: none;
  }
</style>
