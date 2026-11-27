import { create } from 'zustand'
import { deriveKey, makeCheck, open, randomSalt, seal, verifyCheck } from './lib/crypto'
import { dkey } from './lib/dates'
import { badgeById, badgeChecks, buildSnapshot, levelOf, XP } from './lib/game'
import { loadShared, loadVault, saveShared, saveVault, deleteVault, requestPersistence } from './lib/storage'
import type { DayLog, ProfileData, ProfileId, SharedSpace } from './lib/types'
import { syncAfterSave } from './lib/sync'
import { funLine } from './lib/fun'
import { cleanDemo } from './lib/demo'

export const PROFILES: { id: ProfileId; name: string; color: string; soft: string; emoji: string; test?: boolean }[] = [
  { id: 'laurence', name: 'Laurence', color: '#8FA98A', soft: '#E4ECDF', emoji: '🌻' },
  { id: 'elena', name: 'Elena', color: '#B4A3D6', soft: '#ECE6F6', emoji: '🌸' },
  // Sacha : profil normal depuis le 2026-11-27 (était un espace d'essai)
  { id: 'sacha', name: 'Sacha', color: '#D9A5AE', soft: '#F6E4E6', emoji: '🐾' },
]
export const profileMeta = (id: ProfileId) => PROFILES.find((p) => p.id === id)!
/** Profil d'essai : rien n'est partagé ni envoyé aux autres */
export const isTest = (id?: ProfileId) => !!id && !!profileMeta(id).test
/** La personne avec qui on partage le jardin commun */
export const partnerOf = (id: ProfileId): ProfileId => (id === 'laurence' ? 'elena' : 'laurence')

export const newDay = (): DayLog => ({ entries: [], water: 0 })

export function defaultProfile(id: ProfileId): ProfileData {
  const name = profileMeta(id).name
  return {
    version: 1,
    id,
    name,
    onboarded: false,
    createdAt: new Date().toISOString(),
    answers: { goals: [], habits: [], favorites: [], dislikes: [], allergies: [], intolerances: [], health: [] },
    settings: {
      showCalories: true,
      showWeight: true,
      cycleTracking: false,
      menopauseTracking: false,
      waterGoal: 1500,
      recovery: { enabled: false, doctorNotes: '', smallMeals: false, softTextures: false, lowFiberPhase: false, avoid: [] },
      reminders: [
        { id: 'r1', kind: 'eau', label: 'Un verre d’eau 💧', time: '10:30', days: [0, 1, 2, 3, 4, 5, 6], enabled: true },
        { id: 'r2', kind: 'eau', label: 'Un verre d’eau 💧', time: '15:30', days: [0, 1, 2, 3, 4, 5, 6], enabled: true },
        { id: 'r3', kind: 'repas', label: 'Noter mon déjeuner 🥗', time: '13:30', days: [0, 1, 2, 3, 4, 5, 6], enabled: false },
        { id: 'r4', kind: 'bienetre', label: 'Ma météo intérieure 🌤️', time: '20:30', days: [0, 1, 2, 3, 4, 5, 6], enabled: true },
      ],
      share: { garden: true, streak: true, hydration: true, mood: false, challenges: true, meals: false, weight: false, symptoms: false },
      autoLockMin: 5,
      rajahCoat: 'roux',
    },
    days: {},
    periods: [],
    xp: 0,
    badges: {},
    quizStats: { answered: 0, correct: 0, seen: [] },
    anecdotesRead: 0,
    streakFreezes: { week: '', used: 0 },
    chat: [],
    shopping: [],
    fridge: [],
    customFoods: [],
    favoritesFoods: [],
    recent: [],
  }
}

export interface Celebration {
  emoji: string
  title: string
  text?: string
  big?: boolean
}

type Phase = 'loading' | 'pick' | 'pin-create' | 'pin-enter' | 'onboarding' | 'app'

interface State {
  phase: Phase
  profileId?: ProfileId
  data?: ProfileData
  key?: CryptoKey
  salt?: string
  shared: SharedSpace
  toast?: { text: string; emoji?: string; id: number }
  celebration?: Celebration
  xpPop?: { amount: number; id: number }
  init: () => Promise<void>
  pick: (id: ProfileId) => void
  createPin: (pin: string) => Promise<void>
  unlock: (pin: string) => Promise<boolean>
  lock: () => void
  switchProfile: () => void
  update: (fn: (d: ProfileData) => void) => void
  updateDay: (fn: (d: DayLog, p: ProfileData) => void, key?: string) => void
  award: (eventKey: string, amount: number, dayKey?: string) => void
  updateShared: (fn: (s: SharedSpace) => void) => void
  showToast: (text: string, emoji?: string) => void
  celebrate: (c?: Celebration) => void
  changePin: (oldPin: string, newPin: string) => Promise<boolean>
  resetProfile: (pin: string) => Promise<boolean>
  importData: (d: ProfileData) => void
}

let saveTimer: number | undefined

