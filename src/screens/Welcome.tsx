import { useState } from 'react'
import { PROFILES, profileMeta, useApp } from '../store'
import { Rajah } from '../components/Rajah'

export function ProfilePicker() {
  const { pick, shared } = useApp()
  return (
    <div className="screen" style={{ paddingBottom: 40, minHeight: '100dvh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div className="stack" style={{ alignItems: 'center', gap: 8, marginBottom: 26 }}>
        <Rajah mood="happy" size={140} />
        <div className="title" style={{ fontSize: 40 }}>Rajah</div>
        <div className="muted center" style={{ maxWidth: 300 }}>Votre compagnon santé, nutrition et bien-être. Qui est là aujourd’hui ?</div>
      </div>
      <div className="grid2">
        {PROFILES.map((p, i) => {
          const snap = shared.snapshots[p.id]
          return (
            p.test ? (
              <button key={p.id} className="card pressable row" onClick={() => pick(p.id)}
                style={{ gridColumn: '1 / -1', padding: '12px 16px', gap: 12, background: p.soft, boxShadow: 'none', animation: `fadeUp .4s ${0.1 + i * 0.08}s both` }}>
                <div style={{ fontSize: 30, lineHeight: 1 }}>{p.emoji}</div>
                <div className="grow" style={{ textAlign: 'left' }}>
                  <div className="h3">{p.name}</div>
                  <div className="tiny muted">Espace d’essai · rien n’est partagé</div>
                </div>
              </button>
            ) : (
            <button key={p.id} className="card pressable center" onClick={() => pick(p.id)}
              style={{ padding: '22px 12px', background: p.soft, boxShadow: 'none', animation: `fadeUp .4s ${0.1 + i * 0.08}s both` }}>
              <div style={{ fontSize: 52, lineHeight: 1 }}>{p.emoji}</div>
              <div className="h2" style={{ marginTop: 10 }}>{p.name}</div>
              <div className="small muted" style={{ marginTop: 2 }}>
                {shared.registered[p.id] ? (snap?.level ? `Niveau ${snap.level}` : 'Espace protégé 🔒') : 'Créer mon espace'}
              </div>
            </button>
            )
          )
        })}
      </div>
      <p className="tiny faint center" style={{ marginTop: 28 }}>
        Chaque espace est protégé par un code et chiffré sur cet appareil. 🔐
      </p>
    </div>
  )
}

export function PinScreen() {
  const { phase, profileId, createPin, unlock, switchProfile } = useApp()
  const meta = profileMeta(profileId!)
  const creating = phase === 'pin-create'
  const [pin, setPin] = useState('')
  const [first, setFirst] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [shake, setShake] = useState(false)
  const LEN = 4

  const fail = (msg: string) => {
    setError(msg)
    setShake(true)
    setTimeout(() => setShake(false), 450)
    setPin('')
  }

  const submit = async (code: string) => {
    if (creating) {
      if (!first) {
        setFirst(code)
        setPin('')
        setError('')
        return
      }
      if (code !== first) {
        setFirst(null)
        return fail('Les deux codes ne correspondent pas, on recommence.')
      }
      setBusy(true)
      await createPin(code)
      setBusy(false)
    } else {
      setBusy(true)
      const ok = await unlock(code)
      setBusy(false)
      if (!ok) fail('Code incorrect')
    }
  }

  const press = (d: string) => {
    if (busy) return
    if (d === '⌫') return setPin((p) => p.slice(0, -1))
    const next = (pin + d).slice(0, LEN)
    setPin(next)
    if (next.length === LEN) setTimeout(() => submit(next), 120)
  }

  return (
    <div className="screen" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingBottom: 30 }}>
      <button className="link small" style={{ position: 'absolute', top: 'calc(var(--safe-top) + 16px)', left: 16 }} onClick={switchProfile}>‹ Profils</button>
      <div className="stack center" style={{ alignItems: 'center', gap: 6 }}>
        <div style={{ fontSize: 52 }}>{meta.emoji}</div>
        <div className="h2">{creating ? (first ? 'Confirme ton code' : `Bienvenue ${meta.name} !`) : `Bonjour ${meta.name}`}</div>
        <div className="muted small" style={{ maxWidth: 290 }}>
          {creating
            ? first
              ? 'Tape-le une seconde fois.'
              : 'Choisis un code à 4 chiffres pour protéger ton espace. Il chiffre tes données : garde-le bien en tête !'
            : 'Entre ton code pour ouvrir ton espace.'}
        </div>
      </div>
      <div className={`pin-dots ${shake ? 'shake' : ''}`}>
        {Array.from({ length: LEN }, (_, i) => <span key={i} className={i < pin.length ? 'on' : ''} />)}
      </div>
      <div className="center small" style={{ minHeight: 20, color: '#b0473e', marginTop: -14, marginBottom: 8 }}>{busy ? <span className="muted">Rajah ouvre la porte…</span> : error}</div>
      <div className="pin-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((d, i) =>
          d ? <button key={i} onClick={() => press(d)} aria-label={d === '⌫' ? 'Effacer' : d}>{d}</button> : <span key={i} />,
        )}
      </div>
    </div>
  )
}
