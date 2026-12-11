import { useEffect, useRef } from 'react'
import { openStringName, positionText, STRINGS } from '../../core/music'
import type { NoteEvent, StringNumber } from '../../core/types'
import './fretboard.css'

/*
 * Mástil en perspectiva, dibujado como un boceto a tinta: la cejuela queda al fondo y los
 * trastes se acercan hacia la derecha. Una bola baja y presiona el punto exacto de la nota,
 * y el número del traste se marca debajo del mástil.
 */

const FRETS = 6
/** Largo visible del mástil, en trastes: deja aire después del último. */
const LENGTH = FRETS + 0.55

type Point = { x: number; y: number }

// Esquinas del mástil en pantalla: cejuela (u = 0) y extremo cercano (u = 1); v = 0 arriba, v = 1 abajo.
const NUT_TOP: Point = { x: 186, y: 66 }
const NUT_BOTTOM: Point = { x: 172, y: 200 }
const END_TOP: Point = { x: 946, y: 18 }
const END_BOTTOM: Point = { x: 922, y: 250 }

const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

/** Lleva un punto del mástil (u a lo largo, v a lo ancho) a la pantalla. */
function project(u: number, v: number): Point {
  return lerp(lerp(NUT_TOP, END_TOP, u), lerp(NUT_BOTTOM, END_BOTTOM, u), v)
}

const pts = (...points: Point[]) => points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')

/** Posición a lo largo del mástil de cada alambre de traste, con la proporción real de una guitarra. */
function fretU(fret: number): number {
  return (1 - 2 ** (-fret / 12)) / (1 - 2 ** (-LENGTH / 12))
}

/** Las cuerdas no van pegadas al borde del mástil. */
const stringV = (string: StringNumber) => 0.09 + ((string - 1) * 0.82) / 5
const STRING_GAP_V = 0.82 / 5

/** Donde cae el dedo: un poco antes del alambre, como se pisa de verdad. Al aire, antes de la cejuela. */
function pressU(fret: number): number {
  if (fret === 0) return -0.05
  return fretU(fret - 1) + (fretU(fret) - fretU(fret - 1)) * 0.62
}

function notePoint(event: Pick<NoteEvent, 'string' | 'fret'>) {
  const u = pressU(event.fret)
  const v = stringV(event.string)
  const p = project(u, v)
  const below = project(u, v + STRING_GAP_V)
  const radius = Math.max(17, Math.hypot(below.x - p.x, below.y - p.y) * 0.95)
  return { ...p, radius }
}

