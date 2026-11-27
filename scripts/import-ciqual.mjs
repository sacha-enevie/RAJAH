// Convertit la table CIQUAL officielle (export CSV « ; ») en JSON utilisable par Rajah.
// Usage : node scripts/import-ciqual.mjs Table_Ciqual.csv > src/data/ciqual-full.json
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
  group: col('alim_grp_nom_fr'),
  kcal: col('energie', 'kcal'),
  prot: col('protéines', 'jones') >= 0 ? col('protéines', 'jones') : col('protéines'),
  gluc: col('glucides'),
  lip: col('lipides'),
  sucres: col('sucres'),
  fibres: col('fibres'),
  sel: col('sel chlorure'),
  vitC: col('vitamine c'),
  vitD: col('vitamine d'),
  vitB9: col('b9'),
  vitB12: col('b12'),
  fer: col('fer'),
  calcium: col('calcium'),
  magnesium: col('magnésium'),
  potassium: col('potassium'),
  zinc: col('zinc'),
}
// « traces » => 0 ; « < 0,5 » => moitié du seuil ; « - » => indisponible
const num = (v) => {
  if (v === undefined) return undefined
  v = v.trim().replace(',', '.')
  if (!v || v === '-') return undefined
  if (/^traces$/i.test(v)) return 0
  const lt = v.match(/^<\s*([\d.]+)/)
  if (lt) return Number(lt[1]) / 2
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const foods = rows.slice(1).filter((r) => r[C.name]).map((r) => {
  const per100 = {}
  for (const k of Object.keys(C)) {
    if (k === 'name' || k === 'group' || C[k] < 0) continue
    const v = num(r[C[k]])
    if (v !== undefined) per100[k] = Math.round(v * 100) / 100
  }
  return { id: 'ciq-' + slug(r[C.name]), name: r[C.name], cat: r[C.group] || 'CIQUAL', per100, portion: 100, portionLabel: '100 g', source: 'ciqual' }
})
process.stdout.write(JSON.stringify(foods))
console.error(`${foods.length} aliments convertis.`)
