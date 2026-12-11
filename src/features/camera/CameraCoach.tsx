import type { HandLandmarker } from '@mediapipe/tasks-vision'
import { useEffect, useRef, useState } from 'react'
import { checkFingering, fingeringMessage, type FingertipReading, isPositive } from '../../core/fingeringCheck'
import {
  applyHomography,
  fretWireRatio,
  type Homography,
  homography,
  neckPosition,
  type Point,
  UNIT_CORNERS,
} from '../../core/fretboardMapping'
import type { NoteEvent } from '../../core/types'
import { FINGERTIPS, loadHandLandmarker } from './handTracker'
import './camera.css'

type Phase = 'off' | 'starting' | 'calibrating' | 'tracking' | 'error'

const CALIBRATION_STEPS = [
  'Toca en el video la cejuela sobre la 6.ª cuerda (Mi grave).',
  'Ahora la cejuela sobre la 1.ª cuerda (Mi aguda).',
  'Ahora el traste 5 sobre la 1.ª cuerda.',
  'Por último, el traste 5 sobre la 6.ª cuerda.',
]

const STABLE_MS = 500

/**
 * Verificación de la digitación con la cámara (beta). La persona decide cuándo
 * se enciende y se apaga; la imagen se procesa solo en su navegador.
 */
interface CameraCoachProps {
  expected: NoteEvent
  /** Se llama cuando el aviso se mantiene estable; los anuncios los hace la app. */
  onFeedback?: (text: string, ok: boolean) => void
  /** true cuando la cámara está calibrada y el detector listo: solo entonces la pista puede esperar. */
  onActiveChange?: (active: boolean) => void
}

