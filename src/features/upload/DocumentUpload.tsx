import { type FormEvent, useId, useState } from 'react'
import type { Practice } from '../../core/types'
import { supabase } from '../../lib/supabase'
import { bookName, MAX_FILE_MB, STATUS_LABELS, type StudyDocument, uploadDocument } from './documentsStore'
import { AUTO_PAGES, type BookProgress, type Books } from './useBooks'
import './upload.css'

type UploadState =
  | { kind: 'idle' }
  | { kind: 'uploading' }
  | { kind: 'done'; name: string; waits: boolean; repeated: boolean }
  | { kind: 'error'; message: string }

interface BookItemProps {
  doc: StudyDocument
  lessons: Practice[]
  progress: BookProgress | null
  busy: boolean
  onRead: (doc: StudyDocument, from: number, to: number) => void
  onPause: () => void
  onOpen: (id: string) => void
}

/** Un libro: cuánto se ha leído, qué páginas leer y la primera lección para empezar. */
function BookItem({ doc, lessons, progress, busy, onRead, onPause, onOpen }: BookItemProps) {
  const mine = progress?.documentId === doc.id ? progress : null
  const running = mine !== null && mine.phase !== 'done'
  const pageCount = doc.page_count ?? 1
  const pagesRead = doc.readPages.length
  const complete = pagesRead >= pageCount
  const [from, setFrom] = useState(1)
  const [to, setTo] = useState(pageCount)
  const name = bookName(doc.file_name)
  const wanted = Math.max(0, to - from + 1)

  return (
    <li className="book">
      <h4 className="book-name">{name}</h4>
      <p className="book-state">
        {pagesRead > 0
          ? `${pagesRead} de ${pageCount === 1 ? '1 página leída' : `${pageCount} páginas leídas`} · ${lessons.length === 1 ? '1 lección' : `${lessons.length} lecciones`}`
          : STATUS_LABELS[doc.status]}
      </p>

      {running && (
        <progress max={mine.total || 1} value={mine.total ? mine.done : undefined} aria-label={`Lectura de ${name}`} />
      )}

      {!running && !complete && pageCount > 1 && (
        <fieldset className="book-range">
          <legend>Páginas que quieres leer</legend>
          <label>
            Desde{' '}
            <input type="number" min={1} max={pageCount} value={from} onChange={(e) => setFrom(Math.min(pageCount, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <label>
            Hasta{' '}
            <input type="number" min={1} max={pageCount} value={to} onChange={(e) => setTo(Math.min(pageCount, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
        </fieldset>
      )}

      <div className="book-actions">
        {running ? (
          <button type="button" className="btn btn-small" disabled={mine.phase !== 'reading'} onClick={onPause}>
            {mine.phase === 'pausing' ? 'Pausando…' : 'Pausar lectura'}
          </button>
        ) : (
          !complete && (
            <button type="button" className="btn btn-small btn-primary" disabled={busy || wanted === 0} onClick={() => onRead(doc, from, to)}>
              {pagesRead > 0 ? 'Seguir leyendo' : 'Convertir para tocar'}
              <span className="sr-only"> {name}</span>
            </button>
          )
        )}
        {lessons.length > 0 && (
          <button type="button" className="btn btn-small" onClick={() => onOpen(lessons[0].id)}>
            {lessons.length === 1 ? `Tocar “${lessons[0].title}”` : 'Abrir la primera lección'}
            <span className="sr-only"> de {name}</span>
          </button>
        )}
      </div>
    </li>
  )
}

interface DocumentUploadProps {
  practices: Practice[]
  books: Books
  onOpen: (id: string) => void
}

/** Material propio: subir un libro que la persona tiene derecho a usar y convertirlo en lecciones. */
export function DocumentUpload({ practices, books, onOpen }: DocumentUploadProps) {
  const fileId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [rights, setRights] = useState(false)
  const [state, setState] = useState<UploadState>({ kind: 'idle' })
  const { documents, loadError, addDocument, progress, reading, read, pause } = books

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!file || !rights) return
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setState({ kind: 'error', message: `El archivo pesa más de ${MAX_FILE_MB} MB.` })
      return
    }
    setState({ kind: 'uploading' })
    try {
      const saved = await uploadDocument(file)
      const repeated = documents.some((doc) => doc.id === saved.id)
      const waits = reading || (saved.page_count ?? 1) > AUTO_PAGES
      setState({ kind: 'done', name: saved.file_name, waits, repeated })
      addDocument(saved)
      setFile(null)
      setRights(false)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido'
      setState({ kind: 'error', message: `No se pudo subir: ${message}` })
    }
  }

  const disabled = !supabase || !file || !rights || state.kind === 'uploading'

  return (
    <section className="upload" aria-labelledby="upload-title">
      <h2 id="upload-title" tabIndex={-1}>Tus libros</h2>
      <p className="upload-intro">
        Sube una canción o un libro de guitarra, en PDF o foto. MiGui lee la música con IA y reconoce qué es: una canción queda entera,
        para tocarla de corrido; un libro se divide en sus lecciones. El archivo se guarda en privado; al leerlo, sus páginas se envían a un modelo de Anthropic. La lectura puede
        equivocarse: lo dudoso queda marcado para que lo revises.
      </p>

      {documents.length > 0 && (
        <ul className="upload-list">
          {documents.map((doc) => (
            <BookItem
              key={doc.id}
              doc={doc}
              lessons={practices.filter((practice) => practice.material?.documentId === doc.id)}
              progress={progress}
              busy={reading}
              onRead={(d, from, to) => void read(d, from, to)}
              onPause={pause}
              onOpen={onOpen}
            />
          ))}
        </ul>
      )}
      {loadError && (
        <p className="upload-status" role="alert">
          No se pudieron cargar tus libros. Recarga la página para intentarlo de nuevo.
        </p>
      )}
      <p className="upload-status">{progress?.message}</p>
      {reading && <p className="upload-status">Puedes practicar mientras tanto. Deja MiGui abierta: si la cierras, sigues después donde quedó.</p>}
      <p className="sr-only" role="status">
        {progress?.notice}
      </p>

      <form onSubmit={onSubmit} className="upload-form">
        <label htmlFor={fileId} className="upload-label">
          Agregar una canción o un libro (PDF o imagen, hasta {MAX_FILE_MB} MB)
        </label>
        <input
          id={fileId}
          key={state.kind === 'done' ? state.name : 'file'}
          type="file"
          accept="application/pdf,image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <label className="upload-check">
          <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />
          <span>Confirmo que tengo derecho a usar este material.</span>
        </label>
        <p className="upload-hint">Hasta {AUTO_PAGES} páginas, se convierte al subirlo. En un libro más largo, tú eliges qué páginas leer.</p>
        <button type="submit" className="btn btn-primary" disabled={disabled}>
          {state.kind === 'uploading' ? 'Subiendo…' : 'Subir y convertir'}
        </button>
      </form>

      <p className="upload-status" role="status">
        {!supabase && 'La carga necesita Supabase configurado.'}
        {state.kind === 'done' && `${state.repeated ? `Ya tenías “${state.name}”: uso el mismo, sin duplicarlo.` : `“${state.name}” se guardó en privado.`}${state.waits ? ' Elige qué páginas convertir.' : ''}`}
        {state.kind === 'error' && state.message}
      </p>
    </section>
  )
}
