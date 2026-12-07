<script lang="ts">
  // Kopfzeile im Bereich „Pinyin“ (Etappen · Tabelle) und „Töne“ (Etappen · Übersicht, views/tones/ToneArea.svelte):
  // die gemeinsame Kopfzeile der Bereiche unter „Üben“ (components/AreaHeader.svelte). Ein Wechsel ersetzt den Eintrag
  // im Verlauf, damit „Zurück“ direkt zu „Üben“ führt.
  import AreaHeader from '../AreaHeader.svelte'
  import { route } from '../../lib/router.svelte'
  import { switchTab } from '../../lib/zeichen/slide'

  const PINYIN_TABS = [
    { path: '/pinyin', label: 'Etappen' },
    { path: '/pinyin/tabelle', label: 'Tabelle' },
  ] as const

  let { tabs = PINYIN_TABS, label = 'Pinyin' }: { tabs?: readonly { path: string; label: string }[]; label?: string } = $props()
</script>

<AreaHeader title={label} {tabs} onTab={(p) => switchTab(p, route.path)} />
