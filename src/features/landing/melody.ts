import type { Finger, StringNumber } from '../../core/types'

export interface DemoNote {
  string: StringNumber
  fret: number
  finger: Finger
  name: string
  /** Altura MIDI, para que suene con el sintetizador de la práctica. */
  pitch: number
}

/** El inicio de una melodía de la ruta Suzuki, traducido a la guitarra. */
export const MELODY: DemoNote[] = [
  { name: 'Mi', string: 1, fret: 0, finger: 0, pitch: 64 },
  { name: 'Re', string: 2, fret: 3, finger: 3, pitch: 62 },
  { name: 'Do', string: 2, fret: 1, finger: 1, pitch: 60 },
  { name: 'Si', string: 2, fret: 0, finger: 0, pitch: 59 },
  { name: 'La', string: 3, fret: 2, finger: 2, pitch: 57 },
  { name: 'Sol', string: 3, fret: 0, finger: 0, pitch: 55 },
]

const FINGERS = ['', 'índice', 'medio', 'anular', 'meñique']

export const fingerName = (finger: number) => FINGERS[finger] ?? ''

/** «Cuerda 2, traste 1, dedo 1 (índice) · Do». */
export function sayNote(note: DemoNote): string {
  if (note.fret === 0) return `Cuerda ${note.string} al aire · ${note.name}`
  return `Cuerda ${note.string}, traste ${note.fret}, dedo ${note.finger} (${fingerName(note.finger)}) · ${note.name}`
}

export const noteAt = (index: number) => MELODY[((index % MELODY.length) + MELODY.length) % MELODY.length]
