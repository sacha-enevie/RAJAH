import { Fridge, Menus, Shopping } from './Coach'
import { useEffect, useMemo, useState } from 'react'
import { isTest, partnerOf, profileMeta, useApp, XP } from '../store'
import { fillDemo } from '../lib/demo'
import { useNav, type MePage } from '../nav'
import { Rajah, COATS } from '../components/Rajah'
import { Chips, LineChart, Seg, SettingRow, Sheet, ApiPill, Bar } from '../components/ui'
import { GOALS } from './Onboarding'
import { addDays, dkey, frDate, lastDays, pad, weekDays } from '../lib/dates'
import { NUTRIENTS, MICROS, needs, totals } from '../lib/nutrition'
import { levelOf, streak, weekStats } from '../lib/game'
import { weakest } from '../lib/coach'
import { remindersIcs, shareFile } from '../lib/export'
import { aiMode, apiKey, freeText, NOTE_LABELS, resetAiMode, serverUrl, setApiKey, testApiKey, type AiMode } from '../lib/ai'
import { connect, mergeShared, pullShared, pullVault } from '../lib/sync'
import type { GoalId, NutrientKey, ProfileData, Reminder } from '../lib/types'

const TITLES: Record<MePage, string> = {
  menu: 'Mon espace', progress: 'Mes progrès', weekly: 'Bilan de la semaine', goals: 'Mes objectifs', reminders: 'Rappels',
  share: 'Partage', settings: 'Réglages', about: 'À propos & connexions', sync: 'Synchronisation', profile: 'Mon profil', menus: 'Menus de la semaine', courses: 'Liste de courses', frigo: 'Idées avec mon frigo',
}

function Menu() {
  const { data, lock, switchProfile } = useApp()
  const openMe = useNav((s) => s.openMe)
  const meta = profileMeta(data!.id)
  const lv = levelOf(data!.xp)
  const items: [MePage, string, string][] = [
    ['menus', '🍽️', 'Menus de la semaine'],
    ['courses', '🛒', 'Liste de courses (rayons Grand Frais)'],
    ['frigo', '🧊', 'Idées avec mon frigo'],
    ['progress', '📈', 'Mes progrès et courbes'],
    ['weekly', '📊', 'Bilan de la semaine'],
    ['goals', '🎯', 'Mes objectifs'],
    ['profile', '📝', 'Mon profil alimentaire'],
    ['reminders', '⏰', 'Rappels'],
    ['share', '👩‍👧', 'Ce que je partage'],
    ['settings', '⚙️', 'Réglages et sécurité'],
    ['sync', '🔄', 'Synchroniser mes appareils'],
    ['about', 'ℹ️', 'À propos & connexions'],
  ]
  return (
    <div className="stack">
      <div className="card row" style={{ background: meta.soft, boxShadow: 'none', gap: 14 }}>
        <Rajah mood="happy" size={70} coat={data!.settings.rajahCoat} />
        <div className="grow">
          <div className="h2">{data!.name}</div>
          <div className="small muted">Niveau {lv.level} · {data!.xp} XP · 🔥 {streak(data!)} jours</div>
          <div className="small muted">{Object.keys(data!.badges).length} badges</div>
        </div>
      </div>
      <div className="card" style={{ padding: '4px 16px' }}>
        {items.map(([id, e, l]) => (
          <button key={id} className="list-row" onClick={() => openMe(id)}>
            <span style={{ fontSize: 20 }}>{e}</span><span className="grow bold small">{l}</span><span className="faint">›</span>
          </button>
        ))}
      </div>
      <div className="row">
        <button className="btn white grow" onClick={() => { useNav.getState().closeMe(); lock() }}>🔒 Verrouiller</button>
        <button className="btn white grow" onClick={() => { useNav.getState().closeMe(); switchProfile() }}>👥 Changer</button>
      </div>
    </div>
  )
}

