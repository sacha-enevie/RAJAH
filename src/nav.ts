import { create } from 'zustand'
import { dkey } from './lib/dates'

export type Tab = 'today' | 'journal' | 'garden' | 'coach' | 'health'
export type MePage = 'menu' | 'progress' | 'weekly' | 'goals' | 'reminders' | 'share' | 'settings' | 'about' | 'sync' | 'profile' | 'menus' | 'courses' | 'frigo'

interface Nav {
  tab: Tab
  date: string // jour affiché dans le journal
  me?: MePage
  addFood?: { meal?: string; mode?: 'search' | 'scan' | 'text' | 'photo' }
  quiz?: boolean
  checkin?: boolean
  symptomFor?: string // repas pour le journal de ressentis
  go: (t: Tab) => void
  openMe: (p?: MePage) => void
  closeMe: () => void
  openAdd: (o?: Nav['addFood']) => void
  closeAdd: () => void
  set: (p: Partial<Nav>) => void
}

export const useNav = create<Nav>((set) => ({
  tab: 'today',
  date: dkey(),
  go: (tab) => {
    set({ tab })
    window.scrollTo({ top: 0 })
  },
  openMe: (me = 'menu') => set({ me }),
  closeMe: () => set({ me: undefined }),
  openAdd: (addFood = {}) => set({ addFood }),
  closeAdd: () => set({ addFood: undefined }),
  set: (p) => set(p),
}))
