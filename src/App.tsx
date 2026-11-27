import { Tour } from './components/Tour'
import { useEffect, useRef } from 'react'
import { fireConfetti } from './lib/fx'
import { CheckinSheet } from './components/Checkin'
import { QuizSheet } from './components/Quiz'
import { MealSymptomSheet } from './screens/Health'
import { useApp } from './store'
import { useNav, type Tab } from './nav'
import { ProfilePicker, PinScreen } from './screens/Welcome'
import { Onboarding } from './screens/Onboarding'
import { Today } from './screens/Today'
import { Journal } from './screens/Journal'
import { AddFood } from './screens/AddFood'
import { Garden } from './screens/Garden'
import { Coach } from './screens/Coach'
import { Health } from './screens/Health'
import { Me } from './screens/Me'
import { Duo, Rajah } from './components/Rajah'
import { useReminders } from './lib/useReminders'

const TABS: { id: Tab; label: string; ico: string }[] = [
  { id: 'today', label: 'Aujourd’hui', ico: '☀️' },
  { id: 'journal', label: 'Journal', ico: '📒' },
  { id: 'garden', label: 'Jardin', ico: '🌷' },
  // Onglet coach mis de côté à la demande de Sacha (2026-11-27). Pour le remettre : décommenter.
  // { id: 'coach', label: 'Rajah', ico: '🐈' },
  { id: 'health', label: 'Santé', ico: '🫶' },
]

function Overlays() {
  const { toast, celebration, celebrate, xpPop, data } = useApp()
  useEffect(() => {
    if (celebration) fireConfetti(celebration.big)
  }, [celebration])
  return (
    <>
      {toast && (
        <div className="toast" key={toast.id}>
          {toast.emoji && <span>{toast.emoji}</span>}
          {toast.text}
        </div>
      )}
      {xpPop && <div className="xp-pop" key={xpPop.id}>+{xpPop.amount} XP ✨</div>}
      {celebration && (
        <div className="celebrate" onClick={() => celebrate(undefined)}>
          <div className="box stack" style={{ alignItems: 'center' }}>
            <span className="big-emoji">{celebration.emoji}</span>
            <div className="title">{celebration.title}</div>
            {celebration.text && <div className="muted">{celebration.text}</div>}
            {celebration.big ? <Duo mood="happy" size={80} coat={data?.settings.rajahCoat} /> : <Rajah mood="proud" size={90} coat={data?.settings.rajahCoat} />}
            <button className="btn block" onClick={() => celebrate(undefined)}>Super !</button>
          </div>
        </div>
      )}
    </>
  )
}

function MainApp() {
  const { tab, go, addFood, me } = useNav()
  const tourDone = useApp((s) => s.data?.tourDone)
  const celebrating = useApp((s) => !!s.celebration)
  const lock = useApp((s) => s.lock)
  const minutes = useApp((s) => s.data?.settings.autoLockMin ?? 5)
  const hiddenAt = useRef<number | null>(null)
  useReminders()

  // verrouillage automatique après un temps en arrière-plan
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) hiddenAt.current = Date.now()
      else if (hiddenAt.current && minutes > 0 && Date.now() - hiddenAt.current > minutes * 60000) lock()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [lock, minutes])

  return (
    <>
      {tab === 'today' && <Today />}
      {tab === 'journal' && <Journal />}
      {tab === 'garden' && <Garden />}
      {tab === 'coach' && <Coach />}
      {tab === 'health' && <Health />}
      <nav className="tabbar">
        {TABS.slice(0, 2).map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => go(t.id)}>
            <span className="ico">{t.ico}</span>
            {t.label}
          </button>
        ))}
        <button className="fab" onClick={() => useNav.getState().openAdd()} aria-label="Ajouter un repas">＋</button>
        {TABS.slice(2).map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => go(t.id)}>
            <span className="ico">{t.ico}</span>
            {t.label}
          </button>
        ))}
      </nav>
      {addFood && <AddFood />}
      {!tourDone && !celebrating && <Tour />}
      {me && <Me />}
      {useNav.getState().checkin && <CheckinSheet />}
      <QuizSheet />
      <MealSymptomSheet />
    </>
  )
}

export default function App() {
  const { phase, init, profileId } = useApp()
  useEffect(() => {
    init()
  }, [init])
  return (
    <div className={`app ${profileId === 'elena' ? 'theme-elena' : profileId === 'sacha' ? 'theme-sacha' : ''}`}>
      {phase === 'loading' && (
        <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
          <Rajah mood="sleep" size={120} />
        </div>
      )}
      {phase === 'pick' && <ProfilePicker />}
      {(phase === 'pin-create' || phase === 'pin-enter') && <PinScreen />}
      {phase === 'onboarding' && <Onboarding />}
      {phase === 'app' && <MainApp />}
      <Overlays />
    </div>
  )
}