type Range = '7' | '30' | '90' | '365'
function Progress() {
  const { data } = useApp()
  const [range, setRange] = useState<Range>('30')
  const n = Number(range)
  const ks = lastDays(n)
  const lbl = (k: string) => frDate(k, n > 90 ? { month: 'short' } : { day: 'numeric', month: 'numeric' })
  // au-delà de 90 jours : moyennes hebdomadaires pour une courbe lisible
  const series = (f: (k: string) => number | undefined) => {
    if (n <= 90) return ks.map((k) => ({ label: lbl(k), value: f(k) }))
    const out: { label: string; value?: number }[] = []
    for (let i = 0; i < ks.length; i += 7) {
      const chunk = ks.slice(i, i + 7).map(f).filter((v): v is number => v !== undefined)
      out.push({ label: lbl(ks[i]), value: chunk.length ? chunk.reduce((a, b) => a + b, 0) / chunk.length : undefined })
    }
    return out
  }
  const d = (k: string) => data!.days[k]
  const nut = (key: NutrientKey) => (k: string) => (d(k)?.entries.length ? totals(d(k)!.entries).values[key] ?? 0 : undefined)
  const { targets } = needs(data!)
  const weights = series((k) => d(k)?.weight)
  const wv = weights.map((w) => w.value).filter((v): v is number => v !== undefined)
  return (
    <div className="stack">
      <Seg value={range} onChange={setRange} options={[{ id: '7', label: '7 j' }, { id: '30', label: '30 j' }, { id: '90', label: '3 mois' }, { id: '365', label: '1 an' }]} />
      {data!.settings.showWeight && (
        <div className="card">
          <div className="row between"><div className="h3">⚖️ Poids</div>{wv.length > 1 && <span className="small muted">{wv.at(-1)! - wv[0] >= 0 ? '+' : ''}{(wv.at(-1)! - wv[0]).toFixed(1)} kg sur la période</span>}</div>
          <LineChart points={weights} color="#B4A3D6" unit="kg" />
          <div className="tiny faint">Le poids varie naturellement d’un jour à l’autre (eau, cycle, digestion). Regarde la tendance, pas le chiffre du jour. 💛</div>
        </div>
      )}
      <div className="card"><div className="h3">💧 Hydratation</div><LineChart points={series((k) => (d(k)?.water ? d(k)!.water / 1000 : undefined))} color="#7fb3d5" unit="L" goal={data!.settings.waterGoal / 1000} bars /></div>
      <div className="card"><div className="h3">😴 Sommeil</div><LineChart points={series((k) => d(k)?.sleep)} color="#9c8cc8" unit="h" goal={7.5} /></div>
      <div className="card"><div className="h3">🙂 Humeur & ⚡ énergie</div><LineChart points={series((k) => d(k)?.mood)} color="#E2B34E" unit="/5" /><LineChart points={series((k) => d(k)?.energy)} color="#8FA98A" unit="/5" height={110} /></div>
      <div className="card"><div className="h3">🌾 Fibres</div><LineChart points={series(nut('fibres'))} color="#8FA98A" unit="g" goal={targets.fibres} bars /></div>
      <div className="card"><div className="h3">💪 Protéines</div><LineChart points={series(nut('prot'))} color="#C27F86" unit="g" goal={targets.prot} bars /></div>
      {data!.settings.showCalories && <div className="card"><div className="h3">🔥 Énergie</div><LineChart points={series(nut('kcal'))} color="#E8A86A" unit="kcal" bars /></div>}
      <div className="card"><div className="h3">🚶‍♀️ Mouvement</div><LineChart points={series((k) => d(k)?.activity)} color="#7fb3a0" unit="min" bars /></div>
    </div>
  )
}

