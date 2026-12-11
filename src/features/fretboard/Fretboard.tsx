import { useEffect, useRef } from 'react'
import { openStringName, positionText, STRINGS } from '../../core/music'
import type { NoteEvent, StringNumber } from '../../core/types'
import './fretboard.css'

const FRETS = 5
const NUT_X = 170
const END_X = 940
const TOP_Y = 56
const STRING_GAP = 38
const NECK_TOP = TOP_Y - 26
const NECK_HEIGHT = STRING_GAP * 5 + 52
const OPEN_X = NUT_X - 38
const VIBRATION = [0, 4.5, -3.8, 3.1, -2.5, 1.9, -1.4, 0.9, -0.5, 0]

/** Posición x de cada traste (alambre), con la proporción real de una guitarra. */
function fretWireX(fret: number): number {
  const ratio = (1 - 2 ** (-fret / 12)) / (1 - 2 ** (-FRETS / 12))
  return NUT_X + (END_X - NUT_X) * ratio
}

function stringY(string: StringNumber): number {
  return TOP_Y + (string - 1) * STRING_GAP
}

/** Centro donde se pisa una nota: entre dos trastes, o junto a la cejuela si es al aire. */
function notePoint(event: Pick<NoteEvent, 'string' | 'fret'>): { x: number; y: number } {
  const x = event.fret === 0 ? OPEN_X : (fretWireX(event.fret - 1) + fretWireX(event.fret)) / 2
  return { x, y: stringY(event.string) }
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface FretboardProps {
  current: NoteEvent
  next?: NoteEvent
  /** Cambia en cada nota tocada; -1 cuando todavía no suena nada. */
  pulseKey: number
  playing: boolean
  /** Segundos que dura la nota actual, para la cuenta regresiva de la siguiente. */
  noteSeconds: number
}

export function Fretboard({ current, next, pulseKey, playing, noteSeconds }: FretboardProps) {
  const vibrationRef = useRef<SVGAnimateElement>(null)
  const point = notePoint(current)
  const nextPoint = next ? notePoint(next) : undefined
  const inlayY = (stringY(3) + stringY(4)) / 2
  const label = `Diapasón. Nota actual: ${positionText(current)}.`

  // La cuerda pulsada vibra desde el traste pisado (o la cejuela) hasta el final del mástil.
  const vibrationStart = current.fret === 0 ? NUT_X : fretWireX(current.fret)
  const y = stringY(current.string)
  const middle = (vibrationStart + END_X) / 2
  const vibrationPath = (amplitude: number) => `M ${vibrationStart} ${y} Q ${middle} ${y + amplitude * 2} ${END_X} ${y}`

  useEffect(() => {
    if (pulseKey >= 0 && !prefersReducedMotion()) vibrationRef.current?.beginElement()
  }, [pulseKey])

  const fretSpace =
    current.fret === 0
      ? { x: NUT_X - 62, width: 50 }
      : { x: fretWireX(current.fret - 1), width: fretWireX(current.fret) - fretWireX(current.fret - 1) }

  const moves = nextPoint && (nextPoint.x !== point.x || nextPoint.y !== point.y)

  return (
    <figure className="fretboard">
      <svg viewBox="0 0 960 300" role="img" aria-label={label}>
        <defs>
          <linearGradient id="fb-wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e8dbc2" />
            <stop offset="0.5" stopColor="#ddc9a7" />
            <stop offset="1" stopColor="#d4bd98" />
          </linearGradient>
          <pattern id="fb-grain" width="160" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 3 C40 1 80 6 160 3 M0 9 C50 11 110 7 160 9" stroke="#000" strokeOpacity="0.16" fill="none" />
          </pattern>
          <linearGradient id="fb-fret" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#899294" />
            <stop offset="0.45" stopColor="#fffdf7" />
            <stop offset="1" stopColor="#879194" />
          </linearGradient>
          <linearGradient id="fb-nut" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#d8ccb0" />
            <stop offset="0.5" stopColor="#fbf5e6" />
            <stop offset="1" stopColor="#cbbd9e" />
          </linearGradient>
          <radialGradient id="fb-pearl" cx="0.35" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.6" stopColor="#d9e2e6" />
            <stop offset="1" stopColor="#a9b6bd" />
          </radialGradient>
          <radialGradient id="fb-dot" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#8ca5b0" />
            <stop offset="0.55" stopColor="#426f86" />
            <stop offset="1" stopColor="#294e64" />
          </radialGradient>
          <linearGradient id="fb-space" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b65e43" stopOpacity="0" />
            <stop offset="0.5" stopColor="#b65e43" stopOpacity="0.2" />
            <stop offset="1" stopColor="#b65e43" stopOpacity="0" />
          </linearGradient>
          <filter id="fb-glow" x="-1" y="-1" width="3" height="3">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="fb-shadow" x="-0.05" y="-0.2" width="1.1" height="1.5">
            <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#263640" floodOpacity="0.24" />
          </filter>
        </defs>

        {/* Mástil */}
        <g filter="url(#fb-shadow)">
          <rect x={NUT_X} y={NECK_TOP} width={END_X - NUT_X + 20} height={NECK_HEIGHT} rx={4} fill="url(#fb-wood)" />
        </g>
        <rect x={NUT_X} y={NECK_TOP} width={END_X - NUT_X + 20} height={NECK_HEIGHT} fill="url(#fb-grain)" />
        <rect x={NUT_X} y={NECK_TOP} width={END_X - NUT_X + 20} height={3} fill="#000" opacity={0.35} />

        {/* Casilla donde se pisa la nota actual */}
        <rect
          className="fb-space"
          x={fretSpace.x}
          y={NECK_TOP}
          width={fretSpace.width}
          height={NECK_HEIGHT}
          fill="url(#fb-space)"
        />

        {[3, 5].map((fret) => (
          <circle
            key={fret}
            cx={(fretWireX(fret - 1) + fretWireX(fret)) / 2}
            cy={inlayY}
            r={8}
            fill="url(#fb-pearl)"
            opacity={0.85}
          />
        ))}

        <rect x={NUT_X - 10} y={NECK_TOP} width={12} height={NECK_HEIGHT} rx={2} fill="url(#fb-nut)" />
        {Array.from({ length: FRETS }, (_, i) => i + 1).map((fret) => (
          <g key={fret}>
            <rect x={fretWireX(fret) - 2.5} y={NECK_TOP} width={5} height={NECK_HEIGHT} rx={2} fill="url(#fb-fret)" />
            <text className="fb-fret-number" x={(fretWireX(fret - 1) + fretWireX(fret)) / 2} y={292}>
              {fret}
            </text>
          </g>
        ))}

        {STRINGS.map((string) => {
          const active = string === current.string
          return (
            <g key={string}>
              <text className={active ? 'fb-string-label is-active' : 'fb-string-label'} x={10} y={stringY(string) + 5}>
                {string} {openStringName(string)}
              </text>
              <line
                x1={NUT_X - 48}
                x2={END_X + 20}
                y1={stringY(string) + 1.5}
                y2={stringY(string) + 1.5}
                stroke="#000"
                strokeOpacity={0.35}
                strokeWidth={1.4 + (string - 1) * 0.5}
              />
              <line
                x1={NUT_X - 48}
                x2={END_X + 20}
                y1={stringY(string)}
                y2={stringY(string)}
                stroke={string >= 4 ? '#8f7252' : '#68747b'}
                strokeWidth={1.2 + (string - 1) * 0.5}
              />
            </g>
          )
        })}

        {/* Cuerda que vibra al sonar */}
        <path className="fb-vibration" d={vibrationPath(0)} strokeWidth={1.6 + (current.string - 1) * 0.5}>
          <animate
            ref={vibrationRef}
            attributeName="d"
            dur="0.9s"
            begin="indefinite"
            fill="freeze"
            values={VIBRATION.map(vibrationPath).join(';')}
          />
        </path>

        {/* Camino de la mano hacia la siguiente nota */}
        {moves && nextPoint && (
          <path
            className="fb-path"
            d={`M ${point.x} ${point.y} Q ${(point.x + nextPoint.x) / 2} ${Math.min(point.y, nextPoint.y) - 34} ${nextPoint.x} ${nextPoint.y}`}
          />
        )}

        {nextPoint && next && (
          <g className="fb-next" transform={`translate(${nextPoint.x} ${nextPoint.y})`}>
            <circle className="fb-next-ring" r={16} />
            {playing && (
              <circle
                key={pulseKey}
                className="fb-next-countdown"
                r={20}
                pathLength={100}
                style={{ animationDuration: `${noteSeconds}s` }}
              />
            )}
            <text y={5}>{next.fret === 0 ? '0' : next.finger}</text>
          </g>
        )}

        <g className="fb-marker" style={{ transform: `translate(${point.x}px, ${point.y}px)` }}>
          <circle className="fb-glow" r={22} filter="url(#fb-glow)" />
          <circle key={pulseKey} className="fb-pulse" r={18} />
          <circle className={current.fret === 0 ? 'fb-dot is-open' : 'fb-dot'} r={18} />
          {current.fret !== 0 && <ellipse cx={-6} cy={-7} rx={6} ry={3.5} fill="#fff" opacity={0.45} />}
          <text y={6}>{current.fret === 0 ? '0' : current.finger}</text>
        </g>
      </svg>
      <figcaption className="fb-legend">
        <span className="fb-legend-now">● Nota actual (el número es el dedo; 0 = al aire)</span>
        <span className="fb-legend-next">◌ Siguiente nota</span>
      </figcaption>
    </figure>
  )
}

