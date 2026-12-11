import { useCallback, useEffect, useRef, useState } from 'react'
import { type DetectedNote, toPracticeEvents } from './core/detected'
import { describeEvent, shortDescribeEvent } from './core/music'
import { eventSeconds } from './core/schedule'
import type { Practice, TimedEvent } from './core/types'
import { PRACTICES } from './data/practices'
import { type AnnouncePolicy, useAnnouncer } from './features/a11y/useAnnouncer'
import { guitarSynth } from './features/audio/guitarSynth'
import { Fretboard } from './features/fretboard/Fretboard'
import { CameraPanel } from './features/camera/CameraPanel'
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
import { WelcomeSetup, type LearningSetup } from './features/onboarding/WelcomeSetup'
import './App.css'

type SyncState = ProgressBackend | 'loading' | 'error'
type TrackMode = 'practice' | 'concert'

const SYNC_TEXT: Record<SyncState, string> = {
  loading: 'Conectando con Supabase…',
  supabase: 'Tu progreso se guarda en Supabase con una sesión anónima.',
  local: 'Supabase no está configurado: el progreso se guarda solo en este navegador.',
  error: 'No se pudo conectar con Supabase: el progreso se guarda solo en este navegador.',
}

const percent = (speed: number) => `${Math.round(speed * 100)} por ciento`
const SETUP_STORAGE_KEY = 'migui-learning-setup'

function readLearningSetup(): LearningSetup | null {
  if (typeof window === 'undefined') return null
  try {
    const saved = window.localStorage.getItem(SETUP_STORAGE_KEY)
    if (!saved) return null
    const value: unknown = JSON.parse(saved)
    if (typeof value !== 'object' || value === null) return null
    const setup = value as Partial<LearningSetup>
    if (
      !['talkback', 'voice', 'visual'].includes(setup.guidance ?? '') ||
      !['starting', 'returning'].includes(setup.experience ?? '') ||
      !['notes', 'rhythm', 'song'].includes(setup.goal ?? '')
    ) return null
    return setup as LearningSetup
  } catch {
    return null
  }
}

function App() {
  const [learningSetup, setLearningSetup] = useState<LearningSetup | null>(() => readLearningSetup())
  const [showWelcome, setShowWelcome] = useState(() => learningSetup === null)
  const [selectedId, setSelectedId] = useState(PRACTICES[0].id)
  const [userPractices, setUserPractices] = useState<Practice[]>([])
  const allPractices = [...PRACTICES, ...userPractices]
  const practice = allPractices.find((p) => p.id === selectedId) ?? PRACTICES[0]
  const [review, setReview] = useState<PendingReview | null>(null)
  const [savingReview, setSavingReview] = useState(false)
  const [reviewError, setReviewError] = useState<string>()
  const [completed, setCompleted] = useState<ReadonlySet<string>>(new Set())
  const [sync, setSync] = useState<SyncState>('loading')
<<<<<<< HEAD
  const [policy, setPolicy] = useState<AnnouncePolicy>(() => (learningSetup?.guidance === 'visual' ? 'off' : 'every'))
  const [voice, setVoice] = useState(() => learningSetup?.guidance === 'voice')
  const { message, announce } = useAnnouncer(voice)
  const practiceHeadingRef = useRef<HTMLHeadingElement>(null)
  const welcomeWasVisible = useRef(showWelcome)

  useEffect(() => {
    if (welcomeWasVisible.current && !showWelcome) practiceHeadingRef.current?.focus()
    welcomeWasVisible.current = showWelcome
  }, [showWelcome])
=======
  const [policy, setPolicy] = useState<AnnouncePolicy>('guided')
  const [voice, setVoice] = useState(false)
  const { message, announce, announceAndWait } = useAnnouncer(voice)
>>>>>>> 81cbd68a1d2871efa68f10a6bc204062bf72e520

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

  function completeSetup(setup: LearningSetup) {
    try {
      window.localStorage.setItem(SETUP_STORAGE_KEY, JSON.stringify(setup))
    } catch {
      // La configuración sigue disponible durante esta sesión si el almacenamiento está desactivado.
    }
    setLearningSetup(setup)
    setShowWelcome(false)
    setPolicy(setup.guidance === 'visual' ? 'off' : 'every')
    setVoice(setup.guidance === 'voice')
    setSelectedId(setup.goal === 'rhythm' ? 'l1-u1-p4' : setup.goal === 'song' ? 'l1-u1-p3' : PRACTICES[0].id)
    transport.pause()
    transport.setSpeed(setup.experience === 'starting' ? 0.75 : 1)
  }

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

  if (showWelcome) {
    return (
      <WelcomeSetup
        initial={learningSetup}
        onComplete={completeSetup}
        onCancel={learningSetup ? () => setShowWelcome(false) : undefined}
      />
    )
  }

  return (
    <>
      <a className="skip-link" href="#practica">
        Saltar a la práctica
      </a>
      <header className="app-header">
        <div className="app-header-inner">
          <h1>
            <span className="brand-note" aria-hidden="true">♪</span> MiGui
          </h1>
          <button type="button" className="header-preferences" onClick={() => setShowWelcome(true)}>
            Personalizar mi guía
          </button>
        </div>
        <p>Guitarra accesible, una nota cada vez y siempre a tu ritmo.</p>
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
            <h2 ref={practiceHeadingRef} tabIndex={-1}>{practice.title}</h2>
            <p>{practice.goal}</p>
          </header>

<<<<<<< HEAD
          <section className="lesson-player" aria-label="Reproductor de práctica">
            <div className="player-topline">
              <div>
                <p className="player-kicker">LECCIÓN INTERACTIVA</p>
                <h3>Guitarra, nota por nota</h3>
              </div>
              <span className="player-counter">{Math.min(index + 1, events.length)} / {events.length} notas</span>
            </div>
            <NowPanel current={current} next={next} total={events.length} status={status} />
            <Fretboard
              current={current}
              next={next}
              pulseKey={status === 'idle' ? -1 : index}
              playing={status === 'playing'}
              noteSeconds={eventSeconds(current, practice.tempo, speed)}
            />
            <progress className="player-progress" max={events.length} value={Math.min(index + 1, events.length)} aria-label="Progreso de la práctica" />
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
          </section>
          <section className="score-section" aria-label="Partitura de la práctica">
            <div className="score-heading">
              <div><p className="player-kicker">LECTURA MUSICAL</p><h3>Partitura y tablatura</h3></div>
              <span>Selecciona una nota para practicarla</span>
            </div>
            <Score events={events} currentIndex={index} onSelect={(i) => run(() => transport.goTo(i), noteMessage)} />
          </section>
=======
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
          <fieldset className="track-mode">
            <legend>Con la cámara activa</legend>
            <label>
              <input
                type="radio"
                name="track-mode"
                checked={trackMode === 'practice'}
                onChange={() => setTrackMode('practice')}
              />
              Modo práctica: la pista espera a que pongas bien el dedo
            </label>
            <label>
              <input
                type="radio"
                name="track-mode"
                checked={trackMode === 'concert'}
                onChange={() => setTrackMode('concert')}
              />
              Modo concierto: la pista sigue de corrido
            </label>
          </fieldset>
          <CameraCoach expected={current} onFeedback={handleCameraFeedback} onActiveChange={handleCameraActive} />
>>>>>>> 81cbd68a1d2871efa68f10a6bc204062bf72e520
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
          <CameraPanel current={current} />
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

