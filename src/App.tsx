import { useCallback, useEffect, useRef, useState } from 'react'
import { describeEvent, shortDescribeEvent } from './core/music'
import { countDoubts } from './core/reading'
import { eventSeconds } from './core/schedule'
import type { Practice, TimedEvent } from './core/types'
import { PRACTICES } from './data/practices'
import { type AnnouncePolicy, useAnnouncer } from './features/a11y/useAnnouncer'
import { guitarSynth } from './features/audio/guitarSynth'
import { visibleFrets } from './features/fretboard/camera'
import { Fretboard } from './features/fretboard/Fretboard'
import { PlaybackOptions, PlayerBar, VoiceBar } from './features/practice/Controls'
import { NowPanel } from './features/practice/NowPanel'
import { OptionsPanel } from './features/practice/OptionsPanel'
import { usePracticePlayer } from './features/practice/usePracticePlayer'
import { type LessonChange, type LessonEdit, loadUserPractices, mergeLessons, saveReviewedLesson } from './features/practice/userPractices'
import { loadCompleted, type ProgressBackend, saveCompletion } from './features/progress/progressStore'
import { StudyRoute } from './features/route/StudyRoute'
import { ReviewPanel } from './features/review/ReviewPanel'
import { DocumentUpload } from './features/upload/DocumentUpload'
import { openBook } from './features/upload/bookFiles'
import { useBooks } from './features/upload/useBooks'
import { CameraControls, CameraView, useCameraCoach } from './features/camera/CameraCoach'
import { updateDocument } from './features/analysis/analysisApi'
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
const BOOKS_HASH = '#libros'
const PRACTICE_HASHES = [PRACTICE_HASH, BOOKS_HASH, '#opciones']
const viewFromHash = (): View =>
  typeof window !== 'undefined' && PRACTICE_HASHES.includes(window.location.hash) ? 'practica' : 'inicio'

const percent = (speed: number) => `${Math.round(speed * 100)} por ciento`
function App() {
  const [view, setView] = useState<View>(viewFromHash)
  const [uploadedId, setUploadedId] = useState<number>()

  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title = view === 'inicio' ? 'MiGui · Aprende guitarra nota a nota' : 'MiGui · Práctica guiada'
  }, [view])

  if (view === 'inicio') {
    const open = (hash: string) => () => {
      window.location.hash = hash
      window.scrollTo(0, 0)
    }
    return <Landing onStart={open(PRACTICE_HASH)} onUploaded={(id) => {
      setUploadedId(id)
      open(BOOKS_HASH)()
    }} />
  }
  return <PracticeApp uploadedId={uploadedId} />
}

