import { FOODS, isCommon, slug } from '../data/foods'
import type { DayLog, Entry, Food, NutrientKey, ProfileData } from './types'

export const NUTRIENTS: Record<NutrientKey, { label: string; unit: string; short?: string; kind: 'macro' | 'micro' | 'limit' }> = {
  kcal: { label: 'Énergie', unit: 'kcal', kind: 'macro' },
  prot: { label: 'Protéines', unit: 'g', kind: 'macro' },
  gluc: { label: 'Glucides', unit: 'g', kind: 'macro' },
  lip: { label: 'Lipides', unit: 'g', kind: 'macro' },
  fibres: { label: 'Fibres', unit: 'g', kind: 'macro' },
  sucres: { label: 'Sucres', unit: 'g', kind: 'limit' },
  sel: { label: 'Sel', unit: 'g', kind: 'limit' },
  vitC: { label: 'Vitamine C', unit: 'mg', short: 'Vit. C', kind: 'micro' },
  vitD: { label: 'Vitamine D', unit: 'µg', short: 'Vit. D', kind: 'micro' },
  vitB9: { label: 'Vitamine B9 (folates)', unit: 'µg', short: 'B9', kind: 'micro' },
  vitB12: { label: 'Vitamine B12', unit: 'µg', short: 'B12', kind: 'micro' },
  fer: { label: 'Fer', unit: 'mg', kind: 'micro' },
  calcium: { label: 'Calcium', unit: 'mg', kind: 'micro' },
  magnesium: { label: 'Magnésium', unit: 'mg', kind: 'micro' },
  potassium: { label: 'Potassium', unit: 'mg', kind: 'micro' },
  zinc: { label: 'Zinc', unit: 'mg', kind: 'micro' },
}

export const MICROS: NutrientKey[] = ['vitC', 'vitD', 'vitB9', 'vitB12', 'fer', 'calcium', 'magnesium', 'potassium', 'zinc']

export const MEALS = [
  { id: 'petitdej', label: 'Petit-déjeuner', emoji: '🥐' },
  { id: 'dejeuner', label: 'Déjeuner', emoji: '🥗' },
  { id: 'collation', label: 'Collation', emoji: '🍎' },
  { id: 'diner', label: 'Dîner', emoji: '🍲' },
] as const

export const mealLabel = (m: string) => MEALS.find((x) => x.id === m)?.label ?? m

/** Activité -> coefficient */
const PAL = { faible: 1.4, moderee: 1.55, active: 1.7, tres: 1.85 }

/**
 * Repères quotidiens indicatifs pour une femme adulte (références ANSES / EFSA).
 * Aucun objectif calorique n'est calculé en mode récupération ou sans poids/taille/âge.
 */
export function needs(p: ProfileData): { targets: Partial<Record<NutrientKey, number>>; kcalTarget?: number; kcalNote: string } {
  const a = p.answers
  const age = a.age ?? 40
  const weight = a.weight
  const menopause = p.settings.menopauseTracking || age >= 52
  const targets: Partial<Record<NutrientKey, number>> = {
    prot: weight ? Math.round(weight * (p.settings.recovery.enabled ? 1.0 : 0.83)) : 55,
    fibres: 30,
    sucres: 100,
    sel: 6,
    vitC: 110,
    vitD: 15,
    vitB9: 330,
    vitB12: 4,
    fer: menopause ? 11 : 16,
    calcium: age >= 25 ? 950 : 1000,
    magnesium: 300,
    potassium: 3500,
    zinc: 8,
  }
  let kcalTarget: number | undefined
  let kcalNote = ''
  if (p.settings.recovery.enabled) {
    kcalNote = "En mode récupération, l'app ne fixe aucun objectif calorique : suis les consignes de ton équipe médicale."
  } else if (weight && a.height && a.age) {
    const bmr = 10 * weight + 6.25 * a.height - 5 * a.age - 161
    const tdee = bmr * PAL[a.activity ?? 'moderee']
    kcalTarget = Math.round(tdee / 10) * 10
    const bmi = weight / (a.height / 100) ** 2
    if (a.goals.includes('perte') && bmi >= 20) {
      // déficit doux, jamais sous 1 600 kcal : rythme progressif et sans privation
      kcalTarget = Math.max(1600, Math.round((tdee - 300) / 10) * 10)
      kcalNote = 'Repère doux pour une perte progressive. Ton corps compte plus que ce chiffre.'
    } else if (a.goals.includes('prise')) {
      kcalTarget = Math.round((tdee + 250) / 10) * 10
      kcalNote = 'Repère pour une prise de poids progressive.'
    } else {
      kcalNote = 'Repère indicatif pour couvrir tes besoins.'
    }
    targets.gluc = Math.round((kcalTarget * 0.47) / 4)
    targets.lip = Math.round((kcalTarget * 0.37) / 9)
  } else {
    targets.gluc = 230
    targets.lip = 75
    kcalNote = "Ajoute ton âge, ta taille et ton poids (facultatif) pour obtenir un repère d'énergie."
  }
  if (kcalTarget) targets.kcal = kcalTarget
  return { targets, kcalTarget, kcalNote }
}

