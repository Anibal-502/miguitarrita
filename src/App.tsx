import { useCallback, useEffect, useRef, useState } from 'react'
import { type DetectedNote, toPracticeEvents } from './core/detected'
import { describeEvent, shortDescribeEvent } from './core/music'
import { eventSeconds } from './core/schedule'
import type { Practice, TimedEvent } from './core/types'
import { PRACTICES } from './data/practices'
import { type AnnouncePolicy, useAnnouncer } from './features/a11y/useAnnouncer'
import { guitarSynth } from './features/audio/guitarSynth'
import { Fretboard } from './features/fretboard/Fretboard'
import { Controls } from './features/practice/Controls'
import { NowPanel } from './features/practice/NowPanel'
import { usePracticePlayer } from './features/practice/usePracticePlayer'
import { loadUserPractices, saveUserPractice } from './features/practice/userPractices'
import { loadCompleted, type ProgressBackend, saveCompletion } from './features/progress/progressStore'
import { StudyRoute } from './features/route/StudyRoute'
import { ReviewPanel } from './features/review/ReviewPanel'
import { DocumentUpload, type PendingReview } from './features/upload/DocumentUpload'
import { CameraControls, CameraView, useCameraCoach } from './features/camera/CameraCoach'
import { setDocumentStatus } from './features/analysis/analysisApi'
import { Score } from './features/score/Score'
import { Landing } from './features/landing/Landing'
import './App.css'
import './features/practice/practice.css'

type SyncState = ProgressBackend | 'loading' | 'error'
type TrackMode = 'practice' | 'concert'

const SYNC_TEXT: Record<SyncState, string> = {
  loading: 'Conectando con Supabase…',
  supabase: 'Tu progreso se guarda en Supabase con una sesión anónima.',
  local: 'Supabase no está configurado: el progreso se guarda solo en este navegador.',
  error: 'No se pudo conectar con Supabase: el progreso se guarda solo en este navegador.',
}

type View = 'inicio' | 'practica'
const PRACTICE_HASH = '#practica'
/** Anclas que viven dentro de la práctica: no deben devolver a la portada. */
const PRACTICE_HASHES = [PRACTICE_HASH, '#opciones']
const viewFromHash = (): View =>
  typeof window !== 'undefined' && PRACTICE_HASHES.includes(window.location.hash) ? 'practica' : 'inicio'

const percent = (speed: number) => `${Math.round(speed * 100)} por ciento`
function App() {
  const [view, setView] = useState<View>(viewFromHash)

  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title = view === 'inicio' ? 'MiGui · Cualquiera puede aprender guitarra' : 'MiGui · Práctica guiada'
  }, [view])

  if (view === 'inicio') {
    const openPractice = () => {
      window.location.hash = PRACTICE_HASH
      window.scrollTo(0, 0)
    }
    return <Landing onStart={openPractice} onUploaded={openPractice} />
  }
  return <PracticeApp />
}

