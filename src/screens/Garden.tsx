import { useMemo, useState } from 'react'
import { isTest, partnerOf, profileMeta, useApp, XP } from '../store'
import { Header } from './Today'
import { Rajah } from '../components/Rajah'
import { Bar } from '../components/ui'
import { BADGES, FAMILY_CHALLENGES } from '../data/content'
import { PLANT_KINDS, challengeAutoDone, dailyChallenge, gardenPlants, isActive, levelName, levelOf, streak, treeStage, weeklyChallenges, type PlantKind } from '../lib/game'
import { addDays, dkey, frDate, parseKey, weekKey } from '../lib/dates'
import { fireConfetti } from '../lib/fx'
import type { ProfileId } from '../lib/types'

// positions pseudo-aléatoires stables pour les plantes
const spot = (i: number, seed = 0) => {
  const a = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453
  const b = Math.sin((i + 1) * 39.3468 + seed * 11.135) * 24634.6345
  return { x: 6 + (a - Math.floor(a)) * 86, y: 8 + (b - Math.floor(b)) * 74 }
}

function Scene({ plants, level, coat, mood, streakDays, height = 300, family }: {
  plants: { kind: string; stage: number; owner?: ProfileId }[]; level: number; coat?: string; mood: 'happy' | 'sleep' | 'idle'; streakDays: number; height?: number; family?: boolean
}) {
  const [label, setLabel] = useState<string | null>(null)
  const tree = treeStage(level)
  const sorted = plants.map((p, i) => ({ ...p, pos: spot(i, family ? 3 : 1) })).sort((a, b) => a.pos.y - b.pos.y)
  return (
    <div style={{ position: 'relative', height, borderRadius: 26, overflow: 'hidden', background: 'linear-gradient(180deg,#dcecf5 0%,#eef4ea 45%,#cfe0c4 46%,#b9d1ab 100%)', boxShadow: 'var(--shadow)' }}>
      <div style={{ position: 'absolute', top: 16, right: 22, width: 46, height: 46, borderRadius: '50%', background: 'radial-gradient(#fff3c4,#f6d77a)', boxShadow: '0 0 40px #f6d77a' }} />
      <div style={{ position: 'absolute', top: 30, left: 30, fontSize: 30, opacity: 0.9, animation: 'float 14s ease-in-out infinite' }}>☁️</div>
      <div style={{ position: 'absolute', top: 54, left: '55%', fontSize: 22, opacity: 0.7, animation: 'float 18s ease-in-out infinite reverse' }}>☁️</div>
      <svg viewBox="0 0 400 120" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, top: '38%', width: '100%', height: '20%' }}>
        <path d="M0 80 Q100 20 200 60 T400 50 V120 H0 Z" fill="#c4dab5" />
      </svg>
      {/* arbre central */}
      <div style={{ position: 'absolute', left: '50%', top: '22%', transform: 'translateX(-50%)', fontSize: level >= 5 ? 110 : level >= 3 ? 84 : 60, lineHeight: 1, filter: 'drop-shadow(0 6px 6px rgba(60,80,40,.2))', transition: 'font-size .6s' }}
        onClick={() => setLabel(`${tree.name} · niveau ${level}`)}>
        {tree.emoji}
        {tree.fruits && <span style={{ position: 'absolute', left: '30%', top: '25%', fontSize: 18 }}>🍎</span>}
        {tree.fruits && <span style={{ position: 'absolute', left: '60%', top: '35%', fontSize: 16 }}>🍐</span>}
      </div>
      {/* parterre */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: '48%', bottom: 0 }}>
        {sorted.map((p, i) => {
          const kind = PLANT_KINDS[p.kind as PlantKind]
          const e = kind?.emoji[Math.min(2, p.stage)] ?? '🌱'
          return (
            <button key={i} onClick={() => setLabel(`${kind?.label ?? 'Plante'}${p.owner ? ' · ' + profileMeta(p.owner).name : ''}`)}
              style={{ position: 'absolute', left: `${p.pos.x}%`, top: `${p.pos.y}%`, fontSize: p.stage >= 2 ? 26 : 20, transformOrigin: 'bottom center', animation: `sway ${3 + (i % 4) * 0.6}s ease-in-out ${i * 0.2}s infinite, pop .5s ${i * 0.03}s both`,
                filter: p.owner === 'elena' ? 'hue-rotate(-12deg)' : undefined }}>
              {e}
            </button>
          )
        })}
      </div>
      {streakDays >= 3 && <div style={{ position: 'absolute', top: '30%', left: '18%', fontSize: 22, animation: 'float 7s ease-in-out infinite' }}>🦋</div>}
      {level >= 3 && <div style={{ position: 'absolute', top: '42%', right: '16%', fontSize: 18, animation: 'float 5s ease-in-out infinite reverse' }}>🐝</div>}
      {streakDays >= 7 && <div style={{ position: 'absolute', top: '26%', right: '30%', fontSize: 18, animation: 'float 9s ease-in-out infinite' }}>🐦</div>}
      <div style={{ position: 'absolute', left: '58%', top: '40%' }}><Rajah mood={mood} size={74} coat={coat} /></div>
      {plants.length === 0 && (
        <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }} className="bubble small center">Ton parterre attend ses premières graines : bois de l’eau, note ta météo, relève un défi… 🌱</div>
      )}
      {label && <div className="toast" style={{ position: 'absolute', top: 10 }} onClick={() => setLabel(null)}>{label}</div>}
    </div>
  )
}