export const entryValue = (e: Entry, k: NutrientKey) => (e.per100[k] === undefined ? undefined : (e.per100[k]! * e.grams) / 100)

export interface Totals {
  values: Partial<Record<NutrientKey, number>>
  /** nombre d'aliments pour lesquels la valeur est indisponible */
  missing: Partial<Record<NutrientKey, number>>
  estimated: number
}

export function totals(entries: Entry[]): Totals {
  const values: Partial<Record<NutrientKey, number>> = {}
  const missing: Partial<Record<NutrientKey, number>> = {}
  let estimated = 0
  for (const e of entries) {
    if (e.quality === 'estimee') estimated++
    for (const k of Object.keys(NUTRIENTS) as NutrientKey[]) {
      const v = entryValue(e, k)
      if (v === undefined) missing[k] = (missing[k] ?? 0) + 1
      else values[k] = (values[k] ?? 0) + v
    }
  }
  return { values, missing, estimated }
}

export const fmt = (v: number | undefined, unit = '') => {
  if (v === undefined || Number.isNaN(v)) return '—'
  const r = v >= 100 ? Math.round(v) : v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 10) / 10
  return `${r.toLocaleString('fr-FR')}${unit ? ' ' + unit : ''}`
}

const norm = (s: string) => slug(s).replace(/-/g, ' ')

/** Mots généraux → aliments qu'on s'attend à voir (« viande » doit trouver poulet, bœuf…) */
const SYNONYMS: Record<string, string[]> = {
  viande: ['poulet', 'boeuf', 'steak', 'porc', 'veau', 'agneau', 'dinde', 'jambon', 'canard', 'lapin', 'viande'],
  volaille: ['poulet', 'dinde', 'canard', 'pintade'],
  poisson: ['saumon', 'cabillaud', 'thon', 'sardine', 'colin', 'truite', 'maquereau', 'poisson'],
  fruit: ['pomme', 'banane', 'orange', 'fraise', 'kiwi', 'poire', 'raisin', 'mangue'],
  legume: ['carotte', 'tomate', 'courgette', 'brocoli', 'haricot vert', 'epinard', 'salade', 'poivron'],
  laitage: ['yaourt', 'fromage blanc', 'skyr', 'lait'],
  fromage: ['comte', 'camembert', 'mozzarella', 'emmental', 'chevre', 'feta', 'fromage'],
  feculent: ['pates', 'riz', 'pomme de terre', 'semoule', 'quinoa', 'pain'],
  dessert: ['yaourt', 'compote', 'gateau', 'glace', 'mousse', 'creme dessert', 'tarte'],
  boisson: ['eau', 'cafe', 'the', 'jus', 'lait', 'soda'],
  plat: ['lasagnes', 'hachis', 'ratatouille', 'couscous', 'gratin', 'pizza', 'quiche', 'blanquette', 'boeuf bourguignon', 'paella', 'tajine', 'chili'],
  petit: ['petit pois', 'petit suisse', 'petit pain'],
  steack: ['steak'],
  oeufs: ['oeuf'],
  frite: ['frites'],
}

interface Indexed { name: string; words: string[]; cat: string; alias: string[] }
const INDEX = new WeakMap<Food, Indexed>()
const indexed = (f: Food): Indexed => {
  let x = INDEX.get(f)
  if (!x) {
    const name = norm(f.name)
    x = { name, words: name.split(' '), cat: norm(f.cat ?? ''), alias: (f.aliases ?? []).map(norm) }
    INDEX.set(f, x)
  }
  return x
}
const stem = (w: string) => (w.length > 3 ? w.replace(/(s|x)$/, '') : w)

/** Recherche tolérante : accents, pluriels, ordre des mots, catégories et synonymes */
export function searchFoods(q: string, extra: Food[] = [], limit = 30): Food[] {
  const n = norm(q).trim()
  if (!n) return []
  const words = n.split(' ').filter(Boolean).map(stem)
  const syn = words.length === 1 ? (SYNONYMS[words[0]] ?? []) : []
  const scored: { f: Food; s: number }[] = []
  for (const f of [...extra, ...FOODS]) {
    const x = indexed(f)
    let best = 0
    for (const name of [x.name, ...x.alias]) {
      let s = 0
      if (name === n) s = 100
      else if (name.startsWith(n)) s = 85
      else {
        const nw = name.split(' ')
        const hits = words.filter((w) => nw.some((v) => v.startsWith(w))).length
        if (hits === words.length) s = nw[0].startsWith(words[0]) ? 75 : 60
        else if (name.includes(n)) s = 50
        else if (hits) s = 15 + (hits / words.length) * 30
      }
      best = Math.max(best, s)
    }
    // synonymes : « viande » → poulet, bœuf…
    if (best < 40 && syn.length) {
      const k = syn.findIndex((w) => x.name.startsWith(w) || x.words[0] === w)
      if (k >= 0) best = 45 - k * 0.5
    }
    // catégorie : « viande » → toute la catégorie viandes
    if (best < 30 && words.every((w) => x.cat.includes(w))) best = 30
    if (best > 0) {
      const common = isCommon(f) || f.source === 'perso' ? 12 : 0
      scored.push({ f, s: best + common - x.name.length * 0.12 })
    }
  }
  return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.f)
}

