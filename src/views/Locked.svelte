<script lang="ts">
  // Hinweis statt eines gesperrten Schritts im Lernpfad (lib/path/access.ts), etwa nach einem Link oder Lesezeichen auf
  // eine spätere Lektion. Ein Knopf führt zurück in den Lernpfad.
  import Icon from '../components/Icon.svelte'
  import { course } from '../lib/course.svelte'
  import type { RouteTarget } from '../lib/path/access'
  import { go } from '../lib/router.svelte'

  let { target }: { target: RouteTarget } = $props()

  /** Name und Pronomen je Art („Diese Geschichte ist noch gesperrt. Frei wird sie, …“) */
  const NAMES: Record<string, [string, string]> = {
    neu: ['Diese Lektion', 'sie'],
    wiederholung: ['Dieser Test', 'er'],
    test: ['Dieser Abschlusstest', 'er'],
    training: ['Dieses Training', 'es'],
    geschichte: ['Diese Geschichte', 'sie'],
    gespraech: ['Dieses Gespräch', 'es'],
    podcast: ['Dieser Podcast', 'er'],
    zeichen: ['Dieser Schritt', 'er'],
    nachricht: ['Diese Nachricht', 'sie'],
    aushang: ['Dieser Aushang', 'er'],
    artikel: ['Dieser Zeitungsartikel', 'er'],
  }
  const step = $derived(target.kind === 'step' ? course.data?.steps.find((s) => s.id === target.id) : undefined)
  const name = $derived(
    target.kind === 'mastery'
      ? ['Die Meisterprüfung dieser Rolle', 'sie']
      : target.kind === 'unit'
        ? ['Das Training dieser Einheit', 'es']
        : step?.kind === 'test' && step.teil === 1
          ? ['Dieser Zwischentest', 'er']
          : (NAMES[(step?.kind === 'geschichte' && course.data?.texts.get(step.id)?.form) || (step?.kind ?? 'neu')] ?? ['Dieser Schritt', 'er']),
  )
  const what = $derived(name[0])
  const when = $derived(
    target.kind === 'mastery'
      ? 'Frei wird sie mit dem Test der Einheit.'
      : `Frei wird ${name[1]}, sobald du im Lernpfad bis hierher gekommen bist.`,
  )
</script>

<svelte:head><title>Noch gesperrt – Momozì 2</title></svelte:head>

<div class="page locked">
  <span class="lock" aria-hidden="true"><Icon name="lock" size={28} /></span>
  <p class="what">{what} ist noch gesperrt.</p>
  <p class="muted">{when}</p>
  <button class="btn primary" onclick={() => go('/', { replace: true })}>Zum Lernpfad</button>
</div>

<style>
  .locked {
    padding-top: 20vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    text-align: center;
  }
  .lock {
    color: var(--muted);
  }
  p {
    margin: 0;
  }
  .what {
    font-weight: 700;
  }
  .btn {
    margin-top: 8px;
  }
</style>
