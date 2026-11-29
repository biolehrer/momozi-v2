<script lang="ts">
  // Symbol aus lib/icons.ts
  import { ICONS, type IconName } from '../lib/icons'

  let { name, size = 24, stroke = 2 }: { name: IconName; size?: number; stroke?: number } = $props()
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={stroke}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d={ICONS[name]} />
</svg>
