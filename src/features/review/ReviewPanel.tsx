import { useEffect, useRef, useState } from 'react'
import { type AnalysisResult, confidenceLevel, type DetectedNote, needsReview } from '../../core/detected'
import { pitchAt, shortNoteName, STRINGS } from '../../core/music'
import type { Finger, StringNumber } from '../../core/types'
import './review.css'

const LEVEL_TEXT = { alta: 'Alta', media: 'Media', baja: 'Baja' } as const
const BEAT_OPTIONS = [0.5, 1, 1.5, 2, 3, 4]

interface ReviewPanelProps {
  fileName: string
  page: number
  result: AnalysisResult
  saving: boolean
  error?: string
  onSave: (title: string, notes: DetectedNote[]) => void
  onCancel: () => void
}

/** Revisión humana de lo que leyó la IA: nada se guarda como seguro sin pasar por aquí. */
export function ReviewPanel({ fileName, page, result, saving, error, onSave, onCancel }: ReviewPanelProps) {
  const [title, setTitle] = useState(result.title)
  const [notes, setNotes] = useState<DetectedNote[]>(result.notes)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const pending = notes.filter(needsReview).length

  function update(index: number, change: Partial<DetectedNote>) {
    setNotes((previous) =>
      previous.map((note, i) => {
        if (i !== index) return note
        const next = { ...note, ...change }
        // Una nota corregida a mano queda confirmada por la persona.
        return { ...next, pitch: pitchAt(next.string, next.fret), finger: next.fret === 0 ? 0 : next.finger, confidence: 1 }
      }),
    )
  }

  return (
    <section className="review" aria-labelledby="review-title">
      <h2 id="review-title" ref={headingRef} tabIndex={-1}>
        Revisa lo que leyó MiGui
      </h2>
      <p className="review-intro">
        {fileName}, página {page}. La lectura automática puede equivocarse: revisa las notas marcadas antes de
        guardar. Al corregir una nota queda confirmada por ti.
      </p>

      {result.warnings.length > 0 && (
        <ul className="review-warnings" aria-label="Avisos del análisis">
          {result.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      <label className="field review-title-field">
        <span>Nombre de la práctica</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>

      <p className="review-summary" role="status">
        {notes.length === 0
          ? 'No se detectaron notas en esta página.'
          : `${notes.length} notas detectadas · ${pending === 0 ? 'todas confirmadas' : `${pending} por revisar`}`}
      </p>

      {notes.length > 0 && (
        <div className="review-scroll">
          <table className="review-table">
            <caption className="sr-only">Notas detectadas, editables</caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Nota</th>
                <th scope="col">Cuerda</th>
                <th scope="col">Traste</th>
                <th scope="col">Dedo</th>
                <th scope="col">Tiempos</th>
                <th scope="col">Lectura</th>
                <th scope="col">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {notes.map((note, i) => {
                const flagged = needsReview(note)
                const n = i + 1
                return (
                  <tr key={i} className={flagged ? 'is-flagged' : undefined}>
                    <td>{n}</td>
                    <td className="review-note">{shortNoteName(pitchAt(note.string, note.fret))}</td>
                    <td>
                      <select
                        aria-label={`Cuerda de la nota ${n}`}
                        value={note.string}
                        onChange={(e) => update(i, { string: Number(e.target.value) as StringNumber })}
                      >
                        {STRINGS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        max={24}
                        aria-label={`Traste de la nota ${n}`}
                        value={note.fret}
                        onChange={(e) => update(i, { fret: Math.min(24, Math.max(0, Number(e.target.value) || 0)) })}
                      />
                    </td>
                    <td>
                      <select
                        aria-label={`Dedo de la nota ${n}`}
                        value={note.finger}
                        onChange={(e) => update(i, { finger: Number(e.target.value) as Finger })}
                      >
                        {[0, 1, 2, 3, 4].map((f) => (
                          <option key={f} value={f}>
                            {f === 0 ? 'Al aire' : f}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        aria-label={`Tiempos de la nota ${n}`}
                        value={note.beats}
                        onChange={(e) => update(i, { beats: Number(e.target.value) })}
                      >
                        {[...new Set([...BEAT_OPTIONS, note.beats])].sort((a, b) => a - b).map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="review-level">
                      {LEVEL_TEXT[confidenceLevel(note.confidence)]}
                      {flagged && <strong className="review-flag"> · Revisar</strong>}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-small"
                        aria-label={`Quitar la nota ${n}`}
                        onClick={() => setNotes((previous) => previous.filter((_, j) => j !== i))}
                      >
                        Quitar
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {error && (
        <p className="review-error" role="alert">
          {error}
        </p>
      )}

      <div className="controls-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={saving || notes.length === 0 || !title.trim()}
          onClick={() => onSave(title.trim(), notes)}
        >
          {saving ? 'Guardando…' : 'Guardar como práctica'}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          Descartar
        </button>
      </div>
    </section>
  )
}
