// Données d'exemple pour l'espace d'essai de Sacha : 30 jours réalistes,
// pour voir les courbes, le jardin, les badges et le bilan sans attendre un mois.
import { FOODS } from '../data/foods'
import { addDays, dkey } from './dates'
import { foodToEntry } from './nutrition'
import { XP, badgeChecks } from './game'
import type { Entry, MealType, ProfileData } from './types'
import { rebuildPeriods } from './cycle'

const MENUS: Record<MealType, string[][]> = {
  petitdej: [
    ['Flocons d\'avoine', 'Lait demi-écrémé', 'Banane'],
    ['Pain complet', 'Beurre', 'Confiture', 'Yaourt nature'],
    ['Skyr', 'Myrtille', 'Amandes'],
    ['Pain au levain', 'Œuf', 'Kiwi'],
  ],
  dejeuner: [
    ['Blanc de poulet cuit', 'Riz complet cuit', 'Brocoli cuit'],
    ['Saumon cuit', 'Quinoa cuit', 'Courgette cuite'],
    ['Salade composée', 'Pain complet', 'Pomme'],
    ['Lentilles cuites', 'Carotte cuite', 'Fromage blanc 3%'],
    ['Taboulé', 'Dinde cuite', 'Tomate'],
  ],
  collation: [['Pomme', 'Amandes'], ['Yaourt grec', 'Fraise'], ['Chocolat noir 70%', 'Clémentine'], ['Houmous', 'Carotte']],
  diner: [
    ['Soupe de légumes', 'Pain complet', 'Comté'],
    ['Cabillaud cuit', 'Patate douce cuite', 'Haricots verts cuits'],
    ['Ratatouille', 'Semoule cuite', 'Œuf'],
    ['Velouté de potiron', 'Tofu nature', 'Riz blanc cuit'],
    ['Pâtes complètes cuites', 'Épinards cuits', 'Mozzarella'],
  ],
}

const byName = new Map(FOODS.map((f) => [f.name, f]))
const rnd = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

export function fillDemo(d: ProfileData) {
  const today = new Date()
  const baseWeight = d.answers.weight ?? 64
  for (let i = 29; i >= 1; i--) {
    const date = addDays(today, -i)
    const k = dkey(date)
    const r = (n: number) => rnd(i * 31 + n)
    const entries: Entry[] = []
    ;(Object.keys(MENUS) as MealType[]).forEach((meal, mi) => {
      if (meal === 'collation' && r(mi) < 0.4) return
      const menu = MENUS[meal][Math.floor(r(mi + 10) * MENUS[meal].length)]
      menu.forEach((name) => {
        const f = byName.get(name)
        if (!f) return
        const e = foodToEntry(f, f.portion, meal)
        e.time = new Date(date.getFullYear(), date.getMonth(), date.getDate(), [8, 12, 16, 19][mi], 30).toISOString()
        entries.push(e)
      })
    })
    // une progression douce sur le mois : plus d'eau, un meilleur sommeil
    const progress = (30 - i) / 30
    d.days[k] = {
      ...d.days[k],
      entries,
      water: Math.round((900 + progress * 600 + r(20) * 500) / 250) * 250,
      mood: Math.min(5, Math.max(2, Math.round(3 + progress + (r(21) - 0.5) * 2))),
      energy: Math.min(5, Math.max(2, Math.round(3 + progress * 0.8 + (r(22) - 0.5) * 2))),
      sleep: Math.round((6.4 + progress * 0.9 + (r(23) - 0.5)) * 2) / 2,
      sleepQuality: Math.min(5, Math.max(2, Math.round(3 + (r(24) - 0.4) * 2))),
      activity: r(25) < 0.3 ? 0 : Math.round(15 + r(26) * 40),
      weight: d.settings.showWeight && i % 3 === 0 ? Math.round((baseWeight + (r(27) - 0.5) * 0.8) * 10) / 10 : undefined,
      symptoms: r(28) < 0.6 ? { bloating: Math.round(r(29) * 4), fatigue: Math.round(r(30) * 5), comfort: Math.round(6 + r(31) * 4) } : undefined,
      challengeDone: r(32) < 0.6,
      quizDone: r(33) < 0.5,
      xpEvents: { demo: 1 },
    }
    d.xp += entries.length ? XP.meal * 3 + XP.checkin + XP.water * 5 : 0
  }
  // deux cycles notés : le dernier montre un petit retard
  d.settings.cycleTracking = true
  ;[60, 31].forEach((start) => {
    const flows = ['moyen', 'abondant', 'moyen', 'leger', 'spotting'] as const
    flows.forEach((f, j) => {
      const k = dkey(addDays(today, -start + j))
      const day = (d.days[k] ??= { entries: [], water: 0 })
      day.period = f
      if (j < 2) day.symptoms = { ...day.symptoms, pain: 4 + j }
    })
  })
  d.days[dkey(addDays(today, -1))].cycleNote = 'Toujours pas de règles, semaine stressante au travail.'
  rebuildPeriods(d)
  d.anecdotesRead = Math.max(d.anecdotesRead, 12)
  d.quizStats.answered = Math.max(d.quizStats.answered, 14)
  d.quizStats.correct = Math.max(d.quizStats.correct, 10)
}

/** Retire les données d'exemple (jours remplis par fillDemo ou antérieurs à la création du compte) */
export function cleanDemo(d: ProfileData): ProfileData {
  const created = dkey(new Date(d.createdAt))
  for (const [k, day] of Object.entries(d.days)) if (day.xpEvents?.demo || k < created) delete d.days[k]
  rebuildPeriods(d)
  d.xp = Object.values(d.days).reduce((s, day) => s + Object.values(day.xpEvents ?? {}).reduce((a, b) => a + b, 0), 0)
  if (d.anecdotesRead === 12) d.anecdotesRead = 0
  if (d.quizStats.answered === 14 && d.quizStats.correct === 10) d.quizStats = { ...d.quizStats, answered: 0, correct: 0 }
  d.badges = {}
  const now = new Date().toISOString()
  for (const id of badgeChecks(d)) d.badges[id] = now
  d.demoCleaned = true
  return d
}
