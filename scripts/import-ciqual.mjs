// Convertit la table CIQUAL officielle (ANSES, export CSV « ; ») en JSON compact pour Rajah.
// Usage : node scripts/import-ciqual.mjs Table_Ciqual.csv > src/data/ciqual-full.json
// Format produit : { k: [nutriments], g: [catégories], f: [[nom, idxCatégorie, portion, v1, v2, …]] }
import fs from 'node:fs'

const file = process.argv[2]
if (!file) {
  console.error('Usage : node scripts/import-ciqual.mjs <fichier.csv>')
  process.exit(1)
}
const text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '')

function parseCsv(src, sep = ';') {
  const rows = []
  let row = [], cell = '', q = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (q) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === sep) { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

const rows = parseCsv(text)
const head = rows[0].map((h) => h.toLowerCase())
const col = (...keys) => head.findIndex((h) => keys.every((k) => h.includes(k)))
const C = {
  name: col('alim_nom_fr'),
  grp: col('alim_grp_nom_fr'),
  ssgrp: col('alim_ssgrp_nom_fr'),
}
const N = {
  kcal: col('energie', 'règlement', 'kcal'),
  prot: col('protéines', 'jones'),
  gluc: col('glucides'),
  lip: col('lipides'),
  sucres: col('sucres ('),
  fibres: col('fibres alimentaires'),
  sel: col('sel chlorure'),
  vitC: col('vitamine c'),
  vitD: col('vitamine d'),
  vitB9: col('b9'),
  vitB12: col('b12'),
  fer: col('fer ('),
  calcium: col('calcium'),
  magnesium: col('magnésium'),
  potassium: col('potassium'),
  zinc: col('zinc'),
}
for (const [k, i] of Object.entries({ ...C, ...N })) if (i < 0) console.error('Colonne introuvable :', k)

// « traces » => 0 ; « < 0,5 » => moitié du seuil ; « - » => indisponible
const num = (v) => {
  if (v === undefined) return null
  v = v.trim().replace(',', '.')
  if (!v || v === '-') return null
  if (/^traces$/i.test(v)) return 0
  const lt = v.match(/^<\s*([\d.]+)/)
  if (lt) return Number(lt[1]) / 2
  const n = Number(v)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null
}

// portion habituelle selon la sous-catégorie (modifiable dans l'app)
const PORTION = [
  [/fromages/, 30], [/beurres|margarines|huiles|autres matières grasses/, 10], [/épices|herbes|sels|condiments/, 5],
  [/sucres, miels|confitures/, 20], [/chocolats|confiseries|biscuits/, 25], [/pains/, 50], [/viennoiseries/, 60],
  [/céréales de petit-déjeuner|barres/, 30], [/fruits à coque/, 30], [/sauces/, 30], [/laits$|boissons|eaux|boisson/, 200],
  [/produits laitiers frais/, 125], [/fruits$/, 150], [/légumes$|légumineuses|pommes de terre|pâtes, riz/, 150],
  [/viandes|poissons|charcuteries|mollusques/, 120], [/œufs/, 50], [/plats composés|pizzas|soupes|sandwichs|salades composées/, 250],
  [/gâteaux|desserts|glaces|sorbets/, 80],
]
const portionOf = (ss) => PORTION.find(([re]) => re.test(ss))?.[1] ?? 100

const keys = Object.keys(N)
const groups = []
const gi = (g) => { let i = groups.indexOf(g); if (i < 0) { groups.push(g); i = groups.length - 1 } return i }
const seen = new Set()
const foods = []
for (const r of rows.slice(1)) {
  const name = r[C.name]?.trim()
  if (!name || seen.has(name)) continue
  seen.add(name)
  const ss = (r[C.ssgrp] && r[C.ssgrp] !== '-' ? r[C.ssgrp] : r[C.grp]) || 'divers'
  foods.push([name, gi(ss), portionOf(ss), ...keys.map((k) => num(r[N[k]]))])
}
process.stdout.write(JSON.stringify({ k: keys, g: groups, f: foods }))
console.error(`${foods.length} aliments convertis.`)
