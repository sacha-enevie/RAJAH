// Serveur familial Rajah (facultatif)
// - synchronisation entre les iPhone de Laurence et d'Elena (coffres chiffrés de bout en bout : illisibles par le serveur)
// - jardin commun et encouragements (uniquement ce que chacune a choisi de partager)
// - coach IA : la clé ANTHROPIC_API_KEY reste ici, jamais dans l'application
//
// Variables d'environnement :
//   PORT                 (défaut 8787)
//   RAJAH_INVITE         code d'invitation demandé à la création des comptes (obligatoire pour s'inscrire)
//   RAJAH_ORIGIN         origine autorisée (ex. https://sacha-enevie.github.io), défaut « * »
//   RAJAH_DATA           fichier de données (défaut ./data/rajah.json)
//   ANTHROPIC_API_KEY    clé API Claude (facultatif : sans elle, l'app utilise son coach hors-ligne)
//   CLAUDE_MODEL         modèle (défaut claude-opus-5-5)

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import Anthropic from '@anthropic-ai/sdk'

const PORT = Number(process.env.PORT ?? 8787)
const ORIGIN = process.env.RAJAH_ORIGIN ?? '*'
const INVITE = process.env.RAJAH_INVITE ?? ''
const DATA = process.env.RAJAH_DATA ?? path.join(path.dirname(new URL(import.meta.url).pathname), 'data', 'rajah.json')
const MODEL = process.env.CLAUDE_MODEL ?? 'claude-opus-5-5'
const anthropic = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null
const PROFILES = new Set(['laurence', 'elena', 'sacha'])

// ---------- stockage JSON (suffisant pour une famille) ----------
fs.mkdirSync(path.dirname(DATA), { recursive: true })
let db = { families: {}, tokens: {} }
try {
  db = JSON.parse(fs.readFileSync(DATA, 'utf8'))
} catch {
  /* premier démarrage */
}
let writing = Promise.resolve()
const save = () => {
  writing = writing.then(() => fs.promises.writeFile(DATA + '.tmp', JSON.stringify(db)).then(() => fs.promises.rename(DATA + '.tmp', DATA)))
  return writing
}

// ---------- utilitaires ----------
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k.toString('base64')))))
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex')
const attempts = new Map() // limitation des tentatives de connexion
function limited(key, max = 8, windowMs = 15 * 60_000) {
  const now = Date.now()
  const list = (attempts.get(key) ?? []).filter((t) => now - t < windowMs)
  list.push(now)
  attempts.set(key, list)
  return list.length > max
}

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': ORIGIN,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

async function readBody(req, limit = 8 * 1024 * 1024) {
  let size = 0
  const chunks = []
  for await (const c of req) {
    size += c.length
    if (size > limit) throw Object.assign(new Error('Requête trop volumineuse'), { status: 413 })
    chunks.push(c)
  }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}
}

function auth(req) {
  const t = (req.headers.authorization ?? '').replace(/^Bearer /, '')
  const s = t && db.tokens[sha(t)]
  if (!s || s.exp < Date.now()) return null
  return s
}

const famKey = (f) => String(f ?? '').trim().toLowerCase().slice(0, 60)

// ---------- IA ----------
async function ai(body) {
  if (!anthropic) throw Object.assign(new Error('Coach IA non configuré sur le serveur'), { status: 503 })
  const system = String(body.system ?? '').slice(0, 20_000)
  let messages
  let output_config = { effort: 'low' }
  if (body.task === 'foods') {
    const content = []
    if (body.image?.data) content.push({ type: 'image', source: { type: 'base64', media_type: body.image.media_type ?? 'image/jpeg', data: body.image.data } })
    content.push({ type: 'text', text: String(body.prompt ?? '').slice(0, 4000) })
    messages = [{ role: 'user', content }]
    if (body.schema) output_config = { ...output_config, format: { type: 'json_schema', schema: body.schema } }
  } else {
    messages = (Array.isArray(body.messages) ? body.messages : [])
      .slice(-16)
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }))
    while (messages.length && messages[0].role !== 'user') messages.shift()
    if (!messages.length || messages.at(-1).role !== 'user') throw Object.assign(new Error('Message invalide'), { status: 400 })
  }
  const response = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    system: system || undefined,
    messages,
    output_config,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
  })
  if (response.stop_reason === 'refusal') return { text: 'Je préfère ne pas répondre à cette question. Parles-en à un professionnel de santé. 🐾' }
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
  if (body.task === 'foods') {
    try {
      return { json: JSON.parse(text) }
    } catch {
      return { json: { items: [] } }
    }
  }
  return { text }
}

