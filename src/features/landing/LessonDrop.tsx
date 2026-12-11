import { type DragEvent, type FormEvent, useId, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { MAX_FILE_MB, uploadDocument } from '../upload/documentsStore'

type DropState =
  | { kind: 'idle' }
  | { kind: 'working'; message: string }
  | { kind: 'error'; message: string }

const ACCEPTED = /^(application\/pdf|image\/)/

function nameFromUrl(url: URL, type: string): string {
  const last = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() ?? '')
  if (last.includes('.')) return last
  return type === 'application/pdf' ? 'leccion.pdf' : 'leccion.jpg'
}

/** Descarga un enlace directo a un PDF o imagen. Muchos sitios lo bloquean desde el navegador. */
async function fileFromLink(raw: string): Promise<File> {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    throw new Error('Ese enlace no parece válido. Revisa que empiece con https://')
  }
  let response: Response
  try {
    response = await fetch(url, { mode: 'cors' })
  } catch {
    throw new Error(
      'El sitio de ese enlace no permite descargarlo desde el navegador. Descarga el archivo y súbelo con «Subir archivo».',
    )
  }
  if (!response.ok) throw new Error(`El enlace respondió con un error (${response.status}).`)
  const blob = await response.blob()
  if (!ACCEPTED.test(blob.type)) throw new Error('El enlace no lleva a un PDF ni a una imagen.')
  return new File([blob], nameFromUrl(url, blob.type), { type: blob.type })
}

/** La barra central del hero: pegar un enlace o subir el archivo de la lección. */
export function LessonDrop({ onUploaded }: { onUploaded: (fileName: string) => void }) {
  const ids = { link: useId(), file: useId(), rights: useId(), help: useId(), status: useId() }
  const fileInput = useRef<HTMLInputElement>(null)
  const [link, setLink] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [rights, setRights] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [state, setState] = useState<DropState>({ kind: 'idle' })

  const working = state.kind === 'working'
  const hasInput = file !== null || link.trim() !== ''

  function choose(next: File | null) {
    if (next && !ACCEPTED.test(next.type)) {
      setState({ kind: 'error', message: 'Ese archivo no es un PDF ni una imagen.' })
      return
    }
    setFile(next)
    if (next) setLink('')
    setState({ kind: 'idle' })
  }

  function onDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    choose(event.dataTransfer.files[0] ?? null)
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!supabase) {
      setState({ kind: 'error', message: 'La carga todavía no está disponible: falta conectar Supabase.' })
      return
    }
    if (!hasInput) {
      setState({ kind: 'error', message: 'Pega un enlace o elige un archivo para empezar.' })
      return
    }
    if (!rights) {
      setState({ kind: 'error', message: 'Confirma que tienes derecho a usar este material.' })
      return
    }
    try {
      setState({ kind: 'working', message: file ? 'Subiendo tu lección…' : 'Descargando el enlace…' })
      const chosen = file ?? (await fileFromLink(link))
      if (chosen.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`El archivo pesa más de ${MAX_FILE_MB} MB.`)
      setState({ kind: 'working', message: 'Guardando en tu espacio privado…' })
      const saved = await uploadDocument(chosen)
      setState({ kind: 'idle' })
      onUploaded(saved.file_name)
    } catch (error) {
      setState({ kind: 'error', message: error instanceof Error ? error.message : 'No se pudo subir la lección.' })
    }
  }

  return (
    <form className="drop" onSubmit={onSubmit} noValidate aria-describedby={ids.help}>
      <div
        className={`drop-bar${dragging ? ' is-dragging' : ''}${file ? ' has-file' : ''}`}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <span className="drop-clef" aria-hidden="true">
          𝄞
        </span>
        {file ? (
          <p className="drop-file">
            <span className="sr-only">Archivo elegido: </span>
            <span className="drop-file-name">{file.name}</span>
            <button
              type="button"
              className="drop-clear"
              onClick={() => {
                choose(null)
                if (fileInput.current) fileInput.current.value = ''
              }}
            >
              Quitar<span className="sr-only"> el archivo {file.name}</span>
            </button>
          </p>
        ) : (
          <>
            <label htmlFor={ids.link} className="sr-only">
              Enlace a tu lección en PDF o imagen
            </label>
            <input
              id={ids.link}
              className="drop-input"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="Pega el enlace de tu lección…"
              value={link}
              onChange={(event) => setLink(event.target.value)}
            />
          </>
        )}
        <span className="drop-or" aria-hidden="true">
          o
        </span>
        <input
          ref={fileInput}
          id={ids.file}
          className="drop-file-input"
          type="file"
          accept="application/pdf,image/*"
          onChange={(event) => choose(event.target.files?.[0] ?? null)}
        />
        <label htmlFor={ids.file} className="drop-pick">
          Subir archivo
        </label>
        <button type="submit" className="drop-go" disabled={working}>
          {working ? 'Un momento…' : 'Aprender'}
          <span aria-hidden="true"> →</span>
        </button>
      </div>

      <div className="drop-meta">
        <label className="drop-rights" htmlFor={ids.rights}>
          <input id={ids.rights} type="checkbox" checked={rights} onChange={(event) => setRights(event.target.checked)} />
          <span>Tengo derecho a usar este material</span>
        </label>
        <p id={ids.help} className="drop-help">
          PDF o foto de la página, hasta {MAX_FILE_MB} MB. Se guarda en privado, solo para ti.
        </p>
      </div>

      <p id={ids.status} className={`drop-status${state.kind === 'error' ? ' is-error' : ''}`} role="status">
        {state.kind !== 'idle' && state.message}
      </p>
    </form>
  )
}
