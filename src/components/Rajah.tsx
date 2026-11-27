// Rajah, le chat compagnon de l'application 🐾
export type RajahMood = 'idle' | 'happy' | 'sleep' | 'love' | 'proud'

export const COATS: Record<string, { label: string; fur: string; dark: string; belly: string; stripes: boolean }> = {
  roux: { label: 'Roux tigré', fur: '#E9A86A', dark: '#C97C3F', belly: '#FBE7CF', stripes: true },
  gris: { label: 'Gris', fur: '#A9A8AE', dark: '#7D7C83', belly: '#E9E8EC', stripes: false },
  noir: { label: 'Noir', fur: '#3B3838', dark: '#252323', belly: '#5A5555', stripes: false },
  blanc: { label: 'Blanc', fur: '#F7F3EE', dark: '#D9D1C6', belly: '#FFFFFF', stripes: false },
  tigre: { label: 'Tigré brun', fur: '#B39274', dark: '#7E624A', belly: '#EADBC8', stripes: true },
  creme: { label: 'Crème', fur: '#EFD9B8', dark: '#D3B78F', belly: '#FBF1E2', stripes: false },
}

export function Rajah({ mood = 'idle', size = 96, coat = 'roux' }: { mood?: RajahMood; size?: number; coat?: string }) {
  const c = COATS[coat] ?? COATS.roux
  const eyeColor = coat === 'noir' ? '#E8C547' : '#3A2F28'
  const eyes = () => {
    if (mood === 'sleep')
      return (
        <g stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M44 56 q5 4 10 0" />
          <path d="M66 56 q5 4 10 0" />
        </g>
      )
    if (mood === 'happy' || mood === 'proud')
      return (
        <g stroke={eyeColor} strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M44 57 q5 -6 10 0" />
          <path d="M66 57 q5 -6 10 0" />
        </g>
      )
    if (mood === 'love')
      return (
        <g fill="#E07A8A">
          <path d="M49 60 l-5 -5 a3 3 0 0 1 5 -3.5 a3 3 0 0 1 5 3.5 z" />
          <path d="M71 60 l-5 -5 a3 3 0 0 1 5 -3.5 a3 3 0 0 1 5 3.5 z" />
        </g>
      )
    return (
      <g style={{ transformOrigin: '60px 56px', animation: 'blink 5s infinite' }}>
        <ellipse cx="49" cy="56" rx="4.2" ry="5.2" fill={eyeColor} />
        <ellipse cx="71" cy="56" rx="4.2" ry="5.2" fill={eyeColor} />
        <circle cx="50.4" cy="54.2" r="1.4" fill="#fff" />
        <circle cx="72.4" cy="54.2" r="1.4" fill="#fff" />
      </g>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="Rajah le chat" style={{ overflow: 'visible' }}>
      {/* ombre */}
      <ellipse cx="60" cy="112" rx="32" ry="5" fill="rgba(80,60,40,.12)" />
      {/* queue */}
      <g style={{ transformOrigin: '84px 100px', animation: mood === 'sleep' ? undefined : 'tail 2.4s ease-in-out infinite' }}>
        <path d="M84 100 C108 98 110 74 98 66" stroke={c.fur} strokeWidth="9" strokeLinecap="round" fill="none" />
        {c.stripes && <path d="M103 78 l-7 3 M106 88 l-8 1" stroke={c.dark} strokeWidth="3" strokeLinecap="round" />}
      </g>
      <g style={{ transformOrigin: '60px 110px', animation: 'breathe 3.2s ease-in-out infinite' }}>
        {/* corps */}
        <path d="M34 108 C30 84 38 70 60 70 C82 70 90 84 86 108 Z" fill={c.fur} />
        <path d="M46 108 C45 92 50 82 60 82 C70 82 75 92 74 108 Z" fill={c.belly} />
        {c.stripes && (
          <g stroke={c.dark} strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M36 88 q4 2 7 0" />
            <path d="M35 97 q4 2 8 0" />
            <path d="M84 88 q-4 2 -7 0" />
            <path d="M85 97 q-4 2 -8 0" />
          </g>
        )}
        {/* pattes */}
        <ellipse cx="50" cy="108" rx="7" ry="4.5" fill={c.belly} />
        <ellipse cx="70" cy="108" rx="7" ry="4.5" fill={c.belly} />
        {/* oreilles */}
        <path d="M33 46 L36 18 L56 34 Z" fill={c.fur} />
        <path d="M87 46 L84 18 L64 34 Z" fill={c.fur} />
        <path d="M38 38 L39.5 25 L49 33 Z" fill="#F4B9B2" />
        <path d="M82 38 L80.5 25 L71 33 Z" fill="#F4B9B2" />
        {/* tête */}
        <ellipse cx="60" cy="56" rx="30" ry="26" fill={c.fur} />
        {c.stripes && (
          <g stroke={c.dark} strokeWidth="3" strokeLinecap="round">
            <path d="M60 31 v8" />
            <path d="M52 32 l2 7" />
            <path d="M68 32 l-2 7" />
          </g>
        )}
        <ellipse cx="60" cy="68" rx="15" ry="10" fill={c.belly} />
        {/* joues */}
        <ellipse cx="40" cy="66" rx="5" ry="3.2" fill="#F4A9A0" opacity=".55" />
        <ellipse cx="80" cy="66" rx="5" ry="3.2" fill="#F4A9A0" opacity=".55" />
        {eyes()}
        {/* nez et bouche */}
        <path d="M57 63 h6 l-3 3.4 z" fill="#E58E8A" />
        <path d="M60 66.5 q-3 4 -6 1.5 M60 66.5 q3 4 6 1.5" stroke="#5B4636" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {(mood === 'happy' || mood === 'proud' || mood === 'love') && <path d="M56 70 q4 5 8 0 z" fill="#E58E8A" />}
        {/* moustaches */}
        <g stroke={coat === 'noir' ? '#9a948c' : '#7a6656'} strokeWidth="1.2" strokeLinecap="round" opacity=".7">
          <path d="M44 66 l-16 -3 M44 69 l-15 2" />
          <path d="M76 66 l16 -3 M76 69 l15 2" />
        </g>
        {/* collier */}
        <path d="M42 79 q18 8 36 0" stroke="#B4A3D6" strokeWidth="4" fill="none" strokeLinecap="round" />
        <circle cx="60" cy="84" r="3.6" fill="#F2D27C" stroke="#d1ae4f" strokeWidth="1" />
        {mood === 'proud' && <path d="M48 22 l4 -10 l8 7 l8 -7 l4 10 z" fill="#F2D27C" stroke="#d1ae4f" strokeWidth="1" />}
      </g>
      {mood === 'sleep' && (
        <g fill="#8b7fa8" fontWeight="800" fontFamily="ui-rounded, sans-serif">
          <text x="90" y="34" fontSize="12" style={{ animation: 'fadeUp 2s infinite' }}>z</text>
          <text x="98" y="22" fontSize="16" style={{ animation: 'fadeUp 2s .6s infinite' }}>Z</text>
        </g>
      )}
    </svg>
  )
}

export function RajahSays({ text, mood = 'happy', coat, size = 64 }: { text: string; mood?: RajahMood; coat?: string; size?: number }) {
  return (
    <div className="row" style={{ alignItems: 'flex-end', gap: 12 }}>
      <div style={{ flex: 'none' }}>
        <Rajah mood={mood} size={size} coat={coat} />
      </div>
      <div className="bubble grow" style={{ marginBottom: 8 }}>
        {text}
      </div>
    </div>
  )
}

/** Puick, le chat noir amoureux de Rajah : toujours fidèle, toujours à côté */
export function Puick({ mood = 'love', size = 80, heart = true }: { mood?: RajahMood; size?: number; heart?: boolean }) {
  return (
    <div style={{ position: 'relative', display: 'inline-block' }} aria-label="Puick, le chat noir">
      <Rajah mood={mood} size={size} coat="noir" />
      {heart && <span style={{ position: 'absolute', right: -size * 0.12, top: -size * 0.05, fontSize: size * 0.24, animation: 'float 2.6s ease-in-out infinite' }}>🖤</span>}
    </div>
  )
}

/** Rajah et Puick côte à côte */
export function Duo({ size = 96, mood = 'happy', coat }: { size?: number; mood?: RajahMood; coat?: string }) {
  return (
    <div className="row" style={{ alignItems: 'flex-end', gap: 0, justifyContent: 'center' }}>
      <Rajah mood={mood} size={size} coat={coat} />
      <span style={{ fontSize: size * 0.22, margin: `0 -${size * 0.04}px ${size * 0.5}px`, animation: 'float 2.4s ease-in-out infinite' }}>❤️</span>
      <Puick size={size * 0.9} heart={false} mood={mood === 'sleep' ? 'sleep' : 'love'} />
    </div>
  )
}
