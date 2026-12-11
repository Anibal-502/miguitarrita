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
import { CameraCoach } from './features/camera/CameraCoach'
import { setDocumentStatus } from './features/analysis/analysisApi'
import { Score } from './features/score/Score'
import './App.css'

type SyncState = ProgressBackend | 'loading' | 'error'

const SYNC_TEXT: Record<SyncState, string> = {
  loading: 'Conectando con Supabase…',
  supabase: 'Tu progreso se guarda en Supabase con una sesión anónima.',
  local: 'Supabase no está configurado: el progreso se guarda solo en este navegador.',
  error: 'No se pudo conectar con Supabase: el progreso se guarda solo en este navegador.',
}

const percent = (speed: number) => `${Math.round(speed * 100)} por ciento`

function App() {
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

  // Modo guiado: la voz dice la nota y solo después suena, para que no se encimen.
  const leadIn = useCallback(
    (event: TimedEvent) => (policy === 'guided' ? announceAndWait(shortDescribeEvent(event)) : undefined),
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

  // Si la cámara ve una posición distinta mientras suena, pausa y explica; al corregir, lo confirma.
  const pausedByCamera = useRef(false)
  const handleCameraFeedback = useCallback(
    (text: string, ok: boolean, pauseOnMismatch: boolean) => {
      if (!ok && pauseOnMismatch && transport.status === 'playing') {
        transport.pause()
        pausedByCamera.current = true
        announce(`Pausa. ${text} Cuando estés listo, pulsa Espacio para continuar.`)
        return
      }
      if (ok && pausedByCamera.current) {
        pausedByCamera.current = false
        announce(`${text} Pulsa Espacio para continuar.`)
        return
      }
      // Mientras suena no se anuncia para no encimarse con las notas; en pausa sí.
      if (transport.status !== 'playing' && policy !== 'off') announce(text)
    },
    [announce, policy, transport],
  )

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

  return (
    <>
      <a className="skip-link" href="#practica">
        Saltar a la práctica
      </a>
      <header className="app-header">
        <h1>
          <span aria-hidden="true">🎸 </span>MiGui
        </h1>
        <p>Aprende guitarra sin depender de la vista: cada nota con sonido, voz y una animación del diapasón.</p>
      </header>

      <div className="layout">

        <main id="practica" className="practice" tabIndex={-1}>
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
          <header className="practice-header">
            <p className="eyebrow">
              {practice.book} › {practice.unit}
            </p>
            <h2>{practice.title}</h2>
            <p>{practice.goal}</p>
          </header>

          <NowPanel current={current} next={next} total={events.length} status={status} />
          <Fretboard
            current={current}
            next={next}
            pulseKey={status === 'idle' ? -1 : index}
            playing={status === 'playing'}
            noteSeconds={eventSeconds(current, practice.tempo, speed)}
          />
          <Score events={events} currentIndex={index} onSelect={(i) => run(() => transport.goTo(i), noteMessage)} />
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
          <CameraCoach expected={current} onFeedback={handleCameraFeedback} />
          <p className="source">{practice.source}</p>
        </main>

        <div className="sidebar">
          <StudyRoute
            practices={PRACTICES}
            userPractices={userPractices}
            selectedId={practice.id}
            completed={completed}
            onSelect={selectPractice}
          />
          <DocumentUpload onAnalyzed={openReview} />
        </div>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {message}
      </div>

      <footer className="app-footer">
        <p>{SYNC_TEXT[sync]}</p>
        <p>
          La verificación con cámara estima la posición de los dedos; todavía no confirma el sonido. Próximamente:
          comprobación opcional con el micrófono.
        </p>
      </footer>
    </>
  )
}

export default App
