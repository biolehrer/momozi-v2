<script lang="ts">
  // Hinweis statt eines gesperrten Schritts im Lernpfad (lib/path/access.ts), etwa nach einem Link oder Lesezeichen auf
  // eine spätere Lektion. Ein Knopf führt zurück in den Lernpfad.
  import Icon from '../components/Icon.svelte'
  import { course } from '../lib/course.svelte'
  import type { RouteTarget } from '../lib/path/access'
  import { go } from '../lib/router.svelte'

  let { target }: { target: RouteTarget } = $props()

  const NAMES: Record<string, string> = {
    neu: 'Diese Lektion',
    wiederholung: 'Diese Lektion',
    test: 'Dieser Test',
    training: 'Dieses Training',
    geschichte: 'Diese Geschichte',
    gespraech: 'Dieses Gespräch',
    podcast: 'Dieser Podcast',
    zeichen: 'Dieser Schritt',
  }
  const step = $derived(target.kind === 'step' ? course.data?.steps.find((s) => s.id === target.id) : undefined)
  const what = $derived(
    target.kind === 'mastery'
      ? 'Die Meisterprüfung dieser Rolle'
      : target.kind === 'unit'
        ? 'Das Training dieser Einheit'
        : (NAMES[step?.kind ?? 'neu'] ?? 'Dieser Schritt'),
  )
  const when = $derived(
    target.kind === 'mastery' ? 'Frei wird sie mit dem Test der Einheit.' : 'Frei wird es, sobald du im Lernpfad bis hierher gekommen bist.',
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
