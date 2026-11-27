import { BADGES, DAILY_CHALLENGES, WEEKLY_CHALLENGES, type Challenge } from '../data/content'
import { addDays, dayOfYear, dkey, lastDays, parseKey, weekDays, weekKey } from './dates'
import { dayColors, needs, totals } from './nutrition'
import type { DayLog, ProfileData, SharedSnapshot } from './types'

// Barème d'XP : uniquement des habitudes positives. Rien n'est lié au poids ni à « manger moins ».
export const XP = {
  meal: 10, // max 4 repas/jour
  water: 2, // par verre, max 10
  waterGoal: 15,
  checkin: 10,
  symptoms: 10,
  challenge: 20,
  quizRight: 10,
  quizTry: 5,
  anecdote: 3,
  fiberGoal: 15,
  colors: 10,
  weekly: 50,
  cheer: 5,
  family: 60,
  bilan: 15,
}

export const levelThreshold = (L: number) => 25 * (L - 1) * (L + 2)
export function levelOf(xp: number) {
  let L = 1
  while (xp >= levelThreshold(L + 1)) L++
  const cur = levelThreshold(L)
  const next = levelThreshold(L + 1)
  return { level: L, into: xp - cur, span: next - cur, pct: (xp - cur) / (next - cur) }
}

export const LEVEL_NAMES = ['Graine', 'Pousse', 'Jeune tige', 'Bourgeon', 'Première fleur', 'Bouquet', 'Massif fleuri', 'Jardin secret', 'Verger', 'Jardin enchanté', 'Forêt en fleurs']
export const levelName = (L: number) => LEVEL_NAMES[Math.min(L - 1, LEVEL_NAMES.length - 1)]

export const isActive = (d?: DayLog) => !!d && (d.entries.length > 0 || d.water > 0 || d.mood !== undefined || !!d.symptoms)
export const isCheckin = (d?: DayLog) => !!d && d.mood !== undefined && d.energy !== undefined
export const waterOk = (p: ProfileData, d?: DayLog) => !!d && d.water >= p.settings.waterGoal

/** Série de jours actifs. Un « joker » bienveillant comble automatiquement un jour manqué par semaine. */
export function streak(p: ProfileData) {
  let count = 0
  let cursor = new Date()
  if (!isActive(p.days[dkey(cursor)])) cursor = addDays(cursor, -1)
  const jokers = new Set<string>()
  for (let i = 0; i < 400; i++) {
    const k = dkey(cursor)
    if (isActive(p.days[k])) count++
    else {
      const wk = weekKey(cursor)
      const prev = dkey(addDays(cursor, -1))
      if (!jokers.has(wk) && isActive(p.days[prev]) && count > 0) {
        jokers.add(wk)
      } else break
    }
    cursor = addDays(cursor, -1)
  }
  return count
}

export function dailyChallenge(p: ProfileData, k = dkey()): Challenge {
  const pool = DAILY_CHALLENGES.filter((c) => (p.settings.recovery.enabled ? c.recovery : c.standard))
  const seed = dayOfYear(parseKey(k)) + (p.id === 'elena' ? 7 : 0)
  return pool[seed % pool.length]
}

export function challengeAutoDone(p: ProfileData, c: Challenge, d?: DayLog): boolean {
  if (!d) return false
  const t = totals(d.entries).values
  switch (c.auto) {
    case 'water6': return d.water >= 1500
    case 'colors3': return dayColors(d).size >= 3
    case 'fiber20': return (t.fibres ?? 0) >= 20
    case 'breakfast': return d.entries.some((e) => e.meal === 'petitdej')
    case 'checkin': return isCheckin(d) && d.sleep !== undefined
    case 'veg2': return new Set(d.entries.filter((e) => e.colors?.length).map((e) => e.meal)).size >= 2
    case 'protein': return (t.prot ?? 0) >= (needs(p).targets.prot ?? 50)
    default: return false
  }
}

export function weekStats(p: ProfileData, ref = new Date()) {
  const days = weekDays(ref).map((k) => p.days[k])
  return {
    checkins: days.filter(isCheckin).length,
    waterDays: days.filter((d) => waterOk(p, d)).length,
    meals: days.reduce((s, d) => s + (d?.entries.length ?? 0), 0),
    challenges: days.filter((d) => d?.challengeDone).length,
    quiz: days.filter((d) => d?.quizDone).length,
    symptoms: days.filter((d) => d?.symptoms || d?.mealSymptoms?.length).length,
    colorsDays: days.filter((d) => dayColors(d).size >= 3).length,
  }
}

export function weeklyChallenges(p: ProfileData) {
  const s = weekStats(p)
  return WEEKLY_CHALLENGES.map((w) => ({ ...w, value: s[w.metric], done: s[w.metric] >= w.target }))
}

