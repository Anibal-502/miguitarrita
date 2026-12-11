import { fingerName, noteName, positionText, shortNoteName, stringName } from '../../core/music'
import { pluckName, suggestPluck } from '../../core/pluck'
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
}

/** Lo que hay que tocar ahora, en letra grande y con texto completo (no depende del color ni de la animación). */
export function NowPanel({ current, next, total, status }: NowPanelProps) {
  const pluck = suggestPluck(current)
  return (
    <section className="now" aria-labelledby="now-title">
      <h2 id="now-title" className="tile-label">
        Toca ahora
        <span className="now-status">
          {STATUS_TEXT[status]} · {current.index + 1}/{total}
        </span>
      </h2>

      <div className="now-main">
        <p className="now-note">
          <span aria-hidden="true">{shortNoteName(current.pitch)}</span>
          <span className="sr-only">Nota {noteName(current.pitch)}</span>
        </p>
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
          <div>
            <dt>Pulsa</dt>
            <dd>
              {pluckName(pluck)}
              <span className="now-hint"> · sugerido</span>
            </dd>
          </div>
        </dl>
      </div>

      <Hands finger={current.finger} pluck={pluck} />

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
