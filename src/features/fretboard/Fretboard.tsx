import { useLayoutEffect, useRef } from 'react'
import { openStringName, positionText, STRINGS } from '../../core/music'
import type { NoteEvent, StringNumber, TimedEvent } from '../../core/types'
import './fretboard.css'

/*
 * Mástil en perspectiva, en tinta y papel. Sobre él siempre hay dos círculos con el número
 * de traste de las próximas notas. Una sola bola negra salta de nota en nota; al caer en un
 * círculo, ese círculo desaparece y aparece el de la nota que sigue.
 */

const FRETS = 6
/** Largo visible del mástil, en trastes: deja aire después del último. */
const LENGTH = FRETS + 0.55
/** Cuántas notas próximas se marcan con círculo. */
const AHEAD = 2

type Point = { x: number; y: number }

// Esquinas del mástil: cejuela (u = 0) al fondo y extremo cercano (u = 1); v = 0 arriba, v = 1 abajo.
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
const xy = (a: Point, b: Point) => ({ x1: a.x, y1: a.y, x2: b.x, y2: b.y })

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

/** Centro y tamaño de una nota sobre el mástil (lo cercano se ve más grande). */
function notePoint(event: Pick<NoteEvent, 'string' | 'fret'>) {
  const u = pressU(event.fret)
  const v = stringV(event.string)
  const p = project(u, v)
  const below = project(u, v + STRING_GAP_V)
  const radius = Math.max(15, Math.hypot(below.x - p.x, below.y - p.y) * 0.62)
  return { ...p, radius }
}

const INLAYS = [3, 5]
const VIBRATION = [0, 1, -0.82, 0.66, -0.52, 0.4, -0.28, 0.18, -0.08, 0]

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Fotogramas de un salto en arco desde `from` hasta `to`, con un pequeño aplastamiento al caer. */
function hopFrames(from: Point, to: Point): Keyframe[] {
  const distance = Math.hypot(to.x - from.x, to.y - from.y)
  const height = distance < 1 ? 26 : Math.min(90, 30 + distance * 0.28)
  const frames: Keyframe[] = []
  const steps = 14
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = from.x + (to.x - from.x) * t
    const y = from.y + (to.y - from.y) * t - height * 4 * t * (1 - t)
    frames.push({ offset: t * 0.82, transform: `translate(${x}px, ${y}px)` })
  }
  frames.push({ offset: 0.9, transform: `translate(${to.x}px, ${to.y}px) scale(1.16, 0.84)` })
  frames.push({ offset: 1, transform: `translate(${to.x}px, ${to.y}px)` })
  return frames
}

/** La sombra no salta: se desliza por el mástil y se achica mientras la bola está en el aire. */
function shadowFrames(from: Point, to: Point): Keyframe[] {
  return [
    { offset: 0, transform: `translate(${from.x}px, ${from.y}px) scale(1)`, opacity: 1 },
    { offset: 0.41, transform: `translate(${(from.x + to.x) / 2}px, ${(from.y + to.y) / 2}px) scale(0.55)`, opacity: 0.45 },
    { offset: 0.82, transform: `translate(${to.x}px, ${to.y}px) scale(1)`, opacity: 1 },
    { offset: 1, transform: `translate(${to.x}px, ${to.y}px) scale(1)`, opacity: 1 },
  ]
}

interface FretboardProps {
  current: TimedEvent
  /** Las notas que siguen, en orden; se marcan las dos primeras. */
  upcoming: TimedEvent[]
  /** Cambia en cada nota tocada; -1 cuando todavía no suena nada. */
  pulseKey: number
  /** Segundos que dura la nota actual: el salto nunca dura más que eso. */
  noteSeconds: number
}

