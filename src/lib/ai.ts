// Coach IA « Rajah ». Trois façons de joindre Claude, dans cet ordre :
// 1. l'aperçu publié sur claude.ai (capacité « sample », sans clé, sur le compte de la personne qui regarde) ;
// 2. le serveur Rajah (dossier /server) qui garde la clé ANTHROPIC_API_KEY côté serveur ;
// 3. sinon, un coach local (règles + base de recettes) qui fonctionne hors-ligne.

import { lastDays } from './dates'
import { MICROS, NUTRIENTS, needs, totals } from './nutrition'
import type { ChatMsg, NutrientKey, Nutrients, ProfileData } from './types'

type SampleFn = ((input: unknown, opts?: Record<string, unknown>) => Promise<{ text: string }>) & {
  json: (input: unknown, opts?: Record<string, unknown>) => Promise<unknown>
}

declare global {
  interface Window {
    claude?: { use: (name: string) => Promise<unknown> }
  }
}

let samplePromise: Promise<SampleFn | null> | undefined
function getSample(): Promise<SampleFn | null> {
  if (!samplePromise) {
    samplePromise = window.claude?.use ? (window.claude.use('sample') as Promise<SampleFn | null>).catch(() => null) : Promise.resolve(null)
  }
  return samplePromise
}

export const serverUrl = () => {
  try {
    return localStorage.getItem('rajah:server') ?? (import.meta.env.VITE_RAJAH_SERVER as string | undefined) ?? ''
  } catch {
    return ''
  }
}

export type AiMode = 'claude' | 'server' | 'local'
let modeCache: AiMode | undefined
export async function aiMode(): Promise<AiMode> {
  if (modeCache) return modeCache
  if (await getSample()) return (modeCache = 'claude')
  const url = serverUrl()
  if (url) {
    try {
      const r = await fetch(url.replace(/\/$/, '') + '/api/health')
      if (r.ok && (await r.json()).ai) return (modeCache = 'server')
    } catch {
      /* hors-ligne */
    }
  }
  return (modeCache = 'local')
}
export const resetAiMode = () => (modeCache = undefined)

export const SAFETY = `Tu es Rajah, un chat bienveillant et le coach nutrition et bien-être d'une application familiale française.
Tu tutoies, tu écris en français, avec chaleur et un peu d'humour félin (sans en abuser), en réponses courtes et concrètes.
Règles impératives :
- Tu ne poses JAMAIS de diagnostic médical et tu ne prescris rien (ni médicament, ni complément à dose précise, ni régime médical).
- Si un symptôme est inquiétant (douleur intense ou inhabituelle, fièvre, sang, vomissements répétés, perte de poids involontaire), tu invites à contacter un médecin ou le 15.
- Tu ne proposes jamais de restriction calorique sévère, de jeûne, de régime « détox » ou de perte de poids rapide. Tu valorises ce qu'on ajoute, pas ce qu'on retire.
- Tu respectes strictement les allergies, intolérances, aversions et le régime alimentaire indiqués.
- En mode récupération (par exemple après une opération digestive), les consignes de l'équipe médicale priment toujours : tu les rappelles, tu ne proposes aucune restriction calorique et tu invites à valider tout changement avec les médecins.
- Tu ne culpabilises jamais. Tu restes attentif aux signes de rapport difficile à la nourriture et tu orientes avec douceur vers un professionnel si besoin.`

/** Résumé du profil et des 7 derniers jours, transmis au coach */
export const NOTE_LABELS: Record<string, string> = { goals: 'objectifs', eating: 'alimentation au quotidien', favorites: 'plats préférés', dislikes: 'ce que je n’aime pas', allergies: 'allergies et intolérances', health: 'santé', sleep: 'sommeil et activité', motivation: 'motivation' }

export function profileContext(p: ProfileData) {
  const a = p.answers
  const r = p.settings.recovery
  const { targets } = needs(p)
  const days = lastDays(7).map((k) => p.days[k]).filter(Boolean)
  const avg: Partial<Record<NutrientKey, number>> = {}
  if (days.length) {
    const keys: NutrientKey[] = ['prot', 'fibres', 'sucres', ...MICROS]
    keys.forEach((k) => {
      const s = days.reduce((acc, d) => acc + (totals(d!.entries).values[k] ?? 0), 0)
      avg[k] = Math.round(s / days.length)
    })
  }
  const lines = [
    `Prénom : ${p.name}${a.age ? `, ${a.age} ans` : ''}.`,
    a.goals.length ? `Objectifs : ${a.goals.join(', ')}.` : '',
    a.diet ? `Régime : ${a.diet}.` : '',
    a.favorites.length ? `Aime : ${a.favorites.join(', ')}.` : '',
    a.dislikes.length ? `N'aime pas : ${a.dislikes.join(', ')}.` : '',
    a.allergies.length ? `ALLERGIES : ${a.allergies.join(', ')}.` : '',
    a.intolerances.length ? `Intolérances : ${a.intolerances.join(', ')}.` : '',
    a.health.length ? `Contexte santé déclaré : ${a.health.join(', ')}.` : '',
    a.habits.length ? `Habitudes : ${a.habits.join(', ')}.` : '',
    a.motivation ? `Motivation : ${a.motivation}.` : '',
    ...Object.entries(a.notes ?? {}).filter(([, v]) => v.trim()).map(([k, v]) => `Précision (${NOTE_LABELS[k] ?? k}) : « ${v.trim().slice(0, 500)} ».`),
    r.enabled
      ? `MODE RÉCUPÉRATION ACTIF. Consignes des médecins notées : « ${r.doctorNotes || 'non renseignées'} ». ${r.smallMeals ? 'Petits repas fractionnés. ' : ''}${r.softTextures ? 'Textures douces. ' : ''}${r.lowFiberPhase ? 'Phase pauvre en fibres prescrite. ' : ''}${r.avoid.length ? 'À éviter selon les médecins : ' + r.avoid.join(', ') + '.' : ''}`
      : '',
    days.length
      ? `Moyennes des ${days.length} derniers jours notés : ` +
        Object.entries(avg)
          .map(([k, v]) => `${NUTRIENTS[k as NutrientKey].label} ${v} ${NUTRIENTS[k as NutrientKey].unit} (repère ${targets[k as NutrientKey] ?? '?'})`)
          .join(', ')
      : "Pas encore de repas notés cette semaine.",
    days.length ? `Hydratation moyenne : ${Math.round(days.reduce((s, d) => s + d!.water, 0) / days.length)} mL.` : '',
  ]
  return lines.filter(Boolean).join('\n')
}

