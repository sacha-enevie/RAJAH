import { useEffect, useRef, useState } from 'react'
import { useApp, XP } from '../store'
import { useNav } from '../nav'
import { ApiPill, QualityPill, Seg, Sheet } from '../components/ui'
import { MEALS, entryValue, fmt, foodToEntry, parseMeal, searchFoods } from '../lib/nutrition'
import { offBarcode, offSearch } from '../lib/off'
import { aiMode, analyzePhoto, analyzeText, shrinkImage, type AiMode } from '../lib/ai'
import { FOODS } from '../data/foods'
import type { Entry, Food, MealType } from '../lib/types'

type Mode = 'search' | 'scan' | 'text' | 'photo'

interface Draft {
  key: string
  food: Food
  grams: number
  quality: Entry['quality']
  note?: string
  brand?: string
  barcode?: string
}

const guessMeal = (): MealType => {
  const h = new Date().getHours()
  return h < 11 ? 'petitdej' : h < 15 ? 'dejeuner' : h < 18 ? 'collation' : 'diner'
}

function SearchTab({ onPick }: { onPick: (f: Food, extra?: Partial<Draft>) => void }) {
  const { data } = useApp()
  const [q, setQ] = useState('')
  const [online, setOnline] = useState<(Food & { brand?: string; image?: string; nutriscore?: string })[]>([])
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [more, setMore] = useState(false)
  const local = q.length > 1 ? searchFoods(q, data!.customFoods, more ? 80 : 25) : []
  const recents = data!.recent.map((n) => [...data!.customFoods, ...FOODS].find((f) => f.name === n)).filter(Boolean) as Food[]
  const favs = data!.favoritesFoods.map((n) => [...data!.customFoods, ...FOODS].find((f) => f.name === n)).filter(Boolean) as Food[]
  useEffect(() => {
    setOnline([])
    setMore(false)
  }, [q])
  const searchOff = async () => {
    setLoading(true)
    setErr('')
    try {
      setOnline(await offSearch(q))
    } catch {
      setErr('Open Food Facts n’est pas joignable (connexion internet nécessaire).')
    }
    setLoading(false)
  }
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="search"><input className="input" autoFocus placeholder="Rechercher un aliment (ex. lentilles, yaourt…)" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {q.length < 2 && (
        <>
          {favs.length > 0 && <><div className="eyebrow">⭐ Favoris</div><div className="chips">{favs.map((f) => <button key={f.id} className="chip" onClick={() => onPick(f)}>{f.name}</button>)}</div></>}
          {recents.length > 0 && <><div className="eyebrow">Récents</div><div className="chips">{recents.slice(0, 10).map((f) => <button key={f.id} className="chip" onClick={() => onPick(f)}>{f.name}</button>)}</div></>}
          <div className="eyebrow">Par famille</div>
          <div className="grid3" style={{ gap: 8 }}>
            {[['🍗', 'Viandes', 'viande'], ['🐟', 'Poissons', 'poisson'], ['🥚', 'Œufs', 'oeuf'], ['🥦', 'Légumes', 'legume'], ['🍎', 'Fruits', 'fruit'], ['🍝', 'Féculents', 'feculent'], ['🧀', 'Fromages', 'fromage'], ['🥛', 'Laitages', 'laitage'], ['🍰', 'Desserts', 'dessert'], ['🍲', 'Plats', 'plat'], ['🥖', 'Pains', 'pain'], ['🥤', 'Boissons', 'boisson']].map(([e, l, k]) => (
              <button key={k} className="card pressable center" style={{ padding: '10px 4px', boxShadow: 'none' }} onClick={() => setQ(k)}>
                <div style={{ fontSize: 26 }}>{e}</div><div className="tiny bold">{l}</div>
              </button>
            ))}
          </div>
          <div className="eyebrow">Idées</div>
          <div className="chips">{['Œuf', 'Yaourt nature', 'Banane', 'Pain complet', 'Riz blanc cuit', 'Lentilles cuites', 'Saumon cuit', 'Soupe de légumes'].map((n) => { const f = FOODS.find((x) => x.name === n)!; return <button key={n} className="chip" onClick={() => onPick(f)}>{n}</button> })}</div>
        </>
      )}
      {local.map((f) => (
        <button key={f.id} className="list-row" onClick={() => onPick(f)}>
          <div className="grow"><div className="bold small">{f.name}</div><div className="tiny muted">{f.cat} · {f.portionLabel === `${f.portion} g` ? f.portionLabel : `${f.portionLabel} (${f.portion} g)`}{data!.settings.showCalories && f.per100.kcal !== undefined ? ` · ${f.per100.kcal} kcal/100 g` : ''}</div></div>
          <span className="pill real">CIQUAL</span>
        </button>
      ))}
      {local.length >= 25 && !more && <button className="link small center" onClick={() => setMore(true)}>Voir plus de résultats</button>}
      {q.length > 1 && !local.length && <div className="small muted center">Rien dans la table CIQUAL pour « {q} ». Essaie un autre mot, l’onglet 💬 Décrire, ou un produit du commerce :</div>}
      {q.length > 1 && (
        <button className="btn soft block" onClick={searchOff} disabled={loading}>
          {loading ? 'Recherche…' : '🌍 Chercher un produit du commerce (Open Food Facts)'}
        </button>
      )}
      {err && <div className="small muted center">{err}</div>}
      {online.map((f) => (
        <button key={f.id} className="list-row" onClick={() => onPick(f, { brand: f.brand, barcode: f.id.replace('off-', '') })}>
          {f.image ? <img src={f.image} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 10 }} /> : <span style={{ fontSize: 26 }}>🛒</span>}
          <div className="grow"><div className="bold small">{f.name}</div><div className="tiny muted">{f.brand ?? 'Produit'}{f.nutriscore && f.nutriscore.length === 1 ? ` · Nutri-Score ${f.nutriscore.toUpperCase()}` : ''}</div></div>
          <span className="pill real">OFF</span>
        </button>
      ))}
      {q.length > 1 && <ManualFood name={q} onCreate={(f) => onPick(f)} />}
    </div>
  )
}

