import { type FormEvent, useEffect, useRef, useState } from 'react'

export interface LearningSetup {
  guidance: 'talkback' | 'voice' | 'visual'
  experience: 'starting' | 'returning'
  goal: 'notes' | 'rhythm' | 'song'
}

interface WelcomeSetupProps {
  initial: LearningSetup | null
  onComplete: (setup: LearningSetup) => void
  onCancel?: () => void
}

const GUIDANCE_OPTIONS = [
  {
    value: 'talkback',
    title: 'TalkBack y lector de pantalla',
    description: 'MiGui anunciará la nota y la digitación al avanzar.',
  },
  {
    value: 'voice',
    title: 'Voz guía de MiGui',
    description: 'Escucha indicaciones habladas junto con cada nota.',
  },
  {
    value: 'visual',
    title: 'Apoyo visual y sonido',
    description: 'Sigue la partitura, el diapasón y las notas de audio.',
  },
] as const

const EXPERIENCE_OPTIONS = [
  { value: 'starting', title: 'Estoy empezando', description: 'Quiero ir con calma, paso a paso.' },
  { value: 'returning', title: 'Ya he tocado antes', description: 'Puedo avanzar a mi propio ritmo.' },
] as const

const GOAL_OPTIONS = [
  { value: 'notes', title: 'Conocer las notas', description: 'Cuerdas al aire y primeras posiciones.' },
  { value: 'rhythm', title: 'Seguir el ritmo', description: 'Mantener el pulso mientras cambio de cuerda.' },
  { value: 'song', title: 'Tocar una melodía', description: 'Empezar con una canción conocida.' },
] as const

function OptionGroup<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
}: {
  name: string
  legend: string
  value: T | ''
  options: ReadonlyArray<{ value: T; title: string; description: string }>
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="welcome-group">
      <legend>{legend}</legend>
      <div className={`welcome-options welcome-options-${options.length}`}>
        {options.map((option, index) => (
          <div className="welcome-option" key={option.value}>
            <input
              id={`${name}-${option.value}`}
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              required={index === 0}
            />
            <label htmlFor={`${name}-${option.value}`}>
              <span className="welcome-option-title">{option.title}</span>
              <span className="welcome-option-description">{option.description}</span>
            </label>
          </div>
        ))}
      </div>
    </fieldset>
  )
}

export function WelcomeSetup({ initial, onComplete, onCancel }: WelcomeSetupProps) {
  const [guidance, setGuidance] = useState<LearningSetup['guidance'] | ''>(initial?.guidance ?? '')
  const [experience, setExperience] = useState<LearningSetup['experience'] | ''>(initial?.experience ?? '')
  const [goal, setGoal] = useState<LearningSetup['goal'] | ''>(initial?.goal ?? '')
  const titleRef = useRef<HTMLHeadingElement>(null)

  // El lector de pantalla empieza por el título al llegar desde la portada.
  useEffect(() => titleRef.current?.focus(), [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!guidance || !experience || !goal) return
    onComplete({ guidance, experience, goal })
  }

  return (
    <main className="welcome" id="welcome-form">
      <div className="welcome-shell">
        <header className="welcome-brand">
          <span className="brand-note" aria-hidden="true">♪</span>
          <span>MiGui</span>
          <span className="welcome-brand-caption">Guitarra, nota a nota</span>
        </header>

        <section className="welcome-card" aria-labelledby="welcome-title">
          <div className="welcome-overline"><span aria-hidden="true">♩</span> TU ESPACIO DE PRÁCTICA</div>
          <h1 id="welcome-title" ref={titleRef} tabIndex={-1}>Aprende a tu manera</h1>
          <p className="welcome-intro">
            Cuéntanos cómo prefieres aprender y qué te gustaría tocar. Dejaremos tu práctica lista para ti.
          </p>

          <form className="welcome-form" onSubmit={submit}>
            <OptionGroup
              name="guidance"
              legend="¿Cómo quieres recibir las indicaciones?"
              value={guidance}
              options={GUIDANCE_OPTIONS}
              onChange={setGuidance}
            />
            <OptionGroup
              name="experience"
              legend="¿Cómo describirías tu experiencia?"
              value={experience}
              options={EXPERIENCE_OPTIONS}
              onChange={setExperience}
            />
            <OptionGroup
              name="goal"
              legend="¿Qué te gustaría practicar primero?"
              value={goal}
              options={GOAL_OPTIONS}
              onChange={setGoal}
            />

            <div className="welcome-actions">
              {onCancel && (
                <button type="button" className="welcome-cancel" onClick={onCancel}>
                  Volver a mi práctica
                </button>
              )}
              <button type="submit" className="btn btn-primary welcome-submit">
                {initial ? 'Guardar preferencias' : 'Preparar mi práctica'}
                <span aria-hidden="true"> →</span>
              </button>
            </div>
            <p className="welcome-note">Podrás cambiar estas preferencias cuando quieras.</p>
          </form>
        </section>

        <p className="welcome-footer">Una nota cada vez. A tu ritmo.</p>
      </div>
    </main>
  )
}
