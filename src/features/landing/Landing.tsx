import { useEffect, useRef, useState } from 'react'
import { Eyebrow, GuitarPlayer, HeroScore, LogoMark, StaffDivider } from './Art'
import { HeroDemo } from './HeroDemo'
import { LessonDrop } from './LessonDrop'
import { useReducedMotion, useReveal, useSectionTone } from './motion'
import { BeforeAfter, Marquee, NoteSpotlight, ScoreRing, Steps } from './Sections'
import './landing.css'

interface LandingProps {
  /** Abre la práctica de ejemplo. */
  onStart: () => void
  /** La lección quedó guardada en privado; abre la práctica para analizarla. */
  onUploaded: (fileName: string) => void
}

const ROTATING = ['nota a nota', 'a tu ritmo', 'sin mirar']

const FEATURES = [
  { title: 'Todo con el teclado', text: 'Espacio, flechas, N y R. Sin ratón y sin mirar la pantalla.' },
  { title: 'Voz guía propia', text: 'Si no usas lector de pantalla, MiGui te dice cada nota en voz alta.' },
  { title: 'Anuncios a tu medida', text: 'Elige cuánto habla: cada nota, solo lo importante o nada.' },
  { title: 'Tu progreso guardado', text: 'Cada práctica terminada queda en tu ruta, en Supabase.' },
]

const ROUTE = [
  {
    level: 'Oído',
    title: 'Cuerdas al aire',
    text: 'Para empezar desde cero, sin pisar ningún traste.',
    items: ['Mi, Si y Sol al aire', 'Reconocer cada cuerda por su sonido', 'Pulso estable con la mano derecha'],
  },
  {
    level: 'Mano',
    title: 'Escala de Do mayor',
    text: 'Tu mano izquierda entra en juego: un dedo por traste.',
    items: ['Primera posición', 'Dedos 1, 2 y 3 en su lugar', 'Subir y bajar nota por nota', 'Cámara opcional para revisar la posición'],
    featured: true,
  },
  {
    level: 'Canción',
    title: 'Estrellita y más',
    text: 'Tus primeras melodías completas del libro 1.',
    items: ['Estrellita', 'Lightly Row', 'Canción del viento', 'Celebración al terminar cada una'],
  },
]

const FAQ = [
  {
    q: '¿Qué es MiGui?',
    a: 'Una plataforma web para aprender guitarra nota a nota. Convierte tu lección en una práctica guiada con sonido, voz, partitura y un diapasón animado, pensada desde el inicio para personas ciegas y con baja visión.',
  },
  {
    q: '¿Necesito saber leer partitura?',
    a: 'No. MiGui te dice cada nota con palabras: qué cuerda, qué traste y qué dedo. La partitura está ahí para quien quiera seguirla con la vista.',
  },
  {
    q: '¿Puedo usarlo si soy ciego o tengo baja visión?',
    a: 'Sí, es para lo que se diseñó primero. Funciona con TalkBack, VoiceOver y otros lectores de pantalla, y por completo con el teclado. También tiene voz guía propia.',
  },
  {
    q: '¿Qué lecciones puedo subir?',
    a: 'Un PDF o una foto de la página, de un libro o material que tengas derecho a usar. Empezamos con el método Suzuki Guitar, libro 1. Si pegas un enlace, tiene que llevar directo al archivo.',
  },
  {
    q: '¿Quién puede ver mis archivos?',
    a: 'Solo tú. Cada archivo se guarda en una carpeta privada de tu cuenta y nadie más puede abrirlo.',
  },
  {
    q: '¿Y si MiGui lee mal una nota?',
    a: 'Te lo avisa. Cuando una página está escaneada o borrosa, MiGui marca lo que no está seguro y te deja revisar y corregir cada nota antes de convertirla en práctica.',
  },
  {
    q: '¿La cámara sabe si toqué bien?',
    a: 'La cámara estima dónde están tus dedos, no escucha el sonido. Por eso decimos que verifica la posición, no la afinación. Puedes practicar sin cámara cuando quieras.',
  },
  {
    q: '¿Tengo que instalar algo?',
    a: 'No. MiGui funciona en el navegador de tu teléfono o tu computadora. Solo necesitas tu guitarra.',
  },
]