function ManualFood({ name, onCreate }: { name: string; onCreate: (f: Food) => void }) {
  const { update } = useApp()
  const [open, setOpen] = useState(false)
  const [v, setV] = useState({ name, kcal: '', prot: '', gluc: '', lip: '', fibres: '', portion: '100' })
  if (!open) return <button className="small link center" onClick={() => setOpen(true)}>Je ne trouve pas : créer mon aliment</button>
  const num = (s: string) => (s === '' ? undefined : Number(s.replace(',', '.')))
  const create = () => {
    const per100 = Object.fromEntries(Object.entries({ kcal: num(v.kcal), prot: num(v.prot), gluc: num(v.gluc), lip: num(v.lip), fibres: num(v.fibres) }).filter(([, x]) => x !== undefined))
    const f: Food = { id: 'perso-' + crypto.randomUUID(), name: v.name, cat: 'Mes aliments', per100, portion: Number(v.portion) || 100, portionLabel: 'portion', source: 'perso' }
    update((d) => d.customFoods.push(f))
    onCreate(f)
  }
  return (
    <div className="card flat stack" style={{ gap: 8 }}>
      <div className="small muted">Valeurs pour 100 g (lisibles sur l’emballage). Laisse vide si tu ne sais pas : la valeur sera « indisponible ».</div>
      <input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="Nom" />
      <div className="grid3">
        {(['kcal', 'prot', 'gluc', 'lip', 'fibres', 'portion'] as const).map((k) => (
          <div key={k} className="field"><label>{{ kcal: 'kcal', prot: 'Protéines', gluc: 'Glucides', lip: 'Lipides', fibres: 'Fibres', portion: 'Portion (g)' }[k]}</label>
            <input className="input" inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>
        ))}
      </div>
      <button className="btn sm" onClick={create} disabled={!v.name}>Créer</button>
    </div>
  )
}

