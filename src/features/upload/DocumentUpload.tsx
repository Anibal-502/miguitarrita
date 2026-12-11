import { type FormEvent, useEffect, useId, useState } from 'react'
import type { AnalysisResult } from '../../core/detected'
import { supabase } from '../../lib/supabase'
import { analyzePage, downloadDocument, setDocumentStatus } from '../analysis/analysisApi'
import { listDocuments, MAX_FILE_MB, STATUS_LABELS, type StudyDocument, uploadDocument } from './documentsStore'
import './upload.css'

type UploadState =
  | { kind: 'idle' }
  | { kind: 'uploading' }
  | { kind: 'done'; name: string }
  | { kind: 'error'; message: string }

export interface PendingReview {
  documentId: number
  fileName: string
  page: number
  result: AnalysisResult
}

/** Carga privada del material de estudio (por ejemplo, el libro que la persona tiene derecho a usar). */
export function DocumentUpload({ onAnalyzed }: { onAnalyzed: (review: PendingReview) => void }) {
  const fileId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [rights, setRights] = useState(false)
  const [state, setState] = useState<UploadState>({ kind: 'idle' })
  const [documents, setDocuments] = useState<StudyDocument[]>([])
  const [pages, setPages] = useState<Record<number, number>>({})
  const [busyId, setBusyId] = useState<number | null>(null)
  const [analysisMessage, setAnalysisMessage] = useState('')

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

  function setLocalStatus(id: number, status: StudyDocument['status']) {
    setDocuments((previous) => previous.map((doc) => (doc.id === id ? { ...doc, status } : doc)))
  }

  async function analyze(doc: StudyDocument) {
    const page = pages[doc.id] ?? 1
    setBusyId(doc.id)
    setAnalysisMessage(`Analizando la página ${page} de “${doc.file_name}”…`)
    setLocalStatus(doc.id, 'analyzing')
    await setDocumentStatus(doc.id, 'analyzing')
    try {
      const blob = await downloadDocument(doc.storage_path)
      const result = await analyzePage(blob, doc.file_name, page)
      await setDocumentStatus(doc.id, 'review')
      setLocalStatus(doc.id, 'review')
      setAnalysisMessage(`Página ${page} analizada: ${result.notes.length} notas. Revísalas en la práctica.`)
      onAnalyzed({ documentId: doc.id, fileName: doc.file_name, page, result })
    } catch (error) {
      await setDocumentStatus(doc.id, 'failed')
      setLocalStatus(doc.id, 'failed')
      setAnalysisMessage(error instanceof Error ? error.message : 'No se pudo analizar la página.')
    } finally {
      setBusyId(null)
    }
  }

  const disabled = !supabase || !file || !rights || state.kind === 'uploading'

  return (
    <section className="upload" aria-labelledby="upload-title">
      <h2 id="upload-title">Tu material</h2>
      <p className="upload-intro">
        Sube un PDF o la foto de una página de tu libro. Se guarda en privado: solo tu cuenta puede verlo. Elige una página y MiGui
        la analiza con IA para crear una práctica; antes de usarla revisas y corriges las notas detectadas.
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
                <div className="upload-analyze">
                  <label>
                    Página{' '}
                    <input
                      type="number"
                      min={1}
                      value={pages[doc.id] ?? 1}
                      onChange={(e) => setPages((p) => ({ ...p, [doc.id]: Math.max(1, Number(e.target.value) || 1) }))}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn-small"
                    disabled={busyId !== null}
                    onClick={() => void analyze(doc)}
                  >
                    {busyId === doc.id ? 'Analizando…' : 'Analizar página'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <p className="upload-status" role="status">
            {analysisMessage}
          </p>
        </>
      )}
    </section>
  )
}
