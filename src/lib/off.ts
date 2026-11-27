// Open Food Facts : base collaborative libre (aucune clé nécessaire). Nécessite une connexion internet.
import type { Food, Nutrients } from './types'

const BASE = 'https://world.openfoodfacts.org'
const FIELDS = 'code,product_name,product_name_fr,brands,nutriments,serving_quantity,nutriscore_grade,image_front_small_url,allergens_tags'

type OffProduct = {
  code: string
  product_name?: string
  product_name_fr?: string
  brands?: string
  nutriments?: Record<string, number>
  serving_quantity?: number
  nutriscore_grade?: string
  image_front_small_url?: string
  allergens_tags?: string[]
}

const num = (v: unknown) => (typeof v === 'number' && !Number.isNaN(v) ? v : typeof v === 'string' && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined)

function toFood(p: OffProduct): (Food & { brand?: string; image?: string; nutriscore?: string }) | null {
  const n = p.nutriments ?? {}
  const per100: Nutrients = {}
  const set = (k: keyof Nutrients, v: number | undefined, factor = 1) => {
    if (v !== undefined) per100[k] = Math.round(v * factor * 100) / 100
  }
  set('kcal', num(n['energy-kcal_100g']) ?? (num(n['energy_100g']) !== undefined ? num(n['energy_100g'])! / 4.184 : undefined))
  set('prot', num(n['proteins_100g']))
  set('gluc', num(n['carbohydrates_100g']))
  set('lip', num(n['fat_100g']))
  set('sucres', num(n['sugars_100g']))
  set('fibres', num(n['fiber_100g']))
  set('sel', num(n['salt_100g']))
  // OFF exprime les vitamines et minéraux en grammes
  set('vitC', num(n['vitamin-c_100g']), 1000)
  set('vitD', num(n['vitamin-d_100g']), 1e6)
  set('vitB9', num(n['vitamin-b9_100g']), 1e6)
  set('vitB12', num(n['vitamin-b12_100g']), 1e6)
  set('fer', num(n['iron_100g']), 1000)
  set('calcium', num(n['calcium_100g']), 1000)
  set('magnesium', num(n['magnesium_100g']), 1000)
  set('potassium', num(n['potassium_100g']), 1000)
  set('zinc', num(n['zinc_100g']), 1000)
  const name = p.product_name_fr || p.product_name
  if (!name) return null
  const tags = (p.allergens_tags ?? []).map((t) => t.replace(/^en:/, '')).map((t) =>
    ({ milk: 'lactose', eggs: 'oeuf', nuts: 'fruits-a-coque', peanuts: 'arachide', fish: 'poisson', crustaceans: 'crustaces', soybeans: 'soja', 'sesame-seeds': 'sesame' } as Record<string, string>)[t] ?? t,
  )
  return {
    id: 'off-' + p.code,
    name,
    brand: p.brands?.split(',')[0],
    cat: 'Produit',
    per100,
    portion: Math.round(num(p.serving_quantity) ?? 100),
    portionLabel: num(p.serving_quantity) ? '1 portion' : '100 g',
    tags,
    source: 'off',
    image: p.image_front_small_url,
    nutriscore: p.nutriscore_grade,
  }
}

export async function offBarcode(code: string) {
  const r = await fetch(`${BASE}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`)
  if (!r.ok) return null
  const j = await r.json()
  if (j.status !== 1 || !j.product) return null
  return toFood({ ...j.product, code })
}

export async function offSearch(q: string, signal?: AbortSignal) {
  const url = `${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=15&lc=fr&cc=fr&fields=${FIELDS}`
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error('Open Food Facts ne répond pas')
  const j = await r.json()
  return ((j.products ?? []) as OffProduct[]).map(toFood).filter(Boolean) as NonNullable<ReturnType<typeof toFood>>[]
}
