// Kopplungscode und Verschlüsselung für den automatischen Abgleich (auto.svelte.ts).
//
// Der Kopplungscode (20 Zeichen, gut 100 Bit Zufall) ist das einzige Geheimnis der Kopplung: Aus ihm folgen die Kennung
// des Fachs beim Dienst und der Schlüssel. Der Dienst bekommt nur die Kennung zu sehen (ein Hash, aus dem sich der Code
// nicht zurückrechnen lässt) und den verschlüsselten Block: gepackt (gzip), dann AES-GCM mit zufälligem IV.

/** Zeichen des Codes (Crockford-Base32: ohne I, L, O, U, die man verwechselt) */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const CODE_LENGTH = 20
/** Formatkennung am Anfang jedes Blocks */
const FORMAT = 1

/** neuer Kopplungscode, etwa „7K3Q-M9XF-2D8R-W4TB-H6PZ“ */
export function newPairCode(
  random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n)),
): string {
  const bytes = random(CODE_LENGTH)
  return formatCode(Array.from(bytes, (b) => ALPHABET[b & 31]).join(''))
}

/** eingetippten Code vereinheitlichen: Groß, ohne Trenner, O → 0, I/L → 1; ungültig: null */
export function normalizeCode(input: string): string | null {
  const s = input
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
  if (s.length !== CODE_LENGTH || [...s].some((c) => !ALPHABET.includes(c))) return null
  return s
}

/** in Vierergruppen mit Bindestrich */
export function formatCode(code: string): string {
  return (code.match(/.{1,4}/g) ?? []).join('-')
}

const enc = new TextEncoder()

function hex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Kennung des Fachs beim Dienst (32 Hex-Zeichen) */
export async function slotId(code: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(`momozi2-sync|fach|${code}`))).slice(0, 32)
}

/** Schlüssel aus dem Code (HKDF-SHA-256 → AES-GCM 256) */
export async function pairKey(code: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'HKDF', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: enc.encode('momozi2-sync'),
      info: enc.encode('lernstand'),
    },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream))
  return new Uint8Array(await out.arrayBuffer())
}

export function toBase64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

export function fromBase64(b64: string): Uint8Array {
  const s = atob(b64)
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

/** Text packen und verschlüsseln → Base64 */
export async function sealText(text: string, key: CryptoKey): Promise<string> {
  const packed = await pipe(enc.encode(text), new CompressionStream('gzip'))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, packed as BufferSource))
  const out = new Uint8Array(1 + iv.length + ct.length)
  out[0] = FORMAT
  out.set(iv, 1)
  out.set(ct, 1 + iv.length)
  return toBase64(out)
}

/** Fehler beim Entschlüsseln: falscher Code oder beschädigter Block */
export class SealError extends Error {}

/** Base64 entschlüsseln und entpacken */
export async function openText(b64: string, key: CryptoKey): Promise<string> {
  let bytes: Uint8Array
  try {
    bytes = fromBase64(b64)
  } catch {
    throw new SealError('Block nicht lesbar')
  }
  if (bytes[0] !== FORMAT || bytes.length < 13 + 16) throw new SealError('unbekanntes Format')
  let packed: ArrayBuffer
  try {
    packed = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.subarray(1, 13) as BufferSource },
      key,
      bytes.subarray(13) as BufferSource,
    )
  } catch {
    throw new SealError('Schlüssel passt nicht')
  }
  return new TextDecoder().decode(await pipe(new Uint8Array(packed), new DecompressionStream('gzip')))
}