export function useCameraCoach({ expected, onFeedback, onActiveChange }: CameraCoachProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const trackerRef = useRef<HandLandmarker | null>(null)
  const frameRef = useRef(0)
  const toUnitRef = useRef<Homography | null>(null)
  const toImageRef = useRef<Homography | null>(null)
  const expectedRef = useRef(expected)
  const pendingRef = useRef({ text: '', since: 0 })
  const pointsRef = useRef<Point[]>([])
  const lastPublishedRef = useRef('')

  const [phase, setPhase] = useState<Phase>('off')
  const [points, setPointsState] = useState<Point[]>([])
  // El ciclo de dibujo lee los puntos desde una ref para no quedarse con una copia vieja.
  const setPoints = (next: Point[]) => {
    pointsRef.current = next
    setPointsState(next)
  }
  const [trackerReady, setTrackerReady] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null)
  const onFeedbackRef = useRef(onFeedback)

  useEffect(() => {
    onFeedbackRef.current = onFeedback
  }, [onFeedback])

  const verifying = phase === 'tracking' && trackerReady
  useEffect(() => {
    onActiveChange?.(verifying)
  }, [onActiveChange, verifying])

  useEffect(() => {
    expectedRef.current = expected
    // Nota nueva: hay que volver a confirmar aunque el aviso sea el mismo (notas repetidas).
    lastPublishedRef.current = ''
    pendingRef.current = { text: '', since: 0 }
  }, [expected])

  function stop() {
    cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setFeedback(null)
    lastPublishedRef.current = ''
    setPhase('off')
  }

  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  async function start() {
    setError('')
    setPhase('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      const video = videoRef.current
      if (!video) return
      video.srcObject = stream
      await video.play()
      setPhase(toUnitRef.current ? 'tracking' : 'calibrating')
      loop()
      loadHandLandmarker()
        .then((tracker) => {
          trackerRef.current = tracker
          setTrackerReady(true)
        })
        .catch(() => setError('No se pudo cargar el detector de manos. Revisa tu conexión e inténtalo de nuevo.'))
    } catch {
      setPhase('error')
      setError('No se pudo usar la cámara. Revisa el permiso del navegador o sigue la práctica sin verificación visual.')
    }
  }

  function recalibrate() {
    toUnitRef.current = null
    toImageRef.current = null
    setPoints([])
    setFeedback(null)
    setPhase('calibrating')
  }

  function onCanvasClick(event: React.MouseEvent<HTMLCanvasElement>) {
    if (phase !== 'calibrating') return
    const rect = event.currentTarget.getBoundingClientRect()
    const point = { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }
    const next = [...points, point]
    setPoints(next)
    if (next.length === 4) {
      try {
        toUnitRef.current = homography(next, UNIT_CORNERS)
        toImageRef.current = homography(UNIT_CORNERS, next)
        setPhase('tracking')
      } catch {
        setPoints([])
        setError('Los puntos quedaron alineados. Vuelve a calibrar marcando las cuatro esquinas del mástil.')
      }
    }
  }

  function publish(text: string, ok: boolean) {
    const now = performance.now()
    const pending = pendingRef.current
    if (pending.text !== text) {
      pendingRef.current = { text, since: now }
      return
    }
    if (now - pending.since >= STABLE_MS && lastPublishedRef.current !== text) {
      lastPublishedRef.current = text
      setFeedback({ text, ok })
      onFeedbackRef.current?.(text, ok)
    }
  }

  function draw(context: CanvasRenderingContext2D, width: number, height: number, readings: Point[][]) {
    context.clearRect(0, 0, width, height)
    const toImage = toImageRef.current
    const px = (p: Point) => [p.x * width, p.y * height] as const

    if (toImage) {
      const map = (u: number, v: number) => px(applyHomography(toImage, { x: u, y: v }))
      const current = expectedRef.current
      if (current.fret > 0) {
        const v = (6 - current.string) / 5
        const cell = [
          map(fretWireRatio(current.fret - 1), v - 0.1),
          map(fretWireRatio(current.fret - 1), v + 0.1),
          map(fretWireRatio(current.fret), v + 0.1),
          map(fretWireRatio(current.fret), v - 0.1),
        ]
        context.fillStyle = 'rgba(242, 165, 65, 0.45)'
        context.beginPath()
        cell.forEach(([x, y], i) => (i === 0 ? context.moveTo(x, y) : context.lineTo(x, y)))
        context.closePath()
        context.fill()
      }
      context.lineWidth = 2
      context.strokeStyle = 'rgba(255, 240, 210, 0.75)'
      for (let s = 0; s <= 5; s++) {
        const [x1, y1] = map(0, s / 5)
        const [x2, y2] = map(1, s / 5)
        context.beginPath()
        context.moveTo(x1, y1)
        context.lineTo(x2, y2)
        context.stroke()
      }
      context.strokeStyle = 'rgba(200, 200, 200, 0.9)'
      for (let f = 0; f <= 5; f++) {
        const [x1, y1] = map(fretWireRatio(f), -0.05)
        const [x2, y2] = map(fretWireRatio(f), 1.05)
        context.lineWidth = f === 0 ? 5 : 2
        context.beginPath()
        context.moveTo(x1, y1)
        context.lineTo(x2, y2)
        context.stroke()
      }
    } else {
      pointsRef.current.forEach((p, i) => {
        const [x, y] = px(p)
        context.fillStyle = '#f2a541'
        context.beginPath()
        context.arc(x, y, 9, 0, Math.PI * 2)
        context.fill()
        context.fillStyle = '#1a1208'
        context.font = 'bold 12px system-ui'
        context.fillText(String(i + 1), x - 4, y + 4)
      })
    }

    for (const hand of readings) {
      context.fillStyle = 'rgba(143, 209, 143, 0.9)'
      for (const p of hand) {
        const [x, y] = px(p)
        context.beginPath()
        context.arc(x, y, 3, 0, Math.PI * 2)
        context.fill()
      }
      for (const [index, finger] of FINGERTIPS) {
        const [x, y] = px(hand[index])
        const toUnit = toUnitRef.current
        const seen = toUnit ? neckPosition(applyHomography(toUnit, hand[index])) : null
        if (seen) {
          const tag = seen.fret === 0 ? `C${seen.string}` : `C${seen.string}·T${seen.fret}`
          context.font = 'bold 14px system-ui'
          const w = context.measureText(tag).width + 10
          context.fillStyle = 'rgba(26, 18, 8, 0.85)'
          context.fillRect(x + 14, y - 22, w, 20)
          context.fillStyle = '#ffd08a'
          context.fillText(tag, x + 19, y - 7)
        }
        context.fillStyle = '#ffffff'
        context.beginPath()
        context.arc(x, y, 11, 0, Math.PI * 2)
        context.fill()
        context.fillStyle = '#1a1208'
        context.font = 'bold 13px system-ui'
        context.fillText(String(finger), x - 4, y + 5)
      }
    }
  }

  function loop() {
    let last = 0
    const tick = (time: number) => {
      frameRef.current = requestAnimationFrame(tick)
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas || video.readyState < 2 || time - last < 66) return
      last = time
      if (canvas.width !== video.videoWidth) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
      }
      const context = canvas.getContext('2d')
      if (!context) return

      const tracker = trackerRef.current
      const hands = tracker ? tracker.detectForVideo(video, time).landmarks : []
      draw(context, canvas.width, canvas.height, hands)

      const toUnit = toUnitRef.current
      if (!toUnit || !tracker) return
      const readings: FingertipReading[] = hands.flatMap((hand) =>
        FINGERTIPS.map(([index, finger]) => ({
          finger,
          position: neckPosition(applyHomography(toUnit, hand[index])),
        })),
      )
      const check = checkFingering(expectedRef.current, readings)
      publish(fingeringMessage(check, expectedRef.current), isPositive(check))
    }
    cancelAnimationFrame(frameRef.current)
    frameRef.current = requestAnimationFrame(tick)
  }

  const active = phase === 'starting' || phase === 'calibrating' || phase === 'tracking'

  return {
    videoRef,
    canvasRef,
    phase,
    points,
    trackerReady,
    error,
    feedback,
    verifying,
    active,
    start,
    stop,
    recalibrate,
    onCanvasClick,
  }
}

