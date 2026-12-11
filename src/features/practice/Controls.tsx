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

export function Controls(props: ControlsProps) {
  const percent = Math.round(props.speed * 100)
  const playing = props.status === 'playing'

  return (
    <section className="controls" aria-label="Controles de la práctica">
      <div className="controls-row">
        <button type="button" className="btn btn-primary" onClick={props.onToggle} aria-keyshortcuts="Space">
          {playing ? '⏸ Pausar' : props.status === 'finished' ? '▶ Tocar otra vez' : '▶ Reproducir'}
        </button>
        <button type="button" className="btn" onClick={() => props.onStep(-1)} aria-keyshortcuts="ArrowLeft">
          ◀ Nota anterior
        </button>
        <button type="button" className="btn" onClick={props.onRepeatNote} aria-keyshortcuts="N">
          🔁 Repetir nota
        </button>
        <button type="button" className="btn" onClick={() => props.onStep(1)} aria-keyshortcuts="ArrowRight">
          Nota siguiente ▶
        </button>
        <button type="button" className="btn" onClick={props.onRestart} aria-keyshortcuts="R">
          ⟲ Desde el inicio
        </button>
      </div>

      <div className="controls-row controls-settings">
        <label className="field">
          <span>
            Velocidad: <output>{percent} %</output>
          </span>
          <input
            type="range"
            min={25}
            max={150}
            step={5}
            value={percent}
            aria-valuetext={`${percent} por ciento`}
            onChange={(e) => props.onSpeed(Number(e.target.value) / 100)}
          />
        </label>

        <label className="field">
          <span>Cómo escuchar la práctica</span>
          <select value={props.policy} onChange={(e) => props.onPolicy(e.target.value as AnnouncePolicy)}>
            {(Object.keys(POLICY_LABELS) as AnnouncePolicy[]).map((key) => (
              <option key={key} value={key}>
                {POLICY_LABELS[key]}
              </option>
            ))}
          </select>
        </label>

        <label className="field field-check">
          <input type="checkbox" checked={props.voice} onChange={(e) => props.onVoice(e.target.checked)} />
          <span>Voz guía (lee en voz alta sin lector de pantalla)</span>
        </label>
      </div>

      <p className="controls-help">
        Atajos: <kbd>Espacio</kbd> reproducir o pausar · <kbd>←</kbd> <kbd>→</kbd> nota anterior o siguiente ·{' '}
        <kbd>N</kbd> repetir nota · <kbd>R</kbd> desde el inicio
      </p>
    </section>
  )
}
