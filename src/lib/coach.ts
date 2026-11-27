// Coach local (sans connexion) : analyse des habitudes, menus, courses, frigo.
import { RECIPES, type Recipe } from '../data/recipes'
import { RECOVERY_TIPS, TIPS } from '../data/content'
import { addDays, dayOfYear, dkey, lastDays } from './dates'
import { MICROS, NUTRIENTS, needs, totals } from './nutrition'
import { slug } from '../data/foods'
import type { MenuDay, NutrientKey, ProfileData, ShoppingItem } from './types'

const n = (s: string) => slug(s).replace(/-/g, ' ')

const ALLERGY_TAGS: Record<string, string> = {
  gluten: 'gluten', lactose: 'lactose', lait: 'lactose', oeuf: 'oeuf', oeufs: 'oeuf', arachide: 'arachide', cacahuete: 'arachide',
  'fruits a coque': 'fruits-a-coque', noix: 'fruits-a-coque', amande: 'fruits-a-coque', poisson: 'poisson', crustaces: 'crustaces',
  fruits: '', soja: 'soja', sesame: 'sesame', porc: 'porc',
}

export function recipeAllowed(p: ProfileData, r: Recipe) {
  const banned = new Set<string>()
  ;[...p.answers.allergies, ...p.answers.intolerances].forEach((a) => {
    const t = ALLERGY_TAGS[n(a)] ?? n(a).replace(/ /g, '-')
    if (t) banned.add(t)
  })
  if (r.tags.some((t) => banned.has(t))) return false
  const diet = p.answers.diet ?? 'omnivore'
  if (!r.diet.includes(diet === 'flexitarien' ? 'omnivore' : diet)) return false
  const text = n(r.name + ' ' + r.ingredients.map((i) => i.name).join(' '))
  if (p.answers.dislikes.some((d) => d.trim() && text.includes(n(d)))) return false
  const rec = p.settings.recovery
  if (rec.enabled) {
    if ((rec.softTextures || rec.lowFiberPhase) && !r.doux) return false
    if (rec.avoid.some((a) => a.trim() && text.includes(n(a)))) return false
  }
  return true
}

export function weekAverages(p: ProfileData, nDays = 7) {
  const days = lastDays(nDays).map((k) => p.days[k]).filter((d) => d && d.entries.length)
  const { targets } = needs(p)
  const keys: NutrientKey[] = ['prot', 'fibres', 'sucres', ...MICROS]
  const pct: Partial<Record<NutrientKey, number>> = {}
  const avg: Partial<Record<NutrientKey, number>> = {}
  keys.forEach((k) => {
    const s = days.reduce((acc, d) => acc + (totals(d!.entries).values[k] ?? 0), 0)
    avg[k] = days.length ? s / days.length : 0
    if (targets[k]) pct[k] = avg[k]! / targets[k]!
  })
  return { days: days.length, avg, pct }
}

/** Nutriments les moins couverts, en ignorant les « repères max » (sucres, sel) */
export function weakest(p: ProfileData, count = 2): NutrientKey[] {
  const { pct, days } = weekAverages(p)
  if (!days) return []
  return (Object.entries(pct) as [NutrientKey, number][])
    .filter(([k]) => k !== 'sucres' && k !== 'sel')
    .filter(([k]) => !(k === 'fibres' && p.settings.recovery.enabled && p.settings.recovery.lowFiberPhase))
    .sort((a, b) => a[1] - b[1])
    .slice(0, count)
    .map(([k]) => k)
}

function pick<T>(arr: T[], seed: number) {
  return arr[((seed % arr.length) + arr.length) % arr.length]
}

export function generateMenu(p: ProfileData, start = new Date()): MenuDay[] {
  const ok = RECIPES.filter((r) => recipeAllowed(p, r))
  const weak = weakest(p, 3)
  const score = (r: Recipe) => r.benefits.filter((b) => weak.includes(b as NutrientKey)).length
  const by = (meal: Recipe['meals'][number]) => {
    const list = ok.filter((r) => r.meals.includes(meal))
    // les recettes qui comblent les manques passent devant, avec une rotation pour varier
    return list.sort((a, b) => score(b) - score(a))
  }
  const pd = by('petitdej'), dj = by('dejeuner'), dn = by('diner'), co = by('collation')
  const seed = dayOfYear(start) + (p.id === 'elena' ? 3 : 0)
  const used = new Set<string>()
  const choose = (list: Recipe[], i: number) => {
    if (!list.length) return '—'
    for (let k = 0; k < list.length; k++) {
      const r = pick(list, seed + i + k)
      if (!used.has(r.id) || list.length < 4) {
        used.add(r.id)
        return r.id
      }
    }
    return pick(list, seed + i).id
  }
  return Array.from({ length: 7 }, (_, i) => {
    used.clear()
    return {
      date: dkey(addDays(start, i)),
      petitdej: pd.length ? pick(pd, seed + i).id : '—',
      dejeuner: choose(dj, i * 2),
      diner: choose(dn.filter((r) => r.id !== undefined), i * 2 + 5),
      collation: co.length ? pick(co, seed + i * 3).id : undefined,
    }
  })
}

