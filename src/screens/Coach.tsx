import { seasonNow } from '../data/season'
import { withFun } from '../lib/fun'
import { useNav } from '../nav'
import { useEffect, useRef, useState } from 'react'
import { useApp, XP } from '../store'
import { Header } from './Today'
import { Rajah } from '../components/Rajah'
import { ApiPill, Seg, Sheet } from '../components/ui'
import { aiMode, chat, freeText, type AiMode } from '../lib/ai'
import { fridgeMatches, generateMenu, localAnswer, recipeById, shoppingFromMenu, weakest, weekAverages } from '../lib/coach'
import { NUTRIENTS } from '../lib/nutrition'
import { dkey, frDate } from '../lib/dates'
import type { Recipe } from '../data/recipes'
import type { ChatMsg } from '../lib/types'

function ModePill({ mode }: { mode: AiMode }) {
  if (mode === 'local') return <span className="pill">● Coach hors-ligne</span>
  return <ApiPill label={mode === 'server' ? 'IA via serveur' : 'IA Claude'} />
}

const SUGGESTED = ['Une idée pour ce soir ?', 'Quoi de saison au marché ?', 'Mon bilan de la semaine', 'Une recette avec des courgettes ?', 'Des idées de goûter ?', 'Comment avoir plus d’énergie ?', 'Où trouver du fer ?', 'Comment mieux dormir ?', 'Comment limiter les ballonnements ?']

function Chat({ mode }: { mode: AiMode }) {
  const { data, update } = useApp()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [stream, setStream] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const msgs = data!.chat
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs.length, stream])
  const send = async (q: string) => {
    if (!q.trim() || busy) return
    const userMsg: ChatMsg = { role: 'user', text: q.trim(), at: new Date().toISOString() }
    update((d) => d.chat.push(userMsg))
    setText('')
    setBusy(true)
    let answer = ''
    let local = false
    try {
      answer = await chat(data!, [...msgs, userMsg], (t) => setStream(t))
    } catch {
      answer = withFun(localAnswer(data!, q), /stress|anxi|angoiss/i.test(q) ? 'stress' : 'coach', data!.id, 0.18)
      local = true
    }
    setStream('')
    update((d) => {
      d.chat.push({ role: 'assistant', text: answer, at: new Date().toISOString(), local })
      d.chat = d.chat.slice(-80)
    })
    setBusy(false)
  }
  const weak = weakest(data!)
  return (
    <div className="stack">
      {msgs.length === 0 && (
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <Rajah mood="happy" size={70} coat={data!.settings.rajahCoat} />
          <div className="bubble grow">
            Miaou ! Je suis ton coach. Pose-moi toutes tes questions sur l’alimentation, la digestion, l’énergie… {weak.length ? `Cette semaine, on pourrait chouchouter ${weak.map((k) => NUTRIENTS[k].label.toLowerCase()).join(' et ')}.` : ''}
          </div>
        </div>
      )}
      <div className="stack" style={{ gap: 8 }}>
        {msgs.map((m, i) => <div key={i} className={`chat-msg ${m.role === 'user' ? 'me' : 'bot'}`}>{m.text}</div>)}
        {busy && <div className="chat-msg bot">{stream || '🐾 Rajah réfléchit…'}</div>}
        <div ref={endRef} />
      </div>
      <div className="hscroll">{SUGGESTED.map((s) => <button key={s} className="chip xs" onClick={() => send(s)}>{s}</button>)}</div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); send(text) }} style={{ position: 'sticky', bottom: 'calc(var(--safe-bottom) + 88px)' }}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Écris à Rajah…" style={{ boxShadow: 'var(--shadow)' }} />
        <button className="btn" type="submit" disabled={busy || !text.trim()} aria-label="Envoyer">➤</button>
      </form>
      <div className="tiny faint center"> {mode === 'local' ? <>Rajah répond avec ses propres connaissances et tes données. Pour un vrai coach IA : <button className="link tiny" onClick={() => useNav.getState().openMe('about')}>activer avec une clé Claude</button>.</> : 'Rajah est une IA : il peut se tromper et ne remplace pas un professionnel de santé.'}
        {msgs.length > 0 && <> · <button className="link tiny" onClick={() => update((d) => (d.chat = []))}>Effacer</button></>}
      </div>
    </div>
  )
}

