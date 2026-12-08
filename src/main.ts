import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'
import { initAudio } from './lib/audio/audio.svelte'
import { initPwa } from './lib/pwa.svelte'

// Offline-Modus (Service Worker) – nur im fertigen Build
initPwa()

// Aussprache: bei der ersten Berührung entsperren (nötig für automatisches Abspielen auf iOS)
initAudio()

const app = mount(App, { target: document.getElementById('app')! })

export default app
