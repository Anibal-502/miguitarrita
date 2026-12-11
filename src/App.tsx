import { useCallback, useEffect, useState } from 'react'
import { describeEvent } from './core/music'
import { PRACTICES } from './data/practices'
import { type AnnouncePolicy, useAnnouncer } from './features/a11y/useAnnouncer'
import { guitarSynth } from './features/audio/guitarSynth'
import { Fretboard } from './features/fretboard/Fretboard'
import { Controls } from './features/practice/Controls'
import { NowPanel } from './features/practice/NowPanel'
import { usePracticePlayer } from './features/practice/usePracticePlayer'
import { loadCompleted, type ProgressBackend, saveCompletion } from './features/progress/progressStore'
import { StudyRoute } from './features/route/StudyRoute'
import { DocumentUpload } from './features/upload/DocumentUpload'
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
  const practice = PRACTICES.find((p) => p.id === selectedId) ?? PRACTICES[0]
  const [completed, setCompleted] = useState<ReadonlySet<string>>(new Set())
  const [sync, setSync] = useState<SyncState>('loading')
  const [policy, setPolicy] = useState<AnnouncePolicy>('every')
  const [voice, setVoice] = useState(false)
  const { message, announce } = useAnnouncer(voice)

  useEffect(() => {
    loadCompleted()
      .then(({ ids, backend }) => {
        setCompleted(new Set(ids))
        setSync(backend)
      })
      .catch(() => setSync('error'))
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

  const { transport } = usePracticePlayer(practice, handleComplete)
  const { current, next, status, index, speed, events } = transport

  // Mientras suena, cada nota nueva se anuncia si la política lo pide.
  useEffect(() => {
    if (status === 'playing' && policy === 'every') announce(describeEvent(current))
  }, [announce, current, index, policy, status])

  const run = useCallback(
    (action: () => void, message?: () => string) => {
      guitarSynth.unlock()
      action()
      if (message) announce(message())
    },
    [announce],
  )

  const noteMessage = policy === 'off' ? undefined : () => describeEvent(transport.current)

  const toggle = useCallback(() => {
    run(
      () => transport.toggle(),
      () =>
        transport.status === 'playing'
          ? policy === 'every'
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

  function selectPractice(id: string) {
    transport.pause()
    setSelectedId(id)
    const chosen = PRACTICES.find((p) => p.id === id)
    if (chosen) announce(`${chosen.title}. ${chosen.goal} Pulsa Espacio para empezar.`)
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
          <header className="practice-header">
            <p className="eyebrow">
              {practice.book} › {practice.unit}
            </p>
            <h2>{practice.title}</h2>
            <p>{practice.goal}</p>
          </header>

          <NowPanel current={current} next={next} total={events.length} status={status} />
          <Fretboard current={current} next={next} pulseKey={status === 'idle' ? -1 : index} />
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
          <p className="source">{practice.source}</p>
        </main>

        <div className="sidebar">
          <StudyRoute practices={PRACTICES} selectedId={practice.id} completed={completed} onSelect={selectPractice} />
          <DocumentUpload />
        </div>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {message}
      </div>

      <footer className="app-footer">
        <p>{SYNC_TEXT[sync]}</p>
        <p>
          Próximamente: análisis automático de las páginas que subas y verificación de la digitación con la cámara,
          siempre con tu permiso y avisando cuando la detección sea aproximada.
        </p>
      </footer>
    </>
  )
}

export default App
