import type { AnnouncePolicy } from '../a11y/useAnnouncer'
import { POLICY_LABELS } from '../a11y/useAnnouncer'
import type { TransportStatus } from './transport'

interface ControlsProps {
  status: TransportStatus
  speed: number
  policy: AnnouncePolicy
  voice: boolean
  onToggle: () => void
  onRestart: () => void
  onStep: (delta: number) => void
  onRepeatNote: () => void
  onSpeed: (speed: number) => void
  onPolicy: (policy: AnnouncePolicy) => void
  onVoice: (voice: boolean) => void
}

const SPEEDS = [50, 75, 100]

export function Controls(props: ControlsProps) {
  const percent = Math.round(props.speed * 100)
  const playing = props.status === 'playing'

  return (
    <section className="dash-card controls" aria-labelledby="controls-title">
      <h2 id="controls-title" className="sr-only">
        Reproducción
      </h2>
      <button type="button" className="btn btn-primary btn-play" onClick={props.onToggle} aria-keyshortcuts="Space">
        <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
        {playing ? 'Pausar' : props.status === 'finished' ? 'Tocar otra vez' : 'Reproducir'}
      </button>
      <div className="transport-grid">
        <button type="button" className="btn" onClick={() => props.onStep(-1)} aria-keyshortcuts="ArrowLeft">
          <span aria-hidden="true">←</span> Anterior
        </button>
        <button type="button" className="btn" onClick={() => props.onStep(1)} aria-keyshortcuts="ArrowRight">
          Siguiente <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="btn" onClick={props.onRepeatNote} aria-keyshortcuts="N">
          Repetir nota
        </button>
        <button type="button" className="btn" onClick={props.onRestart} aria-keyshortcuts="R">
          Desde el inicio
        </button>
      </div>

      <div className="field">
        <label htmlFor="speed-range">
          Velocidad <output htmlFor="speed-range">{percent} %</output>
        </label>
        <input
          id="speed-range"
          type="range"
          min={25}
          max={150}
          step={5}
          value={percent}
          aria-valuetext={`${percent} por ciento`}
          onChange={(e) => props.onSpeed(Number(e.target.value) / 100)}
        />
        <div className="speed-presets" role="group" aria-label="Velocidades rápidas">
          {SPEEDS.map((value) => (
            <button
              key={value}
              type="button"
              className="chip"
              aria-pressed={percent === value}
              onClick={() => props.onSpeed(value / 100)}
            >
              {value} %
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Anuncios del lector de pantalla</span>
        <select value={props.policy} onChange={(e) => props.onPolicy(e.target.value as AnnouncePolicy)}>
          {(Object.keys(POLICY_LABELS) as AnnouncePolicy[]).map((key) => (
            <option key={key} value={key}>
              {POLICY_LABELS[key]}
            </option>
          ))}
        </select>
      </label>

      <label className="field-check">
        <input type="checkbox" checked={props.voice} onChange={(e) => props.onVoice(e.target.checked)} />
        <span>Voz guía: lee en voz alta cada nota</span>
      </label>

      <p className="controls-help">
        <kbd>Espacio</kbd> tocar · <kbd>←</kbd> <kbd>→</kbd> notas · <kbd>N</kbd> repetir · <kbd>R</kbd> inicio
      </p>
    </section>
  )
}