function MyGarden() {
  const { data } = useApp()
  const lv = levelOf(data!.xp)
  const { plants, counts } = gardenPlants(data!)
  const s = streak(data!)
  const today = data!.days[dkey()]
  return (
    <div className="stack">
      <Scene plants={plants} level={lv.level} coat={data!.settings.rajahCoat} mood={isActive(today) ? 'happy' : 'sleep'} streakDays={s} />
      <div className="card">
        <div className="row between"><div><div className="eyebrow">Niveau {lv.level}</div><div className="h3">{levelName(lv.level)}</div></div><div className="bold">{data!.xp} XP</div></div>
        <div style={{ marginTop: 8 }}><Bar value={lv.into} max={lv.span} /></div>
        <div className="tiny muted" style={{ marginTop: 6 }}>Encore {lv.span - lv.into} XP pour « {levelName(lv.level + 1)} »</div>
      </div>
      <div className="card">
        <div className="h3" style={{ marginBottom: 6 }}>Ce qui fait pousser ton jardin</div>
        {(Object.keys(PLANT_KINDS) as PlantKind[]).map((k) => (
          <div key={k} className="list-row small">
            <span style={{ fontSize: 22 }}>{PLANT_KINDS[k].emoji[2]}</span>
            <div className="grow"><div className="bold">{PLANT_KINDS[k].label}</div><div className="tiny muted">{counts[k]} jour{counts[k] > 1 ? 's' : ''} sur les 30 derniers</div></div>
          </div>
        ))}
        <div className="tiny faint" style={{ marginTop: 8 }}>Le jardin récompense les habitudes qui font du bien, jamais les privations. 🌷</div>
      </div>
    </div>
  )
}

const CHEERS = [
  { emoji: '💛', text: 'Je suis fière de toi !' },
  { emoji: '💧', text: 'Pense à boire un verre d’eau !' },
  { emoji: '🌸', text: 'Une pensée douce pour toi' },
  { emoji: '💪', text: 'On relève le défi ensemble ?' },
  { emoji: '🫶', text: 'Prends soin de toi aujourd’hui' },
  { emoji: '🐾', text: 'Rajah t’envoie un ronron' },
]

