import { useState } from 'react'
import { useApp } from '../store'
import { useNav } from '../nav'
import { Header } from './Today'
import { Bar, QualityPill, Sheet } from '../components/ui'
import { addDays, dkey, frDate, parseKey } from '../lib/dates'
import { MEALS, MICROS, NUTRIENTS, entryValue, fmt, needs, suggestions, totals } from '../lib/nutrition'
import type { Entry, NutrientKey } from '../lib/types'

const SRC: Record<string, string> = { ciqual: 'CIQUAL', off: 'Open Food Facts', ia: 'Estimation IA', perso: 'Aliment perso' }

export function EntryEditor({ entry, onClose, dateKey }: { entry: Entry; onClose: () => void; dateKey: string }) {
  const { updateDay, update } = useApp()
  const [grams, setGrams] = useState(entry.grams)
  const [meal, setMeal] = useState(entry.meal)
  const save = () => {
    updateDay((d) => {
      const e = d.entries.find((x) => x.id === entry.id)
      if (e) {
        e.grams = grams
        e.meal = meal
      }
    }, dateKey)
    onClose()
  }
  const remove = () => {
    updateDay((d) => (d.entries = d.entries.filter((x) => x.id !== entry.id)), dateKey)
    onClose()
  }
  const preview = { ...entry, grams }
  return (
    <Sheet open onClose={onClose} title={entry.name}>
      <div className="stack">
        <div className="row wrap" style={{ gap: 6 }}>
          <QualityPill q={entry.quality} />
          <span className="pill">{SRC[entry.source]}</span>
          {entry.brand && <span className="pill">{entry.brand}</span>}
        </div>
        <div className="field">
          <label>Quantité (g ou mL)</label>
          <div className="row">
            <button className="icon-btn" onClick={() => setGrams(Math.max(5, grams - 10))}>−</button>
            <input className="input center bold" inputMode="numeric" value={grams} onChange={(e) => setGrams(Number(e.target.value) || 0)} />
            <button className="icon-btn" onClick={() => setGrams(grams + 10)}>+</button>
          </div>
        </div>
        <div className="chips">
          {MEALS.map((m) => <button key={m.id} className={`chip ${meal === m.id ? 'on' : ''}`} onClick={() => setMeal(m.id)}>{m.emoji} {m.label}</button>)}
        </div>
        <NutrientTable entries={[preview]} />
        <div className="row">
          <button className="btn danger" onClick={remove}>Supprimer</button>
          <button className="btn grow" onClick={save}>Enregistrer</button>
        </div>
        <button className="btn ghost" onClick={() => { update((d) => { if (!d.favoritesFoods.includes(entry.name)) d.favoritesFoods.push(entry.name) }); useApp.getState().showToast('Ajouté aux favoris', '⭐') }}>⭐ Ajouter aux favoris</button>
      </div>
    </Sheet>
  )
}

export function NutrientTable({ entries }: { entries: Entry[] }) {
  const keys: NutrientKey[] = ['kcal', 'prot', 'gluc', 'sucres', 'lip', 'fibres', 'sel', ...MICROS]
  return (
    <div className="card flat" style={{ padding: '6px 14px' }}>
      {keys.map((k) => {
        const vals = entries.map((e) => entryValue(e, k))
        const known = vals.filter((v): v is number => v !== undefined)
        const allMissing = known.length === 0
        const est = entries.some((e) => e.quality === 'estimee' && e.per100[k] !== undefined)
        return (
          <div key={k} className="row between small" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
            <span>{NUTRIENTS[k].label}</span>
            <span className="row" style={{ gap: 6 }}>
              <b>{allMissing ? '—' : fmt(known.reduce((a, b) => a + b, 0), NUTRIENTS[k].unit)}</b>
              <QualityPill q={allMissing ? 'na' : est ? 'estimee' : 'reelle'} />
            </span>
          </div>
        )
      })}
    </div>
  )
}

