// Service Worker registrieren (Offline-Modus) und über neue Versionen informieren.
import { registerSW } from 'virtual:pwa-register'

export const pwa = $state({
  /** neue Version liegt bereit */
  needRefresh: false,
  /** App ist vollständig offline nutzbar (erster Service Worker fertig installiert) */
  offlineReady: false,
  /** ein Service Worker steuert die Seite (beim Öffnen oder später per controllerchange) */
  controlled: typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller,
})

let update: ((reload?: boolean) => Promise<void>) | null = null

export function initPwa() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return
  navigator.serviceWorker.addEventListener('controllerchange', () => (pwa.controlled = !!navigator.serviceWorker.controller))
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

/**
 * Offline nutzbar: Ein Service Worker steuert die Seite, oder der erste hat sich gerade fertig installiert. Liest den
 * Zustand reaktiv, damit die Anzeige in den Optionen ohne Neuladen umspringt.
 */
export function serviceWorkerActive(): boolean {
  return pwa.controlled || pwa.offlineReady
}
