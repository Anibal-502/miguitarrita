import { cipherName, describeEvent, soundingNotes } from '../../core/music'
import { pluckName, suggestPlucks } from '../../core/pluck'
import type { TimedEvent } from '../../core/types'
import { Hands } from './Hands'
import type { TransportStatus } from './transport'

const STATUS_TEXT: Record<TransportStatus, string> = {
  idle: 'Lista para empezar',
  playing: 'Sonando',
  paused: 'En pausa',
  finished: 'Práctica completada',
}

interface NowPanelProps {
  current: TimedEvent
  next?: TimedEvent
  total: number
  status: TransportStatus
  /** Cambia con cada nota tocada; -1 si todavía no suena nada. */
  pulseKey: number
}

/**
 * Lo que hay que tocar ahora: a la vista, solo la nota en cifrado y las manos. Cuerda, traste y dedos
 * se dicen completos en texto para lectores de pantalla, que no pueden apoyarse en el dibujo.
 */
export function NowPanel({ current, next, total, status, pulseKey }: NowPanelProps) {
  const notes = soundingNotes(current)
  const plucks = [...new Set(Object.values(suggestPlucks(current)))]
  return (
    <section className="now" aria-labelledby="now-title">
      <h2 id="now-title" className="tile-label">
        Toca ahora
        <span className="now-status">
          {STATUS_TEXT[status]} · {current.index + 1}/{total}
        </span>
      </h2>

      <div className="now-body">
        <p className={`now-note${notes.length > 1 ? ' is-chord' : ''}${current.rest ? ' is-rest' : ''}`}>
          <span aria-hidden="true">
            {current.rest ? '𝄽' : notes.map((note) => <span key={note.string}>{cipherName(note.pitch, note.flat)}</span>)}
          </span>
          <span className="sr-only">
            {describeEvent(current)} {plucks.length > 0 && !current.tied && `Pulsa con ${plucks.map(pluckName).join(', ')}, sugerido. `}
            {next ? `Siguiente: ${describeEvent(next)}` : 'Es la última nota de la práctica.'}
          </span>
        </p>
        <Hands event={current} pulseKey={pulseKey} />
      </div>
    </section>
  )
}