function FamilyGarden() {
  const { data, shared, updateShared, award, update } = useApp()
  const test = isTest(data!.id)
  // le jardin commun est toujours celui de Laurence et Elena ; l'espace d'essai le regarde en spectateur
  const me: ProfileId = test ? 'laurence' : data!.id
  const other: ProfileId = partnerOf(me)
  const mine = shared.snapshots[me]
  const theirs = shared.snapshots[other]
  const otherName = profileMeta(other).name
  const plants = [...(mine?.plants ?? []).map((p) => ({ ...p, owner: me })), ...(theirs?.plants ?? []).map((p) => ({ ...p, owner: other }))]
  const wk = weekKey()
  const familyDoneCount = Object.keys(shared.familyDone).length
  const level = Math.max(1, Math.floor(((mine?.level ?? 1) + (theirs?.level ?? 1)) / 2) + Math.floor(familyDoneCount / 2))
  const sendCheer = (c: (typeof CHEERS)[number]) => {
    if (test) return useApp.getState().showToast('Espace d’essai : rien n’est envoyé', c.emoji)
    updateShared((s) => s.cheers.push({ id: crypto.randomUUID(), from: me, to: other, emoji: c.emoji, text: c.text, at: new Date().toISOString() }))
    award(`cheer-${other}`, XP.cheer)
    update((d) => { if (!d.badges['encourage']) d.badges['encourage'] = new Date().toISOString() })
    useApp.getState().showToast(`Encouragement envoyé à ${otherName} !`, c.emoji)
  }
  const claim = (id: string) => {
    if (test) return useApp.getState().showToast('Espace d’essai : défi non compté', '🧪')
    updateShared((s) => (s.familyDone[`${id}-${wk}`] = new Date().toISOString()))
    award(`family-${id}-${wk}`, XP.family)
    update((d) => { if (!d.badges['duo']) d.badges['duo'] = new Date().toISOString() })
    fireConfetti(true)
  }
  return (
    <div className="stack">
      <WaterRace />
      <Scene plants={plants} level={level} coat={data!.settings.rajahCoat} mood="happy" streakDays={Math.min(mine?.streak ?? 0, theirs?.streak ?? 0)} family />
      <div className="grid2">
        {[mine, theirs].map((s, i) => {
          const id = i === 0 ? me : other
          const m = profileMeta(id)
          return (
            <div key={id} className="card center" style={{ background: m.soft, boxShadow: 'none' }}>
              <div style={{ fontSize: 30 }}>{m.emoji}</div>
              <div className="bold">{m.name}</div>
              {s ? (
                <div className="tiny muted">
                  {s.level !== undefined ? `Niveau ${s.level}` : 'Jardin privé'}{s.streak !== undefined ? ` · 🔥 ${s.streak}` : ''}
                  {s.waterToday !== undefined && <div>💧 {(s.waterToday / 1000).toLocaleString('fr-FR')} L aujourd’hui</div>}
                </div>
              ) : <div className="tiny muted">Pas encore d’espace sur cet appareil</div>}
            </div>
          )
        })}
      </div>
      <div className="card">
        <div className="h3" style={{ marginBottom: 4 }}>👩‍👧 Défis duo de la semaine</div>
        <div className="small muted" style={{ marginBottom: 10 }}>Vos efforts s’additionnent : on avance ensemble, sans compétition.</div>
        {FAMILY_CHALLENGES.map((f) => {
          const val = ((mine?.[f.metric] as number | undefined) ?? 0) + ((theirs?.[f.metric] as number | undefined) ?? 0)
          const claimed = !!shared.familyDone[`${f.id}-${wk}`]
          const ready = val >= f.target
          return (
            <div key={f.id} className="list-row" style={{ alignItems: 'flex-start' }}>
              <span style={{ fontSize: 26 }}>{f.emoji}</span>
              <div className="grow">
                <div className="row between"><b className="small">{f.title}</b><span className="small">{Math.min(val, f.target)}/{f.target}</span></div>
                <div className="tiny muted" style={{ marginBottom: 6 }}>{f.detail}</div>
                <Bar value={val} max={f.target} height={6} />
              </div>
              {ready && !claimed && <button className="btn sm" onClick={() => claim(f.id)}>🎁</button>}
              {claimed && <span>✅</span>}
            </div>
          )
        })}
        {!theirs && <div className="tiny faint" style={{ marginTop: 8 }}>Quand {otherName} aura créé son espace (sur cet appareil ou via la synchronisation), vos jardins se rejoindront ici.</div>}
      </div>
      <div className="card">
        <div className="h3" style={{ marginBottom: 8 }}>💌 Envoyer un encouragement à {otherName}</div>
        <div className="chips">{CHEERS.map((c) => <button key={c.text} className="chip" onClick={() => sendCheer(c)}>{c.emoji} {c.text}</button>)}</div>
      </div>
      {test && <div className="card tint small">🧪 Espace d’essai : tu vois le jardin commun de Laurence et Elena en spectateur. Ton propre jardin n’y apparaît jamais : seule ton eau du jour participe au défi de l’eau.</div>}
      <div className="tiny faint center">Seules les informations que chacune a choisi de partager apparaissent ici (Mon espace → Partage).</div>
    </div>
  )
}

