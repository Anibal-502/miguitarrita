import { useEffect, useRef, useState } from 'react'
import { guitarSynth } from '../audio/guitarSynth'
import { MiniFretboard } from './Art'
import { fingerName, MELODY, noteAt, sayNote } from './melody'
import { useReducedMotion } from './motion'

interface Bubble {
  id: number
  from: 'me' | 'migui'
  text: string
}

const CHIPS = [
  { id: 'next', icon: '▶', label: 'Siguiente nota' },
  { id: 'repeat', icon: '🔁', label: 'Repetir' },
  { id: 'slow', icon: '🐢', label: 'Más lento' },
  { id: 'finger', icon: '', label: '¿Qué dedo uso?' },
] as const

type ChipId = (typeof CHIPS)[number]['id']

const SPEEDS = [100, 75, 50]

/**
 * La ventana de MiGui en el hero: se puede usar de verdad. Cada botón suena
 * y responde como lo hace la práctica, con palabras y con el diapasón.
 */
export function HeroDemo() {
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [speed, setSpeed] = useState(0)
  const [bubbles, setBubbles] = useState<Bubble[]>([
    { id: 1, from: 'me', text: 'Quiero aprender «Cuerdas al aire»' },
    { id: 2, from: 'migui', text: `Empecemos. ${sayNote(MELODY[0])}. Pulsa Siguiente nota cuando quieras.` },
  ])
  const nextId = useRef(3)
  const feed = useRef<HTMLOListElement>(null)
  const touched = useRef(false)

  const note = noteAt(index)

  useEffect(() => {
    const list = feed.current
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: reduced ? 'auto' : 'smooth' })
  }, [bubbles, reduced])

  // Mientras nadie lo toca, el diapasón avanza solo para mostrar el movimiento.
  useEffect(() => {
    if (reduced) return
    const timer = window.setInterval(() => {
      if (!touched.current) setIndex((i) => i + 1)
    }, 1800)
    return () => window.clearInterval(timer)
  }, [reduced])

  function push(me: string, reply: string) {
    const a = nextId.current++
    const b = nextId.current++
    setBubbles((list) => [...list, { id: a, from: 'me' as const, text: me }, { id: b, from: 'migui' as const, text: reply }].slice(-6))
  }

  function act(id: ChipId, label: string) {
    touched.current = true
    const seconds = 0.9 * (100 / SPEEDS[speed])
    if (id === 'next') {
      const following = noteAt(index + 1)
      setIndex(index + 1)
      guitarSynth.play(following.pitch, seconds)
      push(label, `${sayNote(following)}.`)
    } else if (id === 'repeat') {
      guitarSynth.play(note.pitch, seconds)
      push(label, `Otra vez: ${sayNote(note)}.`)
    } else if (id === 'slow') {
      const next = Math.min(speed + 1, SPEEDS.length - 1)
      setSpeed(next)
      push(label, next === speed ? `Ya vamos a ${SPEEDS[next]} %, la velocidad más tranquila.` : `Listo: ahora a ${SPEEDS[next]} % de velocidad.`)
    } else {
      push(
        label,
        note.fret === 0
          ? `Ninguno: la cuerda ${note.string} se toca al aire, sin pisar.`
          : `El dedo ${note.finger}, ${fingerName(note.finger)}, justo detrás del traste ${note.fret}.`,
      )
    }
  }

  return (
    <div className="app-window hero-demo" role="group" aria-label="Demostración de MiGui: prueba los botones">
      <div className="app-window-bar" aria-hidden="true">
        <span>MiGui</span>
        <span className="app-window-dots">
          <i />
          <i />
          <i />
        </span>
      </div>
      <div className="hero-demo-body">
        <aside className="hero-demo-side" aria-hidden="true">
          <p className="hero-demo-side-title">Tu ruta</p>
          <div className="hero-demo-item is-active">
            <span className="hero-demo-avatar">1</span>
            <span>
              <strong>Cuerdas al aire</strong>
              <small>🟢 en práctica</small>
            </span>
          </div>
          <div className="hero-demo-item">
            <span className="hero-demo-avatar">2</span>
            <span>
              <strong>Escala de Do</strong>
              <small>siguiente</small>
            </span>
          </div>
          <div className="hero-demo-item is-ghost">
            <span className="hero-demo-avatar" />
            <span className="skeleton" />
          </div>
          <div className="hero-demo-item is-ghost">
            <span className="hero-demo-avatar" />
            <span className="skeleton" />
          </div>
        </aside>

        <div className="hero-demo-main">
          <header className="hero-demo-head">
            <span className="hero-demo-avatar is-brand" aria-hidden="true">
              ♪
            </span>
            <span>
              <strong>Cuerdas al aire</strong>
              <small>
                Nota {(((index % MELODY.length) + MELODY.length) % MELODY.length) + 1} de {MELODY.length} · {SPEEDS[speed]} %
              </small>
            </span>
          </header>

          <div className="hero-demo-neck">
            <MiniFretboard spot={note} upcoming={[noteAt(index + 1)]} />
            <p className="hero-demo-now" aria-hidden="true">
              <span className="hero-demo-note">{note.name}</span>
              <span>{note.fret === 0 ? `Cuerda ${note.string} al aire` : `Cuerda ${note.string} · Traste ${note.fret} · Dedo ${note.finger}`}</span>
            </p>
          </div>

          <ol className="hero-demo-feed" ref={feed} aria-live="polite" aria-label="Lo que te dice MiGui">
            {bubbles.map((bubble) => (
              <li key={bubble.id} className={`bubble is-${bubble.from}`}>
                <span className="sr-only">{bubble.from === 'me' ? 'Tú: ' : 'MiGui: '}</span>
                {bubble.text}
              </li>
            ))}
          </ol>

          <div className="hero-demo-chips">
            {CHIPS.map((chip) => (
              <button key={chip.id} type="button" className="chip" onClick={() => act(chip.id, chip.label)}>
                {chip.icon && <span aria-hidden="true">{chip.icon} </span>}
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