async function serverCall(body: Record<string, unknown>) {
  const r = await fetch(serverUrl().replace(/\/$/, '') + '/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'Le coach est indisponible')
  return r.json() as Promise<{ text?: string; json?: unknown }>
}

export async function chat(p: ProfileData, history: ChatMsg[], onText?: (t: string) => void): Promise<string> {
  const mode = await aiMode()
  const recent = history.slice(-12).map((m) => ({ role: m.role, content: m.text }))
  const preface = `${SAFETY}\n\nContexte de l'utilisatrice :\n${profileContext(p)}\n\n---\n`
  if (mode === 'claude') {
    const sample = (await getSample())!
    const turns = recent.map((m, i) => (i === 0 && m.role === 'user' ? { ...m, content: preface + m.content } : m))
    if (turns[0]?.role !== 'user') turns.unshift({ role: 'user', content: preface + 'Bonjour Rajah !' })
    const res = await sample(turns, { onText: ({ text }: { text: string }) => onText?.(text), cache: false })
    return res.text
  }
  if (mode === 'server') {
    const res = await serverCall({ task: 'chat', system: `${SAFETY}\n\nContexte de l'utilisatrice :\n${profileContext(p)}`, messages: recent })
    return res.text ?? ''
  }
  throw new Error('local')
}

export interface AiFood {
  name: string
  grams: number
  per100?: Nutrients
}

const FOOD_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          grams: { type: 'number' },
          kcal: { type: 'number' }, prot: { type: 'number' }, gluc: { type: 'number' }, lip: { type: 'number' },
          sucres: { type: 'number' }, fibres: { type: 'number' },
        },
        required: ['name', 'grams', 'kcal', 'prot', 'gluc', 'lip', 'sucres', 'fibres'],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
}

const FOOD_PROMPT = `Identifie les aliments et estime leur quantité en grammes. Utilise des noms simples en français (ex. « Riz blanc cuit », « Blanc de poulet cuit », « Brocoli cuit »).
Pour chaque aliment, donne aussi une estimation des valeurs POUR 100 g : kcal, prot, gluc, lip, sucres, fibres.
Réponds UNIQUEMENT en JSON : {"items":[{"name":"...","grams":120,"kcal":0,"prot":0,"gluc":0,"lip":0,"sucres":0,"fibres":0}]}`

const toItems = (raw: unknown): AiFood[] => {
  const items = (raw as { items?: Record<string, unknown>[] })?.items ?? []
  return items
    .filter((x) => x && typeof x.name === 'string')
    .map((x) => ({
      name: String(x.name),
      grams: Math.max(1, Math.round(Number(x.grams) || 100)),
      per100: Object.fromEntries(['kcal', 'prot', 'gluc', 'lip', 'sucres', 'fibres'].filter((k) => typeof x[k] === 'number').map((k) => [k, x[k] as number])) as Nutrients,
    }))
}

export async function analyzePhoto(image: Blob): Promise<AiFood[]> {
  const mode = await aiMode()
  if (mode === 'claude') {
    const sample = (await getSample())!
    return toItems(await sample.json(`Voici la photo d'une assiette. ${FOOD_PROMPT}`, { images: [image] }))
  }
  if (mode === 'server') {
    const data = await blobToB64(image)
    return toItems((await serverCall({ task: 'foods', prompt: `Voici la photo d'une assiette. ${FOOD_PROMPT}`, image: { data, media_type: image.type || 'image/jpeg' }, schema: FOOD_SCHEMA })).json)
  }
  throw new Error('local')
}

export async function analyzeText(text: string): Promise<AiFood[]> {
  const mode = await aiMode()
  const prompt = `Repas décrit par l'utilisatrice : « ${text} ». ${FOOD_PROMPT}`
  if (mode === 'claude') return toItems(await (await getSample())!.json(prompt))
  if (mode === 'server') return toItems((await serverCall({ task: 'foods', prompt, schema: FOOD_SCHEMA })).json)
  throw new Error('local')
}

export async function freeText(p: ProfileData, instruction: string, onText?: (t: string) => void): Promise<string> {
  const mode = await aiMode()
  const prompt = `${SAFETY}\n\nContexte de l'utilisatrice :\n${profileContext(p)}\n\n${instruction}`
  if (mode === 'claude') return (await (await getSample())!(prompt, { onText: ({ text }: { text: string }) => onText?.(text) })).text
  if (mode === 'server') return (await serverCall({ task: 'chat', system: SAFETY + '\n\n' + profileContext(p), messages: [{ role: 'user', content: instruction }] })).text ?? ''
  throw new Error('local')
}

export async function blobToB64(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer())
  let s = ''
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(s)
}

/** Réduit une photo avant envoi (plus rapide, moins de données) */
export async function shrinkImage(file: Blob, max = 1024): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale)
    c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    return await new Promise((res) => c.toBlob((b) => res(b ?? file), 'image/jpeg', 0.82))
  } catch {
    return file
  }
}
