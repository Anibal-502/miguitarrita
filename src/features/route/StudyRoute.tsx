import { useState } from 'react'
import { countDoubts, SONG_UNIT } from '../../core/reading'
import type { Practice } from '../../core/types'
import { bookName } from '../upload/documentsStore'
import { ReadingBar } from '../upload/ReadingBar'
import type { Books } from '../upload/useBooks'
import { BookPages } from './BookPages'
import { lessonSheets } from './lessonSheets'

interface StudyRouteProps {
  practices: Practice[]
  userPractices: Practice[]
  books: Books
  selectedId: string
  completed: ReadonlySet<string>
  onSelect: (id: string) => void
}

function stateText(practice: Practice, isDone: boolean): string {
  const parts = [isDone ? '✓ Completada' : 'Pendiente']
  if (practice.material) {
    const doubts = countDoubts(practice.events)
    if (doubts > 0) parts.push(doubts === 1 ? '1 duda' : `${doubts} dudas`)
    else if (!practice.material.reviewed) parts.push('sin revisar')
  }
  return parts.join(' · ')
}

interface LessonPagerProps extends Pick<StudyRouteProps, 'practices' | 'selectedId' | 'completed' | 'onSelect'> {
  /** De qué libro son, para nombrar los controles. */
  book: string
}

/** Las lecciones de a pocas: con las flechas se pasa a las anteriores o siguientes, sin una lista larga. */
function LessonPager({ practices, book, selectedId, completed, onSelect }: LessonPagerProps) {
  /** Grupo elegido a mano; sin elegir, el de la lección abierta. */
  const [chosen, setChosen] = useState<number | null>(null)
  const sheets = lessonSheets(practices)
  if (sheets.length === 0) return null

  const open = Math.max(0, sheets.findIndex((sheet) => sheet.lessons.some((p) => p.id === selectedId)))
  const at = Math.min(chosen ?? open, sheets.length - 1)
  const { unit, lessons, from, unitSize } = sheets[at]
  const units = sheets.flatMap((sheet, i) => (sheet.from === 1 ? [{ name: sheet.unit, i }] : []))
  const to = from + lessons.length - 1

  return (
    <div className="lessons" role="group" aria-label={`Estudios de ${book}`}>
      <div className="lessons-head" hidden={practices.length === 1}>
        <div className="lessons-place">
          {units.length > 1 ? (
            <select
              aria-label="Unidad"
              value={units.findLast(({ i }) => i <= at)?.i}
              onChange={(event) => setChosen(Number(event.target.value))}
            >
              {units.map(({ name, i }) => (
                <option key={i} value={i}>
                  {name}
                </option>
              ))}
            </select>
          ) : (
            <span className="route-name">{unit}</span>
          )}
          <span className="route-state" aria-live="polite" aria-atomic="true">
            <span className="sr-only">{unit}: </span>
            {from === to ? `Estudio ${from}` : `Estudios ${from} a ${to}`} de {unitSize}
          </span>
        </div>
        {sheets.length > 1 && (
          <div className="pages-arrows">
            <button type="button" className="btn" aria-label="Estudios anteriores" disabled={at === 0} onClick={() => setChosen(at - 1)}>
              <span aria-hidden="true">←</span>
            </button>
            <button type="button" className="btn" aria-label="Estudios siguientes" disabled={at === sheets.length - 1} onClick={() => setChosen(at + 1)}>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>
      <ol className="route-list" start={from}>
        {lessons.map((practice, i) => {
          const isDone = completed.has(practice.id)
          return (
            <li key={practice.id}>
              <button
                type="button"
                className={`route-item${practice.id === selectedId ? ' is-selected' : ''}`}
                aria-current={practice.id === selectedId ? 'page' : undefined}
                onClick={() => onSelect(practice.id)}
              >
                <span className="route-number">
                  {practice.material ? `Página ${practice.material.page}` : `Práctica ${from + i}`}
                </span>
                <span className="route-name">{practice.title}</span>
                <span className={isDone ? 'route-state is-done' : 'route-state'}>{stateText(practice, isDone)}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** Ruta de estudio: libro → unidad → prácticas. Los libros propios van después de la ruta de muestra. */
export function StudyRoute({ practices, userPractices, books, selectedId, completed, onSelect }: StudyRouteProps) {
  const first = practices[0]
  const playing = [...practices, ...userPractices].find((p) => p.id === selectedId)
  const done = practices.filter((p) => completed.has(p.id)).length

  return (
    <nav className="route" aria-labelledby="route-title">
      <h2 id="route-title">Ruta de estudio</h2>
      {playing && (
        <p className="route-now">
          <span>Tocando ahora</span> <strong>{playing.title}</strong> <span>{playing.book}</span>
        </p>
      )}
      {books.documents.map((doc, i) => {
        const lessons = userPractices.filter((p) => p.material?.documentId === doc.id)
        const progress = books.progress?.documentId === doc.id ? books.progress : null
        const finished = lessons.filter((p) => completed.has(p.id)).length
        return (
          <details key={doc.id} name="libros" className="route-book" open={progress !== null || (i === 0 && lessons.length === 0) || lessons.some((p) => p.id === selectedId)}>
            <summary>
              <span className="route-name">{bookName(doc.file_name)}</span>
              <span className="route-state">
                {lessons.length === 0
                  ? 'Todavía sin lecciones'
                  : lessons.length === 1 && lessons[0].unit === SONG_UNIT
                    ? `${SONG_UNIT} · ${finished === 1 ? 'completada' : 'pendiente'}`
                  : `${finished} de ${lessons.length === 1 ? '1 lección completada' : `${lessons.length} lecciones completadas`}`}
              </span>
            </summary>
            <BookPages doc={doc} lessons={lessons} selectedId={selectedId} progress={progress} onSelect={onSelect} />
            {progress && progress.phase !== 'done' && <ReadingBar progress={progress} name={bookName(doc.file_name)} />}
            {lessons.length === 0 && (progress === null || progress.phase === 'done') && (
              <div className="route-empty">
                <p>{progress?.message ?? 'Está subido, pero todavía no es una lección: falta que MiGui lea la partitura.'}</p>
                <button type="button" className="btn btn-primary" disabled={books.reading} onClick={() => void books.convert(doc)}>
                  {progress ? 'Intentar de nuevo' : (doc.page_count ?? 1) === 1 ? 'Convertir para tocar' : `Convertir sus ${doc.page_count} páginas`}
                  <span className="sr-only">: {bookName(doc.file_name)}</span>
                </button>
              </div>
            )}
            <LessonPager practices={lessons} book={bookName(doc.file_name)} selectedId={selectedId} completed={completed} onSelect={onSelect} />
          </details>
        )
      })}

      <p className="route-path">
        {first.book} › {first.unit}
      </p>
      <p className="route-progress">
        {done} de {practices.length} prácticas completadas
      </p>
      <progress max={practices.length} value={done} aria-hidden="true" />
      <LessonPager practices={practices} book={first.book} selectedId={selectedId} completed={completed} onSelect={onSelect} />
    </nav>
  )
}