function Challenges() {
  const { data } = useApp()
  const c = dailyChallenge(data!)
  const day = data!.days[dkey()]
  const weekly = weeklyChallenges(data!)
  const tomorrow = dailyChallenge(data!, dkey(addDays(new Date(), 1)))
  return (
    <div className="stack">
      <div className="card rose">
        <div className="eyebrow">Défi du jour</div>
        <div className="row" style={{ gap: 12, marginTop: 6 }}>
          <span style={{ fontSize: 36 }}>{c.emoji}</span>
          <div className="grow"><div className="h3">{c.title}</div><div className="small muted">{c.detail}</div></div>
          <span style={{ fontSize: 24 }}>{day?.challengeDone || challengeAutoDone(data!, c, day) ? '✅' : '⏳'}</span>
        </div>
        <div className="tiny muted" style={{ marginTop: 10 }}>Demain : {tomorrow.emoji} {tomorrow.title}</div>
      </div>
      <div className="card">
        <div className="h3" style={{ marginBottom: 8 }}>🗓️ Défis de la semaine</div>
        {weekly.map((w) => (
          <div key={w.id} className="list-row" style={{ alignItems: 'flex-start' }}>
            <span style={{ fontSize: 24 }}>{w.emoji}</span>
            <div className="grow">
              <div className="row between"><b className="small">{w.title}</b><span className="small">{w.done ? '✅' : `${w.value}/${w.target}`}</span></div>
              <div style={{ marginTop: 6 }}><Bar value={w.value} max={w.target} height={6} /></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Badges() {
  const { data } = useApp()
  const [sel, setSel] = useState<string | null>(null)
  const earned = Object.keys(data!.badges).length
  return (
    <div className="stack">
      <div className="card tint row between"><b>🏅 {earned} badge{earned > 1 ? 's' : ''} sur {BADGES.length}</b><span className="small muted">Touche pour le détail</span></div>
      <div className="grid3">
        {BADGES.map((b) => {
          const got = data!.badges[b.id]
          return (
            <button key={b.id} className="card pressable center" onClick={() => setSel(sel === b.id ? null : b.id)} style={{ padding: '14px 6px', boxShadow: got ? 'var(--shadow)' : 'none', background: got ? '#fff' : 'var(--sand)' }}>
              <div style={{ fontSize: 34, filter: got ? undefined : 'grayscale(1)', opacity: got ? 1 : 0.35 }}>{b.emoji}</div>
              <div className="tiny bold" style={{ marginTop: 4 }}>{b.name}</div>
              {sel === b.id && <div className="tiny muted" style={{ marginTop: 4 }}>{b.desc}{got ? ` · ${new Date(got).toLocaleDateString('fr-FR')}` : ''}</div>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Calendar() {
  const { data } = useApp()
  const [offset, setOffset] = useState(0)
  const ref = new Date()
  ref.setDate(1)
  ref.setMonth(ref.getMonth() + offset)
  const monthDays = useMemo(() => {
    const out: string[] = []
    const d = new Date(ref)
    while (d.getMonth() === ref.getMonth()) {
      out.push(dkey(d))
      d.setDate(d.getDate() + 1)
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset])
  const xpOf = (k: string) => Object.values(data!.days[k]?.xpEvents ?? {}).reduce((a, b) => a + b, 0)
  const active = monthDays.filter((k) => isActive(data!.days[k])).length
  return (
    <div className="stack">
      <div className="card">
        <div className="row between" style={{ marginBottom: 10 }}>
          <button className="icon-btn" style={{ boxShadow: 'none' }} onClick={() => setOffset(offset - 1)}>‹</button>
          <div className="h3" style={{ textTransform: 'capitalize' }}>{ref.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</div>
          <button className="icon-btn" style={{ boxShadow: 'none', opacity: offset >= 0 ? 0.3 : 1 }} onClick={() => offset < 0 && setOffset(offset + 1)}>›</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6 }}>
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <div key={i} className="tiny faint center">{d}</div>)}
          {Array.from({ length: (parseKey(monthDays[0]).getDay() + 6) % 7 }, (_, i) => <span key={'e' + i} />)}
          {monthDays.map((k) => {
            const xp = xpOf(k)
            const lvl = xp === 0 ? 0 : xp < 30 ? 1 : xp < 70 ? 2 : 3
            const d = data!.days[k]
            return (
              <div key={k} title={frDate(k)} style={{ aspectRatio: '1', borderRadius: 12, display: 'grid', placeItems: 'center', fontSize: lvl ? 16 : 12,
                background: ['var(--sand)', '#dfe9d9', '#bcd3b4', '#97b98d'][lvl], border: k === dkey() ? '2px solid var(--accent-d)' : undefined, color: 'var(--ink-2)' }}>
                {d?.challengeDone ? '🌼' : lvl ? '🌱' : parseKey(k).getDate()}
              </div>
            )
          })}
        </div>
        <div className="small muted center" style={{ marginTop: 10 }}>{active} jour{active > 1 ? 's' : ''} actif{active > 1 ? 's' : ''} ce mois-ci · 🌼 = défi réussi</div>
      </div>
      <div className="card sand small">🃏 <b>Le joker de Rajah</b> : si tu oublies un jour, ta série est préservée une fois par semaine. Parce que la bienveillance fait partie des bonnes habitudes.</div>
    </div>
  )
}

type GTab = 'mien' | 'commun' | 'defis' | 'badges' | 'calendrier'

const RACERS: ProfileId[] = ['laurence', 'elena', 'sacha']
/** Défi de l'eau à trois : chacune voit les verres des autres aujourd'hui */
function WaterRace() {
  const { data, shared } = useApp()
  const today = dkey()
  const rows = RACERS.map((id) => {
    const m = profileMeta(id)
    const live = id === data!.id
    const snap = shared.snapshots[id]
    const ml = live ? data!.days[today]?.water ?? 0 : snap?.waterDay === today ? snap.waterToday ?? 0 : snap?.waterToday !== undefined && !snap.waterDay ? 0 : undefined
    return { id, m, ml, goal: (live ? data!.settings.waterGoal : snap?.waterGoal) ?? 1500 }
  })
  const best = Math.max(...rows.map((r) => r.ml ?? 0))
  const max = Math.max(2000, best, ...rows.map((r) => r.goal))
  const lead = rows.filter((r) => (r.ml ?? 0) === best && best > 0)
  return (
    <div className="card sky">
      <div className="h3">💧 Le défi de l’eau</div>
      <div className="small muted" style={{ marginBottom: 10 }}>{lead.length === 1 ? `${lead[0].m.name} mène la danse aujourd’hui ! ${lead[0].id === data!.id ? 'Y a pas wuesshhh. 😎' : 'Allez, un verre et on la rattrape ! 💪'}` : best ? 'Égalité parfaite, ce filsssss !' : 'Personne n’a encore bu aujourd’hui… qui ouvre le bal ?'}</div>
      <div className="stack" style={{ gap: 10 }}>
        {rows.map((r) => (
          <div key={r.id} className="row" style={{ gap: 10 }}>
            <span style={{ fontSize: 24, width: 30 }}>{(r.ml ?? 0) === best && best > 0 ? '👑' : r.m.emoji}</span>
            <div className="grow">
              <div className="row between small"><b>{r.m.name}{r.id === data!.id ? ' (toi)' : ''}</b>
                <span>{r.ml === undefined ? <span className="faint">pas encore de nouvelles</span> : <><b>{Math.floor(r.ml / 250)}</b> verre{r.ml >= 500 ? 's' : ''} · {(r.ml / 1000).toLocaleString('fr-FR')} L</>}</span></div>
              <div style={{ height: 10, borderRadius: 9, background: 'rgba(255,255,255,.7)', overflow: 'hidden', marginTop: 4 }}>
                <div style={{ height: '100%', width: `${Math.min(100, ((r.ml ?? 0) / max) * 100)}%`, background: r.m.color, borderRadius: 9, transition: 'width .6s' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="tiny faint" style={{ marginTop: 8 }}>Seule l’eau du jour est partagée ici (désactivable dans Mon espace → Ce que je partage).</div>
    </div>
  )
}

export function Garden() {
  const [t, setT] = useState<GTab>('mien')
  return (
    <div className="screen stack">
      <Header title="Le jardin de Rajah" subtitle="Progression & récompenses" />
      <div className="hscroll">
        {([['mien', '🌷 Mon jardin'], ['commun', '👩‍👧 Jardin commun'], ['defis', '🎯 Défis'], ['badges', '🏅 Badges'], ['calendrier', '🗓️ Calendrier']] as [GTab, string][]).map(([id, l]) => (
          <button key={id} className={`chip ${t === id ? 'on' : ''}`} onClick={() => setT(id)}>{l}</button>
        ))}
      </div>
      {t === 'mien' && <MyGarden />}
      {t === 'commun' && <FamilyGarden />}
      {t === 'defis' && <Challenges />}
      {t === 'badges' && <Badges />}
      {t === 'calendrier' && <Calendar />}
    </div>
  )
}
