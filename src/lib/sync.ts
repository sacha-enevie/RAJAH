// Synchronisation optionnelle entre les iPhone de Laurence et d'Elena via le petit serveur Rajah (dossier /server).
// Chiffrement de bout en bout : le serveur ne reçoit que des données chiffrées par une clé dérivée du mot de passe,
// sauf l'instantané « partagé » (ce que chacune a choisi de montrer à l'autre) et les encouragements.

import { b64, open, seal, unb64, type Sealed } from './crypto'
import type { Cheer, ProfileData, ProfileId, SharedSnapshot, SharedSpace, SyncConfig } from './types'

const enc = new TextEncoder()

async function deriveRaw(password: string, salt: string) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unb64(salt), iterations: 310_000, hash: 'SHA-256' }, base, 256)
  return b64(bits)
}
const importRaw = (raw: string) => crypto.subtle.importKey('raw', unb64(raw), 'AES-GCM', false, ['encrypt', 'decrypt'])

async function api<T>(cfg: { url: string; token?: string }, path: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const r = await fetch(cfg.url.replace(/\/$/, '') + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? `Erreur ${r.status}`)
  return r.json()
}

/** Création du compte (première fois) ou connexion (autre appareil). */
export async function connect(url: string, family: string, profile: ProfileId, password: string, invite: string, mode: 'register' | 'login') {
  const res = await api<{ token: string; salt: string }>({ url }, `/api/auth/${mode}`, { family, profile, password, invite })
  const keyB64 = await deriveRaw(password, res.salt)
  const cfg: SyncConfig = { url, family, token: res.token, keyB64, salt: res.salt }
  return cfg
}

export async function pushVault(cfg: SyncConfig, data: ProfileData) {
  const key = await importRaw(cfg.keyB64)
  const { sync: _s, ...rest } = data
  void _s
  const sealed = await seal(key, rest)
  await api(cfg, '/api/vault', { sealed, updatedAt: new Date().toISOString() }, 'PUT')
}

export async function pullVault(cfg: SyncConfig): Promise<ProfileData | undefined> {
  const res = await api<{ sealed?: Sealed }>(cfg, '/api/vault')
  if (!res.sealed) return undefined
  const key = await importRaw(cfg.keyB64)
  return open<ProfileData>(key, res.sealed)
}

export async function pushShared(cfg: SyncConfig, snapshot: SharedSnapshot, cheers: Cheer[]) {
  await api(cfg, '/api/shared', { snapshot, cheers }, 'PUT')
}

export async function pullShared(cfg: SyncConfig) {
  return api<{ snapshots: Partial<Record<ProfileId, SharedSnapshot>>; cheers: Cheer[] }>(cfg, '/api/shared')
}

let timer: number | undefined
export function syncAfterSave(data: ProfileData, shared: SharedSpace) {
  const cfg = data.sync
  if (!cfg || !navigator.onLine) return
  window.clearTimeout(timer)
  timer = window.setTimeout(async () => {
    try {
      await pushVault(cfg, data)
      const snap = shared.snapshots[data.id]
      if (snap) await pushShared(cfg, snap, shared.cheers.filter((c) => c.from === data.id))
    } catch (e) {
      console.warn('Synchronisation impossible', e)
    }
  }, 3000)
}

/** Fusionne les données partagées venues du serveur dans l'espace local */
export function mergeShared(local: SharedSpace, remote: { snapshots: Partial<Record<ProfileId, SharedSnapshot>>; cheers: Cheer[] }, me: ProfileId) {
  const s = structuredClone(local)
  for (const [id, snap] of Object.entries(remote.snapshots)) {
    if (id !== me && snap) s.snapshots[id as ProfileId] = snap
  }
  const ids = new Set(s.cheers.map((c) => c.id))
  remote.cheers.forEach((c) => !ids.has(c.id) && s.cheers.push(c))
  return s
}