export function Fretboard({ current, upcoming, pulseKey, noteSeconds }: FretboardProps) {
  const vibrationRef = useRef<SVGAnimateElement>(null)
  const ballRef = useRef<SVGGElement>(null)
  const shadowRef = useRef<SVGEllipseElement>(null)
  const lastSpot = useRef<Point | null>(null)
  const durationRef = useRef(noteSeconds)

  const point = notePoint(current)
  const ahead = upcoming.slice(0, AHEAD)
  const label = `Diapasón. Nota actual: ${positionText(current)}.`

  useLayoutEffect(() => {
    durationRef.current = noteSeconds
  }, [noteSeconds])

  // Cada nota nueva: la bola salta desde donde estaba hasta la nota actual.
  useLayoutEffect(() => {
    const ball = ballRef.current
    const shadow = shadowRef.current
    const to = { x: point.x, y: point.y }
    const from = lastSpot.current
    lastSpot.current = to
    if (!ball || !shadow || !from || pulseKey < 0 || prefersReducedMotion()) return
    const duration = Math.max(180, Math.min(460, durationRef.current * 1000 * 0.7))
    const hop = ball.animate(hopFrames(from, to), { duration, easing: 'linear' })
    const slide = shadow.animate(shadowFrames(from, to), { duration, easing: 'ease-in-out' })
    vibrationRef.current?.beginElement()
    return () => {
      hop.cancel()
      slide.cancel()
    }
  }, [pulseKey, point.x, point.y])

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

  const ballStyle = { transform: `translate(${point.x}px, ${point.y}px)` }

  return (
    <figure className="fretboard">
      <svg viewBox="0 0 960 300" role="img" aria-label={label}>
        <defs>
          <radialGradient id="fb-ball" cx="0.36" cy="0.32" r="0.75">
            <stop offset="0" stopColor="#5a5753" />
            <stop offset="0.45" stopColor="#1f1d1b" />
            <stop offset="1" stopColor="#0b0a09" />
          </radialGradient>
        </defs>

        {/* Mástil */}
        <polygon className="fb-edge" points={pts(project(0, 1), project(1.02, 1), project(1.02, 1.06), project(0, 1.045))} />
        <polygon className="fb-neck" points={pts(project(0, 0), project(1.02, 0), project(1.02, 1), project(0, 1))} />

        {current.fret > 0 && (
          <polygon
            key={`cell-${current.fret}`}
            className="fb-cell"
            points={pts(
              project(fretU(current.fret - 1), 0),
              project(fretU(current.fret), 0),
              project(fretU(current.fret), 1),
              project(fretU(current.fret - 1), 1),
            )}
          />
        )}

        {INLAYS.filter((fret) => fret <= FRETS).map((fret) => {
          const a = fretU(fret - 1)
          const b = fretU(fret)
          const pad = (b - a) * 0.22
          return (
            <polygon
              key={fret}
              className="fb-inlay"
              points={pts(project(a + pad, 0.32), project(b - pad, 0.27), project(b - pad, 0.73), project(a + pad * 1.5, 0.68))}
            />
          )
        })}

        {Array.from({ length: FRETS }, (_, i) => i + 1).map((fret) => (
          <line key={fret} className="fb-fret" {...xy(project(fretU(fret), 0), project(fretU(fret), 1))} />
        ))}

        <polygon className="fb-nut" points={pts(project(-0.012, -0.02), project(0.006, -0.02), project(0.006, 1.02), project(-0.012, 1.02))} />

        {/* Cuerdas */}
        {STRINGS.map((string) => {
          const sv = stringV(string)
          const active = string === current.string
          const tag = project(-0.09, sv)
          return (
            <g key={string} className={active ? 'fb-string is-active' : 'fb-string'}>
              <line {...xy(project(-0.07, sv), project(1.02, sv))} strokeWidth={0.8 + (string - 1) * 0.38} />
              <text x={tag.x} y={tag.y + 5} className="fb-string-label">
                {string} {openStringName(string)}
              </text>
            </g>
          )
        })}

        <path className="fb-vibration" d={vibrationPath(0)} strokeWidth={1.6 + (current.string - 1) * 0.45}>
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
          const p = project((fretU(fret - 1) + fretU(fret)) / 2, 1.2)
          const active = fret === current.fret
          return (
            <g key={fret} className={active ? 'fb-fret-number is-active' : 'fb-fret-number'} transform={`translate(${p.x} ${p.y})`}>
              {active && <circle key={pulseKey} r={14} />}
              <text y={6}>{fret}</text>
            </g>
          )
        })}

        {/*
          Círculos con el número de traste: el de la nota que suena (bajo la bola) y los de las dos
          que vienen. El de la nota actual se queda mientras la bola lo presiona y se va cuando salta.
        */}
        {[current, ...ahead]
          .map((event, order) => ({ event, order, p: notePoint(event) }))
          .reverse()
          .map(({ event, order, p }) => (
            <g
              key={event.index}
              className={`fb-target${order === 0 ? ' is-current' : order === 1 ? ' is-next' : ' is-later'}`}
              transform={`translate(${p.x} ${p.y})`}
            >
              <g className="fb-target-in">
                <circle r={p.radius} />
                <text y={p.radius * 0.36} style={{ fontSize: p.radius * 1.05 }}>
                  {event.fret}
                </text>
              </g>
            </g>
          ))}

        {/* La bola: una sola, salta a cada nota. */}
        <ellipse
          ref={shadowRef}
          className="fb-ball-shadow"
          style={ballStyle}
          cx={2}
          cy={point.radius * 0.7}
          rx={point.radius * 0.95}
          ry={point.radius * 0.32}
        />
        <g ref={ballRef} className="fb-ball" style={ballStyle}>
          <circle r={point.radius * 0.8} fill="url(#fb-ball)" />
          <ellipse
            className="fb-ball-shine"
            cx={-point.radius * 0.28}
            cy={-point.radius * 0.34}
            rx={point.radius * 0.22}
            ry={point.radius * 0.13}
          />
        </g>
      </svg>
      <figcaption className="fb-legend">
        <span>
          <span className="fb-legend-ball" aria-hidden="true" /> Nota que suena
        </span>
        <span>
          <span className="fb-legend-target" aria-hidden="true">
            2
          </span>{' '}
          Próximas notas: el número es el traste (0 = al aire)
        </span>
      </figcaption>
    </figure>
  )
}