const INLAYS = [3, 5]
const VIBRATION = [0, 1, -0.82, 0.66, -0.52, 0.4, -0.28, 0.18, -0.08, 0]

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
  const label = `Diapasón. Nota actual: ${positionText(current)}.`

  useEffect(() => {
    if (pulseKey >= 0 && !prefersReducedMotion()) vibrationRef.current?.beginElement()
  }, [pulseKey])

  // La cuerda pulsada vibra desde el dedo (o la cejuela) hasta el final del mástil.
  const v = stringV(current.string)
  const startU = current.fret === 0 ? 0 : fretU(current.fret)
  const vibrationPath = (amplitude: number) => {
    const samples = 28
    let d = ''
    for (let i = 0; i <= samples; i++) {
      const t = i / samples
      const u = startU + (1.02 - startU) * t
      const p = project(u, v + amplitude * 0.035 * Math.sin(Math.PI * t))
      d += `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)} `
    }
    return d
  }

  const cell =
    current.fret > 0
      ? pts(
          project(fretU(current.fret - 1), 0),
          project(fretU(current.fret), 0),
          project(fretU(current.fret), 1),
          project(fretU(current.fret - 1), 1),
        )
      : undefined

  return (
    <figure className="fretboard">
      <svg viewBox="0 0 960 300" role="img" aria-label={label}>
        <defs>
          <filter id="sk-rough" x="-2%" y="-5%" width="104%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="2.4" />
          </filter>
          <pattern id="sk-wood" width="22" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-5)">
            <path d="M1 3 h9 M13 7 h7" className="sk-stroke-faint" />
          </pattern>
          <pattern id="sk-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" className="sk-stroke" />
          </pattern>
          <pattern id="sk-hatch-fine" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
            <line x1="0" y1="0" x2="0" y2="4" className="sk-stroke-faint" />
          </pattern>
          <clipPath id="sk-ball-clip">
            <circle r={point.radius} />
          </clipPath>
        </defs>

        {/* Mástil: canto, diapasón, cejuela, trastes e incrustaciones. Con trazo de boceto. */}
        <g filter="url(#sk-rough)">
          <polygon className="fb-edge" points={pts(project(0, 1), project(1.02, 1), project(1.02, 1.075), project(0, 1.06))} />
          <polygon className="fb-neck" points={pts(project(0, 0), project(1.02, 0), project(1.02, 1), project(0, 1))} />
          <polygon className="fb-grain" points={pts(project(0, 0), project(1.02, 0), project(1.02, 1), project(0, 1))} />

          {cell && <polygon key={`cell-${current.fret}`} className="fb-cell" points={cell} />}

          {INLAYS.filter((fret) => fret <= FRETS).map((fret) => {
            const a = fretU(fret - 1)
            const b = fretU(fret)
            const pad = (b - a) * 0.2
            return (
              <polygon
                key={fret}
                className="fb-inlay"
                points={pts(project(a + pad, 0.3), project(b - pad, 0.24), project(b - pad, 0.76), project(a + pad * 1.6, 0.7))}
              />
            )
          })}

          {Array.from({ length: FRETS }, (_, i) => i + 1).map((fret) => {
            const u = fretU(fret)
            const nudge = 0.0045
            return (
              <g key={fret} className={fret === current.fret ? 'fb-fret is-active' : 'fb-fret'}>
                <line {...xy(project(u - nudge, -0.01), project(u - nudge, 1.01))} />
                <line {...xy(project(u + nudge, -0.01), project(u + nudge, 1.01))} />
              </g>
            )
          })}

          <polygon
            className="fb-nut"
            points={pts(project(-0.012, -0.03), project(0.008, -0.03), project(0.008, 1.03), project(-0.012, 1.03))}
          />
        </g>

        {/* Cuerdas: del clavijero al cuerpo, más gruesas las graves. */}
        {STRINGS.map((string) => {
          const sv = stringV(string)
          const active = string === current.string
          const tag = project(-0.09, sv)
          return (
            <g key={string} className={active ? 'fb-string is-active' : 'fb-string'}>
              <line {...xy(project(-0.07, sv), project(1.02, sv))} strokeWidth={0.9 + (string - 1) * 0.42} />
              <text x={tag.x} y={tag.y + 5} className="fb-string-label">
                {string} {openStringName(string)}
              </text>
            </g>
          )
        })}

        {/* Cuerda que vibra al sonar */}
        <path className="fb-vibration" d={vibrationPath(0)} strokeWidth={2 + (current.string - 1) * 0.5}>
          <animate
            ref={vibrationRef}
            attributeName="d"
            dur="0.9s"
            begin="indefinite"
            fill="freeze"
            values={VIBRATION.map(vibrationPath).join(';')}
          />
        </path>

        {/* Números de traste debajo del mástil; el que se pisa queda marcado. */}
        {Array.from({ length: FRETS }, (_, i) => i + 1).map((fret) => {
          const p = project((fretU(fret - 1) + fretU(fret)) / 2, 1.22)
          const active = fret === current.fret
          return (
            <g key={fret} className={active ? 'fb-fret-number is-active' : 'fb-fret-number'} transform={`translate(${p.x} ${p.y})`}>
              {active && <circle key={pulseKey} r={15} />}
              <text y={6}>{fret}</text>
            </g>
          )
        })}

        {/* La siguiente nota: un círculo punteado que se completa mientras suena la actual. */}
        {nextPoint && next && (nextPoint.x !== point.x || nextPoint.y !== point.y) && (
          <g className="fb-next" transform={`translate(${nextPoint.x} ${nextPoint.y})`}>
            <circle className="fb-next-ring" r={nextPoint.radius} />
            {playing && (
              <circle
                key={pulseKey}
                className="fb-next-countdown"
                r={nextPoint.radius + 4}
                pathLength={100}
                style={{ animationDuration: `${noteSeconds}s` }}
              />
            )}
          </g>
        )}

        {/* La bola que presiona la nota. */}
        <g className="fb-marker" style={{ transform: `translate(${point.x}px, ${point.y}px)` }}>
          <ellipse className="fb-ball-shadow" cx={point.radius * 0.35} cy={point.radius * 0.55} rx={point.radius * 1.05} ry={point.radius * 0.42} />
          {pulseKey >= 0 && <ellipse key={`ring-${pulseKey}`} className="fb-impact" rx={point.radius * 1.3} ry={point.radius * 0.7} />}
          <g key={`ball-${pulseKey}`} className={pulseKey >= 0 ? 'fb-ball is-pressing' : 'fb-ball'}>
            {current.fret === 0 ? (
              <circle className="fb-ball-body is-open" r={point.radius} />
            ) : (
              <>
                {/* Volumen a lápiz: rayado en la parte de abajo y papel limpio arriba. */}
                <g clipPath="url(#sk-ball-clip)">
                  <circle className="fb-ball-hatch" r={point.radius} />
                  <circle className="fb-ball-light" cx={-point.radius * 0.28} cy={-point.radius * 0.32} r={point.radius * 0.86} />
                </g>
                <circle className="fb-ball-body" r={point.radius} />
              </>
            )}
            <text className="fb-ball-finger" y={point.radius * 0.3} style={{ fontSize: point.radius * 0.95 }}>
              {current.fret === 0 ? '0' : current.finger}
            </text>
          </g>
        </g>
      </svg>
      <figcaption className="fb-legend">
        <span>
          <span className="fb-legend-ball" aria-hidden="true" /> La bola marca dónde presionar; su número es el dedo (0 = al aire)
        </span>
        <span>
          <span className="fb-legend-next" aria-hidden="true" /> Siguiente nota
        </span>
      </figcaption>
    </figure>
  )
}

/** Atributos de una línea SVG entre dos puntos. */
function xy(a: Point, b: Point) {
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
}
