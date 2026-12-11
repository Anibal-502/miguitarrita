import { useRef } from 'react'
import { FretDemo, VoiceDemo } from './Demos'
import { LessonDrop } from './LessonDrop'
import { useReveal } from './motion'
import { StaffLine } from './StaffLine'
import './landing.css'

interface LandingProps {
  /** Abre la práctica de ejemplo. */
  onStart: () => void
  /** La lección quedó guardada en privado; abre la práctica para analizarla. */
  onUploaded: (fileName: string) => void
}

const PRINCIPLES = [
  {
    title: 'Escuchar primero',
    tempo: 'Andante',
    text: 'Como se aprende a hablar: oyendo antes de leer. Cada nota suena antes de que la toques, para que el oído guíe a la mano.',
  },
  {
    title: 'Un paso pequeño',
    tempo: 'Moderato',
    text: 'Una nota, una cuerda, un dedo. MiGui divide la lección en pasos que puedes dominar uno a uno, sin prisa.',
  },
  {
    title: 'Repetir con alegría',
    tempo: 'Allegretto',
    text: 'La repetición hace la técnica. Baja la velocidad, repite la nota y celebra cada práctica terminada.',
  },
]

const STEPS = [
  {
    title: 'Sube tu lección',
    text: 'Un PDF o la foto de una página del libro que tienes derecho a usar. Se guarda en un espacio privado de tu cuenta.',
  },
  {
    title: 'MiGui la lee contigo',
    text: 'Detecta notas, ritmo, cuerda, traste y dedo. Si algo está borroso te lo dice, y tú revisas y corriges antes de practicar.',
  },
  {
    title: 'Practica nota a nota',
    text: 'Sonido, voz, partitura y diapasón avanzan juntos. Pausa, repite o ve más lento cuando lo necesites.',
  },
]

const ACCESS = [
  {
    title: 'Lector de pantalla y TalkBack',
    text: 'Cada control tiene nombre y estado. Los anuncios son breves y puedes elegir cuánto hablan, para que no se encimen.',
  },
  {
    title: 'Voz guía propia',
    text: 'Si no usas lector de pantalla, MiGui puede decirte en voz alta la cuerda, el traste y el dedo antes de cada nota.',
  },
  {
    title: 'Todo con el teclado',
    text: 'Sin ratón y sin mirar la pantalla.',
    keys: [
      ['Espacio', 'reproducir o pausar'],
      ['←  →', 'nota anterior o siguiente'],
      ['N', 'repetir la nota'],
      ['R', 'volver al inicio'],
    ],
  },
  {
    title: 'Cámara, solo si quieres',
    text: 'Con tu permiso, la cámara estima dónde pones los dedos y te dice qué corregir. Nunca guarda imágenes.',
  },
]

