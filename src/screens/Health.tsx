import { useEffect, useMemo, useState } from 'react'
import { useApp, XP } from '../store'
import { useNav } from '../nav'
import { Header } from './Today'
import { LineChart, Scale, Seg, SettingRow, Sheet } from '../components/ui'
import { addDays, daysBetween, dkey, frDate, lastDays, parseKey } from '../lib/dates'
import { mealLabel } from '../lib/nutrition'
import { csv, reportHtml, shareFile } from '../lib/export'
import type { MealType, SymptomLog } from '../lib/types'
import { funLine } from '../lib/fun'
import { cycleInfo, FLOWS, migratePeriods, rebuildPeriods, type Flow } from '../lib/cycle'

const BRISTOL = [
  { n: 1, e: '🪨', l: 'Très dur' },
  { n: 2, e: '🥜', l: 'Dur' },
  { n: 3, e: '🌭', l: 'Ferme' },
  { n: 4, e: '🍌', l: 'Normal' },
  { n: 5, e: '☁️', l: 'Mou' },
  { n: 6, e: '🥣', l: 'Très mou' },
  { n: 7, e: '💧', l: 'Liquide' },
]

const FIELDS: { k: keyof SymptomLog; label: string; emoji: string; inverse: boolean }[] = [
  { k: 'pain', label: 'Douleurs', emoji: '⚡', inverse: true },
  { k: 'bloating', label: 'Ballonnements', emoji: '🎈', inverse: true },
  { k: 'fatigue', label: 'Fatigue', emoji: '🪫', inverse: true },
  { k: 'nausea', label: 'Nausées', emoji: '🌀', inverse: true },
  { k: 'comfort', label: 'Confort digestif', emoji: '🫶', inverse: false },
]

function RedFlags() {
  return (
    <div className="card rose small">
      <b>🚨 Quand appeler sans attendre ?</b>
      <div style={{ marginTop: 4 }}>Douleur forte ou inhabituelle, fièvre, vomissements répétés, sang dans les selles, ventre dur et gonflé, ou si quelque chose t’inquiète : appelle ton chirurgien, ton médecin ou le <b>15</b>. Rajah ne remplace jamais un avis médical.</div>
    </div>
  )
}

