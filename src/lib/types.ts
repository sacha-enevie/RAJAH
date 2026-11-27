// Modèle de données de Rajah

export type ProfileId = 'laurence' | 'elena' | 'sacha'

export type NutrientKey =
  | 'kcal' | 'prot' | 'gluc' | 'lip' | 'sucres' | 'fibres' | 'sel'
  | 'vitC' | 'vitD' | 'vitB9' | 'vitB12' | 'fer' | 'calcium' | 'magnesium' | 'potassium' | 'zinc'

/** Valeurs pour 100 g. Une clé absente = valeur indisponible. */
export type Nutrients = Partial<Record<NutrientKey, number>>

export type Source = 'ciqual' | 'off' | 'ia' | 'perso'
/** réelle = issue d'une base (CIQUAL / Open Food Facts) ; estimée = calculée par l'IA ou approximée */
export type Quality = 'reelle' | 'estimee'

export interface Food {
  id: string
  name: string
  aliases?: string[]
  cat: string
  per100: Nutrients
  /** portion standard en grammes + libellé */
  portion: number
  portionLabel: string
  colors?: string[] // couleurs de fruits/légumes (pour le badge arc-en-ciel)
  tags?: string[] // allergènes / familles : gluten, lactose, oeuf, arachide, fruits-a-coque, poisson, crustaces, soja, porc, viande, doux, fodmap
  source?: Source
}

export type MealType = 'petitdej' | 'dejeuner' | 'collation' | 'diner'

export interface Entry {
  id: string
  meal: MealType
  name: string
  grams: number
  per100: Nutrients
  source: Source
  quality: Quality
  colors?: string[]
  time: string // ISO
  barcode?: string
  brand?: string
}

export interface SymptomLog {
  pain?: number // 0-10
  bloating?: number // 0-10
  fatigue?: number // 0-10
  nausea?: number // 0-10
  comfort?: number // 0-10 confort digestif
  transit?: number // échelle de Bristol 1-7
  hotFlashes?: number // bouffées de chaleur 0-10 (ménopause)
  notes?: string
}

export interface MealSymptom extends SymptomLog {
  meal: MealType
  at: string
  delay?: string // "30 min", "1 h", "3 h"
}

export interface DayLog {
  entries: Entry[]
  water: number // ml
  mood?: number // 1-5
  energy?: number // 1-5
  sleep?: number // heures
  sleepQuality?: number // 1-5
  weight?: number
  activity?: number // minutes
  symptoms?: SymptomLog
  mealSymptoms?: MealSymptom[]
  period?: 'leger' | 'moyen' | 'abondant' | 'spotting'
  cycleNote?: string
  challengeDone?: boolean
  quizDone?: boolean
  anecdoteRead?: boolean
  xpEvents?: Record<string, number> // clés de gains d'XP déjà comptés ce jour
}

export type GoalId =
  | 'perte' | 'maintien' | 'prise' | 'alimentation' | 'energie' | 'digestion' | 'recuperation' | 'activite' | 'sommeil' | 'serenite'

export interface Answers {
  age?: number
  height?: number
  weight?: number
  goals: GoalId[]
  habits: string[]
  favorites: string[]
  dislikes: string[]
  allergies: string[]
  intolerances: string[]
  health: string[]
  sleepHours?: number
  activity?: 'faible' | 'moderee' | 'active' | 'tres'
  motivation?: string
  /** précisions libres écrites à chaque étape du questionnaire */
  notes?: Record<string, string>
  diet?: 'omnivore' | 'flexitarien' | 'vegetarien' | 'vegan' | 'pescetarien'
}

export interface Reminder {
  id: string
  kind: 'eau' | 'repas' | 'bienetre' | 'symptomes' | 'perso'
  label: string
  time: string // HH:MM
  days: number[] // 0 = dimanche
  enabled: boolean
}

export interface ShareSettings {
  garden: boolean
  streak: boolean
  hydration: boolean
  mood: boolean
  challenges: boolean
  meals: boolean
  weight: boolean
  symptoms: boolean
}

export interface RecoverySettings {
  enabled: boolean
  since?: string
  doctorNotes: string
  smallMeals: boolean
  softTextures: boolean
  lowFiberPhase: boolean // uniquement si prescrit
  avoid: string[]
  nextAppointment?: string
}

export interface Settings {
  showCalories: boolean
  showWeight: boolean
  cycleTracking: boolean
  menopauseTracking: boolean
  waterGoal: number // ml
  recovery: RecoverySettings
  reminders: Reminder[]
  share: ShareSettings
  autoLockMin: number
  rajahCoat: string
}

export interface ChatMsg {
  role: 'user' | 'assistant'
  text: string
  at: string
  local?: boolean
}

export interface MenuDay {
  date: string
  petitdej: string
  dejeuner: string
  diner: string
  collation?: string
}

export interface ShoppingItem {
  name: string
  qty?: string
  rayon: string
  checked: boolean
  custom?: boolean
}

export interface ProfileData {
  version: 1
  id: ProfileId
  name: string
  onboarded: boolean
  /** visite guidée vue */
  tourDone?: boolean
  /** données d'exemple de l'ancien espace d'essai retirées */
  demoCleaned?: boolean
  /** étape du questionnaire en cours (brouillon) */
  onboardingStep?: number
  createdAt: string
  answers: Answers
  settings: Settings
  days: Record<string, DayLog>
  periods: { start: string; end?: string }[]
  menopause?: { lastPeriod?: string; status?: 'peri' | 'post' }
  xp: number
  badges: Record<string, string> // id -> date d'obtention
  quizStats: { answered: number; correct: number; seen: number[] }
  anecdotesRead: number
  streakFreezes: { week: string; used: number }
  chat: ChatMsg[]
  menu?: { generatedAt: string; days: MenuDay[] }
  shopping: ShoppingItem[]
  fridge: string[]
  customFoods: Food[]
  favoritesFoods: string[]
  recent: string[]
  weeklyReadAt?: string
  sync?: SyncConfig
}

export interface SyncConfig {
  url: string
  family: string
  token: string
  keyB64: string // clé de chiffrement de bout en bout (dérivée du mot de passe), stockée dans le coffre local chiffré
  salt: string
  lastSync?: string
}

/** Instantané non chiffré, limité à ce que chacune accepte de partager */
export interface SharedSnapshot {
  id: ProfileId
  name: string
  updatedAt: string
  level?: number
  xp?: number
  streak?: number
  plants?: { kind: string; stage: number }[]
  waterToday?: number
  waterGoal?: number
  /** jour de waterToday (aaaa-mm-jj), pour ne pas comparer l'eau d'hier */
  waterDay?: string
  moodToday?: number
  weekCheckins?: number
  weekWaterDays?: number
  weekMeals?: number
  weekChallenges?: number
  mealsToday?: string[]
  weight?: number
  symptomsToday?: SymptomLog
  badgesCount?: number
}

export interface Cheer {
  id: string
  from: ProfileId
  to: ProfileId
  emoji: string
  text: string
  at: string
  seen?: boolean
}

export interface SharedSpace {
  snapshots: Partial<Record<ProfileId, SharedSnapshot>>
  cheers: Cheer[]
  familyDone: Record<string, string> // défi duo -> date
  registered: Partial<Record<ProfileId, { salt: string; check: string; createdAt: string }>>
}