function RotatingWord() {
  const reduced = useReducedMotion()
  const [i, setI] = useState(0)
  useEffect(() => {
    if (reduced) return
    const timer = window.setInterval(() => setI((n) => (n + 1) % ROTATING.length), 2600)
    return () => window.clearInterval(timer)
  }, [reduced])
  return (
    <span className="hero-word" aria-hidden="true">
      <span key={i} className="hero-word-inner">
        {ROTATING[i]}
      </span>
    </span>
  )
}

export function Landing({ onStart, onUploaded }: LandingProps) {
  const root = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)
  useReveal(root)
  useSectionTone(root)

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="landing" ref={root} data-active-tone="warm">
      <div className="aura" aria-hidden="true">
        <span className="aura-a" />
        <span className="aura-b" />
        <span className="aura-c" />
      </div>
      <div className="grain" aria-hidden="true" />

      <a className="skip-link" href="#leccion">
        Saltar a subir tu lección
      </a>

      <header className={`nav${stuck ? ' is-stuck' : ''}`}>
        <a className="brand" href="#inicio" aria-label="MiGui, inicio">
          <LogoMark />
          <span aria-hidden="true">
            mi<b>gui</b>
          </span>
        </a>
        <nav aria-label="Secciones" className="nav-links">
          <a href="#prueba">Pruébalo</a>
          <a href="#como">Cómo funciona</a>
          <a href="#nota">La práctica</a>
          <a href="#ruta">Ruta</a>
          <a href="#preguntas">Preguntas</a>
        </nav>
        <span className="nav-sep" aria-hidden="true" />
        <a className="nav-plain" href="#leccion">
          Subir lección
        </a>
        <button type="button" className="btn btn-brand" onClick={onStart}>
          Empieza a tocar
        </button>
      </header>

      <main id="inicio">
        {/* ───── Hero ───── */}
        <section className="hero" data-tone="warm" aria-labelledby="hero-title">
          <div className="hero-copy">
          <p className="eyebrow">
            <span className="tempo">Allegro</span> Hecho en El Salvador · Para personas ciegas y con baja visión
          </p>
          <h1 id="hero-title" className="hero-title">
            <span className="sr-only">Aprende guitarra nota a nota, con tus oídos.</span>
            <span aria-hidden="true" className="hero-line">
              Aprende guitarra
            </span>
            <RotatingWord />
            <span aria-hidden="true" className="hero-line">
              con tus oídos<span className="dot">.</span>
            </span>
          </h1>
          <p className="hero-lede">
            Sube tu lección y MiGui te guía con sonido, voz y un diapasón que muestra dónde va cada dedo. Tú pones la
            guitarra.
          </p>
          <div className="hero-cta">
            <button type="button" className="btn btn-brand btn-lg" onClick={onStart}>
              Empieza a tocar
            </button>
            <a className="btn btn-ghost btn-lg" href="#prueba">
              Escúchalo aquí
            </a>
          </div>
          <p className="hero-fine">
            Gratis y en el navegador. Sin instalar nada.
            <br />
            Funciona con TalkBack, VoiceOver y el teclado.
          </p>

          </div>
          <HeroScore />
        </section>

        {/* ───── Pruébalo ───── */}
        <StaffDivider />
        <section className="section demo" id="prueba" data-tone="warm" aria-labelledby="prueba-title">
          <header className="section-head" data-reveal>
            <Eyebrow n={1} tempo="Moderato">Pruébalo aquí</Eyebrow>
            <h2 id="prueba-title">
              Toca un botón.
              <br />
              <em>Escucha</em> la nota.
            </h2>
            <p className="section-lede">Así te acompaña MiGui en cada práctica: con sonido, con palabras y con el diapasón.</p>
          </header>
          <div className="demo-stage" data-reveal>
            <HeroDemo />
          </div>
        </section>

        <StaffDivider />
        {/* ───── Antes / Con MiGui ───── */}
        <section className="section" data-tone="warm" aria-labelledby="antes-title">
          <header className="section-head" data-reveal>
            <Eyebrow n={2} tempo="Andante">La misma guitarra</Eyebrow>
            <h2 id="antes-title">
              La misma guitarra.
              <br />
              Otra forma de aprender.
            </h2>
          </header>
          <BeforeAfter />
        </section>

        <StaffDivider />
        {/* ───── Tres pasos ───── */}
        <section className="section" id="como" data-tone="cool" aria-labelledby="como-title">
          <header className="section-head" data-reveal>
            <Eyebrow n={3} tempo="Andantino">Tres pasos</Eyebrow>
            <h2 id="como-title">
              Así de simple.
              <br />
              Tres pasos y a tocar.
            </h2>
          </header>
          <Steps />
        </section>

        <StaffDivider />
        {/* ───── La nota ───── */}
        <section className="section" id="nota" data-tone="cool" aria-labelledby="nota-title">
          <header className="section-head" data-reveal>
            <Eyebrow n={4} tempo="Adagio">El corazón de MiGui</Eyebrow>
            <h2 id="nota-title">
              Una nota.
              <br />
              Todo lo que necesitas.
            </h2>
            <p className="section-lede">
              MiGui no te da una partitura y te deja solo. Te dice qué suena, dónde va cada dedo y qué viene después, a la
              velocidad que elijas. Pruébalo aquí: tiene sonido.
            </p>
          </header>
          <NoteSpotlight />
        </section>

        <StaffDivider />
        {/* ───── Qué hace ───── */}
        <section className="section" data-tone="warm" aria-labelledby="hace-title">
          <header className="section-head" data-reveal>
            <Eyebrow n={5} tempo="Cantabile">Qué hace</Eyebrow>
            <h2 id="hace-title">
              El maestro paciente que
              <br />
              nunca se cansa de repetir.
            </h2>
          </header>
          <div className="feature-cards">
            <article className="feature-card" data-reveal>
              <h3>Pídele lo que necesites</h3>
              <p>Repetir, ir más lento, saber qué dedo va. Con una tecla o un botón.</p>
              <ul className="chip-cloud" aria-label="Ejemplos">
                <li>¿Qué dedo uso?</li>
                <li>Repite la última nota</li>
                <li>Más lento, por favor</li>
                <li>Vuelve al inicio</li>
                <li>¿Qué nota sigue?</li>
              </ul>
            </article>
            <article className="feature-card" data-reveal style={{ ['--d' as string]: '120ms' }}>
              <h3>Te habla con palabras, no con colores</h3>
              <p>Todo lo que se ve también se dice: nota, cuerda, traste, dedo y resultado.</p>
              <div className="announce" aria-hidden="true">
                <p className="announce-head">
                  <span>🔔 MiGui</span>
                  <span>nota 4</span>
                </p>
                <p>
                  <strong>Casi:</strong> tu dedo está en el traste 2. Muévelo al traste 1.
                </p>
                <p className="announce-actions">
                  <span>✅ Ya está</span>
                  <span>🔁 Repetir</span>
                  <span>🐢 Más lento</span>
                </p>
              </div>
            </article>
          </div>
          <ul className="feature-cols">
            {FEATURES.map((item, i) => (
              <li key={item.title} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* ───── Celebración (oscura) ───── */}
        <section className="section night" data-tone="night" aria-labelledby="noche-title">
          <div className="night-inner">
            <ScoreRing />
            <div className="night-copy" data-reveal>
              <Eyebrow n={6} tempo="Fortissimo">Al terminar</Eyebrow>
              <h2 id="noche-title">Cada práctica, celebrada.</h2>
              <p>
                «Práctica completada a 75 % de velocidad. ¡Bien hecho!» Tu avance queda en tu ruta para seguir mañana
                donde lo dejaste.
              </p>
              <p className="night-fine">Acompañamiento, no examen: MiGui corrige con respeto y te da el siguiente paso.</p>
            </div>
            <GuitarPlayer className="night-player" />
          </div>
        </section>

        <StaffDivider />
        {/* ───── Para todas las personas ───── */}
        <section className="section" data-tone="cool" aria-labelledby="todas-title">
          <header className="section-head" data-reveal>
            <Eyebrow n={7} tempo="Dolce">Para todas las personas</Eyebrow>
            <h2 id="todas-title">
              Funciona con tu lector.
              <br />Y sin él también.
            </h2>
            <p className="section-lede">No es una versión adaptada: es la misma lección para quien ve y para quien no.</p>
          </header>
          <Marquee />
          <ul className="trust">
            <li data-reveal>
              <h3>Sin instalar nada</h3>
              <p>Abre MiGui en el navegador de tu teléfono o tu computadora.</p>
            </li>
            <li data-reveal style={{ ['--d' as string]: '100ms' }}>
              <h3>Tus lecciones, privadas</h3>
              <p>Cada archivo vive en una carpeta de tu cuenta. Nadie más lo abre.</p>
            </li>
            <li data-reveal style={{ ['--d' as string]: '200ms' }}>
              <h3>La cámara no guarda nada</h3>
              <p>Solo se enciende si tú la activas, y no guarda imágenes ni video.</p>
            </li>
          </ul>
        </section>

        <StaffDivider />
        {/* ───── Ruta Suzuki ───── */}
        <section className="section" id="ruta" data-tone="warm" aria-labelledby="ruta-title">
          <header className="section-head" data-reveal>
            <Eyebrow n={8} tempo="Con moto">Tu ruta Suzuki</Eyebrow>
            <h2 id="ruta-title">
              Paso a paso.
              <br />
              Práctica a práctica.
            </h2>
            <p className="section-lede">Basada en el libro 1 de Suzuki Guitar. Escuchar primero, un paso pequeño, repetir con alegría.</p>
          </header>
          <ol className="route">
            {ROUTE.map((item, i) => (
              <li key={item.title} className={`route-card${item.featured ? ' is-featured' : ''}`} data-reveal style={{ ['--d' as string]: `${i * 110}ms` }}>
                <p className="route-level">
                  <span>Nivel {i + 1}</span>
                  {item.level}
                </p>
                <h3>{item.title}</h3>
                <p className="route-text">{item.text}</p>
                <button type="button" className={`btn ${item.featured ? 'btn-brand' : 'btn-ghost'} route-btn`} onClick={onStart}>
                  Practicar<span className="sr-only"> {item.title}</span>
                </button>
                <ul>
                  {item.items.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <StaffDivider />
        {/* ───── Preguntas ───── */}
        <section className="section faq" id="preguntas" data-tone="cool" aria-labelledby="faq-title">
          <header className="section-head" data-reveal>
            <Eyebrow n={9} tempo="Rubato">Preguntas</Eyebrow>
            <h2 id="faq-title">
              Antes de
              <br />
              afinar.
            </h2>
          </header>
          <div className="faq-list" data-reveal>
            {FAQ.map((item, i) => (
              <details key={item.q} open={i === 0}>
                <summary>
                  <h3>{item.q}</h3>
                  <span className="faq-mark" aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <StaffDivider />
        {/* ───── Final: subir lección ───── */}
        <section className="section final" data-tone="warm" aria-labelledby="final-title">
          <Eyebrow n={10} tempo="Fine">Tu primera nota</Eyebrow>
          <h2 id="final-title">
            Tu primera nota
            <br />
            <span className="final-mark">te espera</span>.
          </h2>
          <p className="section-lede">Sube la página que quieres aprender, o empieza con una práctica de ejemplo.</p>
          <div className="final-drop" id="leccion" tabIndex={-1}>
            <LessonDrop onUploaded={onUploaded} />
          </div>
          <button type="button" className="btn btn-ghost btn-lg" onClick={onStart}>
            Probar la práctica de ejemplo
          </button>
        </section>
      </main>

      <footer className="foot">
        <div className="foot-brand">
          <a className="brand" href="#inicio" aria-label="MiGui, inicio">
            <LogoMark />
            <span aria-hidden="true">
              mi<b>gui</b>
            </span>
          </a>
          <p>Guitarra accesible, nota a nota.</p>
        </div>
        <nav aria-label="Producto">
          <h2>Producto</h2>
          <a href="#como">Cómo funciona</a>
          <a href="#nota">La práctica</a>
          <a href="#ruta">Ruta Suzuki</a>
          <a href="#preguntas">Preguntas</a>
        </nav>
        <nav aria-label="Empezar">
          <h2>Empezar</h2>
          <a href="#leccion">Subir mi lección</a>
          <a href="#practica">Práctica de ejemplo</a>
        </nav>
        <p className="foot-legal">
          © 2026 MiGui. Hecho en El Salvador. Inspirado en el método Suzuki; MiGui no está afiliado a Suzuki ni a sus
          editoriales.
        </p>
      </footer>
    </div>
  )
}