function ScanTab({ onFound }: { onFound: (f: Food, code: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState('Place le code-barres dans le cadre')
  const [manual, setManual] = useState('')
  const [camErr, setCamErr] = useState(false)
  const done = useRef(false)
  const lookup = async (code: string) => {
    if (done.current) return
    done.current = true
    setStatus(`Code ${code} : recherche sur Open Food Facts…`)
    try {
      const f = await offBarcode(code)
      if (f) onFound(f, code)
      else {
        setStatus('Produit inconnu d’Open Food Facts. Essaie la recherche par nom.')
        done.current = false
      }
    } catch {
      setStatus('Connexion internet nécessaire pour Open Food Facts.')
      done.current = false
    }
  }
  useEffect(() => {
    let controls: { stop: () => void } | undefined
    let cancelled = false
    ;(async () => {
      try {
        const { BrowserMultiFormatReader } = await import('@zxing/browser')
        const reader = new BrowserMultiFormatReader()
        if (cancelled || !videoRef.current) return
        controls = await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, videoRef.current, (res) => {
          if (res) lookup(res.getText())
        })
      } catch {
        setCamErr(true)
        setStatus('Caméra indisponible ici : saisis le code à la main.')
      }
    })()
    return () => {
      cancelled = true
      controls?.stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="stack" style={{ gap: 10 }}>
      {!camErr && (
        <div style={{ position: 'relative', borderRadius: 20, overflow: 'hidden', background: '#222', aspectRatio: '4/3' }}>
          <video ref={videoRef} playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: '28% 12%', border: '3px solid rgba(255,255,255,.85)', borderRadius: 14, boxShadow: '0 0 0 999px rgba(0,0,0,.25)' }} />
        </div>
      )}
      <div className="small muted center">{status}</div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); done.current = false; if (manual.trim()) lookup(manual.trim()) }}>
        <input className="input" inputMode="numeric" placeholder="Ou tape le code (ex. 3017620422003)" value={manual} onChange={(e) => setManual(e.target.value)} />
        <button className="btn sm" type="submit">OK</button>
      </form>
      <div className="tiny faint center">Données : Open Food Facts (base ouverte, connexion internet requise).</div>
    </div>
  )
}

type SpeechRec = { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void }

function TextTab({ onItems, mode }: { onItems: (d: Draft[]) => void; mode: AiMode }) {
  const { data } = useApp()
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const recRef = useRef<SpeechRec | null>(null)
  const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }
  const SR = W.SpeechRecognition ?? W.webkitSpeechRecognition
  const listen = () => {
    if (!SR) return
    if (listening) return recRef.current?.stop()
    const r = new SR()
    r.lang = 'fr-FR'
    r.interimResults = true
    const base = text ? text + ', ' : ''
    r.onresult = (e) => setText(base + Array.from(e.results).map((x) => x[0].transcript).join(' '))
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    recRef.current = r
    r.start()
    setListening(true)
  }
  const analyze = () => {
    const items = parseMeal(text, data!.customFoods)
    const known = items.filter((i) => i.food)
    const unknown = items.filter((i) => !i.food)
    if (!known.length) setErr('Je n’ai reconnu aucun aliment. Essaie avec des mots simples, ou l’analyse IA.')
    else setErr(unknown.length ? `Non reconnu : ${unknown.map((u) => u.text).join(', ')}` : '')
    if (known.length) onItems(known.map((i) => ({ key: crypto.randomUUID(), food: i.food!, grams: i.grams, quality: 'reelle', note: i.confidence === 'approx' ? 'Quantité estimée, vérifie-la' : undefined })))
  }
  const analyzeAi = async () => {
    setBusy(true)
    setErr('')
    try {
      const items = await analyzeText(text)
      onItems(items.map(aiToDraft))
    } catch {
      setErr('L’analyse IA n’est pas disponible pour le moment.')
    }
    setBusy(false)
  }
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div style={{ position: 'relative' }}>
        <textarea className="input" style={{ minHeight: 110, paddingRight: 56 }} placeholder="Ex. : 2 œufs, une tranche de pain complet, un yaourt et un café" value={text} onChange={(e) => setText(e.target.value)} />
        {SR && (
          <button onClick={listen} aria-label="Dicter" style={{ position: 'absolute', right: 10, bottom: 12, width: 40, height: 40, borderRadius: 14, background: listening ? 'var(--rose)' : 'var(--accent-l)', fontSize: 20, animation: listening ? 'breathe 1s infinite' : undefined }}>🎙️</button>
        )}
      </div>
      {!SR && <div className="tiny faint">Astuce : touche le micro du clavier de l’iPhone pour dicter ton repas.</div>}
      <button className="btn block" onClick={analyze} disabled={!text.trim()}>Analyser mon repas</button>
      {mode !== 'local' && <button className="btn soft block" onClick={analyzeAi} disabled={!text.trim() || busy}>{busy ? 'Rajah réfléchit…' : '✦ Analyse fine avec l’IA'}</button>}
      {err && <div className="small muted">{err}</div>}
    </div>
  )
}

