import { createPortal } from 'react-dom'
import { useEffect, useState, type ReactNode } from 'react'

export function Ring({ value, max, size = 76, stroke = 9, color = 'var(--accent)', track = 'var(--sand)', children }: {
  value: number; max: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode
}) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const t = requestAnimationFrame(() => setV(value))
    return () => cancelAnimationFrame(t)
  }, [value])
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = max > 0 ? Math.min(1, v / max) : 0
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.9,.3,1)' }} />
        {max > 0 && v / max > 1 && (
          <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" opacity=".45"
            strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, v / max - 1))} />
        )}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  )
}

/** Anneaux concentriques façon Apple Santé */
export function MultiRing({ rings, size = 150 }: { rings: { value: number; max: number; color: string }[]; size?: number }) {
  const stroke = 13
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      {rings.map((r, i) => {
        const s = size - i * (stroke + 4) * 2
        return (
          <div key={i} style={{ position: 'absolute', left: (size - s) / 2, top: (size - s) / 2 }}>
            <Ring value={r.value} max={r.max} size={s} stroke={stroke} color={r.color} track={r.color + '30'} />
          </div>
        )
      })}
    </div>
  )
}

export function Bar({ value, max, color = 'var(--accent)', height = 10, limit }: { value: number; max: number; color?: string; height?: number; limit?: boolean }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const over = limit && value > max
  return (
    <div className="progress" style={{ height }}>
      <div style={{ width: `${pct}%`, background: over ? 'var(--peach)' : color }} />
    </div>
  )
}