function Weekly() {
  const { data, update, award } = useApp()
  const [ai, setAi] = useState<AiMode>('local')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    aiMode().then(setAi)
    if (!data!.weeklyReadAt || data!.weeklyReadAt.slice(0, 10) !== dkey()) {
      update((d) => (d.weeklyReadAt = new Date().toISOString()))
      award('bilan-' + dkey(), XP.bilan)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // semaine écoulée : si on est lundi, on regarde la semaine précédente
  const ref = new Date().getDay() === 1 ? addDays(new Date(), -1) : new Date()
  const ks = weekDays(ref)
  const days = ks.map((k) => data!.days[k])
  const ws = weekStats(data!, ref)
  const logged = days.filter((d) => d?.entries.length)
  const { targets } = needs(data!)
  const avg = (key: NutrientKey) => (logged.length ? logged.reduce((s, d) => s + (totals(d!.entries).values[key] ?? 0), 0) / logged.length : 0)
  const num = (f: (d: NonNullable<(typeof days)[number]>) => number | undefined) => {
    const v = days.map((d) => (d ? f(d) : undefined)).filter((x): x is number => x !== undefined)
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined
  }
  const wins: string[] = []
  if (ws.waterDays >= 4) wins.push(`💧 Hydratée ${ws.waterDays} jours sur 7`)
  if (ws.checkins >= 3) wins.push(`🌤️ ${ws.checkins} météos intérieures notées`)
  if (ws.meals >= 10) wins.push(`📒 ${ws.meals} repas notés : quelle régularité !`)
  if (ws.challenges >= 2) wins.push(`🎯 ${ws.challenges} défis relevés`)
  if (ws.colorsDays >= 2) wins.push(`🌈 ${ws.colorsDays} journées arc-en-ciel`)
  if (avg('fibres') >= 22) wins.push('🌾 De belles quantités de fibres')
  if (!wins.length) wins.push('🌱 Tu as ouvert Rajah : c’est déjà un premier pas !')
  const weak = weakest(data!)
  const tips: string[] = []
  if (ws.waterDays < 4) tips.push('Garder une gourde à portée de main pour atteindre ton objectif d’eau plus souvent.')
  weak.forEach((k) => tips.push(`Ajouter un peu de ${NUTRIENTS[k].label.toLowerCase()} : le coach Rajah a des idées dans ses menus.`))
  if (ws.checkins < 3) tips.push('Noter ta météo intérieure le soir : ça prend 20 secondes.')
  const askAi = async () => {
    setBusy(true)
    try {
      const summary = `Bilan de ma semaine : ${ws.meals} repas notés, ${ws.waterDays} jours hydratée, ${ws.checkins} météos, ${ws.challenges} défis. Moyennes : protéines ${avg('prot').toFixed(0)} g, fibres ${avg('fibres').toFixed(0)} g. Sommeil moyen ${num((d) => d.sleep)?.toFixed(1) ?? '?'} h. Humeur moyenne ${num((d) => d.mood)?.toFixed(1) ?? '?'}/5.`
      await freeText(data!, `${summary}\nÉcris-moi un bilan hebdomadaire chaleureux en 5 phrases maximum : mes réussites, puis 2 suggestions douces et concrètes pour la semaine prochaine. Pas de culpabilisation.`, setMsg).then(setMsg)
    } catch {
      setMsg('Le coach IA n’est pas joignable pour le moment.')
    }
    setBusy(false)
  }
  return (
    <div className="stack">
      <div className="card tint row" style={{ gap: 12 }}>
        <Rajah mood="proud" size={70} coat={data!.settings.rajahCoat} />
        <div className="grow"><div className="eyebrow">Semaine du {frDate(ks[0], { day: 'numeric', month: 'long' })}</div><div className="h3">Bravo {data!.name}, voici ta semaine !</div></div>
      </div>
      <div className="card"><div className="h3" style={{ marginBottom: 6 }}>🏆 Tes réussites</div>{wins.map((w) => <div key={w} className="list-row small">{w}</div>)}</div>
      <div className="card">
        <div className="h3" style={{ marginBottom: 8 }}>🍽️ Moyennes nutritionnelles ({logged.length} j notés)</div>
        {(['prot', 'fibres', ...MICROS.slice(0, 5)] as NutrientKey[]).map((k) => (
          <div key={k} style={{ marginBottom: 8 }}>
            <div className="row between small"><span>{NUTRIENTS[k].label}</span><b>{Math.round(avg(k))} {NUTRIENTS[k].unit} <span className="faint">/ {targets[k]}</span></b></div>
            <Bar value={avg(k)} max={targets[k] ?? 1} height={6} />
          </div>
        ))}
        {data!.settings.showCalories && logged.length > 0 && <div className="small muted">Énergie moyenne : {Math.round(avg('kcal'))} kcal</div>}
      </div>
      <div className="grid3">
        <div className="card center"><div style={{ fontSize: 24 }}>😴</div><b>{num((d) => d.sleep)?.toFixed(1) ?? '—'} h</b><div className="tiny muted">sommeil</div></div>
        <div className="card center"><div style={{ fontSize: 24 }}>🙂</div><b>{num((d) => d.mood)?.toFixed(1) ?? '—'}/5</b><div className="tiny muted">humeur</div></div>
        <div className="card center"><div style={{ fontSize: 24 }}>💧</div><b>{((num((d) => d.water) ?? 0) / 1000).toFixed(1)} L</b><div className="tiny muted">par jour</div></div>
      </div>
      <div className="card sage"><div className="h3" style={{ marginBottom: 6 }}>🌱 Idées pour la semaine prochaine</div>{tips.slice(0, 3).map((t) => <div key={t} className="small" style={{ marginBottom: 4 }}>• {t}</div>)}</div>
      {ai !== 'local' && <button className="btn soft" onClick={askAi} disabled={busy}>{busy && !msg ? 'Rajah écrit ton bilan…' : '✦ Bilan personnalisé par l’IA'}</button>}
      {msg && <div className="card small" style={{ whiteSpace: 'pre-wrap' }}>{msg}</div>}
    </div>
  )
}

function Goals() {
  const { data, update } = useApp()
  const rec = data!.settings.recovery.enabled
  return (
    <div className="stack">
      <div className="card stack">
        <div className="h3">Mes objectifs</div>
        <Chips options={GOALS.filter((g) => !(rec && g.id === 'perte'))} value={data!.answers.goals} onChange={(v) => update((d) => (d.answers.goals = v as GoalId[]))} />
        {rec && <div className="tiny muted">En mode récupération, l’objectif de perte de poids est mis en pause.</div>}
      </div>
      <div className="card stack">
        <div className="row between"><div className="h3">💧 Objectif d’eau</div><b>{(data!.settings.waterGoal / 1000).toLocaleString('fr-FR')} L</b></div>
        <input type="range" min={1000} max={3000} step={250} value={data!.settings.waterGoal} onChange={(e) => update((d) => (d.settings.waterGoal = Number(e.target.value)))} style={{ accentColor: 'var(--accent)' }} />
      </div>
      <div className="card stack">
        <div className="h3">Mes repères du jour</div>
        {(() => {
          const { targets, kcalNote } = needs(data!)
          return (
            <>
              {(['prot', 'fibres', 'fer', 'calcium', 'vitD'] as NutrientKey[]).map((k) => <div key={k} className="row between small"><span>{NUTRIENTS[k].label}</span><b>{targets[k]} {NUTRIENTS[k].unit}</b></div>)}
              {data!.settings.showCalories && targets.kcal && <div className="row between small"><span>Énergie</span><b>{targets.kcal} kcal</b></div>}
              <div className="tiny muted">{kcalNote} Repères issus des références nutritionnelles de l’ANSES pour une femme adulte.</div>
            </>
          )
        })()}
      </div>
    </div>
  )
}

function ProfileEdit() {
  const { data, update } = useApp()
  const a = data!.answers
  const [fields, setFields] = useState({ age: a.age ?? '', height: a.height ?? '', weight: a.weight ?? '', favorites: a.favorites.join(', '), dislikes: a.dislikes.join(', '), allergies: a.allergies.join(', '), intolerances: a.intolerances.join(', '), health: a.health.join(', ') })
  const save = () => {
    const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean)
    update((d) => {
      d.answers = { ...d.answers, age: Number(fields.age) || undefined, height: Number(fields.height) || undefined, weight: Number(fields.weight) || undefined, favorites: list(fields.favorites), dislikes: list(fields.dislikes), allergies: list(fields.allergies), intolerances: list(fields.intolerances), health: list(fields.health) }
    })
    useApp.getState().showToast('Profil mis à jour', '✅')
  }
  return (
    <div className="stack">
      <div className="grid3">
        {(['age', 'height', 'weight'] as const).map((k) => <div key={k} className="field"><label>{{ age: 'Âge', height: 'Taille', weight: 'Poids' }[k]}</label><input className="input" inputMode="decimal" value={fields[k]} onChange={(e) => setFields({ ...fields, [k]: e.target.value })} /></div>)}
      </div>
      {(['favorites', 'dislikes', 'allergies', 'intolerances', 'health'] as const).map((k) => (
        <div key={k} className="field"><label>{{ favorites: 'Plats préférés', dislikes: 'Aliments que je n’aime pas', allergies: 'Allergies', intolerances: 'Intolérances', health: 'Santé' }[k]} (séparés par des virgules)</label>
          <textarea className="input" style={{ minHeight: 60 }} value={fields[k]} onChange={(e) => setFields({ ...fields, [k]: e.target.value })} /></div>
      ))}
      <div className="field"><label>Régime</label>
        <Seg value={a.diet ?? 'omnivore'} onChange={(v) => update((d) => (d.answers.diet = v))} options={[{ id: 'omnivore', label: 'Tout' }, { id: 'flexitarien', label: 'Flexi' }, { id: 'pescetarien', label: 'Pesco' }, { id: 'vegetarien', label: 'Végé' }, { id: 'vegan', label: 'Végane' }]} />
      </div>
      {Object.entries(NOTE_LABELS).map(([k, label]) => (
        <div key={k} className="field"><label>Précision : {label}</label>
          <textarea className="input" style={{ minHeight: 50 }} defaultValue={a.notes?.[k] ?? ''} onBlur={(e) => update((d) => (d.answers.notes = { ...d.answers.notes, [k]: e.target.value }))} /></div>
      ))}
      <button className="btn" onClick={save}>Enregistrer</button>
      <button className="btn soft" onClick={() => { useNav.getState().closeMe(); update((d) => (d.onboarded = false)) }}>🐾 Refaire le questionnaire avec Rajah</button>
    </div>
  )
}

const DAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
function Reminders() {
  const { data, update } = useApp()
  const rs = data!.settings.reminders
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')
  const set = (id: string, p: Partial<Reminder>) => update((d) => (d.settings.reminders = d.settings.reminders.map((r) => (r.id === id ? { ...r, ...p } : r))))
  const add = () => update((d) => d.settings.reminders.push({ id: 'r' + Date.now(), kind: 'perso', label: 'Prendre un moment pour moi 🌸', time: `${pad(new Date().getHours() + 1)}:00`, days: [0, 1, 2, 3, 4, 5, 6], enabled: true }))
  return (
    <div className="stack">
      {rs.map((r) => (
        <div key={r.id} className="card stack" style={{ gap: 8, opacity: r.enabled ? 1 : 0.6 }}>
          <div className="row">
            <input className="input grow" value={r.label} onChange={(e) => set(r.id, { label: e.target.value })} style={{ padding: 10 }} />
            <input type="time" className="input" style={{ width: 110, padding: 10 }} value={r.time} onChange={(e) => set(r.id, { time: e.target.value })} />
          </div>
          <div className="row between">
            <div className="row" style={{ gap: 4 }}>
              {DAYS.map((d, i) => <button key={i} className={`chip xs ${r.days.includes(i) ? 'on' : ''}`} style={{ padding: '4px 8px' }} onClick={() => set(r.id, { days: r.days.includes(i) ? r.days.filter((x) => x !== i) : [...r.days, i] })}>{d}</button>)}
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button className="tiny faint" onClick={() => update((d) => (d.settings.reminders = d.settings.reminders.filter((x) => x.id !== r.id)))}>🗑️</button>
              <button className={`switch ${r.enabled ? 'on' : ''}`} onClick={() => set(r.id, { enabled: !r.enabled })} aria-label="Activer" />
            </div>
          </div>
        </div>
      ))}
      <button className="btn soft" onClick={add}>+ Nouveau rappel</button>
      <div className="card sky stack" style={{ gap: 8 }}>
        <div className="h3">📅 Rappels même app fermée</div>
        <div className="small">Sur iPhone, le plus fiable est d’ajouter tes rappels à ton Calendrier : ils sonneront comme des alarmes douces.</div>
        <button className="btn" style={{ background: '#6fa6cc', boxShadow: '0 3px 0 #4f86ad' }} onClick={() => shareFile('rappels-rajah.ics', remindersIcs(rs), 'text/calendar')}>Ajouter à mon calendrier</button>
      </div>
      {perm !== 'unsupported' && perm !== 'granted' && (
        <button className="btn white" onClick={async () => setPerm(await Notification.requestPermission())}>Autoriser les notifications pendant l’utilisation</button>
      )}
      <div className="tiny faint">Les notifications apparaissent quand Rajah est ouvert. Sur iPhone, installe d’abord Rajah sur l’écran d’accueil (Partager → Sur l’écran d’accueil).</div>
    </div>
  )
}