const aiToDraft = (it: { name: string; grams: number; per100?: Food['per100'] }): Draft => {
  const match = searchFoods(it.name, [], 1)[0]
  // si l'aliment existe dans CIQUAL, on garde ses valeurs réelles ; sinon on prend l'estimation de l'IA
  if (match && match.name.toLowerCase().split(' ')[0] === it.name.toLowerCase().split(' ')[0])
    return { key: crypto.randomUUID(), food: match, grams: it.grams, quality: 'reelle', note: `Reconnu : « ${it.name} » · quantité estimée` }
  return {
    key: crypto.randomUUID(),
    food: { id: 'ia-' + crypto.randomUUID(), name: it.name, cat: 'IA', per100: it.per100 ?? {}, portion: it.grams, portionLabel: 'portion', source: 'ia' },
    grams: it.grams,
    quality: 'estimee',
    note: 'Valeurs estimées par l’IA',
  }
}

function PhotoTab({ onItems, mode }: { onItems: (d: Draft[]) => void; mode: AiMode }) {
  const [img, setImg] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const onFile = async (file?: File) => {
    if (!file) return
    setErr('')
    const small = await shrinkImage(file)
    setImg(URL.createObjectURL(small))
    if (mode === 'local') return
    setBusy(true)
    try {
      const items = await analyzePhoto(small)
      if (!items.length) setErr('Je n’ai pas reconnu d’aliment sur cette photo.')
      onItems(items.map(aiToDraft))
    } catch {
      setErr('L’analyse de la photo n’a pas fonctionné. Réessaie ou décris ton repas.')
    }
    setBusy(false)
  }
  return (
    <div className="stack" style={{ gap: 12 }}>
      {mode === 'local' && (
        <div className="card lav small">
          <ApiPill label="Nécessite l’IA" /> <div style={{ marginTop: 6 }}>La reconnaissance de photo utilise Claude (IA en ligne). Elle s’active automatiquement dans l’aperçu claude.ai, ou avec le serveur Rajah et une clé API (voir Réglages → À propos).</div>
        </div>
      )}
      <label className="card pressable center" style={{ padding: 0, overflow: 'hidden', cursor: 'pointer', minHeight: 200, display: 'grid', placeItems: 'center', background: 'var(--sand)', boxShadow: 'none' }}>
        {img ? <img src={img} alt="Mon assiette" style={{ width: '100%', maxHeight: 280, objectFit: 'cover' }} /> : <div><div style={{ fontSize: 48 }}>📸</div><div className="bold">Photographier mon assiette</div><div className="small muted">ou choisir une photo</div></div>}
        <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
      {busy && <div className="center muted">🐈 Rajah observe ton assiette…</div>}
      {err && <div className="small muted center">{err}</div>}
    </div>
  )
}