const FAQ = [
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

export function Landing({ onStart, onUploaded }: LandingProps) {
  const root = useRef<HTMLDivElement>(null)
  useReveal(root)

  return (
    <div className="landing" ref={root}>
      <a className="skip-link" href="#leccion">
        Saltar a subir tu lección
      </a>

      <header className="masthead">
        <a className="wordmark" href="#inicio" aria-label="MiGui, inicio">
          MiGui
        </a>
        <nav aria-label="Secciones">
          <ul>
            <li>
              <a href="#metodo">Método</a>
            </li>
            <li>
              <a href="#accesible">Accesibilidad</a>
            </li>
            <li>
              <a href="#preguntas">Preguntas</a>
            </li>
          </ul>
        </nav>
        <button type="button" className="masthead-cta" onClick={onStart}>
          Practicar
        </button>
      </header>

      <main id="inicio">
        <section className="hero" aria-labelledby="hero-title">
          <p className="hero-opus">
            <span>Libro 1</span>
            <span className="hero-opus-rule" aria-hidden="true" />
            <span>Para guitarra</span>
          </p>
          <h1 id="hero-title" className="hero-title">
            Cualquiera puede aprender a tocar <em>guitarra</em>
          </h1>
          <p className="hero-lede">
            Sube la lección que quieres aprender. MiGui la convierte en una práctica guiada nota a nota, con sonido, voz y
            un diapasón que te muestra dónde va cada dedo. Pensada desde el inicio para personas ciegas y con baja visión.
          </p>

          <div className="hero-drop" id="leccion" tabIndex={-1}>
            <LessonDrop onUploaded={onUploaded} />
            <p className="hero-alt">
              ¿Aún no tienes una lección?{' '}
              <button type="button" className="link-button" onClick={onStart}>
                Prueba la práctica de ejemplo
              </button>
            </p>
          </div>

          <div className="hero-staff">
            <p className="hero-staff-title" aria-hidden="true">
              <span>No. 1</span>
              <span className="hero-staff-tempo">Allegretto</span>
            </p>
            <StaffLine />
          </div>
        </section>

        <section className="method" id="metodo" aria-labelledby="method-title">
          <header className="section-head" data-reveal>
            <span className="piece-number" aria-hidden="true">
              1
            </span>
            <h2 id="method-title">El método</h2>
            <p>
              MiGui sigue la idea del método Suzuki: el talento se educa, y cualquier persona puede tocar si aprende como
              aprendió su lengua materna.
            </p>
          </header>

          <ol className="principles">
            {PRINCIPLES.map((item, i) => (
              <li key={item.title} data-reveal style={{ ['--d' as string]: `${i * 120}ms` }}>
                <p className="principle-tempo" aria-hidden="true">
                  {item.tempo}
                </p>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ol>

          <div className="how">
            <div className="how-copy">
              <h3 className="how-title" data-reveal>
                De la página a tus manos
              </h3>
              <ol className="how-steps">
                {STEPS.map((step, i) => (
                  <li key={step.title} data-reveal style={{ ['--d' as string]: `${i * 120}ms` }}>
                    <span className="how-num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div>
                      <h4>{step.title}</h4>
                      <p>{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="how-demo" data-reveal>
              <FretDemo />
            </div>
          </div>
        </section>

        <section className="access" id="accesible" aria-labelledby="access-title">
          <div className="access-inner">
            <header className="section-head" data-reveal>
              <span className="piece-number" aria-hidden="true">
                2
              </span>
              <h2 id="access-title">Para aprender sin ver</h2>
              <p>
                No es una versión adaptada: es la misma lección para todas las personas. Quien no ve la escucha; quien ve
                también puede seguir la partitura y el diapasón.
              </p>
            </header>

            <div className="access-grid">
              <ul className="access-list">
                {ACCESS.map((item, i) => (
                  <li key={item.title} data-reveal style={{ ['--d' as string]: `${i * 100}ms` }}>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                    {item.keys && (
                      <dl className="keys">
                        {item.keys.map(([key, action]) => (
                          <div key={key}>
                            <dt>
                              <kbd>{key}</kbd>
                            </dt>
                            <dd>{action}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </li>
                ))}
              </ul>
              <div className="access-demo" data-reveal>
                <VoiceDemo />
              </div>
            </div>
          </div>
        </section>

        <section className="faq" id="preguntas" aria-labelledby="faq-title">
          <header className="section-head" data-reveal>
            <span className="piece-number" aria-hidden="true">
              3
            </span>
            <h2 id="faq-title">Preguntas frecuentes</h2>
          </header>
          <div className="faq-list">
            {FAQ.map((item) => (
              <details key={item.q} data-reveal>
                <summary>
                  <h3>{item.q}</h3>
                  <span className="faq-mark" aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="coda" aria-labelledby="coda-title">
          <p className="coda-fine" aria-hidden="true">
            Fine
          </p>
          <h2 id="coda-title">Tu primera nota te espera</h2>
          <div className="coda-actions">
            <a className="btn-ink" href="#leccion">
              Subir mi lección
            </a>
            <button type="button" className="btn-paper" onClick={onStart}>
              Probar la práctica de ejemplo
            </button>
          </div>
        </section>
      </main>

      <footer className="colophon">
        <p>MiGui · Guitarra accesible, nota a nota.</p>
        <p>Inspirado en el método Suzuki. MiGui no está afiliado a Suzuki ni a sus editoriales.</p>
      </footer>
    </div>
  )
}
