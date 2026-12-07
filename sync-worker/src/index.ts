// Cloudflare-Seite des Abgleich-Dienstes: je Fach ein Durable Object (SQLite), das Anfragen der Reihe nach bearbeitet,
// damit „nur auf die erwartete Version schreiben“ (handleSlot) auch bei zwei Geräten gleichzeitig hält.
import { handle, handleSlot, type Slot } from './handle'

/** nur das, was hier gebraucht wird (statt der Typen aus @cloudflare/workers-types) */
interface DurableObjectState {
  storage: {
    get<T>(key: string): Promise<T | undefined>
    put(key: string, value: unknown): Promise<void>
    deleteAll(): Promise<void>
  }
}
interface DurableObjectNamespace {
  idFromName(name: string): unknown
  get(id: unknown): { fetch(req: Request): Promise<Response> }
}
interface Env {
  SYNC_PASSWORD?: string
  SLOTS: DurableObjectNamespace
}

export default {
  fetch(req: Request, env: Env): Promise<Response> {
    return handle(req, {
      password: env.SYNC_PASSWORD,
      slot: (id) => (r) => env.SLOTS.get(env.SLOTS.idFromName(id)).fetch(r),
    })
  },
}

export class SyncSlot {
  constructor(
    private state: DurableObjectState,
    _env: Env,
  ) {}

  fetch(req: Request): Promise<Response> {
    const storage = this.state.storage
    return handleSlot(req, {
      get: () => storage.get<Slot>('slot'),
      put: (slot) => storage.put('slot', slot),
      delete: () => storage.deleteAll(),
    })
  }
}
