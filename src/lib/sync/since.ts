// Wann zuletzt abgeglichen, in Worten für die Seite „Geräte abgleichen“
export function sinceText(at: number, now: number): string {
  const min = Math.floor((now - at) / 60_000)
  if (min < 1) return 'gerade eben'
  if (min < 60) return `vor ${min} Min.`
  const h = Math.floor(min / 60)
  if (h < 24) return `vor ${h} Std.`
  return (
    'am ' +
    new Date(at).toLocaleString('de-DE', {
      day: 'numeric',
      month: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  )
}