// ---------- routes ----------
const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {})
  const url = new URL(req.url ?? '/', 'http://x')
  const ip = req.headers['x-forwarded-for']?.toString().split(',')[0] ?? req.socket.remoteAddress
  try {
    if (url.pathname === '/api/health') return send(res, 200, { ok: true, ai: !!anthropic, sync: true })

    if (url.pathname === '/api/auth/register' || url.pathname === '/api/auth/login') {
      if (limited('auth:' + ip)) return send(res, 429, { error: 'Trop de tentatives, réessaie dans 15 minutes.' })
      const { family, profile, password, invite } = await readBody(req, 10_000)
      const f = famKey(family)
      if (!f || !PROFILES.has(profile) || typeof password !== 'string' || password.length < 10) return send(res, 400, { error: 'Informations incomplètes (mot de passe : 10 caractères minimum).' })
      const fam = (db.families[f] ??= { users: {}, shared: { snapshots: {}, cheers: [] } })
      if (url.pathname.endsWith('register')) {
        if (!INVITE || invite !== INVITE) return send(res, 403, { error: 'Code d’invitation incorrect.' })
        if (fam.users[profile]) return send(res, 409, { error: 'Ce profil existe déjà : utilise « Me connecter ».' })
        const salt = crypto.randomBytes(16).toString('base64')
        const encSalt = crypto.randomBytes(16).toString('base64') // sel de la clé de chiffrement côté client
        fam.users[profile] = { salt, hash: await scrypt(password, salt), encSalt, vault: null }
      } else {
        const u = fam.users[profile]
        if (!u || (await scrypt(password, u.salt)) !== u.hash) return send(res, 401, { error: 'Identifiants incorrects.' })
      }
      const token = crypto.randomBytes(32).toString('base64url')
      db.tokens[sha(token)] = { family: f, profile, exp: Date.now() + 180 * 86400_000 }
      await save()
      return send(res, 200, { token, salt: fam.users[profile].encSalt })
    }

    if (url.pathname === '/api/ai' && req.method === 'POST') {
      if (limited('ai:' + ip, 60, 60 * 60_000)) return send(res, 429, { error: 'Le coach fait une petite sieste, réessaie plus tard.' })
      return send(res, 200, await ai(await readBody(req)))
    }

    const s = auth(req)
    if (!s) return send(res, 401, { error: 'Non connectée' })
    const fam = db.families[s.family]
    const me = fam.users[s.profile]

    if (url.pathname === '/api/vault') {
      if (req.method === 'GET') return send(res, 200, { sealed: me.vault?.sealed ?? null, updatedAt: me.vault?.updatedAt })
      if (req.method === 'PUT') {
        const { sealed, updatedAt } = await readBody(req)
        if (!sealed?.iv || !sealed?.data) return send(res, 400, { error: 'Coffre invalide' })
        me.vault = { sealed, updatedAt: updatedAt ?? new Date().toISOString() }
        await save()
        return send(res, 200, { ok: true })
      }
    }

    if (url.pathname === '/api/shared') {
      if (req.method === 'GET') return send(res, 200, fam.shared)
      if (req.method === 'PUT') {
        const { snapshot, cheers } = await readBody(req, 200_000)
        if (snapshot && snapshot.id === s.profile) fam.shared.snapshots[s.profile] = snapshot
        if (Array.isArray(cheers)) {
          const ids = new Set(fam.shared.cheers.map((c) => c.id))
          cheers.filter((c) => c.from === s.profile && !ids.has(c.id)).forEach((c) => fam.shared.cheers.push(c))
          fam.shared.cheers = fam.shared.cheers.slice(-200)
        }
        await save()
        return send(res, 200, { ok: true })
      }
    }
    return send(res, 404, { error: 'Introuvable' })
  } catch (e) {
    console.error(e)
    return send(res, e.status ?? 500, { error: e.status ? e.message : 'Erreur du serveur' })
  }
})

server.listen(PORT, () => console.log(`🐈 Serveur Rajah sur http://localhost:${PORT} · IA ${anthropic ? 'activée (' + MODEL + ')' : 'désactivée'}`))
