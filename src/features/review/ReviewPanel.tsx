import { useEffect, useRef, useState } from 'react'
import { cipherName, pitchAt, STRINGS } from '../../core/music'
import { beatsText, countDoubts, prepareRests, unevenBars } from '../../core/reading'
import type { Finger, Meter, NoteEvent, PlacedNote, Practice, StringNumber } from '../../core/types'
import type { LessonEdit } from '../practice/userPractices'
import './review.css'

const BEAT_OPTIONS = [0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1, 1.5, 2, 3, 4]
const UNITS = [2, 4, 8, 16]

type Kind = 'note' | 'rest' | 'tied'
const kindOf = (event: NoteEvent): Kind => (event.rest ? 'rest' : event.tied ? 'tied' : 'note')

/** Las notas de un evento, con la principal primero. */
const notesOf = (event: NoteEvent): PlacedNote[] => [event, ...(event.chord ?? [])]

/** Rehace el evento con otras notas: la más aguda queda como principal. */
function withNotes(event: NoteEvent, notes: PlacedNote[]): NoteEvent {
  const [main, ...others] = notes
    .map(({ string, fret, finger, flat }): PlacedNote => ({
      pitch: pitchAt(string, fret),
      string,
      fret,
      finger: fret === 0 ? 0 : finger || 1,
      ...(flat && { flat }),
    }))
    .sort((a, b) => b.pitch - a.pitch)
  const { flat: _flat, chord: _chord, ...rest } = event
  return { ...rest, ...main, ...(others.length > 0 && { chord: others }) }
}

const clear = ({ doubt: _, ...event }: NoteEvent): NoteEvent => event

interface ReviewPanelProps {
  practice: Practice
  saving: boolean
  error?: string
  /** Imagen de la página original, para comparar. */
  loadPage: () => Promise<string>
  onSave: (edit: LessonEdit) => void
  onCancel: () => void
}

