// Chiffrement local : PBKDF2 (SHA-256, 310 000 itérations) -> AES-GCM 256 bits.
// La clé n'est jamais stockée : elle est dérivée du code à chaque déverrouillage.

const enc = new TextEncoder()
const dec = new TextDecoder()
const ITERATIONS = 310_000

export const b64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
  return btoa(s)
}
export const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export const randomSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)))

export async function deriveKey(secret: string, salt: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: unb64(salt), iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export interface Sealed {
  iv: string
  data: string
}

export async function seal(key: CryptoKey, value: unknown): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value)))
  return { iv: b64(iv), data: b64(data) }
}

export async function open<T>(key: CryptoKey, sealed: Sealed): Promise<T> {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(sealed.iv) }, key, unb64(sealed.data))
  return JSON.parse(dec.decode(plain)) as T
}

/** Petite valeur témoin chiffrée pour vérifier un code sans stocker le code lui-même */
export async function makeCheck(key: CryptoKey) {
  return JSON.stringify(await seal(key, 'rajah-ok'))
}
export async function verifyCheck(key: CryptoKey, check: string) {
  try {
    return (await open<string>(key, JSON.parse(check))) === 'rajah-ok'
  } catch {
    return false
  }
}
