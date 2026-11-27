import { useMemo, useState } from 'react'
import { QUIZ } from '../data/content'
import { useApp, XP } from '../store'
import { useNav } from '../nav'
import { Rajah } from './Rajah'
import { Sheet } from './ui'
import { fireConfetti } from '../lib/fx'

export function QuizSheet() {
  const { data, update, award, updateDay } = useApp()
  const { quiz, set } = useNav()
  const qi = useMemo(() => {
    const seen = new Set(data!.quizStats.seen)
    const pool = QUIZ.map((_, i) => i).filter((i) => !seen.has(i))
    const list = pool.length ? pool : QUIZ.map((_, i) => i)
    return list[Math.floor(Math.random() * list.length)]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz])
  const q = QUIZ[qi]
  const [choice, setChoice] = useState<number | null>(null)
  const close = () => {
    set({ quiz: false })
    setChoice(null)
  }
  const answer = (i: number) => {
    if (choice !== null) return
    setChoice(i)
    const right = i === q.answer
    update((d) => {
      d.quizStats.answered++
      if (right) d.quizStats.correct++
      if (!d.quizStats.seen.includes(qi)) d.quizStats.seen.push(qi)
    })
    updateDay((d) => (d.quizDone = true))
    award(`quiz-${qi}`, right ? XP.quizRight : XP.quizTry)
    if (right) fireConfetti()
  }
  return (
    <Sheet open={!!quiz} onClose={close} title="Quiz de Rajah 🧠">
      <div className="stack" style={{ gap: 14 }}>
        <div className="card tint h3" style={{ fontSize: 18 }}>{q.q}</div>
        {q.options.map((o, i) => {
          const state = choice === null ? '' : i === q.answer ? 'right' : i === choice ? 'wrong' : ''
          return (
            <button key={i} className="card pressable" onClick={() => answer(i)}
              style={{ textAlign: 'left', fontWeight: 700, boxShadow: 'none', border: '2px solid ' + (state === 'right' ? 'var(--sage)' : state === 'wrong' ? 'var(--rose)' : 'var(--line)'),
                background: state === 'right' ? 'var(--sage-l)' : state === 'wrong' ? 'var(--rose-l)' : '#fff' }}>
              {state === 'right' ? '✅ ' : state === 'wrong' ? '❌ ' : ''}{o}
            </button>
          )
        })}
        {choice !== null && (
          <div className="stack" style={{ animation: 'fadeUp .3s both' }}>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <Rajah mood={choice === q.answer ? 'happy' : 'idle'} size={64} coat={data!.settings.rajahCoat} />
              <div className="bubble grow small">{choice === q.answer ? 'Bravo ! ' : 'Presque ! '}{q.explain}</div>
            </div>
            <div className="row">
              <button className="btn soft grow" onClick={() => { setChoice(null); set({ quiz: false }); setTimeout(() => set({ quiz: true }), 50) }}>Une autre</button>
              <button className="btn grow" onClick={close}>Terminer</button>
            </div>
          </div>
        )}
        <div className="tiny faint center">{data!.quizStats.correct} bonnes réponses au total</div>
      </div>
    </Sheet>
  )
}
