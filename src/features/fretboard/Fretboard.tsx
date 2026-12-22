import { useLayoutEffect, useRef, useState } from 'react'
import { cipherName, describeEvent, STANDARD_TUNING, STRINGS } from '../../core/music'
import type { TimedEvent } from '../../core/types'
import { followNotes, makeCamera, noteX, numberY, type Shot, stringY, type World } from './camera'
import './fretboard.css'

/*
 * Diapasón en perspectiva, visto de cerca. La cámara acompaña la melodía: se desplaza por el
 * mástil y se inclina hacia la cuerda que suena. Los puntos negros marcan las próximas notas y
 * una sola bola roja salta de una a otra; todos llevan dentro el número de traste.
 */

/** Cuántas notas próximas se marcan. */
const AHEAD = 2
/** Hasta dónde llega el mástil, aunque la práctica no lo use: la cámara nunca ve el final. */
const LAST_FRET = 24
const INLAYS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]
/** Segundos que la cuerda sigue vibrando. */
const RING = 0.9

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

interface Ball {
  x: number
  string: number
  /** Altura sobre el mástil, en trastes. */
  z: number
}

interface Frame {
  shot: Shot
  ball: Ball
  /** Desvío de la cuerda que suena, de -1 a 1. */
  wobble: number
}

const mixShot = (a: Shot, b: Shot, t: number): Shot => ({
  x: mix(a.x, b.x, t),
  leanX: mix(a.leanX, b.leanX, t),
  leanString: mix(a.leanString, b.leanString, t),
})

interface FretboardProps {
  current: TimedEvent
  /** Las notas que siguen, en orden; se marcan las dos primeras. */
  upcoming: TimedEvent[]
  /** Trastes que abarca el cuadro; depende de la partitura (ver `visibleFrets`). */
  frets: number
  /** Cambia en cada nota tocada; -1 cuando todavía no suena nada. */
  pulseKey: number
  /** Segundos que dura la nota actual: el salto nunca dura más que eso. */
  noteSeconds: number
}

