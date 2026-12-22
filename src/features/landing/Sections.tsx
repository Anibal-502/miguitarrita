import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { guitarSynth } from '../audio/guitarSynth'
import { DemoNeck } from './Art'
import { Hands } from '../practice/Hands'
import { Guitarist } from './Guitarist'
import { fingerName, MELODY, noteAt, sayNote } from './melody'
import { useCycle, useInView, useReducedMotion } from './motion'

/* ───────── Antes / Con MiGui ───────── */

interface Card {
  label: string
  meta: string
  title: string
  text: string
  tone?: 'ok' | 'warn' | 'muted'
}

const SCENARIOS: { id: string; tab: string; before: { title: string; cards: Card[] }; after: { title: string; cards: Card[] } }[] = [
  {
    id: 'leer',
    tab: 'Leer la lección',
    before: {
      title: 'La lección está en una partitura que no puedes ver.',
      cards: [
        { label: 'Libro', meta: 'pág. 14', title: 'Partitura impresa', text: '𝅘𝅥 𝅘𝅥 𝅗𝅥 · Solo se puede leer con la vista.', tone: 'muted' },
        { label: 'Video', meta: '12:48', title: '«Pon el dedo aquí»', text: '¿Aquí dónde? El video no lo dice con palabras.', tone: 'muted' },
      ],
    },
    after: {
      title: 'MiGui convierte la página en pasos que se escuchan.',
      cards: [
        { label: 'MiGui', meta: 'ahora', title: '12 notas detectadas', text: 'Cuerda, traste y dedo de cada nota. Dos notas marcadas para revisar.', tone: 'ok' },
        { label: 'Voz', meta: 'nota 1', title: 'Cuerda 1 al aire · Mi', text: 'Lo escuchas antes de tocarlo, con tu lector o con la voz de MiGui.', tone: 'ok' },
      ],
    },
  },
  {
    id: 'dedos',
    tab: 'Poner los dedos',
    before: {
      title: 'No sabes en qué cuerda ni en qué traste va el dedo.',
      cards: [
        { label: 'Diagrama', meta: 'acorde', title: 'Puntos negros sobre líneas', text: 'Un dibujo pensado para mirarlo.', tone: 'muted' },
        { label: 'Clase', meta: 'martes 4 p.m.', title: 'Esperar al profesor', text: 'Mientras tanto, practicas sin saber si va bien.', tone: 'muted' },
      ],
    },
    after: {
      title: 'Cada nota llega con cuerda, traste y dedo.',
      cards: [
        { label: 'MiGui', meta: 'nota 3', title: 'Cuerda 2, traste 1, dedo 1', text: 'Índice justo detrás del primer traste. Después: Si, al aire.', tone: 'ok' },
        { label: 'Tú', meta: 'tecla N', title: '¿Otra vez?', text: 'Repite la nota cuantas veces quieras, a la velocidad que quieras.', tone: 'ok' },
      ],
    },
  },
  {
    id: 'bien',
    tab: '¿Lo hice bien?',
    before: {
      title: 'Tocas sola o solo, sin saber si lo estás haciendo bien.',
      cards: [
        { label: 'Práctica', meta: 'ayer', title: 'Sin respuesta', text: 'Nadie te dice qué corregir hasta la próxima clase.', tone: 'muted' },
        { label: 'Notas', meta: 'pendiente', title: '¿Era el traste 1 o el 2?', text: 'La duda se queda contigo.', tone: 'muted' },
      ],
    },
    after: {
      title: 'Con la cámara, MiGui te dice qué corregir. Con amabilidad.',
      cards: [
        { label: 'Cámara', meta: 'opcional', title: 'Casi: estás en el traste 2', text: 'Mueve el índice un traste hacia la cabeza de la guitarra.', tone: 'warn' },
        { label: 'Cámara', meta: 'ahora', title: 'Correcto', text: 'Dedo 1 en el traste 1. Seguimos con la siguiente nota.', tone: 'ok' },
      ],
    },
  },
]