export function RecipeSheet({ r, onClose }: { r: Recipe; onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title={`${r.emoji} ${r.name}`}>
      <div className="stack">
        <div className="row wrap" style={{ gap: 6 }}>
          <span className="pill">⏱️ {r.minutes} min</span>
          {r.doux && <span className="pill real">Texture douce</span>}
          {r.benefits.map((b) => <span key={b} className="pill">{NUTRIENTS[b as keyof typeof NUTRIENTS]?.label ?? b}</span>)}
        </div>
        <div className="card">
          <div className="h3" style={{ marginBottom: 6 }}>Ingrédients (1 personne)</div>
          {r.ingredients.map((i) => <div key={i.name} className="list-row small"><span className="grow">{i.name}</span><span className="muted">{i.qty}</span></div>)}
        </div>
        <div className="card">
          <div className="h3" style={{ marginBottom: 6 }}>Préparation</div>
          {r.steps.map((s, i) => <div key={i} className="row small" style={{ alignItems: 'flex-start', marginBottom: 8 }}><span className="pill" style={{ flex: 'none' }}>{i + 1}</span><span>{s}</span></div>)}
        </div>
      </div>
    </Sheet>
  )
}

export function Menus() {
  const { data, update, award } = useApp()
  const [open, setOpen] = useState<Recipe | null>(null)
  const menu = data!.menu
  const gen = () => {
    const days = generateMenu(data!)
    update((d) => {
      d.menu = { generatedAt: new Date().toISOString(), days }
      d.shopping = shoppingFromMenu(days, d.shopping)
    })
    award('menu-' + dkey(), XP.challenge)
    useApp.getState().showToast('Menu de la semaine prêt, liste de courses créée !', '👩‍🍳')
  }
  const rec = data!.settings.recovery.enabled
  return (
    <div className="stack">
      <div className="card tint">
        <div className="h3">👩‍🍳 Menus équilibrés de la semaine</div>
        <div className="small muted" style={{ margin: '4px 0 10px' }}>
          Adaptés à tes goûts, allergies et régime{rec ? ', et aux consignes de récupération (recettes douces)' : ''}. Les recettes qui comblent tes petits manques passent en premier.
        </div>
        <button className="btn block" onClick={gen}>{menu ? 'Nouveau menu ✨' : 'Créer mon menu ✨'}</button>
      </div>
      {menu?.days.map((d) => (
        <div key={d.date} className="card">
          <div className="h3" style={{ textTransform: 'capitalize', marginBottom: 6 }}>{frDate(d.date, { weekday: 'long', day: 'numeric' })}</div>
          {([['petitdej', '🥐'], ['dejeuner', '🥗'], ['collation', '🍎'], ['diner', '🍲']] as const).map(([k, e]) => {
            const r = recipeById(d[k])
            if (!r) return null
            return (
              <button key={k} className="list-row" onClick={() => setOpen(r)}>
                <span style={{ fontSize: 22 }}>{r.emoji}</span>
                <div className="grow"><div className="small bold">{r.name}</div><div className="tiny muted">{e} {{ petitdej: 'Petit-déjeuner', dejeuner: 'Déjeuner', collation: 'Collation', diner: 'Dîner' }[k]} · {r.minutes} min</div></div>
                <span className="faint">›</span>
              </button>
            )
          })}
        </div>
      ))}
      {open && <RecipeSheet r={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

export function Shopping() {
  const { data, update } = useApp()
  const [item, setItem] = useState('')
  const list = data!.shopping
  // rangée comme les rayons d'un marché frais (Grand Frais : primeur, crèmerie, boucherie, poissonnerie, épicerie du monde…)
  const ORDER = ['🥬 Fruits & légumes frais', '🧀 Crèmerie & fromagerie', '🥩 Boucherie', '🐟 Poissonnerie', '🥖 Boulangerie', '🫙 Épicerie fine & du monde', '❄️ Surgelés', '📝 Autres']
  const section = (i: { name: string; rayon: string }) =>
    i.rayon === 'Fruits & légumes' ? ORDER[0] : i.rayon === 'Frais' ? ORDER[1]
      : i.rayon === 'Boucherie & poisson' ? (/(saumon|cabillaud|thon|poisson|crevette|sardine|colin|truite|maquereau|moule|crabe)/i.test(i.name) ? ORDER[3] : ORDER[2])
      : i.rayon === 'Boulangerie' ? ORDER[4] : i.rayon === 'Épicerie' ? ORDER[5] : i.rayon === 'Surgelés' ? ORDER[6] : ORDER[7]
  const rayons = ORDER.filter((r) => list.some((i) => section(i) === r))
  const season = seasonNow()
  const left = list.filter((i) => !i.checked).length
  const share = async () => {
    const txt = rayons.map((r) => `${r}\n` + list.filter((i) => section(i) === r && !i.checked).map((i) => `• ${i.name}${i.qty ? ' (' + i.qty + ')' : ''}`).join('\n')).join('\n\n')
    try {
      if (navigator.share) await navigator.share({ title: 'Liste de courses Rajah', text: txt })
      else {
        await navigator.clipboard.writeText(txt)
        useApp.getState().showToast('Liste copiée', '📋')
      }
    } catch {
      /* annulé */
    }
  }
  return (
    <div className="stack">
      <div className="card row between">
        <div><div className="h3">🛒 Ma liste de courses</div><div className="small muted">{left} article{left > 1 ? 's' : ''} à acheter · rangée par rayon, comme chez Grand Frais</div></div>
        {list.length > 0 && <button className="btn sm soft" onClick={share}>Partager</button>}
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (item.trim()) { update((d) => d.shopping.push({ name: item.trim(), rayon: 'Autres', checked: false, custom: true })); setItem('') } }}>
        <input className="input" value={item} onChange={(e) => setItem(e.target.value)} placeholder="Ajouter un article…" />
        <button className="btn sm" type="submit">+</button>
      </form>
      {!list.length && <div className="empty"><span className="e">🧺</span>Crée un menu de la semaine : ta liste se remplit toute seule.</div>}
      <div className="card sage stack" style={{ gap: 8 }}>
        <div className="h3">🌱 De saison en ce moment</div>
        <div className="small muted">Plus de goût, plus de vitamines, et souvent moins cher au rayon primeur. Touche pour ajouter à ta liste.</div>
        <div className="chips">{[...season.fruits, ...season.legumes].map((x) => {
          const has = list.some((i) => i.name.toLowerCase() === x.toLowerCase())
          return <button key={x} className={`chip xs ${has ? 'on' : ''}`} onClick={() => !has && update((d) => d.shopping.push({ name: x[0].toUpperCase() + x.slice(1), rayon: 'Fruits & légumes', checked: false, custom: true }))}>{season.fruits.includes(x) ? '🍎' : '🥦'} {x}</button>
        })}</div>
      </div>
      {rayons.map((r) => (
        <div key={r} className="card">
          <div className="eyebrow" style={{ marginBottom: 4 }}>{r}</div>
          {list.map((i, idx) => section(i) === r && (
            <button key={idx} className="list-row" onClick={() => update((d) => (d.shopping[idx].checked = !d.shopping[idx].checked))}>
              <span style={{ width: 24, height: 24, borderRadius: 8, border: '2px solid var(--accent)', background: i.checked ? 'var(--accent)' : 'transparent', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 14, flex: 'none' }}>{i.checked ? '✓' : ''}</span>
              <span className="grow small" style={{ textDecoration: i.checked ? 'line-through' : undefined, opacity: i.checked ? 0.5 : 1 }}>{i.name}</span>
              <span className="tiny muted">{i.qty}</span>
            </button>
          ))}
        </div>
      ))}
      {list.some((i) => i.checked) && <button className="btn ghost" onClick={() => update((d) => (d.shopping = d.shopping.filter((i) => !i.checked)))}>Retirer les articles cochés</button>}
    </div>
  )
}

export function Fridge({ mode }: { mode: AiMode }) {
  const { data, update } = useApp()
  const [v, setV] = useState('')
  const [open, setOpen] = useState<Recipe | null>(null)
  const [ideas, setIdeas] = useState('')
  const [busy, setBusy] = useState(false)
  const items = data!.fridge
  const matches = fridgeMatches(data!, items)
  const add = (x: string) => x.trim() && update((d) => { if (!d.fridge.includes(x.trim().toLowerCase())) d.fridge.push(x.trim().toLowerCase()) })
  const askAi = async () => {
    setBusy(true)
    setIdeas('')
    try {
      await freeText(data!, `Dans mon frigo et mes placards j'ai : ${items.join(', ')}. Propose-moi 3 idées de recettes simples (moins de 30 minutes), équilibrées et adaptées à mon profil, avec pour chacune la liste des ingrédients et 3 étapes. Sois concis.`, setIdeas).then(setIdeas)
    } catch {
      setIdeas('Le coach IA n’est pas disponible pour le moment. Voici déjà les idées de Rajah ci-dessus !')
    }
    setBusy(false)
  }
  return (
    <div className="stack">
      <div className="card stack" style={{ gap: 10 }}>
        <div className="h3">🧊 Qu’y a-t-il dans ton frigo ?</div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); add(v); setV('') }}>
          <input className="input" value={v} onChange={(e) => setV(e.target.value)} placeholder="Ex. : courgette, œufs, riz…" />
          <button className="btn sm" type="submit">+</button>
        </form>
        <div className="chips">
          {items.map((i) => <button key={i} className="chip on" onClick={() => update((d) => (d.fridge = d.fridge.filter((x) => x !== i)))}>{i} ✕</button>)}
          {!items.length && ['œufs', 'courgette', 'riz', 'carottes', 'yaourt', 'lentilles'].map((i) => <button key={i} className="chip" onClick={() => add(i)}>+ {i}</button>)}
        </div>
      </div>
      {items.length > 0 && (
        <>
          {matches.map(({ r, missing, ratio }) => (
            <button key={r.id} className="card pressable" style={{ textAlign: 'left' }} onClick={() => setOpen(r)}>
              <div className="row" style={{ gap: 12 }}>
                <span style={{ fontSize: 32 }}>{r.emoji}</span>
                <div className="grow">
                  <div className="bold">{r.name}</div>
                  <div className="tiny muted">{Math.round(ratio * 100)} % des ingrédients{missing.length ? ` · il manque : ${missing.map((m) => m.name.toLowerCase()).join(', ')}` : ' · tu as tout !'}</div>
                </div>
              </div>
            </button>
          ))}
          {!matches.length && <div className="empty small">Pas encore de recette avec ces ingrédients dans le carnet de Rajah.</div>}
          {mode !== 'local' && <button className="btn soft" onClick={askAi} disabled={busy}>{busy && !ideas ? 'Rajah cuisine des idées…' : '✦ Plus d’idées avec l’IA'}</button>}
          {ideas && <div className="card small" style={{ whiteSpace: 'pre-wrap' }}>{ideas}</div>}
        </>
      )}
      {open && <RecipeSheet r={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Analysis() {
  const { data } = useApp()
  const { days, pct } = weekAverages(data!)
  if (!days) return null
  const good = (Object.entries(pct) as [keyof typeof NUTRIENTS, number][]).filter(([k, v]) => k !== 'sucres' && v >= 0.9).map(([k]) => NUTRIENTS[k].label)
  const weak = weakest(data!)
  return (
    <div className="card sage small">
      <b>🔍 L’analyse de Rajah ({days} jour{days > 1 ? 's' : ''} notés)</b>
      {good.length > 0 && <div style={{ marginTop: 4 }}>👏 Bien couverts : {good.slice(0, 4).join(', ')}.</div>}
      {weak.length > 0 && <div style={{ marginTop: 2 }}>🌱 À chouchouter : {weak.map((k) => NUTRIENTS[k].label).join(', ')}.</div>}
    </div>
  )
}

type CTab = 'chat' | 'menus' | 'courses' | 'frigo'

export function Coach() {
  const [t, setT] = useState<CTab>('chat')
  const [mode, setMode] = useState<AiMode>('local')
  useEffect(() => {
    aiMode().then(setMode)
  }, [])
  return (
    <div className="screen stack">
      <div className="row between">
        <Header title="Coach Rajah" subtitle="Ton coach personnel" />
      </div>
      <div className="row between"><ModePill mode={mode} /></div>
      <Seg value={t} onChange={setT} options={[{ id: 'chat', label: 'Discuter' }, { id: 'menus', label: 'Menus' }, { id: 'courses', label: 'Courses' }, { id: 'frigo', label: 'Frigo' }]} />
      {t === 'chat' && <><Analysis /><Chat mode={mode} /></>}
      {t === 'menus' && <Menus />}
      {t === 'courses' && <Shopping />}
      {t === 'frigo' && <Fridge mode={mode} />}
    </div>
  )
}