export const recipeById = (id?: string) => RECIPES.find((r) => r.id === id)

export function shoppingFromMenu(days: MenuDay[], keepCustom: ShoppingItem[] = []): ShoppingItem[] {
  const map = new Map<string, ShoppingItem & { count: number }>()
  days.forEach((d) =>
    [d.petitdej, d.dejeuner, d.diner, d.collation].forEach((id) => {
      const r = recipeById(id)
      r?.ingredients.forEach((ing) => {
        const key = n(ing.name)
        const cur = map.get(key)
        if (cur) cur.count++
        else map.set(key, { name: ing.name, qty: ing.qty, rayon: ing.rayon, checked: false, count: 1 })
      })
    }),
  )
  const list = [...map.values()].map(({ count, ...it }) => ({ ...it, qty: count > 1 ? `${it.qty} (×${count})` : it.qty }))
  return [...list.sort((a, b) => a.rayon.localeCompare(b.rayon) || a.name.localeCompare(b.name)), ...keepCustom.filter((c) => c.custom)]
}

export function fridgeMatches(p: ProfileData, items: string[]) {
  const have = items.map(n).filter(Boolean)
  const basics = ['sel', 'poivre', 'huile', 'eau', 'epices', 'curry', 'cannelle', 'vanille', 'bouillon', 'sauce soja']
  return RECIPES.filter((r) => recipeAllowed(p, r))
    .map((r) => {
      const ings = r.ingredients.filter((i) => !basics.some((b) => n(i.name).includes(b)))
      const matched = ings.filter((i) => have.some((h) => n(i.name).includes(h) || h.includes(n(i.name).split(' ')[0])))
      const missing = ings.filter((i) => !matched.includes(i))
      return { r, matched, missing, ratio: ings.length ? matched.length / ings.length : 0 }
    })
    .filter((x) => x.matched.length > 0)
    .sort((a, b) => b.ratio - a.ratio || a.missing.length - b.missing.length)
    .slice(0, 6)
}

export function tipOfDay(p: ProfileData, k = dkey()) {
  const seed = dayOfYear(new Date(k)) + (p.id === 'elena' ? 11 : 0)
  return p.settings.recovery.enabled && seed % 2 === 0 ? pick(RECOVERY_TIPS, seed) : pick(TIPS, seed)
}

const FOOD_FOR: Partial<Record<NutrientKey, string>> = {
  fibres: 'légumineuses, fruits avec la peau, pain complet, flocons d’avoine',
  prot: 'œufs, yaourt grec ou skyr, lentilles, poisson, tofu',
  fer: 'lentilles, pois chiches, épinards, viande rouge de temps en temps (avec un kiwi ou un poivron pour mieux l’absorber)',
  calcium: 'yaourts, fromages, sardines, amandes, tofu, eaux calciques',
  vitD: 'poissons gras (sardines, saumon), œufs, et un peu de soleil',
  vitC: 'kiwi, poivron, agrumes, fraises, brocoli',
  magnesium: 'chocolat noir, amandes, céréales complètes, légumineuses',
  potassium: 'banane, pomme de terre, légumes, légumineuses',
  vitB9: 'légumes verts, lentilles, pois chiches, avocat',
  vitB12: 'poisson, œufs, produits laitiers (ou un complément si tu es végane, à voir avec ton médecin)',
  zinc: 'viande, fruits de mer, graines de courge, légumineuses',
}

