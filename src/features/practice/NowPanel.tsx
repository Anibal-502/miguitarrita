import { fingerName, noteName, positionText, stringName } from '../../core/music'
import type { TimedEvent } from '../../core/types'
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
}

/** Lo que hay que tocar ahora, en letra grande y con texto completo (no depende del color ni de la animación). */
export function NowPanel({ current, next, total, status }: NowPanelProps) {
  return (
    <section className="now" aria-labelledby="now-title">
      <h2 id="now-title" className="sr-only">
        Nota actual
      </h2>
      <p className="now-status">
        {STATUS_TEXT[status]} · nota {current.index + 1} de {total}
      </p>
      <p className="now-note">{noteName(current.pitch)}</p>
      <dl className="now-details">
        <div>
          <dt>Cuerda</dt>
          <dd>{stringName(current.string)}</dd>
        </div>
        <div>
          <dt>Traste</dt>
          <dd>{current.fret === 0 ? 'al aire' : current.fret}</dd>
        </div>
        <div>
          <dt>Dedo</dt>
          <dd>{fingerName(current.finger)}</dd>
        </div>
      </dl>
      <p className="now-next">
        {next ? (
          <>
            Siguiente: <strong>{noteName(next.pitch)}</strong> — {positionText(next)}
          </>
        ) : (
          'Es la última nota de la práctica.'
        )}
      </p>
    </section>
  )
}