export const useApp = create<State>((setState, get) => {
  const save = async () => {
      saveTimer = undefined
      const { data, key } = get()
      if (!data || !key) return
      await saveVault(data.id, await seal(key, data))
      // instantané partagé
      const shared = structuredClone(get().shared)
      if (!isTest(data.id)) shared.snapshots[data.id] = buildSnapshot(data)
      else delete shared.snapshots[data.id]
      setState({ shared })
      await saveShared(shared)
      syncAfterSave(data, shared)
  }
  const persist = () => {
    window.clearTimeout(saveTimer)
    saveTimer = window.setTimeout(save, 400)
  }
  // iPhone : quand on quitte l'appli, on enregistre tout de suite (sans attendre)
  const flush = () => {
    if (saveTimer === undefined) return
    window.clearTimeout(saveTimer)
    save()
  }
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())

  /** contrôle des nouveaux badges + passage de niveau */
  const postProcess = (before: ProfileData | undefined, d: ProfileData) => {
    const newBadges = badgeChecks(d)
    const now = new Date().toISOString()
    newBadges.forEach((b) => (d.badges[b] = now))
    const lvBefore = before ? levelOf(before.xp).level : 1
    const lvAfter = levelOf(d.xp).level
    if (lvAfter > lvBefore) {
      setTimeout(() => get().celebrate({ emoji: '🌳', title: `Niveau ${lvAfter} !`, text: funLine('levelup', d.id, 0.35) ?? 'Ton jardin grandit, Rajah ronronne de fierté.', big: true }), 300)
    } else if (newBadges.length) {
      const b = badgeById(newBadges[0])
      if (b) setTimeout(() => get().celebrate({ emoji: b.emoji, title: `Badge « ${b.name} »`, text: b.desc }), 300)
    }
  }

  return {
    phase: 'loading',
    shared: { snapshots: {}, cheers: [], familyDone: {}, registered: {} },

    init: async () => {
      const shared = await loadShared()
      setState({ shared, phase: 'pick' })
      requestPersistence()
    },

    pick: (id) => {
      const reg = get().shared.registered[id]
      setState({ profileId: id, phase: reg ? 'pin-enter' : 'pin-create' })
    },

    createPin: async (pin) => {
      const id = get().profileId!
      const salt = randomSalt()
      const key = await deriveKey(pin, salt)
      const shared = structuredClone(get().shared)
      shared.registered[id] = { salt, check: await makeCheck(key), createdAt: new Date().toISOString() }
      await saveShared(shared)
      const data = defaultProfile(id)
      await saveVault(id, await seal(key, data))
      setState({ shared, key, salt, data, phase: 'onboarding' })
    },

    unlock: async (pin) => {
      const id = get().profileId!
      const reg = get().shared.registered[id]
      if (!reg) return false
      const key = await deriveKey(pin, reg.salt)
      if (!(await verifyCheck(key, reg.check))) return false
      const sealed = await loadVault(id)
      let data = sealed ? await open<ProfileData>(key, sealed) : defaultProfile(id)
      data = { ...defaultProfile(id), ...data, settings: { ...defaultProfile(id).settings, ...data.settings } }
      // l'ancien espace d'essai devient un profil normal : on retire les données d'exemple
      if (id === 'sacha' && !data.demoCleaned) data = cleanDemo(structuredClone(data))
      setState({ key, salt: reg.salt, data, phase: data.onboarded ? 'app' : 'onboarding' })
      persist()
      return true
    },

    lock: () => (flush(), setState({ key: undefined, data: undefined, phase: 'pin-enter' })),
    switchProfile: () => (flush(), setState({ key: undefined, data: undefined, profileId: undefined, phase: 'pick' })),

    update: (fn) => {
      const before = get().data
      if (!before) return
      const d = structuredClone(before)
      fn(d)
      postProcess(before, d)
      setState({ data: d, phase: d.onboarded && get().phase === 'onboarding' ? 'app' : !d.onboarded && get().phase === 'app' ? 'onboarding' : get().phase })
      persist()
    },

    updateDay: (fn, key = dkey()) => {
      get().update((d) => {
        const day = d.days[key] ?? newDay()
        fn(day, d)
        d.days[key] = day
      })
    },

    award: (eventKey, amount, dayKey = dkey()) => {
      const data = get().data
      if (!data) return
      const day = data.days[dayKey]
      if (day?.xpEvents?.[eventKey]) return
      get().update((d) => {
        const dd = d.days[dayKey] ?? newDay()
        dd.xpEvents = { ...(dd.xpEvents ?? {}), [eventKey]: amount }
        d.days[dayKey] = dd
        d.xp += amount
      })
      setState({ xpPop: { amount, id: Date.now() } })
    },

    updateShared: (fn) => {
      const s = structuredClone(get().shared)
      fn(s)
      setState({ shared: s })
      saveShared(s)
      const d = get().data
      if (d) syncAfterSave(d, s)
    },

    showToast: (text, emoji) => {
      const id = Date.now()
      setState({ toast: { text, emoji, id } })
      setTimeout(() => get().toast?.id === id && setState({ toast: undefined }), 2800)
    },
    celebrate: (c) => setState({ celebration: c }),

    changePin: async (oldPin, newPin) => {
      const id = get().profileId!
      const reg = get().shared.registered[id]!
      const oldKey = await deriveKey(oldPin, reg.salt)
      if (!(await verifyCheck(oldKey, reg.check))) return false
      const salt = randomSalt()
      const key = await deriveKey(newPin, salt)
      const shared = structuredClone(get().shared)
      shared.registered[id] = { salt, check: await makeCheck(key), createdAt: reg.createdAt }
      await saveShared(shared)
      await saveVault(id, await seal(key, get().data))
      setState({ key, salt, shared })
      return true
    },

    resetProfile: async (pin) => {
      const id = get().profileId!
      const reg = get().shared.registered[id]!
      const key = await deriveKey(pin, reg.salt)
      if (!(await verifyCheck(key, reg.check))) return false
      await deleteVault(id)
      const shared = structuredClone(get().shared)
      delete shared.registered[id]
      delete shared.snapshots[id]
      await saveShared(shared)
      setState({ shared, key: undefined, data: undefined, profileId: undefined, phase: 'pick' })
      return true
    },

    importData: (d) => {
      setState({ data: { ...defaultProfile(d.id), ...d } })
      persist()
    },
  }
})

export { XP }