export function AddFood() {
  const { addFood, closeAdd, date } = useNav()
  const { updateDay, update, award, showToast, data } = useApp()
  const [mode, setMode] = useState<Mode>(addFood?.mode ?? 'search')
  const [meal, setMeal] = useState<MealType>((addFood?.meal as MealType) ?? guessMeal())
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [ai, setAi] = useState<AiMode>('local')
  useEffect(() => {
    aiMode().then(setAi)
  }, [])

  const addDraft = (f: Food, extra: Partial<Draft> = {}) =>
    setDrafts((d) => [...d, { key: crypto.randomUUID(), food: f, grams: f.portion, quality: f.source === 'ia' ? 'estimee' : 'reelle', ...extra }])

  const confirm = () => {
    const entries = drafts.map((d) => ({ ...foodToEntry(d.food, d.grams, meal, d.quality), brand: d.brand, barcode: d.barcode }))
    updateDay((d) => d.entries.push(...entries), date)
    update((d) => {
      d.recent = [...new Set([...entries.map((e) => e.name), ...d.recent])].slice(0, 20)
    })
    const already = data!.days[date]?.entries.filter((e) => e.meal === meal).length ?? 0
    if (!already) award(`meal-${meal}`, XP.meal, date)
    showToast(`${entries.length} aliment${entries.length > 1 ? 's' : ''} ajouté${entries.length > 1 ? 's' : ''} 🌱`, '✅')
    closeAdd()
    if (data!.settings.recovery.enabled || data!.answers.goals.includes('digestion')) setTimeout(() => useNav.getState().set({ symptomFor: meal }), 600)
  }

  const preview = drafts.map((d) => foodToEntry(d.food, d.grams, meal, d.quality))
  const sum = (k: 'kcal' | 'prot' | 'fibres') => preview.reduce((s, e) => s + (entryValue(e, k) ?? 0), 0)

  return (
    <Sheet open onClose={closeAdd} title="Ajouter un repas" full>
      <div className="stack" style={{ gap: 14 }}>
        <div className="hscroll">
          {MEALS.map((m) => <button key={m.id} className={`chip ${meal === m.id ? 'on' : ''}`} onClick={() => setMeal(m.id)}>{m.emoji} {m.label}</button>)}
        </div>
        <Seg<Mode> value={mode} onChange={setMode} options={[{ id: 'search', label: '🔎 Chercher' }, { id: 'scan', label: '▥ Scanner' }, { id: 'text', label: '💬 Décrire' }, { id: 'photo', label: '📸 Photo' }]} />

        {drafts.length > 0 && (
          <div className="card tint stack" style={{ gap: 8 }}>
            <div className="row between"><div className="h3">À confirmer</div><div className="small muted">{data!.settings.showCalories ? `${Math.round(sum('kcal'))} kcal · ` : ''}{fmt(sum('prot'), 'g')} prot.</div></div>
            {drafts.map((d, i) => (
              <div key={d.key} className="card" style={{ padding: 12 }}>
                <div className="row between">
                  <div className="grow"><div className="bold small">{d.food.name}</div>{d.note && <div className="tiny muted">{d.note}</div>}</div>
                  <QualityPill q={d.quality} />
                  <button className="tiny faint" onClick={() => setDrafts(drafts.filter((_, j) => j !== i))} aria-label="Retirer">✕</button>
                </div>
                <div className="row" style={{ marginTop: 8, gap: 6 }}>
                  <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => setDrafts(drafts.map((x, j) => (j === i ? { ...x, grams: Math.max(5, x.grams - (x.grams > 50 ? 25 : 5)) } : x)))}>−</button>
                  <input className="input center bold" style={{ padding: 8, width: 80 }} inputMode="numeric" value={d.grams} onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, grams: Number(e.target.value) || 0 } : x)))} />
                  <span className="small muted">g</span>
                  <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => setDrafts(drafts.map((x, j) => (j === i ? { ...x, grams: x.grams + (x.grams >= 50 ? 25 : 5) } : x)))}>+</button>
                  <button className="chip xs" onClick={() => setDrafts(drafts.map((x, j) => (j === i ? { ...x, grams: x.food.portion } : x)))}>{d.food.portionLabel}</button>
                </div>
              </div>
            ))}
            <button className="btn block" onClick={confirm}>Ajouter au journal ✓</button>
          </div>
        )}

        {mode === 'search' && <SearchTab onPick={addDraft} />}
        {mode === 'scan' && <ScanTab onFound={(f, code) => { addDraft(f, { barcode: code, brand: (f as Food & { brand?: string }).brand }); setMode('search') }} />}
        {mode === 'text' && <TextTab mode={ai} onItems={(d) => setDrafts((x) => [...x, ...d])} />}
        {mode === 'photo' && <PhotoTab mode={ai} onItems={(d) => setDrafts((x) => [...x, ...d])} />}
      </div>
    </Sheet>
  )
}