export function BeforeAfter() {
  const [scenario, setScenario] = useState(0)
  const [withMigui, setWithMigui] = useState(false)
  const tabsId = useId()
  const current = SCENARIOS[scenario]
  const side = withMigui ? current.after : current.before

  return (
    <div className="ba" data-reveal>
      <div className="ba-top">
        <div className="ba-tabs" role="group" aria-label="Situación">
          {SCENARIOS.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className={`pill${i === scenario ? ' is-on' : ''}`}
              aria-pressed={i === scenario}
              onClick={() => setScenario(i)}
            >
              {item.tab}
            </button>
          ))}
        </div>
        <div className="ba-switch" role="group" aria-label="Comparar">
          <button type="button" aria-pressed={!withMigui} className={!withMigui ? 'is-on' : ''} onClick={() => setWithMigui(false)}>
            Antes
          </button>
          <button type="button" aria-pressed={withMigui} className={withMigui ? 'is-on' : ''} onClick={() => setWithMigui(true)}>
            Con MiGui
          </button>
        </div>
      </div>

      <div className={`ba-body${withMigui ? ' is-after' : ''}`} key={`${scenario}-${withMigui}`} id={tabsId} aria-live="polite">
        <p className="ba-title">{side.title}</p>
        <ul className="ba-cards">
          {side.cards.map((card) => (
            <li key={card.title} className={`ba-card tone-${card.tone ?? 'muted'}`}>
              <p className="ba-card-meta">
                <span>{card.label}</span>
                <span>{card.meta}</span>
              </p>
              <p className="ba-card-title">{card.title}</p>
              <p className="ba-card-text">{card.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/* ───────── Tres pasos: el título acompaña y las tarjetas pasan ───────── */

const STEPS = [
  {
    title: 'Sube tu lección',
    text: 'Un PDF o la foto de la página del libro que tienes derecho a usar. Se guarda en un espacio privado, solo para ti.',
    chips: ['PDF o foto', 'Libro Suzuki 1', 'Privado en tu cuenta'],
    done: 'Listo: 12 notas detectadas',
  },
  {
    title: 'Escucha y sigue',
    text: 'Sonido, voz, partitura y diapasón avanzan juntos. Pausa, repite o baja la velocidad cuando lo necesites.',
    chips: ['Espacio: tocar', 'N: repetir nota', '← →: moverte'],
    done: 'Nota 3 de 12 · a 75 %',
  },
  {
    title: 'Toca y recibe guía',
    text: 'Si quieres, la cámara mira tu mano y te dice si el dedo está en su lugar. Sin guardar imágenes.',
    chips: ['Solo si la activas', 'Posición, no afinación', 'Sin guardar video'],
    done: 'Correcto: dedo 1 en el traste 1',
  },
]

function UploadScreen() {
  const rows = [
    { n: 'Mi', where: 'Cuerda 1 al aire', ok: true },
    { n: 'Re', where: 'Cuerda 2 · traste 3 · dedo 3', ok: true },
    { n: 'Do', where: 'Cuerda 2 · traste 1 · dedo 1', ok: false },
    { n: 'Si', where: 'Cuerda 2 al aire', ok: true },
  ]
  return (
    <div className="screen screen-upload">
      <div className="file-row">
        <span className="file-icon">PDF</span>
        <span>
          <strong>suzuki-libro1-pag14.pdf</strong>
          <small>Analizando la página…</small>
        </span>
      </div>
      <div className="scan-bar">
        <i />
      </div>
      <ul className="detected">
        {rows.map((row, i) => (
          <li key={row.n} style={{ ['--d' as string]: `${300 + i * 260}ms` }}>
            <span className="detected-note">{row.n}</span>
            <span>{row.where}</span>
            <span className={row.ok ? 'tag tag-ok' : 'tag tag-warn'}>{row.ok ? 'seguro' : 'revisar'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ListenScreen({ active }: { active: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const i = useCycle(MELODY.length, 1400, ref, active)
  const note = MELODY[i]
  return (
    <div className="screen screen-listen" ref={ref}>
      <DemoNeck index={i} />
      <div className="staff" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className="staff-line" style={{ top: `${20 + l * 12}%` }} />
        ))}
        {MELODY.map((n, k) => (
          <span
            key={n.name + k}
            className={`staff-note${k === i ? ' is-on' : ''}`}
            style={{ left: `${10 + k * 15}%`, top: `${8 + (64 - n.pitch) * 4.2}%` }}
          />
        ))}
      </div>
      <p className="voice-bubble" key={i}>
        <span className="voice-wave">
          <i />
          <i />
          <i />
          <i />
        </span>
        {sayNote(note)}
      </p>
    </div>
  )
}

function CameraScreen() {
  return (
    <div className="screen screen-camera">
      <div className="cam-frame">
        <span className="cam-rec">● Cámara activa</span>
        <Guitarist tracking className="is-small" />
        <span className="cam-corner tl" />
        <span className="cam-corner tr" />
        <span className="cam-corner bl" />
        <span className="cam-corner br" />
      </div>
      <p className="cam-verdict">
        <span className="cam-verdict-icon">✓</span>
        <span>
          <strong>Correcto</strong>
          <small>Dedo 1 en el traste 1 de la cuerda 2</small>
        </span>
      </p>
    </div>
  )
}

function StepScreen({ step, active }: { step: number; active: boolean }) {
  return (
    <div className="app-window step-window" aria-hidden="true">
      <div className="app-window-bar">
        <span>MiGui · {STEPS[step].title}</span>
        <span className="app-window-dots">
          <i />
          <i />
          <i />
        </span>
      </div>
      {step === 0 && <UploadScreen />}
      {step === 1 && <ListenScreen active={active} />}
      {step === 2 && <CameraScreen />}
    </div>
  )
}

export function Steps({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(0)
  const items = useRef<Array<HTMLLIElement | null>>([])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step))
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    items.current.forEach((item) => item && observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <div className="steps">
      <div className="steps-copy">
        {children}
        <ol className="steps-index" aria-hidden="true">
          {STEPS.map((step, i) => (
            <li key={step.title} className={i === active ? 'is-active' : i < active ? 'is-past' : ''}>
              <span>{i < active ? '✓' : i + 1}</span>
              {step.title}
            </li>
          ))}
        </ol>
      </div>
      <ol className="steps-cards">
        {STEPS.map((step, i) => (
          <li
            key={step.title}
            ref={(el) => {
              items.current[i] = el
            }}
            data-step={i}
            className={`step-card${i === active ? ' is-active' : ''}`}
          >
            <h3>
              <span className="step-num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="sr-only">Paso {i + 1}: </span>
              {step.title}
            </h3>
            <p>{step.text}</p>
            <StepScreen step={i} active={i === active} />
            <ul className="step-chips">
              {step.chips.map((chip) => (
                <li key={chip}>{chip}</li>
              ))}
            </ul>
            <p className="step-done">{step.done}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}

/* ───────── Una nota, todo lo que necesitas ───────── */

const SPEED_HINT: Array<[number, string]> = [
  [60, 'Muy tranquilo: ideal para aprender dónde va cada dedo.'],
  [90, 'Cómodo: ya conoces las posiciones y buscas soltura.'],
  [110, 'A tempo: como suena en la grabación del libro.'],
  [999, 'Reto: más rápido que la grabación. ¡Con calma!'],
]

const BASE_TEMPO = 96

export function NoteSpotlight() {
  const [index, setIndex] = useState(2)
  const [speed, setSpeed] = useState(75)
  const [playing, setPlaying] = useState(false)
  const timers = useRef<number[]>([])
  const note = noteAt(index)
  const tempo = Math.round((BASE_TEMPO * speed) / 100)
  const seconds = 60 / tempo
  const [, hint] = SPEED_HINT.find(([max]) => speed <= max) ?? SPEED_HINT[0]

  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

  function listen() {
    guitarSynth.unlock()
    timers.current.forEach(window.clearTimeout)
    setPlaying(true)
    const start = index
    timers.current = [0, 1, 2, 3].map((k) =>
      window.setTimeout(() => {
        const n = noteAt(start + k)
        setIndex(start + k)
        guitarSynth.play(n.pitch, seconds * 0.95)
        if (k === 3) window.setTimeout(() => setPlaying(false), seconds * 1000)
      }, k * seconds * 1000),
    )
  }

  const rows: Array<[string, string]> = [
    ['Cuerda', note.fret === 0 ? `${note.string}, al aire` : String(note.string)],
    ['Traste', note.fret === 0 ? 'ninguno' : String(note.fret)],
    ['Dedo', note.fret === 0 ? 'ninguno' : `${note.finger} · ${fingerName(note.finger)}`],
    ['Después', sayNote(noteAt(index + 1)).split(' · ')[1] ?? ''],
  ]

  return (
    <div className="spot">
      <div className="spot-left" data-reveal>
        <p className="spot-label">Nota {((index % MELODY.length) + MELODY.length) % MELODY.length + 1} de {MELODY.length} · ahora suena</p>
        <div className="spot-now">
          <p className="spot-big" key={index} aria-live="polite">
            {note.name}
          </p>
          <Hands event={{ ...note, index: Math.abs(index) }} pulseKey={index} />
        </div>
        <dl className="spot-rows">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="spot-nav">
          <button type="button" className="round-btn" onClick={() => setIndex(index - 1)} aria-label="Nota anterior">
            ←
          </button>
          <button type="button" className="round-btn" onClick={() => setIndex(index + 1)} aria-label="Nota siguiente">
            →
          </button>
        </div>
      </div>

      <div className="spot-card" data-reveal>
        <p className="spot-card-q">¿Muy rápido? Bájale.</p>
        <label className="spot-range">
          <span className="sr-only">Velocidad de la práctica</span>
          <input
            type="range"
            min={50}
            max={125}
            step={5}
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
            aria-valuetext={`${speed} por ciento, negra igual a ${tempo}`}
            style={{ ['--p' as string]: `${((speed - 50) / 75) * 100}%` }}
          />
        </label>
        <div className="spot-presets" role="group" aria-label="Velocidades rápidas">
          {[50, 75, 100].map((value) => (
            <button key={value} type="button" className={`pill${speed === value ? ' is-on' : ''}`} aria-pressed={speed === value} onClick={() => setSpeed(value)}>
              {value} %
            </button>
          ))}
        </div>
        <p className="spot-tempo">
          <strong>{speed} %</strong> · ♩ = {tempo} · cada nota dura {seconds.toFixed(2).replace('.', ',')} s
        </p>
        <p className="spot-hint">
          {hint}
        </p>
        <button type="button" className="btn btn-brand spot-play" onClick={listen} disabled={playing}>
          {playing ? 'Sonando…' : '▶ Escuchar 4 notas a esta velocidad'}
        </button>
      </div>
    </div>
  )
}

/* ───────── Anillo de práctica completada ───────── */

export function ScoreRing({ total = 12 }: { total?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, 0.4)
  const reduced = useReducedMotion()
  const [counted, setCounted] = useState(0)
  const value = reduced && seen ? total : counted

  useEffect(() => {
    if (!seen || reduced) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1600)
      setCounted(Math.round(total * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduced, seen, total])

  const r = 120
  const c = 2 * Math.PI * r
  const angle = (value / total) * 2 * Math.PI - Math.PI / 2
  return (
    <div className="ring" ref={ref} role="img" aria-label={`${total} de ${total} notas tocadas`}>
      <svg viewBox="0 0 280 280" aria-hidden="true">
        <circle cx="140" cy="140" r={r} className="ring-track" />
        <circle cx="140" cy="140" r={r} className="ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - value / total)} />
        <circle cx={140 + r * Math.cos(angle)} cy={140 + r * Math.sin(angle)} r="9" className="ring-knob" />
      </svg>
      <p aria-hidden="true">
        <span className="ring-value">{value}</span>
        <span className="ring-total">/{total} notas</span>
      </p>
    </div>
  )
}

/* ───────── Cinta de compatibilidad ───────── */

const WORKS_WITH = ['TalkBack', 'VoiceOver', 'NVDA', 'JAWS', 'Chrome', 'Safari', 'Firefox', 'Edge', 'Android', 'iPhone', 'Windows', 'Mac', 'Solo teclado']

export function Marquee() {
  const row = WORKS_WITH.map((name) => (
    <span key={name} className="marquee-item">
      {name}
    </span>
  ))
  return (
    <div className="marquee">
      <p className="sr-only">Funciona con: {WORKS_WITH.join(', ')}.</p>
      <div className="marquee-track" aria-hidden="true">
        {row}
        {row.map((item) => (
          <span key={`b-${item.key}`} className="marquee-item">
            {item.props.children}
          </span>
        ))}
      </div>
    </div>
  )
}