const NUM_WORDS: Record<string, number> = {
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, demi: 0.5, demie: 0.5, quelques: 3, moitie: 0.5,
}
const UNITS: Record<string, number | 'portion'> = {
  g: 1, gr: 1, gramme: 1, grammes: 1, kg: 1000, ml: 1, cl: 10, l: 1000, litre: 1000,
  tranche: 'portion', tranches: 'portion', bol: 'portion', bols: 'portion', verre: 'portion', verres: 'portion',
  part: 'portion', parts: 'portion', portion: 'portion', portions: 'portion', assiette: 'portion', tasse: 'portion', pot: 'portion',
  poignee: 'portion', carre: 10, carres: 10, cuillere: 15, cuilleres: 15, cas: 15, cac: 5,
}

export interface ParsedItem {
  text: string
  food?: Food
  grams: number
  confidence: 'ok' | 'approx' | 'inconnu'
}

/** Analyse une description libre : « 2 œufs, une tranche de pain complet et un café » */
export function parseMeal(text: string, extra: Food[] = []): ParsedItem[] {
  const parts = text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .split(/,|;|\+|\bet\b|\bavec\b|\bpuis\b|\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1)
  return parts.map((part) => {
    let qty = 1
    let unitGrams: number | 'portion' = 'portion'
    let rest = part
    const m = rest.match(/^(\d+(?:[.,]\d+)?)\s*([a-zéèà.]+)?\s*(?:de |d'|d’)?/)
    if (m) {
      qty = parseFloat(m[1].replace(',', '.'))
      const u = m[2] ? norm(m[2]).replace(/\./g, '') : ''
      if (u && UNITS[u] !== undefined) {
        unitGrams = UNITS[u]
        rest = rest.slice(m[0].length)
      } else rest = rest.slice(m[1].length)
    } else {
      const w = norm(rest).split(' ')
      if (NUM_WORDS[w[0]] !== undefined) {
        qty = NUM_WORDS[w[0]]
        let skip = 1
        if (w[1] && UNITS[w[1]] !== undefined) {
          unitGrams = UNITS[w[1]]
          skip = 2
        }
        rest = w.slice(skip).join(' ')
      }
    }
    rest = rest.replace(/^(de |d'|d’|du |des |la |le |les |l')/, '').trim()
    const food = searchFoods(rest, extra, 1)[0]
    if (!food) return { text: part, grams: 100, confidence: 'inconnu' as const }
    const grams = Math.round(unitGrams === 'portion' ? qty * food.portion : qty * unitGrams)
    return { text: part, food, grams, confidence: m && unitGrams !== 'portion' ? 'ok' : 'approx' }
  })
}

export function foodToEntry(f: Food, grams: number, meal: Entry['meal'], quality: Entry['quality'] = 'reelle'): Entry {
  return {
    id: crypto.randomUUID(),
    meal,
    name: f.name,
    grams,
    per100: f.per100,
    source: f.source ?? 'ciqual',
    quality: f.source === 'ia' ? 'estimee' : quality,
    colors: f.colors,
    time: new Date().toISOString(),
  }
}

/** Aliments qui aident à compléter les nutriments les moins couverts aujourd'hui */
export function suggestions(p: ProfileData, day: DayLog | undefined, count = 3) {
  const { targets } = needs(p)
  const t = totals(day?.entries ?? []).values
  const avoidTags = new Set([...p.answers.allergies, ...p.answers.intolerances].map(norm))
  const dislikes = p.answers.dislikes.map(norm)
  const veg = p.answers.diet === 'vegetarien' || p.answers.diet === 'vegan'
  const gaps = (['fibres', 'prot', ...MICROS] as NutrientKey[])
    .filter((k) => targets[k])
    .map((k) => ({ k, pct: (t[k] ?? 0) / targets[k]! }))
    .filter((g) => g.pct < 0.8)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, count)
  return gaps.map((g) => {
    const foods = FOODS.filter((f) => {
      if (f.cat === 'Sucré' || f.cat === 'Boissons' || f.cat === 'Matières grasses') return false
      if (f.tags?.some((tg) => avoidTags.has(norm(tg)))) return false
      if (dislikes.some((d) => d && norm(f.name).includes(d))) return false
      if (veg && ['Viandes', 'Poissons'].includes(f.cat)) return false
      if (p.answers.diet === 'vegan' && ['Laitiers', 'Fromages', 'Œufs'].includes(f.cat)) return false
      if (p.settings.recovery.enabled && p.settings.recovery.softTextures && !f.tags?.includes('doux')) return false
      return true
    })
      .map((f) => ({ f, v: ((f.per100[g.k] ?? 0) * f.portion) / 100 }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 4)
    return { key: g.k, pct: g.pct, foods }
  })
}

export function dayColors(day?: DayLog) {
  const s = new Set<string>()
  day?.entries.forEach((e) => e.colors?.forEach((c) => c && s.add(c)))
  return s
}
