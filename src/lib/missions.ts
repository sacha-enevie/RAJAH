// Les 3 missions du jour, choisies selon l'objectif principal.
// Elles se cochent toutes seules à partir de ce qui est noté : rien à valider à la main.
import { needs, totals } from './nutrition'
import { dkey } from './dates'
import type { DayLog, GoalId, MealType, ProfileData } from './types'
import { GOALS } from '../screens/Onboarding'

export interface Mission {
  id: string
  emoji: string
  label: string
  value: number
  target: number
  done: boolean
  /** ce qu'il faut faire pour avancer */
  action?: 'meal' | 'water' | 'checkin' | 'feel' | 'challenge'
}

export function mainGoal(p: ProfileData): GoalId {
  if (p.settings.recovery.enabled) return 'recuperation'
  return p.answers.goals[0] ?? 'alimentation'
}

export const goalLabel = (g: GoalId) => GOALS.find((x) => x.id === g)?.label ?? '🥗 Mieux manger'

const m = (id: string, emoji: string, label: string, value: number, target: number, action?: Mission['action']): Mission => ({
  id, emoji, label, value: Math.min(value, target), target, done: value >= target, action,
})

export function missions(p: ProfileData, day: DayLog | undefined = p.days[dkey()]): Mission[] {
  const entries = day?.entries ?? []
  const meals = new Set(entries.map((e) => e.meal)).size
  const has = (meal: MealType) => entries.some((e) => e.meal === meal)
  const fv = entries.filter((e) => e.colors?.length).length
  const { targets } = needs(p)
  const t = totals(entries).values
  const pct = (k: 'prot' | 'fibres') => (targets[k] ? Math.round(((t[k] ?? 0) / targets[k]!) * 100) : 0)
  const goal = p.settings.waterGoal
  const glasses = Math.round(goal / 250)
  const water = m('water', '💧', `Boire ${glasses} verres d’eau`, Math.floor((day?.water ?? 0) / 250), glasses, 'water')
  const feel = (day?.mealSymptoms?.length ?? 0) + (day?.symptoms ? 1 : 0)

  switch (mainGoal(p)) {
    case 'energie':
      return [m('breakfast', '🥐', 'Prendre un petit-déjeuner', has('petitdej') ? 1 : 0, 1, 'meal'), m('prot', '💪', 'Des protéines à chaque repas', pct('prot'), 70, 'meal'), water]
    case 'digestion':
      return [
        m('feel', '🫶', 'Noter ton ressenti après un repas', feel, 1, 'feel'),
        p.settings.recovery.lowFiberPhase ? m('meals', '🍽️', 'Noter 3 repas', meals, 3, 'meal') : m('fibres', '🌾', 'Des fibres, en douceur', pct('fibres'), 60, 'meal'),
        water,
      ]
    case 'recuperation':
      return [m('small', '🥣', 'Faire 3 petites prises dans la journée', meals, 3, 'meal'), m('feel', '🫶', 'Noter comment tu te sens', feel, 1, 'feel'), water]
    case 'sommeil':
      return [m('sleep', '😴', 'Noter ta nuit', day?.sleep !== undefined ? 1 : 0, 1, 'checkin'), m('dinner', '🍲', 'Noter ton dîner', has('diner') ? 1 : 0, 1, 'meal'), water]
    case 'serenite':
      return [m('mood', '🌤️', 'Ta météo intérieure', day?.mood !== undefined ? 1 : 0, 1, 'checkin'), m('meals', '🍽️', 'Noter 2 repas pris au calme', meals, 2, 'meal'), m('challenge', '🎯', 'Le défi du jour', day?.challengeDone ? 1 : 0, 1, 'challenge')]
    case 'activite':
      return [m('move', '🚶‍♀️', 'Bouger 30 minutes', day?.activity ?? 0, 30, 'checkin'), m('prot', '💪', 'Des protéines à chaque repas', pct('prot'), 70, 'meal'), water]
    default:
      // mieux manger, maintien, perte progressive, prise de poids : on ajoute du bon, on ne retire rien
      return [m('meals', '🍽️', 'Noter 3 repas', meals, 3, 'meal'), m('fv', '🥕', '5 fruits ou légumes', fv, 5, 'meal'), water]
  }
}

/** Le repas du moment, selon l'heure */
export function mealNow(d = new Date()): MealType {
  const h = d.getHours() + d.getMinutes() / 60
  return h < 10.5 ? 'petitdej' : h < 15 ? 'dejeuner' : h < 18 ? 'collation' : 'diner'
}
