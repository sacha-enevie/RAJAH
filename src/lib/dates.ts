export const pad = (n: number) => String(n).padStart(2, '0')
export const dkey = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
export const lastDays = (n: number, end = new Date()) => Array.from({ length: n }, (_, i) => dkey(addDays(end, i - n + 1)))
export const daysBetween = (a: string, b: string) => Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86400000)

/** Lundi de la semaine (clé) */
export const weekKey = (d = new Date()) => {
  const x = new Date(d)
  const day = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - day)
  return dkey(x)
}
export const weekDays = (d = new Date()) => {
  const start = parseKey(weekKey(d))
  return Array.from({ length: 7 }, (_, i) => dkey(addDays(start, i)))
}

export const frDate = (k: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  parseKey(k).toLocaleDateString('fr-FR', opts)

export const dayOfYear = (d = new Date()) => Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000)

export const greeting = (d = new Date()) => {
  const h = d.getHours()
  if (h < 5) return 'Douce nuit'
  if (h < 12) return 'Bonjour'
  if (h < 18) return 'Bel après-midi'
  return 'Bonsoir'
}
