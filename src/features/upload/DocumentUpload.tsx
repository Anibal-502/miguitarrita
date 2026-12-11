import { type FormEvent, useEffect, useId, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { listDocuments, MAX_FILE_MB, STATUS_LABELS, type StudyDocument, uploadDocument } from './documentsStore'
import './upload.css'

type UploadState =
  | { kind: 'idle' }
  | { kind: 'uploading' }
  | { kind: 'done'; name: string }
  | { kind: 'error'; message: string }

/** Carga privada del material de estudio (por ejemplo, el libro que la persona tiene derecho a usar). */
export function DocumentUpload() {
  const fileId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [rights, setRights] = useState(false)
  const [state, setState] = useState<UploadState>({ kind: 'idle' })
  const [documents, setDocuments] = useState<StudyDocument[]>([])

  useEffect(() => {
    if (!supabase) return
    listDocuments()
      .then(setDocuments)
      .catch(() => setDocuments([]))
  }, [])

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
      setDocuments((previous) => [saved, ...previous])
      setState({ kind: 'done', name: saved.file_name })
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
      <h2 id="upload-title">Tu material</h2>
      <p className="upload-intro">
        Sube un PDF o la foto de una página de tu libro. Se guarda en privado: solo tu cuenta puede verlo. MiGui lo
        analizará para crear tus prácticas y te mostrará las notas detectadas para que las revises antes de usarlas.
      </p>

      <form onSubmit={onSubmit} className="upload-form">
        <label htmlFor={fileId} className="upload-label">
          Archivo (PDF o imagen, hasta {MAX_FILE_MB} MB)
        </label>
        <input
          id={fileId}
          type="file"
          accept="application/pdf,image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <label className="upload-check">
          <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />
          <span>Confirmo que tengo derecho a usar este material.</span>
        </label>
        <button type="submit" className="btn btn-primary" disabled={disabled}>
          {state.kind === 'uploading' ? 'Subiendo…' : 'Subir en privado'}
        </button>
      </form>

      <p className="upload-status" role="status">
        {!supabase && 'La carga necesita Supabase configurado.'}
        {state.kind === 'done' && `“${state.name}” se guardó en privado. Queda pendiente de análisis.`}
        {state.kind === 'error' && state.message}
      </p>

      {documents.length > 0 && (
        <>
          <h3 className="upload-list-title">Mis documentos</h3>
          <ul className="upload-list">
            {documents.map((doc) => (
              <li key={doc.id}>
                <span className="upload-file">{doc.file_name}</span>
                <span className="upload-doc-status">{STATUS_LABELS[doc.status]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