export type CameraCoach = ReturnType<typeof useCameraCoach>

/** Cuadro de video: lo que ve la cámara, con la guía dibujada encima. */
export function CameraView({ camera }: { camera: CameraCoach }) {
  const { active, phase, points, trackerReady, error, feedback, verifying } = camera
  const tone = verifying && feedback ? (feedback.ok ? ' is-ok' : ' is-wrong') : ''

  return (
    <section className={`camera-view-tile${active ? ' is-live' : ''}${tone}`} aria-labelledby="camera-view-title">
      <h2 id="camera-view-title" className="tile-label">
        Cámara inteligente
        {active && <span className="tile-live">● en vivo</span>}
      </h2>
      <div className="camera-stage">
        <video ref={camera.videoRef} playsInline muted aria-hidden="true" />
        <canvas
          ref={camera.canvasRef}
          className={phase === 'calibrating' ? 'is-calibrating' : undefined}
          onClick={camera.onCanvasClick}
          aria-hidden="true"
        />
        {!active && (
          <div className="camera-off">
            <p>La cámara está apagada.</p>
            <button type="button" className="btn btn-primary" onClick={() => void camera.start()}>
              Activar cámara
            </button>
          </div>
        )}
      </div>
      {phase === 'calibrating' && (
        <p className="camera-step" role="status">
          Calibración {points.length + 1} de 4: {CALIBRATION_STEPS[points.length]}
        </p>
      )}
      {phase === 'tracking' && !trackerReady && !error && <p className="camera-step">Cargando el detector de manos…</p>}
      {verifying && (
        <p className={feedback?.ok ? 'camera-feedback is-ok' : 'camera-feedback'}>
          {feedback?.text ?? 'Coloca la mano en el mástil para empezar.'}
        </p>
      )}
    </section>
  )
}

/** Opciones de la cámara para el panel lateral. */
export function CameraControls({ camera, children }: { camera: CameraCoach; children?: React.ReactNode }) {
  const { active, phase, error } = camera
  return (
    <section className="dash-card" aria-labelledby="camera-title">
      <div className="dash-card-head">
        <h2 id="camera-title">
          Cámara inteligente <span className="camera-beta">beta</span>
        </h2>
        {active && (
          <span className="camera-live" role="status">
            Activa
          </span>
        )}
      </div>
      <p className="dash-note">
        Mira tu mano en el mástil y te dice si el dedo está en la cuerda y el traste correctos. Estima la posición, no
        confirma el sonido. La imagen no sale de este dispositivo.
      </p>
      <div className="dash-buttons">
        {active ? (
          <>
            <button type="button" className="btn" onClick={camera.stop}>
              Detener cámara
            </button>
            <button type="button" className="btn" onClick={camera.recalibrate} disabled={phase === 'starting'}>
              Calibrar de nuevo
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => void camera.start()}>
            Activar cámara
          </button>
        )}
      </div>
      {error && (
        <p className="camera-error" role="alert">
          {error}
        </p>
      )}
      {children}
    </section>
  )
}
