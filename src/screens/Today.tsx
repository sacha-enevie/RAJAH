import { useEffect, useState } from 'react'
import { profileMeta, useApp, XP, newDay } from '../store'
import { useNav } from '../nav'
import { Puick, Rajah } from '../components/Rajah'
import { Bar, MultiRing, Ring, ENERGY, MOODS } from '../components/ui'
import { dkey, frDate, greeting, dayOfYear, weekKey } from '../lib/dates'
import { MEALS, MICROS, NUTRIENTS, fmt, needs, suggestions, totals } from '../lib/nutrition'
import { funLine } from '../lib/fun'
import { goalLabel, mainGoal, mealNow, missions } from '../lib/missions'
import { challengeAutoDone, dailyChallenge, levelName, levelOf, streak, weeklyChallenges } from '../lib/game'
import { encouragement, tipOfDay } from '../lib/coach'
import { ANECDOTES } from '../data/content'
import { fireConfetti } from '../lib/fx'
import type { NutrientKey } from '../lib/types'

export function Header({ title, subtitle }: { title?: string; subtitle?: string }) {
  const { data } = useApp()
  const openMe = useNav((s) => s.openMe)
  const meta = profileMeta(data!.id)
  const s = streak(data!)
  const lv = levelOf(data!.xp)
  return (
    <div className="row between" style={{ marginBottom: 6 }}>
      <div className="grow">
        <div className="eyebrow">{subtitle ?? frDate(dkey())}</div>
        <div className="title">{title ?? `${greeting()} ${data!.name}`}</div>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <span className="pill" style={{ background: '#FFF1DC', color: '#B26A12', fontSize: 13, padding: '6px 10px' }} title="Série de jours">🔥 {s}</span>
        <button onClick={() => openMe()} className="pressable" aria-label="Mon espace"
          style={{ width: 44, height: 44, borderRadius: 16, background: meta.soft, fontSize: 24, position: 'relative' }}>
          {meta.emoji}
          <span style={{ position: 'absolute', bottom: -4, right: -4, background: 'var(--accent)', color: '#fff', fontSize: 10, fontWeight: 800, borderRadius: 8, padding: '1px 5px' }}>{lv.level}</span>
        </button>
      </div>
    </div>
  )
}

function WaterCard() {
  const { data, updateDay, award } = useApp()
  const day = data!.days[dkey()] ?? newDay()
  const goal = data!.settings.waterGoal
  const glasses = Math.round(goal / 250)
  const full = Math.floor(day.water / 250)
  const add = (ml: number) => {
    const before = day.water
    updateDay((d) => (d.water = Math.max(0, d.water + ml)))
    if (ml > 0) {
      const n = Math.floor((before + ml) / 250)
      if (n <= 10) award(`water-${n}`, XP.water)
      if (before < goal && before + ml >= goal) {
        award('waterGoal', XP.waterGoal)
        fireConfetti()
        useApp.getState().showToast(funLine('water', data!.id, 0.4) ?? 'Objectif d’eau atteint ! Rajah ronronne 💧', '🎉')
      }
    }
  }
  return (
    <div className="card sky">
      <div className="card-head">
        <div>
          <div className="h3">💧 Hydratation</div>
          <div className="small muted">{(day.water / 1000).toLocaleString('fr-FR')} L sur {(goal / 1000).toLocaleString('fr-FR')} L</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" onClick={() => add(-250)} aria-label="Retirer un verre">−</button>
          <button className="btn sm" style={{ background: '#6fa6cc', boxShadow: '0 3px 0 #4f86ad' }} onClick={() => add(250)}>+ 1 verre</button>
        </div>
      </div>
      <div className="row wrap" style={{ gap: 8 }}>
        {Array.from({ length: Math.max(glasses, full + (full >= glasses ? 1 : 0)) }, (_, i) => (
          <button key={i} className="water-glass" onClick={() => add(i < full ? -250 : 250 * (i - full + 1))} aria-label={`Verre ${i + 1}`}>
            <div className="fill" style={{ height: i < full ? '100%' : i === full ? `${((day.water % 250) / 250) * 100}%` : '0%' }} />
          </button>
        ))}
      </div>
    </div>
  )
}

