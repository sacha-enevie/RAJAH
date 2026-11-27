import { get, set, del } from 'idb-keyval'
import type { Sealed } from './crypto'
import type { ProfileId, SharedSpace } from './types'

// IndexedDB : données persistantes même après fermeture de l'app.
// - rajah:vault:<id> : toutes les données personnelles, chiffrées (AES-GCM)
// - rajah:shared     : uniquement ce que chacune a choisi de partager (non médical par défaut)

const VAULT = (id: ProfileId) => `rajah:vault:${id}`
const SHARED = 'rajah:shared'

export const emptyShared = (): SharedSpace => ({ snapshots: {}, cheers: [], familyDone: {}, registered: {} })

export async function loadShared(): Promise<SharedSpace> {
  try {
    return { ...emptyShared(), ...((await get(SHARED)) ?? {}) }
  } catch {
    return emptyShared()
  }
}
export const saveShared = (s: SharedSpace) => set(SHARED, s)

export const loadVault = (id: ProfileId) => get<Sealed>(VAULT(id))
export const saveVault = (id: ProfileId, s: Sealed) => set(VAULT(id), s)
export const deleteVault = (id: ProfileId) => del(VAULT(id))

/** Demande au navigateur de ne pas effacer les données (important sur iPhone) */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist()
  } catch {
    /* ignoré */
  }
}
