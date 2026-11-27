import { useEffect } from 'react'
import { useApp } from '../store'
import { dkey, pad } from './dates'

/** Rappels pendant que l'app est ouverte (bannière + notification si autorisée).
 *  Pour des rappels même app fermée, l'écran Rappels propose un fichier calendrier (.ics). */
export function useReminders() {
  useEffect(() => {
    const fired = new Set<string>()
    const tick = () => {
      const { data, showToast } = useApp.getState()
      if (!data) return
      const now = new Date()
      const hm = `${pad(now.getHours())}:${pad(now.getMinutes())}`
      data.settings.reminders.forEach((r) => {
        const k = `${dkey()}-${r.id}`
        if (!r.enabled || !r.days.includes(now.getDay()) || r.time !== hm || fired.has(k)) return
        fired.add(k)
        showToast(r.label, '⏰')
        try {
          if ('Notification' in window && Notification.permission === 'granted') new Notification('Rajah', { body: r.label, icon: './icon-192.png' })
        } catch {
          /* notifications indisponibles */
        }
      })
    }
    const id = setInterval(tick, 20000)
    tick()
    return () => clearInterval(id)
  }, [])
}