export function Sheet({ open, onClose, title, children, full }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; full?: boolean }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])
  if (!open) return null
  // rendu dans <body> : la feuille passe toujours au-dessus de la barre d'onglets
  return createPortal(
    <div className="overlay" onClick={onClose}>
      <div className={`sheet ${full ? 'full' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="grabber" />
        {title !== undefined && (
          <div className="sheet-head">
            <div className="h2">{title}</div>
            <button className="icon-btn" onClick={onClose} aria-label="Fermer">✕</button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return <button className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} role="switch" aria-checked={on} aria-label={label} />
}

export function SettingRow({ title, desc, on, onChange, emoji }: { title: string; desc?: string; on: boolean; onChange: (v: boolean) => void; emoji?: string }) {
  return (
    <div className="list-row">
      {emoji && <span style={{ fontSize: 22 }}>{emoji}</span>}
      <div className="grow">
        <div className="bold">{title}</div>
        {desc && <div className="small muted">{desc}</div>}
      </div>
      <Switch on={on} onChange={onChange} label={title} />
    </div>
  )
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Chips({ options, value, onChange, multi = true }: { options: { id: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; multi?: boolean }) {
  return (
    <div className="chips">
      {options.map((o) => {
        const on = value.includes(o.id)
        return (
          <button key={o.id} className={`chip ${on ? 'on' : ''}`}
            onClick={() => onChange(multi ? (on ? value.filter((x) => x !== o.id) : [...value, o.id]) : [o.id])}>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

const scaleColor = (i: number, max: number, inverse?: boolean) => {
  const t = i / max
  const good = inverse ? 1 - t : t
  return good > 0.66 ? 'var(--sage)' : good > 0.33 ? 'var(--sun)' : 'var(--rose)'
}

/** Échelle de 0 à 10 ; inverse = une valeur élevée est « difficile » (douleur) */
export function Scale({ value, onChange, max = 10, min = 0, inverse }: { value?: number; onChange: (v: number | undefined) => void; max?: number; min?: number; inverse?: boolean }) {
  return (
    <div className="scale">
      {Array.from({ length: max - min + 1 }, (_, k) => k + min).map((i) => (
        <button key={i} className={value === i ? 'on' : ''} style={value === i ? { background: scaleColor(i - min, max - min, inverse) } : undefined}
          onClick={() => onChange(value === i ? undefined : i)}>
          {i}
        </button>
      ))}
    </div>
  )
}

export const MOODS = ['😣', '😕', '😐', '🙂', '😄']
export const ENERGY = ['🪫', '😴', '🙂', '⚡', '🚀']

export function EmojiScale({ value, onChange, emojis, labels }: { value?: number; onChange: (v: number) => void; emojis: string[]; labels?: string[] }) {
  return (
    <div className="row" style={{ justifyContent: 'space-between' }}>
      {emojis.map((e, i) => (
        <button key={i} onClick={() => onChange(i + 1)} className="pressable"
          style={{ fontSize: 30, width: 54, height: 54, borderRadius: 18, background: value === i + 1 ? 'var(--accent-l)' : 'transparent',
            transform: value === i + 1 ? 'scale(1.12)' : undefined, transition: 'all .2s', filter: value && value !== i + 1 ? 'grayscale(.6)' : undefined }}
          aria-label={labels?.[i] ?? String(i + 1)}>
          {e}
        </button>
      ))}
    </div>
  )
}

/** Courbe interactive simple (toucher pour lire une valeur) */
export function LineChart({ points, color = 'var(--accent)', height = 150, unit = '', goal, bars }: {
  points: { label: string; value?: number }[]; color?: string; height?: number; unit?: string; goal?: number; bars?: boolean
}) {
  const [sel, setSel] = useState<number | null>(null)
  const W = 320
  const H = height
  const pad = { l: 6, r: 6, t: 14, b: 20 }
  const vals = points.map((p) => p.value).filter((v): v is number => v !== undefined)
  if (!vals.length) return <div className="empty small"><span className="e">📈</span>Pas encore de données sur cette période.</div>
  let min = Math.min(...vals, goal ?? Infinity)
  let max = Math.max(...vals, goal ?? -Infinity)
  if (bars) min = 0
  if (max === min) {
    max += 1
    min -= bars ? 0 : 1
  }
  const span = max - min
  min -= bars ? 0 : span * 0.15
  max += span * 0.15
  const x = (i: number) => pad.l + (points.length === 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (points.length - 1))
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b)
  const defined = points.map((p, i) => ({ ...p, i })).filter((p) => p.value !== undefined)
  const path = defined.map((p, k) => `${k ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(p.value!).toFixed(1)}`).join(' ')
  const area = defined.length > 1 ? `${path} L${x(defined.at(-1)!.i)},${H - pad.b} L${x(defined[0].i)},${H - pad.b} Z` : ''
  const step = Math.ceil(points.length / 6)
  const bw = Math.max(3, ((W - pad.l - pad.r) / points.length) * 0.6)
  const active = sel ?? defined.at(-1)!.i
  const id = `g${Math.random().toString(36).slice(2, 7)}`
  return (
    <div>
      <div className="row between small" style={{ marginBottom: 4 }}>
        <span className="muted">{points[active].label}</span>
        <span className="bold">{points[active].value !== undefined ? `${Math.round(points[active].value! * 10) / 10} ${unit}` : '—'}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ touchAction: 'none', display: 'block' }}
        onPointerMove={(e) => {
          const rect = (e.currentTarget as SVGElement).getBoundingClientRect()
          const px = ((e.clientX - rect.left) / rect.width) * W
          let best = 0, bd = Infinity
          points.forEach((_, i) => {
            const d = Math.abs(x(i) - px)
            if (d < bd) { bd = d; best = i }
          })
          setSel(best)
        }}
        onPointerLeave={() => setSel(null)}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity=".28" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {goal !== undefined && (
          <g>
            <line x1={pad.l} x2={W - pad.r} y1={y(goal)} y2={y(goal)} stroke="var(--ink-3)" strokeDasharray="4 4" strokeWidth="1" />
            <text x={W - pad.r} y={y(goal) - 4} textAnchor="end" fontSize="10" fill="var(--ink-3)">repère</text>
          </g>
        )}
        {bars
          ? points.map((p, i) =>
              p.value !== undefined ? (
                <rect key={i} x={x(i) - bw / 2} y={y(p.value)} width={bw} height={H - pad.b - y(p.value)} rx={Math.min(4, bw / 2)}
                  fill={color} opacity={active === i ? 1 : 0.55} />
              ) : null,
            )
          : (
            <>
              {area && <path d={area} fill={`url(#${id})`} />}
              <path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              {defined.length < 40 && defined.map((p) => <circle key={p.i} cx={x(p.i)} cy={y(p.value!)} r={active === p.i ? 5 : 3} fill="#fff" stroke={color} strokeWidth="2.5" />)}
            </>
          )}
        <line x1={x(active)} x2={x(active)} y1={pad.t} y2={H - pad.b} stroke={color} strokeOpacity=".25" strokeWidth="1" />
        {points.map((p, i) => (i % step === 0 || i === points.length - 1) && (
          <text key={i} x={x(i)} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--ink-3)">{p.label}</text>
        ))}
      </svg>
    </div>
  )
}

export function QualityPill({ q }: { q: 'reelle' | 'estimee' | 'na' }) {
  if (q === 'reelle') return <span className="pill real">● réelle</span>
  if (q === 'estimee') return <span className="pill est">◐ estimée</span>
  return <span className="pill na">○ indisponible</span>
}

export function ApiPill({ label = 'IA en ligne' }: { label?: string }) {
  return <span className="pill api">✦ {label}</span>
}
