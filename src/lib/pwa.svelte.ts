// Service Worker registrieren (Offline-Modus) und über neue Versionen informieren.
import { registerSW } from 'virtual:pwa-register'

export const pwa = $state({
  /** neue Version liegt bereit */
  needRefresh: false,
  /** App ist vollständig offline nutzbar */
  offlineReady: false,
})

let update: ((reload?: boolean) => Promise<void>) | null = null

export function initPwa() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return
  update = registerSW({
    immediate: true,
    onNeedRefresh() {
      pwa.needRefresh = true
    },
    onOfflineReady() {
      pwa.offlineReady = true
    },
    onRegisteredSW(_url, reg) {
      if (!reg) return
      // bei längerer Nutzung stündlich nach Updates schauen, dazu jedes Mal, wenn die App wieder in den Vordergrund
      // kommt: Am Handy läuft eine installierte App oft tagelang aus dem Hintergrund weiter, ohne neu zu laden
      // (höchstens einmal pro Minute)
      let last = Date.now()
      const check = () => {
        last = Date.now()
        reg.update().catch(() => {})
      }
      setInterval(check, 60 * 60 * 1000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && Date.now() - last > 60 * 1000) check()
      })
    },
  })
}

export async function applyUpdate() {
  pwa.needRefresh = false
  await update?.(true)
}

export function serviceWorkerActive(): boolean {
  return !!navigator.serviceWorker?.controller
}