function NutritionCard() {
  const { data } = useApp()
  const day = data!.days[dkey()]
  const t = totals(day?.entries ?? [])
  const { targets, kcalNote } = needs(data!)
  const v = t.values
  const show = data!.settings.showCalories
  const rings = [
    { k: 'prot' as NutrientKey, color: '#C27F86', label: 'Protéines' },
    { k: 'fibres' as NutrientKey, color: '#8FA98A', label: 'Fibres' },
    { k: 'gluc' as NutrientKey, color: '#E2B34E', label: 'Glucides' },
  ]
  return (
    <div className="card">
      <div className="card-head">
        <div className="h3">🍽️ Mes apports du jour</div>
        <button className="link small" onClick={() => useNav.getState().go('journal')}>Journal ›</button>
      </div>
      <div className="row" style={{ gap: 16, alignItems: 'center' }}>
        <div style={{ position: 'relative' }}>
          <MultiRing size={136} rings={rings.map((r) => ({ value: v[r.k] ?? 0, max: targets[r.k] ?? 250, color: r.color }))} />
          {show && (
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', pointerEvents: 'none' }}>
              <div>
                <div className="bold" style={{ fontSize: 17 }}>{Math.round(v.kcal ?? 0)}</div>
                <div className="tiny faint">kcal</div>
              </div>
            </div>
          )}
        </div>
        <div className="stack grow" style={{ gap: 9 }}>
          {rings.map((r) => (
            <div key={r.k}>
              <div className="row between small"><span><span className="dot" style={{ background: r.color }} /> {r.label}</span><b>{fmt(v[r.k], 'g')}</b></div>
              <div className="tiny faint">{targets[r.k] ? `repère ${targets[r.k]} g` : 'sans repère fixé'}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="divider" style={{ margin: '14px 0 10px' }} />
      <div className="grid2" style={{ gap: 10 }}>
        <div>
          <div className="row between small"><span>Lipides</span><b>{fmt(v.lip, 'g')}</b></div>
          <Bar value={v.lip ?? 0} max={targets.lip ?? 70} color="#E8B4B8" height={7} />
        </div>
        <div>
          <div className="row between small"><span>Sucres</span><b>{fmt(v.sucres, 'g')}</b></div>
          <Bar value={v.sucres ?? 0} max={targets.sucres ?? 100} color="#B4A3D6" height={7} limit />
        </div>
      </div>
      {show && targets.kcal && <div className="tiny faint" style={{ marginTop: 10 }}>Repère énergie : {targets.kcal} kcal. {kcalNote}</div>}
      {!show && data!.settings.recovery.enabled && <div className="tiny faint" style={{ marginTop: 10 }}>🩹 {kcalNote}</div>}
      {t.estimated > 0 && <div className="tiny faint" style={{ marginTop: 6 }}>◐ {t.estimated} aliment(s) aux valeurs estimées.</div>}
    </div>
  )
}

function MicrosCard() {
  const { data } = useApp()
  const day = data!.days[dkey()]
  const t = totals(day?.entries ?? [])
  const { targets } = needs(data!)
  const [open, setOpen] = useState(false)
  const list = open ? MICROS : MICROS.slice(0, 4)
  return (
    <div className="card">
      <div className="card-head">
        <div className="h3">✨ Vitamines & minéraux</div>
        <button className="link small" onClick={() => setOpen(!open)}>{open ? 'Moins' : 'Tout voir'}</button>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        {list.map((k) => {
          const val = t.values[k] ?? 0
          const pct = targets[k] ? val / targets[k]! : 0
          return (
            <div key={k}>
              <div className="row between small">
                <span>{NUTRIENTS[k].label}</span>
                <span><b>{fmt(val, NUTRIENTS[k].unit)}</b> <span className="faint">· {Math.round(pct * 100)} %</span>{t.missing[k] ? <span className="faint tiny"> · {t.missing[k]} indispo.</span> : null}</span>
              </div>
              <Bar value={val} max={targets[k] ?? 1} color={pct >= 1 ? 'var(--sage)' : pct > 0.5 ? 'var(--sun)' : 'var(--lav)'} height={7} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ChallengeCard() {
  const { data, updateDay, award, celebrate } = useApp()
  const day = data!.days[dkey()]
  const c = dailyChallenge(data!)
  const auto = challengeAutoDone(data!, c, day)
  const done = !!day?.challengeDone
  const complete = () => {
    updateDay((d) => (d.challengeDone = true))
    award('challenge', XP.challenge)
    celebrate({ emoji: c.emoji, title: 'Défi réussi !', text: `« ${c.title} » : bravo, une fleur de plus dans ton jardin.` })
  }
  useEffect(() => {
    if (auto && !done) {
      const t = setTimeout(complete, 500)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, done])
  return (
    <div className="card rose">
      <div className="row" style={{ gap: 14 }}>
        <div style={{ fontSize: 40 }}>{c.emoji}</div>
        <div className="grow">
          <div className="eyebrow" style={{ color: 'var(--rose-d)' }}>Défi du jour · +{XP.challenge} XP</div>
          <div className="h3">{c.title}</div>
          <div className="small muted">{c.detail}</div>
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        {done ? <div className="bold center" style={{ color: 'var(--rose-d)' }}>✅ Réussi, bravo !</div>
          : c.auto ? <div className="small muted center">Rajah le validera automatiquement 🐾</div>
          : <button className="btn rose block" onClick={complete}>C’est fait !</button>}
      </div>
    </div>
  )
}

function CheckinCard() {
  const { data } = useApp()
  const day = data!.days[dkey()]
  const open = () => useNav.getState().set({ checkin: true })
  if (day?.mood === undefined)
    return (
      <button className="card lav pressable" style={{ textAlign: 'left' }} onClick={open}>
        <div className="row" style={{ gap: 14 }}>
          <div style={{ fontSize: 38 }}>🌤️</div>
          <div className="grow">
            <div className="h3">Ma météo intérieure</div>
            <div className="small muted">Humeur, énergie, sommeil : 20 secondes.</div>
          </div>
          <span className="pill api">+{XP.checkin} XP</span>
        </div>
      </button>
    )
  return (
    <button className="card lav pressable" onClick={open} style={{ textAlign: 'left' }}>
      <div className="h3" style={{ marginBottom: 8 }}>🌤️ Ma météo intérieure</div>
      <div className="grid3 center">
        <div><div style={{ fontSize: 28 }}>{MOODS[(day.mood ?? 3) - 1]}</div><div className="tiny muted">Humeur</div></div>
        <div><div style={{ fontSize: 28 }}>{ENERGY[(day.energy ?? 3) - 1]}</div><div className="tiny muted">Énergie</div></div>
        <div><div className="bold" style={{ fontSize: 22, lineHeight: '34px' }}>{day.sleep ?? '—'} h</div><div className="tiny muted">Sommeil</div></div>
      </div>
    </button>
  )
}

function DiscoverCard() {
  const { data, update, award, updateDay } = useApp()
  const day = data!.days[dkey()]
  const a = ANECDOTES[(dayOfYear() + (data!.id === 'elena' ? 5 : 0)) % ANECDOTES.length]
  const [shown, setShown] = useState(!!day?.anecdoteRead)
  const reveal = () => {
    setShown(true)
    if (!day?.anecdoteRead) {
      updateDay((d) => (d.anecdoteRead = true))
      update((d) => (d.anecdotesRead += 1))
      award('anecdote', XP.anecdote)
    }
  }
  return (
    <div className="grid2">
      <button className="card sand pressable" style={{ textAlign: 'left' }} onClick={reveal}>
        <div className="eyebrow">Le savais-tu ?</div>
        <div style={{ fontSize: 34, margin: '6px 0' }}>{a.emoji}</div>
        <div className="small" style={{ filter: shown ? undefined : 'blur(5px)', transition: 'filter .4s' }}>{a.text}</div>
        {!shown && <div className="tiny bold" style={{ marginTop: 6, color: 'var(--accent-d)' }}>Touche pour découvrir</div>}
      </button>
      <button className="card sage pressable" style={{ textAlign: 'left' }} onClick={() => useNav.getState().set({ quiz: true })}>
        <div className="eyebrow">Quiz</div>
        <div style={{ fontSize: 34, margin: '6px 0' }}>🧠</div>
        <div className="small bold">{day?.quizDone ? 'Rejouer au quiz' : 'Le quiz du jour'}</div>
        <div className="tiny muted">+{XP.quizRight} XP par bonne réponse</div>
      </button>
    </div>
  )
}

function SuggestCard() {
  const { data } = useApp()
  const sug = suggestions(data!, data!.days[dkey()], 2)
  if (!sug.length) return null
  return (
    <div className="card">
      <div className="h3" style={{ marginBottom: 4 }}>🧺 Pour compléter ta journée</div>
      <div className="small muted" style={{ marginBottom: 10 }}>Des idées à ajouter, si tu en as envie.</div>
      <div className="stack" style={{ gap: 10 }}>
        {sug.map((s) => (
          <div key={s.key}>
            <div className="small bold">{NUTRIENTS[s.key].label} <span className="faint">· {Math.round(s.pct * 100)} %</span></div>
            <div className="hscroll" style={{ marginTop: 6 }}>
              {s.foods.map(({ f, v }) => (
                <button key={f.id} className="chip xs" onClick={() => useNav.getState().openAdd({ mode: 'search' })}>
                  {f.name} · {fmt(v, NUTRIENTS[s.key].unit)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ProgressCard() {
  const { data } = useApp()
  const lv = levelOf(data!.xp)
  const weekly = weeklyChallenges(data!)
  const s = streak(data!)
  return (
    <button className="card pressable" style={{ textAlign: 'left' }} onClick={() => useNav.getState().go('garden')}>
      <div className="row" style={{ gap: 14 }}>
        <Ring value={lv.into} max={lv.span} size={64} stroke={8}>
          <div className="bold" style={{ fontSize: 20 }}>{lv.level}</div>
        </Ring>
        <div className="grow">
          <div className="eyebrow">Niveau {lv.level}</div>
          <div className="h3">{levelName(lv.level)}</div>
          <div className="small muted">{lv.span - lv.into} XP avant le prochain niveau · série de {s} jour{s > 1 ? 's' : ''}</div>
        </div>
      </div>
      <div className="stack" style={{ gap: 8, marginTop: 14 }}>
        {weekly.slice(0, 3).map((w) => (
          <div key={w.id}>
            <div className="row between small"><span>{w.emoji} {w.title}</span><b>{Math.min(w.value, w.target)}/{w.target}</b></div>
            <Bar value={w.value} max={w.target} height={6} />
          </div>
        ))}
      </div>
    </button>
  )
}

function CheersCard() {
  const { data, shared, updateShared } = useApp()
  const unseen = shared.cheers.filter((c) => c.to === data!.id && !c.seen)
  if (!unseen.length) return null
  const c = unseen.at(-1)!
  return (
    <div className="card" style={{ background: 'linear-gradient(135deg, var(--rose-l), var(--lav-l))', boxShadow: 'none' }}>
      <div className="row" style={{ gap: 12 }}>
        <div style={{ fontSize: 40, animation: 'bounce 1.6s infinite' }}>{c.emoji}</div>
        <div className="grow">
          <div className="eyebrow">De la part de {profileMeta(c.from).name}</div>
          <div className="bold">{c.text}</div>
          {c.from === 'laurence' && funLine('cheer', data!.id, 0.5) && <div className="tiny muted">{funLine('cheer', data!.id, 0.5)}</div>}
        </div>
        <button className="btn sm white" onClick={() => updateShared((s) => s.cheers.forEach((x) => x.to === data!.id && (x.seen = true)))}>Merci 💛</button>
      </div>
    </div>
  )
}

function WeeklyPrompt() {
  const { data } = useApp()
  const d = new Date()
  const isEnd = d.getDay() === 0 || d.getDay() === 1
  const read = data!.weeklyReadAt && weekKey(new Date(data!.weeklyReadAt)) === weekKey(d)
  if (!isEnd || read) return null
  return (
    <button className="card sage pressable" style={{ textAlign: 'left' }} onClick={() => useNav.getState().openMe('weekly')}>
      <div className="row" style={{ gap: 12 }}>
        <div style={{ fontSize: 36 }}>📊</div>
        <div className="grow"><div className="h3">Ton bilan de la semaine est prêt</div><div className="small muted">Tes réussites et quelques idées douces.</div></div>
        <span>›</span>
      </div>
    </button>
  )
}

const PUICK = ['Puick est passé te faire un câlin. Toujours fidèle au poste. 🖤', 'Puick veille sur toi avec Rajah aujourd’hui. 🖤', 'Puick te salue d’un petit coup de tête. Il est trop fidèle. 🖤', 'Psst, Puick a gardé ta place sur le canapé. 🖤']
/** Puick passe de temps en temps (environ une heure sur trois) */
function puickVisit() {
  const d = new Date()
  const x = Math.sin((dayOfYear(d) * 24 + d.getHours()) * 7.31) * 9999
  const r = x - Math.floor(x)
  return r < 0.33 ? PUICK[Math.floor(r * 100) % PUICK.length] : undefined
}

/** Rajah dit quoi faire maintenant, avec un seul gros bouton */
function NextStep() {
  const { data, updateDay, award } = useApp()
  const day = data!.days[dkey()]
  const now = mealNow()
  const meal = MEALS.find((x) => x.id === now)!
  const h = new Date().getHours()
  const glasses = Math.floor((day?.water ?? 0) / 250)
  const expected = Math.max(1, Math.round(((h - 8) / 12) * (data!.settings.waterGoal / 250)))
  const mood = !day || (!day.entries.length && !day.water) ? 'idle' : (day.mood ?? 4) <= 2 ? 'love' : 'happy'
  const openMeal = (m: string) => { useNav.getState().set({ date: dkey() }); useNav.getState().openAdd({ meal: m }) }
  let say: string
  let btn: { label: string; run: () => void } | undefined
  if (!day?.entries.some((e) => e.meal === now) && !(now === 'collation' && h < 16)) {
    say = `${now === 'petitdej' ? 'Bon matin' : 'Coucou'} ${data!.name} ! C’est l’heure du ${meal.label.toLowerCase()}. Dis-moi ce que tu manges, je m’occupe de tout calculer.`
    btn = { label: `${meal.emoji} Noter mon ${meal.label.toLowerCase()}`, run: () => openMeal(now) }
  } else if (glasses < expected && h >= 8) {
    say = 'Bravo pour ton repas ! Et si on buvait un petit verre d’eau ?'
    btn = { label: '💧 J’ai bu un verre', run: () => { updateDay((d) => (d.water += 250)); award(`water-${glasses + 1}`, XP.water) } }
  } else if (day?.mood === undefined && h >= 17) {
    say = 'Comment s’est passée ta journée ? Raconte-moi en 20 secondes.'
    btn = { label: '🌤️ Ma météo du jour', run: () => useNav.getState().set({ checkin: true }) }
  } else say = encouragement(data!)
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row" style={{ alignItems: 'flex-end', gap: 10 }}>
        <div style={{ flex: 'none' }}><Rajah mood={mood} size={78} coat={data!.settings.rajahCoat} /></div>
        <div className="bubble grow" style={{ marginBottom: 10 }}>{say}</div>
      </div>
      {puickVisit() && (
        <div className="row small" style={{ gap: 10, alignItems: 'center' }}>
          <Puick size={46} />
          <span className="muted">{puickVisit()}</span>
        </div>
      )}
      {btn && <button className="btn block" onClick={btn.run}>{btn.label}</button>}
    </div>
  )
}

/** Mon objectif : 3 missions qui se cochent toutes seules */
function GoalCard() {
  const { data, award, celebrate } = useApp()
  const list = missions(data!)
  const done = list.filter((x) => x.done).length
  const all = done === list.length
  useEffect(() => {
    if (all && !data!.days[dkey()]?.xpEvents?.['missions']) {
      award('missions', 25)
      celebrate({ emoji: '🌟', title: 'Missions du jour réussies !', text: funLine('missions', data!.id, 0.4) ?? 'Ton objectif avance, ton jardin aussi. Rajah est fier de toi.' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all])
  const act = (a?: string) => {
    const nav = useNav.getState()
    if (a === 'meal') { nav.set({ date: dkey() }); nav.openAdd({ meal: mealNow() }) }
    else if (a === 'checkin') nav.set({ checkin: true })
    else if (a === 'feel') nav.go('health')
    else if (a === 'water') document.getElementById('water')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    else if (a === 'challenge') document.getElementById('challenge')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  return (
    <div className="card">
      <div className="row between" style={{ marginBottom: 10 }}>
        <div>
          <div className="eyebrow">Mon objectif</div>
          <div className="h3">{goalLabel(mainGoal(data!))}</div>
        </div>
        <Ring value={done} max={list.length} size={54} stroke={7}><b>{done}/{list.length}</b></Ring>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        {list.map((x) => (
          <button key={x.id} className="row pressable" onClick={() => !x.done && act(x.action)}
            style={{ gap: 12, padding: '10px 12px', borderRadius: 16, background: x.done ? 'var(--sage-l)' : 'var(--beige)', textAlign: 'left' }}>
            <span style={{ fontSize: 24 }}>{x.done ? '✅' : x.emoji}</span>
            <div className="grow">
              <div className="small bold" style={{ textDecoration: x.done ? 'line-through' : undefined, opacity: x.done ? 0.7 : 1 }}>{x.label}</div>
              {!x.done && x.target > 1 && <Bar value={x.value} max={x.target} height={5} />}
            </div>
            {!x.done && <span className="faint">›</span>}
          </button>
        ))}
      </div>
      <div className="tiny faint" style={{ marginTop: 8 }}>{all ? '🌟 Tout est fait pour aujourd’hui, bravo !' : 'Elles se cochent toutes seules quand tu notes tes repas, ton eau et ta météo.'}</div>
    </div>
  )
}

/** Ma journée en 4 assiettes */
function MealsCard() {
  const { data } = useApp()
  const day = data!.days[dkey()]
  const now = mealNow()
  const open = (m: string) => { useNav.getState().set({ date: dkey() }); useNav.getState().openAdd({ meal: m }) }
  return (
    <div className="card">
      <div className="card-head">
        <div className="h3">🍽️ Mes repas</div>
        <button className="link small" onClick={() => { useNav.getState().set({ date: dkey() }); useNav.getState().go('journal') }}>Détail ›</button>
      </div>
      <div className="grid2" style={{ gap: 10 }}>
        {MEALS.map((ml) => {
          const items = day?.entries.filter((e) => e.meal === ml.id) ?? []
          const isNow = ml.id === now && !items.length
          return (
            <button key={ml.id} className="pressable" onClick={() => open(ml.id)}
              style={{ textAlign: 'left', padding: 12, borderRadius: 20, minHeight: 104, background: items.length ? 'var(--sage-l)' : 'var(--beige)',
                border: isNow ? '2.5px solid var(--accent)' : '2.5px solid transparent', animation: isNow ? 'breathe 2.4s infinite' : undefined }}>
              <div className="row between"><span style={{ fontSize: 30 }}>{ml.emoji}</span>{items.length ? <span>✅</span> : <span className="pill" style={{ background: 'var(--accent)', color: '#fff', padding: '2px 9px' }}>+</span>}</div>
              <div className="small bold" style={{ marginTop: 4 }}>{ml.label}</div>
              <div className="tiny muted" style={{ overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                {items.length ? items.map((e) => e.name).join(', ') : isNow ? 'C’est le moment !' : 'Touche pour noter'}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Details() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="btn soft block" onClick={() => setOpen(!open)}>{open ? 'Masquer le détail' : '📊 Voir le détail de mes apports'}</button>
      {open && (<><NutritionCard /><MicrosCard /><SuggestCard /></>)}
    </>
  )
}

export function Today() {
  const { data } = useApp()
  return (
    <div className="screen stack">
      <Header />
      <NextStep />
      {data!.settings.recovery.enabled && (
        <div className="card lav small">🩹 <b>Mode récupération actif.</b> Rajah suit les consignes de ton équipe médicale et ne fixe aucun objectif calorique.</div>
      )}
      <CheersCard />
      <WeeklyPrompt />
      <GoalCard />
      <MealsCard />
      <div id="water"><WaterCard /></div>
      <DiscoverCard />
      <CheckinCard />
      <div id="challenge"><ChallengeCard /></div>
      <div className="card tint">
        <div className="eyebrow" style={{ color: 'var(--accent-d)' }}>Conseil du jour</div>
        <div style={{ marginTop: 4 }}>💡 {tipOfDay(data!)}</div>
      </div>
      <ProgressCard />
      <Details />
      <button className="link small center" style={{ margin: '4px auto 0' }} onClick={() => useApp.getState().update((d) => (d.tourDone = false))}>Revoir la visite guidée</button>
    </div>
  )
}
