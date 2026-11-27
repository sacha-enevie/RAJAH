// Suivi du cycle : les règles sont notées jour par jour dans le calendrier,
// les périodes, la durée moyenne, les prévisions et les retards en sont déduits.
import { addDays, daysBetween, dkey, parseKey } from './dates'
import type { ProfileData } from './types'

export type Flow = 'spotting' | 'leger' | 'moyen' | 'abondant'
export const FLOWS: { id: Flow; label: string; emoji: string }[] = [
  { id: 'spotting', label: 'Spotting', emoji: '·' },
  { id: 'leger', label: 'Léger', emoji: '💧' },
  { id: 'moyen', label: 'Moyen', emoji: '💧💧' },
  { id: 'abondant', label: 'Abondant', emoji: '💧💧💧' },
]

/** Recalcule les périodes à partir des jours notés (le spotting seul ne compte pas comme des règles) */
export function rebuildPeriods(d: ProfileData) {
  const keys = Object.keys(d.days).filter((k) => d.days[k].period && d.days[k].period !== 'spotting').sort()
  const periods: { start: string; end?: string }[] = []
  for (const k of keys) {
    const cur = periods.at(-1)
    if (cur && daysBetween(cur.end ?? cur.start, k) <= 2) cur.end = k
    else periods.push({ start: k, end: k })
  }
  d.periods = periods
}

/** Reprend les anciennes périodes (notées avant le calendrier) en jours de règles */
export function migratePeriods(d: ProfileData) {
  for (const p of d.periods) {
    const end = p.end ?? dkey(addDays(parseKey(p.start), 4))
    for (let k = p.start; k <= end && k <= dkey(); k = dkey(addDays(parseKey(k), 1))) {
      const day = (d.days[k] ??= { entries: [], water: 0 })
      day.period ??= 'moyen'
    }
  }
}

export interface CycleInfo {
  avg: number
  avgDuration: number
  last?: { start: string; end?: string }
  dayIn?: number
  next?: string
  ovulation?: string
  delay: number
  phase: string
  history: { start: string; length?: number; duration: number; diff?: number }[]
}

export function cycleInfo(p: ProfileData, today = dkey()): CycleInfo {
  const periods = [...p.periods].sort((a, b) => a.start.localeCompare(b.start))
  const lengths = periods.slice(1).map((x, i) => daysBetween(periods[i].start, x.start)).filter((n) => n >= 18 && n <= 60)
  const avg = lengths.length ? Math.round(lengths.slice(-6).reduce((a, b) => a + b, 0) / Math.min(6, lengths.length)) : 28
  const durations = periods.map((x) => daysBetween(x.start, x.end ?? x.start) + 1)
  const avgDuration = durations.length ? Math.round(durations.slice(-6).reduce((a, b) => a + b, 0) / Math.min(6, durations.length)) : 5
  const last = periods.at(-1)
  const next = last ? dkey(addDays(parseKey(last.start), avg)) : undefined
  const ovulation = next ? dkey(addDays(parseKey(next), -14)) : undefined
  const dayIn = last ? daysBetween(last.start, today) + 1 : undefined
  const delay = next && today > next ? daysBetween(next, today) : 0
  const phase = dayIn === undefined ? '' : dayIn <= avgDuration ? 'Règles' : delay > 0 ? 'Règles attendues' : dayIn < avg - 16 ? 'Phase folliculaire' : dayIn <= avg - 12 ? 'Période d’ovulation (estimée)' : 'Phase lutéale'
  const history = periods.map((x, i) => {
    const nextP = periods[i + 1]
    const length = nextP ? daysBetween(x.start, nextP.start) : undefined
    return { start: x.start, length, duration: durations[i], diff: length !== undefined && lengths.length > 1 ? length - avg : undefined }
  }).reverse()
  return { avg, avgDuration, last, dayIn, next, ovulation, delay, phase, history }
}
