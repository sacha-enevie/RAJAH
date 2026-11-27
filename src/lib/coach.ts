// Coach local (sans connexion) : analyse des habitudes, menus, courses, frigo.
import { RECIPES, type Recipe } from '../data/recipes'
import { RECOVERY_TIPS, TIPS } from '../data/content'
import { addDays, dayOfYear, dkey, lastDays } from './dates'
import { MICROS, NUTRIENTS, needs, totals } from './nutrition'
import { slug } from '../data/foods'
import { funLine } from './fun'
import { seasonNow } from '../data/season'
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

/** Coach local : répond sans connexion, à partir des données et du profil, en variant ses formulations */
const one = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
const pctTxt = (x?: number) => (x === undefined ? '' : `${Math.round(x * 100)} %`)
const MEAL_WORDS: [RegExp, Recipe['meals'][number]][] = [
  [/(petit dej|petit-dej|matin|breakfast)/, 'petitdej'],
  [/(midi|dejeuner|dej\b|lunch)/, 'dejeuner'],
  [/(soir|diner|souper)/, 'diner'],
  [/(collation|gouter|snack|en cas|4 heures|quatre heures|petite faim)/, 'collation'],
]

function recipesFor(p: ProfileData, meal: Recipe['meals'][number], count = 3) {
  const weak = weakest(p, 3)
  const ok = RECIPES.filter((r) => r.meals.includes(meal) && recipeAllowed(p, r))
  const fav = (r: Recipe) => p.answers.favorites.some((f) => n(r.name + ' ' + r.ingredients.map((i) => i.name).join(' ')).includes(n(f).split(' ')[0]))
  return ok
    .map((r) => ({ r, s: r.benefits.filter((b) => weak.includes(b as NutrientKey)).length * 2 + (fav(r) ? 3 : 0) + Math.random() * 2 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, count)
    .map((x) => x.r)
}
const recipeLine = (r: Recipe) => `• ${r.emoji} ${r.name} (${r.minutes} min)${r.benefits.length ? ' : riche en ' + r.benefits.slice(0, 2).map((b) => NUTRIENTS[b as NutrientKey]?.label.toLowerCase() ?? b).join(' et ') : ''}`

export function localAnswer(p: ProfileData, q: string): string {
  const t = n(q)
  const rec = p.settings.recovery.enabled
  const name = p.name
  const intro = rec ? one(['Petit rappel : en récupération, ton équipe médicale a toujours le dernier mot. 🐾\n\n', 'Comme toujours, les consignes de tes médecins passent avant moi. 🩹\n\n']) : ''
  const today = p.days[dkey()]
  const wk = weekAverages(p)
  const weak = weakest(p)
  const water = today?.water ?? 0
  const glasses = Math.round(p.settings.waterGoal / 250)

  // 1. sécurité d'abord
  if (/(douleur (forte|intense|insupportable)|saign|sang|fievre|vomi|urgence|tres mal|malaise|evanoui)/.test(t))
    return "Je ne peux pas évaluer un symptôme, mais je peux t'aider à le noter dans l'onglet Santé. Si la douleur est forte, inhabituelle, ou accompagnée de fièvre, de vomissements ou de saignements, appelle ton médecin ou le 15 sans attendre. 💛"

  // 2. politesse
  if (/^(bonjour|salut|coucou|hello|hey|yo|bonsoir|miaou)\b/.test(t)) {
    const meals = new Set(today?.entries.map((e) => e.meal) ?? []).size
    return one([
      `Miaou ${name} ! ${meals ? `Déjà ${meals} repas noté${meals > 1 ? 's' : ''} aujourd'hui, bravo.` : "Pas encore de repas noté aujourd'hui, on s'y met ensemble ?"} Tu veux une idée de repas, une recette ou un conseil ?`,
      `Coucou ${name} ! ${water ? `Tu en es à ${Math.floor(water / 250)} verre${water >= 500 ? 's' : ''} d'eau sur ${glasses}.` : 'Un petit verre d’eau pour commencer ?'} Dis-moi ce qui te ferait plaisir : menu, recette, conseil…`,
      `Hello ${name} ! Rajah au rapport. 🐾 Pose-moi une question, ou demande-moi « que manger ce soir ».`,
    ])
  }
  if (/(merci|super|genial|top|trop bien|parfait)/.test(t) && t.length < 40)
    return one(['Avec plaisir ! Je ronronne. 🐾', 'De rien, c’est mon métier de chat. 😺', 'Toujours là pour toi. Une autre question ?'])

  // 3. bilan personnel
  if (/(bilan|comment je m en sors|ma semaine|resume|ou j en suis|mes progres|analyse)/.test(t)) {
    if (!wk.days) return `Je n'ai pas encore assez de repas notés pour faire un bilan. Note tes repas quelques jours et je te dirai ce qui va bien et ce qu'on peut chouchouter. 🌱`
    const pairs = (Object.entries(wk.pct) as [NutrientKey, number][]).filter(([k]) => k !== 'sucres' && k !== 'sel')
    const best = pairs.sort((a, b) => b[1] - a[1])[0]
    const waterAvg = Math.round(lastDays(7).reduce((a, k) => a + (p.days[k]?.water ?? 0), 0) / 7)
    return [
      `Voici ton bilan des 7 derniers jours (${wk.days} jour${wk.days > 1 ? 's' : ''} noté${wk.days > 1 ? 's' : ''}) :`,
      best ? `🌟 Point fort : ${NUTRIENTS[best[0]].label.toLowerCase()} (${pctTxt(best[1])} du repère).` : '',
      weak.length ? `🌱 À chouchouter : ${weak.map((k) => `${NUTRIENTS[k].label.toLowerCase()} (${pctTxt(wk.pct[k])})`).join(', ')}. Idées : ${weak.map((k) => FOOD_FOR[k]).filter(Boolean).join(' ; ')}.` : '',
      `💧 Eau : ${(Math.round(waterAvg / 100) / 10).toLocaleString('fr-FR')} L par jour en moyenne (repère ${(p.settings.waterGoal / 1000).toLocaleString('fr-FR')} L).`,
      one(['Continue comme ça, tu avances vraiment. 🐾', 'Chaque repas noté m’aide à mieux t’aider. Merci !', 'Pas de perfection ici, juste du mieux. Et c’est déjà le cas.']),
    ].filter(Boolean).join('\n')
  }

  // 4. recette avec un ingrédient
  const avec = t.match(/(?:recette|idee|cuisiner|faire).*(?:avec|a base de)\s+(?:des |du |de la |de l |les |le |la |un |une )?([a-z ]{3,30})/)
  if (avec || /(frigo|reste|placard)/.test(t)) {
    if (!avec) return "Ouvre l'onglet Rajah → Frigo, note ce que tu as sous la patte, et je te propose des recettes avec tes ingrédients. 🧊"
    const ing = avec[1].replace(/ (stp|svp|ce soir|ce midi|pour ce soir)$/, '').trim()
    const found = fridgeMatches(p, [ing]).slice(0, 3)
    if (!found.length) return `Je n'ai pas encore de recette avec « ${ing} » dans mon carnet. Essaie l'onglet Frigo avec d'autres ingrédients, ou demande-moi une idée pour un repas précis. 📒`
    return `Avec ${ing}, je te propose :\n${found.map((x) => recipeLine(x.r) + (x.missing.length ? ` (il te faudra aussi : ${x.missing.slice(0, 3).map((i) => i.name.toLowerCase()).join(', ')})` : '')).join('\n')}\n\nTu trouveras les étapes dans Rajah → Menus. ${one(['Bon appétit ! 😋', 'Miam. 🐾', 'Tu me diras si c’était bon !'])}`
  }

  // 5. idée de repas
  const mealHit = MEAL_WORDS.find(([re]) => re.test(t))
  if (mealHit && /(manger|idee|quoi|propose|faire|prepar|menu|recette|cuisin|envie)/.test(t)) {
    const meal = mealHit[1]
    const list = recipesFor(p, meal)
    const vegToday = today?.entries.filter((e) => e.colors?.length).length ?? 0
    const lead = {
      petitdej: one(['Pour bien démarrer la journée :', 'Quelques petits-déjeuners qui tiennent au corps :']),
      dejeuner: one(['Pour ce midi, je te propose :', 'Idées de déjeuner rien que pour toi :']),
      diner: one(['Pour ce soir, voici ce que je te propose :', 'Ce soir, pourquoi pas :', 'Trois idées pour le dîner :']),
      collation: one(['Pour une petite faim :', 'Côté collation :']),
    }[meal]
    if (!list.length) return `${intro}Je n'ai pas trouvé de recette qui respecte toutes tes préférences pour ce repas. Va voir l'onglet Menus, ou dis-moi ce que tu as dans le frigo.`
    const why = weak.length ? `\n\nJ'ai choisi des recettes qui t'apportent ${weak.map((k) => NUTRIENTS[k].label.toLowerCase()).join(' et ')}, un peu justes cette semaine.` : ''
    const veg = meal !== 'petitdej' && vegToday < 2 ? one(['\nAstuce : ajoute une poignée de légumes ou un fruit, tu n’en as pas encore beaucoup aujourd’hui. 🥕', '\nEt un fruit en dessert, pour les couleurs du jour ? 🍓']) : ''
    const quick = meal === 'collation' ? '\n• 🍎 Un fruit + quelques amandes\n• 🥛 Un yaourt ou un skyr avec des fruits rouges\n• 🍫 Deux carrés de chocolat noir et un thé' : ''
    return `${intro}${lead}\n${list.map(recipeLine).join('\n')}${quick}${why}${veg}`
  }

  // 6. nutriments, avec ses propres chiffres
  for (const [k, foods] of Object.entries(FOOD_FOR) as [NutrientKey, string][]) {
    const label = n(NUTRIENTS[k].label)
    if (t.includes(label.split(' ')[0]) || (k === 'prot' && t.includes('proteine')) || (k === 'vitD' && t.includes('vitamine d')) || (k === 'vitC' && t.includes('vitamine c'))) {
      const mine = wk.days && wk.pct[k] !== undefined ? `Cette semaine, tu es à environ ${pctTxt(wk.pct[k])} de ton repère. ` : ''
      return `${intro}${mine}${one(['Pour', 'Côté', 'Pour faire le plein de'])} ${NUTRIENTS[k].label.toLowerCase()}, pense à : ${foods}.\n\n${one(['Ajoute-les petit à petit à des plats que tu aimes déjà, c’est ce qui dure le plus.', 'Pas besoin de tout changer : un aliment de plus par jour suffit pour commencer.', 'Je peux te proposer une recette qui en contient, demande-moi « une idée pour ce soir ».'])}`
    }
  }

  // 7. thèmes du quotidien
  if (/(ballon|gonfl|gaz|digest|ventre)/.test(t)) {
    const recent = lastDays(7).map((k) => p.days[k]?.symptoms?.bloating).filter((x): x is number => x !== undefined)
    const trend = recent.length >= 3 ? `D'après tes notes, tes ballonnements sont en moyenne à ${(recent.reduce((a, b) => a + b, 0) / recent.length).toFixed(1)}/10 cette semaine. ` : ''
    return `${intro}${trend}${one(['Beaucoup de personnes se sentent mieux en mangeant lentement, en fractionnant les repas et en notant ce qui leur réussit.', 'Manger assise et tranquillement, bien mâcher, et noter tes ressentis après les repas aide souvent à y voir plus clair.'])} Le journal de ressentis (onglet Santé) t'aidera à repérer ce qui te convient, à montrer à ton médecin. Je ne remplace pas son avis, surtout si ça persiste.`
  }
  if (/(constip|transit|selles|aller aux toilettes)/.test(t))
    return `${intro}${p.settings.recovery.lowFiberPhase ? "Tu es en phase pauvre en fibres prescrite : pour le transit, suis vraiment les consignes de ton équipe et parles-en avec elle." : 'Le transit aime : de l’eau régulièrement, des fibres ajoutées progressivement (fruits, légumes cuits, flocons d’avoine), du mouvement et des repas à heures régulières.'} Tu peux noter ton transit (échelle de Bristol) dans Santé → Ressentis.`
  if (/(regle|cycle|endometriose|douleurs? de (regle|ventre))/.test(t))
    return `${intro}Je ne peux pas soigner ni diagnostiquer, mais certaines habitudes aident souvent à traverser les règles plus sereinement : une bouillotte, des repas réguliers, des poissons gras ou des noix (oméga-3), des aliments riches en magnésium (chocolat noir, amandes, légumineuses) et assez d'eau. Note tes douleurs dans Santé → Cycle : c'est précieux pour ton gynécologue, surtout avec une endométriose.`
  if (/(menopause|bouffee|chaleur)/.test(t))
    return 'Pendant la (péri)ménopause, on chouchoute surtout les os et le sommeil : calcium (laitages, sardines, amandes, eaux calciques), vitamine D, protéines à chaque repas, et du mouvement. Pour les bouffées de chaleur, beaucoup de femmes remarquent l’effet du café, de l’alcool et des plats très épicés : note-les dans Santé, tu verras ce qui te concerne. Ton médecin reste le mieux placé pour en parler.'
  if (/(sommeil|dormir|insomni|nuit|fatigue le soir)/.test(t)) {
    const sl = lastDays(7).map((k) => p.days[k]?.sleep).filter((x): x is number => x !== undefined)
    const mine = sl.length >= 3 ? `Tu dors en moyenne ${(sl.reduce((a, b) => a + b, 0) / sl.length).toFixed(1)} h ces derniers jours. ` : ''
    return `${mine}${one(['Pour mieux dormir : un dîner pas trop tardif, moins d’écrans la dernière heure, une tisane et une chambre fraîche.', 'Le sommeil adore la régularité : se coucher et se lever à heures proches, même le week-end.'])} ${one(['Et le café, plutôt avant 14 h. ☕', 'Un peu de lumière du jour le matin aide aussi à régler l’horloge interne. ☀️'])}`
  }
  if (/(stress|anxi|angoiss|deprim|triste|moral|pas bien)/.test(t))
    return `${one(['Je suis là. 🐈 On respire ensemble : inspire 4 secondes, bloque 4, souffle 6. Trois fois.', 'Je t’envoie un gros ronron. 🐾 Une petite marche, un verre d’eau, un message à quelqu’un que tu aimes : ça aide souvent un peu.'])} Si ce poids dure ou devient lourd, parles-en à ton médecin ou à un proche. Tu n'es pas seule.`
  if (/(eau|hydrat|boire|soif)/.test(t))
    return `${one(['Aujourd’hui', 'Pour l’instant'])}, tu en es à ${Math.floor(water / 250)} verre${water >= 500 ? 's' : ''} sur ${glasses}. ${one(['Astuce de chat : une gourde à portée de patte, et un verre à chaque repas.', 'Une tisane, un thé ou une eau aromatisée maison (citron, menthe) comptent aussi !', 'Pose un verre à côté de toi maintenant, je surveille. 👀'])} 💧`
  if (/(saison|marche|primeur|grand frais)/.test(t)) {
    const s = seasonNow()
    return `${one(['En ce moment, au rayon primeur :', 'De saison ce mois-ci :'])}\n🍎 Fruits : ${s.fruits.join(', ')}\n🥦 Légumes : ${s.legumes.join(', ')}\n\n${one(['Chez Grand Frais, regarde aussi le rayon épicerie du monde : pois chiches, épices, dattes, sauces… parfait pour varier sans se compliquer la vie.', 'Astuce : prends 2 légumes de saison que tu ne cuisines jamais, et demande-moi une recette avec. 😺'])}`
  }
  if (/(menu|semaine|planning|course)/.test(t)) return one(['Va dans Rajah → Menus : je te prépare une semaine équilibrée adaptée à tes goûts, avec la liste de courses automatique. 🛒', 'Onglet Menus, bouton « Créer mon menu » : 7 jours de repas qui respectent tes goûts et tes allergies, et la liste de courses rangée par rayon. 🛒'])
  if (/(maigrir|perdre|regime|poids|grossir|kilo)/.test(t))
    return rec
      ? "Pendant ta récupération, on ne vise aucune perte de poids : ton corps a besoin d'énergie pour guérir. Parles-en avec ton équipe médicale si c'est une question pour toi. 💛"
      : one([
          "Une évolution durable passe par des habitudes douces : des légumes à chaque repas, des protéines, des fibres, de l'eau, du sommeil et du mouvement que tu aimes. Rien d'interdit, pas de privation. Je compte tes bonnes habitudes, pas tes calories en moins. 🌱",
          'Ici, pas de régime : on ajoute du bon (légumes, protéines, eau, sommeil) et le reste suit doucement. Les missions du jour sont faites pour ça. 🌱',
        ])
  if (/(sucre|grignot|envie|chocolat|faim)/.test(t))
    return one([
      "Une envie de sucré, c'est normal ! Essaie un fruit avec quelques amandes, un yaourt avec un peu de miel, ou deux carrés de chocolat noir savourés lentement.",
      'Les envies arrivent souvent quand on a sauté un repas ou mal dormi. Un goûter avec des protéines (yaourt, fromage blanc, œuf, oléagineux) tient bien plus longtemps. 🍎',
      'Rien n’est interdit ! L’idée, c’est de savourer, assise, sans écran. Et si la faim revient vite, ajoute des protéines à tes repas.',
    ])
  if (/(fatigue|energie|epuise|creve|coup de barre)/.test(t)) {
    const fer = wk.pct.fer
    return `${intro}${one(['Pour l’énergie, trois piliers :', 'Contre le coup de barre :'])} un petit-déjeuner avec des protéines, de l'eau régulièrement, et un sommeil régulier.${fer !== undefined && fer < 0.7 ? ` J'ai remarqué que ton fer est à ${pctTxt(fer)} de ton repère cette semaine : lentilles, pois chiches ou viande rouge de temps en temps, avec un kiwi, peuvent aider.` : ''} Si la fatigue dure, parles-en à ton médecin pour en chercher la cause.`
  }
  if (/(je peux manger|est ce que je peux|autorise|ai je le droit)/.test(t))
    return rec
      ? 'En récupération, c’est ton équipe médicale qui sait ce que tu peux manger en ce moment. Note leurs consignes dans Santé → Récup., et je les respecterai dans mes idées. 🩹'
      : `Rien n'est interdit chez moi ! ${p.answers.allergies.length ? `Je fais juste attention à tes allergies (${p.answers.allergies.join(', ')}).` : ''} Si c'est pour une question médicale, ton médecin est le mieux placé.`

  // 8. sinon : une piste personnalisée
  if (weak.length && Math.random() < 0.6)
    return `${one(['Je ne suis pas sûr de bien comprendre, mais voici une piste pour toi :', 'Bonne question ! En attendant, un petit conseil personnalisé :'])} cette semaine, tes repas pourraient être enrichis en ${weak.map((k) => NUTRIENTS[k].label.toLowerCase()).join(' et ')} (${weak.map((k) => FOOD_FOR[k]).filter(Boolean).join(' ; ')}).\n\nTu peux aussi me demander : « que manger ce soir », « une recette avec des courgettes », « mon bilan », « comment mieux dormir »…`
  return one([
    'Je suis un chat hors-ligne, alors je connais surtout : les idées de repas (« que manger ce soir »), les recettes (« une recette avec des lentilles »), ton bilan (« mon bilan »), les nutriments, le sommeil, la digestion, l’hydratation et le stress. Essaie ! 🐾',
    'Hmm, je n’ai pas tout compris. 😺 Demande-moi par exemple « une idée de goûter », « où trouver du calcium » ou « mon bilan de la semaine ».',
  ])
}

export function encouragement(p: ProfileData) {
  const d = p.days[dkey()]
  const h = new Date().getHours()
  if (h >= 22) { const f = funLine('sleep', p.id, 0.5); if (f) return f }
  if (h < 10) { const f = funLine('morning', p.id, 0.25); if (f) return f }
  if (!d || (!d.entries.length && !d.water)) return funLine('empty', p.id, 0.2) ?? `Miaou ${p.name} ! Je t'attendais. On commence par un verre d'eau ? 💧`
  if (d.water >= p.settings.waterGoal) return 'Ton objectif d’eau est atteint, je ronronne de fierté ! 💧'
  if (d.entries.length >= 3) return 'Trois repas notés, quelle régularité ! Ton jardin fleurit. 🌷'
  if (d.mood !== undefined && d.mood <= 2) return 'Je vois que la journée est difficile. Prends soin de toi, une petite chose à la fois. Je reste à côté. 🐈'
  return 'Chaque petit geste compte. Je suis fier de toi. 🐾'
}
