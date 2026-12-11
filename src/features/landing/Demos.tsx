import { useRef } from 'react'
import { useCycle } from './motion'

/** Los mismos pasos de la melodía del hero, traducidos a la guitarra. */
const STEPS = [
  { note: 'Mi', string: 1, fret: 0, finger: 0 },
  { note: 'Re', string: 2, fret: 3, finger: 3 },
  { note: 'Do', string: 2, fret: 1, finger: 1 },
  { note: 'Si', string: 2, fret: 0, finger: 0 },
  { note: 'La', string: 3, fret: 2, finger: 2 },
  { note: 'Sol', string: 3, fret: 0, finger: 0 },
]

const say = (s: (typeof STEPS)[number]) =>
  s.fret === 0 ? `Cuerda ${s.string} al aire · ${s.note}` : `Cuerda ${s.string}, traste ${s.fret}, dedo ${s.finger} · ${s.note}`

const STRING_Y = (string: number) => 20 + (string - 1) * 22
const FRET_X = (fret: number) => (fret === 0 ? 30 : 60 + (fret - 1) * 90 + 45)

/** Diapasón en miniatura: un punto recorre cuerdas y trastes, como en la práctica. */
export function FretDemo() {
  const ref = useRef<HTMLElement>(null)
  const index = useCycle(STEPS.length, 1500, ref)
  const step = STEPS[index]

  return (
    <figure className="fret-demo" ref={ref}>
      <svg viewBox="0 0 440 150" role="img" aria-label="Diapasón animado: un punto marca la cuerda, el traste y el dedo de cada nota.">
        <rect x="60" y="10" width="370" height="130" className="fret-wood" />
        <line x1="60" x2="60" y1="10" y2="140" className="fret-nut" />
        {[1, 2, 3, 4].map((f) => (
          <line key={f} x1={60 + f * 90} x2={60 + f * 90} y1="10" y2="140" className="fret-wire" />
        ))}
        {[1, 2, 3, 4, 5, 6].map((s) => (
          <g key={s}>
            <line x1="40" x2="430" y1={STRING_Y(s)} y2={STRING_Y(s)} className="fret-string" style={{ strokeWidth: 0.8 + s * 0.35 }} />
            <text x="18" y={STRING_Y(s) + 4} className="fret-label">
              {s}
            </text>
          </g>
        ))}
        <g className="fret-marker" style={{ transform: `translate(${FRET_X(step.fret)}px, ${STRING_Y(step.string)}px)` }}>
          <circle r="11" className={step.fret === 0 ? 'fret-dot is-open' : 'fret-dot'} />
          <text y="4" className="fret-dot-text">
            {step.finger}
          </text>
        </g>
      </svg>
      <figcaption aria-hidden="true">
        <span className="fret-caption" key={index}>
          {say(step)}
        </span>
      </figcaption>
    </figure>
  )
}

const ANNOUNCEMENTS = [
  'Práctica 1: Cuerdas al aire. Pulsa Espacio para empezar.',
  'Cuerda 2, traste 1, dedo 1. Nota Do.',
  'Correcto. Siguiente: cuerda 2 al aire, nota Si.',
  'Casi: tu dedo está en el traste 2. Muévelo al traste 1.',
  '¡Práctica completada a 75 por ciento de velocidad!',
]

/** Ejemplo de lo que escucha alguien con lector de pantalla. Decorativo: no se anuncia. */
export function VoiceDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const index = useCycle(ANNOUNCEMENTS.length, 3200, ref)

  return (
    <div className="voice-demo" ref={ref} aria-hidden="true">
      <div className="voice-head">
        <span className="voice-wave">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>Lo que escuchas</span>
      </div>
      <p className="voice-line" key={index}>
        «{ANNOUNCEMENTS[index]}»
      </p>
    </div>
  )
}
