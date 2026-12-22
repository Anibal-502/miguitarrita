import type React from 'react'

/** Ilustraciones de la portada. Todas son decorativas: el texto de cada sección dice lo mismo. */

export interface FretSpot {
  string: number
  fret: number
  finger: number
}

const STRING_Y = (string: number) => 16 + (string - 1) * 18
const FRET_X = (fret: number) => (fret === 0 ? 22 : 44 + (fret - 0.5) * 66)

/** Diapasón pequeño, de frente: un punto marca cuerda, traste y dedo. */
export function MiniFretboard({ spot, upcoming = [] }: { spot: FretSpot; upcoming?: FretSpot[] }) {
  return (
    <svg className="mini-fret" viewBox="0 0 320 124" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="mf-wood" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1c1c1c" />
          <stop offset="1" stopColor="#0a0a0a" />
        </linearGradient>
      </defs>
      <rect x="44" y="6" width="270" height="110" rx="6" fill="url(#mf-wood)" />
      <rect x="40" y="6" width="6" height="110" rx="2" fill="#f2f2f2" />
      {[1, 2, 3, 4].map((f) => (
        <line key={f} x1={44 + f * 66} x2={44 + f * 66} y1="6" y2="116" stroke="#9a9a9a" strokeWidth="2" />
      ))}
      <circle cx={44 + 2.5 * 66} cy="61" r="4" fill="#f2f2f2" opacity="0.5" />
      {[1, 2, 3, 4, 5, 6].map((s) => (
        <line
          key={s}
          x1="10"
          x2="314"
          y1={STRING_Y(s)}
          y2={STRING_Y(s)}
          stroke="#e6e6e6"
          strokeWidth={0.7 + s * 0.32}
          className={s === spot.string ? 'mini-fret-string is-on' : 'mini-fret-string'}
        />
      ))}
      {upcoming.map((u, i) => (
        <circle key={i} cx={FRET_X(u.fret)} cy={STRING_Y(u.string)} r="7" className="mini-fret-ghost" />
      ))}
      <g className="mini-fret-dot" style={{ transform: `translate(${FRET_X(spot.fret)}px, ${STRING_Y(spot.string)}px)` }}>
        <circle r="15" className="mini-fret-halo" />
        <circle r="10" className={spot.fret === 0 ? 'mini-fret-mark is-open' : 'mini-fret-mark'} />
        <text y="4" textAnchor="middle">
          {spot.fret === 0 ? '○' : spot.finger}
        </text>
      </g>
    </svg>
  )
}

/**
 * Una persona con audífonos toca la guitarra frente a su computadora.
 * Con movimiento suave: la mano rasguea, salen notas y ondas de sonido.
 */
