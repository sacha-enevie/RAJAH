// Rapport pour les professionnels de santé, export CSV et rappels calendrier (.ics)
import { frDate, lastDays } from './dates'
import { mealLabel, totals } from './nutrition'
import type { ProfileData, Reminder } from './types'

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const BRISTOL = ['', '1 · très dur', '2 · dur', '3 · normal-ferme', '4 · normal', '5 · mou', '6 · très mou', '7 · liquide']

export function reportHtml(p: ProfileData, nDays: number, include: { meals: boolean; symptoms: boolean; cycle: boolean; wellbeing: boolean }) {
  const keys = lastDays(nDays)
  const rows = keys.map((k) => ({ k, d: p.days[k] })).filter((x) => x.d)
  const s = (v?: number) => (v === undefined ? '' : v)
  const symptomRows = rows
    .filter((x) => x.d!.symptoms || x.d!.mealSymptoms?.length)
    .map(({ k, d }) => {
      const sy = d!.symptoms ?? {}
      const ms = (d!.mealSymptoms ?? [])
        .map((m) => `${mealLabel(m.meal)}${m.delay ? ' (+' + esc(m.delay) + ')' : ''} : douleur ${s(m.pain)}, ballonnements ${s(m.bloating)}, nausée ${s(m.nausea)}${m.notes ? ' — ' + esc(m.notes) : ''}`)
        .join('<br>')
      return `<tr><td>${esc(frDate(k, { weekday: 'short', day: 'numeric', month: 'short' }))}</td><td>${s(sy.pain)}</td><td>${s(sy.bloating)}</td><td>${s(sy.fatigue)}</td><td>${s(sy.comfort)}</td><td>${sy.transit ? BRISTOL[sy.transit] : ''}</td><td>${esc(d!.period ?? '')}</td><td>${ms}${sy.notes ? '<br><i>' + esc(sy.notes) + '</i>' : ''}</td></tr>`
    })
    .join('')
  const mealRows = rows
    .map(({ k, d }) => {
      const t = totals(d!.entries).values
      const list = d!.entries.map((e) => `${mealLabel(e.meal)} : ${esc(e.name)} (${e.grams} g)`).join('<br>')
      return list ? `<tr><td>${esc(frDate(k, { weekday: 'short', day: 'numeric', month: 'short' }))}</td><td>${list}</td><td>${Math.round(t.prot ?? 0)} g</td><td>${Math.round(t.fibres ?? 0)} g</td><td>${d!.water} mL</td></tr>` : ''
    })
    .join('')
  const wellRows = rows
    .filter((x) => x.d!.mood !== undefined || x.d!.sleep !== undefined)
    .map(({ k, d }) => `<tr><td>${esc(frDate(k, { weekday: 'short', day: 'numeric', month: 'short' }))}</td><td>${s(d!.mood)}/5</td><td>${s(d!.energy)}/5</td><td>${s(d!.sleep)} h</td><td>${s(d!.activity)} min</td></tr>`)
    .join('')
  const avg = (f: (x: (typeof rows)[number]) => number | undefined) => {
    const v = rows.map(f).filter((x): x is number => x !== undefined)
    return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '—'
  }
  const r = p.settings.recovery
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Suivi ${esc(p.name)}</title>
<style>body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#2f2d2a;margin:24px;font-size:12px}h1{font-size:20px;margin:0}h2{font-size:14px;margin:22px 0 6px;color:#5d7a58}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f3efe7}.note{background:#f7f3ff;border-radius:8px;padding:8px 10px;margin-top:10px}.muted{color:#777}@media print{button{display:none}}</style></head><body>
<button onclick="print()" style="float:right;padding:8px 14px;border-radius:10px;border:0;background:#8FA98A;color:#fff">Imprimer / PDF</button>
<h1>Suivi de ${esc(p.name)}${p.answers.age ? ', ' + p.answers.age + ' ans' : ''}</h1>
<div class="muted">Période : ${esc(frDate(keys[0], { day: 'numeric', month: 'long', year: 'numeric' }))} au ${esc(frDate(keys.at(-1)!, { day: 'numeric', month: 'long', year: 'numeric' }))} · généré par l'application Rajah le ${new Date().toLocaleDateString('fr-FR')}</div>
<div class="note">Données saisies par la patiente elle-même, à titre informatif. Ce document ne constitue pas un diagnostic. Échelles : 0 = aucun, 10 = maximal ; transit selon l'échelle de Bristol.</div>
${r.enabled ? `<h2>Mode récupération</h2><p>Depuis : ${esc(r.since ?? '—')}<br>Consignes notées : ${esc(r.doctorNotes || '—')}${r.avoid.length ? '<br>À éviter : ' + esc(r.avoid.join(', ')) : ''}</p>` : ''}
${include.symptoms ? `<h2>Symptômes</h2><p>Moyennes : douleur ${avg((x) => x.d!.symptoms?.pain)}/10 · ballonnements ${avg((x) => x.d!.symptoms?.bloating)}/10 · fatigue ${avg((x) => x.d!.symptoms?.fatigue)}/10 · confort digestif ${avg((x) => x.d!.symptoms?.comfort)}/10</p>
<table><tr><th>Jour</th><th>Douleur</th><th>Ballon.</th><th>Fatigue</th><th>Confort</th><th>Transit</th><th>Règles</th><th>Après les repas / notes</th></tr>${symptomRows || '<tr><td colspan=8 class=muted>Aucune donnée</td></tr>'}</table>` : ''}
${include.cycle && p.periods.length ? `<h2>Cycle</h2><p>${p.periods.slice(-8).map((x) => esc(frDate(x.start, { day: 'numeric', month: 'short' })) + (x.end ? ' → ' + esc(frDate(x.end, { day: 'numeric', month: 'short' })) : '')).join(' · ')}</p>${Object.entries(p.days).filter(([, d]) => d.cycleNote).sort().slice(-10).map(([k, d]) => `<p class="small">${esc(frDate(k, { day: 'numeric', month: 'short' }))} : ${esc(d.cycleNote!)}</p>`).join('')}` : ''}
${include.wellbeing ? `<h2>Bien-être</h2><table><tr><th>Jour</th><th>Humeur</th><th>Énergie</th><th>Sommeil</th><th>Activité</th></tr>${wellRows || '<tr><td colspan=5 class=muted>Aucune donnée</td></tr>'}</table>` : ''}
${include.meals ? `<h2>Alimentation</h2><table><tr><th>Jour</th><th>Repas</th><th>Protéines</th><th>Fibres</th><th>Eau</th></tr>${mealRows || '<tr><td colspan=5 class=muted>Aucune donnée</td></tr>'}</table>` : ''}
</body></html>`
}

export function csv(p: ProfileData, nDays: number) {
  const head = ['date', 'humeur', 'energie', 'sommeil_h', 'eau_ml', 'poids', 'douleur', 'ballonnements', 'fatigue', 'confort', 'transit_bristol', 'regles', 'proteines_g', 'fibres_g', 'kcal', 'repas']
  const lines = lastDays(nDays).map((k) => {
    const d = p.days[k]
    if (!d) return null
    const t = totals(d.entries).values
    const v = [k, d.mood, d.energy, d.sleep, d.water, d.weight, d.symptoms?.pain, d.symptoms?.bloating, d.symptoms?.fatigue, d.symptoms?.comfort, d.symptoms?.transit, d.period, t.prot?.toFixed(1), t.fibres?.toFixed(1), t.kcal?.toFixed(0), d.entries.map((e) => `${e.name} ${e.grams}g`).join(' / ')]
    return v.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(';')
  })
  return '﻿' + [head.join(';'), ...lines.filter(Boolean)].join('\n')
}

const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
/** Rappels sous forme d'événements récurrents : ils sonnent sur l'iPhone même app fermée */
export function remindersIcs(rs: Reminder[]) {
  const now = new Date()
  const stamp = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const ev = rs
    .filter((r) => r.enabled && r.days.length)
    .map((r) => {
      const [h, m] = r.time.split(':')
      return [
        'BEGIN:VEVENT',
        `UID:rajah-${r.id}-${date}@rajah`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${date}T${h}${m}00`,
        `DURATION:PT5M`,
        `RRULE:FREQ=WEEKLY;BYDAY=${r.days.map((d) => ICS_DAYS[d]).join(',')}`,
        `SUMMARY:Rajah · ${r.label.replace(/[,;]/g, ' ')}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${r.label.replace(/[,;]/g, ' ')}`,
        'TRIGGER:PT0M',
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n')
    })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rajah//FR', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n')
}

/** Partage (feuille de partage iOS) ou téléchargement d'un fichier */
export async function shareFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const file = new File([blob], name, { type })
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: name })
      return
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return
  }
  try {
    const dl = await (window.claude?.use('downloads') as Promise<{ save: (o: { filename: string; data: Blob }) => Promise<void> } | null> | undefined)
    if (dl) {
      await dl.save({ filename: name, data: blob })
      return
    }
  } catch {
    /* repli */
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
