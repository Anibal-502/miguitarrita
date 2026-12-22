import { useEffect, useRef, useState } from 'react'
import { SONG_UNIT } from '../../core/reading'
import type { Practice } from '../../core/types'
import { type BookHandle, openBook } from '../upload/bookFiles'
import { bookName, type StudyDocument } from '../upload/documentsStore'
import type { BookProgress } from '../upload/useBooks'

interface BookPagesProps {
  doc: StudyDocument
  lessons: Practice[]
  selectedId: string
  /** Solo si se está leyendo, o se acaba de leer, este libro. */
  progress: BookProgress | null
  onSelect: (id: string) => void
}

/** Las páginas del libro en pequeño. Mientras se lee, pasan solas; con las flechas se hojea. */
export function BookPages({ doc, lessons, selectedId, progress, onSelect }: BookPagesProps) {
  const box = useRef<HTMLDivElement>(null)
  const book = useRef<BookHandle | null>(null)
  const [visible, setVisible] = useState(false)
  /** Página elegida con las flechas; sin elegir, se sigue la lectura o la lección abierta. */
  const [chosen, setChosen] = useState<number | null>(null)
  const [image, setImage] = useState<{ page: number; src?: string; failed?: boolean }>()

  const count = doc.page_count ?? 1
  const reading = progress !== null && progress.phase !== 'done'
  const selected = lessons.find((lesson) => lesson.id === selectedId)?.material?.page
  const page = Math.min(count, chosen ?? progress?.page ?? selected ?? 1)

  // El libro se descarga solo cuando sus páginas están a la vista: el panel empieza cerrado.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(
    () => () => {
      book.current?.release()
      book.current = null
    },
    [],
  )

  useEffect(() => {
    if (!visible) return
    let current = true
    book.current ??= openBook(doc)
    book.current
      .thumb(page)
      .then((src) => current && setImage({ page, src }))
      .catch(() => {
        if (!current) return
        setImage({ page, failed: true })
        book.current?.release()
        book.current = null
      })
    return () => {
      current = false
    }
  }, [doc, page, visible])

  const starting = lessons.filter((lesson) => lesson.material?.page === page)
  // Una canción ocupa varias páginas: en todas se ofrece la misma.
  const before = lessons.findLast((lesson) => (lesson.material?.page ?? 0) < page)
  const here = starting.length === 0 && before?.unit === SONG_UNIT && doc.readPages.includes(page) ? [before] : starting
  const state = progress?.active.includes(page) ? 'Leyendo…' : doc.readPages.includes(page) ? 'Leída' : 'Sin leer'
  const name = bookName(doc.file_name)

  return (
    <div className="pages" ref={box} role="group" aria-label={`Páginas de ${name}`}>
      <div className={`pages-sheet${state === 'Leyendo…' ? ' is-reading' : ''}`}>
        {image?.src && <img src={image.src} alt={`Página ${image.page} de ${name}`} />}
        {image?.failed && image.page === page && <p>No se pudo mostrar la página.</p>}
        {!image && <p>Abriendo el libro…</p>}
      </div>

      <div className="pages-side">
        {/* Se anuncia al pasar página a mano, no mientras avanza sola. */}
        <p className="pages-place" aria-live={chosen === null ? 'off' : 'polite'} aria-atomic="true">
          <strong>Página {page}</strong> de {count}
          <span className="route-state">{state}</span>
        </p>
        <div className="pages-arrows">
          <button type="button" className="btn" aria-label="Página anterior" disabled={page <= 1} onClick={() => setChosen(page - 1)}>
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" className="btn" aria-label="Página siguiente" disabled={page >= count} onClick={() => setChosen(page + 1)}>
            <span aria-hidden="true">→</span>
          </button>
        </div>
        {reading && chosen !== null && (
          <button type="button" className="btn btn-small" onClick={() => setChosen(null)}>
            Seguir la lectura
          </button>
        )}
        {here.length > 0 ? (
          <ul className="pages-lessons" aria-label={`Lecciones de la página ${page}`}>
            {here.map((lesson) => (
              <li key={lesson.id}>
                <button type="button" onClick={() => onSelect(lesson.id)} aria-current={lesson.id === selectedId ? 'page' : undefined}>
                  {lesson.title}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          state === 'Leída' && <p className="route-state">Aquí no empieza ninguna lección.</p>
        )}
      </div>
    </div>
  )
}
