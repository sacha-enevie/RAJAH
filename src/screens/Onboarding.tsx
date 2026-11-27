import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useApp } from '../store'
import { Rajah, COATS, type RajahMood } from '../components/Rajah'
import { Chips, Seg, SettingRow } from '../components/ui'
import type { Answers, GoalId } from '../lib/types'
import { dkey } from '../lib/dates'

export const GOALS: { id: GoalId; label: string }[] = [
  { id: 'alimentation', label: '🥗 Mieux manger' },
  { id: 'energie', label: '⚡ Plus d’énergie' },
  { id: 'digestion', label: '🫶 Confort digestif' },
  { id: 'recuperation', label: '🩹 Récupération' },
  { id: 'sommeil', label: '😴 Mieux dormir' },
  { id: 'serenite', label: '🧘‍♀️ Sérénité' },
  { id: 'activite', label: '🚶‍♀️ Bouger plus' },
  { id: 'maintien', label: '⚖️ Maintien du poids' },
  { id: 'perte', label: '🌿 Perte de poids progressive' },
  { id: 'prise', label: '🌱 Prise de poids' },
]

const HABITS = ['Je saute souvent le petit-déj', 'Il m’arrive de sauter un repas', 'Je grignote', 'Je mange tard le soir', 'J’ai souvent faim le soir', 'Je cuisine maison', 'J’ai peu de temps pour cuisiner', 'Je mange souvent dehors', 'Je commande souvent à emporter', 'Je mange à la cantine / au travail', 'Je mange souvent seule', 'Je mange en famille', 'Je mange vite', 'Je mange devant un écran', 'Je mange peu de légumes', 'Je mange peu de fruits', 'J’aime le sucré', 'J’aime le salé', 'Je bois peu d’eau', 'Je bois des sodas ou jus', 'Plusieurs cafés par jour', 'Un verre d’alcool de temps en temps', 'J’ai des horaires irréguliers', 'Je mange plus quand je suis stressée', 'J’ai peu d’appétit']
const FAVS = ['Pâtes', 'Riz', 'Poisson', 'Poulet', 'Viande rouge', 'Légumes rôtis', 'Gratins', 'Soupes', 'Salades', 'Quiches et tartes', 'Fromage', 'Yaourts', 'Chocolat', 'Pâtisseries', 'Fruits rouges', 'Cuisine asiatique', 'Cuisine italienne', 'Cuisine orientale', 'Cuisine antillaise', 'Cuisine africaine', 'Cuisine indienne', 'Œufs', 'Avocat', 'Lentilles', 'Pois chiches', 'Patate douce', 'Fruits de mer']
const DISLIKES = ['Brocoli', 'Épinards', 'Poisson', 'Fruits de mer', 'Champignons', 'Chou-fleur', 'Chou', 'Betterave', 'Courgette', 'Aubergine', 'Poivron', 'Avocat', 'Lentilles', 'Pois chiches', 'Tofu', 'Fromage de chèvre', 'Fromages forts', 'Coriandre', 'Oignon', 'Ail', 'Épices fortes', 'Abats', 'Porc', 'Viande rouge']
const ALLERGIES = ['Gluten', 'Lactose', 'Œuf', 'Arachide', 'Fruits à coque', 'Poisson', 'Crustacés', 'Mollusques', 'Soja', 'Sésame', 'Moutarde', 'Céleri', 'Lupin', 'Sulfites', 'Kiwi', 'Pêche / fruits à noyau']
const HEALTH = ['Endométriose', 'Opération digestive récente', 'Syndrome de l’intestin irritable', 'Reflux / brûlures d’estomac', 'Constipation fréquente', 'Ballonnements fréquents', 'SOPK', 'Ménopause', 'Périménopause', 'Anémie / fer bas', 'Carence en vitamine D', 'Thyroïde', 'Diabète', 'Hypertension', 'Cholestérol', 'Ostéoporose', 'Migraines', 'Fatigue chronique', 'Anxiété / stress', 'Grossesse ou allaitement', 'Traitement médical en cours', 'Aucun en particulier']
const MOTIV = ['Me sentir bien dans mon corps', 'Avoir plus d’énergie', 'Prendre soin de ma santé', 'Mieux digérer', 'Moins de douleurs', 'Bien récupérer après mon opération', 'Me remettre en forme', 'Mieux dormir', 'Partager un défi avec ma fille / ma mère', 'Apprendre à mieux manger', 'Cuisiner plus souvent', 'Retrouver de la sérénité']