/** Réponses locales simples quand l'IA n'est pas joignable */
export function localAnswer(p: ProfileData, q: string): string {
  const t = n(q)
  const rec = p.settings.recovery.enabled
  const intro = rec ? 'Petit rappel de Rajah : en récupération, ton équipe médicale a toujours le dernier mot. 🐾\n\n' : ''
  if (/(douleur|saign|fievre|vomi|urgence|tres mal)/.test(t))
    return "Je ne peux pas évaluer un symptôme, mais je peux t'aider à le noter dans l'onglet Santé. Si la douleur est forte, inhabituelle, ou accompagnée de fièvre, de vomissements ou de saignements, appelle ton médecin ou le 15 sans attendre. 💛"
  for (const [k, foods] of Object.entries(FOOD_FOR)) {
    const label = n(NUTRIENTS[k as NutrientKey].label)
    if (t.includes(label.split(' ')[0]) || (k === 'prot' && t.includes('proteine')))
      return `${intro}Pour ${NUTRIENTS[k as NutrientKey].label.toLowerCase()}, pense à : ${foods}. Ajoute-les petit à petit à des plats que tu aimes déjà, c'est le plus simple pour que ça dure.`
  }
  if (/(ballon|gonfl|transit|digest)/.test(t))
    return `${intro}Pour le confort digestif, beaucoup de personnes se sentent mieux en mangeant lentement, en fractionnant les repas et en notant ce qui leur réussit. Le journal de ressentis après les repas (onglet Santé) t'aidera à repérer des tendances à partager avec ton médecin. Je ne remplace pas son avis, surtout si les symptômes persistent.`
  if (/(eau|hydrat|boire)/.test(t))
    return `Ton repère est de ${p.settings.waterGoal / 1000} L par jour, soit environ ${Math.round(p.settings.waterGoal / 250)} verres. Astuce de chat : garde une gourde à portée de patte et bois un verre à chaque repas. 💧`
  if (/(menu|semaine|planning)/.test(t)) return 'Va dans Coach → Menus : je te prépare une semaine équilibrée adaptée à tes goûts, avec la liste de courses automatique. 🛒'
  if (/(frigo|reste|ingredient)/.test(t)) return 'Ouvre Coach → Frigo, note ce que tu as, et je te propose des recettes qui utilisent tes ingrédients. 🧊'
  if (/(maigrir|perdre|regime|poids)/.test(t))
    return rec
      ? "Pendant ta récupération, on ne vise aucune perte de poids : ton corps a besoin d'énergie pour guérir. Parles-en avec ton équipe médicale si c'est une question pour toi. 💛"
      : "Une évolution durable passe par des habitudes douces : des légumes à chaque repas, des protéines, des fibres, de l'eau, du sommeil et du mouvement que tu aimes. Rien d'interdit, pas de privation. Je compte tes bonnes habitudes, pas tes calories en moins. 🌱"
  if (/(sucre|grignot|envie)/.test(t))
    return "Une envie de sucré, c'est normal ! Essaie un fruit avec quelques amandes, un yaourt avec un peu de miel, ou deux carrés de chocolat noir savourés lentement. Et vérifie si tu as bien mangé et dormi : la fatigue réveille souvent les envies."
  if (/(fatigue|energie|epuise)/.test(t))
    return `${intro}Pour l'énergie : un petit-déjeuner avec des protéines, du fer (lentilles, épinards + vitamine C), assez d'eau et un sommeil régulier. Si la fatigue dure, parles-en à ton médecin pour en chercher la cause.`
  const weak = weakest(p)
  if (weak.length)
    return `Cette semaine, tes repas pourraient être enrichis en ${weak.map((k) => NUTRIENTS[k].label.toLowerCase()).join(' et ')}. Idées : ${weak.map((k) => FOOD_FOR[k]).filter(Boolean).join(' ; ')}. Tu fais déjà du beau travail en notant tes repas ! 🐾`
  return "Je suis là pour t'aider ! Pose-moi une question sur un nutriment, la digestion, l'hydratation, ou demande-moi un menu. Pour des réponses vraiment personnalisées, le coach IA complet peut être activé (voir Réglages)."
}

export function encouragement(p: ProfileData) {
  const d = p.days[dkey()]
  if (!d || (!d.entries.length && !d.water)) return `Miaou ${p.name} ! Je t'attendais. On commence par un verre d'eau ? 💧`
  if (d.water >= p.settings.waterGoal) return 'Ton objectif d’eau est atteint, je ronronne de fierté ! 💧'
  if (d.entries.length >= 3) return 'Trois repas notés, quelle régularité ! Ton jardin fleurit. 🌷'
  if (d.mood !== undefined && d.mood <= 2) return 'Je vois que la journée est difficile. Prends soin de toi, une petite chose à la fois. Je reste à côté. 🐈'
  return 'Chaque petit geste compte. Je suis fier de toi. 🐾'
}
