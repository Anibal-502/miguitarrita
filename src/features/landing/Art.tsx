import type React from 'react'
import type { TimedEvent } from '../../core/types'
import { MIN_FRETS } from '../fretboard/camera'
import { Fretboard } from '../fretboard/Fretboard'
import { Guitarist } from './Guitarist'
import { noteAt } from './melody'

/** Ilustraciones de la portada. Todas son decorativas: el texto de cada sección dice lo mismo. */

const timed = (index: number): TimedEvent => {
  const { string, fret, finger, pitch } = noteAt(index)
  return { index, startBeat: index, beats: 1, string, fret, finger, pitch }
}

/** El diapasón de la práctica, con la melodía de muestra. Decorativo: al lado siempre va el texto. */
export function DemoNeck({ index }: { index: number }) {
  return (
    <div className="demo-neck" aria-hidden="true">
      <Fretboard current={timed(index)} upcoming={[timed(index + 1), timed(index + 2)]} frets={MIN_FRETS} pulseKey={index} noteSeconds={1.2} />
    </div>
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
      <Guitarist className="hero-player" />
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
