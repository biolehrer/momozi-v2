<script lang="ts">
  // Bild für die Bildteile des Abschlusstests (content/pictures.json, lib/exam.ts): ein bis drei Bildzeichen aus Noto
  // Emoji (public/pictures/<name>.svg, © Google, Apache 2.0) nebeneinander, mittig in der Fläche des Elternelements. Für
  // Bildschirmleser die deutsche Beschreibung (nennt kein Chinesisch, verrät also keine Lösung).
  import { course } from '../lib/course.svelte'

  let { id }: { id: string } = $props()
  const picture = $derived(course.data?.pictures.get(id))
</script>

<span class="picture" role="img" aria-label={picture?.de ?? ''} style:--n={picture?.show.length ?? 1}>
  {#each picture?.show ?? [] as name, i (i)}
    <img src="pictures/{name}.svg" alt="" draggable="false" decoding="async" />
  {/each}
</span>

<style>
  .picture {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4%;
    width: 100%;
    aspect-ratio: 4 / 3;
    pointer-events: none;
    user-select: none;
  }
  .picture img {
    display: block;
    width: min(calc(90% / var(--n)), 62%);
    height: auto;
  }
</style>