function PracticeApp({ uploadedId }: { uploadedId?: number }) {
  const [selectedId, setSelectedId] = useState(PRACTICES[0].id)
  const [userPractices, setUserPractices] = useState<Practice[]>([])
  const allPractices = [...PRACTICES, ...userPractices]
  const practice = allPractices.find((p) => p.id === selectedId) ?? PRACTICES[0]
  const [reviewing, setReviewing] = useState(false)
  const [savingReview, setSavingReview] = useState(false)
  const [reviewError, setReviewError] = useState<string>()
  const [completed, setCompleted] = useState<ReadonlySet<string>>(new Set())
  const [sync, setSync] = useState<SyncState>('loading')
  const [policy, setPolicy] = useState<AnnouncePolicy>('guided')
  const [voice, setVoice] = useState(false)
  const { message, announce, announceAndWait } = useAnnouncer(voice)
  const options = useRef<HTMLDialogElement>(null)
  const practiceHeadingRef = useRef<HTMLHeadingElement>(null)

  // Al llegar desde la portada, el foco va al título de la práctica; si se acaba de subir un libro, a los libros.
  useEffect(() => {
    if (window.location.hash === BOOKS_HASH) {
      options.current?.showModal()
      options.current?.querySelector<HTMLElement>('#upload-title')?.focus()
    } else practiceHeadingRef.current?.focus()
  }, [])

  const onLessons = useCallback((change: LessonChange) => setUserPractices((previous) => mergeLessons(previous, change)), [])
  const books = useBooks(onLessons, uploadedId)

  useEffect(() => {
    loadCompleted()
      .then(({ ids, backend }) => {
        setCompleted(new Set(ids))
        setSync(backend)
      })
      .catch(() => setSync('error'))
    // Se mezclan por si una lectura ya empezó a traer lecciones.
    loadUserPractices()
      .then((saved) => onLessons({ saved, removed: [] }))
      .catch(() => {})
  }, [onLessons])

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
      // Lo ligado ya está sonando: hablar encima lo cortaría.
      const speak = policy === 'guided' && !event.tied ? announceAndWait(shortDescribeEvent(event)) : undefined
      const needCamera = trackModeRef.current === 'practice' && cameraActive.current && !event.rest && !event.tied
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
      if (target.closest('input, select, textarea, dialog, [contenteditable="true"]')) return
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
    options.current?.close()
    transport.pause()
    setReviewing(false)
    setSelectedId(id)
    const chosen = allPractices.find((p) => p.id === id)
    if (!chosen) return
    const doubts = countDoubts(chosen.events)
    const notice = doubts > 0 ? ` Tiene ${doubts === 1 ? 'una lectura dudosa' : `${doubts} lecturas dudosas`}.` : ''
    announce(`${chosen.title}. ${chosen.goal}${notice} Pulsa Espacio para empezar.`)
  }

  async function saveReview(edit: LessonEdit) {
    setSavingReview(true)
    setReviewError(undefined)
    try {
      const saved = await saveReviewedLesson(practice.id, edit)
      const change = { saved: [saved], removed: [] }
      onLessons(change)
      setReviewing(false)
      const doc = books.documents.find((d) => d.id === saved.material?.documentId)
      const lessons = mergeLessons(userPractices, change).filter((p) => p.material?.documentId === doc?.id)
      if (doc && doc.readPages.length === doc.page_count && lessons.every((p) => p.material?.reviewed)) {
        await updateDocument(doc.id, { status: 'ready' })
      }
      announce(`Revisión de “${saved.title}” guardada. Pulsa Espacio para practicar.`)
    } catch (error) {
      setReviewError(error instanceof Error ? `No se pudo guardar: ${error.message}` : 'No se pudo guardar.')
    } finally {
      setSavingReview(false)
    }
  }

  /** La página del libro donde empieza la lección, para compararla con lo leído. */
  async function loadOriginalPage(): Promise<string> {
    const material = practice.material
    const doc = books.documents.find((d) => d.id === material?.documentId)
    if (!material || !doc) throw new Error('Documento no encontrado')
    const book = openBook(doc)
    try {
      return await (await book.source).image(material.page)
    } finally {
      book.release()
    }
  }

  const camera = useCameraCoach({ expected: current, onFeedback: handleCameraFeedback, onActiveChange: handleCameraActive })
  // Desde el panel, encender la cámara lo cierra para dejar ver la calibración.
  const cameraFromPanel = {
    ...camera,
    start: () => {
      options.current?.close()
      return camera.start()
    },
  }
  const position = Math.min(index + 1, events.length)
  const doubts = countDoubts(practice.events)

  return (
    <div className="practice-page">
      <a className="skip-link" href="#opciones">
        Saltar a los controles de práctica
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

      <main id="practica" className="practice-main" tabIndex={-1}>
        {practice.material && !reviewing && (doubts > 0 || !practice.material.reviewed) && (
          <aside className="reading-notice" aria-label="Estado de la lectura">
            <p>
              {practice.material.reviewed ? 'Lección revisada por ti' : 'Lectura automática sin revisar'}
              {doubts > 0 && `, con ${doubts === 1 ? 'una parte dudosa marcada' : `${doubts} partes dudosas marcadas`} con «?»`}.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                transport.pause()
                setReviewError(undefined)
                setReviewing(true)
              }}
            >
              Revisar
            </button>
          </aside>
        )}

        {reviewing && practice.material && (
          <ReviewPanel
            key={practice.id}
            practice={practice}
            saving={savingReview}
            error={reviewError}
            loadPage={loadOriginalPage}
            onSave={(edit) => void saveReview(edit)}
            onCancel={() => setReviewing(false)}
          />
        )}

        {camera.error && (
          <p className="camera-error stage-error" role="alert">
            {camera.error}
          </p>
        )}

        <section className={`stage${camera.active ? ' has-camera' : ''}`} aria-label="Escenario de práctica">
          <div className="stage-now">
            <NowPanel current={current} next={next} total={events.length} status={status} pulseKey={status === 'idle' ? -1 : index} />
          </div>
          <VoiceBar policy={policy} voice={voice} onPolicy={setPolicy} onVoice={setVoice} />
          <div className="stage-camera">
            <CameraView camera={camera} />
          </div>
        </section>

        <div className="music">
          <div className="stage-neck">
            <Fretboard
              current={current}
              upcoming={events.slice(index + 1, index + 3)}
              frets={visibleFrets(events)}
              pulseKey={status === 'idle' ? -1 : index}
              noteSeconds={eventSeconds(current, practice.tempo, speed)}
            />
            <progress className="stage-progress" max={events.length} value={position} aria-label="Progreso de la práctica" />
          </div>
          <section className="sheet" aria-labelledby="sheet-title">
            <div className="sheet-head">
              <h2 id="sheet-title">Partitura y tablatura</h2>
              <p>{practice.goal}</p>
            </div>
            <Score events={events} meter={practice.meter} fifths={practice.fifths} currentIndex={index} onSelect={(i) => run(() => transport.goTo(i), noteMessage)} />
            <p className="sheet-source">{practice.source}</p>
          </section>
        </div>
      </main>

      <PlayerBar
        status={status}
        speed={speed}
        cameraActive={camera.active}
        onToggle={toggle}
        onStep={step}
        onRepeatNote={repeatNote}
        onSpeed={(value) => transport.setSpeed(value)}
        onCamera={() => (camera.active ? camera.stop() : void camera.start())}
        onOptions={() => options.current?.showModal()}
      />

      <button type="button" className="options-tab" onClick={() => options.current?.showModal()} aria-haspopup="dialog">
        Más funciones
      </button>
      <OptionsPanel panel={options}>
        <PlaybackOptions
          speed={speed}
          onSpeed={(value) => transport.setSpeed(value)}
          onRestart={() => {
            options.current?.close()
            restart()
          }}
        />
        <DocumentUpload practices={userPractices} books={books} onOpen={selectPractice} />
        <StudyRoute
          practices={PRACTICES}
          userPractices={userPractices}
          books={books}
          selectedId={practice.id}
          completed={completed}
          onSelect={selectPractice}
        />
        <CameraControls camera={cameraFromPanel}>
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
        <p className="dashboard-sync">{SYNC_TEXT[sync]}</p>
      </OptionsPanel>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {message}
      </div>
    </div>
  )
}

export default App
