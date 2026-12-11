import { useEffect, useRef } from 'react'
import { noteName, positionText, shortNoteName } from '../../core/music'
import type { TimedEvent } from '../../core/types'
import './score.css'

interface ScoreProps {
  events: TimedEvent[]
  currentIndex: number
  onSelect: (index: number) => void
}

/** Partitura simplificada: una ficha por nota, ancho según su duración, con la nota activa destacada. */
export function Score({ events, currentIndex, onSelect }: ScoreProps) {
  const activeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [currentIndex])

  return (
    <ol className="score" aria-label="Partitura de la práctica">
      {events.map((event) => {
        const active = event.index === currentIndex
        const done = event.index < currentIndex
        return (
          <li key={event.index} style={{ flexGrow: event.beats }} className="score-item">
            <button
              type="button"
              ref={active ? activeRef : undefined}
              className={`score-note${active ? ' is-active' : ''}${done ? ' is-done' : ''}`}
              aria-current={active ? 'step' : undefined}
              aria-label={`Nota ${event.index + 1} de ${events.length}: ${noteName(event.pitch)}, ${positionText(event)}, ${event.beats === 1 ? '1 tiempo' : `${event.beats} tiempos`}`}
              onClick={() => onSelect(event.index)}
            >
              <span className="score-name">{shortNoteName(event.pitch)}</span>
              <span className="score-tab" aria-hidden="true">
                C{event.string} · T{event.fret}
              </span>
              <span className="score-beats" aria-hidden="true">
                {'♩'.repeat(Math.max(1, Math.round(event.beats)))}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