function SymptomsToday() {
  const { data, updateDay, award, showToast } = useApp()
  const day = data!.days[dkey()]
  const [s, setS] = useState<SymptomLog>(day?.symptoms ?? {})
  const [period, setPeriod] = useState(day?.period)
  const save = () => {
    updateDay((d) => {
      d.symptoms = s
      d.period = period
    })
    award('symptoms', XP.symptoms)
    showToast('Merci d’avoir écouté ton corps 🫶', '📝')
  }
  return (
    <div className="stack">
      <div className="card stack" style={{ gap: 14 }}>
        <div className="h3">Comment te sens-tu aujourd’hui ?</div>
        {FIELDS.map((f) => (
          <div key={f.k} className="stack" style={{ gap: 6 }}>
            <div className="row between small"><span>{f.emoji} {f.label}</span><b>{s[f.k] ?? '—'}/10</b></div>
            <Scale value={s[f.k] as number | undefined} inverse={f.inverse} onChange={(v) => setS({ ...s, [f.k]: v })} />
          </div>
        ))}
        {data!.settings.menopauseTracking && (
          <div className="stack" style={{ gap: 6 }}>
            <div className="row between small"><span>🔥 Bouffées de chaleur</span><b>{s.hotFlashes ?? '—'}/10</b></div>
            <Scale value={s.hotFlashes} inverse onChange={(v) => setS({ ...s, hotFlashes: v })} />
          </div>
        )}
        <div className="stack" style={{ gap: 6 }}>
          <div className="small">🚽 Transit (échelle de Bristol)</div>
          <div className="row" style={{ gap: 4 }}>
            {BRISTOL.map((b) => (
              <button key={b.n} onClick={() => { setS({ ...s, transit: s.transit === b.n ? undefined : b.n }); const f = s.transit !== b.n && funLine('transit', data!.id, 0.3); if (f) useApp.getState().showToast(f, '💩') }} className="grow center"
                style={{ padding: '6px 0', borderRadius: 12, background: s.transit === b.n ? 'var(--accent-l)' : 'var(--sand)', border: s.transit === b.n ? '2px solid var(--accent)' : '2px solid transparent' }}>
                <div style={{ fontSize: 20 }}>{b.e}</div>
                <div style={{ fontSize: 9 }} className="muted">{b.l}</div>
              </button>
            ))}
          </div>
        </div>
        {data!.settings.cycleTracking && (
          <div className="stack" style={{ gap: 6 }}>
            <div className="small">🌙 Règles aujourd’hui</div>
            <div className="chips">
              {(['spotting', 'leger', 'moyen', 'abondant'] as const).map((p) => (
                <button key={p} className={`chip ${period === p ? 'on' : ''}`} onClick={() => setPeriod(period === p ? undefined : p)}>{{ spotting: 'Spotting', leger: 'Léger', moyen: 'Moyen', abondant: 'Abondant' }[p]}</button>
              ))}
            </div>
          </div>
        )}
        <textarea className="input" placeholder="Notes libres (ce que tu as ressenti, un médicament pris, un événement…)" value={s.notes ?? ''} onChange={(e) => setS({ ...s, notes: e.target.value })} />
        <button className="btn block" onClick={save}>Enregistrer</button>
      </div>
      {(day?.mealSymptoms?.length ?? 0) > 0 && (
        <div className="card">
          <div className="h3" style={{ marginBottom: 6 }}>Après les repas</div>
          {day!.mealSymptoms!.map((m, i) => (
            <div key={i} className="list-row small">
              <b>{mealLabel(m.meal)}</b>
              <span className="grow muted">{m.delay ? `+${m.delay} · ` : ''}douleur {m.pain ?? '—'} · ballonnements {m.bloating ?? '—'} · confort {m.comfort ?? '—'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function MealSymptomSheet() {
  const { symptomFor, set } = useNav()
  const { updateDay, award, showToast } = useApp()
  const [s, setS] = useState<SymptomLog & { delay?: string }>({ delay: '30 min' })
  if (!symptomFor) return null
  const close = () => {
    set({ symptomFor: undefined })
    setS({ delay: '30 min' })
  }
  const save = () => {
    updateDay((d) => {
      d.mealSymptoms = [...(d.mealSymptoms ?? []).filter((m) => !(m.meal === symptomFor && m.delay === s.delay)), { ...s, meal: symptomFor as MealType, at: new Date().toISOString() }]
    })
    award(`mealsym-${symptomFor}`, XP.symptoms)
    showToast('Ressenti noté 🫶')
    close()
  }
  return (
    <Sheet open onClose={close} title={`Après le ${mealLabel(symptomFor).toLowerCase()}`}>
      <div className="stack" style={{ gap: 14 }}>
        <div className="small muted">Comment te sens-tu ? Ces notes t’aideront à repérer ce qui te réussit et à en parler avec tes médecins.</div>
        <Seg value={s.delay ?? '30 min'} options={['Tout de suite', '30 min', '1 h', '3 h'].map((x) => ({ id: x, label: x }))} onChange={(v) => setS({ ...s, delay: v })} />
        {FIELDS.filter((f) => f.k !== 'fatigue').map((f) => (
          <div key={f.k} className="stack" style={{ gap: 6 }}>
            <div className="row between small"><span>{f.emoji} {f.label}</span><b>{s[f.k] ?? '—'}/10</b></div>
            <Scale value={s[f.k] as number | undefined} inverse={f.inverse} onChange={(v) => setS({ ...s, [f.k]: v })} />
          </div>
        ))}
        <input className="input" placeholder="Une note ? (facultatif)" value={s.notes ?? ''} onChange={(e) => setS({ ...s, notes: e.target.value })} />
        <div className="row">
          <button className="btn white grow" onClick={close}>Plus tard</button>
          <button className="btn grow" onClick={save}>Enregistrer</button>
        </div>
      </div>
    </Sheet>
  )
}

const WD = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const FLOW_BG: Record<string, string> = { spotting: 'var(--rose-l)', leger: '#efc4c8', moyen: 'var(--rose)', abondant: 'var(--rose-d)' }

function Cycle() {
  const { data, update } = useApp()
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [sel, setSel] = useState<string>()
  useEffect(() => {
    // anciennes périodes notées avant le calendrier : on les reprend une fois
    if (data!.periods.length && !Object.values(data!.days).some((d) => d.period)) update((d) => { migratePeriods(d); rebuildPeriods(d) })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const info = cycleInfo(data!)
  const today = dkey()
  const todayFlow = data!.days[today]?.period
  const setFlow = (k: string, f?: Flow) => update((d) => {
    const day = (d.days[k] ??= { entries: [], water: 0 })
    day.period = f
    rebuildPeriods(d)
  })
  const first = (month.getDay() + 6) % 7
  const nDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const keys = Array.from({ length: nDays }, (_, i) => dkey(new Date(month.getFullYear(), month.getMonth(), i + 1)))
  const predicted = (k: string) => {
    if (!info.next || k < today) return false
    // prochaines règles et les deux cycles suivants
    for (let c = 0; c < 3; c++) {
      const s = dkey(addDays(parseKey(info.next), c * info.avg))
      const start = c === 0 && info.delay > 0 ? today : s
      if (k >= start && k <= dkey(addDays(parseKey(start), info.avgDuration - 1))) return true
    }
    return false
  }
  const fertile = (k: string) => {
    if (!info.ovulation || k < today) return false
    for (let c = 0; c < 3; c++) {
      const o = dkey(addDays(parseKey(info.ovulation), c * info.avg))
      if (k >= dkey(addDays(parseKey(o), -2)) && k <= dkey(addDays(parseKey(o), 1))) return true
    }
    return false
  }
  const selDay = sel ? data!.days[sel] : undefined
  return (
    <div className="stack">
      <div className="card lav">
        <div className="row" style={{ gap: 14 }}>
          <div style={{ fontSize: 44 }}>🌙</div>
          <div className="grow">
            {info.last ? (
              <>
                <div className="h3">Jour {info.dayIn} du cycle</div>
                <div className="small muted">{info.phase}</div>
                {info.next && info.delay === 0 && <div className="small">Prochaines règles estimées vers le <b>{frDate(info.next, { day: 'numeric', month: 'long' })}</b></div>}
              </>
            ) : <div className="small">Touche un jour du calendrier pour noter tes règles. Plus tu en notes, plus les prévisions sont justes.</div>}
          </div>
        </div>
        {info.delay > 0 && (
          <div className="card flat small" style={{ marginTop: 12, background: 'var(--rose-l)' }}>
            ⏳ <b>Retard de {info.delay} jour{info.delay > 1 ? 's' : ''}</b> par rapport à la date estimée ({frDate(info.next!, { day: 'numeric', month: 'long' })}).
            <div className="muted" style={{ marginTop: 4 }}>Un cycle peut varier avec le stress, la fatigue, une opération ou un traitement. Tu peux noter ce que tu ressens en touchant le jour. Si le retard dure ou t’inquiète, parles-en à ton médecin ou ton gynécologue.</div>
          </div>
        )}
        <div style={{ marginTop: 12 }}>
          {todayFlow
            ? <button className="btn block soft" onClick={() => setSel(today)}>Règles notées aujourd’hui ✓ (modifier)</button>
            : <button className="btn block" onClick={() => setFlow(today, 'moyen')}>J’ai mes règles aujourd’hui</button>}
        </div>
      </div>

      <div className="card">
        <div className="row between" style={{ marginBottom: 10 }}>
          <button className="btn sm white" aria-label="Mois précédent" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
          <div className="h3" style={{ textTransform: 'capitalize' }}>{month.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</div>
          <button className="btn sm white" aria-label="Mois suivant" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6 }}>
          {WD.map((d, i) => <div key={i} className="tiny faint center">{d}</div>)}
          {Array.from({ length: first }, (_, i) => <span key={'e' + i} />)}
          {keys.map((k) => {
            const day = data!.days[k]
            const flow = day?.period
            const isToday = k === today
            const pr = !flow && predicted(k)
            const fe = !flow && !pr && fertile(k)
            const late = info.delay > 0 && info.next && k >= info.next && k <= today && !flow
            return (
              <button key={k} onClick={() => setSel(k)} className="center small" style={{ aspectRatio: '1', borderRadius: 12, display: 'grid', placeItems: 'center', position: 'relative', fontWeight: isToday ? 800 : 500,
                background: flow ? FLOW_BG[flow] : pr ? 'var(--rose-l)' : fe ? 'var(--lav-l)' : late ? '#fbefe0' : 'transparent',
                color: flow && flow !== 'spotting' ? '#fff' : undefined,
                border: isToday ? '2px solid var(--accent)' : pr ? '1.5px dashed var(--rose)' : late ? '1.5px dashed #e0b36a' : '2px solid transparent' }}>
                {parseKey(k).getDate()}
                {(day?.cycleNote || day?.symptoms?.pain) && <span style={{ position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 9, background: flow && flow !== 'spotting' ? '#fff' : 'var(--lav-d)' }} />}
              </button>
            )
          })}
        </div>
        <div className="row tiny muted" style={{ marginTop: 10, gap: 10, flexWrap: 'wrap' }}>
          <span><span className="dot" style={{ background: 'var(--rose)' }} /> Règles</span>
          <span><span className="dot" style={{ border: '1.5px dashed var(--rose)' }} /> Prévision</span>
          <span><span className="dot" style={{ background: 'var(--lav-l)' }} /> Fenêtre fertile (estimée)</span>
          {info.delay > 0 && <span><span className="dot" style={{ border: '1.5px dashed #e0b36a' }} /> Retard</span>}
          <span><span className="dot" style={{ background: 'var(--lav-d)' }} /> Note</span>
        </div>
      </div>

      <div className="grid3">
        <div className="card center"><div className="h2">{info.avg} j</div><div className="tiny muted">Cycle moyen</div></div>
        <div className="card center"><div className="h2">{info.avgDuration} j</div><div className="tiny muted">Durée des règles</div></div>
        <div className="card center"><div className="h2">{data!.periods.length}</div><div className="tiny muted">Cycles notés</div></div>
      </div>

      {info.history.length > 0 && (
        <div className="card">
          <div className="h3" style={{ marginBottom: 6 }}>📖 Historique</div>
          {info.history.slice(0, 8).map((h) => (
            <div key={h.start} className="list-row">
              <div className="grow">
                <b className="small">{frDate(h.start, { day: 'numeric', month: 'long', year: 'numeric' })}</b>
                <div className="tiny muted">Règles {h.duration} j{h.length ? ` · cycle de ${h.length} j` : ' · cycle en cours'}</div>
              </div>
              {h.diff !== undefined && Math.abs(h.diff) >= 3 && <span className="tiny" style={{ color: 'var(--rose-d)' }}>{h.diff > 0 ? `+${h.diff} j` : `${h.diff} j`}</span>}
            </div>
          ))}
        </div>
      )}

      <Sheet open={!!sel} onClose={() => setSel(undefined)} title={sel ? frDate(sel, { weekday: 'long', day: 'numeric', month: 'long' }) : ''}>
        {sel && (
          <div className="stack">
            {sel <= today ? (
              <>
                <div className="label">Règles ce jour-là</div>
                <div className="chips">
                  <button className={`chip ${!selDay?.period ? 'on' : ''}`} onClick={() => setFlow(sel, undefined)}>Pas de règles</button>
                  {FLOWS.map((f) => <button key={f.id} className={`chip ${selDay?.period === f.id ? 'on' : ''}`} onClick={() => setFlow(sel, f.id)}>{f.emoji} {f.label}</button>)}
                </div>
                <div className="label">Douleurs (0 à 10)</div>
                <Scale value={selDay?.symptoms?.pain} onChange={(v) => update((d) => { const day = (d.days[sel] ??= { entries: [], water: 0 }); day.symptoms = { ...day.symptoms, pain: v } })} />
              </>
            ) : <div className="small muted">Ce jour est à venir : tu peux déjà y laisser une note (rendez-vous, rappel…).</div>}
            <div className="field"><label>Note</label>
              <textarea className="input" key={sel} defaultValue={selDay?.cycleNote ?? ''} placeholder="Ex. : règles en retard, stress cette semaine, nouveau traitement, test fait…"
                onBlur={(e) => { const v = e.target.value; update((d) => { const day = (d.days[sel] ??= { entries: [], water: 0 }); day.cycleNote = v || undefined }) }} />
            </div>
            <button className="btn" onClick={() => setSel(undefined)}>OK</button>
          </div>
        )}
      </Sheet>

      <div className="card flat small muted">Les prévisions sont des estimations statistiques. Elles ne sont ni un moyen de contraception ni un outil de diagnostic. En cas de douleurs invalidantes ou de cycle très irrégulier, parles-en à ton gynécologue.</div>
    </div>
  )
}

function Recovery() {
  const { data, update } = useApp()
  const r = data!.settings.recovery
  const setR = (p: Partial<typeof r>) => update((d) => (d.settings.recovery = { ...d.settings.recovery, ...p }))
  const [avoid, setAvoid] = useState('')
  const days = r.since ? daysBetween(r.since, dkey()) : 0
  return (
    <div className="stack">
      <div className="card lav">
        <SettingRow emoji="🩹" title="Mode récupération" desc="Aucun objectif calorique, conseils doux, recettes tendres" on={r.enabled} onChange={(v) => { setR({ enabled: v, since: r.since ?? dkey() }); update((d) => { if (v) d.settings.showCalories = false }) }} />
        {r.enabled && r.since && <div className="small" style={{ marginTop: 6 }}>🌱 Jour {days + 1} de ta récupération. Chaque jour compte, à ton rythme.</div>}
      </div>
      {r.enabled && (
        <>
          <div className="card stack" style={{ gap: 10 }}>
            <div className="h3">📋 Les consignes de mes médecins</div>
            <div className="small muted">Rajah s’appuie sur ces consignes pour les recettes, les suggestions et le coach. Elles priment toujours sur l’application.</div>
            <textarea className="input" value={r.doctorNotes} onChange={(e) => setR({ doctorNotes: e.target.value })} placeholder="Ex. : repas fractionnés, pas de crudités pendant 1 mois, réintroduire les fibres progressivement…" />
            <SettingRow title="Petits repas fractionnés" on={r.smallMeals} onChange={(v) => setR({ smallMeals: v })} />
            <SettingRow title="Textures douces et tendres" on={r.softTextures} onChange={(v) => setR({ softTextures: v })} />
            <SettingRow title="Phase pauvre en fibres prescrite" desc="À activer seulement sur consigne médicale" on={r.lowFiberPhase} onChange={(v) => setR({ lowFiberPhase: v })} />
            <div className="label">Aliments à éviter selon mes médecins</div>
            <div className="chips">{r.avoid.map((a) => <button key={a} className="chip on" onClick={() => setR({ avoid: r.avoid.filter((x) => x !== a) })}>{a} ✕</button>)}</div>
            <form className="row" onSubmit={(e) => { e.preventDefault(); if (avoid.trim()) { setR({ avoid: [...r.avoid, avoid.trim()] }); setAvoid('') } }}>
              <input className="input" value={avoid} onChange={(e) => setAvoid(e.target.value)} placeholder="Ex. : crudités, épices…" />
              <button className="btn sm soft" type="submit">Ajouter</button>
            </form>
            <div className="field"><label>Prochain rendez-vous</label><input type="date" className="input" value={r.nextAppointment ?? ''} onChange={(e) => setR({ nextAppointment: e.target.value })} /></div>
          </div>
          <RedFlags />
        </>
      )}
    </div>
  )
}

function History() {
  const { data } = useApp()
  const [range, setRange] = useState<'14' | '30' | '90'>('30')
  const [inc, setInc] = useState({ meals: true, symptoms: true, cycle: true, wellbeing: true })
  const [preview, setPreview] = useState(false)
  const ks = lastDays(Number(range))
  const lbl = (k: string) => frDate(k, { day: 'numeric', month: 'numeric' })
  const series = (f: (s: SymptomLog) => number | undefined) => ks.map((k) => ({ label: lbl(k), value: data!.days[k]?.symptoms ? f(data!.days[k]!.symptoms!) : undefined }))
  // tendances : aliments notés le même jour que des ballonnements élevés (indicatif)
  const trends = useMemo(() => {
    const hi = new Map<string, number>()
    const all = new Map<string, number>()
    ks.forEach((k) => {
      const d = data!.days[k]
      if (!d) return
      const b = Math.max(d.symptoms?.bloating ?? -1, ...(d.mealSymptoms ?? []).map((m) => m.bloating ?? -1))
      const names = new Set(d.entries.map((e) => e.name))
      names.forEach((n) => {
        all.set(n, (all.get(n) ?? 0) + 1)
        if (b >= 6) hi.set(n, (hi.get(n) ?? 0) + 1)
      })
    })
    return [...hi.entries()].filter(([n, c]) => c >= 2 && c / (all.get(n) ?? 1) >= 0.6).sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [data, ks])
  const html = reportHtml(data!, Number(range), inc)
  return (
    <div className="stack">
      <Seg value={range} onChange={setRange} options={[{ id: '14', label: '14 jours' }, { id: '30', label: '30 jours' }, { id: '90', label: '3 mois' }]} />
      <div className="card"><div className="h3" style={{ marginBottom: 6 }}>⚡ Douleurs</div><LineChart points={series((s) => s.pain)} color="#C27F86" unit="/10" /></div>
      <div className="card"><div className="h3" style={{ marginBottom: 6 }}>🎈 Ballonnements</div><LineChart points={series((s) => s.bloating)} color="#B4A3D6" unit="/10" /></div>
      <div className="card"><div className="h3" style={{ marginBottom: 6 }}>🫶 Confort digestif</div><LineChart points={series((s) => s.comfort)} color="#8FA98A" unit="/10" /></div>
      {trends.length > 0 && (
        <div className="card sand small">
          <b>🔍 Tendances à évoquer avec ton médecin</b>
          <div className="muted" style={{ margin: '4px 0 6px' }}>Aliments souvent notés les jours de ballonnements marqués. Ce n’est pas une preuve de lien, juste une piste à discuter.</div>
          {trends.map(([n, c]) => <div key={n}>• {n} ({c} jours)</div>)}
        </div>
      )}
      <div className="card stack" style={{ gap: 10 }}>
        <div className="h3">📄 Rapport pour mes professionnels de santé</div>
        <div className="small muted">Un document clair à montrer ou envoyer à ton médecin, ton gynécologue ou ton diététicien. Tu choisis ce qu’il contient.</div>
        <SettingRow title="Symptômes et ressentis après repas" on={inc.symptoms} onChange={(v) => setInc({ ...inc, symptoms: v })} />
        <SettingRow title="Cycle" on={inc.cycle} onChange={(v) => setInc({ ...inc, cycle: v })} />
        <SettingRow title="Humeur, énergie, sommeil" on={inc.wellbeing} onChange={(v) => setInc({ ...inc, wellbeing: v })} />
        <SettingRow title="Repas" on={inc.meals} onChange={(v) => setInc({ ...inc, meals: v })} />
        <div className="row">
          <button className="btn soft grow" onClick={() => setPreview(true)}>Aperçu</button>
          <button className="btn grow" onClick={() => shareFile(`suivi-${data!.id}-${dkey()}.html`, html, 'text/html')}>Partager</button>
        </div>
        <button className="btn ghost" onClick={() => shareFile(`suivi-${data!.id}-${dkey()}.csv`, csv(data!, Number(range)), 'text/csv')}>Exporter en tableur (CSV)</button>
      </div>
      <Sheet open={preview} onClose={() => setPreview(false)} title="Aperçu du rapport" full>
        <iframe title="Rapport" srcDoc={html} style={{ width: '100%', height: '75dvh', border: 0, borderRadius: 16, background: '#fff' }} />
      </Sheet>
    </div>
  )
}

type HTab = 'jour' | 'cycle' | 'recup' | 'historique'

export function Health() {
  const { data } = useApp()
  const showCycle = data!.settings.cycleTracking
  const [t, setT] = useState<HTab>(data!.settings.recovery.enabled ? 'recup' : 'jour')
  const opts: { id: HTab; label: string }[] = [
    { id: 'jour', label: 'Ressentis' },
    ...(showCycle ? [{ id: 'cycle' as HTab, label: 'Cycle' }] : []),
    { id: 'recup', label: 'Récup.' },
    { id: 'historique', label: 'Rapport' },
  ]
  return (
    <div className="screen stack">
      <Header title="Ma santé" subtitle="Santé féminine & digestion" />
      <Seg value={t} onChange={setT} options={opts} />
      {t === 'jour' && <SymptomsToday />}
      {t === 'cycle' && showCycle && <Cycle />}
      {t === 'recup' && <Recovery />}
      {t === 'historique' && <History />}
      {!showCycle && t === 'jour' && (
        <button className="card flat small pressable" style={{ textAlign: 'left' }} onClick={() => useApp.getState().update((d) => (d.settings.cycleTracking = true))}>
          🌙 Activer le suivi du cycle menstruel (facultatif)
        </button>
      )}
      <div className="tiny faint center">Rajah t’aide à observer et à noter. Il ne pose jamais de diagnostic : seul un professionnel de santé peut le faire.</div>
    </div>
  )
}
