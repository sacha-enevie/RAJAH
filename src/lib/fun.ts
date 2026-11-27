// Les blagues de la famille : elles surgissent de temps en temps, jamais à chaque fois (effet surprise).
// Règle : on rit des situations, jamais de ce qu'on mange ni du corps.
import { dayOfYear } from './dates'
import type { ProfileId } from './types'

export type FunMoment = 'water' | 'missions' | 'sleep' | 'morning' | 'transit' | 'cheer' | 'empty' | 'coach' | 'stress' | 'levelup'

const LINES: Record<FunMoment, string[]> = {
  water: ['Y a pas wuesshhh, l’objectif d’eau est atteint ! 💧', 'Ce filsssss ! Toute cette eau, Rajah en a les moustaches qui frisent. 💧'],
  missions: ['Ce filsssss ! Toutes les missions du jour, d’un coup. 🌟', 'Y a pas wuesshhh, journée parfaite. 🌟'],
  sleep: ['Ne patarde pas trop à dormir ce soir. Oui, « patarder » est un vrai verbe chez nous. 😴', 'Allez, on ne patarde pas : au lit ! 🌙'],
  morning: ['Alors, on a bien dormi ou on a encore patardé ? ☀️'],
  transit: ['Le cacaaaaa 💩 ! Bon, c’est noté, et c’est important pour ton confort.', 'Le cacaaaaa est dans le journal. Ton médecin te remerciera. 💩'],
  cheer: ['Va voir ta mère loooo, elle t’a envoyé un petit mot ! 💌'],
  empty: ['Pas encore de repas noté ? Y a pas wuesshhh, on s’y met ! 😼'],
  coach: ['Et le stress, les excuses et les journées sans eau ? Ça dégage ! 😼', 'Allez, on ne patarde pas : un petit verre d’eau et on y va. 💧'],
  stress: ['Le stress ? Ça dégage ! Respire avec moi, trois fois. 🐾'],
  levelup: ['Ce filsssss ! Un niveau de plus. 🏆'],
}

/** Petit hasard stable sur l'heure : la blague ne clignote pas d'un écran à l'autre */
const roll = (salt: number) => {
  const d = new Date()
  const x = Math.sin((dayOfYear(d) * 24 + d.getHours()) * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/** Une blague de famille, parfois (environ une fois sur quatre) */
export function funLine(moment: FunMoment, who?: ProfileId, chance = 0.25, salt = 0): string | undefined {
  if (moment === 'cheer' && who === 'laurence') return undefined // « va voir ta mère » ne marche que pour les enfants 😄
  const r = roll(salt + moment.length * 7)
  if (r > chance) return undefined
  const list = LINES[moment]
  return list[Math.floor((r / chance) * list.length) % list.length]
}

/** Ajoute (parfois) une blague à la fin d'un message */
export const withFun = (text: string, moment: FunMoment, who?: ProfileId, chance = 0.25) => {
  const f = funLine(moment, who, chance, text.length)
  return f ? `${text}\n\n${f}` : text
}
