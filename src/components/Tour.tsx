import { useState } from 'react'
import { useApp } from '../store'
import { Rajah } from './Rajah'

const STEPS = [
  { emoji: '🌟', title: 'Bienvenue chez Rajah !', text: 'Ici, c’est simple : chaque jour, 3 petites missions pour ton objectif. Elles se cochent toutes seules.' },
  { emoji: '➕', title: 'Note ce que tu manges', text: 'Touche le gros bouton + ou une assiette. Écris-le, dis-le à voix haute, prends une photo ou scanne le code-barres : je calcule tout pour toi.' },
  { emoji: '💧', title: 'Ton eau', text: 'Touche un verre chaque fois que tu bois. Facile !' },
  { emoji: '🌷', title: 'Ton jardin fleurit', text: 'Chaque bonne habitude fait pousser une fleur. Pas de privation ici : on récompense ce qui te fait du bien.' },
  { emoji: '🐈', title: 'Je suis là pour toi', text: 'Dans l’onglet Rajah, pose-moi tes questions, demande des menus ou une recette avec ce qu’il y a dans ton frigo. L’onglet Santé garde tes ressentis et ton cycle.' },
]

export function Tour() {
  const { update, data } = useApp()
  const [i, setI] = useState(0)
  const s = STEPS[i]
  const last = i === STEPS.length - 1
  const done = () => update((d) => (d.tourDone = true))
  return (
    <div className="celebrate" style={{ zIndex: 90 }}>
      <div className="box stack" style={{ alignItems: 'center', gap: 12 }} key={i}>
        <Rajah mood={last ? 'love' : 'happy'} size={96} coat={data?.settings.rajahCoat} />
        <span style={{ fontSize: 40 }}>{s.emoji}</span>
        <div className="h2 center">{s.title}</div>
        <div className="muted center">{s.text}</div>
        <div className="row" style={{ gap: 6 }}>{STEPS.map((_, k) => <span key={k} style={{ width: k === i ? 18 : 7, height: 7, borderRadius: 9, background: k === i ? 'var(--accent)' : 'var(--line, #e5ddd0)', transition: 'width .3s' }} />)}</div>
        <button className="btn block" onClick={() => (last ? done() : setI(i + 1))}>{last ? 'C’est parti ! 🐾' : 'Suivant'}</button>
        {!last && <button className="link small" onClick={done}>Passer</button>}
      </div>
    </div>
  )
}