/** Revisión humana de lo que leyó la IA: corregir, confirmar lo dudoso y guardar. */
export function ReviewPanel({ practice, saving, error, loadPage, onSave, onCancel }: ReviewPanelProps) {
  const [title, setTitle] = useState(practice.title)
  const [tempo, setTempo] = useState(practice.tempo)
  const [meter, setMeter] = useState<Meter>(practice.meter ?? { beats: 4, unit: 4 })
  // Cada evento lleva una clave propia para que las filas no se confundan al añadir o quitar.
  const nextKey = useRef(practice.events.length)
  const [rows, setRows] = useState(() => practice.events.map((event, key) => ({ key, event, wasDoubtful: Boolean(event.doubt) })))
  const doubts = countDoubts(rows.map((row) => row.event))
  const [onlyDoubts, setOnlyDoubts] = useState(doubts > 0)
  const [page, setPage] = useState<{ image?: string; message?: string }>({})
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const events = rows.map((row) => row.event)
  const uneven = unevenBars(events, meter)
  const warnings = practice.material?.warnings ?? []

  /** Lo que la persona toca queda confirmado por ella. */
  const change = (key: number, edit: (event: NoteEvent) => NoteEvent) =>
    setRows((previous) => previous.map((row) => (row.key === key ? { ...row, event: clear(edit(row.event)) } : row)))

  const changeNote = (key: number, index: number, edit: Partial<PlacedNote>) =>
    change(key, (event) => withNotes(event, notesOf(event).map((note, i) => (i === index ? { ...note, ...edit } : note))))

  const setKind = (key: number, kind: Kind) =>
    change(key, ({ rest: _rest, tied: _tied, ...event }) => ({ ...event, ...(kind !== 'note' && { [kind]: true }) }))

  function remove(key: number) {
    setRows((previous) => {
      const at = previous.findIndex((row) => row.key === key)
      const next = previous.filter((row) => row.key !== key)
      // Si se quita el primero de un compás, el siguiente pasa a abrirlo.
      if (previous[at].event.bar && next[at] && !next[at].event.bar) {
        next[at] = { ...next[at], event: { ...next[at].event, bar: true } }
      }
      return next
    })
  }

  function insertAfter(key: number) {
    setRows((previous) => {
      const at = previous.findIndex((row) => row.key === key)
      const { pitch, string, fret, finger } = previous[at].event
      const added = { key: nextKey.current++, event: { pitch, string, fret, finger, beats: 1 }, wasDoubtful: true }
      return previous.toSpliced(at + 1, 0, added)
    })
  }

  async function showPage() {
    setPage({ message: 'Abriendo la página…' })
    try {
      setPage({ image: await loadPage() })
    } catch {
      setPage({ message: 'No se pudo abrir la página original.' })
    }
  }

  let measure = 0
  const numbered = rows.map((row, i) => {
    if (i === 0 || row.event.bar) measure++
    return { ...row, measure, n: i + 1 }
  })
  const shown = onlyDoubts ? numbered.filter((row) => row.wasDoubtful) : numbered

  return (
    <section className="review" aria-labelledby="review-title">
      <h2 id="review-title" ref={headingRef} tabIndex={-1}>
        Revisa lo que leyó MiGui
      </h2>
      <p className="review-intro">
        {practice.book}, desde la página {practice.material?.page}. La lectura automática puede equivocarse: compara lo dudoso con tu libro
        y corrige o confirma cada nota.
      </p>

      {warnings.length > 0 && (
        <ul className="review-warnings" aria-label="Avisos de la lectura">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      {page.image ? (
        <img className="review-page" src={page.image} alt="Página original del libro, donde empieza la lección" />
      ) : (
        <div className="controls-row">
          <button type="button" className="btn btn-small" onClick={() => void showPage()}>
            Ver la página original
          </button>
          <span role="status">{page.message}</span>
        </div>
      )}

      <div className="review-fields">
        <label className="field review-title-field">
          <span>Nombre de la lección</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          <span>Tempo (negras por minuto)</span>
          <input type="number" min={20} max={300} value={tempo} onChange={(e) => setTempo(Number(e.target.value))} />
        </label>
        <fieldset className="review-meter">
          <legend>Compás</legend>
          <input
            type="number"
            min={1}
            max={16}
            aria-label="Tiempos por compás"
            value={meter.beats}
            onChange={(e) => setMeter({ ...meter, beats: Math.min(16, Math.max(1, Number(e.target.value) || 1)) })}
          />
          <span aria-hidden="true">/</span>
          <select aria-label="Figura de cada tiempo" value={meter.unit} onChange={(e) => setMeter({ ...meter, unit: Number(e.target.value) })}>
            {[...new Set([...UNITS, meter.unit])].map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
        </fieldset>
      </div>

      <p className="review-summary" role="status">
        {doubts === 0 ? 'No quedan dudas pendientes.' : `${doubts} ${doubts === 1 ? 'lectura dudosa' : 'lecturas dudosas'} por revisar.`}
        {uneven.length > 0 && ` Compases que no suman lo que deben: ${uneven.join(', ')}.`}
      </p>

      <label className="upload-check">
        <input type="checkbox" checked={onlyDoubts} onChange={(e) => setOnlyDoubts(e.target.checked)} />
        <span>Mostrar solo lo dudoso</span>
      </label>

      {shown.length > 0 && (
        <div className="review-scroll">
          <table className="review-table">
            <caption className="sr-only">Notas de la lección, editables</caption>
            <thead>
              <tr>
                <th scope="col">Compás</th>
                <th scope="col">Nota</th>
                <th scope="col">Qué es</th>
                <th scope="col">Cuerda</th>
                <th scope="col">Traste</th>
                <th scope="col">Dedo</th>
                <th scope="col">Tiempos</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            {shown.map(({ key, event, measure: bar, n }) => {
              const notes = event.rest ? [event] : notesOf(event)
              return (
                <tbody key={key} className={event.doubt ? 'is-flagged' : undefined}>
                  {event.doubt && (
                    <tr>
                      <td colSpan={8} className="review-doubt">
                        {event.doubt}
                      </td>
                    </tr>
                  )}
                  {notes.map((note, i) => {
                    const which = notes.length > 1 ? `${n}, voz ${i + 1}` : `${n}`
                    return (
                      <tr key={i}>
                        <td>{i === 0 && bar}</td>
                        <td className="review-note">{event.rest ? '–' : cipherName(note.pitch, note.flat)}</td>
                        <td>
                          {i === 0 && (
                            <select aria-label={`Qué es la nota ${n}`} value={kindOf(event)} onChange={(e) => setKind(key, e.target.value as Kind)}>
                              <option value="note">Nota</option>
                              <option value="rest">Silencio</option>
                              <option value="tied">Ligada</option>
                            </select>
                          )}
                        </td>
                        <td>
                          {!event.rest && (
                            <select
                              aria-label={`Cuerda de la nota ${which}`}
                              value={note.string}
                              onChange={(e) => changeNote(key, i, { string: Number(e.target.value) as StringNumber })}
                            >
                              {STRINGS.map((s) => (
                                <option key={s} value={s} disabled={s !== note.string && notes.some((other) => other.string === s)}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td>
                          {!event.rest && (
                            <input
                              type="number"
                              min={0}
                              max={24}
                              aria-label={`Traste de la nota ${which}`}
                              value={note.fret}
                              onChange={(e) => changeNote(key, i, { fret: Math.min(24, Math.max(0, Math.round(Number(e.target.value)) || 0)) })}
                            />
                          )}
                        </td>
                        <td>
                          {!event.rest && (
                            <select
                              aria-label={`Dedo de la nota ${which}`}
                              value={note.finger}
                              disabled={note.fret === 0}
                              onChange={(e) => changeNote(key, i, { finger: Number(e.target.value) as Finger })}
                            >
                              {(note.fret === 0 ? [0] : [1, 2, 3, 4]).map((f) => (
                                <option key={f} value={f}>
                                  {f === 0 ? 'Al aire' : f}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td>
                          {i === 0 && (
                            <select
                              aria-label={`Tiempos de la nota ${n}`}
                              value={event.beats}
                              onChange={(e) => change(key, (old) => ({ ...old, beats: Number(e.target.value) }))}
                            >
                              {[...new Set([...BEAT_OPTIONS, event.beats])]
                                .sort((a, b) => a - b)
                                .map((b) => (
                                  <option key={b} value={b}>
                                    {beatsText(b)}
                                  </option>
                                ))}
                            </select>
                          )}
                        </td>
                        <td>
                          {i === 0 && (
                            <div className="review-actions">
                              {event.doubt && (
                                <button type="button" className="btn btn-small btn-primary" onClick={() => change(key, (old) => old)}>
                                  Está bien<span className="sr-only">: nota {n}</span>
                                </button>
                              )}
                              <button type="button" className="btn btn-small" onClick={() => insertAfter(key)}>
                                Añadir otra<span className="sr-only"> después de la nota {n}</span>
                              </button>
                              <button type="button" className="btn btn-small" onClick={() => remove(key)}>
                                Quitar<span className="sr-only"> la nota {n}</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              )
            })}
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
          disabled={saving || !title.trim() || !(tempo >= 20 && tempo <= 300) || !events.some((event) => !event.rest)}
          onClick={() => onSave({ title: title.trim(), tempo: Math.round(tempo), meter, events: prepareRests(events) })}
        >
          {saving ? 'Guardando…' : 'Guardar revisión'}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          Cerrar sin guardar
        </button>
      </div>
    </section>
  )
}
