import type { AnnouncePolicy } from '../a11y/useAnnouncer'
import { POLICY_LABELS } from '../a11y/useAnnouncer'
import type { TransportStatus } from './transport'

interface PlayerBarProps {
  status: TransportStatus
  speed: number
  cameraActive: boolean
  onToggle: () => void
  onStep: (delta: number) => void
  onRepeatNote: () => void
  onSpeed: (speed: number) => void
  onCamera: () => void
  onOptions: () => void
}

/** Lo fundamental para practicar, siempre a mano al pie de la pantalla. */
export function PlayerBar(props: PlayerBarProps) {
  const percent = Math.round(props.speed * 100)
  const playing = props.status === 'playing'

  return (
    <section id="opciones" className="player" aria-label="Controles de práctica" tabIndex={-1}>
      <div className="player-transport">
        <button type="button" className="btn player-step" onClick={() => props.onStep(-1)} aria-keyshortcuts="ArrowLeft">
          <span aria-hidden="true">←</span>
          <span className="player-word">Anterior</span>
        </button>
        <button type="button" className="btn btn-primary player-play" onClick={props.onToggle} aria-keyshortcuts="Space">
          <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
          {playing ? 'Pausar' : props.status === 'finished' ? 'Tocar otra vez' : 'Reproducir'}
        </button>
        <button type="button" className="btn player-step" onClick={() => props.onStep(1)} aria-keyshortcuts="ArrowRight">
          <span className="player-word">Siguiente</span>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="btn player-repeat" onClick={props.onRepeatNote} aria-keyshortcuts="N">
          Repetir<span className="player-long"> nota</span>
        </button>
      </div>

      <div className="player-speed">
        <label htmlFor="speed-range">Velocidad</label>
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
        <output htmlFor="speed-range">{percent} %</output>
      </div>

      <div className="player-more">
        <button type="button" className="btn" onClick={props.onCamera} aria-pressed={props.cameraActive}>
          Cámara
        </button>
        <button type="button" className="btn player-options" onClick={props.onOptions} aria-haspopup="dialog">
          Más
          <span className="sr-only"> funciones</span>
        </button>
      </div>
    </section>
  )
}

interface PlaybackOptionsProps {
  speed: number
  onSpeed: (speed: number) => void
  onRestart: () => void
}

/** Atajos de reproducción que no caben en la barra. */
export function PlaybackOptions({ speed, onSpeed, onRestart }: PlaybackOptionsProps) {
  const percent = Math.round(speed * 100)
  return (
    <section className="dash-card" aria-labelledby="playback-title">
      <h2 id="playback-title">Reproducción</h2>
      <button type="button" className="btn" onClick={onRestart} aria-keyshortcuts="R">
        Desde el inicio
      </button>
      <div className="options-presets" role="group" aria-label="Velocidades rápidas">
        {[50, 75, 100].map((value) => (
          <button key={value} type="button" className="chip" aria-pressed={percent === value} onClick={() => onSpeed(value / 100)}>
            {value} %
          </button>
        ))}
      </div>
      <p className="controls-help">
        <kbd>Espacio</kbd> tocar · <kbd>←</kbd> <kbd>→</kbd> notas · <kbd>N</kbd> repetir · <kbd>R</kbd> inicio
      </p>
    </section>
  )
}

interface VoiceBarProps {
  policy: AnnouncePolicy
  voice: boolean
  onPolicy: (policy: AnnouncePolicy) => void
  onVoice: (voice: boolean) => void
}

/** La voz guía y cuánto habla, siempre a la vista sobre la cámara. */
export function VoiceBar({ policy, voice, onPolicy, onVoice }: VoiceBarProps) {
  return (
    <section className="voice-bar" aria-labelledby="voice-title">
      <h2 id="voice-title" className="sr-only">
        Asistente de voz
      </h2>
      <button type="button" className="btn voice-switch" role="switch" aria-checked={voice} onClick={() => onVoice(!voice)}>
        <span className="voice-dot" aria-hidden="true" />
        Asistente de voz
        <span aria-hidden="true">{voice ? 'activado' : 'apagado'}</span>
      </button>
      <label className="voice-when">
        <span>Habla</span>
        <select value={policy} onChange={(e) => onPolicy(e.target.value as AnnouncePolicy)}>
          {(Object.keys(POLICY_LABELS) as AnnouncePolicy[]).map((key) => (
            <option key={key} value={key}>
              {POLICY_LABELS[key]}
            </option>
          ))}
        </select>
      </label>
    </section>
  )
}
