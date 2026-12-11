import { fingerName, noteName, positionText, shortNoteName, stringName } from '../../core/music'
import type { TimedEvent } from '../../core/types'
import type { TransportStatus } from './transport'

const STATUS_TEXT: Record<TransportStatus, string> = {
  idle: 'Lista para empezar',
  playing: 'Sonando',
  paused: 'En pausa',
  finished: 'Práctica completada',
}

const FINGERS = [
  { n: 1, name: 'Índice' },
  { n: 2, name: 'Medio' },
  { n: 3, name: 'Anular' },
  { n: 4, name: 'Meñique' },
] as const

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
        </dl>
      </div>

      {/* La mano izquierda: el dedo que pisa queda marcado. Repite lo que ya dice "Dedo". */}
      <ol className="now-hand" aria-hidden="true">
        {FINGERS.map((finger) => (
          <li key={finger.n} className={current.finger === finger.n ? 'is-active' : undefined}>
            <span className="now-finger">{finger.n}</span>
            <span className="now-finger-name">{finger.name}</span>
          </li>
        ))}
        <li className={current.finger === 0 ? 'is-active is-open' : 'is-open'}>
          <span className="now-finger">0</span>
          <span className="now-finger-name">Al aire</span>
        </li>
      </ol>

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
