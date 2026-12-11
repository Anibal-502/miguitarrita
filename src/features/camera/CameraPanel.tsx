import { useEffect, useRef, useState } from 'react'
import { fingerName, noteName, positionText } from '../../core/music'
import type { TimedEvent } from '../../core/types'
import './camera.css'

type CameraState = 'off' | 'requesting' | 'live' | 'error'

export function CameraPanel({ current }: { current: TimedEvent }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const mountedRef = useRef(true)
  const [state, setState] = useState<CameraState>('off')
  const [errorMessage, setErrorMessage] = useState('')

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setState('off')
  }

  async function startCamera() {
    setErrorMessage('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage('Este navegador no permite abrir la cámara aquí.')
      setState('error')
      return
    }

    setState('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 360 } },
        audio: false,
      })
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      setState('live')
    } catch (error) {
      const denied = error instanceof DOMException && error.name === 'NotAllowedError'
      setErrorMessage(denied ? 'No diste permiso. Puedes activarla cuando quieras.' : 'No se pudo abrir la cámara en este dispositivo.')
      setState('error')
    }
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  return (
    <section className="camera-panel" aria-labelledby="camera-title">
      <div className="camera-heading">
        <div>
          <p className="camera-kicker">VISIÓN EN VIVO</p>
          <h2 id="camera-title">Tu guitarra</h2>
        </div>
        <span className={`camera-indicator${state === 'live' ? ' is-live' : ''}`}>
          <span aria-hidden="true" />
          {state === 'live' ? 'Vista activa' : 'Apagada'}
        </span>
      </div>

      <div className={`camera-view${state === 'live' ? ' is-live' : ''}`}>
        {state === 'live' ? (
          <video ref={videoRef} autoPlay muted playsInline aria-describedby="camera-status" />
        ) : (
          <div className="camera-placeholder" aria-hidden="true">
            <span className="camera-frame-icon">⌗</span>
            <span>La vista de cámara aparecerá aquí</span>
          </div>
        )}
        {state === 'live' && <span className="camera-view-badge">EN VIVO</span>}
      </div>

      <div className="camera-detection" id="camera-status" aria-live="polite">
        <div className="camera-detection-heading">
          <span className="camera-detection-mark" aria-hidden="true">◎</span>
          <div>
            <strong>{state === 'live' ? 'Vista previa activa' : 'Preparada para encuadrar'}</strong>
            <p>{state === 'live' ? 'La imagen se muestra en este dispositivo y no se graba.' : 'Activa la cámara para encuadrar la guitarra.'}</p>
          </div>
        </div>
        <div className="camera-target">
          <span className="camera-target-label">Nota que debes tocar</span>
          <strong>{noteName(current.pitch)}</strong>
          <span>{positionText(current)} · {fingerName(current.finger)}</span>
        </div>
        <p className="camera-detection-note">
          El reconocimiento automático de dedos y notas todavía no está activo; MiGui te muestra la posición esperada.
        </p>
      </div>

      {errorMessage && <p className="camera-error" role="alert">{errorMessage}</p>}
      <button
        type="button"
        className={state === 'live' ? 'camera-button is-stop' : 'camera-button'}
        onClick={state === 'live' ? stopCamera : () => void startCamera()}
        disabled={state === 'requesting'}
        aria-describedby="camera-permission"
      >
        {state === 'requesting' ? 'Conectando…' : state === 'live' ? 'Apagar cámara' : 'Activar cámara'}
      </button>
      <p className="camera-permission" id="camera-permission">
        Solo se activa cuando lo eliges. No se guarda ni se envía la imagen.
      </p>
    </section>
  )
}