function PracticeApp() {
  const [selectedId, setSelectedId] = useState(PRACTICES[0].id)
  const [userPractices, setUserPractices] = useState<Practice[]>([])
  const allPractices = [...PRACTICES, ...userPractices]
  const practice = allPractices.find((p) => p.id === selectedId) ?? PRACTICES[0]
  const [review, setReview] = useState<PendingReview | null>(null)
  const [savingReview, setSavingReview] = useState(false)
  const [reviewError, setReviewError] = useState<string>()
  const [completed, setCompleted] = useState<ReadonlySet<string>>(new Set())
  const [sync, setSync] = useState<SyncState>('loading')
  const [policy, setPolicy] = useState<AnnouncePolicy>('guided')
  const [voice, setVoice] = useState(false)
  const { message, announce, announceAndWait } = useAnnouncer(voice)
  const practiceHeadingRef = useRef<HTMLHeadingElement>(null)

  // Al llegar desde la portada, el foco va al título de la práctica.
  useEffect(() => {
    practiceHeadingRef.current?.focus()
  }, [])

  useEffect(() => {
    loadCompleted()
      .then(({ ids, backend }) => {
        setCompleted(new Set(ids))
        setSync(backend)
      })
      .catch(() => setSync('error'))
    loadUserPractices()
      .then(setUserPractices)
      .catch(() => setUserPractices([]))
  }, [])

  const handleComplete = useCallback(
    (speed: number) => {
      announce(`Práctica completada a ${percent(speed)} de velocidad. ¡Bien hecho!`)
      setCompleted((previous) => new Set(previous).add(practice.id))
      saveCompletion(practice.id, speed)
        .then(setSync)
        .catch(() => setSync('error'))
    },
    [announce, practice.id],
  )

  // Antes de cada nota: en modo guiado habla la voz; en modo Práctica con cámara, se espera la posición correcta.
  const trackModeRef = useRef<TrackMode>('practice')
  const cameraActive = useRef(false)
  const waitForCorrectRef = useRef<(index: number) => Promise<void>>(() => Promise.resolve())
  const leadIn = useCallback(
    (event: TimedEvent) => {
      const speak = policy === 'guided' ? announceAndWait(shortDescribeEvent(event)) : undefined
      const needCamera = trackModeRef.current === 'practice' && cameraActive.current
      if (!speak && !needCamera) return undefined
      return (async () => {
        if (speak) await speak
        if (needCamera) await waitForCorrectRef.current(event.index)
      })()
    },
    [announceAndWait, policy],
  )

  const { transport } = usePracticePlayer(practice, handleComplete, leadIn)
  const { current, next, status, index, speed, events } = transport

  // Mientras suena, cada nota nueva se anuncia si la política lo pide.
  useEffect(() => {
    if (status === 'playing' && policy === 'every') announce(shortDescribeEvent(current))
  }, [announce, current, index, policy, status])

  const run = useCallback(
    (action: () => void, message?: () => string) => {
      guitarSynth.unlock()
      action()
      const text = message?.()
      if (text) announce(text)
    },
    [announce],
  )

  const noteMessage = policy === 'off' ? undefined : () => describeEvent(transport.current)

  const toggle = useCallback(() => {
    run(
      () => transport.toggle(),
      () =>
        transport.status === 'playing'
          ? policy === 'every' || policy === 'guided'
            ? ''
            : `Reproduciendo a ${percent(transport.speed)}.`
          : `En pausa. ${policy === 'off' ? '' : describeEvent(transport.current)}`,
    )
  }, [policy, run, transport])

  const step = useCallback((delta: number) => run(() => transport.step(delta), noteMessage), [noteMessage, run, transport])
  const repeatNote = useCallback(() => run(() => transport.repeatNote(), noteMessage), [noteMessage, run, transport])
  const restart = useCallback(
    () => run(() => transport.restart(), policy === 'every' ? undefined : () => 'Desde el inicio.'),
    [policy, run, transport],
  )

  // Atajos de teclado globales, sin pisar los controles nativos.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (target.closest('input, select, textarea, [contenteditable="true"]')) return
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === ' ' && !target.closest('button')) {
        event.preventDefault()
        toggle()
      } else if (event.key === 'ArrowLeft') {
        step(-1)
      } else if (event.key === 'ArrowRight') {
        step(1)
      } else if (event.key.toLowerCase() === 'r') {
        restart()
      } else if (event.key.toLowerCase() === 'n') {
        repeatNote()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [repeatNote, restart, step, toggle])

  // Cámara: en modo Práctica la pista espera a que la posición sea correcta; en Concierto sigue de corrido.
  const [trackMode, setTrackMode] = useState<TrackMode>('practice')
  const okIndex = useRef(-1)
  const waiters = useRef<Array<() => void>>([])

  const releaseWaiters = () => {
    const pending = waiters.current
    waiters.current = []
    pending.forEach((resolve) => resolve())
  }

  const handleCameraActive = useCallback((active: boolean) => {
    cameraActive.current = active
    if (!active) releaseWaiters()
  }, [])

  const handleCameraFeedback = useCallback(
    (text: string, ok: boolean) => {
      const waiting = waiters.current.length > 0
      if (ok) {
        okIndex.current = transport.index
        if (waiting) {
          announce('Correcto.')
          releaseWaiters()
        }
        return
      }
      // Mientras la pista espera, se explica qué corregir; en Concierto no se interrumpe.
      if (waiting || (transport.status !== 'playing' && policy !== 'off')) announce(text)
    },
    [announce, policy, transport],
  )

  const waitForCorrect = useCallback(
    (index: number) =>
      new Promise<void>((resolve) => {
        if (okIndex.current === index) return resolve()
        waiters.current.push(resolve)
      }),
    [],
  )

  useEffect(() => {
    trackModeRef.current = trackMode
    waitForCorrectRef.current = waitForCorrect
    if (trackMode === 'concert') releaseWaiters()
  }, [trackMode, waitForCorrect])

  function selectPractice(id: string) {
    transport.pause()
    setSelectedId(id)
    const chosen = allPractices.find((p) => p.id === id)
    if (chosen) announce(`${chosen.title}. ${chosen.goal} Pulsa Espacio para empezar.`)
  }

  function openReview(pending: PendingReview) {
    transport.pause()
    setReviewError(undefined)
    setReview(pending)
  }

  async function saveReview(title: string, notes: DetectedNote[]) {
    if (!review) return
    setSavingReview(true)
    setReviewError(undefined)
    try {
      const saved = await saveUserPractice(title, toPracticeEvents(notes), review.documentId)
      await setDocumentStatus(review.documentId, 'ready')
      setUserPractices((previous) => [...previous, saved])
      setSelectedId(saved.id)
      setReview(null)
      announce(`Práctica “${saved.title}” guardada en tu ruta. Pulsa Espacio para empezar.`)
    } catch (error) {
      setReviewError(error instanceof Error ? `No se pudo guardar: ${error.message}` : 'No se pudo guardar.')
    } finally {
      setSavingReview(false)
    }
  }

  const camera = useCameraCoach({ expected: current, onFeedback: handleCameraFeedback, onActiveChange: handleCameraActive })
  const position = Math.min(index + 1, events.length)

  return (
    <div className="practice-page">
      <a className="skip-link" href="#opciones">
        Saltar a las opciones de práctica
      </a>
      <header className="practice-bar">
        <a href="#inicio" className="practice-wordmark">
          MiGui<span className="sr-only">, volver al inicio</span>
        </a>
        <div className="practice-title">
          <p className="practice-path">
            {practice.book} · {practice.unit}
          </p>
          <h1 ref={practiceHeadingRef} tabIndex={-1}>
            {practice.title}
          </h1>
        </div>
        <p className="practice-meta">
          <span className="practice-tempo">♩ = {Math.round(practice.tempo * speed)}</span>
          <span>
            Nota {position} de {events.length}
          </span>
        </p>
      </header>

      <div className="practice-grid">
        <main id="practica" className="practice-main" tabIndex={-1}>
          {review && (
            <ReviewPanel
              key={`${review.documentId}-${review.page}`}
              fileName={review.fileName}
              page={review.page}
              result={review.result}
              saving={savingReview}
              error={reviewError}
              onSave={(title, notes) => void saveReview(title, notes)}
              onCancel={() => setReview(null)}
            />
          )}

          <section className="stage" aria-label="Escenario de práctica">
            <div className="stage-now">
              <NowPanel current={current} next={next} total={events.length} status={status} />
            </div>
            <div className="stage-camera">
              <CameraView camera={camera} />
            </div>
            <div className="stage-neck">
              <Fretboard
                current={current}
                upcoming={events.slice(index + 1, index + 3)}
                pulseKey={status === 'idle' ? -1 : index}
                noteSeconds={eventSeconds(current, practice.tempo, speed)}
              />
              <progress className="stage-progress" max={events.length} value={position} aria-label="Progreso de la práctica" />
            </div>
          </section>

          <section className="sheet" aria-labelledby="sheet-title">
            <div className="sheet-head">
              <h2 id="sheet-title">Partitura y tablatura</h2>
              <p>{practice.goal}</p>
            </div>
            <Score events={events} currentIndex={index} onSelect={(i) => run(() => transport.goTo(i), noteMessage)} />
            <p className="sheet-source">{practice.source}</p>
          </section>
        </main>

        <aside id="opciones" className="dashboard" aria-label="Opciones de práctica" tabIndex={-1}>
          <Controls
            status={status}
            speed={speed}
            policy={policy}
            voice={voice}
            onToggle={toggle}
            onRestart={restart}
            onStep={step}
            onRepeatNote={repeatNote}
            onSpeed={(value) => transport.setSpeed(value)}
            onPolicy={setPolicy}
            onVoice={setVoice}
          />
          <CameraControls camera={camera}>
            <fieldset className="track-mode">
              <legend>Con la cámara activa</legend>
              <label>
                <input
                  type="radio"
                  name="track-mode"
                  checked={trackMode === 'practice'}
                  onChange={() => setTrackMode('practice')}
                />
                Práctica: espera a que pongas bien el dedo
              </label>
              <label>
                <input
                  type="radio"
                  name="track-mode"
                  checked={trackMode === 'concert'}
                  onChange={() => setTrackMode('concert')}
                />
                Concierto: sigue de corrido
              </label>
            </fieldset>
          </CameraControls>
          <StudyRoute
            practices={PRACTICES}
            userPractices={userPractices}
            selectedId={practice.id}
            completed={completed}
            onSelect={selectPractice}
          />
          <DocumentUpload onAnalyzed={openReview} />
          <p className="dashboard-sync">{SYNC_TEXT[sync]}</p>
        </aside>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {message}
      </div>
    </div>
  )
}

export default App
