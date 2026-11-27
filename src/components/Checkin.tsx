import { useState } from 'react'
import { useApp, XP } from '../store'
import { useNav } from '../nav'
import { dkey } from '../lib/dates'
import { EmojiScale, ENERGY, MOODS, Seg, Sheet } from './ui'

export function CheckinSheet() {
  const { data, updateDay, award, showToast } = useApp()
  const { checkin, set } = useNav()
  const day = data!.days[dkey()]
  const [mood, setMood] = useState(day?.mood)
  const [energy, setEnergy] = useState(day?.energy)
  const [sleep, setSleep] = useState(day?.sleep ?? data!.answers.sleepHours ?? 7)
  const [sq, setSq] = useState(day?.sleepQuality)
  const [act, setAct] = useState(day?.activity ?? 0)
  const [weight, setWeight] = useState(day?.weight ? String(day.weight) : '')
  const close = () => set({ checkin: false })
  const save = () => {
    updateDay((d) => {
      d.mood = mood
      d.energy = energy
      d.sleep = sleep
      d.sleepQuality = sq
      d.activity = act
      if (weight) d.weight = Number(weight.replace(',', '.'))
    })
    if (mood && energy) award('checkin', XP.checkin)
    showToast('Météo intérieure notée, merci !', '🌤️')
    close()
  }
  return (
    <Sheet open={!!checkin} onClose={close} title="Ma météo intérieure">
      <div className="stack" style={{ gap: 18 }}>
        <div className="stack" style={{ gap: 6 }}>
          <div className="label">Humeur</div>
          <EmojiScale value={mood} onChange={setMood} emojis={MOODS} labels={['Difficile', 'Bof', 'Neutre', 'Bien', 'Super']} />
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <div className="label">Énergie</div>
          <EmojiScale value={energy} onChange={setEnergy} emojis={ENERGY} labels={['Épuisée', 'Fatiguée', 'Correcte', 'En forme', 'Pleine d’énergie']} />
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <div className="row between"><div className="label">Sommeil cette nuit</div><b>{sleep} h</b></div>
          <input type="range" min={3} max={12} step={0.5} value={sleep} onChange={(e) => setSleep(Number(e.target.value))} style={{ accentColor: 'var(--accent)' }} />
          <Seg value={String(sq ?? '')} options={[{ id: '1', label: 'Agité' }, { id: '3', label: 'Moyen' }, { id: '5', label: 'Réparateur' }]} onChange={(v) => setSq(Number(v))} />
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <div className="row between"><div className="label">Mouvement aujourd’hui</div><b>{act} min</b></div>
          <input type="range" min={0} max={120} step={5} value={act} onChange={(e) => setAct(Number(e.target.value))} style={{ accentColor: 'var(--accent)' }} />
          {data!.settings.recovery.enabled && <div className="tiny faint">En récupération, suis le niveau d’activité autorisé par ton équipe médicale.</div>}
        </div>
        {data!.settings.showWeight && (
          <div className="field">
            <label>Poids (facultatif)</label>
            <input className="input" inputMode="decimal" placeholder="kg" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </div>
        )}
        <button className="btn block" onClick={save}>Enregistrer</button>
      </div>
    </Sheet>
  )
}