const opt = (xs: string[]) => xs.map((x) => ({ id: x, label: x }))

function FreeAdd({ onAdd, placeholder }: { onAdd: (v: string) => void; placeholder: string }) {
  const [v, setV] = useState('')
  return (
    <form className="row" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); setV('') } }}>
      <input className="input" value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
      <button className="btn sm soft" type="submit">Ajouter</button>
    </form>
  )
}

/** Une précision libre, propre à chaque question */
function Precision({ value, onChange, placeholder }: { value?: string; onChange: (v: string) => void; placeholder: string }) {
  const [open, setOpen] = useState(!!value)
  if (!open) return <button className="chip" style={{ alignSelf: 'flex-start' }} onClick={() => setOpen(true)}>✏️ Ajouter une précision</button>
  return (
    <div className="field">
      <label>Une précision ? (facultatif)</label>
      <textarea className="input" style={{ minHeight: 70 }} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoFocus={!value} />
    </div>
  )
}

export function Onboarding() {
  const { data, update, award } = useApp()
  // on reprend là où on s'était arrêté
  const [step, setStep] = useState(data!.onboardingStep ?? 0)
  const [a, setA] = useState<Answers>(data!.answers)
  const [cycle, setCycle] = useState(data!.settings.cycleTracking)
  const [menopause, setMenopause] = useState(data!.settings.menopauseTracking)
  const [recovery, setRecovery] = useState(data!.settings.recovery)
  const [showCal, setShowCal] = useState(data!.settings.showCalories)
  const [showWeight, setShowWeight] = useState(data!.settings.showWeight)
  const [coat, setCoat] = useState(data!.settings.rajahCoat)
  // brouillon enregistré à chaque réponse : fermer l'appli ne fait rien perdre
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    update((d) => {
      if (d.onboarded) return
      d.answers = a
      d.onboardingStep = step
      d.settings.cycleTracking = cycle
      d.settings.menopauseTracking = menopause
      d.settings.recovery = recovery
      d.settings.showCalories = showCal
      d.settings.showWeight = showWeight
      d.settings.rajahCoat = coat
    })
  }, [a, step, cycle, menopause, recovery, showCal, showWeight, coat]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (p: Partial<Answers>) => setA((x) => ({ ...x, ...p }))
  const name = data!.name
  const note = (k: string, placeholder: string) => <Precision value={a.notes?.[k]} placeholder={placeholder} onChange={(v) => setA((x) => ({ ...x, notes: { ...x.notes, [k]: v } }))} />

  const custom = (list: string[], base: string[]) => list.filter((x) => !base.includes(x))

  const steps: { say: string; mood?: RajahMood; body: ReactNode; skip?: boolean }[] = [
    {
      say: `Miaou ${name} ! Je suis Rajah. Je vais veiller sur toi, t’encourager et faire fleurir ton jardin à chaque bonne habitude. On fait connaissance ? Ça prend 3 minutes.`,
      mood: 'happy',
      body: (
        <div className="stack">
          <div className="card sage"><b>🌱 Ici, pas de régime ni de culpabilité.</b><div className="small muted">On ajoute de bonnes choses, on écoute son corps, et on célèbre chaque petit pas.</div></div>
          <div className="card lav"><b>🔐 Tes données sont à toi.</b><div className="small muted">Elles sont chiffrées sur ton téléphone, et tu choisis ce que tu partages.</div></div>
          <div className="small faint">Toutes les questions sont facultatives.</div>
        </div>
      ),
    },
    {
      say: 'Pour commencer, quel âge as-tu ?',
      body: (
        <div className="stack">
          <input className="input" type="number" inputMode="numeric" placeholder="Âge" value={a.age ?? ''} onChange={(e) => set({ age: e.target.value ? Number(e.target.value) : undefined })} style={{ fontSize: 28, textAlign: 'center', fontWeight: 800 }} />
        </div>
      ),
      skip: true,
    },
    {
      say: 'Ta taille, et ton poids si tu le souhaites. Le poids est vraiment facultatif : tu peux choisir de ne jamais le voir.',
      body: (
        <div className="stack">
          <div className="grid2">
            <div className="field"><label>Taille (cm)</label><input className="input" type="number" inputMode="numeric" value={a.height ?? ''} onChange={(e) => set({ height: e.target.value ? Number(e.target.value) : undefined })} /></div>
            <div className="field"><label>Poids (kg, facultatif)</label><input className="input" type="number" inputMode="decimal" value={a.weight ?? ''} onChange={(e) => set({ weight: e.target.value ? Number(e.target.value) : undefined })} /></div>
          </div>
          <div className="card flat" style={{ padding: '4px 14px' }}>
            <SettingRow emoji="⚖️" title="Suivre mon poids" desc="Afficher le poids et sa courbe" on={showWeight} onChange={setShowWeight} />
            <SettingRow emoji="🔥" title="Afficher les calories" desc="Tu peux les masquer à tout moment" on={showCal} onChange={setShowCal} />
          </div>
        </div>
      ),
      skip: true,
    },
    {
      say: 'Qu’est-ce qui compte le plus pour toi en ce moment ? Tu peux en choisir plusieurs.',
      body: (
        <div className="stack">
          <Chips options={GOALS.filter((g) => !(recovery.enabled && g.id === 'perte'))} value={a.goals} onChange={(v) => set({ goals: v as GoalId[] })} />
          {a.goals.includes('perte') && <div className="card sand small">🌿 Ici, la perte de poids est toujours progressive : Rajah ne valorise jamais la privation ni la vitesse, seulement les habitudes qui te font du bien.</div>}
          {note('goals', 'Ex. : retrouver de l’énergie l’après-midi, préparer un événement…')}
        </div>
      ),
    },
    {
      say: 'Comment manges-tu au quotidien ?',
      body: (
        <div className="stack">
          <div className="label">Régime alimentaire</div>
          <Chips multi={false} options={[{ id: 'omnivore', label: 'Je mange de tout' }, { id: 'flexitarien', label: 'Flexitarienne' }, { id: 'pescetarien', label: 'Pescétarienne' }, { id: 'vegetarien', label: 'Végétarienne' }, { id: 'vegan', label: 'Végane' }]}
            value={a.diet ? [a.diet] : []} onChange={(v) => set({ diet: v[0] as Answers['diet'] })} />
          <div className="label" style={{ marginTop: 6 }}>Mes habitudes</div>
          <Chips options={opt([...HABITS, ...custom(a.habits, HABITS)])} value={a.habits} onChange={(v) => set({ habits: v })} />
          <FreeAdd placeholder="Une autre habitude…" onAdd={(v) => set({ habits: [...a.habits, v] })} />
          {note('eating', 'Ex. : je ne mange pas de porc, je jeûne pendant le Ramadan, je travaille de nuit…')}
        </div>
      ),
    },
    {
      say: 'Miam ! Quels sont tes plats préférés ? Je m’en servirai pour tes recettes.',
      mood: 'love',
      body: (
        <div className="stack">
          <Chips options={opt([...FAVS, ...custom(a.favorites, FAVS)])} value={a.favorites} onChange={(v) => set({ favorites: v })} />
          <FreeAdd placeholder="Un autre plat…" onAdd={(v) => set({ favorites: [...a.favorites, v] })} />
          {note('favorites', 'Ex. : le poulet basquaise de maman, les plats pas trop épicés…')}
        </div>
      ),
    },
    {
      say: 'Et ce que tu n’aimes pas du tout ? Promis, je ne te le proposerai pas.',
      body: (
        <div className="stack">
          <Chips options={opt([...DISLIKES, ...custom(a.dislikes, DISLIKES)])} value={a.dislikes} onChange={(v) => set({ dislikes: v })} />
          <FreeAdd placeholder="Un autre aliment…" onAdd={(v) => set({ dislikes: [...a.dislikes, v] })} />
          {note('dislikes', 'Ex. : j’aime les tomates cuites mais pas crues…')}
        </div>
      ),
    },
    {
      say: 'As-tu des allergies ou des intolérances ? C’est important pour moi.',
      body: (
        <div className="stack">
          <div className="label">Allergies</div>
          <Chips options={opt([...ALLERGIES, ...custom(a.allergies, ALLERGIES)])} value={a.allergies} onChange={(v) => set({ allergies: v })} />
          <div className="label" style={{ marginTop: 6 }}>Intolérances</div>
          <Chips options={opt(['Lactose', 'Gluten', 'FODMAP', 'Fructose', 'Histamine', ...custom(a.intolerances, ['Lactose', 'Gluten', 'FODMAP', 'Fructose', 'Histamine'])])} value={a.intolerances} onChange={(v) => set({ intolerances: v })} />
          <FreeAdd placeholder="Autre allergie ou intolérance…" onAdd={(v) => set({ allergies: [...a.allergies, v] })} />
          {note('allergies', 'Ex. : réaction légère au kiwi cru, allergie confirmée par un allergologue…')}
        </div>
      ),
    },
    {
      say: 'Y a-t-il quelque chose sur ta santé que je devrais savoir pour bien t’accompagner ? Je ne poserai jamais de diagnostic : je m’adapte, c’est tout.',
      body: (
        <div className="stack">
          <Chips options={opt([...HEALTH, ...custom(a.health, HEALTH)])} value={a.health} onChange={(v) => {
            set({ health: v })
            if (v.includes('Opération digestive récente') && !a.health.includes('Opération digestive récente')) setRecovery((r) => ({ ...r, enabled: true, since: r.since ?? dkey() }))
            if ((v.includes('Ménopause') || v.includes('Périménopause')) && !menopause) setMenopause(true)
            if (v.includes('Endométriose') && !cycle) setCycle(true)
          }} />
          <div className="card flat" style={{ padding: '4px 14px' }}>
            <SettingRow emoji="🌙" title="Suivi du cycle" desc="Règles, douleurs, prévisions" on={cycle} onChange={setCycle} />
            <SettingRow emoji="🌸" title="Suivi de la ménopause" desc="Bouffées de chaleur, sommeil, humeur" on={menopause} onChange={setMenopause} />
            <SettingRow emoji="🩹" title="Mode récupération" desc="Après une opération ou une période fragile" on={recovery.enabled} onChange={(v) => setRecovery((r) => ({ ...r, enabled: v, since: r.since ?? dkey() }))} />
          </div>
          <FreeAdd placeholder="Autre chose sur ma santé…" onAdd={(v) => set({ health: [...a.health, v] })} />
          {note('health', 'Ex. : traitement en cours, date de l’opération, ce que mon médecin m’a conseillé…')}
          {recovery.enabled && (
            <div className="card lav stack" style={{ gap: 10 }}>
              <b>🩹 Mode récupération</b>
              <div className="small">Rajah ne fixera <b>aucun objectif calorique</b> et ne proposera <b>aucun régime</b>. Note ici les consignes de tes médecins : elles guideront les recettes et les conseils.</div>
              <textarea className="input" placeholder="Ex. : petits repas fractionnés, éviter les crudités pendant 4 semaines, textures tendres…" value={recovery.doctorNotes} onChange={(e) => setRecovery({ ...recovery, doctorNotes: e.target.value })} />
              <SettingRow title="Petits repas fractionnés" on={recovery.smallMeals} onChange={(v) => setRecovery({ ...recovery, smallMeals: v })} />
              <SettingRow title="Textures douces et tendres" on={recovery.softTextures} onChange={(v) => setRecovery({ ...recovery, softTextures: v })} />
              <SettingRow title="Phase pauvre en fibres prescrite" desc="Uniquement si ton équipe te l’a demandé" on={recovery.lowFiberPhase} onChange={(v) => setRecovery({ ...recovery, lowFiberPhase: v })} />
            </div>
          )}
        </div>
      ),
    },
    {
      say: 'Parlons sommeil et mouvement, deux super-pouvoirs pour la santé.',
      mood: 'sleep',
      body: (
        <div className="stack">
          <div className="label">Combien d’heures dors-tu en moyenne ?</div>
          <Seg value={String(a.sleepHours ?? '')} options={['5', '6', '7', '8', '9'].map((h) => ({ id: h, label: h === '5' ? '≤5 h' : h === '9' ? '9 h+' : h + ' h' }))} onChange={(v) => set({ sleepHours: Number(v) })} />
          <div className="label" style={{ marginTop: 6 }}>Ton activité physique</div>
          <Chips multi={false} options={[{ id: 'faible', label: '🛋️ Plutôt calme' }, { id: 'moderee', label: '🚶‍♀️ Modérée' }, { id: 'active', label: '🚴‍♀️ Active' }, { id: 'tres', label: '🏃‍♀️ Très active' }]} value={a.activity ? [a.activity] : []} onChange={(v) => set({ activity: v[0] as Answers['activity'] })} />
          {note('sleep', 'Ex. : je me réveille la nuit, je marche 30 min pour aller au travail, j’aime le yoga…')}
        </div>
      ),
    },
    {
      say: 'Dernière question : qu’est-ce qui te motive ?',
      body: (
        <div className="stack">
          <Chips multi={false} options={opt(MOTIV)} value={a.motivation ? [a.motivation] : []} onChange={(v) => set({ motivation: v[0] })} />
          {note('motivation', 'Dis-le avec tes mots, je m’en souviendrai pour t’encourager.')}
        </div>
      ),
    },
    {
      say: 'Et moi, comment veux-tu que je sois ? Choisis ma robe !',
      mood: 'proud',
      body: (
        <div className="grid3">
          {Object.entries(COATS).map(([id, c]) => (
            <button key={id} className="card pressable center" onClick={() => setCoat(id)} style={{ padding: 8, boxShadow: 'none', border: coat === id ? '2.5px solid var(--accent)' : '2.5px solid transparent' }}>
              <Rajah size={70} coat={id} mood={coat === id ? 'happy' : 'idle'} />
              <div className="tiny bold">{c.label}</div>
            </button>
          ))}
        </div>
      ),
    },
  ]

  const last = step === steps.length - 1
  const s = steps[step]

  const finish = () => {
    update((d) => {
      d.answers = a
      d.settings.cycleTracking = cycle
      d.settings.menopauseTracking = menopause
      d.settings.recovery = recovery
      d.settings.showCalories = recovery.enabled ? false : showCal
      d.settings.showWeight = showWeight
      d.settings.rajahCoat = coat
      if (a.weight && showWeight) {
        const k = dkey()
        d.days[k] = { ...(d.days[k] ?? { entries: [], water: 0 }), weight: a.weight }
      }
      d.onboarded = true
      delete d.onboardingStep
    })
    setTimeout(() => award('onboarding', 20), 200)
    useApp.getState().celebrate({ emoji: '🌱', title: 'Ton jardin est planté !', text: 'Chaque bonne habitude le fera grandir. Rajah est ravi de t’accompagner.', big: true })
  }

  return (
    <div className="screen" style={{ paddingBottom: 'calc(var(--safe-bottom) + 120px)' }} key={step}>
      <div className="progress" style={{ height: 8, marginBottom: 18 }}>
        <div style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
      </div>
      <div className="stack" style={{ gap: 18 }}>
        <div className="row" style={{ alignItems: 'flex-end', gap: 10 }}>
          <div style={{ flex: 'none' }}><Rajah mood={s.mood ?? 'idle'} size={84} coat={coat} /></div>
          <div className="bubble grow" style={{ marginBottom: 12, fontSize: 15 }}>{s.say}</div>
        </div>
        {s.body}
      </div>
      <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, padding: '12px 16px calc(var(--safe-bottom) + 14px)', background: 'linear-gradient(transparent, var(--beige) 30%)' }}>
        <div className="row" style={{ maxWidth: 488, margin: '0 auto' }}>
          {step > 0 && <button className="btn white" onClick={() => setStep(step - 1)} aria-label="Retour">‹</button>}
          <button className="btn grow" onClick={() => (last ? finish() : setStep(step + 1))}>
            {step === 0 ? 'C’est parti ! 🐾' : last ? 'Planter mon jardin 🌱' : 'Continuer'}
          </button>
        </div>
      </div>
    </div>
  )
}