export function GuitarPlayer({ className = '', tracking = false }: { className?: string; tracking?: boolean }) {
  return (
    <svg className={`player ${className}`} viewBox="0 0 440 330" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="gp-wood" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#e5132f" />
          <stop offset="1" stopColor="#7d0a1c" />
        </linearGradient>
        <linearGradient id="gp-sweater" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--brand, #c8102e)" />
          <stop offset="1" stopColor="var(--brand-deep, #8f0b20)" />
        </linearGradient>
        <linearGradient id="gp-skin" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#d9a074" />
          <stop offset="1" stopColor="#b97c52" />
        </linearGradient>
        <linearGradient id="gp-screen" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1f1f1f" />
          <stop offset="1" stopColor="#0a0a0a" />
        </linearGradient>
      </defs>

      <ellipse cx="220" cy="312" rx="190" ry="12" fill="#000" opacity="0.08" />

      {/* Mesa y computadora */}
      <rect x="300" y="236" width="128" height="9" rx="3" fill="#d6d6d6" />
      <rect x="312" y="245" width="7" height="68" rx="2" fill="#c4c4c4" />
      <rect x="410" y="245" width="7" height="68" rx="2" fill="#c4c4c4" />
      <path d="M318 236 L410 236 L402 228 L326 228 Z" fill="#b0b0b0" />
      <rect x="326" y="160" width="76" height="68" rx="6" fill="url(#gp-screen)" />
      <g className="player-screen">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1="332" x2="396" y1={172 + i * 9} y2={172 + i * 9} stroke="#e6e6e6" strokeWidth="0.8" opacity="0.6" />
        ))}
        {[0, 1, 2].map((i) => (
          <line key={i} x1={348 + i * 18} x2={348 + i * 18} y1="168" y2="220" stroke="#9a9a9a" strokeWidth="1" opacity="0.5" />
        ))}
        <circle className="player-screen-dot" cx="0" cy="0" r="4.5" fill="var(--brand-bright, #e5132f)" />
      </g>

      {/* Banco */}
      <rect x="140" y="248" width="96" height="10" rx="4" fill="#2b2b2b" />
      <rect x="150" y="258" width="7" height="54" fill="#1f1f1f" />
      <rect x="219" y="258" width="7" height="54" fill="#1f1f1f" />

      {/* Piernas */}
      <path d="M150 238 C150 262 118 262 104 268 L104 304 L122 304 L126 282 C150 280 182 276 196 252 Z" fill="#1a1a1a" />
      <path d="M188 240 C196 262 214 266 226 270 L226 304 L244 304 L246 266 C236 250 222 236 210 232 Z" fill="#262626" />
      <ellipse cx="112" cy="306" rx="18" ry="6" fill="#0a0a0a" />
      <ellipse cx="236" cy="306" rx="18" ry="6" fill="#0a0a0a" />

      {/* Torso */}
      <path d="M150 128 C162 116 210 114 224 128 C238 150 238 210 232 246 L148 246 C142 210 138 150 150 128 Z" fill="url(#gp-sweater)" />

      {/* Cabeza, pelo y audífonos */}
      <rect x="176" y="104" width="20" height="20" rx="6" fill="url(#gp-skin)" />
      <circle cx="186" cy="82" r="32" fill="url(#gp-skin)" />
      <path d="M155 80 C152 52 172 42 190 44 C210 46 222 60 218 82 C210 66 194 62 178 64 C168 66 160 72 155 80 Z" fill="#2a1d17" />
      <path d="M172 88 q5 4 10 0" stroke="#3b2a20" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M192 88 q5 4 10 0" stroke="#3b2a20" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M180 100 q7 5 14 0" stroke="#7a3f25" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M150 82 C148 40 224 40 222 82" stroke="#1d1714" strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect x="142" y="72" width="16" height="26" rx="7" fill="#1d1714" />
      <rect x="214" y="72" width="16" height="26" rx="7" fill="#1d1714" />
      <rect x="216" y="77" width="6" height="16" rx="3" fill="var(--brand-bright, #e5132f)" />
      <g className="player-waves" fill="none" stroke="var(--brand-bright, #e5132f)" strokeLinecap="round" strokeWidth="2.5">
        <path d="M238 74 q8 11 0 22" />
        <path d="M248 68 q12 17 0 34" />
        <path d="M258 62 q16 23 0 46" />
      </g>

      {/* Guitarra */}
      <g transform="rotate(-16 200 214)">
        <rect x="48" y="206" width="160" height="15" rx="3" fill="#141414" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={74 + i * 22} x2={74 + i * 22} y1="206" y2="221" stroke="#9a9a9a" strokeWidth="1.4" />
        ))}
        <rect x="24" y="201" width="30" height="25" rx="5" fill="#0a0a0a" />
        <ellipse cx="208" cy="213" rx="40" ry="36" fill="url(#gp-wood)" />
        <ellipse cx="262" cy="213" rx="52" ry="46" fill="url(#gp-wood)" />
        <circle cx="228" cy="213" r="13" fill="#0a0a0a" />
        <rect x="276" y="204" width="8" height="19" rx="2" fill="#0a0a0a" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1="34" x2="282" y1={208 + i * 2.2} y2={208 + i * 2.2} stroke="#f5f5f5" strokeWidth="0.6" />
        ))}
      </g>

      {/* Brazo izquierdo: pisa el traste */}
      <path d="M156 136 C128 156 108 176 100 196" stroke="url(#gp-sweater)" strokeWidth="22" fill="none" strokeLinecap="round" />
      <circle cx="98" cy="202" r="11" fill="url(#gp-skin)" />

      {/* Brazo derecho: rasguea */}
      <g className="player-strum">
        <path d="M220 138 C246 160 250 186 232 204" stroke="url(#gp-sweater)" strokeWidth="22" fill="none" strokeLinecap="round" />
        <circle cx="228" cy="208" r="11" fill="url(#gp-skin)" />
      </g>

      <g className="player-notes" fill="var(--brand, #c8102e)" fontSize="22" fontFamily="'Noto Music', 'Segoe UI Symbol', serif">
        <text x="286" y="160">♪</text>
        <text x="270" y="130">♫</text>
        <text x="298" y="106">♪</text>
      </g>

      {tracking && (
        <g className="player-track" fill="none" strokeWidth="3">
          <rect x="70" y="170" width="60" height="56" rx="10" />
          <rect x="204" y="180" width="56" height="54" rx="10" />
        </g>
      )}
    </svg>
  )
}

