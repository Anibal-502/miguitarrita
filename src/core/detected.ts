import { pitchAt } from './music'
import type { Finger, NoteEvent, StringNumber } from './types'

/** Nota leída de una página por la IA, con qué tan segura está la lectura (0 a 1). */
export interface DetectedNote extends NoteEvent {
  confidence: number
}

export interface AnalysisResult {
  title: string
  notes: DetectedNote[]
  warnings: string[]
}

export type ConfidenceLevel = 'alta' | 'media' | 'baja'

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/**
 * Valida la respuesta de `analyze-page` sin confiar en ella: descarta lo que no
 * se puede tocar en la guitarra y lo explica en los avisos, en vez de inventar.
 */
export function parseAnalysis(raw: unknown): AnalysisResult {
  if (!isObject(raw)) throw new Error('La respuesta del análisis no tiene el formato esperado.')

  const warnings = Array.isArray(raw.warnings) ? raw.warnings.filter((w): w is string => typeof w === 'string') : []
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Práctica de mi material'
  const notes: DetectedNote[] = []
  const rawNotes = Array.isArray(raw.notes) ? raw.notes : []

  rawNotes.forEach((item, i) => {
    if (!isObject(item)) return
    const string = Number(item.string)
    const fret = Number(item.fret)
    if (!Number.isInteger(string) || string < 1 || string > 6 || !Number.isInteger(fret) || fret < 0 || fret > 24) {
      warnings.push(`Se descartó la nota ${i + 1}: cuerda o traste imposibles.`)
      return
    }
    const finger = Number.isInteger(Number(item.finger)) ? clamp(Number(item.finger), 0, 4) : fret === 0 ? 0 : 1
    const beats = Number(item.beats) > 0 ? Number(item.beats) : 1
    const confidence = Number.isFinite(Number(item.confidence)) ? clamp(Number(item.confidence), 0, 1) : 0
    const pitch = Number.isInteger(Number(item.pitch)) ? Number(item.pitch) : pitchAt(string as StringNumber, fret)
    notes.push({
      pitch,
      string: string as StringNumber,
      fret,
      finger: (fret === 0 ? 0 : finger) as Finger,
      beats,
      confidence,
    })
  })

  return { title, notes, warnings }
}

export function confidenceLevel(confidence: number): ConfidenceLevel {
  if (confidence >= 0.8) return 'alta'
  if (confidence >= 0.5) return 'media'
  return 'baja'
}

/** La nota no coincide con su cuerda y traste: hay que revisarla a mano. */
export function isInconsistent(note: Pick<NoteEvent, 'pitch' | 'string' | 'fret'>): boolean {
  return note.pitch !== pitchAt(note.string, note.fret)
}

export function needsReview(note: DetectedNote): boolean {
  return confidenceLevel(note.confidence) !== 'alta' || isInconsistent(note)
}

/** Eventos listos para practicar: la altura se recalcula desde cuerda y traste revisados. */
export function toPracticeEvents(notes: DetectedNote[]): NoteEvent[] {
  return notes.map(({ string, fret, finger, beats }) => ({
    pitch: pitchAt(string, fret),
    string,
    fret,
    finger: fret === 0 ? 0 : finger,
    beats,
  }))
}