export function Fretboard({ current, upcoming, frets, pulseKey, noteSeconds }: FretboardProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ width: 640, height: 230 })
  const ahead = upcoming.slice(0, AHEAD)

  const silent = current.rest === true || current.tied === true
  const target = followNotes(current, ahead, frets)
  const { string, fret } = current
  const chord = current.rest ? [] : (current.chord ?? [])
  const inChord = (n: number) => chord.some((note) => note.string === n)
  const goalX = target.x
  const [frame, setFrame] = useState<Frame>(() => ({
    shot: { x: goalX, leanX: noteX(fret), leanString: string },
    ball: { x: noteX(fret), string, z: 0 },
    wobble: 0,
  }))
  const frameRef = useRef(frame)
  const secondsRef = useRef(noteSeconds)

  useLayoutEffect(() => {
    secondsRef.current = noteSeconds
  }, [noteSeconds])

  useLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const measure = () => {
      if (svg.clientWidth > 0 && svg.clientHeight > 0) setSize({ width: svg.clientWidth, height: svg.clientHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(svg)
    return () => observer.disconnect()
  }, [])

  // Cada nota nueva: la bola salta hasta ella y la cámara la acompaña, desde donde estén.
  useLayoutEffect(() => {
    const from = frameRef.current
    const to: Frame = {
      shot: { x: goalX, leanX: noteX(fret), leanString: string },
      ball: { x: noteX(fret), string, z: 0 },
      wobble: 0,
    }
    const show = (next: Frame) => {
      frameRef.current = next
      setFrame(next)
    }
    let request = 0
    if (prefersReducedMotion()) {
      request = requestAnimationFrame(() => show(to))
      return () => cancelAnimationFrame(request)
    }
    const hop = Math.max(0.18, Math.min(0.46, secondsRef.current * 0.7))
    const travel = Math.max(hop, Math.min(0.9, secondsRef.current * 0.95))
    const distance = Math.hypot(to.ball.x - from.ball.x, (to.ball.string - from.ball.string) * 0.4)
    const height = 0.45 + Math.min(0.7, distance * 0.16)
    const start = performance.now()
    const tick = (now: number) => {
      const seconds = Math.max(0, now - start) / 1000
      const h = Math.min(1, seconds / hop)
      const c = Math.min(1, seconds / travel)
      const ring = pulseKey < 0 || silent ? 1 : Math.min(1, seconds / RING)
      show({
        shot: mixShot(from.shot, to.shot, ease(c)),
        ball: {
          x: mix(from.ball.x, to.ball.x, h),
          string: mix(from.ball.string, to.ball.string, h),
          z: from.ball.z * (1 - h) + height * 4 * h * (1 - h),
        },
        wobble: ring < 1 ? Math.sin(seconds * 62) * (1 - ring) ** 2 : 0,
      })
      if (h < 1 || c < 1 || ring < 1) request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [current.index, pulseKey, goalX, string, fret, silent])

  const { shot, ball, wobble } = frame
  const { gap, project } = makeCamera(shot, { ...size, frets })
  const at = (x: number, y: number, z = 0) => project({ x, y, z })
  const poly = (...points: World[]) =>
    points
      .map(project)
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ')
  const flat = (x0: number, x1: number, y0: number, y1: number) =>
    poly({ x: x0, y: y0, z: 0 }, { x: x1, y: y0, z: 0 }, { x: x1, y: y1, z: 0 }, { x: x0, y: y1, z: 0 })

  // Solo se dibuja el tramo cercano al cuadro.
  const first = Math.max(0, Math.floor(shot.x - frets / 2 - 2))
  const last = Math.min(LAST_FRET, Math.ceil(shot.x + frets / 2 + 5))
  const top = -0.3 * gap
  const bottom = 5.3 * gap
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    const [a, b] = [at(x0, y0), at(x1, y1)]
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
  }
  const visible = Array.from({ length: last - first }, (_, i) => first + i + 1)

  const ringing = () => {
    const y = stringY(string, gap)
    const startX = Math.max(first, fret)
    let d = ''
    for (let i = 0; i <= 24; i++) {
      const t = i / 24
      const p = at(mix(startX, last, t), y, wobble * 0.09 * Math.sin(Math.PI * t))
      d += `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`
    }
    return d
  }

  /** Radio de los puntos: crece con la perspectiva, sin perder legibilidad ni taparse entre cuerdas. */
  const dot = (scale: number) => Math.max(10.5, Math.min(19, scale * 0.2))
  const ballY = stringY(ball.string, gap)
  const ballSpot = at(ball.x, ballY, ball.z)
  const shadowSpot = at(ball.x, ballY)
  const ballRadius = dot(ballSpot.scale) + 2
  const ink = (scale: number) => scale / 90

  return (
    <figure className="fretboard">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${size.width} ${size.height}`}
        role="img"
        aria-label={`Diapasón. ${describeEvent(current)}`}
      >
        {/* Canto y cara del mástil */}
        <polygon
          className="fb-edge"
          points={poly({ x: first, y: bottom, z: 0 }, { x: last, y: bottom, z: 0 }, { x: last, y: bottom, z: -0.16 }, { x: first, y: bottom, z: -0.16 })}
        />
        <polygon className="fb-neck" points={flat(first, last, top, bottom)} />
        {fret > 0 && <polygon className="fb-cell" points={flat(fret - 1, fret, top, bottom)} />}

        {INLAYS.filter((n) => n > first && n <= last).flatMap((n) =>
          (n % 12 === 0 ? [1.5, 3.5] : [2.5]).map((row) => {
            const [x, y] = [n - 0.5, row * gap]
            return (
              <polygon
                key={`${n}-${row}`}
                className="fb-inlay"
                points={poly({ x: x - 0.17, y, z: 0 }, { x, y: y - 0.1, z: 0 }, { x: x + 0.17, y, z: 0 }, { x, y: y + 0.1, z: 0 })}
              />
            )
          }),
        )}

        {/* Franja de la cuerda que suena */}
        <polygon className="fb-lane" points={flat(first, last, stringY(string, gap) - gap * 0.36, stringY(string, gap) + gap * 0.36)} />

        {visible.map((n) => (
          <line key={n} className={n === fret ? 'fb-fret is-active' : 'fb-fret'} {...line(n, top, n, bottom)} strokeWidth={3 * ink(at(n, 2.5 * gap).scale)} />
        ))}
        {first === 0 && <polygon className="fb-nut" points={flat(-0.07, 0.03, top, bottom)} />}

        {STRINGS.filter((n) => n !== string).map((n) => (
          <line
            key={n}
            className={inChord(n) ? 'fb-string is-sounding' : 'fb-string'}
            {...line(first === 0 ? -0.12 : first, stringY(n, gap), last, stringY(n, gap))}
            strokeWidth={(1 + n * 0.38) * ink(at(shot.x, stringY(n, gap)).scale)}
          />
        ))}
        <path className="fb-vibration" d={ringing()} strokeWidth={4 * ink(shadowSpot.scale)} />

        {first === 0 &&
          STRINGS.map((n) => {
            const p = at(-0.62, stringY(n, gap))
            return (
              <text key={n} className={n === string ? 'fb-string-label is-active' : 'fb-string-label'} x={p.x} y={p.y + 5}>
                {size.width < 560 ? n : `${n} ${cipherName(STANDARD_TUNING[n])}`}
              </text>
            )
          })}

        {visible.map((n) => {
          const p = at(n - 0.5, numberY(gap))
          return (
            <text key={n} className={n === fret ? 'fb-fret-number is-active' : 'fb-fret-number'} x={p.x} y={p.y + 6} style={{ fontSize: Math.max(15, p.scale * 0.24) }}>
              {n}
            </text>
          )
        })}

        {/* Próximas notas: la inmediata, llena; la siguiente, más tenue. */}
        {ahead
          .filter((event) => !event.rest && !event.tied)
          .flatMap((event, order) =>
            [event, ...(event.chord ?? [])].map((note) => ({ event, note, order, p: at(noteX(note.fret), stringY(note.string, gap)) })),
          )
          .reverse()
          .map(({ event, note, order, p }) => (
            <g key={`${event.index}-${note.string}`} className={order === 0 ? 'fb-target' : 'fb-target is-later'} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
              <g className="fb-target-in">
                <circle r={dot(p.scale)} />
                <text y={dot(p.scale) * 0.38} style={{ fontSize: dot(p.scale) * 1.1 }}>
                  {note.fret}
                </text>
              </g>
            </g>
          ))}

        {/* Las demás notas del acorde, fijas en su sitio. */}
        {chord.map((note) => {
          const p = at(noteX(note.fret), stringY(note.string, gap))
          return (
            <g key={note.string} className="fb-ball" transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
              <circle r={dot(p.scale) + 1} />
              <text y={(dot(p.scale) + 1) * 0.36} style={{ fontSize: dot(p.scale) * 1.05 }}>
                {note.fret}
              </text>
            </g>
          )
        })}

        {/* La bola: una sola, salta a cada nota. En un silencio espera, hueca, sobre la que viene. */}
        <ellipse
          className="fb-ball-shadow"
          cx={shadowSpot.x}
          cy={shadowSpot.y + ballRadius * 0.7}
          rx={ballRadius * (1 - Math.min(0.5, ball.z * 0.4))}
          ry={ballRadius * 0.34}
        />
        <g className={current.rest ? 'fb-ball is-resting' : 'fb-ball'} transform={`translate(${ballSpot.x.toFixed(1)} ${ballSpot.y.toFixed(1)})`}>
          <circle r={ballRadius} />
          <text y={ballRadius * 0.36} style={{ fontSize: ballRadius * 1.05 }}>
            {fret}
          </text>
        </g>
      </svg>
      <figcaption className="fb-legend">
        <span>
          <span className="fb-legend-ball" aria-hidden="true" /> Nota que suena
        </span>
        <span>
          <span className="fb-legend-target" aria-hidden="true" /> Próximas notas
        </span>
        <span>El número es el traste (0 = al aire)</span>
      </figcaption>
    </figure>
  )
}