/** Marca de MiGui: una púa con dos cuerdas. */
export function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="9" fill="var(--brand)" />
      <path d="M16 26c-5-4.2-8.4-9.2-8.4-14 0-2.9 3.6-5 8.4-5s8.4 2.1 8.4 5c0 4.8-3.4 9.8-8.4 14z" fill="#fff" />
      <path d="M12 12.5h8M12 15.8h8" stroke="var(--brand)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

/** Marca de sección como en una partitura: número de pieza y tempo. */
export function Eyebrow({ n, tempo, children }: { n: number; tempo: string; children: React.ReactNode }) {
  return (
    <p className="eyebrow">
      <span className="eyebrow-n" aria-hidden="true">
        No. {n}
      </span>
      <span className="tempo" aria-hidden="true">
        {tempo}
      </span>
      {children}
    </p>
  )
}

/** Posición en el pentagrama (0 = línea de arriba, 8 = línea de abajo, en medios espacios). */
const FLOW = [
  { y: 6, d: 0 },
  { y: 4, d: 0.7 },
  { y: 5, d: 1.4 },
  { y: 2, d: 2.1 },
  { y: 3, d: 2.8 },
  { y: 1, d: 3.5 },
  { y: 4, d: 4.2 },
  { y: 7, d: 4.9 },
]

/** El arte del hero: una persona toca sobre un pentagrama y las notas salen de su guitarra. */
export function HeroScore() {
  return (
    <div className="hero-score" aria-hidden="true">
      <span className="hero-clef">𝄞</span>
      <div className="hero-staff">
        {FLOW.map((note, i) => (
          <span key={i} className="flow-note" style={{ ['--y' as string]: note.y, ['--d' as string]: `${note.d}s` }}>
            <i />
          </span>
        ))}
      </div>
      <div className="hero-spot" />
      <GuitarPlayer className="hero-player" />
      <span className="hero-pick">
        <LogoMark />
      </span>
      <p className="hero-card hero-card-ok">
        <span className="hero-card-icon">✓</span>
        <span>
          <strong>Correcto</strong>
          <small>Dedo 1 en el traste 1</small>
        </span>
      </p>
      <p className="hero-card hero-card-next">
        <span className="hero-card-icon is-brand">♪</span>
        <span>
          <strong>Después: Si</strong>
          <small>Cuerda 2 al aire</small>
          <i className="hero-card-bar" />
        </span>
      </p>
    </div>
  )
}