/** Les plantes du jardin, nourries par les habitudes des 30 derniers jours */
export const PLANT_KINDS = {
  eau: { emoji: ['🌱', '🌿', '🪷'], label: 'Lotus de l’hydratation' },
  couleurs: { emoji: ['🌱', '🌿', '🌻'], label: 'Tournesols des couleurs' },
  meteo: { emoji: ['🌱', '🌿', '🌷'], label: 'Tulipes de la météo intérieure' },
  sommeil: { emoji: ['🌱', '🌿', '🪻'], label: 'Lavande du sommeil' },
  defis: { emoji: ['🌱', '🌿', '🌼'], label: 'Marguerites des défis' },
  ecoute: { emoji: ['🌱', '🌿', '🌸'], label: 'Fleurs de l’écoute de soi' },
  savoir: { emoji: ['🌱', '🍄', '🍄'], label: 'Champignons du savoir' },
} as const
export type PlantKind = keyof typeof PLANT_KINDS

export function gardenPlants(p: ProfileData) {
  const ks = lastDays(30)
  const days = ks.map((k) => p.days[k])
  const counts: Record<PlantKind, number> = {
    eau: days.filter((d) => waterOk(p, d)).length,
    couleurs: days.filter((d) => dayColors(d).size >= 3).length,
    meteo: days.filter(isCheckin).length,
    sommeil: days.filter((d) => (d?.sleep ?? 0) >= 7).length,
    defis: days.filter((d) => d?.challengeDone).length,
    ecoute: days.filter((d) => d?.symptoms || d?.mealSymptoms?.length).length,
    savoir: days.filter((d) => d?.quizDone || d?.anecdoteRead).length,
  }
  const plants: { kind: PlantKind; stage: number }[] = []
  ;(Object.keys(counts) as PlantKind[]).forEach((kind) => {
    const n = counts[kind]
    // une plante par tranche de 2 jours, la dernière peut être encore en pousse
    const full = Math.min(6, Math.floor(n / 2))
    for (let i = 0; i < full; i++) plants.push({ kind, stage: 2 })
    if (n % 2 === 1 && full < 6) plants.push({ kind, stage: n === 1 ? 0 : 1 })
  })
  return { plants, counts }
}

export function treeStage(level: number) {
  if (level <= 1) return { emoji: '🌱', name: 'Une graine plantée' }
  if (level === 2) return { emoji: '🌿', name: 'Une jeune pousse' }
  if (level <= 4) return { emoji: '🪴', name: 'Un arbuste' }
  if (level <= 6) return { emoji: '🌳', name: 'Un bel arbre' }
  return { emoji: '🌳', name: 'Un arbre fruitier', fruits: true }
}

export function badgeChecks(p: ProfileData): string[] {
  const has = (id: string) => !!p.badges[id]
  const out: string[] = []
  const all = Object.values(p.days)
  const s = streak(p)
  const lv = levelOf(p.xp).level
  const add = (id: string, cond: boolean) => cond && !has(id) && out.push(id)
  add('bienvenue', p.onboarded)
  add('premier-repas', all.some((d) => d.entries.length > 0))
  add('serie3', s >= 3)
  add('serie7', s >= 7)
  add('serie30', s >= 30)
  add('hydra', all.filter((d) => d.water >= p.settings.waterGoal).length >= 7)
  add('arcenciel', all.some((d) => dayColors(d).size >= 5))
  add('fibres', all.some((d) => (totals(d.entries).values.fibres ?? 0) >= 25))
  add('quiz10', p.quizStats.correct >= 10)
  add('curieuse', p.anecdotesRead >= 10)
  add('ecoute', all.filter((d) => d.symptoms || d.mealSymptoms?.length).length >= 7)
  add('meteo7', all.filter(isCheckin).length >= 7)
  add('chef', !!p.menu)
  add('defis10', all.filter((d) => d.challengeDone).length >= 10)
  add('niveau5', lv >= 5)
  add('bilan', !!p.weeklyReadAt)
  return out
}

export const badgeById = (id: string) => BADGES.find((b) => b.id === id)

/** Construit l'instantané partagé en ne gardant que ce que l'utilisatrice a choisi de partager */
export function buildSnapshot(p: ProfileData): SharedSnapshot {
  const sh = p.settings.share
  const today = p.days[dkey()]
  const lv = levelOf(p.xp)
  const ws = weekStats(p)
  const snap: SharedSnapshot = { id: p.id, name: p.name, updatedAt: new Date().toISOString() }
  if (sh.garden) {
    snap.level = lv.level
    snap.xp = p.xp
    snap.plants = gardenPlants(p).plants
    snap.badgesCount = Object.keys(p.badges).length
  }
  if (sh.streak) snap.streak = streak(p)
  if (sh.hydration) {
    snap.waterToday = today?.water ?? 0
    snap.waterGoal = p.settings.waterGoal
    snap.waterDay = dkey()
  }
  if (sh.mood) snap.moodToday = today?.mood
  if (sh.challenges) {
    snap.weekCheckins = ws.checkins
    snap.weekWaterDays = ws.waterDays
    snap.weekMeals = ws.meals
    snap.weekChallenges = ws.challenges
  }
  if (sh.meals) snap.mealsToday = today?.entries.map((e) => e.name)
  if (sh.weight && p.settings.showWeight) snap.weight = Object.entries(p.days).filter(([, d]) => d.weight).sort().at(-1)?.[1].weight
  if (sh.symptoms) snap.symptomsToday = today?.symptoms
  return snap
}