export function Journal() {
  const { data } = useApp()
  const { date, set, openAdd } = useNav()
  const [edit, setEdit] = useState<Entry | null>(null)
  const [details, setDetails] = useState(false)
  const day = data!.days[date]
  const t = totals(day?.entries ?? [])
  const { targets } = needs(data!)
  const isToday = date === dkey()
  const shift = (n: number) => {
    const next = dkey(addDays(parseKey(date), n))
    if (next <= dkey()) set({ date: next })
  }
  const sug = isToday ? suggestions(data!, day, 3) : []
  return (
    <div className="screen stack">
      <Header title="Mon journal" subtitle="Repas & apports" />
      <div className="card row between" style={{ padding: '8px 10px' }}>
        <button className="icon-btn" style={{ boxShadow: 'none' }} onClick={() => shift(-1)} aria-label="Jour précédent">‹</button>
        <div className="center">
          <div className="bold">{isToday ? 'Aujourd’hui' : frDate(date, { weekday: 'long' })}</div>
          <div className="small muted">{frDate(date, { day: 'numeric', month: 'long' })}</div>
        </div>
        <button className="icon-btn" style={{ boxShadow: 'none', opacity: isToday ? 0.3 : 1 }} onClick={() => shift(1)} aria-label="Jour suivant">›</button>
      </div>

      <button className="card pressable" style={{ textAlign: 'left' }} onClick={() => setDetails(true)}>
        <div className="grid3 center">
          {(['prot', 'fibres', 'gluc'] as NutrientKey[]).map((k) => (
            <div key={k}>
              <div className="bold" style={{ fontSize: 18 }}>{fmt(t.values[k], 'g')}</div>
              <div className="tiny muted">{NUTRIENTS[k].label}</div>
              <div style={{ marginTop: 6 }}><Bar value={t.values[k] ?? 0} max={targets[k] ?? 1} height={6} /></div>
            </div>
          ))}
        </div>
        <div className="row between tiny faint" style={{ marginTop: 10 }}>
          {data!.settings.showCalories ? <span>{Math.round(t.values.kcal ?? 0)} kcal</span> : <span />}
          <span>Détail des nutriments ›</span>
        </div>
      </button>

      {MEALS.map((m) => {
        const items = day?.entries.filter((e) => e.meal === m.id) ?? []
        const mt = totals(items).values
        const symptom = day?.mealSymptoms?.find((s) => s.meal === m.id)
        return (
          <div key={m.id} className="card">
            <div className="card-head" style={{ marginBottom: items.length ? 6 : 0 }}>
              <div className="row" style={{ gap: 10 }}>
                <span style={{ fontSize: 26 }}>{m.emoji}</span>
                <div>
                  <div className="h3">{m.label}</div>
                  {items.length > 0 && <div className="tiny muted">{data!.settings.showCalories ? `${Math.round(mt.kcal ?? 0)} kcal · ` : ''}{fmt(mt.prot, 'g')} prot. · {fmt(mt.fibres, 'g')} fibres</div>}
                </div>
              </div>
              <button className="btn sm soft" onClick={() => { set({ date }); openAdd({ meal: m.id }) }}>+ Ajouter</button>
            </div>
            {items.map((e) => (
              <button key={e.id} className="list-row" onClick={() => setEdit(e)}>
                <div className="grow">
                  <div className="bold small">{e.name}</div>
                  <div className="tiny muted">{e.grams} g{data!.settings.showCalories && e.per100.kcal !== undefined ? ` · ${Math.round(entryValue(e, 'kcal')!)} kcal` : ''}{e.brand ? ` · ${e.brand}` : ''}</div>
                </div>
                <QualityPill q={e.quality} />
              </button>
            ))}
            {items.length > 0 && (
              <button className="small link" style={{ marginTop: 8 }} onClick={() => set({ symptomFor: m.id })}>
                {symptom ? `🫶 Ressenti noté${symptom.bloating !== undefined ? ` · ballonnements ${symptom.bloating}/10` : ''}` : '🫶 Comment je me sens après ce repas ?'}
              </button>
            )}
          </div>
        )
      })}

      {sug.length > 0 && (
        <div className="card tint">
          <div className="h3" style={{ marginBottom: 8 }}>🧺 Pour compléter tes besoins</div>
          {sug.map((s) => (
            <div key={s.key} className="small" style={{ marginBottom: 6 }}>
              <b>{NUTRIENTS[s.key].label}</b> ({Math.round(s.pct * 100)} %) : {s.foods.map((x) => x.f.name.toLowerCase()).join(', ')}
            </div>
          ))}
        </div>
      )}

      <div className="card flat small muted">
        <div className="row wrap" style={{ gap: 6, marginBottom: 6 }}><QualityPill q="reelle" /><QualityPill q="estimee" /><QualityPill q="na" /></div>
        <b>Réelle</b> : issue de la table CIQUAL (ANSES) ou d’Open Food Facts. <b>Estimée</b> : calculée par l’IA à partir d’une photo ou d’une description. <b>Indisponible</b> : la base ne fournit pas cette valeur, elle n’est pas comptée.
      </div>

      {edit && <EntryEditor entry={edit} dateKey={date} onClose={() => setEdit(null)} />}
      <Sheet open={details} onClose={() => setDetails(false)} title="Détail de la journée">
        <NutrientTable entries={day?.entries ?? []} />
      </Sheet>
    </div>
  )
}