function Share() {
  const { data, update, shared } = useApp()
  const sh = data!.settings.share
  const other = data!.id === 'sacha' ? 'Laurence et Elena' : `${profileMeta(partnerOf(data!.id)).name} et Sacha`
  const set = (k: keyof typeof sh, v: boolean) => update((d) => (d.settings.share[k] = v))
  const rows: [keyof typeof sh, string, string, string][] = [
    ['garden', '🌷', 'Mon jardin et mon niveau', 'Pour le jardin commun'],
    ['streak', '🔥', 'Ma série de jours', ''],
    ['challenges', '🎯', 'Mes défis de la semaine', 'Nécessaire pour les défis duo'],
    ['hydration', '💧', 'Mon hydratation du jour', ''],
    ['mood', '🙂', 'Mon humeur du jour', ''],
    ['meals', '🍽️', 'Le nom de mes repas', ''],
    ['weight', '⚖️', 'Mon poids', 'Désactivé par défaut'],
    ['symptoms', '🫶', 'Mes symptômes du jour', 'Données de santé : désactivé par défaut'],
  ]
  return (
    <div className="stack">
      <div className="card tint small">Tu choisis précisément ce que <b>{other}</b> peut voir. Tout le reste (journal détaillé, cycle, consignes médicales, rapports) reste chiffré et privé.</div>
      <div className="card" style={{ padding: '4px 16px' }}>
        {rows.map(([k, e, t, dsc]) => <SettingRow key={k} emoji={e} title={t} desc={dsc || undefined} on={sh[k]} onChange={(v) => set(k, v)} />)}
      </div>
      <div className="card flat small">
        <b>Ce que voit {other} actuellement :</b>
        <pre className="tiny muted" style={{ whiteSpace: 'pre-wrap', margin: '6px 0 0' }}>{JSON.stringify(Object.fromEntries(Object.entries(shared.snapshots[data!.id] ?? {}).filter(([k]) => !['id', 'plants'].includes(k))), null, 1).replace(/[{}"]/g, '')}</pre>
      </div>
    </div>
  )
}

function SettingsPage() {
  const { data, update, changePin, resetProfile, importData } = useApp()
  const s = data!.settings
  const [pins, setPins] = useState({ old: '', next: '' })
  const [del, setDel] = useState('')
  const setS = (p: Partial<typeof s>) => update((d) => (d.settings = { ...d.settings, ...p }))
  const exportBackup = () => shareFile(`rajah-sauvegarde-${data!.id}-${dkey()}.json`, JSON.stringify({ ...data!, sync: undefined }), 'application/json')
  const importBackup = async (f?: File) => {
    if (!f) return
    try {
      const d = JSON.parse(await f.text()) as ProfileData
      if (d.id !== data!.id) return useApp.getState().showToast('Cette sauvegarde appartient à un autre profil', '⚠️')
      importData(d)
      useApp.getState().showToast('Sauvegarde restaurée', '✅')
    } catch {
      useApp.getState().showToast('Fichier invalide', '⚠️')
    }
  }
  return (
    <div className="stack">
      <div className="card" style={{ padding: '4px 16px' }}>
        <SettingRow emoji="🔥" title="Afficher les calories" desc={s.recovery.enabled ? 'Masquées par défaut en récupération' : 'Optionnel'} on={s.showCalories} onChange={(v) => setS({ showCalories: v })} />
        <SettingRow emoji="⚖️" title="Suivre mon poids" on={s.showWeight} onChange={(v) => setS({ showWeight: v })} />
        <SettingRow emoji="🌙" title="Suivi du cycle" on={s.cycleTracking} onChange={(v) => setS({ cycleTracking: v })} />
        <SettingRow emoji="🌸" title="Suivi de la ménopause" on={s.menopauseTracking} onChange={(v) => setS({ menopauseTracking: v })} />
      </div>
      {isTest(data!.id) && (
        <div className="card stack">
          <div className="h3">🧪 Espace d’essai</div>
          <div className="small muted">Remplit ton espace avec 30 jours d’exemple (repas, eau, sommeil, humeur, ressentis) pour voir les courbes, le jardin, les badges et le bilan comme après un mois d’utilisation.</div>
          <button className="btn" onClick={() => { update((d) => fillDemo(d)); useApp.getState().showToast('30 jours d’exemple ajoutés', '🧪') }}>Remplir avec des données d’exemple</button>
        </div>
      )}
      <div className="card stack">
        <div className="h3">🐈 La robe de Rajah</div>
        <div className="hscroll">
          {Object.entries(COATS).map(([id, c]) => (
            <button key={id} onClick={() => setS({ rajahCoat: id })} className="center" style={{ padding: 6, borderRadius: 16, border: s.rajahCoat === id ? '2.5px solid var(--accent)' : '2.5px solid transparent' }}>
              <Rajah size={56} coat={id} /><div className="tiny">{c.label}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="card stack">
        <div className="h3">🔐 Sécurité</div>
        <div className="field"><label>Verrouillage automatique</label>
          <Seg value={String(s.autoLockMin)} onChange={(v) => setS({ autoLockMin: Number(v) })} options={[{ id: '1', label: '1 min' }, { id: '5', label: '5 min' }, { id: '15', label: '15 min' }, { id: '0', label: 'Jamais' }]} />
        </div>
        <div className="row">
          <input className="input" inputMode="numeric" maxLength={4} placeholder="Code actuel" value={pins.old} onChange={(e) => setPins({ ...pins, old: e.target.value.replace(/\D/g, '') })} />
          <input className="input" inputMode="numeric" maxLength={4} placeholder="Nouveau code" value={pins.next} onChange={(e) => setPins({ ...pins, next: e.target.value.replace(/\D/g, '') })} />
        </div>
        <button className="btn soft" disabled={pins.old.length !== 4 || pins.next.length !== 4} onClick={async () => { const ok = await changePin(pins.old, pins.next); useApp.getState().showToast(ok ? 'Code modifié' : 'Code actuel incorrect', ok ? '✅' : '⚠️'); if (ok) setPins({ old: '', next: '' }) }}>Changer mon code</button>
        <div className="tiny muted">Tes données sont chiffrées (AES-256) avec une clé dérivée de ton code. Sans le code, personne ne peut les lire, pas même Rajah. Pense à faire des sauvegardes.</div>
      </div>
      <div className="card stack">
        <div className="h3">💾 Sauvegarde</div>
        <button className="btn soft" onClick={exportBackup}>Exporter mes données</button>
        <label className="btn white" style={{ cursor: 'pointer' }}>Restaurer une sauvegarde<input type="file" accept="application/json" style={{ display: 'none' }} onChange={(e) => importBackup(e.target.files?.[0])} /></label>
        <div className="tiny muted">Le fichier exporté n’est pas chiffré : garde-le dans un endroit sûr (iCloud Drive, par exemple).</div>
      </div>
      <div className="card stack">
        <div className="h3" style={{ color: '#b0473e' }}>Supprimer mon espace</div>
        <div className="row">
          <input className="input" inputMode="numeric" maxLength={4} placeholder="Mon code" value={del} onChange={(e) => setDel(e.target.value.replace(/\D/g, ''))} />
          <button className="btn danger" disabled={del.length !== 4} onClick={async () => { if (!(await resetProfile(del))) useApp.getState().showToast('Code incorrect', '⚠️'); else useNav.getState().closeMe() }}>Supprimer</button>
        </div>
        <div className="tiny muted">Efface définitivement toutes tes données de cet appareil.</div>
      </div>
    </div>
  )
}

function Sync() {
  const { data, update, shared } = useApp()
  const [url, setUrl] = useState(data!.sync?.url ?? serverUrl())
  const [family, setFamily] = useState(data!.sync?.family ?? '')
  const [invite, setInvite] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const go = async (mode: 'register' | 'login') => {
    setBusy(true)
    setMsg('')
    try {
      const cfg = await connect(url, family, data!.id, pw, invite, mode)
      try { localStorage.setItem('rajah:server', url) } catch { /* ignoré */ }
      resetAiMode()
      if (mode === 'login') {
        const remote = await pullVault(cfg)
        if (remote) useApp.getState().importData({ ...remote, sync: cfg })
        else update((d) => (d.sync = cfg))
      } else update((d) => (d.sync = cfg))
      const sh = await pullShared(cfg)
      useApp.getState().updateShared((s) => Object.assign(s, mergeShared(s, sh, data!.id)))
      setMsg('Synchronisation activée ✅')
    } catch (e) {
      setMsg((e as Error).message || 'Connexion impossible')
    }
    setBusy(false)
  }
  const refresh = async () => {
    if (!data!.sync) return
    setBusy(true)
    try {
      const sh = await pullShared(data!.sync)
      useApp.getState().updateShared((s) => Object.assign(s, mergeShared(s, sh, data!.id)))
      update((d) => d.sync && (d.sync.lastSync = new Date().toISOString()))
      setMsg('Jardin commun à jour ✅')
    } catch {
      setMsg('Serveur injoignable')
    }
    setBusy(false)
  }
  void shared
  return (
    <div className="stack">
      <div className="card tint small">
        Pour que Laurence et Elena retrouvent le <b>jardin commun</b> et les <b>défis duo</b> chacune sur son iPhone, Rajah peut se synchroniser avec un petit serveur familial (dossier <code>server/</code> du projet). Tes données personnelles y sont envoyées <b>chiffrées de bout en bout</b> : le serveur ne peut pas les lire.
      </div>
      {data!.sync ? (
        <div className="card stack">
          <div className="bold">✅ Connectée à {data!.sync.url}</div>
          <div className="small muted">Famille « {data!.sync.family} » · dernière mise à jour {data!.sync.lastSync ? new Date(data!.sync.lastSync).toLocaleString('fr-FR') : '—'}</div>
          <button className="btn soft" onClick={refresh} disabled={busy}>Mettre à jour le jardin commun</button>
          <button className="btn danger" onClick={() => update((d) => (d.sync = undefined))}>Déconnecter</button>
        </div>
      ) : (
        <div className="card stack">
          <div className="field"><label>Adresse du serveur</label><input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://rajah-famille.exemple.fr" /></div>
          <div className="field"><label>Nom de la famille</label><input className="input" value={family} onChange={(e) => setFamily(e.target.value)} placeholder="ex. famille" /></div>
          <div className="field"><label>Code d’invitation (première fois)</label><input className="input" value={invite} onChange={(e) => setInvite(e.target.value)} /></div>
          <div className="field"><label>Mot de passe de synchronisation (10 caractères min.)</label><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div className="row">
            <button className="btn grow" disabled={busy || pw.length < 10 || !url || !family} onClick={() => go('register')}>Créer</button>
            <button className="btn soft grow" disabled={busy || pw.length < 10 || !url || !family} onClick={() => go('login')}>Me connecter</button>
          </div>
        </div>
      )}
      {msg && <div className="small center">{msg}</div>}
    </div>
  )
}

export function KeyCard({ onChange }: { onChange?: () => void }) {
  const [key, setKey] = useState(apiKey())
  const [state, setState] = useState<'' | 'test' | 'ok' | string>(apiKey() ? 'ok' : '')
  const save = async () => {
    setApiKey(key)
    if (!key.trim()) { setState(''); onChange?.(); return }
    setState('test')
    const r = await testApiKey()
    if (r === true) { setState('ok'); useApp.getState().showToast('Coach IA activé !', '✨') }
    else { setState(r); setApiKey('') }
    onChange?.()
  }
  return (
    <div className="card stack">
      <div className="h3">✨ Activer le vrai coach IA</div>
      <div className="small muted">Colle ici une clé Claude (elle commence par <code>sk-ant-</code>). Rajah devient alors un vrai coach : réponses sur mesure, analyse des photos d’assiette, menus et bilans rédigés. La clé reste uniquement sur ce téléphone.</div>
      <input className="input" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="sk-ant-…" />
      <div className="row">
        <button className="btn sm grow" onClick={save} disabled={state === 'test'}>{state === 'test' ? 'Vérification…' : 'Enregistrer'}</button>
        {apiKey() && <button className="btn sm white" onClick={() => { setKey(''); setApiKey(''); setState(''); onChange?.() }}>Retirer</button>}
      </div>
      {state === 'ok' && apiKey() && <div className="small" style={{ color: 'var(--sage-d, #5d7a58)' }}>✅ Coach IA actif sur ce téléphone.</div>}
      {state && state !== 'ok' && state !== 'test' && <div className="small" style={{ color: 'var(--rose-d)' }}>{state}</div>}
    </div>
  )
}

function About() {
  const [mode, setMode] = useState<AiMode | '…'>('…')
  const [url, setUrl] = useState(serverUrl())
  useEffect(() => {
    aiMode().then(setMode)
  }, [])
  const rows: [string, string, string, string][] = [
    ['📚', 'Table CIQUAL (ANSES)', 'Intégrée, fonctionne hors-ligne', 'Aucune clé'],
    ['🌍', 'Open Food Facts', 'Recherche de produits et code-barres', 'Internet, aucune clé'],
    ['📷', 'Scanner de code-barres', 'Caméra de l’iPhone', 'Autorisation caméra'],
    ['🎙️', 'Dictée vocale', 'Reconnaissance vocale du navigateur ou micro du clavier', 'Aucune clé'],
    ['✦', 'Photo d’assiette, analyse fine (facultatif)', 'Claude (Anthropic)', 'Serveur Rajah'],
    ['🔄', 'Synchronisation entre iPhone', 'Serveur Rajah familial (facultatif)', 'Serveur + code d’invitation'],
  ]
  return (
    <div className="stack">
      <div className="card row" style={{ gap: 12 }}>
        <Rajah mood="happy" size={60} />
        <div className="grow"><div className="h3">Rajah 🐾</div><div className="small muted">En souvenir d’un chat très aimé, pour veiller sur Laurence et Elena.</div></div>
      </div>
      <div className="card">
        <div className="row between" style={{ marginBottom: 6 }}><div className="h3">Connexions</div>{mode !== '…' && (mode === 'local' ? <span className="pill">IA : hors-ligne</span> : <ApiPill label={mode === 'claude' ? 'IA : Claude' : mode === 'key' ? 'IA : Claude (clé)' : 'IA : serveur'} />)}</div>
        {rows.map(([e, t, d, k]) => (
          <div key={t} className="list-row small" style={{ alignItems: 'flex-start' }}>
            <span style={{ fontSize: 18 }}>{e}</span>
            <div className="grow"><div className="bold">{t}</div><div className="tiny muted">{d}</div></div>
            <span className={`pill ${k.includes('ANTHROPIC') || k.includes('Serveur') ? 'api' : ''}`} style={{ maxWidth: 130, whiteSpace: 'normal', textAlign: 'right' }}>{k}</span>
          </div>
        ))}
      </div>
      {/* Coach IA mis de côté pour l’instant : <KeyCard onChange={() => aiMode().then(setMode)} /> */}
      <div className="card stack">
        <div className="h3">Serveur Rajah (facultatif)</div>
        <div className="small muted">Adresse du serveur qui active le coach IA et la synchronisation. La clé API reste sur le serveur, jamais dans l’app.</div>
        <div className="row">
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
          <button className="btn sm" onClick={() => { try { localStorage.setItem('rajah:server', url) } catch { /* */ } resetAiMode(); aiMode().then(setMode) }}>OK</button>
        </div>
      </div>
      <div className="card rose small">
        <b>Important</b> : Rajah est un outil de suivi et de motivation. Il ne pose pas de diagnostic, ne remplace pas un médecin, un diététicien ou un traitement. Les valeurs nutritionnelles sont indicatives. En cas d’urgence : 15 ou 112.
      </div>
    </div>
  )
}

export function Me() {
  const { me, closeMe, openMe } = useNav()
  const page = me ?? 'menu'
  const body = useMemo(() => {
    switch (page) {
      case 'progress': return <Progress />
      case 'weekly': return <Weekly />
      case 'goals': return <Goals />
      case 'profile': return <ProfileEdit />
      case 'reminders': return <Reminders />
      case 'share': return <Share />
      case 'settings': return <SettingsPage />
      case 'sync': return <Sync />
      case 'about': return <About />
      case 'menus': return <Menus />
      case 'courses': return <Shopping />
      case 'frigo': return <Fridge mode="local" />
      default: return <Menu />
    }
  }, [page])
  return (
    <Sheet open onClose={closeMe} full title={
      <span className="row" style={{ gap: 6 }}>
        {page !== 'menu' && <button className="link" onClick={() => openMe('menu')} aria-label="Retour">‹</button>}
        {TITLES[page]}
      </span>
    }>
      {body}
    </Sheet>
  )
}

